<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('brand_assets', function (Blueprint $table): void {
            $table->id();
            $table->string('version', 16);
            $table->unsignedInteger('width');
            $table->unsignedInteger('height');
            $table->float('ratio');
            $table->json('widths');
            $table->boolean('icon_custom')->default(false);
            $table->boolean('background_removed')->default(false);
            $table->boolean('tagline_cropped')->default(false);
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('brand_assets');
    }
};
