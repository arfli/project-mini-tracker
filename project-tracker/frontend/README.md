# Project Tracker — React Frontend

Single-page app built with React + Vite + Tailwind. Talks to the Laravel API
via `fetch` (AJAX) — no full page reloads for create/read/update/delete.

## Setup

```bash
npm install
npm run dev
```

Runs at `http://localhost:5173`. Make sure the Laravel backend is running at
`http://127.0.0.1:8000` (see `../backend/README.md`) and has CORS enabled for
this origin.

If your backend runs somewhere else, change `BASE_URL` in `src/api.js`.

## Structure

- `src/api.js` — fetch wrapper for all `/projects` and `/tasks` endpoints.
- `src/components/Sidebar.jsx` — left sidebar: Add Project / Add Task
  buttons, and the Project → Task tree. Clicking a project or task opens it
  in the sliding panel for editing; hovering a project reveals a `+` to add
  a task directly under it.
- `src/components/SlidingPanel.jsx` — the left-sliding panel used for both
  Add and Edit, for both projects and tasks. Contains the form, Simpan
  (Save) and Hapus (Delete) buttons.
- `src/App.jsx` — holds the `projects` state (each with nested `tasks`),
  and re-fetches from the API after every mutation so the sidebar's status
  dots and progress percentages always reflect the server-side calculation
  — this is the "realtime data manipulation" behavior: state updates and
  re-renders immediately after each AJAX call completes, with no page
  reload.

## Notes

- Project `status` and `completion_progress` are read-only in the UI by
  design — they're derived from tasks on the backend, matching the
  requirement that users can't set them directly.
- Task `bobot` (weight) must be a positive integer.
