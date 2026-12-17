#!/usr/bin/env node
// VDJ shots: tangkapan per-layar (tinggi viewport asli, scroll bertahap) supaya vh/svh benar.
//   node shots.mjs <page.html|URL> --out <dir> [--widths 1280,390]
// Keluaran: <out>/<lebar>-s1.png, s2.png ... (satu per layar). Lihat tiap file sekali.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { launch } from './lib/cdp.mjs';
const a = process.argv.slice(2); let target = null, out = 'shots', widths = [1280, 390];
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--widths') widths = a[++i].split(',').map(Number); else target = a[i]; }
if (!target) { console.error('Pemakaian: node shots.mjs <page> --out dir [--widths 1280,390]'); process.exit(2); }
mkdirSync(out, { recursive: true });
const b = await launch();
try {
  for (const w of widths) {
    const mobile = w < 700, h = mobile ? 844 : 800;
    const p = await b.newPage({ width: w, height: h, mobile });
    await p.goto(resolve(target), { settle: 1800 });
    await p.scrollThrough({ step: Math.round(h * .6), delay: 250 });
    const total = await p.eval('Math.ceil(document.documentElement.scrollHeight)');
    let n = 0;
    for (let y = 0; y < total; y += h) { n++; await p.eval(`window.scrollTo(0,${y})`); await new Promise(r => setTimeout(r, 1300)); writeFileSync(join(out, `${w}-s${n}.png`), await p.screenshot()); }
    console.log(`${w}: ${n} layar, tinggi ${total}px`); await p.close();
  }
} finally { await b.close(); }
