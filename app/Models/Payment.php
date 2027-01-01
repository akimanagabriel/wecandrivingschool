<?php

namespace App\Models;

use App\Support\Notify;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'amount',
        'currency',
        'payment_method',
        'status',
        'transaction_id',
        'reference',
        'metadata',
        'access_duration_days',
        'paid_at',
        'access_expires_at',
    ];

    protected $casts = [
        'paid_at' => 'datetime',
        'access_expires_at' => 'datetime',
        'metadata' => 'array',
        'amount' => 'decimal:2',
    ];

    public function user()
    {
        // Includes closed accounts, whose money records are kept.
        return $this->belongsTo(User::class)->withTrashed();
    }

    /** Access an admin gave for nothing. Reported apart from completed sales. */
    public function scopeFree(Builder $query): Builder
    {
        return $query->where('status', 'completed')->where('metadata->source', 'admin_grant');
    }

    public function scopeWithoutFree(Builder $query): Builder
    {
        return $query->where(fn (Builder $q) => $q->where('status', '!=', 'completed')
            ->orWhereNull('metadata->source')
            ->orWhere('metadata->source', '!=', 'admin_grant'));
    }

    public function isFree(): bool
    {
        return $this->status === 'completed' && ($this->metadata['source'] ?? null) === 'admin_grant';
    }

    /** Free access given by an admin is stored as a zero "cash" payment. */
    public function shownMethod(): string
    {
        return ($this->metadata['source'] ?? null) === 'admin_grant' ? 'admin_grant' : $this->payment_method;
    }

    /**
     * Records that the money arrived and starts the access period.
     * Safe to call any number of times; a refunded payment stays refunded.
     */
    public function markCompleted(string $via): void
    {
        $confirmed = DB::transaction(function () use ($via) {
            $payment = static::query()->lockForUpdate()->findOrFail($this->id);

            if (! in_array($payment->status, ['pending', 'failed'], true)) {
                return false;
            }

            $payment->update([
                'status' => 'completed',
                'paid_at' => now(),
                'access_expires_at' => now()->addDays($payment->access_duration_days),
                'metadata' => [...($payment->metadata ?? []), 'confirmed_via' => $via],
            ]);

            $payment->user()->update(['has_paid_access' => true]);

            return true;
        });

        $this->refresh();

        if ($confirmed) {
            Notify::payment($this, true);
        }
    }

    public function markFailed(array $details = []): void
    {
        // The condition is in the query so a payment just completed is never undone.
        $failed = static::query()->whereKey($this->id)->where('status', 'pending')->update([
            'status' => 'failed',
            'metadata' => json_encode([...($this->metadata ?? []), ...$details]),
        ]);

        $this->refresh();

        if ($failed) {
            Notify::payment($this, false);
        }
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function isActive(): bool
    {
        return $this->isCompleted() &&
               ($this->access_expires_at === null || $this->access_expires_at->isFuture());
    }
}
