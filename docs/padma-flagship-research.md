# Padma Flagship: riset kompetitor (hotel bintang 5 dan resor Bali/Lombok)

Tanggal cek: 2026-12-08. Semua situs di bawah `Source level: observed` (observe.py, bukti teks di `research/padma-flagship/<situs>/evidence.json` + `observed.md`; screenshot ada di disk tapi tidak di-commit). Jenis semuanya `langsung`.
Fokus: UI, layout, motion, pasangan font, cara membangun, keyword, struktur konten. Bagian jelek ditandai JANGAN ikuti.

Tidak berhasil dibuka (403/Cloudflare, tidak dihitung sebagai observed): Alila/Hyatt, COMO, The Oberoi Lombok, Four Seasons, Capella Ubud, Marriott (The Sira), GHM (The Legian), Sheraton Senggigi. Properti Padma sendiri tidak dihitung kompetitor.

## Ringkasan per kompetitor

### 1. AYANA Resort Bali (wajib), ayana.com/bali/ayana-resort/
- Struktur: hero foto udara tebing + "RESORT" besar spasi lebar + tagline italic; lalu narasi "Chapter 01/02/03" ("Where the forest greets the sea in embrace", "Balinese traditions hold a sacred place", "Immerse in nature's vibrant bloom"); "Four journeys that will take you to a blue paradise" memperkenalkan 4 properti dalam satu situs (AYANA Resort, Segara, Villas, RIMBA); Rooms; halaman sangat panjang (~11.800 px).
- Layout: nav dua lapis (grup di atas; subnav properti: Hotels, Dining, Spa, Experiences, Weddings, Meetings, Offers, Resort Map), Reserve di kanan. Radius 2 px.
- Font: Helvetica Neue LT Pro untuk body; judul serif ringan huruf besar spasi lebar. Stack: Bootstrap, JSON-LD Hotel; hreflang en/ja/zh/ko/zh-Hant.
- Motion: tidak ada transition CSS terukur dan tidak ada pustaka terdeteksi (gerak kemungkinan lewat JS khusus); header sticky.
- Keyword: title "Cliff-Top Beach Resort in Bali — Rock Bar, Spa & Ocean Pools | AYANA Resort" (pola: ciri khas + tempat + merek).
- Penilaian: IKUTI struktur "bab" + pemilih beberapa properti dalam satu situs (cocok dengan Choose your chapter). ADAPTASI judul spasi lebar (hanya sebagai gaya, bukan karakter terpisah di DOM). JANGAN ikuti huruf judul yang dipecah satu per satu di teks halaman (heading terbaca "A Y A N A" oleh pembaca layar dan mesin pencari).

### 2. Komaneka (Ubud, Keramas), komaneka.com
- Struktur: video hero detail makro (anyaman hammock di pantai), About, Resorts, Kitchens, Spa, ulasan tamu (judul diulang 4x oleh slider).
- Font: Helvetica (judul) + Adobe Garamond Pro (body), judul 36 px. Stack: WordPress + jQuery + Bootstrap; JSON-LD Organization.
- Motion: 32 transition, keyframes bawaan plugin (bounce tombol WhatsApp), reduced-motion ada.
- Penilaian: IKUTI hero detail/tekstur (bukan lanskap generik); ini sejalan dengan arah foto Padma. JANGAN ikuti nav putih di atas video terang (tidak terbaca) dan judul section yang diduplikasi slider.

### 3. Hanging Gardens of Bali, hanginggardensofbali.com
- Struktur: hero foto udara hutan saat senja, header sangat minimal (MENU, ikon telepon/email, logo tengah, RESERVE outline); judul "Beyond the Ordinary", "An Iconic 5-Star Bali Resort Like No Other"; daftar vila.
- Font: Faculty (judul) + Afacad; jQuery + Bootstrap; tidak ada JSON-LD.
- Penilaian: IKUTI pola header: menu kiri, logo tengah, satu tombol Reserve outline kanan. JANGAN ikuti copy superlatif ("Iconic", "Beyond the Ordinary", "Like No Other"), tidak ada pembeda.

### 4. Sudamala Resorts (Bali, Lombok, Flores), sudamalaresorts.com
- Struktur: satu grup, tiga destinasi (Bali, Lombok, Flores) diperkenalkan lewat satu kalimat konsep ("Inspired by Indonesian Odyssey... Culture, Art and Island Charm"); nav "OUR RESORTS" + RESERVE outline.
- Font: Playfair Display + Roboto (rasio 2,2). Stack: WordPress, jQuery, GSAP + ScrollTrigger; 124 transition; reduced-motion ada.
- Penilaian: IKUTI pola grup multi-properti dengan dropdown resor dan kalimat konsep grup. JANGAN ikuti popup promo "Stay 3 Pay 2" yang menutup hero saat dibuka, dan embed YouTube yang gagal tampil ("Video tidak tersedia") sebagai hero.

### 5. Qunci Villas (Lombok), quncivillas.com
- Struktur: video laut layar penuh dengan logotype di tengah, header krem tipis (logo tengah, nav kecil kapital, bahasa, tombol Book Now emas); lalu "Recognized by Independent Travel Experts", Rooms, Villas, Dining, paket.
- Font: Abhaya Libre (judul) + Montserrat. Stack: Next.js; JSON-LD paling kaya (Review, Accommodation, Rating, Service, Offer).
- Penilaian: IKUTI logotype di atas video + header krem yang tenang, dan data terstruktur yang lengkap. ADAPTASI tombol emas (kontras harus dicek; di Padma tombol Ink dengan garis emas).

### 6. Tugu Hotels, tuguhotels.com/lombok/
- Struktur: video lobi penuh ornamen antik, lalu pernyataan konsep berukuran kecil di tengah ("The Art, Soul and Romance of Indonesia"); 37 section (halaman sangat panjang).
- Font: Cormorant Garamond (600) + Roboto. Stack: WordPress + Elementor + Swiper.
- Penilaian: IKUTI satu pernyataan konsep serif, tengah, ukuran kecil, tepat di bawah hero (cocok untuk Manifesto dan pilar Art). JANGAN ikuti panjang halaman dan kerapatan ornamen; teks body abu pucat yang terlalu kecil.

### 7. The Trans Luxury Hotel Bandung (bintang 5), thetranshotel.com
- Struktur: video udara kolam, tagline serif italic di kiri bawah ("Where Contemporary Luxury Meets Legacy"), bar pemesanan melayang di hero (tanggal, kamar, tamu, tombol BOOK NOW hitam), lalu "Five-Star Signatures", "Integrated Experiences", "Culinary Excellence".
- Font: Spectral + Montserrat. Stack: WordPress, JSON-LD Hotel + Organization; 176 transition, keyframes `ctaShimmer`, `slideOut`, `fadeIn`, `progressReveal`; reduced-motion ada.
- Penilaian: IKUTI tagline serif italic ditaruh di tepi bawah foto (foto tetap bernapas). JANGAN ikuti bar pemesanan di hero untuk flagship (konflik dengan satu CTA Reserve, cocok hanya untuk halaman properti), dan `ctaShimmer` (kilau mengkilap, melanggar aturan anti-emas-mengkilap).

### 8. Hotel Tentrem (Semarang, Yogyakarta), tentremhotel.com
- Struktur: banner cookie menutup hero; slider hero pucat ("LUXURY RETREAT / WELCOME TO HOTEL TENTREM"), Tentrem Rewards, Serviced Apartments, hotel lain di grup (Chanti Semarang, Tentrem Yogyakarta).
- Font: Museo + Arial (bawaan). Stack: WordPress + Elementor (+ jejak Squarespace), jQuery, animasi FontAwesome (fa-beat, fa-bounce).
- Penilaian: IKUTI hanya struktur grup dengan beberapa hotel berdampingan. JANGAN ikuti hero slider pucat dengan copy generik, pasangan font Museo + Arial, dan ikon beranimasi FontAwesome.

### 9. Gumaya Tower Hotel (Semarang), gumayatowerhotel.com
- Struktur: nav memuat alamat, email, dan dua nomor telepon sebelum menu; CTA BOOK A ROOM / BOOK NOW / VIRTUAL TOUR bertumpuk; slider Swiper.
- Font: Libre Baskerville + font sistem. 59 transition, reduced-motion ada.
- Penilaian: JANGAN ikuti hampir semuanya (kontak sebagai nav, tiga CTA bersaing, slider). Contoh pola hotel bisnis yang justru dihindari flagship.

## Rangkuman

### Diikuti atau diadaptasi
- Narasi "bab" untuk memperkenalkan beberapa properti dalam satu situs (AYANA, Sudamala, Tentrem): memperkuat Choose your chapter.
- Header minimal: menu kiri, logo tengah, satu Reserve (Hanging Gardens, Qunci, Sudamala).
- Hero video/foto tanpa teks tebal; satu kalimat serif kecil di tepi bawah atau di bawah hero (Trans, Tugu).
- Hero detail makro/tekstur, bukan lanskap generik (Komaneka).
- JSON-LD lengkap per hotel dan hreflang (Qunci, AYANA).

### JANGAN diikuti (dengan alasan)
- Popup promo atau banner cookie yang menutup hero saat halaman dibuka (Sudamala, Tentrem).
- Nav putih di atas video terang, tidak terbaca (Komaneka).
- Heading dipecah per huruf di DOM (AYANA).
- Copy superlatif tanpa pembeda: "Iconic", "Beyond the Ordinary", "Luxury Retreat" (Hanging Gardens, Tentrem).
- Kilau emas pada tombol (`ctaShimmer`, Trans).
- Bar pemesanan di hero flagship, tiga CTA bersaing, kontak sebagai nav (Trans, Gumaya).
- Hero slider pucat; pasangan font bawaan Museo + Arial; ikon FontAwesome beranimasi (Tentrem).
- Embed pihak ketiga yang bisa gagal sebagai hero (YouTube di Sudamala).
- Tombol WhatsApp melayang yang menutup konten (Komaneka, Hanging Gardens). WhatsApp tetap hadir sebagai tautan di footer dan pemilih chapter.
- Halaman sangat panjang dengan puluhan section (Tugu 37 section, AYANA ~11.800 px) tanpa ritme jelas.

### Peta pasangan font
| Situs | Judul | Body |
|---|---|---|
| AYANA | serif ringan, spasi lebar | Helvetica Neue LT Pro |
| Sudamala | Playfair Display | Roboto |
| Tugu | Cormorant Garamond (600) | Roboto |
| Trans | Spectral | Montserrat |
| Qunci | Abhaya Libre | Montserrat |
| Komaneka | Helvetica | Adobe Garamond Pro |
| Tentrem | Museo | Arial |
| Gumaya | Libre Baskerville | sistem |
| Hanging Gardens | Faculty | Afacad |
Pola segmen: serif editorial + grotesk netral. Belum dipakai siapa pun: Cormorant Light (tipis), Marcellus sebagai label, dan body humanis lembut (Manrope/Plus Jakarta Sans). Padma sudah memilih ketiganya, jadi pasangan ini terbaca berbeda dari segmen. Tugu memakai Cormorant di bobot 600; Padma di Light, sehingga kesannya tetap berbeda.

### Keyword dan nada bahasa
- Pola title: "{ciri khas} in {tempat} | {merek}" (AYANA, Qunci, Komaneka, Hanging Gardens). Kata yang sering muncul: luxury, 5-star, private pool, award-winning, serene.
- Label navigasi seragam: Hotels/Rooms, Dining, Spa, Experiences, Weddings, Meetings, Offers, Gallery. Untuk flagship cukup label rasa (bab) + Journal + Store + Reserve, tanpa Meetings/Offers.
- Usulan title flagship: "Padma Hotels | Resorts and Hotels in Bali, Bandung, Semarang and Karawang". Hindari "luxury" dan "5-star" sebagai kata utama (semua pesaing memakainya, tidak membedakan).

## Keputusan untuk MASTER.md (draf, tiap baris ber-bukti)
- Keputusan layout: header minimal (menu, logo tengah, Reserve outline) <- bukti: Hanging Gardens, Qunci (research/padma-flagship/www-hanginggardensofbali-com, www-quncivillas-com).
- Keputusan konten: Choose your chapter dibuka dengan satu kalimat konsep grup, bukan daftar fasilitas <- bukti: Sudamala (www-sudamalaresorts-com), AYANA "Four journeys" (www-ayana-com-bali-ayana-resort).
- Keputusan layout: tagline serif kecil di tepi bawah hero, foto tidak ditimpa teks besar <- bukti: The Trans (www-thetranshotel-com).
- Keputusan motion: tanpa kilau/shimmer emas dan tanpa popup di atas hero <- bukti: Trans `ctaShimmer`, Sudamala popup.
- Keputusan konten: tanpa copy superlatif; headline memakai rasa dan indera <- bukti: Hanging Gardens, Tentrem sebagai contoh yang dihindari.

## Catatan batas
- Hanya 9 situs teramati; resor pantai Bali untuk Legian (mis. The Legian, Sofitel) dan hotel kota bintang 5 Bandung lain belum bisa dibuka (diblokir). Bila perlu, pengguna dapat mengirim screenshot (tingkat user-provided).
- Observasi satu halaman beranda per situs; perilaku di dalam halaman properti belum diukur.
- Rating/harga kompetitor tidak dikutip.
