<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('trials', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('contact_lead_id')->nullable()->constrained('contact_leads')->nullOnDelete();
            $table->string('name', 120);
            $table->string('email', 255)->index();
            $table->string('phone', 40)->nullable();
            $table->string('company', 160);
            $table->string('market', 2)->index();
            $table->string('locale', 2);
            // pending_verification, verified, provisioning, active, expired, suspended, converted, failed, cancelled, deleted
            $table->string('status', 24)->default('pending_verification')->index();
            $table->string('verify_token_hash', 64)->nullable()->index();
            $table->text('pay_token')->nullable();
            $table->string('pay_token_hash', 64)->nullable()->index();
            $table->timestampTz('verified_at')->nullable();
            $table->string('site_name', 190)->nullable()->unique();
            $table->string('site_url', 255)->nullable();
            $table->timestampTz('trial_starts_at')->nullable();
            $table->timestampTz('trial_ends_at')->nullable()->index();
            $table->timestampTz('suspended_at')->nullable();
            $table->timestampTz('paid_at')->nullable();
            $table->string('payment_ref', 120)->nullable()->unique();
            $table->unsignedSmallInteger('reminder_stage')->default(0);
            $table->unsignedSmallInteger('provision_attempts')->default(0);
            $table->text('last_error')->nullable();
            $table->timestampTz('consent_at')->nullable();
            $table->timestampsTz();
            $table->index(['market', 'status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('trials');
    }
};
