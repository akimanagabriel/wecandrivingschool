# Premium Notes

## Set up (once, on your computer)
```
npm install
php artisan optimize:clear
php artisan migrate           # adds 4 new tables; existing tables are not changed
php artisan db:seed --class=DefaultNoteSeeder   # loads your 60-page note
npm run build
```
No Poppler or other server software is needed, and no PHP upload settings need changing.

## Shared hosting
1. Run `npm install` and `npm run build` on your computer (the server does not need Node).
2. Upload the changed files, including the whole `public/build` folder and `database/seeders`.
3. In the hosting Terminal (or SSH), run `php artisan optimize:clear`, `php artisan migrate --force` and `php artisan db:seed --class=DefaultNoteSeeder --force`.
4. Keep `storage` writable. No new PHP packages were added.

## Architecture
- `notes`, `note_settings`, `note_purchases`, `note_access_grants` (new tables).
- Note payments are kept in `note_purchases`, not `payments`. Quiz access only reads `payments`, so neither can unlock the other.
- `note_purchases` belongs to a user and a note. `note_access_grants` belongs to a user and, for single-note grants, a note.
- `app/Services/NoteAccess.php` is the only place that decides who reads what.
- `app/Services/NoteDocument.php` keeps each note's page images in private storage. The administrator's browser makes them from the PDF (`resources/js/lib/pdf-pages.ts`).

A page is readable if it is within the free limit, or the user bought the note, or has an active grant (that note or all notes), or the note's price is 0. Admins can read everything.

## Using it (admin)
- **Upload and publish:** Premium Notes > New note. PDF only (save PowerPoint as PDF). Your computer converts it and uploads page by page, so keep the tab open until it finishes. Choose "Published". Use the eye icon to preview.
- **Free pages:** Premium Notes > Settings. Applies to all notes at once. The default is 4.
- **Switches:** "Premium notes enabled" off hides notes from students. "Students can buy" off stops sales. "Free preview" off locks page 1 onwards.
- **Delete:** a note with a pending or paid purchase cannot be deleted; unpublish it. Buyers keep access to unpublished notes.
- **Grant access:** Users > open a student > Premium Notes Access Management > Grant notes access. All or selected notes; permanent, 7, 30, 90 days or a date.
- **Revoke:** same section, per grant, all grants, or a purchased note. Payment records are kept; nothing is refunded.

## Student
Notes (sidebar) > open a note > read the free pages > on a locked page press "Unlock Full Notes" > choose MTN or Airtel, enter the number > approve on the phone > the note unlocks when the payment is confirmed.

## Payment (ITEC)
Quiz plans and notes both use `POST https://pay.itecpay.rw/api3/pay`.

1. The payment is saved as **pending** with a new UUID (`req_ref`), then ITEC prompts the customer's phone.
2. ITEC calls the `callback_url` sent with that payment (`/webhooks/itec/payment?token=...`). Only `SUCCESSFUL` unlocks access. Each payment has its own token, so you do not need to register the address with ITEC.
3. The customer's waiting page updates by itself. While a payment is pending, that page, the Pay page and the note page also ask `POST /api/verify` (`action: status_check`), in case the callback never arrives. This happens when the customer opens one of those pages; no cron job is needed.

`APP_URL` in the server's `.env` must be your exact live address, for example `https://www.wecandrivingschool.com`. Do not change `APP_KEY` while payments are pending.

If a callback never arrives, check the money in ITEC, then: for a note, press "Confirm payment" in Premium Notes > Purchases (three checking steps; refused if ITEC reports the payment as failed or not found); for a quiz plan, grant the student access from their profile.

The callback reports the amount after ITEC's charge; it is written to the log, not compared with the price.
`ITEC_WEBHOOK_SECRET` is optional and only used by a callback address saved in your ITEC account (`?secret=...`).

## Security
- PDFs and page images are in `storage/app/private/notes`, with no public address. There is no download link.
- Every page image request checks the logged-in user's permission.
- The price is taken from the database. Admin routes require the admin role. Callbacks need the payment's secret token. Grants and revocations are written to the log.
- Screenshots and screen recording cannot be prevented.

## Tests
`php artisan test`: 88 passed. A 60-page PDF was also uploaded through the admin form in a browser. Pint, TypeScript, Prettier and the production build pass. ESLint: 0 errors.
ITEC was faked in tests; no real payment has been made.

## Limitations
- Status check replies: `SUCCESSFUL` unlocks, `FAILED` fails, `PENDING` waits. `No transaction found` (which a declined MTN payment can return) never unlocks, and fails the payment once it is 5 minutes old. Other replies are logged.
- The price of the default note (2,000 RWF) is a placeholder.
- The original PDF is also stored only if it fits your PHP upload limit (at most 20 MB). Readers use the page images, so nothing else depends on it; keep your own copy.
- Use a recent browser for uploading.
- Deleting a user account also deletes their note purchase records (same as quiz payments today).
- Kinyarwanda and French wording needs a review by a speaker.

## Files
- changed: .env.example
- new: app/Http/Controllers/Admin/NoteAccessController.php
- new: app/Http/Controllers/Admin/NoteController.php
- new: app/Http/Controllers/Admin/NotePurchaseController.php
- changed: app/Http/Controllers/Admin/PaymentController.php
- changed: app/Http/Controllers/Admin/UserController.php
- new: app/Http/Controllers/NoteController.php
- new: app/Http/Controllers/NotePaymentWebhookController.php
- new: app/Models/Note.php
- new: app/Models/NoteAccessGrant.php
- new: app/Models/NotePurchase.php
- new: app/Models/NoteSetting.php
- changed: app/Models/User.php
- changed: app/Services/ItecPayment.php
- new: app/Services/NoteAccess.php
- new: app/Services/NoteDocument.php
- changed: app/Services/ItecPayment.php, app/Models/Payment.php, app/Http/Controllers/PaymentController.php, resources/js/pages/student/payment-success.tsx, lang/*/student.php
- changed: bootstrap/app.php
- changed: config/filesystems.php
- changed: config/localization.php
- new: config/notes.php
- new: database/migrations/2026_12_25_000001_create_notes_tables.php
- new: database/seeders/DefaultNoteSeeder.php
- new: database/seeders/notes/cover.jpg and pages/page-0001.jpg to page-0060.jpg
- changed: package.json, package-lock.json (adds pdfjs-dist and axios)
- new: resources/js/lib/pdf-pages.ts
- changed: lang/en/messages.php
- new: lang/en/notes.php
- new: lang/en/notes_admin.php
- changed: lang/fr/messages.php
- new: lang/fr/notes.php
- new: lang/fr/notes_admin.php
- changed: lang/rw/messages.php
- new: lang/rw/notes.php
- new: lang/rw/notes_admin.php
- new: resources/js/actions/App/Http/Controllers/Admin/NoteAccessController.ts
- new: resources/js/actions/App/Http/Controllers/Admin/NoteController.ts
- new: resources/js/actions/App/Http/Controllers/Admin/NotePurchaseController.ts
- changed: resources/js/actions/App/Http/Controllers/Admin/PaymentController.ts
- changed: resources/js/actions/App/Http/Controllers/Admin/UserController.ts
- changed: resources/js/actions/App/Http/Controllers/Admin/index.ts
- new: resources/js/actions/App/Http/Controllers/NoteController.ts
- new: resources/js/actions/App/Http/Controllers/NotePaymentWebhookController.ts
- changed: resources/js/actions/App/Http/Controllers/index.ts
- changed: resources/js/components/app-sidebar.tsx
- new: resources/js/components/note-access-badge.tsx
- new: resources/js/components/note-access-card.tsx
- new: resources/js/components/note-purchase-dialog.tsx
- new: resources/js/pages/admin/notes/form.tsx
- new: resources/js/pages/admin/notes/index.tsx
- new: resources/js/pages/admin/notes/purchases.tsx
- new: resources/js/pages/admin/notes/settings.tsx
- changed: resources/js/pages/admin/payments/index.tsx
- changed: resources/js/pages/admin/users/show.tsx
- new: resources/js/pages/student/notes/index.tsx
- new: resources/js/pages/student/notes/show.tsx
- changed: resources/js/routes/admin/index.ts
- new: resources/js/routes/admin/notes/index.ts
- new: resources/js/routes/admin/notes/purchases/index.ts
- new: resources/js/routes/admin/notes/settings/index.ts
- changed: resources/js/routes/admin/payments/index.ts
- changed: resources/js/routes/admin/users/index.ts
- new: resources/js/routes/admin/users/notes-access/index.ts
- changed: resources/js/routes/student/index.ts
- new: resources/js/routes/student/notes/index.ts
- new: resources/js/routes/webhooks/index.ts
- new: resources/js/routes/webhooks/itec/index.ts
- new: resources/js/types/notes.ts
- changed: resources/js/types/translation-keys.ts
- changed: routes/wecan.php
- new: tests/Feature/PremiumNotesTest.php
