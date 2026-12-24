<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Question;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminGrantAccessTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        $this->freezeSecond();
        $this->seed(RolesAndPermissionsSeeder::class);
        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');
        $this->student = User::factory()->create();
        $this->student->assignRole('student');
    }

    private function grant(int $days, ?User $by = null)
    {
        return $this->actingAs($by ?? $this->admin)
            ->post(route('admin.users.grant-access', $this->student), ['days' => $days]);
    }

    public function test_a_granted_student_can_start_an_exam(): void
    {
        $category = Category::create(['name' => 'Rules', 'slug' => 'rules']);
        for ($i = 0; $i < 20; $i++) {
            Question::create(['category_id' => $category->id, 'question_text' => "Q{$i}", 'is_active' => true]);
        }

        $this->grant(3)->assertRedirect()->assertSessionHasNoErrors();

        $this->actingAs($this->student)->post(route('quiz.start'))->assertRedirectContains('/quiz/');
        $this->assertTrue($this->student->fresh()->has_paid_access);
    }

    public function test_more_days_are_added_to_the_time_left(): void
    {
        $this->grant(3);
        $this->grant(2);

        $latest = $this->student->payments()->max('access_expires_at');
        $this->assertSame(now()->addDays(5)->toDateTimeString(), $latest);
        $this->assertEquals(0, $this->student->payments()->sum('amount'));
    }

    public function test_access_can_be_removed(): void
    {
        $this->grant(3);

        $this->actingAs($this->admin)->post(route('admin.users.revoke-access', $this->student));

        $this->assertFalse($this->student->fresh()->hasActiveAccess());
        $this->actingAs($this->student)->post(route('quiz.start'))->assertRedirect('/student/payment');
    }

    public function test_only_admins_can_grant_and_days_are_validated(): void
    {
        $this->grant(3, $this->student)->assertForbidden();
        $this->grant(0)->assertSessionHasErrors('days');
        $this->assertSame(0, $this->student->payments()->count());
    }
}
