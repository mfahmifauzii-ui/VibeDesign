# dk-audit scan: b

Berkas dipindai: 8 (1 HTML, 1 CSS, 0 JS). Token: design-system\kang-cukur\tokens.css, design-system\kang-cukur\tokens.json (70 variabel). Font: barlow, bebas neue, roboto mono.

## Hard-Fail (pemindai statis)

- HF1 FALSE Hero + 3+ kartu ikon identik
- HF2 FALSE Dua bagian berurutan berpola sama
- HF3 FALSE Bukti/angka tampak nyata tanpa sumber
- HF5 FALSE Kontrol tanpa handler (statis; klik tetap perlu dicek, shotcheck.py --click)
- HF6 FALSE Kontras < 4.5:1 / target < 44px (statis, sebagian) (statis; jalankan shotcheck.py untuk kontras dan ukuran terhitung)
- **HF7 UNVERIFIED** Format angka + konfirmasi alur berisiko: tidak bisa dari kode; ketik 1000000 dan jalani alur transfer/checkout.
- HF8 FALSE Serif dipakai di segmen yang melarang serif (v15)
- HF9 FALSE Halaman tanpa gerak / tanpa prefers-reduced-motion (v16)
- HF10 FALSE MASTER.md masih berisi placeholder (v16)
- HF11 FALSE Tidak ada Signature Visual (data-signature) (v16)
- HF12 FALSE Riset kompetitor tidak ada / tanpa bukti observasi (v16/v17)
- HF13 FALSE Layout/konten tidak diturunkan dari riset (v17)
- HF14 FALSE Halaman tanpa gambar nyata / gambar rusak (v17)

## Ciri slop

- S1 FALSE Gradasi ungu-biru default
- S2 FALSE Emoji sebagai ikon
- S3 FALSE Satu font untuk semua
- S4 FALSE Lorem ipsum / placeholder

## Peringatan pola slop AI (v14, tidak menggagalkan): 0 pola

Satu pola belum tentu salah. Tiga atau lebih bersamaan = halaman terlihat seperti template AI. Lihat dk-audit/references/slop-patterns.md.


## Saran token (TK, tidak menggagalkan): 91 nilai mentah di luar token

v13: px/hex mentah untuk komposisi atau seni (posisi, ukuran display, SVG) boleh. Pindahkan ke token hanya warna/ukuran yang dipakai ulang.

## Verdict

Lolos pemindaian statis. Belum verdict akhir: HF7 UNVERIFIED, HF6 penuh dan overflow 1280/390 perlu shotcheck.py, rubrik 12 kriteria tetap dinilai.
