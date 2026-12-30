<?php

namespace App\Http\Controllers;

use App\Support\Seo;
use Illuminate\Http\Response;

class SearchEngineController extends Controller
{
    public function sitemap(): Response
    {
        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n"
            .'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'."\n";

        foreach (['', 'contact'] as $path) {
            $alternates = Seo::alternates($path);

            // One entry per language, each listing all its versions.
            foreach (array_keys(config('localization.supported')) as $locale) {
                $xml .= '  <url>'."\n".'    <loc>'.e($alternates[$locale]).'</loc>'."\n";

                foreach ($alternates as $language => $address) {
                    $xml .= '    <xhtml:link rel="alternate" hreflang="'.$language.'" href="'.e($address).'"/>'."\n";
                }

                $xml .= '  </url>'."\n";
            }
        }

        return response($xml.'</urlset>'."\n", 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    public function robots(): Response
    {
        // Other private pages stay crawlable so robots can see their "noindex".
        $lines = [
            'User-agent: *',
            'Disallow: /admin',
            'Disallow: /student',
            'Disallow: /settings',
            'Disallow: /webhooks',
            '',
            'Sitemap: '.Seo::url('sitemap.xml'),
        ];

        return response(implode("\n", $lines)."\n", 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }
}
