<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index()
    {
        return Project::with('tasks')->latest()->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        // Status & progress are always derived, never set directly by the user.
        $project = Project::create([
            'name' => $data['name'],
            'status' => 'Draft',
            'completion_progress' => 0,
        ]);

        return response()->json($project, 201);
    }

    public function show(Project $project)
    {
        return $project->load('tasks');
    }

    public function update(Request $request, Project $project)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        // Only the name is user-editable; status/progress stay derived.
        $project->update(['name' => $data['name']]);

        return $project->fresh('tasks');
    }

    public function destroy(Project $project)
    {
        $project->delete();

        return response()->json(null, 204);
    }
}
