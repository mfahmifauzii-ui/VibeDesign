---
name: dk-revamp
description: Revamp or redesign of an existing website or app from its live URL or saved pages. Use when user asks to revamp, redesign situs, perbarui website, rombak tampilan, situs lama, modernize or redesign an existing website, existing site, keep our brand colours, or gives a URL of their current site to improve. Extracts content, colours, logo and fonts before designing. Do NOT trigger for a brand-new product with no existing site.
---

# DK Revamp - baca situs lama dulu, baru desain

Revamp mempertahankan apa yang sudah dikenali pelanggan (logo, warna brand, konten nyata, jalur kontak yang berfungsi) dan memperbaiki yang salah (hierarki, tampilan generik, font yang salah untuk industrinya, mobile yang rusak). Mendesain revamp dari teks brief saja menghilangkan brand. Skill ini berjalan SEBELUM dk-core langkah 2.

## Langkah
1. **Pindai situs lama** (setiap halaman penting, minimal beranda):
   `python3 SKILLS/dk-revamp/scripts/sitescan.py https://situs-lama.co.id --out revamp/`
   Menulis `site.json`, `CONTENT.md` (nav, kerangka judul, teks section, CTA, kontak, formulir), `BRAND.md` (peran warna, font + ukuran, logo), `logo.*`, `screenshot-1280.png`, `screenshot-390.png`.
   Diblokir / 403 / offline (exit 2): jangan mengarang konten. Minta sekali ke pengguna halaman tersimpan (browser Ctrl+S, "Webpage, Complete") atau screenshot, jalankan sitescan pada HTML tersimpan (`--static` bila tanpa browser), dan tandai datanya `user-provided`. Teks yang dibaca alat fetch hanya berlaku untuk konten, bukan warna atau font.
2. **Pindai 2-5 kompetitor** (hanya font + warna + kelas logo):
   `python3 SKILLS/dk-revamp/scripts/sitescan.py https://kompetitor.id --fonts-only --out revamp/competitors/kompetitor.json`
   Diblokir -> ketik apa yang terlihat di screenshot (`fontpick.py --competitor "Nama:Heading,Body"`) atau pakai competitor_pattern segmen (memory-unverified). Isi dk-competitor dimensi 5 (peta tipografi).
3. **Putuskan font** (dk-typography): `fontpick.py "<brief>" --site revamp/site.json --competitor revamp/competitors/*.json --write design-system/FONT-DECISION.md`. Pertahankan font lama bila cocok dengan segmen; ganti bila melanggar aturan dan tulis alasannya.
4. **Design system yang mengikuti brand**, jalankan: `python3 SKILLS/dk-core/scripts/search.py "<brief>" --design-system -p "<Name>" --brand revamp/site.json --font-decision design-system/FONT-DECISION.json --persist --tokens both`
   `--brand` membangun palet dari latar / teks / primary / aksen situs sendiri; warna hanya digeser bila kontras gagal, dan setiap pergeseran ditulis di MASTER.md (hex brand asli tetap boleh untuk logo dan art besar). Tanpa situs: `--brand "#1E5EFF,#FFB020"` dari logo atau panduan brand; bila warna lama tidak diketahui tambah `--revamp` agar MASTER.md tetap menulis Mode: revamp. `--out` adalah folder yang akan memuat design-system/ (memberi design-system itu sendiri akan dikoreksi).
5. **Inventaris konten**: setiap section, CTA, jalur kontak, dan kolom formulir di CONTENT.md wajib punya tempat di halaman baru (menggabungkan atau mengurutkan ulang boleh; membuang satu = tulis alasannya di MASTER.md). Perbaiki salah ketik dari situs lama; jangan menambah klien, angka, atau testimoni yang tidak ada di CONTENT.md.
6. **Logo**: pakai `revamp/logo.*` apa adanya (jangan menggambar ulang atau mewarnai ulang tandanya). Bila hanya ada logo raster, atur ukurannya agar tetap tajam (<= lebar aslinya). Bila tidak ada file logo, wordmark teks dengan font judul adalah cadangan; katakan.
7. Lanjutkan dengan dk-core langkah 3-8 (konsep, komposisi, aset, build, audit). Audit menambah `shotcheck.py --stress` bila situs punya atau akan punya versi Inggris/Arab.

## Yang dibandingkan di laporan (sebelum -> sesudah)
Screenshot lama vs baru pada 1280 dan 390, rasio h1/body (ukuran dari BRAND.md), font + alasan, palet yang dipertahankan vs disesuaikan, cakupan konten (section, CTA, kontak), kode audit.

## Checklist revamp
- [ ] sitescan berjalan (atau halaman dari pengguna dipindai); tingkat data ditulis di MASTER.md
- [ ] Palet dari `--brand`, penyesuaian dicantumkan
- [ ] Font dari fontpick dengan 5 alasan; serif hanya di segmen yang mengizinkannya
- [ ] Setiap section / CTA / kontak / kolom formulir di CONTENT.md mendapat tempat
- [ ] File logo asli dipakai, tidak digambar ulang
- [ ] Screenshot lama vs baru berdampingan
