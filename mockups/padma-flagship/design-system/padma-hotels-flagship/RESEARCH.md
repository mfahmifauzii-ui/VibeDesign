# RESEARCH.md - Padma Hotels Flagship

> Protokol dk-competitor (fokus UI, layout, motion, font, stack, keyword, struktur konten). Kompetitor: hotel bintang 5 dan resor Bali/Lombok. Bukti teks di research/padma-flagship/<situs>/ (evidence.json + observed.md). Versi lengkap: docs/padma-flagship-research.md.

## Konteks industri
- Pertanyaan 3 detik pengguna: Apakah menginap di sini terasa spesial?
- Tidak berhasil dibuka (403/Cloudflare, tidak dihitung): Alila/Hyatt, COMO, The Oberoi Lombok, Four Seasons, Capella Ubud, Marriott (The Sira), GHM (The Legian), Sheraton Senggigi.

### Kompetitor 1: AYANA Resort Bali (ayana.com/bali/ayana-resort/)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-ayana-com-bali-ayana-resort
- Struktur konten & urutan section: hero foto udara tebing + RESORT spasi lebar + tagline italic; narasi Chapter 01/02/03; 'Four journeys' memperkenalkan 4 properti; Rooms; ~11.800 px
- Layout: nav dua lapis (grup + subnav properti), Reserve kanan; radius 2px
- UI Craft: foto lebar penuh, tipografi spasi lebar, ikon svg inline (106)
- Motion & micro-animation: 0 transition CSS terukur, tanpa pustaka terdeteksi (gerak kemungkinan JS khusus); header sticky; hover hanya opacity (Hotels 1 -> 0.3)
- Typography: judul serif ringan spasi lebar + Helvetica Neue LT Pro (rasio 1.3)
- Stack & keyword: Bootstrap; JSON-LD Hotel; hreflang en/ja/zh/ko/zh-Hant; title 'Cliff-Top Beach Resort in Bali ... | AYANA Resort'
- Penilaian: IKUTI narasi bab dan pemilih beberapa properti; ADAPTASI judul spasi lebar sebagai gaya; JANGAN ikuti heading dipecah per huruf di DOM
### Kompetitor 2: Komaneka (komaneka.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-komaneka-com
- Struktur konten & urutan section: video hero makro (anyaman hammock), About, Resorts, Kitchens, Spa, ulasan tamu (judul diulang 4x oleh slider)
- Layout: nav putih di atas video; tombol WhatsApp melayang
- UI Craft: detail/tekstur sebagai hero, bukan lanskap generik
- Motion & micro-animation: 32 transition, keyframes plugin (bounce WhatsApp), reduced-motion ada
- Typography: Helvetica (judul 36px) + Adobe Garamond Pro
- Stack & keyword: WordPress, jQuery, Bootstrap; JSON-LD Organization; title 'Luxury Hotels in Ubud and Keramas Beach, Bali | Komaneka'
- Penilaian: IKUTI hero detail/tekstur; JANGAN ikuti nav putih di atas video terang dan judul yang diduplikasi slider
### Kompetitor 3: Hanging Gardens of Bali (hanginggardensofbali.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-hanginggardensofbali-com
- Struktur konten & urutan section: hero foto udara hutan senja; judul 'Beyond the Ordinary', 'An Iconic 5-Star Bali Resort Like No Other'; daftar vila
- Layout: header minimal: MENU, telepon/email, logo tengah, RESERVE outline
- UI Craft: restrained, foto besar, ikon bulat 50%
- Motion & micro-animation: 14 transition, keyframes pulse/spin, tanpa reduced-motion
- Typography: Faculty (judul) + Afacad
- Stack & keyword: jQuery + Bootstrap; tanpa JSON-LD; title 'Luxury Ubud Resorts | Private Pool Villas | Bali Luxury Resort'
- Penilaian: IKUTI pola header; JANGAN ikuti copy superlatif tanpa pembeda
### Kompetitor 4: Sudamala Resorts (sudamalaresorts.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-sudamalaresorts-com
- Struktur konten & urutan section: satu grup tiga destinasi (Bali, Lombok, Flores), kalimat konsep 'Inspired by Indonesian Odyssey...'; nav OUR RESORTS + RESERVE
- Layout: dropdown resor, tombol RESERVE outline, popup promo menutup hero saat dibuka, embed YouTube gagal ('Video tidak tersedia')
- UI Craft: serif editorial + sans
- Motion & micro-animation: GSAP + ScrollTrigger, 124 transition, keyframes visibility/lightbox, reduced-motion ada
- Typography: Playfair Display + Roboto (rasio 2.2)
- Stack & keyword: WordPress, jQuery, GSAP; JSON-LD WebPage/WebSite; title 'Sudamala Resorts, Bali, Lombok & Flores'
- Penilaian: IKUTI pola grup multi-properti dan kalimat konsep grup; JANGAN ikuti popup di atas hero dan embed pihak ketiga sebagai hero
### Kompetitor 5: Qunci Villas (quncivillas.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-quncivillas-com
- Struktur konten & urutan section: video laut penuh + logotype tengah; header krem tipis; 'Recognized by Independent Travel Experts'; Rooms, Villas, Dining, paket
- Layout: header krem, logo tengah, nav kecil kapital, tombol Book Now emas
- UI Craft: tenang, spasi lega, radius 2px
- Motion & micro-animation: 13 transition, keyframes enter/exit, tanpa reduced-motion
- Typography: Abhaya Libre + Montserrat
- Stack & keyword: Next.js; JSON-LD paling kaya (Review, Accommodation, Rating, Service, Offer); title 'Qunci Villas Resort | Beachfront Hotel & Villas in Lombok'
- Penilaian: IKUTI logotype di atas video + header krem + data terstruktur; ADAPTASI tombol emas (cek kontras; Padma pakai Ink)
### Kompetitor 6: Tugu Hotels Lombok (tuguhotels.com/lombok/)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-tuguhotels-com-lombok
- Struktur konten & urutan section: video lobi antik, lalu pernyataan konsep kecil tengah 'The Art, Soul and Romance of Indonesia'; 37 section
- Layout: layar penuh video, teks konsep serif tengah, ornamen sudut
- UI Craft: ornamen, koleksi seni sebagai identitas
- Motion & micro-animation: 226 transition, Swiper, reduced-motion ada
- Typography: Cormorant Garamond (600) + Roboto
- Stack & keyword: WordPress, Elementor, jQuery; title 'Indonesia Art, Soul & Romance | Tugu Hotels & Restaurants'
- Penilaian: IKUTI pernyataan konsep serif kecil di bawah hero; JANGAN ikuti panjang halaman dan kerapatan ornamen
### Kompetitor 7: The Trans Luxury Hotel Bandung (thetranshotel.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-thetranshotel-com
- Struktur konten & urutan section: video udara kolam, tagline serif italic kiri bawah, bar pemesanan melayang di hero; Five-Star Signatures, Integrated Experiences, Culinary Excellence
- Layout: nav kapital spasi lebar, bar tanggal/kamar/tamu + BOOK NOW hitam
- UI Craft: serif italic + Montserrat, radius 10-15px, ikon bulat
- Motion & micro-animation: 176 transition, keyframes ctaShimmer/slideOut/fadeIn/progressReveal, reduced-motion ada
- Typography: Spectral + Montserrat (rasio 2.2)
- Stack & keyword: WordPress; JSON-LD Hotel + Organization; title 'The Trans Luxury Hotel Bandung | Official 5-Star Website'
- Penilaian: IKUTI tagline serif di tepi bawah foto; JANGAN ikuti bar pemesanan di hero flagship dan ctaShimmer
### Kompetitor 8: Hotel Tentrem (tentremhotel.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-tentremhotel-com
- Struktur konten & urutan section: banner cookie menutup hero; slider hero pucat 'LUXURY RETREAT / WELCOME TO HOTEL TENTREM'; Tentrem Rewards; hotel lain di grup
- Layout: slider, ikon FontAwesome beranimasi
- UI Craft: default builder, hero pucat
- Motion & micro-animation: 116 transition, keyframes fa-beat/fa-bounce, reduced-motion ada
- Typography: Museo + Arial (bawaan)
- Stack & keyword: WordPress, Elementor, jQuery; title 'Tentrem Hotels'
- Penilaian: IKUTI hanya struktur grup berdampingan; JANGAN ikuti hero slider pucat, copy generik, Museo + Arial, ikon beranimasi
### Kompetitor 9: Gumaya Tower Hotel (gumayatowerhotel.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: langsung
- Evidence: research/padma-flagship/www-gumayatowerhotel-com
- Struktur konten & urutan section: nav memuat alamat, email, dua nomor telepon; CTA BOOK A ROOM / BOOK NOW / VIRTUAL TOUR bertumpuk
- Layout: slider Swiper, kontak sebagai nav
- UI Craft: hotel bisnis konvensional, radius 4px
- Motion & micro-animation: 59 transition, keyframes fadeIn, Swiper, reduced-motion ada
- Typography: Libre Baskerville + font sistem
- Stack & keyword: title 'Gumaya Tower Hotel - A Luxurious Five-star Business Hotel'
- Penilaian: JANGAN ikuti hampir semuanya: kontak sebagai nav, tiga CTA bersaing, slider

### Referensi inspirasi: White Desert (white-desert.com)
- Source level: observed | Tanggal cek: 2026-12-08
- Jenis: inspirasi (perjalanan mewah, bukan hotel; hanya untuk pola gerak dan layout, bukan pesaing langsung)
- Evidence: research/white-desert/white-desert-com
- Struktur konten & urutan section: hero kata raksasa, pernyataan serif, trip, camp (rel horizontal), kutipan, kata raksasa pudar, peta + statistik gelap, CTA
- Layout: full-bleed, garis vertikal tipis, kartu terang mengambang di atas foto
- UI Craft: Oswald uppercase raksasa + serif italic, radius 2px
- Motion & micro-animation: Lenis, kata raksasa larut ke kabut, panel horizontal terkunci, 65 transition
- Typography: Oswald + Cardinal Classic
- Stack & keyword: Next.js, Lenis; title 'Luxury Adventures in Antarctica | White Desert'
- Penilaian: IKUTI pola gerak dan full-bleed untuk Ubud; ADAPTASI kata raksasa ke serif Cormorant; JANGAN ikuti banner cookie yang menutup layar, harga di kartu, atau statistik angka tanpa sumber

## Rangkuman
- Pola yang diikuti atau diadaptasi (sumber): narasi bab + pemilih beberapa properti (AYANA, Sudamala, Tentrem); header minimal menu-logo-Reserve (Hanging Gardens, Qunci); tagline serif kecil di tepi bawah hero (Trans); hero detail/tekstur (Komaneka); pernyataan konsep serif kecil (Tugu); JSON-LD lengkap + hreflang (Qunci, AYANA).
- Pola yang JANGAN diikuti dan alasannya: popup/cookie di atas hero (Sudamala, Tentrem); nav putih di atas video terang (Komaneka); heading dipecah per huruf (AYANA); copy superlatif tanpa pembeda (Hanging Gardens, Tentrem); kilau emas pada tombol (Trans); bar pemesanan di hero flagship dan tiga CTA bersaing (Trans, Gumaya); hero slider pucat, Museo + Arial, ikon FontAwesome beranimasi (Tentrem); embed pihak ketiga sebagai hero (Sudamala); WhatsApp melayang (Komaneka, Hanging Gardens); halaman puluhan section tanpa ritme (Tugu, AYANA).
- Peta pasangan font: serif editorial + grotesk netral (Playfair/Roboto, Spectral/Montserrat, Libre Baskerville/sistem, Abhaya Libre/Montserrat, Helvetica/Adobe Garamond, Museo/Arial, Faculty/Afacad, Cormorant 600/Roboto). Belum dipakai siapa pun: Cormorant Light, Marcellus sebagai label, body humanis Manrope.
- Keyword dan nada bahasa segmen: pola title '{ciri khas} in {tempat} | {merek}'; kata dominan luxury, 5-star, private pool, award-winning; flagship menghindari 'luxury' dan '5-star' sebagai kata utama.

## Status riset
Research status: observed
