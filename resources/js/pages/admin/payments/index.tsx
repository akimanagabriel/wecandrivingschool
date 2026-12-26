import { confirmDialog } from '@/components/confirm-dialog';
import { useState } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import {
    CreditCard,
    DollarSign,
    RotateCcw,
    Search,
    CheckCircle,
    Clock,
    XCircle,
    AlertCircle,
    TrendingUp,
    ChevronLeft,
    ChevronRight,
    SlidersHorizontal,
} from 'lucide-react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type { TranslationKey } from '@/types/translation-keys';
import type {
    AdminPaymentRow,
    PaginatedData,
    WeCanPageProps,
} from '@/types/wecan';

type Totals = { total: number; thisMonth: number; pending: number };
type Props = WeCanPageProps<{
    payments: PaginatedData<AdminPaymentRow>;
    totals: Totals;
    noteTotals: { total: number; count: number };
    filters: { search?: string; status?: string; method?: string };
}>;

const statusConfig = {
    completed: {
        label: 'billing.status.completed' as TranslationKey,
        variant: 'default' as const,
        icon: CheckCircle,
        dot: 'bg-emerald-500',
        text: 'text-emerald-700 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
        border: 'border-emerald-200 dark:border-emerald-800',
    },
    pending: {
        label: 'billing.status.pending' as TranslationKey,
        variant: 'secondary' as const,
        icon: Clock,
        dot: 'bg-amber-500',
        text: 'text-amber-700 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/40',
        border: 'border-amber-200 dark:border-amber-800',
    },
    failed: {
        label: 'billing.status.failed' as TranslationKey,
        variant: 'destructive' as const,
        icon: XCircle,
        dot: 'bg-red-500',
        text: 'text-red-700 dark:text-red-400',
        bg: 'bg-red-50 dark:bg-red-950/40',
        border: 'border-red-200 dark:border-red-800',
    },
    refunded: {
        label: 'billing.status.refunded' as TranslationKey,
        variant: 'outline' as const,
        icon: AlertCircle,
        dot: 'bg-slate-400',
        text: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-50 dark:bg-slate-900/40',
        border: 'border-slate-200 dark:border-slate-700',
    },
};

const methodKeys: Record<string, TranslationKey> = {
    mtn_momo: 'billing.method.mtn_momo',
    airtel_money: 'billing.method.airtel_money',
    stripe: 'billing.method.stripe',
    cash: 'billing.method.cash',
    admin_grant: 'billing.method.admin_grant',
};

const methodOptions: [string, TranslationKey][] = [
    ['mtn_momo', 'billing.method_option.mtn_momo'],
    ['airtel_money', 'billing.method_option.airtel_money'],
    ['stripe', 'billing.method_option.stripe'],
    ['cash', 'billing.method_option.cash'],
];

const columns: (TranslationKey | '')[] = [
    'billing.payments.student',
    'billing.payments.amount',
    'billing.payments.method',
    'billing.payments.status',
    'billing.payments.transaction_id',
    'billing.payments.date',
    '',
];

const statsCards = (totals: Totals) => [
    {
        label: 'billing.payments.total_revenue' as TranslationKey,
        value: `${Number(totals.total).toLocaleString()} RWF`,
        icon: DollarSign,
        iconBg: 'bg-emerald-100 dark:bg-emerald-950/60',
        iconColor: 'text-emerald-600',
        sublabelKey: 'billing.payments.all_time' as TranslationKey,
    },
    {
        label: 'billing.payments.this_month' as TranslationKey,
        value: `${Number(totals.thisMonth).toLocaleString()} RWF`,
        icon: TrendingUp,
        iconBg: 'bg-blue-100 dark:bg-blue-950/60',
        iconColor: 'text-blue-600',
        sublabelKey: null,
    },
    {
        label: 'billing.payments.pending_payments' as TranslationKey,
        value: totals.pending,
        icon: RotateCcw,
        iconBg: 'bg-amber-100 dark:bg-amber-950/60',
        iconColor: 'text-amber-600',
        sublabelKey: 'billing.payments.awaiting' as TranslationKey,
    },
];

export default function PaymentsIndex({
    payments,
    totals,
    noteTotals,
    filters,
}: Props) {
    const { t, formatDate, locale } = useTranslation();
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('billing.admin'), href: '/admin' },
        { title: t('billing.payments.title'), href: '/admin/payments' },
    ];
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [method, setMethod] = useState(filters.method ?? '');

    const apply = () =>
        router.get(
            '/admin/payments',
            { search, status, method },
            { preserveState: true },
        );

    const getExportUrl = () => {
        const params = new URLSearchParams();

        if (search) params.set('search', search);
        if (status) params.set('status', status);
        if (method) params.set('method', method);

        const query = params.toString();
        return `/admin/payments/report${query ? `?${query}` : ''}`;
    };

    const refund = async (id: number) => {
        if (
            await confirmDialog({
                title: t('admin.dialogs.refund_title'),
                message: t('admin.dialogs.refund_message'),
                points: [
                    t('admin.dialogs.refund_p1'),
                    t('admin.dialogs.refund_p2'),
                    t('admin.dialogs.refund_p3'),
                ],
                action: t('admin.dialogs.refund_action'),
                danger: true,
            })
        ) {
            router.post(`/admin/payments/${id}/refund`);
        }
    };

    const clearFilters = () => {
        setSearch('');
        setStatus('');
        setMethod('');
        router.get('/admin/payments', {}, { preserveState: true });
    };

    const hasFilters = search || status || method;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('billing.payments.title')} />

            <div className="flex flex-col gap-6 p-4 md:p-6">
                <Heading
                    title={t('billing.payments.title')}
                    description={t('billing.payments.description')}
                />

                {/* Stats row */}
                <div className="grid gap-4 sm:grid-cols-3">
                    {statsCards(totals).map((s) => (
                        <Card
                            key={s.label}
                            className="overflow-hidden border-0 shadow-sm ring-1 ring-border/60"
                        >
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                                            {t(s.label)}
                                        </p>
                                        <p className="mt-1.5 truncate text-2xl font-bold tabular-nums">
                                            {s.value}
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {s.sublabelKey
                                                ? t(s.sublabelKey)
                                                : formatDate(
                                                      new Date(),
                                                      'month',
                                                  )}
                                        </p>
                                    </div>
                                    <div
                                        className={cn(
                                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                                            s.iconBg,
                                        )}
                                    >
                                        <s.icon
                                            className={cn(
                                                'h-5 w-5',
                                                s.iconColor,
                                            )}
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Card className="border-0 shadow-sm ring-1 ring-border/60">
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div>
                            <p className="text-sm font-semibold">
                                {t('notes_admin.payments_card.title')}:{' '}
                                {noteTotals.total.toLocaleString()} RWF
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {t('notes_admin.payments_card.description', {
                                    count: noteTotals.count,
                                })}
                            </p>
                        </div>
                        <Button asChild variant="outline" size="sm">
                            <Link href="/admin/notes/purchases">
                                {t('notes_admin.payments_card.view')}
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                {/* Filters bar */}
                <Card className="border-0 shadow-sm ring-1 ring-border/60">
                    <CardContent className="p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                {t('billing.payments.filters')}
                            </div>
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="h-9 pl-9 text-sm"
                                    placeholder={t(
                                        'billing.payments.search_placeholder',
                                    )}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' && apply()
                                    }
                                />
                            </div>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                            >
                                <option value="">
                                    {t('billing.payments.all_statuses')}
                                </option>
                                {[
                                    'pending',
                                    'completed',
                                    'failed',
                                    'refunded',
                                ].map((s) => (
                                    <option
                                        key={s}
                                        value={s}
                                        className="capitalize"
                                    >
                                        {t(
                                            statusConfig[
                                                s as keyof typeof statusConfig
                                            ].label,
                                        )}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={method}
                                onChange={(e) => setMethod(e.target.value)}
                                className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                            >
                                <option value="">
                                    {t('billing.payments.all_methods')}
                                </option>
                                {methodOptions.map(([m, key]) => (
                                    <option key={m} value={m}>
                                        {t(key)}
                                    </option>
                                ))}
                            </select>
                            <div className="flex shrink-0 flex-wrap gap-2">
                                <Button
                                    size="sm"
                                    className="h-9"
                                    onClick={apply}
                                >
                                    {t('billing.payments.apply')}
                                </Button>
                                <a
                                    href={getExportUrl()}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                                >
                                    {t('billing.payments.export_pdf')}
                                </a>
                                {hasFilters && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-9 text-muted-foreground"
                                        onClick={clearFilters}
                                    >
                                        {t('billing.payments.clear')}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Payments table */}
                <Card className="overflow-hidden border-0 py-0 shadow-sm ring-1 ring-border/60">
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-b bg-muted/40">
                                    <tr>
                                        {columns.map((h) => (
                                            <th
                                                key={h}
                                                className="px-4 py-3 text-left text-xs font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase"
                                            >
                                                {h && t(h)}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60">
                                    {payments.data.map((p) => {
                                        const cfg =
                                            statusConfig[
                                                p.status as keyof typeof statusConfig
                                            ] ?? statusConfig.pending;
                                        return (
                                            <tr
                                                key={p.id}
                                                className="group transition-colors hover:bg-muted/30"
                                            >
                                                {/* Student */}
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
                                                            {p.user_name
                                                                .split(' ')
                                                                .map(
                                                                    (
                                                                        n: string,
                                                                    ) => n[0],
                                                                )
                                                                .join('')
                                                                .toUpperCase()
                                                                .slice(0, 2)}
                                                        </div>
                                                        <div>
                                                            <p className="font-medium text-foreground">
                                                                {p.user_name}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {p.user_email}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Amount */}
                                                <td className="px-4 py-3">
                                                    <span className="font-bold tabular-nums">
                                                        {Number(
                                                            p.amount,
                                                        ).toLocaleString()}
                                                    </span>
                                                    <span className="ml-1 text-xs text-muted-foreground">
                                                        {p.currency}
                                                    </span>
                                                </td>

                                                {/* Method */}
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap text-muted-foreground">
                                                        {methodKeys[
                                                            p.payment_method
                                                        ]
                                                            ? t(
                                                                  methodKeys[
                                                                      p
                                                                          .payment_method
                                                                  ],
                                                              )
                                                            : p.payment_method.replace(
                                                                  /_/g,
                                                                  ' ',
                                                              )}
                                                    </span>
                                                </td>

                                                {/* Status */}
                                                <td className="px-4 py-3">
                                                    <div
                                                        className={cn(
                                                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
                                                            cfg.bg,
                                                            cfg.border,
                                                            cfg.text,
                                                        )}
                                                    >
                                                        <span
                                                            className={cn(
                                                                'h-1.5 w-1.5 shrink-0 rounded-full',
                                                                cfg.dot,
                                                            )}
                                                        />
                                                        {t(cfg.label)}
                                                    </div>
                                                </td>

                                                {/* Transaction ID */}
                                                <td className="max-w-[160px] truncate px-4 py-3 font-mono text-xs text-muted-foreground">
                                                    {p.transaction_id ? (
                                                        <span
                                                            title={
                                                                p.transaction_id
                                                            }
                                                        >
                                                            {p.transaction_id}
                                                        </span>
                                                    ) : (
                                                        <span className="text-border">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Date */}
                                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                                    {p.paid_at ? (
                                                        <div>
                                                            <p className="text-sm font-medium text-foreground">
                                                                {locale === 'rw'
                                                                    ? formatDate(
                                                                          p.paid_at,
                                                                      ).replace(
                                                                          / \d{4}$/,
                                                                          '',
                                                                      )
                                                                    : new Date(
                                                                          p.paid_at,
                                                                      ).toLocaleDateString(
                                                                          locale ===
                                                                              'fr'
                                                                              ? 'fr-FR'
                                                                              : 'en-RW',
                                                                          {
                                                                              day: 'numeric',
                                                                              month: 'short',
                                                                          },
                                                                      )}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {new Date(
                                                                    p.paid_at,
                                                                ).getFullYear()}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground italic">
                                                            {t(
                                                                'billing.payments.not_yet',
                                                            )}
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Actions */}
                                                <td className="px-4 py-3 text-right">
                                                    {p.status === 'pending' && (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-7 px-2 text-xs"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/admin/payments/${p.id}/check`,
                                                                    {},
                                                                    {
                                                                        preserveScroll: true,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            {t(
                                                                'billing.payments.check',
                                                            )}
                                                        </Button>
                                                    )}
                                                    {p.status ===
                                                        'completed' && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-7 px-2 text-xs text-destructive opacity-0 transition-opacity group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
                                                            onClick={() =>
                                                                refund(p.id)
                                                            }
                                                        >
                                                            {t(
                                                                'billing.payments.refund',
                                                            )}
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {payments.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-16 text-center"
                                            >
                                                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                                    <CreditCard className="h-8 w-8 opacity-30" />
                                                    <p className="text-sm font-medium">
                                                        {t(
                                                            'billing.payments.empty',
                                                        )}
                                                    </p>
                                                    {hasFilters && (
                                                        <p className="text-xs">
                                                            {t(
                                                                'billing.payments.adjust_filters',
                                                            )}
                                                        </p>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {payments.links && payments.data.length > 0 && (
                            <div className="flex items-center justify-between border-t bg-muted/20 px-4 py-3">
                                <p className="text-xs text-muted-foreground">
                                    {t('billing.payments.showing')}{' '}
                                    <span className="font-medium text-foreground">
                                        {payments.from}–{payments.to}
                                    </span>{' '}
                                    {t('billing.payments.of')}{' '}
                                    <span className="font-medium text-foreground">
                                        {payments.total}
                                    </span>{' '}
                                    {t('billing.payments.showing_suffix')}
                                </p>
                                <div className="flex items-center gap-1">
                                    {payments.links.map((l, i) => {
                                        const isPrev =
                                            l.label.includes('Previous') ||
                                            l.label.includes('&laquo;');
                                        const isNext =
                                            l.label.includes('Next') ||
                                            l.label.includes('&raquo;');

                                        return (
                                            <button
                                                key={i}
                                                onClick={() =>
                                                    l.url && router.visit(l.url)
                                                }
                                                disabled={!l.url}
                                                className={cn(
                                                    'flex h-7 min-w-[28px] items-center justify-center rounded-md px-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                                                    l.active
                                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                                        : 'border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                                                )}
                                            >
                                                {isPrev ? (
                                                    <ChevronLeft className="h-3.5 w-3.5" />
                                                ) : isNext ? (
                                                    <ChevronRight className="h-3.5 w-3.5" />
                                                ) : (
                                                    <span
                                                        dangerouslySetInnerHTML={{
                                                            __html: l.label,
                                                        }}
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
