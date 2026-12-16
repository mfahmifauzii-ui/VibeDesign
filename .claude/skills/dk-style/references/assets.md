# Panduan aset visual (v14)

Tujuan: tidak ada bagian yang hanya berisi teks di atas latar polos, tanpa bergantung pada gambar dari internet. Semua aset di bawah dibuat dengan SVG inline atau CSS, warnanya dari token (`currentColor`, `var(--color-*)`, `color-mix`).

## 0. Gambar nyata (v17)
Halaman tanpa gambar nyata terasa kosong dan gagal HF14 (min 2). Urutan pilihan: (1) screenshot produk dari halamanmu sendiri: `python3 SKILLS/dk-style/scripts/assets.py shot page.html --selector "#hero-app" --out assets/app.png`; (2) foto berlisensi CC0/CC-BY: `assets.py photo "<kueri>" --out assets/ --count 3` (Openverse, kredit otomatis di assets/CREDITS.md; butuh internet); (2b) ilustrasi AI, hanya bila `.env` punya CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN: tulis prompt bahasa Inggris dari `assets.py brief` + MASTER.md bagian 8 (subjek, cahaya, palet, "no text"), lalu `assets.py gen "<prompt>" --out assets/x.webp` (DRAFT 1 step, ~58 Neurons; hasil WebP). Satu gambar per panggilan, maksimal sejumlah gambar yang dibutuhkan halaman; jangan mengulang dalam loop. ALUR WAJIB: bangun halaman dengan draft, tunjukkan ke pengguna, dan HANYA setelah pengguna bilang oke jalankan ulang tiap gambar dengan `--final` (4 step, ~173 Neurons; seed tidak didukung API, jadi komposisi final bisa berbeda dari draft, tunjukkan hasil final juga). Sebut jumlah gambar dan perkiraan Neurons sebelum batch final. Jatah gratis 10.000 Neurons/hari, draft 1 step sekitar 58 Neurons (maks ~172 draft/hari), final 4 step sekitar 173 Neurons (maks ~58/hari); jika gagal (HTTP 403/429) berhenti dan pakai (3). Jangan dipakai untuk foto kamar/properti nyata yang akan dirilis; tandai sebagai placeholder di MASTER.md bagian 8; (3) tidak ada internet: `assets.py brief "<topik>" --sections hero,harga,...` menghasilkan brief + prompt, minta pengguna menaruh foto di assets/ lalu `assets.py check`. Foto mendukung Signature Visual, tidak menggantikannya. Selalu beri alt text. Foto bukan stok generik: tangan, alat, tempat nyata di dunia produk.

## 0b. Art direction untuk jalur flagship
Situs kelas Awwwards dipimpin gambar, bukan dihiasi gambar. Di jalur flagship:
- **Satu perlakuan untuk semua foto**: `assets.py treat <foto...> --out assets/ --tone "<gelap>,<terang>" --grain .05` (warna dari palet MASTER.md). Jangan mencampur foto berperlakuan dengan foto mentah.
- **Cut-out untuk adegan sticky** (scene-cutout-stage): generate tiap objek dengan prompt `"<objek>, isolated on plain white background, soft studio light, no shadow"`, lalu `assets.py cutout x.webp --out assets/obj-x`. 6-8 objek dari satu keluarga (material, cahaya, sudut kamera sama). Cek hasilnya di screenshot: tepi bergerigi atau bayangan tertinggal = ulang dengan `--tol` lain.
- **Video hero**: `assets.py video klip.mp4 --out assets/hero` (MP4 + WebM tanpa audio, poster WebP, <= 12 detik). Video harus milik pengguna atau berlisensi; catat di CREDITS.md. Reduced-motion: jeda video, tampilkan poster.
- **Anggaran (HF16)**: gambar <= 600 KB, video <= 6 MB, gambar pertama tanpa `loading=lazy` (beri `fetchpriority="high"`).
- Layar pertama tiap section utama: gambar atau adegan mengisi >= 50% bingkai. Section teks saja boleh, tapi jadi jeda ritme, bukan default.

## Aturan pakai
1. Setiap bagian lebih tinggi dari 320px punya satu jangkar visual yang lebih besar dari ikon: objek SVG, pola, tekstur, angka display, foto placeholder, atau grafik. Pengecualian: FAQ, teks hukum, footer. (`tastecheck.py` T4)
2. Pilih satu keluarga aset per halaman: misalnya "garis teknis + pola grid" atau "organik + tekstur kertas". Jangan campur clip-art, emoji, dan 3D.
3. Ikon tetap satu gaya (dari style row). Aset dekoratif boleh lebih ekspresif dari ikon.
4. Gambar dekoratif: `aria-hidden="true"`. Gambar yang bermakna: `role="img"` + `aria-label`.
5. Tidak ada area kosong seragam setinggi lebih dari 45% layar (`tastecheck.py` T3). Isi dengan aset atau rapatkan.

## 1. Pola (latar bagian, kartu, header app)
Tempel sebagai `background-image` data-URI atau `<svg>` absolut di belakang isi. Opasitas 6-14% di atas permukaan terang, 10-20% di atas gelap.
- **Grid titik**: `radial-gradient(color-mix(in srgb, var(--color-text) 14%, transparent) 1px, transparent 1.5px) 0 0/20px 20px`
- **Garis cetak biru**: `linear-gradient(var(--line) 1px, transparent 1px) 0 0/32px 32px, linear-gradient(90deg, var(--line) 1px, transparent 1px) 0 0/32px 32px`
- **Arsir diagonal**: `repeating-linear-gradient(135deg, var(--line) 0 2px, transparent 2px 10px)` (garis bahaya/bengkel: dua warna, 45deg, 16px)
- **Kontur topografi**: 5-8 `<path>` melengkung bertingkat (stroke 1px) di SVG 600x400, cocok untuk peta, perumahan, alam.
- **Motif lokal disederhanakan**: kawung (4 elips mengelilingi titik, ulang 40px), parang (garis S diagonal), tumpal (segitiga berderet) untuk brand Indonesia. Geometri saja, bukan salinan batik tertentu.
- **Guilloché / garis keamanan** untuk kartu bayar/akses: 12-20 elips berputar (stroke 0.5px, opasitas 30%).

## 2. Tekstur
- **Grain/noise**: SVG `feTurbulence` (baseFrequency 0.8, numOctaves 3) sebagai data-URI, `mix-blend-mode: multiply`, opasitas 0.05-0.1. Membuat permukaan polos terasa cetak/kertas.
- **Kertas bergerigi** (struk, tiket, nota): `mask` atau `clip-path` dengan `radial-gradient` di tepi atas/bawah, 8-12px.
- **Kertas bergaris/ujian**: `repeating-linear-gradient` garis horizontal 28-32px + garis margin merah tipis.

## 3. Ilustrasi dan objek SVG
Gambar objek dari brief, bukan ikon generik. Bentuk dasar + 2-3 warna token + satu detail khas cukup.
- Langkah: siluet dari 3-6 bentuk (rect radius, ellipse, path), isi warna brand + permukaan, satu highlight (path putih 30-60% opasitas), satu bayangan kontak (ellipse blur di bawah), satu label teks nyata (nama produk, ukuran, harga).
- Contoh objek per industri: botol pipet/serum, kunci pas + busi, nota/struk, lembar LJK, kartu akses + QR, gerbang perumahan, stetoskop/kartu antrean, keping emas/grafik harga, terminal/log build, peta cluster bergrid.
- Ukuran: objek hero 360-560px di desktop, 220-300px di 390. Boleh miring 2-6 derajat dan menembus tepi (bleed).
- Gerak (opsional, mati saat prefers-reduced-motion): melayang 4-6px, tetesan jatuh, angka menghitung naik. Maks 1-2 animasi berulang per layar.

## 4. Foto placeholder yang layak
Jangan kotak abu-abu bertuliskan "Image". Kalau foto nyata belum ada:
- **Bingkai duotone**: kotak rasio tetap (4:5, 3:2) berisi gradasi 2 warna token + siluet SVG sederhana subjek (orang, motor, gedung, botol) + pola grain, keterangan kecil di pojok: "Foto: suasana kelas (placeholder)".
- **Kolase bentuk**: 2-3 bingkai bertumpuk dengan rotasi kecil dan bayangan, seperti foto yang ditempel.
- **Avatar**: inisial di lingkaran warna yang diambil berurutan dari palet, bukan wajah palsu.
- Tulis di brief/MASTER: foto apa yang nanti menggantikan placeholder dan rasio-nya.

## 5. Data sebagai visual
- Grafik kecil (sparkline, bar, donut) dari angka nyata di halaman (harga, kuota, menit) adalah aset terbaik untuk fintech, SaaS, pendidikan.
- Peta bergaya: grid jalan + blok + pin untuk lokasi bengkel/klinik/cluster. Tanpa embed peta pihak ketiga di mockup.
- Jadwal sebagai grid berwarna (slot terisi/tersedia) lebih hidup dari daftar teks.

## 6. Data contoh dan nomor izin di mockup
Mockup boleh memakai angka, ulasan, dan nomor izin (BPOM, NIB, PIRT, halal, OJK) fiktif supaya terasa lengkap, asal diberi label "contoh" di dekatnya (atau satu catatan "Semua data di halaman ini contoh" yang terlihat). Untuk produk yang akan rilis, ganti dengan nomor asli sebelum tayang.

## 7. Ilustrasi pengisi yang dilarang (v14) dan penggantinya
Ilustrasi pengisi = gambar yang bisa ditempel di situs industri mana pun. Uji cepat: **kalau nama brand diganti, apakah gambarnya tetap cocok? Kalau ya, ganti.**

| Pengisi generik (jangan) | Pengganti yang membawa isi |
|---|---|
| Blob/orb buram, gradasi mesh di belakang hero (scan W3) | Objek dari brief (§3) atau pola bermakna (§1) |
| Server/kubus/awan isometrik, roket, bola lampu "ide" | Diagram alur kerja klien: kotak proses nyata (Order -> Stok -> Laporan) dengan panah dan label |
| Jendela browser/terminal dengan 3 titik dan garis abu (scan W8) | Potongan layar produk yang digambar ulang dengan data nyata: struk, tabel anggota, grafik penjualan, form |
| Orang 3D tanpa wajah, tangan memegang ponsel kosong | Ponsel/laptop berisi layar produk sebenarnya, atau foto placeholder duotone berketerangan (§4) |
| Ikon besar di kotak bulat di setiap kartu (scan W7) | Isi per kartu yang berbeda: angka, mini-UI, langkah bernomor, kutipan |
| Grafik naik acak tanpa angka | Grafik dari angka di halaman, dengan label sumbu dan "contoh" |

Untuk jasa/B2B (software house, konsultan, agensi) yang tidak punya objek fisik: **produk dan proses mereka adalah objeknya**. Gambar modul sistem sebagai peta, tunjukkan layar produk sendiri, tampilkan jadwal kerja sebagai garis waktu minggu-per-minggu.
