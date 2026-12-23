# VDJ v3: status dan serah-terima (2026-12-22)

Dokumen ini ringkasan agar konteks tidak hilang. Riset dan alasan keputusan ada di `docs/VDJ-V3-RISET.md`.

## 1. Tujuan

Skill untuk membuat **mockup klien** (website, landing, portofolio, web app, CMS, dashboard, layar mobile 390px) yang terlihat dibuat manusia, bukan AI. Gambar AI dan nama/angka karangan yang masuk akal diperbolehkan. Bukan situs produksi.

Jalur default sejak 22 Des 2026: `menengah` (uji 9 build: skor 6,09 vs 6,14, tanda AI 9,4 vs 14,1, US$0,51 vs 0,76, 5,7 vs 9,5 menit; docs/VDJ-BENCHMARK.md). `penuh`/`flagship` untuk kerjaan yang butuh kritikus. `lint.mjs` memberi WARN pola "buatan AI" (faq-akordeon, langkah-bernomor, font-pasaran, gelap-penuh, garis-aksen); dampak terpisahnya ke skor belum diukur. Undian `font.mjs pair` tidak menawarkan font pasaran.

## 2. Struktur

```
.claude/skills/
  vdj/            router (urutan dan kapan melewati langkah)
  vdj-research/   fakta industri (CSV dari DK + UUPM) + amati 2-3 situs nyata   -> .vdj/research.md
  vdj-ux/         layar, alur, state, aturan UX (378 aturan); kit cms (HTML/CSS/JS), mobile390, react-cms (hanya bila diminta) -> .vdj/ux.md
  vdj-ui/         konsep, copy, gambar lalu palet, tipografi, layout, gerak, bangun, periksa   -> .vdj/design.md + halaman
  vdj-jury/       kritikus buta: bukti (tangkapan, lint, teks) -> kartu skor
server/vdj.mjs    motor vdj untuk brain (prompt, izin alat, gerbang, kritikus independen)
server/handler.mjs  server lokal, chat, gerbang, kritikus
```
Berkas serah-terima antar skill: `.vdj/research.md`, `.vdj/ux.md`, `.vdj/design.md` (di folder proyek), `.jury/` (bukti dan kartu skor).

Skrip utama (jalankan dari akar repo dengan node):
- `vdj-research/scripts/industri.mjs "<brief>"`, `amati.mjs <url...> --out research`
- `vdj-ux/scripts/ux.mjs "<kata>" [--platform web|app]`
- `vdj-ui/scripts/territory.mjs --brief "<brief>" [--mode operate]` (undian 2 dari 5 wilayah ide + pola layout), `font.mjs search|google|fontshare`, `assets.mjs gen "<prompt>" --out img/x.jpg --steps 4 --project <dir>`, `shots.mjs <halaman|folder|URL> --out <dir> [--hash #rute]`, `probe.mjs`, `lint.mjs <halaman|folder|URL>`
- `vdj-jury/scripts/bukti.mjs <halaman|folder|URL> --nama x --out .jury [--rute ...]` (rute #hash otomatis terdeteksi)
- Data CSV dibangun ulang dengan `vdj-research/scripts/bangun-data.py` dan `vdj-ux/scripts/bangun-data.py`.

## 3. Alur

`vdj` memilih mode (persuade, experience, operate, read) lalu: vdj-research -> (vdj-ux untuk operate/app) -> vdj-ui (konsep tiga ide dari wilayah berbeda, copy, gambar lalu palet, sistem seni, bangun statis dulu lalu gerak, periksa dua putaran) -> kritikus independen.

Prinsip yang terbukti di uji: konsep dan satu variabel driver dulu, bukan aturan; gambar dulu baru palet (palet diturunkan dari gambar); layout statis lengkap sebelum gerak; tangkapan harus per layar; data industri hanya masukan (UUPM sebagai sumber gaya menghasilkan halaman seperti template).

## 4. Dua lingkaran perbaikan (bagaimana sistem "jadi lebih baik")

**Lingkaran dalam (otomatis, per proyek):** brain membangun -> gerbang server (skill trace, `.vdj/research.md`, `.vdj/design.md`, `lint.mjs` 0 FAIL termasuk 390 dan tiap rute #hash) -> kritikus independen dijalankan server (`claude -p` baru, hanya bukti, folder sementara di luar repo) -> bila total < ambang (penuh 6,5; flagship 7,5) atau ada kriteria < 5: satu putaran perbaikan oleh brain -> penilaian ulang. Kartu di `<proyek>/.jury/server/kartu-skor.md`. Ini memperbaiki **satu proyek**, tidak mengubah skill.

**Lingkaran luar (manual, belum otomatis):** temuan kritikus yang berulang diubah menjadi perubahan di skill. Contoh yang sudah terjadi: tabel terpotong di mobile -> kit `cms` dapat layout mobile + `lint.mjs` aturan `tabel-mobile`; garis samping tebal -> aturan `side-stripe`; skor sendiri terlalu tinggi 1,3 -> kritikus dipindah ke server; kerangka mirip antar proyek -> `territory.mjs` mengundi pola layout. Data pendukung: `.jury/kalibrasi.csv` (di proyek) dan tombol Setujui Desain (`learn.approve` -> `vibe-feedback`). **Belum ada** otomatisasi yang mengubah skill dari temuan kritikus; itu dikerjakan manual (lihat backlog).

## 5. Server dan aplikasi

- Halaman vdj dipratinjau lewat server pratinjau di jalur `/site/` (JS dan berkas lokal jalan), bukan srcDoc tanpa script. App React: `app/dist`.
- Proyek app (`app/package.json`) dihitung punya hasil jadi; lint memeriksa `app/dist` (disajikan otomatis oleh skrip).
- CMS/dashboard default HTML/CSS/JS biasa (kit `vdj-ux/kit/cms`), React hanya bila pengguna menyebut React (terlalu boros token).
- Tes: `npm test` (tanpa biaya). Tes mencakup prompt, izin alat, gerbang berkas, pratinjau situs, parsing kritikus.

## 6. Hasil uji nyata (CMS redaksi "Suara Kampung", brief yang sama)

| Build | Cara | Biaya | Penilaian |
|---|---|---|---|
| 1 | React, motor vdj | ~US$2,10, 113 alat, ~14 mnt | skor sendiri 7,4 |
| 2 | HTML, kit cms lama | ~US$1,36, 71 alat, ~8,7 mnt | skor sendiri 7,5; **kritikus buta 6,2** (mobile rusak) |
| 3 | HTML, kit cms mobile + lint mobile + kritikus server | ~US$2,2 (build + kritikus), 85 alat | **kritikus independen 7,1** |

Halaman uji lain (barbershop, perbandingan UUPM vs Awwwards vs VDJ slice, Kasirku) ada di `workspace/` (diabaikan git). Perbandingan: metode Awwwards (konsep + driver) jauh di atas UUPM (hasil bergaya template SaaS).

## 7. Kenapa mahal, dan cara menekan

Sumber biaya (token masuk 5,9 juta, keluar 73 ribu pada build 3): (1) ~85 putaran alat, tiap putaran mengirim ulang seluruh konteks (cache murah tapi menumpuk); (2) tiap tangkapan layar yang dibaca tinggal di konteks untuk semua putaran berikutnya; (3) membaca skill dan referensi; (4) menulis halaman besar (output paling mahal per token); (5) kritikus membaca 20+ gambar (~90 ribu token). Perbandingan lama: build motor dk rata-rata ~US$1 per run (landing, bukan CMS).

Cara menekan (belum dikerjakan, lihat backlog): jalur `menengah` (tanpa kritikus, riset ringan); batasi putaran tangkapan dan perkecil gambar yang dibaca brain; kit yang lebih lengkap supaya brain menulis lebih sedikit; effort `low` untuk kritikus; hanya tangkap rute yang berubah pada revisi.

## 8. Belum teruji / backlog (berurutan)

1. Perbaikan bagian 14 sudah diukur dan belum terbukti menaikkan skor (hasil di bagian 15). Ambang kritikus dibalikin ke 6,5 (dugaan penyebab biaya naik: lebih banyak putaran perbaikan); versi ini belum diukur.
2. Biaya putaran perbaikan kritikus (kira-kira n=1 lama US$1,4-1,6 lewat resume, sesi baru belum diukur).
3. Lingkaran luar: ubah temuan kritikus berulang menjadi usulan perubahan skill (`.jury/kalibrasi.csv`).
4. Operate: beranda desktop bisa masih terasa dasbor umum; pil status tiga warna menambah derau; halaman sekunder cenderung generik.
5. Persuade dan experience lewat server sudah diuji sedikit (docs/VDJ-BENCHMARK.md); kalibrasi skor mockup masih tipis.
6. Tombol "Unduh HTML" hanya untuk halaman srcDoc lama; halaman vdj belum bisa diunduh.

## 9. Gotcha lingkungan (hemat waktu)

- Alat `Bash`/Python menghapus atau mengubah backslash dalam heredoc: tulis regex JS dengan alat Edit/Write, atau pakai `chr(92)` di Python.
- Penampil gambar menyimpan cache per path: simpan tangkapan ke direktori baru tiap putaran.
- Tangkapan layar harus per layar (`shots.mjs`); halaman setinggi seluruh dokumen merusak `100svh`.
- `file://` memblokir modul ES dan membuat `cssRules` stylesheet eksternal tidak terbaca: lint membaca CSS dari disk dan menyajikan folder lewat server lokal.
- Gambar AI: default `assets.mjs` 1 step (draf, hemat kuota); pakai `--steps 4` untuk mockup klien. Potong tulisan ngawai di gambar.
- Chrome/Edge harus ada (`VDJ_CHROME` bila tidak terdeteksi).

## 10. Pembaruan 2026-12-17 (biaya, benchmark)
- Biaya dan benchmark head-to-head: docs/VDJ-BENCHMARK.md. Selisih antarpeserta kecil, n=1; belum ada klaim "bersaing" yang kuat. Alat: `bench/run-build.mjs`, env `VDJ_USAGE_LOG`, `shots.mjs --max` dan `--hash`, `capShots`, putaran perbaikan kritikus lewat sesi baru.

## 11. Pembaruan 2026-12-18 (font, layout, tag industri)
- Font: `vdj-ui/data/pasangan-font.csv` (116 pasangan bertag industri dan mood) dan `font.csv` (149 font tervalidasi, kolom `bobot`). Undian: `vdj-ui/scripts/font.mjs pair --brief ... --project <dir>`; pilihan disimpan di `.vdj/font.json`; font proyek lain di `workspace/` dihindari.
- Layout: `vdj-research/data/layout-referensi.csv` (42 situs nyata; kolom `kelas` `awwwards` hanya bila terverifikasi) dan alat `vdj-research/scripts/struktur.mjs` (bedah kerangka situs + `full.png`). Undian: `vdj-research/scripts/layout.mjs`; pilihan di `.vdj/layout.json`. Pola layout acak di `territory.mjs` dihapus untuk persuade/experience (tetap ada untuk operate).
- Server menolak proyek persuade/experience tanpa `.vdj/font.json` dan `.vdj/layout.json` (atau alasan "menyimpang" di design.md).
- Tag industri: `vdj-research/data/industri-tag.csv` memetakan 385 industri ke 34 tag; `scripts/lib/industri-kw.mjs` mencocokkan brief ke baris industri (bobot kata langka) lalu ke tag; dipakai font.mjs dan layout.mjs.
- Awwwards tidak bisa dibuka dari lingkungan cloud (koneksi di-reset); referensi dicari lewat pencarian web dan situsnya diamati langsung. Situs virtual-scroll atau pemblokir bot (Badrutt's, Six Senses, Obys, Active Theory, dll.) belum bisa dibedah otomatis.

## 12. Pembaruan 2026-12-22 (hemat token)
- Default brain effort `low` (flagship minimal `medium`); kritikus `low` di luar flagship; brain, kritikus, dan jalur belajar dijalankan dengan `--setting-sources project,local --strict-mcp-config` (konteks tetap 32,4k -> 23,4k token).
- `shots.mjs`/`bukti.mjs --scale 0.6` mengecilkan tangkapan desktop (mobile tetap penuh); jatah gambar kritikus 12 (flagship 16).
- `vdj/scripts/ref.mjs`: referensi skill dibaca per bagian (`ref.mjs vdj-ui konsep#metode`), lint tautan di `npm test`. Pada build nyata brain tidak membaca referensi sama sekali, jadi dampaknya belum terukur.
- `assets.mjs`: di lingkungan cloud (token `proxy`) dijalankan ulang dengan `NODE_USE_ENV_PROXY=1`; sebelumnya gambar AI gagal 401.
- Hasil: landing Kopi Lereng US$0,96 -> US$0,68 (lihat docs/VDJ-BENCHMARK.md, bagian Hemat token). Sisa: kit landing (base.css, kerangka, fondasi.js) untuk memangkas output boilerplate, brief sekali di `.vdj/brief.txt`.

## 13. Pembaruan 2026-12-22 (pustaka UI luar, referensi, kit CMS)
- Ditambah `vdj-ui/references/komponen.md`: sembilan pustaka UI (beUI, Liquid Glass UI, Transitions.dev, EvilCharts, BoardUI, Bencho, Arc UI, Kobra, HorizonX) dengan lisensi dari halaman resmi (22 Des 2026), kapan masuk akal, kapan tidak, dan pola teramati. Pola dipelajari, kode tidak disalin. Bencho: lisensi tidak terbaca, hanya idenya. Berbayar atau tier personal-only tidak dipakai tanpa izin pengguna.
- Ditambah `vdj-ui/references/mikro-interaksi.md`: katalog pola input, navigasi, data, kartu, UI agen, dan cara situs-situs itu menyajikan komponen.
- `vdj-research/data/referensi.csv`: 9 baris industri `component-library` (diamati dengan `amati.mjs`).
- Aturan glass/gradien tidak lagi dilarang mutlak (`CLAUDE.md`); `kapan-dipakai.csv` memuat kapan glass/liquid glass masuk akal.
- Kit `vdj-ux/kit/cms`: `h1` per rute lewat `data-judul` pada `.view` dan halaman mulai dari atas; `.shell` mobile `grid-template-rows:auto 1fr` (sebelumnya sisa tinggi dibagi ke baris nav sehingga ada celah di bawah bilah atas). `shots.mjs` memaksa scroll instan.
- Uji nyata: dasbor keuangan kedai kopi (operate, jalur menengah), tiga juri buta: 7,1 -> 6,8 -> 7,1. Selisih ada dalam variasi antar kritikus, jadi **manfaat referensi baru terhadap skor belum terbukti**. Perbaikan putaran 1 sendiri menambah dua masalah (panel `sticky` menimpa tabel, label grafik mobile bertabrakan).
- Sisa dari uji (belum ditangani di skill): sorotan `.p-acara--kini` meluber melewati gutter karena margin negatif; halaman sekunder (Pengingat) cenderung generik; pil status tiga warna menambah derau.
- Backlog baru: (a) uji A/B satu brief dengan dan tanpa referensi baru, kritikus yang sama; (b) selesai 22 Des: `amati.mjs --gerak` (modul `lib/gerak.mjs`, pointer di `lib/cdp.mjs`) merekam Web Animations, deklarasi transition, selisih gaya saat hover, dan 4 bingkai; angka dari 7 pustaka masuk `vdj-ui/references/gerak.md`. Batas: gerak rAF/GSAP/skrol tidak terpantau; (c) selesai 22 Des: `layout-referensi.csv` +4 situs brand (resend, plausible, cal, supabase; superhuman dilewati karena tangkapannya belum dilihat, posthog diblokir) dan pola dokumentasi komponen dicatat di `komponen.md`.

## 14. Pembaruan 2026-12-22 (perbaikan dari tinjauan skill)
- `territory.mjs` mencetak "CATATAN POLA" (ringkasan `gerak` dan `mikro-interaksi`), karena brain jarang membuka `references/`.
- `vdj-jury/scripts/keadaan.mjs` (dipanggil `bukti.mjs`): tangkapan dialog, menu mobile, detail item, galat form, `?state=kosong|galat`; maks 4 punya jatah sendiri di `capShots`. Hanya halaman lokal.
- Kit cms: `UI.sheet` (detail = lembar bawah di mobile), sorotan `.p-acara--kini` tidak meluber.
- Ambang kritikus jalur penuh 6,5 -> 7,2 (lalu dibalikin ke 6,5, lihat bagian 15).
- `bench/ab.mjs`: A/B beberapa sampel dengan vonis "dalam derau / lebih baik".
- Dibuang: sisa motor lama di server (prompt perbaikan masih menyuruh `scan.py`, mode grill menyebut skrip dk), arsip vdj v2, dokumen dan tangkapan lama.

## 15. Hasil A/B perbaikan bagian 14 (2026-12-22)
3 brief x 3 sampel, jalur penuh, juri buta yang sama (`bench/hasil/ab-*.json`).

| Brief | Sebelum (rerata, sd) | Sesudah (rerata, sd) | Vonis |
|---|---|---|---|
| persuade | 6,50 (0) | 6,67 (0,15) | dalam derau |
| operate | 6,33 (0,25) | 6,53 (0,15) | dalam derau |
| experience | 6,30 (0,52) | 6,53 (0,12) | dalam derau |

Gabungan +0,20 (SE 0,12): **dalam derau**, belum terbukti. Biaya build (termasuk kritikus server) US$6,81 -> US$9,48 per 9 build (+39%), waktu rerata 10,8 -> 14,5 menit. Batasan: n=3, satu model juri.

Tindak lanjut: ambang jalur penuh dibalikin ke 6,5; perbaikan lain dipertahankan.

## 16. Waktu build jalur menengah (2026-12-23)
- Perubahan: `periksa.mjs` (lint + tangkapan paralel, dua lebar di browser terpisah), `assets.mjs batch` (gambar dibuat bersamaan), Chrome diberi `--no-sandbox` saat root, `menengah` cukup satu putaran periksa, dokumen `.vdj` dan laporan akhir dipersingkat.
- Terukur (n=1 per brief, effort low): persuade 3,0, operate 2,7, experience 3,9 menit (experience termasuk ~1 menit putaran gerbang `layout --save`; prompt sudah ditambal, belum diukur ulang). Satu putaran periksa 61 -> 21-26 dtk dengan temuan yang sama.
- Belum sah: kuota gambar harian habis, jadi build persuade dan experience di atas tanpa gambar AI (perkiraan +10-20 dtk bila paralel). Jalur sukses `batch` baru diuji dengan respons tiruan. Skor mutu setelah perubahan ini belum diukur.
