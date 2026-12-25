import { Head, Link, useForm } from '@inertiajs/react';
import { FileUp, ImagePlus } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import FileDropzone, { fileSize } from '@/components/file-dropzone';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import NoteUploadDialog from '@/components/note-upload-dialog';
import type { Upload } from '@/components/note-upload-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';
import { inspectPdf, uploadPdfPages } from '@/lib/pdf-pages';

type Props = {
    note: {
        id: number;
        title: string;
        description: string | null;
        category: string | null;
        total_pages: number;
        price: number;
        status: 'draft' | 'published';
        is_featured: boolean;
    } | null;
    categories: string[];
    maxPages: number;
    maxPdfBytes: number;
};

export default function NoteForm({
    note,
    categories,
    maxPages,
    maxPdfBytes,
}: Props) {
    const { t, tc } = useTranslation();
    const title = note
        ? t('notes_admin.form.edit_title')
        : t('notes_admin.form.create_title');
    const form = useForm({
        title: note?.title ?? '',
        description: note?.description ?? '',
        category: note?.category ?? '',
        price: String(note?.price ?? 2000),
        status: note?.status ?? 'draft',
        is_featured: note?.is_featured ?? false,
        pdf: null as File | null,
        cover: null as File | null,
    });

    const [upload, setUpload] = useState<Upload | null>(null);
    const busy = form.processing || upload !== null;
    // Raised to abandon an upload: cancelled, retried or the page was left.
    const run = useRef(0);
    const preview = useRef<string | null>(null);
    const active = upload !== null && upload.phase !== 'error';

    const showPreview = (image: Blob | null) => {
        if (preview.current) {
            URL.revokeObjectURL(preview.current);
        }

        preview.current = image ? URL.createObjectURL(image) : null;

        return preview.current;
    };

    useEffect(
        () => () => {
            run.current++;
        },
        [],
    );

    // Warns before closing or reloading the tab in the middle of an upload.
    useEffect(() => {
        if (!active) {
            return;
        }

        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);

        return () => window.removeEventListener('beforeunload', warn);
    }, [active]);

    const send = (
        extra: { upload_id: string; total_pages: number } | null,
        callbacks: Parameters<typeof form.post>[1] = {},
    ) => {
        form.transform((data) => ({
            ...data,
            ...extra,
            pdf: data.pdf && data.pdf.size <= maxPdfBytes ? data.pdf : null,
        }));
        form.post(note ? `/admin/notes/${note.id}` : '/admin/notes', {
            forceFormData: true,
            ...callbacks,
        });
    };

    const uploadFile = async (file: File) => {
        const id = ++run.current;
        const started = Date.now();
        let state: Upload = {
            fileName: file.name,
            phase: 'reading',
            page: 0,
            total: 0,
            percent: 0,
            preview: showPreview(null),
            secondsLeft: null,
            error: '',
        };
        const show = (changes: Partial<Upload>) => {
            state = { ...state, ...changes };
            setUpload(state);
        };
        const fail = (error: string) => show({ phase: 'error', error });
        show({});

        let result: { upload_id: string; total_pages: number };

        try {
            result = await uploadPdfPages(
                file,
                maxPages,
                (page, total, image) => {
                    if (run.current !== id) {
                        throw new Error('cancelled');
                    }

                    const done = page - 1;
                    show({
                        phase: 'pages',
                        page,
                        total,
                        // The last few percent are for saving the note.
                        percent: Math.round((done / total) * 95),
                        preview: image ? showPreview(image) : state.preview,
                        secondsLeft:
                            done < 3
                                ? null
                                : Math.ceil(
                                      (((Date.now() - started) / done) *
                                          (total - done)) /
                                          1000,
                                  ),
                    });
                },
            );
        } catch (error) {
            const reason = (error as Error).message;

            if (run.current === id) {
                fail(
                    reason === 'unreadable'
                        ? t('notes_admin.errors.unreadable_pdf')
                        : reason === 'too_long'
                          ? t('notes_admin.errors.too_many_pages', {
                                max: maxPages,
                            })
                          : t('notes_admin.upload.failed'),
                );
            }

            return;
        }

        if (run.current !== id) {
            return;
        }

        show({ phase: 'saving', percent: 95, secondsLeft: null });
        let settled = false;

        send(result, {
            onSuccess: () => {
                settled = true;
                setUpload(null);
            },
            onError: (errors) => {
                settled = true;
                fail(Object.values(errors)[0]);
            },
            onFinish: () => {
                // Neither of the above: the server or the connection failed.
                if (!settled) {
                    fail(t('notes_admin.upload.failed'));
                }
            },
        });
    };

    const cancelUpload = () => {
        run.current++;
        showPreview(null);
        setUpload(null);
    };

    const [checking, setChecking] = useState(false);
    const [pdfInfo, setPdfInfo] = useState<{
        pages: number;
        thumbnail: string;
    } | null>(null);
    const [pdfError, setPdfError] = useState('');
    const [coverError, setCoverError] = useState('');
    const [coverUrl, setCoverUrl] = useState<string | null>(null);
    // Ignores the result of a file that has since been replaced or removed.
    const check = useRef(0);
    const maxCoverBytes = Math.min(4 * 1024 * 1024, maxPdfBytes);

    useEffect(
        () => () => {
            if (pdfInfo) {
                URL.revokeObjectURL(pdfInfo.thumbnail);
            }
        },
        [pdfInfo],
    );
    useEffect(
        () => () => {
            if (coverUrl) {
                URL.revokeObjectURL(coverUrl);
            }
        },
        [coverUrl],
    );

    const removePdf = () => {
        check.current++;
        setChecking(false);
        setPdfInfo(null);
        form.setData('pdf', null);
    };

    const selectPdf = async (file: File) => {
        removePdf();
        setPdfError('');
        form.clearErrors('pdf');

        if (
            file.type !== 'application/pdf' &&
            !file.name.toLowerCase().endsWith('.pdf')
        ) {
            setPdfError(t('notes_admin.dropzone.wrong_pdf'));

            return;
        }

        const id = check.current;
        setChecking(true);
        form.setData('pdf', file);

        try {
            const { pages, thumbnail } = await inspectPdf(file);

            if (check.current !== id) {
                return;
            }

            if (pages > maxPages) {
                throw new Error('too_long');
            }

            setPdfInfo({ pages, thumbnail: URL.createObjectURL(thumbnail) });
            // Only a readable file suggests a title, and never replaces a typed one.
            form.setData((data) => ({
                ...data,
                title:
                    data.title ||
                    file.name
                        .replace(/\.pdf$/i, '')
                        .replace(/[_-]+/g, ' ')
                        .trim(),
            }));
            setChecking(false);
        } catch (error) {
            if (check.current !== id) {
                return;
            }

            removePdf();
            setPdfError(
                (error as Error).message === 'too_long'
                    ? t('notes_admin.errors.too_many_pages', { max: maxPages })
                    : t('notes_admin.errors.unreadable_pdf'),
            );
        }
    };

    const removeCover = () => {
        setCoverUrl(null);
        form.setData('cover', null);
    };

    const selectCover = (file: File) => {
        setCoverError('');
        form.clearErrors('cover');

        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setCoverError(t('notes_admin.dropzone.wrong_image'));
        } else if (file.size > maxCoverBytes) {
            setCoverError(
                t('notes_admin.dropzone.too_big', {
                    size: fileSize(maxCoverBytes),
                }),
            );
        } else {
            setCoverUrl(URL.createObjectURL(file));
            form.setData('cover', file);
        }
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.clearErrors();

        if (!note && !form.data.pdf) {
            setPdfError(t('notes_admin.dropzone.required'));
            document.getElementById('pdf-area')?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
            });

            return;
        }

        if (form.data.pdf) {
            void uploadFile(form.data.pdf);
        } else {
            send(null);
        }
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: t('admin.common.admin'), href: '/admin' },
                { title: t('notes_admin.title'), href: '/admin/notes' },
                { title, href: '#' },
            ]}
        >
            <Head title={title} />
            <NoteUploadDialog
                upload={upload}
                onCancel={cancelUpload}
                onRetry={() => form.data.pdf && void uploadFile(form.data.pdf)}
            />
            <div className="mx-auto w-full max-w-2xl p-4 md:p-6">
                <Heading title={title} />
                <Card>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="title">
                                    {t('notes_admin.form.title')}
                                </Label>
                                <Input
                                    id="title"
                                    required
                                    value={form.data.title}
                                    onChange={(e) =>
                                        form.setData('title', e.target.value)
                                    }
                                />
                                <InputError message={form.errors.title} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="description">
                                    {t('notes_admin.form.description')}
                                </Label>
                                <textarea
                                    id="description"
                                    rows={3}
                                    className="rounded-md border bg-background px-3 py-2 text-sm"
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                />
                                <InputError message={form.errors.description} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid content-start gap-2">
                                    <Label htmlFor="category">
                                        {t('notes_admin.form.category')}
                                    </Label>
                                    <Input
                                        id="category"
                                        list="note-categories"
                                        value={form.data.category}
                                        onChange={(e) =>
                                            form.setData(
                                                'category',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <datalist id="note-categories">
                                        {categories.map((c) => (
                                            <option key={c} value={c} />
                                        ))}
                                    </datalist>
                                    <InputError
                                        message={form.errors.category}
                                    />
                                </div>
                                <div className="grid content-start gap-2">
                                    <Label htmlFor="price">
                                        {t('notes_admin.form.price')}
                                    </Label>
                                    <Input
                                        id="price"
                                        type="number"
                                        min={0}
                                        required
                                        value={form.data.price}
                                        onChange={(e) =>
                                            form.setData(
                                                'price',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        {t('notes_admin.form.price_help')}
                                    </p>
                                    <InputError message={form.errors.price} />
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="pdf">
                                    {note
                                        ? t('notes_admin.form.pdf_replace', {
                                              count: note.total_pages,
                                          })
                                        : t('notes_admin.form.pdf')}
                                </Label>
                                <div id="pdf-area">
                                    <FileDropzone
                                        id="pdf"
                                        accept="application/pdf,.pdf"
                                        icon={<FileUp className="h-6 w-6" />}
                                        title={t(
                                            'notes_admin.dropzone.pdf_title',
                                        )}
                                        hint={t('notes_admin.form.pdf_help')}
                                        file={form.data.pdf}
                                        preview={pdfInfo?.thumbnail}
                                        details={
                                            checking
                                                ? t(
                                                      'notes_admin.dropzone.checking',
                                                  )
                                                : pdfInfo && form.data.pdf
                                                  ? `${tc('notes_admin.dropzone.pages', pdfInfo.pages)} · ${fileSize(form.data.pdf.size)}`
                                                  : undefined
                                        }
                                        checking={checking}
                                        invalid={Boolean(
                                            pdfError || form.errors.pdf,
                                        )}
                                        onSelect={(file) =>
                                            void selectPdf(file)
                                        }
                                        onRemove={removePdf}
                                        onTooMany={() =>
                                            setPdfError(
                                                t(
                                                    'notes_admin.dropzone.one_only',
                                                ),
                                            )
                                        }
                                    />
                                </div>
                                <InputError
                                    message={pdfError || form.errors.pdf}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="cover">
                                    {t('notes_admin.form.cover')}
                                </Label>
                                {note && !form.data.cover && (
                                    <div className="flex items-center gap-3">
                                        <img
                                            src={`/student/notes/${note.id}/cover`}
                                            alt=""
                                            className="h-16 w-24 rounded-md border object-cover"
                                            onError={(e) => {
                                                e.currentTarget.parentElement!.hidden = true;
                                            }}
                                        />
                                        <span className="text-xs text-muted-foreground">
                                            {t(
                                                'notes_admin.dropzone.current_cover',
                                            )}
                                        </span>
                                    </div>
                                )}
                                <FileDropzone
                                    id="cover"
                                    accept="image/png,image/jpeg,image/webp"
                                    icon={<ImagePlus className="h-6 w-6" />}
                                    title={t(
                                        'notes_admin.dropzone.cover_title',
                                    )}
                                    hint={t('notes_admin.form.cover_help')}
                                    file={form.data.cover}
                                    preview={coverUrl}
                                    details={
                                        form.data.cover
                                            ? fileSize(form.data.cover.size)
                                            : undefined
                                    }
                                    invalid={Boolean(
                                        coverError || form.errors.cover,
                                    )}
                                    onSelect={selectCover}
                                    onRemove={removeCover}
                                    onTooMany={() =>
                                        setCoverError(
                                            t('notes_admin.dropzone.one_only'),
                                        )
                                    }
                                />
                                <InputError
                                    message={coverError || form.errors.cover}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="status">
                                    {t('notes_admin.form.status')}
                                </Label>
                                <select
                                    id="status"
                                    className="h-9 rounded-md border bg-background px-3 text-sm"
                                    value={form.data.status}
                                    onChange={(e) =>
                                        form.setData(
                                            'status',
                                            e.target.value as
                                                | 'draft'
                                                | 'published',
                                        )
                                    }
                                >
                                    <option value="draft">
                                        {t('notes_admin.status.draft')}
                                    </option>
                                    <option value="published">
                                        {t('notes_admin.status.published')}
                                    </option>
                                </select>
                            </div>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_featured}
                                    onChange={(e) =>
                                        form.setData(
                                            'is_featured',
                                            e.target.checked,
                                        )
                                    }
                                />
                                {t('notes_admin.form.featured')}
                            </label>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                {form.processing && !upload && (
                                    <span
                                        role="status"
                                        className="text-sm text-muted-foreground"
                                    >
                                        {t('notes_admin.form.processing')}
                                    </span>
                                )}
                                <Button asChild variant="outline">
                                    <Link href="/admin/notes">
                                        {t('notes_admin.form.cancel')}
                                    </Link>
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={busy || checking}
                                >
                                    {t('notes_admin.form.save')}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
