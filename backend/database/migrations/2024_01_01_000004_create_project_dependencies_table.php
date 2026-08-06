<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_dependencies', function (Blueprint $table) {
            $table->id();
            // $table->foreignId('project_id') "depends on" foreignId('depends_on_project_id')
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('depends_on_project_id')->constrained('projects')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['project_id', 'depends_on_project_id'], 'project_dep_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_dependencies');
    }
};
