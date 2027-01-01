<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Note;
use App\Models\NotePurchase;
use App\Models\QuizAttempt;
use App\Models\User;
use App\Support\Notify;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $users = User::with('roles')
            ->whereDoesntHave('roles', function ($query) {
                $query->where('name', 'admin');
            })
            ->when($request->search, fn ($q) => $q->where(fn ($q) => $q->where('name', 'like', "%{$request->search}%")
                ->orWhere('email', 'like', "%{$request->search}%")))
            ->when($request->role && $request->role !== 'all', fn ($q) => $q->role($request->role))
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn ($u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone ?? null,
                'roles' => $u->getRoleNames(),
                'has_access' => $u->hasActiveAccess(),
                'is_active' => $u->is_active,
                'total_attempts' => $u->quizAttempts()->where('is_submitted', true)->count(),
                'pass_rate' => $u->passRate(),
                'created_at' => $u->created_at,
            ]);

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'roles' => Role::all(['id', 'name']),
            'filters' => $request->only(['search', 'role']),
        ]);
    }

    public function show(User $user): Response
    {
        QuizAttempt::finalizeExpiredFor($user);

        $attempts = $user->quizAttempts()
            ->where('is_submitted', true)
            ->latest()
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'score' => $a->score,
                'is_passed' => $a->isPassed(),
                'started_at' => $a->started_at,
                'ended_at' => $a->ended_at,
            ]);

        return Inertia::render('admin/users/show', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->getRoleNames(),
                'has_access' => $user->hasActiveAccess(),
                'is_active' => $user->is_active,
                'pass_rate' => $user->passRate(),
            ],
            'attempts' => $attempts,
            'notesAccess' => [
                'available' => Note::published()->orderBy('title')->get(['id', 'title']),
                'grants' => $user->noteAccessGrants()->with(['note', 'grantedBy'])->latest()->latest('id')->get()
                    ->map(fn ($g) => [
                        'id' => $g->id,
                        'scope' => $g->scope,
                        'note_title' => $g->note?->title,
                        'created_at' => $g->created_at,
                        'expires_at' => $g->expires_at,
                        'granted_by' => $g->grantedBy?->name,
                        'reason' => $g->reason,
                        'state' => $g->state(),
                    ]),
                'purchases' => $user->notePurchases()->with('note')->where('status', NotePurchase::COMPLETED)->latest()->get()
                    ->map(fn ($p) => [
                        'id' => $p->id,
                        'note_title' => $p->note->title,
                        'amount' => $p->amount,
                        'currency' => $p->currency,
                        'paid_at' => $p->paid_at,
                        'revoked' => $p->revoked_at !== null,
                    ]),
            ],
            'payments' => $user->payments()->latest()->get()
                ->map(fn ($p) => [...$p->toArray(), 'payment_method' => $p->shownMethod()]),
        ]);
    }

    /** Gives free exam access for a number of days, on top of any time already left. */
    public function grantAccess(Request $request, User $user): RedirectResponse
    {
        abort_if($user->hasRole('admin'), 403);

        $validated = $request->validate([
            'days' => 'required|integer|min:1|max:365',
            // Money received outside the website, so that it counts in the totals.
            'amount' => 'nullable|integer|min:0|max:10000000',
        ]);
        $days = (int) $validated['days'];
        $amount = (int) ($validated['amount'] ?? 0);

        DB::transaction(function () use ($request, $user, $days, $amount) {
            $latest = $user->payments()
                ->where('status', 'completed')
                ->where('access_expires_at', '>', now())
                ->max('access_expires_at');

            $user->payments()->create([
                'amount' => $amount,
                'currency' => 'RWF',
                'payment_method' => 'cash',
                'status' => 'completed',
                'access_duration_days' => $days,
                'paid_at' => now(),
                'access_expires_at' => ($latest ? Carbon::parse($latest) : now())->addDays($days),
                'metadata' => [
                    'source' => $amount > 0 ? 'admin_cash' : 'admin_grant',
                    'granted_by' => $request->user()->id,
                    'plan_name' => __($amount > 0 ? 'billing.method.cash' : 'billing.method.admin_grant'),
                ],
            ]);

            $user->update(['has_paid_access' => true]);
        });

        $until = $user->payments()->where('status', 'completed')->max('access_expires_at');
        Notify::user($user, 'access_granted', ['days' => $days, 'date' => Notify::date(Carbon::parse($until))], '/student/dashboard');

        return back()->with('success', __('messages.success.user_access'));
    }

    /** Ends all access now, including paid time. The payment records are kept. */
    public function revokeAccess(User $user): RedirectResponse
    {
        DB::transaction(function () use ($user) {
            $user->payments()
                ->where('status', 'completed')
                ->where(fn ($q) => $q->whereNull('access_expires_at')->orWhere('access_expires_at', '>', now()))
                ->update(['access_expires_at' => now()]);

            $user->update(['has_paid_access' => false]);
        });

        Notify::user($user, 'access_revoked', [], '/student/payment');

        return back()->with('success', __('messages.success.user_access'));
    }

    public function assignRole(Request $request, User $user): RedirectResponse
    {
        $request->validate(['role' => 'required|exists:roles,name']);
        // Keeps an admin from locking themselves (and possibly everyone) out.
        abort_if($user->is($request->user()), 403, __('messages.errors.own_account'));
        $user->syncRoles([$request->role]);

        return back()->with('success', __('messages.success.role_updated'));
    }

    /** Switches sign-in off or back on for a student. */
    public function toggleActive(User $user): RedirectResponse
    {
        abort_if($user->hasRole('admin'), 403);
        $user->update(['is_active' => ! $user->is_active]);

        return back()->with('success', __('messages.success.user_access'));
    }

    public function destroy(User $user): RedirectResponse
    {
        abort_if($user->hasRole('admin'), 403, __('messages.errors.cannot_delete_admin'));
        $user->closeAccount();

        return back()->with('success', __('messages.success.user_deleted'));
    }
}
