#!/usr/bin/env node
// Look up the VDJ industry index (161 industries) for a brief. Prints at most 3 compact lines.
//   node industry.mjs "barbershop Kemang"
import { findIndustries } from './lib/tags.mjs';
const q = process.argv.slice(2).join(' ');
if (!q) { console.error('Pemakaian: node industry.mjs "<brief atau industri>"'); process.exit(2); }
const hits = findIndustries(q, 3);
if (!hits.length) { console.log('INDUSTRI BELUM ADA di indeks. Jangan mengarang: minta 1-2 referensi dari pengguna atau amati situs nyata (observe.mjs).'); process.exit(1); }
for (const e of hits) console.log(`${e.k} | isi wajib: ${e.sig || '-'} | hindari: ${e.anti || '-'} | contoh (belum diverifikasi): ${e.ex.map(x => x[0]).join(', ')}`);
