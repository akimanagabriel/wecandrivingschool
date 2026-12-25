import { useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import type { NoteSummary } from '@/types/notes';

const methods = [
    { value: 'mtn_momo', label: 'MTN MoMo' },
    { value: 'airtel_money', label: 'Airtel Money' },
];

export default function NotePurchaseDialog({ note }: { note: NoteSummary }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const form = useForm({ phone: '', payment_method: 'mtn_momo' });
    const price = `${note.price.toLocaleString()} ${note.currency}`;
    const paymentError = (form.errors as Record<string, string>).payment;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/student/notes/${note.id}/purchase`, {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="lg">{t('notes.locked.unlock')}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('notes.payment.title')}</DialogTitle>
                    <DialogDescription>
                        {t('notes.payment.description')}
                    </DialogDescription>
                </DialogHeader>

                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border p-3 text-sm">
                    <dt className="text-muted-foreground">
                        {t('notes.payment.note')}
                    </dt>
                    <dd className="font-medium">{note.title}</dd>
                    <dt className="text-muted-foreground">
                        {t('notes.payment.amount')}
                    </dt>
                    <dd className="font-medium">{price}</dd>
                </dl>

                <form onSubmit={submit} className="space-y-4">
                    <fieldset className="grid gap-2">
                        <legend className="mb-1 text-sm font-medium">
                            {t('notes.payment.method')}
                        </legend>
                        <div className="grid grid-cols-2 gap-2">
                            {methods.map((method) => (
                                <Button
                                    key={method.value}
                                    type="button"
                                    variant={
                                        form.data.payment_method ===
                                        method.value
                                            ? 'default'
                                            : 'outline'
                                    }
                                    aria-pressed={
                                        form.data.payment_method ===
                                        method.value
                                    }
                                    onClick={() =>
                                        form.setData(
                                            'payment_method',
                                            method.value,
                                        )
                                    }
                                >
                                    {method.label}
                                </Button>
                            ))}
                        </div>
                    </fieldset>
                    <div className="grid gap-2">
                        <Label htmlFor="note-phone">
                            {t('notes.payment.phone')}
                        </Label>
                        <Input
                            id="note-phone"
                            type="tel"
                            inputMode="numeric"
                            placeholder="078XXXXXXX"
                            required
                            value={form.data.phone}
                            onChange={(e) =>
                                form.setData('phone', e.target.value)
                            }
                        />
                        <InputError
                            message={form.errors.phone ?? paymentError}
                        />
                    </div>
                    <Button
                        type="submit"
                        className="w-full"
                        disabled={form.processing}
                    >
                        {form.processing
                            ? t('notes.payment.processing')
                            : t('notes.payment.pay', { amount: price })}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
