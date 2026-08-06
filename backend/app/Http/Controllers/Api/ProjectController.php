<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\CircularDependencyException;
use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index()
    {
        return Project::with(['tasks', 'dependencies:id,name,status'])->latest()->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'dependencies' => ['nullable', 'array'],
            'dependencies.*' => ['integer', 'exists:projects,id'],
        ]);

        $conflict = $this->findScheduleConflict($data['start_date'], $data['end_date']);
        if ($conflict) {
            return response()->json([
                'message' => "Jadwal bentrok dengan project \"{$conflict->name}\" ({$conflict->start_date} – {$conflict->end_date}).",
                'conflicting_project' => $conflict,
            ], 422);
        }

        $dependencyIds = $data['dependencies'] ?? [];

        // Status & progress are always derived, never set directly by the user.
        $project = Project::create([
            'name' => $data['name'],
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
            'status' => 'Draft',
            'completion_progress' => 0,
        ]);

        try {
            if (! empty($dependencyIds)) {
                $project->assertNoCycles($dependencyIds);
            }
            $project->dependencies()->sync($dependencyIds);
        } catch (CircularDependencyException $e) {
            $project->delete();
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $project->recalculate();

        return response()->json($project->fresh(['tasks', 'dependencies']), 201);
    }

    public function show(Project $project)
    {
        return $project->load(['tasks', 'dependencies', 'dependents']);
    }

    public function update(Request $request, Project $project)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'dependencies' => ['nullable', 'array'],
            'dependencies.*' => ['integer', 'exists:projects,id'],
        ]);

        $conflict = $this->findScheduleConflict($data['start_date'], $data['end_date'], excludeId: $project->id);
        if ($conflict) {
            return response()->json([
                'message' => "Jadwal bentrok dengan project \"{$conflict->name}\" ({$conflict->start_date} – {$conflict->end_date}).",
                'conflicting_project' => $conflict,
            ], 422);
        }

        $dependencyIds = $data['dependencies'] ?? null;

        if ($dependencyIds !== null) {
            try {
                $project->assertNoCycles($dependencyIds);
            } catch (CircularDependencyException $e) {
                return response()->json(['message' => $e->getMessage()], 422);
            }
        }

        // Only name/schedule are user-editable; status/progress stay derived.
        $project->update([
            'name' => $data['name'],
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
        ]);

        if ($dependencyIds !== null) {
            $project->dependencies()->sync($dependencyIds);
        }

        // Recalculate this project (dependency set may have changed) and
        // cascade to anything that depends on it.
        $project->recalculate();

        return $project->fresh(['tasks', 'dependencies']);
    }

    public function destroy(Project $project)
    {
        $project->delete();

        return response()->json(null, 204);
    }

    /**
     * No two projects may have overlapping [start_date, end_date] ranges.
     * Returns the first conflicting project, or null if the range is free.
     */
    protected function findScheduleConflict(string $start, string $end, ?int $excludeId = null): ?Project
    {
        return Project::when($excludeId, fn ($q) => $q->where('id', '!=', $excludeId))
            ->where('start_date', '<=', $end)
            ->where('end_date', '>=', $start)
            ->first();
    }
}
