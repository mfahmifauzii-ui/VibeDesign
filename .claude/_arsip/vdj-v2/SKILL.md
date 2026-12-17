---
name: vdj
description: VDJ v2, skill desain UI untuk MOCKUP yang dipresentasikan ke klien (landing page, website, web app / CMS / dashboard, layar mobile 390px) dan harus terlihat dibuat manusia, bukan template AI. Use when user asks to design, build, redesign or mockup any website, landing page, web app, CMS, dashboard or mobile app screen. Do NOT trigger for logo-only, slide-only, or non-UI coding.
---

# VDJ v2

Tujuan: **mockup** yang bisa dijelaskan ke klien, bukan situs produksi. Gambar AI dan angka/nama karangan diperbolehkan selama arah desainnya jelas dan isinya masuk akal serta konsisten. Variasi datang dari **undian dunia visual** (bukan pilihanmu sendiri), kualitas dari **pemeriksaan di browser** (bukan daftar aturan). Node 22+ dan Chrome/Edge lokal (`VDJ_CHROME` bila tidak terdeteksi). Spesifikasi dan status: `docs/VDJ-V2-SPEC.md`.

## Alur (urutan tetap)

1. **Masukan.** Tanya hanya bila salah satu ini kabur dan mengubah arsitektur: platform (web / app 390), siapa pengguna + pekerjaannya, tujuan bisnis. Selain itu tulis asumsi satu baris dan jalan. Mode: `persuade` landing, `experience` portofolio/showcase, `operate` app/CMS/dashboard, `read` docs/artikel.
2. **Undian, sebelum kode desain apa pun.**
   `node .claude/skills/vdj/scripts/seed.mjs --brief "<brief>" --mode <mode> --platform <web|app> --industry "<tag Inggris huruf kecil>" --project <folder>`
   Tag industri dari: barber local repair automotive cafe food hotel travel clinic health beauty wellness education finance fintech saas ai developer logistics gov legal ngo events music art photography fashion craft retail property agri wedding.
   Keluaran = 1 dunia + 2 penantang + 1 macrostructure + keputusan komposisi + baris `INDUSTRI` (isi yang sebaiknya ada dan anti-pola dari indeks 161 industri; bila tidak ada baris itu jalankan `scripts/industry.mjs "<brief>"`, dan bila tetap kosong tulis INDUSTRI BELUM ADA dan minta 1-2 referensi; contoh brand di indeks belum diverifikasi, jangan dikutip). Satu `--reroll "<alasan>"` per penugasan. Arah tersemat hanya bila pengguna menyebutnya dengan kata yang bisa dikutip (`--pin-world`, `--pin-macro`).
3. **Pilih arah.** Bandingkan dunia tugas dengan 2 penantang pada dua hal: cocok dengan audiens, dan jelas apa produknya. Catat pemenang: `seed.mjs --choose <id> --project <folder>`. Dunia memberi sistem (grid, logika tipe, logika warna), bukan properti untuk digambar; di mode `operate` ia hanya meminjamkan tipe, palet, kepadatan, satu gerakan, sedangkan layout dan kontrol tetap standar.
4. **`DESIGN.md`, maksimal 15 baris:** dunia + satu kalimat kenapa cocok, 1 signature move, token (variabel bernama peran), asumsi, satu baris "data contoh" (angka/nama yang dikarang). Tidak ada esai.
5. **Bangun dari kit, jangan menulis ulang fondasi.** `node .claude/skills/vdj/scripts/scaffold.mjs --project <folder>` menulis token dari dunia terpilih (stempel sudah di baris pertama `css/tokens.css`), CSS dasar, mesin gerak sesuai tier undian (`css` | `gsap-lenis` | `webgl`), dan `index.html` dengan penanda `[ISI ...]`. Jangan membaca kode engine; pakai atribut: `data-enter` (hero), `data-reveal="up|fade|clip|lines"`, `data-stagger`, `data-parallax`, `data-magnetic`, `<canvas data-gl-hero>`. Hero mengikuti keputusan `hero=` dan section mengikuti bagian macrostructure (bentuk tiap section sengaja bergiliran, jangan diseragamkan). Elemen `[data-signature]` ada di hero: pindahkan ke elemen yang benar-benar membangun gerakan khas dunia dan bangun gerakannya (lint R18 menolak bila hilang). Isi semua `[ISI ...]` (lint menolak yang tersisa) dan ubah komposisi di `css/site.css` hanya dengan variabel token. Lint R19 menolak bila tier gerak yang diundi tidak aktif di browser. Satu elemen, satu animator: jangan memberi `data-enter`/`data-reveal` pada elemen yang sudah punya CSS `animation` (GSAP membaca nilai yang sedang berjalan sebagai tujuan dan elemen berhenti setengah transparan).
   Stack: `--stack html` (default; landing/showcase), `--stack react-cms` (operate: React + Vite + TS; `npm install && npm run dev`; komponen `Button Input Select Tag Card Skeleton Table Tabs Dialog Toast List` di `src/ui.tsx`, Table sudah punya state memuat/kosong/galat; sambungkan data di `src/App.tsx`), `--stack mobile390` (mock HTML 390px: app bar, tab bar, bottom sheet, safe area; atribut `data-tab`, `data-open-sheet`, `data-close-sheet`). Belum ada: Next.js; katakan terus terang dan bangun manual dengan token dari `.vdj/tokens.json`.
6. **Gambar.** Setiap slot `[ISI gambar ...]` diisi gambar AI: `node .claude/skills/vdj/scripts/assets.mjs gen "<prompt bahasa Inggris>" --out img/<nama>.jpg --project <folder>` (Cloudflare Workers AI; kunci sudah ada di `.env` VibeDesign; satu gambar per panggilan; DRAFT 1 step dulu, `--final` hanya setelah pengguna menyetujui drafnya). Taruh `<img alt="...">` di dalam `figure.slot` (dipotong otomatis ke slot). Satu keluarga gaya untuk semua gambar (cahaya, palet, sudut pandang yang sama), subjek spesifik untuk bisnis ini (tempat, orang, produk, bukan stok umum), tanpa teks atau logo di dalam gambar. Cukup 2 sampai 5 gambar; jangan generate gambar dekoratif pengisi. Lihat tiap gambar sekali: model sering menulis huruf ngawai di papan atau tanda (mis. "BARSER"); potong dari tampilan dengan `object-position` atau generate ulang bila teksnya terlihat.
7. **Periksa.** `node .claude/skills/vdj/scripts/floor-lint.mjs <halaman|URL> --project <folder>` (URL wajib `--project`). Perbaiki semua FAIL; WARN diperbaiki atau satu baris alasan di `DESIGN.md`. Lalu lihat **satu** screenshot (`.vdj/lint/lint-1280-fold.png`) dan perbaiki yang terlihat salah walau lint lulus. Jangan baca gambar lebih dari itu.

## Yang tidak bisa dicek skrip (patuhi)

- Isi yang spesifik untuk bisnis ini: nama, harga, jam, alamat, daftar layanan yang masuk akal dan konsisten antar bagian (boleh karangan; jangan memakai nama atau logo merek nyata milik pihak lain dan jangan testimoni yang mengatasnamakan orang nyata).
- Setiap section bentuknya berbeda dari tetangganya; macrostructure yang ditugaskan adalah urutannya, `RUT`-nya dilarang.
- Satu momen gerak yang berarti, bukan efek di semua tempat. Shader/WebGL hanya untuk subjek teknis.
- `operate`: state nyata (memuat, kosong, galat, sukses), satu aksi utama per layar.
- Copy spesifik; hapus kata isian (seamless, unleash, elevate, premium, solusi terbaik).

Floor-lint sudah menegakkan: token, `transition: all`, animasi layout, fokus, reduced-motion, eyebrow huruf kapital berjarak, meta bertitik-tengah, emoji ikon, kartu di kartu, hero dan visual di layar pertama, overflow 390px, alt, sisa `[ISI`/lorem, tier gerak aktif, elemen signature. Jangan ulangi aturan itu di jawaban.

## Belum ada (jangan berpura-pura)

Kit Next.js; library font/palet/UX; copy-lint; Design IR dan ekspor Midas.
