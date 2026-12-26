<?php

namespace App\Services;

use App\Models\NotePurchase;
use App\Models\Payment;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ItecPayment
{
    private string $key;

    private string $url;

    public function __construct()
    {
        $this->key = (string) config('services.itec.api_key', env('ITEC_API_KEY', ''));
        $this->url = rtrim((string) config('services.itec.api_url', env('ITEC_API_URL', '')), '/');
    }

    /**
     * Ask the customer to approve a mobile money payment on their phone.
     *
     * ITEC replies at once, normally with PENDING. Money has only been received
     * when ITEC later calls our callback address with SUCCESSFUL.
     *
     * Success shape: { "status": 200, "data": { "transaction_id": "uuid", "status": "PENDING", "amount": 970 } }
     * Failure shape: { "status": 400, "data": { "message": "Payment request failed" } }
     *
     * @param  string  $reference  A new UUID for every payment.
     */
    public function pay(int $amount, string $phone, string $reference, string $message): Response
    {
        try {
            return Http::timeout(60)->asJson()->post("{$this->url}/api3/pay", [
                'key' => $this->key,
                'amount' => $amount,
                'phone' => $phone,
                'req_ref' => $reference,
                'callback_url' => $this->callbackUrl($reference),
                'message' => $message,
                'note' => $message,
            ]);
        } catch (\Exception $e) {
            Log::error('ItecPayment::pay failed', ['phone' => $phone, 'amount' => $amount, 'error' => $e->getMessage()]);
            throw $e;
        }
    }

    /**
     * ITEC does not sign its callbacks, so each payment gets its own secret
     * address that only ITEC is told about.
     */
    public static function callbackToken(string $reference): string
    {
        return hash_hmac('sha256', 'itec-callback|'.$reference, (string) config('app.key'));
    }

    private function callbackUrl(string $reference): string
    {
        // Built from APP_URL, never from the request's Host header, which a visitor controls.
        return rtrim((string) config('app.url'), '/')
            .route('webhooks.itec.notes', ['token' => self::callbackToken($reference)], false);
    }

    /** Transfer money out (cashout / disbursement). */
    public function cashOut(int $amount, string $phone): Response
    {
        try {
            return Http::timeout(60)->post("{$this->url}/api/transfer", [
                'amount' => $amount,
                'phone' => $phone,
                'key' => $this->key,
            ]);
        } catch (\Exception $e) {
            Log::error('ItecPayment::cashOut failed', ['phone' => $phone, 'amount' => $amount, 'error' => $e->getMessage()]);
            throw $e;
        }
    }

    /**
     * Asks ITEC what happened to a payment.
     *
     * @return 'SUCCESSFUL'|'FAILED'|'PENDING'|'NOT_FOUND'|null null when ITEC gave no clear answer
     */
    public function status(string $reference): ?string
    {
        try {
            $response = Http::timeout(10)->asJson()->post("{$this->url}/api/verify", [
                'key' => $this->key,
                'action' => 'status_check',
                'req_ref' => $reference,
            ]);
        } catch (\Exception $e) {
            Log::warning('ITEC status check failed', ['transaction_id' => $reference, 'error' => $e->getMessage()]);

            return null;
        }

        // ITEC's answer for an unknown payment, which a declined MTN one can also be.
        if (strcasecmp((string) $response->json('data.message'), 'No transaction found') === 0) {
            return 'NOT_FOUND';
        }

        $status = $response->json('data.status') ?? $response->json('status');
        $answeredFor = $response->json('data.transaction_id') ?? $response->json('data.transID');

        if ($response->successful() && is_string($status) && in_array($answeredFor, [null, $reference], true)) {
            $status = strtoupper($status);

            if (in_array($status, ['SUCCESSFUL', 'FAILED', 'PENDING'], true)) {
                return $status;
            }
        }

        // Kept so that an unexpected reply format can be seen and supported.
        Log::info('ITEC status check gave no clear answer', ['transaction_id' => $reference, 'reply' => $response->body()]);

        return null;
    }

    /**
     * Brings a waiting payment up to date, in case ITEC's callback never arrived.
     * Asks at most once every ten seconds for each payment.
     */
    public function settle(Payment|NotePurchase $payment): void
    {
        $reference = $payment->transaction_id;

        if ($payment->status !== 'pending' || ! $reference || ! Cache::add("itec-check:{$reference}", true, 10)) {
            return;
        }

        match ($this->status($reference)) {
            'SUCCESSFUL' => $payment->markCompleted('itec_status_check'),
            'FAILED' => $payment->markFailed(['checked_status' => 'FAILED']),
            // Too early it may only mean ITEC has not recorded the payment yet.
            // If money does arrive later, the callback still completes it.
            'NOT_FOUND' => $payment->created_at->lte(now()->subMinutes(5))
                ? $payment->markFailed(['checked_status' => 'NOT_FOUND'])
                : null,
            default => null,
        };
    }

    /** True when ITEC took the request. This does not mean the customer has paid. */
    public function accepted(Response $response): bool
    {
        return $response->successful()
            && (int) $response->json('status') === 200
            && in_array(strtoupper((string) $response->json('data.status')), ['PENDING', 'SUCCESSFUL'], true);
    }

    /** Extract human-readable error message from a failed response. */
    public function extractErrorMessage(Response $response): string
    {
        $body = $response->json();

        return $body['data']['message'] ?? $body['message'] ?? __('messages.errors.payment_failed');
    }
}
