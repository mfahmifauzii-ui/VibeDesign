#!/usr/bin/env node
// Tangkap bukti situs hidup (publik) seperti dilihat pengunjung: tutup banner cookie, gulir dengan roda mouse
// (memicu reveal dan smooth-scroll), ambil bingkai viewport per posisi gulir, desktop 1280x800 dan mobile 390x844.
//   node tangkap.mjs <url> --out <folder> [--desktop 9] [--mobile 6]
// Perlu Playwright (require('playwright') atau /opt/node-tools/node_modules/playwright). Di sandbox cloud: NODE_USE_ENV_PROXY=1.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = req('/opt/node-tools/node_modules/playwright'); }
const a = process.argv.slice(2); let url = null, out = null, nd = 9, nm = 6;
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--desktop') nd = +a[++i]; else if (a[i] === '--mobile') nm = +a[++i]; else url = a[i]; }
if (!url || !out) { console.error('Pemakaian: node tangkap.mjs <url> --out <folder> [--desktop N] [--mobile N]'); process.exit(2); }
out = resolve(out); mkdirSync(join(out, 'shots'), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ACC = /^(accept|accept all|allow all|allow|agree|i agree|got it|ok|okay|alle akzeptieren|akzeptieren|accepter|tout accepter|aceitar|aceitar tudo|aceitar todos|aceptar|accetta|accetto|setuju|terima|continue|close|dismiss|reject all|decline)\b/i;
async function tutupCookie(p) {
  try {
    await p.evaluate((src) => {
      const re = new RegExp(src, 'i');
      const btns = [...document.querySelectorAll('button,a,[role=button]')].filter(b => re.test((b.innerText || '').trim()) && b.getBoundingClientRect().width > 0);
      const inCookie = btns.filter(b => b.closest('[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[id*=gdpr i],[class*=gdpr i],[class*=cc-],[id*=onetrust i],[id*=cookiebot i],[role=dialog]'));
      (inCookie[0] || null)?.click();
    }, ACC.source);
    await sleep(600);
    await p.evaluate(() => { document.querySelectorAll('[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[id*=gdpr i],[id*=onetrust i],[id*=cookiebot i]').forEach(e => { const s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'sticky') e.remove(); }); document.body.style.overflow = ''; });
  } catch {}
}
async function lari(browser, nama, opts, n) {
  const ctx = await browser.newContext(opts); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await sleep(5000); await tutupCookie(p); await sleep(800);
  const h = opts.viewport.height; let i = 0, sama = 0, prev = null;
  await p.mouse.move(opts.viewport.width / 2, h / 2);
  let iter = 0;
  while (i < n && iter++ < n * 3) {
    const buf = await p.screenshot();
    // berhenti bila tampilan tidak berubah dua kali (akhir halaman; situs gulir-virtual tidak mengubah scrollY, jadi pakai gambar)
    if (prev && buf.equals(prev)) { if (++sama >= 2) break; continue; } else sama = 0;
    prev = buf; i++; writeFileSync(join(out, 'shots', `${nama}-s${i}.png`), buf);
    for (let k = 0; k < 3; k++) { await p.mouse.wheel(0, Math.round(h * 0.34)); await sleep(350); }
    await sleep(1200); await tutupCookie(p);
  }
  if (nama === '1280') writeFileSync(join(out, 'teks-terlihat.txt'), (await p.evaluate(() => document.body.innerText)).slice(0, 8000));
  await ctx.close(); return i;
}
const b = await pw.chromium.launch();
const d = await lari(b, '1280', { viewport: { width: 1280, height: 800 } }, nd);
const m = await lari(b, '390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, nm);
await b.close();
writeFileSync(join(out, 'pagar-mekanis.txt'), 'Tidak tersedia (situs publik); abaikan.\n');
console.log(`OK ${url}: ${d} bingkai desktop, ${m} mobile -> ${out}`);
