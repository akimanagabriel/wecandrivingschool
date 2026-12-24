<?php

namespace App\Http\Controllers;

use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        QuizAttempt::finalizeExpiredFor($user);

        $submitted = QuizAttempt::where('user_id', $user->id)->where('is_submitted', true);

        $attempts = QuizAttempt::where('user_id', $user->id)
            ->where('is_submitted', true)
            ->latest()
            ->take(10)
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'score' => $a->score,
                'correct_answers' => $a->correct_answers,
                'incorrect_answers' => $a->incorrect_answers,
                'total_questions' => $a->total_questions,
                'is_passed' => $a->isPassed(),
                'started_at' => $a->started_at,
                'ended_at' => $a->ended_at,
            ]);

        $activeAttempt = QuizAttempt::where('user_id', $user->id)
            ->where('is_submitted', false)
            ->where('expires_at', '>', now())
            ->latest()
            ->first();

        return Inertia::render('student/dashboard', [
            'hasAccess' => $user->hasActiveAccess(),
            'subscription' => $this->subscription($user),
            'passRate' => $user->passRate(),
            'totalAttempts' => (clone $submitted)->count(),
            'bestScore' => (clone $submitted)->max('score') ?? 0,
            'recentAttempts' => $attempts,
            'activeAttempt' => $activeAttempt ? [
                'id' => $activeAttempt->id,
                'remainingSeconds' => $activeAttempt->remainingSeconds(),
            ] : null,
        ]);
    }

    /**
     * The completed payment that keeps access open the longest, if it has an end date.
     *
     * @return array{expiresAt: string, secondsLeft: int, totalDays: int}|null
     */
    private function subscription(User $user): ?array
    {
        $active = $user->payments()->where('status', 'completed');

        // A payment without an end date means there is nothing to count down.
        if ((clone $active)->whereNull('access_expires_at')->exists()) {
            return null;
        }

        $payment = $active->where('access_expires_at', '>', now())
            ->orderByDesc('access_expires_at')
            ->first();

        return $payment ? [
            'expiresAt' => $payment->access_expires_at->toIso8601String(),
            'secondsLeft' => (int) now()->diffInSeconds($payment->access_expires_at),
            'totalDays' => (int) $payment->access_duration_days,
        ] : null;
    }
}
