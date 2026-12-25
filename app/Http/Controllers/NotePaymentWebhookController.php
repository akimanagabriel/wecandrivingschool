<?php

namespace App\Http\Controllers;

use App\Models\NotePurchase;
use App\Models\Payment;
use App\Services\ItecPayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/** ITEC's payment callback, for both quiz plans and premium notes. */
class NotePaymentWebhookController extends Controller
{
    public function __invoke(Request $request, ItecPayment $itec): JsonResponse
    {
        $id = $request->input('transID') ?? $request->input('data.transaction_id');
        $status = $request->input('status') ?? $request->input('data.status');

        abort_unless(is_string($id) && $id !== '' && strlen($id) <= 191, 422);
        abort_unless($this->isFromItec($request, $id), 403);
        abort_unless(is_string($status), 422);

        $payment = NotePurchase::where('transaction_id', $id)->first()
            ?? Payment::where('transaction_id', $id)->first();

        if (! $payment) {
            return response()->json(['message' => __('messages.errors.payment_not_found')], 404);
        }

        $status = strtoupper($status);

        // The amount sent by ITEC is what is left after its charge, so it is
        // only recorded. The customer could not change the amount requested.
        Log::info('ITEC payment callback', [
            'transaction_id' => $id,
            'status' => $status,
            'net_amount' => $request->input('amount'),
        ]);

        if ($status === 'SUCCESSFUL') {
            // A second opinion: never unlock something ITEC itself reports as failed.
            if ($payment->status === 'pending' && $itec->status($id) === 'FAILED') {
                return response()->json(['message' => 'Status mismatch'], 409);
            }

            $payment->markCompleted('itec_callback');
        } elseif (in_array($status, ['FAILED', 'REJECTED', 'CANCELLED'], true)) {
            $payment->markFailed(['callback_status' => $status]);
        }

        return response()->json(['message' => 'OK']);
    }

    private function isFromItec(Request $request, string $id): bool
    {
        if (hash_equals(ItecPayment::callbackToken($id), (string) $request->query('token'))) {
            return true;
        }

        $secret = (string) config('notes.webhook_secret');
        $given = (string) ($request->header('X-Webhook-Secret') ?: $request->query('secret'));

        return $secret !== '' && hash_equals($secret, $given);
    }
}
