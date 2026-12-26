import { confirmDialog } from '@/components/confirm-dialog';
import type { ConfirmOptions } from '@/components/confirm-dialog';
import { router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';

export type NotesAccess = {
    available: { id: number; title: string }[];
    grants: {
        id: number;
        scope: 'all' | 'note';
        note_title: string | null;
        created_at: string;
        expires_at: string | null;
        granted_by: string | null;
        reason: string | null;
        state: 'active' | 'expired' | 'revoked';
    }[];
    purchases: {
        id: number;
        note_title: string;
        amount: number;
        currency: string;
        paid_at: string;
        revoked: boolean;
    }[];
};

const durations = [
    ['permanent', 'notes_admin.access.permanent'],
    ['7', 'notes_admin.access.days_7'],
    ['30', 'notes_admin.access.days_30'],
    ['90', 'notes_admin.access.days_90'],
    ['custom', 'notes_admin.access.custom'],
] as const;

export default function NoteAccessCard({
    user,
    access,
}: {
    user: { id: number; name: string };
    access: NotesAccess;
}) {
    const { t, formatDate } = useTranslation();
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const form = useForm({
        scope: 'all',
        note_ids: [] as number[],
        duration: 'permanent',
        expires_at: '',
        reason: '',
    });
    const base = `/admin/users/${user.id}/notes-access`;

    const active = access.grants.filter((g) => g.state === 'active');
    const status = active.some((g) => g.scope === 'all')
        ? t('notes_admin.access.status_all')
        : active.length || access.purchases.some((p) => !p.revoked)
          ? t('notes_admin.access.status_some')
          : t('notes_admin.access.status_none');

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(base, {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    };

    const revoke = async (url: string, options: ConfirmOptions) => {
        if (await confirmDialog(options)) {
            router.post(url, {}, { preserveScroll: true });
        }
    };

    const toggle = (id: number) =>
        form.setData(
            'note_ids',
            form.data.note_ids.includes(id)
                ? form.data.note_ids.filter((v) => v !== id)
                : [...form.data.note_ids, id],
        );

    return (
        <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">
                    {t('notes_admin.access.title')}
                </CardTitle>
                <Badge variant="outline">{status}</Badge>
            </CardHeader>
            <CardContent className="space-y-5">
                <div className="flex flex-wrap gap-2">
                    <Dialog open={open} onOpenChange={setOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm">
                                {t('notes_admin.access.grant')}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle>
                                    {t('notes_admin.access.grant')} —{' '}
                                    {user.name}
                                </DialogTitle>
                            </DialogHeader>
                            <form onSubmit={submit} className="space-y-4">
                                {(
                                    [
                                        ['all', 'notes_admin.access.scope_all'],
                                        [
                                            'notes',
                                            'notes_admin.access.scope_notes',
                                        ],
                                    ] as const
                                ).map(([value, label]) => (
                                    <label
                                        key={value}
                                        className="flex items-center gap-2 text-sm"
                                    >
                                        <input
                                            type="radio"
                                            name="scope"
                                            checked={form.data.scope === value}
                                            onChange={() =>
                                                form.setData('scope', value)
                                            }
                                        />
                                        {t(label)}
                                    </label>
                                ))}

                                {form.data.scope === 'notes' && (
                                    <div className="space-y-2">
                                        <Input
                                            type="search"
                                            value={search}
                                            onChange={(e) =>
                                                setSearch(e.target.value)
                                            }
                                            placeholder={t(
                                                'notes_admin.access.search',
                                            )}
                                            aria-label={t(
                                                'notes_admin.access.search',
                                            )}
                                        />
                                        <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                                            {access.available
                                                .filter((n) =>
                                                    n.title
                                                        .toLowerCase()
                                                        .includes(
                                                            search.toLowerCase(),
                                                        ),
                                                )
                                                .map((n) => (
                                                    <label
                                                        key={n.id}
                                                        className="flex items-center gap-2 text-sm"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={form.data.note_ids.includes(
                                                                n.id,
                                                            )}
                                                            onChange={() =>
                                                                toggle(n.id)
                                                            }
                                                        />
                                                        {n.title}
                                                    </label>
                                                ))}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {t('notes_admin.access.selected', {
                                                count: form.data.note_ids
                                                    .length,
                                            })}
                                        </p>
                                        <InputError
                                            message={form.errors.note_ids}
                                        />
                                    </div>
                                )}

                                <div className="grid gap-2">
                                    <Label htmlFor="duration">
                                        {t('notes_admin.access.duration')}
                                    </Label>
                                    <select
                                        id="duration"
                                        className="h-9 rounded-md border bg-background px-3 text-sm"
                                        value={form.data.duration}
                                        onChange={(e) =>
                                            form.setData(
                                                'duration',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        {durations.map(([value, label]) => (
                                            <option key={value} value={value}>
                                                {t(label)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {form.data.duration === 'custom' && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="expires_at">
                                            {t('notes_admin.access.expires_at')}
                                        </Label>
                                        <Input
                                            id="expires_at"
                                            type="date"
                                            required
                                            value={form.data.expires_at}
                                            onChange={(e) =>
                                                form.setData(
                                                    'expires_at',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <InputError
                                            message={form.errors.expires_at}
                                        />
                                    </div>
                                )}
                                <div className="grid gap-2">
                                    <Label htmlFor="reason">
                                        {t('notes_admin.access.reason')}
                                    </Label>
                                    <Input
                                        id="reason"
                                        maxLength={500}
                                        value={form.data.reason}
                                        onChange={(e) =>
                                            form.setData(
                                                'reason',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={
                                        form.processing ||
                                        (form.data.scope === 'notes' &&
                                            form.data.note_ids.length === 0)
                                    }
                                >
                                    {t('notes_admin.access.grant')}
                                </Button>
                            </form>
                        </DialogContent>
                    </Dialog>
                    {active.length > 0 && (
                        <Button
                            size="sm"
                            variant="destructive"
                            onClick={() =>
                                revoke(`${base}/revoke-all`, {
                                    title: t('admin.dialogs.revoke_all_title', {
                                        name: user.name,
                                    }),
                                    message: t(
                                        'admin.dialogs.revoke_all_message',
                                        { name: user.name },
                                    ),
                                    points: [
                                        t('admin.dialogs.revoke_all_p1'),
                                        t('admin.dialogs.revoke_all_p2'),
                                        t('admin.dialogs.revoke_all_p3'),
                                    ],
                                    action: t(
                                        'admin.dialogs.revoke_all_action',
                                    ),
                                    danger: true,
                                })
                            }
                        >
                            {t('notes_admin.access.revoke_all')}
                        </Button>
                    )}
                </div>

                <section>
                    <h3 className="text-sm font-semibold">
                        {t('notes_admin.access.grants')}
                    </h3>
                    {access.grants.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            {t('notes_admin.access.no_grants')}
                        </p>
                    )}
                    <div className="divide-y">
                        {access.grants.map((g) => (
                            <div
                                key={g.id}
                                className="flex flex-wrap items-center justify-between gap-2 py-3"
                            >
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                        {g.scope === 'all'
                                            ? t('notes_admin.access.status_all')
                                            : g.note_title}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {t('notes_admin.access.granted_on', {
                                            date: formatDate(g.created_at),
                                        })}
                                        {' · '}
                                        {g.expires_at
                                            ? t('notes_admin.access.expires', {
                                                  date: formatDate(
                                                      g.expires_at,
                                                  ),
                                              })
                                            : t('notes_admin.access.no_expiry')}
                                        {g.granted_by &&
                                            ` · ${t('notes_admin.access.by', { name: g.granted_by })}`}
                                    </p>
                                    {g.reason && (
                                        <p className="text-xs break-words text-muted-foreground">
                                            {g.reason}
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge
                                        variant={
                                            g.state === 'active'
                                                ? 'success'
                                                : 'secondary'
                                        }
                                    >
                                        {t(
                                            `notes_admin.access.state.${g.state}`,
                                        )}
                                    </Badge>
                                    {g.state !== 'revoked' && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                revoke(
                                                    `${base}/${g.id}/revoke`,
                                                    {
                                                        title: t(
                                                            'admin.dialogs.revoke_grant_title',
                                                        ),
                                                        message: t(
                                                            'admin.dialogs.revoke_grant_message',
                                                        ),
                                                        points: [
                                                            t(
                                                                'admin.dialogs.revoke_grant_p1',
                                                            ),
                                                            t(
                                                                'admin.dialogs.revoke_grant_p2',
                                                            ),
                                                        ],
                                                        action: t(
                                                            'admin.dialogs.revoke_grant_action',
                                                        ),
                                                        danger: true,
                                                    },
                                                )
                                            }
                                        >
                                            {t('notes_admin.access.revoke')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <section>
                    <h3 className="text-sm font-semibold">
                        {t('notes_admin.access.purchases')}
                    </h3>
                    {access.purchases.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            {t('notes_admin.access.no_purchases')}
                        </p>
                    )}
                    <div className="divide-y">
                        {access.purchases.map((p) => (
                            <div
                                key={p.id}
                                className="flex flex-wrap items-center justify-between gap-2 py-3"
                            >
                                <div>
                                    <p className="text-sm font-medium">
                                        {p.note_title}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {p.amount.toLocaleString()} {p.currency}{' '}
                                        · {formatDate(p.paid_at)}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge
                                        variant={
                                            p.revoked ? 'secondary' : 'success'
                                        }
                                    >
                                        {t(
                                            `notes_admin.access.state.${p.revoked ? 'revoked' : 'active'}`,
                                        )}
                                    </Badge>
                                    {!p.revoked && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                revoke(
                                                    `/admin/notes/purchases/${p.id}/revoke`,
                                                    {
                                                        title: t(
                                                            'admin.dialogs.remove_purchase_title',
                                                            { name: user.name },
                                                        ),
                                                        message: t(
                                                            'admin.dialogs.remove_purchase_message',
                                                            { name: user.name },
                                                        ),
                                                        points: [
                                                            t(
                                                                'admin.dialogs.remove_purchase_p1',
                                                            ),
                                                            t(
                                                                'admin.dialogs.remove_purchase_p2',
                                                            ),
                                                            t(
                                                                'admin.dialogs.remove_purchase_p3',
                                                            ),
                                                        ],
                                                        action: t(
                                                            'admin.dialogs.remove_purchase_action',
                                                        ),
                                                        danger: true,
                                                    },
                                                )
                                            }
                                        >
                                            {t('notes_admin.access.revoke')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </CardContent>
        </Card>
    );
}
