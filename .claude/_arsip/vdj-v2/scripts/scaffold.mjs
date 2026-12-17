#!/usr/bin/env node
// VDJ scaffold: writes a project kit from the seed assignment: tokens (from the chosen world), base CSS,
// motion engine for the dealt tier, and a page skeleton. The model never reads the engine code; it fills content.
//   node scaffold.mjs --project <dir> [--stack html] [--tier css|gsap-lenis|webgl] [--demo] [--force]
// Stacks available: html. (next, react-cms, mobile390 are not built yet.)
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeTokens } from './lib/tokens.mjs';
import { HERO_FORMS, HERO_CSS, SLOT_CSS, SECTION_CSS, heroHtml, sectionsHtml } from './lib/compose.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const KITS = join(HERE, '..', 'assets', 'kits');
const args = process.argv.slice(2); const o = { stack: 'html', demo: false, force: false, project: process.cwd() };
for (let i = 0; i < args.length; i++) {
  const a = args[i], n = () => args[++i];
  if (a === '--project') o.project = resolve(n()); else if (a === '--stack') o.stack = n(); else if (a === '--tier') o.tier = n();
  else if (a === '--demo') o.demo = true; else if (a === '--force') o.force = true;
  else { console.error('Argumen tidak dikenal: ' + a); process.exit(2); }
}
const afile = join(o.project, '.vdj', 'assignment.json');
if (!existsSync(afile)) { console.error('Belum ada undian di ' + o.project + '. Jalankan seed.mjs dulu.'); process.exit(2); }
if (!['html', 'react-cms', 'mobile390'].includes(o.stack)) { console.error(`Stack '${o.stack}' belum tersedia (baru: html, react-cms, mobile390).`); process.exit(2); }
const a = JSON.parse(readFileSync(afile, 'utf8'));
const tier = o.tier || a.dealt.motionTier;
if (!['css', 'gsap-lenis', 'webgl'].includes(tier)) { console.error('--tier: css | gsap-lenis | webgl'); process.exit(2); }
const t = await makeTokens(a);
const signature = (t.world && t.world.signature) || a.world.signature;

const put = (rel, content) => {
  const f = join(o.project, rel); mkdirSync(dirname(f), { recursive: true });
  if (existsSync(f) && !o.force && !/^(css\/tokens\.css|\.vdj\/tokens\.json)$/.test(rel)) { console.log(`lewati ${rel} (sudah ada; --force untuk menimpa)`); return; }
  writeFileSync(f, content); console.log('tulis  ' + rel);
};
const copy = (from, rel) => put(rel, readFileSync(join(KITS, from), 'utf8'));

put('css/tokens.css', t.css);
put('.vdj/tokens.json', JSON.stringify(t.json, null, 1));
copy('base/base.css', 'css/base.css');

const demo = o.demo;
if (o.stack === 'mobile390') {
  // mobile mock: a 430px column with safe areas, app bar, tab bar, bottom sheet (plain HTML, opens from disk)
  const M = 'mobile390';
  const fillDemo = s => (demo ? s.replace(/\[ISI[^\]]*\]/g, 'Contoh') : s);
  put('index.html', fillDemo(readFileSync(join(KITS, M, 'index.html.tpl'), 'utf8')).replace('<div class="phone">', `<div class="phone" data-signature="${signature.replace(/"/g, '&quot;')}">`).replace('{{TITLE}}', demo ? 'Uji kit VDJ' : '[ISI judul halaman]').replace('{{THEME}}', t.colors.ground)
    .replace('{{FONT_LINKS}}', t.fontLinks.map(f => `<link rel="stylesheet" href="${f.url}">`).join('\n')).replace('{{MACRO_SHAPE}}', a.macro.shape.join(' > ').replace(/--/g, '-')));
  copy(`${M}/app.css`, 'css/app.css'); copy(`${M}/app.js`, 'js/app.js');
  console.log(`\nKit mobile390 siap (dunia ${a.chosen || a.world.id}). Isi semua [ISI ...], lalu: floor-lint.mjs ${join(o.project, 'index.html')} --project ${o.project}`);
  process.exit(0);
}
if (o.stack === 'react-cms') {
  // operate surfaces: React + Vite + TypeScript, primitives named after Midas templates, real loading/empty/error states
  const R = 'react-cms';
  const fillDemo = s => (demo ? s.replace(/\[ISI[^\]]*\]/g, 'Contoh') : s);
  const name = (o.project.split(/[\\/]/).pop() || 'app').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  put('package.json', readFileSync(join(KITS, R, 'package.json.tpl'), 'utf8').replace('{{NAME}}', name));
  put('index.html', readFileSync(join(KITS, R, 'index.html.tpl'), 'utf8').replace('{{TITLE}}', demo ? 'Uji kit VDJ' : '[ISI judul halaman]').replace('{{FONT_LINKS}}', t.fontLinks.map(f => `<link rel="stylesheet" href="${f.url}">`).join('\n')));
  copy(`${R}/vite.config.ts`, 'vite.config.ts'); copy(`${R}/tsconfig.json`, 'tsconfig.json');
  for (const f of ['ui.tsx', 'ui.css', 'app.css', 'main.tsx', 'vite-env.d.ts']) copy(`${R}/src/${f}`, `src/${f}`);
  put('src/App.tsx', fillDemo(readFileSync(join(KITS, R, 'src', 'App.tsx'), 'utf8')).replace('<div className="shell">', `<div className="shell" data-signature={${JSON.stringify(signature)}}>`));
  console.log(`\nKit react-cms siap (dunia ${a.chosen || a.world.id}). Jalankan: npm install && npm run dev. Isi semua [ISI ...], lalu: floor-lint.mjs http://localhost:5199 --project ${o.project}`);
  process.exit(0);
}
const heroKind = HERO_FORMS[a.dealt.heroForm] || 'type';
const hero = heroHtml(heroKind, { demo, tier, signature });
const demoSection = sectionsHtml(a.macro.shape, a.seed, demo, tier);
const scripts = tier === 'css' ? '<script defer src="js/reveal.js"></script>'
  : tier === 'gsap-lenis' ? '<script defer src="js/motion.js"></script>'
  : '<script defer src="js/motion.js"></script>\n<script defer src="js/gl-hero.js"></script>';
if (tier === 'css') copy('motion/css/reveal.js', 'js/reveal.js');
else { copy('motion/gsap-lenis/motion.js', 'js/motion.js'); if (tier === 'webgl') copy('motion/webgl/gl-hero.js', 'js/gl-hero.js'); }

const site = `/* site.css: komposisi khusus proyek ini (hero ${heroKind}). Hanya pakai variabel dari tokens.css. */
.site-header{display:flex;align-items:center;justify-content:space-between;min-height:72px}
.brand{display:inline-flex;align-items:center;min-height:44px;font-family:var(--font-display);font-size:var(--step-1);color:var(--color-ink);text-decoration:none}
.site-header nav a{display:inline-flex;align-items:center;min-height:44px;padding-inline:var(--space-2);color:var(--color-ink)}
.site-footer{padding-block:var(--space-6);color:var(--color-ink-soft)}
` + HERO_CSS + SLOT_CSS + SECTION_CSS;
put('css/site.css', site);
put('index.html', readFileSync(join(KITS, 'html', 'index.html.tpl'), 'utf8')
  .replace('{{LANG}}', 'id').replace('{{TITLE}}', demo ? 'Uji kit VDJ' : '[ISI judul halaman]').replace('{{DESCRIPTION}}', demo ? 'Halaman uji kit VDJ.' : '[ISI deskripsi]')
  .replace('{{FONT_LINKS}}', t.fontLinks.map(f => `<link rel="stylesheet" href="${f.url}">`).join('\n'))
  .replace('[ISI tautan navigasi]', demo ? 'Bagian' : '[ISI tautan navigasi]').replace('[ISI footer: alamat nyata, kontak, hak cipta]', demo ? 'Footer contoh' : '[ISI footer: alamat nyata, kontak, hak cipta]')
  .replace('{{BRAND}}', demo ? 'Contoh' : '[ISI nama]').replace('{{HERO}}', hero + '\n' + demoSection)
  .replace('{{MACRO_SHAPE}}', a.macro.shape.join(' > ').replace(/--/g, '-')).replace('{{SCRIPTS}}', scripts));
console.log(`\nKit html siap (tier ${tier}, dunia ${a.chosen || a.world.id}, hero ${heroKind}, ${a.macro.shape.length} section dari macrostructure ${a.macro.id}). Isi semua [ISI ...] lalu: floor-lint.mjs ${join(o.project, 'index.html')} --project ${o.project}`);
