<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\PricingPlan;
use App\Models\User;
use App\Services\ItecPayment;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ItecPaymentTest extends TestCase
{
    use RefreshDatabase;

    private function student(): User
    {
        Role::findOrCreate('student');

        return User::factory()->create()->assignRole('student');
    }

    private function start(User $student): Payment
    {
        $plan = PricingPlan::create(['name' => 'Week', 'amount' => 1000, 'currency' => 'RWF', 'duration_days' => 7, 'duration_label' => '7 days', 'is_active' => true]);

        $this->actingAs($student)->post('/student/payment/momo', [
            'phone' => '0781234567', 'payment_method' => 'mtn_momo', 'plan_id' => $plan->id,
        ]);

        return Payment::latest('id')->firstOrFail();
    }

    private function accepted(): void
    {
        Http::fake(['*' => Http::response(['status' => 200, 'data' => ['status' => 'PENDING', 'amount' => 970]])]);
    }

    private function itecCalls(Payment $payment, string $status)
    {
        return $this->postJson('/webhooks/itec/payment?token='.ItecPayment::callbackToken($payment->transaction_id), [
            'amount' => 970, 'transID' => $payment->transaction_id, 'status' => $status,
        ]);
    }

    public function test_the_request_follows_the_itec_guide(): void
    {
        config(['app.url' => 'https://school.test', 'services.itec.api_url' => 'https://pay.itecpay.rw', 'services.itec.api_key' => 'k']);
        $this->accepted();

        $payment = $this->start($this->student());

        Http::assertSent(fn ($request) => $request->url() === 'https://pay.itecpay.rw/api3/pay'
            && $request->isJson()
            && $request['key'] === 'k'
            && $request['amount'] === 1000
            && $request['req_ref'] === $payment->transaction_id
            && str_starts_with($request['callback_url'], 'https://school.test/webhooks/itec/payment?token='));
    }

    public function test_no_access_until_itec_confirms_the_money(): void
    {
        $this->accepted();
        $student = $this->student();
        $payment = $this->start($student);

        $this->assertSame('pending', $payment->status);
        $this->assertFalse($student->fresh()->hasActiveAccess());
        $this->actingAs($student)->get("/student/payment/success/{$payment->id}")->assertOk();

        $this->itecCalls($payment, 'SUCCESSFUL')->assertOk();
        $expires = $payment->refresh()->access_expires_at;

        $this->assertSame('completed', $payment->status);
        $this->assertTrue($student->fresh()->hasActiveAccess());

        // A repeated callback does not extend the access.
        $this->travel(1)->days();
        $this->itecCalls($payment, 'SUCCESSFUL')->assertOk();
        $this->assertEquals($expires, $payment->refresh()->access_expires_at);
    }

    public function test_a_failed_or_refunded_payment_gives_nothing(): void
    {
        $this->accepted();
        $payment = $this->start($this->student());

        $this->itecCalls($payment, 'FAILED')->assertOk();
        $this->assertSame('failed', $payment->refresh()->status);

        $payment->update(['status' => 'refunded']);
        $this->itecCalls($payment, 'SUCCESSFUL')->assertOk();
        $this->assertSame('refunded', $payment->refresh()->status);
    }

    public function test_a_refused_request_is_recorded_as_failed(): void
    {
        Http::fake(['*' => Http::response(['status' => 400, 'data' => ['message' => 'Payment request failed']], 400)]);

        $this->assertSame('failed', $this->start($this->student())->status);
    }

    public function test_the_status_check_confirms_a_payment_when_no_callback_arrives(): void
    {
        config(['services.itec.api_url' => 'https://pay.itecpay.rw', 'services.itec.api_key' => 'k']);
        $reply = ['status' => 200, 'data' => ['status' => 'PENDING']];
        Http::fake(function ($request) use (&$reply) {
            return Http::response($reply);
        });
        $student = $this->student();
        $payment = $this->start($student);
        $page = "/student/payment/success/{$payment->id}";

        $this->actingAs($student)->get($page)->assertOk();
        Http::assertSent(fn ($request) => $request->url() === 'https://pay.itecpay.rw/api/verify'
            && $request['action'] === 'status_check'
            && $request['req_ref'] === $payment->transaction_id);

        // An unclear reply, or one about another payment, unlocks nothing.
        foreach ([['status' => 200], ['status' => 200, 'data' => ['status' => 'SUCCESSFUL', 'transaction_id' => 'other']]] as $reply) {
            $this->travel(11)->seconds();
            $this->actingAs($student)->get($page)->assertOk();
            $this->assertSame('pending', $payment->refresh()->status);
        }

        $reply = ['status' => 200, 'data' => ['status' => 'SUCCESSFUL', 'transaction_id' => $payment->transaction_id]];
        $this->travel(11)->seconds();
        $this->actingAs($student)->get($page)->assertOk();

        $this->assertSame('completed', $payment->refresh()->status);
        $this->assertTrue($student->fresh()->hasActiveAccess());
    }

    public function test_a_declined_payment_fails_and_is_never_unlocked(): void
    {
        $reply = [['status' => 200, 'data' => ['status' => 'PENDING']], 200];
        Http::fake(function () use (&$reply) {
            return Http::response(...$reply);
        });
        $student = $this->student();
        $payment = $this->start($student);
        $page = "/student/payment/success/{$payment->id}";
        $reply = [['status' => 400, 'data' => ['message' => 'No transaction found']], 400];

        // Straight after the request it may only be that ITEC is not ready.
        $this->actingAs($student)->get($page)->assertOk();
        $this->assertSame('pending', $payment->refresh()->status);

        $this->travel(6)->minutes();
        $this->actingAs($student)->get($page)->assertOk();
        $this->assertSame('failed', $payment->refresh()->status);
        $this->assertFalse($student->fresh()->hasActiveAccess());

        // A real success reported afterwards is still honoured.
        $reply = [['status' => 200, 'data' => ['status' => 'SUCCESSFUL']], 200];
        $this->itecCalls($payment, 'SUCCESSFUL')->assertOk();
        $this->assertSame('completed', $payment->refresh()->status);
    }
}
