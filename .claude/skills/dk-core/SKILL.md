---
name: dk-core
description: Orchestrator for Design Knowledge. Use when user asks to design, build, redesign, mockup, or review any website, landing page, mobile app, dashboard, or product UI. Use when user says buatkan mockup, redesign, design system, landing page, aplikasi, website, or names an industry. Do NOT trigger for pure logo-only, slide-only, or banner-only requests. Do NOT trigger for generic coding without UI.
---

# DK Core - Orkestrator

Tujuan: halaman yang benar DAN mudah diingat. Data (palet, font, alasan industri) datang dari CSV; komposisi, signature, dan aset datang dari penilaianmu, dipandu referensi di bawah. Aman-tapi-datar dihitung gagal, bukan lulus.

## Aturan keras
1. Stack: deteksi dari repo atau brief; bila tidak diketahui dan berpengaruh, tanya sekali (HTML / React / Next / Flutter / SwiftUI).
2. Hasil cari 0 baris tidak boleh disajikan sebagai data. Ulangi sekali dengan kueri lebih sempit atau `--domain` lain.
   Pencocokan produk lemah (v17): bila `search.py` mencetak `PRODUCT MATCH WEAK` (exit 3) atau `WARNING (v17): weak match`, industri brief tidak ada di katalog; jangan membangun di atas produk #1. Pilih slug terdekat dengan `--product <slug>` dan tulis alasannya, atau tambah baris produk. `--allow-weak` hanya setelah memberi tahu pengguna.
3. Palet dasar + pasangan font datang dari search.py, bukan ingatan. Keluaran design system memilih **arketipe palet** (dk-style/data/palettes.csv) dan **suara tipe** (dk-typography/data/voices.csv) per proyek, lalu menyaring pasangan dengan **skor koherensi** (gaya x palet x suara, `scripts/coherence.py`): seed hanya berputar di antara kombinasi yang cocok. Ganti dengan `--palette <id>` / `--voice <id>` ke salah satu alternatif yang dicetak bila konsep membutuhkannya; `--palette industry` / `--voice industry` hanya bila brand memang sudah memakai warna/font itu. Jangan kembali ke krem + serif + terakota karena kebiasaan (scan W9). Tint/shade (color-mix) dan satu aksen tambahan boleh; tulis di MASTER.md. Skor koherensi < 0 dicetak sebagai WARNING: pilih alternatif.
4. Jangan pakai `--force` tanpa izin eksplisit pengguna.
5. Font: suara tipe datang dari aturan segmen + skor fontpick (dk-typography). Serif dilarang untuk IT/SaaS/aplikasi fintech/kesehatan/edtech/pemerintahan/otomotif dan segmen sejenis, bersyarat (butuh `--serif-reason`) untuk bank, F&B, kecantikan, kampus, nirlaba, agensi kreatif, dan diizinkan untuk media, hukum, fesyen, hospitality, pernikahan, properti premium, budaya. MASTER.md bagian 5 wajib memuat 5 alasan tertulis (industri, audiens, pembeda kompetitor, kontinuitas brand, risiko).
6. Revamp: bila situs/aplikasi lama ada (URL, halaman tersimpan, screenshot), jalankan **dk-revamp dulu**: ambil konten, warna, logo, dan font, lalu `--brand` supaya palet mengikuti brand. Jangan mendesain revamp dari teks brief saja.

## Pilih jalur
| | Ringkas | Menengah | Penuh | Flagship |
|---|---|---|---|---|
| Kapan | 1 layar / 1 komponen / 1 pertanyaan, tanpa brand baru | 1 landing page atau beberapa layar; waktu/biaya terbatas; browser tidak tersedia | Produk/brand baru, halaman multi-section penting, aplikasi multi-layar, design system | Situs yang harus terasa kelas Awwwards (hotel/villa mewah, fesyen, agensi, peluncuran); pengguna memberi referensi rasa |
| Skill wajib | baca MASTER.md bila ada, maks 2 pencarian | dk-core, dk-industry, dk-style, dk-typography, dk-ux, dk-motion-charts-icons, dk-audit | semua 10 skill (+ dk-revamp) | sama dengan penuh |
| Riset | tidak ada | 1-2 kompetitor (WebSearch/WebFetch/sitescan), tanpa observe.py | >= 3 kompetitor, >= 2 diamati dengan observe.py | >= 1 kompetitor langsung + >= 2 `### Referensi N:` lintas industri, semua observe.py, tiap referensi punya baris `- Adegan:` |
| Gerbang scan.py | Hard-Fail HF1-HF8 + 1 putaran kritik | HF1-HF11 penuh; HF12 >= 1 kompetitor, HF13 >= 1 keputusan, HF14 >= 1 gambar | HF1-HF14 penuh | HF1-HF16 (HF12 versi flagship, HF15 >= 1 langsung, HF16 adegan scroll + anggaran media) |
| search.py | `--domain ...` | `--design-system ... --jalur menengah` | `--design-system ...` (default `--jalur penuh`) | `--design-system ... --jalur flagship` (motion tier cinematic + kandidat adegan scenes.csv) |

Sebutkan jalur yang dipakai di jawaban. **Revisi** (halaman sudah ada) tidak mengulang skill trace dan riset: MASTER.md + RESEARCH.md adalah ingatannya; panggil hanya skill yang menyangkut perubahan + dk-audit, dan perbarui baris Keputusan di MASTER.md bila keputusan berubah. Jalur menengah tetap menuntut Signature Visual, motion, dan ritme yang tidak monoton: yang dipangkas hanya kedalaman riset. Di aplikasi VibeDesign jalur dipilih pengguna lewat `/jalur` atau Pengaturan.

### Langkah Jalur Penuh
Tiap langkah punya keluaran yang diperiksa; melewatkannya = gagal di `scan.py` (HF9-HF14) atau di pemeriksaan server. Jalur menengah memakai langkah yang sama dengan riset (langkah 2) yang diringankan.

0. **Skill trace (wajib)** - panggil tool Skill untuk SEMUA ini sebelum menulis halaman: dk-core, dk-competitor, dk-industry, dk-style, dk-typography, dk-ux, dk-motion-charts-icons, dk-stack, dk-tokens, dk-audit (+ dk-revamp bila situs lama ada). Baca referensinya di langkah yang menyebutnya. Menyebut skill di jawaban tanpa memanggilnya tidak dihitung.
1. **Brief** - nama, slug industri (dk-industry products.csv), platform (web / app 390), aksi utama, pengguna. Simpulkan yang bisa. **Ada situs lama?** -> mode revamp: kerjakan dk-revamp langkah 1-3 sekarang (sitescan situs + kompetitor, fontpick).
2. **Riset (dk-competitor; amati, jangan mengingat)** - minimal 3 kompetitor nyata di industri yang sama (cari lewat WebSearch, buka lewat WebFetch / `sitescan.py URL --fonts-only`, amati dengan `dk-competitor/scripts/observe.py`). Per kompetitor isi `RESEARCH.md`: struktur konten, layout, UI Craft, motion, tipografi (pairing), stack, keyword, tingkat sumber, dan Penilaian Ikuti/Adaptasi/JANGAN ikuti (yang jelek ditandai agar tidak tersalin). Pain point tidak wajib. Akhiri dengan Rangkuman: pola yang diikuti, pola yang dihindari, peta pasangan font, keyword segmen. HF12 menuntut bukti observasi (folder Evidence berisi evidence.json + screenshot) untuk >= 2 kompetitor. Situs yang tidak bisa dibuka = turunkan tingkat sumber (user-provided / memory-unverified) dan tulis; jangan mengarang angka.
2b. **Industri dari riset (v17.1)** - industri tidak dicocokkan dari kata brief. Setelah riset, cek katalog (`search.py "<brief>" --domain product`). Ada baris yang jelas cocok: pakai `--product <slug>`. Tidak ada (atau muncul WARNING weak match): TULIS `industry.json` di folder proyek dari hasil risetmu (kolom produk, `keywords`, `evidence` >= 2 sumber, dan `recipes` {hero, 3-5 section, reason}); validasi dengan `search.py --validate-industry <file>`; lalu `search.py ... --industry <file>`. Resep komposisi datang dari JSON itu, bukan dari seed. Draf tinggal di folder proyek; menaikkannya ke `products.csv` global menunggu persetujuan pemilik skill. Tiap kompetitor di RESEARCH.md wajib punya baris `Jenis: langsung|direktori|artikel`; hanya `langsung` yang dihitung (HF15), dan halamannya harus memuat salah satu `keywords`.
3. **Industri + variasi + token** - `search.py "<brief>" --design-system -p "<Name>" --persist --tokens both --out <folder project>` (revamp: tambah `--brand revamp/site.json --font-decision design-system/FONT-DECISION.json`; kompetitor tanpa revamp: `--competitor "Name:Heading,Body"`). Script memilih produk, alasan, pola landing, 3 arah gaya, palet + suara tipe yang koheren, **resep komposisi, preset motion, aturan UX, dan objek aset**, lalu menuliskannya ke MASTER.md (baris `Coherence:` mencatat skornya). Baca `css_cues` dan `goes_generic_when` dari baris gaya (`--domain style`).
4. **Konsep** - isi semua `(isi ...)` di MASTER.md bagian 2: thesis 1 kalimat, rangkuman dari RESEARCH.md (diikuti, dihindari), Signature Move, **1 Signature Visual**, anti-scope. HF10 gagal selama masih ada `(isi`.
5. **Komposisi** - urutan section, konten, dan layout diturunkan dari RESEARCH.md (pola kompetitor + keluhan pengguna), dicatat sebagai >= 3 baris `Keputusan ... <- bukti: ...` di MASTER.md bagian 2 (HF13). Resep dari script hanya cadangan: ganti/buang bila riset menunjuk bentuk lain; jangan jadi 3 kartu/3 langkah seragam karena resepnya begitu. Baca deskripsinya di MASTER.md bagian 2 dan `references/recipes.md` (skala tipografi + **Pecah ritme**). Boleh mengganti resep hanya dengan alasan tertulis; tidak ada tiga bagian berbentuk sama berturut-turut.
6. **Aset** - baca `../dk-style/references/assets.md`. Halaman wajib punya gambar nyata (HF14, min 2): screenshot produk hasil render (`dk-style/scripts/assets.py shot`), ilustrasi AI (`assets.py gen`, bila kunci Cloudflare ada di `.env`), foto berlisensi (`assets.py photo`, kredit di CREDITS.md) atau foto dari pengguna (`assets.py brief`). Pakai objek dan pola yang disarankan MASTER.md bagian 8; satu keluarga aset; tidak ada section lebih tinggi dari 320px tanpa jangkar visual; tidak ada ilustrasi pengisi.
7. **Build** - aturan dk-stack; dk-ux: terapkan SEMUA aturan UX di MASTER.md bagian 7 (state nyata, perhitungan nyata, pemisah ribuan, konfirmasi alur berisiko). **Motion wajib**: terapkan preset di MASTER.md bagian 9 dengan CSS `transition`/`@keyframes` + `IntersectionObserver`, atau Motion (ESM) untuk animasi masuk/scroll (bukan GSAP, kecuali tier cinematic: GSAP + ScrollTrigger + Lenis dan >= 1 adegan dari `scenes.csv` sebagai Signature Visual; paksa dengan `--motion-tier cinematic`), default transform/opacity dengan pengecualian blur/clip-path bila ada referensi (lihat dk-motion-charts-icons), plus blok `@media (prefers-reduced-motion: reduce)`. Setiap tombol/kartu interaktif punya hover/press/focus yang bergerak; hero punya gerak masuk; Signature Visual bergerak bermakna. HF9 gagal bila tidak ada. Lihat contoh terdekat di references/examples/ hanya untuk tingkat kerapian; jangan menyalin komposisinya.
8. **Audit** - dk-audit: scan.py (HF1-HF14) + shotcheck.py (Hard-Fail; `--stress` untuk teks panjang + RTL bila halaman diterjemahkan atau memuat Arab/Ibrani), lalu **putaran kritik visual** (tastecheck.py, lihat screenshot sendiri, rubrik taste, perbaiki, foto ulang). Minimal 1 putaran. Lulus = 0 Hard-Fail, rubrik >= 8,5, taste >= 9/12, **peringatan AI-slop <= 2 kode W dan 0 T7** (`../dk-audit/references/slop-patterns.md`). Untuk beberapa proyek sekaligus, cek kemiripan antarhalaman dengan `../dk-audit/scripts/diversity.py`.

Tabel gerbang (apa yang memeriksa tiap langkah): 0 = server/Skill trace | 2 = HF12 | 4 = HF10 + HF11 | 5 = T7/HF2 | 7 = HF9 + HF5 | 8 = HF1-HF8 + taste.

## Signature Visual (wajib, 1 per halaman / aplikasi)
Satu elemen khas yang akan diingat dan diceritakan orang ("halaman dengan lembar jawaban itu"). Aturan:
- Digambar dengan SVG/CSS dari dunia industrinya sendiri (struk, lembar jawaban, botol pipet, log build, kartu gerbang, tiket antrean), bukan blob atau ikon generik.
- Terlihat di layar pertama pada 1280 dan 390 (aplikasi: layar beranda). Tandai `data-signature="<apa>"` agar tastecheck.py menemukannya.
- Ikut membawa informasi (total estimasi, skor, saldo, slot berikutnya), bukan hiasan saja.
- Gema bentuknya sekali di bagian bawah halaman, tidak lebih dari dua kali.

## Variasi dan koherensi
`search.py --seed "<name>"` memilih aman/beda/berani dari style priority produk (ganti dengan `--direction`). Design system juga memilih arketipe palet (32) + suara tipe, lalu memberi skor koherensi tiap pasangan terhadap gaya terpilih: kecocokan industri, warna utama di `color_mood`, nada palet vs keseriusan produk (palet "riang" kalah untuk fintech/SaaS/kesehatan), suhu gaya vs palet (gaya hangat tidak dipasangkan dengan palet gelap-dingin; gaya gelap butuh latar gelap), dan suara tipe yang memang dibuat untuk gaya itu. Seed hanya berputar di antara pasangan dengan skor >= skor terbaik - 3 (dan >= 0), maksimal 6 palet berbeda. Resep hero/section (43) dipilih menurut kategori dengan bentuk berbeda. Arketipe/suara yang sudah dipakai MASTER.md lain di folder `design-system/` yang sama dilewati. Default auto=0 (krem-terakota, Fraunces+Inter) tidak pernah dipilih, begitu pula latar hangat + serif.

## Aturan gaya adalah saran
Radius, bayangan, dan gaya ikon dari baris gaya adalah titik awal. Langgar dengan sengaja bila komposisi membutuhkannya (tiket tajam di UI yang membulat, bayangan keras di satu stiker, pita gelap selebar layar). Yang tetap: satu keluarga ikon, kontras, target 44px, tanpa gradien ungu-biru ala AI. Nilai px mentah untuk komposisi/art boleh; nilai yang berulang masuk token.

## Tabs vs Segmented
Tabs = panel konten berbeda. Segmented = mode/periode dalam satu wadah. Bottom sheet hanya untuk aksi sekunder.

## Keluaran
MASTER.md + token (Penuh/Menengah) atau token bernama (Ringkas); layar dengan state nyata; daftar Hard-Fail + rubrik + skor taste sebelum/sesudah kritik.

## Perintah pencarian
SKILLS = folder berisi skill dk-*. Satu script: `python3 SKILLS/dk-core/scripts/search.py`. Domain: product, color, reasoning, landing (lp), style, typography, fonts, ux, motion, chart, icons, stack, palette, voice, fontcontext (alias segment). Exit 3 = 0 hasil.
```
python3 SKILLS/dk-core/scripts/search.py "booking bengkel motor" --design-system -p "Garasi Kita" --persist --tokens both
python3 SKILLS/dk-core/scripts/search.py "laundry kiloan" --design-system -p "Bersih Kilat" --jalur menengah
python3 SKILLS/dk-core/scripts/search.py "thousand separator input" --domain ux
python3 SKILLS/dk-core/scripts/search.py "kost booking" --domain landing
python3 SKILLS/dk-core/scripts/search.py --seed "Bank Kita"
python3 SKILLS/dk-core/scripts/search.py "saturated bold" --domain palette
python3 SKILLS/dk-core/scripts/search.py "condensed" --domain voice
python3 SKILLS/dk-core/scripts/search.py "hero" --domain recipe
python3 SKILLS/dk-core/scripts/search.py "software house konsultan IT" --design-system -p "Nefa Contoh" --competitor "A:Poppins,Poppins" --competitor "B:Montserrat,Open Sans"
python3 SKILLS/dk-core/scripts/search.py "BPR koperasi" --design-system -p "BPR Contoh" --brand "#0B5D4B,#E0A526" --serif-reason "BPR berdiri 1978, nasabah mayoritas pensiunan, logo serif"
```
Revamp: `python3 SKILLS/dk-revamp/scripts/sitescan.py URL --out revamp/`, lalu `--brand revamp/site.json`. Font: `python3 SKILLS/dk-typography/scripts/fontpick.py "<brief>" --site ... --competitor ...`.
Setelah mengubah CSV/dokumen: `python3 SKILLS/dk-core/scripts/selftest.py`. Setelah mengubah description: `check_triggers.py` (proxy offline; `--run-claude` bila Claude Code sudah login).

## Referensi (muat hanya di langkah yang menyebutnya)
- `data/recipes.csv` (43 resep: hero H1-H12, section S1-S19, app M1-M12; `--domain recipe`) dan `references/recipes.md` - skala tipografi + prinsip ritme (langkah 5)
- `../dk-style/references/assets.md` - pola, tekstur, objek SVG, foto placeholder, data contoh mockup (langkah 6)
- `../dk-audit/references/critique.md` - rubrik taste + putaran kritik (langkah 8)
- `../dk-audit/references/slop-patterns.md` - 23 pola AI-slop dan alat yang menandainya (langkah 8)
- `references/examples/` - contoh jadi yang berani, dengan ALASAN.md (langkah 7)
- `../dk-revamp/SKILL.md` - revamp situs lama: sitescan, palet brand, inventaris konten (langkah 1)
- `../dk-typography/references/rtl-long-text.md` - aturan teks panjang + RTL (langkah 7-8)
