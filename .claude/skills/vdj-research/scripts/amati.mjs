#!/usr/bin/env node
// vdj-research amati: lihat situs nyata dengan browser asli dan tulis kartu ringkas + tangkapan per layar.
//   node amati.mjs <url...> [--out research] [--shots 4] [--gerak]
// --gerak: rekam gerak nyata (durasi, easing, properti, selisih saat hover, 4 bingkai) ke <out>/<host>/gerak.md dan gerak-1..4.png.
// Keluaran per situs di <out>/<host>/: obs.md (judul, h1, nav, heading section, font, warna, CTA, pustaka gerak) dan
// d-1.png ... (tangkapan per layar desktop 1280x800) + m-1.png (390). Hanya halaman publik. Tidak menyimpan sumber.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch } from './lib/cdp.mjs';
import { mulaiGerak, selesaiGerak } from './lib/gerak.mjs';
const a = process.argv.slice(2); const urls = []; let out = 'research', nshots = 4, gerak = false;
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--shots') nshots = +a[++i]; else if (a[i] === '--gerak') gerak = true; else if (/^https?:/.test(a[i])) urls.push(a[i]); }
if (!urls.length) { console.error('Pemakaian: node amati.mjs <url...> [--out dir] [--shots 4]'); process.exit(2); }
const EXTRACT = `(() => {
  const t = s => (s || '').replace(/\\s+/g, ' ').trim();
  const cs = (e, p) => e ? getComputedStyle(e)[p] : '';
  const h1 = document.querySelector('h1'), body = document.body;
  const nav = [...document.querySelectorAll('header a, nav a')].map(x => t(x.textContent)).filter(x => x && x.length < 24).slice(0, 10);
  const heads = [...document.querySelectorAll('h2')].map(x => t(x.textContent)).filter(Boolean).slice(0, 10);
  const btn = [...document.querySelectorAll('a,button')].filter(x => { const b = getComputedStyle(x).backgroundColor; return b && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(b) && x.getBoundingClientRect().height > 30 && t(x.textContent).length < 28; })[0];
  const scripts = [...document.scripts].map(s => s.src || '').join(' ') + document.documentElement.outerHTML.slice(0, 200000);
  const libs = ['gsap', 'lenis', 'three', 'swiper', 'framer-motion', 'locomotive', 'splitting', 'lottie', 'webflow', 'shopify', 'wp-content'].filter(l => scripts.toLowerCase().includes(l));
  return { title: document.title, h1: t(h1 && h1.textContent), h1font: cs(h1, 'fontFamily'), h1size: cs(h1, 'fontSize'), bodyfont: cs(body, 'fontFamily'), bg: cs(body, 'backgroundColor'), ink: cs(body, 'color'),
    cta: btn ? t(btn.textContent) + ' (bg ' + cs(btn, 'backgroundColor') + ')' : '', nav, heads, imgs: document.images.length, height: document.documentElement.scrollHeight, libs };
})()`;
const b = await launch();
try {
  for (const url of urls) {
    const host = new URL(url).hostname.replace(/^www\./, '');
    const dir = join(out, host); mkdirSync(dir, { recursive: true });
    const lines = [`# ${host}`, `url ${url} | diamati ${new Date().toISOString().slice(0, 10)}`];
    try {
      const p = await b.newPage({ width: 1280, height: 800, allowRemote: true });
      await p.goto(url, { settle: 3500 });
      if (gerak) await mulaiGerak(p);
      await p.scrollThrough({ step: 500, delay: 200, max: 30 });
      const d = await p.eval(EXTRACT);
      const total = d.height; const n = Math.min(nshots, Math.ceil(total / 800));
      for (let i = 0; i < n; i++) { await p.eval(`window.scrollTo(0, ${Math.round(i * total / n)})`); await new Promise(r => setTimeout(r, 900)); writeFileSync(join(dir, `d-${i + 1}.png`), await p.screenshot()); }
      if (gerak) { const g = await selesaiGerak(p, dir); lines.push(`gerak: ${g.anim} jenis animasi terpantau, ${g.hover} elemen berubah saat hover (lihat gerak.md)`); }
      await p.close();
      const m = await b.newPage({ width: 390, height: 844, mobile: true, allowRemote: true });
      await m.goto(url, { settle: 3000 }); writeFileSync(join(dir, 'm-1.png'), await m.screenshot()); await m.close();
      lines.push(`judul: ${d.title}`, `h1: ${d.h1} (${d.h1size}, ${d.h1font})`, `font isi: ${d.bodyfont}`, `warna: latar ${d.bg}, teks ${d.ink}`, `CTA pertama: ${d.cta || '-'}`,
        `nav: ${d.nav.join(' | ') || '-'}`, `heading section: ${d.heads.join(' | ') || '-'}`, `gambar: ${d.imgs}, tinggi halaman ${d.height}px`, `pustaka terdeteksi: ${d.libs.join(', ') || '-'}`,
        '', 'CATATAN (isi sendiri setelah melihat tangkapan):', '- rasa: ', '- struktur yang diikuti: ', '- yang tidak ditiru: ');
      console.log(`${host}: ok (${n} layar desktop + 1 mobile) -> ${dir}`);
    } catch (e) { lines.push('GAGAL: ' + e.message); console.log(`${host}: gagal, ${e.message}`); }
    writeFileSync(join(dir, 'obs.md'), lines.join('\n') + '\n');
  }
} finally { await b.close(); }
