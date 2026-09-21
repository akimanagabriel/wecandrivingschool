/* eslint-disable import/order */
import {
    CheckCircle,
    Shield,
    Smartphone,
    AlertCircle,
    Clock,
    XCircle,
    Sparkles,
    ChevronRight,
    Star,
    Zap,
    Car,
    CreditCard,
    Crown,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import Heading from '@/components/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type { PaymentRecord, PricingPlan, WeCanPageProps } from '@/types/wecan';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/student/dashboard' },
    { title: 'Access / Pay', href: '/student/payment' },
];

type PaymentMethod = 'mtn_momo' | 'airtel_money';

type Props = WeCanPageProps<{
    hasAccess: boolean;
    plans: PricingPlan[];
    payments: PaymentRecord[];
}>;

const statusConfig = {
    completed: {
        label: 'Completed',
        variant: 'default' as const,
        icon: CheckCircle,
        color: 'text-emerald-600',
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
        border: 'border-emerald-200 dark:border-emerald-800',
    },
    pending: {
        label: 'Pending',
        variant: 'secondary' as const,
        icon: Clock,
        color: 'text-amber-600',
        bg: 'bg-amber-50 dark:bg-amber-950/40',
        border: 'border-amber-200 dark:border-amber-800',
    },
    failed: {
        label: 'Failed',
        variant: 'destructive' as const,
        icon: XCircle,
        color: 'text-red-600',
        bg: 'bg-red-50 dark:bg-red-950/40',
        border: 'border-red-200 dark:border-red-800',
    },
    refunded: {
        label: 'Refunded',
        variant: 'outline' as const,
        icon: AlertCircle,
        color: 'text-slate-500',
        bg: 'bg-slate-50 dark:bg-slate-900/40',
        border: 'border-slate-200 dark:border-slate-700',
    },
};

/**
 * Payment methods with official brand logos.
 *
 * NOTE: For production, download the SVGs into /public/images/logos/
 * and update the `logo` paths to '/images/logos/mtn.svg' & '/images/logos/airtel.svg'
 * to avoid external dependencies (better performance + reliability).
 */
const momoMethods = [
    {
        id: 'mtn_momo' as PaymentMethod,
        label: 'MTN Mobile Money',
        shortLabel: 'MTN MoMo',
        placeholder: '078xxxxxxx',
        bg: 'bg-yellow-50 dark:bg-yellow-950/30',
        border: 'border-yellow-300 dark:border-yellow-700',
        textActive: 'text-yellow-700 dark:text-yellow-400',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/2/2a/MTN_2022_logo.svg',
        logoAlt: 'MTN Mobile Money',
    },
    {
        id: 'airtel_money' as PaymentMethod,
        label: 'Airtel Money',
        shortLabel: 'Airtel',
        placeholder: '073xxxxxxx',
        bg: 'bg-red-50 dark:bg-red-950/30',
        border: 'border-red-300 dark:border-red-700',
        textActive: 'text-red-700 dark:text-red-400',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/1/18/Airtel_logo.svg',
        logoAlt: 'Airtel Money',
    },
];

// Icon per plan tier
function PlanIcon({
    amount,
    className,
}: {
    amount: number;
    className?: string;
}) {
    if (amount >= 100000) return <Car className={className} />;
    if (amount >= 4000) return <Crown className={className} />;
    if (amount >= 2500) return <Star className={className} />;
    return <Sparkles className={className} />;
}

// Duration accent color per tier
function planAccent(amount: number) {
    if (amount >= 100000)
        return {
            ring: 'ring-violet-400/60',
            glow: 'shadow-violet-500/20',
            badge: 'bg-violet-600',
            bar: 'from-violet-600 to-purple-700',
            icon: 'text-violet-500',
            selected: 'ring-violet-500 bg-violet-50/60 dark:bg-violet-950/30',
            gradient: 'from-violet-500/10 to-purple-500/5',
            text: 'text-violet-600 dark:text-violet-400',
        };
    if (amount >= 4000)
        return {
            ring: 'ring-amber-400/60',
            glow: 'shadow-amber-500/20',
            badge: 'bg-amber-500',
            bar: 'from-amber-500 to-orange-500',
            icon: 'text-amber-500',
            selected: 'ring-amber-500 bg-amber-50/60 dark:bg-amber-950/30',
            gradient: 'from-amber-500/10 to-orange-500/5',
            text: 'text-amber-600 dark:text-amber-400',
        };
    if (amount >= 2500)
        return {
            ring: 'ring-blue-400/60',
            glow: 'shadow-blue-500/20',
            badge: 'bg-blue-600',
            bar: 'from-blue-500 to-cyan-500',
            icon: 'text-blue-500',
            selected: 'ring-blue-500 bg-blue-50/60 dark:bg-blue-950/30',
            gradient: 'from-blue-500/10 to-cyan-500/5',
            text: 'text-blue-600 dark:text-blue-400',
        };
    return {
        ring: 'ring-slate-400/40',
        glow: 'shadow-slate-500/10',
        badge: 'bg-slate-500',
        bar: 'from-slate-500 to-slate-600',
        icon: 'text-slate-500',
        selected: 'ring-slate-400 bg-slate-50/60 dark:bg-slate-900/30',
        gradient: 'from-slate-500/10 to-slate-600/5',
        text: 'text-slate-600 dark:text-slate-400',
    };
}

export default function Payment({ hasAccess, plans, payments }: Props) {
    const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [method, setMethod] = useState<PaymentMethod>('mtn_momo');
    const [showError, setShowError] = useState(false);

    const { errors: pageErrors } = usePage().props as any;

    const { data, setData, post, processing, errors, reset } = useForm({
        phone: '',
        payment_method: 'mtn_momo',
        plan_id: '',
    });

    useEffect(() => {
        if (pageErrors?.payment) {
            setShowError(true);
            const t = setTimeout(() => setShowError(false), 7000);
            return () => clearTimeout(t);
        }
    }, [pageErrors]);

    const selectedMethod = momoMethods.find((m) => m.id === method)!;

    const handlePlanSelect = (plan: PricingPlan) => {
        setSelectedPlan(plan);
        setData('plan_id', plan.id);
        setIsModalOpen(true);
    };

    const handleModalClose = (open: boolean) => {
        setIsModalOpen(open);
        if (!open) {
            setTimeout(() => {
                reset('phone');
                setMethod('mtn_momo');
            }, 200);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setData('payment_method', method);
        post('/student/payment/momo', {
            onSuccess: () => {
                reset('phone');
                setIsModalOpen(false);
            },
            onError: () => {
                setShowError(true);
                setTimeout(() => setShowError(false), 7000);
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Get Access" />

            <div className="container mx-auto flex w-full flex-col gap-6 p-4 md:p-6">
                <Heading
                    title="Get Access"
                    description="Choose a plan that fits your schedule and start practising today."
                />

                {/* Active access banner */}
                {hasAccess && (
                    <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 dark:border-emerald-800 dark:from-emerald-950/40 dark:to-teal-950/40">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/60">
                                <CheckCircle className="h-5 w-5 text-emerald-600" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                                    You have active access!
                                </p>
                                <p className="mt-0.5 text-xs text-emerald-600 dark:text-emerald-400">
                                    You can take quizzes freely. You may still
                                    renew or upgrade below.
                                </p>
                            </div>
                        </div>
                        <Sparkles className="absolute top-4 right-4 h-12 w-12 text-emerald-200 opacity-60 dark:text-emerald-800/50" />
                    </div>
                )}

                {/* Error alert */}
                {(showError || pageErrors?.payment) && (
                    <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/40">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/60">
                            <XCircle className="h-5 w-5 text-red-600" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                                Payment Failed
                            </p>
                            <p className="mt-0.5 text-xs text-red-600 dark:text-red-400">
                                {pageErrors?.payment ||
                                    'We could not process your payment. Please check your number and try again.'}
                            </p>
                        </div>
                    </div>
                )}

                {/* ── Plan Grid ── */}
                <div>
                    <p className="mb-3 px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        Choose a Plan
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {plans.map((plan) => {
                            const accent = planAccent(plan.amount);
                            const isLarge = plan.amount >= 100000;
                            const isFeatured = plan.is_featured;

                            return (
                                <button
                                    key={plan.id}
                                    type="button"
                                    onClick={() => handlePlanSelect(plan)}
                                    className={cn(
                                        'group relative flex flex-col overflow-hidden rounded-3xl border-2 p-5 text-left transition-all duration-300 focus:outline-none',
                                        'hover:-translate-y-1 hover:shadow-xl',
                                        isFeatured
                                            ? cn(
                                                  'border-transparent shadow-lg ring-2',
                                                  accent.ring,
                                                  accent.glow,
                                              )
                                            : 'border-border hover:border-primary/40',
                                        isLarge &&
                                            'sm:col-span-2 lg:col-span-3',
                                    )}
                                >
                                    {/* Top accent bar */}
                                    <div
                                        className={cn(
                                            'absolute top-0 left-0 h-1.5 w-full bg-gradient-to-r',
                                            accent.bar,
                                        )}
                                    />

                                    {/* Featured badge */}
                                    {plan.badge_label && (
                                        <span
                                            className={cn(
                                                'absolute top-4 right-4 rounded-full px-3 py-1 text-[10px] font-bold tracking-wide text-white uppercase shadow-sm',
                                                accent.badge,
                                            )}
                                        >
                                            {plan.badge_label}
                                        </span>
                                    )}

                                    {/* Icon + Header */}
                                    <div className="flex items-start gap-4">
                                        <div
                                            className={cn(
                                                'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl',
                                                'bg-gradient-to-br',
                                                accent.gradient,
                                                'ring-1 ring-border/40',
                                            )}
                                        >
                                            <PlanIcon
                                                amount={plan.amount}
                                                className={cn(
                                                    'h-7 w-7',
                                                    accent.icon,
                                                )}
                                            />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-lg leading-tight font-bold text-foreground">
                                                {plan.name}
                                            </h3>
                                            <p className="mt-0.5 text-sm text-muted-foreground">
                                                {plan.description}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Price */}
                                    <div className="mt-5 flex items-baseline gap-1">
                                        <span className="text-3xl font-extrabold text-foreground tabular-nums">
                                            {Number(
                                                plan.amount,
                                            ).toLocaleString()}
                                        </span>
                                        <span className="text-sm font-semibold text-muted-foreground">
                                            {plan.currency}
                                        </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {plan.duration_label} access
                                    </p>

                                    {/* Divider */}
                                    <div className="my-4 h-px w-full bg-border/60" />

                                    {/* Features */}
                                    {plan.features &&
                                        plan.features.length > 0 && (
                                            <ul className="flex flex-1 flex-col gap-2">
                                                {plan.features.map((f) => (
                                                    <li
                                                        key={f}
                                                        className="flex items-start gap-2 text-sm"
                                                    >
                                                        <CheckCircle
                                                            className={cn(
                                                                'mt-0.5 h-4 w-4 shrink-0',
                                                                accent.icon,
                                                            )}
                                                        />
                                                        <span className="text-muted-foreground">
                                                            {f}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                    {/* CTA */}
                                    <div className="mt-5">
                                        <div
                                            className={cn(
                                                'flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all',
                                                isFeatured
                                                    ? cn(
                                                          'text-white shadow-md',
                                                          accent.badge,
                                                      )
                                                    : 'bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground',
                                            )}
                                        >
                                            Choose Plan
                                            <ChevronRight className="h-4 w-4" />
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ── Payment History ── */}
                {payments.length > 0 && (
                    <div>
                        <h3 className="mb-3 px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Payment History
                        </h3>
                        <div className="flex flex-col gap-2">
                            {payments.map((p) => {
                                const cfg =
                                    statusConfig[
                                        p.status as keyof typeof statusConfig
                                    ] ?? statusConfig.pending;
                                const Icon = cfg.icon;
                                return (
                                    <div
                                        key={p.id}
                                        className={cn(
                                            'flex items-center justify-between rounded-xl border p-3.5',
                                            cfg.bg,
                                            cfg.border,
                                        )}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/70 dark:bg-black/20">
                                                <Icon
                                                    className={cn(
                                                        'h-4 w-4',
                                                        cfg.color,
                                                    )}
                                                />
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold">
                                                    {Number(
                                                        p.amount,
                                                    ).toLocaleString()}{' '}
                                                    {p.currency}
                                                </p>
                                                <p className="mt-0.5 text-xs text-muted-foreground capitalize">
                                                    {p.payment_method.replace(
                                                        '_',
                                                        ' ',
                                                    )}{' '}
                                                    ·{' '}
                                                    {p.paid_at
                                                        ? new Date(
                                                              p.paid_at,
                                                          ).toLocaleDateString(
                                                              'en-RW',
                                                              {
                                                                  day: 'numeric',
                                                                  month: 'short',
                                                                  year: 'numeric',
                                                              },
                                                          )
                                                        : 'Pending confirmation'}
                                                </p>
                                            </div>
                                        </div>
                                        <Badge
                                            variant={cfg.variant}
                                            className="shrink-0 capitalize"
                                        >
                                            {cfg.label}
                                        </Badge>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* ── Payment Modal ── */}
            <Dialog open={isModalOpen} onOpenChange={handleModalClose}>
                <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:max-w-lg">
                    {selectedPlan && (
                        <>
                            {/* Modal header with plan accent */}
                            <div
                                className={cn(
                                    'relative bg-gradient-to-br p-6',
                                    planAccent(selectedPlan.amount).gradient,
                                )}
                            >
                                <DialogHeader className="space-y-2 text-left">
                                    <DialogTitle className="text-xl font-bold">
                                        Complete Your Payment
                                    </DialogTitle>
                                    <DialogDescription className="text-sm">
                                        Enter your mobile money details to
                                        activate your plan.
                                    </DialogDescription>
                                </DialogHeader>

                                {/* Selected Plan Card */}
                                <div className="mt-4 rounded-2xl border bg-background/80 p-4 backdrop-blur-sm">
                                    <div className="flex items-center gap-3">
                                        <div
                                            className={cn(
                                                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                                                'bg-gradient-to-br',
                                                planAccent(selectedPlan.amount)
                                                    .gradient,
                                            )}
                                        >
                                            <PlanIcon
                                                amount={selectedPlan.amount}
                                                className={cn(
                                                    'h-5 w-5',
                                                    planAccent(
                                                        selectedPlan.amount,
                                                    ).icon,
                                                )}
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold text-foreground">
                                                {selectedPlan.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {selectedPlan.duration_label}{' '}
                                                access · {selectedPlan.currency}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-lg font-extrabold text-foreground tabular-nums">
                                                {Number(
                                                    selectedPlan.amount,
                                                ).toLocaleString()}
                                            </p>
                                            <p className="text-xs font-semibold text-muted-foreground">
                                                {selectedPlan.currency}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Full features list in modal */}
                                    {selectedPlan.features &&
                                        selectedPlan.features.length > 0 && (
                                            <ul className="mt-4 grid gap-2 border-t pt-3">
                                                {selectedPlan.features.map(
                                                    (f) => (
                                                        <li
                                                            key={f}
                                                            className="flex items-start gap-2 text-xs"
                                                        >
                                                            <CheckCircle
                                                                className={cn(
                                                                    'mt-0.5 h-3.5 w-3.5 shrink-0',
                                                                    planAccent(
                                                                        selectedPlan.amount,
                                                                    ).icon,
                                                                )}
                                                            />
                                                            <span className="text-muted-foreground">
                                                                {f}
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        )}
                                </div>
                            </div>

                            {/* Modal body */}
                            <div className="space-y-5 p-6">
                                {/* Method selector */}
                                <div>
                                    <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                        Pay with
                                    </p>
                                    <div className="grid grid-cols-2 gap-3">
                                        {momoMethods.map((m) => {
                                            const isActive = method === m.id;
                                            return (
                                                <button
                                                    key={m.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setMethod(m.id);
                                                        setData(
                                                            'payment_method',
                                                            m.id,
                                                        );
                                                    }}
                                                    className={cn(
                                                        'relative flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm font-medium transition-all duration-200',
                                                        isActive
                                                            ? cn(
                                                                  'border-primary',
                                                                  m.bg,
                                                              )
                                                            : 'border-border text-muted-foreground hover:border-border/80 hover:bg-muted/30',
                                                    )}
                                                >
                                                    {isActive && (
                                                        <div className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
                                                    )}

                                                    {/* Brand logo container */}
                                                    <div
                                                        className={cn(
                                                            'flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm ring-1 transition-all',
                                                            isActive
                                                                ? 'ring-primary/30'
                                                                : 'ring-border/40',
                                                        )}
                                                    >
                                                        <img
                                                            src={m.logo}
                                                            alt={m.logoAlt}
                                                            className="h-7 w-7 object-contain"
                                                            loading="lazy"
                                                            onError={(e) => {
                                                                // Fallback if logo fails to load
                                                                (
                                                                    e.target as HTMLImageElement
                                                                ).style.display =
                                                                    'none';
                                                            }}
                                                        />
                                                    </div>

                                                    <span
                                                        className={cn(
                                                            'text-center text-[11px] leading-tight font-semibold',
                                                            isActive
                                                                ? m.textActive
                                                                : 'text-muted-foreground',
                                                        )}
                                                    >
                                                        {m.label}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Phone form */}
                                <form
                                    onSubmit={handleSubmit}
                                    className="space-y-4"
                                >
                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="phone"
                                            className="flex items-center gap-1.5 text-sm font-medium"
                                        >
                                            <Smartphone className="h-3.5 w-3.5 text-muted-foreground" />
                                            Phone Number
                                        </Label>
                                        <Input
                                            id="phone"
                                            type="tel"
                                            inputMode="numeric"
                                            placeholder={
                                                selectedMethod.placeholder
                                            }
                                            value={data.phone}
                                            onChange={(e) =>
                                                setData('phone', e.target.value)
                                            }
                                            className={cn(
                                                'h-12 text-base',
                                                errors.phone &&
                                                    'border-red-400 focus-visible:ring-red-300',
                                            )}
                                            autoFocus
                                        />
                                        {errors.phone && (
                                            <p className="flex items-center gap-1 text-xs text-red-500">
                                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                                {Array.isArray(errors.phone)
                                                    ? errors.phone[0]
                                                    : errors.phone}
                                            </p>
                                        )}
                                    </div>

                                    {data.phone && (
                                        <div className="rounded-xl border border-border/60 bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
                                            A push notification will be sent to{' '}
                                            <span className="font-semibold text-foreground">
                                                {data.phone}
                                            </span>{' '}
                                            requesting confirmation of{' '}
                                            <span className="font-semibold text-foreground">
                                                {Number(
                                                    selectedPlan.amount,
                                                ).toLocaleString()}{' '}
                                                {selectedPlan.currency}
                                            </span>
                                            .
                                        </div>
                                    )}

                                    <Button
                                        type="submit"
                                        className="h-12 w-full gap-2 text-base font-semibold shadow-sm"
                                        disabled={processing || !data.phone}
                                    >
                                        {processing ? (
                                            <>
                                                <Spinner className="h-4 w-4" />{' '}
                                                Processing payment…
                                            </>
                                        ) : (
                                            <>
                                                <CreditCard className="h-4 w-4" />
                                                Pay{' '}
                                                {Number(
                                                    selectedPlan.amount,
                                                ).toLocaleString()}{' '}
                                                {selectedPlan.currency}
                                                <ChevronRight className="h-4 w-4" />
                                            </>
                                        )}
                                    </Button>

                                    <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                                        <Shield className="h-3.5 w-3.5" />
                                        Payments are secure and processed by
                                        ITEC
                                    </div>
                                </form>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
