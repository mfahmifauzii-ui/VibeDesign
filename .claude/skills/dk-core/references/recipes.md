# Resep komposisi (v14)

Baca file ini di langkah Komposisi. Pilih 1 resep hero + 2-4 resep bagian (web) atau 1 resep beranda + resep layar (app). Tulis kodenya di MASTER.md bagian 2. Resep adalah titik awal: ubah proporsi, jangan ubah prinsipnya.

## Prinsip yang berlaku di semua resep

**Skala tipografi dramatis, anak tangga sedikit.** Pakai 4 ukuran saja: display, judul bagian, body, kecil. Lompatannya besar.
| | Web 1280 | Web 390 | App 390 |
|---|---|---|---|
| Display (hero / angka kunci) | 72-120px, `--text-display` | 40-56px | 32-44px, `--text-display-app`; angka signature (saldo, nomor antrean) boleh 56-72px |
| Judul bagian | 36-56px | 28-34px | 20-24px |
| Body | 17-19px | 16-17px | 15-16px |
| Kecil / label | 13-14px, huruf kapital + tracking 0.08em boleh | 13px | 12-13px |
| Rasio display/body minimal | 4 | 2,5 | 2 |
- Display: `line-height: var(--leading-display)` (0,9-1,0), `letter-spacing: var(--tracking-display)`, `text-wrap: balance`. Satu kata atau angka boleh diberi warna/garis bawah tebal/miring, bukan seluruh kalimat.
- Angka besar adalah tipografi juga: harga, sisa slot, skor, saldo, nomor antrean tampil di ukuran display dengan `font-variant-numeric: tabular-nums`.
- Jangan rata tengah untuk teks lebih dari 2 baris. Hero rata kiri lebih kuat daripada rata tengah, kecuali resep H5.

**Ritme jarak: ketat di dalam, longgar di antara.**
- Di dalam satu grup (label-judul-teks-tombol): 8-16px (`--group-gap`). Di antara grup dalam satu bagian: 32-64px (`--block-gap`). Di antara bagian: 96-144px desktop, 56-80px mobile (`--section-y`). Rasio antar-grup : dalam-grup minimal 3:1. Kalau semua jarak 24px, halaman terasa datar.
- Selang-seling kepadatan: bagian lapang (hero, kutipan) lalu bagian padat (tabel, jadwal, grid kecil). Jangan tiga bagian lapang berturut-turut.
- Ganti latar tiap 1-2 bagian (permukaan terang, gelap, warna brand, bertekstur). Minimal 3 warna permukaan di satu halaman.
- Pecahkan grid sekali per halaman: elemen yang menembus batas kolom (bleed), menumpuk ke bagian berikutnya (margin negatif), atau miring 2-4 derajat. Satu kali saja, di tempat signature.

**Satu elemen dominan per layar.** Setiap tinggi viewport punya satu benda yang terbesar dan paling kontras. Kalau dua benda sama besar, kecilkan salah satu.

## Pecah ritme (v14)
Halaman AI biasanya: judul tengah + paragraf + grid kartu, diulang 5 kali dengan latar sama. Aturan:
- **Tidak ada tiga bagian berturut-turut dengan bentuk sama** (judul + grid kartu). Selingi dengan salah satu: daftar bernomor besar, tabel/perbandingan, zig-zag teks-visual, satu kartu lebar, kutipan penuh, garis waktu. (`tastecheck.py` T7)
- **Judul rata kiri sebagai bawaan.** Rata tengah hanya untuk 1 momen (penutup/CTA akhir).
- **Ganti latar tiap 2-3 bagian**: satu pita gelap atau jenuh dari palet, bukan abu muda yang hampir sama.
- **Variasikan lebar**: satu bagian full-bleed, satu bagian kolom sempit 65ch, satu grid lebar.
- **Ukuran kartu tidak seragam**: bila harus grid, satu kartu 2x (bento) atau satu sorotan.
- **Eyebrow/label kecil maksimal 2 bagian** (scan W5). Nomor bagian (01, 02) atau garis juga boleh, tapi pilih satu sistem.

## Web: resep hero (pilih 1)

**H1 Poster tipografi.** Judul display 96-120px memenuhi 8 dari 12 kolom, 2-3 baris, satu kata diberi aksen. Di kanan/bawah: satu blok kecil padat (harga mulai, slot berikutnya, CTA). Cocok: brand dengan klaim tajam, bimbel, jasa. Signature: kata kunci dibentuk khusus (outline, coretan SVG, highlight miring).
```
.hero{display:grid;grid-template-columns:repeat(12,1fr);gap:var(--space-6);padding-block:var(--space-24) var(--space-16)}
.hero h1{grid-column:1/9;font-size:var(--text-display);line-height:var(--leading-display);letter-spacing:var(--tracking-display)}
.hero .aside{grid-column:9/13;align-self:end}
```
**H2 Split objek.** Kiri 5 kolom teks (display 64-88px), kanan 7 kolom objek besar buatan SVG/CSS (produk, alat, struk, kartu) yang menembus tepi kanan layar (bleed) dan sedikit keluar ke bagian berikutnya. Cocok: produk fisik, skincare, bengkel (motor/onderdil), fintech (kartu). Signature: objek itu sendiri.

**H3 Alat di hero.** Kalkulator/estimator/pemilih slot hidup langsung di hero, 6-7 kolom, dengan angka hasil di ukuran display. Judul lebih pendek (48-64px) di atasnya. Cocok: harga, booking, kalkulator. Signature: angka hasil yang bergerak saat input berubah.

**H4 Panggung gelap.** Latar gelap penuh (warna text/primary dari token), judul terang 80-112px, satu visual bercahaya lembut (bukan orb neon): grid garis, kontur, atau objek dengan rim-light. Bagian berikutnya terang, kontrasnya jadi ritme. Cocok: devtool, premium, malam/hiburan.

**H5 Bingkai editorial.** Rata tengah sempit (max 14ch untuk judul), serif display besar, garis tipis dan nomor edisi/tanggal seperti sampul majalah, satu ilustrasi/foto placeholder vertikal 3:4 di bawahnya. Cocok: brand lokal, kuliner, budaya, skincare premium.

**H6 Mosaik bento asimetris.** Grid 12 kolom x 2-3 baris dengan sel berukuran beda (1 sel 6x2 berisi judul, sel lain berisi angka besar, pola, objek, testimoni berlabel). Jangan semua sel sama. Cocok: SaaS, marketplace, komunitas. Hindari bila isinya hanya 3 fitur (itu HF1).

## Web: resep bagian (pilih 2-4)

**S1 Daftar bernomor raksasa.** Nomor 01-04 di 96-160px warna tipis (outline atau 15% opasitas), judul + teks di sebelahnya, baris dipisah garis. Pengganti 3 kartu ikon. Untuk: cara kerja, program, langkah booking.

**S2 Tabel yang dirancang.** Tabel harga/jadwal/perbandingan dengan baris tebal untuk pilihan yang disarankan, angka tabular rata kanan, kolom pertama sticky di mobile (atau berubah jadi daftar kartu di 390). Untuk: harga, tarif, jadwal, spesifikasi.

**S3 Angka panggung.** Satu angka sangat besar (display) + kalimat penjelas + sumber/label contoh, di latar warna brand penuh. Maksimal 1-2 kali per halaman. Untuk: janji utama (biaya tertulis, kelas maks 15, bayar per menit).

**S4 Zig-zag dengan objek.** 2-3 baris, objek SVG besar bergantian kiri/kanan, teks di sisi lain, objeknya beda tiap baris (bukan ikon yang sama dibesarkan). Untuk: kandungan produk, fitur inti, sebelum/sesudah.

**S5 Pita marquee / ticker.** Pita tipis penuh lebar dengan teks besar berulang atau logo/izin/area layanan, bergerak lambat (berhenti saat prefers-reduced-motion). Pemisah antar bagian, bukan konten utama.

**S6 Kutipan lebar.** Satu testimoni/kutipan 32-48px serif atau italic, nama + label "contoh" bila fiktif, latar bertekstur. Satu kutipan kuat lebih baik dari carousel 6 testimoni.

**S7 FAQ dua kolom.** Judul besar sticky di kiri (4 kolom), akordeon di kanan (8 kolom). Pertanyaan dari keraguan nyata industri.

**S8 Penutup besar.** CTA akhir dengan judul display (setara hero) dan satu tombol besar, latar kontras. Footer padat di bawahnya (alamat, jam, kontak, izin).

## App mobile 390: resep (pilih 1 beranda + layar lain)

Kerangka umum: header 56-64px, isi bergulir, navigasi bawah 4-5 tujuan (64px + safe-area, ikon + label, item aktif jelas dengan warna dan bentuk, bukan warna saja), tombol utama 48-56px. Lebar isi 390 dengan padding 20px.

**M1 Kartu hero angka.** Beranda dibuka kartu lebar penuh (radius besar, latar brand/gradasi lembut/pola) berisi satu angka kunci di 36-44px (tagihan bulan ini, saldo, nomor antrean) + 1 aksi utama. Di bawahnya aksi cepat 4 ikon dalam satu baris, lalu daftar terbaru. Signature: kartu itu (pola khas, bentuk tiket, struk bergerigi, kartu akses).

**M2 Header melengkung / bertumpuk.** Header berwarna setinggi 180-220px dengan sapaan + konteks (nama cluster, blok rumah), kartu putih menumpuk 40-60px ke atas header. Memberi kedalaman tanpa bayangan berat.

**M3 Daftar bertanggal (timeline).** Riwayat/pengumuman dikelompokkan per tanggal dengan label sticky ("Hari ini", "Minggu lalu"), item punya status chip berwarna + teks. Untuk: riwayat bayar, info warga, kunjungan.

**M4 Layar bayar fokus.** Satu layar satu keputusan: ringkasan tagihan di atas (rincian bisa dibuka), pemilih metode dengan info pembeda (VA bank, e-wallet, saldo), total besar di bawah menempel di atas tombol "Bayar Rp…". Setelah bayar: layar sukses dengan struk (nomor ref, waktu, rincian) dan tombol bagikan/unduh.

**M5 Kartu fisik digital.** Kartu akses/kartu anggota/kartu BPJS digambar seperti benda nyata (rasio 1,586:1, chip, pola guilloché/garis, nomor tabular), bisa dibalik atau menampilkan QR. Pengajuan: stepper 3 langkah (data, dokumen/foto, tinjau) + status (diajukan, diproses, siap diambil).

**M6 Sheet aksi.** Aksi sekunder (pilih metode, tambah tamu, filter) muncul dari bawah sebagai sheet dengan handle, tinggi sesuai isi, latar meredup. Bukan untuk konten utama.

**M7 Status kosong berilustrasi.** Empty/error/sukses memakai ilustrasi SVG kecil (120-160px) khas aplikasi + satu kalimat + satu tombol. Jangan layar putih dengan teks abu-abu saja.

## Contoh pasangan resep
| Brief | Hero/beranda | Bagian | Signature visual |
|---|---|---|---|
| Booking bengkel | H3 alat | S2, S1, S8 | Nota estimasi bergerigi yang terisi saat memilih servis |
| Landing bimbel | H1 poster | S3, S1, S2, S7 | Lembar jawaban LJK dengan bulatan yang terisi |
| PDP skincare | H2 objek | S4, S6, S7 | Botol pipet SVG besar dengan tetesan dan label bahan |
| Harga devtool | H4 panggung gelap | S2, S3, S7 | Grafik menit build seperti log terminal |
| App RT/RW | M1 + M2 | M3, M4, M5 | Kartu akses gate dengan pola peta cluster |

Pasangan di atas hanya contoh. Untuk brief lain, pilih dari kebutuhan: alat di hero jika pengguna datang untuk menghitung/memesan, poster jika untuk diyakinkan, objek jika untuk melihat barang.
