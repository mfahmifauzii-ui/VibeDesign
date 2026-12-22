# Katalog mikro-interaksi dan komponen

Dikumpulkan dari pustaka UI gratis yang diamati 22 Des 2026 (beUI, Liquid Glass UI, Transitions.dev, EvilCharts, BoardUI, Arc UI, Kobra, HorizonX; Bencho hanya sebagai ide). Yang dicatat adalah **pola dan alasannya**, bukan kode. Tulis ulang dengan token proyek dan gerak dari `gerak.md`. Satu mockup memakai satu atau dua pola khas, bukan semuanya.

Format: pola | bentuk | kapan masuk akal | kapan tidak.

## Input dan pemilih

| Pola | Bentuk | Kapan | Tidak bila |
|---|---|---|---|
| Wheel picker / Date reel | tiga kolom drum (bulan, hari, tahun) dengan baris tengah menyorot, bisa dengan bunyi tik | tanggal lahir, jam, nilai yang dipilih sambil menggulir; layar mobile 390px | rentang tanggal untuk pemesanan (pakai kalender) |
| Slider histogram rentang | slider dua pegangan di atas batang sebaran harga | filter harga yang butuh tahu sebaran (hotel, produk) | filter dengan sedikit pilihan |
| Slider gelombang (wave slider) | nilai ditampilkan sebagai batang yang meninggi di dekat pegangan | kontrol audio, intensitas, gain | form biasa yang butuh presisi angka |
| Slide to confirm | geser untuk menyetujui aksi yang berisiko | transfer uang, hapus data di mobile | aksi sehari-hari yang sering diulang |
| Input OTP bersegmen | satu kotak per digit, fokus berpindah otomatis | verifikasi kode | kode panjang (tempel satu kolom) |
| Kartu radio | pilihan berupa kartu dengan judul, rincian, harga; **keadaan tidak tersedia ditulis jelas** ("Pickup, unavailable nearby") | metode kirim, paket, jenis kamar | pilihan lebih dari enam (pakai daftar) |
| Prompt input | kolom teks, tombol tambah, pemilih model, mikrofon, tombol kirim | produk AI dan asisten | halaman non-AI |
| Pemilih warna | titik warna + kode heksa dalam pil | alat desain, demo token | formulir umum |

## Navigasi dan lapisan

| Pola | Bentuk | Kapan | Tidak bila |
|---|---|---|---|
| Menu bersubmenu | menu tarik turun dengan submenu terbuka ke samping | aplikasi dengan aksi bertingkat (pindah ke, duplikat, arsip) | menu dengan lima item datar |
| Command menu | Ctrl K, pencarian dan aksi | app dengan banyak halaman, dokumentasi | situs pemasaran sederhana |
| Dynamic island | pil kecil yang berubah bentuk menurut status (panggilan, timer, musik) | status berjalan di mobile atau pada panel pemutar | halaman statis |
| Toast | notifikasi singkat yang muncul dari tepi | konfirmasi aksi yang tidak butuh keputusan | kesalahan yang menghalangi pekerjaan (pakai pesan di tempat) |
| Sidebar bergrup tugas | grup menurut tugas (Form controls, Selection, Overlays, Feedback), bukan menurut gaya | pustaka atau dokumentasi besar | situs kecil |

## Tampilan data

| Pola | Bentuk | Kapan | Tidak bila |
|---|---|---|---|
| Grafik sebagai hero | grafik nyata yang memudar ke tepi di belakang teks hero | produk analitik, keuangan | data rekaan tanpa sumber |
| Batang berarsir | pembeda seri tanpa bergantung pada warna | grafik yang harus terbaca tanpa warna | seri lebih dari empat |
| Donat dengan daftar | donat kecil + daftar persentase dan jumlah di sampingnya | anggaran dan alokasi | bagian lebih dari enam |
| Sankey | aliran dari sumber ke kategori | arus uang, saluran konversi | data yang tidak punya aliran |
| Angka besar + label kecil | angka yang menentukan keputusan dalam huruf mono | KPI, ringkasan | angka hiasan |
| Streamgraph / window range | area bertumpuk atau jendela rentang yang bisa digeser | deret waktu panjang | beberapa titik data |
| Image compare | dua gambar, pegangan membelah | sebelum-sesudah (renovasi, retouch, tekstur) | gambar tanpa perbedaan jelas |

## Kartu dan susunan

| Pola | Bentuk | Kapan | Tidak bila |
|---|---|---|---|
| Card swap / tumpukan kartu | kartu bertumpuk bergeser ke depan | pilihan arah atau varian (palet, moodboard) | daftar yang harus dibandingkan berdampingan |
| Card folder | kartu keluar dari map | dokumen, identitas | e-commerce |
| Card resize | kartu berubah ukuran dengan transisi halus | detail yang bisa dibuka di tempat | konten yang dibaca berurutan |
| Number pop-in | digit bertukar di drum 3D dengan pantulan | angka yang berubah (saldo, stok) | angka statis |
| Notification badge | lencana muncul diagonal dengan pegas | jumlah belum dibaca | lencana yang selalu ada |

## Antarmuka AI dan agen (Kobra, Arc, beUI, Bencho)

Agent map, kartu produk dalam percakapan, composer, streaming text, kutipan inline, trace waterfall, daftar tugas agen, approval card (persetujuan sebelum agen bertindak), context meter (sisa jendela konteks), file diff, agent activity dan agent loading states (tiga bentuk), message scroller. Masuk akal hanya untuk produk yang memang punya agen; jangan menempelkannya di situs biasa demi tampak modern.

## Presentasi dan tekstur (HorizonX gratis)

Efek dither, riso glow, halftone, shader latar, dan kaca. Masuk akal bila konsepnya cetak, retro, atau bahan; sebut nama efek di `design.md`. Foto sendiri tetap lebih baik daripada tekstur yang menutupi gambar.

## Cara menyajikan pola (dari cara situs-situs itu menjual)

- Ubin hidup, bukan tangkapan layar; satu tombol memutar ulang.
- Satu label pendek per ubin (kata benda konkret), satu kalimat kata kerja untuk geraknya.
- Komponen ditunjukkan di layar nyata dengan data masuk akal (tarif, tanggal, status), bukan di atas latar kosong.
- Keadaan tidak tersedia, kosong, dan gagal ikut ditunjukkan.
- Demo token: ganti aksen langsung agar terlihat bahwa sistem, bukan lukisan.
- Bukti sosial berupa angka dan logo asli; jangan memakainya bila tidak ada.
