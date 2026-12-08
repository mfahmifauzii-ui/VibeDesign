# Pola slop khas AI (v14)

Pola yang membuat halaman buatan AI terlihat sama satu sama lain. Satu pola belum tentu salah; **tiga atau lebih bersamaan = template**. Kolom "Dicek" menyebut alat yang menandainya. Semua W dan T adalah peringatan (tidak menggagalkan gerbang), S adalah gagal.

| # | Pola | Dicek | Ganti dengan |
|---|------|-------|--------------|
| 1 | Gradasi ungu-biru sebagai identitas | scan S1 | Arketipe palet dari `palettes.csv` |
| 2 | Emoji sebagai ikon | scan S2 | Satu keluarga ikon SVG |
| 3 | Satu font untuk semua / hanya Inter-Poppins-Roboto | scan S3, W10 | Suara tipe dari `voices.csv` |
| 4 | Krem + serif display + aksen terakota (default v9-v13 dan banyak model) | scan W9 | `search.py --design-system` memilih arketipe lain; pakai `--palette industry` hanya bila brand memang begitu |
| 5 | Teks bergradasi di judul | scan W2 | Warna solid; tekankan dengan ukuran atau garis bawah tebal |
| 6 | Blob/orb buram di belakang hero | scan W3 | Objek dari dunia produk (resep aset §3) atau pola bermakna |
| 7 | Kaca buram di semua kartu | scan W4 | Kaca di satu lapisan saja (navbar saat scroll) |
| 8 | Glow berwarna di tombol/kartu | scan W11 | Bayangan netral pendek atau garis 1-2px |
| 9 | Label kecil (eyebrow/pill) di atas hampir setiap judul | scan W5 | Dipakai di 1-2 bagian; sisanya nomor bagian, garis, atau tanpa label |
| 10 | Pita "100+ proyek · 100+ klien · 99% puas" | scan W6, HF3 | Bukti yang bisa dicek: nama produk/proyek, tahun, potongan layar, tautan demo |
| 11 | Ikon dalam kotak bulat di setiap kartu | scan W7 | Isi nyata per kartu: angka, potongan UI, diagram kecil, foto |
| 12 | Jendela browser/terminal palsu dengan 3 titik berisi garis abu-abu | scan W8 | Layar produk yang sebenarnya (digambar ulang dengan data nyata) |
| 13 | Kata klise: unlock, elevate, seamless, empower, solusi terbaik, era digital, mitra terpercaya | scan W1 | Kalimat spesifik: siapa, apa, berapa lama, contoh |
| 14 | Hero rata tengah + 2 tombol + 3 kartu fitur di bawahnya | scan HF1, tastecheck T7 | Resep hero H1-H6 (`recipes.md`), judul kiri/asimetris |
| 15 | Tiga bagian berturut-turut: judul + grid kartu yang sama | tastecheck T7, scan HF2 | Pecah ritme: daftar bernomor, tabel, zig-zag, satu kartu besar, pita gelap |
| 16 | Semua judul bagian rata tengah | tastecheck T7 | Rata kiri di sebagian besar bagian; tengah hanya untuk 1 momen |
| 17 | Latar sama di 4+ bagian berturut-turut | tastecheck T7, T6 | Satu pita berlatar beda (gelap/jenuh) tiap 2-3 bagian |
| 18 | Ilustrasi isometrik server/kubus/awan generik, orang 3D tanpa wajah | manual | Diagram proses klien, potongan layar produk, objek dari brief |
| 19 | Testimoni dengan nama dan foto palsu tanpa label | scan HF3 | Label "contoh" atau kutipan dari studi kasus nyata |
| 20 | Logo klien palsu ("Trusted by" + 6 logo abu) | manual | Hapus, atau nama klien nyata sebagai teks |
| 21 | Radius 16-24px + bayangan lembut yang sama di semua kartu | manual | Radius dan bayangan dari style row; langgar sekali dengan sengaja |
| 22 | Animasi fade-up di setiap elemen saat scroll | manual | Gerak hanya untuk 1-2 momen bermakna; reduced motion dimatikan |
| 23 | Catatan proses jadi copy ("Hasil benchmark dari ...", label seperti `BENCHMARK KONTEN`, kata kompetitor) | scan W14 | Tulis untuk pengunjung; riset dan istilah skill tinggal di RESEARCH.md/MASTER.md |

## Cara pakai di putaran kritik
1. `scan.py` sekarang melaporkan bagian "Peringatan pola slop AI". Targetkan **paling banyak 2 kode W**.
2. `tastecheck.py` T7 menandai ritme yang berulang. Target 0 T7 di 1280.
3. Untuk pola manual (18, 20-22), lihat screenshot sendiri dan centang.
4. Catat di laporan: kode W yang tersisa dan alasannya (mis. W6 karena angka resmi dari brief).
