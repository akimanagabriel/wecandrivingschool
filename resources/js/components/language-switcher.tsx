import { router } from '@inertiajs/react';
import { Check, ChevronDown, Globe, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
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
import { update } from '@/routes/locale';

export function LanguageSwitcher({ className }: { className?: string }) {
    const { t, locale, locales } = useTranslation();
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    const change = (next: string) => {
        if (next === locale || loading) {
            return;
        }

        const fail = (event?: Event) => {
            // Stop Inertia's own error overlay from covering the page.
            event?.preventDefault();
            toast.error(t('messages.language.error'));
        };
        let unsubscribe: (() => void)[] = [];

        router.post(
            update.url(),
            { locale: next },
            {
                // Reload only the language props so form input, quiz timers and
                // option order on the current page stay exactly as they are.
                only: ['locale', 'translations', 'errors'],
                preserveState: true,
                preserveScroll: true,
                onStart: () => {
                    setLoading(true);
                    unsubscribe = [
                        router.on('invalid', fail),
                        router.on('exception', fail),
                    ];
                },
                onFinish: () => {
                    setLoading(false);
                    unsubscribe.forEach((off) => off());
                },
                onError: () => fail(),
            },
        );
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={loading}
                    aria-label={t('messages.language.label')}
                    className={cn('gap-1.5', className)}
                >
                    {loading ? (
                        <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                        <Globe className="size-4" />
                    )}
                    <span className="hidden sm:inline">{locales[locale]}</span>
                    <span className="uppercase sm:hidden">{locale}</span>
                    <ChevronDown className="size-3 opacity-70" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="z-[100] min-w-40">
                {Object.entries(locales).map(([code, name]) => (
                    <DropdownMenuItem
                        key={code}
                        lang={code}
                        onSelect={() => change(code)}
                        className="cursor-pointer justify-between"
                    >
                        {name}
                        {code === locale && <Check className="size-4" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
