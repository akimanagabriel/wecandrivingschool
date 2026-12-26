import { PassMark } from '@/components/exam-rules';
import { useTranslation } from '@/hooks/use-translation';
import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle,
    ChevronDown,
    ChevronUp,
    Clock,
    Home,
    Mic,
    RotateCcw,
    Trophy,
    XCircle,
    Lightbulb,
    Ban,
} from 'lucide-react';
import AudioPlayer from '@/components/audio-player';
import Heading from '@/components/heading';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type {
    AnswerReview,
    QuizResultAttempt,
    WeCanPageProps,
} from '@/types/wecan';

type Props = WeCanPageProps<{
    attempt: QuizResultAttempt;
    answers: AnswerReview[];
}>;

type FilterType = 'all' | 'correct' | 'incorrect';

export default function Results({ attempt, answers }: Props) {
    const { t } = useTranslation();
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: t('student.results.breadcrumb_dashboard'),
            href: '/student/dashboard',
        },
        { title: t('student.results.breadcrumb'), href: '#' },
    ];
    const [expanded, setExpanded] = useState<number | null>(null);
    const [filter, setFilter] = useState<FilterType>('all');

    const isPassed = attempt.is_passed;
    const filtered = answers.filter((a) =>
        filter === 'all'
            ? true
            : filter === 'correct'
              ? a.is_correct
              : !a.is_correct,
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('student.results.head_title')} />
            <div className="mx-auto flex max-w-4xl flex-col gap-8 p-4 md:p-8">
                <div className="flex items-center justify-between">
                    <Heading title={t('student.results.title')} />
                    <Badge
                        variant={isPassed ? 'secondary' : 'destructive'}
                        className="px-4 py-1 text-sm"
                    >
                        {t('student.results.attempt', { id: attempt.id })}
                    </Badge>
                </div>

                {/* Timeout banner */}
                {attempt.is_timed_out && (
                    <Alert
                        variant="destructive"
                        className="border-red-200 bg-red-50 dark:bg-red-950/20"
                    >
                        <Clock className="h-4 w-4" />
                        <AlertDescription className="font-medium">
                            {t('student.results.timeout')}
                        </AlertDescription>
                    </Alert>
                )}

                {/* Master Score Card — Premium Glassmorphism Design */}
                <div className="relative overflow-hidden rounded-3xl border border-white/20 shadow-2xl transition-all duration-500">
                    {/* Dynamic Background Gradients */}
                    <div
                        className={cn(
                            'absolute inset-0 -z-10 opacity-10 blur-3xl',
                            isPassed
                                ? 'bg-linear-to-br from-green-400 to-emerald-600'
                                : 'bg-linear-to-br from-red-400 to-rose-600',
                        )}
                    />

                    <Card
                        className={cn(
                            'border-none bg-background/60 backdrop-blur-xl',
                            isPassed
                                ? 'dark:bg-emerald-950/20'
                                : 'dark:bg-rose-950/20',
                        )}
                    >
                        <CardContent className="p-10 text-center">
                            <div className="mb-6 flex justify-center">
                                <div
                                    className={cn(
                                        'flex h-24 w-24 items-center justify-center rounded-3xl shadow-xl transition-transform duration-500 hover:rotate-12',
                                        isPassed
                                            ? 'bg-green-100 dark:bg-green-900/40'
                                            : 'bg-red-100 dark:bg-red-900/40',
                                    )}
                                >
                                    {isPassed ? (
                                        <Trophy className="h-14 w-14 text-yellow-500 drop-shadow-md" />
                                    ) : (
                                        <AlertCircle className="h-14 w-14 text-red-500 drop-shadow-md" />
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p
                                    className={cn(
                                        'text-7xl font-black tracking-tighter drop-shadow-sm',
                                        isPassed
                                            ? 'text-green-600 dark:text-green-400'
                                            : 'text-red-600 dark:text-red-400',
                                    )}
                                >
                                    {attempt.score}%
                                </p>
                                <div className="flex items-center justify-center gap-2">
                                    <h2
                                        className={cn(
                                            'text-2xl font-bold tracking-widest uppercase',
                                            isPassed
                                                ? 'text-green-600 dark:text-green-400'
                                                : 'text-red-600 dark:text-red-400',
                                        )}
                                    >
                                        {isPassed
                                            ? t('student.results.passed')
                                            : t('student.results.failed')}
                                    </h2>
                                </div>
                                <p className="font-medium text-muted-foreground">
                                    {isPassed
                                        ? t('student.results.passed_message')
                                        : t('student.results.failed_message')}
                                </p>
                                <PassMark />
                            </div>

                            <div className="mx-auto mt-10 grid max-w-sm grid-cols-3 gap-4">
                                <div className="rounded-2xl border border-green-100 bg-green-50 p-4 dark:border-green-800/30 dark:bg-green-900/20">
                                    <p className="text-3xl font-black text-green-600">
                                        {attempt.correct_answers}
                                    </p>
                                    <p className="text-[10px] font-bold tracking-widest text-green-700/70 uppercase dark:text-green-400/70">
                                        {t('student.results.correct')}
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-red-100 bg-red-50 p-4 dark:border-red-800/30 dark:bg-red-900/20">
                                    <p className="text-3xl font-black text-red-500">
                                        {attempt.incorrect_answers}
                                    </p>
                                    <p className="text-[10px] font-bold tracking-widest text-red-700/70 uppercase dark:text-red-400/70">
                                        {t('student.results.wrong')}
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-border/50 bg-muted/50 p-4">
                                    <p className="text-3xl font-black">
                                        {attempt.total_questions}
                                    </p>
                                    <p className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
                                        {t('student.results.total')}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
                                <Button
                                    size="lg"
                                    className="h-14 rounded-2xl px-8 shadow-lg transition-all hover:shadow-xl active:scale-95"
                                    onClick={() => router.post('/quiz/start')}
                                >
                                    <RotateCcw className="mr-2 h-5 w-5" />{' '}
                                    {t('student.results.retake')}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="lg"
                                    className="h-14 rounded-2xl px-8 shadow-sm hover:bg-background/80"
                                    onClick={() =>
                                        router.visit('/student/dashboard')
                                    }
                                >
                                    <Home className="mr-2 h-5 w-5" />{' '}
                                    {t('student.results.home')}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Answer review section */}
                <div className="space-y-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="flex items-center gap-2 text-xl font-bold">
                            <CheckCircle className="h-5 w-5 text-primary" />
                            {t('student.results.breakdown')}
                        </h3>

                        <div className="inline-flex rounded-xl border border-border/50 bg-muted/50 p-1 backdrop-blur-sm">
                            {(
                                ['all', 'correct', 'incorrect'] as FilterType[]
                            ).map((f) => (
                                <button
                                    key={f}
                                    onClick={() => {
                                        setFilter(f);
                                        setExpanded(null);
                                    }}
                                    className={cn(
                                        'rounded-lg px-4 py-1.5 text-xs font-bold tracking-wider uppercase transition-all',
                                        filter === f
                                            ? 'bg-background text-foreground shadow-md'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                    )}
                                >
                                    {t(`student.results.filter_${f}`)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <Card className="overflow-hidden border-muted/60 shadow-sm">
                        <CardContent className="p-0">
                            <div className="divide-y divide-muted/60">
                                {filtered.map((ans, i) => (
                                    <div
                                        key={ans.question_id}
                                        className="group overflow-hidden transition-colors hover:bg-muted/5"
                                    >
                                        <button
                                            className="flex w-full items-start gap-4 px-6 py-5 text-left transition-all"
                                            onClick={() =>
                                                setExpanded(
                                                    expanded === i ? null : i,
                                                )
                                            }
                                        >
                                            <span
                                                className={cn(
                                                    'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-300 group-hover:scale-110',
                                                    ans.is_correct
                                                        ? 'text-green-500'
                                                        : 'text-red-500',
                                                )}
                                            >
                                                {ans.is_correct ? (
                                                    <CheckCircle className="h-6 w-6" />
                                                ) : (
                                                    <XCircle className="h-6 w-6" />
                                                )}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[15px] leading-relaxed font-semibold transition-colors group-hover:text-primary">
                                                    {ans.question_text}
                                                </p>
                                                <div className="mt-2 flex items-center gap-2">
                                                    <Badge
                                                        variant="outline"
                                                        className="border-muted-foreground/20 px-2 py-0 text-[10px] font-black tracking-widest uppercase"
                                                    >
                                                        {ans.category}
                                                    </Badge>
                                                    {!ans.is_correct &&
                                                        ans.explanation_audio_url && (
                                                            <Badge
                                                                variant="secondary"
                                                                className="bg-violet-100 px-2 text-[10px] font-black tracking-widest text-violet-700 uppercase dark:bg-violet-900/40 dark:text-violet-300"
                                                            >
                                                                <Mic className="mr-1 h-3 w-3" />{' '}
                                                                {t(
                                                                    'student.results.audio',
                                                                )}
                                                            </Badge>
                                                        )}
                                                </div>
                                            </div>
                                            <div className="mt-1 flex flex-col items-center">
                                                {expanded === i ? (
                                                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                                                ) : (
                                                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                                                )}
                                            </div>
                                        </button>

                                        {/* Animated Disclosure Panel */}
                                        <div
                                            className={cn(
                                                'overflow-hidden transition-all duration-300 ease-in-out',
                                                expanded === i
                                                    ? 'max-h-[1000px] opacity-100'
                                                    : 'max-h-0 opacity-0',
                                            )}
                                        >
                                            <div className="mx-6 mt-2 mb-6 space-y-4 rounded-2xl border border-muted/50 bg-muted/40 p-6">
                                                <div className="grid gap-3">
                                                    {ans.all_options.map(
                                                        (opt, oi) => {
                                                            const isSel =
                                                                opt.text ===
                                                                ans.selected_option;
                                                            const isCor =
                                                                opt.is_correct;
                                                            return (
                                                                <div
                                                                    key={oi}
                                                                    className={cn(
                                                                        'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm transition-all',
                                                                        isCor &&
                                                                            'border-green-200 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300',
                                                                        isSel &&
                                                                            !isCor &&
                                                                            'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300',
                                                                        !isCor &&
                                                                            !isSel &&
                                                                            'border-muted/50 bg-background text-muted-foreground opacity-60',
                                                                    )}
                                                                >
                                                                    {isCor && (
                                                                        <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
                                                                    )}
                                                                    {isSel &&
                                                                        !isCor && (
                                                                            <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                                                                        )}
                                                                    {!isCor &&
                                                                        !isSel && (
                                                                            <div className="h-4 w-4 shrink-0" />
                                                                        )}

                                                                    <span className="flex-1">
                                                                        {
                                                                            opt.text
                                                                        }
                                                                    </span>

                                                                    {isCor && (
                                                                        <Badge
                                                                            variant="secondary"
                                                                            className="bg-green-500/10 text-[10px] font-black text-green-700 uppercase dark:text-green-400"
                                                                        >
                                                                            {t(
                                                                                'student.results.correct',
                                                                            )}
                                                                        </Badge>
                                                                    )}
                                                                    {isSel &&
                                                                        !isCor && (
                                                                            <Badge
                                                                                variant="destructive"
                                                                                className="text-[10px] font-black uppercase"
                                                                            >
                                                                                {t(
                                                                                    'student.results.your_choice',
                                                                                )}
                                                                            </Badge>
                                                                        )}
                                                                </div>
                                                            );
                                                        },
                                                    )}
                                                </div>

                                                {!ans.selected_option && (
                                                    <div className="flex items-center gap-2 rounded-xl bg-orange-100/50 p-3 text-xs font-bold text-orange-700 dark:bg-orange-950/30 dark:text-orange-400">
                                                        <Ban className="h-4 w-4" />{' '}
                                                        {t(
                                                            'student.results.not_answered',
                                                        )}
                                                    </div>
                                                )}

                                                {ans.image_path && (
                                                    <div className="flex justify-center rounded-xl border border-muted bg-muted/20 p-3">
                                                        <img
                                                            src={`/storage/${ans.image_path}`}
                                                            alt={t(
                                                                'student.results.image_alt',
                                                            )}
                                                            className="max-h-48 w-auto rounded-lg object-contain"
                                                        />
                                                    </div>
                                                )}

                                                {ans.explanation && (
                                                    <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-sm leading-relaxed text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300">
                                                        <div className="mb-2 flex items-center gap-2 text-[10px] font-black tracking-widest text-blue-700/70 uppercase dark:text-blue-400/70">
                                                            <Lightbulb className="h-4 w-4" />{' '}
                                                            {t(
                                                                'student.results.explanation',
                                                            )}
                                                        </div>
                                                        {ans.explanation}
                                                    </div>
                                                )}

                                                {/* Audio explanation — for incorrect answers */}
                                                {!ans.is_correct &&
                                                    ans.explanation_audio_url && (
                                                        <div className="space-y-3">
                                                            <div className="flex items-center gap-2 text-[10px] font-black tracking-widest text-violet-700 uppercase dark:text-violet-400">
                                                                <Mic className="h-4 w-4" />{' '}
                                                                {t(
                                                                    'student.results.listen',
                                                                )}
                                                            </div>
                                                            <AudioPlayer
                                                                url={
                                                                    ans.explanation_audio_url
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {filtered.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground opacity-50">
                                    <Ban className="mb-4 h-12 w-12" />
                                    <p className="text-sm font-bold tracking-widest uppercase">
                                        {t('student.results.empty')}
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
