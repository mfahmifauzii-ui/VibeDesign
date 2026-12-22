#!/usr/bin/env node
// vdj-jury keadaan: tangkapan SETELAH interaksi (dialog, menu mobile, detail item, galat form, ?state=kosong|galat),
// supaya kritikus tidak hanya menilai layar diam. Hanya halaman lokal (tombol diklik). Keadaan yang tidak ada dilewati.
//   node keadaan.mjs <halaman.html|folder> --out <dir> [--scale 0.6]
// Keluaran: <out>/keadaan-<nama>-<lebar>-s1.png
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { launch, toUrl, isLocalUrl } from './lib/cdp.mjs';
import { resolveTarget } from './lib/static.mjs';
const a = process.argv.slice(2); let target = null, out = 'shots', scale = 1;
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--scale') scale = Math.min(1, Math.max(0.3, Number(a[++i]) || 1)); else target = a[i]; }
if (!target) { console.error('Pemakaian: node keadaan.mjs <halaman> --out dir'); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VIS = `const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };`;
// Tiap aksi mengembalikan true hanya bila layar benar-benar berubah menjadi keadaan itu.
const AKSI = [
  { nama: 'dialog', lebar: [1280, 390], js: `(async () => { ${VIS}
      const open = () => [...document.querySelectorAll('dialog[open], [role=dialog]')].some(vis);
      if (open()) return false;
      const c = [...document.querySelectorAll('#aksi-utama, [aria-haspopup=dialog], [data-open-dialog], button')].filter((b) => vis(b) && (b.matches('#aksi-utama,[aria-haspopup=dialog],[data-open-dialog]') || /tambah|baru|buat|pesan|booking|daftar|langganan/i.test(b.textContent))).slice(0, 4);
      for (const b of c) { b.click(); await new Promise((r) => setTimeout(r, 350)); if (open()) return true; }
      return false; })()` },
  { nama: 'menu', lebar: [390], js: `(async () => { ${VIS}
      const b = [...document.querySelectorAll('button, summary, [role=button]')].find((e) => vis(e) && (e.getAttribute('aria-expanded') === 'false' || /menu|burger|nav-toggle/i.test((e.getAttribute('aria-label') || '') + ' ' + e.className + ' ' + e.textContent.trim().slice(0, 12))));
      if (!b) return false; b.click(); return true; })()` },
  { nama: 'detail', lebar: [390], js: `(async () => { ${VIS}
      const b = [...document.querySelectorAll('.p-baris, tbody tr[tabindex]')].find(vis);
      if (!b) return false; b.click(); return true; })()` },
  { nama: 'galatform', lebar: [390], js: `(async () => { ${VIS}
      const f = [...document.querySelectorAll('form')].find((x) => vis(x) && x.querySelector('[required]'));
      if (!f) return false; const s = f.querySelector('[type=submit], button:not([type=button])'); if (!s) return false;
      s.click(); await new Promise((r) => setTimeout(r, 300));
      const err = [...f.querySelectorAll('[aria-invalid=true], .field__error, [role=alert]')].some(vis);
      if (err) f.scrollIntoView({ block: 'center' }); return err; })()` },
];
mkdirSync(out, { recursive: true });
const rt = await resolveTarget(target);
const url = toUrl(rt.target);
if (!isLocalUrl(url)) { console.log('keadaan: dilewati (halaman non-lokal)'); rt.close(); process.exit(0); }
const b = await launch(); const hasil = [];
async function shot(nama, w, query, js) {
  const mobile = w < 700, p = await b.newPage({ width: w, height: mobile ? 844 : 800, mobile });
  try {
    await p.goto(url + query, { settle: 1800 });
    await p.eval(`document.documentElement.style.scrollBehavior='auto'`);
    if (js && !(await p.eval(js))) return;
    await sleep(1200);
    writeFileSync(join(out, `keadaan-${nama}-${w}-s1.png`), await p.screenshot({ scale: mobile ? 1 : scale }));
    hasil.push(`${nama} ${w}`);
  } catch (e) { console.log(`keadaan ${nama} ${w}: gagal (${e.message.split('\n')[0]})`); } finally { await p.close(); }
}
try {
  for (const x of AKSI) for (const w of x.lebar) await shot(x.nama, w, '', x.js);
  // ?state= hanya bila skrip halaman memang membacanya (kit cms). file:// tidak bisa fetch, jadi skrip lokal dibaca dari disk.
  const p = await b.newPage({ width: 1280, height: 800 });
  await p.goto(url, { settle: 800 });
  const skrip = await p.eval(`[...document.scripts].map((s) => ({ src: s.src, teks: s.textContent }))`);
  let kode = '';
  for (const x of skrip) { if (!x.src) kode += x.teks; else try { kode += x.src.startsWith('file:') ? readFileSync(fileURLToPath(x.src), 'utf8') : isLocalUrl(x.src) ? await (await fetch(x.src)).text() : ''; } catch {} }
  await p.close();
  if (/get\(['"]state['"]\)/.test(kode)) for (const s of ['kosong', 'galat']) await shot(s, 390, `?state=${s}`);
} finally { await b.close(); rt.close(); }
console.log(`keadaan: ${hasil.join(', ') || 'tidak ada keadaan interaktif'}`);
