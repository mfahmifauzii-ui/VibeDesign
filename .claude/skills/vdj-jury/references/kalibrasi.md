# Kalibrasi (untuk penulis kartu skor; JANGAN diberikan ke kritikus)

Kritikus menilai gambar diam dan angka dengan rubrik ketat. Juri sungguhan menjelajah situs hidup, merasakan gerak, dan tidak menjalankan axe atau throttle ponsel. Skalanya berbeda.

## Yang terukur (pada situs pemenang Awwwards, bukan mockup)

Dari skill `jury` (juliobsz, MIT), dua Site of the Day dinilai satu minggu setelah penghargaan dengan alur serupa:
- Total kritikus rata-rata sekitar **1,1 di bawah** total juri (kritikus 6,15 dan 6,10; juri 7,28 dan 7,24).
- Paling dekat pada Design (0,75 di bawah) dan Creativity (0,69 di bawah).
- Paling jauh pada hal yang hanya diukur kritikus (aksesibilitas, SEO, kinerja) dan pada Animations (juri menonton gerak, kritikus melihat bingkai).
- Dua situs saja, keduanya pemenang; selisih pada situs lemah tidak terukur.

## Kalibrasi 10 situs pemenang (Dec 2026, kritikus buta vdj-jury pada tangkapan statis)

Skor juri diambil dari halaman Awwwards (SOTD); kritikus menilai tangkapan 1280 dan 390 tanpa tahu asalnya, satu agen per situs.

| Situs | Juri Awwwards | Kritikus |
|---|---|---|
| hagisbarbershop | 7,68 | 6,2 |
| terminal-industries | 7,68 | 6,4 |
| qiqi | 7,55 | 6,8 |
| truekind | 7,47 | 7,0 |
| phive | 7,39 | 6,4 |
| turn.io | 7,32 | 7,0 |
| adovasio | 7,31 | 6,9 |
| ctrl | 7,28 | 6,3 |
| pxr-legal | 7,26 | 7,5 |
| ahadi | 7,24 | 7,3 |

- Rata-rata juri **7,42**, kritikus **6,78**; selisih rata-rata **+0,64** (simpangan 0,56).
- Korelasi per situs **negatif (-0,6)**: kritikus tidak bisa membedakan urutan di antara pemenang. Seluruh pemenang berada pada pita sempit (7,24 sampai 7,68), jadi uji ini mengukur tingkat, bukan urutan.
- Penyebab kritikus rendah: dialog cookie menutup bingkai pertama, blok kosong karena animasi reveal tidak terpicu, mobile menyusut di beberapa situs, dan gerak tidak terlihat.
- Artinya skor kritikus sekitar **6,8 setara dengan rata-rata situs pemenang Awwwards** (perkiraan juri sekitar 7,4). Skor kritikus 7,5 hampir tidak pernah dicapai oleh situs pemenang (satu dari sepuluh).
- Batas: situs pemenang diuji dari tangkapan statis, hanya pemenang SOTD (tanpa situs lemah), n=10.

### Putaran 2: bukti diperbaiki (`scripts/tangkap.mjs`)

Banner cookie ditutup otomatis, gulir dengan roda mouse (memicu reveal), bingkai viewport per posisi gulir. Sembilan situs yang sama (Ctrl dikeluarkan karena kini hanya menampilkan modal layanan ditutup), kritikus baru per situs.

- Rata-rata kritikus naik dari 6,83 ke **7,01** pada sembilan situs yang sama (juri: 7,43). Selisih rata-rata turun dari 0,60 ke **0,42**.
- Korelasi dengan skor juri masih **negatif (-0,35)**; korelasi antara putaran 1 dan 2 hanya **0,1**, selisih per situs antarputaran simpangan 0,6.
- Pemenang hanya tersebar 7,24 sampai 7,68 (lebar 0,44), lebih sempit dari derau satu kritikus (sekitar 0,4). Dalam pita sesempit itu kritikus tunggal tidak bisa membedakan urutan; uji korelasi memerlukan situs dengan rentang skor lebar dan rata-rata beberapa kritikus.
- Yang dapat dipegang: tingkat (rata-rata), bukan urutan situs tunggal. Satu skor kritikus untuk satu halaman ber-simpangan sekitar ±0,4.

### Putaran 3: 14 situs pemenang, dua kritikus per situs (rentang diperlebar)

9 pemenang SOTD (juri 7,24 sampai 7,68) ditambah 5 Site of the Month/Year (juri 7,85 sampai 8,18: Oryzo, Messenger, Lando Norris, Igloo, MindMarket). Skor juri hanya tertulis di halaman situs pemenang; Honorable Mention dan Nominee tidak punya skor juri, jadi titik bawah (di bawah 7,2) tidak bisa diperoleh dari Awwwards.

- Rata-rata juri **7,62**, rata-rata kritikus **7,07**; selisih **0,55**.
- Kritikus konsisten dengan dirinya: korelasi dua kritikus pada situs yang sama **0,87** (selisih sd 0,28).
- Tetapi korelasi dengan skor juri hanya **0,13** (0,32 tanpa Igloo). Kemiringan regresi hampir nol: skor kritikus tidak memprediksi urutan skor Awwwards.
- Penyebab yang terlihat di laporan kritikus: situs WebGL atau gulir-virtual (Igloo: teks HUD tampil sebagai kotak; kritikus 6,2 vs juri 7,92), situs yang isinya baru muncul oleh animasi, nav tetap yang menimpa isi, dan gerak yang tidak terlihat. Juri Awwwards menilai pengalaman hidup, kritikus menilai bingkai.
- Kesimpulan: skor vdj-jury **tidak boleh disebut "skor Awwwards"**. Yang bisa dinyatakan: skala kritikus, dengan situs pemenang Awwwards berkisar 6,2 sampai 7,95 (median sekitar 7,2). Skor di atas sekitar 7,0 berarti di atas median pemenang pada skala ini.

### Putaran 4: bukti Playwright (pengukuran, hover/fokus/menu, bingkai transisi)

`scripts/tangkap.mjs` kini menghasilkan `pengukuran.md`: teks tertutup elemen tetap (uji elementFromPoint), kontras terhitung, target sentuh, overflow, galat konsol, permintaan gagal, heading, gambar tanpa alt, teks di kanvas, FCP/CLS, hover, fokus keyboard, menu mobile, dan bingkai tengah transisi. 14 situs yang sama, satu kritikus baru per situs.

- Korelasi dengan skor juri Awwwards: **0,15** (putaran lama: 0,09, 0,16, rata-rata dua kritikus 0,13). **Tidak ada peningkatan.**
- Per kriteria (kritikus baru vs sub-skor Awwwards, n=14): Design 0,15; Usability 0,12; Creativity 0,33; Content -0,26.
- Usability kritikus rata-rata **5,9** vs Awwwards 7,4: bukti terukur membuat kritikus jauh lebih keras pada Usability (target sentuh kecil, fokus tidak terlihat, teks tertutup nav tetap) daripada juri Awwwards, yang tidak mengukur itu.
- Nilai tambah nyata: temuan lebih konkret dan dapat diverifikasi (h1=0 dan teks DOM kosong di situs kanvas, nav tetap menutup teks di 9 dari 9 bingkai, fokus keyboard tidak terlihat, layout shift 1,87). Cocok sebagai diagnosis perbaikan, bukan sebagai penyamaan dengan skor Awwwards.
- Batas alat: deteksi tombol menu mobile gagal di sebagian situs ("menu tidak terbukti terbuka" mungkin salah deteksi); kontras pada situs kanvas/video tidak dapat ditentukan.

### Posisi nefatech v4 pada skala kritikus + Playwright

Setelah perbaikan (bug kontras tombol di section gelap, target 44px, teks minimal 12px, tahap bayar sebagai batang, FAQ berisi): dua kritikus buta memberi **6,9** dan **7,1** (rata-rata 7,0), dibanding rata-rata 14 situs pemenang Awwwards pada skala yang sama **7,05**. Per kriteria v4 (rata-rata): Design 7, Usability 7,5, Creativity 7, Content 8; pemenang: Design 7,5, Usability 5,9, Creativity 7,5, Content 6,9. Artinya v4 setara rata-rata pemenang secara keseluruhan: lebih kuat di Usability dan Content (bukti terukur bersih), lebih lemah di Design dan Creativity.

## Pemakaian untuk mockup vdj

- Tidak ada kalibrasi sendiri untuk mockup. Sampai ada, tulis "perkiraan juri" sebagai total kritikus + ~0,6 (kalibrasi 10 situs di atas) dengan label perkiraan kasar, dan jangan menyebutnya "skor Awwwards".
- Pita kasar (skala kritikus): di bawah 6,0 belum layak dipresentasikan; 6,0 sampai 6,7 layak dengan perbaikan; 6,8 setara rata-rata situs pemenang Awwwards; 7,2 ke atas jarang (situs pemenang terbaik pun mendapat 6,2 sampai 7,5).
- Kumpulkan skor dari penilaian nyata di `.jury/kalibrasi.csv` (halaman, total kritikus, penilaian pengguna 1-10) agar kalibrasi mockup bisa dibangun.
