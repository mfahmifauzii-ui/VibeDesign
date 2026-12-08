# Rencana peningkatan Design Knowledge (skill `dk-*`)

Dibuat 2026-12-07. Status tiap tahap ditandai **selesai**, **berjalan**, atau **belum**. Perbarui dokumen ini setiap tahap berubah.

## 1. Mengapa rencana ini ada

Uji A/B/C pembuatan website barbershop (`ab-test/barbershop/`, lihat `HASIL.md` di sana) dan audit skill menemukan bahwa hasil generate bisa meleset jauh walau semua gerbang `scan.py` hijau. Akar masalahnya ada di data dan alur, bukan di model.

### Temuan audit (diukur, bukan dugaan)

| # | Temuan | Bukti |
|---|---|---|
| 1 | Industri dipilih dengan BM25 tanpa ambang skor. Brief yang tidak ada di katalog tetap mendapat produk #1. | "barbershop pangkas rambut pria booking" memilih *Hospitality - Restoran*; "kursus mengemudi" memilih *Edtech - Kursus Online*. |
| 2 | Dari 71 brief umum UMKM Indonesia, 15 tidak tercakup sama sekali dan sekitar 16 lainnya cocok ke produk yang salah (±4 dari 10 meleset). | toko elektronik/HP dan toko buku memilih *Toko Bangunan*; jual beli mobil bekas memilih *Emas Digital*; bank sampah memilih *Bank Syariah*; rental tenda memilih *Rental Mobil*. |
| 3 | Resep komposisi (H3 alat di hero, S1 daftar bernomor, S3 angka panggung) dipilih dengan rotasi hash nama proyek, bukan dari brief atau riset. 43 resep ditulis tanpa sumber. | `pick_recipes` di `search.py`; satu commit `d00d1d4` tanpa URL atau amatan. Resep S3 mendorong klaim karangan ("0 rupiah"). |
| 4 | Gerbang audit memeriksa bentuk, bukan isi. Riset kompetitor yang salah jenis (Fresha, Jendela360) lolos HF12. Jalur menengah tidak memeriksa bukti sama sekali. | Kejadian riset pertama barbershop. |
| 5 | Urutan alur putus: `search.py` jalan sesudah riset tetapi tidak membaca riset maupun slug industri yang diputuskan Claude. | `server/handler.mjs`, langkah 1 lawan langkah 3. |
| 6 | Aturan UX dipilih dengan query terkunci ("form state input validation"). Produk tanpa input uang tetap dapat aturan format ribuan. 70 dari 205 baris UX adalah impor generik. | `pick_ux` di `search.py`. |
| 7 | Data produk dangkal dan homogen. `swiss-grid` muncul di 111 dari 177 produk; 20 gaya aktif tak pernah dipakai; Local Service hanya 8 baris, Events dan Logistics 1; `objects.csv` hanya satu baris per kategori; `landing.csv` 35 pola untuk 177 produk. | Statistik CSV. |
| 8 | Pemilihan palet tidak mengenal audiens (gender, usia). Barbershop mendapat palet pink sampai ditimpa manual. | Baris `local-beauty` dan arketipe `rose-ink`. |
| 9 | Tes tidak menangkap kualitas hasil: `product-cases.csv` tidak punya barbershop atau kursus mengemudi; `selftest.py` menguji konsistensi data. | `selftest.py`. |

### Prinsip

1. **Industri lahir dari pengamatan, bukan dari kata brief atau ingatan.** `products.csv` harus berasal dari brand nyata yang diamati; riset per proyek lalu hanya memvalidasi dan mempertajam.
2. **Tiap baris data punya sumber** yang bisa dibuka lagi (URL, folder evidence, tanggal cek).
3. **Gerbang memeriksa isi sedapat mungkin**, dan tidak lolos hanya karena bentuk terpenuhi.
4. **Jujur soal batas**: aplikasi mobile tidak bisa diamati langsung, situs yang memblokir dicatat sebagai `blocked`, tidak dikarang.
5. **Tidak ada perubahan katalog global tanpa persetujuan pemilik.** Draf dari AI tinggal di folder proyek.

## 2. Tahapan

### Tahap 0: Audit dan uji A/B/C (selesai)
- Tiga halaman barbershop (tanpa skill, VibeDesign, ui-ux-pro-max) dengan `scan.py`, screenshot, `HASIL.md`.
- Audit skill, CSV, dan skrip; daftar temuan di bagian 1.
- Commit `04a208b`.

### Tahap 1: Industri dari riset dan gerbang (selesai)
Commit `729cd6c`.
- `search.py`: pencocokan produk lemah ditolak (exit 3), opsi `--product`, `--allow-weak`, `--industry`, `--validate-industry`.
- `industry.json`: ditulis Claude setelah riset bila katalog tidak punya baris; divalidasi (kategori, gaya, bukti >= 2, keywords, resep + alasan). Resep komposisi datang dari file ini.
- `scan.py` HF15: kompetitor harus `Jenis: langsung` dan halamannya memuat kata kunci industri; industri BM25 tanpa klasifikasi ditandai; jalur menengah ikut diperiksa.
- Prompt server jalur penuh dan menengah mengikuti urutan baru (riset, klasifikasi, `search.py --industry`).
- Perbaikan path Evidence (folder proyek `research/`).

### Tahap 2: `products.csv` dari benchmark brand (berjalan)
Tujuan: setiap industri punya >= 5 brand terkenal yang diamati (web atau aplikasi), dipelajari warna, UI, UX, font, konten, layout, alur utama, dan fiturnya. Baris `products`, `colors`, `ui-reasoning` diturunkan dari benchmark itu.

Alat (selesai, commit `729cd6c`):
- `dk-industry/scripts/benchmark.py` (`observe`, `add`, `report`, `check`).
- `dk-industry/data/benchmarks.csv` + `dk-industry/data/evidence/<industri>/<brand>/` (`evidence.json`, `observed.md`, `text.txt`; screenshot di luar repo).
- `selftest.py` mewajibkan industri berbenchmark punya >= 5 brand `observed` dengan evidence di disk.

Isi:
- **Pilot barbershop: selesai** (6 brand: Marco's Chop Shop, Barberia, Floyd's 99, Fellow Barber, Blind Barber, Truefitt & Hill). Baris `local-barbershop` di `products`, `colors`, `ui-reasoning`, sinonim, `font-context`, dua kasus tes.
- **Batch 1: selesai** (11 industri baru, masing-masing >= 5 brand teramati, screenshot dilihat sebelum kolom kualitatif ditulis; 2026-12-07):
  - Spa/pijat: Zen Family Spa, Sanje, Kokuo, Jari Menari, Bali Botanica, The Samaya.
  - Optik: Optik Melawai, Optik Tunggal, Optik Internasional, OWNDAYS, Ace & Tate.
  - Petshop: Pet Kingdom, Petshop Indonesia, Jangki, Cingcing, Carisa, Sispet.
  - Jasa pindahan: Raja Pindah, Dasmover, TheLorry, Lalamove, Media Mover, Bellhop.
  - Percetakan: PrimaGraphia, Percetakan.co.id, Gramedia Printing, MOO, Vistaprint.
  - Studio interior: Vindo Design, Arsitag, Decorilla, Dekoruma, Archify.
  - Kursus keterampilan offline (diperluas dari mengemudi dan musik ke masak dan komputer karena situs sekolah mengemudi dan musik sulit dijangkau): Persemija, Ulisa, Purwacaraka Music Studio, Le Cordon Bleu, LPK MARS.
  - Toko elektronik/HP: iBox, Erafone, Electronic City, Samsung Indonesia, Xiaomi Indonesia.
  - Toko buku: Gramedia.com, Periplus, Kinokuniya Indonesia, Barnes & Noble, Book Outlet.
  - Jual beli mobil bekas (terpisah dari `auto-dealer` yang untuk mobil baru): Carsome, Carro, Carmudi, OTO.com, Moladin.
  - Rental perlengkapan pesta: Akusewa, Eventara, Rental Tenda Bandung, Alat Pesta Bandung, Party Reflections.
  - Aturan yang dipakai: situs yang berantakan atau murahan tidak dijadikan model, hanya pelajaran anti-pola di kolom `ux` dan `anti_patterns` (MobilBekas.com, Mizanstore, BukaBuku, Global Pesta, Bintang Jaya, Suryajaya, Toko Gunung Agung). Domain yang dibajak situs judi (pranaspabali.com, hartonomall.com) dibuang. Situs yang memblokir, gagal SSL, atau tidak ada dicatat dan tidak dihitung.
  - Temuan sampingan: gerbang produk kini menolak brief yang hanya cocok lewat kata umum ('studio yoga'); satu baris lama (`ecom-toko-bangunan`) hanya lolos kebetulan dan diperbaiki datanya.
- **Batch 2: selesai untuk suite brief** (5 celah terakhir tertutup; 2026-12-07):
  - Tiga celah ditutup lewat sinonim, tanpa produk baru, karena produknya sudah ada tetapi frasa tidak dikenali: fotografer wedding (`local-photography`), toko online fashion muslim (`ecom-modest-fashion`), jasa service AC (`local-home-service`).
  - Dua industri baru dengan benchmark: bank sampah (Waste4Change, Zerolim, MallSampah, Bank Sampah Digital, Rekosistem) dan cleaning service rumah (Pinhome, Grab Clean & Fix, bTaskee, KliknClean, Urban Company). Pelajaran 'hindari' dari banksampah.id (peta berwatermark pengembangan), Handy (pemesanan di situs dimatikan), Helpling (hanya pemilih negara).
  - Koreksi data: tiga angka warna perkiraan mata di baris spa (Sanje, Kokuo, Bali Botanica) diukur ulang atau dihapus.
  - Sisa dari daftar awal (brief yang kini ditolak gerbang, belum punya industri): studio yoga, peternakan ayam. Produk lain untuk nail art dan fotokopi sudah terpetakan ke baris terdekat.
- **Batch 3: berjalan** (validasi 177 produk lama terhadap benchmark, mulai dari kategori UMKM; 49 dari 177 selesai, 2026-12-07):
  - Gym: Fitness First, Celebrity Fitness, FIT HUB, Anytime Fitness, F45 Training, Crunch Fitness (Gold's Gym dan Anytime Indonesia gagal SSL, Planet Fitness 403). Temuan: warna 'hitam + merah' tidak berlaku umum (ungu, teal juga lazim), harga membership jarang tampil di beranda.
  - Laundry kiloan: Getwash, Clean Laundry Klaten, Laundry Express Maxwell, LaundryKlin, Lunna (anti-pola: stylesheet gagal). Tidak ditemukan merek nasional berbahasa Indonesia yang terbuka; sampel mayoritas outlet lokal.
  - Bengkel motor: Daya Auto, IndiPart, Planet Ban, EV Story, Otoklix (bengkel mobil, pembanding). Situs pabrikan (Honda, Yamaha, Kawasaki, Suzuki) tidak dipakai karena bukan bengkel; Bengkelku hanya halaman 'launching soon'.
  - Cafe/kopi: Kopi Kenangan, Fore Coffee, Anomali Coffee (toko biji online), Excelso, Kopituku (keaslian domain tidak dapat dipastikan). Starbucks dan Janji Jiwa 403.
  - Salon: Johnny Andrean, Jawed Habib, TONI&GUY, Sassoon, Regis, Rudy Hadisuwarno Group (situs .com Rudy 'Access Denied', dipakai .co.id).
  - Toko online brand lokal (`ecom-umkm-store`): Erigo, 3Second, Dagadu, Batik Keris, Elzatta. Catatan: ini brand nasional, bukan UMKM mikro; Eiger 403, Cottonink timeout.
  - Jasa rumah: Pinhome (halaman service AC), Sejasa, HaloJasa (anti-pola), TaskRabbit, Thumbtack. Fotografi: Hieros, Majestic (layar pertama kosong, anti-pola), Riomotret (hanya tombol unduh app), Axioo, Snappr (pembanding platform). Sampel fotografi lokal tipis karena banyak situs studio tidak terjangkau.
  - Bakery/oleh-oleh: Holland Bakery, Kartika Sari, Bolu Meranti, J.CO, Paris Baguette. BreadTalk timeout; Roti'O dan Tous les Jours Indonesia tidak ditemukan.
  - Skincare lokal: Somethinc, Scarlett, Avoskin, Azarine, Wardah, Glad2Glow. Temuan: empat dari enam situs terhalang popup (email, gim, keanggotaan) di layar pertama.
  - Klinik/rumah sakit: Siloam, Mitra Keluarga, Primaya, Prodia, Halodoc. Mayapada 403.
  - Bimbel: Ruangguru, Pahamify, Quipper, Brain Academy, Ganesha Operation. Zenius 405, Primagama tidak ditemukan.
  - Venue olahraga: Playtomic, Padel Haus, Goals Soccer, Better, ClubSpark (pembanding platform). Tidak ada merek lokal Indonesia yang terjangkau (AYO 403, banyak situs futsal tidak ada), jadi sampel ini dari luar negeri dan paling lemah.
  - Grosir B2B: Ralali, Alibaba.com, IndiaMART, Mitra Bukalapak (rekrutmen agen, pembanding), GudangAda Beauty (layanan merek, pembanding). Ula 'Access Denied'.
  - Wedding: Weddingku, The Knot, Zola, The Mulia, Pullman Jakarta Central Park (popup menutup, anti-pola), The Bride Dept. Bridestory 403.
  - Layanan pendidikan anak: Gymboree, The Little Gym, Sylvan, Goddard, Primrose (semua luar negeri; Kumon 403, situs Indonesia tidak terjangkau).
  - Servis mobil: Auto2000 Digiroom, Bosch Car Service, Firestone, Jiffy Lube, Meineke, Otoklix.
  - Kursus bahasa: EF Indonesia, Duolingo, IALF, Cakap, Wall Street English Indonesia. LIA timeout, British Council gagal.
  - Tiga session paralel (3A, 3B, 3C) di worktree terpisah, digabung ke branch ini; CSV digabung per baris (kunci slug atau industri+brand), tanpa baris bentrok:
    - 3A: klub olahraga (Persija, Bali United, Arema, Persib, Persebaya, FC Barcelona), dental (SMART Dental, Specialist Dental, Nuffield, Pacific Smiles, Raffles Dental, mydentist), klinik hewan (Jakarta Vet, PDHB, Amore, Banfield, VCA), kost (Mamikos, Rukita, Cove, Flokq, Coliving.com, Rumah123), hotel mewah (Aman, AYANA Midplaza, Kempinski, Mandarin Oriental, Raffles Bali).
    - 3B: fashion (Erigo, Cotton Ink, Heylocal, Hijup, Pomelo), makanan (Pizza Hut, HokBen, Kopi Kenangan, KFC, McDonalds, Richeese), batik (Batik Keris, Danar Hadi, Iwan Tirta, Pedjoeang, Diana Batik, Bateeq), florist (Lunox, Chika, Outerbloom, Pinus, Orchid), katering (Nasi Box Jakarta, Catering Jatiasih, Salama, Dapur Catering, Ny. Hendrawan, Dapur Solo).
    - 3C: apotek (Halodoc, Alodokter, K-24, GoApotik, Kimia Farma), sekolah (Al Azhar, Global Jaya, HighScope, Sekolah Ciputra, SPH), pesantren (Darunnajah, Daarul Quran, Al-Zaytun, Sidogiri, Tebuireng, Hidayatullah), rental mobil (TRAC, Traveloka Rental, Bluebird, Avis, Europcar, Hertz), umrah (Alhijaz, Arminareka, Baitullah, Dalwa, Khalifah, Umroh.com, Nur Ramadhan).
    - Catatan: sampel dental, klinik hewan dan klub olahraga memuat banyak pembanding luar negeri; screenshot hasil session paralel tidak diperiksa ulang satu per satu oleh session induk (hanya check, selftest --data, dan hitungan baris).
  - Putaran kedua (3D, 3E, 3F), digabung dengan cara yang sama:
    - 3D: grocery (HappyFresh, Ranch Market, Super Indo, Astro, Alfagift), restoran (Sushi Tei Group, ISMAYA, Plataran, Bebek Tepi Sawah, Locavore NXT), villa (Bali Villas, Soori Bali, Kayumanis, Uma Sapna, Hanging Gardens, Elite Havens), perumahan (Sinar Mas Land, Summarecon, Paramount Land, BSD City, Alam Sutera), dealer (Auto2000 Digiroom, Toyota, Mitsubishi, Hyundai, Honda, Daihatsu).
    - 3E: edu anak (Khan Academy Kids, Cakap Kids, ABCmouse, PBS Kids, HOMER, Duolingo ABC), kesehatan mental (Riliv, Satu Persen, Headspace, BetterHelp, Wysa, Pijar, Ibunda), POS UMKM (Moka, Majoo, Olsera, Kasir Pintar, iReap, Loyverse), akuntansi UMKM (Jurnal, Accurate, Zahir, Kledo, Xero), cloud kitchen (Kitchen United Mix, Rebel Foods, Virtual Dining Concepts, Yummy Corp, REEF, cloudkitchen.id).
    - 3F: toko bangunan (Mitra10, ACE, Depo Bangunan, ruparupa, Kawan Lama Solution, Toolstation), busana muslim (Hijup, Zoya, Elzatta, Buttonscarves, Rabbani, Ria Miranda, Shafira), desa wisata (Pentingsari, Jadesta, Gunung Api Purba, WaeRebo.id, Visit Indonesia), jamu (Air Mancur, Jamu Iboe, Tolak Angin, Sido Muncul, Herbalife, Nature's Way), agri marketplace (Pasar Mikro, Imperfect Foods, Misfits Market, Ninjacart, DeHaat, Aruna).
    - Catatan kualitas: banyak pembanding luar negeri pada cloud kitchen, agri, jamu, desa wisata dan toko bangunan karena situs lokal tidak terjangkau; screenshot hasil session paralel tidak diperiksa ulang oleh session induk.
  - Software house (`agency-software-house`), lahir dari uji ulang pembuatan website Nefatech dengan skill terbaru: Alba Tech, Sagara Technology, Suitmedia, doIT, Codigo (5 brand, diamati 2026-12-07). Temuan: kelimanya hero gelap dengan satu tombol aksen; lingkup, tahapan, dan harga tidak terlihat sebelum chat pertama; tiga dari lima menumpuk popup/ticker/chat di layar pertama.
  - Sisa: 128 produk lama (hampir semuanya bukan UMKM; boleh tetap `catalog-unverified`). Temuan friksi dari uji Nefatech (belum dikerjakan): `observe.py --timeout` dalam milidetik tanpa peringatan, `tastecheck.py` hanya membaca `index.html`, dan tidak ada gerbang untuk teks proses yang bocor ke halaman (mis. kata 'benchmark', 'riset').

Kriteria selesai tahap ini: `benchmark.py report` menunjukkan seluruh produk >= 5 brand teramati, dan suite brief (tahap 6) memetakan 71 brief UMKM tanpa salah-pilih.

Batas yang diketahui: aplikasi mobile hanya dipelajari dari teks situs dan halaman toko aplikasi (bukan diamati); brand yang memblokir (HTTP 403, contoh Sport Clips dan Great Clips) dicatat `blocked` dan tidak dihitung; warna dari screenshot didominasi foto, jadi dibaca bersama gambarnya.

### Tahap 3: Resep komposisi per produk (belum)
- Tambah kolom sumber/bukti di `recipes.csv`; persempit `fits` (S1/S2/S3 saat ini berlaku ke semua industri).
- Hapus atau ubah resep yang mendorong klaim karangan (S3 angka panggung).
- Jalur katalog (`--product` dan BM25): resep diturunkan dari urutan section dan layout benchmark industri itu, bukan rotasi seed. Jalur `--industry` sudah memakai resep dari JSON.
- Tambah resep yang benar-benar teramati di benchmark (mis. hero foto penuh + tombol booking, daftar layanan berharga, toko produk di bawah hero).

### Tahap 4: `objects.csv`, `landing.csv`, `ux-guidelines.csv` (belum)
- `objects.csv`: satu baris per produk atau kelompok kecil, bukan satu per kategori (Local Service saat ini selalu "nota estimasi, kartu antre").
- `landing.csv`: pola per industri dari urutan section benchmark.
- `pick_ux`: hilangkan query terkunci; pilih berdasarkan fitur produk (ada input uang, ada form, ada peta); tandai 70 baris UPM generik dan kurasi relevansinya.

### Tahap 5: `styles.csv`, `palettes.csv`, `voices.csv` (belum)
- Tandai audiens/nuansa palet (maskulin, feminin, netral, premium, riang) dan pakai dalam skor koherensi.
- Pakai 20 gaya aktif yang tak pernah dipilih, atau tandai tidak aktif; kurangi dominasi `swiss-grid`.
- `style_priority` produk diisi dari benchmark, bukan menyalin urutan umum.

### Tahap 6: Kualitas gerbang dan tes (belum)
- **Suite brief (sebagian selesai)**: `dk-core/tests/briefs.csv` (62 brief: 62 ok, 0 celah) terpasang di `selftest.py`; baris `ok` yang mundur atau `gap` yang diam-diam benar membuat tes gagal. Sisa: tambah ke 71+ brief, termasuk brief yang kini ditolak (studio yoga, peternakan ayam) agar celah baru terlihat.
- Perketat ambang pencocokan lemah. Selesai sebagian: brief yang hanya cocok lewat kata umum (mis. 'studio yoga') kini ditolak. Sisa: kasus cakupan 0,5 yang cocok lewat kata non-umum tetapi salah industri.
- HF12/HF15 menilai isi lebih dalam (kesamaan layanan, bukan hanya kata kunci).
- Uji ujung ke ujung di aplikasi VibeDesign (brief "buatin website barbershop dong") dan catat perilaku brain. Butuh kuota Claude CLI pemilik; jalankan hanya dengan izin.

### Tahap 7: Alur penaikan draf ke katalog (belum)
- Perintah untuk menaikkan `industry.json` (draf proyek) ke `products.csv`, `colors.csv`, `ui-reasoning.csv` setelah pemilik menyetujui.
- Syarat: >= 5 brand `observed` di `benchmarks.csv`, validator lulus, kasus tes ditambahkan.

### Tahap 8: Unggul dari ui-ux-pro-max (UPM) (berjalan)
Pembanding: UPM v2.15.0 (194 produk, 89 gaya, 1934 font, token warna lengkap, `Decision_Rules`). Skrip: `dk-industry/scripts/enrich.py` (idempoten, aditif).
Selesai (2026-12-07):
- `colors.csv`: +8 kolom (`on_primary`, `on_secondary`, `on_cta`, `on_error`, `muted`, `ring`, rasio kontras), dihitung dan diuji >= 4.5:1.
- `ui-reasoning.csv`: 60 baris `pattern` boilerplate dan semua `checklist`/`key_effects` boilerplate diganti fakta unik per produk; kolom baru `decision_rules` (JSON), `severity`, `confidence` (`benchmarked:N` atau `catalog-unverified`), `source`. Temuan: sebelum ini dk kalah dari UPM di berkas ini.
- `typography.csv`: +47 pasangan UPM (hanya yang kedua fontnya ada di katalog terkurasi), total 99 (ditambah `spa-calm-serif` dari benchmark spa).
- `google-fonts-all.csv`: 1934 keluarga (domain `fontsall`); 206 font terkurasi tetap dipakai pemilih font karena punya kelas, nada, dan `body_ok`.
Belum:
- Cakupan produk: 29 dari 194 tipe UPM ditolak atau lemah di dk (mis. Marketing Agency, Parenting Tracker, Translator, Wardrobe Planner, Classifieds, Digital Signage). Menambah baris tanpa benchmark melanggar prinsip 1; perlu keputusan pemilik.
- `styles.csv`: kolom UPM yang tidak ada di dk (Performance, Accessibility, Implementation Checklist, Design System Variables).
- `charts.csv` (aksesibilitas, library, ambang data), `motion.csv` (trigger, durasi, easing), `icons.csv` (import code, semantic role), `landing.csv` (color strategy, efek).
- Provenance per baris (UPM punya `data-provenance.json` dengan sumber dan tanggal verifikasi).

## 3. Cara mengukur kemajuan

| Ukuran | Awal (2026-12-07) | Sekarang | Target |
|---|---|---|---|
| Celah di suite brief (`briefs.csv`) | 10 dari 62 | 0 dari 62 | 0 |
| Brief UMKM tidak tercakup atau ditolak (daftar 71 asli, tidak tersimpan) | 15 dari 71 | belum diukur ulang | 0 |
| Brief UMKM cocok ke produk salah (daftar 71 asli) | ±16 dari 71 | belum diukur ulang | 0 |
| Produk dengan >= 5 brand teramati | 1 dari 178 | 14 dari 191 | 191 dari 191 (bertahap) |
| Resep komposisi bersumber (kolom sumber terisi) | 0 dari 43 | 0 dari 43 | 43 dari 43 |
| Produk lama tanpa benchmark ditandai | belum ada laporan | `ui-reasoning.confidence` (`benchmarked:N` atau `catalog-unverified`) dan `benchmark.py report` | selalu terlihat |

Verifikasi terakhir (2026-12-07, setelah Batch 1): `selftest.py` penuh dengan Chrome 0 kegagalan tanpa SKIP (termasuk `scan.py` atas preview 189 produk dan tes browser), `npm test` lolos.

Perintah: `python .claude/skills/dk-industry/scripts/benchmark.py report`, `python .claude/skills/dk-core/scripts/selftest.py --data` (data saja, cepat; tanpa `--data` termasuk browser), dan `npm test`.

## 4. Risiko dan keputusan terbuka

| Risiko / keputusan | Catatan |
|---|---|
| Biaya waktu | 5 brand x ratusan industri tidak selesai sekali jalan; kerjakan bertahap per batch dan commit per batch. |
| Situs memblokir atau berubah | Catat `blocked`; tanggal cek ada di tiap baris; amati ulang secara berkala. |
| Ukuran repo | Evidence per brand ±4 KB (kecil); screenshot tidak disimpan di repo. Hasil uji A/B/C (24 MB) bisa dilepas dari riwayat bila perlu. |
| Hak cipta | Hanya fakta dan pola yang dicatat (font, struktur, alur); tidak menyalin teks atau gambar situs lain. Foto di halaman hasil memakai lisensi CC dengan kredit. |
| Siapa yang menyetujui draf | Keputusan terbuka: apakah pemilik menyetujui tiap draf, atau draf yang lolos validator dan >= 5 brand otomatis naik. |
| Aplikasi mobile | Keputusan terbuka: apakah cukup dari teks situs dan halaman toko aplikasi, atau perlu alat lain. |
| Kuota brain di aplikasi | Uji ujung ke ujung memakai kuota Claude CLI pemilik; butuh izin. |

## 5. Riwayat

| Tanggal | Perubahan | Commit |
|---|---|---|
| 2026-12-07 | Uji A/B/C barbershop | `04a208b` |
| 2026-12-07 | Gerbang produk lemah, `industry.json`, HF15, `benchmark.py`, pilot barbershop | `729cd6c` |
| 2026-12-07 | Suite brief regresi (`briefs.csv`) di selftest | `df17393` |
| 2026-12-07 | Tahap 8: token warna, ui-reasoning unik, pasangan font, katalog font penuh | `151aa3c` |
| 2026-12-07 | Batch 1: industri spa/pijat dari 6 brand teramati | `eced3f3` |
| 2026-12-07 | Batch 1: industri optik dari 5 brand teramati | `adb9049` |
| 2026-12-07 | Batch 1: industri petshop dari 6 brand teramati; `selftest.py --data` (tanpa browser) | `ccc5465` |
| 2026-12-07 | Batch 1: industri jasa pindahan dari 6 brand teramati; celah suite brief 'jasa pindahan' tertutup | `8ef98b0` |
| 2026-12-07 | Batch 1: industri percetakan dari 5 brand teramati | `4c26eb6` |
| 2026-12-07 | Batch 1: industri studio interior dari 5 brand teramati; gerbang produk menolak brief yang hanya cocok lewat kata umum ('studio yoga'); 2 celah suite brief tertutup | `740b741` |
| 2026-12-07 | Batch 1: kursus keterampilan offline (mengemudi, musik, masak, komputer) dari 5 brand teramati; 2 celah suite brief tertutup | `d30317f` |
| 2026-12-07 | Batch 1: toko elektronik/HP dari 5 brand teramati; catatan 'hindari' dari situs yang ramai atau berkontras rendah; 1 celah suite brief tertutup | `123ae69` |
| 2026-12-07 | Batch 1: toko buku dari 5 brand teramati; Mizanstore dan BukaBuku hanya jadi pelajaran 'hindari'; 1 celah suite brief tertutup | `ec5b3d5` |
| 2026-12-07 | Batch 1: jual beli mobil bekas dari 5 brand teramati (terpisah dari auto-dealer); MobilBekas.com hanya pelajaran 'hindari'; 1 celah suite brief tertutup | `e428b1d` |
| 2026-12-07 | Batch 1 selesai: rental perlengkapan pesta dari 5 brand teramati; Global Pesta, Bintang Jaya, Suryajaya hanya pelajaran 'hindari'; 1 celah suite brief tertutup | `e8c781b` |
| 2026-12-07 | Verifikasi penuh Batch 1 (selftest dengan Chrome, npm test) dan pembaruan dokumentasi (CLAUDE.md, README, SKILL dk-industry dan dk-typography) | (commit ini) |
| 2026-12-07 | Batch 2: 3 celah brief lewat sinonim; bank sampah dan cleaning service dari 5 brand teramati masing-masing; koreksi 3 warna perkiraan di baris spa | (commit ini) |
