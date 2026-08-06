<?php

namespace App\Models;

use App\Concerns\HasDependencyGraph;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use HasFactory, HasDependencyGraph;

    protected $fillable = [
        'name',
        'status',
        'completion_progress',
        'start_date',
        'end_date',
    ];

    protected $casts = [
        'completion_progress' => 'float',
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
    ];
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    /** Projects that THIS project depends on. */
    public function dependencies(): BelongsToMany
    {
        return $this->belongsToMany(
            Project::class,
            'project_dependencies',
            'project_id',
            'depends_on_project_id'
        )->withTimestamps();
    }

    /** Projects that depend on THIS project. */
    public function dependents(): BelongsToMany
    {
        return $this->belongsToMany(
            Project::class,
            'project_dependencies',
            'depends_on_project_id',
            'project_id'
        )->withTimestamps();
    }

    /**
     * Recalculate completion_progress and status from related tasks, then
     * gate the status against unfinished project dependencies, persist,
     * and cascade the recalculation to any projects that depend on this
     * one (since their allowed status may now change too).
     */
    public function recalculate(bool $cascade = true): void
    {
        $tasks = $this->tasks()->get(['status', 'bobot']);

        if ($tasks->isEmpty()) {
            $this->completion_progress = 0;
            $derivedStatus = 'Draft';
        } else {
            $totalBobot = $tasks->sum('bobot');
            $doneBobot = $tasks->where('status', 'Done')->sum('bobot');

            $this->completion_progress = $totalBobot > 0
                ? round(($doneBobot / $totalBobot) * 100, 2)
                : 0;

            $allDraft = $tasks->every(fn ($t) => $t->status === 'Draft');
            $allDone = $tasks->every(fn ($t) => $t->status === 'Done');

            $derivedStatus = $allDone ? 'Done' : ($allDraft ? 'Draft' : 'In Progress');
        }

        // A project cannot be "In Progress" or "Done" while any of its
        // dependency projects are not yet "Done" — cap it to Draft instead.
        $blockedByDependency = $this->dependencies()->where('status', '!=', 'Done')->exists();

        $previousStatus = $this->status;
        $this->status = $blockedByDependency ? 'Draft' : $derivedStatus;
        $this->saveQuietly();

        if ($cascade && $this->status !== $previousStatus) {
            foreach ($this->dependents()->get() as $dependent) {
                $dependent->recalculate();
            }
        }
    }
}
