<div align="center">

# VibeDesign

**Ceritakan bisnismu lewat chat. Dapatkan halaman atau mockup yang desainnya diambil dari data, diaudit di browser sungguhan, dan tersimpan di PC-mu.**

![Node](https://img.shields.io/badge/Node-22%2B-5FA04E?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38BDF8?logo=tailwindcss&logoColor=white)
![Brain](https://img.shields.io/badge/brain-Claude%20CLI%20%7C%20Gemini%20API-D4FF3A?labelColor=111312)
![Local first](https://img.shields.io/badge/local--first-data%20di%20PC%20kamu-111312)

<img src="docs/percobaan-2-grill/08.jpg" alt="Workspace VibeDesign dengan kartu pertanyaan mode Grill" width="880">

</div>

---

## Apa ini?

VibeDesign adalah **harness desain lokal**. Kamu menulis satu kalimat ("buatin mockup aplikasi semacam RT Pintar"), lalu sebuah *brain* (Claude Code CLI atau Gemini API) bekerja di balik layar:

1. membaca skill **Design Knowledge** (`dk-*`) yang berisi 105 produk, 42 gaya, 206 font, dan aturan UX,
2. mengambil palet, font, dan pola halaman dari **data**, bukan dari ingatan model,
3. menulis satu file HTML mandiri ke folder project,
4. **mengukur hasilnya di browser asli** (overflow, kontras, tap target, kontrol mati) dan memperbaikinya,
5. melaporkan apa yang sudah dan belum dicek, tanpa mengarang.

Semuanya berjalan di PC-mu. Tidak ada akun, tidak ada cloud milik VibeDesign.

## Fitur

| | |
|---|---|
| **Home berisi daftar project** | Grid kartu dengan thumbnail `landing.html` asli, dimuat **lazy** (berhalaman 12 project, thumbnail baru diambil saat mendekati layar). |
| **Workspace per project** | Tiap project punya folder, riwayat chat, dan sesi brain sendiri. Tree file bisa dilipat, **Open Folder** membuka Explorer (di HP: unduh `.zip`). |
| **Chat yang rapi** | Markdown (paragraf, daftar, **tebal**, `kode`), plus bagian **Proses** yang bisa dilipat seperti Claude: terbuka saat bekerja, ringkas saat selesai. |
| **Mode Grill** | Brain bertanya dulu lewat kartu pilihan. Hanya satu opsi yang berlabel **"Pilihan gue"**, tidak ada label negatif. Ada "Lainnya" untuk jawaban sendiri. |
| **Perintah `/`** | `/model`, `/effort`, `/new`, `/help` dengan palet yang bisa dinavigasi keyboard. |
| **Dua brain** | **Claude Code CLI** (login akun Claude, tanpa API key) atau **Gemini API** (API key sendiri). Default: Sonnet 5.5, effort medium. |
| **Skill VibeDesign selalu aktif** | 11 modul `dk-*` jadi satu kartu yang tidak bisa dimatikan. Skill tambahan bisa dipasang dari GitHub dengan validasi. |
| **Audit nyata** | `scan.py` + `shotcheck.py` (Playwright dengan Chrome yang sudah terpasang) mengukur halaman di 1280px dan 390px. |
| **Dark dan light** | Graphite + lime, font Geist. Fokus hanya satu ring di wadah input. |

## Cara kerja

```mermaid
flowchart LR
  U[Kamu: satu kalimat] --> G{Mode}
  G -- Grill --> Q[Brain mengajukan 3-4 pertanyaan]
  Q --> A[Kamu memilih jawaban]
  G -- Auto --> B
  A --> B[Brain membaca skill dk-*]
  B --> S[search.py: palet, font, pola dari data]
  S --> W[Tulis landing.html di folder project]
  W --> C[scan.py + shotcheck.py di Chrome]
  C --> F[Perbaiki lalu laporkan hasil ukur]
```

## Tampilan

<table>
<tr>
<td width="50%"><b>Home</b><br><img src="docs/percobaan-2-grill/01.jpg" alt="Home berisi daftar project"></td>
<td width="50%"><b>Workspace: tree file, jejak langkah brain, preview</b><br><img src="docs/percobaan-1-auto/07-selesai-chat-tree-preview.jpg" alt="Workspace dengan tree file dan preview"></td>
</tr>
<tr>
<td><b>Mode Grill: multi-pilih</b><br><img src="docs/percobaan-2-grill/11.jpg" alt="Pertanyaan multi pilih"></td>
<td><b>Hasil: halaman yang dibuat brain</b><br><img src="docs/percobaan-1-auto/08-landing-hero.jpg" alt="Landing page VibeDesign hasil generate"></td>
</tr>
</table>

## Mulai cepat

**Kebutuhan**

- Node.js 22 atau lebih baru
- Python 3 (menjalankan skrip skill `dk-*`)
- Google Chrome (dipakai audit `shotcheck.py`, tidak perlu mengunduh Chromium)
- Salah satu brain: [Claude Code CLI](https://claude.com/claude-code) dengan akun Claude, atau API key Gemini dari [AI Studio](https://aistudio.google.com/api-keys)

```bash
git clone https://github.com/mfahmifauzii-ui/VibeDesign.git
cd VibeDesign
npm install
pip install playwright     # hanya untuk audit visual
npm run dev
```

Buka `http://localhost:5173`. Satu perintah menjalankan UI dan server lokal.

**Menghubungkan brain**

- **Claude:** klik **Hubungkan Claude** di header (atau Settings). Server menjalankan `claude auth login`, kamu login lewat browser, dan aplikasi tidak pernah memegang token.
- **Gemini:** Settings, tempel API key, **Uji & simpan**. Pengujian hanya meminta daftar model, tanpa biaya generate. Pilih model dari dropdown atau `/model`.

**Tes**

```bash
npm test      # server Gemini palsu: brain, project, migrasi, izin path, retry. Tanpa jaringan dan tanpa biaya.
```

## Perintah di chat

| Perintah | Fungsi |
|---|---|
| `/model` | Ganti model (Claude, atau Gemini kalau key sudah ada) |
| `/effort` | `low`, `medium`, `high`, `xhigh`, `max` |
| `/new` | Mulai sesi baru, lupakan konteks chat |
| `/help` | Daftar perintah |

## Pilihan brain

| | Claude Code CLI | Gemini API |
|---|---|---|
| Akses | Login akun Claude lewat browser | API key sendiri |
| Biaya | Memakai kuota langganan | Ditagih per pemakaian di akun Google |
| Loop agen | Dikerjakan CLI (cache, streaming) | Disusun VibeDesign (function calling, retry 429/500/503/504, timeout 120 detik) |
| Kecepatan | Cepat | Bergantung model; `gemini-3.5-flash-lite` cepat, `gemini-3.5-flash` terasa lambat |

> Gemini CLI tidak lagi bisa dipakai akun individu sejak 18 Juni 2026 (diganti Antigravity), jadi Gemini hanya lewat API key.

## Skill Design Knowledge (`dk-*`)

Otak desainnya ada di `.claude/skills/` dan dihitung langsung dari file CSV, bukan angka tulisan tangan:

| Modul | Isi |
|---|---|
| `dk-industry` | 105 produk, palet, penalaran, dan 35 pola landing page |
| `dk-style` | 42 gaya + 16 arketipe palet |
| `dk-typography` | 206 Google Fonts, aturan serif per segmen, `fontpick.py` |
| `dk-ux` | 66 panduan UX |
| `dk-motion-charts-icons` | 20 motion, 25 grafik, 60 ikon |
| `dk-stack` | 22 stack |
| `dk-audit` | Hard-Fail, rubrik, `scan.py`, `shotcheck.py`, `tastecheck.py` |
| `dk-core` `dk-tokens` `dk-competitor` `dk-revamp` | Orkestrasi, token, riset kompetitor, revamp situs lama |

## Struktur

```
VibeDesign/
├─ src/                 UI React: Home, Workspace, Chat, AskQuestion, SettingsPanel
├─ server/
│  ├─ handler.mjs       Server lokal: project, file, skill, brain, chat (stream)
│  ├─ gemini.mjs        Agent loop Gemini (function calling)
│  └─ test-gemini.mjs   Tes server (npm test)
├─ .claude/skills/      Skill dk-* (Design Knowledge)
├─ design-system/       Design system aplikasi ini (graphite + lime, Geist)
├─ docs/                Screenshot hasil uji end to end
└─ workspace/           Data kamu (diabaikan git): <project>/ + .harness/
```

## Keamanan dan privasi

- **Local-first.** Project, riwayat chat, dan API key tersimpan di `workspace/` di PC-mu. Folder itu ada di `.gitignore`.
- Server hanya bind ke `127.0.0.1` dan menolak request lintas-origin.
- Semua path dikunci ke folder project. Brain hanya boleh menulis di folder project aktif, dan hanya menjalankan skrip dari daftar-putih (`search`, `fontpick`, `scan`, `shotcheck`, `tastecheck`).
- API key Gemini tidak pernah dikirim balik ke browser. File `secrets.json` **tidak terenkripsi**, jadi jangan membagikan folder `workspace/`.
- Install skill dari GitHub hanya menerima `https://github.com/pemilik/repo`, menolak symlink dan repo terlalu besar, dan tidak pernah mengeksekusi kodenya.

## Batasan yang jujur

- Satu run brain pada satu waktu.
- Diuji di Windows 11. Pembukaan folder dan lokasi Chrome sudah memperhitungkan macOS dan Linux, tapi belum diuji di sana.
- Mengakses dari HP lewat WiFi belum ada (server sengaja hanya lokal; butuh login atau PIN dulu).
- Data `dk-industry` belum punya kategori komunitas (RT/warga), jadi `search.py` bisa salah menggolongkan dan brain perlu menimpanya.
- Brain tidak bisa "melihat" estetika; `shotcheck` hanya mengukur yang terukur. Lihat hasilnya sendiri.

## Rencana

Lihat [PLAN.md](PLAN.md) untuk tahapan build dan keputusan arsitekturnya.

---

<div align="center">

Dibuat dengan Claude Code. Skill Design Knowledge v15.

</div>
