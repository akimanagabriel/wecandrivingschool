<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Note;
use App\Models\NotePurchase;
use App\Services\ItecPayment;
use App\Support\Notify;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class NotePurchaseController extends Controller
{
    public function index(Request $request, ?Note $note = null): Response
    {
        $filters = $request->validate([
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'note' => 'nullable|integer',
            'student' => 'nullable|string|max:100',
            'method' => 'nullable|in:mtn_momo,airtel_money',
            'status' => 'nullable|in:pending,completed,failed',
        ]);
        $noteId = $note?->id ?? ($filters['note'] ?? null);

        $query = NotePurchase::query()
            ->when($noteId, fn ($q) => $q->where('note_id', $noteId))
            ->when($filters['from'] ?? null, fn ($q, $d) => $q->whereDate('created_at', '>=', $d))
            ->when($filters['to'] ?? null, fn ($q, $d) => $q->whereDate('created_at', '<=', $d))
            ->when($filters['method'] ?? null, fn ($q, $m) => $q->where('payment_method', $m))
            ->when($filters['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->when($filters['student'] ?? null, fn ($q, $s) => $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%")));

        return Inertia::render('admin/notes/purchases', [
            'revenue' => (int) (clone $query)->where('status', NotePurchase::COMPLETED)->sum('amount'),
            'purchases' => $query->with(['user', 'note'])->latest()->paginate(20)->withQueryString()
                ->through(fn (NotePurchase $p) => [
                    'id' => $p->id,
                    'user_id' => $p->user_id,
                    'user_name' => $p->user->name,
                    'user_email' => $p->user->email,
                    'note_title' => $p->note->title,
                    'amount' => $p->amount,
                    'currency' => $p->currency,
                    'payment_method' => $p->payment_method,
                    'phone' => $p->metadata['phone'] ?? null,
                    'reference' => $p->reference,
                    'transaction_id' => $p->transaction_id,
                    'status' => $p->status,
                    'revoked' => $p->revoked_at !== null,
                    'date' => $p->paid_at ?? $p->created_at,
                ]),
            'notes' => Note::orderBy('title')->get(['id', 'title']),
            'filters' => [...$filters, 'note' => $noteId],
        ]);
    }

    /** What ITEC reports for a purchase. Only reads; changes nothing. */
    public function check(NotePurchase $purchase, ItecPayment $itec): JsonResponse
    {
        return response()->json([
            'status' => $purchase->transaction_id ? $itec->status($purchase->transaction_id) : null,
        ]);
    }

    /** For payments the admin has checked in the ITEC account. */
    public function confirm(Request $request, NotePurchase $purchase, ItecPayment $itec): RedirectResponse
    {
        abort_if($purchase->status === NotePurchase::COMPLETED, 422);

        // The same checks as the dialog, so they cannot be skipped.
        $request->validate([
            'checked' => 'accepted',
            'amount' => ['required', 'integer', Rule::in([$purchase->amount])],
        ]);
        $status = $purchase->transaction_id ? $itec->status($purchase->transaction_id) : null;

        // ITEC: a declined payment can also be reported as not found.
        if (in_array($status, ['FAILED', 'NOT_FOUND'], true)) {
            throw ValidationException::withMessages(['amount' => __('notes_admin.errors.itec_refused')]);
        }

        $purchase->markCompleted('admin:'.$request->user()->id);
        $this->log($request, $purchase, 'confirmed');

        return back()->with('success', __('notes_admin.messages.purchase_confirmed'));
    }

    public function fail(Request $request, NotePurchase $purchase): RedirectResponse
    {
        abort_unless($purchase->status === NotePurchase::PENDING, 422);
        $purchase->markFailed(['failed_by' => $request->user()->id]);
        $this->log($request, $purchase, 'marked failed');

        return back()->with('success', __('notes_admin.messages.purchase_failed'));
    }

    /** Takes away reading access. The payment record stays and nothing is refunded. */
    public function revoke(Request $request, NotePurchase $purchase): RedirectResponse
    {
        abort_unless($purchase->status === NotePurchase::COMPLETED, 422);
        $purchase->update(['revoked_at' => now(), 'revoked_by' => $request->user()->id]);
        $this->log($request, $purchase, 'revoked');

        if ($purchase->user && ! $purchase->user->trashed()) {
            Notify::user($purchase->user, 'note_revoked', ['service' => (string) $purchase->note?->title], "/student/notes/{$purchase->note_id}");
        }

        return back()->with('success', __('notes_admin.messages.access_revoked'));
    }

    public function restore(Request $request, NotePurchase $purchase): RedirectResponse
    {
        $purchase->update(['revoked_at' => null, 'revoked_by' => null]);
        $this->log($request, $purchase, 'restored');

        if ($purchase->user && ! $purchase->user->trashed()) {
            Notify::user($purchase->user, 'note_restored', ['service' => (string) $purchase->note?->title], "/student/notes/{$purchase->note_id}");
        }

        return back()->with('success', __('notes_admin.messages.access_restored'));
    }

    private function log(Request $request, NotePurchase $purchase, string $action): void
    {
        Log::info("Note purchase {$action}", ['purchase_id' => $purchase->id, 'admin_id' => $request->user()->id]);
    }
}
