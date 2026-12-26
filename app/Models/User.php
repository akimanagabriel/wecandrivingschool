<?php

namespace App\Models;

use Illuminate\Contracts\Translation\HasLocalePreference;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable implements HasLocalePreference
{
    use HasFactory, HasRoles, Notifiable, SoftDeletes, TwoFactorAuthenticatable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'is_active',
        'has_paid_access',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'is_active' => 'boolean',
        'has_paid_access' => 'boolean',
        'two_factor_confirmed_at' => 'datetime',
    ];

    /** Language used for notification emails. */
    public function preferredLocale(): ?string
    {
        return $this->locale;
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function quizAttempts()
    {
        return $this->hasMany(QuizAttempt::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    public function notePurchases()
    {
        return $this->hasMany(NotePurchase::class);
    }

    public function noteAccessGrants()
    {
        return $this->hasMany(NoteAccessGrant::class);
    }

    /** Access comes from a completed payment or admin grant that has not ended. */
    public function hasActiveAccess(): bool
    {
        return $this->payments()
            ->where('status', 'completed')
            ->where(function ($query) {
                $query->whereNull('access_expires_at')
                    ->orWhere('access_expires_at', '>', now());
            })
            ->exists();
    }

    /**
     * Removes the account. If money is involved it is only closed: it can no
     * longer sign in, but payments and purchases stay on record.
     */
    public function closeAccount(): void
    {
        if (! $this->payments()->exists() && ! $this->notePurchases()->exists()) {
            $this->forceDelete();

            return;
        }

        DB::transaction(function () {
            // Frees the address so the person can register again.
            $this->forceFill(['email' => "closed-{$this->id}-{$this->email}", 'is_active' => false])->save();
            $this->delete();
        });
    }

    public function latestAttempt()
    {
        return $this->hasOne(QuizAttempt::class)->latestOfMany();
    }

    public function passRate(): float
    {
        $submitted = $this->quizAttempts()->where('is_submitted', true)->count();
        if ($submitted === 0) {
            return 0.0;
        }
        $passed = $this->quizAttempts()
            ->where('is_submitted', true)
            ->where('score', '>=', config('wecan.pass_score'))
            ->count();

        return round(($passed / $submitted) * 100, 1);
    }
}
