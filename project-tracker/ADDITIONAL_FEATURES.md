# Fitur Tambahan (Test Case)

Dokumen ini menjelaskan implementasi 4 instruksi tambahan di atas fitur dasar.

## 1. Task Dependency

- Tabel pivot `task_dependencies` (`task_id` depends on `depends_on_task_id`).
- `Task::dependencies()` / `Task::dependents()` (belongsToMany self-referential).
- **Validasi Done**: di `TaskController@store`/`@update`, jika status yang
  dikirim `Done`, backend mengecek semua dependency task — kalau ada yang
  belum `Done`, request ditolak `422` dengan pesan berisi nama task yang
  menghalangi.
- **Circular dependency**: `HasDependencyGraph` trait melakukan BFS di graph
  dependency sebelum `sync()` dijalankan. Kalau menambahkan dependency akan
  membentuk siklus (langsung maupun tidak langsung), request ditolak `422`.
- **Cascading re-validation**: `TaskObserver@updated` — begitu status sebuah
  task berubah *keluar dari* `Done`, semua task yang bergantung padanya dan
  sedang berstatus `Done` otomatis diturunkan ke `In Progress` (lalu proses
  ini rekursif ke task lain yang bergantung pada task tersebut, dan project
  terkait ikut dihitung ulang).

## 2. Project Dependency

- Tabel pivot `project_dependencies`, relasi `Project::dependencies()` /
  `dependents()`, cycle detection sama seperti task (trait yang sama).
- **Gating status**: `Project::recalculate()` menghitung status dari task
  seperti biasa, lalu kalau ada dependency project yang belum `Done`, status
  akhirnya **dipaksa** ke `Draft` — tidak peduli seberapa jauh progress
  task-nya.
- **Cascading**: kalau status project berubah setelah `recalculate()`, semua
  project yang bergantung padanya ikut dipanggil `recalculate()` juga
  (rekursif), jadi perubahan Done → In Progress pada satu project otomatis
  merambat ke project-project yang bergantung padanya.
- **Circular dependency** antar project ditolak dengan cara yang sama
  seperti task.

## 3. Filtering Termasuk Subtask

- Task punya `parent_id` (self-referential, nullable) untuk hierarki.
- Endpoint baru: `GET /api/tasks/tree?project_id=&status=&q=`
- Logika filter di `TaskController@tree`:
  - Sebuah node dianggap "match" kalau status & search text-nya cocok.
  - Kalau node match → seluruh subtree di bawahnya ikut ditampilkan apa
    adanya.
  - Kalau node tidak match tapi salah satu anaknya (langsung/tidak
    langsung) match → node tetap ditampilkan (sebagai jalur/parent chain),
    tapi hanya menampilkan cabang yang mengandung match.
  - Kalau node maupun semua descendant-nya tidak match → node dibuang.
- Frontend (`Sidebar.jsx`) memanggil endpoint ini setiap kali search box
  atau dropdown status berubah, dan merender hasilnya secara rekursif
  (indented per level).

## 4. Project Schedule (Non-Intersecting)

- `projects` punya kolom `start_date`, `end_date` (wajib diisi).
- `ProjectController@store` dan `@update` memvalidasi tidak ada project lain
  (selain dirinya sendiri saat update) yang jadwalnya beririsan:
  `existing.start_date <= new.end_date AND existing.end_date >= new.start_date`.
- Kalau bentrok, response `422` berisi pesan yang menyebutkan nama project
  dan rentang tanggal yang menyebabkan konflik, plus objek
  `conflicting_project` untuk dipakai frontend.

## Asumsi yang diambil (karena tidak dijelaskan detail di spec)

- Jika campuran task Draft + Done pada satu project tanpa ada yang In
  Progress, project dianggap **In Progress** (bukan Draft), karena sudah
  ada progress meski belum semua selesai.
- Progress (`completion_progress`) tetap dihitung dari bobot task Done
  seperti biasa walau project sedang "ditahan" ke Draft karena dependency
  belum selesai — yang dibatasi hanya field `status`, bukan progress-nya.
- Hierarki parent/child pada task murni untuk keperluan filtering & tampilan
  (poin 3); status/progress project tetap dihitung dari seluruh task yang
  punya `project_id` tsb (termasuk subtask), tidak ada aturan tambahan
  seperti "parent baru Done kalau semua child Done" karena tidak diminta di
  spec.
- Dependency task dibatasi ke sesama task dalam satu project (dipilih dari
  UI), meskipun secara data model tidak dipaksakan di level database.
