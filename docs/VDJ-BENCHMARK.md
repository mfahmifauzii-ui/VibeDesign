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

## Cara mengulang
```
node bench/arena.mjs <persuade|operate|experience> <baseline|uupm|impeccable|awwwards>
VDJ_USAGE_LOG=x.log node bench/run-build.mjs "<nama>" "<brief>"      # VDJ lewat server
node bench/run-judges.mjs                                           # edit daftar target di berkas ini
```

## Langkah berikutnya
1. Ulangi dengan 3 sampel per sel dan 2 juri agar derau terukur.
2. Samakan bukti operate (tangkap semua tab/view pembanding).
3. Ukur biaya putaran perbaikan sesi baru; kritikus ke effort low bila skornya tetap stabil.
