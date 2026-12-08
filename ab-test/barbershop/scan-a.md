# dk-audit scan: ab-test/barbershop/a

Berkas dipindai: 1 (1 HTML, 0 CSS, 0 JS). Token: tidak ada berkas token (0 variabel). Font: inter.

## Hard-Fail (pemindai statis)

- **HF1 TRUE** Hero + 3+ kartu ikon identik: 1 temuan
- HF2 FALSE Dua bagian berurutan berpola sama
- HF3 FALSE Bukti/angka tampak nyata tanpa sumber
- HF5 FALSE Kontrol tanpa handler (statis; klik tetap perlu dicek, shotcheck.py --click)
- **HF6 TRUE** Kontras < 4.5:1 / target < 44px (statis, sebagian): 1 temuan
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
- **S2 TRUE** Emoji sebagai ikon (kriteria 8 maks 0): 6 temuan
- **S3 TRUE** Satu font untuk semua (kriteria 5 maks 0): 1 temuan
- S4 FALSE Lorem ipsum / placeholder

## Peringatan pola slop AI (v14, tidak menggagalkan): 1 pola

Satu pola belum tentu salah. Tiga atau lebih bersamaan = halaman terlihat seperti template AI. Lihat dk-audit/references/slop-patterns.md.

- **W10** Hanya font default AI (Inter/Poppins/Roboto...): 1 temuan

## Saran token (TK, tidak menggagalkan): 42 nilai mentah di luar token

v13: px/hex mentah untuk komposisi atau seni (posisi, ukuran display, SVG) boleh. Pindahkan ke token hanya warna/ukuran yang dipakai ulang.

## Verdict

GAGAL: HF1, HF6, S2, S3. Jangan handoff; perbaiki lalu pindai ulang.

## Bukti (berkas:baris)

### HF1 Hero + 3+ kartu ikon identik
- `index.html:23` bagian pertama di bawah hero = 3 kartu identik <div.card> dengan ikon seragam emoji, tanpa struktur lain

### HF6 Kontras < 4.5:1 / target < 44px (statis, sebagian)
- `index.html:15` kontras 2.96:1 < 3.0:1 pada `.price .n` (teks #b8860b di latar .price #f3f4f6)

### S2 Emoji sebagai ikon
- `index.html:24` emoji dipakai sebagai ikon di <div.ic>: "✂️"
- `index.html:25` emoji dipakai sebagai ikon di <div.ic>: "🧔"
- `index.html:26` emoji dipakai sebagai ikon di <div.ic>: "💈"
- `index.html:32` emoji dipakai sebagai ikon di <div.ic>: "👨"
- `index.html:33` emoji dipakai sebagai ikon di <div.ic>: "👨"
- `index.html:34` emoji dipakai sebagai ikon di <div.ic>: "👨"

### S3 Satu font untuk semua
- `index.html:5` satu font untuk semua: hanya 'inter' (tidak ada pasangan heading/body)

### W10 Hanya font default AI (Inter/Poppins/Roboto...)
- `index.html:1` hanya font default AI: inter. Suara tipografi tidak berkarakter (lihat voices.csv)
