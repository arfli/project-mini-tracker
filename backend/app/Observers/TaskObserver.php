<?php

namespace App\Observers;

use App\Models\Task;

class TaskObserver
{
    public function created(Task $task): void
    {
        $task->project?->recalculate();
    }

    public function updated(Task $task): void
    {
        $task->project?->recalculate();
    }

    public function deleted(Task $task): void
    {
        $task->project?->recalculate();
    }
}
