# VibeDesign

Harness desain lokal: tulis satu kalimat ("buatin mockup CMS redaksi kampung"), lalu Claude Code CLI membangun **mockup klien** (website, landing, portofolio, app, CMS, dashboard, layar mobile 390px), memeriksanya di browser, dan menyimpannya di PC-mu. Ini mockup untuk presentasi, bukan situs produksi: gambar AI dan nama/angka karangan yang masuk akal dipakai.

## Cara kerja

1. Skill `vdj` memilih mode, lalu `vdj-research` (industri + situs nyata) -> `vdj-ux` (app/CMS) -> `vdj-ui` (konsep, copy, gambar, palet, layout, gerak).
2. Server memeriksa keluaran: skill dipanggil, `.vdj/research.md` dan `.vdj/design.md` ada, lint 0 FAIL (1280 dan 390). Yang gagal diperbaiki, maksimal 2 putaran.
3. Pada jalur penuh/flagship, kritikus buta (`vdj-jury`) menilai tangkapan layar dan keadaan interaktif. Skor di bawah ambang memicu satu putaran perbaikan.

Rincian, biaya, hasil uji, dan backlog: [docs/VDJ-V3-STATUS.md](docs/VDJ-V3-STATUS.md) dan [docs/VDJ-BENCHMARK.md](docs/VDJ-BENCHMARK.md).

## Fitur

- Home berisi daftar project, workspace per project, Upload Folder, unduh `.zip` di HP.
- Mode Grill: wawancara per ronde sebelum membangun, tanpa izin tulis.
- Perintah chat: `/model`, `/effort`, `/jalur` (`menengah` default, `penuh`, `flagship`), `/new`, `/usage`, `/help`.
- Tombol Setujui Desain menyaring revisi menjadi pelajaran (`vibe-feedback`).
- Skill tambahan bisa dipasang dari GitHub (divalidasi, tidak dieksekusi).

## Mulai cepat

Butuh Node 22+, Google Chrome atau Edge (`VDJ_CHROME` bila tidak terdeteksi), dan [Claude Code CLI](https://claude.com/claude-code) dengan akun Claude.

```bash
git clone https://github.com/mfahmifauzii-ui/VibeDesign.git
cd VibeDesign
npm install
npm run dev
```

Buka `http://localhost:5173`, lalu klik **Hubungkan Claude** (atau jalankan `claude auth login`). Lokasi CLI lain: isi `CLAUDE_BIN`. Gambar AI (opsional): kunci Cloudflare Workers AI di Settings > Koneksi.

## Tes

```bash
npm test                               # tanpa jaringan dan tanpa biaya
node bench/ab.mjs jalankan <label>     # berbayar: beberapa build + juri buta; lalu `banding <A> <B>`
```

## Struktur

```
src/              UI React
server/           server lokal (handler.mjs, vdj.mjs) dan tesnya
.claude/skills/   vdj, vdj-research, vdj-ux, vdj-ui, vdj-jury, vibe-feedback
bench/            benchmark dan A/B
design-system/    design system aplikasi ini (graphite + lime, Geist)
workspace/        data project (diabaikan git)
```

## Keamanan dan batasan

- Server hanya di `127.0.0.1`, menolak lintas-origin; brain menulis hanya di folder project aktif.
- Satu run brain pada satu waktu. Diuji di Windows 11; macOS dan Linux belum diuji penuh.
- Skor kritikus adalah perkiraan, dan derau antarpenilaian sekitar 0,5.
