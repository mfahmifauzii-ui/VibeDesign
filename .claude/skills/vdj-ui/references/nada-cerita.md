# Nada cerita (hospitality, resor, mewah, brand editorial): bercerita, bukan berjualan

Pelajaran dari mengamati AYANA (ayana.com): halaman beranda resor mewah tidak menjual. Ia membuat orang ingin berada di sana. Bila brief menyebut resor, hotel mewah, villa, wellness, fine dining, couture, atau brand yang "terasa" (bukan "dibeli"), tulis `Nada: cerita` di `.vdj/design.md`. Lawannya `Nada: jual` (toko, SaaS, promo, lead gen).

## Aturan nada cerita
1. **Satu ajakan saja.** Satu label aksi, yang sama di mana pun muncul (mis. "Reserve"): di nav dan boleh sekali lagi di penutup. Bukan "Cek ketersediaan", "Pesan dua alamat", "Lihat kamar", "Cek tanggal" bersamaan. Panel pemesanan terbuka SETELAH aksi itu diklik; di beranda tidak ada formulir tanggal, bar cek ketersediaan, atau widget tamu.
2. **Tanpa harga dan promo di beranda.** Tidak ada "mulai dari Rp", daftar kamar dengan tarif, badge penawaran, hitung mundur. Harga hidup di halaman kamar.
3. **Isi = tempat, falsafah, kerajinan, ritual.** Urutan yang bekerja: hero foto penuh dengan SATU kalimat puitis (judul pendek, bukan slogan penjualan) -> tiap tempat/properti sebagai ubin foto besar dengan nama, judul puitis dua baris, dan 2 sampai 3 baris cerita -> bagian falsafah merek (apa yang dipercaya tempat ini, dari situs resmi bila ada) dengan foto-foto kecil detail kerajinan (ukiran, kain, atap, tangan, bahan) yang tersebar bergantian dengan teks -> pengalaman/ritual sebagai momen, bukan daftar fasilitas -> penutup tenang dengan satu ajakan.
4. **Copy bernada undangan**, kalimat pendek, orang kedua, indera dan waktu ("Kabut turun dari lembah"), bukan fitur dan manfaat ("Kolam infinity 89 m, sarapan gratis"). Fakta tetap benar (dari riset klien), tapi disampaikan sebagai cerita.
5. **Gambar lebih banyak daripada kata.** Foto penuh dan detail berbeda tiap bagian; teks sedikit dan besar. Ritme lambat, ruang kosong lega, gerak halus (crossfade, parallax pelan), bukan banyak elemen UI.
6. **Yang dihindari:** bar pemesanan di hero, tabel tarif, tombol aksi di setiap kartu, program loyalitas dan aplikasi sebagai blok utama, "penawaran", ulasan bintang.

Lint `nada-jualan` (FAIL bila `Nada: cerita`): label aksi berbeda lebih dari satu yang terlihat, harga terlihat, atau input tanggal terlihat di beranda.
