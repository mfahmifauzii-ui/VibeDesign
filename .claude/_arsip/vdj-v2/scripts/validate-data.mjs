#!/usr/bin/env node
// Validate VDJ data files: required fields, unique ids, contrast of palettes, vocabulary.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = join(HERE, '..', 'data');
const load = f => JSON.parse(readFileSync(join(DATA, f), 'utf8'));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
const HEX = /^#[0-9a-f]{6}$/i;
let errors = 0, warns = 0;
const err = m => { errors++; console.log('GALAT  ' + m); }, warn = m => { warns++; console.log('PERINGATAN  ' + m); };

const W = load('worlds.json');
const MODES = new Set(['persuade', 'experience', 'operate', 'read']);
const ids = new Set(); const famCount = {};
for (const w of W.worlds) {
  const t = `world ${w.id}`;
  for (const k of ['id', 'name', 'family', 'source', 'mode', 'ground', 'palette', 'type', 'signature', 'density', 'motion', 'ban', 'fits', 'avoid']) if (w[k] == null) err(`${t}: field '${k}' hilang`);
  if (ids.has(w.id)) err(`${t}: id ganda`); ids.add(w.id);
  if (!W.families.includes(w.family)) err(`${t}: keluarga '${w.family}' tidak dikenal`);
  famCount[w.family] = (famCount[w.family] || 0) + 1;
  for (const m of w.mode || []) if (!MODES.has(m)) err(`${t}: mode '${m}' tidak dikenal`);
  for (const k of ['ground', 'ink', 'accent', 'accent2']) if (!HEX.test(w.palette?.[k] || '')) err(`${t}: palette.${k} bukan hex`);
  if (HEX.test(w.palette?.ground || '') && HEX.test(w.palette?.ink || '')) {
    const c = cr(w.palette.ground, w.palette.ink); if (c < 4.5) err(`${t}: kontras ink/ground ${c.toFixed(2)} < 4.5`);
    const ca = cr(w.palette.ground, w.palette.accent); if (ca < 3) warn(`${t}: kontras accent/ground ${ca.toFixed(2)} < 3 (aksen hanya untuk dekorasi, bukan teks/kontrol)`);
    const l = lum(w.palette.ground); if (w.ground === 'dark' && l > 0.2) err(`${t}: ground 'dark' tapi terang`); if (w.ground === 'light' && l < 0.5) err(`${t}: ground 'light' tapi gelap`);
  }
  if (!['airy', 'balanced', 'dense'].includes(w.density)) err(`${t}: density tidak valid`);
  if (!w.type?.display || !w.type?.body) err(`${t}: type.display/body hilang`);
}
const mids = new Set();
const M = load('macrostructures.json');
for (const m of M.structures) {
  const t = `macro ${m.id}`;
  for (const k of ['id', 'name', 'modes', 'platform', 'shape', 'signature_layout', 'rut']) if (m[k] == null) err(`${t}: field '${k}' hilang`);
  if (mids.has(m.id)) err(`${t}: id ganda`); mids.add(m.id);
  for (const x of m.modes || []) if (!MODES.has(x)) err(`${t}: mode '${x}' tidak dikenal`);
  if ((m.shape || []).length < 3) warn(`${t}: shape < 3 bagian`);
}
const byMode = {}; for (const w of W.worlds) for (const m of w.mode) byMode[m] = (byMode[m] || 0) + 1;
const mByMode = {}; for (const m of M.structures) for (const x of m.modes) mByMode[x] = (mByMode[x] || 0) + 1;
console.log(`\nDunia: ${W.worlds.length} | keluarga: ${JSON.stringify(famCount)}`);
console.log(`Dunia per mode: ${JSON.stringify(byMode)}`);
console.log(`Macrostructure: ${M.structures.length} | per mode: ${JSON.stringify(mByMode)}`);
console.log(`Hasil: ${errors} galat, ${warns} peringatan`);
process.exit(errors ? 1 : 0);
