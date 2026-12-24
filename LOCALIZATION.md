# Localization (English `en`, Kinyarwanda `rw`)

## How it works
| Piece | File |
|---|---|
| Supported languages, default, which groups the browser gets | `config/localization.php` |
| Choose the language per request: account > session > `locale` cookie > `en` | `app/Support/Locales.php`, `app/Http/Middleware/SetLocale.php` |
| Switch endpoint `POST /locale` (validated, CSRF protected, rate limited) | `app/Http/Controllers/LocaleController.php` |
| At login a saved preference wins; accounts without one adopt the current language | `app/Listeners/RememberUserLocale.php` |
| Shared Inertia props `locale`, `fallbackLocale`, `locales`, `translations` | `app/Http/Middleware/HandleInertiaRequests.php` |
| React hook `useTranslation()` → `t`, `tc`, `formatDate`, `locale`, `locales` | `resources/js/hooks/use-translation.ts`, `resources/js/lib/i18n.ts` |
| Language menu | `resources/js/components/language-switcher.tsx` |

`translations` is an Inertia "once" prop: sent on first load and when the language changes, not on every visit.
Admin strings are sent only to administrators. Missing keys fall back to English.

## Translation files
`lang/{en,rw}/`: `messages` (shared UI and server messages), `auth`, `student`, `guest`, `public`, `welcome`,
`settings`, `admin`, `billing` (payments, pricing, links, PDF), `errors` (403/404), `validation`, `passwords`,
`pagination`. `lang/rw.json` holds Laravel/Fortify framework sentences and e-mail text.

## Adding or changing text
1. Add the key to the same file in every language. Placeholders look like `:name`; plurals `one|many`.
2. Run `php artisan lang:types` (a test fails if you forget), then use `t('group.key')`.

## Adding a language (example `fr`)
1. Add `'fr' => 'Français'` to `supported` in `config/localization.php`.
2. Copy `lang/en/` to `lang/fr/` and `lang/rw.json` to `lang/fr.json`, then translate.
3. If the language needs dates the browser cannot format, or more than two plural forms, extend `resources/js/lib/i18n.ts`.
   Otherwise change the `'en-US'` in `formatDate` to follow the locale.

## Deploying
```
php artisan migrate --force   # adds nullable users.locale
php artisan config:clear && php artisan view:clear
npm install && npm run build
```

## Manual test
1. Signed out, open `/login`: English. Type in the e-mail box, choose Kinyarwanda: same page, text still there.
2. Refresh and browse: still Kinyarwanda. Submit a wrong password: Kinyarwanda error.
3. Sign in, choose a language, sign out, sign in from a private window: the choice is restored.
4. Start a quiz and switch mid-way: answers, timer and option order stay.
5. Automated: `php artisan test --filter=Localization`.

## Not translated (on purpose or outside the app's control)
- Database content: questions, options, explanations, categories, pricing plan names, descriptions, features and duration labels.
- Brand names, contact details, the default names stored for public and shared links.
- Messages returned by the payment provider (ITEC), shown as received.
- Pop-ups drawn by the browser itself (e.g. "Please fill out this field") follow the browser's language.
