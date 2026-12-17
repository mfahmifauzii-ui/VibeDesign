# Gambar dan palet

Situs yang terlihat dibuat manusia dipimpin gambar atau tipe, bukan kartu. Gambar menentukan palet, bukan sebaliknya.

## Urutan

1. **Style bible** (`.vdj/style.txt`, 3 sampai 5 baris): cahaya, lensa, palet, grain, sudut pandang. Contoh: "foto dokumenter 35mm, cahaya tungsten hangat, grain halus, kedalaman medan dangkal, tanpa teks". `assets.mjs` menempelkannya di depan setiap prompt, jadi semua gambar satu keluarga.
2. **Daftar slot** dari konsep: gambar apa yang dibutuhkan tiap section (3 sampai 6 cukup). Subjek spesifik untuk bisnis ini (tempat, orang, benda), bukan stok umum. Satu bingkai per "jam" atau bab bila konsepnya naratif.
3. **Generate**: `node .claude/skills/vdj-ui/scripts/assets.mjs gen "<prompt Inggris>" --out img/<nama>.jpg --steps 4`. Satu gambar per panggilan. 4 step cukup untuk mockup; 1 step terlalu kasar.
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
