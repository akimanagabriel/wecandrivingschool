<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SubscriptionCountdownTest extends TestCase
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

    private function pay(string $status, int $days): void
    {
        (new Payment)->forceFill([
            'user_id' => $this->student->id,
            'amount' => 1000,
            'currency' => 'RWF',
            'payment_method' => 'cash',
            'status' => $status,
            'access_duration_days' => $days,
            'access_expires_at' => now()->addDays($days),
        ])->save();
    }

    private function dashboard()
    {
        return $this->actingAs($this->student)->get(route('student.dashboard'))->assertOk();
    }

    public function test_it_counts_down_to_the_latest_completed_payment(): void
    {
        $this->pay('completed', 3);
        $this->pay('completed', 7);
        $this->pay('pending', 30);

        $this->dashboard()->assertInertia(fn (Assert $page) => $page
            ->where('subscription.secondsLeft', 7 * 86400)
            ->where('subscription.totalDays', 7));
    }

    public function test_there_is_no_countdown_without_an_active_subscription(): void
    {
        $this->pay('completed', -1);

        $this->dashboard()->assertInertia(fn (Assert $page) => $page->where('subscription', null));
    }
}
