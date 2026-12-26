import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    BookOpen,
    CheckCircle,
    ChevronRight,
    Clock,
    Play,
    Target,
    TrendingUp,
    Trophy,
    XCircle,
} from 'lucide-react';
import SubscriptionCountdown, {
    type Subscription,
} from '@/components/subscription-countdown';
import Heading from '@/components/heading';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';
import type { RecentAttempt, WeCanPageProps } from '@/types/wecan';

type Props = WeCanPageProps<{
    hasAccess: boolean;
    subscription: Subscription | null;
    passRate: number;
    totalAttempts: number;
    bestScore: number;
    recentAttempts: RecentAttempt[];
    activeAttempt: { id: number; remainingSeconds: number } | null;
}>;

export default function StudentDashboard({
    hasAccess,
    subscription,
    passRate,
    totalAttempts,
    bestScore,
    recentAttempts,
    activeAttempt,
}: Props) {
    const { flash, rules } = usePage<WeCanPageProps>().props;
    const { t, formatDate } = useTranslation();

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: t('student.dashboard.breadcrumb'),
            href: '/student/dashboard',
        },
    ];

    const stats = [
        {
            label: t('student.dashboard.total_attempts'),
            value: totalAttempts,
            icon: BookOpen,
            color: 'text-blue-500',
        },
        {
            label: t('student.dashboard.best_score'),
            value: `${bestScore}%`,
            icon: Trophy,
            color: 'text-yellow-500',
        },
        {
            label: t('student.dashboard.pass_rate'),
            value: `${passRate}%`,
            icon: TrendingUp,
            color: 'text-green-500',
        },
        {
            label: t('student.dashboard.pass_mark'),
            value: `${rules.passMarks}/${rules.questions} (${rules.passScore}%)`,
            icon: Target,
            color: 'text-purple-500',
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('student.dashboard.head_title')} />
            <div className="flex flex-col gap-6 p-4 md:p-6">
                <Heading
                    title={t('student.dashboard.title')}
                    description={t('student.dashboard.description')}
                />

                {/* Flash messages */}
                {flash?.success && (
                    <Alert>
                        <CheckCircle className="h-4 w-4" />
                        <AlertDescription>{flash.success}</AlertDescription>
                    </Alert>
                )}
                {flash?.error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{flash.error}</AlertDescription>
                    </Alert>
                )}

                {subscription && (
                    <SubscriptionCountdown subscription={subscription} />
                )}

                {/* Active quiz banner */}
                {activeAttempt && (
                    <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30">
                        <CardContent className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-3">
                                <Clock className="h-5 w-5 animate-pulse text-blue-500" />
                                <div>
                                    <p className="font-semibold text-blue-800 dark:text-blue-200">
                                        {t('student.dashboard.in_progress')}
                                    </p>
                                    <p className="text-sm text-blue-600 dark:text-blue-400">
                                        {t('student.dashboard.resume_hint')}
                                    </p>
                                </div>
                            </div>
                            <Button
                                size="sm"
                                onClick={() =>
                                    router.visit(`/quiz/${activeAttempt.id}`)
                                }
                            >
                                <Play className="mr-1 h-3.5 w-3.5" />{' '}
                                {t('student.dashboard.resume')}
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {stats.map((s) => (
                        <Card key={s.label}>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    {s.label}
                                </CardTitle>
                                <s.icon className={`h-4 w-4 ${s.color}`} />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {s.value}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Start quiz CTA */}
                {hasAccess && (
                    <Card className="bg-primary text-primary-foreground">
                        <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
                            <div>
                                <h3 className="text-lg font-bold">
                                    {t('student.dashboard.ready')}
                                </h3>
                                <p className="text-sm opacity-80">
                                    {t('student.dashboard.ready_details')}
                                </p>
                            </div>
                            <Button
                                variant="secondary"
                                size="lg"
                                className="shrink-0 font-bold"
                                onClick={() => router.post('/quiz/start')}
                            >
                                <Play className="mr-2 h-4 w-4" />{' '}
                                {t('student.dashboard.start')}
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Recent attempts */}
                {recentAttempts.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('student.dashboard.recent')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {recentAttempts.map((a) => (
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
                                                    {t(
                                                        'student.dashboard.score',
                                                    )}{' '}
                                                    <span
                                                        className={
                                                            a.is_passed
                                                                ? 'font-bold text-green-600'
                                                                : 'font-bold text-red-500'
                                                        }
                                                    >
                                                        {a.score}%
                                                    </span>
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
                                                                  'student.dashboard.pass',
                                                              )
                                                            : t(
                                                                  'student.dashboard.fail',
                                                              )}
                                                    </Badge>
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {t(
                                                        'student.dashboard.correct',
                                                        {
                                                            correct:
                                                                a.correct_answers,
                                                            total: a.total_questions,
                                                        },
                                                    )}
                                                    {a.started_at
                                                        ? ` · ${formatDate(a.started_at)}`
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
                                            className="gap-1"
                                        >
                                            {t('student.dashboard.view')}{' '}
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {recentAttempts.length === 0 && (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                            <BookOpen className="h-10 w-10 text-muted-foreground/40" />
                            <p className="text-muted-foreground">
                                {t('student.dashboard.empty')}
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
