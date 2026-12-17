#!/usr/bin/env node
// Observe public sites made by people: write a short reference card (what a visitor sees, measured) and the
// lint checks that fire on it. Used to calibrate thresholds so the Floor lint does not flag normal human work.
//   node observe.mjs <url...> [--out dir] [--list file]     observe sites (public pages only; nothing is stored but text)
//   node observe.mjs --calibrate [--out dir]                 compute data/calibration.json from observed cards
// Cards are notes in our own words with label `observed`; no screenshots or source are saved.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './lib/cdp.mjs';
import { renderPage } from './lib/render.mjs';
import { renderFindings, DEFAULTS } from './lib/checks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = join(HERE, '..', 'data');
const args = process.argv.slice(2);
const o = { out: join(DATA, 'refs'), urls: [], calibrate: false, timeout: 100000 };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--out') o.out = resolve(args[++i]); else if (a === '--calibrate') o.calibrate = true; else if (a === '--timeout') o.timeout = +args[++i];
  else if (a === '--list') o.urls.push(...readFileSync(args[++i], 'utf8').split('\n').map(s => s.trim()).filter(s => /^https?:/.test(s)));
  else if (/^https?:/.test(a)) o.urls.push(a);
  else { console.error('Argumen tidak dikenal: ' + a); process.exit(2); }
}
const slugOf = u => new URL(u).hostname.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
const pct = (arr, p) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };

function card(url, fp, findings) {
  const d = fp, t = d.tics;
  const shape = d.sections.slice(0, 8).map(s => `${Math.round(s.h * 100)}${s.center > 0.6 ? 'c' : ''}${s.cols > 1 ? '/' + s.cols + 'k' : ''}${s.imgs ? '*' : ''}`).join(' ');
  const mo = d.motion; const libs = ['gsap', 'lenis', 'three', 'motionLib'].filter(k => mo[k]).join('+') + (mo.bigCanvas ? '+canvas-besar' : '') || 'css-saja';
  const lint = findings.length ? findings.map(f => `${f.code}(${f.level[0]})`).join(' ') : 'tidak ada';
  return [
    `# ${new URL(url).hostname}`,
    `url ${url} | diamati ${new Date().toISOString().slice(0, 10)} | label observed | 1280px`,
    `bentuk: ${d.sectionCount} section, tinggi ${d.docH}px; per section %tinggi[c=tengah,Nk=kolom,*=gambar]: ${shape}`,
    `tipe: judul ${d.type.head}${d.type.serifHeading ? ' (serif)' : ''}${d.type.condensedHead ? ' (kondensed)' : ''}, isi ${d.type.body}; H1 ${Math.round(d.hero.h1Size)}px rata ${d.hero.h1Align}${d.hero.h1Upper ? ' kapital' : ''}`,
    `warna: latar ${d.color.bg} (${d.color.dark ? 'gelap' : 'terang'}), aksen ${d.color.accents.slice(0, 2).join(' ') || '-'}`,
    `gerak: ${libs}; animasi ${mo.anims}; reveal ${mo.reveal ? 'ya' : 'tidak'}; reduced-motion ${mo.reducedMotion ? 'ya' : 'tidak'}`,
    `tic: eyebrow ${t.upperTracked}, titik-tengah ${t.dotJoin}, mono ${Math.round(t.monoRatio * 100)}%, kartu ${d.shape.cardCount}/${d.shape.cardGroups} grup, emoji ${t.emoji}, gradien ${d.shape.gradients}, hero-gambar ${d.hero.image ? 'ya' : 'tidak'}`,
    `lint pada situs ini: ${lint}`,
  ].join('\n') + '\n';
}

async function observe() {
  mkdirSync(o.out, { recursive: true });
  const browser = await launch(); const helper = await browser.newPage({ width: 400, height: 300 });
  const ok = [], bad = [];
  try {
    for (const url of o.urls) {
      process.stderr.write(`observe ${url} ... `);
      try {
        const r = await Promise.race([
          renderPage(browser, helper, url, { widths: [1280, 390, 1920], shots: 'none', allowRemote: true, settle: 1500 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout ' + o.timeout + 'ms')), o.timeout)),
        ]);
        const findings = renderFindings(r, { isUrl: true, T: DEFAULTS });
        const slug = slugOf(url); const fp = r.widths[1280].fp; const m390 = r.widths[390]?.fp?.floor || {};
        writeFileSync(join(o.out, slug + '.md'), card(url, fp, findings));
        writeFileSync(join(o.out, slug + '.json'), JSON.stringify({ url, observedAt: new Date().toISOString(), tics: fp.tics, floor: fp.floor, shape: fp.shape, type: fp.type, color: fp.color, motion: fp.motion, sectionCount: fp.sectionCount, docH: fp.docH, hero: fp.hero, imagery: fp.imagery, m: { tapSmall: m390.tapSmall ?? 0, overflowX: !!m390.overflowX }, findings: findings.map(f => ({ code: f.code, level: f.level })) }, null, 1));
        ok.push(url); process.stderr.write(`ok (${findings.length} temuan)\n`);
      } catch (e) { bad.push([url, e.message]); process.stderr.write(`GAGAL ${e.message}\n`); }
    }
  } finally { await browser.close(); }
  console.log(`diamati ${ok.length}, gagal ${bad.length}${bad.length ? ': ' + bad.map(b => b[0] + ' (' + b[1] + ')').join('; ') : ''}\nkartu: ${o.out}`);
}

function calibrate() {
  const files = existsSync(o.out) ? readdirSync(o.out).filter(f => f.endsWith('.json')) : [];
  const sites = files.map(f => JSON.parse(readFileSync(join(o.out, f), 'utf8')));
  const n = sites.length;
  if (!n) { console.error('Belum ada kartu di ' + o.out); process.exit(2); }
  const codes = {}; for (const s of sites) for (const f of s.findings) codes[f.code] = (codes[f.code] || 0) + 1;
  const rates = Object.fromEntries(Object.entries(codes).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(v / n).toFixed(2)]));
  const col = fn => sites.map(fn);
  const stat = arr => ({ p50: pct(arr, 0.5), p90: pct(arr, 0.9), max: Math.max(...arr) });
  const stats = {
    eyebrow: stat(col(s => s.tics.upperTracked)), dotJoin: stat(col(s => s.tics.dotJoin)), nestedCards: stat(col(s => s.floor.nestedCards)),
    wordsFirstView: stat(col(s => s.floor.wordsFirstView)), tapSmall: stat(col(s => s.m?.tapSmall ?? 0)), monoPct: stat(col(s => Math.round(s.tics.monoRatio * 100))), emoji: stat(col(s => s.tics.emoji)),
    sections: stat(col(s => s.sectionCount)), cardGroups: stat(col(s => s.shape.cardGroups)),
  };
  const share = fn => +(sites.filter(fn).length / n).toFixed(2);
  const facts = {
    heroCentered: share(s => s.hero.h1Align === 'center'), heroHasImage: share(s => s.hero.image === 1), serifHeading: share(s => s.type.serifHeading), condensedHead: share(s => s.type.condensedHead),
    dark: share(s => s.color.dark), usesGsap: share(s => s.motion.gsap), usesLenis: share(s => s.motion.lenis), usesThreeOrCanvas: share(s => s.motion.three), bigCanvas: share(s => s.motion.bigCanvas), reducedMotion: share(s => s.motion.reducedMotion),
  };
  const out = { n, calibratedAt: new Date().toISOString(), rates, stats, facts, source: 'observe.mjs' };
  if (n >= 15) {
    // Only look-and-feel tics are calibrated to human sites. Accessibility checks (tap size, alt, console) keep our own
    // standard: human sites fail them often (tap targets: median 20 small ones), which is not a reason to allow them.
    // threshold = just above what 90% of observed human sites reach, never below the default (mono: p90 + 3 points)
    out.thresholds = {
      eyebrowFail: Math.max(DEFAULTS.eyebrowFail, stats.eyebrow.p90 + 1), dotFail: Math.max(DEFAULTS.dotFail, stats.dotJoin.p90 + 1),
      nestedCardsWarn: Math.max(DEFAULTS.nestedCardsWarn, stats.nestedCards.p90 + 1), wordsWarn: Math.max(DEFAULTS.wordsWarn, stats.wordsFirstView.p90 + 1),
      monoWarn: +((stats.monoPct.p90 + 3) / 100).toFixed(2),
    };
  } else out.note = `n=${n} < 15: thresholds tidak diubah (masih default)`;
  writeFileSync(join(DATA, 'calibration.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
}

if (o.calibrate) calibrate();
else if (o.urls.length) observe().catch(e => { console.error(e.message); process.exit(2); });
else { console.error('Pemakaian: observe.mjs <url...> | --calibrate'); process.exit(2); }
