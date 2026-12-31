import { Head, Link, router } from '@inertiajs/react';
import { BookOpen, Lock, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import Heading from '@/components/heading';
import NoteAccessBadge from '@/components/note-access-badge';
import SlipDownload from '@/components/slip-download';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';
import type { NoteSummary } from '@/types/notes';
import type { TranslationKey } from '@/types/translation-keys';

type Purchase = {
    id: number;
    note_id: number;
    note_title: string;
    amount: number;
    slip_url: string | null;
    currency: string;
    status: 'pending' | 'completed' | 'failed' | 'revoked';
    date: string;
};

type Props = {
    notes: NoteSummary[];
    categories: string[];
    filters: { search: string; category: string };
    enabled: boolean;
    history: Purchase[];
};

const statusLabels: Record<Purchase['status'], TranslationKey> = {
    pending: 'notes.history.status.pending',
    completed: 'notes.history.status.completed',
    failed: 'notes.history.status.failed',
    revoked: 'notes.history.status.revoked',
};

export default function NotesIndex({
    notes,
    categories,
    filters,
    enabled,
    history,
}: Props) {
    const { t, tc, formatDate } = useTranslation();
    const [search, setSearch] = useState(filters.search);

    const apply = (next: { search?: string; category?: string }) =>
        router.get(
            '/student/notes',
            { search, category: filters.category, ...next },
            { preserveState: true, replace: true },
        );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        apply({});
    };

    return (
        <AppLayout
            breadcrumbs={[{ title: t('notes.title'), href: '/student/notes' }]}
        >
            <Head title={t('notes.title')} />
            <div className="flex flex-col gap-6 p-4 md:p-6">
                <Heading
                    title={t('notes.title')}
                    description={t('notes.description')}
                />

                {!enabled && (
                    <p className="text-sm text-muted-foreground">
                        {t('notes.disabled')}
                    </p>
                )}

                <form onSubmit={submit} className="flex flex-wrap gap-2">
                    <Input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('notes.search')}
                        aria-label={t('notes.search')}
                        className="max-w-xs"
                    />
                    <select
                        value={filters.category}
                        onChange={(e) => apply({ category: e.target.value })}
                        className="h-9 rounded-md border bg-background px-3 text-sm"
                        aria-label={t('notes.all_categories')}
                    >
                        <option value="">{t('notes.all_categories')}</option>
                        {categories.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                    <Button type="submit" variant="outline">
                        {t('notes.search_button')}
                    </Button>
                </form>

                {notes.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                        {t('notes.empty')}
                    </p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {notes.map((note) => (
                            <Card
                                key={note.id}
                                className="overflow-hidden pt-0"
                            >
                                <img
                                    src={`/student/notes/${note.id}/cover`}
                                    alt=""
                                    loading="lazy"
                                    className="aspect-video w-full border-b bg-muted object-contain"
                                />
                                <CardContent className="flex flex-1 flex-col gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <NoteAccessBadge note={note} />
                                        {note.is_featured && (
                                            <Badge variant="outline">
                                                <Star />
                                                {t('notes.badge.featured')}
                                            </Badge>
                                        )}
                                        {note.category && (
                                            <span className="text-xs text-muted-foreground">
                                                {note.category}
                                            </span>
                                        )}
                                    </div>
                                    <h2 className="font-semibold">
                                        {note.title}
                                    </h2>
                                    <p className="line-clamp-2 text-sm text-muted-foreground">
                                        {note.description}
                                    </p>
                                    <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                                        <span>
                                            {tc(
                                                'notes.card.pages',
                                                note.total_pages,
                                            )}
                                        </span>
                                        <span>
                                            {tc(
                                                'notes.card.free_pages',
                                                note.access
                                                    ? note.total_pages
                                                    : note.free_pages,
                                            )}
                                        </span>
                                        {!note.access &&
                                            note.locked_pages > 0 && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Lock className="h-3 w-3" />
                                                    {tc(
                                                        'notes.card.locked_pages',
                                                        note.locked_pages,
                                                    )}
                                                </span>
                                            )}
                                    </div>
                                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                                        <span className="font-semibold">
                                            {!note.access &&
                                                note.locked_pages > 0 &&
                                                `${note.price.toLocaleString()} ${note.currency}`}
                                        </span>
                                        <Button asChild size="sm">
                                            <Link
                                                href={`/student/notes/${note.id}`}
                                            >
                                                <BookOpen />
                                                {note.access ||
                                                note.locked_pages === 0
                                                    ? t('notes.card.read')
                                                    : t('notes.card.preview')}
                                            </Link>
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {history.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('notes.history.title')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="divide-y">
                            {history.map((p) => (
                                <div
                                    key={p.id}
                                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                                >
                                    <div>
                                        <Link
                                            href={`/student/notes/${p.note_id}`}
                                            className="text-sm font-medium hover:underline"
                                        >
                                            {p.note_title}
                                        </Link>
                                        <p className="text-xs text-muted-foreground">
                                            {p.amount.toLocaleString()}{' '}
                                            {p.currency} · {formatDate(p.date)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge
                                            variant={
                                                p.status === 'completed'
                                                    ? 'success'
                                                    : p.status === 'pending'
                                                      ? 'secondary'
                                                      : 'destructive'
                                            }
                                        >
                                            {t(statusLabels[p.status])}
                                        </Badge>
                                        {p.slip_url && (
                                            <SlipDownload href={p.slip_url} />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
