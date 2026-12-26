import { confirmDialog } from '@/components/confirm-dialog';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';
import AccessDialog from '@/components/access-dialog';
import NoteAccessCard from '@/components/note-access-card';
import type { NotesAccess } from '@/components/note-access-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';
import type { TranslationKey } from '@/types/translation-keys';
import type { WeCanPageProps } from '@/types/wecan';

type AttemptRow = {
    id: number;
    score: number;
    is_passed: boolean;
    started_at: string;
    ended_at: string;
};
type PaymentRow = {
    id: number;
    amount: number;
    currency: string;
    payment_method: string;
    status: string;
    paid_at: string | null;
};
type UserDetail = {
    id: number;
    name: string;
    email: string;
    roles: string[];
    has_access: boolean;
    is_active: boolean;
    pass_rate: number;
};

type Props = WeCanPageProps<{
    user: UserDetail;
    attempts: AttemptRow[];
    payments: PaymentRow[];
    notesAccess: NotesAccess;
}>;

const statusLabels: Record<string, TranslationKey> = {
    completed: 'admin.status.completed',
    pending: 'admin.status.pending',
    failed: 'admin.status.failed',
    refunded: 'admin.status.refunded',
};

const methodLabels: Record<string, TranslationKey> = {
    stripe: 'admin.methods.stripe',
    mtn_momo: 'admin.methods.mtn_momo',
    airtel_money: 'admin.methods.airtel_money',
    cash: 'admin.methods.cash',
    admin_grant: 'admin.methods.admin_grant',
};

const roleLabels: Record<string, TranslationKey> = {
    admin: 'admin.roles.admin',
    student: 'admin.roles.student',
};

export default function UserShow({
    user,
    attempts,
    payments,
    notesAccess,
}: Props) {
    const { t, formatDate } = useTranslation();
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('admin.common.admin'), href: '/admin' },
        { title: t('admin.users.breadcrumb'), href: '/admin/users' },
        { title: user.name, href: '#' },
    ];

    const toggleActive = async () => {
        if (
            user.is_active &&
            !(await confirmDialog({
                title: t('admin.dialogs.disable_title', { name: user.name }),
                message: t('admin.dialogs.disable_message'),
                points: [
                    t('admin.dialogs.disable_p1'),
                    t('admin.dialogs.disable_p2'),
                ],
                action: t('admin.user_show.disable'),
                danger: true,
            }))
        ) {
            return;
        }

        router.post(
            `/admin/users/${user.id}/toggle-active`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head
                title={t('admin.user_show.head_title', { name: user.name })}
            />
            <div className="flex flex-col gap-6 p-4 md:p-6">
                <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={() => router.visit('/admin/users')}
                >
                    <ArrowLeft className="mr-1.5 h-4 w-4" />{' '}
                    {t('admin.user_show.back')}
                </Button>

                <Card>
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold">
                                    {user.name}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {user.email}
                                </p>
                            </div>
                            <div className="flex flex-col items-end gap-1.5">
                                <Badge
                                    variant={
                                        user.roles[0] === 'admin'
                                            ? 'default'
                                            : 'secondary'
                                    }
                                    className="capitalize"
                                >
                                    {roleLabels[user.roles[0]]
                                        ? t(roleLabels[user.roles[0]])
                                        : (user.roles[0] ??
                                          t('admin.roles.none'))}
                                </Badge>
                                {!user.is_active && (
                                    <Badge variant="destructive">
                                        {t('admin.user_show.disabled')}
                                    </Badge>
                                )}
                                <Badge
                                    variant={
                                        user.has_access ? 'default' : 'outline'
                                    }
                                >
                                    {user.has_access
                                        ? t('admin.user_show.access_active')
                                        : t('admin.user_show.no_access')}
                                </Badge>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-3 gap-4 border-t pt-5 text-center">
                            <div>
                                <p className="text-2xl font-bold text-blue-600">
                                    {attempts.length}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {t('admin.user_show.attempts')}
                                </p>
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-green-600">
                                    {user.pass_rate}%
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {t('admin.user_show.pass_rate')}
                                </p>
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-yellow-600">
                                    {attempts.length > 0
                                        ? Math.max(
                                              ...attempts.map((a) => a.score),
                                          )
                                        : 0}
                                    %
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {t('admin.user_show.best_score')}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4">
                            <AccessDialog user={user}>
                                <Button
                                    variant={
                                        user.has_access ? 'outline' : 'default'
                                    }
                                    size="sm"
                                    className="w-full"
                                >
                                    {user.has_access
                                        ? t('admin.access.manage')
                                        : t('admin.user_show.grant')}
                                </Button>
                            </AccessDialog>
                        </div>

                        {!user.roles.includes('admin') && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="mt-2 w-full"
                                onClick={toggleActive}
                            >
                                {user.is_active
                                    ? t('admin.user_show.disable')
                                    : t('admin.user_show.enable')}
                            </Button>
                        )}
                    </CardContent>
                </Card>

                {!user.roles.includes('admin') && (
                    <NoteAccessCard user={user} access={notesAccess} />
                )}

                {attempts.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('admin.user_show.quiz_history')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {attempts.map((a) => (
                                    <div
                                        key={a.id}
                                        className="flex items-center justify-between px-6 py-3"
                                    >
                                        <div className="flex items-center gap-3">
                                            {a.is_passed ? (
                                                <CheckCircle className="h-4 w-4 text-green-500" />
                                            ) : (
                                                <XCircle className="h-4 w-4 text-red-400" />
                                            )}
                                            <div>
                                                <p className="text-sm font-medium">
                                                    {a.score}%
                                                    <Badge
                                                        variant={
                                                            a.is_passed
                                                                ? 'default'
                                                                : 'destructive'
                                                        }
                                                        className="ml-2 text-[10px]"
                                                    >
                                                        {a.is_passed
                                                            ? t(
                                                                  'admin.user_show.pass',
                                                              )
                                                            : t(
                                                                  'admin.user_show.fail',
                                                              )}
                                                    </Badge>
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {a.started_at
                                                        ? formatDate(
                                                              a.started_at,
                                                              'datetime',
                                                          )
                                                        : ''}
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                router.visit(
                                                    `/quiz/${a.id}/results`,
                                                )
                                            }
                                        >
                                            {t('admin.user_show.view')}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {payments.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('admin.user_show.payment_history')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {payments.map((p) => (
                                    <div
                                        key={p.id}
                                        className="flex items-center justify-between px-6 py-3"
                                    >
                                        <div>
                                            <p className="text-sm font-medium">
                                                {Number(
                                                    p.amount,
                                                ).toLocaleString()}{' '}
                                                {p.currency}
                                            </p>
                                            <p className="text-xs text-muted-foreground capitalize">
                                                {methodLabels[p.payment_method]
                                                    ? t(
                                                          methodLabels[
                                                              p.payment_method
                                                          ],
                                                      )
                                                    : p.payment_method.replace(
                                                          '_',
                                                          ' ',
                                                      )}{' '}
                                                ·{' '}
                                                {p.paid_at
                                                    ? formatDate(p.paid_at)
                                                    : t(
                                                          'admin.user_show.pending',
                                                      )}
                                            </p>
                                        </div>
                                        <Badge
                                            variant={
                                                p.status === 'completed'
                                                    ? 'default'
                                                    : p.status === 'pending'
                                                      ? 'secondary'
                                                      : 'destructive'
                                            }
                                        >
                                            {statusLabels[p.status]
                                                ? t(statusLabels[p.status])
                                                : p.status}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
