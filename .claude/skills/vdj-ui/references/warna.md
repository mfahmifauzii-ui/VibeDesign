# Warna: keputusan, bukan larangan

Palet bukan selera. Ia jawaban atas empat pertanyaan tentang mockup ini. Alat: `node scripts/palet.mjs --brief "<brief>" --project <dir>` memberi titik awal yang beralasan (data `data/warna-makna.csv`), lalu kamu menyesuaikan dengan gambar yang lolos dan menulis alasannya di design.md.

## Empat pertanyaan (urut)

1. **Hue: apa yang harus dirasakan orang di 3 detik pertama?** Hue membawa makna yang berbeda per konteks. Biru-hijau menenangkan klinik, tapi memadamkan selera di restoran. Merah menaikkan selera dan energi, tapi di keuangan berarti bahaya. Ambil hue dari (a) merek klien bila ada, (b) gambar yang lolos (palet diturunkan dari gambar, bukan sebaliknya), (c) makna industri (`warna-makna.csv`). Cek pesaing satu kategori: bila semua biru, biru justru tidak membedakan.
2. **Harmoni: seberapa kuat aksi harus menonjol?**
   - *Komplemen* (aksen berlawanan hue): satu aksi harus melompat di atas bidang tenang (booking, beli, daftar). Pakai bila konversi tujuan utamanya.
   - *Analog* (bertetangga): menyatu dan tenang. Pakai bila isinya dibaca lama atau perlu dipercaya (kesehatan, hukum, edukasi).
   - *Split komplemen*: kontras tanpa kasar; pakai bila komplemen murni terasa kasar.
   - *Triad* (tiga hue merata): bermain, energik. Pakai untuk anak, game, event; jaga satu hue dominan.
   - *Mono* (satu hue): editorial dan mewah; hirarki datang dari nilai dan ukuran, bukan hue. Pakai bila foto atau tipografi yang menjadi bintang.
3. **Nilai: terang atau gelap?** Nilai (lightness) adalah keputusan terbesar. Terang: dibaca lama, dipercaya, siang, harga dan formulir. Gelap: suasana, produk yang bercahaya (UI, mesin, kendaraan, musik), malam, intensitas. Bidang gelap dalam halaman terang sah sebagai jeda dengan tujuan (satu momen keputusan, satu bukti), bukan dekorasi.
4. **Kroma: seberapa banyak energi?** Kroma rendah = tenang, dewasa, mahal. Kroma tinggi = energi, anak, olahraga, event. Satu halaman boleh punya satu area berkroma tinggi; sisanya ikut tugasnya.

## Struktur nilai dan proporsi

- Hirarki dibangun dari **nilai** (terang-gelap) dulu, baru hue. Uji dengan mata menyipit atau grayscale: urutan penting masih terbaca?
- Proporsi lazim 60 bidang / 30 bidang kedua dan jeda / 10 aksen. Aksen = aksi dan status (tombol, tautan penting, keadaan aktif). Aksen yang dipakai untuk hiasan kehilangan arti sebagai penanda aksi.
- Teks di atas bidang berwarna memakai turunan hue bidangnya (lebih gelap atau lebih terang, kroma rendah), bukan abu murni, supaya tetap satu keluarga.
- Suhu: hangat mendekat dan ramah, dingin menjauh dan presisi. Satu halaman sebaiknya punya satu suhu dominan, dengan satu lawan suhu sebagai aksen.

## Kontras dan keterbacaan

- Teks isi minimal 4.5:1, teks besar dan komponen UI 3:1. `palet.mjs` menghitungnya; lint memeriksa halaman nyata.
- Jangan mengandalkan hue saja untuk status (error, aktif): tambahkan ikon, teks, atau pola.
- Mode gelap bukan sekadar membalik warna: turunkan kroma bidang, naikkan nilai teks sedikit, jaga aksen tetap terbaca.

## Kapan sesuatu dipakai (bukan dilarang)

- **Gradien**: pakai bila menggambarkan cahaya atau materi nyata (langit, logam, kulit, energi) atau bila merek memilikinya. Gradien yang dipinjam tanpa alasan terasa seperti pengisi. Ungu-biru sendiri sah untuk produk AI/kreatif bila hue itu keputusan dari langkah 1, bukan kebiasaan.
- **Krem/sage + serif + hijau**: sah untuk subjek yang memang tenang, artisanal, atau editorial (kopi, kerajinan, hospitality kecil). Pada subjek yang tidak membawa alasan itu, ia terbaca sebagai gaya default. Uji: ganti subjek dengan industri lain; bila palet tetap cocok, palet itu belum menjawab subjeknya.
- **Satu aksen jenuh**: pakai bila ada satu aksi utama. Pada halaman dengan beberapa aksi setara, pakai dua aksen dengan peran berbeda.
- **Hitam + aksen neon**: pakai untuk teknologi, game, musik, nightlife; untuk kesehatan, anak, atau keuangan konsumen ia mengirim pesan yang salah.

## Tulis di design.md

`Warna: hue <n> dari <sumber> karena <alasan>; harmoni <jenis> karena <tugas>; nilai <terang/gelap> karena <konteks pakai>; kroma <level> karena <energi>; satu jeda <warna> untuk <momen>.` Bila palet.mjs diubah, tulis apa dan mengapa.
