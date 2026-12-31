import { confirmDialog } from '@/components/confirm-dialog';
import { useEffect, useRef, useState } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import {
    CreditCard,
    DollarSign,
    RotateCcw,
    Search,
    Copy,
    FileText,
    Loader2,
    CheckCircle,
    Clock,
    XCircle,
    AlertCircle,
    TrendingUp,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import SlipDownload from '@/components/slip-download';
import { toast } from 'sonner';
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

type Filters = {
    search?: string;
    status?: string;
    method?: string;
    from?: string;
    to?: string;
};

type Totals = { total: number; thisMonth: number; pending: number };
type Props = WeCanPageProps<{
    payments: PaginatedData<AdminPaymentRow>;
    totals: Totals;
    noteTotals: { total: number; count: number };
    statusCounts: Record<string, number>;
    filteredRevenue: number;
    filters: Filters;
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
    free: {
        label: 'billing.status.free' as TranslationKey,
        variant: 'outline' as const,
        icon: CheckCircle,
        dot: 'bg-blue-500',
        text: 'text-blue-700 dark:text-blue-400',
        bg: 'bg-blue-50 dark:bg-blue-950/40',
        border: 'border-blue-200 dark:border-blue-800',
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

const statuses = [
    'completed',
    'pending',
    'failed',
    'refunded',
    'free',
] as const;

const columns: (TranslationKey | '')[] = [
    'billing.payments.student',
    'billing.payments.amount',
    'billing.payments.method',
    'billing.payments.status',
    'billing.payments.transaction_id',
    'billing.payments.date',
    '',
];

/** Only the filters that are set, so addresses stay short. */
const query = (filters: Filters) =>
    Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value),
    ) as Record<string, string>;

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
    statusCounts,
    filteredRevenue,
    filters,
}: Props) {
    const { t, formatDate } = useTranslation();
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('billing.admin'), href: '/admin' },
        { title: t('billing.payments.title'), href: '/admin/payments' },
    ];
    const [search, setSearch] = useState(filters.search ?? '');
    const [loading, setLoading] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => () => clearTimeout(timer.current), []);

    /** Every filter applies at once; there is no button to remember. */
    const apply = (change: Filters) => {
        clearTimeout(timer.current);
        router.get(
            '/admin/payments',
            query({ ...filters, search, ...change }),
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            },
        );
    };

    const type = (value: string) => {
        setSearch(value);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => apply({ search: value }), 400);
    };

    const exportUrl = () => {
        const params = new URLSearchParams(query(filters)).toString();

        return `/admin/payments/report${params ? `?${params}` : ''}`;
    };

    const copy = async (value: string) => {
        await navigator.clipboard.writeText(value);
        toast.success(t('billing.payments.copied'));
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
        clearTimeout(timer.current);
        setSearch('');
        router.get('/admin/payments', {}, { preserveState: true });
    };

    const hasFilters = Object.keys(query(filters)).length > 0;
    const allCount = Object.values(statusCounts).reduce(
        (sum, count) => sum + count,
        0,
    );
    const methodLabel = (method: string) =>
        methodKeys[method] ? t(methodKeys[method]) : method.replace(/_/g, ' ');

    const badge = (status: string) => {
        const cfg =
            statusConfig[status as keyof typeof statusConfig] ??
            statusConfig.pending;

        return (
            <span
                className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
                    cfg.bg,
                    cfg.border,
                    cfg.text,
                )}
            >
                <span
                    className={cn('h-1.5 w-1.5 shrink-0 rounded-full', cfg.dot)}
                />
                {t(cfg.label)}
            </span>
        );
    };

    const actions = (p: AdminPaymentRow) => (
        <div className="flex items-center justify-end gap-2">
            {p.slip_url && <SlipDownload href={p.slip_url} />}
            {p.status === 'pending' && (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        router.post(
                            `/admin/payments/${p.id}/check`,
                            {},
                            { preserveScroll: true },
                        )
                    }
                >
                    <RotateCcw />
                    {t('billing.payments.check')}
                </Button>
            )}
            {p.status === 'completed' && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => refund(p.id)}
                >
                    {t('billing.payments.refund')}
                </Button>
            )}
        </div>
    );

    const student = (p: AdminPaymentRow) => (
        <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
                {p.user_name
                    .split(' ')
                    .map((part) => part[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)}
            </div>
            <div className="min-w-0">
                <Link
                    href={`/admin/users/${p.user_id}`}
                    className="block truncate font-medium text-foreground hover:underline"
                >
                    {p.user_name}
                </Link>
                <p className="truncate text-xs text-muted-foreground">
                    {p.user_email}
                </p>
                {p.phone && (
                    <p className="text-xs text-muted-foreground">{p.phone}</p>
                )}
            </div>
        </div>
    );

    const amount = (p: AdminPaymentRow) => (
        <div>
            <p className="font-bold whitespace-nowrap tabular-nums">
                {Number(p.amount).toLocaleString()}{' '}
                <span className="text-xs font-normal text-muted-foreground">
                    {p.currency}
                </span>
            </p>
            {p.plan_name && !p.is_free && (
                <p className="text-xs text-muted-foreground">{p.plan_name}</p>
            )}
        </div>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('billing.payments.title')} />

            <div className="flex flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <Heading
                        title={t('billing.payments.title')}
                        description={t('billing.payments.description')}
                    />
                    {/* Free access has no money to report */}
                    {filters.status !== 'free' && (
                        <Button asChild>
                            <a
                                href={exportUrl()}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <FileText />
                                {t('billing.payments.export_pdf')}
                            </a>
                        </Button>
                    )}
                </div>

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

                <Card className="border-0 shadow-sm ring-1 ring-border/60">
                    <CardContent className="space-y-4 p-4">
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {['', ...statuses].map((value) => {
                                const active = (filters.status ?? '') === value;

                                return (
                                    <button
                                        key={value || 'all'}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => apply({ status: value })}
                                        className={cn(
                                            'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                                            active
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                        )}
                                    >
                                        {value
                                            ? t(
                                                  statusConfig[
                                                      value as (typeof statuses)[number]
                                                  ].label,
                                              )
                                            : t('billing.payments.all')}
                                        <span className="text-xs tabular-nums opacity-70">
                                            {value
                                                ? (statusCounts[value] ?? 0)
                                                : allCount}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto]">
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    type="search"
                                    className="h-9 pl-9 text-sm"
                                    aria-label={t(
                                        'billing.payments.search_placeholder',
                                    )}
                                    placeholder={t(
                                        'billing.payments.search_placeholder',
                                    )}
                                    value={search}
                                    onChange={(e) => type(e.target.value)}
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' && apply({})
                                    }
                                />
                            </div>
                            <select
                                aria-label={t('billing.payments.method')}
                                value={filters.method ?? ''}
                                onChange={(e) =>
                                    apply({ method: e.target.value })
                                }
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
                            {(['from', 'to'] as const).map((field) => (
                                <label
                                    key={field}
                                    className="flex items-center gap-2 text-sm text-muted-foreground"
                                >
                                    <span className="w-12 shrink-0 xl:w-auto">
                                        {t(`billing.payments.${field}`)}
                                    </span>
                                    <Input
                                        type="date"
                                        className="h-9 text-sm"
                                        value={filters[field] ?? ''}
                                        onChange={(e) =>
                                            apply({ [field]: e.target.value })
                                        }
                                    />
                                </label>
                            ))}
                        </div>

                        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
                            <p
                                className="flex items-center gap-2 text-sm text-muted-foreground"
                                role="status"
                            >
                                {loading && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                {loading
                                    ? t('billing.payments.loading')
                                    : t('billing.payments.matching', {
                                          count: payments.total,
                                          amount: filteredRevenue.toLocaleString(),
                                      })}
                            </p>
                            {hasFilters && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={clearFilters}
                                >
                                    <XCircle />
                                    {t('billing.payments.clear')}
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card
                    className={cn(
                        'overflow-hidden border-0 py-0 shadow-sm ring-1 ring-border/60 transition-opacity',
                        loading && 'opacity-60',
                    )}
                >
                    <CardContent className="p-0">
                        {payments.data.length === 0 && (
                            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
                                <CreditCard className="h-8 w-8 opacity-30" />
                                <p className="text-sm font-medium">
                                    {t('billing.payments.empty')}
                                </p>
                                {hasFilters && (
                                    <p className="text-xs">
                                        {t('billing.payments.adjust_filters')}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Cards on small screens, so nothing hides off to the side */}
                        <ul className="divide-y lg:hidden">
                            {payments.data.map((p) => (
                                <li key={p.id} className="space-y-3 p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        {student(p)}
                                        {badge(p.is_free ? 'free' : p.status)}
                                    </div>
                                    <div className="flex items-end justify-between gap-3">
                                        {amount(p)}
                                        <p className="text-right text-xs text-muted-foreground">
                                            {p.is_free
                                                ? '—'
                                                : methodLabel(p.payment_method)}
                                            <br />
                                            {formatDate(
                                                p.paid_at ?? p.created_at,
                                            )}
                                        </p>
                                    </div>
                                    {actions(p)}
                                </li>
                            ))}
                        </ul>

                        {payments.data.length > 0 && (
                            <div className="hidden overflow-x-auto lg:block">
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
                                        {payments.data.map((p) => (
                                            <tr
                                                key={p.id}
                                                className="transition-colors hover:bg-muted/30"
                                            >
                                                <td className="max-w-[240px] px-4 py-3">
                                                    {student(p)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {amount(p)}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                                    {p.is_free
                                                        ? '—'
                                                        : methodLabel(
                                                              p.payment_method,
                                                          )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {badge(
                                                        p.is_free
                                                            ? 'free'
                                                            : p.status,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {p.transaction_id ? (
                                                        <button
                                                            type="button"
                                                            title={
                                                                p.transaction_id
                                                            }
                                                            aria-label={t(
                                                                'billing.payments.copy',
                                                            )}
                                                            onClick={() =>
                                                                copy(
                                                                    p.transaction_id!,
                                                                )
                                                            }
                                                            className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
                                                        >
                                                            <span className="max-w-[110px] truncate">
                                                                {
                                                                    p.transaction_id
                                                                }
                                                            </span>
                                                            <Copy className="h-3.5 w-3.5 shrink-0" />
                                                        </button>
                                                    ) : (
                                                        '—'
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <p className="font-medium">
                                                        {formatDate(
                                                            p.paid_at ??
                                                                p.created_at,
                                                        )}
                                                    </p>
                                                    {!p.paid_at && (
                                                        <p className="text-xs text-muted-foreground italic">
                                                            {t(
                                                                'billing.payments.not_yet',
                                                            )}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {actions(p)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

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
