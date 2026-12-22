---
name: vdj-ux
description: Alur, layar, state, form, tabel, navigasi dan perilaku untuk mockup app, CMS, dashboard dan layar mobile 390px, plus aturan UX terpilih dari ~380 aturan (UUPM dan DK). Use when designing or reviewing an app, CMS, dashboard, admin panel, mobile screen, form, table, filter, onboarding, empty/loading/error state, navigation or any interactive flow, or when user says UX, alur, layar, state, form, navigasi. Dipanggil oleh skill vdj setelah vdj-research; hasilnya `.vdj/ux.md` dibaca vdj-ui. Do NOT use for visual style, colors or fonts (that is vdj-ui).
---

# vdj-ux

Tugas: menentukan **apa yang dilakukan pengguna di tiap layar dan apa yang terjadi di tiap keadaan**, sebelum tampilan. Wajib untuk `operate` dan app mobile. Untuk `persuade`/`experience` cukup satu halaman ringkas (alur ke aksi utama + isi wajib dari research).

Keluaran: `.vdj/ux.md` (maks 50 baris). Masukan: `.vdj/research.md`. Hemat token: cari aturan hanya untuk hal yang sedang dikerjakan, 3 sampai 5 pencarian per proyek.

## Alur

1. **Baca `.vdj/research.md`** (pengguna, tugas, aksi utama, isi wajib). Tidak ada: tulis 3 baris asumsi.
2. **Pekerjaan pengguna.** Satu kalimat: "pengguna ... supaya ...". Lalu 3 sampai 5 tugas terpenting berurut frekuensi. Tugas yang paling sering mendapat jalan terpendek.
3. **Daftar layar dan alur.** Tiap layar: tujuan, satu aksi utama, apa yang terlihat, ke mana pergi. Gambar alur utama sebagai rantai satu baris (`Masuk > Daftar > Detail > Ubah > Konfirmasi`). Maksimal 8 layar untuk mockup; sisanya disebut saja.
4. **State.** Untuk tiap layar yang memuat data: memuat, kosong, galat, sukses, dan satu keadaan tepi (daftar sangat panjang, nama panjang, offline). Tulis isinya, bukan hanya namanya (`references/state.md`).
5. **Aturan terpilih.** Jalankan `node .claude/skills/vdj-ux/scripts/ux.mjs "<kata>" [--platform web|app]` untuk hal yang relevan (form, tabel, navigasi, modal, sentuh, aksesibilitas). Salin hanya aturan yang berlaku ke ux.md, satu baris tiap aturan.
6. **Data contoh** realistis dan bervariasi: panjang nama berbeda, status campuran, satu baris panjang yang menguji potong, satu baris galat. Mockup boleh memakai data karangan yang masuk akal.
7. **Kit** bila perlu mock yang bisa jalan. Untuk beranda operate: jalankan `node .claude/skills/vdj-ux/scripts/kit.mjs cms <folder>`: menyalin kit dan memasang kerangka pola `kit/cms/pola/<id>.html` (id dari `territory.mjs --mode operate`, otomatis) ke #view-daftar, bukan dari nol. Jangan `cp`/`mv` (tidak diizinkan di aplikasi); mobile: `kit.mjs mobile390 <folder>`. Default HTML/CSS/JS biasa (hemat token, tanpa npm): `kit/cms/` (shell sidebar + header, tabel dengan state memuat/kosong/galat dan urut kolom, tab dengan panah keyboard, dialog dengan fokus kembali, toast dengan Urungkan, `UI.sheet` untuk detail item (lembar bawah di mobile), pengalih `?state=memuat|kosong|galat`; salin ke proyek, `index.html` jadi halaman utama; tiap `.view` punya `data-judul` yang mengganti `h1` saat rute berubah dan halaman mulai dari atas) dan `kit/mobile390/` (HTML 390px: bilah atas, tab bar, bottom sheet, area aman). `kit/react-cms/` (React + Vite + TS) **hanya bila pengguna eksplisit meminta React**. Setelah disalin, **vdj-ui menimpa `css/tokens.css`** dengan token dari design.md; jangan memakai token dasar apa adanya. Periksa dengan `lint.mjs` dan `shots.mjs` (halaman, atau folder `app/dist` untuk React).
8. **Tulis `.vdj/ux.md`** dengan format di bawah, lalu serahkan ke vdj-ui.

## Format `.vdj/ux.md`

```
# UX: <nama proyek>
Pekerjaan pengguna: <1 kalimat>
Tugas utama: 1) ... 2) ... 3) ...
Alur utama: A > B > C > D
Layar:
- <nama>: tujuan | aksi utama | isi | ke mana
State (per layar berdata): memuat <isi> | kosong <isi + cara mengisi> | galat <masalah + pulih> | sukses <isi>
Navigasi: <struktur, lokasi saat ini ditandai bagaimana>
Aturan terpilih: <5-8 baris dari ux.mjs>
Data contoh: <apa saja yang dikarang, termasuk satu kasus tepi>
Kit: cms | mobile390 | react-cms (hanya bila diminta) | tidak ada
```

## Aturan keras

- **Satu aksi utama per layar.** Aksi lain sekunder dan terlihat berbeda.
- **State nyata, bukan hiasan.** Tiap layar berdata punya memuat, kosong, galat. Kosong menyebut apa yang akan muncul dan cara mengisinya; galat menyebut masalah dan cara pulih.
- Maksimal 4 pilihan terlihat di satu titik keputusan; sisanya di menu. Navigasi utama maksimal 5 butir (bottom tabs 3 sampai 5).
- Lokasi saat ini selalu terlihat. Tombol kembali bisa diprediksi.
- Target sentuh 44px, ibu jari menjangkau aksi utama (app).
- Form: label terlihat, galat di dekat kolom + ringkasan untuk form panjang, tidak menghapus isian saat galat, format langsung untuk angka dan uang (`1.000.000`).
- Tabel: urut, filter, baris terpilih, paginasi atau gulir tak hingga yang jelas; kolom angka rata kanan dan `tabular-nums`.
- Modal hanya untuk tugas yang perlu menyela dan fokus terkunci (fokus masuk, Escape menutup, fokus kembali). Selain itu panel atau halaman.
- Konfirmasi untuk aksi yang tidak bisa dibatalkan; untuk yang bisa dibatalkan, beri "Urungkan" (undo) alih-alih dialog.
- Tidak ada fitur produksi palsu yang menyesatkan di mockup (pembayaran nyata, login nyata); simulasikan dengan jelas.

## Referensi

`references/state.md` (isi tiap state), `references/layar-alur.md` (layar, alur, onboarding, CMS), `references/beranda-operate.md` (7 pola beranda + kerangka di `kit/cms/pola/`; wajib dibaca untuk beranda operate), `references/form-tabel.md` (form, tabel, filter, grafik), `references/navigasi-mobile.md` (navigasi, bottom sheet, sentuh, area aman). Baca hanya yang dipakai.

## Atribusi

Aturan di `data/ux-aturan.csv` berasal dari UUPM (MIT) dan DK. Kit `react-cms` dan `mobile390` berasal dari vdj v2. Dibangun ulang dengan `scripts/bangun-data.py`.
