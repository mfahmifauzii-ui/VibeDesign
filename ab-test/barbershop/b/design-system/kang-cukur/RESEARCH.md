# RESEARCH.md - Kang Cukur


## Konteks industri
- Pertanyaan 3 detik pengguna: Apakah salon ini cocok dan bisa booking?
- Keraguan utama pengguna: apakah harganya benar-benar segitu, dan berapa lama antre.

### Kompetitor 1: Marco's Chop Shop (https://marcoschopshop.com)
- Source level: observed | Tanggal cek: 2026-12-07
- Evidence: research/marcoschopshop-com (juga research/marcoschopshop-com-services dan research/marcoschopshop-com-stores)
- Konten & urutan section: hero foto penuh barber bekerja, judul "Redefining the barbershop experience", dua tombol Bookings dan Our Stores. Nav: About, Gallery, Stores, Services. Halaman Services: kategori Experiences, Hair, Shaves, Other Services, tiap layanan berupa judul + paragraf panjang + ilustrasi tinta. Halaman Stores: 16 cabang (mal di Jakarta, Tangerang, Bali) dengan alamat, jam, telepon, tautan Map Location dan Pricing.
- Pain Point: halaman Services tidak menampilkan satu pun harga; pengunjung harus membuka tautan Pricing di tiap cabang. Deskripsi panjang menyulitkan membandingkan layanan.
- User Flow: Services (baca deskripsi) > Stores (pilih cabang) > Pricing (baru melihat harga) > Bookings.
- UI Craft: foto gelap dengan overlay, huruf judul slab-poster gaya cetak lama, tombol kuning-emas solid dan tombol outline berpasangan, ilustrasi tinta di tiap kategori.
- UX Micro-Mechanics: tidak ada form di halaman yang diamati; booking dilempar ke tombol Bookings.
- Motion & micro-animation: 5 transition; hover Bookings backgroundColor rgb(210,143,0) -> rgb(147,100,0), hover Our Stores outline -> terisi; reduced-motion: False; elemen muncul saat scroll: 0.
- Typography: judul display bergaya poster (roosevelt02), body Inter; judul h1 tidak terdeteksi sebagai h1 (0px).

### Kompetitor 2: Barberia Indonesia (https://barberiaindonesia.com)
- Source level: observed | Tanggal cek: 2026-12-07
- Evidence: research/barberiaindonesia-com
- Konten & urutan section: nav teks kecil (Our Story, Barbershops & Grooming Parlours, Grooming Experiences, More); hero foto penuh barber mencukur klien dengan satu kalimat "A nonpareil grooming experience for discerning gentlemen"; blok Appointments dengan satu tombol BOOK NOW dan jam buka Senin-Minggu 10.00-22.00 WIB; footer ikon sosial.
- Pain Point: halaman depan tidak menyebut layanan maupun harga sama sekali; hanya suasana dan satu tombol.
- User Flow: Book Now (satu form dengan satu kolom teks) atau menjelajah menu atas.
- UI Craft: tipografi serif bermerek berspasi lebar, foto sebagai satu-satunya hero, banyak ruang kosong, ikon sosial kecil.
- UX Micro-Mechanics: 1 form (field teks) di blok booking; jam buka ditulis eksplisit.
- Motion & micro-animation: 21 transition, 5 elemen muncul saat scroll; hover BOOK NOW: tidak ada perubahan terukur; reduced-motion: False.
- Typography: EB Garamond (judul) dan Lato (body), huruf kapital berspasi lebar.

### Kompetitor 3: Chief Barber & Supplies Co.
- Source level: memory-unverified | Tanggal cek: 2026-12-07
- Evidence: Blocked-reason: https://chiefbarber.com ERR_NAME_NOT_RESOLVED (alamat situs ditebak, bukan dari sumber resmi). Dari panduan NOW! Jakarta hanya diketahui bahwa booking dilakukan lewat WhatsApp per cabang dan harga potong Rp125.000 (per Feb 2024).
- Konten & urutan section: tidak diamati.
- Pain Point: tidak diamati; hanya klaim booking via WhatsApp per cabang dari hasil pencarian.
- User Flow: tidak diamati.
- UI Craft: tidak diamati.
- UX Micro-Mechanics: tidak diamati.
- Motion & micro-animation: tidak diamati.
- Typography: tidak diamati.

## Suara pengguna (pain point dari sumber nyata)
- Barber dirotasi antar cabang, jadi pengunjung disarankan menelepon dulu untuk memastikan barber favoritnya ada sebelum reservasi (teks panduan NOW! Jakarta): https://www.nowjakarta.co.id/?p=85790
- Booking dilakukan lewat WhatsApp per cabang, bukan satu pintu (panduan yang sama): https://www.nowjakarta.co.id/?p=85790
- Harga hanya tertulis di artikel pihak ketiga dan bervariasi: Chief Barber Rp125.000 potong (per Feb 2024), Retrocut Rp170.000 potong (panduan yang sama): https://www.nowjakarta.co.id/?p=85790

## Peta pembeda
- 3 klise: tagline "premium grooming experience" tanpa isi; hero hanya foto dan satu tombol; harga tersembunyi di tautan terpisah.
- 2 celah: harga tampil langsung di halaman layanan; deskripsi satu-dua baris yang bisa dipindai.
- Peta tipografi: Marco's slab-poster + Inter; Barberia serif berspasi lebar + Lato; Kang Cukur memakai Bebas Neue + Barlow (kondensed tegas, bukan serif mewah).

## Status riset
Dua situs barbershop diamati langsung (observed), satu tidak dapat dibuka (memory-unverified). Riset pertama versi ini memakai Fresha dan Jendela360, yang ternyata direktori salon dan portal apartemen; keduanya dibuang karena bukan barbershop.
