import { confirmDialog } from '@/components/confirm-dialog';
import { Head, Link, router } from '@inertiajs/react';
import { Eye, Pencil, Plus, Settings, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import Heading from '@/components/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';

type Row = {
    id: number;
    title: string;
    category: string | null;
    total_pages: number;
    free_pages: number;
    paid_pages: number;
    price: number;
    status: 'draft' | 'published';
    purchases_count: number;
    revenue: number;
};

type Props = {
    notes: {
        data: Row[];
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: { search?: string; status?: string; category?: string };
    categories: string[];
    currency: string;
    stats: {
        total: number;
        published: number;
        draft: number;
        purchases: number;
        revenue: number;
        granted_students: number;
    };
    topNotes: { id: number; title: string; sales: number }[];
    recentPurchases: {
        id: number;
        user_name: string;
        note_title: string;
        amount: number;
        paid_at: string;
    }[];
    grantedStudents: { id: number; name: string; email: string }[];
};

const select = 'h-9 rounded-md border bg-background px-3 text-sm';

export default function AdminNotes({
    notes,
    filters,
    categories,
    currency,
    stats,
    topNotes,
    recentPurchases,
    grantedStudents,
}: Props) {
    const { t, formatDate } = useTranslation();
    const [search, setSearch] = useState(filters.search ?? '');
    const money = (value: number) => `${value.toLocaleString()} ${currency}`;

    const apply = (next: Record<string, string>) =>
        router.get(
            '/admin/notes',
            { ...filters, search, ...next },
            { preserveState: true, replace: true },
        );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        apply({});
    };

    const lists = [
        {
            title: t('notes_admin.top'),
            rows: topNotes.map((n) => ({
                key: n.id,
                main: n.title,
                side: String(n.sales),
                href: `/admin/notes/${n.id}/purchases`,
            })),
        },
        {
            title: t('notes_admin.recent'),
            rows: recentPurchases.map((p) => ({
                key: p.id,
                main: `${p.user_name} · ${p.note_title}`,
                side: `${money(p.amount)} · ${formatDate(p.paid_at)}`,
                href: '/admin/notes/purchases',
            })),
        },
        {
            title: t('notes_admin.granted_list'),
            rows: grantedStudents.map((s) => ({
                key: s.id,
                main: s.name,
                side: s.email,
                href: `/admin/users/${s.id}`,
            })),
        },
    ];

    return (
        <AppLayout
            breadcrumbs={[
                { title: t('admin.common.admin'), href: '/admin' },
                { title: t('notes_admin.title'), href: '/admin/notes' },
            ]}
        >
            <Head title={t('notes_admin.title')} />
            <div className="flex flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <Heading
                        title={t('notes_admin.title')}
                        description={t('notes_admin.description')}
                    />
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <Link href="/admin/notes/settings">
                                <Settings />
                                {t('notes_admin.settings_button')}
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/admin/notes/purchases">
                                {t('notes_admin.purchases_button')}
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href="/admin/notes/create">
                                <Plus />
                                {t('notes_admin.new')}
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
                    {(
                        [
                            [t('notes_admin.stats.total'), stats.total],
                            [t('notes_admin.stats.published'), stats.published],
                            [t('notes_admin.stats.draft'), stats.draft],
                            [t('notes_admin.stats.purchases'), stats.purchases],
                            [
                                t('notes_admin.stats.revenue'),
                                money(stats.revenue),
                            ],
                            [
                                t('notes_admin.stats.granted'),
                                stats.granted_students,
                            ],
                        ] as const
                    ).map(([label, value]) => (
                        <Card key={label}>
                            <CardContent>
                                <p className="text-xs text-muted-foreground">
                                    {label}
                                </p>
                                <p className="mt-1 text-xl font-bold">
                                    {value}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <form onSubmit={submit} className="flex flex-wrap gap-2">
                    <Input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('notes_admin.search')}
                        aria-label={t('notes_admin.search')}
                        className="max-w-xs"
                    />
                    <select
                        className={select}
                        value={filters.status ?? ''}
                        onChange={(e) => apply({ status: e.target.value })}
                        aria-label={t('notes_admin.table.status')}
                    >
                        <option value="">
                            {t('notes_admin.all_statuses')}
                        </option>
                        <option value="published">
                            {t('notes_admin.status.published')}
                        </option>
                        <option value="draft">
                            {t('notes_admin.status.draft')}
                        </option>
                    </select>
                    <select
                        className={select}
                        value={filters.category ?? ''}
                        onChange={(e) => apply({ category: e.target.value })}
                        aria-label={t('notes_admin.all_categories')}
                    >
                        <option value="">
                            {t('notes_admin.all_categories')}
                        </option>
                        {categories.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                    <Button type="submit" variant="outline">
                        {t('notes_admin.filter')}
                    </Button>
                </form>

                <Card className="py-0">
                    <CardContent className="overflow-x-auto p-0">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                                <tr>
                                    {(
                                        [
                                            'title',
                                            'pages',
                                            'price',
                                            'status',
                                            'sales',
                                            'revenue',
                                            'actions',
                                        ] as const
                                    ).map((key) => (
                                        <th
                                            key={key}
                                            className="px-4 py-3 font-medium"
                                        >
                                            {t(`notes_admin.table.${key}`)}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {notes.data.map((n) => (
                                    <tr key={n.id}>
                                        <td className="min-w-48 px-4 py-3">
                                            <p className="font-medium">
                                                {n.title}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {n.category}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            {n.total_pages} ({n.free_pages} /{' '}
                                            {n.paid_pages})
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            {money(n.price)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                variant={
                                                    n.status === 'published'
                                                        ? 'success'
                                                        : 'secondary'
                                                }
                                            >
                                                {t(
                                                    `notes_admin.status.${n.status}`,
                                                )}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/admin/notes/${n.id}/purchases`}
                                                className="underline"
                                            >
                                                {n.purchases_count}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            {money(n.revenue)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    asChild
                                                    size="icon"
                                                    variant="ghost"
                                                >
                                                    <Link
                                                        href={`/student/notes/${n.id}`}
                                                        aria-label={t(
                                                            'notes_admin.actions.preview',
                                                        )}
                                                        title={t(
                                                            'notes_admin.actions.preview',
                                                        )}
                                                    >
                                                        <Eye />
                                                    </Link>
                                                </Button>
                                                <Button
                                                    asChild
                                                    size="icon"
                                                    variant="ghost"
                                                >
                                                    <Link
                                                        href={`/admin/notes/${n.id}/edit`}
                                                        aria-label={t(
                                                            'notes_admin.actions.edit',
                                                        )}
                                                        title={t(
                                                            'notes_admin.actions.edit',
                                                        )}
                                                    >
                                                        <Pencil />
                                                    </Link>
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        router.post(
                                                            `/admin/notes/${n.id}/toggle-publish`,
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    {n.status === 'published'
                                                        ? t(
                                                              'notes_admin.actions.unpublish',
                                                          )
                                                        : t(
                                                              'notes_admin.actions.publish',
                                                          )}
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    aria-label={t(
                                                        'notes_admin.actions.delete',
                                                    )}
                                                    title={t(
                                                        'notes_admin.actions.delete',
                                                    )}
                                                    onClick={async () => {
                                                        if (
                                                            await confirmDialog(
                                                                {
                                                                    title: t(
                                                                        'admin.dialogs.delete_note_title',
                                                                        {
                                                                            title: n.title,
                                                                        },
                                                                    ),
                                                                    message: t(
                                                                        'admin.dialogs.delete_note_message',
                                                                        {
                                                                            title: n.title,
                                                                        },
                                                                    ),
                                                                    points: [
                                                                        t(
                                                                            'admin.dialogs.delete_note_p1',
                                                                        ),
                                                                        t(
                                                                            'admin.dialogs.delete_note_p2',
                                                                        ),
                                                                        t(
                                                                            'admin.dialogs.delete_note_p3',
                                                                        ),
                                                                    ],
                                                                    action: t(
                                                                        'admin.dialogs.delete_note_action',
                                                                    ),
                                                                    danger: true,
                                                                },
                                                            )
                                                        ) {
                                                            router.delete(
                                                                `/admin/notes/${n.id}`,
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            );
                                                        }
                                                    }}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {notes.data.length === 0 && (
                            <p className="p-8 text-center text-sm text-muted-foreground">
                                {t('notes_admin.empty')}
                            </p>
                        )}
                    </CardContent>
                </Card>

                {(notes.prev_page_url || notes.next_page_url) && (
                    <div className="flex justify-end gap-2">
                        {(
                            [
                                [notes.prev_page_url, 'previous'],
                                [notes.next_page_url, 'next'],
                            ] as const
                        ).map(([url, key]) => (
                            <Button
                                key={key}
                                variant="outline"
                                size="sm"
                                disabled={!url}
                                onClick={() => url && router.visit(url)}
                            >
                                {t(`notes_admin.purchases.${key}`)}
                            </Button>
                        ))}
                    </div>
                )}

                <div className="grid gap-4 lg:grid-cols-3">
                    {lists.map((list) => (
                        <Card key={list.title}>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {list.title}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {list.rows.length === 0 && (
                                    <p className="text-sm text-muted-foreground">
                                        {t('notes_admin.none')}
                                    </p>
                                )}
                                {list.rows.map((row) => (
                                    <Link
                                        key={row.key}
                                        href={row.href}
                                        className="block text-sm hover:underline"
                                    >
                                        <span className="block font-medium">
                                            {row.main}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {row.side}
                                        </span>
                                    </Link>
                                ))}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
