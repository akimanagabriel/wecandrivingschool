<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class QuizAttempt extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'total_questions',
        'duration_minutes',
        'started_at',
        'ended_at',
        'expires_at',
        'score',
        'correct_answers',
        'incorrect_answers',
        'is_submitted',
        'is_timed_out',
        'question_ids',
        'is_guest_attempt',
        'guest_session_id',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
            'expires_at' => 'datetime',
            'is_submitted' => 'boolean',
            'is_timed_out' => 'boolean',
            'is_guest_attempt' => 'boolean',
            'question_ids' => 'array',
            'duration_minutes' => 'integer',
            'total_questions' => 'integer',
            'score' => 'integer',
            'correct_answers' => 'integer',
            'incorrect_answers' => 'integer',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function answers()
    {
        return $this->hasMany(Answer::class);
    }

    public function questions()
    {
        return $this->belongsToMany(Question::class, 'answers', 'quiz_attempt_id', 'question_id')
            ->withPivot(['selected_option_id', 'is_correct']);
    }

    /** Closes a user's exams whose time ran out while the page was not open. */
    public static function finalizeExpiredFor(User $user): void
    {
        static::where('user_id', $user->id)
            ->where('is_submitted', false)
            ->where('expires_at', '<=', now())
            ->get()
            ->each
            ->finalize();
    }

    /**
     * Records any posted answers, grades everything saved and closes the attempt.
     */
    public function finalize(array $answers = []): void
    {
        DB::transaction(function () use ($answers) {
            $validQuestionIds = Question::whereIn('id', $this->question_ids ?? [])
                ->pluck('id')
                ->flip();

            foreach ($answers as $questionId => $optionId) {
                $questionId = (int) $questionId;
                $optionId = (int) $optionId;

                if (! $questionId || ! $optionId) {
                    continue;
                }

                if (! isset($validQuestionIds[$questionId])) {
                    continue;
                }

                $option = Option::where('id', $optionId)
                    ->where('question_id', $questionId)
                    ->first();

                if (! $option) {
                    continue;
                }

                Answer::updateOrCreate(
                    ['quiz_attempt_id' => $this->id, 'question_id' => $questionId],
                    ['selected_option_id' => $optionId, 'is_correct' => $option->is_correct]
                );
            }

            $correct = Answer::where('quiz_attempt_id', $this->id)->where('is_correct', true)->count();
            $incorrect = Answer::where('quiz_attempt_id', $this->id)->where('is_correct', false)->count();
            $score = $this->total_questions > 0
                ? (int) round(($correct / $this->total_questions) * 100)
                : 0;

            $this->update([
                'is_submitted' => true,
                'is_timed_out' => $this->isExpired(),
                // An abandoned exam ended at its deadline, not when it was found.
                'ended_at' => $this->isExpired() ? $this->expires_at : now(),
                'score' => $score,
                'correct_answers' => $correct,
                'incorrect_answers' => $incorrect,
            ]);
        });
    }

    public function isExpired(): bool
    {
        return $this->expires_at && now()->isAfter($this->expires_at);
    }

    public function isPassed(): bool
    {
        return $this->score !== null && $this->score >= config('wecan.pass_score');
    }

    public function remainingSeconds(): int
    {
        if (! $this->expires_at || $this->is_submitted) {
            return 0;
        }

        return max(0, now()->diffInSeconds($this->expires_at, false));
    }
}
