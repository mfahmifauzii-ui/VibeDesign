# Tipografi

Tipe adalah sebagian besar skor desain. Situs pemenang dikenali dari potongan tipenya.

## Memilih: peran dulu, suara kemudian

Tentukan peran: **display** (suara pembuat gambar), **text** (baca dan UI), opsional **aksen** (satu suara kontras: serif miring, mono untuk data, tulisan tangan untuk catatan). Satu keluarga boleh memegang ketiganya; dua itu lazim; tiga hanya bila yang ketiga kecil dan fungsional.

Pilih suara dari konsep: konsep museum butuh kehalusan label; konsep "compile" butuh mono; merek bidang-warna butuh grotesk berat.

**Pasangan font diundi, bukan dipilih dari kebiasaan.** `node scripts/font.mjs pair --brief "<brief>" --project <dir>` memilih 3 kandidat dari `data/pasangan-font.csv` (116 pasangan bertag industri dan mood; tag terdeteksi dari brief, atau beri `--industri kesehatan,anak --mood hangat`). Pilih satu, tulis alasannya di design.md, simpan dengan `--save <id>`. `--reroll N` mengundi ulang, `--exclude id` mencoret. Font yang sudah dipakai proyek lain di `workspace/*/.vdj/font.json` otomatis dihindari. Server menolak proyek persuade/experience tanpa `.vdj/font.json`. Peran per font ada di `data/font.csv` (`node scripts/font.mjs search "<kata>"` untuk mencari aksen), lalu unduh lokal: `node scripts/font.mjs fontshare <slug> 500,800 --as "Nama"` atau `google "<Family>" 400,700`. Letakkan di `fonts/` proyek, jangan memakai CDN. Pasangan yang terbukti di `data/pasangan-font.csv`.

Hindari sebagai refleks: Inter, Fraunces, Instrument Serif, Playfair. Jangan memilih font "karena populer".

## Menata tipe tampilan

```css
.display{
  font-family:var(--f-display);
  font-size:clamp(4rem,1.2rem + 14vw,16rem);
  line-height:.88;            /* .82-.95 untuk kapital/berat; .95-1.05 bila ada turunan huruf */
  letter-spacing:-.035em;     /* makin negatif makin besar; cek visual per keluarga */
  text-wrap:balance;
  margin-left:-.04em;         /* sejajarkan optis: glyph besar punya side-bearing */
}
```
- Mask reveal butuh ruang turunan: beri `padding-bottom:.08em` pada baris yang dipotong, dan cek g, j, p, q, y.
- Judul yang harus mengisi lebar: ukuran dalam `vw` dihitung dari lebar teksnya (uji di 1280 dan 390), atau `cqi` dengan `container-type:inline-size`.
- Angka: `font-variant-numeric: tabular-nums` untuk jam, harga, tahun.
- Karakter tipografis asli: ’ “ ” × … dan `&nbsp;` antara angka dan satuan.

## Skala

Lompatan besar antara display dan teks (kontras, bukan skala modular lembut). Teks 16 sampai 18px, ukuran baris 45 sampai 70 karakter, leading 1.45 sampai 1.6. Teks UI (nav, meta, caption) 12 sampai 14px bila AA terpenuhi. Kapital hanya bila keluarga memang dirancang untuk itu, tracking +0.02 sampai +0.06em di ukuran kecil.

## Ide tipe kinetik

Baris naik dari mask (dasar, jangan satu-satunya ide); kaskade huruf pada nama hero sekali; sumbu font variabel (lebar atau bobot) mengikuti skrol; huruf sebagai mask gambar; scramble untuk konsep teknis (teks akhir tetap di DOM).
