#!/usr/bin/env node
// VDJ Floor lint: hard rules a page must pass before hand-off. Static checks on HTML/CSS + checks measured
// in a real browser at 1280, 390 and 1920. FAIL = fix before delivering. WARN = fix or justify in DESIGN.md.
//   node floor-lint.mjs <page.html|URL> [--project <dir>] [--out <dir>] [--no-render] [--json]
import { existsSync, readFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { launch } from './lib/cdp.mjs';
import { renderPage } from './lib/render.mjs';
import { renderFindings } from './lib/checks.mjs';

const args = process.argv.slice(2); const o = { render: true };
let target = null;
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--project') o.project = resolve(args[++i]); else if (a === '--out') o.out = resolve(args[++i]); else if (a === '--no-render') o.render = false; else if (a === '--json') o.json = true; else target = a; }
if (!target) { console.error('Pemakaian: node floor-lint.mjs <page.html> [--project dir] [--out dir] [--no-render] [--json]'); process.exit(2); }
const isUrl = /^https?:|^file:/.test(target);
const pagePath = isUrl ? null : resolve(target);
if (pagePath && !existsSync(pagePath)) { console.error('Berkas tidak ada: ' + pagePath); process.exit(2); }

const findings = [];
const add = (level, code, msg, ev) => findings.push({ level, code, msg, ev });
const FAIL = 'FAIL', WARN = 'WARN';

// ---- locate assignment
function findAssignment() {
  let d = o.project || (pagePath ? dirname(pagePath) : process.cwd());
  for (let i = 0; i < 5; i++) { const f = join(d, '.vdj', 'assignment.json'); if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8')); const p = dirname(d); if (p === d) break; d = p; }
  return null;
}
const assignment = findAssignment();

// ---- static: collect html + css
let html = '', cssSources = [];
if (pagePath) {
  html = readFileSync(pagePath, 'utf8');
  const base = dirname(pagePath);
  const order = [];
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|<link[^>]+rel=["']stylesheet["'][^>]*>/gi)) {
    if (m[1] !== undefined) order.push({ name: 'inline <style>', css: m[1] });
    else { const h = /href=["']([^"']+)["']/i.exec(m[0]); if (h && !/^(https?:)?\/\//.test(h[1])) { const f = resolve(base, h[1].split('?')[0]); if (existsSync(f)) order.push({ name: h[1], css: readFileSync(f, 'utf8') }); } }
  }
  cssSources = order;
}
// URL target (dev server of a Next.js / React project): scan the project's own source instead
let jsText = '';
if (!pagePath && o.project) {
  const SKIPD = new Set(['node_modules', '.next', 'dist', 'build', '.git', '.vdj', '.turbo', 'coverage', 'out']);
  let n = 0;
  const walk = (d, depth) => {
    if (depth > 6 || n > 600) return;
    let ents; try { ents = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.name.startsWith('.') && e.name !== '.') { if (e.isDirectory()) continue; }
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!SKIPD.has(e.name)) walk(p, depth + 1); }
      else if (/\.css$/i.test(e.name)) { n++; cssSources.push({ name: p, css: readFileSync(p, 'utf8') }); }
      else if (/\.html?$/i.test(e.name) && statSync(p).size < 2000000) { n++; const h = readFileSync(p, 'utf8'); for (const m of h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) cssSources.push({ name: p + ' <style>', css: m[1] }); jsText += '\n' + (h.match(/<script[\s\S]*?<\/script>/gi) || []).join('\n'); }
      else if (/\.(m?[jt]sx?)$/i.test(e.name) && statSync(p).size < 400000) { n++; jsText += '\n' + readFileSync(p, 'utf8'); }
    }
  };
  walk(o.project, 0);
}
const css = cssSources.map(s => s.css).join('\n');
const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
const scriptText = ((html.match(/<script[\s\S]*?<\/script>/gi) || []).join('\n') + jsText).toLowerCase();
const staticOk = !!pagePath || cssSources.length > 0;
if (!staticOk) add(WARN, 'F0-static', o.project
  ? `Pemeriksaan statis (stempel, token, transition, fokus, reduced-motion) TIDAK berjalan: tidak ada berkas CSS/HTML sumber di ${o.project}. Jangan dianggap lulus.`
  : 'Pemeriksaan statis (stempel, token, transition, fokus, reduced-motion) TIDAK berjalan: target URL tanpa --project. Tambahkan --project <folder proyek> agar CSS sumber dipindai; tanpa itu jangan dianggap lulus.', target);

if (staticOk) {
  // S1 stamp: first non-empty line of a stylesheet
  const STAMP = /^\/\*\s*VDJ\b[^*]*?world:([a-z0-9-]+)[^*]*?macro:([a-z0-9-]+)[^*]*?seed:(\d+)/;
  const firstCss = cssSources[0]?.css.replace(/^\s+/, '') || '';
  let st = STAMP.exec(firstCss);
  if (!st) for (const s of cssSources) { st = STAMP.exec(s.css.replace(/^\s+/, '')); if (st) break; }
  if (!st) add(FAIL, 'F1-stamp', 'Baris pertama CSS bukan stempel VDJ (/* VDJ world:<id> macro:<id> seed:<n> */). Undian belum dijalankan atau stempel dihapus.', cssSources[0] ? firstCss.slice(0, 80) : 'tidak ada CSS');
  else if (!assignment) add(WARN, 'F1-stamp', 'Stempel ada tapi .vdj/assignment.json tidak ditemukan; tidak bisa diverifikasi terhadap undian.', `world:${st[1]}`);
  else if (st[1] !== (assignment.chosen || assignment.world.id) || st[2] !== assignment.macro.id || String(assignment.seed) !== st[3]) add(FAIL, 'F1-stamp', 'Stempel tidak cocok dengan undian. Bila penantang menang, catat dengan: seed.mjs --choose <id> --project <folder>.', `stempel ${st[1]}/${st[2]}/${st[3]} vs undian ${assignment.chosen || assignment.world.id}/${assignment.macro.id}/${assignment.seed}`);

  // S2 tokens: literals outside :root
  let fontLit = 0, colorLit = 0; const fontEv = [], colorEv = [];
  for (const m of cssNoComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim(); if (/^@keyframes|^from|^to|^\d+%/.test(sel)) continue;
    if (/:root|\[data-theme|@theme|^html$|^html\b[^a-z]/.test(sel) && !/\s/.test(sel.replace(/,\s*/g, ','))) continue;
    for (const d of m[2].split(';')) {
      const i = d.indexOf(':'); if (i < 0) continue; const prop = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).trim();
      if (prop === 'font-family' && !/var\(/.test(val) && !/^(inherit|initial|unset)$/.test(val)) { fontLit++; if (fontEv.length < 3) fontEv.push(`${sel.slice(0, 30)}{font-family:${val.slice(0, 30)}}`); }
      else if (/^(color|background(-color|-image)?|border(-\w+)*-color|border|outline(-color)?|fill|stroke|box-shadow|text-shadow|caret-color|accent-color)$/.test(prop) && /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(val.replace(/var\([^)]*\)/g, ''))) { colorLit++; if (colorEv.length < 3) colorEv.push(`${sel.slice(0, 30)}{${prop}:${val.slice(0, 24)}}`); }
    }
  }
  if (fontLit > 0) add(FAIL, 'F2-token-font', `${fontLit} font-family literal di luar blok token (:root). Semua font lewat variabel.`, fontEv.join(' | '));
  if (colorLit > 30) add(FAIL, 'F2-token-warna', `${colorLit} literal warna di luar blok token.`, colorEv.join(' | '));
  else if (colorLit > 0) add(WARN, 'F2-token-warna', `${colorLit} literal warna di luar blok token (batas FAIL: 30).`, colorEv.join(' | '));

  // S3 transitions/animations
  if (/transition(-property)?\s*:\s*[^;}]*\ball\b/i.test(cssNoComments)) add(FAIL, 'F3-transition-all', 'Ada `transition: all`. Sebutkan properti yang bergerak.', '');
  const layoutProps = /\b(width|height|top|left|margin(-\w+)?|padding(-\w+)?)\b/;
  const trProps = [...cssNoComments.matchAll(/transition(?:-property)?\s*:\s*([^;}]*)/gi)].map(m => m[1].replace(/\d*\.?\d+m?s/g, '')).filter(v => layoutProps.test(v));
  if (trProps.length) add(FAIL, 'F3-layout-anim', 'Transisi pada properti layout (width/height/top/left/margin/padding). Pakai transform/opacity/clip-path.', trProps.slice(0, 2).join(' | ').trim());
  for (const k of cssNoComments.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) if (layoutProps.test(k[2].replace(/transform[^;}]*/g, ''))) { add(FAIL, 'F3-layout-anim', `@keyframes ${k[1]} menganimasikan properti layout.`, ''); break; }
  // S4 overflow
  if (/(html|body)[^{]*\{[^}]*overflow-x\s*:\s*hidden/i.test(cssNoComments)) add(WARN, 'F4-overflow', 'overflow-x: hidden pada html/body menyembunyikan masalah dan merusak position: sticky. Pakai `clip` dan perbaiki sumbernya.', '');
  if (/\b100vw\b/.test(cssNoComments)) add(WARN, 'F4-overflow', '100vw ikut menghitung scrollbar dan memicu geser horizontal.', '');
  // S5 focus
  if ((!pagePath || /<(a|button|input|select|textarea)\b/i.test(html)) && !/:focus-visible|focus-visible:/.test(cssNoComments + scriptText)) add(FAIL, 'F5-focus', 'Tidak ada gaya :focus-visible untuk elemen interaktif.', '');
  // S6 reduced motion
  const motionish = /@keyframes|transition\s*:|animation\s*:/.test(cssNoComments) || /gsap|lenis|three|requestanimationframe|motion/.test(scriptText);
  if (motionish && !/prefers-reduced-motion/.test(cssNoComments + scriptText)) add(FAIL, 'F6-reduced-motion', 'Ada gerak tetapi tidak ada penanganan prefers-reduced-motion.', '');
  // S7 content hygiene (static)
  if (pagePath && !/<html[^>]*\blang=/i.test(html)) add(WARN, 'F7-lang', 'Elemen <html> tanpa atribut lang.', '');
  if (pagePath && /<meta[^>]+name=["']viewport["']/i.test(html) === false) add(FAIL, 'F7-viewport', 'Tidak ada meta viewport.', '');
}

// ---- render checks
async function renderChecks() {
  const outDir = o.out || (pagePath ? join(dirname(pagePath), '.vdj', 'lint') : resolve('.vdj/lint'));
  mkdirSync(outDir, { recursive: true });
  const browser = await launch(); const helper = await browser.newPage({ width: 400, height: 300 });
  let r;
  try { r = await renderPage(browser, helper, pagePath || target, { outDir, name: 'lint', widths: [1280, 390, 1920], shots: 'fold' }); } finally { await browser.close(); }
  for (const f of renderFindings(r, { assignment, isUrl: !pagePath })) add(f.level, f.code, f.msg, f.ev);
  return { r };
}

(async () => {
  let rendered = null;
  if (o.render) { try { rendered = await renderChecks(); } catch (e) { add(FAIL, 'R0-render', 'Render gagal: ' + e.message, ''); } }
  else add(WARN, 'R0-render', 'Render dilewati (--no-render): pemeriksaan di browser tidak berjalan, jadi tidak boleh dianggap lulus.', '');
  findings.sort((a, b) => (a.level === FAIL ? 0 : 1) - (b.level === FAIL ? 0 : 1) || a.code.localeCompare(b.code));
  const nf = findings.filter(f => f.level === FAIL).length, nw = findings.filter(f => f.level === WARN).length;
  if (o.json) { console.log(JSON.stringify({ target, fails: nf, warns: nw, findings, assignment: assignment ? { world: assignment.world.id, macro: assignment.macro.id, seed: assignment.seed } : null }, null, 1)); process.exit(nf ? 1 : 0); }
  for (const f of findings) console.log(`${f.level} ${f.code}: ${f.msg}${f.ev ? ' [' + String(f.ev).slice(0, 90) + ']' : ''}`);
  const incomplete = !o.render || !staticOk;
  console.log(`${nf ? 'GAGAL' : incomplete ? 'TIDAK LENGKAP' : 'LULUS'}: ${nf} FAIL, ${nw} WARN${o.render ? '' : ' (render tidak jalan)'}${staticOk ? '' : ' (statis tidak jalan)'}${assignment ? '' : ' (tanpa undian)'}`);
  process.exit(nf ? 1 : incomplete ? 3 : 0);
  process.exit(nf ? 1 : 0);
})();
