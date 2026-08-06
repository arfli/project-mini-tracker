<?php

use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

// Registered before the apiResource so "tree" isn't swallowed by {task}.
Route::get('tasks/tree', [TaskController::class, 'tree']);

Route::apiResource('projects', ProjectController::class);
Route::apiResource('tasks', TaskController::class);
