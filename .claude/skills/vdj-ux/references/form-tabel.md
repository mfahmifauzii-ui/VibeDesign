# Form, tabel, filter, grafik

## Form

- Label selalu terlihat di atas kolom (bukan placeholder sebagai label). Satu kolom vertikal kecuali pasangan alami (tanggal mulai/akhir).
- Bantu dengan format dan contoh: `0812-...`, `Rp 1.000.000` (format langsung saat mengetik, nilai mentah di state).
- Validasi inline saat blur atau setelah selesai mengetik, bukan saat tiap tombol. Galat di bawah kolom, spesifik ("Nomor harus 10-13 digit"), terhubung dengan `aria-describedby`; fokus ke kolom salah pertama saat kirim; ringkasan untuk form panjang.
- Hapus pesan galat begitu nilai sah. Jangan mengosongkan isian saat galat.
- Tombol kirim memakai kata kerja khusus ("Simpan alamat"), nonaktif saat proses, tidak nonaktif tanpa alasan sebelum kirim (lebih baik klik lalu jelaskan galat).
- Pilihan: segmented control untuk 2-4 opsi, select untuk 5+, pencarian untuk 20+. Picker akun/produk menampilkan detail yang membedakan, bukan nama saja.
- Kolom opsional ditandai "(opsional)"; wajib tidak perlu bintang bila hampir semuanya wajib.
- Tanggal: picker yang bisa diketik; zona waktu dan format Indonesia.

## Tabel

- Kolom: prioritas kiri ke kanan, nama/identitas pertama, aksi terakhir. Angka rata kanan, `tabular-nums`, satuan di header.
- Baris 36 sampai 48px (padat) atau 56 (lega). Header lengket pada gulir panjang.
- Urut (ikon + `aria-sort`), filter, pencarian, baris terpilih (checkbox + aksi massal), paginasi dengan jumlah total.
- Baris panjang dipotong dengan ellipsis + tooltip/ekspansi; jangan memecah tata letak.
- Mobile: tabel jadi daftar kartu dua baris (judul + meta) atau gulir horizontal dengan kolom identitas lengket. Jangan mengecilkan tabel.
- State memuat/kosong/galat milik tabel sendiri (lihat state.md).

## Filter dan pencarian

- Filter yang aktif terlihat sebagai tag yang bisa dihapus + tombol "Hapus semua".
- Jumlah hasil terlihat. Hasil kosong menawarkan cara melonggarkan.
- Pencarian langsung dengan debounce; menyorot kata cocok bila membantu.

## Grafik

- Hanya bila mengubah keputusan. Pilih jenis menurut pertanyaan: tren (garis), perbandingan (batang), proporsi sedikit (batang bertumpuk atau donat 2-4 irisan), distribusi (histogram).
- Label langsung pada seri, bukan legenda terpisah bila mungkin; jangan mengandalkan warna saja (pola, label).
- Sumbu mulai dari nol untuk batang. Satuan jelas. Tooltip untuk nilai tepat.
- Warna dari palet proyek (vdj-ui); satu seri aksen, sisanya netral.
- Mockup: data contoh yang punya bentuk cerita (naik, turun, anomali), bukan acak rata.
