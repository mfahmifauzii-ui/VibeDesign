# Riset referensi: White Desert (white-desert.com) untuk Padma Hotels

- Jenis: referensi lintas industri (ekspedisi mewah Antartika), BUKAN kompetitor Padma. Tidak dihitung untuk HF15.
- Sumber: salinan situs di `C:\Users\fahmi\Downloads\white-desert.com\white-desert.com` (46 halaman HTML, 392 jpg, 33 js, 35 css). Data level: dibaca dari kode (CSS + bundel JS), tidak dijalankan di browser, jadi nilai di bawah adalah nilai kode, bukan hasil ukur.
- Lisensi: font Cardinal Classic berlabel "Trial"; foto dan teks milik White Desert. Hanya untuk dipelajari, jangan disalin.

## 1. Isi dan struktur (ringkas)

- Nav pendek: Experience, Operation, About, Rates, Enquire. Tombol "Enquire", bukan "Book now".
- Beranda berupa narasi: hero film, pembuka, musim, daftar trip, kutipan pendiri, camps, kutipan, rute penerbangan.
- Harga ditampilkan terang-terangan (US $16.500 sampai $115.500). Kelangkaan jadi bahan jualan (12 tamu, 6 suite per camp).
- Tiap camp punya koordinat GPS dan satu kalimat karakter.
- Warna: navy `#1f2a44`, abu hangat `#f3f1ec` / `#e9e7e1` / `#dcd8cc`, satu aksen oranye `#ff7e15`. Font: Cardinal Classic Long (display), Inter Tight (isi), Oswald (label).

## 2. Mesin motion

| Lapisan | Pakai | Catatan |
|---|---|---|
| Scroll halus | Lenis, `autoRaf:false` (digerakkan GSAP), `syncTouch:true`, `syncTouchLerp:.075`, `touchInertiaExponent:1.7` | Bagian GSAP menunggu Lenis siap (`waitForLenis`) |
| Animasi scroll | GSAP + ScrollTrigger, `drawSVG` | 180 tween memakai `ease:"none"` karena digerakkan scroll (`scrub:true`) |
| Reveal masuk | CSS murni, atribut `data-reveal` | Tanpa JS |
| Transisi halaman | CSS View Transitions (`::view-transition-old/new(root)`) | Tanpa library |
| Hover, menu, akordeon | CSS transition + variabel token | 84 pemakaian `--transition-ease-out` |

Pemakaian ease di JS: `none` 180, `expo` 52, `power2.out` 32, `sine.inOut` 30, `power2.inOut` 16, `expo.inOut` 12.
Gaya dari `prefers-reduced-motion`: **0 aturan** (tidak ada). Padma wajib menambahkannya.

## 3. Token transisi (nilai asli)

```css
--transition-ease-out: all .3s cubic-bezier(.5,1,.89,1);   /* default hampir semua UI */
--transition-ease-in-out: all .3s ease-in-out;
--transition-wd: all .45s cubic-bezier(.76,0,.24,1);       /* menu / gerak besar */
--transform-ease-out: transform .3s cubic-bezier(.5,1,.89,1);
--pulse-duration: 2s; --pulse-stagger: .2s;
```

Kurva yang dipakai berulang: `(.5,1,.89,1)` x4, `(.165,.84,.44,1)` x4, `(.4,0,.2,1)` x2, `(.76,0,.24,1)` x2, `(.16,1,.3,1)` x2, `(.25,1,.5,1)` x1.

## 4. Katalog animasi

### 4.1 Reveal masuk (CSS)
```css
[data-reveal]        { animation: 1.4s both reveal-opacity, 1.4s cubic-bezier(.16,1,.3,1) both reveal-transform; }
[data-reveal=opacity]{ animation: 1.4s both reveal-opacity; }
@keyframes reveal-opacity   { from{opacity:0} to{opacity:1} }
@keyframes reveal-transform { from{transform:translateY(20rem)} to{transform:translateY(0)} }
```
Panjang (1,4 s) dan jarak jauh (20rem) dengan kurva expo-out membuat gerak terasa lambat dan mewah. Ada varian hanya-fade.

### 4.2 Transisi antar halaman (View Transitions)
```css
::view-transition-old(root){ animation:.8s cubic-bezier(.25,1,.5,1) forwards page-exit; }   /* brightness 1 -> .25 */
::view-transition-new(root){ animation:.8s cubic-bezier(.76,0,.24,1) forwards page-enter; } /* clip-path naik dari bawah */
@keyframes page-enter { from{clip-path:polygon(0 100%,100% 100%,100% 100%,0 100%)} to{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)} }
```
Halaman lama meredup, halaman baru "terbuka" naik dari bawah seperti tirai.

### 4.3 Animasi terikat scroll (`scrub:true`)
- **Parallax hero:** `y: 0 -> "100svh"`, `start:"top top"`, `end:"bottom top"`; lapisan lain `y: 0 -> -20svh`. Ada overlay `opacity: 0 -> .8` yang naik bersamaan.
- **Gambar membuka bingkai:** `clip-path: inset(0 1.25rem 0 1.25rem round .375rem) -> inset(0 0 0 0 round 0)`. Gambar yang tadinya berbingkai sempit melebar penuh saat di-scroll. Dipakai 15 kali: ini gerak khas situsnya.
- **Garis digambar:** `drawSVG: "0%" -> "100%"` mengikuti scroll (rute dan garis peta). Versi sekali jalan: `duration:1.2`, `power2.inOut`, `start:"top 75%"`, `toggleActions:"play none none reverse"`.
- **Teks memudar mengikuti scroll:** kelas `.text-scroll-fade`; variabel `--mask-position` dianimasikan dari `-40` ke `100` pada `mask-image` gradien, jadi baris teks terang lalu redup seperti disorot.
- **Panel memutar (rotateX):** `rotateX: 90 -> 0`, `ease:"none"`.
- **Latar header menggelap:** `backgroundColor rgba(0,0,0,0) -> rgba(0,0,0,.6)` selama scroll melewati hero.
- **Pin:** `ScrollTrigger.create({ pin:true, pinSpacing:false, ... })` untuk daftar itinerary yang menempel; ada penanda bagian aktif (`start:"clamp(top center)"`).
- **Blur:** `filter: blur(0px) -> blur(...)` pada satu bagian.
- **Pemicu masuk umum:** `start:"top 75%"`, `toggleActions:"play none none reverse"` (11 pemakaian), atau `start:"top 80%" end:"top 50%" scrub`.

### 4.4 Menu / header
- Saat menu dibuka, elemen tertentu bergeser `y: 0 -> -200` dan `y: 0 -> 200` (`.3s`, `sine.inOut`), lalu kembali (`sine.in`). Setelah selesai `clearProps:"all"`.
- Transisi menu besar memakai `--transition-wd` (.45s, `(.76,0,.24,1)`).

### 4.5 Hover dan komponen kecil
- Tombol: teks bergeser `translate(-.5rem)` dan ikon muncul `opacity:1; scale(1)` saat hover.
- Tautan eksternal: panah `translate(150%,-150%)`, info muncul `translateY(0)` + `opacity:1`.
- Kartu camp: naik `translateY(-2px)`.
- Gambar kartu: `transform .6s cubic-bezier(.4,0,.2,1)` (zoom pelan saat hover).
- Akordeon: `grid-template-rows: 0fr -> 1fr`, `.3s cubic-bezier(.5,1,.89,1)` (tinggi otomatis tanpa JS).
- Banner cookie: fade `.25s ease-in-out` (versi lain tertunda 50ms).
- Pulse lingkaran: `@keyframes pulsed` 2s tak berhingga, lingkaran membesar 100% -> 500% sambil memudar, jeda `.2s` antar lingkaran (penanda lokasi).
- Pola kelas lain: backdrop-filter 22x, mask-image 12x, clip-path 9x, position:sticky 10x, mix-blend-mode 6x, will-change 11x.

## 5. Yang layak dipinjam Padma

1. **Gambar membuka bingkai** (`clip-path inset -> 0`) cocok dengan konsep "karya berbingkai" Padma: foto/karya properti tampil berbingkai, lalu membuka penuh saat di-scroll. Pakai `ease:"none"` + scrub.
2. **View Transitions untuk pindah halaman/properti:** memenuhi HF9 tanpa library; kurva `(.76,0,.24,1)` untuk masuk dan `(.25,1,.5,1)` untuk keluar, 0,8 s. Cocok juga untuk switcher koleksi antar properti.
3. **Reveal CSS** `data-reveal` dengan kurva `(.16,1,.3,1)`. Kurangi jarak: 20rem terlalu jauh untuk situs ritme tenang; pakai 2-4rem dan 0,9-1,2 s.
4. **`text-scroll-fade`** untuk kalimat thesis Padma ("koleksi seni yang bisa ditinggali").
5. **Garis digambar (drawSVG)** untuk penghubung antar properti atau jalur Exhibit No.; kalau tanpa plugin, `stroke-dashoffset` CSS setara.
6. **Akordeon `grid-template-rows 0fr->1fr`** untuk daftar fasilitas/FAQ.
7. **Token transisi tunggal** (`--ease-out`, `--ease-wd`) supaya konsisten; tiga durasi cukup: .3s, .45s, 1.2-1.4s.

## 6. Yang jangan ditiru

- Parallax hero 100svh + overlay gelap `.8`: itu klise "hero foto penuh + overlay gelap" dari daftar yang Padma hindari (MASTER.md bagian 2).
- Tidak ada `prefers-reduced-motion`. Padma wajib mematikan parallax, scrub, dan reveal jarak jauh saat reduce; sisakan fade pendek.
- Lenis (smooth scroll) menambah kerja dan bisa mengganggu aksesibilitas; Padma cukup `scroll-behavior` bawaan atau scroll-driven animation CSS.
- Font Cardinal berlabel Trial: tidak dipakai.

## 7. Kandidat untuk Padma (selaras MASTER.md)

| Elemen Padma | Motion | Parameter awal |
|---|---|---|
| Hero + label Exhibit No. | reveal opacity + naik pendek | 1.0s, `cubic-bezier(.16,1,.3,1)`, translateY 3rem |
| Karya berbingkai arch | clip-path membuka | scrub, `ease:none`, inset 1.25rem -> 0 |
| Switcher koleksi | View Transition antar properti | 0.8s, `(.76,0,.24,1)` masuk |
| Daftar bernomor (S1) | reveal bertahap | stagger 0.12s, `top 75%` |
| Kalimat thesis | text-scroll-fade | mask -40 -> 100, scrub |
| Hover tombol | teks geser + ikon muncul | .3s, `(.5,1,.89,1)` |

Catatan keterbatasan: semua angka dibaca dari kode, belum diukur di browser. Untuk bukti HF12-HF14, jalankan `observe.py` pada situs ini atau gunakan hasil ukur terpisah sebelum keputusan dianggap "observed".
