import { LoaderCircle, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';

type Props = {
    id: string;
    accept: string;
    icon: ReactNode;
    title: string;
    hint: string;
    /** The chosen file, shown with its preview and details. */
    file: File | null;
    preview?: string | null;
    details?: string;
    checking?: boolean;
    invalid?: boolean;
    onSelect: (file: File) => void;
    onRemove: () => void;
    /** Called when several files are dropped at once. */
    onTooMany: () => void;
};

export function fileSize(bytes: number): string {
    return bytes >= 1024 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function FileDropzone({
    id,
    accept,
    icon,
    title,
    hint,
    file,
    preview,
    details,
    checking,
    invalid,
    onSelect,
    onRemove,
    onTooMany,
}: Props) {
    const { t } = useTranslation();
    const input = useRef<HTMLInputElement>(null);
    // Entering a child fires "leave" on the parent, so entries are counted.
    const depth = useRef(0);
    const [over, setOver] = useState(false);

    // A file dropped beside the area would otherwise open in the tab and lose
    // everything typed in the form.
    useEffect(() => {
        const block = (event: globalThis.DragEvent) => {
            if (event.dataTransfer?.types.includes('Files')) {
                event.preventDefault();
            }
        };
        window.addEventListener('dragover', block);
        window.addEventListener('drop', block);

        return () => {
            window.removeEventListener('dragover', block);
            window.removeEventListener('drop', block);
        };
    }, []);

    const reset = () => {
        depth.current = 0;
        setOver(false);
    };

    const drop = (event: DragEvent) => {
        event.preventDefault();
        reset();
        const files = event.dataTransfer.files;

        if (files.length > 1) {
            onTooMany();
        } else if (files.length === 1) {
            onSelect(files[0]);
        }
    };

    return (
        <div
            onDragEnter={(e) => {
                e.preventDefault();

                if (e.dataTransfer.types.includes('Files')) {
                    depth.current++;
                    setOver(true);
                }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => {
                depth.current = Math.max(0, depth.current - 1);

                if (depth.current === 0) {
                    setOver(false);
                }
            }}
            onDrop={drop}
            className={`rounded-xl border-2 border-dashed transition-colors ${
                over
                    ? 'border-primary bg-primary/10'
                    : invalid
                      ? 'border-destructive/60 bg-destructive/5'
                      : 'border-muted-foreground/25 bg-muted/30 hover:border-primary/50'
            }`}
        >
            <input
                ref={input}
                id={id}
                type="file"
                accept={accept}
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                    const chosen = e.target.files?.[0];
                    // Allows the same file to be chosen again.
                    e.target.value = '';

                    if (chosen) {
                        onSelect(chosen);
                    }
                }}
            />

            {file && !over ? (
                <div className="flex flex-col items-center gap-4 p-4 sm:flex-row">
                    <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background">
                        {checking ? (
                            <LoaderCircle className="h-6 w-6 animate-spin text-muted-foreground" />
                        ) : preview ? (
                            <img
                                src={preview}
                                alt=""
                                className="max-h-full max-w-full object-contain"
                            />
                        ) : (
                            icon
                        )}
                    </div>
                    <div className="min-w-0 flex-1 text-center sm:text-left">
                        <p className="text-sm font-medium break-all">
                            {file.name}
                        </p>
                        <p
                            className="mt-1 text-xs text-muted-foreground"
                            role="status"
                        >
                            {details}
                        </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => input.current?.click()}
                        >
                            <RefreshCw />
                            {t('notes_admin.dropzone.replace')}
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('notes_admin.dropzone.remove')}
                            title={t('notes_admin.dropzone.remove')}
                            onClick={onRemove}
                        >
                            <Trash2 />
                        </Button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => input.current?.click()}
                    className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl px-4 py-8 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                        {icon}
                    </span>
                    <span className="text-sm font-semibold">
                        {over ? t('notes_admin.dropzone.drop') : title}
                    </span>
                    <span className="text-sm text-primary underline underline-offset-2">
                        {t('notes_admin.dropzone.browse')}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {hint}
                    </span>
                </button>
            )}
        </div>
    );
}
