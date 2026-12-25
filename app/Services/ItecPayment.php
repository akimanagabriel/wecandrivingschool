<?php

namespace App\Services;

use Illuminate\Http\Client\Response;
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
