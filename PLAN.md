# VibeDesign Harness: rencana build

## 1. Kondisi sekarang (hasil baca kode)

VibeDesign sekarang prototipe frontend: satu file `src/App.tsx` (658 baris), tanpa backend. Hampir semua yang terlihat hidup itu tiruan.

| Area | Yang terlihat | Kenyataannya |
|---|---|---|
| Chat / "Brain: Muse Spark" | AI menjawab, ada label tool "Read SKILL.md" | Jawaban string template. `detectIndustry()` cuma regex ke 9 template `INDUSTRIES`. Tidak ada LLM. |
| Generate landing | Preview + `landing.html` | `generatedHtml` merakit HTML dari template hardcoded. Revisi hanya 4 kata kunci ("ganti warna", "tambah pricing", "tambah testimoni", "hero lebih besar"). |
| Skills | Install dari GitHub, versi, "194 industry rules" | Install cuma menambah baris di state. Angka statistik ditulis manual. Tidak ada `SKILL.md` yang dibaca. |
| Learning / Self-update | Log, diff, rollback | Simulasi: versi di-bump sebagai string. Tidak ada file yang berubah. |
| Files | Tree `projects/`, Open Folder | Pohon statis. Open Folder dan "Buka di Browser" hanya menampilkan pesan. |
| Grill | Tanya jawab | 2 pertanyaan hardcoded. |
| Voice | Rekam, transkrip | Transkrip palsu yang sama setiap kali. |
| Persistensi | `api("actions")` ke `records.*` | Endpoint tidak ada (404 di konsol). State hilang saat refresh. |
| Yang nyata | Download HTML, tema, UI | Download adalah blob asli. Tema dan UI sudah kuredesign. |

Aset nyata yang sudah ada: 11 skill `dk-*` di `.claude/skills` (search.py, fontpick, sitescan, scan.py, shotcheck, tastecheck), design system `design-system/vibedesign/`, dan Vite + React + Tailwind yang build-nya lolos.

## 2. Target

Harness lokal: prompt masuk, otak (LLM) membaca skill `dk-*`, menjalankan skrip riset dan audit, menulis file asli ke workspace proyek, dan preview menampilkan file itu. Semua yang sekarang tiruan jadi nyata. Tidak ada angka atau status yang ditulis tangan.

## 3. Arsitektur

- **Frontend**: React yang ada, dipecah dari satu file menjadi komponen per panel (Files, Skills, Chat, Preview) dan satu klien API.
- **Server lokal** (Node + Express/Hono, jalan bersama Vite): menggantikan `api("actions")`.
  - Workspace: `workspace/<proyek>/` di disk (landing.html, design-system/, audit).
  - Endpoint: file list/read/write, run-skill-script (daftar skrip yang diizinkan, tanpa shell bebas), stream event chat (SSE), settings dan riwayat (SQLite atau JSON).
- **Brain**: agent loop dengan adapter provider. Tool-nya: `read_skill`, `search_design`, `write_file`, `run_audit`, `screenshot`. Tiap tool call dikirim ke UI sebagai label asli.
- **Skills**: dibaca dari folder skill. Frontmatter `SKILL.md` jadi nama dan deskripsi, jumlah data dihitung dari CSV.

## 4. Tahapan

1. **Fondasi server.** Server lokal, workspace di disk, endpoint file, penyimpanan pesan/tema/setting. Selesai bila: refresh tidak menghilangkan state, 404 hilang, Files tab menampilkan isi folder sungguhan, Open Folder membuka Explorer.
2. **Skills nyata.** Skills tab memindai `.claude/skills`, enable/disable memengaruhi apa yang dibaca brain, install dari GitHub (clone, validasi `SKILL.md`, tolak yang tidak valid). Selesai bila: statistik dihitung dari CSV, install repo skill sungguhan berhasil.
3. **Brain + pipeline generate.** Agent loop menjalankan alur dk-core: brief, `search.py --design-system`, MASTER.md, tulis `landing.html`, `scan.py`. Preview memuat file dari workspace. Revisi lewat edit file, tidak ada lagi regex 4 kata kunci. Selesai bila: prompt bebas ("klinik gigi di Medan") menghasilkan landing berbeda dan tersimpan di disk, hasil audit tampil di log.
4. **Grill, riwayat, learning.** Pertanyaan Grill dihasilkan dari tahap brief. Learning menjadi perubahan file skill sungguhan dengan git diff dan rollback (git). Voice memakai Web Speech API atau dihapus.
5. **Kualitas.** Playwright untuk `shotcheck` dan `tastecheck`, tes mobile 390px, pecah `App.tsx`, tes untuk server dan parser skill.
6. **Pengemasan.** Satu perintah `npm start`. Electron/Tauri hanya bila memang dibutuhkan.

## 5. Risiko

- **Biaya otak**: LLM berbayar atau memakai login yang sudah ada. Harus diputuskan sebelum tahap 3.
- **Keamanan**: server menjalankan skrip dan menulis file. Hanya skrip daftar-putih, path dikunci ke `workspace/`, server hanya bind ke localhost. Install skill dari GitHub berarti kode asing, jadi hanya baca data dan tidak pernah eksekusi otomatis.
- **Ruang lingkup**: 9 industri hardcoded sekarang akan hilang. Pindah ke data `dk-industry` (177 produk) sehingga tampilan "Design.md" berubah.

## 6. Yang perlu diputuskan

1. Otak LLM: Claude API (pakai key, berbayar per token), `claude -p` lewat Claude Code yang sudah login, atau provider lain?
2. Harness untuk dipakai sendiri di PC ini, atau nanti dibagikan?
