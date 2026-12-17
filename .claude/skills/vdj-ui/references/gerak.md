# Gerak

Gerak memperkuat komposisi yang sudah bagus. Ia tidak menyelamatkan komposisi yang lemah. Bangun layout statis lengkap dulu dengan gerak mati.

## Prinsip

- **Satu momen khas**, dikerjakan matang. Sisanya tenang dan presisi. Dilarang "fade-up di setiap section".
- **Satu driver**: satu variabel (skrol, jam, pointer, bab) memetakan semua visual pembawa konsep, supaya selalu sepakat. Lihat `kit/resep.md` resep Driver.
- **Keadaan diam**: sistem pembawa konsep bergerak pelan saat pengunjung diam (napas gambar, titik berkedip), pada jam GSAP, berhenti di luar layar dan di reduced-motion.
- Kata kerja gerak konsisten: "naik dari mask", "mengendap", "klik seperti rana". Benda besar bergerak lebih lambat dari yang kecil. Stagger 20 sampai 80ms.
- Satu keluarga easing: `expo.out` atau `cubic-bezier(.22,1,.36,1)` untuk masuk.
- Target utama (CTA, nav, tautan karya) menjawab dalam kata kerja gerak, bukan sekadar ganti warna. Tautan utilitas (legal, sosial) boleh ganti warna saja. Tautan dalam teks tetap bergaris bawah.

## Tiap elemen satu animator

- Hanya `transform`, `opacity`, `clip-path`, uniform shader. Jangan menganimasikan layout.
- Jangan memberi CSS `transform` pada elemen yang dianimasikan GSAP (menumpuk). Atur awal lewat `gsap.set` (`yPercent`, `y`), bukan CSS.
- Jangan gabungkan `animation` CSS dengan GSAP di elemen yang sama.

## Satu jam

Semua lewat ticker GSAP: `lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0)`. Jangan `addEventListener('scroll')` atau loop rAF sendiri.

## Urutan menulis di JS (menghindari bug nyata)

1. `gsap.set(...)` semua keadaan awal dulu.
2. Baru buat tween/timeline.
3. Jangan `timeline.invalidate()` untuk tween `.from()` setelah `gsap.set`: ia merekam ulang nilai akhir dari keadaan sekarang dan elemen tetap tersembunyi.
4. Pecah teks hero huruf per huruf lewat JS sendiri; beri `aria-label` pada judul dan `aria-hidden` pada pecahan.
5. `ScrollTrigger.refresh()` pada `load`.

## Reduced motion

Tanpa smooth scroll, tanpa scrub, tanpa loader teater, semua isi terlihat penuh dan hasilnya tetap terlihat dirancang (rancang versi ini sengaja).

## Daftar resep (kode di `kit/resep.md`)

Poster: huruf naik dari mask; gambar terbuka lewat clip-path dengan isi mengendap; judul baris naik; pasangan yang berpaut (ScrollTrigger.batch); daftar indeks dengan pratinjau mengikuti kursor (desktop) dan thumbnail sebaris (sentuh); jam sebagai driver; palet berubah per bab; kerangka minggir saat skrol turun; napas saat diam; paralaks gambar penuh.

## Teater menurut skala brief

Portofolio atau peluncuran merek layak mendapat loader, adegan, transisi khas. Landing produk atau restoran mendapat kerajinan yang sama pada tipe, layout, dan gerak, tapi mungkin tanpa loader dan GL. Shader/WebGL hanya untuk subjek teknis. Loader maksimum 2,6 detik dan mencerminkan pemuatan nyata.

## Pitfall nyata

- Elemen berhenti setengah transparan: dua animator pada satu elemen.
- Judul tak muncul sama sekali: `.from()` + `invalidate()` (lihat di atas).
- Chip tetap tak terlihat: opacity 0 dari intro yang belum selesai saat ditangkap; tunggu atau tangkap setelah jeda.
- Tangkapan tinggi merusak `100svh`; selalu tangkap per layar (`shots.mjs`).
- Latar berubah tapi teks tetap: pakai variabel `--ink` di `<html>`.
