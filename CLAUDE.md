# VibeDesign

Base brain desain: skill `dk-*` (Design Knowledge v15) di `.claude/skills/`, sumber asli `D:\design-knowledge-v15`.
Sebelum mengubah UI: baca `design-system/vibedesign/MASTER.md` (graphite-lime + Geist), pakai token dari `tokens.css` / `src/index.css`.
Cari data: `python .claude/skills/dk-core/scripts/search.py "<brief>" --domain <product|style|ux|...>`
Audit sebelum handoff: `python .claude/skills/dk-audit/scripts/scan.py src --out audit-scan.md` (target 0 Hard-Fail).
Aturan: tombol min 44px, tanpa gradien ungu-biru / glassmorphism, satu aksen lime dipakai hemat.

Server lokal: `server/handler.mjs` (dipasang di Vite, `/api/actions`). Data proyek di `workspace/` (hasil generate + `.harness/records.json`). Rencana: PLAN.md.
Skills: `skills.list|toggle|install|remove` di server; install hanya dari https://github.com/owner/repo (clone, validasi SKILL.md, tolak symlink, tidak mengeksekusi apa pun).
Brain: default Claude Sonnet 5.5, effort medium (server/handler.mjs, DEFAULT_BRAIN). Perintah chat: /model /effort /new /help. Gemini lewat API key di Settings (server/gemini.mjs). Tes: npm test (server Gemini palsu, tanpa biaya).
