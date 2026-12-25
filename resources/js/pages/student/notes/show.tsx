import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Clock,
    Lock,
    Maximize,
    Minimize,
    ZoomIn,
    ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import NoteAccessBadge from '@/components/note-access-badge';
import NotePurchaseDialog from '@/components/note-purchase-dialog';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { NoteSummary } from '@/types/notes';

type Props = {
    note: NoteSummary;
    purchasesEnabled: boolean;
    pending: boolean;
};

export default function NoteReader({ note, pending }: Props) {
    const { t, tc } = useTranslation();
    const [page, setPage] = useState(1);
    const [failed, setFailed] = useState<number | null>(null);

    // Only decides what to show: the server checks every page request itself.
    const [full, setFull] = useState(false);
    const [zoom, setZoom] = useState(1);
    const stage = useRef<HTMLDivElement>(null);
    const swipe = useRef<{ x: number; y: number } | null>(null);

    // The reader covers the window everywhere; browsers that can also hide
    // their own bars do so. The whole document goes full screen, not just the
    // reader, so that the payment window can still appear over it.
    const openFull = () => {
        setFull(true);
        document.documentElement.requestFullscreen?.().catch(() => {});
    };
    const closeFull = useCallback(() => {
        setFull(false);
        setZoom(1);

        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }
    }, []);

    useEffect(() => {
        // Leaving the browser's full screen (Esc, back gesture) closes the reader.
        const onChange = () => {
            if (!document.fullscreenElement) {
                setFull(false);
                setZoom(1);
            }
        };
        document.addEventListener('fullscreenchange', onChange);

        return () => {
            document.removeEventListener('fullscreenchange', onChange);

            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
            }
        };
    }, []);

    useEffect(() => {
        if (!full) {
            return;
        }

        const before = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = before;
        };
    }, [full]);

    // A new page starts from its top left corner.
    useEffect(() => {
        stage.current?.scrollTo(0, 0);
    }, [page]);

    const isLocked = (n: number) => !note.access && n > note.free_pages;
    const locked = isLocked(page);

    const go = useCallback(
        (n: number) => {
            setFailed(null);
            setPage(Math.min(Math.max(n, 1), note.total_pages));
        },
        [note.total_pages],
    );

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).closest('input, [role="dialog"]')) {
                return;
            }

            if (e.key === 'ArrowRight') {
                go(page + 1);
            }

            if (e.key === 'ArrowLeft') {
                go(page - 1);
            }

            if (e.key === 'Escape' && full) {
                closeFull();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [go, page, full, closeFull]);

    // While a payment waits for confirmation, check for it now and then.
    useEffect(() => {
        if (!pending || note.access) {
            return;
        }

        const timer = setInterval(
            () => router.reload({ only: ['note', 'pending'] }),
            8000,
        );

        return () => clearInterval(timer);
    }, [pending, note.access]);

    const freeLeft = Math.max(0, note.free_pages - page);

    return (
        <AppLayout
            breadcrumbs={[
                { title: t('notes.title'), href: '/student/notes' },
                { title: note.title, href: `/student/notes/${note.id}` },
            ]}
        >
            <Head title={note.title} />
            <div className="mx-auto flex w-full max-w-[100rem] flex-col gap-3 p-2 sm:p-4">
                {/* One compact row leaves the height to the page itself. */}
                <div className="flex items-center gap-2">
                    <Button asChild variant="ghost" size="icon">
                        <Link
                            href="/student/notes"
                            aria-label={t('notes.reader.back')}
                            title={t('notes.reader.back')}
                        >
                            <ArrowLeft />
                        </Link>
                    </Button>
                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-lg font-semibold">
                            {note.title}
                        </h1>
                        {note.description && (
                            <p
                                className="truncate text-xs text-muted-foreground"
                                title={note.description}
                            >
                                {note.description}
                            </p>
                        )}
                    </div>
                    <NoteAccessBadge note={note} />
                </div>

                {pending && !note.access && (
                    <div
                        role="status"
                        className="flex items-center gap-2 rounded-lg border p-3 text-sm"
                    >
                        <Clock className="h-4 w-4 shrink-0" />
                        {t('notes.payment.pending_banner')}
                    </div>
                )}

                <div
                    className={cn(
                        'flex flex-col gap-2',
                        full &&
                            'fixed inset-0 z-40 bg-background px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]',
                    )}
                >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="min-w-0">
                            {full && (
                                <p className="truncate font-semibold">
                                    {note.title}
                                </p>
                            )}
                            <span className="font-medium" aria-live="polite">
                                {t('notes.reader.page_of', {
                                    page,
                                    total: note.total_pages,
                                })}
                            </span>
                            {!note.access && note.locked_pages > 0 && (
                                <span className="text-muted-foreground">
                                    {' · '}
                                    {locked
                                        ? t('notes.reader.premium_page')
                                        : `${t('notes.reader.free_page')} · ${tc('notes.reader.free_remaining', freeLeft)}`}
                                </span>
                            )}
                        </div>
                        <div className="ml-auto flex items-center gap-1">
                            {full && !locked && (
                                <>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setZoom((z) => Math.max(1, z - 0.5))
                                        }
                                        disabled={zoom === 1}
                                        aria-label={t('notes.reader.zoom_out')}
                                        title={t('notes.reader.zoom_out')}
                                    >
                                        <ZoomOut />
                                    </Button>
                                    <span className="w-11 text-center text-xs tabular-nums">
                                        {zoom * 100}%
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            setZoom((z) => Math.min(3, z + 0.5))
                                        }
                                        disabled={zoom === 3}
                                        aria-label={t('notes.reader.zoom_in')}
                                        title={t('notes.reader.zoom_in')}
                                    >
                                        <ZoomIn />
                                    </Button>
                                </>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={full ? closeFull : openFull}
                            >
                                {full ? <Minimize /> : <Maximize />}
                                {full
                                    ? t('notes.reader.exit_full_screen')
                                    : t('notes.reader.full_screen')}
                            </Button>
                        </div>
                    </div>

                    <div
                        ref={stage}
                        className={cn(
                            'rounded-xl border bg-muted',
                            full
                                ? 'min-h-0 flex-1 overflow-auto'
                                : 'overflow-hidden',
                        )}
                        onTouchStart={(e) => {
                            // Swiping turns the page, unless zoomed in to pan.
                            swipe.current =
                                zoom === 1 && e.touches.length === 1
                                    ? {
                                          x: e.touches[0].clientX,
                                          y: e.touches[0].clientY,
                                      }
                                    : null;
                        }}
                        onTouchEnd={(e) => {
                            if (!swipe.current) {
                                return;
                            }

                            const x =
                                e.changedTouches[0].clientX - swipe.current.x;
                            const y =
                                e.changedTouches[0].clientY - swipe.current.y;
                            swipe.current = null;

                            if (
                                Math.abs(x) > 60 &&
                                Math.abs(x) > Math.abs(y) * 1.5
                            ) {
                                go(page + (x < 0 ? 1 : -1));
                            }
                        }}
                    >
                        {locked ? (
                            <div className="flex min-h-full flex-col items-center justify-center gap-4 bg-card p-6 text-center">
                                <div className="rounded-full bg-muted p-4">
                                    <Lock className="h-6 w-6" />
                                </div>
                                <h2 className="text-lg font-semibold">
                                    {t('notes.locked.title')}
                                </h2>
                                <p className="max-w-md text-sm text-muted-foreground">
                                    {tc(
                                        'notes.locked.message',
                                        note.locked_pages,
                                    )}
                                </p>
                                <p className="text-sm">
                                    <span className="font-medium">
                                        {note.title}
                                    </span>
                                    <br />
                                    {t('notes.locked.price')}:{' '}
                                    <strong>
                                        {note.price.toLocaleString()}{' '}
                                        {note.currency}
                                    </strong>
                                    <br />
                                    <span className="text-muted-foreground">
                                        MTN MoMo · Airtel Money
                                    </span>
                                </p>
                                {note.can_purchase ? (
                                    <NotePurchaseDialog note={note} />
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        {t('notes.locked.unavailable')}
                                    </p>
                                )}
                            </div>
                        ) : failed === page ? (
                            <p className="p-10 text-center text-sm">
                                {t('notes.reader.load_error')}
                            </p>
                        ) : (
                            <div
                                className={cn(full && zoom === 1 && 'h-full')}
                                style={
                                    zoom > 1
                                        ? { width: `${zoom * 100}%` }
                                        : undefined
                                }
                            >
                                <img
                                    key={`${note.id}-${page}`}
                                    src={`/student/notes/${note.id}/pages/${page}`}
                                    alt={t('notes.reader.page_alt', {
                                        title: note.title,
                                        page,
                                    })}
                                    onError={() => setFailed(page)}
                                    onClick={full ? undefined : openFull}
                                    draggable={false}
                                    onContextMenu={(e) => e.preventDefault()}
                                    className={cn(
                                        'mx-auto w-full object-contain select-none',
                                        full
                                            ? zoom === 1 && 'h-full'
                                            : 'max-h-[calc(100dvh-15.5rem)] min-h-40 cursor-zoom-in',
                                    )}
                                />
                            </div>
                        )}
                    </div>

                    {full && !locked && (
                        <p className="hidden text-center text-xs text-muted-foreground max-sm:portrait:block">
                            {t('notes.reader.rotate_hint')}
                        </p>
                    )}

                    <div className="flex items-center justify-between gap-2">
                        <Button
                            variant="outline"
                            onClick={() => go(page - 1)}
                            disabled={page === 1}
                        >
                            <ChevronLeft />
                            {t('notes.reader.previous')}
                        </Button>
                        <Button
                            onClick={() => go(page + 1)}
                            disabled={page === note.total_pages}
                        >
                            {t('notes.reader.next')}
                            <ChevronRight />
                        </Button>
                    </div>
                </div>

                <nav className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                    {Array.from(
                        { length: note.total_pages },
                        (_, i) => i + 1,
                    ).map((n) => (
                        <button
                            key={n}
                            type="button"
                            onClick={() => go(n)}
                            aria-label={t('notes.reader.go_to', { page: n })}
                            aria-current={n === page ? 'page' : undefined}
                            className={cn(
                                'flex h-8 min-w-9 items-center justify-center gap-0.5 rounded-md border px-1.5 text-xs',
                                n === page
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-accent',
                                isLocked(n) &&
                                    n !== page &&
                                    'text-muted-foreground',
                            )}
                        >
                            {isLocked(n) && <Lock className="h-3 w-3" />}
                            {n}
                        </button>
                    ))}
                </nav>
            </div>
        </AppLayout>
    );
}
