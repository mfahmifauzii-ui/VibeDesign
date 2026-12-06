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

## Daftar resep ada di data, bukan di sini
43 resep (hero H1-H12, bagian S1-S19, beranda/layar app M1-M12) ada di `../data/recipes.csv` dengan kolom `kind`, `shape`, `fits`, `avoid`, `description`. `search.py --design-system` memilihkan 1 hero (atau beranda app) + 3 bagian + S8 penutup sesuai kategori industri dan menuliskan kodenya ke MASTER.md bagian 2. Pilihan script adalah titik awal yang boleh diganti dengan alasan tertulis, tetapi tidak boleh dikosongkan. Lihat semua: `search.py "" --domain recipe`.

Aturan pemilihan: resep harus cocok kategori (`fits`) dan tidak masuk `avoid`; tiga bagian terpilih selalu berbeda `shape` supaya tidak ada tiga bagian berbentuk sama berturut-turut.

Kerangka app 390: header 56-64px, isi bergulir, navigasi bawah 4-5 tujuan (64px + safe-area, ikon + label, item aktif jelas dengan bentuk dan warna), tombol utama 48-56px, padding 20px.

## Contoh pasangan resep
| Brief | Hero/beranda | Bagian | Signature visual |
|---|---|---|---|
| Booking bengkel | H3 alat | S2, S1, S8 | Nota estimasi bergerigi yang terisi saat memilih servis |
| Landing bimbel | H1 poster | S3, S1, S2, S7 | Lembar jawaban LJK dengan bulatan yang terisi |
| PDP skincare | H2 objek | S4, S6, S7 | Botol pipet SVG besar dengan tetesan dan label bahan |
| Harga devtool | H4 panggung gelap | S2, S3, S7 | Grafik menit build seperti log terminal |
| App RT/RW | M1 + M2 | M3, M4, M5 | Kartu akses gate dengan pola peta cluster |

Pasangan di atas hanya contoh. Untuk brief lain, pilih dari kebutuhan: alat di hero jika pengguna datang untuk menghitung/memesan, poster jika untuk diyakinkan, objek jika untuk melihat barang.
