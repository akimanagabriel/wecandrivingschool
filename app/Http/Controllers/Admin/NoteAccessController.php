<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NoteAccessGrant;
use App\Models\User;
use App\Support\Notify;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class NoteAccessController extends Controller
{
    public function grant(Request $request, User $user): RedirectResponse
    {
        abort_if($user->hasRole('admin'), 403);

        $data = $request->validate([
            'scope' => 'required|in:all,notes',
            'note_ids' => 'required_if:scope,notes|array',
            'note_ids.*' => ['integer', 'distinct', Rule::exists('notes', 'id')->where('status', 'published')],
            'duration' => 'required|in:permanent,7,30,90,custom',
            'expires_at' => 'required_if:duration,custom|nullable|date|after:today',
            'reason' => 'nullable|string|max:500',
        ]);

        $expires = match ($data['duration']) {
            'permanent' => null,
            'custom' => Carbon::parse($data['expires_at'])->endOfDay(),
            default => now()->addDays((int) $data['duration']),
        };

        $targets = $data['scope'] === 'all' ? [null] : $data['note_ids'];

        DB::transaction(function () use ($request, $user, $data, $expires, $targets) {
            foreach ($targets as $noteId) {
                $grant = $user->noteAccessGrants()->create([
                    'scope' => $noteId ? NoteAccessGrant::NOTE : NoteAccessGrant::ALL,
                    'note_id' => $noteId,
                    'expires_at' => $expires,
                    'reason' => $data['reason'] ?? null,
                    'granted_by' => $request->user()->id,
                ]);

                Log::info('Note access granted', ['grant_id' => $grant->id, 'user_id' => $user->id, 'admin_id' => $request->user()->id]);
            }
        });

        Notify::user($user, 'notes_granted', [], '/student/notes');

        return back()->with('success', __('notes_admin.messages.access_granted'));
    }

    public function revoke(Request $request, User $user, NoteAccessGrant $grant): RedirectResponse
    {
        abort_unless($grant->user_id === $user->id, 404);

        if (! $grant->revoked_at) {
            $grant->update(['revoked_at' => now(), 'revoked_by' => $request->user()->id]);
            Log::info('Note access revoked', ['grant_id' => $grant->id, 'user_id' => $user->id, 'admin_id' => $request->user()->id]);
            Notify::user($user, 'notes_revoked', [], '/student/notes');
        }

        return back()->with('success', __('notes_admin.messages.access_revoked'));
    }

    /** Ends every admin grant. Purchases are separate and are not touched. */
    public function revokeAll(Request $request, User $user): RedirectResponse
    {
        $count = $user->noteAccessGrants()->active()->update(['revoked_at' => now(), 'revoked_by' => $request->user()->id]);
        if ($count) {
            Notify::user($user, 'notes_revoked', [], '/student/notes');
        }

        Log::info('All note access grants revoked', ['count' => $count, 'user_id' => $user->id, 'admin_id' => $request->user()->id]);

        return back()->with('success', __('notes_admin.messages.access_revoked'));
    }
}
