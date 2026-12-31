<?php

namespace App\Http\Controllers;

use App\Models\Note;
use App\Models\NotePurchase;
use App\Services\ItecPayment;
use App\Services\NoteAccess;
use App\Support\PaymentSlip;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class NoteController extends Controller
{
    public function index(Request $request): Response
    {
        $access = new NoteAccess($request->user());
        $search = trim((string) $request->query('search'));
        $category = (string) $request->query('category');

        $purchases = $request->user()->notePurchases()->with('note')->latest()->limit(50)->get();
        $visible = Note::query()
            ->where(fn ($q) => $q->published()->orWhereIn('id', $purchases->pluck('note_id')))
            ->get()
            ->filter(fn (Note $note) => $access->canView($note));

        $notes = $visible
            ->when($category !== '', fn ($notes) => $notes->where('category', $category))
            ->when($search !== '', fn ($notes) => $notes->filter(
                fn (Note $n) => Str::contains($n->title.' '.$n->description, $search, ignoreCase: true)
            ))
            ->sortByDesc(fn (Note $n) => [$n->is_featured, $n->created_at])
            ->map(fn (Note $n) => $access->describe($n))
            ->values();

        return Inertia::render('student/notes/index', [
            'notes' => $notes,
            'categories' => $visible->pluck('category')->filter()->unique()->sort()->values(),
            'filters' => ['search' => $search, 'category' => $category],
            'enabled' => $access->settings->premium_enabled,
            'history' => $purchases->map(fn (NotePurchase $p) => [
                'id' => $p->id,
                'note_id' => $p->note_id,
                'note_title' => $p->note?->title,
                'amount' => $p->amount,
                'currency' => $p->currency,
                'status' => $p->revoked_at ? 'revoked' : $p->status,
                'date' => $p->paid_at ?? $p->created_at,
                'slip_url' => PaymentSlip::downloadUrl($p),
            ]),
        ]);
    }

    public function show(Request $request, Note $note, ItecPayment $itec): Response
    {
        // Asks ITEC about a waiting purchase before deciding what can be read.
        $request->user()->notePurchases()->where('note_id', $note->id)
            ->where('status', NotePurchase::PENDING)->where('created_at', '>', now()->subDays(2))
            ->latest()->limit(3)->get()->each(fn (NotePurchase $p) => $itec->settle($p));

        $access = new NoteAccess($request->user());
        abort_unless($access->canView($note), 404);

        return Inertia::render('student/notes/show', [
            'note' => $access->describe($note),
            'purchasesEnabled' => $access->settings->purchases_enabled,
            'pending' => $request->user()->notePurchases()
                ->where('note_id', $note->id)
                ->where('status', NotePurchase::PENDING)
                ->where('created_at', '>', now()->subDay())
                ->exists(),
        ]);
    }

    /** One page image. Permission is checked again on every single request. */
    public function page(Request $request, Note $note, int $page): BinaryFileResponse
    {
        $access = new NoteAccess($request->user());
        abort_unless($access->canView($note), 404);
        abort_unless($page >= 1 && $page <= $note->total_pages, 404);
        abort_unless($access->canReadPage($note, $page), 403);

        return $this->image($note->pagePath($page), 'private, no-store');
    }

    public function cover(Request $request, Note $note): BinaryFileResponse
    {
        abort_unless((new NoteAccess($request->user()))->canView($note) && $note->cover_path, 404);

        return $this->image($note->cover_path, 'private, max-age=300');
    }

    private function image(string $path, string $cache): BinaryFileResponse
    {
        abort_unless(Storage::disk('notes')->exists($path), 404);

        return response()->file(Storage::disk('notes')->path($path), [
            'Cache-Control' => $cache,
            'Content-Disposition' => 'inline',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function purchase(Request $request, Note $note, ItecPayment $itec): RedirectResponse
    {
        $user = $request->user();
        $access = new NoteAccess($user);
        abort_unless($access->canView($note), 404);

        $data = $request->validate([
            'phone' => ['required', 'string', 'regex:/^(078|079|073|072)[0-9]{7}$/'],
            'payment_method' => 'required|in:mtn_momo,airtel_money',
        ]);

        if (! $access->canPurchase($note)) {
            return back()->withErrors(['payment' => __('notes.errors.cannot_purchase')]);
        }

        // Stops a double click or a second tab from charging twice.
        $recent = $user->notePurchases()
            ->where('note_id', $note->id)
            ->where('status', NotePurchase::PENDING)
            ->where('created_at', '>', now()->subMinutes(3))
            ->exists();

        if ($recent) {
            return back()->withErrors(['payment' => __('notes.errors.already_pending')]);
        }

        // Saved before calling ITEC, so its callback can always be matched.
        $transactionId = (string) Str::uuid();

        // The price always comes from the database, never from the browser.
        $purchase = $user->notePurchases()->create([
            'note_id' => $note->id,
            'amount' => $note->price,
            'currency' => $access->settings->currency,
            'payment_method' => $data['payment_method'],
            'status' => NotePurchase::PENDING,
            'reference' => 'WECAN-NOTE-'.strtoupper(Str::random(10)),
            'transaction_id' => $transactionId,
            'metadata' => ['phone' => $data['phone']],
        ]);

        try {
            $response = $itec->pay($purchase->amount, $data['phone'], $transactionId, $purchase->reference);
        } catch (\Exception $e) {
            // The request may have reached ITEC, so keep it pending for checking.
            Log::error('Note purchase could not be completed', ['purchase_id' => $purchase->id, 'error' => $e->getMessage()]);

            return back()->withErrors(['payment' => __('messages.errors.payment_processing')]);
        }

        if (! $itec->accepted($response)) {
            $purchase->markFailed(['itec_response' => $response->json()]);

            return back()->withErrors(['payment' => $itec->extractErrorMessage($response)]);
        }

        $purchase->update(['metadata' => [...$purchase->metadata, 'itec_response' => $response->json()]]);

        // The note unlocks only when ITEC confirms the money through the callback.
        return to_route('student.notes.show', $note)->with('success', __('notes.payment.waiting'));
    }
}
