<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\PricingPlan;
use App\Services\ItecPayment;
use App\Support\PaymentSlip;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    public function index(Request $request, ItecPayment $itecPayment): Response
    {
        $user = $request->user();

        // Catches up on recent payments whose confirmation never arrived.
        $user->payments()->where('status', 'pending')->where('created_at', '>', now()->subDays(2))
            ->latest()->limit(3)->get()->each(fn (Payment $p) => $itecPayment->settle($p));

        return Inertia::render('student/payment', [
            'hasAccess' => $user->hasActiveAccess(),
            'plans' => PricingPlan::active()->get()->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'description' => $p->description,
                'amount' => $p->amount,
                'currency' => $p->currency,
                'duration_days' => $p->duration_days,
                'duration_label' => $p->duration_label,
                'features' => $p->features ?? [],
                'badge_label' => $p->badge_label,
                'is_featured' => $p->is_featured,
            ]),
            'payments' => $user->payments()->latest()->get()->map(fn ($p) => [
                'id' => $p->id,
                'amount' => $p->amount,
                'currency' => $p->currency,
                'payment_method' => $p->shownMethod(),
                'status' => $p->status,
                'paid_at' => $p->paid_at,
                'expires_at' => $p->access_expires_at,
                'slip_url' => PaymentSlip::downloadUrl($p),
            ]),
        ]);
    }

    public function initiateMomo(Request $request, ItecPayment $itecPayment): RedirectResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'regex:/^(078|079|073|072)[0-9]{7}$/'],
            'payment_method' => 'required|in:mtn_momo,airtel_money',
            'plan_id' => 'required|exists:pricing_plans,id',
        ]);

        /** @var PricingPlan $plan */
        $plan = PricingPlan::findOrFail($validated['plan_id']);
        abort_unless($plan->is_active, 422, __('messages.errors.plan_unavailable'));

        $reference = 'WECAN-'.strtoupper(Str::random(8));
        // Saved before calling ITEC, so its callback can always be matched.
        $transactionId = (string) Str::uuid();

        $payment = Payment::create([
            'user_id' => $request->user()->id,
            'amount' => $plan->amount,
            'currency' => $plan->currency,
            'payment_method' => $validated['payment_method'],
            'status' => 'pending',
            'reference' => $reference,
            'transaction_id' => $transactionId,
            'access_duration_days' => $plan->duration_days,
            'metadata' => [
                'phone' => $validated['phone'],
                'plan_id' => $plan->id,
                'plan_name' => $plan->name,
                'initiated' => now()->toISOString(),
            ],
        ]);

        try {
            $response = $itecPayment->pay((int) $plan->amount, $validated['phone'], $transactionId, $reference);
        } catch (\Exception $e) {
            // The prompt may have reached the phone, so the payment stays pending.
            Log::error('Payment request got no answer', ['payment_id' => $payment->id, 'error' => $e->getMessage()]);

            return back()->withErrors(['payment' => __('messages.errors.payment_processing')]);
        }

        if (! $itecPayment->accepted($response)) {
            $payment->markFailed(['itec_response' => $response->json()]);

            return back()->withErrors(['payment' => $itecPayment->extractErrorMessage($response)]);
        }

        $payment->update([
            'metadata' => [...$payment->metadata, 'itec_response' => $response->json()],
        ]);

        // Access starts only when ITEC confirms the money through the callback.
        return redirect()->route('student.payment.success', $payment->id);
    }

    public function success(Payment $payment, ItecPayment $itecPayment): Response
    {
        abort_if($payment->user_id !== Auth::id(), 403);

        // This page reloads while waiting, which asks ITEC again.
        $itecPayment->settle($payment);

        return Inertia::render('student/payment-success', [
            'payment' => [
                'amount' => $payment->amount,
                'currency' => $payment->currency,
                'payment_method' => $payment->shownMethod(),
                'status' => $payment->status,
                'expires_at' => $payment->access_expires_at,
                'transaction_id' => $payment->transaction_id,
                'plan_name' => $payment->metadata['plan_name'] ?? null,
                'slip_url' => PaymentSlip::downloadUrl($payment),
            ],
        ]);
    }
}
