<?php

namespace App\Models;

use App\Support\Notify;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class NotePurchase extends Model
{
    public const PENDING = 'pending';

    public const COMPLETED = 'completed';

    public const FAILED = 'failed';

    protected $fillable = [
        'user_id', 'note_id', 'amount', 'currency', 'payment_method', 'status',
        'reference', 'transaction_id', 'metadata', 'paid_at', 'revoked_at', 'revoked_by',
    ];

    protected $casts = [
        'amount' => 'integer',
        'metadata' => 'array',
        'paid_at' => 'datetime',
        'revoked_at' => 'datetime',
    ];

    public function user()
    {
        // Includes closed accounts, whose money records are kept.
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function note()
    {
        return $this->belongsTo(Note::class);
    }

    /** Paid for and not revoked: this is what unlocks a note. */
    public function scopeEntitling(Builder $query): Builder
    {
        return $query->where('status', self::COMPLETED)->whereNull('revoked_at');
    }

    /** Safe to call any number of times: a purchase is only completed once. */
    public function markCompleted(string $via): void
    {
        $confirmed = DB::transaction(function () use ($via) {
            $purchase = static::query()->lockForUpdate()->findOrFail($this->id);

            if ($purchase->status === self::COMPLETED) {
                return false;
            }

            $purchase->update([
                'status' => self::COMPLETED,
                'paid_at' => now(),
                'metadata' => [...($purchase->metadata ?? []), 'confirmed_via' => $via],
            ]);

            return true;
        });

        $this->refresh();

        if ($confirmed) {
            Notify::payment($this, true);
        }
    }

    /** A completed purchase is never turned back into a failed one. */
    public function markFailed(array $details = []): void
    {
        $failed = static::query()->whereKey($this->id)->where('status', self::PENDING)->update([
            'status' => self::FAILED,
            'metadata' => json_encode([...($this->metadata ?? []), ...$details]),
        ]);

        $this->refresh();

        if ($failed) {
            Notify::payment($this, false);
        }
    }
}
