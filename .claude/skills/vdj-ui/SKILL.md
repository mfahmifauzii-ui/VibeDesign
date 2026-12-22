---
name: vdj-ui
description: Tampilan UI untuk MOCKUP klien yang harus terlihat dibuat manusia, bukan AI: konsep, copy, gambar dan palet, tipografi, layout, gerak, lalu pemeriksaan dengan mata. Use when designing, building or redesigning a website, landing page, portfolio, showcase, web app, CMS, dashboard or 390px mobile screen mockup. Dipanggil oleh skill vdj setelah vdj-research (dan vdj-ux untuk operate/app). Do NOT trigger for logo-only, slide-only or non-UI coding.
---

# vdj-ui

Tugas: membuat tampilan yang punya **ide**, bukan sekadar bersih. Kualitas datang dari urutan ini: konsep, copy, gambar, palet, layout, gerak, lalu mata. Aturan hanya pagar dan penunjuk kapan memakai sesuatu, bukan sumber desain.

Ini **mockup untuk klien**: gambar AI dan angka/nama karangan boleh, asal masuk akal dan konsisten. Jangan memakai logo atau nama merek nyata milik pihak lain.

Masukan: `.vdj/research.md` (dari vdj-research), `.vdj/ux.md` (bila operate/app). Keluaran: `.vdj/design.md` (maks 40 baris) dan halaman jadi. Node 22+ dan Chrome/Edge (`VDJ_CHROME` bila tidak terdeteksi). Semua skrip dijalankan dari akar proyek dengan `node .claude/skills/vdj-ui/scripts/<nama>.mjs`.

## Alur (urut, jangan lompat)

1. **Masukan.** Baca `.vdj/research.md`. Tidak ada: tulis 3 baris asumsi (siapa, tugasnya, isi wajib) dan jalan. Mode: `persuade` (landing), `experience` (portofolio, showcase), `operate` (app, CMS, dashboard), `read` (docs, artikel). Bagian referensi tiap langkah: lihat Peta referensi di bawah.
2. **Konsep dan layout** (persuade, experience). `scripts/territory.mjs --brief "<brief>"` (tambah `--mode operate` untuk app/CMS/dashboard: pola bentuk layar, bukan section landing) menarik 2 dari 5 wilayah ide. **Layout tidak diundi acak**: jalankan `node .claude/skills/vdj-research/scripts/layout.mjs --brief "<brief>" --project <dir>`, yang memberi 2 referensi industri yang sama + 1 lintas industri dari situs nyata (brand ternama atau pemenang Awwwards; data `vdj-research/data/layout-referensi.csv`). Pelajari urutan section, skala tipe, ritme warna, dan cara pakai media mereka (amati ulang dengan `struktur.mjs <url>` dan lihat `full.png`), lalu tulis di design.md bagian "Referensi layout": apa yang diambil, apa yang sengaja tidak, dan bagaimana halaman ini berbeda dari referensinya. Jangan menyalin palet, font, aset, atau teks. Simpan pilihan dengan `--save <id,id>`. Aset nyata dulu (foto hasil `assets.mjs`, UI produk yang dibangun sungguhan), konsep hanya di satu atau dua momen, hero standar boleh bila cocok industrinya. Tulis tiga ide satu kalimat: dua dari wilayah undian, satu bebas. Beri tiap ide: jangkar fakta, variabel driver, momen khas, kata kerja gerak, frame yang akan di-screenshot orang. Nilai 1-5 (orisinal, cocok, bisa dikode, portabel: makin rendah makin baik). Pilih satu. Isi **Concept Card** di `.vdj/design.md`. Uji tukar: ganti subjeknya dengan yang lain; bila ide tetap jalan, itu gaya, bukan konsep. Satu ide boleh sedikit mundur ke gaya bila brief klien menuntutnya; tulis alasannya.
3. **Copy.** Tulis dulu, sebelum layout: headline, satu kalimat apa produknya, label, mikrokopi, dari jangkar fakta. Bagian referensi: lihat peta.
4. **Gambar, lalu palet.** Tulis style bible (cahaya, lensa, palet, grain) ke `.vdj/style.txt`, generate 3 sampai 6 gambar (jalur flagship 8 sampai 10) dengan `scripts/assets.mjs` (default 1 step = draf hemat kuota; pakai `--steps 4` setelah komposisi dipilih, `--final` setelah pengguna menyetujui), **lihat tiap gambar**, buang yang salah, potong tulisan ngawai. Turunkan palet dari gambar yang lolos, bukan dari tabel warna. Tanpa foto (operate): palet dari merek atau dari paket industri.
5. **Sistem seni** di `.vdj/design.md`: palet per peran (4 sampai 6; dari teori warna: `node scripts/palet.mjs --brief "<brief>" --project <dir>`, lalu sesuaikan dengan gambar dan tulis alasan hue, harmoni, nilai, kroma), **bahasa tepi** dari undian (`node scripts/tepi.mjs --brief "<brief>" --project <dir>`, simpan dengan `--save <id>`; cara kartu, tombol, dan pemisah dibatasi; satu bahasa per halaman, bukan kebiasaan; garis tebal dan bayangan keras hanya bila merek playful atau indie, dengan alasan tertulis), font dari undian industri: `node scripts/font.mjs pair --brief "<brief>" --project <dir>` (116 pasangan bertag industri dan mood; memberi 3 kandidat, pilih satu, `--save <id>`, lalu unduh; dilarang memilih font dari kebiasaan; menyimpang hanya bila brief menyebut font atau gaya yang bisa dikutip, tulis alasannya; cari manual di `data/font.csv` hanya untuk aksen), skala tipe, grid, ritme spasi, bentuk tiap section (keluarga layout berbeda, tiap keluarga paling banyak sekali), wireframe ASCII, uji genericness: "apakah model generik sampai ke sini?".
6. **Bangun.** Layout **statis lengkap dulu** dengan gerak mati. Lalu satu driver, momen khas, intro. Token di `:root`, HTML semantik (siap diekspor). **Keadaan awal yang menyembunyikan isi (clip-path, opacity 0) hanya boleh aktif bila JS jalan**: tambahkan kelas `js` ke `<html>` di awal skrip dan tulis CSS awalnya sebagai `.js .fig{...}`, atau atur lewat `gsap.set`. Tanpa JS (pratinjau tersandbox, crawler, reduced-motion) halaman harus terbaca penuh. Nama berkas halaman `index.html`; di aplikasi VibeDesign memakai `landing.html`. Mobile 390 didesain ulang, bukan dikecilkan. Gunakan `kit/lib` (GSAP, ScrollTrigger, Lenis lokal) dan resep di `kit/resep.md`.
7. **Periksa**, minimal dua putaran. `scripts/shots.mjs` (tangkapan per layar), `scripts/lint.mjs` (pagar mekanis; menerima halaman, folder seperti `app/dist`, atau URL), `scripts/probe.mjs` bila ada yang janggal. Lihat **setiap** tangkapan. Skor sendiri dengan rubrik, perbaiki skor terendah dulu. Pemeriksa terpisah: skill `vdj-jury` bila tersedia.

## Aturan keras

**Hierarki dan layout**
- Satu titik fokus per layar. Setiap bingkai statis harus terlihat seperti poster; gerak memperkuat komposisi, tidak menyelamatkannya.
- Bentuk section mengikuti isinya dan konsep, jadi biasanya berbeda dari tetangganya. Tiga kartu sama, semua rata tengah, atau satu container hanya masuk akal bila isinya memang setara dan simetris.
- Ritme spasi tidak konstan: 3 sampai 4 "suasana" (rapat, normal, lega, layar penuh) dibagikan sengaja.
- UI tetap (nav, jam, tombol) tidak boleh menimpa isi. Bila menimpa: minggir saat skrol turun, kembali saat skrol naik.

**Tipografi dan warna**
- Tipe yang bekerja: satu keluarga atau dua yang jelas berbeda, skala dengan lompatan besar, judul tampilan dengan tracking negatif per ukuran.
- Palet 4 sampai 6 peran, satu aksen dipakai hemat. Teks pada bidang berwarna: turunan warna bidangnya, bukan abu.
- Warna adalah keputusan, bukan selera: hue dari makna subjek, merek, atau gambar; harmoni dari tugas; nilai dari konteks pakai; kroma dari energi (`references/warna.md`, alat `scripts/palet.mjs`). Pola yang sering terasa generik (gradien, kaca buram, serif ringan + krem, daftar bergaris, kartu seragam) tidak dilarang: tiap pola punya kapan masuk akal dan kapan tidak di `data/kapan-dipakai.csv`. Pakai bila kondisinya terpenuhi dan tulis alasannya di design.md; bila tidak, ambil bentuk yang turun dari konsep.

**Gerak**
- Satu momen khas yang dikerjakan matang, bukan efek di semua tempat. Satu animator per elemen. Hanya `transform`, `opacity`, `clip-path`.
- Satu jam: ticker GSAP. Jangan `addEventListener('scroll')` atau loop `requestAnimationFrame` sendiri.
- `prefers-reduced-motion`: tanpa smooth scroll, tanpa scrub, semua isi terlihat penuh.
- Sistem yang membawa konsep punya keadaan diam (bernapas pelan) kecuali konsepnya memang tenang.

**Pemakaian**
- Tombol utama dan target sentuh minimal 44px. Fokus terlihat. Alt untuk setiap gambar bermakna.
- Operate: state nyata (memuat, kosong, galat, sukses), satu aksi utama per layar.

**Uji sebelum menyerahkan** (menggantikan daftar larangan; larangan hanya memindahkan slop ke tetangganya): bahasa dimengerti orang awam, hirarki tiap section jelas, tidak ada bentuk kosong tanpa isi, sisa halaman masih milik subjek bila hero ditutup, dan bentuk section turun dari konsep, bukan dari resep daftar bergaris. Rincian tiap uji di `references/periksa.md` (Uji tambahan), `layout.md` (Hirarki, Bukti berwujud), dan `copy.md` (Bahasa Indonesia).

**Yang dilarang dikerjakan di sini:** menyalin kode dari referensi lain tanpa memahami, menulis ulang fondasi tiap kali (pakai kit), membaca lebih dari tangkapan yang perlu.

## Peta referensi (baca per BAGIAN, jangan seluruh berkas)

Peta lengkap: `node .claude/skills/vdj/scripts/ref.mjs vdj-ui` (berkas#bagian, ukuran). Cetak hanya yang dibutuhkan langkah: `node .claude/skills/vdj/scripts/ref.mjs vdj-ui konsep#metode konsep#concept copy#bahasa` (awalan id cukup; berkas tanpa `#` = semuanya). Tidak yakin bagian mana: `ref.mjs vdj-ui --cari "kata" --isi`. Baca sekali per langkah, dalam SATU panggilan.

| Langkah | Bagian yang dibaca |
|---|---|
| 1 operate/read/mobile | `permukaan#operate`, `permukaan#read`, `permukaan#mobile`; resor/hotel/editorial: `nada-cerita` |
| 2 konsep | `konsep#metode`, `konsep#concept`, `konsep#standar`, `nyata#kapan`, `nyata#kadar`; contoh dan katalog momen hanya bila macet: `konsep#contoh`, `konsep#katalog` |
| 3 copy | `copy#suara`, `copy#bahasa`, `copy#kata`, `copy#isi`, `copy#jangkar`, `copy#mikrokopi` |
| 4 gambar | `gambar#urutan`, `gambar#aturan`; bagian perlakuan hanya saat menyeragamkan; `nyata#hal`, `nyata#ui` |
| 5 sistem seni | `warna#empat`, `warna#kontras`, `tipografi#memilih`, `tipografi#skala`, `layout#grid`, `layout#keluarga`, `layout#hirarki`, `arah-seni#aturan`; sisanya (arketipe, klaster tic AI, detail 7 dari 8, pola hero, bingkai, mobile) saat dibutuhkan |
| 6 bangun | `gerak#prinsip`, `gerak#urutan`, `gerak#reduced`, `gerak#pitfall`, `layout#mobile`; kode resep: `resep#<nomor>` hanya yang dipakai |
| 7 periksa | `periksa#alat`, `periksa#putaran`, `periksa#rubrik`, `periksa#uji`, `periksa#yang` |

Data (`data/*.csv`) dipakai skrip; jangan dibaca langsung. Tautan antar bagian ditulis `[[berkas#bagian]]` dan dicek `node .claude/skills/vdj/scripts/ref.mjs --lint`.

## Atribusi

Alur konsep, arah seni, tipografi, layout dan gerak disarikan dari skill `awwwards` dan `jury` oleh juliobsz (MIT), dan rubrik dari beberapa skill anti-slop lain (lihat `THIRD_PARTY_NOTICES.md`).
