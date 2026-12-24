import { Head, router } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle,
    Calendar,
    CreditCard,
    Hash,
    Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import AuthLayout from '@/layouts/auth-layout';
import type { TranslationKey } from '@/types/translation-keys';
import type { WeCanPageProps } from '@/types/wecan';

type Props = WeCanPageProps<{
    payment: {
        amount: number;
        currency: string;
        payment_method: string;
        status: string;
        expires_at: string | null;
        transaction_id?: string | null;
    };
}>;

const methodKeys: Record<string, TranslationKey> = {
    mtn_momo: 'student.payment_methods.mtn_momo',
    airtel_money: 'student.payment_methods.airtel_money',
    stripe: 'student.payment_methods.stripe',
    cash: 'student.payment_methods.cash',
};

export default function PaymentSuccess({ payment }: Props) {
    const { t, formatDate, locale } = useTranslation();
    // Title-casing suits English only.
    const capitalizeClass = locale === 'en' ? 'capitalize' : '';

    const details = [
        {
            icon: CreditCard,
            label: t('student.payment_success.amount_paid'),
            value: `${Number(payment.amount).toLocaleString()} ${payment.currency}`,
            highlight: true,
        },
        {
            icon: CreditCard,
            label: t('student.payment_success.method'),
            value: methodKeys[payment.payment_method]
                ? t(methodKeys[payment.payment_method])
                : payment.payment_method?.replace(/_/g, ' '),
            capitalize: true,
        },
        ...(payment.transaction_id
            ? [
                  {
                      icon: Hash,
                      label: t('student.payment_success.transaction_id'),
                      value: payment.transaction_id,
                      mono: true,
                  },
              ]
            : []),
        ...(payment.expires_at
            ? [
                  {
                      icon: Calendar,
                      label: t('student.payment_success.access_until'),
                      value: formatDate(payment.expires_at, 'long'),
                  },
              ]
            : []),
    ];

    return (
        <AuthLayout
            title={t('student.payment_success.title')}
            description={t('student.payment_success.description')}
        >
            <Head title={t('student.payment_success.head_title')} />

            <div className="flex flex-col gap-5">
                {/* Success icon + heading */}
                <div className="flex flex-col items-center pt-2 pb-1 text-center">
                    <div className="relative mb-5">
                        {/* Outer glow ring */}
                        <div className="absolute inset-0 scale-125 rounded-full bg-emerald-400/20 blur-md" />
                        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/30">
                            <CheckCircle
                                className="h-10 w-10 text-white drop-shadow"
                                strokeWidth={2.5}
                            />
                        </div>
                        {/* Sparkle accents */}
                        <Sparkles className="absolute -top-1 -right-1 h-5 w-5 animate-pulse text-emerald-400" />
                    </div>

                    <h2 className="text-2xl font-bold tracking-tight">
                        {t('student.payment_success.all_set')}
                    </h2>
                    <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
                        {payment.status === 'pending'
                            ? t('student.payment_success.confirming_text')
                            : t('student.payment_success.active_text')}
                    </p>

                    {/* Status pill */}
                    <div
                        className={`mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400 ${capitalizeClass}`}
                    >
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {payment.status === 'pending'
                            ? t('student.payment_success.confirming_pill')
                            : t('student.payment_success.active_pill')}
                    </div>
                </div>

                {/* Receipt card */}
                <div className="overflow-hidden rounded-2xl border border-border/60 bg-muted/30">
                    <div className="border-b border-border/60 bg-muted/50 px-5 py-3">
                        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            {t('student.payment_success.receipt')}
                        </p>
                    </div>
                    <div className="divide-y divide-border/50">
                        {details.map((d) => (
                            <div
                                key={d.label}
                                className="flex items-center justify-between gap-4 px-5 py-3"
                            >
                                <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                                    <d.icon className="h-3.5 w-3.5" />
                                    {d.label}
                                </div>
                                <span
                                    className={[
                                        'text-right text-sm',
                                        d.highlight
                                            ? 'font-bold text-foreground'
                                            : 'font-medium',
                                        d.capitalize ? capitalizeClass : '',
                                        d.mono
                                            ? 'max-w-[140px] truncate font-mono text-xs text-muted-foreground'
                                            : '',
                                    ]
                                        .filter(Boolean)
                                        .join(' ')}
                                >
                                    {d.value}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* CTA */}
                <Button
                    className="h-12 w-full gap-2 text-base font-semibold shadow-sm"
                    onClick={() => router.visit('/student/dashboard')}
                >
                    {t('student.payment_success.dashboard')}
                    <ArrowRight className="h-4 w-4" />
                </Button>

                <p className="text-center text-xs text-muted-foreground">
                    {t('student.payment_success.support')}
                </p>
            </div>
        </AuthLayout>
    );
}
