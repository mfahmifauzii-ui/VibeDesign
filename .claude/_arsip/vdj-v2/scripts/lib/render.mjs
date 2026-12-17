// Render a page at given widths, save screenshots, return its fingerprint and a small visual thumbnail.
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { FINGERPRINT_JS } from './fingerprint.mjs';

export function pageName(target) {
  const p = resolve(target); const base = basename(p, extname(p));
  const parent = basename(dirname(p)), grand = basename(dirname(dirname(p)));
  // two folder levels so ab-test/barbershop/b and ab-test/b never share a name (and a fp.json file)
  return (base === 'index' || base === 'landing' ? `${grand}-${parent}` : `${grand}-${parent}-${base}`).replace(/[^a-z0-9_-]+/gi, '-').toLowerCase();
}

// 16x10 RGB grid of the first viewport (what the eye reads before scrolling)
async function thumbnail(helper, png, vw, vh) {
  const b64 = png.toString('base64');
  return helper.eval(`(async () => {
    const img = new Image(); img.src = 'data:image/png;base64,${b64}'; await img.decode();
    const sh = Math.min(img.height, ${vh});
    const c = document.createElement('canvas'); c.width = 16; c.height = 10;
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, img.width, sh, 0, 0, 16, 10);
    const d = g.getImageData(0, 0, 16, 10).data, out = [];
    for (let i = 0; i < d.length; i += 4) out.push(d[i], d[i + 1], d[i + 2]);
    return out;
  })()`);
}

// shots: 'all' (fold + full page) | 'fold' (first viewport only; cheaper) | 'none'
export async function renderPage(browser, helper, target, { outDir, name = pageName(target), widths = [1280, 390], settle = 700, shots = 'all', allowRemote = false } = {}) {
  if (outDir) mkdirSync(outDir, { recursive: true });
  const res = { name, target, widths: {} };
  for (const w of widths) {
    const mobile = w < 600; const h = mobile ? 844 : 800;
    const page = await browser.newPage({ width: w, height: h, mobile, allowRemote });
    try {
      await page.goto(target, { settle });
      // pages with a motion engine get up to 9s to report data-motion-ready (esm.sh can be slow); others continue at once
      await page.eval(`new Promise(res => { const t0 = Date.now(); const need = !!document.querySelector('script[src*="motion"],script[src*="reveal"]'); (function w(){ if (!need || document.documentElement.dataset.motionReady || Date.now() - t0 > 9000) res(true); else setTimeout(w, 150); })(); })`).catch(() => {});
      await page.scrollThrough();
      const fold = await page.screenshot({ full: false });
      const full = shots === 'all' ? await page.screenshot({ full: true }) : null;
      const fp = await page.eval(FINGERPRINT_JS);
      const entry = { fp, foldFile: null, fullFile: null, errors: [...page.errors] };
      if (outDir && shots !== 'none') {
        entry.foldFile = join(outDir, `${name}-${w}-fold.png`); writeFileSync(entry.foldFile, fold);
        if (full) { entry.fullFile = join(outDir, `${name}-${w}-full.png`); writeFileSync(entry.fullFile, full); }
      }
      if (w >= 900) entry.thumb = await thumbnail(helper, fold, w, h);
      res.widths[w] = entry;
    } finally { await page.close(); }
  }
  if (outDir) writeFileSync(join(outDir, `${name}.fp.json`), JSON.stringify(res, null, 1));
  return res;
}
