<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use App\Support\PaymentSlip;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('admin');
        Role::findOrCreate('student');
        $this->admin = tap(User::factory()->create())->assignRole('admin');
        $this->student = tap(User::factory()->create())->assignRole('student');
    }

    private function pending(): Payment
    {
        return Payment::create(['user_id' => $this->student->id, 'amount' => 2500, 'payment_method' => 'mtn_momo', 'status' => 'pending', 'access_duration_days' => 3, 'metadata' => ['plan_name' => 'Weekly']]);
    }

    public function test_a_confirmed_payment_tells_the_student_and_admin_once(): void
    {
        $payment = $this->pending();
        $payment->markCompleted('test');
        $payment->markCompleted('test');
        $payment->markFailed();

        $this->assertSame('payment_confirmed', $this->student->notifications()->sole()->data['kind']);
        $this->assertSame('admin_payment_confirmed', $this->admin->notifications()->sole()->data['kind']);
    }

    public function test_a_failed_payment_and_granted_access_are_announced(): void
    {
        $this->pending()->markFailed();
        $this->actingAs($this->admin)->post("/admin/users/{$this->student->id}/grant-access", ['days' => 5]);

        $this->assertEqualsCanonicalizing(
            ['payment_failed', 'access_granted'],
            $this->student->notifications()->get()->pluck('data.kind')->all(),
        );
    }

    public function test_people_only_see_and_read_their_own(): void
    {
        $this->pending()->markCompleted('test');
        $mine = $this->student->notifications()->sole();

        $this->actingAs($this->admin)->post("/notifications/{$mine->id}/read")->assertNotFound();
        $this->actingAs($this->student)->getJson('/notifications')->assertJsonPath('unread', 1)->assertJsonCount(1, 'items');
        $this->post("/notifications/{$mine->id}/read")->assertOk();
        $this->getJson('/notifications')->assertJsonPath('unread', 0);
    }

    public function test_scanning_a_slip_shows_whether_access_still_runs(): void
    {
        $payment = $this->pending();
        $payment->markCompleted('test');
        $url = '/verify/'.(new PaymentSlip($payment))->code();

        $this->get($url)->assertOk()->assertSee('Access is active')->assertSee('3 days left');
        $this->travel(4)->days();
        $this->get($url)->assertOk()->assertSee('Access is not active')->assertSee('Expired on')->assertSee('Payment confirmed');
    }
}
