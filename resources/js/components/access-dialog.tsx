import { confirmDialog } from '@/components/confirm-dialog';
import { router } from '@inertiajs/react';
import { useState, type FormEvent, type ReactNode } from 'react';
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

type Props = {
    user: { id: number; name: string; has_access: boolean };
    children: ReactNode;
};

export default function AccessDialog({ user, children }: Props) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [days, setDays] = useState('7');
    const [amount, setAmount] = useState('');
    const [busy, setBusy] = useState(false);

    const send = (url: string, data: Record<string, number> = {}) =>
        router.post(url, data, {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onSuccess: () => setOpen(false),
            onFinish: () => setBusy(false),
        });

    const grant = (event: FormEvent) => {
        event.preventDefault();
        send(`/admin/users/${user.id}/grant-access`, {
            days: Number(days),
            amount: Number(amount || 0),
        });
    };

    const revoke = async () => {
        if (
            await confirmDialog({
                title: t('admin.dialogs.end_access_title', { name: user.name }),
                message: t('admin.dialogs.end_access_message', {
                    name: user.name,
                }),
                points: [
                    t('admin.dialogs.end_access_p1'),
                    t('admin.dialogs.end_access_p2'),
                    t('admin.dialogs.end_access_p3'),
                ],
                action: t('admin.dialogs.end_access_action'),
                danger: true,
            })
        ) {
            send(`/admin/users/${user.id}/revoke-access`);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {t('admin.access.title', { name: user.name })}
                    </DialogTitle>
                    <DialogDescription>
                        {t('admin.access.description')}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={grant} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="access-days">
                            {t('admin.access.days')}
                        </Label>
                        <Input
                            id="access-days"
                            type="number"
                            min={1}
                            max={365}
                            required
                            value={days}
                            onChange={(e) => setDays(e.target.value)}
                        />
                        <div className="flex gap-2">
                            {[1, 3, 7, 30].map((value) => (
                                <Button
                                    key={value}
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setDays(String(value))}
                                >
                                    {value}
                                </Button>
                            ))}
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="access-amount">
                            {t('admin.access.amount')}
                        </Label>
                        <Input
                            id="access-amount"
                            type="number"
                            min={0}
                            placeholder="0"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                            {t('admin.access.amount_help')}
                        </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                        {user.has_access && (
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={busy}
                                onClick={revoke}
                            >
                                {t('admin.user_show.revoke')}
                            </Button>
                        )}
                        <Button type="submit" disabled={busy}>
                            {t('admin.user_show.grant')}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
