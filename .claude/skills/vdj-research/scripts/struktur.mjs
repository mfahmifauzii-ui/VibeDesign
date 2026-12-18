#!/usr/bin/env node
// vdj-research struktur: bongkar KERANGKA layout sebuah situs nyata (urutan section, bentuk tiap section, kolom,
// tipografi terbesar, media, sticky/horizontal) dengan browser asli, plus tangkapan satu halaman penuh.
//   node struktur.mjs <url...> [--out research] [--width 1280]
// Keluaran per situs di <out>/<host>/: struktur.md (tabel section) dan full.png (halaman penuh, maks 16000px).
// Hanya halaman publik; tidak menyimpan sumber. Tujuannya belajar bentuk, bukan menyalin isi, warna, atau aset.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './lib/cdp.mjs';
const a = process.argv.slice(2); const urls = []; let out = 'research', width = 1280;
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--width') width = +a[++i]; else if (/^https?:/.test(a[i])) urls.push(a[i]); }
if (!urls.length) { console.error('Pemakaian: node struktur.mjs <url...> [--out dir] [--width 1280]'); process.exit(2); }

const EXTRACT = `(() => {
  const vh = innerHeight, vw = innerWidth;
  const t = s => (s || '').replace(/\\s+/g, ' ').trim();
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.display !== 'none' && c.visibility !== 'hidden'; };
  const skip = /^(SCRIPT|STYLE|LINK|NOSCRIPT|META|TEMPLATE)$/;
  const kidsOf = e => [...e.children].filter(k => !skip.test(k.tagName) && vis(k) && k.offsetHeight > 30 && !/^fixed$/.test(getComputedStyle(k).position));
  const bgOf = e => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor; if (b && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(b)) return b; } return getComputedStyle(document.body).backgroundColor; };
  let root = document.querySelector('main') || document.body;
  for (let i = 0; i < 6; i++) { const ks = kidsOf(root); if (ks.length >= 4) break; if (ks.length === 1 || (ks.length >= 1 && ks.filter(k => k.offsetHeight > root.offsetHeight * .6).length === 1)) root = ks.filter(k => k.offsetHeight > root.offsetHeight * .6)[0] || ks[0]; else break; }
  let secs = kidsOf(root);
  // pecah pembungkus besar (tinggi > 2.2 layar dan berisi >= 3 anak besar)
  secs = secs.flatMap(s => { const ks = kidsOf(s); return (s.offsetHeight > vh * 2.2 && ks.length >= 3 && ks.filter(k => k.offsetHeight > 120).length >= 3) ? ks : [s]; });
  const header = document.querySelector('header, nav');
  const secInfo = secs.slice(0, 40).map((s, idx) => {
    const r = s.getBoundingClientRect(), top = r.top + scrollY, h = s.offsetHeight;
    const all = [...s.querySelectorAll('*')].filter(vis);
    const heads = [...s.querySelectorAll('h1,h2,h3')].filter(vis);
    const head = t((heads[0] || {}).textContent).slice(0, 70);
    const texts = all.filter(e => e.children.length === 0 && t(e.textContent).length > 1);
    let big = null, bigPx = 0; for (const e of texts) { const px = parseFloat(getComputedStyle(e).fontSize); if (px > bigPx) { bigPx = px; big = e; } }
    const txtLen = texts.reduce((n, e) => n + t(e.textContent).length, 0);
    const imgs = s.querySelectorAll('img,picture').length, vids = s.querySelectorAll('video').length, cvs = s.querySelectorAll('canvas').length, svgs = s.querySelectorAll('svg').length;
    let maxMedia = 0; for (const m of s.querySelectorAll('img,video,canvas')) { const b = m.getBoundingClientRect(); maxMedia = Math.max(maxMedia, b.width * b.height); }
    const cover = Math.round(100 * maxMedia / Math.max(1, r.width * h));
    // kolom: elemen dengan anak sejajar (top mirip, left berbeda) paling banyak, kedalaman <= 4
    let cols = 1, colw = [];
    for (const e of [s, ...all.filter(x => x.children.length >= 2).slice(0, 80)]) { const ks = kidsOf(e).filter(k => k.offsetWidth > 60); if (ks.length < 2 || ks.length > 8) continue; const tp = ks.map(k => Math.round(k.getBoundingClientRect().top)); const row = ks.filter(k => Math.abs(Math.round(k.getBoundingClientRect().top) - tp[0]) < 40); if (row.length > cols || (row.length === cols && row.length >= 2 && colw.length === 0)) { const wsum = row.reduce((n, k) => n + k.getBoundingClientRect().width, 0); if (row.length >= 2 && wsum > r.width * .5) { cols = row.length; colw = row.map(k => Math.round(100 * k.getBoundingClientRect().width / wsum)); } } }
    const sticky = all.some(e => getComputedStyle(e).position === 'sticky') || getComputedStyle(s).position === 'sticky';
    const horiz = all.concat([s]).some(e => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 80) || all.some(e => { const m = getComputedStyle(e).transform; return /matrix/.test(m) && e.scrollWidth > vw * 1.8 && e.children.length >= 3; });
    const center = texts.length ? Math.round(100 * texts.filter(e => getComputedStyle(e).textAlign === 'center').length / texts.length) : 0;
    const btns = [...s.querySelectorAll('a,button')].filter(e => vis(e) && e.getBoundingClientRect().height >= 36 && /rgb\\((?!0, 0, 0\\))/.test(getComputedStyle(e).backgroundColor) && t(e.textContent).length < 28).length;
    // label bentuk
    let shape = 'konten';
    if (idx === 0 && top < vh * .5) shape = (cover >= 60 || vids || cvs) ? 'hero-media-penuh' : (cols === 2 ? 'hero-terbagi' : (bigPx >= 64 && imgs <= 1 ? 'hero-tipografi' : 'hero-teks+visual'));
    else if (horiz) shape = 'pita-horizontal';
    else if (sticky && h > vh * 1.6) shape = 'narasi-lengket';
    else if (cover >= 70 && h >= vh * .7) shape = 'media-penuh';
    else if (bigPx >= 56 && txtLen < 260 && imgs + vids <= 1) shape = 'pernyataan-besar';
    else if (cols >= 3) shape = 'grid-' + cols;
    else if (cols === 2) shape = (colw.length && Math.abs(colw[0] - colw[1]) >= 25) ? 'pasangan-asimetris' : 'pasangan-setara';
    else if (all.filter(e => e.tagName === 'LI' || /row|item/i.test(e.className && e.className.baseVal === undefined ? e.className : '')).length >= 5 && cols === 1 && txtLen > 80) shape = 'daftar-baris';
    else if (txtLen < 140 && btns >= 1) shape = 'ajakan';
    else if (h < vh * .4 && txtLen < 160) shape = 'pita-tipis';
    return { i: idx, y: Math.round(top), vh: +(h / vh).toFixed(2), shape, cols: cols > 1 ? colw.join('/') : '1', bg: bgOf(s), big: bigPx ? Math.round(bigPx) + 'px ' + (getComputedStyle(big).fontFamily.split(',')[0] || '').replace(/["']/g, '') + ' ' + getComputedStyle(big).fontWeight : '', head, media: [imgs && imgs + ' img', vids && vids + ' video', cvs && cvs + ' canvas', svgs > 8 && svgs + ' svg'].filter(Boolean).join(', '), cover, sticky: sticky ? 'ya' : '', center: center + '%', words: Math.round(txtLen / 6) };
  });
  const h1 = document.querySelector('h1');
  const navr = header ? header.getBoundingClientRect() : null;
  const hc = header ? getComputedStyle(header) : null;
  const libs = ['gsap', 'scrolltrigger', 'lenis', 'three', 'swiper', 'framer-motion', 'locomotive', 'splitting', 'lottie', 'webflow', 'framer.com', 'rive', 'barba'].filter(l => (document.documentElement.outerHTML.slice(0, 400000) + [...document.scripts].map(x => x.src).join(' ')).toLowerCase().includes(l));
  return { title: document.title, height: document.documentElement.scrollHeight, vh, h1: t(h1 && h1.textContent).slice(0, 90), h1font: h1 ? getComputedStyle(h1).fontFamily.split(',')[0].replace(/["']/g, '') + ' ' + getComputedStyle(h1).fontSize + ' w' + getComputedStyle(h1).fontWeight + ' ls ' + getComputedStyle(h1).letterSpacing : '', body: getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, ''), nav: navr ? { pos: hc.position, h: Math.round(navr.height), blur: /blur/.test(hc.backdropFilter || ''), bg: hc.backgroundColor } : null, libs, secs: secInfo };
})()`;

const b = await launch();
try {
  for (const url of urls) {
    const host = new URL(url).host.replace(/^www\./, ''); const dir = join(out, host); mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ width, height: 800, allowRemote: true });
    try {
      await p.goto(url, { settle: 2500 });
      await p.scrollThrough({ step: 500, delay: 180 });
      const d = await p.eval(EXTRACT);
      writeFileSync(join(dir, 'full.png'), await p.screenshot({ full: true }));
      const rows = d.secs.map(s => `| ${s.i} | ${s.shape} | ${s.vh} | ${s.cols} | ${s.big} | ${s.cover}% | ${s.media} | ${s.sticky} | ${s.words} | ${s.head.replace(/\|/g, '/')} |`).join('\n');
      const md = `# ${host} (struktur)\nurl ${url} | ${new Date().toISOString().slice(0, 10)}\njudul: ${d.title}\nh1: ${d.h1} | ${d.h1font} | isi: ${d.body}\ntinggi halaman: ${(d.height / d.vh).toFixed(1)} layar | nav: ${d.nav ? `${d.nav.pos} ${d.nav.h}px${d.nav.blur ? ' blur' : ''} ${d.nav.bg}` : '-'} | pustaka: ${d.libs.join(', ') || '-'}\n\n| # | bentuk | tinggi (layar) | kolom % | teks terbesar | media% | media | sticky | kata | judul |\n|---|---|---|---|---|---|---|---|---|---|\n${rows}\n`;
      writeFileSync(join(dir, 'struktur.md'), md);
      console.log(`${host}: ${d.secs.length} section, ${(d.height / d.vh).toFixed(1)} layar -> ${dir}`);
    } catch (e) { console.log(`${host}: GAGAL ${String(e.message).slice(0, 100)}`); }
    await p.close();
  }
} finally { await b.close(); }
