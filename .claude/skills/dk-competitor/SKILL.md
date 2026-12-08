---
name: dk-competitor
description: Competitor and reference research in 4 dimensions plus a typography map. Use when user asks for competitor research, riset kompetitor, bandingin, referensi, contoh website, awwwards, mobbin, or when starting a new project that needs differentiation. Use before concept brief. Do NOT trigger for pure execution without research.
---

# DK Competitor - Protokol Riset 4D

## Kenapa ada
Riset permukaan membuat UI menyalin klise. Protokol ini memaksa pembeda yang nyata.

## 4 + 1 dimensi (wajib per kompetitor)
Untuk SETIAP 3-5 produk/situs nyata, catat KEEMPATNYA (+ tipografi bila font akan dipilih):

1. Pain Point: hambatan emosi / biaya / waktu / risiko yang membuat pengguna batal atau ragu. Harus spesifik: "Biaya transfer antarbank baru terlihat di akhir alur", BUKAN "pengguna bingung".
2. User Flow: urutan langkah nyata dari masuk sampai tujuan, termasuk cabang, konfirmasi, jalan keluar/batal. Contoh: Pilih rekening -> input nominal -> cek biaya -> konfirmasi PIN -> struk.
3. UI Craft: layout, hierarki, permukaan/gradien/mesh, elevasi/bayangan, radius, tipografi/angka, gaya ikon (linear/duotone/broken/filled/ilustrasi).
4. UX Micro-Mechanics: interaksi kecil yang membuatnya terasa nyata: format input (pemisah ribuan), picker (rekening/tujuan dengan info), pilihan tabs vs segmented, validasi inline, loading berlabel, empty state dengan jalan keluar, kejelasan struk/konfirmasi.
5. Typography: keluarga judul + body, kelas (google-fonts.csv), rasio h1/body, kebiasaan huruf kapital/ketebalan. Sumber: `dk-revamp/scripts/sitescan.py URL --fonts-only` (observed) atau screenshot (user-provided). Keluarannya peta tipe: kelas mana yang sudah dimiliki segmen, kelas yang diizinkan mana yang belum dipakai siapa pun. Masukkan ke `dk-typography/scripts/fontpick.py --competitor`.

## Peta pembeda (keluaran wajib)
- 3 klise yang dihindari: pola seragam yang membuat produk terlihat seperti salinan kategori. Dilarang menjadi struktur utama. Contoh fintech: (1) hero gradien ungu-biru + 3 kartu ikon seragam, (2) bottom sheet untuk segalanya, (3) saldo / testimoni palsu.
- 2 celah (pembeda): kebutuhan nyata yang diabaikan atau dipersulit kompetitor. Ini menjadi alur UX atau Signature Move. Contoh: (1) transparansi biaya sejak awal, (2) picker rekening dengan saldo + 4 digit terakhir.

## Tingkat sumber (wajib di setiap temuan)
Skill ini TIDAK punya file data kompetitor. Setiap temuan wajib membawa satu tingkat sumber:
- observed: kamu membuka situs/aplikasi nyata di sesi ini. Catat URL + tanggal cek.
- user-provided: dari screenshot, tautan, atau catatan yang diberikan pengguna.
- memory-unverified: dari pengetahuan model saja. Bisa usang atau salah.

## Kedalaman minimum (diperiksa scan.py HF12)
| | Jalur penuh | Jalur menengah |
|---|---|---|
| Kompetitor | >= 3 di industri yang sama (1 rujukan lintas industri boleh sebagai tambahan) | 1-2 |
| Bukti observasi | >= 2 kompetitor `observed` dengan folder Evidence (observe.py) | tidak wajib |
| Suara pengguna | >= 3 keluhan bersumber URL | tidak wajib |
| Keputusan ber-bukti di MASTER.md | >= 3 | >= 1 |
- Tulis di `RESEARCH.md` (dibuat oleh `search.py --persist`), satu blok per kompetitor dengan baris `Source level:`.
- Pain Point harus spesifik dan dapat dicek ("biaya admin baru muncul di langkah 4"). User Flow minimal 5 langkah termasuk cabang batal. UI Craft menyebut radius, kerapatan, permukaan, ikon, dan ukuran judul. Micro-Mechanics menyebut format input, picker, validasi, dan state.
- Cari kompetitor lewat WebSearch (kueri industri + "Indonesia" bila pasar lokal), buka tiap situs lewat WebFetch dan, untuk font + warna, `sitescan.py URL --fonts-only`. Catat URL dan tanggal untuk tingkat `observed`.
- Tutup dengan peta pembeda: 3 klise, 2 celah, peta tipografi. 3 klise + 2 celah itulah yang masuk MASTER.md bagian 2 dan menentukan Signature Move.
- Jalur Ringkas boleh melewatkan skill ini; Jalur Menengah memakainya dalam versi ringan; Jalur Penuh tidak boleh melewatkannya.

## Amati, jangan mengingat
Riset berarti melihat situs nyata, dengan bukti di disk. Membaca cuplikan hasil pencarian atau mengingat dari memori BUKAN observed.
```
python3 SKILLS/dk-competitor/scripts/observe.py URL1 URL2 URL3 --out research/ --video
```
Per situs, script menulis `research/<slug>/`: screenshot desktop + mobile (fold dan penuh), `evidence.json`, `observed.md`, dan opsional `scroll.webm`. Yang diukur: urutan dan tinggi section beserta judulnya, jumlah gambar/svg/kartu/tombol per section; headline, teks CTA, navigasi, harga yang tampil; font, rasio h1/body, warna, kosakata radius dan bayangan; motion (aturan CSS transition/animation, nama keyframe, deteksi GSAP/Lottie/Framer/AOS/Lenis, elemen yang muncul saat scroll) dan **micro-interaction hover** (properti terhitung yang berubah saat hover, beserta transition-nya); overflow mobile, ukuran h1, sticky bar bawah. Buka PNG-nya dan LIHAT, lalu salin fakta dari `observed.md` ke RESEARCH.md (`Evidence:`, `Konten & urutan section`, `Motion & micro-animation`).
- Situs diblokir (exit 2, status blocked): tulis `Source level: memory-unverified` + `Blocked-reason: <error nyata>`; jangan pernah disajikan sebagai observed.
- Suara pengguna: `## Suara pengguna` di RESEARCH.md butuh >= 3 keluhan nyata dengan URL sumber (App Store / Play Store / G2 / Google Maps / forum, lewat WebSearch + WebFetch). Tiap keluhan menyebut bagaimana ia mengubah desain.
- Keputusan: MASTER.md bagian 2 `Keputusan konten / layout / motion: ... <- bukti: <kompetitor + file atau URL>`. Layout dan konten datang dari sini; resep dk-core hanya cadangan.

## Cara riset (pilih yang pertama berlaku)
0. Pilih kompetitor yang SEJENIS (v17.1): situs bisnis yang menjual layanan yang sama. Direktori (Fresha), agregator, portal (properti, apartemen), dan artikel daftar bukan kompetitor; boleh dicatat sebagai konteks dengan `Jenis: direktori|artikel`. Tiap blok kompetitor wajib punya baris `Jenis: langsung|direktori|artikel`; scan.py HF15 hanya menghitung `langsung` yang halamannya memuat kata kunci industri.
1. Browser tersedia: jalankan observe.py pada 3-5 produk nyata. Tingkat = observed (hanya dengan folder Evidence).
2. Tanpa browsing, pengguna bisa membantu: minta sekali 3 nama/tautan/screenshot kompetitor. Tingkat = user-provided.
3. Keduanya tidak ada: tulis maksimal 3 kompetitor dari ingatan, tingkat = memory-unverified, dan sampaikan ke pengguna dalam satu kalimat. Perlakukan 3 klise + 2 celah sebagai hipotesis yang harus divalidasi, bukan fakta.
4. Jalur Ringkas (dk-core): lewati skill ini.
Isi references/competitor-template.md per kompetitor. Jangan mengarang angka (biaya, rating, jumlah pengguna) untuk kompetitor.

## Kontrak keluaran
- Tempel ke MASTER.md bagian 2 dengan `Research status:` diisi tingkat sumber terendah yang dipakai (observed > user-provided > memory-unverified), atau `skipped-by-user` + alasan.
- Riset memory-unverified TIDAK memblokir build, tetapi Signature Move wajib dibenarkan oleh brief pengguna, bukan hanya oleh celah tebakan.
- Jangan menyajikan alur kompetitor tebakan sebagai fakta observasi.

## Penanganan gagal
- Bila situs memblokir akses, katakan dan turunkan tingkat sumber untuk kompetitor itu.
- Bila kompetitor bukan dari industri yang sama, jelaskan kenapa ia rujukan lintas industri (mis. alur checkout e-commerce dipakai untuk top-up fintech).
