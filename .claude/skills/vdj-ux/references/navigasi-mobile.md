# Navigasi dan mobile 390

## Navigasi umum

- Lokasi saat ini selalu terlihat (item aktif, breadcrumb, judul layar). Kembali bisa diprediksi.
- Web app: sidebar kiri untuk 5 sampai 8 area utama, dikelompokkan; atau navigasi atas untuk 3-5. Pencarian global di tempat tetap.
- Navigasi utama maksimal 5 butir terlihat; sisanya "Lainnya" atau pengelompokan.
- Tautan nyata dan tombol nyata (semantik), fokus terlihat, urutan Tab sesuai urutan visual.
- Modal hanya bila perlu menyela: fokus masuk, Tab terkurung, Escape menutup, fokus kembali ke pemicu, ada tombol tutup yang jelas.

## Mobile app 390px (mock HTML)

- Struktur: bilah atas (judul + 1 aksi), area konten gulir, tab bar bawah (3-5 tab, ikon + label), bottom sheet untuk aksi sekunder dan form singkat.
- Area aman: `env(safe-area-inset-top/bottom)` pada bilah atas dan tab bar; konten tidak tersembunyi di balik bilah browser (`100svh`).
- Satu tugas per layar; progres terlihat pada alur multi-langkah; kembali selalu mungkin.
- Target sentuh 44px dengan jarak 8px; aksi utama di jangkauan ibu jari (bawah).
- Tidak ada hover. Umpan balik tekan 80-120ms (skala 0.97 atau perubahan latar). Haptik tidak tersedia di mock; sebut saja di catatan.
- Gestur (geser untuk menghapus, tarik untuk menyegarkan) selalu punya padanan tombol.
- Keyboard virtual: kolom aktif tidak tertutup; jenis input yang tepat (`inputmode`, `type=tel`, `email`).
- Daftar panjang: baris dua baris (judul + meta + nilai di kanan), pemisah tipis, bukan kartu bersarang.
- Tangkap dan periksa di 390x844 sebagai layar tunggal; untuk mockup presentasi, tampilkan beberapa layar berdampingan di halaman pembungkus (bingkai ponsel sederhana, bukan perangkat 3D).

## Dasar aksesibilitas yang selalu ada

Kontras 4.5:1 teks biasa dan 3:1 teks besar/ikon; fokus terlihat; semua fungsi terjangkau keyboard; label pada setiap kontrol; alt untuk gambar bermakna; `prefers-reduced-motion`; jangan hanya warna untuk menyampaikan status.
