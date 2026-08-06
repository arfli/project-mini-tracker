import { useEffect, useState } from 'react'
import { api } from '../api.js'

const STATUSES = ['Draft', 'In Progress', 'Done']

export default function SlidingPanel({ panel, projects, onClose, onSave, onDelete }) {
  const isOpen = panel !== null
  const isTask = panel?.type === 'task'
  const isEdit = Boolean(panel?.record)

  const [name, setName] = useState('')
  const [status, setStatus] = useState('Draft')
  const [bobot, setBobot] = useState(1)
  const [projectId, setProjectId] = useState('')
  const [parentId, setParentId] = useState('')
  const [dependencyIds, setDependencyIds] = useState([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [siblingTasks, setSiblingTasks] = useState([]) // other tasks in the same project

  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const STATUSES = ['Draft', 'In Progress', 'Done']

  // <input type="date"> only accepts an exact "YYYY-MM-DD" value — anything
  // else (e.g. a full ISO datetime) is silently rejected by the browser and
  // the field renders empty. This normalizes whatever the API sends.
  function toDateInputValue(value) {
    if (!value) return ''
    return String(value).slice(0, 10)
  }

  useEffect(() => {
    if (!panel) return
    const record = panel.record
    setName(record?.name ?? '')
    setStatus(record?.status ?? 'Draft')
    setBobot(record?.bobot ?? 1)
    setStartDate(toDateInputValue(record?.start_date))
    setEndDate(toDateInputValue(record?.end_date))
    setError('')

    const initialProjectId = record?.project_id ?? panel.defaultProjectId ?? projects[0]?.id ?? ''
    setProjectId(initialProjectId)
    setParentId(record?.parent_id ?? '')

    if (panel.type === 'project') {
      setDependencyIds((record?.dependencies ?? []).map((d) => d.id))
    } else if (record?.id) {
      // Fetch the full task to get its current dependencies (the list
      // view doesn't include them, to keep payloads small).
      api.getTask(record.id).then((full) => {
        setDependencyIds((full.dependencies ?? []).map((d) => d.id))
      }).catch(() => setDependencyIds([]))
    } else {
      setDependencyIds([])
    }
  }, [panel, projects])

  useEffect(() => {
    if (!isTask || !projectId) {
      setSiblingTasks([])
      return
    }
    const project = projects.find((p) => p.id === Number(projectId))
    setSiblingTasks((project?.tasks ?? []).filter((t) => t.id !== panel?.record?.id))
  }, [isTask, projectId, projects, panel])

  if (!isOpen) return null

  const title = isTask
    ? isEdit ? 'Edit Task' : 'Add Task'
    : isEdit ? 'Edit Project' : 'Add Project'

  const dependencyOptions = isTask
    ? siblingTasks
    : projects.filter((p) => p.id !== panel?.record?.id)

  function toggleDependency(id) {
    setDependencyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  async function handleSave() {
    if (!name.trim()) {
      setError('Nama wajib diisi.')
      return
    }
    if (isTask && !projectId) {
      setError('Project wajib dipilih.')
      return
    }
    if (!isTask && (!startDate || !endDate)) {
      setError('Tanggal mulai dan selesai wajib diisi.')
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
          parent_id: parentId ? Number(parentId) : null,
          dependencies: dependencyIds,
        })
      } else {
        await onSave('project', {
          id: panel.record?.id,
          name,
          start_date: startDate,
          end_date: endDate,
          dependencies: dependencyIds,
        })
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
      <div className="fixed inset-0 bg-black/50 z-40 transition-opacity" onClick={onClose} />
      <div className="fixed top-0 left-0 h-screen w-[400px] bg-panel border-r border-white/10 z-50 shadow-2xl flex flex-col animate-[slideIn_.2s_ease-out]">
        <style>{`@keyframes slideIn { from { transform: translateX(-100%);} to { transform: translateX(0);} }`}</style>

        <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">{title}</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white text-lg leading-none">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-5">
          {isTask && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-white/50 font-medium">Project</label>
              <select
                value={projectId}
                onChange={(e) => { setProjectId(e.target.value); setParentId(''); setDependencyIds([]) }}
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

          {!isTask && (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-white/50 font-medium">Start date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-rail border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-white/50 font-medium">End date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-rail border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <p className="col-span-2 text-[11px] text-white/35 -mt-1">
                Jadwal project tidak boleh beririsan dengan project lain.
              </p>
            </div>
          )}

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
                <p className="text-[11px] text-white/35">
                  Tidak bisa Done jika ada dependency yang belum Done.
                </p>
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

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-white/50 font-medium">Parent task (opsional, untuk subtask)</label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="bg-rail border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="">— Tidak ada (top-level) —</option>
                  {siblingTasks.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-white/50 font-medium">
              Dependencies {isTask ? '(task lain di project ini)' : '(project lain)'}
            </label>
            {dependencyOptions.length === 0 && (
              <p className="text-[11px] text-white/30">Tidak ada opsi tersedia.</p>
            )}
            <div className="flex flex-col gap-1 max-h-40 overflow-y-auto bg-rail border border-white/10 rounded-lg px-3 py-2">
              {dependencyOptions.map((opt) => (
                <label key={opt.id} className="flex items-center gap-2 text-xs text-white/70 py-0.5">
                  <input
                    type="checkbox"
                    checked={dependencyIds.includes(opt.id)}
                    onChange={() => toggleDependency(opt.id)}
                    className="accent-accent"
                  />
                  <span className="truncate">{opt.name}</span>
                  <span className="ml-auto text-white/30 shrink-0">{opt.status}</span>
                </label>
              ))}
            </div>
          </div>

          {!isTask && (
            <div className="text-xs text-white/40 bg-rail rounded-lg px-3 py-2.5 leading-relaxed">
              Status dan progress project dihitung otomatis dari task di
              dalamnya. Jika project ini punya dependency yang belum Done,
              statusnya akan ditahan di Draft walau task-nya sudah selesai.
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
