# Komponen dan pustaka luar

Pustaka UI luar adalah **sumber pola dan rasa**, bukan tempelan. Mockup vdj dipratinjau sebagai HTML lewat `/site/`; pustaka React hanya dipasang bila proyek memang berjalan di React. Selain itu, amati polanya (`vdj-research/scripts/amati.mjs URL`), lalu tulis ulang sesuai konsep dan token proyek.

Status: daftar ini dari rekomendasi pihak ketiga (Des 2026). Jumlah komponen, harga, dan lisensi **belum diverifikasi**. Cek halaman lisensi sebelum memasang atau menyalin kode, terutama untuk mockup klien.

## Aturan pakai

- Tulis di `design.md`: pustaka mana, pola apa, dan alasannya.
- Satu pustaka per kebutuhan. Jangan menumpuk beberapa pustaka animasi.
- Pola tetap harus turun dari konsep; komponen jadi bukan alasan untuk melewatkan konsep.
- Gerak tunduk pada `gerak.md`: satu momen khas, reduced-motion dihormati.
- Lisensi personal-only atau berbayar tidak dipakai di mockup klien tanpa izin pengguna.

## Pustaka

| Pustaka | Untuk | Masuk akal bila | Tidak bila | Catatan |
|---|---|---|---|---|
| Transitions.dev (transitions.dev) | cara menu, modal, toast, dan popover membuka | app/dashboard yang punya banyak lapisan melayang; transisi perlu satu keluarga | halaman statis tanpa overlay | ambil durasi, easing, dan origin-nya; tulis ulang dengan Motion. Sebagian gratis (klaim 51 dari 66) |
| EvilCharts (evilcharts.com) | grafik yang menggambar dirinya | data nyata dan angkanya menentukan keputusan; mode dashboard | hiasan tanpa data; angka rekaan | ikuti skill `dataviz` untuk warna dan legenda. React |
| BoardUI (boardui.com) | kit dashboard (klaim 105 komponen) | referensi struktur layout dan hirarki dashboard | dipasang mentah sehingga semua dashboard sama | amati sebagai rasa; gratis + Pro |
| Bencho (bencho.dev) | menyetel satu blok dengan slider lalu menyalin | fase revisi: jarak, radius, bayangan, ritme | menggantikan keputusan konsep | pakai idenya di loop revisi; nilai akhir masuk token |
| Liquid Glass UI (liquidglass.onemorethink.dev) | kaca yang membiaskan latar di belakangnya | syarat di `data/kapan-dipakai.csv` (baris glass) terpenuhi: ada isi di belakang, lapisan melayang atau konsep bahan tembus pandang | latar polos, setiap kartu, atau satu-satunya ide | cek kontras AA di 1280 dan 390; turunkan efek di mobile; pastikan ada fallback tanpa dukungan |
| beUI (beui.dev) | referensi animasi komponen (klaim 244) | satu komponen khas yang cocok dengan konsep | memakai banyak animasi sekaligus | risikonya tampilan "animasi ada di mana-mana"; ambil satu, bukan paket |
| Arc UI (uiarc.dev) | komponen lewat MCP | proyek React yang sudah memutuskan memakainya | mockup HTML statis | pasang MCP hanya atas izin pengguna |
| Kobra (kobra.systems) | gerak dan suara bawaan | proyek personal | mockup klien | lisensi personal use; suara hanya bila diminta |
| HorizonX (horizonx.so) | kit, shader (berbayar) | pengguna sudah berlangganan dan memintanya | default | volume template tinggi, mudah seragam |

## Alur

1. Kebutuhan muncul di `research.md` atau `ux.md` (mis. grafik, overlay, dashboard).
2. Pilih pola dari tabel; bila tidak ada yang cocok, bangun dari konsep.
3. Amati bila perlu, tulis ulang dengan token proyek, uji dengan `scripts/lint.mjs`.
4. Catat pustaka, pola, alasan, dan status lisensi di `design.md`.
