import { useEffect, useState } from 'react'
import { api } from '../api.js'

const STATUSES = ['Draft', 'In Progress', 'Done']

const STATUS_DOT = {
  Draft: 'bg-draft',
  'In Progress': 'bg-progress',
  Done: 'bg-done',
}

function StatusDot({ status }) {
  return <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[status] ?? 'bg-draft'}`} />
}

function TaskNode({ task, depth, onEditTask }) {
  return (
    <div>
      <button
        onClick={() => onEditTask(task)}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
        className="w-full flex items-center gap-2 text-left px-2 py-1.5 rounded-md text-xs text-white/70 hover:bg-white/5 hover:text-white transition"
      >
        <StatusDot status={task.status} />
        <span className="truncate">{task.name}</span>
        {task.dependencies?.length > 0 && (
          <span className="text-white/25 shrink-0" title="Punya dependency">⛓</span>
        )}
        <span className="ml-auto text-white/30 shrink-0">w{task.bobot}</span>
      </button>
      {(task.children ?? []).map((child) => (
        <TaskNode key={child.id} task={child} depth={depth + 1} onEditTask={onEditTask} />
      ))}
    </div>
  )
}

export default function Sidebar({ projects, onAddProject, onAddTask, onEditProject, onEditTask }) {
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [trees, setTrees] = useState({}) // { [projectId]: Task[] }

  useEffect(() => {
    let cancelled = false

    async function loadTrees() {
      const entries = await Promise.all(
        projects.map(async (project) => {
          try {
            const tree = await api.taskTree(project.id, { status, q })
            return [project.id, tree]
          } catch {
            return [project.id, project.tasks ?? []]
          }
        })
      )
      if (!cancelled) setTrees(Object.fromEntries(entries))
    }

    if (projects.length > 0) loadTrees()
    else setTrees({})

    return () => {
      cancelled = true
    }
  }, [projects, status, q])

  return (
    <aside className="w-80 shrink-0 h-screen bg-panel border-r border-white/5 flex flex-col">
      <div className="px-5 py-6 border-b border-white/5">
        <h1 className="font-display text-lg font-semibold tracking-tight">Project Tracker</h1>
        <p className="text-xs text-white/40 mt-1">Kelola project & task kamu</p>
      </div>

      <div className="px-4 py-4 flex flex-col gap-2 border-b border-white/5">
        <button
          onClick={onAddProject}
          className="w-full text-sm font-medium bg-accent hover:bg-accent/80 transition rounded-lg py-2.5"
        >
          + Add Project
        </button>
        <button
          onClick={() => onAddTask(null)}
          className="w-full text-sm font-medium bg-white/5 hover:bg-white/10 transition rounded-lg py-2.5 disabled:opacity-40"
          disabled={projects.length === 0}
        >
          + Add Task
        </button>
      </div>

      <div className="px-4 py-3 flex flex-col gap-2 border-b border-white/5">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari task (termasuk subtask)…"
          className="w-full bg-rail border border-white/10 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full bg-rail border border-white/10 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="">Semua status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {projects.length === 0 && (
          <p className="text-xs text-white/30 px-2 py-6 text-center">
            Belum ada project. Klik "Add Project" untuk mulai.
          </p>
        )}

        {projects.map((project) => {
          const tree = trees[project.id] ?? project.tasks ?? []
          const blockedByDependency = (project.dependencies ?? []).some((d) => d.status !== 'Done')

          return (
            <div key={project.id} className="mb-3">
              <div className="group flex items-center justify-between rounded-lg px-2 py-2 hover:bg-white/5 transition">
                <button
                  onClick={() => onEditProject(project)}
                  className="flex items-center gap-2 flex-1 min-w-0 text-left"
                >
                  <StatusDot status={project.status} />
                  <span className="truncate text-sm font-medium">{project.name}</span>
                  <span className="text-[11px] text-white/35 shrink-0">
                    {Math.round(project.completion_progress ?? 0)}%
                  </span>
                  {blockedByDependency && (
                    <span className="text-[10px] text-progress shrink-0" title="Menunggu dependency project selesai">⛓</span>
                  )}
                </button>
                <button
                  onClick={() => onAddTask(project.id)}
                  title="Add Task"
                  className="opacity-0 group-hover:opacity-100 transition text-white/50 hover:text-white text-sm w-5 h-5 flex items-center justify-center rounded"
                >
                  +
                </button>
              </div>

              <div className="ml-4 pl-3 border-l border-white/10 mt-1 flex flex-col">
                {tree.map((task) => (
                  <TaskNode key={task.id} task={task} depth={0} onEditTask={onEditTask} />
                ))}
                {tree.length === 0 && (
                  <p className="text-[11px] text-white/25 px-2 py-1.5">
                    {status || q ? 'Tidak ada task yang cocok' : 'Belum ada task'}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
