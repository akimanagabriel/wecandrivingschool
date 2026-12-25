import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';
import { uploadPdfPages } from '@/lib/pdf-pages';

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
    const { t } = useTranslation();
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

    const [converting, setConverting] = useState<[number, number] | null>(null);
    const [uploadError, setUploadError] = useState('');
    const busy = form.processing || converting !== null;

    // Leaving the page (Cancel, menu links) must also stop an upload.
    const onPage = useRef(true);
    useEffect(() => {
        onPage.current = true;

        return () => {
            onPage.current = false;
        };
    }, []);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setUploadError('');
        const file = form.data.pdf;
        let upload: { upload_id: string; total_pages: number } | null = null;

        if (file) {
            setConverting([0, 0]);

            try {
                upload = await uploadPdfPages(file, maxPages, (page, total) => {
                    if (!onPage.current) {
                        throw new Error('cancelled');
                    }

                    setConverting([page, total]);
                });
            } catch (error) {
                setUploadError(
                    (error as Error).message === 'unreadable'
                        ? t('notes_admin.errors.unreadable_pdf')
                        : (error as Error).message === 'too_long'
                          ? t('notes_admin.errors.too_many_pages', {
                                max: maxPages,
                            })
                          : t('notes_admin.form.upload_failed'),
                );
                setConverting(null);

                return;
            }
        }

        if (!onPage.current) {
            return;
        }

        form.transform((data) => ({
            ...data,
            ...upload,
            pdf: data.pdf && data.pdf.size <= maxPdfBytes ? data.pdf : null,
        }));
        form.post(note ? `/admin/notes/${note.id}` : '/admin/notes', {
            forceFormData: true,
            onFinish: () => setConverting(null),
        });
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
                                <Input
                                    id="pdf"
                                    type="file"
                                    accept="application/pdf,.pdf"
                                    required={!note}
                                    onChange={(e) =>
                                        form.setData(
                                            'pdf',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    {t('notes_admin.form.pdf_help')}
                                </p>
                                <InputError
                                    message={uploadError || form.errors.pdf}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="cover">
                                    {t('notes_admin.form.cover')}
                                </Label>
                                <Input
                                    id="cover"
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={(e) =>
                                        form.setData(
                                            'cover',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    {t('notes_admin.form.cover_help')}
                                </p>
                                <InputError message={form.errors.cover} />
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
                                {busy && (
                                    <span
                                        role="status"
                                        className="text-sm text-muted-foreground"
                                    >
                                        {converting && !form.processing
                                            ? t('notes_admin.form.converting', {
                                                  page: converting[0],
                                                  total: converting[1],
                                              })
                                            : t('notes_admin.form.processing')}
                                    </span>
                                )}
                                <Button asChild variant="outline">
                                    <Link href="/admin/notes">
                                        {t('notes_admin.form.cancel')}
                                    </Link>
                                </Button>
                                <Button type="submit" disabled={busy}>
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
