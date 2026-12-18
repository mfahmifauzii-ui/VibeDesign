---
name: vdj
description: Pintu masuk VDJ, skill untuk membuat MOCKUP klien (website, landing page, portofolio, web app, CMS, dashboard, layar mobile 390px) yang terlihat dibuat manusia, bukan AI. Use when the user asks to design, build, redesign, mockup or review any website, landing page, web app, CMS, dashboard or mobile app screen, or says vdj, buatkan mockup, desain, redesign. Memutuskan mode lalu menjalankan vdj-research, vdj-ux, vdj-ui, vdj-jury berurutan. Do NOT trigger for logo-only, slide-only or non-UI coding.
---

# vdj

Router. Tidak berisi pengetahuan desain; hanya urutan dan kapan melewati langkah. Pengetahuan ada di empat skill:

| Skill | Peran | Keluaran |
|---|---|---|
| `vdj-research` | fakta industri dan rasa dari situs nyata | `.vdj/research.md` |
| `vdj-ux` | layar, alur, state, form, navigasi | `.vdj/ux.md` |
| `vdj-ui` | konsep, copy, gambar, palet, tipografi, layout, gerak, bangun, periksa | `.vdj/design.md` + halaman |
| `vdj-jury` | skor dari kritikus buta | `.jury/<nama>/kartu-skor.md` |

Ini **mockup untuk klien**: gambar AI dan angka karangan yang masuk akal diperbolehkan. Bukan situs produksi.

## Langkah

1. **Nada (cerita atau jual).** Bila brief menyebut resor, hotel mewah, villa, wellness, fine dining, couture, atau brand yang dirasakan bukan dibeli: mode `experience` dengan `Nada: cerita` (satu ajakan, tanpa harga dan form booking di beranda; baca `vdj-ui/references/nada-cerita.md`). Toko, SaaS, promo, lead gen: `Nada: jual`. Tulis nadanya di `.vdj/design.md`.
1b. **Mode dan platform.** Dari brief: `persuade` (landing, penjualan), `experience` (portofolio, showcase), `operate` (app, CMS, dashboard), `read` (docs, artikel). Platform: `web` atau `app` (mock 390px). Bila dua hal kabur dan mengubah arsitektur (platform, siapa penggunanya, tujuan bisnis) tanya satu kali; selain itu tulis asumsi satu baris dan jalan. Buat folder proyek dengan subfolder `.vdj/`.
2. **vdj-research.** Selalu, tapi hemat: satu pencarian industri; amati situs hanya untuk `persuade`/`experience` atau bila pengguna memberi referensi. Mode `operate`: amati produk dengan pola kerja mirip.
3. **vdj-ux.** Wajib untuk `operate` dan app 390. Untuk `persuade`/`experience`: lewati skill ini kecuali ada form, booking, atau alur yang rumit; cukup tulis alur ke aksi utama di design.md.
4. **vdj-ui.** Selalu. Menulis `design.md`, membangun halaman penuh, memeriksa dengan lint dan tangkapan.
5. **vdj-jury.** Setelah vdj-ui selesai dua putaran periksa sendiri: satu kritikus buta lewat subagent. Perbaiki daftar perbaikannya sebagai satu putaran lagi di vdj-ui. Lewati hanya bila pengguna meminta cepat; katakan bahwa belum dinilai independen.
6. **Serahkan.** Ringkas: konsep satu kalimat, jalur berkas, skor kritikus (atau "skor sendiri"), asumsi dan data karangan, satu atau dua hal yang paling menaikkan kualitas. Jangan mengulang aturan.

## Aturan lintas skill

- Jangan membaca skill lain di luar langkahnya. Tiap skill membaca berkas `.vdj/` dari langkah sebelumnya.
- Jangan menulis esai di `.vdj/*.md`; tiap berkas punya batas barisnya.
- Revisi kecil (ubah warna, tambah section): langsung ke `vdj-ui` dan periksa; tidak perlu mengulang riset.
- Redesign: riset ringan, konsep baru (kebiasaan lama adalah bahan anti-pola, bukan titik awal).
- Brief yang menyebut gaya atau arah dengan kata yang bisa dikutip menang atas undian skrip.

## Yang belum teruji

Mode `operate` dan app 390 (kit `vdj-ux/kit/cms` dan `mobile390` sudah diuji komponennya; CMS React hanya bila diminta), dan kalibrasi skor kritikus untuk mockup.
