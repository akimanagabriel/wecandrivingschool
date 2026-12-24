<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_loads_and_groups_revenue_by_month(): void
    {
        $this->withoutVite();
        $this->seed(RolesAndPermissionsSeeder::class);
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        foreach ([1000, 2000] as $amount) {
            (new Payment)->forceFill([
                'user_id' => $admin->id,
                'amount' => $amount,
                'currency' => 'RWF',
                'payment_method' => 'cash',
                'status' => 'completed',
                'paid_at' => now(),
            ])->save();
        }

        $this->actingAs($admin)
            ->get(route('admin.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('monthlyRevenue', 1)
                ->where('monthlyRevenue.0.total', 3000));
    }
}
