# dk-audit scan: ab-test/barbershop/c

Berkas dipindai: 3 (1 HTML, 1 CSS, 0 JS). Token: design-system\kang-cukur\tokens.css, design-system\kang-cukur\tokens.json (46 variabel). Font: outfit, work sans.

## Hard-Fail (pemindai statis)

- **HF1 TRUE** Hero + 3+ kartu ikon identik: 1 temuan
- HF2 FALSE Dua bagian berurutan berpola sama
- HF3 FALSE Bukti/angka tampak nyata tanpa sumber
- **HF5 TRUE** Kontrol tanpa handler: 1 temuan
- HF6 FALSE Kontras < 4.5:1 / target < 44px (statis, sebagian) (statis; jalankan shotcheck.py untuk kontras dan ukuran terhitung)
- **HF7 UNVERIFIED** Format angka + konfirmasi alur berisiko: tidak bisa dari kode; ketik 1000000 dan jalani alur transfer/checkout.
- HF8 FALSE Serif dipakai di segmen yang melarang serif (v15)
- HF9 FALSE Halaman tanpa gerak / tanpa prefers-reduced-motion (v16)
- HF10 FALSE MASTER.md masih berisi placeholder (v16)
- **HF11 TRUE** Tidak ada Signature Visual (data-signature) (v16): 1 temuan
- **HF12 TRUE** Riset kompetitor tidak ada / tanpa bukti observasi (v16/v17): 1 temuan
- **HF13 TRUE** Layout/konten tidak diturunkan dari riset (v17): 1 temuan
- **HF14 TRUE** Halaman tanpa gambar nyata / gambar rusak (v17): 1 temuan

## Ciri slop

- S1 FALSE Gradasi ungu-biru default
- S2 FALSE Emoji sebagai ikon
- S3 FALSE Satu font untuk semua
- S4 FALSE Lorem ipsum / placeholder

## Peringatan pola slop AI (v14, tidak menggagalkan): 0 pola

Satu pola belum tentu salah. Tiga atau lebih bersamaan = halaman terlihat seperti template AI. Lihat dk-audit/references/slop-patterns.md.


## Saran token (TK, tidak menggagalkan): 43 nilai mentah di luar token

v13: px/hex mentah untuk komposisi atau seni (posisi, ukuran display, SVG) boleh. Pindahkan ke token hanya warna/ukuran yang dipakai ulang.

## Verdict

GAGAL: HF1, HF11, HF12, HF13, HF14, HF5. Jangan handoff; perbaiki lalu pindai ulang.

## Perlu dicek di browser (1, tidak dihitung HF6)

Latar di bawah ini hanya ditebak (body). Jalankan shotcheck.py: CON mengukur latar yang sebenarnya.

- `index.html:36` kontras 2.07:1 < 4.5:1 pada `.hero h1 span` (teks #f59e0b di latar body (asumsi) #fffbeb)

## Bukti (berkas:baris)

### HF1 Hero + 3+ kartu ikon identik
- `index.html:86` bagian pertama di bawah hero = 3 kartu identik <div.card> dengan ikon seragam svg, tanpa struktur lain

### HF11 Tidak ada Signature Visual (data-signature) (v16)
- `index.html:1` tidak ada elemen data-signature (Signature Visual wajib, tampil di layar pertama)

### HF12 Riset kompetitor tidak ada / tanpa bukti observasi (v16/v17)
- `design-system\kang-cukur\MASTER.md:1` RESEARCH.md tidak ada (riset kompetitor dk-competitor wajib, >= 3 kompetitor)

### HF13 Layout/konten tidak diturunkan dari riset (v17)
- `design-system\kang-cukur\MASTER.md:1` MASTER.md bagian 2 hanya punya 0 (min 3) 'Keputusan ... <- bukti: ...' (konten, layout, motion; tiap baris menyebut kompetitor/URL sumbernya)

### HF14 Halaman tanpa gambar nyata / gambar rusak (v17)
- `index.html:1` hanya 0 gambar nyata (min 2) (<img>/<video>/background url): foto, screenshot produk (assets.py shot), atau tulis 'Foto: tidak diperlukan - alasan >= 10 huruf' di MASTER.md bagian 8

### HF5 Kontrol tanpa handler
- `index.html:75` <a.logo> "Kang Cukur" tanpa handler (tidak ada onclick, id/class/data-* yang dipakai skrip, atau form dengan action)
