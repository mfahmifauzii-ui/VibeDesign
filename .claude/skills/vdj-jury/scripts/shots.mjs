#!/usr/bin/env node
// vdj-jury shots: tangkapan per-layar (tinggi viewport asli, scroll bertahap) supaya vh/svh benar.
//   node shots.mjs <page.html|folder|URL> --out <dir> [--widths 1280,390] [--hash '#artikel']
// --hash membuka rute hash (app satu halaman) sebelum menangkap; nama berkas diawali nama rute: artikel-1280-s1.png
// Keluaran: <out>/<lebar>-s1.png, s2.png ... (satu per layar). Lihat tiap file sekali.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { launch } from './lib/cdp.mjs';
import { resolveTarget } from './lib/static.mjs';
const a = process.argv.slice(2); let target = null, out = 'shots', widths = [1280, 390], hash = '', scale = 1;
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--widths') widths = a[++i].split(',').map(Number); else if (a[i] === '--hash') hash = a[++i]; else if (a[i] === '--scale') scale = Math.min(1, Math.max(0.3, Number(a[++i]) || 1)); else target = a[i]; }
const pre = hash ? hash.replace(/[^a-z0-9]+/gi, '') + '-' : '';
if (!target) { console.error('Pemakaian: node shots.mjs <page> --out dir [--widths 1280,390]'); process.exit(2); }
mkdirSync(out, { recursive: true });
const rt = await resolveTarget(target);
const b = await launch();
try {
  for (const w of widths) {
    const mobile = w < 700, h = mobile ? 844 : 800;
    const p = await b.newPage({ width: w, height: h, mobile });
    await p.goto(rt.target, { settle: 1800 });
    if (hash) { await p.eval(`location.hash = ${JSON.stringify(hash)}`); await new Promise(r => setTimeout(r, 900)); }
    await p.scrollThrough({ step: Math.round(h * .6), delay: 250 });
    const total = await p.eval('Math.ceil(document.documentElement.scrollHeight)');
    let n = 0;
    for (let y = 0; y < total; y += h) { n++; await p.eval(`window.scrollTo(0,${y})`); await new Promise(r => setTimeout(r, 1300)); writeFileSync(join(out, `${pre}${w}-s${n}.png`), await p.screenshot({ scale: mobile ? 1 : scale })); }
    console.log(`${w}: ${n} layar, tinggi ${total}px`); await p.close();
  }
} finally { await b.close(); rt.close(); }
