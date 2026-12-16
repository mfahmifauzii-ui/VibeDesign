---
name: dk-competitor
description: Competitor and reference research on UI, layout, motion, typography pairing, stack, keywords and content structure, with a follow / adapt / do-not-follow verdict. Use when user asks for competitor research, riset kompetitor, bandingin, referensi, contoh website, awwwards, mobbin, or when starting a new project that needs differentiation. Use before concept brief. Do NOT trigger for pure execution without research.
---

# DK Competitor - Riset Referensi

## Tujuan
Belajar dari cara kompetitor MEMBANGUN situs atau app mereka, lalu memutuskan apa yang diikuti dan apa yang tidak. Bukan mencari kelemahan atau keluhan pengguna. Hasilnya harus membuat desain baru lebih tajam, bukan lebih kaku.

## Yang dicatat per kompetitor
1. Struktur konten: urutan section, headline, CTA, apa yang ditaruh di layar pertama, apa yang sengaja tidak ditampilkan.
2. Layout: grid, hierarki, kerapatan, whitespace, pola navigasi, perilaku di mobile.
3. UI Craft: permukaan, radius, warna, gaya ikon, perlakuan foto/ilustrasi.
4. Motion: transition, keyframes, pustaka animasi, efek saat scroll dan hover, adegan scroll (sticky stage + jumlah elemen scrub), View Transitions, teks per huruf (hasil ukur observe.py; bahan baris baru `dk-motion-charts-icons/data/scenes.csv`), apa yang terasa hidup dan apa yang mati.
5. Tipografi: font judul + body, pairing, kelas font, rasio h1/body, kebiasaan huruf kapital dan ketebalan.
6. Cara membangun (stack): framework/CMS, pustaka animasi, JSON-LD, hasil `Stack` di observed.md.
7. Keyword: title, meta description, H1/H2, label navigasi, teks CTA, bahasa; kata apa yang dipakai kompetitor untuk menyebut dirinya.
8. Penilaian: Ikuti | Adaptasi | JANGAN ikuti, per aspek, dengan satu kalimat alasan. Bagian yang jelek, ketinggalan zaman, atau merusak rasa merek ditandai JANGAN ikuti supaya tidak ikut tersalin.
Pain point, user flow, dan keluhan pengguna tidak wajib. Catat hanya bila benar-benar terlihat dan berguna.

## Rangkuman (keluaran)
- Pola yang layak diikuti atau diadaptasi (dengan sumbernya).
- Pola yang JANGAN diikuti, beserta alasannya. Tidak ada jumlah wajib.
- Peta pasangan font: apa yang dipakai kompetitor, kelas mana yang belum dipakai siapa pun (masukkan ke `dk-typography/scripts/fontpick.py --competitor`).
- Keyword dan nada bahasa yang konsisten di segmen.
Ini bahan masukan, bukan pagar: pembeda boleh datang dari brief pengguna atau referensi lain selama ditulis sebagai `Keputusan ... <- bukti: ...`.

## Tingkat sumber (wajib di setiap temuan)
- observed: situs/app nyata dibuka di sesi ini. Catat URL + tanggal cek.
- user-provided: dari screenshot, tautan, video, atau catatan pengguna.
- memory-unverified: dari pengetahuan model saja. Bisa usang atau salah.

## Kedalaman minimum (diperiksa scan.py HF12)
| | Jalur penuh | Jalur menengah |
|---|---|---|
| Kompetitor | >= 3 di industri yang sama (rujukan lintas industri boleh tambahan) | 1-2 |
| Bukti observasi | >= 2 kompetitor `observed` dengan folder Evidence (observe.py) | tidak wajib |
| Keputusan ber-bukti di MASTER.md | >= 3 | >= 1 |
- Tulis di `RESEARCH.md` (dibuat oleh `search.py --persist`), satu blok per kompetitor dengan baris `Source level:`.
- Cari kompetitor lewat WebSearch (kueri industri + wilayah), buka situsnya, dan amati dengan observe.py.
- Referensi motion/desain yang bukan kompetitor langsung (mis. video yang dikirim pengguna, konsep Dribbble) boleh dicatat sebagai `Jenis: artikel` atau konteks; tidak dihitung sebagai kompetitor.

## Amati, jangan mengingat
Riset berarti melihat situs nyata, dengan bukti di disk. Membaca cuplikan hasil pencarian atau mengingat dari memori BUKAN observed.
```
python3 SKILLS/dk-competitor/scripts/observe.py URL1 URL2 URL3 --out research/ --video
```
Per situs, script menulis `research/<slug>/`: screenshot desktop + mobile (fold dan penuh), `evidence.json`, `observed.md`, dan opsional `scroll.webm`. Yang diukur: urutan dan tinggi section beserta judulnya, jumlah gambar/svg/kartu/tombol per section; headline, teks CTA, navigasi, harga yang tampil; font, rasio h1/body, warna, kosakata radius dan bayangan; motion (aturan CSS transition/animation, nama keyframe, deteksi GSAP/Lottie/Framer/AOS/Lenis, elemen yang muncul saat scroll) dan **micro-interaction hover** (properti terhitung yang berubah saat hover, beserta transition-nya); overflow mobile, ukuran h1, sticky bar bawah. Termasuk `Stack` (framework, CMS, pustaka) dan `Keyword/SEO` (title, description, hreflang, JSON-LD). Buka PNG-nya dan LIHAT, lalu salin fakta dari `observed.md` ke RESEARCH.md (`Evidence:`, struktur konten, layout, motion, stack, keyword).
- Situs diblokir (exit 2, status blocked): tulis `Source level: memory-unverified` + `Blocked-reason: <error nyata>`; jangan pernah disajikan sebagai observed.
- Keputusan: MASTER.md bagian 2 `Keputusan konten / layout / motion: ... <- bukti: <kompetitor + file atau URL>`. Layout dan konten datang dari sini; resep dk-core hanya cadangan.

## Cara riset (pilih yang pertama berlaku)
0. Pilih kompetitor yang SEJENIS (v17.1): situs bisnis yang menjual layanan yang sama. Direktori (Fresha), agregator, portal (properti, apartemen), dan artikel daftar bukan kompetitor; boleh dicatat sebagai konteks dengan `Jenis: direktori|artikel`. Tiap blok kompetitor wajib punya baris `Jenis: langsung|direktori|artikel`; scan.py HF15 hanya menghitung `langsung` yang halamannya memuat kata kunci industri.
1. Browser tersedia: jalankan observe.py pada 3-5 produk nyata. Tingkat = observed (hanya dengan folder Evidence).
2. Tanpa browsing, pengguna bisa membantu: minta sekali 3 nama/tautan/screenshot kompetitor. Tingkat = user-provided.
3. Keduanya tidak ada: tulis maksimal 3 kompetitor dari ingatan, tingkat = memory-unverified, dan sampaikan ke pengguna dalam satu kalimat. Perlakukan penilaian sebagai hipotesis yang harus divalidasi, bukan fakta.
4. Jalur Ringkas (dk-core): lewati skill ini.
Isi references/competitor-template.md per kompetitor. Jangan mengarang angka (biaya, rating, jumlah pengguna) untuk kompetitor.

## Kontrak keluaran
- Tempel ke MASTER.md bagian 2 dengan `Research status:` diisi tingkat sumber terendah yang dipakai (observed > user-provided > memory-unverified), atau `skipped-by-user` + alasan.
- Riset memory-unverified TIDAK memblokir build, tetapi Signature Move wajib dibenarkan oleh brief pengguna, bukan hanya oleh tebakan.
- Jangan menyajikan temuan tebakan sebagai fakta observasi.

## Penanganan gagal
- Bila situs memblokir akses, katakan dan turunkan tingkat sumber untuk kompetitor itu.
- Bila kompetitor bukan dari industri yang sama, jelaskan kenapa ia rujukan lintas industri (mis. alur checkout e-commerce dipakai untuk top-up fintech).
