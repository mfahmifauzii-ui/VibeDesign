# Permukaan: operate, read, mobile

Teater skrol dan konsep metafora tidak berlaku di app. Ambisi tampil sebagai ketepatan dan kehematan; pola yang sudah dikenal pengguna mendapat tempatnya.

## Operate (app, CMS, dashboard)

- **Konsep = ritme + satu momen.** Pilih ritme kepadatan (padat seperti spreadsheet, atau lega seperti editor) dari pekerjaan penggunanya, dan satu momen gerak (mis. baris baru masuk, panel geser, angka berganti). Layout dan kontrol tetap standar.
- Pinjam dari dunia konsep hanya tipe, palet, kepadatan, dan satu gerakan. Jangan meniru alat (terminal, osiloskop) sebagai kostum.
- Satu aksi utama per layar. Kontrol dikelompokkan, maksimal 4 pilihan terlihat di satu titik keputusan, sisanya di menu.
- **State nyata wajib:** memuat (skeleton), kosong (apa yang akan muncul + cara mengisi), galat (masalah + cara pulih), sukses. Tabel punya urut, filter, baris terpilih, paginasi.
- Navigasi: lokasi saat ini selalu terlihat. Sidebar 5 item teratas maksimal, sisanya dikelompokkan.
- Form: label terlihat, galat di dekat kolom, helper text, tidak ada placeholder sebagai label.
- Data contoh realistis dan bervariasi (panjang nama berbeda, status campuran, satu baris panjang yang menguji potong).
- Grafik hanya bila membantu keputusan; legenda dan label langsung, bukan hanya warna.
- Palet: dari merek atau paket industri; satu aksen untuk aksi utama, warna semantik untuk status, dengan kontras AA.
- Tipe: satu keluarga fungsional, angka tabular, tabel dengan baris 36 sampai 48px.

## Read (docs, artikel)

Struktur untuk pemahaman dulu: ukuran baris 60 sampai 70 karakter, hierarki heading jelas, navigasi samping dengan lokasi saat ini, kode berfont mono hanya untuk kode, ringkasan di atas, tautan bermakna. Ambisi = tipografi bagus, bukan gerak.

## Mobile app 390

- Mock HTML 390px: bilah atas, tab bar bawah (maksimal 5), bottom sheet, area aman (`env(safe-area-inset-*)`).
- Target sentuh 44px, ibu jari menjangkau aksi utama di bawah.
- Satu tugas per layar; progres terlihat pada alur multi-langkah.
- Ganti hover dengan tekan; umpan balik tekan 80 sampai 120ms.
- Tangkap di 390x844 dan cek tidak ada yang tersembunyi di balik bilah browser.

## Kapan memakai vdj-ux

Operate dan mobile app wajib membaca `.vdj/ux.md` dulu (layar, alur, state). Bila skill vdj-ux belum ada, tulis sendiri daftar layar + state di awal design.md.
