# Jalur menengah + cek anti-AI (2026-12-22, n=3 per brief)

9 build (`vdj-menengah` di `bench/hasil/uji.json`), brief dan juri sama dengan uji di bawah. Sekaligus berisi lint pola AI dan undian font tanpa font pasaran.

| VDJ | total | persuade | operate | experience | slop | US$/build | menit |
|---|---|---|---|---|---|---|---|
| penuh | 6,14 | 6,50 | 6,03 | 5,90 | 14,1 | 0,76 | 9,5 |
| menengah | 6,09 | 6,30 | 5,93 | 6,03 | 9,4 | 0,51 | 5,7 |

Skor setara (tidak ada brief yang turun >= 0,3), tanda AI turun, 33% lebih murah, 40% lebih cepat. Tiga perubahan diuji bersamaan dan dijalankan di waktu berbeda dari baris `penuh`.

# Uji ulang head-to-head (2026-12-22, n=3 per sel, 2 juri)

45 build (`bench/uji.mjs`, data `bench/hasil/uji.json`): 3 brief x 3 sampel, pembuat Sonnet 5.5. VDJ memakai default produk (effort low, experience medium, jalur penuh); pembanding effort medium, dibangun di luar repo. Juri buta `claude-opus-5-5` dan `claude-sonnet-5-6` (rubrik netral), plus Design Slop Cop (tanda desain AI 0-100, makin kecil makin bagus).

| Peserta | total | persuade | operate | experience | slop | US$/build | menit |
|---|---|---|---|---|---|---|---|
| interface-design | 6,21 | 6,57 | 5,87 | 6,20 | 15,0 | 0,50 | 3,1 |
| VDJ | 6,14 | 6,50 | 6,03 | 5,90 | 14,1 | 0,76 | 9,5 |
| frontend-design | 6,11 | 6,27 | 5,97 | 6,08 | 15,8 | 0,37 | 2,2 |
| Impeccable | 6,11 | 6,50 | 5,57 | 6,27 | 15,1 | 0,67 | 3,6 |
| unslop | 5,76 | 5,97 | 5,62 | 5,68 | 7,0 | 0,50 | 2,7 |

- Empat teratas seri (selisih <= 0,10, galat baku ~0,1). VDJ tidak terbukti lebih baik, tetapi paling mahal dan paling lambat.
- unslop terendah di juri (terutama creativity 4,9) tetapi tanda AI paling sedikit. Ia skill perbaikan, di sini dipakai sesudah membangun.
- Batasan: juri sesama Claude; bukti tidak setara (rata-rata 12,2 tangkapan VDJ vs 9,8-11,2); VDJ punya gambar AI; 3 sampel.
- Biaya sekitar US$39 (build 25 + juri 14). Sempat terhenti limit 5 jam; build yang terpotong dibuang dan diulang.
- Benchmark 17 Des di bawah: folder pembanding berada di dalam repo sehingga memuat skill VDJ dan CLAUDE.md (terverifikasi 22 Des). Angkanya jangan dipakai.

# Benchmark head-to-head (2026-12-17)

Lima peserta membangun tiga brief yang sama dengan model dan effort yang sama (Sonnet 5.5; VDJ memakai effort low, pembanding medium). Pembanding dipasang nyata: ui-ux-pro-max 2.15.0 (cache plugin), Impeccable 4.13.16 (`pbakaus/impeccable`, `.claude/skills/impeccable`), Awwwards (`juliobsz/skills`, skill `awwwards`), plus baseline tanpa skill. Semua di `bench/` (`vendor/` dan `arena/` diabaikan git). Brief di `bench/briefs.json`: persuade (landing Kopi Lereng), operate (CMS Suara Kampung), experience (portofolio Studio Lorong). Keluaran dipaksa statis HTML/CSS/JS supaya sama.

Penilaian: juri buta `claude-opus-5-5` (effort low), rubrik netral `bench/rubrik-netral.md` (Design 40, Usability 30, Creativity 20, Content 10), hanya tangkapan 1280 dan 390 plus teks terlihat, label acak (`bench/hasil/_peta.json` memetakan label ke peserta).

| Peserta | persuade | operate | experience | rata-rata | biaya per build |
|---|---|---|---|---|---|
| **VDJ** | 6,9 | 6,1 | 7,0 | **6,67** | US$0,95 s.d. 1,45 (termasuk kritikus) |
| Impeccable | 7,1 | 6,0 | 6,1 | 6,40 | 0,63 s.d. 0,72 |
| UUPM | 6,2 | 6,2 | 6,1 | 6,17 | 0,40 s.d. 0,66 |
| Baseline (tanpa skill) | 6,9 | 5,9 | 5,4 | 6,07 | 0,49 s.d. 0,88 |
| Awwwards | 6,1 | 5,8 | 6,0 | 5,97 | 0,36 s.d. 0,56 |

## Cara membaca (jujur)
- **n = 1 per sel, satu juri.** Derau sekitar +/-0,5. Selisih di bawah itu bukan bukti. Satu-satunya pola yang cukup kuat: VDJ dan Impeccable di atas, UUPM, baseline dan Awwwards (sebagaimana dijalankan di sini) di bawah. VDJ tidak menang telak; di operate tidak menang sama sekali.
- **Tidak ada yang melewati 7,5** (rata-rata Site of the Day). Klaim "kelas Awwwards" tidak didukung data.
- **Bukti tidak setara di operate.** Rute #hash VDJ terdeteksi otomatis (16 tangkapan); pembanding hanya 2-6 tangkapan karena tampilannya tidak memakai rute hash, jadi juri melihat sebagian layar mereka. Operate memihak VDJ; skor VDJ tetap hanya 6,1.
- **Pembanding dibatasi izin Bash sempit** (keamanan sesi ini), jadi sebagian tidak bisa menjalankan skrip Python/Chrome mereka (UUPM melaporkan itu). Awwwards biasanya Next.js/WebGL; di sini dipaksa statis. Hasil mereka bisa lebih baik di lingkungan penuh.
- VDJ punya gambar AI dan gerbang lint yang ditala ke kritikus serupa; juri berbeda model tetapi tetap model Claude.
- Kritikus bawaan VDJ (Sonnet, ikut ditala oleh gerbang) memberi landing 7,0 sedangkan juri buta ini memberi 6,9; selisih kecil di sini, tetapi di build CMS lama skor sendiri terbukti lebih tinggi dari juri independen.

## Biaya
Target < US$1 per build tercapai hanya untuk landing (US$0,96) dan portofolio (US$0,95). CMS US$1,09 build + 0,36 kritikus = 1,45; bila kritikus memicu putaran perbaikan, build lama lebih dari US$3 (sebelum perbaikan sesi baru, lihat di bawah). Pembanding 2-3x lebih murah karena memverifikasi lebih sedikit (16-39 putaran, 2-4 menit).

Perubahan yang menurunkan biaya (CMS dari ~2,2 ke ~1,1-1,45):
- effort pembuat `low`, kritikus dikunci `medium`;
- prompt ANGGARAN (gabung panggilan, satu Write, baca kit seperlunya, satu tangkapan untuk semua rute);
- `shots.mjs --hash '#a,#b' --max N`;
- kritikus membatasi tangkapan (`capShots`, <= 16);
- putaran perbaikan kritikus memakai sesi baru berkonteks kecil (belum diukur biayanya; sebelumnya US$1,4 sampai 1,6 per putaran lewat resume).
Penyebab biaya sisa: ~60 putaran alat yang masing-masing mengirim ulang konteks 50-100 ribu token, dan Edit CSS berulang.

## Hemat token (2026-12-22): landing Kopi Lereng, jalur penuh, n=1 per baris
| Build | Perubahan | Biaya (build + kritikus) | Token masuk / keluar (build) | Alat | Skor kritikus |
|---|---|---|---|---|---|
| Baseline | sebelum perubahan hemat | US$0,96 | tidak tercatat | tidak tercatat | tidak tercatat |
| 1 | `--scale` (ada bug klip: layar 2+ kosong) | US$1,73, 4 sesi | tidak dipakai | 105 | tidak valid |
| 2 | bug diperbaiki, gambar AI gagal (401) | US$0,80 | tidak dicatat | 43 | 7,4 |
| 3 | gambar AI berfungsi, effort medium | US$0,95 (0,80 + 0,14) | 1,93 jt / 29,4 rb | 62 | 7,4 |
| 4 | effort low + isolasi pengaturan | **US$0,68** (0,58 + 0,10) | 1,37 jt / 20,4 rb | 58 | 7,6 |

Temuan dari 62 panggilan build 3: hanya 28 putaran model (panggilan sudah digabung); konteks tetap awal 38 rb token x 28 putaran = 55% token masuk; output ~US$0,44 dari US$0,80 build, sebagian besar thinking dan satu Write halaman 25 KB; brain tidak membaca referensi skill sama sekali (hanya SKILL.md lewat `Skill`); tiga putaran terbuang menulis `style.txt` lewat Bash.
Catatan: n=1, dua perubahan (effort low, isolasi) diuji bersamaan, halaman build 4 lebih pendek (15 KB vs 26,5 KB); selisih skor 7,4 vs 7,6 masih derau. Bug yang ditemukan lewat benchmark: klip `--scale` memakai y=0 (bukan posisi scroll) dan `assets.mjs` gagal 401 karena fetch Node tidak memakai proxy cloud.

### Effort low pada CMS dan portofolio (2026-12-22, n=1 per baris, jalur penuh)
| Brief | Biaya tercatat | Biaya terkoreksi | Token masuk / keluar (build) | Alat / waktu | Skor kritikus | Pembanding lama |
|---|---|---|---|---|---|---|
| operate (CMS Suara Kampung) | US$1,69 (3 sesi) | **US$0,94** (build 0,75 + perbaikan gerbang 0,03 + kritikus 0,16) | 1,28 jt / 30,2 rb | 60 / 7,3 mnt | 7,2 | US$1,45 (build 1,09 + kritikus 0,36), kritikus 7,1 |
| experience (portofolio Studio Lorong) | US$0,59 | **US$0,59** (build 0,49 + kritikus 0,10) | 1,11 jt / 16,2 rb | 42 / 9,6 mnt | 6,9 | US$0,95, juri buta tidak sebanding |

Verifikasi `kit.mjs` (CMS, effort low, n=1): **US$0,60** (build 0,49 + kritikus 0,11), 2 sesi tanpa putaran perbaikan gerbang, 39 alat, 7 mnt, 1,01 jt token masuk / 16,9 rb keluar, skor kritikus 6,9. Brain memakai `kit.mjs` satu kali dan tidak mencoba `cp`/`mv`. Dibanding build CMS effort low sebelumnya (US$0,94 terkoreksi, 7,2) biaya turun 36%, skor turun 0,3 (masih derau di n=1, tetapi dua skor low terakhir 6,9 dan 6,9 di CMS dan portofolio patut diulang 3 sampel).

Bug pencatatan biaya yang ditemukan di sini: `total_cost_usd` pada sesi `--resume` bersifat kumulatif (uji: 0,0395 lalu 0,0419 untuk dua pesan 4 token), sedangkan `recordUsage` menjumlahkannya utuh, jadi setiap putaran perbaikan lewat resume tercatat berisi seluruh biaya build lagi. Sudah diperbaiki di `server/handler.mjs` (yang dicatat hanya selisihnya; `cost` disimpan di `session.json`). Angka biaya lama yang memakai resume (build CMS lama, "US$1,4 sampai 1,6 per putaran perbaikan", run 1 di tabel atas) kemungkinan terlalu tinggi; baris baru di atas dikoreksi manual. Putaran perbaikan CMS ini dipicu gerbang (kerangka pola beranda operate tidak disalin), bukan kritikus.

### A/B effort low vs medium (2026-12-22, 3 sampel per sel, jalur penuh, kit.mjs aktif)
| Brief | Effort | Biaya per build (rata-rata; sampel) | Skor kritikus (rata-rata; sampel) | Sesi per build | Token keluar (rata-rata) |
|---|---|---|---|---|---|
| operate (CMS) | low | **US$0,66** (0,63; 0,62; 0,73) | 6,87 (6,6; 7,0; 7,0) | 2, 2, 3 | 25 rb |
| operate (CMS) | medium | US$0,92 (0,86; 1,01; 0,89) | 7,00 (7,4; 6,9; 6,7) | 2, 2, 2 | 34,5 rb |
| experience (portofolio) | low | US$0,86 (1,03; 1,00; 0,56) | 6,97 (6,9; 7,0; 7,0) | **4, 4, 2** | 29,6 rb |
| experience (portofolio) | medium | **US$0,69** (0,63; 0,71; 0,74) | **7,27** (7,0; 7,6; 7,2) | 2, 2, 2 | 25 rb |

Kesimpulan: pada operate, low 28% lebih murah dengan skor setara (selisih 0,13 di dalam derau sampel 6,6-7,4). Pada experience, low justru lebih mahal rata-rata karena 2 dari 3 build memicu putaran perbaikan kritikus (4 sesi), dan skornya 0,3 lebih rendah. Keputusan: effort low default, tetapi mode experience dan jalur flagship dinaikkan ke minimal medium (`server/handler.mjs`). Persuade (landing) tetap low: skor 7,4-7,6 pada 2 build low, 1 sampel medium tidak diukur (n kecil). Biaya dihitung dari log pemakaian per build (`VDJ_USAGE_LOG`, selisih resume sudah dikoreksi); kolom biayaUSD di output `run-build.mjs` tidak valid untuk build paralel karena memakai `usage.json` bersama. Build paralel memakai `VDJ_EFFORT=<low|medium>` per proses.

## Cara mengulang
```
node bench/arena.mjs <persuade|operate|experience> <baseline|uupm|impeccable|awwwards>
VDJ_USAGE_LOG=x.log node bench/run-build.mjs "<nama>" "<brief>"      # VDJ lewat server
node bench/ab.mjs jalankan <label> && node bench/ab.mjs banding <A> <B>
```

## Langkah berikutnya
1. Ulangi dengan 3 sampel per sel dan 2 juri agar derau terukur.
2. Samakan bukti operate (tangkap semua tab/view pembanding).
3. Ukur biaya putaran perbaikan sesi baru. (Kritikus effort low sudah dipakai di luar flagship; skor stabil di dua build.)
4. Ukur persuade (landing) dengan 3 sampel low vs medium; operate dan experience sudah diukur.
5. Pastikan brain menyalin kerangka `kit/cms/pola/<id>.html` pada build pertama (putaran gerbang CMS ini terbuang karena itu).
