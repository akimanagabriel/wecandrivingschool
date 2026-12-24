<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\PublicQuizAttempt;
use App\Models\PublicQuizLink;
use App\Models\Question;
use App\Models\QuizAttempt;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class QuizTimerTest extends TestCase
{
    use RefreshDatabase;

    private PublicQuizLink $link;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        $this->freezeSecond();

        $category = Category::create(['name' => 'Rules', 'slug' => 'rules']);
        for ($i = 1; $i <= 20; $i++) {
            Question::create(['category_id' => $category->id, 'question_text' => "Q{$i}", 'is_active' => true])
                ->options()->create(['option_text' => 'A', 'is_correct' => true]);
        }

        $this->link = PublicQuizLink::create(['token' => Str::random(32), 'is_active' => true, 'max_attempts_per_ip' => 2]);
    }

    private function start(): PublicQuizAttempt
    {
        $this->post("/public/quiz/{$this->link->token}/details", ['name' => 'Visitor'])->assertRedirect();

        return PublicQuizAttempt::firstOrFail();
    }

    private function take(PublicQuizAttempt $attempt)
    {
        return $this->get("/public/quiz/{$this->link->token}/take/{$attempt->id}");
    }

    public function test_refreshing_does_not_restart_the_countdown(): void
    {
        $attempt = $this->start();

        $this->travel(5)->minutes();

        $this->take($attempt)->assertInertia(fn (Assert $page) => $page->where('attempt.remainingSeconds', 900));
    }

    public function test_submitting_the_details_again_does_not_restart_the_quiz(): void
    {
        $attempt = $this->start();

        $this->travel(5)->minutes();
        $again = $this->start();

        $this->assertTrue($again->started_at->equalTo($attempt->started_at));
        $this->assertSame($attempt->question_ids, $again->question_ids);
    }

    public function test_an_expired_quiz_is_graded_from_the_saved_answers(): void
    {
        $attempt = $this->start();
        $question = Question::find($attempt->question_ids[0]);
        $attempt->update(['answers' => [$question->id => $question->options()->first()->id]]);

        $this->travel(21)->minutes();

        $this->take($attempt)->assertRedirect("/public/quiz/{$this->link->token}/results/{$attempt->id}");
        $this->assertTrue($attempt->refresh()->is_completed);
        $this->assertSame(1, $attempt->correct_answers);
    }

    public function test_answers_cannot_be_changed_after_time_is_up(): void
    {
        $attempt = $this->start();

        $this->travel(21)->minutes();

        $this->postJson("/public/quiz/{$this->link->token}/take/{$attempt->id}/save", [
            'question_id' => $attempt->question_ids[0],
            'option_id' => 1,
        ])->assertStatus(422);

        $this->post("/public/quiz/{$this->link->token}/take/{$attempt->id}/submit", [
            'answers' => [$attempt->question_ids[0] => Question::find($attempt->question_ids[0])->options()->first()->id],
        ])->assertRedirect();

        $this->assertSame(0, $attempt->refresh()->correct_answers);
    }

    public function test_signed_in_and_shared_quiz_attempts_keep_their_deadline(): void
    {
        $attempt = QuizAttempt::create([
            'total_questions' => 20,
            'started_at' => now(),
            'expires_at' => now()->addMinutes(20),
            'is_guest_attempt' => true,
        ]);

        $this->travel(5)->minutes();

        $this->assertSame(900, $attempt->fresh()->remainingSeconds());
    }
}
