# Layout dan komposisi

## Grid

- 12 kolom, gutter fluid (`--gut`), outer margin = gutter. Desktop 12, ponsel 4 atau 6.
- Logika yang terlihat mengalahkan simetri: gantung semuanya dari 2 atau 3 garis vertikal kuat (kolom 1, 5, 9). Blok teks mulai di garis itu sepanjang situs.
- Ritme vertikal tidak konstan: 3 sampai 4 "suasana" (rapat, normal, lega, layar penuh), dibagikan sengaja per section.

## Keluarga section (tiap keluarga paling banyak sekali per halaman)

1. **Poster:** satu kata atau baris tampilan memenuhi lebar layar, meta kecil di sudut.
2. **Daftar indeks:** baris penuh (judul, jenis, harga) dengan pratinjau gambar saat hover.
3. **Pasangan asimetris:** gambar besar 7-8 kolom, teks 3-4 kolom bergeser vertikal.
4. **Dinding galeri:** gambar berbeda ukuran digantung di grid dengan sel kosong sengaja.
5. **Pita film / geser horizontal:** hanya untuk isi yang memang berurutan.
6. **Narasi lengket:** media lengket di satu sisi, bab bergulir di sisi lain.
7. **Pernyataan:** kalimat besar (display) melintasi 8 sampai 10 kolom, bernada manifesto.
8. **Data / fakta:** angka besar tabular dengan label kecil (hanya fakta, bukan "hero metric" dekorasi).
9. **Media penuh:** satu gambar atau adegan tepi ke tepi, teks di atasnya dengan scrim.
10. **Footer sebagai penutup:** nama atau ajakan raksasa, tautan nyata, cetakan kecil.

## Pola hero (pilih dari konsep)

Nama sebagai gambar (nama mega dengan bingkai empat sudut); kerja dulu (hero adalah karyanya); pernyataan (kalimat jelas tanpa gambar); adegan (foto atau video layar penuh yang mewujudkan konsep); bingkai terbagi (garis kuat membelah viewport). Hero menunjukkan apa ini dalam 3 detik: nama, apa yang dilakukan, ke mana pergi.

## Bingkai dan UI tetap

- Chip tetap (nav, jam, tombol) memakai warna terbalik dari palet agar selalu terbaca.
- **Tidak boleh menimpa isi.** Sembunyikan saat skrol turun di tengah halaman, tampilkan lagi saat skrol naik, selalu tampil di hero dan penutup.
- Bila latar berubah (skrol, waktu, bab), semua warna teks mengikuti lewat satu variabel di `<html>`. Cek keterbacaan di setiap keadaan, termasuk ujung halaman.

## Menyajikan karya atau daftar (pilih satu pola utama)

Daftar indeks + pratinjau (banyak item, identitas berbasis tipe), pasangan bergeser (3 sampai 6 visual kuat), dinding grid layar asli, pita horizontal (berurutan), karusel 3D (hanya bila konsep spasial), kasus berjejer layar penuh (sedikit, sangat kuat).

## Hirarki di dalam section (satu tingkat dominan)

Tiap section punya urutan baca yang bisa disebut: apa yang dibaca pertama, kedua, ketiga. Uji: menyipit atau blur layar; masih terlihat satu bentuk dominan?
- Satu elemen dominan per section (judul besar, benda besar, atau nama yang dipilih). Elemen lain jelas lebih kecil dan lebih redup; selisih ukuran minimal sekitar 1,5 kali, bukan 10 persen.
- Daftar yang bisa dipilih: yang aktif besar dan gelap dengan penjelasannya terbuka; yang tidak aktif kecil dan redup tapi tetap terbaca (kontras AA). Info yang sama di tiap baris (harga, durasi) seragam, rata, dan konsisten.
- Judul section tidak harus yang terbesar. Bila isi yang dipilih adalah bintangnya, judul boleh kecil dan redup.
- Teks kecil yang menjadi satu-satunya pembeda hirarki (mis. hanya harga yang berbeda ukuran) bukan hirarki.

## Bukti berwujud, bukan bentuk kosong

Bentuk hias tanpa isi (tiga lingkaran dengan kalimat, tiga kotak bergaris) tidak menjelaskan apa pun. Bila sebuah janji atau fitur perlu ditunjukkan, gambar bendanya: lembar rincian biaya, layar alat, tangkapan percakapan, peta, formulir, struk. Tiap benda berbentuk berbeda dan bertingkat letaknya; kalimat di bawahnya ukuran jelas (kalimat utama besar, penjelasan kecil tapi terbaca). Tanpa foto, benda yang digambar dengan HTML/CSS/SVG dari dunia subjek lebih meyakinkan daripada bentuk geometris abstrak.

## Mobile 390

- **Desain ulang, jangan kecilkan.** Tipe mega dituning ulang (cek tidak terpotong), grid jadi 1 atau 2 kolom dengan offset sengaja, bingkai tetap menyusut jadi bilah atas + aksi.
- Ganti interaksi hover: daftar dengan pratinjau jadi thumbnail sebaris; efek kursor jadi setara tap/skrol; geser horizontal jadi scroll-snap asli.
- Momen khas tetap ada dalam bentuk yang disesuaikan, tidak dihapus tanpa pengganti.
- Uji: tanpa overflow horizontal, tidak ada yang tersembunyi di balik UI browser (`100svh`), target tap 44px untuk aksi utama.
- Baris `1fr` di hero grid mendorong isi ke bawah dan meninggalkan lubang di ponsel tinggi: pakai baris `auto`.
- Judul nowrap dengan `vw`: hitung lebarnya, "Pangkas" 7 huruf di 30vw terpotong di 390.
