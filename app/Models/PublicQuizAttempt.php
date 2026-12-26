<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PublicQuizAttempt extends Model
{
    use HasFactory;

    public const DURATION_MINUTES = 20;

    protected $fillable = [
        'public_quiz_link_id',
        'ip_address',
        'visitor_id',
        'session_id',
        'user_agent',
        'user_name',
        'user_email',
        'score',
        'correct_answers',
        'incorrect_answers',
        'total_questions',
        'is_completed',
        'is_passed',
        'started_at',
        'completed_at',
        'answers',
        'question_ids',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
        'answers' => 'array',
        'question_ids' => 'array',
        'is_completed' => 'boolean',
        'is_passed' => 'boolean',
        'score' => 'integer',
        'correct_answers' => 'integer',
        'incorrect_answers' => 'integer',
        'total_questions' => 'integer',
    ];

    /** The deadline follows from the stored start time, so reloading never moves it. */
    public function expiresAt(): ?CarbonInterface
    {
        return $this->started_at?->copy()->addMinutes(self::DURATION_MINUTES);
    }

    public function remainingSeconds(): int
    {
        $expiresAt = $this->expiresAt();

        return $expiresAt
            ? max(0, (int) now()->diffInSeconds($expiresAt, false))
            : self::DURATION_MINUTES * 60;
    }

    /** $graceSeconds allows for the delay of the automatic submit. */
    public function isExpired(int $graceSeconds = 0): bool
    {
        return (bool) $this->expiresAt()?->addSeconds($graceSeconds)->isPast();
    }

    public function link()
    {
        return $this->belongsTo(PublicQuizLink::class, 'public_quiz_link_id');
    }
}
