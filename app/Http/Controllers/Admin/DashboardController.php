<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Question;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $totalStudents = User::role('student')->count();
        $totalQuestions = Question::where('is_active', true)->count();
        $totalAttempts = QuizAttempt::where('is_submitted', true)->count();
        $totalRevenue = Payment::where('status', 'completed')->sum('amount');
        $passRate = $totalAttempts > 0
            ? round(QuizAttempt::where('is_submitted', true)->where('score', '>=', config('wecan.pass_score'))->count() / $totalAttempts * 100, 1)
            : 0;

        // ── Monthly Revenue (Fixed) ──────────────────────────────────────────
        // Grouped in PHP so it behaves the same on MySQL, SQLite and PostgreSQL.
        $monthlyRevenue = Payment::where('status', 'completed')
            ->where('paid_at', '>=', now()->subMonths(6))
            ->get(['paid_at', 'amount'])
            ->groupBy(fn ($p) => Carbon::parse($p->paid_at)->format('Y-m'))
            ->sortKeys()
            ->map(fn ($items, $month) => [
                'month' => $month,
                'total' => (float) $items->sum('amount'),
            ])
            ->values();

        // ── Hardest Questions (Fixed) ───────────────────────────────────────
        // Option 1: Use a subquery approach (works with ONLY_FULL_GROUP_BY)
        $hardestQuestions = Question::select('questions.*')
            ->withCount([
                'answers',
                'answers as wrong_count' => fn ($q) => $q->where('is_correct', false),
            ])
            ->has('answers', '>', 5)
            ->orderByDesc('wrong_count')
            ->limit(5)
            ->get()
            ->map(fn ($q) => [
                'id' => $q->id,
                'question' => Str::limit($q->question_text, 60),
                'fail_rate' => $q->answers_count > 0
                    ? round(($q->wrong_count / $q->answers_count) * 100, 1)
                    : 0,
                'total_answers' => $q->answers_count,
            ]);

        // ── Recent Payments ──────────────────────────────────────────────────
        $recentPayments = Payment::with('user')
            ->latest()
            ->take(8)
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'user' => $p->user->name,
                'amount' => $p->amount,
                'method' => $p->shownMethod(),
                'status' => $p->status,
                'date' => $p->paid_at ?? $p->created_at,
            ]);

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'totalStudents' => $totalStudents,
                'totalQuestions' => $totalQuestions,
                'totalAttempts' => $totalAttempts,
                'totalRevenue' => $totalRevenue,
                'passRate' => $passRate,
            ],
            'monthlyRevenue' => $monthlyRevenue,
            'hardestQuestions' => $hardestQuestions,
            'recentPayments' => $recentPayments,
        ]);
    }
}
