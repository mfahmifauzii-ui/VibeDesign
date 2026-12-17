#!/usr/bin/env node
// vdj-ux aturan: cari data/ux-aturan.csv (UUPM + DK, ~380 aturan). Mengembalikan maks 6 aturan ringkas.
//   node ux.mjs "<kata kunci>" [--platform web|app] [--tingkat P0]
// Contoh: node ux.mjs "form validasi error" --platform app
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCsv, rank } from './lib/csv.mjs';
const a = process.argv.slice(2); let platform = '', tingkat = ''; const qs = [];
for (let i = 0; i < a.length; i++) { if (a[i] === '--platform') platform = a[++i].toLowerCase(); else if (a[i] === '--tingkat') tingkat = a[++i]; else qs.push(a[i]); }
const q = qs.join(' '); if (!q) { console.error('Pemakaian: node ux.mjs "<kata kunci>" [--platform web|app] [--tingkat P0]'); process.exit(2); }
let rows = readCsv(join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'ux-aturan.csv'));
if (platform) rows = rows.filter(r => { const p = (r.platform || '').toLowerCase(); return !p || p.includes('all') || p.includes('both') || p.includes(platform === 'app' ? 'mobile' : 'web') || p.includes(platform); });
if (tingkat) rows = rows.filter(r => r.tingkat === tingkat);
const seen = new Set(); rows = rows.filter(r => { const k = (r.isu || '').toLowerCase().trim(); if (seen.has(k)) return false; seen.add(k); return true; });
const hit = rank(rows, q, [['isu', 4], ['kategori', 3], ['deskripsi', 1], ['lakukan', 1]], 6);
if (!hit.length) { console.log('Tidak ada aturan cocok. Coba kata lain (Inggris juga: form, navigation, loading, error, touch, accessibility).'); process.exit(1); }
const cut = (s, n = 170) => (s || '').length > n ? s.slice(0, n - 1) + '…' : (s || '-');
for (const r of hit) console.log(`- [${r.kategori}${r.tingkat ? ' ' + r.tingkat : ''}] ${r.isu}\n    lakukan: ${cut(r.lakukan)}\n    jangan: ${cut(r.jangan)}`);
