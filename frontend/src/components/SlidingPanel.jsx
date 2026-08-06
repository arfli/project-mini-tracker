import { useEffect, useState } from 'react'

const STATUSES = ['Draft', 'In Progress', 'Done']

export default function SlidingPanel({ panel, projects, onClose, onSave, onDelete }) {
  const isOpen = panel !== null
  const isTask = panel?.type === 'task'
  const isEdit = Boolean(panel?.record)

  const [name, setName] = useState('')
  const [status, setStatus] = useState('Draft')
  const [bobot, setBobot] = useState(1)
  const [projectId, setProjectId] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!panel) return
    const record = panel.record
    setName(record?.name ?? '')
    setStatus(record?.status ?? 'Draft')
    setBobot(record?.bobot ?? 1)
    setProjectId(record?.project_id ?? panel.defaultProjectId ?? projects[0]?.id ?? '')
    setError('')
  }, [panel, projects])

  if (!isOpen) return null

  const title = isTask
    ? isEdit ? 'Edit Task' : 'Add Task'
    : isEdit ? 'Edit Project' : 'Add Project'

  async function handleSave() {
    if (!name.trim()) {
      setError('Nama wajib diisi.')
      return
    }
    if (isTask && !projectId) {
      setError('Project wajib dipilih.')
      return
    }

    setSaving(true)
    setError('')
    try {
      if (isTask) {
        await onSave('task', {
          id: panel.record?.id,
          name,
          status,
          bobot: Number(bobot),
          project_id: Number(projectId),
        })
      } else {
        await onSave('project', { id: panel.record?.id, name })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setError('')
    try {
      await onDelete(isTask ? 'task' : 'project', panel.record.id)
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={onClose}
      />
      <div className="fixed top-0 left-0 h-screen w-[380px] bg-panel border-r border-white/10 z-50 shadow-2xl flex flex-col animate-[slideIn_.2s_ease-out]">
        <style>{`@keyframes slideIn { from { transform: translateX(-100%);} to { transform: translateX(0);} }`}</style>

        <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">{title}</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white text-lg leading-none">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-5">
          {isTask && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-white/50 font-medium">Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="bg-rail border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-white/50 font-medium">Nama</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isTask ? 'Nama task' : 'Nama project'}
              className="bg-rail border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          {isTask && (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-white/50 font-medium">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="bg-rail border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-white/50 font-medium">Bobot</label>
                <input
                  type="number"
                  min={1}
                  value={bobot}
                  onChange={(e) => setBobot(e.target.value)}
                  className="bg-rail border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </>
          )}

          {!isTask && (
            <div className="text-xs text-white/40 bg-rail rounded-lg px-3 py-2.5 leading-relaxed">
              Status dan progress project dihitung otomatis dari task-task di
              dalamnya, dan tidak bisa diubah langsung di sini.
            </div>
          )}

          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        <div className="px-6 py-5 border-t border-white/5 flex gap-3">
          {isEdit && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 text-sm font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition rounded-lg py-2.5 disabled:opacity-50"
            >
              {deleting ? 'Menghapus…' : 'Hapus'}
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 text-sm font-medium bg-accent hover:bg-accent/80 transition rounded-lg py-2.5 disabled:opacity-50"
          >
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </div>
    </>
  )
}
