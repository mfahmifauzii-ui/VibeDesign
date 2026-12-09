---
name: dk-typography
description: Font decision, pairings, type scales, Google Fonts, RTL and long-text typography. Use when user asks for font, typography, font apa, tipografi, ganti font, heading font, pairing, serif atau sans, font kompetitor, or when choosing display/body/mono fonts. Use when needing Google Fonts URL or CSS import, Arabic/Hebrew RTL text, or text that must survive long translations. Do NOT trigger for color or layout alone.
---

# DK Typography - font yang tepat sasaran, bukan sekadar cocok

Font tepat bila mengenai empat sasaran sekaligus: **industri** (apa yang harus diisyaratkan kategori), **audiens** (siapa yang membaca, di layar apa), **kompetitor** (bagaimana tampil beda), dan **brand yang sudah ada** (apa yang sudah dikenali pelanggan). Logo hanya satu sinyal. Jangan memilih karena kebiasaan gaya.

## Aturan 1 - serif harus punya alasan
`data/font-context.csv` memberi setiap segmen industri (39, setiap produk masuk ke salah satunya) kebijakan serif:
- **forbidden** - software house / konsultan IT, SaaS, devtools, AI, aplikasi fintech, e-commerce, kesehatan, edtech, pemerintahan, otomotif, logistik, gaming... Judul serif gagal audit (`scan.py` HF8).
- **conditional** - bank/BPR, syariah, F&B, kecantikan, sekolah/kampus, nirlaba, agensi kreatif... Serif boleh menang hanya dengan alasan tertulis (`--serif-reason "..."`, >= 20 karakter, mis. "BPR berdiri 1978, nasabah mayoritas pensiunan, logo serif"). Tanpa alasan, `scan.py` memberi W12.
- **allowed** - media/berita, firma hukum/notaris, fesyen/mewah, hotel/vila/fine dining, pernikahan, properti premium, museum/budaya. Tetap dinilai seperti kelas lain; serif tidak pernah otomatis.
Tiap baris juga mencantumkan kelas terlarang (rounded untuk IT, techno untuk klinik...), nada sasaran, audiens default, dan font kompetitor yang lazim.

## Aturan 2 - suara khusus hanya untuk sasarannya
Kolom `only_for` di voices.csv membatasi suara khusus. Contoh: `arabic-latin` (Readex Pro, Latin + Arab) hanya untuk segmen syariah atau halaman yang benar-benar memuat aksara Arab (`--script arabic`). fontpick mengecualikannya di segmen lain dan menulis alasannya.

## Aturan 3 - putuskan dengan fontpick.py, tulis 5 alasan
```
python3 SKILLS/dk-typography/scripts/fontpick.py "software house konsultan IT" -p "Nama"
python3 SKILLS/dk-typography/scripts/fontpick.py "jasa aplikasi" --site revamp/site.json --competitor revamp/competitors/a.json --competitor revamp/competitors/b.json --write design-system/FONT-DECISION.md
python3 SKILLS/dk-typography/scripts/fontpick.py "klinik gigi" --existing "Poppins,Poppins" --audience lansia
python3 SKILLS/dk-typography/scripts/fontpick.py "BPR koperasi" --serif-reason "BPR berdiri 1978, nasabah mayoritas pensiunan, logo serif"
python3 SKILLS/dk-typography/scripts/fontpick.py --list-segments
```
Script menilai setiap suara tipe (`data/voices.csv`, 38) plus font brand saat ini pada: **industri** (kelas yang diizinkan + nada), **audiens** (keterbacaan body; `lansia`, `anak`, `teknis`, `b2b`, `premium`, `umum`), **pembeda** (keluarga/kelas yang sama dengan kompetitor dikurangi, kelas diizinkan yang tidak dipakai kompetitor ditambah), **kontinuitas** (pertahankan atau kembangkan font lama bila cocok; kelas logo hanya +4), **risiko** (font default AI Inter/Poppins/Roboto/Fraunces/Playfair -10, sangat umum -4). Keluaran: 3 teratas, 5 alasan pemenang, daftar yang dikecualikan beserta aturan yang mengecualikannya.
Salin 5 alasan ke MASTER.md bagian 5 (`--design-system` menuliskannya untukmu). Mengganti font kemudian = tambah `- Font-change-reason: ...` di MASTER.md, kalau tidak `scan.py` memberi W13. search.py memasangkan 4 suara teratas dengan palet lewat skor koherensi (lihat dk-core).

## Dari mana masukannya
1. **Situs lama** (revamp): `dk-revamp/scripts/sitescan.py URL --out revamp/` membaca font judul/body terhitung, ukuran, warna, logo. Pertahankan font lama bila cocok dengan segmen dan bukan default AI; ganti bila melanggar aturan (mis. serif untuk IT) dan tulis alasannya.
2. **Kompetitor** (2-5): `sitescan.py URL --fonts-only --out revamp/competitors/<name>.json`, atau ketik `--competitor "Name:Heading,Body"` dari screenshot. Situs diblokir -> pakai `competitor_pattern` segmen (ditandai memory-unverified). Tulis peta tipe kompetitor di MASTER.md bagian 2 (dk-competitor dimensi 5).
3. **Logo**: kelas wordmark bila terbaca (sitescan menebaknya dari teks SVG). Jangan menyalin font logo ke judul hanya karena itu logo.
4. **Tanpa situs, tanpa logo**: tebak segmen dari brief; fontpick tetap menerapkan tabel cocok/dilarang.

## Data
- `data/font-context.csv` - 39 segmen: keywords, products, kebijakan serif, kelas diizinkan/terlarang, nada, audience_key, competitor_pattern, differentiate, reason.
- `data/voices.csv` - 38 suara (Geist, Plex, Mona, Red Hat, Sora/Manrope, Onest, Chivo, Lexend/Atkinson, Public Sans, techno, sport, serif berita, serif hukum, mewah, kecantikan, F&B, fesyen, Latin+Arab, Hedvig, Albert, Urbanist...). Kolom tambahan `class`, `tone`, `styles` (id gaya dk-style yang cocok), `alt_heading` (2 pengganti sekelas), `rtl_font`, `only_for` (batas pemakaian suara khusus). `fraunces-default` tetap `auto=0`.
- `data/google-fonts.csv` - 206 Google Fonts. Kolom: family, category, **class** (17: neo-grotesk, grotesk-character, geometric, humanist, rounded, condensed, wide, techno, mono, slab, serif-text, serif-display, didone, serif-inscription, display-heavy, script, pixel), **tone**, weights, **subsets** (arabic, hebrew, vietnamese...), license, **body_ok**, **commonness** (2 = default AI, 1 = sangat umum), best_for. Category, weights, subsets, dan license dari metadata Google Fonts (google-font-metadata 6.x); class/tone dikurasi.
- `data/typography.csv` - 99 pasangan (`--voice industry`): 52 industri asli + 47 dari ui-ux-pro-max (id `typ-upm-NNN`, hanya pasangan yang kedua fontnya ada di google-fonts.csv terkurasi, diimpor `dk-industry/scripts/enrich.py`); pasangan serif di segmen yang tidak mengizinkannya diganti suara teratas fontpick.
- `data/google-fonts-all.csv` - 1934 keluarga Google Fonts dari ui-ux-pro-max (family, category, classifications, keywords, popularity_rank, curated, url). Hanya daftar rujukan untuk font di luar 206 yang terkurasi; tidak punya class/tone/body_ok, jadi fontpick tidak memakainya. Domain `--domain fontsall`.
- `data/display-fonts.csv` - 15 font Fontshare (ITF Free Font License: gratis komersial, file tidak boleh didistribusikan ulang) untuk Display di jalur flagship, saat Google Fonts terasa terlalu umum: family, slug, class (serif/sans), role, tone, best_for, avoid_for, source, license, css_import (API Fontshare). `--domain display`. Mengganti Display MASTER.md wajib menulis `Font-change-reason:` (W13) dan lisensi di CREDITS.md; font serif di sini tetap tunduk Serif-policy (HF8). Body tetap dari Google Fonts kecuali role `both`.
- Pencarian: `--domain fonts` (class/tone bisa dicari), `--domain voice` (mencari suara lewat id gaya di `styles`), `--domain fontcontext` (alias `segment`).
```
python3 SKILLS/dk-core/scripts/search.py "neo-grotesk teknis" --domain fonts
python3 SKILLS/dk-core/scripts/search.py "swiss-grid" --domain voice
python3 SKILLS/dk-core/scripts/search.py "software house" --domain segment
python3 SKILLS/dk-core/scripts/search.py "arabic" --domain fonts
```

## Aturan pasangan
- Display: 1 keluarga untuk judul, terbaca pada 32-56px desktop, 28-36px mobile. Font khusus display (`body_ok=0`: Anton, Bebas, Unbounded, Darker Grotesque, Instrument Serif...): hanya judul.
- Body: 1 keluarga, 16-18px, line-height 1,5+ untuk teks panjang, kesehatan, fintech.
- Mono: angka, kode, nominal, OTP, nomor rekening; `font-variant-numeric: tabular-nums` untuk uang dan tabel.
- Skala: 12/14/16/20/24/32/40/56/80/112; display/body >= 4 di desktop, >= 2,2 di 390.
- Ketebalan: judul 600-700 (atau 400 untuk font display yang hanya punya 400), body 400-500. Impor hanya ketebalan yang dimiliki font (css_import di voices.csv sudah begitu).
- `font-display: swap`; fallback per kategori (tokens.css mengaturnya).

## RTL dan teks panjang
Baca `references/rtl-long-text.md` bila halaman akan diterjemahkan, memuat Arab/Ibrani, kata majemuk Indonesia yang panjang, email panjang, atau nominal Rupiah besar. Uji dengan `shotcheck.py --stress` (kode LONG, RTL).

## Penanganan gagal
- fontpick exit 3 (tanpa segmen): jalankan `--list-segments`, berikan `--segment <id>`. Jangan menebak font.
- Font yang tidak ada di google-fonts.csv (mis. font brand berlisensi yang ditemukan sitescan): fontpick menandainya unverified; pertahankan hanya bila brand memiliki lisensinya, tulis di MASTER.md.
