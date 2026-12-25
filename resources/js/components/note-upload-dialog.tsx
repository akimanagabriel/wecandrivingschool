import { AlertCircle, Check, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/use-translation';

export type Upload = {
    fileName: string;
    phase: 'reading' | 'pages' | 'saving' | 'error';
    page: number;
    total: number;
    percent: number;
    preview: string | null;
    secondsLeft: number | null;
    error: string;
};

type Props = {
    upload: Upload | null;
    onCancel: () => void;
    onRetry: () => void;
};

export default function NoteUploadDialog({ upload, onCancel, onRetry }: Props) {
    const { t } = useTranslation();

    if (!upload) {
        return null;
    }

    const failed = upload.phase === 'error';
    const current = { reading: 0, pages: 1, saving: 2, error: -1 }[
        upload.phase
    ];
    const steps = [
        t('notes_admin.upload.step_read'),
        upload.total
            ? t('notes_admin.upload.step_pages_count', {
                  page: upload.page,
                  total: upload.total,
              })
            : t('notes_admin.upload.step_pages'),
        t('notes_admin.upload.step_save'),
    ];
    const time =
        upload.secondsLeft === null
            ? null
            : `${Math.floor(upload.secondsLeft / 60)}:${String(upload.secondsLeft % 60).padStart(2, '0')}`;

    return (
        <Dialog open>
            <DialogContent
                // Closing is only possible through the buttons below.
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md [&>button]:hidden"
                onEscapeKeyDown={(e) => e.preventDefault()}
                onInteractOutside={(e) => e.preventDefault()}
            >
                <DialogHeader>
                    <DialogTitle>
                        {failed
                            ? t('notes_admin.upload.title_failed')
                            : t('notes_admin.upload.title')}
                    </DialogTitle>
                    <DialogDescription className="break-all">
                        {upload.fileName}
                    </DialogDescription>
                </DialogHeader>

                {failed ? (
                    <div
                        role="alert"
                        className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
                    >
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        {upload.error}
                    </div>
                ) : (
                    <>
                        {upload.preview && (
                            <img
                                src={upload.preview}
                                alt=""
                                className="mx-auto max-h-44 rounded-md border object-contain"
                            />
                        )}
                        <div className="space-y-2">
                            <div className="flex items-end justify-between gap-3">
                                <span className="text-3xl font-bold tabular-nums">
                                    {upload.percent}%
                                </span>
                                {time && (
                                    <span className="text-xs text-muted-foreground">
                                        {t('notes_admin.upload.time_left', {
                                            time,
                                        })}
                                    </span>
                                )}
                            </div>
                            <div
                                role="progressbar"
                                aria-label={t('notes_admin.upload.title')}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={upload.percent}
                                className="h-2.5 overflow-hidden rounded-full bg-muted"
                            >
                                <div
                                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                                    style={{ width: `${upload.percent}%` }}
                                />
                            </div>
                        </div>
                        <ol className="space-y-2 text-sm" aria-live="polite">
                            {steps.map((label, index) => (
                                <li
                                    key={index}
                                    className={`flex items-center gap-2 ${index > current ? 'text-muted-foreground' : 'font-medium'}`}
                                >
                                    {index < current ? (
                                        <Check className="h-4 w-4 text-emerald-600" />
                                    ) : index === current ? (
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <span className="mx-1 h-2 w-2 rounded-full bg-muted-foreground/40" />
                                    )}
                                    {label}
                                </li>
                            ))}
                        </ol>
                        <p className="text-xs text-muted-foreground">
                            {t('notes_admin.upload.keep_open')}
                        </p>
                    </>
                )}

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
                        // Once the note is being saved it can no longer be stopped.
                        disabled={upload.phase === 'saving'}
                    >
                        {failed
                            ? t('messages.common.close')
                            : t('notes_admin.form.cancel')}
                    </Button>
                    {failed && (
                        <Button type="button" onClick={onRetry}>
                            {t('notes_admin.upload.retry')}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
