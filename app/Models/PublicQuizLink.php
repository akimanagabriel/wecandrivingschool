<?php

/**
 * Public Quiz Link Model
 *
 * Represents the single reusable public quiz link.
 * All visitors use the same link but are tracked by a visitor ID cookie.
 */

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class PublicQuizLink extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'token',
        'name',
        'description',
        'max_attempts_per_ip',
        'total_attempts_all_users',
        'expires_at',
        'is_active',
        'metadata',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'is_active' => 'boolean',
        'metadata' => 'array',
        'max_attempts_per_ip' => 'integer',
        'total_attempts_all_users' => 'integer',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (! $model->token) {
                $model->token = Str::random(32);
            }
        });
    }

    public function attempts()
    {
        return $this->hasMany(PublicQuizAttempt::class);
    }

    public function getFullUrl(): string
    {
        return route('public.quiz.access', ['token' => $this->token]);
    }

    public function isValid(): bool
    {
        if (! $this->is_active) {
            return false;
        }
        if ($this->expires_at && $this->expires_at->isPast()) {
            return false;
        }

        return true;
    }

    public function getCompletedAttempts(string $visitor)
    {
        return $this->attempts()
            ->where('visitor_id', $visitor)
            ->where('is_completed', true)
            ->get();
    }

    public function getCompletedAttemptsCount(string $visitor): int
    {
        return $this->attempts()->where('visitor_id', $visitor)->where('is_completed', true)->count();
    }

    public function canAttempt(string $visitor): bool
    {
        return $this->getCompletedAttemptsCount($visitor) < $this->max_attempts_per_ip;
    }

    public function getRemainingAttempts(string $visitor): int
    {
        return max(0, $this->max_attempts_per_ip - $this->getCompletedAttemptsCount($visitor));
    }

    public function getIncompleteAttempt(string $visitor): ?PublicQuizAttempt
    {
        return $this->attempts()
            ->where('visitor_id', $visitor)
            ->where('is_completed', false)
            ->first();
    }

    public static function getSingleLink(): self
    {
        return self::firstOrCreate(
            ['name' => 'Free Trial - Public Access'],
            [
                'token' => Str::random(32),
                'description' => 'Free trial quiz with 2 attempts per IP',
                'max_attempts_per_ip' => 2,
                'expires_at' => now()->addYears(10),
                'is_active' => true,
                'metadata' => [
                    'created_by' => 'system',
                    'type' => 'public_trial',
                    'version' => '1.0',
                ],
            ]
        );
    }
}
