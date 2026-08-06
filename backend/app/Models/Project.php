<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'status',
        'completion_progress',
    ];

    protected $casts = [
        'completion_progress' => 'float',
    ];

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    /**
     * Recalculate completion_progress and status from related tasks,
     * then persist the result. Called from TaskObserver whenever a
     * task is created, updated, or deleted.
     */
    public function recalculate(): void
    {
        $tasks = $this->tasks()->get(['status', 'bobot']);

        if ($tasks->isEmpty()) {
            $this->completion_progress = 0;
            $this->status = 'Draft';
            $this->saveQuietly();
            return;
        }

        $totalBobot = $tasks->sum('bobot');
        $doneBobot = $tasks->where('status', 'Done')->sum('bobot');

        $this->completion_progress = $totalBobot > 0
            ? round(($doneBobot / $totalBobot) * 100, 2)
            : 0;

        $allDraft = $tasks->every(fn ($t) => $t->status === 'Draft');
        $allDone = $tasks->every(fn ($t) => $t->status === 'Done');

        if ($allDone) {
            $this->status = 'Done';
        } elseif ($allDraft) {
            $this->status = 'Draft';
        } else {
            // Mix of Draft/In Progress/Done, or any task explicitly In Progress
            $this->status = 'In Progress';
        }

        $this->saveQuietly();
    }
}
