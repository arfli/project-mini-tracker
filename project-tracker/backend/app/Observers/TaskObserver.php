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
        // If this task just moved away from "Done", any task that depends
        // on it can no longer validly stay "Done" either — downgrade those
        // dependents, which (via this same observer, recursively) cascades
        // further down the dependency chain and revalidates each one.
        if ($task->wasChanged('status') && $task->status !== 'Done') {
            foreach ($task->dependents()->where('status', 'Done')->get() as $dependent) {
                $dependent->status = 'In Progress';
                $dependent->save();
            }
        }

        $task->project?->recalculate();

        // If the task was moved to a different project, the old project's
        // numbers need refreshing too.
        $originalProjectId = $task->getOriginal('project_id');
        if ($originalProjectId && $originalProjectId !== $task->project_id) {
            \App\Models\Project::find($originalProjectId)?->recalculate();
        }
    }

    public function deleted(Task $task): void
    {
        $task->project?->recalculate();
    }
}
