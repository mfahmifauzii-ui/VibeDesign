---
name: dk-industry
description: Industry reasoning, product patterns, palettes, landing page patterns, anti-patterns. Use when user names an industry, product type, or business domain: fintech, BPR, e-wallet, paylater, bank syariah, emas digital, PPOB, SaaS, POS, e-commerce, UMKM, batik, skincare, luxury, healthcare, klinik, telemedis, posyandu, edtech, bimbel, pesantren, kampus, hospitality, hotel, restaurant, cafe, katering, umrah, wedding, real-estate, kost, perumahan, automotive, bengkel, motor listrik, agency, editorial, berita, nonprofit, zakat, donasi, consumer app, crypto, gaming, manufacturing, logistics, ekspedisi, legal, local service, laundry, gym, public service, layanan desa, agritech, events, tiket konser, media sosial, dating, streaming musik, OTT, CRM, invoice, inventori, kalender, catatan, habit tracker, meditasi, sleep tracker, pengingat obat, portal pasien, klinik hewan, coworking, daycare, lansia, cybersecurity, password manager, VPN, LMS, flashcard, form builder, e-sign, crowdfunding, forum, lelang, status page, portal developer, dokumentasi, museum, bioskop, maskapai, newsletter, produk digital. Use when choosing palette, palet warna, color for an industry, pola landing page, landing page pattern, section order, or industry-specific UX. Do NOT trigger for generic style or font questions without industry context.
---

# DK Industry - Alasan Industri + Palet

## Fungsi skill ini
Mengubah slug industri menjadi keputusan konkret: pola, prioritas gaya, suasana warna, suasana tipografi, efek kunci, anti-pola, checklist, jenis signature move.

## File data
- data/products.csv (191 produk, 21 kategori, 45 berfokus Indonesia, 72 diambil dari ui-ux-pro-max: media sosial, kencan, OTT, CRM, invoice, pelacak kebiasaan/tidur/siklus, keamanan siber, e-sign, LMS, forum, lelang, portal pasien, ...), colors.csv (1 palet tercek WCAG per produk, plus token `on_primary`, `on_secondary`, `on_cta`, `on_error`, `muted`, `ring` dan rasio kontras), ui-reasoning.csv (pola, prioritas gaya, suasana, anti-pola, checklist, plus `decision_rules` JSON, `severity`, `confidence`, `source`), landing.csv (35 pola landing, domain `landing`/`lp`). `--design-system` mencetak semuanya untuk produk yang dipilih.

## Benchmark brand (dasar data industri)
- `data/benchmarks.csv` + `data/evidence/<industri>/<brand>/` (evidence.json, observed.md, text.txt; screenshot di luar repo). Satu baris = satu brand yang benar-benar dibuka dan dilihat: font, warna terukur dari piksel, nav, CTA, harga, urutan section, tata letak, alur utama, fitur, konten, UX.
- Industri yang sudah berbenchmark (63, masing-masing >= 5 brand teramati, `ui-reasoning.confidence = benchmarked:N`): local-barbershop, local-spa, local-optik, local-petshop, local-pindahan, local-percetakan, local-interior, local-kursus, local-elektronik, local-tokobuku, local-mobilbekas, local-rentalpesta, local-banksampah, local-cleaning (Batch 2), local-gym, local-laundry, auto-bengkel-motor, hosp-cafe, local-beauty, ecom-umkm-store, local-home-service, local-photography, hosp-bakery, ecom-skincare-local, health-clinic, edu-bimbel, local-sport-venue, ecom-grosir-b2b, hosp-wedding, local-education-service, auto-service, edu-kursus-bahasa, local-sports-club, health-dental, health-veterinary, realestate-kost, hosp-hotel-luxury, ecom-fashion, ecom-food, ecom-batik, ecom-florist, hosp-catering, health-pharmacy, edu-school, edu-pesantren, auto-rental, hosp-umrah, ecom-grocery, hosp-restaurant, hosp-villa, realestate-residential, auto-dealer, edu-kids, health-mental, saas-pos-umkm, saas-akuntansi-umkm, hosp-cloud-kitchen, ecom-toko-bangunan, ecom-modest-fashion, hosp-wisata-desa, health-jamu-herbal, agri-marketplace, agency-software-house (Batch 3). Produk lain berstatus `catalog-unverified` sampai diamati.
- Alat: `python scripts/benchmark.py observe <industri> "Brand=URL" --shots DIR` (butuh Playwright + DK_CHROME), `add FILE.json`, `report`, `check`. Situs yang memblokir atau gagal dimuat dicatat dan tidak dihitung. Situs yang berantakan atau murahan tidak dijadikan model; pelajarannya ("hindari") ditulis di kolom `ux` dan di `anti_patterns` produk.
- `python scripts/enrich.py [DATA_UPM]` (idempoten): menghitung token warna dan kolom reasoning, mengimpor pasangan font dan katalog font dari ui-ux-pro-max.
- Suite regresi brief: `dk-core/tests/briefs.csv` (62 brief, semuanya benar sekarang, dengan produk yang benar, atau `-` bila katalog memang tidak punya baris dan brief harus ditolak). `selftest.py` gagal bila ada yang mundur atau bila celah (`gap`) tiba-tiba benar.

## Cara pakai
1. Petakan brief ke SATU slug di products.csv. Bila tidak ada yang persis, pilih induk terdekat dan katakan. Jangan mengarang slug baru.
2. Jalankan pencarian untuk mendapatkan barisnya:
python3 SKILLS/dk-core/scripts/search.py "fintech banking" --domain product
python3 SKILLS/dk-core/scripts/search.py "fintech banking" --domain reasoning
python3 SKILLS/dk-core/scripts/search.py "fintech banking" --design-system -p "Bank Kita"
python3 SKILLS/dk-core/scripts/search.py "clinic" --domain color
python3 SKILLS/dk-core/scripts/search.py "umrah package" --domain landing
python3 SKILLS/dk-core/scripts/search.py "calculator loan" --domain lp
3. Pakai baris yang dikembalikan apa adanya untuk pattern, style_priority (berurutan), color_mood, anti_patterns, checklist.
4. Palet dasar dari colors.csv untuk slug itu (satu per produk); di mode design-system, `color_mood` juga dipakai skor koherensi untuk memilih arketipe palet yang warna utamanya sesuai. Tint/shade dan satu aksen tambahan boleh (dk-core Aturan keras 3); jaga kontras tetap lolos.
5. Kueri satu kata (mis. "fintech") seri di antara sub-jenis. Pakai 2+ kata (industri + sub-jenis) atau slug.

## Aturan keputusan
- Fintech / BPR / Investasi: kepercayaan > dekorasi. Tanpa neon, tanpa font bulat playful untuk uang, tanpa gamifikasi pada aksi serius. Mata uang wajib tabular-nums + pemisah ribuan. Selalu tampilkan biaya/bunga/pajak dengan jelas.
- E-commerce: rasio gambar dikunci (4/5 atau 1/1). Keranjang wajib menghitung langsung: qty +/- memperbarui subtotal + ongkir. Tanpa popup diskon yang menutup layar pertama.
- Kesehatan: tenang, keterbacaan tinggi, info darurat jelas, tanpa menakut-nakuti. Booking wajib menampilkan dokter, jadwal, biaya di awal.
- Mewah: ruang, menahan diri, tanpa badge diskon / hitung mundur, tanpa pegas memantul. Transisi tenang: cubic-bezier(0.16, 1, 0.3, 1).
- Hospitality: foto nyata mendorong booking. Tanpa hero stok saja. Tampilkan kamar, sekitar, kejelasan harga.
- Edtech: kemajuan terlihat dan jujur. Tanpa streak palsu. Empty state wajib memberi aksi berikutnya.
- Crypto/Web3: tampilkan risiko + biaya + jaringan dengan jelas. Tanpa hype seperti 10x. Tanpa APY palsu tanpa sumber.
- Syariah / Islami (bank syariah, zakat, umrah, pesantren): sebut akad atau izin dengan benar, teks Arab hanya bila bermakna, tanpa clip-art masjid/bulan sabit generik. Tampilkan izin (OJK/DPS, BAZNAS/LAZ, PPIU) dengan cara mengeceknya.
- Layanan publik: bahasa sederhana, checklist persyaratan sebelum formulir, tanpa dinding login untuk informasi, teks besar dan kontras tinggi untuk semua usia.
- Pasar Indonesia umumnya: Rupiah dengan pemisah ribuan (1.000.000), WIB/WITA/WIT bila waktu penting, WhatsApp sebagai kanal nyata (pesan terisi), pembayaran QRIS/VA/e-wallet, COD bila relevan. Mockup boleh menampilkan contoh nomor BPOM/halal/izin bila diberi label "contoh"; produk nyata menampilkan nomor asli.
- Hukum: tanpa klise palu/clip-art. Bahasa tegas tapi mudah dipahami. Konsultasi wajib menyebut langkah berikutnya + kerahasiaan.

## Jenis Signature Move (pilih SATU)
Dari ui-reasoning.csv: kalkulator langsung, varian + laci keranjang, filter + estimator, navigator bidang praktik, pengganti koleksi/material, pembanding prompt/keluaran, penjelajah silabus, ringkasan ketersediaan/booking, dll. Signature Move WAJIB interaktif dan mengubah keluaran saat pengguna mengubah masukan. Hero statis BUKAN Signature Move.

## Pola landing page
Pakai baris landing sebagai checklist section (apa yang harus tercakup), bukan sebagai layout: layout datang dari dk-core references/recipes.md. Letakkan signature move produk di dalam hero atau tepat sesudahnya. Cek `avoid` dan `id_market_notes` sebelum membangun.

## Kelengkapan
Setiap baris produk mencantumkan completeness_required. Untuk aplikasi, termasuk layar akun (lihat dk-ux). Untuk web, termasuk FAQ, kejelasan harga/syarat, kontak, CTA langkah berikutnya.

## Penanganan gagal
- Bila pencarian menghasilkan 0 baris: laporkan, ulangi dengan industri induk (mis. healthcare, bukan dental clinic luxury). JANGAN mengarang baris produk.
- Bila pengguna meminta industri yang tidak ada di CSV: pakai baris terdekat + tandai celahnya di MASTER.md sebagai TODO: tambah baris produk. JANGAN mengarang palet.
