import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Clock,
    Lock,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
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
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [go, page]);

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
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 md:p-6">
                <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="self-start"
                >
                    <Link href="/student/notes">
                        <ArrowLeft />
                        {t('notes.reader.back')}
                    </Link>
                </Button>

                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                        <h1 className="text-xl font-semibold">{note.title}</h1>
                        {note.description && (
                            <p className="text-sm text-muted-foreground">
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

                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium" aria-live="polite">
                        {t('notes.reader.page_of', {
                            page,
                            total: note.total_pages,
                        })}
                    </span>
                    {!note.access && note.locked_pages > 0 && (
                        <span className="text-muted-foreground">
                            {locked
                                ? t('notes.reader.premium_page')
                                : `${t('notes.reader.free_page')} · ${tc('notes.reader.free_remaining', freeLeft)}`}
                        </span>
                    )}
                </div>

                <div className="overflow-hidden rounded-xl border bg-muted">
                    {locked ? (
                        <div className="flex min-h-72 flex-col items-center justify-center gap-4 bg-card p-6 text-center md:min-h-112">
                            <div className="rounded-full bg-muted p-4">
                                <Lock className="h-6 w-6" />
                            </div>
                            <h2 className="text-lg font-semibold">
                                {t('notes.locked.title')}
                            </h2>
                            <p className="max-w-md text-sm text-muted-foreground">
                                {tc('notes.locked.message', note.locked_pages)}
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
                        <img
                            key={`${note.id}-${page}`}
                            src={`/student/notes/${note.id}/pages/${page}`}
                            alt={t('notes.reader.page_alt', {
                                title: note.title,
                                page,
                            })}
                            onError={() => setFailed(page)}
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className="mx-auto max-h-[80vh] min-h-40 w-full object-contain"
                        />
                    )}
                </div>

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
