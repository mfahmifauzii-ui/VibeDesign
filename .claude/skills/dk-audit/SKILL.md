---
name: dk-audit
description: Anti-slop audit, hard-fail check, rubric scoring, and visual taste critique. Use when user asks for audit, review, critique, cek, audit, nilai, kurang apa, kenapa jelek, kurang menarik, datar, anti-slop, hard-fail, or at the end of any build before handoff. Use when validating a design against accessibility, completeness, and visual quality. Do NOT trigger for starting a new design.
---

# DK Audit - Hard-Fail + Rubrik + Kritik Taste

Tiga gerbang, semuanya wajib lolos sebelum serah terima:
1. **Hard-Fail** = 0 TRUE (kebenaran: hal yang akan ditabrak pengguna).
2. **Rubrik** 12 kriteria >= 8,5/10 (kelengkapan + kualitas, dengan bukti).
3. **Taste** >= 9/12 setelah minimal satu putaran kritik visual (terlihat dirancang, bukan sekadar benar).

## Jalankan alatnya
```
python3 SKILLS/dk-audit/scripts/scan.py build/ --out audit-scan.md          # statis: HF1-3, HF5, HF6 (sebagian), slop S1-S4, saran TK, peringatan AI-slop W1-W11 dan W14 (catatan proses bocor jadi copy), kecocokan font HF8/W12/W13 (membaca MASTER.md), gerbang proses HF9-HF14
python3 SKILLS/dk-audit/scripts/shotcheck.py build/ --click --out shots/    # browser 1280+390: OVF CLIP REP CON TAP DEAD
python3 SKILLS/dk-audit/scripts/shotcheck.py build/ --stress --out shots/   # teks panjang (LONG) + dir=rtl (RTL, RTL-ADVICE), *-long.png / *-rtl.png
python3 SKILLS/dk-audit/scripts/tastecheck.py build/ --out taste/           # sinyal taste T1-T7 + screenshot (app: --app); T7 = ritme berulang
python3 SKILLS/dk-audit/scripts/diversity.py projA/landing.html projB/landing.html projC/landing.html   # kemiripan antarhalaman (monoton lintas proyek)
```
- Exit 2 dari script browser = Playwright/browser tidak ada: cek itu UNVERIFIED, bukan PASS.
- Scanner tidak melihat semuanya: HF7 selalu manual; kontras di atas gambar/gradien UNVERIFIED; panel tertutup tidak diklik.
- TK (hex/px mentah di luar token) adalah saran, bukan Hard-Fail. Perbaiki nilai yang berulang; biarkan nilai art/komposisi sekali pakai.

## Hard-Fail
| ID | Gagal bila | Verifikasi |
|----|-----------|--------|
| HF1 | Section utama di bawah hero berisi 3+ kartu ikon identik dan tidak ada yang lain | scan HF1 / shot REP |
| HF2 | Dua section berturut-turut dengan pola grid + kartu + CTA yang sama | scan HF2 / shot REP |
| HF3 | Metrik, testimoni, rating, saldo, atau nomor registrasi terlihat nyata tapi tanpa sumber dan tanpa label "contoh" | scan HF3 + baca copy |
| HF5 | Tombol, filter, tab, atau kontrol keranjang tidak melakukan apa-apa | scan HF5 + shot DEAD |
| HF6 | Kontras < 4,5:1 (3:1 teks besar), atau target sentuh < 44x44 di layar sentuh | shot CON/TAP |
| HF7 | Input uang tanpa pemisah ribuan, atau alur berisiko (bayar, transfer, checkout) tanpa konfirmasi + total | ketik 1000000; jalani alurnya |
| HF8 | Font judul berkelas serif padahal MASTER.md `Serif-policy: forbidden` (segmen dari dk-typography/data/font-context.csv) | scan.py HF8; perbaiki dengan suara dari fontpick.py |
| HF9 | Halaman tanpa gerak: < 3 `transition`, tanpa animasi masuk (`@keyframes` / `animation` / IntersectionObserver), atau tanpa blok `prefers-reduced-motion` | scan.py HF9; terapkan MASTER.md bagian 9 |
| HF10 | MASTER.md masih berisi placeholder `(isi ...)` | scan.py HF10 |
| HF11 | Tidak ada elemen dengan `data-signature` | scan.py HF11 |
| HF12 | RESEARCH.md tidak ada, belum diisi, atau kompetitor bertingkat sumber valid kurang dari 3 (jalur menengah: 1) | scan.py HF12 |
| HF13 | MASTER.md bagian 2 punya kurang dari 3 baris `Keputusan konten/layout/motion: ... <- bukti: ...` (jalur menengah: 1) | scan.py HF13 |
| HF14 | Kurang dari 2 gambar nyata (`<img>`, `<video>`, background url; jalur menengah: 1), path gambar rusak, atau `<img>` tanpa alt; dibebaskan hanya oleh `Foto: tidak diperlukan - <alasan>` di MASTER.md bagian 8 | scan.py HF14; `assets.py check` |
| HF16 | Jalur flagship: tidak ada `data-scene` + gerak terikat scroll (ScrollTrigger scrub, Motion `scroll()`, `animation-timeline`, sticky stage), gambar pertama `loading=lazy`, `<video>` tanpa poster, gambar lokal > 600 KB atau video > 6 MB | scan.py HF16; lalu `observe.py` ke halaman sendiri dan bandingkan baris 'Adegan scroll' dengan referensi |

Laporkan tiap HF sebagai TRUE / FALSE / UNVERIFIED dengan file:line atau apa yang diklik. Data contoh mockup (angka, ulasan, nomor BPOM/NIB/halal) boleh bila diberi label "contoh" di dekatnya atau satu catatan "data contoh" yang terlihat.

Jalur flagship: HF12 menuntut >= 1 kompetitor observed + >= 2 blok `### Referensi N:` observed (Evidence + `Motion & micro-animation` + `- Adegan:`); HF15 cukup 1 kompetitor langsung.

Jalur penuh: HF12 juga gagal bila kurang dari 2 kompetitor berstatus `observed` dengan folder `Evidence:` (evidence.json status ok + screenshot) atau RESEARCH.md punya < 3 keluhan pengguna bersumber. HF9-HF14 hanya berlaku untuk halaman yang dibangun lewat pipeline (MASTER.md di dalam `design-system/<slug>/`); baris `- Jalur: menengah` di MASTER.md menurunkan ambang HF12-HF14 seperti di tabel.

Peringatan teks proses: W14 menandai kata seperti benchmark, kompetitor, source level, signature visual, hard-fail yang tampil sebagai teks halaman. Itu catatan riset/skill, bukan copy untuk pengunjung; pindahkan ke RESEARCH.md/MASTER.md (kata "benchmark" yang memang bermakna produk, mis. uji performa, boleh dipertahankan dengan alasan).
Peringatan kecocokan font: W12 serif di segmen `conditional` tanpa `Serif-reason`; W13 font judul berbeda dari Display MASTER.md tanpa `Font-change-reason`.

## Rubrik (12 x 0 / 0,5 / 1; lulus >= 10,5 = 8,5/10)
1 Kekhasan industri - 2 Jawaban pertanyaan 3 detik - 3 Kejujuran bukti - 4 Warna, permukaan, kedalaman - 5 Tipografi (skala dramatis, tabular-nums) - 6 Ritme + komposisi (resep, anti-monoton) - 7 Copy + mikroteks - 8 Aset visual (tidak ada bagian kosong, satu keluarga aset) - 9 Gerak bermakna + reduced motion - 10 Responsif, target sentuh, aksesibilitas - 11 Konsistensi token - 12 Fungsi nyata, state, kelengkapan layar.
HF yang TRUE membatasi kriterianya di 0 (HF1/2->6, HF3->3, HF5/7->12, HF6->10). Slop S1->4, S2->8, S3->5, S4->7. Jangan beri 1 tanpa bukti.

## Peringatan AI-slop
`references/slop-patterns.md` memuat 23 pola yang membuat halaman AI terlihat sama (krem+serif+terakota, blob, teks bergradasi, eyebrow di setiap judul, pita stat 100+, kotak ikon, jendela 3-titik palsu, kata klise, section berbentuk sama...). scan.py menandai 12 (W1-W11 dan W14), tastecheck menandai ritme (T7), sisanya manual. Peringatan tidak menggagalkan gerbang, tetapi target serah terima <= 2 kode W dan 0 T7; sebutkan yang tersisa dan alasannya.

## Kemiripan lintas proyek
`scripts/diversity.py` membandingkan beberapa halaman jadi (atau keluaran `search.py --design-system` untuk beberapa brief dengan `--briefs`): palet, font, bentuk/urutan section, radius, dan (bila Playwright ada) screenshot. Pasangan dengan kemiripan >= 0,75 ditandai MIRIP; exit 1 bila ada. Pakai sebelum serah terima beberapa proyek atau setelah mengubah data variasi.

## Putaran kritik visual (wajib, >= 1)
Baca `references/critique.md`. Versi singkat: jalankan tastecheck.py, **buka screenshot sebagai gambar dan lihat**, nilai K1 Hierarki, K2 Kontras ukuran, K3 Kepadatan + ritme, K4 Kekhasan (signature), K5 Aset + kedalaman, K6 Rasa akhir (masing-masing 0/1/2), tulis 3 perbaikan berdampak terbesar, terapkan, foto ulang, nilai ulang. Laporkan skor sebelum/sesudah.

## Rubrik Awwwards (jalur flagship)
Setelah gerbang lain lolos: `observe.py <landing.html> --video --out <proyek>/audit-observe`, lihat `scroll-sheet.png` + screenshot, nilai Design 40 / Usability 30 / Creativity 20 / Content 10 (`references/critique.md`). Lulus flagship = >= 7,5 dan tidak ada kriteria < 6.

## Format laporan
Hard-Fail: HF1 FALSE, HF3 FALSE, HF5 FALSE (shot --click 0 DEAD), HF7 FALSE (ketik 1000000 -> 1.000.000; dialog konfirmasi menampilkan total) ...
Rubrik: 1=1, 2=1, 3=1, ... jumlah 11/12 = 9,2/10
Taste: putaran 1 = 7/12 (K2=0: h1 40px; K5=1) -> perbaikan: ... -> putaran 2 = 10/12
Putusan: PASS / FAIL (alasan) + daftar perbaikan.

## Checklist sebelum serah terima
[ ] scan.py exit 0, shotcheck.py exit 0 (atau setiap temuan dijelaskan)  [ ] HF7 dijalani manual  [ ] tidak ada HF8; `--stress` bersih bila halaman diterjemahkan atau RTL
[ ] taste >= 9/12 dengan bukti screenshot; signature terlihat di layar pertama pada 1280 dan 390
[ ] state loading/empty/error/success bisa dicapai  [ ] data contoh diberi label
Jangan mengklaim cek yang tidak dijalankan.
