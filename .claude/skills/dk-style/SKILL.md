---
name: dk-style
description: Visual styles, elevation, radius, icon style, mesh gradient rules. Use when user asks for a style, look, aesthetic, visual direction, gaya apa, style, minimalis, luxury, brutalist, editorial, swiss, warm organic, bento, glass, dark, or when choosing between 3 directions (aman / beda / berani). Use when picking radius, shadow, gradient, or icon style. Do NOT trigger for palette hex or font pairing alone.
---

# DK Style - Sistem Visual

## Data
- data/styles.csv - 80 gaya. Kolom: id, name, keywords, best_for, avoid_for, radius, shadow, icon_style, rtl_level, status, description, css_cues, goes_generic_when. `radius` wajib berformat `N-Mpx` dan `shadow` wajib memuat kata yang dikenal token builder (hard / soft / minimal / border / print); selftest menegakkan keduanya untuk gaya aktif, kalau tidak gaya diam-diam jatuh ke 8-12px.
- data/objects.csv - per kategori produk: objek signature untuk digambar dengan SVG, pola, tekstur, gaya placeholder foto (`--domain object`). Status: active (default), supplemental (hanya untuk niat varian yang eksplisit), deprecated (jangan dipakai, alihkan ke yang kanonik).
- data/palettes.csv - 32 arketipe palet (latar terang, gelap, jenuh, hangat-cerah) dengan peran warna yang sudah dicek kontrasnya; baris `auto=0` (krem-terakota) tidak pernah dipilih otomatis. `search.py --domain palette`, `--design-system --palette <id>`.
- Kolom `css_cues` (wujud gaya dalam CSS) dan `goes_generic_when` (kapan gaya berubah jadi template) di styles.csv.

## Cara pakai
python3 SKILLS/dk-core/scripts/search.py "editorial" --domain style
python3 SKILLS/dk-core/scripts/search.py "luxury dark" --domain style
python3 SKILLS/dk-core/scripts/search.py "editorial" --domain style --rtl full
python3 SKILLS/dk-core/scripts/search.py "dashboard" --domain style --all-styles
- Keluaran default: hanya status=active (script menyaring).
- Supplemental: tambah --all-styles, hanya bila pengguna meminta varian/sistem tertentu (mis. Ant Design, Carbon).
- Deprecated: selalu dikecualikan script. Jangan dipakai.

## 3 arah (Aman / Beda / Berani)
3 arah adalah style_priority produk secara berurutan: ke-1 = aman, ke-2 = beda, ke-3 = berani. `search.py --design-system -p "<name>"` mencetak ketiganya dan memilih yang final dengan seed (ganti dengan --direction aman|beda|berani). MASTER.md mencatat ketiganya + yang final. Pilih di luar daftar prioritas hanya bila pengguna meminta atau konsep jelas membutuhkannya (tulis alasannya).

## Koherensi gaya x palet
Palet dipilih SETELAH gaya, dengan skor koherensi (`dk-core/scripts/coherence.py`): gaya hangat (warm-organic, tactile-craft, retro-print, organic-biophilic...) tidak dipasangkan dengan palet gelap-dingin; gaya gelap (luxury-dark, linear-dark, dark-mode-oled...) butuh latar gelap; gaya terang (claymorphism, neumorphism, minimal, japanese-minimal...) tidak di latar gelap; gaya presisi (swiss-grid, data-dense-dashboard...) tidak dengan palet riang. Saat mengganti palet secara manual, cek baris `Coherence:` di MASTER.md atau WARNING yang dicetak.

## Aturan gaya
- editorial: radius 0-8px, bayangan lembut berlapis, ikon linear / line-art kustom. Ruang, hierarki tipografi, tanpa neon.
- swiss-grid: radius 0-4px, bayangan minimal / garis, ikon linear. Grid, tabular-nums, presisi.
- luxury-dark: radius 0-8px, bayangan lembut berlapis + aksen champagne, ikon linear / monogram. Arang pekat + mesh hangat, gerak tenang.
- warm-organic: radius 12-20px, bayangan hangat lembut, ikon duotone / broken. Bersahaja, ramah, keterbacaan tinggi.
- bento-modular: radius 12-20px, elevasi ringan saat hover, ikon duotone / broken. Kartu modular, etalase dinamis.
- brutalist: radius 0-4px, bayangan keras / garis, ikon filled / bold. Mentah, kontras tinggi, tanpa gradien lembut.
- neo-grotesque: radius 4-12px, bayangan minimal, ikon linear / duotone. Korporat modern yang bersih.
- minimal: radius 8-16px, bayangan lembut, ikon linear. Tenang, seperti galeri.
- retro-print: radius 4-12px, tekstur cetak, ikon duotone. Tekstur, cetak klasik, tanpa clip-art.
- playful-3d: radius 16-28px, berlapis warna-warni, ikon filled / 3d. Hanya gaming / konsumen yang playful, jangan fintech/hukum.
Definisi lengkap ada di styles.csv (CSV menang atas ringkasan ini). Radius/bayangan adalah titik awal.

## Kedalaman, radius, gradien (saran, bukan aturan)
- Radius/bayangan dari baris gaya adalah default. Mencampur dengan sengaja boleh: kartu membulat + satu tiket tajam, bayangan lembut + satu stiker berbayangan keras, halaman datar + satu pita gelap selebar layar. Hindari 4+ nilai radius tanpa alasan.
- Gradien: mesh lembut / multi-titik di hero, header, atau kartu boleh selama kontras teks lolos. Hindari gradien ungu-biru "AI" sebagai default, orb neon, pelangi.
- Warna bayangan: pakai warna campuran token (color-mix dengan --color-text) agar mode gelap ikut.
- Aset (pola, tekstur, objek SVG, foto placeholder): references/assets.md.
- Aset jalur flagship (perlakuan foto seragam, cut-out objek, video hero, anggaran media): `scripts/assets.py treat|cutout|video`, lihat references/assets.md bagian 0b.

## RTL
Tiap baris gaya punya rtl_level: full (cermin bersih), partial (butuh penyesuaian komponen/motion), caveats (membawa arah baca: tipografi kinetik, timeline LTR, peta). Pakai --rtl full untuk Arab/Ibrani/Persia/Urdu (--rtl partial juga mengizinkan baris partial). Filter diterapkan sebelum pemeringkatan.

## Penanganan gagal
Bila kueri gaya menghasilkan 0 baris, ulangi dengan istilah lebih luas (minimal, bukan minimalist luxury editorial). Jangan mengarang nama gaya baru.
