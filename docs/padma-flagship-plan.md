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
Satu garis emas 1px mengalir sepanjang halaman: jadi underline eyebrow, lalu garis cakrawala di Chapters dengan 5 penanda (satu per properti). Hover/fokus satu chapter: latar section bergeser pelan ke tint properti itu (lightness 92-95, 0.6 dtk), jadi flagship "galeri" yang menyalakan "lukisan" tiap properti. Ini juga jembatan visual ke transisi Flagship ke Ubud. Layar pertama: garis emas tergambar (draw) di bawah headline hero, diberi `data-signature`.

### 2.4 Kontras: dua warna di brief gagal WCAG
Dihitung dari hex di brief:
- Gold #B59C71 di atas Cream #F7F3EA = 2,38:1 (gagal). Jadi tombol Reserve emas + teks cream TIDAK boleh. Gold hanya untuk garis, underline, ikon, atau teks di atas Ink (5,69:1).
- Stone #8A8A7A di atas Cream = 3,16:1 (gagal untuk teks 15-16px). Ganti ke ~#626256 (5,58:1 di Cream, 5,05:1 di Bone).
- Reserve: latar Ink #1A2A22, teks Cream (13,56:1), border/hover emas tipis.
- Marcellus eyebrow 11px terlalu kecil: minimal 12px; Cormorant Light hanya untuk >= 28px, di bawah itu pakai Regular/Medium.
- Pilih satu body font: Manrope (lebih netral berpasangan dengan Cormorant).

### 2.5 Arsitektur URL menentukan transisi
Transisi Flagship ke Ubud (fade + blur 0.6 dtk) hanya mulus kalau satu origin. Rekomendasi: `padmahotels.com/ubud` (sub-folder, bukan sub-domain). Bonus SEO: otoritas domain terkumpul. Pakai View Transitions API (lintas-dokumen), Motion sebagai fallback.

### 2.6 Konversi tanpa merusak rasa
- "Reserve" di flagship membuka pemilih chapter (5 pilihan), bukan form generik. Nav: tombol Reserve muncul setelah hero lewat.
- WhatsApp sebagai kanal kedua (pasar Indonesia), ditaruh di footer + dalam pemilih chapter, bukan floating bubble.
- Reels/journal: kartu poster ber-link, bukan iframe Instagram (berat, tracking, merusak ritme).
- Audio: ambience (burung, air) HANYA opt-in lewat tombol "Sound", default mati (browser memblokir autoplay audio, dan kejutan suara melawan "tenang").
- Dua bahasa (ID/EN) dari awal; struktur URL dan teks siap hreflang.

## 3. Urutan halaman (alur satu hari = alur satu rumah)
1. **Arrival**: wordmark PADMA / HOTELS terurai lalu menyatu (1,6 dtk, sekali per sesi, lewati bila reduced-motion/kunjungan ulang). Hero video 4-6 dtk per shot, headline "A place to return to yourself." (blur ke tajam, Cormorant Light), CTA Reserve. Poster still untuk mobile hemat data.
2. **Manifesto**: tiga baris, rata kiri / tengah / kanan (broken grid), Nature / Art / Home. Kata demi kata naik opacity .25 ke 1 mengikuti scroll.
3. **HOME (momen besar)**: kata HOME raksasa dengan foto di dalam huruf, saat scroll foto mengembang jadi full-bleed lalu mengalir ke Chapters. Desktop penuh, mobile versi sederhana (fade + clip-path).
4. **Choose your chapter**: 5 kartu rasio beda (16:9, 4:5, 1:1), tanpa harga/rating. Satu foto, label pil di atas foto (rasa), satu kalimat. Drag dengan momentum, indikator garis tipis. Hover: zoom 1.03 + tint latar.
5. **Pilar: Slow, Grow, Art, Home**: kolase offset dengan label melayang, jurnal + kartu Reels.
6. **Store teaser**: "Bawa pulang Padma." Latar section berganti ke Ink (kontras irama setelah banyak cream), 3 produk berasal-cerita.
7. **Footer**: wordmark PADMA raksasa terpotong di tepi, 5 properti, Reserve, WhatsApp, garis emas.
Irama warna: Cream, Bone, Ink (HOME), Cream (Chapters), Bone (Pilar), Ink (Store), Ink (footer).

## 4. Pembacaan 5 referensi motion
Casa Momo (situs nyata). Balinesia dan Auxalisse adalah konsep Dribbble, jadi inspirasi, bukan bukti kompetitor.
| Ref | Yang diambil | Dipakai di | Yang dibuang |
|---|---|---|---|
| Casa Momo | wordmark urai-menyatu; kata demi kata menyala saat scroll; latar berganti warna tiap section; footer wordmark terpotong; pil label di foto; kursor titik | Arrival, Manifesto, irama warna, Footer, Chapters | objek melayang ramai ("Feel at Home") dan scroll yang terlalu bergaya |
| Balinesia | kata raksasa dengan foto di dalam huruf (ROOM); hero mengecil jadi kolase; teks menyala progresif | HOME, transisi hero | marquee penghargaan (flagship tanpa klaim), foto potongan kasar |
| Auxalisse | blur ke tajam pada headline; wipe antar section dengan blur; kolase offset dengan label | Hero, Pilar | font italic besar di hero (tetap Light tegak), jam-pasir transisi kasar |

Pengecualian sadar atas aturan brief: hero mengecil (clip-path inset + scale 1.0 ke 0.94) saat scroll adalah satu-satunya scale besar, dipakai satu kali. Parallax tetap maks 8%.

## 5. Peta motion ke Motion (motion.dev)
Ease & durasi dari brief: `cubic-bezier(0.22, 1, 0.36, 1)`, reveal 0.9 dtk, naik 24px.
- Reveal umum: `inView` + `animate` (opacity, y).
- Kata demi kata: `scroll()` terhubung ke opacity tiap kata (stagger).
- HOME mask + hero shrink: `scroll()` mengikat `clip-path` / `scale`.
- Chapters carousel: `drag` dengan momentum (`motion/react` bila React, vanilla pointer bila statis).
- Tint latar chapter: `animate` pada CSS variable, 0.6 dtk.
- Transisi halaman: View Transitions API + fallback `animate` (opacity + blur 6px, 0.6 dtk).
- Garis emas: `pathLength` (draw) sekali di hero.
- Wajib: blok `prefers-reduced-motion` (video jadi poster, semua reveal jadi fade pendek), konten terlihat tanpa JS, hanya transform/opacity (blur dibatasi ke transisi halaman).
- Tidak ada scroll-jacking: scroll tetap natural, animasi hanya terhubung ke posisi scroll.
Tambahan daftar larangan: preloader > 1,8 dtk, kursor kustom di layar sentuh, teks mengetik, confetti, glass, gradient emas.

## 6. Pipeline eksekusi (saat disetujui)
1. **Riset (HF12-HF15)**: `observe.py` pada kompetitor sejenis (jaringan hotel multi-properti butik; kandidat dipastikan lewat WebSearch, mis. Aman, Six Senses, COMO, Alila, Katamama, plus 2 jaringan lokal). Casa Momo diamati sebagai referensi motion. Keluhan pengguna dari ulasan.
2. **Konsep**: `RESEARCH.md` + MASTER.md (`design-system/padma-flagship/`), tiap keputusan layout/motion ditulis dengan bukti.
3. **Aset**: foto asli Padma (daftar shot di brief). Sebelum itu: placeholder lisensi lewat `assets.py` hanya untuk komposisi, tidak untuk rilis. Butuh min. 2 gambar nyata (HF14).
4. **Build** satu halaman, audit `scan.py` target 0 Hard-Fail, cek mobile 390 px.
5. **Ubud** menyusul memakai template yang sama dan token hijau.

## 7. Keputusan yang saya butuhkan
1. Setuju moodboard flagship dibenahi (2.1) dan warna Gold/Stone dikoreksi (2.4)?
2. Momen besar: kata **HOME** (cocok dengan "Satu rumah") atau **RETURN** (cocok dengan headline)?
3. Fakta Semarang dan Karawang untuk jangkar indera (2.2).
4. URL: `padmahotels.com/ubud` (rekomendasi) atau sub-domain?
5. Apakah ada foto/video asli Padma sekarang, atau build awal pakai placeholder?
