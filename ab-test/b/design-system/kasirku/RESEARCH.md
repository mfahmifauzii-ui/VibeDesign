# RESEARCH.md - Kasirku

> Protokol dk-competitor. Industri: SaaS - POS / Kasir UMKM. Catatan jujur: sesi ini hanya bisa WebSearch (ringkasan hasil pencarian, 2026-12-06); situs vendor TIDAK dibuka, jadi detail UI/flow bertingkat memory-unverified. Tidak ada angka kompetitor yang dikarang; harga hanya dikutip dari ringkasan HitPay (2025) dan perlu dicek ulang.

## Konteks industri
- Pertanyaan 3 detik pengguna: Omzet hari ini berapa dan stok apa yang mau habis?
- Keraguan utama pengguna: "Berapa biaya sebenarnya per bulan, dan kalau internet mati apakah kasir tetap jalan?" (hipotesis dari pola kategori, memory-unverified)

### Kompetitor 1: Moka POS (https://gojek.com/moka)
- Source level: memory-unverified (harga: ringkasan pencarian) | Tanggal cek: 2026-12-06
- Pain Point: harga mulai sekitar Rp299.000/bulan per cabang (ringkasan HitPay 2025), berat untuk warung dengan 1 kasir; harga baru terlihat setelah ke halaman paket.
- User Flow: daftar -> pilih outlet -> input produk -> transaksi -> pilih metode bayar (tunai/e-wallet) -> cetak/kirim struk; batal = void transaksi di riwayat.
- UI Craft: dasbor pelaporan padat, kartu putih, radius sedang, ikon linear, judul marketing besar dengan foto toko.
- UX Micro-Mechanics: pembayaran e-wallet di kasir, pantau inventori real-time; format rupiah standar.
- Typography: sans geometris umum (memory-unverified).

### Kompetitor 2: Pawoon (https://apps.apple.com/id/app/pawoon-pos/id1546031246)
- Source level: memory-unverified (fitur: ringkasan App Store) | Tanggal cek: 2026-12-06
- Pain Point: paket gratis dibatasi 7 transaksi/hari (ringkasan HitPay 2025), pengguna ramai cepat mentok dan dipaksa upgrade.
- User Flow: unduh -> daftar -> buat outlet -> produk -> kasir -> split bayar -> laporan; batal lewat riwayat.
- UI Craft: tampilan app dengan grid produk berwarna, tombol penuh, ikon filled.
- UX Micro-Mechanics: multi-outlet, split pembayaran; validasi stok tidak diverifikasi.
- Typography: sans netral (memory-unverified).

### Kompetitor 3: iReap POS (https://www.g2.com/products/ireap-pos/reviews)
- Source level: memory-unverified (G2/Capterra via pencarian; harga Capterra USD 4.99 vs HitPay Rp79.000 saling berbeda) | Tanggal cek: 2026-12-06
- Pain Point: versi Lite hanya 1 perangkat; fitur laporan lanjut di paket Pro, info paket tersebar.
- User Flow: unduh -> input barang + harga -> kasir -> stok -> laporan penjualan; batal via retur.
- UI Craft: antarmuka fungsional ala aplikasi ritel, padat, warna biru/hijau standar.
- UX Micro-Mechanics: manajemen barang, harga, stok, penjualan kasir.
- Typography: sans sistem (memory-unverified).

## Peta pembeda
- 3 klise yang dihindari: (1) hero gradien ungu-biru + 3 kartu ikon seragam; (2) foto stok kasir tersenyum + "Solusi UMKM Modern"; (3) harga disembunyikan sampai klik "Hubungi kami" / "Mulai gratis" tanpa batas jelas.
- 2 celah yang diisi: (1) harga dan batas paket terlihat di layar pertama, dihitung hidup (struk + biaya QRIS); (2) kasir tetap jalan offline dan struk dibaca seperti kertas warung sungguhan, bukan dasbor.
- Peta tipografi: kelas neo-grotesk/geometris sudah dimiliki segmen; kelas yang belum dipakai: mono tabular untuk angka uang bergaya struk (Geist Mono) dipasangkan dengan neo-grotesk Hanken Grotesk.

## Status riset
Research status: memory-unverified
