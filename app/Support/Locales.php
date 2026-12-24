<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class Locales
{
    public static function isSupported(mixed $locale): bool
    {
        return is_string($locale) && array_key_exists($locale, config('localization.supported'));
    }

    /** Saved account preference, then session, then cookie, then the default. */
    public static function resolve(Request $request): string
    {
        $candidates = [
            $request->user()?->locale,
            $request->hasSession() ? $request->session()->get('locale') : null,
            $request->cookie('locale'),
        ];

        return Arr::first($candidates, fn ($locale) => self::isSupported($locale))
            ?? config('localization.default');
    }

    /**
     * Strings for the frontend. Keys missing from a language fall back to English.
     *
     * @param  list<string>  $groups
     * @return array<string, array<string, mixed>>
     */
    public static function translations(string $locale, array $groups): array
    {
        $fallback = config('app.fallback_locale');
        $lines = [];

        foreach ($groups as $group) {
            $lines[$group] = array_replace_recursive(
                self::load($fallback, $group),
                $locale === $fallback ? [] : self::load($locale, $group),
            );
        }

        return $lines;
    }

    /** @return array<string, mixed> */
    private static function load(string $locale, string $group): array
    {
        $path = lang_path("{$locale}/{$group}.php");

        return is_file($path) ? require $path : [];
    }
}
