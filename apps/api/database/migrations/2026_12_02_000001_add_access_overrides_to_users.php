<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->json('perm_grants')->nullable();
            $table->json('perm_denies')->nullable();
            $table->json('hidden_sections')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['perm_grants', 'perm_denies', 'hidden_sections']);
        });
    }
};
