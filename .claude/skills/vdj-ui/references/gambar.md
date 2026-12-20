# Gambar dan palet

Situs yang terlihat dibuat manusia dipimpin gambar atau tipe, bukan kartu. Gambar menentukan palet, bukan sebaliknya.

## Urutan

1. **Style bible** (`.vdj/style.txt`, 3 sampai 5 baris): cahaya, lensa, palet, grain, sudut pandang. Contoh: "foto dokumenter 35mm, cahaya tungsten hangat, grain halus, kedalaman medan dangkal, tanpa teks". `assets.mjs` menempelkannya di depan setiap prompt, jadi semua gambar satu keluarga.
2. **Daftar slot** dari konsep: gambar apa yang dibutuhkan tiap section (3 sampai 6 cukup; **jalur flagship 8 sampai 10**, satu bingkai per adegan, properti, atau kamar, dengan sudut berbeda; jangan memakai foto yang sama berulang, juri membaca itu sebagai situs miskin gambar). Subjek spesifik untuk bisnis ini (tempat, orang, benda), bukan stok umum. Satu bingkai per "jam" atau bab bila konsepnya naratif.
3. **Generate**: `node .claude/skills/vdj-ui/scripts/assets.mjs gen "<prompt Inggris>" --out img/<nama>.jpg --steps 4`. Satu gambar per panggilan. 4 step cukup untuk mockup; 1 step terlalu kasar. Di sandbox cloud kunci disuntik proxy: set `CLOUDFLARE_ACCOUNT_ID` dan `CLOUDFLARE_API_TOKEN=proxy` di `.env`, jalankan dengan `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`. Layar perangkat di foto selalu berisi UI acak: tutup dengan UI yang dibangun sendiri (overlay HTML) atau pilih sudut yang tidak memperlihatkan layar.
4. **Lihat tiap gambar.** Buang yang cacat tangan atau wajah. Cari tulisan ngawai (papan, label, pisau, poster): potong dengan `object-position` atau `transform: scale()`, atau generate ulang. Prompt: tambahkan "no text, no signs, no logos".
5. **Turunkan palet dari gambar yang lolos.** Ambil hijau, kuning, krem dari foto, bukan dari tabel industri. Satu aksen kecil dari benda di gambar atau dari budaya subjek (merah tiang barber).
6. Gambar baru dengan nama sama tampil usang di penampil. Simpan tangkapan ke direktori baru tiap putaran.

## Aturan

- Satu keluarga gaya: cahaya, palet, sudut pandang sama. Mencampur foto film hangat dengan ilustrasi datar langsung terlihat murah.
- Model menghasilkan persegi (~1024). Taruh di bingkai dengan `object-fit: cover` dan potong sesuai komposisi.
- Gambar bermuatan emosi (cahaya sore, ruang kosong) bekerja lebih baik daripada gambar produk datar.
- Jangan hiasan pengisi. Tiap gambar punya tugas di konsep.
- Foto properti, wajah orang nyata, atau produk bermerek: jangan dibuat; beri slot kosong berlabel bila perlu.
- Tanpa foto (aplikasi, dashboard): pakai tangkapan UI yang dibangun sungguhan dalam HTML, bukan "layar palsu" dari div berlapis.

## Perlakuan konsisten

Satu rasio bingkai, satu cara terbuka (clip-path), satu hover. Overlay gradien hanya untuk keterbacaan teks di atas gambar, bukan dekorasi.

## Perlakuan seragam dan menutup tanda "buatan AI" (murah, tanpa generate ulang)
Juri paling sering mengeluh: foto terasa stok/render, ada huruf rusak di dalam foto, foto yang sama dipakai berulang. Jangan generate ulang untuk itu; tangani di CSS dan komposisi.
- **Satu perlakuan untuk semua foto**: kelas `.foto` dengan `filter: contrast(1.05) saturate(.85)` dan lapisan grain/duotone tipis (`::after` dengan `mix-blend-mode: multiply` memakai warna palet pada opasitas .12-.2, ditambah grain SVG feTurbulence). Foto berbeda sumber jadi satu keluarga dan kilau render AI hilang.
- **Buang huruf rusak dengan komposisi**: bila gambar memuat tulisan ngawur, potong dengan `object-fit: cover` + `object-position` ke bagian tanpa tulisan, atau tutup dengan elemen desain (label, bidang warna). Jangan menampilkannya utuh.
- **Satu foto, satu tempat**: bila terpaksa memakai ulang, ubah crop jauh berbeda (`object-position`, `scale`) dan hindari memakai foto hero sebagai thumbnail. Lint memberi WARN `foto-berulang`.
- **Kurangi ketergantungan pada foto**: untuk sebagian section pakai tipografi besar, diagram/ilustrasi SVG sederhana dari palet, atau data visual bermakna. Setengah foto + setengah desain terbaca lebih sengaja daripada semua foto AI.
- **Jangan menulis catatan pembuat di halaman** ("angka ilustrasi", "mockup"); letakkan di `.vdj/design.md`. Nomor telepon dan email isi dengan nilai yang meyakinkan (contoh `0812-5550-1234`, `halo@namabrand.id`). Lint FAIL `catatan-bocor`.
