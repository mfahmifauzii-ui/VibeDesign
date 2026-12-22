#!/usr/bin/env node
// vdj-jury bukti: kumpulkan bukti BUTA untuk kritikus: tangkapan per layar (1280 dan 390) dan keadaan setelah interaksi, keluaran lint, dan teks yang terlihat.
// Tanpa kode sumber, tanpa design.md. Kritikus hanya boleh membaca folder keluaran ini.
//   node bukti.mjs <halaman.html|folder|URL> [--nama <nama>] [--out .jury] [--rute '#artikel,#jadwal']
// --rute: rute hash tambahan untuk app/CMS satu halaman (tiap rute ditangkap di 1280 dan 390).
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './lib/cdp.mjs';
import { resolveTarget } from './lib/static.mjs';
import { existsSync, statSync } from 'node:fs';
const HERE = dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2); let target = null, nama = null, out = '.jury', rute = [], scale = '1';
for (let i = 0; i < a.length; i++) { if (a[i] === '--nama') nama = a[++i]; else if (a[i] === '--out') out = a[++i]; else if (a[i] === '--scale') scale = a[++i]; else if (a[i] === '--rute') rute = a[++i].split(',').map(x => x.trim()).filter(Boolean); else target = a[i]; }
if (!target) { console.error('Pemakaian: node bukti.mjs <halaman.html|folder dist|URL> [--nama x] [--out .jury]'); process.exit(2); }
const isUrl = /^https?:/i.test(target); const page = isUrl ? target : resolve(target);
if (!nama) { let d = isUrl ? '' : (existsSync(page) && statSync(page).isDirectory() ? page : dirname(page)); while (d && /^(dist|app|build|out)$/i.test(basename(d))) d = dirname(d); nama = (d ? basename(d) : 'halaman') || 'halaman'; }
const dir = resolve(out, nama, 'bukti'); mkdirSync(dir, { recursive: true });
const run = (script, args) => spawnSync(process.execPath, [join(HERE, script), ...args], { encoding: 'utf8', timeout: 300000 });
const s = run('shots.mjs', [page, '--out', join(dir, 'shots'), '--widths', '1280,390', '--scale', scale]);
console.log((s.stdout || '').trim() || s.stderr);
if (!rute.length) { // app satu halaman: rute hash dari nav/sidebar terdeteksi otomatis
  const rt0 = await resolveTarget(page); const b0 = await launch();
  try { const p0 = await b0.newPage({ width: 1280, height: 800 }); await p0.goto(rt0.target, { settle: 1500 });
    rute = await p0.eval(`[...new Set([...document.querySelectorAll('nav a[href^="#"], aside a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && (document.getElementById('view-' + h.slice(1)) || document.querySelector('[data-view="' + h.slice(1) + '"]'))))].slice(0, 6)`); await p0.close(); }
  catch { rute = []; } finally { await b0.close(); rt0.close(); }
}
for (const r of rute) { const x = run('shots.mjs', [page, '--out', join(dir, 'shots'), '--widths', '1280,390', '--scale', scale, '--hash', r]); console.log(r + ': ' + (x.stdout || x.stderr).trim().split(String.fromCharCode(10)).join(' / ')); }
const k = run('keadaan.mjs', [page, '--out', join(dir, 'shots'), '--scale', scale]);
console.log((k.stdout || k.stderr || '').trim());
const l = run('lint.mjs', [page]);
writeFileSync(join(dir, 'pagar-mekanis.txt'), (l.stdout || '') + (l.stderr || ''));
const rt = await resolveTarget(page);
const b = await launch();
try {
  const p = await b.newPage({ width: 1280, height: 800 });
  await p.goto(rt.target, { settle: 2500 }); await p.scrollThrough({ step: 500, delay: 150, max: 40 });
  const txt = await p.eval(`(() => { const o = []; for (const e of document.querySelectorAll('h1,h2,h3,p,li,a,button,label,th,td,figcaption')) { const t = (e.innerText || '').replace(/\\s+/g, ' ').trim(); if (t && t.length < 220) o.push(e.tagName.toLowerCase() + ': ' + t); } return [...new Set(o)].slice(0, 160).join('\\n'); })()`);
  writeFileSync(join(dir, 'teks-terlihat.txt'), txt);
  await p.close();
} finally { await b.close(); rt.close(); }
console.log(`Bukti di ${dir}\nBerikan HANYA folder ini ke kritikus (bukan design.md, kode, atau penjelasan pembuat).`);
