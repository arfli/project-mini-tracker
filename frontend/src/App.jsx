import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import SlidingPanel from './components/SlidingPanel.jsx'
import { api } from './api.js'

const STATUS_DOT = {
  Draft: 'bg-draft',
  'In Progress': 'bg-progress',
  Done: 'bg-done',
}

function StatusDot({ status }) {
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[status] ?? 'bg-draft'}`} />
}

export default function App() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [panel, setPanel] = useState(null) // { type: 'project'|'task', record?, defaultProjectId? }

  async function loadProjects() {
    try {
      const data = await api.listProjects()
      setProjects(data)
      setLoadError('')
    } catch (err) {
      setLoadError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [])

  function openAddProject() {
    setPanel({ type: 'project' })
  }

  function openAddTask(defaultProjectId) {
    setPanel({ type: 'task', defaultProjectId })
  }

  function openEditProject(project) {
    setPanel({ type: 'project', record: project })
  }

  function openEditTask(task) {
    setPanel({ type: 'task', record: task })
  }

  async function handleSave(type, values) {
    if (type === 'project') {
      const payload = {
        name: values.name,
        start_date: values.start_date,
        end_date: values.end_date,
        dependencies: values.dependencies,
      }
      if (values.id) {
        await api.updateProject(values.id, payload)
      } else {
        await api.createProject(payload)
      }
    } else {
      const payload = {
        name: values.name,
        status: values.status,
        bobot: values.bobot,
        project_id: values.project_id,
        parent_id: values.parent_id,
        dependencies: values.dependencies,
      }
      if (values.id) {
        await api.updateTask(values.id, payload)
      } else {
        await api.createTask(payload)
      }
    }

    await loadProjects()
    setPanel(null)
  }

  async function handleDelete(type, id) {
    if (type === 'project') {
      await api.deleteProject(id)
    } else {
      await api.deleteTask(id)
    }
    await loadProjects()
    setPanel(null)
  }

  return (
    <div className="flex min-h-screen bg-ink text-white font-body">
      <Sidebar
        projects={projects}
        onAddProject={openAddProject}
        onAddTask={openAddTask}
        onEditProject={openEditProject}
        onEditTask={openEditTask}
      />

      <main className="flex-1 overflow-y-auto p-8 lg:p-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="mb-2 font-display text-2xl font-semibold">Project overview</h2>
              <p className="text-sm leading-relaxed text-white/50">
                Daftar project dan task sekarang tampil di layar utama. Klik project untuk mengedit,
                atau gunakan tombol tambah saat ingin membuat item baru.
              </p>
            </div>
            <button
              onClick={openAddProject}
              className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium transition hover:bg-accent/80"
            >
              + Add Project
            </button>
          </div>

          {loading && <p className="text-sm text-white/40">Memuat data…</p>}
          {loadError && (
            <p className="text-sm text-red-400">
              Gagal memuat data: {loadError}. Pastikan backend Laravel berjalan dan CORS sudah diaktifkan.
            </p>
          )}

          {!loading && !loadError && (
            <>
              <div className="mb-8 grid gap-4 md:grid-cols-3">
                <StatCard label="Total Project" value={projects.length} />
                <StatCard
                  label="Project Selesai"
                  value={projects.filter((p) => p.status === 'Done').length}
                />
                <StatCard
                  label="Total Task"
                  value={projects.reduce((sum, p) => sum + (p.tasks?.length ?? 0), 0)}
                />
              </div>

              {projects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 bg-panel p-8 text-center text-white/45">
                  Belum ada project. Tambahkan project pertama untuk memulai.
                </div>
              ) : (
                <div className="space-y-4">
                  {projects.map((project) => {
                    const tasks = project.tasks ?? []

                    return (
                      <section
                        key={project.id}
                        className="rounded-2xl border border-white/5 bg-panel p-6 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-display text-lg font-semibold">{project.name}</h3>
                              <span
                                className={`rounded-full px-2.5 py-1 text-[11px] ${
                                  project.status == 'Done'
                                    ? 'bg-green-500/20 text-green-400'
                                    : 'bg-yellow-500/20 text-yellow-400'
                                }`}
                              >
                                {project.status ?? 'In progress'}
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-white/45">
                              Progress {Math.round(project.completion_progress ?? 0)}%
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => openEditProject(project)}
                              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/70 transition hover:bg-white/10"
                            >
                              Edit Project
                            </button>
                            <button
                              onClick={() => openAddTask(project.id)}
                              className="rounded-lg bg-accent px-3 py-2 text-sm font-medium transition hover:bg-accent/80"
                            >
                              + Add Task
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 h-2 w-full rounded-full bg-white/10">
                          <div
                            className="h-2 rounded-full bg-accent transition-all"
                            style={{ width: `${Math.round(project.completion_progress ?? 0)}%` }}
                          />
                        </div>

                        <div className="mt-4 flex flex-wrap gap-4 text-sm text-white/40">
                          <span>
                            {project.start_date ? `Mulai ${project.start_date}` : 'Tanggal mulai belum diatur'}
                          </span>
                          <span>
                            {project.end_date ? `Selesai ${project.end_date}` : 'Tanggal selesai belum diatur'}
                          </span>
                          <span>{tasks.length} task</span>
                        </div>

                        <div className="mt-5 space-y-2">
                          {tasks.length === 0 ? (
                            <p className="rounded-lg border border-dashed border-white/10 bg-rail px-3 py-3 text-sm text-white/35">
                              Belum ada task untuk project ini.
                            </p>
                          ) : (
                            tasks.map((task) => (
                              <button
                                key={task.id}
                                onClick={() => openEditTask(task)}
                                className="flex w-full items-center justify-between rounded-lg border border-white/5 bg-rail px-3 py-2.5 text-left transition hover:bg-white/5"
                              >
                                <span className="flex items-center gap-2">
                                  <StatusDot status={task.status} />
                                  <span className="text-sm text-white/75">{task.name}</span>
                                </span>
                                <span className="text-xs text-white/35">w{task.bobot}</span>
                              </button>
                            ))
                          )}
                        </div>
                      </section>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <SlidingPanel
        panel={panel}
        projects={projects}
        onClose={() => setPanel(null)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-xl border border-white/5 bg-panel px-4 py-4">
      <p className="text-2xl font-display font-semibold">{value}</p>
      <p className="mt-1 text-xs text-white/40">{label}</p>
    </div>
  )
}
