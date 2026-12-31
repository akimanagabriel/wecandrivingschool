<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class PaymentsAdminTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Role::findOrCreate('admin');
        $this->admin = tap(User::factory()->create())->assignRole('admin');

        foreach ([['completed', 2500, '2026-03-01 10:00:00'], ['failed', 1000, '2026-03-05 10:00:00'], ['completed', 700, '2026-04-01 10:00:00']] as [$status, $amount, $at]) {
            $payment = Payment::create(['user_id' => User::factory()->create()->id, 'amount' => $amount, 'payment_method' => 'mtn_momo', 'status' => $status]);
            $payment->forceFill(['created_at' => $at])->save();
        }
    }

    public function test_filters_by_date_and_counts_each_status(): void
    {
        $this->actingAs($this->admin)->get('/admin/payments?status=completed&from=2026-03-01&to=2026-03-31')
            ->assertInertia(fn (Assert $page) => $page
                ->has('payments.data', 1)
                ->where('statusCounts.completed', 1)
                ->where('statusCounts.failed', 1)
                ->where('filteredRevenue', 2500));
    }

    public function test_free_access_is_kept_out_of_completed(): void
    {
        Payment::create(['user_id' => User::factory()->create()->id, 'amount' => 0, 'payment_method' => 'cash', 'status' => 'completed', 'metadata' => ['source' => 'admin_grant', 'granted_by' => $this->admin->id]]);

        $this->actingAs($this->admin)->get('/admin/payments?status=completed')
            ->assertInertia(fn (Assert $page) => $page
                ->has('payments.data', 2)
                ->where('statusCounts.completed', 2)
                ->where('statusCounts.free', 1));

        $this->get('/admin/payments?status=free')
            ->assertInertia(fn (Assert $page) => $page->has('payments.data', 1)->where('payments.data.0.is_free', true));

        $this->get('/admin/payments/report?status=free')->assertOk()->assertHeader('content-type', 'application/pdf');
    }

    public function test_the_report_is_a_pdf_in_the_site_font(): void
    {
        $response = $this->actingAs($this->admin)->get('/admin/payments/report?from=2026-03-01')
            ->assertOk()->assertHeader('content-type', 'application/pdf');

        $this->assertStringContainsString('Outfit', $response->getContent());
    }
}
