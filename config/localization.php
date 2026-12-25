<?php

return [

    // Used when neither the user, the session nor the cookie holds a choice.
    'default' => 'en',

    // To add a language: add it here and create lang/{code}/ (see LOCALIZATION.md).
    'supported' => [
        'en' => 'English',
        'rw' => 'Kinyarwanda',
        'fr' => 'Français',
    ],

    // Translation files (lang/{locale}/{group}.php) sent to the React app.
    'groups' => ['messages', 'auth', 'student', 'guest', 'public', 'welcome', 'settings', 'notes'],

    // Additional groups sent only to administrators.
    'admin_groups' => ['admin', 'billing', 'notes_admin'],

];
