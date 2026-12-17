# VDJ v2: spesifikasi (draf untuk persetujuan)

Status: draf. Belum ada script yang dibangun. Tujuan: skill yang menghasilkan landing page, web app (CMS) dan mobile app yang terlihat dibuat manusia, bisa multi stack, dan nanti bisa diekspor ke canvas Midas.

## 1. Diagnosis: kenapa hasil DK dan VDJ v1 terasa mirip

Yang terukur:

- `diversity.py --demo` (5 brief, 5 industri): 0 dari 10 pasangan mirip. Keragaman 4/5 gaya, 4/5 palet, 5/5 suara tipe, 5/5 hero. Tetapi lo tetap melihat kemiripan. Artinya metrik DK mengukur **label** (nama palet, nama font, kode hero), bukan rupa. Dimensi visual (screenshot) dilewati karena Playwright/Pillow tidak ada.
- Skor koherensi pilihan demo: 5, 5, 6, 5, 8. Banyak yang di bawah 6.
- Uji barbershop A/B/C (`ab-test/barbershop`): A dan C memakai hero tengah + 3 kartu + ikon/emoji besar. B (DK) lebih baik, tapi membawa kebiasaan DK: eyebrow huruf kapital berjarak dengan titik tengah ("BARBERSHOP · KEMANG"), label mono kecil, judul kondensed huruf kapital, satu aksen panas di latar gelap, daftar baris harga, foto placeholder HDR yang tidak nyambung dengan brand.

Hipotesis (belum dibuktikan, perlu uji visual): variasi DK hidup di token, sedangkan kerangka CSS, komposisi, bahasa visual, aset, dan gerak tetap hasil default model. Hanya 1 industri yang dibuild penuh di uji ini, jadi klaim "lintas industri" baru dikonfirmasi dari laporan lo, belum dari data gue.

Kesimpulan desain: menambah aturan tidak menyelesaikan ini (DK sudah punya ratusan aturan). Yang dibutuhkan: variasi yang **dipaksa lewat undian dan turunan dari dunia audiens**, pemeriksaan **di render**, dan metrik kemiripan **visual**.

## 2. Hasil riset skill GitHub yang dipakai

Sumber bintang: GitHub API, 2026-12-16.

| Mekanisme | Asal | Dipakai di v2 sebagai |
|---|---|---|
| Undian arah desain dengan script, dan menulis kode sebelum undian = pelanggaran | Impeccable `concept-seed` (127k, Apache-2.0) | Inti anti-konvergensi |
| 7 kandidat dunia visual dari budaya audiens, minimal 3 keluarga material, "rut" (default kategori + kebalikannya) dilarang | Impeccable `new-work-world.md` | Langkah turunan dunia |
| 4 mode: Persuade / Operate / Read / Experience | Impeccable | Satu skill untuk landing, CMS, docs, portofolio |
| Mode Operate: dunia hanya meminjamkan tipe, palet, kepadatan, satu gerakan khas; layout dan kontrol tetap standar | Impeccable `mode-operate.md` | Aturan CMS dan app |
| Tema yang dibagi + log rotasi per proyek, 21 macrostructure, "Floor" 16 aturan tak bisa ditawar, `sloplint --render` | Hallmark (71k, MIT) | Katalog dunia, rotasi, lint |
| Gate yang jalan di hook `Stop`, render di Chrome pada 4 lebar, foto asli, copy-lint | taste-skill (130k, MIT) | Gerbang akhir otomatis |
| Data lokal bisa dicari: 74 pairing font, 141 aturan UX, 23 stack | ui-ux-pro-max (164k, MIT) | Data multi stack dan mobile |
| GSAP + Lenis + OGL/WebGL, engine adapter Next dan Astro, recipe transisi/scroll | Folder Awwwards di zip lo | Mesin gerak (tidak ditulis ulang) |
| Gerakan dan gestur | emilkowalski/skills (66k, MIT) | Referensi polish motion |

Lisensi: cek ulang tiap repo sebelum menyalin; pakai atribusi di THIRD_PARTY_NOTICES.

## 3. Arsitektur

```
Brief
  -> L0 Konteks      : PRODUCT.md / DESIGN.md + indeks industri VDJ (161) + label bukti
  -> L1 Mode+Platform: persuade | operate | read | experience  x  web | app390 | native
  -> L2 Dunia        : turunkan 7 kandidat -> undian (script Node) -> 1 arah + 2 penantang
  -> L3 Design IR    : JSON: token, pohon section/layer, spesifikasi gerak, daftar aset, state
  -> L4 Build        : adapter stack (HTML+engine, Next, Astro, nanti Flutter/SwiftUI/RN)
  -> L5 Gerbang      : Floor lint, render 4 lebar, copy-lint, kritikus buta
  -> Ekspor          : kode (utama) + IR -> Midas (sekunder)
```

Prinsip:

1. **Satu runtime: Node.** Tidak ada Python (di mesin ini `python3` gagal sebelumnya; semua skill acuan berbasis Node).
2. **Kode adalah keluaran utama, IR adalah keluaran kedua.** Batasan canvas Midas tidak boleh meratakan kualitas kode.
3. **Undian dulu, baru desain.** Script menugaskan arah; model tidak boleh memilih sendiri arah "paling aman".
4. **Aset nyata atau slot jujur.** Tidak ada ilustrasi pengisi, tidak ada metrik atau testimoni karangan.
5. **Pemeriksaan di render, bukan di teks.** Skor dari browser, bukan self-assessed.
6. **Jalur Ringan / Penuh dipertahankan** (jawaban atas biaya DK), plus anggaran tool call per jalur yang diukur.

## 4. Data: apa yang dibuat dan dari mana

- **Katalog dunia (target 60+):** tiap entri = keluarga material, ground dan warna, suara tipe, satu penanda khas, kepadatan, gerakan khas, kecocokan mode, daftar "costume" yang dilarang. Dibuat dari budaya grafis (poster, notasi, penerbitan, identitas, antarmuka lama), bukan dari alat yang dioperasikan audiens.
- **Macrostructure (target 25+ untuk Persuade/Experience, 12+ untuk Operate, 10+ untuk mobile):** urutan dan bentuk section, bukan sekadar "hero + 3 kartu".
- **Referensi Awwwards / Mobbins / Dribbble:** tidak ada scraping massal dan tidak ada salinan gambar (hak cipta dan ToS). Yang disimpan adalah **kartu referensi buatan sendiri**: URL, struktur section, teknik tipografi, teknik gerak, apa yang diambil, apa yang dihindari, label bukti `observed`. Screenshot dipakai sementara untuk analisis, tidak disimpan sebagai aset.
- **Font, palet, UX, ikon:** ambil dari ui-ux-pro-max (MIT) dan VDJ 01 sampai 06, dedup, dan tandai `confidence`.
- **Indeks industri VDJ (161) + aturan bukti** dipertahankan. Ini satu-satunya bagian yang tidak dimiliki skill GitHub lain.
- **Gerak:** katalog Awwwards (GSAP, Lenis, OGL/WebGL, transisi halaman, kinetic type, shared element). Aturan: efek shader/WebGL hanya untuk subjek teknis; subjek lokal (cafe, barbershop) mendapat foto, tipe, dan satu momen gerak.

## 5. Midas: apa yang bisa dan tidak bisa diterima

Fakta dari `apps/server/src/routes/mcp.ts` dan `docs/ai-design-guide.md`:

- `apply_changes` hanya punya 8 operasi: `addLayer` (frame/teks), `setProp`, `insertInstance`, `fillSlot`, `bindVariable`, `moveLayer`, `resizeLayer`, `deleteLayer`.
- Tidak ada nilai hex dan tidak ada gaya piksel; semua warna, spasi, radius, tipe lewat variabel. Komponen bergaya antd.
- Tidak ada gambar, gradien, efek, font kustom, scroll scene, WebGL, atau animasi.

Akibatnya:

| Tingkat | Isi | Status |
|---|---|---|
| Kode | Landing penuh dengan GSAP, Lenis, WebGL | Keluaran utama v2 |
| IR -> Midas, sekarang | Token -> variabel, section -> frame, komponen -> `insertInstance`, teks | Bisa dengan 8 operasi yang ada |
| IR -> Midas, nanti | Gambar, gradien, font, efek, anotasi gerak | Butuh operasi baru di Midas (di luar lingkup v2) |
| Gerak dan WebGL di canvas | Tidak ada padanan | Hanya tampil di build kode atau Play dasar |

Jadi Figma Make-style export yang didapat awalnya adalah struktur + token + komponen, bukan kemiripan visual 1:1 dengan situs berefek.

## 6. Mobile

Mobbins-level membutuhkan pola layar nyata (navigasi, onboarding, list, sheet, state kosong). Dua jalur:

- **Mock HTML 390px** dari macrostructure mobile: cepat, bisa dipakai IR dan Midas.
- **Native (Flutter / SwiftUI / React Native)** dari data stack ui-ux-pro-max dan playbook iOS/Android Impeccable: lebih nyata, jauh lebih mahal.

Rekomendasi: mulai dari mock HTML 390px; native menyusul sebagai adapter stack.

## 7. Gerbang penerimaan (kemiripan = lulus/gagal)

v2 hanya dianggap lebih baik dari DK/VDJ v1 bila lulus uji tetap:

1. Brief yang sama dari 3 industri berbeda (mis. barbershop, klinik gigi, SaaS invoice) + 1 CMS + 1 layar mobile, dibuild oleh v1, DK, dan v2.
2. **Profil tic per halaman** (eyebrow, meta bertitik-tengah, mono, kartu, emoji, hero tengah) dari fingerprint render, dibandingkan antar build. Skor kemiripan berpasangan dipakai lagi hanya bila pengguna sudah melabeli pasangan yang terasa mirip, supaya ambangnya punya dasar.
3. **Kritikus buta** (pola `jury`): hanya melihat screenshot dan pengukuran, tanpa kode atau catatan desain.
4. **Penilaian lo:** side-by-side, tanpa label skill. v2 harus menang di mayoritas pasangan.
5. Biaya: tool call, token, dan waktu per jalur dicatat; target dikunci setelah baseline diukur.

## 8. Tahapan

- **P0** (selesai) Persetujuan spec + keputusan di bagian 9 + pengukuran tic pada hasil DK lama.
- **P1** Katalog dunia + script undian (Node) + log rotasi + Floor lint (aturan Hallmark yang relevan, plus larangan khusus kebiasaan DK).
- **P2** Mode (persuade/operate/read/experience) + macrostructure + adapter HTML+engine dan Next; engine Awwwards diintegrasikan.
- **P3** Gerbang: copy-lint, kritikus buta (floor-lint dan render sudah ada).
- **P4** Design IR + eksportir Midas tingkat sekarang.
- **P5** Uji bake-off bagian 7 dan iterasi.

## 9. Keputusan (disetujui 2026-12-16)

1. **Midas:** ekspor awal = struktur + token + komponen (tanpa gerak/WebGL/gambar); detail visual menyusul bila Midas menambah operasi. Disetujui.
2. **Mobile:** mulai dari mock HTML 390px; native menyusul. Disetujui.
3. **Stack:** Next.js untuk app, React (Vite) untuk CMS. Showcase/landing statis tetap HTML + engine gerak (atau Astro), sesuai rekomendasi awal; belum dikonfirmasi pengguna.

## 10. Status build (branch vdj-v2)

Hasil build lama (ab-test, mockups, research) dihapus dari branch ini agar tidak membiaskan; semuanya masih ada di main. Skill ada di `.claude/skills/vdj/`.

Ada: `seed.mjs` (undian dunia + macrostructure + keputusan komposisi, output ~1,1 KB), `floor-lint.mjs` (31 kode pemeriksaan, statis + render 1280/390/1920; hasil `TIDAK LENGKAP` bila render atau pemeriksaan statis tidak jalan), katalog 30 dunia (10 untuk operate) dan 39 macrostructure, `validate-data.mjs`. SKILL.md 4 KB.

Dibuang karena tidak terbukti berguna: `diversity.mjs` (skor berpasangan 0/21 mirip pada halaman DK yang terasa serupa bagi pengguna; baru dipakai lagi bila ada label pasangan mirip dari pengguna) dan 18 dunia bergaya properti/kostum atau tampilan default AI (daftar dan alasan: `docs/VDJ-V2-removed-worlds.json`).

Temuan ukur sebelum penghapusan (7 halaman DK): eyebrow huruf kapital berjarak 45 dan 41 kali di dua halaman Padma, 5 di barbershop B; teks mono 21% di dua halaman; latar krem + judul serif di Padma. Kini FAIL/WARN di floor-lint.

Konflik integrasi dengan harness VibeDesign (belum diubah): `server/handler.mjs` menjalankan `scan.py` HF1-HF12 + skill trace dk-* setelah tiap build dan menyuruh brain memperbaiki hingga 2 putaran. Build VDJ tidak punya MASTER.md/RESEARCH.md, jadi akan ditarik kembali ke kebiasaan DK. Deskripsi `vdj` juga hampir sama dengan pemicu `dk-core`.

### Kemajuan sesudah rencana disetujui

- **M1 (sebagian):** `observe.mjs` + `lib/checks.mjs`. 28 dari 28 situs manusia teramati pada putaran kedua (deteksi gerak sudah diperbaiki; timeout 120 dtk); kartu di `data/refs/`, hasil di `data/calibration.json`. Data mengubah aturan: R6 (hero di fold) menembak 43% situs manusia dan R9 (container 1920) 75% pada putaran pertama, jadi R6 turun ke WARN dan R9 dihapus; R4 (gradien ungu-biru) 11% jadi WARN; tic DK terbukti di luar rentang manusia (eyebrow p90 = 1, max 9, sedangkan Padma 45; mono p90 3%, max 6%, sedangkan DK 21%); 86% situs manusia membuka dengan visual besar, jadi R17 baru. Pada set ini: Lenis 21%, GSAP 11%, canvas besar 29%, three/ogl/canvas 36%, reduced-motion 71%. Kebijakan: hanya tic tampilan yang dikalibrasi ke situs manusia; aturan aksesibilitas (tap target: median 20 target kecil per situs, alt tidak ada di 29%, error konsol di 50%) tetap memakai standar sendiri, bukan standar situs manusia. Batas: 28 situs dipilih sepihak (condong ke SaaS dan studio, tanpa bisnis lokal Indonesia atau hasil AI), jadi belum terbukti ambangnya memisahkan karya AI dari karya manusia; pengukuran section meleset pada situs yang discroll secara virtual; Mobbins belum disentuh (butuh login).
- **M2 (sebagian):** `scaffold.mjs` dengan `--stack html` (tier css | gsap-lenis | webgl), `react-cms`, `mobile390`. Tier gsap-lenis terbukti aktif di Chrome (Lenis jalan, reveal dan hero enter berjalan, tanpa error konsol); tier webgl (OGL, shader fbm dari warna token) merender dan punya fallback statis untuk renderer software dan penjaga frame lambat; react-cms lulus `npm install`, `tsc` + `vite build`, dan lint 0 FAIL; mobile390 lulus lint. Asal folder `Awwwards/` dan `jury/` di zip sudah dipastikan: byte-identik dengan `juliobsz/skills` di GitHub (MIT, 1.995 bintang), jadi boleh dipakai dengan atribusi (`THIRD_PARTY_NOTICES.md`). Kode engine-nya (env, scroll, reveal, loader, interactions, transition, lifecycle, modul GL, adapter Next dan Astro) diekstrak verbatim ke `assets/kits/engine/` dan lolos `tsc --noEmit` terhadap gsap, lenis, dan ogl terpasang. Dua jalur motion sekarang ada: tier html (skrip klasik buatan sendiri, library dari esm.sh saat runtime, untuk prototipe) dan engine upstream (paket npm, untuk Next/React produksi; belum dihubungkan ke `scaffold.mjs`). Belum ada: kit Next.js, transisi halaman, pinned chapters.
- **M3 (sebagian):** `data/industries.json` (161 industri dari VDJ 05, contoh brand belum diverifikasi) + `industry.mjs`; `seed.mjs` mencetak baris INDUSTRI. Belum: font/palet dari ui-ux-pro-max, dunia operate/mobile tambahan.
- Belum dikerjakan: M4 (copy-lint, aset), M5 (kritikus buta), M6 (harness), M7 (IR + Midas), M8 (bake-off).
