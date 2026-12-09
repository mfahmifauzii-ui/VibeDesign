---
name: dk-motion-charts-icons
description: Motion presets, chart types, and icon system. Use when user asks for animation, motion, Motion.dev, Lenis, smooth scroll, GSAP, transition, easing, chart, grafik, dashboard chart, bar chart, line chart, donut, or icons, ikon apa, icon pack, Lucide, Phosphor. Use when building dashboards, data screens, or animated interactions. Do NOT trigger for static layout alone.
---

# DK Motion + Charts + Icons

## Data
- data/motion.csv - 57 preset GSAP (sebagian dari ui-ux-pro-max, sebagian ditulis untuk VibeDesign: press, error shake, check draw, pull-to-refresh, swipe-dismiss, FLIP, text reveal, marquee, magnetic, dropdown, switch, reorder, scroll progress). Kolom: id, name, tier, gsap_code, css_fallback, do, dont, performance_note. Tier: Subtle / Standard / Complex / Cinematic.
- data/motion-sets.csv - preset yang dipakai tiap tier per peran (reveal, list, hover, press, page, state, ambient, signature, reduced) dan kategori produk mana masuk tier mana. `search.py --design-system` membacanya dan menulis set terpilih ke MASTER.md bagian 9; `--domain motionset` mendaftarnya.
- data/scenes.csv - adegan scroll teramati (sticky stage, hero scrub, foto membuka bingkai, daftar tersemat, rute digambar). Kolom: id, name, source, evidence, scroll_length, layers, timeline, motion_ids, code, mobile, reduced, fits. `--domain scene`. Baris baru wajib punya URL sumber + catatan/evidence dari `observe.py` (bagian "Adegan scroll"); jangan menulis adegan dari ingatan.
- data/charts.csv - 25 jenis grafik. Kolom: id, chart_type, best_for, avoid_for, encoding_rules, interaction.
- data/icons.csv - 112 ikon terkurasi. Kolom: id, name, phosphor_name, lucide_name, style, use_for. Style wajib cocok dengan baris gaya (linear/duotone/broken/filled).

## Motion
python3 SKILLS/dk-core/scripts/search.py "fade slide" --domain motion
(--domain gsap tetap berfungsi sebagai alias.)
python3 SKILLS/dk-core/scripts/search.py "card hover" --domain motion

### Aturan
- Tier datang dari motion-sets.csv menurut kategori produk (design-system mencetaknya): Subtle untuk fintech/kesehatan/hukum dan sejenisnya, Standard untuk SaaS/e-commerce/edtech dan sisanya, Complex untuk gaming/acara/agensi (satu momen sinematik per halaman), **Cinematic** per slug (hotel mewah, villa, wedding, fesyen, agensi kreatif/branding, museum) atau lewat `--motion-tier cinematic`.
- **Motion wajib di setiap halaman yang dibuat**: setiap preset di MASTER.md bagian 9 harus ada di halaman. Satu file HTML tanpa bundler: implementasikan dengan CSS `transition`/`@keyframes` + `IntersectionObserver` kecil, pakai `css_fallback` sebagai panduan dan `gsap_code` sebagai acuan nilai. scan.py HF9 menggagalkan halaman dengan kurang dari 3 transition, tanpa animasi masuk, atau tanpa blok `prefers-reduced-motion`.
- Default animasikan transform / opacity. Jangan animasikan properti layout (width/height/top/left) demi performa. Pengecualian terkontrol: `filter: blur` (teks/foto yang sedang masuk, sebentar) dan `clip-path`/radius/mask (kapsul, lengkung, kata bermasker) boleh bila ada referensi nyata; catat sebagai `Keputusan motion: ... <- bukti: ...` di MASTER.md, uji di HP kelas menengah, dan jadikan fade pendek di reduced-motion. Preset di CSV adalah titik awal, bukan pagar.
- Hormati prefers-reduced-motion: sediakan versi ringan, tanpa parallax / tanpa gerak berat yang berjalan sendiri.
- Durasi: 150-300ms untuk umpan balik UI, 300-500ms untuk transisi tampilan (tier Cinematic: reveal 0,9-1,4s, transisi halaman .8s). Jangan 1000ms+ untuk umpan balik tombol.
- Easing: pakai easing token. Default tenang: cubic-bezier(0.16, 1, 0.3, 1). Jangan pegas memantul untuk mewah/fintech/hukum.
- Cuplikan GSAP di CSV memuat catatan framework + Do/Dont + catatan performa. Pakai itu, JANGAN menulis GSAP dari ingatan.

### Motion (motion.dev)
Library utama untuk animasi di app React VibeDesign: paket `motion` (gratis, sudah terpasang di package.json). Acuan nilai tetap dari motion.csv; terjemahkan `gsap_code` ke Motion, bukan menambah GSAP.
- React: `import { motion, AnimatePresence, useReducedMotion } from "motion/react"`. Masuk: `initial/whileInView/viewport={{ once: true }}`; hover/press: `whileHover/whileTap`; FLIP & reorder: prop `layout`; keluar: `AnimatePresence`.
- Non-React / HTML hasil generate: `import { animate, inView, scroll, stagger, hover, press } from "https://cdn.jsdelivr.net/npm/motion@latest/+esm"` (ESM) atau `motion/mini` (~2 KB, WAAPI). Tetap sediakan CSS fallback + blok `prefers-reduced-motion` agar HF9 lolos.
- Default transform/opacity (pengecualian blur/clip-path di atas); durasi & easing ikut aturan di bawah (`ease: [0.16, 1, 0.3, 1]`). Reduced motion: `useReducedMotion()` atau `MotionConfig reducedMotion="user"`.
- Motion+ (Cursor, AnimateNumber, Ticker, Carousel) berbayar dan butuh token lisensi: jangan dipakai tanpa izin user.

### Smooth scroll (Lenis)
Pasangan Motion untuk halaman bergaya editorial/hospitality/agensi: scroll berinersia (meluncur, melambat pelan, tidak berhenti mendadak). Wajib dipakai bila referensi teramati memakainya (`observe.py` mencetak "Lenis/Locomotive" di Stack) atau user meminta scroll "fluid". Paket `lenis` (gratis, sudah di package.json).
- React: `import Lenis from "lenis"`; HTML: `const { default: Lenis } = await import("https://cdn.jsdelivr.net/npm/lenis@1/+esm")`.
- Pola: `const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: true }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf) }; requestAnimationFrame(raf)`. Sentuhan tetap native (jangan `syncTouch` kecuali perlu).
- `scroll()` Motion tetap bisa dipakai karena Lenis memicu event scroll asli; sticky/pinned section berjalan normal.
- Anchor `#id`: cegat klik lalu `lenis.scrollTo(el, { offset: -tinggiHeader, duration: 1.6 })`. Dialog/menu modal: `lenis.stop()` saat buka, `lenis.start()` saat tutup. CSS: `html.lenis, html.lenis body{height:auto} .lenis.lenis-smooth{scroll-behavior:auto!important} .lenis.lenis-stopped{overflow:hidden}`.
- Matikan (jangan dibuat) bila `prefers-reduced-motion: reduce`; bungkus import dalam try/catch sehingga scroll native tetap jalan bila CDN gagal.

### Tier Cinematic (situs kelas Awwwards)
Untuk halaman yang dinilai dari rasanya (hotel/villa mewah, fesyen, agensi, museum, peluncuran). Nilai diambil dari situs teramati (White Desert, Casa Momo), bukan selera.
- Pustaka: GSAP + ScrollTrigger (+ SplitText, DrawSVG; semuanya gratis sejak 2025) boleh, bersama Lenis (`lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker`). Satu pustaka per properti; Motion tetap untuk UI React.
- Wajib >= 1 adegan dari `scenes.csv` (MASTER.md bagian 9 mencetak kandidatnya) dan adegan itu menjadi Signature Visual (`data-signature`). Animasi scrub memakai `ease: 'none'`.
- Reveal 0,9-1,4s expo-out dengan jarak 3-4rem (White Desert memakai 20rem; terlalu jauh untuk mobile). Hover .3s `cubic-bezier(.5,1,.89,1)`. UI/state tetap 150-300ms.
- Reduced-motion: matikan scrub, sticky stage (tampilkan versi statis dari kolom `reduced`), split huruf, dan Lenis. White Desert gagal di sini; jangan ditiru.
- Ukur hasilnya dengan `observe.py` ke halaman sendiri: bagian "Adegan scroll" harus menunjukkan stage dan jumlah elemen scrub yang sebanding dengan referensi.

### Tier
- Subtle: fade, geser tipis 8-12px, skala lembut 0,98-1,0. Untuk data, keuangan, kesehatan.
- Standard: geser + fade, kartu berjenjang 40-60ms, angkat saat hover 2-4px. Untuk SaaS, e-commerce, edtech.
- Complex: playful, miring 3D, jenjang playful. Hanya gaming / konsumen yang playful.
- Cinematic: lambat-mewah, scroll-linked, satu adegan sticky atau lebih. Bukan untuk fintech, kesehatan, form, dashboard.

## Grafik
python3 SKILLS/dk-core/scripts/search.py "trend over time" --domain chart
python3 SKILLS/dk-core/scripts/search.py "comparison" --domain chart

### Aturan
- Tren dari waktu ke waktu: grafik garis / area. X = waktu, Y = nilai. Jangan pie untuk tren.
- Perbandingan: grafik batang (horizontal bila label panjang). Jangan batang 3D.
- Bagian dari keseluruhan: donut (maks 5 irisan) + legenda + nilai. Jangan pie dengan 8+ irisan.
- Distribusi: histogram / box. Jangan donut untuk distribusi.
- Encoding: warna BUKAN satu-satunya encoding. Pakai label + nilai + pola. Donut/batang wajib menampilkan angka, bukan hanya warna.
- Interaksi: tooltip hover dengan nilai + tanggal persis. Filter wajib memperbarui grafik + tabel bersamaan.
- Aksesibilitas: grafik butuh tabel data alternatif atau ringkasan aria-label. Choropleth butuh legenda + TIDAK hanya warna.

## Ikon
python3 SKILLS/dk-core/scripts/search.py "transfer" --domain icons
python3 SKILLS/dk-core/scripts/search.py "wallet" --domain icons

### Aturan
- Jangan pakai emoji sebagai ikon. Pakai SVG: Phosphor / Lucide (web) / SF Symbols (iOS) / Material Symbols (Android).
- Satu keluarga per konteks. JANGAN mencampur linear + filled + duotone secara acak di navigasi yang sama.
- Gaya wajib cocok dengan baris gaya: editorial -> linear, warm-organic -> duotone/broken, brutalist -> filled/bold, mewah -> linear/monogram.
- Tanpa lingkaran tonal untuk setiap ikon. JANGAN membungkus setiap ikon menu dengan lingkaran tonal identik bergaris tipis sama. Variasikan menurut konteks: nav aktif = filled, nav tidak aktif = linear, aksi utama = filled.
- Sentuh + label: tombol ikon saja WAJIB punya aria-label. Ikon + label untuk navigasi, BUKAN ikon saja untuk aksi yang ambigu.
- SVG kustom: boleh untuk ilustrasi tematik, tetapi dilarang Corporate Memphis dengan proporsi rusak.
