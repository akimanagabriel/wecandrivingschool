import { confirmDialog } from '@/components/confirm-dialog';
import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import Heading from '@/components/heading';
import PurchaseConfirmDialog from '@/components/purchase-confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';

type Row = {
    id: number;
    user_id: number;
    user_name: string;
    user_email: string;
    note_title: string;
    amount: number;
    currency: string;
    payment_method: 'mtn_momo' | 'airtel_money';
    phone: string | null;
    reference: string;
    transaction_id: string | null;
    status: 'pending' | 'completed' | 'failed';
    revoked: boolean;
    date: string;
};

type Props = {
    purchases: {
        data: Row[];
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    notes: { id: number; title: string }[];
    revenue: number;
    filters: Record<string, string | number | null | undefined>;
};

const field = 'h-9 rounded-md border bg-background px-3 text-sm';

export default function NotePurchases({
    purchases,
    notes,
    revenue,
    filters,
}: Props) {
    const { t, formatDate } = useTranslation();
    const [values, setValues] = useState({
        from: String(filters.from ?? ''),
        to: String(filters.to ?? ''),
        note: String(filters.note ?? ''),
        student: String(filters.student ?? ''),
        method: String(filters.method ?? ''),
        status: String(filters.status ?? ''),
    });
    const [confirming, setConfirming] = useState<Row | null>(null);
    const set = (key: keyof typeof values, value: string) =>
        setValues((v) => ({ ...v, [key]: value }));

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            '/admin/notes/purchases',
            Object.fromEntries(Object.entries(values).filter(([, v]) => v)),
            { preserveState: true },
        );
    };

    const act = (row: Row, action: string) =>
        router.post(
            `/admin/notes/purchases/${row.id}/${action}`,
            {},
            { preserveScroll: true },
        );

    const revoke = async (row: Row) => {
        const name = { name: row.user_name };

        if (
            await confirmDialog({
                title: t('admin.dialogs.remove_purchase_title', name),
                message: t('admin.dialogs.remove_purchase_message', name),
                points: [
                    t('admin.dialogs.remove_purchase_p1'),
                    t('admin.dialogs.remove_purchase_p2'),
                    t('admin.dialogs.remove_purchase_p3'),
                ],
                action: t('admin.dialogs.remove_purchase_action'),
                danger: true,
            })
        ) {
            act(row, 'revoke');
        }
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: t('admin.common.admin'), href: '/admin' },
                { title: t('notes_admin.title'), href: '/admin/notes' },
                {
                    title: t('notes_admin.purchases.title'),
                    href: '/admin/notes/purchases',
                },
            ]}
        >
            <Head title={t('notes_admin.purchases.title')} />
            <div className="flex flex-col gap-4 p-4 md:p-6">
                <Heading title={t('notes_admin.purchases.title')} />
                <p className="text-sm">
                    {t('notes_admin.purchases.revenue')}:{' '}
                    <strong>{revenue.toLocaleString()} RWF</strong>
                </p>

                <form
                    onSubmit={submit}
                    className="flex flex-wrap items-end gap-2"
                >
                    {(['from', 'to'] as const).map((key) => (
                        <label key={key} className="grid gap-1 text-xs">
                            {t(`notes_admin.purchases.${key}`)}
                            <input
                                type="date"
                                className={field}
                                value={values[key]}
                                onChange={(e) => set(key, e.target.value)}
                            />
                        </label>
                    ))}
                    <select
                        className={`${field} max-w-56`}
                        value={values.note}
                        onChange={(e) => set('note', e.target.value)}
                        aria-label={t('notes_admin.purchases.note')}
                    >
                        <option value="">
                            {t('notes_admin.purchases.all_notes')}
                        </option>
                        {notes.map((n) => (
                            <option key={n.id} value={n.id}>
                                {n.title}
                            </option>
                        ))}
                    </select>
                    <Input
                        className="max-w-56"
                        value={values.student}
                        onChange={(e) => set('student', e.target.value)}
                        placeholder={t('notes_admin.purchases.student')}
                        aria-label={t('notes_admin.purchases.student')}
                    />
                    <select
                        className={field}
                        value={values.method}
                        onChange={(e) => set('method', e.target.value)}
                        aria-label={t('notes_admin.purchases.method')}
                    >
                        <option value="">
                            {t('notes_admin.purchases.all_methods')}
                        </option>
                        <option value="mtn_momo">MTN MoMo</option>
                        <option value="airtel_money">Airtel Money</option>
                    </select>
                    <select
                        className={field}
                        value={values.status}
                        onChange={(e) => set('status', e.target.value)}
                        aria-label={t('notes_admin.purchases.status')}
                    >
                        <option value="">
                            {t('notes_admin.all_statuses')}
                        </option>
                        {(['pending', 'completed', 'failed'] as const).map(
                            (s) => (
                                <option key={s} value={s}>
                                    {t(`notes.history.status.${s}`)}
                                </option>
                            ),
                        )}
                    </select>
                    <Button type="submit" variant="outline">
                        {t('notes_admin.filter')}
                    </Button>
                </form>

                <Card className="py-0">
                    <CardContent className="divide-y p-0">
                        {purchases.data.length === 0 && (
                            <p className="p-8 text-center text-sm text-muted-foreground">
                                {t('notes_admin.purchases.empty')}
                            </p>
                        )}
                        {purchases.data.map((p) => (
                            <div
                                key={p.id}
                                className="grid gap-3 p-4 text-sm md:grid-cols-[1.4fr_1.4fr_1fr_auto]"
                            >
                                <div>
                                    <Link
                                        href={`/admin/users/${p.user_id}`}
                                        className="font-medium hover:underline"
                                    >
                                        {p.user_name}
                                    </Link>
                                    <p className="text-xs break-all text-muted-foreground">
                                        {p.user_email}
                                    </p>
                                </div>
                                <div>
                                    <p className="font-medium">
                                        {p.note_title}
                                    </p>
                                    <p className="text-xs break-all text-muted-foreground">
                                        {t('notes_admin.purchases.reference')}:{' '}
                                        {p.reference}
                                        {p.transaction_id &&
                                            ` · ${p.transaction_id}`}
                                    </p>
                                </div>
                                <div>
                                    <p className="font-medium">
                                        {p.amount.toLocaleString()} {p.currency}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {p.payment_method === 'mtn_momo'
                                            ? 'MTN MoMo'
                                            : 'Airtel Money'}{' '}
                                        · {formatDate(p.date, 'datetime')}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                        variant={
                                            p.revoked || p.status === 'failed'
                                                ? 'destructive'
                                                : p.status === 'completed'
                                                  ? 'success'
                                                  : 'secondary'
                                        }
                                    >
                                        {p.revoked
                                            ? t('notes_admin.purchases.revoked')
                                            : t(
                                                  `notes.history.status.${p.status}`,
                                              )}
                                    </Badge>
                                    {p.status !== 'completed' && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setConfirming(p)}
                                        >
                                            {t('notes_admin.purchases.confirm')}
                                        </Button>
                                    )}
                                    {p.status === 'pending' && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => act(p, 'fail')}
                                        >
                                            {t('notes_admin.purchases.fail')}
                                        </Button>
                                    )}
                                    {p.status === 'completed' &&
                                        (p.revoked ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    act(p, 'restore')
                                                }
                                            >
                                                {t(
                                                    'notes_admin.purchases.restore',
                                                )}
                                            </Button>
                                        ) : (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => revoke(p)}
                                            >
                                                {t(
                                                    'notes_admin.purchases.revoke',
                                                )}
                                            </Button>
                                        ))}
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-2">
                    {(
                        [
                            [purchases.prev_page_url, 'previous'],
                            [purchases.next_page_url, 'next'],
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
                {confirming && (
                    <PurchaseConfirmDialog
                        key={confirming.id}
                        purchase={confirming}
                        onClose={() => setConfirming(null)}
                    />
                )}
            </div>
        </AppLayout>
    );
}
