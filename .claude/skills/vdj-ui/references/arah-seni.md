# Arah seni

## Yang membedakan situs pemenang (diamati pada situs Awwwards)

- **Tipe yang bekerja.** Satu grotesk membawa hampir semuanya, ditambah SATU suara kontras (serif, tulisan tangan, atau mono untuk data). Ukuran tampilan 60 sampai 200px+, tracking -0.02 sampai -0.05em, leading 0.85 sampai 1.0.
- **Teks UI kecil dan yakin.** Nav, meta, keterangan 11 sampai 16px di sudut. "Bingkai empat sudut" (nama kiri atas, nav kanan atas, konteks kiri bawah, aksi kanan bawah) adalah baku genre.
- **Warna datang dari karya.** Banyak yang monokrom dan membiarkan gambar membawa warna; yang lain berkomitmen pada satu bidang warna berani.
- **Sesuatu bergerak saat diam**, biasanya konsepnya sendiri yang bergerak, bukan hiasan.
- **Satu elemen tak terduga** yang memberi kepribadian: lapisan catatan tangan, jam yang sungguh menunjukkan waktu toko, koordinat yang sebenarnya alamat.
- **Kursor asli dipertahankan.** Pengikut kursor hanya menambah.

## Arketipe (titik awal; ubah dengan konsep)

| Arketipe | Latar / tinta / aksen | Tipe | Gerak | Cocok |
|---|---|---|---|---|
| Swiss indeks | #f4f4f4 / #0e0e0e / satu jenuh | satu grotesk, 2 bobot | presisi, pendek | studio, dev |
| Galeri gelap | #0a0a0a / #ededed / tanpa aksen | grotesk + serif miring | lambat, sinematik | foto, film, 3D |
| Bidang warna | satu bidang jenuh / tinta | grotesk berat atau lebar | tegas, blok menyapu | merek, peluncuran |
| Editorial modern | putih kertas / hampir hitam | serif tampilan + grotesk | mengendap seperti kertas | penulis, budaya |
| Teknis presisi | #0b0d10 / #d8dde3 / sinyal hemat | grotesk + mono | snap, scramble | dev tool, AI |
| Analog hangat | warna bahan nyata / tinta | humanis + tulisan tangan | organik, drift | makanan, kriya, lokal |
| Eksperimental | bebas, tapi satu sistem ketat | satu keluarga, skala ekstrem | fisika, seret | kreatif teknolog |

## Aturan palet

- 4 sampai 6 peran: `ground`, `ink`, `muted` (teks sekunder, lolos AA), `line` (garis, ~10 sampai 28% ink), `accent` (satu, jarang), opsional `curtain`.
- **Turunkan dari gambar dan dunia konsep.** Sebut referensi di design.md.
- Perubahan warna antar section dimotivasi (pergantian bab) dan dianimasikan (tween latar saat skrol), bukan potongan keras.
- Teks di atas bidang berwarna: turunan warna bidangnya.
- Tema tunggal yang berkomitmen itu normal; bila dua mode, keduanya harus dirancang.

## Klaster tic AI (hindari kecuali konsep menuntut, lalu lakukan dengan keyakinan)

1. Krem hangat (#F4F1EA) + serif kontras tinggi + aksen terracotta.
2. Hampir hitam + satu aksen hijau asam atau vermilion sebagai seluruh identitas.
3. Tata letak koran: garis rambut di mana-mana, radius nol, kolom padat.
4. Kit kartu SaaS: kartu bulat identik, bayangan lembut sama, wash gradien.
5. Chrome template: eyebrow kapital berjarak di tiap heading, string meta "A · B · C", label mono untuk semua, "→" di setiap tautan.
6. Gradien ungu-biru, glassmorphism di mana-mana, hero tengah di atas gumpalan.
7. Inter / Fraunces / Instrument Serif sebagai refleks.
8. Satu kata judul diberi italic serif atau warna sebagai satu-satunya ide tipografi.

Ini pola yang sering terasa generik, bukan daftar larangan: tiap pola punya kondisi kapan masuk akal di `data/kapan-dipakai.csv`. Pakai bila kondisinya terpenuhi dan tulis alasannya; bila tidak, turunkan bentuk dari konsep. Warna: `references/warna.md`.

## Detail yang memisahkan 7 dari 8

Warna seleksi dan cincin fokus dari aksen sistem, hover yang milik konsep (bukan sekadar ganti warna), footer sebagai komposisi akhir (nama besar, tautan nyata, jam lokal bila bermakna), 404 yang membawa konsep, angka tabular, tanda kutip tipografis, spasi tak-putus antara angka dan satuan, tak ada kata yatim di judul, perlakuan gambar konsisten (satu rasio, satu cara terbuka, satu hover).

## Alat sistem seni (alat)

- Palet: `node scripts/palet.mjs --brief "<brief>" --project <dir>`, lalu sesuaikan dengan gambar dan tulis alasan hue, harmoni, nilai, kroma.
- Bahasa tepi: `node scripts/tepi.mjs --brief "<brief>" --project <dir>`, simpan `--save <id>`. Satu bahasa per halaman; garis tebal dan bayangan keras hanya untuk merek playful atau indie, dengan alasan tertulis.
- Font: `node scripts/font.mjs pair --brief "<brief>" --project <dir>` (116 pasangan bertag industri dan mood; 3 kandidat), pilih satu, `--save <id>`, unduh. Menyimpang hanya bila brief menyebut font atau gaya yang bisa dikutip; tulis alasannya. Font aksen: cari di `data/font.csv`.
- Tulis juga skala tipe, grid, ritme spasi, bentuk tiap section, wireframe ASCII, dan jawab: "apakah model generik sampai ke sini?". Lihat [[warna#empat]], [[tipografi#memilih]], [[layout#keluarga]].
