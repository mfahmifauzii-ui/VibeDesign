# Komponen dan pustaka luar

Pustaka UI luar adalah **sumber pola dan rasa**, bukan tempelan. Mockup vdj dipratinjau sebagai HTML lewat `/site/`; pustaka React hanya dipasang bila proyek memang berjalan di React. Selain itu, amati polanya (`vdj-research/scripts/amati.mjs URL`), lalu tulis ulang sesuai konsep dan token proyek.

Status: lisensi diperiksa dari halaman resmi masing-masing pada 22 Des 2026. Syarat berubah; cek ulang sebelum proyek klien besar. Bukan nasihat hukum.

## Aturan pakai

- Tulis di `design.md`: pustaka mana, pola apa, dan alasannya.
- Satu pustaka per kebutuhan. Jangan menumpuk beberapa pustaka animasi.
- Pola tetap harus turun dari konsep; komponen jadi bukan alasan untuk melewatkan konsep.
- Gerak tunduk pada `gerak.md`: satu momen khas, reduced-motion dihormati.
- Berbayar atau tier personal-only tidak dipakai tanpa izin pengguna dan bukti bahwa ia punya lisensinya.
- Jangan menaruh sumber berbayar di repo publik atau skill yang dibagikan.

## Pustaka

Semua yang berbayar mengizinkan proyek klien, tetapi melarang menyebarkan ulang sumbernya sebagai pustaka, kit, atau template. Mockup yang diserahkan ke klien aman; menaruh kode berbayar di repo publik atau di skill yang dibagikan tidak.

| Pustaka | Lisensi (terverifikasi) | Untuk | Masuk akal bila | Tidak bila |
|---|---|---|---|---|
| Liquid Glass UI | MIT, gratis. 21 komponen WebGL2, beta v3.4, ada fallback CSS | kaca yang membiaskan latar | syarat baris glass di `data/kapan-dipakai.csv` terpenuhi | latar polos, setiap kartu, satu-satunya ide |
| EvilCharts | MIT, gratis. Recharts/ECharts, gaya shadcn, Motion | grafik animasi | data nyata yang menentukan keputusan; mode dashboard | hiasan tanpa data |
| Transitions.dev | Gratis: set inti. Pro $12/bln atau $149 seumur hidup. Klien dan komersial boleh; library dilarang disebar ulang; komentar transitions.dev di kode harus dipertahankan. Klaim jumlah tidak konsisten (66 vs 30) | pola menu, modal, toast, popover | app dengan banyak lapisan melayang | halaman statis tanpa overlay |
| BoardUI | Starter gratis (MIT). Pro $179-$449 sekali bayar, lisensi khusus: klien dan komersial boleh, sumber Pro tidak boleh disebar ulang. 105 komponen, React 19 + Tailwind 4 | rasa dan struktur dashboard | referensi hirarki dashboard | dipasang mentah sehingga semua dashboard sama |
| beUI | Pustaka publik MIT (245 komponen React). Pro $249 seumur hidup, klien boleh | satu komponen khas dari konsep | komponen animasi yang cocok dengan konsep | paket animasi di mana-mana |
| Arc UI | Gratis MIT (122 komponen + 15 blok). Pro $149/thn atau $249 seumur hidup; klien boleh, notice "Arc Pro" harus tetap, sumber Pro tidak boleh masuk MCP/generator publik | komponen via MCP | proyek React yang sudah memutuskan memakainya | mockup HTML statis |
| Kobra | Gratis: personal use saja. Berbayar $199 (individu) atau $599 (tim): komersial dan klien boleh bila kursi atas nama sendiri; sumber tidak boleh dipublikasikan | gerak dan mikro-interaksi React | hanya berbayar, hanya bila pengguna punya lisensi | tier gratis di mockup klien |
| HorizonX | Langganan $24.99-$99.99/bln. Lisensi komersial, klien boleh, proyek tetap berlisensi setelah berhenti langganan. Aset gratis tanpa langganan: non-komersial. Drops gratis: lisensi sendiri, klien boleh | kit, shader, tekstur | pengguna berlangganan dan memintanya | default; volume template tinggi |
| Bencho | **Tidak terverifikasi**: halaman lisensi dan syarat kosong. Pro €99/thn | menyetel blok dengan slider | hanya sebagai ide untuk loop revisi | menyalin kode sebelum syaratnya terbaca |

## Alur

1. Kebutuhan muncul di `research.md` atau `ux.md` (mis. grafik, overlay, dashboard).
2. Pilih pola dari tabel; bila tidak ada yang cocok, bangun dari konsep.
3. Amati bila perlu, tulis ulang dengan token proyek, uji dengan `scripts/lint.mjs`.
4. Catat pustaka, pola, alasan, dan status lisensi di `design.md`.

## Pola teramati (22 Des 2026, `amati.mjs`)

Kartu per situs ada di `vdj-research/data/referensi.csv` (industri `component-library`); katalog polanya di `mikro-interaksi.md`. Diamati dari halaman publik, tanpa menyalin sumber.

| Situs | Yang diambil | Yang tidak ditiru |
|---|---|---|
| beUI | galeri ubin hidup dengan label pil; pencarian Ctrl K; toggle suara | latar gelap dan ubin seragam sebagai satu-satunya ide |
| Liquid Glass UI | kolom tengah berbingkai garis tipis dengan titik sudut; daftar komponen sebagai teks tautan; status "Soon" dijujurkan | hero 92px dengan satu klaim besar tanpa visual produk |
| Transitions.dev | ubin dengan tombol Animate; gerak dinamai kata kerja | tampilan putih netral Inter |
| EvilCharts | grafik nyata sebagai hero yang memudar; label slug mono; batang berarsir | palet pastel berkontras rendah; halaman satu layar |
| BoardUI | komponen di layar nyata dengan data masuk akal; demo token | Inter 72px dan kartu putih seragam; maskot |
| Bencho | blok yang bisa disetel langsung; bukti sosial berupa angka dan logo | menyalin kode (lisensi belum terbaca) |
| Arc UI | data nyata di komponen (tarif, rentang tanggal, "unavailable nearby"); aksen biru hanya di pilihan | banner diskon di atas nav |
| Kobra | sidebar dikelompokkan menurut tugas (Form controls, Overlays, Feedback) | tier gratis personal-only di mockup klien |
| HorizonX | tekstur ditunjukkan di atas foto nyata dengan nama efek; nav pil melayang | pop-up cookie menutup isi; ubin blur sebelum termuat |

Tangkapan dan kartu mentah ada di scratchpad sesi dan tidak disimpan di repo.
