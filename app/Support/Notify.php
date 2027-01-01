<?php

namespace App\Support;

use App\Models\NotePurchase;
use App\Models\Payment;
use App\Models\User;
use App\Notifications\AccountNotification;
use Carbon\CarbonInterface;
use Throwable;

/**
 * Who is told about what. A notification that cannot be saved is reported and
 * skipped: it must never stop a payment or an access change.
 */
class Notify
{
    public static function user(User $user, string $kind, array $params = [], string $url = '/dashboard'): void
    {
        try {
            $user->notify(new AccountNotification($kind, $params, $url));
        } catch (Throwable $e) {
            report($e);
        }
    }

    /** Tells the student and the admins how a payment ended. */
    public static function payment(Payment|NotePurchase $record, bool $confirmed): void
    {
        try {
            $user = $record->user;
            $note = $record instanceof NotePurchase;
            $params = [
                'amount' => $record->currency.' '.number_format((float) $record->amount),
                'service' => $note ? (string) $record->note?->title : (string) ($record->metadata['plan_name'] ?? ''),
                'name' => (string) $user?->name,
            ];
            $kind = $confirmed ? 'payment_confirmed' : 'payment_failed';

            if ($user && ! $user->trashed()) {
                self::user($user, $kind, $params, $note ? "/student/notes/{$record->note_id}" : '/student/payment');
            }

            // The admin who confirmed it by hand already knows.
            $admins = User::query()->whereHas('roles', fn ($q) => $q->where('name', 'admin'))
                ->whereKeyNot(auth()->id() ?? 0)->get();

            foreach ($admins as $admin) {
                self::user($admin, "admin_{$kind}", $params, $note
                    ? '/admin/notes/purchases'
                    : '/admin/payments?search='.urlencode((string) $user?->email));
            }
        } catch (Throwable $e) {
            report($e);
        }
    }

    public static function date(CarbonInterface $date): string
    {
        return $date->copy()->timezone(config('wecan.slip_timezone'))->format('Y-m-d H:i');
    }
}
