# Resep kode (terbukti di build nyata)

Muat dulu: `<script src="lib/gsap.min.js">`, `lib/ScrollTrigger.min.js`, `lib/lenis.min.js` (salin `kit/lib/` ke proyek). Ini potongan, bukan template: sesuaikan dengan konsep, jangan menempel mentah.

## 0. Fondasi (satu jam, reduced-motion, tautan jangkar)

```js
const root = document.documentElement; root.classList.add('js'); // keadaan awal tersembunyi hanya berlaku bila JS jalan
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const el = a.getAttribute('href') === '#' ? null : document.querySelector(a.getAttribute('href'));
  if (!el) return; e.preventDefault(); lenis ? lenis.scrollTo(el) : el.scrollIntoView();
}));
```
CSS: `html.lenis, html.lenis body{height:auto} .lenis.lenis-smooth{scroll-behavior:auto!important}`.

## 1. Urutan aman (hindari bug elemen hilang)

```js
gsap.set(awalan...);          // 1. semua keadaan awal dulu (yPercent, opacity)
const tl = gsap.timeline();   // 2. baru tween; jangan invalidate() setelah set pada .from()
if (reduce) { root.classList.remove('js'); gsap.set('[data-rv]', { clearProps: 'all' }); return; }
```

## 2. Poster: huruf naik dari mask

```html
<h1 class="d" aria-label="Nama Merek"><span class="w" data-split>Nama</span></h1>
```
```css
.w{display:block;overflow:hidden;padding-bottom:.06em;margin-bottom:-.06em;white-space:nowrap}
.c{display:inline-block}
```
```js
document.querySelectorAll('[data-split]').forEach(w => { const t = w.textContent; w.textContent = ''; w.setAttribute('aria-hidden','true');
  [...t].forEach(ch => { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; w.appendChild(s); }); });
gsap.set('.w .c', { yPercent: 105 });
gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .15 })
  .to('.w .c', { yPercent: 0, duration: 1.35, stagger: .045 }, 0)
  .fromTo('.hero-img img', { scale: 1.18 }, { scale: 1, duration: 2.4 }, 0);
```
Ukuran judul nowrap dalam `vw`: lebar teks ≈ 3.5 × ukuran (uji!). Di 390 turunkan agar tidak terpotong.

## 3. Judul section: baris naik

```html
<h2><span class="ln"><span>Baris satu</span></span><span class="ln"><span>baris dua</span></span></h2>
```
```css
.ln{display:block;overflow:hidden;padding-bottom:.08em;margin-bottom:-.08em} .ln>span{display:block}
```
```js
gsap.set('.ln > span', { yPercent: 105 });
gsap.utils.toArray('h2').forEach(h => gsap.to(h.querySelectorAll('.ln > span'),
  { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: h, start: 'top 86%' } }));
```

## 4. Gambar terbuka (clip-path) dan isi mengendap

```css
.fig{overflow:hidden} .js .fig{clip-path:inset(0 0 100% 0)} .js .fig img{transform:scale(1.18)}   /* tanpa kelas js (atau .rm) gambar tampil penuh */
```
```js
gsap.utils.toArray('.fig').forEach(f => {
  gsap.to(f, { clipPath: 'inset(0 0 0% 0)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 82%' } });
  gsap.to(f.querySelector('img'), { scale: 1, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 82%' } });
});
```

## 5. Isi pendamping berpaut (bukan fade semua section)

```js
gsap.set('[data-rv]', { opacity: 0 });
ScrollTrigger.batch('[data-rv]', { start: 'top 90%', onEnter: els => gsap.fromTo(els, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .09, overwrite: true }) });
```

## 6. Driver: satu jam untuk seluruh halaman

```js
const tick = p => { const m = Math.round((9 + p * 12) * 60); hh.textContent = String(Math.floor(m/60)).padStart(2,'0'); mm.textContent = String(m % 60).padStart(2,'0'); rail.style.transform = `scaleX(${p})`; };
ScrollTrigger.create({ trigger: document.body, start: 'top top', end: 'bottom bottom', onUpdate: s => tick(s.progress) });
```
Driver lain: warna bab, kedalaman, suhu, indeks bab. Semua visual pembawa konsep dibaca dari satu variabel ini.

## 7. Palet berubah per bab (tween variabel di `<html>`)

```html
<section data-bg="#e7eadf" data-ink="#0b2a20">…</section>
```
```js
document.querySelectorAll('[data-bg]').forEach(sec => ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%',
  onToggle: s => s.isActive && gsap.to(root, { '--bg': sec.dataset.bg, '--ink': sec.dataset.ink, duration: 1.1, ease: 'power2.out', overwrite: 'auto' }) }));
```
CSS: `html{background:var(--bg);color:var(--ink)}`. Catatan: chip terbalik (bg:ink, teks:bg) sempat rendah kontras di tengah tween; wajar, atau pakai kelas tema diskret untuk chip.

## 8. Kerangka tetap minggir saat skrol turun

```js
const frame = gsap.utils.toArray('.chip, .clock, .book'); let shown = true;
const showFrame = v => { if (v === shown) return; shown = v; gsap.to(frame, { autoAlpha: v ? 1 : 0, y: v ? 0 : 14, duration: .45, ease: 'power3.out', overwrite: 'auto' }); };
ScrollTrigger.create({ trigger: document.body, start: 'top top', end: 'bottom bottom', onUpdate: s => {
  const y = scrollY, h = innerHeight, end = document.documentElement.scrollHeight - h;
  showFrame(y < h * .6 || y > end - h * .9 ? true : s.direction < 0); } });
```

## 9. Daftar indeks dengan pratinjau gambar mengikuti kursor

Pakai HANYA bila isinya benar-benar daftar (harga, karya, menu) dan tiap baris punya gambar yang BERBEDA dan bermakna. Satu gambar diputar-putar di lima baris berarti resep ini dipakai sebagai template; pilih bentuk lain (tabel, narasi, pasangan).

```html
<ul class="idx"><li><a href="#" data-img="img/a.jpg"><span class="th"><img src="img/a.jpg" alt=""></span><span class="n">Nama</span><span class="p">35.000</span></a></li></ul>
<figure class="peek" aria-hidden="true"><img alt="" src=""></figure>
```
```css
.peek{position:fixed;left:0;top:0;z-index:15;width:clamp(200px,22vw,320px);aspect-ratio:4/5;pointer-events:none;overflow:hidden;opacity:0;clip-path:inset(12%)}
.idx .th{display:none} @media (max-width:860px){.idx .th{display:block} .peek{display:none}}
```
```js
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const peek = document.querySelector('.peek'), pimg = peek.querySelector('img');
  const xTo = gsap.quickTo(peek, 'x', { duration: .6, ease: 'power3' }), yTo = gsap.quickTo(peek, 'y', { duration: .6, ease: 'power3' });
  document.querySelectorAll('.idx a').forEach(a => {
    a.addEventListener('mouseenter', () => { pimg.src = a.dataset.img; gsap.to(peek, { opacity: 1, clipPath: 'inset(0%)', duration: .6, ease: 'expo.out', overwrite: 'auto' }); });
    a.addEventListener('mouseleave', () => gsap.to(peek, { opacity: 0, clipPath: 'inset(12%)', duration: .4, overwrite: 'auto' }));
  });
  addEventListener('mousemove', e => { xTo(e.clientX + 28); yTo(e.clientY - peek.offsetHeight / 2); });
}
```

## 10. Napas saat diam dan paralaks

```js
gsap.to('.hero-img img', { scale: 1.045, duration: 9, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2.6 });
gsap.fromTo(el, { yPercent: 0 }, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
```

## 11. Hover tombol/nav (kata kerja gerak, bukan ganti warna saja)

```css
.link{position:relative} .link::after{content:"";position:absolute;left:0;right:0;bottom:6px;height:1px;background:currentColor;transform:scaleX(0);transform-origin:left;transition:transform .4s cubic-bezier(.22,1,.36,1)}
.link:hover::after{transform:scaleX(1)}
.btn{transition:transform .25s cubic-bezier(.22,1,.36,1)} .btn:hover{transform:translateY(-3px)} .btn:active{transform:scale(.97)}
```
