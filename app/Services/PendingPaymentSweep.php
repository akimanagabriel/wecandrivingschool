<?php

namespace App\Services;

use App\Models\NotePurchase;
use App\Models\Payment;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class PendingPaymentSweep
{
    private const EVERY_SECONDS = 120;

    /** Kept small so one visit never holds a server process for long. */
    private const PER_RUN = 2;

    public function __construct(private ItecPayment $itec) {}

    public function run(): void
    {
        try {
            // add() succeeds for only one request in each period.
            if (! config('services.itec.api_key') || ! Cache::add('payments:sweep', true, self::EVERY_SECONDS)) {
                return;
            }

            foreach ([Payment::class, NotePurchase::class] as $model) {
                $this->next($model)->each(fn ($payment) => $this->itec->settle($payment));
            }
        } catch (\Throwable $e) {
            Log::warning('Pending payment recheck failed', ['error' => $e->getMessage()]);
        }
    }

    /**
     * The next few waiting payments, taking turns so none is left out.
     *
     * @param  class-string<Payment|NotePurchase>  $model
     */
    private function next(string $model)
    {
        $key = 'payments:sweep:'.class_basename($model);
        $pending = fn () => $model::query()
            ->where('status', 'pending')
            ->whereNotNull('transaction_id')
            ->whereBetween('created_at', [now()->subDays(7), now()->subMinute()])
            ->orderBy('id')
            ->limit(self::PER_RUN);

        $batch = $pending()->where('id', '>', (int) Cache::get($key, 0))->get();
        $batch = $batch->isEmpty() ? $pending()->get() : $batch;

        Cache::put($key, (int) $batch->max('id'), now()->addDay());

        return $batch;
    }
}
