# Periksa

Periksa dengan mata. Minimal dua putaran. Kamu tahu apa yang kamu maksud sehingga melihat niat, bukan apa yang ada di layar; karena itu skor dari tangkapan saja.

## Alat

| Skrip | Fungsi |
|---|---|
| `scripts/shots.mjs <halaman> --out <dir> [--widths 1280,390]` | tangkapan **per layar** di tinggi viewport asli, dengan skrol bertahap supaya pemicu terbuka |
| `scripts/lint.mjs <halaman, folder, atau URL>` | pagar mekanis: overflow horizontal, teks terpotong, **side-stripe** (garis tebal di satu sisi kotak berradius = FAIL), target sentuh, UI tetap menimpa teks, placeholder tersisa, alt, gambar gagal dimuat, kontras, `transition: all`, reduced-motion, galat konsol. Untuk app React beri folder `app/dist`: disajikan otomatis di 127.0.0.1 (file:// memblokir modul ES) |
| `scripts/probe.mjs <halaman> <lebar> "<ekspresi JS>"` | ukur geometri atau gaya bila ada yang tampak janggal |

## Putaran

1. Jalankan `lint.mjs`. Perbaiki semua FAIL.
2. `shots.mjs` ke direktori **baru** setiap putaran (penampil gambar menyimpan cache per path). Lihat **setiap** tangkapan, desktop dan 390.
3. Skor sendiri dengan rubrik di bawah. Tulis satu baris bukti per kriteria. Tanpa bukti, tanpa poin.
4. Perbaiki skor terendah dulu. Ulangi.
5. Putaran akhir "buang satu aksesori": potong efek dekoratif terlemah. Umpan balik hover, tekan, dan fokus bukan aksesori.

## Rubrik (bobot mengikuti penjurian Awwwards)

| Kriteria | Bobot | Yang menambah | Yang mengurangi |
|---|---|---|---|
| Design | 40 | komposisi, hierarki, tipe, ritme spasi, konsistensi antar-breakpoint, ruang negatif sengaja | dekorasi yang menutupi komposisi lemah, radius tidak sama, section terasa default |
| Usability | 30 | fokus terlihat, target 44px, 390 tanpa overflow, nav terbaca sekali lihat, UI tetap tidak menimpa isi | scroll-jacking, hover-only, kontras di bawah AA |
| Creativity | 20 | ide milik produk ini, satu mekanisme khas, tipe/gerak/gambar membawa makna | tren tanpa alasan, trik yang mati setelah 4 detik |
| Content | 10 | copy spesifik, gambar satu keluarga, isi masuk akal dan konsisten | kata isian, gambar tidak nyambung, tulisan ngawai |

Skor 0-10 per kriteria. Target 8 ke atas, tiap kriteria. Bila bacaan satu kalimatmu tentang halaman tidak cocok dengan Concept Card, konsepnya belum sampai ke layar: perbaiki halamannya, bukan skornya.

## Uji tambahan sebelum menyerahkan

1. **Uji awam bahasa**: bacakan semua judul ke orang yang tidak tahu konsepnya; yang membuatnya bertanya "maksudnya apa?" ditulis ulang.
2. **Uji hirarki**: sipitkan mata pada tiap section; satu elemen dominan, urutan baca jelas, elemen setara hanya bila memang setara.
3. **Uji bentuk kosong**: adakah bentuk (lingkaran, kotak, garis) yang hanya membungkus satu kalimat? Ganti dengan benda yang membuktikan kalimat itu.
4. **Uji tukar subjek**: tutup hero; apakah sisa halaman masih milik subjek ini?
5. **Uji tata bahasa section**: tiga section atau lebih dengan susunan yang sama (judul kiri + daftar bergaris) harus punya alasan isi yang sama; bila tidak, ubah bentuknya dari konsep.

6. **Uji terbaca AI** (pemeriksaan, bukan larangan): daftar ini muncul berulang di halaman yang oleh penguji buta ditebak buatan AI. Tiap yang dipakai harus punya alasan isi yang bisa ditulis di design.md; bila tidak, ganti bentuknya.
   - Satu kata di headline diberi warna aksen.
   - Lencana atau pil kecil di atas headline; eyebrow kapital di tiap section.
   - Kartu dasbor atau mockup melayang, miring, menimpa foto.
   - Ikon di kotak berwarna, tiga atau empat kartu setara berurutan.
   - Baris tiga statistik; angka bulat atau kembar ("100+ / 100+").
   - Pita berjalan kata kunci.
   - Gelap dengan mono dan kicker Inggris; blok kode mini berisi data karangan.
   - Tiga kartu harga rata dengan satu "paling sering dipilih".
   - Garis tebal dan bayangan keras di semua komponen, sorot stabilo di judul, tombol berborder tinta: sah bila bahasa tepi yang diundi memintanya, bukan sebagai gaya rumah.
   Pembeda yang dibaca manusiawi: bukti produk yang padat, ritme tidak simetris (jumlah dan lebar mengikuti isi), angka spesifik tidak bulat, satu keputusan visual berani, copy spesifik konteks lokal.

## Yang paling sering terlewat

- Ujung halaman dan keadaan akhir tiap latar (teks hilang di warna terakhir).
- UI tetap yang menutup teks di tengah halaman.
- Judul nowrap berukuran `vw` terpotong di 390.
- Tulisan ngawai di gambar AI.
- Bagian yang berubah pada lebar sempit (grid rapat, daftar fakta bertumpuk): tangkap juga 742 atau 820.
- Teks di atas gambar tanpa scrim.
