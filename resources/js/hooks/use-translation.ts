import { usePage } from '@inertiajs/react';
import { useCallback, useMemo } from 'react';
import { formatDate, translate, translateChoice } from '@/lib/i18n';
import type { DateStyle, Replacements, Translations } from '@/lib/i18n';
import type { TranslationKey } from '@/types/translation-keys';

type LocaleProps = {
    locale: string;
    fallbackLocale: string;
    locales: Record<string, string>;
    translations: Translations;
};

export function useTranslation() {
    const { locale, fallbackLocale, locales, translations } = usePage()
        .props as unknown as LocaleProps;

    const t = useCallback(
        (key: TranslationKey, replace?: Replacements) =>
            translate(translations, key, replace),
        [translations],
    );
    const tc = useCallback(
        (key: TranslationKey, count: number, replace?: Replacements) =>
            translateChoice(translations, key, count, replace, locale),
        [translations, locale],
    );
    const date = useCallback(
        (value: string | number | Date, style?: DateStyle) =>
            formatDate(locale, value, style),
        [locale],
    );

    return useMemo(
        () => ({
            t,
            tc,
            formatDate: date,
            locale,
            fallbackLocale,
            locales,
        }),
        [t, tc, date, locale, fallbackLocale, locales],
    );
}
