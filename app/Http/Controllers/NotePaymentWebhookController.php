<?php

namespace App\Http\Controllers;

use App\Models\NotePurchase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class NotePaymentWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $secret = (string) config('notes.webhook_secret');
        $given = (string) ($request->header('X-Webhook-Secret') ?: $request->query('secret'));

        abort_if($secret === '', 503);
        abort_unless(hash_equals($secret, $given), 403);

        $data = $request->validate([
            'transID' => 'required|string|max:191',
            'status' => 'required|string|max:50',
            'amount' => 'nullable|numeric',
        ]);

        $purchase = NotePurchase::where('transaction_id', $data['transID'])->first();

        if (! $purchase) {
            return response()->json(['message' => __('messages.errors.payment_not_found')], 404);
        }

        $status = strtolower($data['status']);

        if (in_array($status, ['successful', 'success', 'completed'], true)) {
            if (isset($data['amount']) && (float) $data['amount'] < $purchase->amount) {
                Log::warning('Note payment callback with a short amount', ['purchase_id' => $purchase->id]);

                return response()->json(['message' => 'Amount mismatch'], 422);
            }

            $purchase->markCompleted('itec_callback');
        } elseif (in_array($status, ['failed', 'rejected', 'cancelled'], true)) {
            $purchase->markFailed(['callback_status' => $status]);
        }

        return response()->json(['message' => 'OK']);
    }
}
