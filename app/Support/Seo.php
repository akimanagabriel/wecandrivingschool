<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Search and link-preview details for a page. They are written by the server,
 * because link preview robots do not run JavaScript.
 */
class Seo
{
    /** Full address of a public path, always on the configured domain. */
    public static function url(string $path = '', ?string $locale = null): string
    {
        $url = rtrim(config('app.url'), '/').'/'.ltrim($path, '/');

        return $locale && $locale !== config('localization.default') ? "{$url}?lang={$locale}" : $url;
    }

    /** The address of a page in every language, for hreflang and the sitemap. */
    public static function alternates(string $path): array
    {
        $links = [];

        foreach (array_keys(config('localization.supported')) as $locale) {
            $links[$locale] = self::url($path, $locale);
        }

        return $links + ['x-default' => self::url($path)];
    }

    public static function for(Request $request): array
    {
        $route = $request->route()?->getName();
        $indexable = in_array($route, config('seo.indexable'), true);
        $path = $request->path() === '/' ? '' : $request->path();
        $locale = app()->getLocale();

        $title = match ($route) {
            'home' => __('welcome.meta.title'),
            'contact' => __('welcome.contact_page.title').' - '.config('seo.name'),
            default => config('seo.name'),
        };

        return [
            'title' => $title,
            'description' => __($route === 'contact' ? 'seo.contact_description' : 'seo.home_description'),
            'indexable' => $indexable,
            // Private addresses carry tokens, so previews point at the home page.
            'url' => $indexable ? self::url($path, $request->query('lang') === $locale ? $locale : null) : self::url(),
            'alternates' => $indexable ? self::alternates($path) : [],
            'image' => self::url(config('seo.image')),
            'locale' => $locale,
            'structured' => $route === 'home' ? self::structuredData() : null,
        ];
    }

    private static function structuredData(): array
    {
        return [
            '@context' => 'https://schema.org',
            '@graph' => [
                [
                    '@type' => 'DrivingSchool',
                    '@id' => self::url().'#school',
                    'name' => config('seo.name'),
                    'url' => self::url(),
                    'logo' => self::url('logo.png'),
                    'image' => self::url(config('seo.image')),
                    'description' => __('seo.home_description'),
                    'telephone' => config('seo.phone'),
                    'email' => config('seo.email'),
                    'address' => ['@type' => 'PostalAddress', 'addressCountry' => config('seo.country')],
                    'areaServed' => ['@type' => 'Country', 'name' => 'Rwanda'],
                    'knowsLanguage' => array_keys(config('localization.supported')),
                ],
                [
                    '@type' => 'WebSite',
                    '@id' => self::url().'#website',
                    'url' => self::url(),
                    'name' => config('seo.name'),
                    'publisher' => ['@id' => self::url().'#school'],
                    'inLanguage' => array_keys(config('localization.supported')),
                ],
            ],
        ];
    }
}
