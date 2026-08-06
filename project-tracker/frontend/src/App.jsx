import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import SlidingPanel from './components/SlidingPanel.jsx'
import { api } from './api.js'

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
    // Re-fetch so derived project status/progress (and any cascaded
    // dependency effects) reflect the server-side recalculation
    // immediately — real-time update, no page reload.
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
    <div className="flex bg-ink min-h-screen text-white font-body">
      <Sidebar
        projects={projects}
        onAddProject={openAddProject}
        onAddTask={openAddTask}
        onEditProject={openEditProject}
        onEditTask={openEditTask}
      />

      <main className="flex-1 p-10">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-semibold mb-2">Selamat datang 👋</h2>
          <p className="text-white/50 text-sm leading-relaxed mb-6">
            Pilih project atau task di sidebar untuk mengedit, atau gunakan
            tombol "Add Project" / "Add Task" untuk menambah data baru. Gunakan
            kotak pencarian dan filter status di sidebar untuk menyaring task
            beserta subtask-nya. Semua perubahan langsung tersimpan dan
            tercermin di sidebar tanpa perlu reload halaman.
          </p>

          {loading && <p className="text-sm text-white/40">Memuat data…</p>}
          {loadError && (
            <p className="text-sm text-red-400">
              Gagal memuat data: {loadError}. Pastikan backend Laravel berjalan di
              http://127.0.0.1:8000 dan CORS sudah diaktifkan.
            </p>
          )}

          {!loading && !loadError && (
            <div className="grid grid-cols-3 gap-4 mt-8">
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
    <div className="bg-panel border border-white/5 rounded-xl px-4 py-4">
      <p className="text-2xl font-display font-semibold">{value}</p>
      <p className="text-xs text-white/40 mt-1">{label}</p>
    </div>
  )
}
