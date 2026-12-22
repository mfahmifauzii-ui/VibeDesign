> Status terkini dan serah-terima: lihat `docs/VDJ-V3-STATUS.md`. Dokumen ini berisi riset awal dan alasan keputusan (bagian 3 diganti oleh bagian 6).

# VDJ v3: riset skill UI/UX dan arah perbaikan

Catatan riset historis: berkas dan motor lama yang disebut di sini (dk-*, arsip v2, benchmark lama) sudah dihapus dan hanya ada di riwayat git.

Dibuat dari **membaca langsung repo aslinya** (di-clone, hanya dibaca, tidak dijalankan): pbakaus/impeccable, Leonxlnx/taste-skill, Vanszs/Anti-AI-UI, h3nryprod01/design-taste, anthropics/skills (frontend-design), nextlevelbuilder/ui-ux-pro-max-skill, plus dk-* dan vdj v2 lokal. Tidak membaca mockup/workspace lama.

## 1. Temuan inti

Semua skill itu bertumpu pada **tiga tuas yang sama**: (a) daftar larangan tic AI, (b) acak/undian arah supaya tidak konvergen, (c) lint + gerbang akhir. Itu cukup untuk "tidak terlihat seperti AI", **tidak cukup untuk "terlihat bagus"**. Menghapus yang jelek tidak menciptakan yang indah. Itu sebabnya VDJ v2 (yang memang sudah meminjam undian + lint dari Impeccable/Taste) lolos lint tapi tetap jelek.

Yang membuat desain manusia bagus dan belum ada di skill mana pun secara lengkap:

1. **Kode contoh buatan tangan yang sudah bagus** (bukan aturan). Model beradaptasi dari potongan yang sudah indah; ia buruk saat menyusun layout dari nol. Hanya design-taste yang punya 3 template utuh, dan itu kecil.
2. **Gambar yang di-art-direct**, bukan sekadar "ada gambar". Halaman Awwwards dipimpin gambar/tipe, bukan kartu.
3. **Loop kritik visual dengan mata**: render, lihat, nilai, ubah, ulangi. Skill lain menyuruh "kritik" tapi tidak memaksa putaran dengan skor.
4. **Referensi nyata yang diamati** sebelum menggambar (dk-* sudah punya observe, v2 menjadikannya opsional).
5. **Komposisi tipe**: skala, ritme spasi, display face yang punya karakter. Ini yang paling terlihat bedanya dengan hasil AI.

## 2. Ambil / buang per skill

| Skill | Ambil | Buang |
|---|---|---|
| **Impeccable** | Mode (persuade/operate/read/experience); "brief menang" (jangan menimpa pilihan eksplisit); craft-floor (kontras, ritme spasi, tipe 65-75ch, satu momen gerak, state lengkap, larangan: eyebrow, nomor section, kartu bersarang, teks gradien, glass, side-stripe, mono-sebagai-kostum); alur *comp dulu* (gambar north-star sebelum kode) dan **3 comp berbeda** agar tidak rubber-stamp; rubrik kritik berskor | CLI/engine 5.000 file, halaman keputusan lokal, ritual `--wait`, prosedur donor/challenger yang terlalu panjang. Biaya token besar |
| **Taste Skill** | "Jenis bisnis menentukan segalanya" (place/product/service/software dengan rencana halaman berbeda); satu section per layar; hover micro-interaction konsisten; momen yang diundi (1-2 per halaman); efek shader hanya untuk subjek teknis; gate di hook Stop | Aturan "tanpa caption", batas ketat 12-20 foto tanpa generator, larangan alamat/telepon (mockup boleh karangan) |
| **AntiSlop (Vanszs)** | Katalog tell berbobot P0/HIGH/MEDIUM dengan ID; laporan PASS/FAIL/N-A/UNVERIFIED + bukti; rubrik Awwwards 40/30/20/10 dan "award theatre" (daftar efek yang malah merusak); gerbang performa | Larangan Inter/pil/3-kolom yang kaku sampai menghalangi desain yang memang cocok; batas motion 150-250ms (terlalu rendah untuk showcase) |
| **design-taste** | "Iron Law: jangan kirim versi pertama" (build, kritik, perbaiki, pre-flight); tiga dial DESIGN_VARIANCE / MOTION_INTENSITY / VISUAL_DENSITY; preflight.mjs; template HTML utuh sebagai contoh | Sintesis 3 skill yang tumpang tindih |
| **frontend-design (Anthropic)** | Paling ringkas dan paling tajam: ground di subjek nyata, hero = hal paling khas di dunia subjek, daftar klaster AI (krem+serif+terracotta, hitam+hijau asam, koran, kartu SaaS), uji "brief lain di kategori sama menghasilkan rencana sama?" | Tidak ada alat verifikasi |
| **UI UX Pro Max** | Hanya data CSV (palet, tipe, gaya, produk, aturan stack) sebagai bahan cari | Isi SKILL (pencarian gaya/palet menghasilkan resep generik yang justru jadi sumber keseragaman) |
| **dk-*** | Riset teramati (observe), benchmark industri, gerbang HF, aset gen | 10+ panggilan skill wajib sebelum satu piksel, MASTER.md/RESEARCH.md/industry.json sebagai syarat, tic gaya sendiri (eyebrow caps, label mono, krem+serif) |
| **vdj v2** | seed (undian dunia), scaffold (kit), floor-lint, assets.mjs, 161 industri, kit react-cms dan mobile390 | Pipeline yang menghasilkan "lantai bersih" tapi tanpa langit-langit: tidak ada perpustakaan komposisi, tidak ada loop kritik visual, kit html hanya kerangka `[ISI]` |

### Koreksi setelah tinjauan kedua (sumber yang awalnya terlewat)

- **Awwwards (juliobsz/skills, MIT; folder `awwwards/` dan `jury/`)** dibaca: *type does the work* (satu neo-grotesk + SATU suara kontras, tampilan 60-200px, tracking -0.02..-0.05em, leading 0.85-1.0), frame empat sudut, warna datang dari karya/gambar atau satu bidang berani, 10 keluarga layout section (tiap keluarga paling banyak sekali per halaman), ritme padding 3-4 "suasana" (bukan konstan), hero dipilih dari konsep, "setiap frame statis adalah poster, gerak memperkuat bukan menyelamatkan", satu momen signature, mobile didesain ulang bukan dikecilkan, jury punya kalibrasi skor. Mesin gerak sudah divendor di `assets/kits/engine`. **Ambil** isi komposisinya; **jangan** wajibkan Next.js/WebGL/loader untuk semua brief.
- **Taste Skill** ternyata sudah punya perpustakaan komposisi: `sections-library.md` (67 KB resep per section dengan angka 1440/390), `layout-v4.md` (satu section per layar, jendela konten), `moments.md` (momen yang diundi), `assets/ui/*` fragmen HTML. Pelajaran: perpustakaan seperti ini **berhasil secara mekanis** tapi menghasilkan situs yang seragam bila hanya satu penulis; dan resepnya sangat dibatasi gaya "perusahaan rapi" (figma/x.ai), bukan Awwwards. Ambil format resep (angka konkret + kesalahan umum), jangan ambil gayanya.
- **UUPM**: kloning saya hanya mencocokkan skill `banner-design`; keputusan "hanya data CSV" bertumpu pada benchmark lama (`docs/SKILL-BENCHMARK.md`, 2026-12-09) dan uji A/B barbershop dk vs uupm. Belum saya baca ulang `ui-ux-pro-max` sendiri.
- **Data `vdj/data/refs/*.md` terlalu tipis** untuk dijadikan sumber komposisi (ringkasan metrik; aesop tercatat hitam + monospace, jelas tangkapan yang salah). Komposisi pola harus diturunkan dari pengamatan baru, bukan dari berkas itu.

### Peringatan jujur

`seed`, `scaffold`, `floor-lint` dari v2 hanyalah **pagar**. Ia menjaga lantai, bukan sumber kualitas. Risiko terbesar rencana ini: perpustakaan potongan yang ditulis model yang sama dengan model yang menghasilkan hasil jelek, dan bisa mengulang kegagalan DK (hasil mirip antar industri). Karena itu tidak ada perpustakaan 40-60 potongan sebelum **satu irisan vertikal** terbukti: satu brief (barbershop), 3-4 section dibuat tangan, dirender 1280 dan 390, dinilai pengguna. Bila lompat kualitasnya tidak terlihat, perpustakaan tidak akan menolong.

## 3. Arah VDJ v3 (usulan)

Satu kalimat: **model tidak lagi menyusun layout dari nol; ia memilih dan mengadaptasi potongan buatan tangan yang sudah bagus, lalu dipaksa melewati dua putaran kritik visual berskor.**

Alur (urut):

1. **Baca brief + jenis bisnis + mode**, tulis 1 baris "Design Read" (dari design-taste) dan asumsi. Tiga dial.
2. **Referensi nyata**: ambil 3 situs (1 kategori sama, 2 rasa lintas industri) dengan `observe.mjs`; catat apa yang diikuti dan apa yang tidak. Wajib untuk mode persuade/experience.
3. **Undian dunia** (v2 seed, dipertahankan) hanya memberi sistem tipe/warna/kepadatan.
4. **Comp dulu**: 3 wireframe HTML 1-layar (bukan gambar AI: flux-schnell menulis teks UI yang rusak), pilih satu. Mencegah rubber-stamp.
5. **Perpustakaan potongan** (`assets/patterns/`): 40-60 section/screen HTML+CSS buatan tangan, berparameter token, dikelompokkan: hero (12 jenis), bukti, proses, galeri, harga, FAQ, footer, app-shell, tabel CMS, detail, form, mobile tab/sheet. Tiap potongan punya metadata: cocok untuk bisnis apa, kepadatan, tidak boleh bersebelahan dengan apa. Model memilih urutan, mengisi konten spesifik, menyesuaikan.
6. **Gambar art-directed**: satu "style bible" (cahaya, lensa, palet, grain) dipakai di semua prompt; draf, lalu final setelah setuju.
7. **Loop kritik**: screenshot 1280 + 390 -> nilai dengan rubrik 0-100 (hierarki, tipe, ritme, gambar, kekhasan, kebenaran isi) -> wajib 2 putaran perbaikan pada skor terendah -> floor-lint (v2) sebagai pagar terakhir.

## 4. Keputusan default (tidak menunggu jawaban)

- Mulai kecil: irisan vertikal dulu, lalu sekitar 12 potongan, baru tumbuh.
- Comp = wireframe HTML, bukan gambar AI.
- Satu-satunya keputusan pengguna: apakah irisan barbershop terlihat jauh lebih baik (dinilai lewat screenshot).

## 5. Hasil irisan vertikal (barbershop "Pangkas Rukun")

`workspace/_slice/index.html` (4 section: hero, daftar harga, foto tempat, footer raksasa), tangkapan di `workspace/_slice/hasil/` (1280 dan 390). Dibuat tanpa seed/scaffold/kit v2. Yang dipakai: satu keluarga font variabel (Archivo, lebar 62% vs 100%) yang di-host lokal, gambar AI satu keluarga (film hangat, hijau botol) dengan palet diturunkan dari gambar (hijau botol, kuning tungsten, krem kertas), daftar harga sebagai baris berpemisah (bukan kartu), tipe raksasa sebagai komposisi penutup, momen gerak tunggal (judul naik dari mask + gambar mengendap).
Pelajaran yang mau dijadikan aturan VDJ: (1) lihat gambar yang sudah jadi dulu, baru tentukan palet dan layout; (2) tangkapan harus per-layar (`scripts/shots.mjs`) karena tangkapan tinggi merusak `svh`; (3) gambar AI perlu dipotong dari tulisan ngawai (pisau cukur); (4) Read gambar dengan path sama bisa tampil usang, simpan ke direktori baru tiap putaran.

## 6. Alur VDJ v3 (revisi, menggantikan bagian 3)

Prinsip: kualitas datang dari konsep, gambar, dan mata; bukan dari aturan. Setiap langkah punya anggaran token dan boleh dilewati menurut mode.

0. **Masukan.** Mode: persuade / experience / operate / read. Platform: web / app 390. Tulis asumsi, jangan banyak tanya.
1. **Paket industri** (UUPM + benchmark dk): isi wajib, kosakata, anti-pola. Hanya masukan, satu pencarian.
2. **Rasa dari situs nyata** (persuade/experience): amati 2-3 situs (1 sekategori, 2 lintas industri), catat struktur dan rasa dalam 3 baris tiap situs. Ambil struktur, bukan pakaian.
3. **Konsep.** Skrip menarik 2 wilayah dari 5 (nama/etimologi, bahan kerja, tempat, ritual/waktu, sistem bentuk) supaya antar-brief tidak konvergen. Tiga ide, nilai, pilih satu. Concept Card: jangkar fakta, variabel driver, momen khas, kata kerja gerak, frame yang di-screenshot.
4. **Copy.** Tulis headline dan mikrokopi spesifik dari jangkar fakta sebelum layout (copy adalah setengah dari kesan "dibuat manusia").
6. **Gambar lalu palet.** Style bible (cahaya, lensa, palet, grain), 3-6 gambar, periksa tiap gambar (potong tulisan ngawai), palet diturunkan dari gambar. Untuk operate tanpa foto: palet dari merek/paket industri.
7. **Sistem seni.** Palet per peran, 1-2 font bersumber nyata (host lokal), skala tipe, grid, bentuk section berbeda tiap section, wireframe ASCII, uji "apakah model generik sampai di sini?".
8. **Bangun.** Layout statis lengkap dulu (gerak mati), lalu driver, momen khas, intro. Mobile didesain ulang. Token di `:root`, HTML semantik (siap diekspor ke Midas).
9. **Periksa.** Tangkapan per layar di viewport asli (`shots.mjs`), `probe.mjs` bila janggal, pagar mekanis (overflow, tap, kontras, reduced-motion, bentrok UI tetap). Dua putaran skor-sendiri dengan rubrik, lalu **satu** kritikus terpisah di akhir.

Cabang `operate`: tanpa teater skrol. "Konsep" = ritme kepadatan + satu momen gerak; wajib state memuat/kosong/galat/sukses, satu aksi utama per layar; rasa dari pola produk yang sudah dikenal, bukan konsep metafora. Cabang `read`: struktur untuk pemahaman dulu.

Keputusan pengguna: gerbang pengguna dihapus (tidak berguna tanpa full page). Skill dipecah dengan awalan `vdj-`: `vdj` (router pendek), `vdj-research`, `vdj-ux`, `vdj-ui`. Data industri dari UUPM dan DK dikonversi ke CSV dan dicari lewat skrip yang mengembalikan sedikit baris. Struktur folder ada di jawaban sesi ini dan harus dipindah ke sini saat disetujui.

## 7. Struktur akhir (dibangun 2026-12-16)

```
.claude/skills/
  vdj/            router (SKILL.md saja)
  vdj-research/   scripts: industri.mjs, amati.mjs, bangun-data.py | data: industri.csv (385), referensi.csv (347), pola-landing.csv (69)
  vdj-ux/         scripts: ux.mjs, bangun-data.py | data/ux-aturan.csv (378) | references: state, layar-alur, form-tabel, navigasi-mobile | kit: react-cms (build lolos), mobile390
  vdj-ui/         scripts: territory, font, assets, shots, probe, lint | references x9 | data x4 CSV | kit: lib (GSAP, ScrollTrigger, Lenis) + resep.md
  vdj-jury/       scripts: bukti.mjs (+shots, lint) | references: rubrik, brief-kritikus, kartu-skor, kalibrasi
.claude/_arsip/vdj-v2/   v2 lama (dipindah, bukan dihapus)
```
Handoff lewat berkas `.vdj/research.md`, `.vdj/ux.md`, `.vdj/design.md`, `.jury/<nama>/`.
