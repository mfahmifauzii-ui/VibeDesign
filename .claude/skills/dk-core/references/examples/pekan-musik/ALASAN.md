# Alasan desain: Pekan Musik Pinggir Kali (web, v13)

| Keputusan | Kenapa | Sumber |
|---|---|---|
| Latar hampir hitam + lime, Unbounded/Outfit/Space Mono | Palet dan font produk events-ticketing | colors.csv, typography.csv `unbounded-event` |
| Hero H1 poster: judul ~110px (rasio 5,4 dari body), satu kata di stiker lime miring | Festival dijual dengan suasana; poster gig lebih diingat daripada hero foto kerumunan | recipes.md H1, tastecheck T1 |
| Signature: tiket sobek miring berisi total all-in yang berubah saat memilih | Pertanyaan 3 detik "resmi dan masih ada?" + anti biaya tersembunyi | products.csv signature_move "all-in price", recipes.md |
| Ticker miring nama penampil | Pemisah hero dan lineup yang terasa seperti spanduk; berhenti saat reduced motion | recipes.md S5 |
| Lineup sebagai nomor outline raksasa, bukan kartu foto | Menghindari 3 kartu identik (HF1) dan foto palsu | recipes.md S1 |
| Tabel tier + kotak beli sticky | Perbandingan harga cepat; total, biaya layanan, batas 4 tiket terlihat sebelum bayar | recipes.md S2, landing `lp-event-ticket` |
| Radius 20px kartu tapi tiket dan stiker diputar 2-4 derajat | v13: aturan gaya adalah saran; satu pecah grid di signature | dk-style |
| Nomor izin contoh di FAQ berlabel "nomor contoh" | Mockup boleh memakai data contoh berlabel | assets.md bagian 6 |

Kritik visual: putaran 1 (dari screenshot) 8/12: kotak tiket dan bagian penutup tanpa visual (T4), angka lineup dibaca pemindai sebagai kontras 1:1 (outline). Perbaikan: pola titik di kotak beli, arsir di penutup, shotcheck kini membaca warna stroke. Putaran 2: 10/12 (K6=1: peta masih generik).
