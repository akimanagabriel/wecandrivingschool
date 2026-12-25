<?php

namespace App\Services;

use App\Models\Note;
use App\Models\NoteAccessGrant;
use App\Models\NoteSetting;
use App\Models\User;

/**
 * The only place that decides who may read which page. Built once per request
 * for one user, so lists of notes do not query again for every note.
 */
class NoteAccess
{
    public const PURCHASE = 'purchase';

    public const GRANT = 'grant';

    public const FREE = 'free';

    public const ADMIN = 'admin';

    private bool $isAdmin;

    /** @var array<int, bool> */
    private array $purchased;

    private bool $grantedAll;

    /** @var array<int, bool> */
    private array $grantedNotes;

    public readonly NoteSetting $settings;

    public function __construct(private readonly User $user)
    {
        $this->settings = NoteSetting::current();
        $this->isAdmin = $user->hasRole('admin');
        $this->purchased = $user->notePurchases()->entitling()->pluck('note_id')->mapWithKeys(fn ($id) => [(int) $id => true])->all();

        $grants = $user->noteAccessGrants()->active()->get(['scope', 'note_id']);
        $this->grantedAll = $grants->contains('scope', NoteAccessGrant::ALL);
        $this->grantedNotes = $grants->where('scope', NoteAccessGrant::NOTE)->mapWithKeys(fn ($g) => [(int) $g->note_id => true])->all();
    }

    /** May the user see that this note exists and open its reader? */
    public function canView(Note $note): bool
    {
        if ($this->isAdmin) {
            return true;
        }

        // Someone who paid keeps the note even if it is later unpublished.
        return $this->settings->premium_enabled && ($note->isPublished() || isset($this->purchased[$note->id]));
    }

    /** Why the user may read every page, or null if only the preview is open. */
    public function fullAccessSource(Note $note): ?string
    {
        return match (true) {
            $this->isAdmin => self::ADMIN,
            isset($this->purchased[$note->id]) => self::PURCHASE,
            $this->grantedAll, isset($this->grantedNotes[$note->id]) => self::GRANT,
            $note->price === 0 => self::FREE,
            default => null,
        };
    }

    public function freePages(Note $note): int
    {
        return $this->settings->preview_enabled
            ? min($this->settings->free_pages, $note->total_pages)
            : 0;
    }

    public function lockedPages(Note $note): int
    {
        return max(0, $note->total_pages - $this->freePages($note));
    }

    public function canReadPage(Note $note, int $page): bool
    {
        if (! $this->canView($note) || $page < 1 || $page > $note->total_pages) {
            return false;
        }

        return $page <= $this->freePages($note) || $this->fullAccessSource($note) !== null;
    }

    public function canPurchase(Note $note): bool
    {
        return $this->settings->premium_enabled
            && $this->settings->purchases_enabled
            && $note->isPublished()
            && $this->lockedPages($note) > 0
            && $this->fullAccessSource($note) === null;
    }

    /** The data a page needs to describe a note to this user. */
    public function describe(Note $note): array
    {
        return [
            'id' => $note->id,
            'title' => $note->title,
            'description' => $note->description,
            'category' => $note->category,
            'total_pages' => $note->total_pages,
            'free_pages' => $this->freePages($note),
            'locked_pages' => $this->lockedPages($note),
            'price' => $note->price,
            'currency' => $this->settings->currency,
            'is_featured' => $note->is_featured,
            'access' => $this->fullAccessSource($note),
            'can_purchase' => $this->canPurchase($note),
        ];
    }
}
