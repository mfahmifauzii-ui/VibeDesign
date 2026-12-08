# Padma Hotels, Flagship (padmahotels.com): rencana konsep

Status: perencanaan, belum ada HTML. Dasar: brief + 2 moodboard + 5 video referensi motion.
Flagship = galeri (netral, tenang). Ubud = lukisan (jungle green). Properti lain: Legian, Bandung, Semarang, Karawang.

## 1. Yang sudah kuat (dikunci)
- Konsep: "Satu rumah, lima rasa. Tempat lo balik jadi diri sendiri."
- Flagship netral, hijau pekat hanya untuk Ubud. Cream 60 / Ink 30 / Gold-aksen 10.
- Tanpa harga, rating, "from IDR" di flagship. Satu CTA: Reserve.
- 3 font, satu gaya tombol (radius 2px), motion pelan, anti carousel hotel, anti glass, anti gradient emas.

## 2. Penguatan (usulan, perlu keputusan Anda)

### 2.1 Moodboard Flagship melanggar aturan sendiri
Moodboard "Padma Hotels Flagship" memakai Deep Forest Green #1F3328 + foto lembah berkabut. Itu warna dan imaji Ubud. Kalau ini jadi acuan, flagship langsung berasa Ubud dan Legian/Bandung/Semarang/Karawang tidak punya ruang.
- Swatch flagship diganti: Ink Green #1A2A22 (hanya teks & section gelap), Cream, Bone, Gold tipis.
- Imaji hero jangan identik Ubud: pakai cahaya pagi lewat daun/tirai/linen/air yang tidak bisa dikenali sebagai satu lokasi. Foto lokasi spesifik baru muncul di bagian Chapters.

### 2.2 Lima "rasa" terlalu mirip
Slow, Healing, Calm, Oasis dibaca pengunjung sebagai sinonim. Tiap chapter butuh jangkar indera + momen, bukan sekadar kata sifat. Draf (konfirmasi dengan fakta properti):
| Properti | Rasa | Jangkar indera | Untuk momen |
|---|---|---|---|
| Legian | Playful | garam, sore, musik | kabur rame-rame |
| Ubud | Slow | kabut, air hangat, tanah | melambat, ritual |
| Bandung | Healing | udara dingin, uap, hijau teh/pinus | pulih setelah capek |
| Semarang | Calm | (isi: karakter kota/bangunan) | berhenti sejenak |
| Karawang | Oasis | (isi: kantong hijau di tengah rutinitas) | akhir pekan dekat |
Aturan: satu kata rasa, satu jangkar indera, satu kalimat. Dua baris terakhir butuh fakta dari Anda, jangan dikarang.

### 2.3 Signature Visual (wajib, HF11): "Garis Emas yang menjadi Cakrawala"
Satu garis emas 1px mengalir sepanjang halaman: underline eyebrow, lalu garis cakrawala di Chapters dengan 5 penanda (satu per properti). Layar pertama: garis tergambar (draw) di bawah headline hero, diberi `data-signature`. Ini ide desain saya, bukan dari video; gerakannya mengikuti teknik yang teramati di bagian 4.

### 2.4 Kontras: dua warna di brief gagal WCAG
Dihitung dari hex di brief:
- Gold #B59C71 di atas Cream #F7F3EA = 2,38:1 (gagal). Jadi tombol Reserve emas + teks cream TIDAK boleh. Gold hanya untuk garis, underline, ikon, atau teks di atas Ink (5,69:1).
- Stone #8A8A7A di atas Cream = 3,16:1 (gagal untuk teks 15-16px). Ganti ke ~#626256 (5,58:1 di Cream, 5,05:1 di Bone).
- Reserve: latar Ink #1A2A22, teks Cream (13,56:1), border/hover emas tipis.
- Marcellus eyebrow 11px terlalu kecil: minimal 12px; Cormorant Light hanya untuk >= 28px, di bawah itu pakai Regular/Medium.
- Pilih satu body font: Manrope (lebih netral berpasangan dengan Cormorant).

### 2.5 Arsitektur URL
Rekomendasi `padmahotels.com/ubud` (sub-folder, bukan sub-domain): otoritas SEO domain terkumpul. Transisi antarhalaman tidak ada di 5 video, jadi tidak direncanakan.

### 2.6 Konversi tanpa merusak rasa
- "Reserve" di flagship membuka pemilih chapter (5 pilihan), bukan form generik. Nav: tombol Reserve muncul setelah hero lewat.
- WhatsApp sebagai kanal kedua (pasar Indonesia), ditaruh di footer + dalam pemilih chapter, bukan floating bubble.
- Reels/journal: kartu poster ber-link, bukan iframe Instagram (berat, tracking, merusak ritme).
- Audio: ambience (burung, air) HANYA opt-in lewat tombol "Sound", default mati (browser memblokir autoplay audio, dan kejutan suara melawan "tenang").
- Dua bahasa (ID/EN) dari awal; struktur URL dan teks siap hreflang.

## 3. Urutan halaman (alur satu hari = alur satu rumah)
Isi tiap section dari brief Anda; gerakannya di bagian 4.
1. **Arrival**: wordmark PADMA HOTELS, lalu hero video (beberapa shot bergantian), headline "A place to return to yourself.", CTA Reserve.
2. **Manifesto**: Nature, Art, Home dalam tiga baris pendek.
3. **HOME**: satu kata raksasa sebagai momen besar, jembatan ke Chapters.
4. **Choose your chapter**: 5 kartu (Legian Playful, Ubud Slow, Bandung Healing, Semarang Calm, Karawang Oasis), tanpa harga/rating.
5. **Pilar: Slow, Grow, Art, Home**: kolase foto + jurnal + kartu Reels.
6. **Store teaser**: "Bawa pulang Padma."
7. **Footer**: wordmark raksasa, 5 properti, Reserve, WhatsApp.
Irama warna latar (teramati di Casa Momo dan Balinesia): gelap, krem, warna hangat, gelap tiap kali section berganti. Untuk Padma: Cream, Bone, Ink, Cream, Bone, Ink, Ink.

## 4. Motion: hanya dari 5 video
Penjelasan motion di teks brief tidak dipakai (durasi, jarak, easing, parallax, hover, carousel, transisi halaman, daftar larangan). Sumber tunggal: 5 video. Durasi di bawah adalah perkiraan dari pencuplikan frame (1-4 fps), bukan ukuran presisi; angka final disetel saat build dengan memutar ulang video.

Catatan: 3 video Casa Momo direkam di HP (titik abu-abu yang terlihat adalah indikator sentuhan perekam layar, bukan kursor kustom). Balinesia dan Auxalisse dirender desktop. Berarti build mobile-first, desktop menyusul.

### 4.1 Yang teramati
**Casa Momo (situs nyata, mobile)**
- *Arrival (~5 dtk)*: "CASA MOMO" satu baris di layar gelap, bertahan ~1,5 dtk; terurai diagonal (CASA ke kiri-atas, MOMO ke kanan-bawah, ~1,5 dtk); video muncul di dalam kapsul (sudut bulat penuh) yang melebar jadi layar penuh (~1 dtk); lalu teks + tombol Book Now dan Menu memudar masuk.
- *Hero*: beberapa klip video berganti dengan crossfade; saat scroll, teks hero memudar dan video bergeser naik.
- *Manifesto*: 6 baris rata kanan dengan indentasi bertingkat (baris pertama kiri, sisanya makin masuk). Kata demi kata menyala dari redup ke terang mengikuti scroll; kata yang sudah dilewati terang, sisanya redup.
- *Foto*: masuk dengan sisi atas melengkung (lengkung) lalu melebar jadi persegi saat scroll; pil label ("Boutique N°3", "Living Room") di pojok bawah foto; wordmark mengecil jadi header kecil "CASA MOMO" di kiri atas.
- *Feel at Home*: teks tengah, objek (kursi, bantal, lampu, radio, vas) melayang naik dengan kecepatan berbeda (berlapis), garis tipis gambar pintu lengkung di latar.
- *Pergantian warna latar*: gelap ke krem ke terakota, mengikuti scroll.
- *My Philosophy*: kartu bertumpuk menempel (sticky), tiap kartu warna sendiri (gelap, terakota, krem) menimpa kartu sebelumnya; nomor 1/2/3 di pojok kartu.
- *Reviews*: judul bergeser horizontal (marquee), kartu ulasan, angka statistik.
- *Footer*: latar terakota, wordmark "CASA MOMO" raksasa terpotong dan bergeser horizontal tanpa henti.

**Balinesia (konsep Dribbble, desktop)**
- *Hero*: wordmark raksasa putih di atas foto muncul dengan huruf terbit dari bawah (masked), lalu menghilang; kartu navigasi (Experience, Rooms, About) bergeser naik dari bawah menutup sebagian hero.
- *Penghargaan*: section putih, teks dan logo, baris teks bergeser horizontal.
- *ROOM*: layar hitam, kata raksasa terpotong tepi layar dengan foto hutan terlihat di dalam huruf (O); kata membesar sampai foto memenuhi layar, lalu "BED ROOM" bertulis di atas foto kamar, huruf transparan lalu solid; tab merah kecil di bawah.
- *Paragraf*: teks menyala kata demi kata (redup ke gelap) di latar krem, deretan foto kecil di bawahnya.
- *Back to the nature*: kolase foto tidak seragam membangun diri dari bawah ke atas; *More of Balinesia*: foto penuh + 2 kartu vertikal bertumpuk di kanan.
- *Footer*: wordmark merah raksasa bergeser horizontal.

**Auxalisse (konsep Dribbble, desktop)**
- Hero foto penuh, judul italic Cormorant; saat scroll, teks hero ngeblur, section krem naik dari bawah menutup hero dengan tepi lurus.
- Judul dan paragraf section krem dari buram ke tajam (~1 dtk); foto buram ke tajam bersamaan; foto tersusun offset, label pil krem-tan menimpa tepi foto, satu label vertikal di samping foto.
- Scroll balik: semuanya ngeblur lagi dan hero kembali.

### 4.2 Pemetaan ke Padma Flagship
| Teknik teramati | Sumber | Dipakai di | Teknik Motion |
|---|---|---|---|
| Wordmark terurai diagonal lalu video dalam kapsul melebar jadi penuh | Casa Momo | Arrival | `animate` urutan + `clip-path`/radius |
| Beberapa klip hero crossfade | Casa Momo | Hero (shot cahaya pagi, tidak spesifik lokasi) | `animate` opacity |
| Kata demi kata menyala mengikuti scroll, baris berindentasi bertingkat | Casa Momo, Balinesia | Manifesto (3 baris: Nature, Art, Home) | `scroll()` + `stagger` per kata |
| Kata raksasa terpotong, foto di dalam huruf, membesar jadi penuh | Balinesia | HOME | `scroll()` ikat scale + mask |
| Foto masuk berbentuk lengkung lalu melebar | Casa Momo | Foto di Pilar | `scroll()` ikat `clip-path` |
| Kartu menempel bertumpuk dengan warna sendiri | Casa Momo | **Chapters**: 5 kartu, tiap properti punya tint sendiri | CSS `sticky` + `scroll()` |
| Pil label di foto | Casa Momo, Auxalisse | Rasa di tiap kartu chapter | statis |
| Teks + foto buram ke tajam | Auxalisse | Headline hero, judul tiap section, foto kolase | `animate` filter blur + opacity |
| Kolase offset yang membangun diri dari bawah | Balinesia, Auxalisse | Pilar | `inView` + `stagger` |
| Pergantian warna latar saat scroll | Casa Momo, Balinesia | Irama Cream, Bone, Ink | `scroll()` atau `inView` ikat warna |
| Judul bergeser horizontal / wordmark footer bergeser | Casa Momo, Balinesia | Footer wordmark PADMA | `animate` x berulang |
| Objek melayang berlapis | Casa Momo | tidak dipakai (terlalu ramai untuk tenang) | - |
| Nomor 1/2/3 di kartu | Casa Momo | 1-5 di kartu chapter | statis |

### 4.3 Catatan teknis
- Blur dan `clip-path` bukan transform/opacity; aturan skill `dk-motion-charts-icons` melarangnya. Usulan: tulis pengecualian eksplisit di MASTER.md bagian 9 (blur hanya untuk teks/foto yang sedang masuk, `clip-path` hanya kapsul/lengkung), uji di HP kelas menengah, fallback opacity bila patah-patah.
- Wajib: `prefers-reduced-motion` (arrival dilewati, video jadi poster, reveal jadi fade), konten terbaca tanpa JS, min 3 `transition` CSS untuk hover/fokus (HF9).
- Easing, durasi presisi, dan jarak: belum ditetapkan; disetel saat build dengan memutar video berdampingan, lalu dicatat di MASTER.md.

## 5. Pipeline eksekusi (saat disetujui)
1. **Riset (HF12-HF15)**: `observe.py` pada kompetitor sejenis (jaringan hotel multi-properti butik; kandidat dipastikan lewat WebSearch, mis. Aman, Six Senses, COMO, Alila, Katamama, plus 2 jaringan lokal). Casa Momo diamati sebagai referensi motion. Keluhan pengguna dari ulasan.
2. **Konsep**: `RESEARCH.md` + MASTER.md (`design-system/padma-flagship/`), tiap keputusan layout/motion ditulis dengan bukti.
3. **Aset**: foto asli Padma (daftar shot di brief). Placeholder berlisensi lewat `assets.py` hanya untuk komposisi, bukan rilis. Min. 2 gambar nyata (HF14).
4. **Build** mobile-first satu halaman, audit `scan.py` target 0 Hard-Fail.
5. **Ubud** menyusul dengan template sama dan token hijau.

## 6. Keputusan yang saya butuhkan
1. Setuju moodboard dibenahi (2.1) dan warna Gold/Stone dikoreksi (2.4)?
2. Momen besar: kata **HOME** atau **RETURN**?
3. Fakta Semarang dan Karawang untuk jangkar indera (2.2).
4. URL `padmahotels.com/ubud` atau sub-domain?
5. Foto/video asli Padma sudah ada, atau build awal pakai placeholder?
6. Boleh pengecualian blur/`clip-path` di aturan motion skill (4.3)?
