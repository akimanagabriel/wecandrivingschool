import { Link, router } from '@inertiajs/react';
import { CalendarClock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

export type Subscription = {
    expiresAt: string;
    secondsLeft: number;
    totalDays: number;
};

const DAY = 86400;

export default function SubscriptionCountdown({
    subscription,
}: {
    subscription: Subscription;
}) {
    const { t, tc, formatDate } = useTranslation();
    // Count from the server's figure, so a wrong device clock does not matter.
    const [deadline] = useState(
        () => Date.now() + subscription.secondsLeft * 1000,
    );
    const [left, setLeft] = useState(subscription.secondsLeft);

    useEffect(() => {
        const timer = setInterval(() => {
            const next = Math.max(
                0,
                Math.round((deadline - Date.now()) / 1000),
            );
            setLeft(next);

            if (next === 0) {
                clearInterval(timer);
                router.reload();
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [deadline]);

    const days = Math.floor(left / DAY);
    const clock = [
        Math.floor((left % DAY) / 3600),
        Math.floor((left % 3600) / 60),
        left % 60,
    ]
        .map((part) => String(part).padStart(2, '0'))
        .join(':');
    const endingSoon = left <= 3 * DAY;
    const percent = subscription.totalDays
        ? Math.min(100, (left / (subscription.totalDays * DAY)) * 100)
        : 0;

    return (
        <Card
            className={cn(
                endingSoon &&
                    'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30',
            )}
        >
            <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <CalendarClock
                            className={cn(
                                'h-5 w-5',
                                endingSoon ? 'text-amber-600' : 'text-primary',
                            )}
                        />
                        <div>
                            <p className="font-semibold">
                                {t('student.subscription.title')}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {t('student.subscription.ends_on', {
                                    date: formatDate(subscription.expiresAt),
                                })}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-2xl font-bold">
                            {tc('student.subscription.days_left', days)}
                        </p>
                        <p
                            className="font-mono text-sm text-muted-foreground tabular-nums"
                            role="timer"
                        >
                            {clock}
                        </p>
                    </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                        className={cn(
                            'h-full rounded-full',
                            endingSoon ? 'bg-amber-500' : 'bg-primary',
                        )}
                        style={{ width: `${percent}%` }}
                    />
                </div>
                {endingSoon && (
                    <Button size="sm" asChild>
                        <Link href="/student/payment">
                            {t('student.subscription.renew')}
                        </Link>
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
