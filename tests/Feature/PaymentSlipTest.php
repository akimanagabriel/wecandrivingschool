<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use App\Support\PaymentSlip;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class PaymentSlipTest extends TestCase
{
    use RefreshDatabase;

    private function student(): User
    {
        Role::findOrCreate('student');

        return tap(User::factory()->create(['name' => 'Alice Uwimana']))->assignRole('student');
    }

    private function payment(User $user, array $attributes = []): Payment
    {
        return Payment::create($attributes + [
            'user_id' => $user->id, 'amount' => 2500, 'currency' => 'RWF', 'payment_method' => 'mtn_momo',
            'status' => 'completed', 'transaction_id' => 'abc-'.uniqid(), 'paid_at' => now(),
            'metadata' => ['phone' => '0780000000', 'plan_name' => 'Weekly'],
        ]);
    }

    public function test_the_payer_downloads_a_pdf_and_nobody_else_can(): void
    {
        $payer = $this->student();
        $url = PaymentSlip::downloadUrl($this->payment($payer));

        $response = $this->actingAs($payer)->get($url)->assertOk()->assertHeader('content-type', 'application/pdf');
        $this->assertStringStartsWith('%PDF', $response->getContent());

        $this->actingAs($this->student())->get($url)->assertNotFound();
    }

    public function test_only_real_completed_payments_have_a_slip(): void
    {
        $user = $this->student();

        foreach ([['status' => 'pending'], ['status' => 'failed'], ['amount' => 0], ['metadata' => ['source' => 'admin_grant']]] as $case) {
            $payment = $this->payment($user, $case);
            $this->assertNull(PaymentSlip::downloadUrl($payment));
            $this->actingAs($user)->get("/student/slips/q/{$payment->id}")->assertNotFound();
        }
    }

    public function test_scanning_shows_the_truth_about_a_slip(): void
    {
        $payment = $this->payment($this->student());
        $code = (new PaymentSlip($payment))->code();

        $this->get("/verify/{$code}")->assertOk()
            ->assertSee('Payment confirmed')->assertSee('ALICE UWIMANA')->assertSee('RWF 2,500')
            ->assertDontSee('0780000000');

        $payment->update(['status' => 'refunded']);
        $this->get("/verify/{$code}")->assertSee('Payment refunded');

        $forged = substr($code, 0, -1).($code[-1] === 'a' ? 'b' : 'a');
        $this->get("/verify/{$forged}")->assertNotFound()->assertSee('Not a genuine slip')->assertDontSee('ALICE');
    }
}
