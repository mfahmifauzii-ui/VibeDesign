# Aset nyata dan kadar ide

Situs yang terasa dibuat manusia jarang karena konsepnya paling unik. Biasanya karena ia memperlihatkan hal nyata (produk sungguhan, orang, tempat) dengan struktur yang dikenal pengunjung, dan ide hanya muncul di satu atau dua tempat. Halaman yang setiap elemennya diberi "ide" terbaca sebagai desain yang sedang memamerkan dirinya.

## Kapan memakai apa

| Situasi | Pakai | Alasan |
|---|---|---|
| Klien memberi tangkapan produk, foto, logo | Pakai apa adanya, bingkai seperlunya | Tidak ada tiruan yang menandingi yang asli |
| Produk digital tanpa aset | Bangun UI produk sebagai HTML yang padat dan realistis (lihat bagian berikut), bukan div bertumpuk dengan teks acak | Mockup produk adalah bukti utama di landing SaaS; uji buta "terasa AI" menilai halaman dengan tangkapan produk asli paling manusiawi |
| Bisnis fisik (kafe, klinik, toko, jasa) | Foto hasil `assets.mjs` dengan style bible, orang dan tempat spesifik. Foto AI adalah placeholder yang boleh; yang dinilai adalah layout di sekitarnya | Orang dan ruang membuat kepercayaan |
| Sebagian section tidak perlu foto | Tipografi, angka, diagram dari data | Setengah foto, setengah desain terbaca disengaja |

Tulis di design.md bagian "Aset": apa yang nyata, apa yang dibuat, dan di section mana tiap aset dipakai.

## Kadar ide

- **Konsep dibatasi di satu atau dua momen**: hero atau satu section tengah. Section lain memakai struktur yang dikenal (grid fitur, daftar bukti, harga, FAQ, CTA) yang dikerjakan rapi dengan tipe, warna, dan jarak dari sistem yang sama.
- **Hero standar boleh dipakai** bila industrinya begitu (SaaS, kasir, fintech, jasa): headline jelas, satu kalimat penjelas, dua tombol, satu aset besar. Ide yang menarik tidak wajib mengubah struktur hero.
- Uji: tutup semua section selain hero. Bila halaman masih terbaca sebagai satu produk, kadar ide sudah cukup. Bila setiap section punya trik sendiri, kurangi.

## Hal kecil yang membuat terasa dikerjakan manusia

- Ada hal biasa yang tidak didandani: strip fitur, tiga angka polos, daftar harga lugas.
- Satu perlakuan visual untuk semua gambar, dan satu bentuk untuk semua kartu; variasi hanya bila ada alasan isi.
- Kerapian berlebihan menjadi tanda: tilt, pill, label huruf kecil, dan kata beraksen warna di tiap section menandakan satu tangan yang sama. Pilih yang melayani isi, buang sisanya.

## UI produk yang meyakinkan

Uji buta menilai halaman dengan tangkapan produk asli yang padat sebagai yang paling manusiawi. Bila produk belum ada, bangun UI yang terlihat sudah dipakai:
- Isi padat seperti produk sungguhan: banyak baris, kolom status, filter, subtotal, pajak, tombol sekunder, bukan tiga baris rapi.
- Data spesifik dan tidak bulat: Rp 136.400, PPN 11%, nomor pesanan 1042, nama barang nyata. Hindari angka serasi dan bulat (100, 50, 1.000).
- Tampilkan keadaan nyata: ada yang menunggu, ada yang gagal, ada yang kosong, ada badge status berbeda.
- Satu UI yang sama dipakai konsisten (merek, font, warna) di setiap tempat ia muncul.
- Letakkan besar dan lurus; bingkai perangkat tipis, bukan efek miring dan melayang.
