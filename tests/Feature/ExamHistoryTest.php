<?php

namespace Tests\Feature;

use App\Models\QuizAttempt;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ExamHistoryTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        $this->freezeSecond();
        $this->seed(RolesAndPermissionsSeeder::class);
        $this->student = User::factory()->create();
        $this->student->assignRole('student');
    }

    private function exam(array $attributes = []): QuizAttempt
    {
        return QuizAttempt::create($attributes + [
            'user_id' => $this->student->id,
            'total_questions' => 20,
            'question_ids' => [],
            'started_at' => now(),
            'expires_at' => now()->addMinutes(20),
        ]);
    }

    private function dashboard()
    {
        return $this->actingAs($this->student)->get(route('student.dashboard'))->assertOk();
    }

    public function test_an_exam_left_to_run_out_appears_in_history(): void
    {
        $exam = $this->exam();

        $this->dashboard()->assertInertia(fn (Assert $page) => $page->has('recentAttempts', 0));

        $this->travel(1)->hours();

        $this->dashboard()->assertInertia(fn (Assert $page) => $page->has('recentAttempts', 1)->where('totalAttempts', 1));
        $this->assertTrue($exam->fresh()->is_timed_out);
        $this->assertTrue($exam->fresh()->ended_at->equalTo($exam->expires_at));
    }

    public function test_totals_cover_every_exam_not_only_the_last_ten(): void
    {
        for ($i = 0; $i < 12; $i++) {
            $this->exam(['is_submitted' => true, 'score' => $i === 0 ? 95 : 10, 'created_at' => now()]);
            $this->travel(1)->seconds();
        }

        $this->dashboard()->assertInertia(fn (Assert $page) => $page
            ->has('recentAttempts', 10)
            ->where('totalAttempts', 12)
            ->where('bestScore', 95));
    }
}
