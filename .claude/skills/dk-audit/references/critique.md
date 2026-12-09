# Putaran kritik visual (v13)

Wajib minimal 1 putaran sebelum handoff, setelah halaman berfungsi. Kamu melihat screenshot halamanmu sendiri, menilainya seperti art director, lalu memperbaikinya.

## Langkah
1. `python3 SKILLS/dk-audit/scripts/tastecheck.py build/ --out taste/` (app: tambah `--app`, semua `[data-nav]` diklik dan tiap layar difoto). Script memberi saran terukur T1-T6 dan menyimpan screenshot.
2. **Buka screenshot-nya sebagai gambar** (alat baca gambar, mis. Read pada .png). Lihat 1280 dulu, lalu 390 (app: tiap layar). Jangan menilai dari kode.
3. Isi tabel rubrik di bawah. Setiap skor harus menyebut apa yang terlihat ("judul 56px kalah oleh kartu harga yang sama besar").
4. Tulis 3 perbaikan paling berdampak, urut dari yang paling terlihat. Contoh: "perbesar judul ke --text-display dan pendekkan jadi 6 kata", "ganti 3 kartu program dengan resep S1", "tambah pola kontur di bagian jadwal".
5. Terapkan, ambil screenshot lagi, nilai ulang. Ulangi jika skor < 9/12 atau ada kriteria bernilai 0 (maks 3 putaran).
6. Laporkan skor sebelum dan sesudah tiap putaran + apa yang diubah.

## Rubrik taste (0 / 1 / 2 per kriteria, total 12)
| # | Kriteria | 0 | 1 | 2 |
|---|---|---|---|---|
| K1 | Hierarki | Tidak jelas mana yang dibaca dulu | Jelas di hero, kabur di bagian lain | Tiap layar punya satu elemen dominan, urutan baca jelas |
| K2 | Kontras ukuran | Semua judul mirip besar (rasio < 3) | Display cukup besar tapi anak tangga terlalu banyak | Lompatan dramatis (rasio >= 4 desktop / 2,2 mobile), 3-4 ukuran saja |
| K3 | Kepadatan + ritme | Jarak seragam di mana-mana, atau sesak | Ada variasi tapi bagian lapang berderet | Ketat di dalam grup, lega di antara bagian, selang-seling padat/lapang, latar berganti |
| K4 | Kekhasan | Bisa jadi situs industri apa pun bila logo dihapus | Ada satu ide khas tapi kecil/tersembunyi | Signature visual langsung terlihat di layar pertama dan terhubung ke industri |
| K5 | Aset + kedalaman | Bagian teks saja, kotak abu-abu, ikon generik | Ada aset di hero saja | Tiap bagian punya jangkar visual; pola/tekstur/objek satu keluarga; permukaan berlapis |
| K6 | Rasa akhir | Ada yang terlihat rusak/janggal (tumpang tindih, teks yatim, perataan meleset) | Rapi tapi aman/datar | Rapi dan ada momen yang membuat berhenti melihat |

Lulus taste: >= 9/12 dan tidak ada 0. Ini terpisah dari Hard-Fail dan rubrik 12 kriteria: halaman harus lulus ketiganya.

## Rubrik Awwwards (jalur flagship, wajib; boleh dipakai di jalur lain)
Juri Awwwards menilai 1-10 per kriteria dengan bobot Design 40%, Usability 30%, Creativity 20%, Content 10%. Nilai dari bukti, bukan dari kode:
`observe.py landing.html --video --out <proyek>/audit-observe` lalu lihat `desktop-fold.png`, `mobile-fold.png`, `desktop-full.png`, dan **`scroll-sheet.png`** (16 frame rekaman scroll). Motion tidak bisa dinilai dari screenshot statis.

| Kriteria | Bobot | 9-10 | 6-7 | <= 4 |
|---|---|---|---|---|
| Design | 40% | Art direction satu suara (foto, tipe, warna, gerak); skala tipe dramatis; tiap layar bisa jadi poster | Rapi dan konsisten, tapi bisa ditukar dengan merek lain di kategori sama | Template; kartu seragam; foto mentah campur aduk |
| Usability | 30% | Navigasi jelas walau sinematik; CTA terlihat di tiap adegan; mobile sama kuatnya; reduced-motion layak; cepat | Adegan menghalangi sesekali (scroll-jacking terasa, teks terbaca terlambat) | Konten tersembunyi di balik animasi; mobile rusak |
| Creativity | 20% | Ada adegan yang belum pernah dilihat di kategori ini, dan maknanya datang dari brand | Adegan dari scenes.csv dipakai dengan benar tapi tanpa pelintiran brand | Efek ditempel tanpa alasan |
| Content | 10% | Copy spesifik, bersuara, menjawab pertanyaan 3 detik; foto nyata | Benar tapi generik | Kata klise, data karangan |

Skor = 0,4 D + 0,3 U + 0,2 Cr + 0,1 Co. Target jalur flagship: **>= 7,5** dan tidak ada kriteria < 6. Tulis per kriteria: skor, bukti (frame mana di scroll-sheet / screenshot mana), satu perbaikan. Bandingkan dengan `scroll-sheet.png` referensi rasa dari RESEARCH.md: bila referensi jelas lebih hidup di frame yang sebanding, Creativity dan Design tidak boleh >= 8.

## Pertanyaan pemandu saat melihat screenshot
- Tutup logonya: apakah masih tahu ini bengkel/bimbel/skincare/RT? Kalau tidak, signature-nya belum cukup.
- Sipitkan mata: apakah ada satu bentuk yang paling menonjol per layar? Apakah halaman terlihat seperti tumpukan kotak dengan berat yang sama?
- Gulir cepat: apakah warna latar berganti, atau satu warna dari atas sampai bawah?
- Di 390: apakah judul masih terasa besar, atau menyusut jadi seukuran teks biasa?
- Apakah ada bagian yang sebenarnya hanya daftar teks yang bisa dijadikan tabel, nomor raksasa, atau grafik?

## Kesalahan yang sering muncul pada percobaan pertama
- Judul 40-56px dengan body 16px: rapi tapi datar. Naikkan ke display.
- Semua kartu radius dan bayangan sama: tidak ada lapisan. Beri satu permukaan gelap atau berwarna penuh.
- Alat (kalkulator, form) benar tapi tampil seperti formulir pajak: beri angka hasil ukuran display dan bingkai objek (nota, tiket, kartu).
- Ikon 24px sebagai satu-satunya visual di bagian fitur: ganti dengan objek SVG atau nomor raksasa.
