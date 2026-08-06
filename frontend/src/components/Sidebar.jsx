export default function Sidebar({ projects, onAddProject, onAddTask }) {
  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-white/5 bg-panel">
      <div className="border-b border-white/5 px-5 py-6">
        <h1 className="font-display text-lg font-semibold tracking-tight">Project Tracker</h1>
        <p className="mt-1 text-xs text-white/40">Kelola project & task kamu</p>
      </div>

      <div className="flex flex-col gap-2 border-b border-white/5 px-4 py-4">
        <button
          onClick={onAddProject}
          className="w-full rounded-lg bg-accent py-2.5 text-sm font-medium transition hover:bg-accent/80"
        >
          + Add Project
        </button>
        <button
          onClick={() => onAddTask(null)}
          className="w-full rounded-lg bg-white/5 py-2.5 text-sm font-medium transition hover:bg-white/10 disabled:opacity-40"
          disabled={projects.length === 0}
        >
          + Add Task
        </button>
      </div>

      <div className="flex-1 px-4 py-5 text-sm leading-relaxed text-white/45">
        <p>
          Daftar project dan task sekarang tampil di layar utama, sehingga Anda bisa melihat
          seluruh progress dalam satu tampilan.
        </p>
        <p className="mt-3">
          Form add/edit akan muncul saat Anda memilih project atau task tertentu.
        </p>
      </div>
    </aside>
  )
}
