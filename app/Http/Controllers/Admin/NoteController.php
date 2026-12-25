<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Note;
use App\Models\NoteAccessGrant;
use App\Models\NotePurchase;
use App\Models\NoteSetting;
use App\Services\NoteDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class NoteController extends Controller
{
    public function index(Request $request): Response
    {
        $settings = NoteSetting::current();
        $filters = $request->only(['search', 'status', 'category']);

        $notes = Note::query()
            ->withCount(['purchases as purchases_count' => fn ($q) => $q->entitling()])
            ->withSum(['purchases as revenue' => fn ($q) => $q->where('status', NotePurchase::COMPLETED)], 'amount')
            ->when($request->search, fn ($q, $s) => $q->where('title', 'like', "%{$s}%"))
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->category, fn ($q, $c) => $q->where('category', $c))
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(function (Note $note) use ($settings) {
                $free = $settings->preview_enabled ? min($settings->free_pages, $note->total_pages) : 0;

                return [
                    ...$note->only(['id', 'title', 'category', 'total_pages', 'price', 'status', 'is_featured', 'purchases_count']),
                    'free_pages' => $free,
                    'paid_pages' => $note->total_pages - $free,
                    'revenue' => (int) $note->revenue,
                ];
            });

        $completed = NotePurchase::where('status', NotePurchase::COMPLETED);

        return Inertia::render('admin/notes/index', [
            'notes' => $notes,
            'filters' => $filters,
            'categories' => Note::whereNotNull('category')->distinct()->orderBy('category')->pluck('category'),
            'currency' => $settings->currency,
            'stats' => [
                'total' => Note::count(),
                'published' => Note::published()->count(),
                'draft' => Note::where('status', Note::DRAFT)->count(),
                'purchases' => (clone $completed)->count(),
                'revenue' => (int) (clone $completed)->sum('amount'),
                'granted_students' => NoteAccessGrant::active()->distinct()->count('user_id'),
            ],
            'topNotes' => Note::withCount(['purchases as sales' => fn ($q) => $q->entitling()])
                ->orderByDesc('sales')->limit(5)->get()
                ->where('sales', '>', 0)->values()
                ->map->only(['id', 'title', 'sales']),
            'recentPurchases' => (clone $completed)->with(['user', 'note'])->latest('paid_at')->limit(5)->get()
                ->map(fn (NotePurchase $p) => [
                    'id' => $p->id,
                    'user_name' => $p->user->name,
                    'note_title' => $p->note->title,
                    'amount' => $p->amount,
                    'paid_at' => $p->paid_at,
                ]),
            'grantedStudents' => NoteAccessGrant::active()->with('user')->latest()->get()
                ->unique('user_id')->take(8)->values()
                ->map(fn (NoteAccessGrant $g) => ['id' => $g->user_id, 'name' => $g->user->name, 'email' => $g->user->email]),
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(Note $note): Response
    {
        return $this->form($note);
    }

    private function form(?Note $note): Response
    {
        return Inertia::render('admin/notes/form', [
            'note' => $note?->only(['id', 'title', 'description', 'category', 'total_pages', 'price', 'status', 'is_featured']),
            'categories' => Note::whereNotNull('category')->distinct()->orderBy('category')->pluck('category'),
            'maxPages' => config('notes.max_pages'),
            // A larger PDF is still converted, but the original file is not sent.
            'maxPdfBytes' => min(UploadedFile::getMaxFilesize(), 20 * 1024 * 1024),
        ]);
    }

    private function rules(bool $creating): array
    {
        return [
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:2000',
            'category' => 'nullable|string|max:100',
            'price' => 'required|integer|min:0|max:10000000',
            'status' => ['required', Rule::in([Note::DRAFT, Note::PUBLISHED])],
            'is_featured' => 'boolean',
            'upload_id' => [$creating ? 'required' : 'nullable', 'uuid'],
            'total_pages' => ['required_with:upload_id', 'nullable', 'integer', 'min:1', 'max:'.config('notes.max_pages')],
            'pdf' => ['nullable', 'file', 'mimes:pdf', 'mimetypes:application/pdf', 'max:20480'],
            'cover' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ];
    }

    /** Receives one page image made by the browser. Page 0 is the cover. */
    public function uploadPage(Request $request, NoteDocument $documents, string $upload, int $page): JsonResponse
    {
        abort_if($page > config('notes.max_pages'), 422);
        $request->validate(['image' => 'required|file|mimes:jpg,jpeg|mimetypes:image/jpeg|max:4096|dimensions:max_width=2400,max_height=2400']);
        $documents->addPage($upload, $page, $request->file('image'));

        return response()->json(['saved' => $page]);
    }

    private function keepOriginal(Request $request, string $pdfPath): void
    {
        if ($request->hasFile('pdf')) {
            Storage::disk('notes')->putFileAs(dirname($pdfPath), $request->file('pdf'), 'original.pdf');
        }
    }

    public function store(Request $request, NoteDocument $documents): RedirectResponse
    {
        $data = $request->validate($this->rules(true));

        $note = Note::create([
            ...collect($data)->except(['pdf', 'cover', 'upload_id', 'total_pages'])->all(),
            ...$documents->finish($data['upload_id'], (int) $data['total_pages']),
            'created_by' => $request->user()->id,
        ]);
        $this->keepOriginal($request, $note->pdf_path);
        $documents->deleteAbandoned();

        $this->saveCover($request, $note);

        return to_route('admin.notes.index')->with('success', __('notes_admin.messages.created'));
    }

    public function update(Request $request, Note $note, NoteDocument $documents): RedirectResponse
    {
        $data = $request->validate($this->rules(false));
        $changes = collect($data)->except(['pdf', 'cover', 'upload_id', 'total_pages'])->all();
        $old = null;

        if (! empty($data['upload_id'])) {
            // Every new page has arrived before the old ones are removed.
            $stored = $documents->finish($data['upload_id'], (int) $data['total_pages']);
            $old = $note->pdf_path;
            $changes = [...$changes, ...$stored];
        }

        $note->update($changes);

        if ($old) {
            $this->keepOriginal($request, $note->pdf_path);
        }

        $this->saveCover($request, $note);

        if ($old) {
            $documents->delete($old);
        }

        return to_route('admin.notes.index')->with('success', __('notes_admin.messages.updated'));
    }

    private function saveCover(Request $request, Note $note): void
    {
        if (! $request->hasFile('cover')) {
            return;
        }

        $folder = dirname($note->pdf_path);
        $name = 'custom-cover.'.$request->file('cover')->extension();
        Storage::disk('notes')->putFileAs($folder, $request->file('cover'), $name);
        $note->update(['cover_path' => "{$folder}/{$name}"]);
    }

    public function togglePublish(Note $note): RedirectResponse
    {
        $note->update(['status' => $note->isPublished() ? Note::DRAFT : Note::PUBLISHED]);

        return back()->with('success', __('notes_admin.messages.updated'));
    }

    /** A note that somebody paid for (or is paying for) can only be unpublished. */
    public function destroy(Note $note, NoteDocument $documents): RedirectResponse
    {
        if ($note->purchases()->whereIn('status', [NotePurchase::PENDING, NotePurchase::COMPLETED])->exists()) {
            return back()->with('error', __('notes_admin.errors.has_purchases'));
        }

        $note->purchases()->delete();
        $path = $note->pdf_path;
        $note->delete();
        $documents->delete($path);

        return back()->with('success', __('notes_admin.messages.deleted'));
    }

    public function settings(): Response
    {
        return Inertia::render('admin/notes/settings', [
            'settings' => NoteSetting::current()->only(['free_pages', 'currency', 'premium_enabled', 'purchases_enabled', 'preview_enabled']),
        ]);
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        NoteSetting::current()->update($request->validate([
            'free_pages' => 'required|integer|min:0|max:500',
            'currency' => 'required|in:RWF',
            'premium_enabled' => 'required|boolean',
            'purchases_enabled' => 'required|boolean',
            'preview_enabled' => 'required|boolean',
        ]));

        return back()->with('success', __('notes_admin.messages.settings_saved'));
    }
}
