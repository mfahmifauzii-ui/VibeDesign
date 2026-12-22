# Konsep: ide yang tidak bisa dipindah

Konsep adalah **sistem aturan yang dipinjam dari sebuah dunia**. "Minimal gelap dengan WebGL" itu gaya. "Halaman ini adalah satu hari di toko, skrol = jam" itu konsep: ia menentukan layout, gerak, tipe, palet, dan copy.

Uji: dari satu kalimat itu, bisakah kamu menurunkan minimal empat keputusan desain? Bila tidak, itu gaya.

## Lima wilayah ide (`scripts/territory.mjs` menarik dua)

1. **Nama / etimologi / identitas.** Arti nama, bunyi, bentuk huruf. Inisial sebagai struktur. Plesetan hanya bila elegan.
2. **Bahan profesi.** Kode (grid, kursor, diff), tipografi (kontur, proof), fotografi (contact sheet, grain), arsitektur (denah, potongan), musik (partitur), film (timecode), cetak (registrasi, lipatan), dapur, bengkel, klinik.
3. **Tempat dan budaya.** Papan nama lokal, material, iklim, peta transit, lapak pasar. Spesifik, bukan bendera atau klise.
4. **Cara kerja (metafora proses).** Sketsa ke jadi, lapisan, meja kerja, buku catatan, mise en place. Halaman memperagakan prosesnya.
5. **Sistem bentuk.** Satu aturan ketat diambil ekstrem: semua satu baris teks; semua di grid 3x3; satu keluarga huruf satu ukuran dengan bobot sebagai satu-satunya hierarki.

## Metode

1. Tulis 3 ide, masing-masing satu kalimat dari wilayah berbeda (dua dari undian, satu bebas).
2. Tiap ide: aturan layout, kata kerja gerak, suara tipe, sumber palet, momen khas, frame yang di-screenshot.
3. **Jangkar:** fakta spesifik subjek yang membuat ide bergantung padanya (arti nama, bahan nyata, tempat nyata, cara kerja sebenarnya). Lalu **uji tukar**: ganti subjek. Masih jalan = itu gaya, portabilitas 4 atau 5.
4. Nilai 1-5: orisinal, cocok dengan subjek, bisa dikode dalam sehari, portabel (makin rendah makin baik).
5. Pilih total terbaik. Boleh mencuri satu ide sekunder dari yang kalah untuk detail (404, footer), tidak untuk struktur utama.
6. Bunuh ide yang hanya hidup di hero. Ia harus bertahan sampai footer dan halaman dalam.

## Concept Card (isi di `.vdj/design.md`)

```
Ide:         satu kalimat yang dimengerti orang asing
Metafora:    dunia yang aturannya dipinjam
Jangkar:     fakta spesifik yang membuat ide ini milik subjek ini
Driver:      satu variabel yang menggerakkan semua (skrol, jam, pointer, bab)
Momen khas:  satu interaksi yang dikerjakan matang
Kata kerja:  bagaimana benda bergerak ("naik dari mask", "mengendap", "klik seperti rana")
Screenshot:  bingkai yang akan dibagikan orang
```

## Contoh kerja (cara berpikir, bukan ide untuk dipakai ulang)

**Pangkas Rukun, barbershop lingkungan di Pasar Minggu.**

| | Ide | Jangkar | Momen khas | O/F/Fe/P |
|---|---|---|---|---|
| A. Ritual/waktu | Satu hari di toko: skrol = jam 09.00 sampai 21.00, palet berubah pagi, siang, sore, malam | jam buka 09-21 dan antrean harian | jam di pojok + warna halaman mengikuti satu variabel, ditutup "Besok 09.00." | 4 / 5 / 4 / 2 |
| B. Tempat | Dinding keramik hijau toko menjadi grid; tiap bagian muncul seperti ubin dipasang | keramik hijau di foto toko | gambar terbuka per ubin | 4 / 3 / 3 / 3 |
| C. Nama | "Rukun" = rukun tetangga: halaman sebagai papan pengumuman RT | arti kata rukun | kartu pengumuman bertumpuk | 3 / 3 / 4 / 3 |

Dipilih A. Dari B dicuri satu detail untuk footer. Ide A bertahan di semua section: palet, jam, bentuk antrean, penutup yang kembali ke 09.00.

Jangan memakai ulang contoh ini. Bila idemu mirip (jam sebagai driver, dapur, dll.) ganti dengan jangkar subjekmu sendiri.

## Katalog momen khas (pilih satu)

| Momen | Cocok untuk |
|---|---|
| Daftar indeks dengan pratinjau gambar mengikuti kursor | portofolio, studio, daftar harga |
| Warna, cahaya, atau waktu berubah sepanjang skrol | narasi, tempat, makanan |
| Tipe kinetik: huruf naik, meregang, mengikuti skrol | merek berbasis huruf |
| Transisi elemen bersama: thumbnail tumbuh jadi hero | portofolio |
| Bab ber-pin: satu objek berubah antar bab | produk, cerita |
| Kanvas yang bisa diseret | arsip besar, playful |
| Sistem generatif dari input pengunjung (jam lokal, pointer) | personal, eksperimen |

## Standar mutu konsep

Spesifik (menyebut hal nyata), generatif (menghasilkan keputusan), tertahan (satu momen khas), terbaca (dipahami tanpa penjelasan dalam 10 detik), jujur (tidak memakai data palsu yang menyesatkan; angka contoh wajar untuk mockup boleh).

## Undian layout dan referensi situs nyata

`scripts/territory.mjs` menarik 2 dari 5 wilayah ide. Layout tidak diundi acak: `layout.mjs` memberi 2 referensi industri yang sama + 1 lintas industri dari situs nyata (data `vdj-research/data/layout-referensi.csv`). Pelajari urutan section, skala tipe, ritme warna, dan cara pakai media mereka (amati ulang dengan `struktur.mjs <url>`, lihat `full.png`). Tulis di design.md "Referensi layout": apa yang diambil, apa yang sengaja tidak, dan bagaimana halaman ini berbeda. Jangan menyalin palet, font, aset, atau teks. Satu ide boleh mundur ke gaya bila brief klien menuntutnya; tulis alasannya. Nilai tiap ide 1-5 (orisinal, cocok, bisa dikode, portabel: makin rendah makin baik) dengan jangkar fakta, variabel driver, momen khas, kata kerja gerak, dan frame yang akan di-screenshot orang. Lihat juga [[nyata#kapan]].
