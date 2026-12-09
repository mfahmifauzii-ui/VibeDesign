# Benchmark skill desain: dk-* vs skill UI/UX lain (2026-12-09)

Pertanyaan: seberapa dekat tiap skill dengan kemampuan menghasilkan situs kelas Awwwards (acuan: Casa Momo, White Desert)?

## Cara menilai

Bobot mengikuti apa yang membedakan situs Awwwards dari halaman yang sekadar rapi. Juri Awwwards sendiri menilai Design 40%, Usability 30%, Creativity 20%, Content 10%; bobot di bawah memecahnya ke kemampuan yang bisa diberikan oleh sebuah skill.

| # | Kriteria | Bobot |
|---|---|---|
| K1 | Art direction & anti-slop (tidak terlihat template) | 15 |
| K2 | Motion & koreografi scroll (scrub, sticky stage, transisi halaman, kinetic type) | 20 |
| K3 | Tipografi sebagai gambar (display, skala dramatis, lisensi font) | 10 |
| K4 | Pipeline aset (foto/video art-directed, cut-out, ilustrasi) | 15 |
| K5 | Variasi komposisi / layout | 10 |
| K6 | Riset berbasis referensi nyata (diamati, bukan diingat) | 10 |
| K7 | Gerbang verifikasi (a11y, fungsi, screenshot, skor) | 10 |
| K8 | Kedalaman data/pengetahuan | 5 |
| K9 | Ergonomi (biaya token, kecepatan, mudah dipakai) | 5 |

Sumber nilai: dk-*, ui-ux-pro-max (uupm), ui-craft, dan frontend-design (resmi Anthropic) dibaca langsung dari file terpasang. Impeccable dan Taste Skill dinilai dari deskripsi publik, **tidak dipasang dan tidak diuji**. Uji hasil nyata hanya ada untuk dk-* vs uupm (ab-test/barbershop/HASIL.md) dan Padma flagship.

## Skor (0-10 per kriteria, total 0-100)

| Skill | K1 | K2 | K3 | K4 | K5 | K6 | K7 | K8 | K9 | **Total** |
|---|---|---|---|---|---|---|---|---|---|---|
| **dk-* (VibeDesign)** | 7 | 5 | 6 | 6 | 6 | 9 | 9 | 9 | 4 | **66** |
| ui-craft | 8 | 6 | 7 | 3 | 7 | 4 | 8 | 6 | 8 | **61,5** |
| Impeccable (pbakaus)* | 8 | 5 | 7 | 3 | 7 | 3 | 7 | 5 | 8 | **57** |
| Taste Skill (Leonxlnx)* | 8 | 7 | 7 | 3 | 8 | 2 | 4 | 3 | 8 | **57** |
| frontend-design (Anthropic) | 7 | 4 | 7 | 2 | 6 | 2 | 3 | 1 | 9 | **44,5** |
| ui-ux-pro-max | 4 | 4 | 5 | 2 | 4 | 2 | 4 | 9 | 7 | **40** |

\* dari deskripsi publik. Spesialis motion (greensock/gsap-skills resmi, cinematic-scroll-skill, scroll-experience) tidak diberi total karena hanya menutup K2; nilainya di K2 kira-kira 8-9.

**Tidak ada skill yang mencapai kelas Awwwards (perkiraan butuh >= 85).** Semua skill di daftar ini dibuat untuk "halaman yang benar dan tidak generik", bukan "halaman yang sinematik".

## Kenapa dk-* menang, dan kenapa belum cukup

Unggul:
- **Riset teramati** (observe.py, evidence, HF12-HF15, benchmark 63 industri) tidak dimiliki skill lain. Ini fondasi yang tepat: situs Awwwards hampir selalu lahir dari referensi kuat.
- **Gerbang** paling ketat (scan.py HF1-HF15, shotcheck, tastecheck, diversity).
- **Aset nyata wajib** (HF14) + generator gambar gratis; skill lain cuma melarang ilustrasi jelek.

Lemah (dan ini yang memisahkan dari Casa Momo / White Desert):
1. **Plafon motion terlalu rendah dan bertentangan dengan riset sendiri.** dk-motion-charts-icons: tier Complex hanya untuk gaming/acara/agensi, durasi 300-500ms, "bukan GSAP". Padahal riset White Desert (research/white-desert/motion-notes.md) mencatat reveal 1,4s dengan jarak 20rem, 180 tween GSAP `scrub`, dan transisi halaman View Transitions. Hospitality/travel mewah justru jatuh di tier Subtle/Standard.
2. **Resep di level section, bukan adegan.** recipes.csv (H1-H12, S1-S19) mengatur susunan layout. Casa Momo menang di koreografi: satu stage sticky 4000px, 8 objek cut-out terbang dari kedalaman, headline per-huruf masuk dari mask (research/casamomo/feel-at-home-anatomy.md). Tidak ada satuan data untuk "adegan scroll".
3. **Aset: jumlah, bukan art direction.** HF14 meminta >= 2 gambar. Situs Awwwards dipimpin gambar: video hero, cut-out transparan, perlakuan konsisten (grain, duotone, crop). flux-1-schnell 1-4 step cukup untuk draf, belum untuk hero.
4. **Gerbang mengukur lantai, bukan langit-langit.** HF9 lulus dengan 3 transition + 1 reveal. Tidak ada ukuran "seberapa dekat dengan referensi".
5. **Rujukan lintas industri tidak dihargai.** White Desert dicatat "bukan kompetitor, tidak dihitung HF15". Padahal untuk target Awwwards, referensi rasa lintas industri adalah input utama.
6. **Ergonomi berat.** 10 panggilan skill wajib + MASTER.md + RESEARCH.md + industry.json sebelum satu piksel. Bagus untuk konsistensi, mahal untuk iterasi visual yang butuh banyak putaran.
7. **Tipografi terkunci di Google Fonts.** Situs Awwwards hampir selalu memakai display dari foundry (White Desert: Cardinal Classic). Belum ada jalur Fontshare / foundry gratis / variable font.

## Yang bisa dipinjam dari skill lain

| Dari | Ambil | Ke |
|---|---|---|
| ui-craft | Knob eksplisit MOTION_INTENSITY dan DESIGN_VARIANCE (8+ = scroll-linked, page transition, kinetic) | MASTER.md + search.py |
| ui-craft | `score_ui` / acceptance bar angka 0-100 | dk-audit |
| frontend-design | "Spend your boldness in one place", self-test "brief lain di kategori sama menghasilkan rencana sama?" | dk-core langkah 4 |
| Taste Skill | Dial motion yang mengizinkan GSAP/scroll choreography bila dinaikkan | dk-motion |
| greensock/gsap-skills | Referensi API GSAP resmi (sekarang gratis, termasuk SplitText, DrawSVG, ScrollSmoother) daripada menulis dari ingatan | dk-motion, dipasang sebagai skill rujukan |

## Rencana perbaikan (urut dampak)

1. **Tier motion baru "Sinematik"** untuk hospitality premium, travel mewah, fesyen, portofolio, agensi, produk peluncuran. Mengizinkan GSAP + ScrollTrigger + SplitText, Lenis, View Transitions, reveal 0,8-1,4s, scrub. Nilai awal diambil dari motion-notes White Desert dan anatomi Casa Momo, tiap baris dengan sumber. Reduced-motion tetap wajib (White Desert sendiri gagal di sini).
2. **`scenes.csv`: katalog adegan scroll teramati.** Kolom: id, nama, sumber URL + evidence, tinggi scroll, lapisan, timeline (0-100%), kode acuan, versi mobile, reduced-motion. Isi pertama: sticky stage cut-out (Casa Momo), parallax hero film + overlay (WD), tirai clip-path antarhalaman (WD), headline per-huruf mask (Casa Momo). `observe.py` diperluas untuk mengekstrak adegan (sticky + rentang scroll + transform per progress) dari situs referensi.
3. **Jalur `flagship`** di samping penuh/menengah: riset referensi rasa (lintas industri dihitung, `Jenis: referensi`), wajib >= 1 adegan dari scenes.csv sebagai Signature Visual, >= 3 adegan total.
4. **Gerbang langit-langit (HF16, jalur flagship):** jalankan `observe.py` ke halaman hasil sendiri, bandingkan sidik motion dengan referensi (jumlah elemen scroll-linked, durasi reveal, jumlah sticky stage, transisi halaman). Tambah anggaran performa (LCP < 2,5s, CLS < 0,1, INP) karena adegan berat mudah merusaknya.
5. **Pipeline aset art-directed:** cut-out (hapus latar lokal, gratis), loop video hero terkompres (WebM/MP4 < 3MB + poster), perlakuan seragam (grain, duotone, crop) per proyek, prompt gaya terkunci per proyek. Ganti HF14 untuk flagship: "gambar memimpin di >= 50% layar pertama tiap section utama".
6. **Rubrik Awwwards di dk-audit/critique.md:** Design 40 / Usability 30 / Creativity 20 / Content 10, dinilai dari screenshot + rekaman scroll (video/GIF), bukan screenshot statis saja. Motion tidak bisa dinilai dari PNG.
7. **Jalur font display di luar Google Fonts:** Fontshare, foundry gratis berlisensi komersial, variable font; catat lisensi di CREDITS.md.
8. **Ringankan alur untuk iterasi visual:** setelah MASTER.md terkunci, putaran revisi cukup memuat dk-motion + dk-audit, tidak 10 skill.

Perkiraan dampak bila 1-6 selesai: K2 5 -> 8, K4 6 -> 8, K5 6 -> 8, K1 7 -> 8, total sekitar 66 -> 80. Sisanya (85+) bergantung pada kualitas foto/video sumber, yang tidak bisa dijamin skill.

## Sumber luar
- https://github.com/pbakaus/impeccable (via skills.sh / tessl)
- https://claudemarketplaces.com/skills/leonxlnx/taste-skill/design-taste-frontend-v1
- https://cdn.jsdelivr.net/gh/greensock/gsap-skills@main/README.md
- https://mustbesimo.github.io/cinematic-scroll-skill/
- https://github.com/h3nryprod01/design-taste (gabungan emilkowalski + impeccable + taste)

## Status (2026-12-09)
- #1 Tier Sinematik: **selesai**. 9 preset bersumber di motion.csv, tier `cinematic` di motion-sets.csv (per slug: hotel mewah, villa, wedding, fesyen, agensi kreatif/branding, museum), `search.py --motion-tier cinematic`.
- #2 scenes.csv: **selesai**. 5 adegan teramati (Casa Momo, White Desert), `--domain scene`, dicetak di MASTER.md bagian 9 untuk tier cinematic. `observe.py` mencatat adegan sticky (tinggi, gambar, jumlah elemen scrub), View Transitions, dan teks per huruf. Uji Casa Momo: 1 stage 5vh, 8 gambar, 13 elemen scrub.
- #3 Jalur flagship: **selesai**. `--jalur flagship` (search.py, server, Settings, /jalur); HF12 menuntut >= 1 kompetitor + >= 2 `### Referensi N:` teramati dengan baris Adegan.
- #4 HF16: **selesai**. `data-scene` + gerak terikat scroll, gambar pertama tidak lazy, video ber-poster, gambar <= 600 KB, video <= 6 MB. Belum: ukur LCP/CLS di browser (Lighthouse tidak dipakai).
- #5 Aset: **selesai**. `assets.py cutout` (latar polos -> transparan), `treat` (perlakuan seragam + anggaran), `video` (MP4/WebM/poster).
- #6 Rubrik Awwwards: **selesai**. critique.md + `observe.py --video` membuat `scroll-sheet.png` (16 frame) untuk menilai motion.
- #7 Font display: **selesai**. 15 font Fontshare (lisensi ITF FFL) di `display-fonts.csv`, `--domain display`, Serif-policy tetap berlaku.
- #8 Revisi ringan: **selesai**. Prompt revisi tidak mengulang skill trace/riset; revisi flagship menilai ulang rubrik.
- Belum diuji: satu build flagship utuh oleh brain dari brief sampai rubrik. Itu ukuran sebenarnya apakah skor naik.

## Skor ulang setelah #1-#8 (2026-12-09)

Kriteria dan bobot sama. Nilai skill lain tidak berubah. Nilai dk-* dinaikkan hanya sejauh fiturnya ada dan teruji unit; hasil halaman belum diuji (belum ada build flagship oleh brain).

| Kriteria (bobot) | Sebelum | Sesudah | Alasan |
|---|---|---|---|
| K1 Art direction (15) | 7 | 7,5 | Perlakuan foto seragam, font display non-Google, rubrik Awwwards. Inti anti-slop tidak berubah. |
| K2 Motion & scroll (20) | 5 | 7,5 | Tier cinematic, GSAP/ScrollTrigger diizinkan, 5 adegan teramati, adegan diukur di halaman sendiri. Katalog baru 5 adegan dari 2 situs. |
| K3 Tipografi (10) | 6 | 7 | 15 font Fontshare berlisensi jelas; headline per huruf. Belum ada aturan kinetic type yang lebih luas. |
| K4 Aset (15) | 6 | 7 | cutout, treat, video, anggaran media. Mutu sumber masih flux-schnell; cutout hanya latar polos (tanpa rembg). |
| K5 Komposisi (10) | 6 | 6,5 | Adegan menambah lapisan di atas section. recipes.csv (H/S) belum diturunkan dari situs teramati. |
| K6 Riset (10) | 9 | 9,5 | Referensi rasa lintas industri dihitung; adegan scroll diukur, bukan diingat. |
| K7 Gerbang (10) | 9 | 9,5 | HF16, rubrik Awwwards, scroll-sheet. LCP/CLS belum diukur di browser. |
| K8 Data (5) | 9 | 9 | - |
| K9 Ergonomi (5) | 4 | 4,5 | Revisi ringan; jalur flagship justru menambah langkah build pertama. |
| **Total** | **66** | **76** | |

| Skill | Total |
|---|---|
| **dk-* (VibeDesign)** | **76** (dari 66) |
| ui-craft | 61,5 |
| Impeccable* / Taste Skill* | 57 |
| frontend-design (Anthropic) | 44,5 |
| ui-ux-pro-max | 40 |

Perkiraan awal 80; selisih 4 poin karena: katalog adegan masih kecil, resep komposisi belum dari amatan, cutout tanpa rembg, performa belum diukur di browser.

Menuju 85 (kelas Awwwards):
1. Build flagship uji oleh brain + skor rubrik nyata. Tanpa ini semua nilai di atas adalah kemampuan, bukan hasil.
2. scenes.csv >= 15 adegan dari >= 6 situs Awwwards teramati (observe.py --video), tiap adegan dengan evidence.
3. Resep komposisi (recipes.csv) diturunkan dari situs teramati, bukan rotasi seed.
4. Ukur LCP/CLS/INP di browser untuk jalur flagship (shotcheck atau Lighthouse).
5. Cutout untuk latar ramai (rembg opsional) dan sumber gambar hero yang lebih baik dari flux-schnell 4 step.

## Build flagship uji #1 (2026-12-09, Sonnet 5.5 medium, jalur flagship)

Brief: Rumah Tiga Jalak (fiktif), villa butik 6 suite di Sidemen; referensi rasa Casa Momo + White Desert. Hasil: `workspace/uji-flagship-sidemen-cejt/landing.html`, satu putaran brain, lolos tanpa putaran perbaikan server.

Yang terbukti jalan: riset 1 kompetitor + 2 referensi (observe.py --video, baris Adegan), `--jalur flagship` -> tier cinematic, font Fontshare (Boska) dengan Font-change-reason, adegan `scene-unframe-sequence` (GSAP scrub + Lenis), reduced-motion lengkap, scan.py 0 Hard-Fail (HF1-HF16), shotcheck bersih.

Rubrik Awwwards (dinilai ulang dari scroll-sheet.png + screenshot, bukan dari laporan brain):

| Kriteria | Brain | Ulang | Bukti |
|---|---|---|---|
| Design 40% | 7,5 | 7 | Hero tipografi Boska + lengkung kuat, palet satu suara. Foto hanya 4, abu, resolusi rendah, placeholder Openverse; section tengah editorial biasa. |
| Usability 30% | 7,5 | 7 | Harga + CTA selalu terlihat, form lengkap, mobile rapi. Stage hero 320vh: frame 2-11 di scroll-sheet nyaris sama = scroll terasa macet. |
| Creativity 20% | 7 | 6 | Satu adegan dari katalog tanpa pelintiran brand; tidak ada adegan kedua; tidak ada cut-out atau video. |
| Content 10% | 7,5 | 7,5 | Copy spesifik (aturan rumah, sehari di rumah, suite berharga). |
| **Total** | **7,4** | **6,9** | Target flagship 7,5 belum tercapai. |

Celah skill yang terungkap:
1. **Scroll mati di dalam adegan.** HF16 dan observe.py menghitung elemen scrub, tapi tidak mengukur berapa bagian panjang stage yang benar-benar berubah. Perlu metrik "scroll mati" (bagian stage tanpa perubahan visual) dan batasnya.
2. **Alat aset tidak dipakai.** `treat`, `cutout`, `video` ada tetapi brain memakai 4 foto Openverse mentah. Jalur flagship perlu gerbang gambar-memimpin (jumlah dan luas gambar di layar pertama tiap section) dan menyuruh pipeline aset secara eksplisit.
3. **Satu adegan saja.** Flagship sebaiknya menuntut >= 2 adegan berbeda; katalog 5 adegan terlalu sempit untuk variasi.
4. **Penilaian diri brain lebih murah hati 0,5 poin.** Rubrik perlu kalibrasi: bandingkan frame scroll-sheet sendiri berdampingan dengan referensi sebelum memberi skor.

Skor skill disesuaikan dengan hasil: K2 7,5 -> 7 (adegan terpakai tapi koreografinya tipis), K4 7 -> 6,5 (alat aset tidak dipakai brain). **Total 76 -> 74.**
