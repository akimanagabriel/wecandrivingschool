<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PaymentLoginNoticeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_visitors_sent_from_payment_are_told_to_log_in_and_return_there(): void
    {
        $this->get('/student/payment?plan=1&token=abc')->assertRedirect(route('login'));

        foreach (['login', 'register'] as $page) {
            $this->get(route($page))
                ->assertInertia(fn (Assert $view) => $view->where('paymentNotice', true));
        }

        $user = User::factory()->create();

        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect(url('/student/payment?plan=1&token=abc'));
    }

    public function test_a_normal_visit_to_login_shows_no_notice(): void
    {
        $this->get(route('login'))
            ->assertInertia(fn (Assert $view) => $view->where('paymentNotice', false));
    }
}
