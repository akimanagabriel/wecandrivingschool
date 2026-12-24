<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $adminPassword = config('wecan.seed_admin_password') ?: Str::password(16);

        $admin = User::firstOrCreate(
            ['email' => 'admin@site.com'],
            [
                'name' => 'Admin WeCanDriving',
                'password' => Hash::make($adminPassword),
                'is_active' => true,
                'has_paid_access' => true,
            ]
        );
        $admin->assignRole('admin');

        if ($admin->wasRecentlyCreated && ! config('wecan.seed_admin_password')) {
            $this->command?->warn("Admin password for {$admin->email}: {$adminPassword}");
        }

        // Demo students are for development only.
        if (! app()->environment('local', 'testing')) {
            return;
        }

        $studentPassword = config('wecan.seed_student_password') ?: Str::password(16);

        $students = [
            ['name' => 'Alice Uwimana',  'email' => 'alice@example.com'],
            ['name' => 'Bob Habimana',   'email' => 'bob@example.com'],
            ['name' => 'Claire Mukasa',  'email' => 'claire@example.com'],
        ];

        foreach ($students as $s) {
            $user = User::firstOrCreate(
                ['email' => $s['email']],
                [
                    'name' => $s['name'],
                    'password' => Hash::make($studentPassword),
                    'is_active' => true,
                    'has_paid_access' => true,
                ]
            );
            $user->assignRole('student');

            if ($user->wasRecentlyCreated && ! config('wecan.seed_student_password')) {
                $this->command?->warn("Demo student password for {$user->email}: {$studentPassword}");
            }
        }
    }
}
