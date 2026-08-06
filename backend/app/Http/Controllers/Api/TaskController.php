<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\CircularDependencyException;
use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    /**
     * Flat list, optionally scoped to a project. Use GET /tasks/tree for
     * the hierarchical, filter-aware view (see point 3 of the spec).
     */
    public function index(Request $request)
    {
        $query = Task::with(['dependencies:id,name,status']);

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->integer('project_id'));
        }

        return $query->latest()->get();
    }

    /**
     * Hierarchical filtering: returns the parent/child task tree for a
     * project, filtered by status and/or a name search, but kept
     * consistent so that a matching subtask always keeps its parent
     * chain visible even if the parent itself doesn't match.
     */
    public function tree(Request $request)
    {
        $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'status' => ['nullable', Rule::in(['Draft', 'In Progress', 'Done'])],
            'q' => ['nullable', 'string'],
        ]);

        $allTasks = Task::where('project_id', $request->integer('project_id'))
            ->with('dependencies:id,name,status')
            ->get();

        $byParent = $allTasks->groupBy(fn ($t) => $t->parent_id ?? 0);
        $status = $request->input('status');
        $q = $request->input('q') ? mb_strtolower($request->input('q')) : null;

        $matchesSelf = function (Task $task) use ($status, $q) {
            $statusOk = ! $status || $task->status === $status;
            $queryOk = ! $q || str_contains(mb_strtolower($task->name), $q);
            return $statusOk && $queryOk;
        };

        // Builds a node's full, unfiltered subtree (used once a node is
        // known to match, so all of its descendants are shown as-is).
        $buildFullSubtree = function (Task $task) use (&$buildFullSubtree, $byParent) {
            $children = $byParent->get($task->id, collect())
                ->map(fn ($child) => $buildFullSubtree($child))
                ->values();
            $task->setRelation('children', $children);
            return $task;
        };

        // Recursively filter a subtree. Returns null if nothing in this
        // branch matches. If the node itself matches, its full subtree is
        // kept as-is; otherwise only the branches that contain a match
        // survive, so a matching subtask keeps its parent chain visible
        // even when the parent itself doesn't match.
        $filterBranch = function (Task $task) use (&$filterBranch, $byParent, $matchesSelf, $buildFullSubtree) {
            $children = $byParent->get($task->id, collect());
            $filteredChildren = $children
                ->map(fn ($child) => $filterBranch($child))
                ->filter()
                ->values();

            if ($matchesSelf($task)) {
                return $buildFullSubtree($task);
            }

            if ($filteredChildren->isNotEmpty()) {
                $task->setRelation('children', $filteredChildren);
                return $task;
            }

            return null;
        };

        $roots = $byParent->get(0, collect());
        $result = $roots->map(fn ($root) => $filterBranch($root))->filter()->values();

        return response()->json($result);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(['Draft', 'In Progress', 'Done'])],
            'project_id' => ['required', 'exists:projects,id'],
            'bobot' => ['required', 'integer', 'min:1'],
            'parent_id' => ['nullable', 'exists:tasks,id'],
            'dependencies' => ['nullable', 'array'],
            'dependencies.*' => ['integer', 'exists:tasks,id'],
        ]);

        $dependencyIds = $data['dependencies'] ?? [];

        if ($data['status'] === 'Done' && ! empty($dependencyIds)) {
            $incomplete = Task::whereIn('id', $dependencyIds)->where('status', '!=', 'Done')->pluck('name');
            if ($incomplete->isNotEmpty()) {
                return response()->json([
                    'message' => 'Task tidak dapat berstatus Done: dependency berikut belum Done — ' . $incomplete->implode(', '),
                ], 422);
            }
        }

        $task = Task::create(collect($data)->except('dependencies')->toArray());

        try {
            if (! empty($dependencyIds)) {
                $task->assertNoCycles($dependencyIds);
            }
            $task->dependencies()->sync($dependencyIds);
        } catch (CircularDependencyException $e) {
            $task->delete();
            return response()->json(['message' => $e->getMessage()], 422);
        }

        // TaskObserver::created() recalculates the parent project automatically.

        return response()->json($task->fresh(['project', 'dependencies']), 201);
    }

    public function show(Task $task)
    {
        return $task->load(['project', 'dependencies', 'dependents', 'children']);
    }

    public function update(Request $request, Task $task)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(['Draft', 'In Progress', 'Done'])],
            'project_id' => ['required', 'exists:projects,id'],
            'bobot' => ['required', 'integer', 'min:1'],
            'parent_id' => ['nullable', 'exists:tasks,id'],
            'dependencies' => ['nullable', 'array'],
            'dependencies.*' => ['integer', 'exists:tasks,id'],
        ]);

        if (isset($data['parent_id']) && (int) $data['parent_id'] === $task->id) {
            return response()->json(['message' => 'Task tidak bisa menjadi parent dari dirinya sendiri.'], 422);
        }

        $dependencyIds = $data['dependencies'] ?? $task->dependencies()->pluck('tasks.id')->toArray();

        if ($data['status'] === 'Done' && ! empty($dependencyIds)) {
            $incomplete = Task::whereIn('id', $dependencyIds)->where('status', '!=', 'Done')->pluck('name');
            if ($incomplete->isNotEmpty()) {
                return response()->json([
                    'message' => 'Task tidak dapat berstatus Done: dependency berikut belum Done — ' . $incomplete->implode(', '),
                ], 422);
            }
        }

        try {
            if (array_key_exists('dependencies', $data)) {
                $task->assertNoCycles($dependencyIds);
            }
        } catch (CircularDependencyException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $task->update(collect($data)->except('dependencies')->toArray());

        if (array_key_exists('dependencies', $data)) {
            $task->dependencies()->sync($dependencyIds);
        }

        // TaskObserver::updated() recalculates the parent project and
        // cascades re-validation to any tasks that depend on this one.

        return $task->fresh(['project', 'dependencies']);
    }

    public function destroy(Task $task)
    {
        $task->delete();
        // TaskObserver::deleted() recalculates the parent project automatically.

        return response()->json(null, 204);
    }
}
