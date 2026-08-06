<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            // Status is derived from tasks, but stored for fast reads.
            $table->enum('status', ['Draft', 'In Progress', 'Done'])->default('Draft');
            $table->decimal('completion_progress', 5, 2)->default(0); // e.g. 66.60
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
