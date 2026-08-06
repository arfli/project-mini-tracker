# Project Tracker — Laravel API

## Setup

1. Create a fresh Laravel app (Laravel 10 or 11):
   ```bash
   composer create-project laravel/laravel project-tracker-backend
   cd project-tracker-backend
   ```

2. Copy the files from this folder into it, keeping the same paths:
   - `app/Models/Project.php`
   - `app/Models/Task.php`
   - `app/Observers/TaskObserver.php`
   - `app/Http/Controllers/Api/ProjectController.php`
   - `app/Http/Controllers/Api/TaskController.php`
   - `app/Providers/AppServiceProvider.php` (merge the `boot()` method into your existing one if it already has content)
   - `database/migrations/2024_01_01_000001_create_projects_table.php`
   - `database/migrations/2024_01_01_000002_create_tasks_table.php`
   - `routes/api.php` (merge if it already has content)

3. Set up your `.env` database connection (SQLite is fastest for local dev):
   ```
   DB_CONNECTION=sqlite
   ```
   ```bash
   touch database/database.sqlite
   ```

4. Enable CORS for the React dev server. In `bootstrap/app.php` (Laravel 11) add:
   ```php
   ->withMiddleware(function (Middleware $middleware) {
       $middleware->api(prepend: [
           \Illuminate\Http\Middleware\HandleCors::class,
       ]);
   })
   ```
   and publish/edit `config/cors.php` so `paths` includes `'api/*'` and
   `allowed_origins` includes `'http://localhost:5173'` (the Vite dev server).

5. Migrate and run:
   ```bash
   php artisan migrate
   php artisan serve
   ```
   The API will be available at `http://127.0.0.1:8000/api`.

## Endpoints

| Method | URL                    | Description                          |
|--------|------------------------|---------------------------------------|
| GET    | /api/projects          | List all projects (with tasks)        |
| POST   | /api/projects          | Create a project (`name`)             |
| GET    | /api/projects/{id}     | Get one project (with tasks)          |
| PUT    | /api/projects/{id}     | Update a project's `name`             |
| DELETE | /api/projects/{id}     | Delete a project (cascades to tasks)  |
| GET    | /api/tasks?project_id= | List tasks, optionally by project     |
| POST   | /api/tasks             | Create a task                         |
| GET    | /api/tasks/{id}        | Get one task                          |
| PUT    | /api/tasks/{id}        | Update a task                         |
| DELETE | /api/tasks/{id}        | Delete a task                         |

## Business rules implemented

- **Project status and completion_progress are never set directly by the
  client.** They're recalculated server-side in `Project::recalculate()`,
  triggered by `TaskObserver` every time a task is created, updated, or
  deleted.
- **Progress formula:** `(sum of bobot for Done tasks / sum of bobot for all tasks) × 100`,
  rounded to 2 decimals — e.g. task weights 2 (Done) + 1 (not done) → 66.67%.
- **Status derivation:**
  - No tasks, or all tasks `Draft` → project is `Draft`
  - All tasks `Done` → project is `Done`
  - Anything else (mixed statuses, or any task `In Progress`) → project is `In Progress`
