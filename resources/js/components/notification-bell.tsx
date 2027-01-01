import { router } from '@inertiajs/react';
import { Bell, CheckCircle2, KeyRound, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import type { TranslationKey } from '@/types/translation-keys';

type Item = {
    id: string;
    kind: string;
    params: Record<string, string | number>;
    url: string;
    read: boolean;
    createdAt: string;
};
type Feed = { unread: number; items: Item[] };

/** How often a page that is being looked at asks for news. */
const EVERY = 45_000;

const send = (url: string) =>
    fetch(url, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'X-XSRF-TOKEN': decodeURIComponent(
                document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
            ),
        },
    });

export default function NotificationBell() {
    const { t, formatDate, locale } = useTranslation();
    const [feed, setFeed] = useState<Feed>({ unread: 0, items: [] });
    const known = useRef<Set<string> | null>(null);

    const text = (item: Item, part: 'title' | 'body') =>
        t(
            `messages.notifications.${item.kind}_${part}` as TranslationKey,
            item.params,
        );
    // The toast is written by the latest text function without restarting the timer.
    const describe = useRef(text);
    useEffect(() => {
        describe.current = text;
    });

    const load = useCallback(async () => {
        try {
            const response = await fetch('/notifications', {
                headers: { Accept: 'application/json' },
            });

            if (!response.ok) {
                return;
            }

            const next: Feed = await response.json();
            const fresh = next.items.filter(
                (item) => !item.read && known.current?.has(item.id) === false,
            );
            known.current = new Set(next.items.map((item) => item.id));
            setFeed(next);

            // Announces only what arrived while the page was open.
            if (fresh[0]) {
                toast.info(describe.current(fresh[0], 'title'), {
                    id: fresh[0].id,
                    description: describe.current(fresh[0], 'body'),
                });
            }
        } catch {
            // Offline for a moment: the next round tries again.
        }
    }, []);

    useEffect(() => {
        const whenVisible = () => {
            if (document.visibilityState === 'visible') {
                void load();
            }
        };

        whenVisible();
        const timer = setInterval(whenVisible, EVERY);
        document.addEventListener('visibilitychange', whenVisible);
        const off = router.on('success', whenVisible);

        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', whenVisible);
            off();
        };
    }, [load]);

    const open = async (item: Item) => {
        if (!item.read) {
            await send(`/notifications/${item.id}/read`);
        }

        router.visit(item.url);
    };

    const readAll = async () => {
        await send('/notifications/read-all');
        await load();
    };

    const when = (date: string) => {
        const minutes = Math.round((Date.parse(date) - Date.now()) / 60_000);

        // Browsers have no relative wording for Kinyarwanda, and old news reads better as a date.
        if (locale === 'rw' || minutes < -60 * 24 * 7) {
            return formatDate(date);
        }

        const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

        return minutes > -60
            ? format.format(Math.min(minutes, 0), 'minute')
            : minutes > -60 * 24
              ? format.format(Math.round(minutes / 60), 'hour')
              : format.format(Math.round(minutes / 1440), 'day');
    };

    return (
        <DropdownMenu onOpenChange={(isOpen) => isOpen && void load()}>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="relative"
                    aria-label={t('messages.notifications.open', {
                        count: feed.unread,
                    })}
                    data-test="notification-bell"
                >
                    <Bell className="size-4" />
                    {feed.unread > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white">
                            {feed.unread > 9 ? '9+' : feed.unread}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="z-[100] w-[min(22rem,calc(100vw-1.5rem))] p-0"
            >
                <div className="flex items-center justify-between gap-3 border-b px-3 py-2">
                    <p className="text-sm font-semibold">
                        {t('messages.notifications.title')}
                    </p>
                    {feed.unread > 0 && (
                        <button
                            type="button"
                            onClick={readAll}
                            className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                        >
                            {t('messages.notifications.read_all')}
                        </button>
                    )}
                </div>
                <div className="max-h-[min(24rem,70vh)] overflow-y-auto p-1">
                    {feed.items.length === 0 && (
                        <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                            {t('messages.notifications.empty')}
                        </p>
                    )}
                    {feed.items.map((item) => {
                        const bad = /failed|revoked/.test(item.kind);
                        const Icon = bad
                            ? XCircle
                            : item.kind.includes('payment')
                              ? CheckCircle2
                              : KeyRound;

                        return (
                            <DropdownMenuItem
                                key={item.id}
                                onSelect={() => void open(item)}
                                className={cn(
                                    'cursor-pointer items-start gap-3 rounded-md px-3 py-2.5',
                                    !item.read && 'bg-muted/60',
                                )}
                            >
                                <Icon
                                    className={cn(
                                        'mt-0.5 size-4 shrink-0',
                                        bad
                                            ? '!text-red-600'
                                            : '!text-emerald-600',
                                    )}
                                />
                                <span className="min-w-0 flex-1">
                                    <span
                                        className={cn(
                                            'block text-sm',
                                            item.read
                                                ? 'font-medium'
                                                : 'font-bold',
                                        )}
                                    >
                                        {text(item, 'title')}
                                    </span>
                                    <span className="block text-xs text-muted-foreground">
                                        {text(item, 'body')}
                                    </span>
                                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                        {when(item.createdAt)}
                                    </span>
                                </span>
                                {!item.read && (
                                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-blue-600" />
                                )}
                            </DropdownMenuItem>
                        );
                    })}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
