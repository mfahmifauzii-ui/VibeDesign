---
name: vdj-research
description: Riset sebelum mendesain mockup: paket industri (isi wajib, anti-pola, tugas pengguna dari data DK dan UUPM) dan rasa dari 2-3 situs nyata yang diamati di browser. Use when starting a website, landing page, app, CMS or dashboard mockup and you need industry facts, must-have content, competitor or reference sites, or when the user names an industry or says riset, referensi, kompetitor. Dipanggil oleh skill vdj sebagai langkah pertama; hasilnya `.vdj/research.md` dibaca vdj-ux dan vdj-ui. Do NOT use to pick colors, fonts or visual style.
---

# vdj-research

Tugas: memberi fakta dan rasa, **bukan arah visual**. Data industri hanya masukan: isi apa yang wajib ada, siapa penggunanya, apa yang harus dihindari. Warna, font, dan gaya diputuskan di `vdj-ui` dari konsep dan gambar. Tabel industri yang dijadikan sumber gaya menghasilkan halaman seperti template.

Keluaran: `.vdj/research.md` (maks 30 baris). Hemat token: satu pencarian industri, maksimal tiga situs, tidak ada esai.

## Alur

0. **Klien (wajib bila brief menyebut merek/bisnis nyata).** Brief dari pengguna bisa salah atau mengarang. Cari situs resmi klien (dari brief, atau tebak domain yang masuk akal lalu amati), jalankan `amati.mjs <situs resmi> <situs tiap properti/cabang> --out research`, lalu catat **fakta yang terlihat**: nama dan jumlah properti/cabang, lokasi, angka dan fasilitas yang tertulis, produk atau tipe kamar, program (loyalty, app), tampilan situs sekarang. Nama yang tidak ada di situs resmi DILARANG dipakai sebagai fakta (jangan menambah properti, lokasi, atau layanan). Bila brief bertentangan dengan situs resmi, ikuti situs resmi dan tulis koreksinya di jawaban akhir. Klien fiktif atau situs tidak bisa dibuka: tulis `Fakta klien: tidak ada (klien fiktif)` atau `tidak terverifikasi`, dan semua nama jadi asumsi.
1. **Industri.** `node .claude/skills/vdj-research/scripts/industri.mjs "<brief atau industri>"`. Keluarannya: baris industri (tugas pengguna, pertanyaan 3 detik, aksi utama, isi wajib, kepercayaan, hindari), situs yang pernah diamati, pola landing umum.
   - Pilih baris yang paling cocok dengan brief. Abaikan baris yang jelas salah (pencarian berbasis kata, kadang ada derau).
   - Keluar "INDUSTRI BELUM ADA": jangan mengarang. Minta 1-2 referensi dari pengguna, atau lewati ke langkah 2 dan simpulkan dari situs yang diamati. Tulis "industri tidak ada di data" di research.md.
   - Data berasal dari UUPM dan DK (`data/*.csv`, dibangun oleh `scripts/bangun-data.py`). Kolom gaya sengaja tidak dibawa. Nama merek di `referensi.csv` adalah situs yang diamati, bukan model untuk ditiru.
2. **Pilih situs untuk dilihat (2 sampai 3).** Satu sekategori (dari `referensi.csv`, dari pengguna, atau dicari), dua **lintas industri** yang rasanya relevan (misal toko roti memandang majalah, aplikasi kasir memandang alat tulis). Untuk mockup `operate`, pilih produk yang pola kerjanya mirip.
3. **Amati.** `node .claude/skills/vdj-research/scripts/amati.mjs <url...> --out research --shots 4` (tambah `--gerak` untuk merekam gerak nyata: durasi, easing, properti, selisih saat hover, dan 4 bingkai ke `gerak.md` dan `gerak-1..4.png`; hanya bila gerak situs itu yang dipelajari, karena lebih lama). Hasil per situs di `research/<host>/`: `obs.md` (judul, h1, font, warna, CTA, nav, heading, pustaka gerak) dan tangkapan per layar desktop dan satu mobile.
   - **Lihat tangkapannya** (bukan hanya obs.md); gambar menunjukkan rasa yang tidak ada di angka.
   - Situs yang menolak (bot, login) dilewati dengan catatan; jangan memaksa.
   - **Peta kompetitor teks (opsional, prototipe).** Bila Obscura terpasang (`VDJ_OBSCURA` atau PATH): `node .claude/skills/vdj-research/scripts/peta.mjs <url 4-10 kompetitor> --out .vdj/kompetitor.md`. Keluaran maks 40 baris: h1, urutan seksi, CTA, bukti, lalu sintesis (seksi wajib, peluang pembeda, CTA terbanyak). Hanya struktur dan copy, jangan menilai warna/efek dari engine ini. Isi manual satu kalimat "celah pembeda". Tanpa Obscura, lewati.
4. **Putuskan per situs** satu baris tiap kolom: *rasa* (apa yang membuatnya terasa begitu), *struktur yang diikuti*, *yang tidak ditiru*. Ambil struktur dan kualitas, bukan pakaian (palet, font, aset).
5. **Tulis `.vdj/research.md`** dengan format di bawah.

## Perpustakaan layout dan alat bedah struktur

- `scripts/layout.mjs --brief "<brief>" --project <dir>`: undian referensi layout dari situs nyata sesuai industri (data `data/layout-referensi.csv`, tiap baris: hero, urutan section, ritme warna, tipografi, yang diambil, yang dijauhi). Dipakai vdj-ui langkah 2.
- `scripts/struktur.mjs <url...> --out research`: membongkar kerangka sebuah situs (tabel section dengan bentuk, kolom, teks terbesar, media, sticky; plus `full.png` satu halaman penuh). Lihat `full.png` sebelum menulis catatan. Banyak situs memblokir bot atau memakai virtual scroll (tinggi 1 layar); lewati dan catat.
- Menambah referensi baru: amati dengan `struktur.mjs`, lihat tangkapannya, lalu tambah satu baris ke `layout-referensi.csv` hanya bila situs memang lolos standar (brand ternama atau pemenang Awwwards). Kolom `kelas`: `awwwards` hanya bila terverifikasi; selain itu `brand`.

## Format `.vdj/research.md`

```
# Riset: <nama proyek>
Mode: persuade | experience | operate | read    Platform: web | app 390
Fakta klien: <fakta terverifikasi dari situs resmi dengan URL sumbernya (properti, lokasi, angka, program), atau "tidak ada (klien fiktif)">
Tampilan situs klien sekarang: <1 baris: apa yang generik/lemah, yang harus dilampaui>
Industri: <baris terpilih, atau "tidak ada di data">
Pengguna dan tugasnya: <1 baris>
Pertanyaan 3 detik: <dari data>
Aksi utama: <dari data atau asumsi>
Isi wajib: <daftar singkat>
Kepercayaan: <apa yang membuat pengguna percaya>
Hindari: <anti-pola industri>
Referensi:
- <host>: rasa ... | ikuti ... | jangan ...
- <host>: ...
Asumsi: <yang ditebak karena data tidak ada>
```

## Aturan

- Jangan menyalin teks, palet, font, atau aset dari situs yang diamati. Pelajari strukturnya.
- Jangan menyebut "berdasarkan riset" tanpa isi: setiap kesimpulan menunjuk satu hal yang terlihat di tangkapan.
- Data `isi_wajib` adalah daftar minimum untuk mockup, bukan jaminan lengkap; tambahkan dari akal sehat industrinya.
- Jangan menambah baris produk ke `industri.csv` tanpa sumber.
- Pembacaan lanjutan: `references/membaca-situs.md` (apa yang dilihat dari sebuah situs).
