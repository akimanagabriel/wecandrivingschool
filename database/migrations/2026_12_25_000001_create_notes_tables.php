<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Premium notes. Only adds new tables: quiz payments and users are not touched.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('note_settings', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('free_pages')->default(4);
            $table->string('currency', 3)->default('RWF');
            $table->boolean('premium_enabled')->default(true);
            $table->boolean('purchases_enabled')->default(true);
            $table->boolean('preview_enabled')->default(true);
            $table->timestamps();
        });

        Schema::create('notes', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('category', 100)->nullable()->index();
            $table->string('cover_path')->nullable();
            $table->string('pdf_path');
            $table->string('pages_dir');
            $table->unsignedInteger('total_pages');
            $table->unsignedInteger('price')->default(0);
            $table->string('status', 20)->default('draft')->index();
            $table->boolean('is_featured')->default(false);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // Kept apart from `payments`, so buying a note can never open quiz access.
        Schema::create('note_purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('note_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('amount');
            $table->string('currency', 3)->default('RWF');
            $table->string('payment_method', 30);
            $table->string('status', 20)->default('pending')->index();
            $table->string('reference')->unique();
            $table->string('transaction_id')->nullable()->unique();
            $table->json('metadata')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->foreignId('revoked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['user_id', 'note_id', 'status']);
        });

        Schema::create('note_access_grants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('scope', 10); // all | note
            $table->foreignId('note_id')->nullable()->constrained()->cascadeOnDelete();
            $table->timestamp('expires_at')->nullable();
            $table->string('reason', 500)->nullable();
            $table->foreignId('granted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('revoked_at')->nullable();
            $table->foreignId('revoked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['user_id', 'revoked_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('note_access_grants');
        Schema::dropIfExists('note_purchases');
        Schema::dropIfExists('notes');
        Schema::dropIfExists('note_settings');
    }
};
