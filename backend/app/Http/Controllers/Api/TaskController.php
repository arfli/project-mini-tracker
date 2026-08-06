<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function index(Request $request)
    {
        $query = Task::query();

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->integer('project_id'));
        }

        return $query->latest()->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(['Draft', 'In Progress', 'Done'])],
            'project_id' => ['required', 'exists:projects,id'],
            'bobot' => ['required', 'integer', 'min:1'],
        ]);

        $task = Task::create($data);
        // TaskObserver::created() recalculates the parent project automatically.

        return response()->json($task->fresh('project'), 201);
    }

    public function show(Task $task)
    {
        return $task->load('project');
    }

    public function update(Request $request, Task $task)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(['Draft', 'In Progress', 'Done'])],
            'project_id' => ['required', 'exists:projects,id'],
            'bobot' => ['required', 'integer', 'min:1'],
        ]);

        $task->update($data);
        // TaskObserver::updated() recalculates the parent project automatically.

        return $task->fresh('project');
    }

    public function destroy(Task $task)
    {
        $task->delete();
        // TaskObserver::deleted() recalculates the parent project automatically.

        return response()->json(null, 204);
    }
}
