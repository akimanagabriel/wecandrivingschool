<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NotePurchase;
use App\Models\Payment;
use App\Services\ItecPayment;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    public function index(Request $request): Response
    {
        $payments = Payment::with('user')
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->when($request->input('method'), fn ($q) => $q->where('payment_method', $request->input('method')))
            ->when($request->search, fn ($q) => $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$request->search}%")
                ->orWhere('email', 'like', "%{$request->search}%")))
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn ($p) => [
                'id' => $p->id,
                'user_name' => $p->user->name,
                'user_email' => $p->user->email,
                'amount' => $p->amount,
                'currency' => $p->currency,
                'payment_method' => $p->shownMethod(),
                'status' => $p->status,
                'transaction_id' => $p->transaction_id,
                'paid_at' => $p->paid_at,
                'expires_at' => $p->access_expires_at,
            ]);

        $totals = [
            'total' => Payment::where('status', 'completed')->sum('amount'),
            'thisMonth' => Payment::where('status', 'completed')->whereBetween('paid_at', [now()->startOfMonth(), now()->endOfMonth()])->sum('amount'),
            'pending' => Payment::where('status', 'pending')->count(),
        ];

        return Inertia::render('admin/payments/index', [
            'payments' => $payments,
            'totals' => $totals,
            // Shown separately: the figures above are quiz subscriptions only.
            'noteTotals' => [
                'total' => (int) NotePurchase::where('status', NotePurchase::COMPLETED)->sum('amount'),
                'count' => NotePurchase::where('status', NotePurchase::COMPLETED)->count(),
            ],
            'filters' => $request->only(['search', 'status', 'method']),
        ]);
    }

    /** Asks ITEC now about a payment that is still waiting. */
    public function check(Payment $payment, ItecPayment $itec): RedirectResponse
    {
        $itec->settle($payment);

        return back()->with('success', __('messages.success.payment_checked', [
            'status' => __('admin.status.'.$payment->status),
        ]));
    }

    public function refund(Payment $payment): RedirectResponse
    {
        abort_if($payment->status !== 'completed', 422, __('messages.errors.refund_completed_only'));

        $payment->update(['status' => 'refunded']);

        $user = $payment->user;
        $hasOtherActive = $user->payments()
            ->where('id', '!=', $payment->id)
            ->where('status', 'completed')
            ->where(fn ($q) => $q->whereNull('access_expires_at')->orWhere('access_expires_at', '>', now()))
            ->exists();

        if (! $hasOtherActive) {
            $user->update(['has_paid_access' => false]);
        }

        return back()->with('success', __('messages.success.payment_refunded'));
    }

    public function report(Request $request)
    {
        $query = Payment::with('user')
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->when($request->input('method'), fn ($q) => $q->where('payment_method', $request->input('method')))
            ->when($request->search, fn ($q) => $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$request->search}%")
                ->orWhere('email', 'like', "%{$request->search}%")))
            ->latest();

        // For PDF, get all records without pagination
        $payments = $query->get()->map(fn ($p) => [
            'id' => $p->id,
            'user_name' => $p->user->name,
            'user_email' => $p->user->email,
            'plan_name' => $p->metadata['plan_name'] ?? __('billing.report.unknown_plan'),
            'amount' => $p->amount,
            'currency' => $p->currency,
            'payment_method' => $p->shownMethod(),
            'status' => $p->status,
            'transaction_id' => $p->transaction_id,
            'paid_at' => $p->paid_at,
            'expires_at' => $p->access_expires_at,
        ]);

        $totals = [
            'completed' => (clone $query)->where('status', 'completed')->sum('amount'),
            'failed' => (clone $query)->where('status', 'failed')->sum('amount'),
        ];

        $pdf = Pdf::loadView('admin.payments-report', [
            'payments' => $payments,
            'totals' => $totals,
            'filters' => $request->only(['search', 'status', 'method']),
        ]);

        return $pdf->stream('payments-report-'.now()->format('Y-m-d').'.pdf');
    }
}
