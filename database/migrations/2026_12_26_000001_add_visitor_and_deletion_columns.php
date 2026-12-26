<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('public_quiz_attempts', function (Blueprint $table) {
            $table->string('visitor_id', 36)->nullable()->index();
        });

        // Lets an account with payments be closed without losing the records.
        Schema::table('users', function (Blueprint $table) {
            $table->softDeletes();
        });

        // Until now this flag did nothing and new sign-ups were saved as off.
        // It now blocks sign-in, so every existing account starts switched on.
        DB::table('users')->update(['is_active' => true]);
    }

    public function down(): void
    {
        Schema::table('public_quiz_attempts', function (Blueprint $table) {
            $table->dropIndex(['visitor_id']);
            $table->dropColumn('visitor_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropSoftDeletes();
        });
    }
};
