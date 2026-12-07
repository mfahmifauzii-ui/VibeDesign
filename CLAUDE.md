# VibeDesign

Base brain desain: skill `dk-*` (Design Knowledge) di `.claude/skills/`, sumber asli `D:\design-knowledge-v15`. Isi SKILL.md berbahasa Indonesia (description tetap campuran untuk pemicu); jangan menambah label versi baru di dokumen.
Sebelum mengubah UI: baca `design-system/vibedesign/MASTER.md` (graphite-lime + Geist), pakai token dari `tokens.css` / `src/index.css`.
Cari data: `python .claude/skills/dk-core/scripts/search.py "<brief>" --domain <product|style|ux|...>`
Audit sebelum handoff: `python .claude/skills/dk-audit/scripts/scan.py src --out audit-scan.md` (target 0 Hard-Fail). Halaman hasil generate wajib punya motion (HF9), riset (RESEARCH.md), dan Signature Visual.
Aturan: tombol min 44px, tanpa gradien ungu-biru / glassmorphism, satu aksen lime dipakai hemat.

Server lokal: `server/handler.mjs` (dipasang di Vite, `/api/actions`). Data proyek di `workspace/` (hasil generate + `.harness/records.json`). Rencana: PLAN.md.
Skills: `skills.list|toggle|install|remove` di server; install hanya dari https://github.com/owner/repo (clone, validasi SKILL.md, tolak symlink, tidak mengeksekusi apa pun).
Brain: hanya Claude Code CLI, default Sonnet 5.5, effort medium (server/handler.mjs, DEFAULT_BRAIN). Perintah chat: /model /effort /jalur /new /usage /help. Jalur `penuh` (default) atau `menengah` (riset ringan, `search.py --jalur menengah`, scan.py membaca `- Jalur:` di MASTER.md). Gemini sudah dihapus. Setelah brain selesai, server memeriksa skill trace + scan.py (HF1-HF12) dan menyuruh brain memperbaiki (maks 2 putaran). Mode Grill = sistem pohon keputusan per ronde (skill grilling Pocock), tanpa izin tulis. Tes: npm test (tanpa biaya) dan python .claude/skills/dk-core/scripts/selftest.py (set DK_CHROME).
Koherensi: `dk-core/scripts/coherence.py` (skor gaya x palet x suara, dipakai pick_variety). Kemiripan lintas proyek: `python .claude/skills/dk-audit/scripts/diversity.py <halaman...>` atau `--demo`.
Riset: `python .claude/skills/dk-competitor/scripts/observe.py URL... --out research/` (screenshot, section, motion/hover terukur; butuh Playwright + DK_CHROME). Gerbang HF12-HF14 menuntut bukti observasi, keputusan dari riset, dan >= 2 gambar nyata (`dk-style/scripts/assets.py`). Data ui-ux-pro-max: `dk-core/scripts/import_upm.py` (domain search `react`, `web`).
Industri (v17.1): lahir dari riset, bukan dari kata brief. Claude menulis `industry.json` (kolom produk + keywords + evidence + recipes) lalu `search.py --industry`; katalog yang tidak punya baris tidak lagi dipaksa ke produk salah (`--product`, `--allow-weak`, `--validate-industry`). scan.py HF15: kompetitor harus `Jenis: langsung` dan relevan.
Rencana peningkatan skill dk-*: docs/DESIGN-KNOWLEDGE-PLAN.md (temuan audit, tahapan, ukuran kemajuan, status).
