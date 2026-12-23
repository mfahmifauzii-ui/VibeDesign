#!/usr/bin/env node
// vdj-ui shots: tangkapan per-layar (tinggi viewport asli, scroll bertahap) supaya vh/svh benar.
//   node shots.mjs <page.html|folder|URL> --out <dir> [--widths 1280,390] [--hash '#artikel' | '#a,#b,#c'] [--max N] [--scale 0.6]
// --hash membuka rute hash (app satu halaman) sebelum menangkap; nama berkas diawali nama rute: artikel-1280-s1.png
// --scale mengecilkan tangkapan DESKTOP (token gambar ~ piksel); mobile 390 tetap penuh. Iterasi: 0.6.
// Keluaran: <out>/<lebar>-s1.png, s2.png ... (satu per layar). Lihat tiap file sekali.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { launch } from './lib/cdp.mjs';
import { resolveTarget } from './lib/static.mjs';
const a = process.argv.slice(2); let target = null, out = 'shots', widths = [1280, 390], hash = '', max = Infinity, scale = 1;
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--widths') widths = a[++i].split(',').map(Number); else if (a[i] === '--hash') hash = a[++i]; else if (a[i] === '--max') max = Number(a[++i]) || Infinity; else if (a[i] === '--scale') scale = Math.min(1, Math.max(0.3, Number(a[++i]) || 1)); else target = a[i]; }
const routes = hash ? hash.split(',').map(x => x.trim()).filter(Boolean) : [''];
if (!target) { console.error('Pemakaian: node shots.mjs <page> --out dir [--widths 1280,390]'); process.exit(2); }
mkdirSync(out, { recursive: true });
const rt = await resolveTarget(target);
try {
  // tiap lebar punya browser sendiri dan berjalan bersamaan
  await Promise.all(widths.map(async (w) => { const b = await launch(); try {
  for (const hs of routes) {
    const pre = hs ? hs.replace(/[^a-z0-9]+/gi, '') + '-' : '';
      const mobile = w < 700, h = mobile ? 844 : 800;
      const p = await b.newPage({ width: w, height: h, mobile });
      await p.goto(rt.target, { settle: 1800 });
      if (hs) { await p.eval(`location.hash = ${JSON.stringify(hs)}`); await new Promise(r => setTimeout(r, 900)); }
      // scroll-behavior:smooth di CSS membuat scrollTo masih berjalan saat tangkapan; paksa instan dan mulai dari atas (rute baru)
      await p.eval(`document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0,0)`);
      await p.scrollThrough({ step: Math.round(h * .6), delay: 250 });
      const total = await p.eval('Math.ceil(document.documentElement.scrollHeight)');
      let n = 0;
      for (let y = 0; y < total && n < max; y += h) { n++; await p.eval(`window.scrollTo({top:${y},behavior:'instant'})`); await new Promise(r => setTimeout(r, 900)); writeFileSync(join(out, `${pre}${w}-s${n}.png`), await p.screenshot({ scale: mobile ? 1 : scale })); }
      console.log(`${hs || 'beranda'} ${w}: ${n} layar, tinggi ${total}px`); await p.close();
  }
  } finally { await b.close(); } }));
} finally { rt.close(); }
