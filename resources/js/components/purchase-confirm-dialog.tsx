import { router } from '@inertiajs/react';
import axios from 'axios';
import { Check, Copy, LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';

export type PurchaseToConfirm = {
    id: number;
    user_name: string;
    user_email: string;
    note_title: string;
    amount: number;
    currency: string;
    payment_method: 'mtn_momo' | 'airtel_money';
    phone: string | null;
    reference: string;
    transaction_id: string | null;
    date: string;
};

type ItecStatus =
    | 'checking'
    | 'successful'
    | 'pending'
    | 'failed'
    | 'not_found'
    | 'unknown';

const tones: Record<ItecStatus, string> = {
    checking: 'bg-muted',
    successful:
        'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    pending:
        'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    unknown:
        'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    failed: 'border-destructive/40 bg-destructive/10 text-destructive',
    not_found: 'border-destructive/40 bg-destructive/10 text-destructive',
};

/**
 * Three deliberate steps before a payment is confirmed by hand: the purchase,
 * the money at ITEC, then typing the amount.
 */
export default function PurchaseConfirmDialog({
    purchase,
    onClose,
}: {
    purchase: PurchaseToConfirm;
    onClose: () => void;
}) {
    const { t, formatDate } = useTranslation();
    const [step, setStep] = useState(1);
    const [rightPurchase, setRightPurchase] = useState(false);
    const [found, setFound] = useState(false);
    const [matches, setMatches] = useState(false);
    const [typed, setTyped] = useState('');
    const [status, setStatus] = useState<ItecStatus>('checking');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    const checkItec = useCallback(() => {
        setStatus('checking');
        axios
            .post<{ status: string | null }>(
                `/admin/notes/purchases/${purchase.id}/check`,
            )
            .then(({ data }) =>
                setStatus(
                    (data.status?.toLowerCase() ?? 'unknown') as ItecStatus,
                ),
            )
            .catch(() => setStatus('unknown'));
    }, [purchase.id]);

    // ITEC says the money was not received: there is nothing to confirm.
    const blocked = status === 'failed' || status === 'not_found';
    const amountMatches = typed.replace(/[\s,.]/g, '') === `${purchase.amount}`;
    const ready = [
        rightPurchase,
        found && matches && !blocked && status !== 'checking',
        amountMatches && !sending,
    ][step - 1];
    const price = `${purchase.amount.toLocaleString()} ${purchase.currency}`;

    const confirm = () => {
        setSending(true);
        setError('');
        router.post(
            `/admin/notes/purchases/${purchase.id}/confirm`,
            { amount: purchase.amount, checked: true },
            {
                preserveScroll: true,
                onSuccess: onClose,
                onError: (errors) => setError(Object.values(errors)[0]),
                onFinish: () => setSending(false),
            },
        );
    };

    const row = (label: string, value: ReactNode) => (
        <div className="flex justify-between gap-4 py-2">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium break-all">{value}</dd>
        </div>
    );

    const checkbox = (
        checked: boolean,
        onChange: (value: boolean) => void,
        label: string,
        disabled = false,
    ) => (
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm has-checked:border-primary has-checked:bg-primary/5 has-disabled:cursor-not-allowed has-disabled:opacity-50">
            <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                checked={checked}
                disabled={disabled}
                onChange={(e) => onChange(e.target.checked)}
            />
            {label}
        </label>
    );

    const steps = [
        t('notes_admin.review.step_purchase'),
        t('notes_admin.review.step_money'),
        t('notes_admin.review.step_unlock'),
    ];

    return (
        <Dialog open onOpenChange={(open) => !open && !sending && onClose()}>
            <DialogContent
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
                onInteractOutside={(e) => e.preventDefault()}
            >
                <DialogHeader>
                    <DialogTitle>{t('notes_admin.review.title')}</DialogTitle>
                    <DialogDescription>
                        {t('notes_admin.review.step_of', {
                            step,
                            total: 3,
                        })}
                        {' · '}
                        {steps[step - 1]}
                    </DialogDescription>
                </DialogHeader>

                <ol className="flex items-center gap-2" aria-hidden>
                    {steps.map((label, index) => (
                        <li
                            key={label}
                            className="flex flex-1 items-center gap-2 last:flex-none"
                        >
                            <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                    index < step
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted text-muted-foreground'
                                }`}
                            >
                                {index + 1 < step ? (
                                    <Check className="h-4 w-4" />
                                ) : (
                                    index + 1
                                )}
                            </span>
                            {index < 2 && (
                                <span
                                    className={`h-0.5 flex-1 ${index + 1 < step ? 'bg-primary' : 'bg-muted'}`}
                                />
                            )}
                        </li>
                    ))}
                </ol>

                {step === 1 && (
                    <>
                        <dl className="divide-y text-sm">
                            {row(
                                t('notes_admin.review.student'),
                                <>
                                    {purchase.user_name}
                                    <span className="block text-xs font-normal text-muted-foreground">
                                        {purchase.user_email}
                                    </span>
                                </>,
                            )}
                            {row(
                                t('notes_admin.purchases.note'),
                                purchase.note_title,
                            )}
                            {row(t('notes_admin.purchases.amount'), price)}
                            {row(
                                t('notes_admin.purchases.date'),
                                formatDate(purchase.date, 'datetime'),
                            )}
                        </dl>
                        {checkbox(
                            rightPurchase,
                            setRightPurchase,
                            t('notes_admin.review.right_purchase'),
                        )}
                    </>
                )}

                {step === 2 && (
                    <>
                        <div
                            role="status"
                            className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${tones[status]}`}
                        >
                            {status === 'checking' && (
                                <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" />
                            )}
                            <span className="flex-1">
                                {t(`notes_admin.review.itec.${status}`)}
                            </span>
                            {status !== 'checking' && (
                                <button
                                    type="button"
                                    onClick={checkItec}
                                    aria-label={t('notes_admin.review.recheck')}
                                    title={t('notes_admin.review.recheck')}
                                >
                                    <RefreshCw className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                        <p className="text-sm">
                            {t('notes_admin.review.compare')}
                        </p>
                        <dl className="divide-y text-sm">
                            {row(
                                t('notes_admin.review.phone'),
                                purchase.phone ?? '—',
                            )}
                            {row(t('notes_admin.purchases.amount'), price)}
                            {row(
                                t('notes_admin.purchases.method'),
                                purchase.payment_method === 'mtn_momo'
                                    ? 'MTN MoMo'
                                    : 'Airtel Money',
                            )}
                            {row(
                                t('notes_admin.review.transaction'),
                                <span className="inline-flex items-center gap-2">
                                    {purchase.transaction_id ??
                                        purchase.reference}
                                    <button
                                        type="button"
                                        aria-label={t(
                                            'notes_admin.review.copy',
                                        )}
                                        title={t('notes_admin.review.copy')}
                                        onClick={() =>
                                            navigator.clipboard
                                                ?.writeText(
                                                    purchase.transaction_id ??
                                                        purchase.reference,
                                                )
                                                .then(() => setCopied(true))
                                        }
                                    >
                                        {copied ? (
                                            <Check className="h-4 w-4 text-emerald-600" />
                                        ) : (
                                            <Copy className="h-4 w-4" />
                                        )}
                                    </button>
                                </span>,
                            )}
                        </dl>
                        {checkbox(
                            found,
                            setFound,
                            t('notes_admin.review.found'),
                            blocked,
                        )}
                        {checkbox(
                            matches,
                            setMatches,
                            t('notes_admin.review.matches'),
                            blocked,
                        )}
                    </>
                )}

                {step === 3 && (
                    <>
                        <p className="rounded-lg border bg-muted/50 p-3 text-sm">
                            {t('notes_admin.review.summary', {
                                name: purchase.user_name,
                                note: purchase.note_title,
                                amount: price,
                            })}
                        </p>
                        <label className="grid gap-2 text-sm">
                            {t('notes_admin.review.type_amount', {
                                amount: purchase.amount,
                            })}
                            <Input
                                autoFocus
                                inputMode="numeric"
                                autoComplete="off"
                                value={typed}
                                onChange={(e) => setTyped(e.target.value)}
                                onPaste={(e) => e.preventDefault()}
                            />
                        </label>
                        {error && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {error}
                            </p>
                        )}
                    </>
                )}

                <DialogFooter className="gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={sending}
                        onClick={() =>
                            step === 1 ? onClose() : setStep(step - 1)
                        }
                    >
                        {step === 1
                            ? t('notes_admin.form.cancel')
                            : t('notes_admin.review.back')}
                    </Button>
                    <Button
                        // A new element each step, so a double click cannot
                        // carry through to the next one.
                        key={step}
                        type="button"
                        disabled={!ready}
                        onClick={(e) => {
                            if (e.detail > 1) {
                                return;
                            }

                            if (step === 3) {
                                confirm();

                                return;
                            }

                            if (step === 1) {
                                checkItec();
                            }

                            setStep(step + 1);
                        }}
                    >
                        {sending && <LoaderCircle className="animate-spin" />}
                        {step === 3
                            ? t('notes_admin.review.unlock')
                            : t('notes_admin.review.continue')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
