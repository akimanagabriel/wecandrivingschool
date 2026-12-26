<?php

namespace Tests\Feature;

use App\Models\QuizAttempt;
use App\Models\SharedAccessLink;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class SharedQuizSecurityTest extends TestCase
{
    use RefreshDatabase;

    private function attempt(string $sessionId): QuizAttempt
    {
        return QuizAttempt::create([
            'user_id' => null,
            'total_questions' => 0,
            'duration_minutes' => 20,
            'started_at' => now(),
            'expires_at' => now()->addMinutes(20),
            'question_ids' => [],
            'is_guest_attempt' => true,
            'guest_session_id' => $sessionId,
        ]);
    }

    private function link(): SharedAccessLink
    {
        return SharedAccessLink::create(['token' => Str::random(32), 'name' => 'Test', 'max_uses' => 5]);
    }

    public function test_a_guest_cannot_open_or_submit_another_guests_attempt(): void
    {
        $this->withoutVite();
        $link = $this->link();
        $attempt = $this->attempt(Str::random(40));
        $base = "/shared/quiz/{$link->token}";

        $this->get("{$base}/take/{$attempt->id}")->assertForbidden();
        $this->get("{$base}/results/{$attempt->id}")->assertForbidden();
        $this->post("{$base}/submit/{$attempt->id}")->assertForbidden();
        $this->post("{$base}/save-answer/{$attempt->id}")->assertForbidden();
        $this->assertFalse((bool) $attempt->fresh()->is_submitted);
    }

    public function test_a_guest_can_open_their_own_results(): void
    {
        $this->withoutVite();
        $link = $this->link();
        $sessionId = Str::random(40);
        $attempt = $this->attempt($sessionId);
        $attempt->update(['is_submitted' => true, 'score' => 0]);

        $this->withCookie(config('session.cookie'), $sessionId)
            ->get("/shared/quiz/{$link->token}/results/{$attempt->id}")
            ->assertOk();
    }

    public function test_the_payment_test_route_is_gone(): void
    {
        $this->get('/pay')->assertNotFound();
    }
}
