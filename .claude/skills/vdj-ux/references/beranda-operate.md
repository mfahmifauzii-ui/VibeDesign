# Beranda operate: 7 pola dan cara membangunnya

Beranda app/CMS bukan "kartu angka + grafik + tabel". `territory.mjs --mode operate` mengundi satu pola; bangun pola itu, jangan kembali ke dasbor umum. Kerangka HTML ada di `vdj-ux/kit/cms/pola/<id>.html`, gaya di `css/pola.css`, perilaku di `js/pola.js`. Salin fragmen ke `#view-daftar` menggantikan tabs+tabel demo (hapus `app.js` demo bila tabel tidak dipakai; `UI.toast` tetap ada).

Aturan semua pola: judul layar menyebut isinya, bukan "Dasbor"; isi data spesifik produk (nama panjang, status campuran, satu baris yang diuji potong); satu aksi utama; tiga state (memuat, kosong, galat) tetap ada; di 390px tidak ada tabel/kolom yang digulir ke samping.

| id | Hero undian | Cocok bila | Hierarki (yang terbesar) | Isi wajib | Hindari |
|---|---|---|---|---|---|
| `triase` | daftar keputusan hari ini | pengguna menyetujui, membalas, atau memutuskan | judul "N hal butuh keputusan" + baris pertama | tiap baris: apa, siapa, berapa lama menunggu, 2 aksi; rel samping "sisanya aman" | kartu angka di atas daftar; aksi tersembunyi di menu |
| `kunci` | satu angka + tren + tindakan | pemilik usaha, 1 ukuran yang menentukan | angka (step-6) | angka, pembanding, tren, SATU tindakan berikutnya + alasan, maks 3 baris pendukung | 4+ kartu angka setara; grafik tanpa pertanyaan yang dijawab |
| `papan` | kolom status | proses bertahap (pesanan, naskah, lamaran) | judul kolom + jumlah | 4-5 kolom, kartu 3 hal (judul, penanggung jawab/tenggat, label), kolom kosong punya teks | kolom digulir di mobile (ditumpuk); kartu berisi 6 hal |
| `jadwal` | kalender sebagai beranda | kerja terikat waktu (klinik, kelas, produksi) | tanggal besar + jam | hari demi hari, jam tabular, acara berlangsung ditandai `.p-acara--kini` | kalender bulan penuh tanpa isi hari ini |
| `terbelah` | master-detail | membaca lalu bertindak pada item (naskah, tiket, pesan) | detail terpilih | daftar (judul + 1 baris), detail dengan aksi, baris terpilih terlihat; mobile: detail layar penuh + Kembali | detail menimpa daftar di desktop; detail tertimbun di bawah daftar di mobile |
| `editor` | editor langsung | pekerjaan inti = menulis/menyusun | area isi | isi nyata panjang, status simpan, pratinjau; mobile: saklar Isi/Pratinjau | beranda berisi statistik sebelum editor |
| `cari` | kotak cari besar | isi sangat banyak, pengguna tahu yang dicari | kotak cari (64px) | contoh cari nyata, saran, terakhir dibuka | kartu ringkasan di bawah kotak cari |

## Cara memilih bila undian tidak cocok
Menyimpang hanya bila isi brief menuntut; tulis satu baris alasannya di `design.md`. Pola `kunci` dan `triase` paling aman untuk pemilik/pengelola; `papan` dan `jadwal` untuk tim; `terbelah` dan `editor` untuk pekerja konten.

## Ritme dan satu momen (dari permukaan.md)
Tiap pola tetap butuh ritme kepadatan dan satu momen gerak: `triase` baris hilang setelah diputuskan; `kunci` angka berganti; `papan` kartu pindah kolom; `jadwal` penanda "sekarang" bergeser; `terbelah` panel detail berganti; `editor` pratinjau mengikuti ketikan; `cari` hasil menyaring saat mengetik.

## Aturan mobile 390 (dari temuan juri)
- Judul layar dan aksi utama satu baris (tombol ringkas); jangan tombol selebar layar di atas isi.
- Tab/filter yang bergulir wajib punya petunjuk (tepi memudar, sudah ada di kit); jangan memotong teks tab tanpa petunjuk.
- Editor: judul maks 3 baris (`p-judul-edit`), pengaturan terbit di `<details>` tepat di bawah judul dengan alasan tombol nonaktif terlihat; tangkap layar editor di 390.
