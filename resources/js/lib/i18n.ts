import type { TranslationKey } from '@/types/translation-keys';

export type Translations = { [key: string]: string | Translations };
export type Replacements = Record<string, string | number>;

function lookup(translations: Translations, key: string): string | undefined {
    let node: string | Translations | undefined = translations;

    for (const part of key.split('.')) {
        node = typeof node === 'object' ? node[part] : undefined;
    }

    return typeof node === 'string' ? node : undefined;
}

/** Fills Laravel-style `:name` placeholders. Output is plain text, never HTML. */
function interpolate(line: string, replace: Replacements = {}): string {
    return line.replace(/:([a-zA-Z_]+)/g, (match, name: string) =>
        name in replace ? String(replace[name]) : match,
    );
}

export function translate(
    translations: Translations,
    key: TranslationKey,
    replace?: Replacements,
): string {
    const line = lookup(translations, key);

    if (line === undefined) {
        if (import.meta.env.DEV) {
            console.warn(`Missing translation: ${key}`);
        }

        return key;
    }

    return interpolate(line, replace);
}

/** For lines written as "singular|plural". `:count` is filled automatically. */
export function translateChoice(
    translations: Translations,
    key: TranslationKey,
    count: number,
    replace: Replacements = {},
    locale = 'en',
): string {
    const [one, other] = translate(translations, key).split('|');

    // French also uses the singular for zero.
    const singular = locale === 'fr' ? count < 2 : count === 1;

    return interpolate(singular ? one : (other ?? one), {
        count,
        ...replace,
    });
}

// Browsers ship little or no Kinyarwanda locale data, so dates are built here.
const RW_MONTHS = [
    'Mutarama',
    'Gashyantare',
    'Werurwe',
    'Mata',
    'Gicurasi',
    'Kamena',
    'Nyakanga',
    'Kanama',
    'Nzeri',
    'Ukwakira',
    'Ugushyingo',
    'Ukuboza',
];

export type DateStyle = 'date' | 'long' | 'datetime' | 'month';

export function formatDate(
    locale: string,
    value: string | number | Date,
    style: DateStyle = 'date',
): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    if (locale === 'rw') {
        const monthYear = `${RW_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
        const day = `${date.getDate()} ${monthYear}`;

        if (style === 'month') {
            return monthYear;
        }

        if (style === 'datetime') {
            const pad = (n: number) => String(n).padStart(2, '0');

            return `${day}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
        }

        return day;
    }

    const options: Record<DateStyle, Intl.DateTimeFormatOptions> = {
        date: { year: 'numeric', month: 'short', day: 'numeric' },
        long: { year: 'numeric', month: 'long', day: 'numeric' },
        datetime: {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        },
        month: { year: 'numeric', month: 'long' },
    };

    return new Intl.DateTimeFormat(
        locale === 'fr' ? 'fr-FR' : 'en-US',
        options[style],
    ).format(date);
}
