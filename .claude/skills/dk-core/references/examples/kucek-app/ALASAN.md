# Alasan desain: Kucek (app 390, v13)

| Keputusan | Kenapa | Sumber |
|---|---|---|
| Aqua + navy, Plus Jakarta Sans/Inter | Palet dan font local-laundry | colors.csv, typography.csv `jakarta-product` |
| Beranda M1+M2: header biru melengkung, nota putih menumpuk 64px | Kedalaman tanpa bayangan berat; jawaban "berapa kilo, kapan selesai" langsung | recipes.md M1, M2 |
| Signature: nota bergerigi dengan berat besar + 5 tahap | Benda nyata dari dunia laundry, sekaligus status | recipes.md, products.csv "status cucian" |
| Jemput: stepper kg besar, slot dengan slot penuh, total besar di atas tombol | Satu layar satu keputusan; estimasi sebelum jemput | recipes.md M4, dk-ux picker |
| Sheet konfirmasi (bukan halaman) | Aksi sekunder pendek | recipes.md M6 |
| Nav bawah 4 tujuan, aktif = warna + latar pil | Tidak mengandalkan warna saja | dk-ux |
| Semua angka berlabel contoh | Mockup | assets.md bagian 6 |

Kritik visual: putaran 1 6/12 (layar Nota/Profil datar, sheet tampil terus karena display:flex menimpa hidden). Perbaikan: aturan [hidden], dekor lingkaran di header layar, garis tahap tersambung. Putaran 2: 9/12 (Profil masih sederhana; sengaja).
