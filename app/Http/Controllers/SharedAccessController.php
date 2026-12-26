<?php

namespace App\Http\Controllers;

use App\Models\Answer;
use App\Models\Option;
use App\Models\Question;
use App\Models\QuizAttempt;
use App\Models\SharedAccessLink;
use App\Models\SharedAccessSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Session;
use Inertia\Inertia;

class SharedAccessController extends Controller
{
    public function access(Request $request, string $token)
    {
        $link = SharedAccessLink::where('token', $token)->first();

        if (! $link) {
            return redirect()->back()->with('error', __('messages.errors.link_exhausted'));
        }

        if ($link && ($link->is_expired || $link->used_count >= $link->max_uses)) {
            return redirect()->back()->with('error', __('messages.errors.link_exhausted'));
        }

        return redirect()->route('shared.quiz.start', ['token' => $token]);
    }

    public function startQuiz(Request $request, string $token)
    {
        $link = SharedAccessLink::where('token', $token)->first();

        if (! $link) {
            return redirect()->route('shared.access', ['token' => $token])->with('error', __('messages.errors.link_exhausted'));
        }

        $guestSessionId = Session::getId();

        $existingAttempt = QuizAttempt::where('guest_session_id', $guestSessionId)
            ->where('is_submitted', false)
            ->where('is_guest_attempt', true)
            ->where('expires_at', '>', now())
            ->first();

        if ($existingAttempt) {
            return redirect()->route('shared.quiz.take', [
                'token' => $token,
                'attempt' => $existingAttempt->id,
            ]);
        }

        // Opening the link paid for one exam. Each further one takes another use.
        $sessions = SharedAccessSession::where('session_id', $guestSessionId)
            ->where('shared_access_link_id', $link->id);
        $lastAttemptId = (clone $sessions)->whereNotNull('quiz_attempt_id')->latest('id')->value('quiz_attempt_id');

        if ($lastAttemptId) {
            if (! $link->isValid()) {
                return redirect()->route('shared.quiz.results', ['token' => $token, 'attempt' => $lastAttemptId])
                    ->with('error', __('messages.errors.link_exhausted'));
            }

            $link->incrementUsage();
        }

        $questionIds = Question::where('is_active', true)
            ->inRandomOrder()
            ->limit(20)
            ->pluck('id')
            ->toArray();

        if (count($questionIds) < 20) {
            abort(500, __('messages.errors.not_enough_questions_admin'));
        }

        $durationMinutes = (int) config('wecan.quiz_duration', 20);

        $attempt = QuizAttempt::create([
            'user_id' => null,
            'total_questions' => count($questionIds),
            'duration_minutes' => $durationMinutes,
            'started_at' => now(),
            'expires_at' => now()->addMinutes($durationMinutes),
            'question_ids' => $questionIds,
            'is_guest_attempt' => true,
            'guest_session_id' => $guestSessionId,
        ]);

        // One row per exam, so each shows in the link's statistics.
        $row = SharedAccessSession::where('session_id', $guestSessionId)
            ->where('shared_access_link_id', $link->id)
            ->whereNull('quiz_attempt_id')
            ->latest('id')
            ->first()
            ?? new SharedAccessSession([
                'shared_access_link_id' => $link->id,
                'session_id' => $guestSessionId,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'accessed_at' => now(),
            ]);
        $row->quiz_attempt_id = $attempt->id;
        $row->save();

        return redirect()->route('shared.quiz.take', [
            'token' => $token,
            'attempt' => $attempt->id,
        ]);
    }

    public function takeQuiz(Request $request, string $token, QuizAttempt $attempt)
    {
        $link = SharedAccessLink::where('token', $token)->first();

        if (! $link) {
            return redirect()->route('shared.access', ['token' => $token])->with('error', __('messages.errors.link_exhausted'));
        }

        $this->ensureOwnGuestAttempt($attempt);

        if ($attempt->is_submitted) {
            return redirect()->route('shared.quiz.results', [
                'token' => $token,
                'attempt' => $attempt->id,
            ]);
        }

        if ($attempt->isExpired()) {
            $this->processSubmission($attempt, []);

            return redirect()->route('shared.quiz.results', [
                'token' => $token,
                'attempt' => $attempt->id,
            ]);
        }

        $questions = Question::with(['options', 'category'])
            ->whereIn('id', $attempt->question_ids)
            ->get()
            ->sortBy(fn ($q) => array_search($q->id, $attempt->question_ids))
            ->values()
            ->map(fn ($q) => [
                'id' => $q->id,
                'question_text' => $q->question_text,
                'image_path' => $q->image_path,
                'category' => $q->category->name,
                'options' => $q->options->shuffle()->values()->map(fn ($o) => [
                    'id' => $o->id,
                    'option_text' => $o->option_text,
                    'image_path' => $o->image_path,
                ]),
            ]);

        $savedAnswers = Answer::where('quiz_attempt_id', $attempt->id)
            ->pluck('selected_option_id', 'question_id')
            ->toArray();

        return Inertia::render('guest/quiz', [
            'token' => $token,
            'attempt' => [
                'id' => $attempt->id,
                'remainingSeconds' => $attempt->remainingSeconds(),
                'totalQuestions' => $attempt->total_questions,
            ],
            'questions' => $questions,
            'savedAnswers' => $savedAnswers,
        ]);
    }

    public function saveAnswer(Request $request, string $token, QuizAttempt $attempt)
    {
        $link = SharedAccessLink::where('token', $token)->first();

        if (! $link) {
            return redirect()->back()->with('error', __('messages.errors.link_expired_short'));
        }

        $this->ensureOwnGuestAttempt($attempt);

        if (! $attempt->is_guest_attempt) {
            return redirect()->back()->with('error', __('messages.errors.invalid_attempt'));
        }

        if ($attempt->is_submitted) {
            return redirect()->back()->with('error', __('messages.errors.quiz_submitted'));
        }

        if ($attempt->isExpired()) {
            return redirect()->back()->with('error', __('messages.errors.quiz_expired'));
        }

        $validated = $request->validate([
            'question_id' => 'required|integer',
            'option_id' => 'required|integer',
        ]);

        $questionId = (int) $validated['question_id'];
        $optionId = (int) $validated['option_id'];

        if (! in_array($questionId, $attempt->question_ids ?? [])) {
            return redirect()->back()->with('error', __('messages.errors.question_not_in_quiz'));
        }

        $option = Option::where('id', $optionId)
            ->where('question_id', $questionId)
            ->first();

        if (! $option) {
            return redirect()->back()->with('error', __('messages.errors.invalid_option'));
        }

        Answer::updateOrCreate(
            [
                'quiz_attempt_id' => $attempt->id,
                'question_id' => $questionId,
            ],
            [
                'selected_option_id' => $optionId,
                'is_correct' => $option->is_correct,
            ]
        );

        return redirect()->back();
    }

    public function submitQuiz(Request $request, string $token, QuizAttempt $attempt)
    {
        $link = SharedAccessLink::where('token', $token)->first();

        if (! $link) {
            return redirect()->back()->with('error', __('messages.errors.link_expired_short'));
        }

        $this->ensureOwnGuestAttempt($attempt);

        if ($attempt->is_submitted) {
            return redirect()->route('shared.quiz.results', [
                'token' => $token,
                'attempt' => $attempt->id,
            ]);
        }

        $this->processSubmission($attempt, $request->input('answers', []));

        return redirect()->route('shared.quiz.results', [
            'token' => $token,
            'attempt' => $attempt->id,
        ]);
    }

    public function results(Request $request, string $token, QuizAttempt $attempt)
    {
        $link = SharedAccessLink::where('token', $token)->first();

        if (! $link) {
            return redirect()->route('shared.access', ['token' => $token])->with('error', __('messages.errors.link_exhausted'));
        }

        $this->ensureOwnGuestAttempt($attempt);

        // Correct answers are shown only once the exam is over.
        if (! $attempt->is_submitted) {
            return redirect()->route('shared.quiz.take', ['token' => $token, 'attempt' => $attempt->id]);
        }

        $answers = Answer::with(['question.options', 'question.category', 'selectedOption'])
            ->where('quiz_attempt_id', $attempt->id)
            ->get()
            ->map(fn ($a) => [
                'question_id' => $a->question_id,
                'question_text' => $a->question->question_text,
                'image_path' => $a->question->image_path,
                'category' => $a->question->category->name,
                'explanation' => $a->question->explanation,
                'is_correct' => $a->is_correct,
                'selected_option' => $a->selectedOption?->option_text,
                'selected_option_image' => $a->selectedOption?->image_path,
                'correct_option' => $a->question->options->firstWhere('is_correct', true)?->option_text,
                'correct_option_image' => $a->question->options->firstWhere('is_correct', true)?->image_path,
                'all_options' => $a->question->options->map(fn ($o) => [
                    'id' => $o->id,
                    'text' => $o->option_text,
                    'image_path' => $o->image_path,
                    'is_correct' => $o->is_correct,
                ]),
            ]);

        return Inertia::render('guest/results', [
            'token' => $token,
            'attempt' => [
                'id' => $attempt->id,
                'score' => $attempt->score,
                'correct_answers' => $attempt->correct_answers,
                'incorrect_answers' => $attempt->incorrect_answers,
                'total_questions' => $attempt->total_questions,
                'is_passed' => $attempt->isPassed(),
            ],
            'answers' => $answers,
        ]);
    }

    /**
     * A guest may only reach the attempt that was started in their own session.
     */
    private function ensureOwnGuestAttempt(QuizAttempt $attempt): void
    {
        abort_unless(
            $attempt->is_guest_attempt && hash_equals((string) $attempt->guest_session_id, Session::getId()),
            403,
            __('messages.errors.unauthorized_quiz'),
        );
    }

    private function processSubmission(QuizAttempt $attempt, array $answers): void
    {
        DB::transaction(function () use ($attempt, $answers) {
            foreach ($answers as $questionId => $optionId) {
                $questionId = (int) $questionId;
                $optionId = (int) $optionId;

                if (! $questionId || ! $optionId) {
                    continue;
                }

                if (! in_array($questionId, $attempt->question_ids ?? [])) {
                    continue;
                }

                $option = Option::where('id', $optionId)
                    ->where('question_id', $questionId)
                    ->first();

                if (! $option) {
                    continue;
                }

                Answer::updateOrCreate(
                    [
                        'quiz_attempt_id' => $attempt->id,
                        'question_id' => $questionId,
                    ],
                    [
                        'selected_option_id' => $optionId,
                        'is_correct' => $option->is_correct,
                    ]
                );
            }

            $correct = Answer::where('quiz_attempt_id', $attempt->id)
                ->where('is_correct', true)
                ->count();

            $total = $attempt->total_questions;
            $score = $total > 0 ? (int) round(($correct / $total) * 100) : 0;

            $attempt->update([
                'is_submitted' => true,
                'is_timed_out' => $attempt->isExpired(),
                'ended_at' => now(),
                'score' => $score,
                'correct_answers' => $correct,
                'incorrect_answers' => $total - $correct,
            ]);
        });
    }
}
