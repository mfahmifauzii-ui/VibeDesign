# RTL dan teks panjang (v15)

Dipakai bila halaman akan diterjemahkan, memuat teks Arab/Ibrani (produk syariah, umrah, pesantren, pasar Timur Tengah), atau memuat kata majemuk panjang, email panjang, nominal Rupiah besar. Uji dengan `shotcheck.py --stress`.

## Teks panjang (semua halaman)
Bahasa Indonesia rata-rata 20-30% lebih panjang dari Inggris; label tombol bisa dua kali lipat ("Kirim" -> "Kirim permintaan penawaran").
1. Jangan beri lebar tetap pada tombol, tab, badge, chip, kolom tabel. Pakai `padding-inline` + `min-width`, bukan `width`.
2. Flex/grid anak yang berisi teks: `min-width: 0` agar bisa menyusut; judul: `overflow-wrap: anywhere` hanya untuk string tanpa spasi (email, URL, kode); untuk kalimat pakai `text-wrap: balance` di judul dan `pretty` di paragraf.
3. Email/URL panjang: `word-break: break-all` hanya pada elemen itu (bukan body).
4. Nominal: `Rp 1.250.000.000.000` harus muat di 390px tanpa terpotong; pakai `font-variant-numeric: tabular-nums` dan ukuran `clamp()`.
5. Ellipsis (`text-overflow`) hanya bila teks lengkap tersedia di tempat lain (title/tooltip/halaman detail). Nama produk dan harga tidak boleh di-ellipsis.
6. Navigasi: siapkan pola tumpah (menu "Lainnya" atau drawer) sebelum item ke-6; jangan mengecilkan huruf di bawah 14px.
7. Tinggi baris kartu sejajar: pakai grid + `align-items: stretch`, bukan tinggi tetap.

## RTL (Arab, Ibrani, Persia, Urdu)
1. `<html dir="rtl" lang="ar">` atau `dir="rtl"` pada blok yang berisi teks Arab saja (ayat, doa, nama dalam huruf Arab). Teks Latin di dalamnya tetap LTR otomatis; bungkus angka/kode campuran dengan `<bdi>`.
2. Pakai properti logis, bukan fisik: `margin-inline-start/end`, `padding-inline`, `inset-inline-start`, `border-inline-start`, `text-align: start/end`. `margin-left`, `left:`, `text-align: left` tidak ikut terbalik (shotcheck: RTL-ADVICE).
3. Ikon arah (panah, chevron "berikutnya", progress) dibalik dengan `:dir(rtl) .ico-arah { transform: scaleX(-1) }`. Ikon yang bukan arah (centang, jam, logo, play media) jangan dibalik.
4. Font: pakai keluarga yang punya subset `arabic`/`hebrew` (google-fonts.csv kolom subsets; voices.csv kolom `rtl_font`): IBM Plex Sans Arabic, Readex Pro, Alexandria, Cairo, Tajawal, Almarai, Vazirmatn, Noto Naskh Arabic, Amiri (teks klasik/ayat), Noto Sans Hebrew, Heebo, Frank Ruhl Libre. Jangan memakai huruf Arab sebagai hiasan pada teks Latin.
5. Ukuran: huruf Arab butuh 1-2 langkah lebih besar dari Latin pada ukuran yang sama (x-height optik lebih kecil) dan `line-height` 1.7-1.9 untuk naskh. Jangan `letter-spacing` pada Arab (memutus sambungan huruf) dan jangan `text-transform: uppercase`.
6. Angka: tentukan Arab-Indic (٠١٢) atau Latin (012) sekali per produk; nominal uang tetap satu sistem.
7. Formulir: label dan pesan error ikut `text-align: start`; input telepon/email/IBAN tetap `dir="ltr"`.
8. Uji: `shotcheck.py halaman/ --stress` membuka halaman dengan `dir=rtl` di 1280 dan 390, menyimpan `*-rtl.png`, dan melapor RTL (halaman melebar / elemen keluar tepi kiri) + RTL-ADVICE (jumlah blok teks dengan text-align:left fisik).

## Checklist serah
- [ ] `shotcheck.py --stress` tanpa LONG/RTL (RTL-ADVICE boleh bila halaman tidak akan RTL; tulis alasannya)
- [ ] Tidak ada lebar tetap pada kontrol berteks
- [ ] Font punya subset aksara yang dipakai
- [ ] Ikon arah dibalik di RTL, ikon lain tidak
