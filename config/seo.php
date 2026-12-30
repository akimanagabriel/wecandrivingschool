<?php

return [
    'name' => 'We Can Driving School',
    'phone' => '+250783286489',
    'email' => 'mutsimbi01@gmail.com',
    'country' => 'RW',

    // Image shown when a link is shared (1200x630).
    'image' => 'og-image.jpg',

    // Route names that search engines may list. Every other page is "noindex".
    'indexable' => ['home', 'contact'],

    'og_locales' => ['en' => 'en_US', 'rw' => 'rw_RW', 'fr' => 'fr_FR'],

    // Link preview robots: they read a page's title and picture, nothing more.
    'preview_bots' => '/WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|LinkedInBot|Slackbot|Discordbot|SkypeUriPreview/i',
];
