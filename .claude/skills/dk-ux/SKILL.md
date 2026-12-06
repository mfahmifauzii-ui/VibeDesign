---
name: dk-ux
description: UX guidelines, micro-mechanics, forms, states, and app completeness. Use when user asks for UX, interaction, form, validation, loading, empty state, error state, input formatting, picker, tabs, segmented control, bottom sheet, modal, filter, search, or app completeness (profile, PIN, password, FAQ, terms, privacy, logout). Use when building any interactive flow. Do NOT trigger for pure visual style.
---

# DK UX - Panduan + Micro-Mechanics

## Data
- data/ux-guidelines.csv - 205 panduan (sebagian diimpor lewat dk-core/scripts/import_upm.py dari ui-ux-pro-max: z-index/stacking, gestur, pull-to-refresh, haptik, WCAG 2.2 focus appearance / accessible authentication / redundant entry, interaksi AI, UI spasial, 9 aturan peta, performa, pemulihan error). `search.py --design-system` memilih baris yang relevan untuk produk (MASTER.md bagian 7); baris peta, spasial, AI, dan keberlanjutan hanya dipilih bila produk menyentuh topik itu. Kolom: id, category, issue, platform, description, do, dont, code_good, code_bad, severity. Severity: P0 (pemblokir), P1 (mayor), P2 (polesan). Tiap baris punya contoh kode baik/buruk. Pakai contoh itu, JANGAN diparafrasekan jadi saran samar.

## Cara pakai
python3 SKILLS/dk-core/scripts/search.py "thousand separator input" --domain ux
python3 SKILLS/dk-core/scripts/search.py "form validation error" --domain ux
python3 SKILLS/dk-core/scripts/search.py "empty state" --domain ux
python3 SKILLS/dk-core/scripts/search.py "badge chip label wraps" --domain ux

## Micro-Mechanics (tidak bisa ditawar)

### 1. Format input - pemisah ribuan
- Input nominal WAJIB terformat langsung: mengetik 1000000 -> tampil 1.000.000 (lokal ID) atau 1,000,000 (lokal EN). Jangan pernah menampilkan 1000000 mentah di kolom uang.
- Simpan nilai mentah di state, nilai terformat di tampilan. Kursor TIDAK boleh lompat ke akhir di setiap ketukan.
- Pola kode ada di baris CSV ux-input-thousand. Pakai itu.

### 2. Picker, bukan dropdown buta
- Picker rekening / tujuan / kategori / varian / jadwal WAJIB menampilkan info pembeda: bank + 4 digit terakhir + saldo untuk rekening, harga + stok untuk varian, tanggal + jam + dokter untuk jadwal.
- Jangan pakai <select> buta yang hanya berisi nama. Pakai kartu / sheet picker rekening dengan info.

### 3. Tabs vs Segmented Control
- Tabs = panel konten. Segmented = mode/skema/periode. Lihat dk-core.
- Jangan pakai bottom sheet untuk konten utama.

### 4. Validasi
- Validasi inline, pesan spesifik: "Nomor HP harus 10-13 digit", BUKAN "Input tidak valid".
- Pertahankan isian pengguna saat error. Jangan mengosongkan formulir saat kirim gagal.
- Tampilkan peringatan perubahan belum tersimpan bila pengguna meninggalkan formulir yang sudah diisi.
- Sediakan undo untuk aksi destruktif (hapus, transfer, batal).

### 5. 4 state per alur
- Loading: aksi berlabel (Memproses transfer...) + skeleton, BUKAN spinner generik saja.
- Empty: penjelasan + tombol aksi berikutnya. Jangan layar kosong.
- Error: penyebab spesifik + cara memperbaiki + coba lagi. Jangan "Terjadi kesalahan".
- Sukses / konfirmasi: ringkasan (nominal, tujuan, waktu, ref) + langkah berikutnya (struk, selesai, kembali).

## Kelengkapan aplikasi (wajib untuk aplikasi)
Setiap aplikasi dengan akun WAJIB punya:
- Navigasi utama: maks 4-5 tujuan, selaras dengan tugas inti.
- Profil / Akun: layar penuh, BUKAN sekadar menu avatar.
  - Keamanan: Ganti PIN / Ganti Password (dengan verifikasi + konfirmasi), pengaturan biometrik / sesi.
  - Bantuan: FAQ / Pusat Bantuan yang menjawab keraguan nyata di industrinya.
  - Legal: S&K + Kebijakan Privasi yang bisa dibuka/dibaca.
  - Sesi: Keluar dengan konfirmasi, agar sesi tidak terputus tanpa sengaja.
- Transaksi / Riwayat: filter + pencarian yang benar-benar berfungsi, tampilan struk/detail.

## Aksesibilitas (P0)
- Kontras: >= 4,5:1 teks normal, >= 3:1 teks besar. Makna badge TIDAK hanya lewat warna.
- Sentuh: >= 44x44px di layar sentuh.
- Fokus: fokus terlihat untuk keyboard. Chip interaktif butuh semantik native + state terprogram.
- Teks: wajib mengalir ulang tanpa terpotong pada lebar sempit, zoom, skala teks, override spasi. URL/ID panjang boleh membungkus.
- Motion: hormati prefers-reduced-motion. Interaksi cepat boleh membatalkan animasi, tetapi state akhir + fokus + konten harus tetap benar.
- Dialog: fokus terperangkap, Escape menutup, fokus kembali ke pemicu.

## Teks tangguh + UI ringkas
- Judul: pembungkusan seimbang adalah peningkatan, BUKAN jaminan. Desain harus bekerja dengan pembungkusan alami.
- Chip/tag: membungkus atau pakai pengungkap +n yang bisa dioperasikan. Label ringkas tetap utuh bila memungkinkan; pemotongan butuh jalur nilai penuh yang aksesibel untuk keyboard/pointer/sentuh.
- Hitungan langsung butuh konteks bermakna (3 belum dibaca, BUKAN hanya 3).

## Formulir + Peta + Error
- Menghapus error yang sudah diperbaiki: hapus pesan error saat input menjadi valid, pertahankan isian.
- Peringatan belum tersimpan: peringatkan sebelum meninggalkan formulir yang sudah diisi.
- Peta (bila ada): atribusi, popup aksesibel, label cluster, legenda choropleth yang TIDAK hanya warna.
- Enter yang aman untuk IME: Enter TIDAK boleh mengirim saat IME sedang menyusun (input Cina/Jepang/Korea).

## Penanganan gagal
Bila kueri UX menghasilkan 0 baris, ulangi dengan istilah lebih sederhana (validation, bukan inline validation thousand separator). Jangan mengarang ID panduan.
