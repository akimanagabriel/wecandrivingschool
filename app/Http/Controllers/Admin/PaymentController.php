<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NotePurchase;
use App\Models\Payment;
use App\Services\ItecPayment;
use App\Support\PaymentSlip;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    /** The most rows a PDF lists, to stay within shared hosting memory. */
    private const REPORT_LIMIT = 1000;

    public function index(Request $request): Response
    {
        $filters = $this->filters($request);

        $payments = $this->filtered($filters)
            ->with('user')
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Payment $p) => [
                'id' => $p->id,
                'user_id' => $p->user_id,
                'user_name' => $p->user->name,
                'user_email' => $p->user->email,
                'amount' => $p->amount,
                'currency' => $p->currency,
                'plan_name' => $p->metadata['plan_name'] ?? null,
                'phone' => $p->metadata['phone'] ?? null,
                'payment_method' => $p->shownMethod(),
                'status' => $p->status,
                'is_free' => $p->isFree(),
                'transaction_id' => $p->transaction_id,
                'created_at' => $p->created_at,
                'paid_at' => $p->paid_at,
                'expires_at' => $p->access_expires_at,
                'slip_url' => PaymentSlip::downloadUrl($p),
            ]);

        $totals = [
            'total' => Payment::where('status', 'completed')->sum('amount'),
            'thisMonth' => Payment::where('status', 'completed')->whereBetween('paid_at', [now()->startOfMonth(), now()->endOfMonth()])->sum('amount'),
            'pending' => Payment::where('status', 'pending')->count(),
        ];

        // Counts for the status tabs follow every filter except the status.
        $counts = $this->filtered(['status' => null] + $filters)
            ->withoutFree()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
        $counts->put('free', $this->filtered(['status' => null] + $filters)->free()->count());

        return Inertia::render('admin/payments/index', [
            'payments' => $payments,
            'totals' => $totals,
            'statusCounts' => $counts,
            'filteredRevenue' => (float) $this->filtered($filters)->where('status', 'completed')->sum('amount'),
            // Shown separately: the figures above are quiz subscriptions only.
            'noteTotals' => [
                'total' => (int) NotePurchase::where('status', NotePurchase::COMPLETED)->sum('amount'),
                'count' => NotePurchase::where('status', NotePurchase::COMPLETED)->count(),
            ],
            'filters' => array_filter($filters),
        ]);
    }

    /** @return array{search: ?string, status: ?string, method: ?string, from: ?string, to: ?string} */
    private function filters(Request $request): array
    {
        $valid = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:pending,completed,failed,refunded,free'],
            'method' => ['nullable', 'string', 'max:30'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
        ]);

        return $valid + ['search' => null, 'status' => null, 'method' => null, 'from' => null, 'to' => null];
    }

    private function filtered(array $filters): Builder
    {
        // Days are the school's days, while times are stored in UTC.
        $day = fn (string $date) => Carbon::createFromFormat('Y-m-d', $date, config('wecan.slip_timezone'));

        return Payment::query()
            // "free" is not stored as a status: it is kept out of "completed" here.
            ->when($filters['status'], fn ($q, $status) => match ($status) {
                'free' => $q->free(),
                'completed' => $q->where('status', 'completed')->withoutFree(),
                default => $q->where('status', $status),
            })
            ->when($filters['method'], fn ($q, $method) => $q->where('payment_method', $method))
            ->when($filters['from'], fn ($q, $from) => $q->where('created_at', '>=', $day($from)->startOfDay()->utc()))
            ->when($filters['to'], fn ($q, $to) => $q->where('created_at', '<=', $day($to)->endOfDay()->utc()))
            ->when($filters['search'], fn ($q, $search) => $q->whereHas('user', fn ($u) => $u
                ->where(fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"))));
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
        $filters = $this->filters($request);
        $zone = config('wecan.slip_timezone');

        // A financial report: free access brings no money, so it is left out.
        $count = $this->filtered($filters)->withoutFree()->count();

        $byStatus = $this->filtered($filters)->withoutFree()
            ->selectRaw('status, count(*) as total, sum(amount) as amount')
            ->groupBy('status')->get()->keyBy('status');

        // Free access given by an admin is a zero payment, so it is not a sale.
        $byMethod = $this->filtered($filters)->where('status', 'completed')->where('amount', '>', 0)
            ->selectRaw('payment_method, count(*) as total, sum(amount) as amount')
            ->groupBy('payment_method')->orderByDesc('amount')->get();

        $payments = $this->filtered($filters)->withoutFree()->with('user')->latest()->limit(self::REPORT_LIMIT)->get();

        // The font cache must exist before the PDF can use our own font.
        File::ensureDirectoryExists(storage_path('fonts'));

        $pdf = Pdf::loadView('admin.payments-report', [
            'payments' => $payments,
            'count' => $count,
            'byStatus' => $byStatus,
            'byMethod' => $byMethod,
            'filters' => $filters,
            'zone' => $zone,
            'preparedBy' => $request->user()->name,
            'logo' => 'data:image/jpeg;base64,'.base64_encode(file_get_contents(public_path('slip-logo.jpg'))),
        ])->setPaper('a4');

        $pdf->render();
        $dompdf = $pdf->getDomPDF();
        $dompdf->getCanvas()->page_text(
            497, 812,
            __('billing.report.page', ['page' => '{PAGE_NUM}', 'total' => '{PAGE_COUNT}']),
            $dompdf->getFontMetrics()->getFont('Outfit'), 8, [0.42, 0.45, 0.5],
        );

        return $pdf->stream('payments-report-'.now($zone)->format('Y-m-d').'.pdf');
    }
}
