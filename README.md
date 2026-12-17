<div align="center">

> **Catatan:** motor lama `dk-*` (Design Knowledge) sudah dihapus dari repo; motor desain sekarang skill `vdj*` (lihat docs/VDJ-V3-STATUS.md dan docs/VDJ-BENCHMARK.md). Bagian di bawah yang menyebut `dk-*`, scan.py atau HF1-HF15 menjelaskan motor lama dan perlu ditulis ulang.


# VibeDesign

**Ceritakan bisnismu lewat chat. Dapatkan halaman atau mockup yang desainnya diambil dari data, diaudit di browser sungguhan, dan tersimpan di PC-mu.**

![Node](https://img.shields.io/badge/Node-22%2B-5FA04E?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-38BDF8?logo=tailwindcss&logoColor=white)
![Brain](https://img.shields.io/badge/brain-Claude%20Code%20CLI-D4FF3A?labelColor=111312)
![Local first](https://img.shields.io/badge/local--first-data%20di%20PC%20kamu-111312)

<img src="docs/percobaan-2-grill/08.jpg" alt="Workspace VibeDesign dengan kartu pertanyaan mode Grill" width="880">

</div>

---

## Apa ini?

VibeDesign adalah **harness desain lokal**. Kamu menulis satu kalimat ("buatin mockup aplikasi semacam RT Pintar"), lalu sebuah *brain* (Claude Code CLI) bekerja di balik layar:

1. memanggil **semua skill** Design Knowledge (`dk-*`: 191 produk, 80 gaya, 32 palet, 43 resep komposisi, 57 preset motion, 205 aturan UX, 206 font),
2. **meriset 3 kompetitor atau lebih** (WebSearch, WebFetch, `sitescan.py`) dan menulis `RESEARCH.md`,
3. mengambil palet, font, resep komposisi, motion, dan aturan UX dari **data** lewat `search.py`, bukan dari ingatan model,
4. menulis satu file HTML mandiri ke folder project, lengkap dengan **motion** dan blok `prefers-reduced-motion`,
5. **mengukur hasilnya di browser asli** (overflow, kontras, tap target, kontrol mati) dan memperbaikinya,
6. **diperiksa otomatis oleh server**: skill yang terlewat, referensi yang tidak dibaca, atau gerbang `scan.py` yang gagal membuat brain disuruh memperbaiki (sampai 2 putaran),
7. melaporkan apa yang sudah dan belum dicek, tanpa mengarang.

Semuanya berjalan di PC-mu. Tidak ada akun, tidak ada cloud milik VibeDesign.

## Fitur

| | |
|---|---|
| **Home berisi daftar project** | Grid kartu dengan thumbnail `landing.html` asli, dimuat **lazy** (berhalaman 12 project, thumbnail baru diambil saat mendekati layar). |
| **Workspace per project** | Tiap project punya folder, riwayat chat, dan sesi brain sendiri. Tree file bisa dilipat, **Upload Folder** mengunggah folder dari komputermu ke project (di HP: tombol **Simpan ke HP** mengunduh `.zip`). |
| **Chat yang rapi** | Markdown (paragraf, daftar, **tebal**, `kode`), plus bagian **Proses** yang bisa dilipat seperti Claude: terbuka saat bekerja, ringkas saat selesai. |
| **Mode Grill** | Wawancara **per ronde** memakai sistem pohon keputusan (skill grilling Matt Pocock): tiap ronde menanyakan seluruh frontier keputusan, tiap pertanyaan punya rekomendasi (**"Pilihan gue"**), fakta dicari brain sendiri (web, `sitescan`), dan baru membangun setelah kamu mengonfirmasi pemahaman bersama. Tidak dibatasi 4 pertanyaan. |
| **Perintah `/`** | `/model`, `/effort`, `/jalur`, `/new`, `/usage`, `/help` dengan palet yang bisa dinavigasi keyboard. `/usage` menampilkan kuota paket Claude (5 jam, mingguan) dan token per model. |
| **Brain Claude Code CLI** | Login akun Claude, tanpa API key. Default: Sonnet 5.5, effort medium. Settings dibagi tab Brain, Koneksi, dan Umum. |
| **Skill VibeDesign selalu aktif** | 11 modul `dk-*` jadi satu kartu yang tidak bisa dimatikan. Skill tambahan bisa dipasang dari GitHub dengan validasi. |
| **Audit nyata** | `scan.py` (Hard-Fail HF1-HF12, termasuk gerbang **gerak**, placeholder, Signature Visual, riset) + `shotcheck.py` (Playwright dengan Chrome yang sudah terpasang) mengukur halaman di 1280px dan 390px. |
| **Dark dan light** | Graphite + lime, font Geist. Fokus hanya satu ring di wadah input. |

## Cara kerja

```mermaid
flowchart LR
  U[Kamu: satu kalimat] --> G{Mode}
  G -- Grill --> Q[Ronde pertanyaan: seluruh frontier + rekomendasi]
  Q --> A[Kamu menjawab, pohon dihitung ulang, ronde berikutnya]
  A --> K[Konfirmasi pemahaman bersama]
  K --> B
  G -- Auto --> B[Panggil semua skill dk-*]
  B --> R[Riset 3+ kompetitor: RESEARCH.md]
  R --> S[search.py: resep, motion, UX, palet, font dari data]
  S --> W[Tulis landing.html + motion]
  W --> C[scan.py HF1-HF12 + shotcheck.py di Chrome]
  C --> V{Server memeriksa}
  V -- gagal --> B
  V -- lolos --> F[Laporkan hasil ukur]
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
- [Claude Code CLI](https://claude.com/claude-code) dengan akun Claude (langkah di bawah)

```bash
git clone https://github.com/mfahmifauzii-ui/VibeDesign.git
cd VibeDesign
npm install
pip install playwright     # hanya untuk audit visual
npm run dev
```

**Menghubungkan Claude (sekali saja)**

1. Pasang Claude Code CLI: `npm install -g @anthropic-ai/claude-code`
2. Tutup dan buka lagi terminal, lalu cek dengan `claude --version`.
3. Di aplikasi, klik **Hubungkan Claude** lalu **Hubungkan dengan Claude** dan selesaikan login di browser. Atau jalankan `claude auth login` di terminal.

Kalau CLI belum terpasang, dialog akan menampilkan perintah instalasi di atas. Server mencari CLI di lokasi umum (npm global, `~/.local/bin`, `/usr/local/bin`), jadi tidak perlu restart setelah memasangnya. Untuk lokasi lain, isi variabel `CLAUDE_BIN` dengan path ke `claude`/`claude.exe`.

Buka `http://localhost:5173`. Satu perintah menjalankan UI dan server lokal.

**Menghubungkan brain**

- **Claude:** klik **Hubungkan Claude** di header (atau Settings). Server menjalankan `claude auth login`, kamu login lewat browser, dan aplikasi tidak pernah memegang token.

**Tes**

```bash
npm test      # server: project, migrasi, izin path, upload, pratinjau, prompt sistem, gerbang proses. Tanpa jaringan dan tanpa biaya.
python .claude/skills/dk-core/scripts/selftest.py   # data dan skill (set DK_CHROME ke chrome.exe agar tes browser ikut jalan)
python .claude/skills/dk-core/scripts/selftest.py --data   # hanya data CSV dan dokumen, tanpa browser (cepat)
python .claude/skills/dk-industry/scripts/benchmark.py report   # industri mana yang sudah berbenchmark brand nyata
```

## Perintah di chat

| Perintah | Fungsi |
|---|---|
| `/model` | Ganti model Claude |
| `/effort` | `low`, `medium`, `high`, `xhigh`, `max` |
| `/jalur` | `penuh` (riset 3 kompetitor ber-bukti, default) atau `menengah` (riset 1-2 kompetitor, 7 skill wajib; gerbang anti-monoton tetap) |
| `/new` | Mulai sesi baru, lupakan konteks chat |
| `/usage` | Kuota paket Claude + pemakaian token per model (hari ini, 7 hari, 30 hari) |
| `/help` | Daftar perintah |

## Cara brain dipaksa mengikuti semua skill

Aturan yang hanya tertulis di dokumen gampang dilewati, jadi tiap langkah punya keluaran yang diperiksa:

| Langkah | Keluaran | Yang memeriksa |
|---|---|---|
| Skill trace | Tool Skill dipanggil untuk 10 skill `dk-*` + 4 referensi dibaca | server (dari aliran tool_use) |
| Riset | `RESEARCH.md` berisi >= 3 kompetitor, 4D + tipografi, tingkat sumber | `scan.py` HF12 |
| Konsep | Semua `(isi ...)` di `MASTER.md` terisi | `scan.py` HF10 |
| Signature Visual | Elemen `data-signature` di layar pertama | `scan.py` HF11 |
| Motion | >= 3 transition, animasi masuk, blok `prefers-reduced-motion` | `scan.py` HF9 |
| Komposisi, UX, aset | Dipilih script dari `recipes.csv`, `ux-guidelines.csv`, `objects.csv`, `motion-sets.csv` | `search.py --design-system` |

Jalur menengah menurunkan ambang riset saja (HF12 >= 1 kompetitor, HF13 >= 1 keputusan, HF14 >= 1 gambar, 7 skill wajib); HF9-HF11 tetap penuh.

Variasi tidak boleh mengorbankan kecocokan: `dk-core/scripts/coherence.py` memberi skor tiap pasangan palet x suara tipe terhadap gaya terpilih (kecocokan industri, warna utama `color_mood`, nada palet vs keseriusan produk, suhu gaya vs palet, suara yang memang untuk gaya itu). Seed hanya berputar di antara pasangan yang koheren. `dk-audit/scripts/diversity.py` mengukur kemiripan antarhalaman (warna, font, bentuk section, radius, screenshot) atau antarbrief (`--demo`), supaya monoton lintas proyek bisa diukur.

Setelah brain selesai, server menjalankan `scan.py` dan memeriksa skill trace. Bila ada yang gagal, brain disuruh memperbaiki (maksimal 2 putaran); sisa masalah dilaporkan apa adanya.

## Skill Design Knowledge (`dk-*`)

Otak desainnya ada di `.claude/skills/` dan dihitung langsung dari file CSV, bukan angka tulisan tangan:

| Modul | Isi |
|---|---|
| `dk-industry` | 191 produk, palet, penalaran, dan 35 pola landing page |
| `dk-style` | 80 gaya, 32 arketipe palet, objek aset per kategori |
| `dk-typography` | 206 Google Fonts, aturan serif per segmen, `fontpick.py` |
| `dk-ux` | 205 panduan UX |
| `dk-motion-charts-icons` | 57 motion, 25 grafik, 112 ikon, 5 adegan scroll |
| `dk-stack` | 24 stack |
| `dk-audit` | Hard-Fail, rubrik, `scan.py`, `shotcheck.py`, `tastecheck.py` |
| `dk-core` `dk-tokens` `dk-competitor` `dk-revamp` | Orkestrasi + 43 resep komposisi, token, riset kompetitor 4D, revamp situs lama |

## Struktur

```
VibeDesign/
├─ src/                 UI React: Home, Workspace, Chat, AskQuestion, SettingsPanel
├─ server/
│  ├─ handler.mjs       Server lokal: project, file, skill, brain, chat (stream)
│  └─ test-server.mjs   Tes server (npm test)
├─ .claude/skills/      Skill dk-* (Design Knowledge)
├─ design-system/       Design system aplikasi ini (graphite + lime, Geist)
├─ docs/                Screenshot hasil uji end to end
└─ workspace/           Data kamu (diabaikan git): <project>/ + .harness/
```

## Keamanan dan privasi

- **Local-first.** Project dan riwayat chat tersimpan di `workspace/` di PC-mu. Folder itu ada di `.gitignore`.
- Server hanya bind ke `127.0.0.1` dan menolak request lintas-origin.
- Semua path dikunci ke folder project. Brain hanya boleh menulis di folder project aktif, dan hanya menjalankan skrip dari daftar-putih (`search`, `fontpick`, `sitescan`, `scan`, `shotcheck`, `tastecheck`). Untuk riset ia boleh memakai WebSearch dan WebFetch (hanya membaca). Mode Grill tidak diberi izin tulis sama sekali.
- Kuota paket Claude di `/usage` dibaca server memakai token login Claude di komputermu lewat endpoint internal Anthropic yang tidak terdokumentasi. Token tidak dikirim ke browser atau ditulis ke log; bila endpoint berubah, tampilannya turun ke "tidak tersedia".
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

Dibuat dengan Claude Code. Skill Design Knowledge v16.

</div>
