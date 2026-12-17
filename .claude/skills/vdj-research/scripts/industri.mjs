#!/usr/bin/env node
// vdj-research industri: cari data/industri.csv (DK + UUPM), referensi.csv (situs yang pernah diamati), pola-landing.csv.
//   node industri.mjs "<brief atau industri>" [--json]
// Keluaran maks ~12 baris pendek. HANYA masukan (isi wajib, anti-pola, tugas pengguna); bukan arah visual.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCsv, rank } from './lib/csv.mjs';
const D = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const q = process.argv.slice(2).filter(a => !a.startsWith('--')).join(' ');
if (!q) { console.error('Pemakaian: node industri.mjs "<brief atau industri>"'); process.exit(2); }
const cut = (s, n = 160) => (s || '').length > n ? s.slice(0, n - 1) + '…' : (s || '-');
const ind = readCsv(join(D, 'industri.csv'));
const dk = rank(ind.filter(r => r.sumber === 'dk'), q, [['nama', 4], ['kata_kunci', 4], ['kategori', 2], ['tugas_pengguna', 1]], 2);
const up = rank(ind.filter(r => r.sumber === 'uupm'), q, [['nama', 4], ['kata_kunci', 4], ['tugas_pengguna', 1]], 2);
const ref = rank(readCsv(join(D, 'referensi.csv')), q, [['industry', 3], ['brand', 1]], 4);
const pola = rank(readCsv(join(D, 'pola-landing.csv')), q, [['nama', 2], ['kata_kunci', 3]], 2);
if (process.argv.includes('--json')) { console.log(JSON.stringify({ dk, up, ref, pola }, null, 1)); process.exit(0); }
if (!dk.length && !up.length) { console.log('INDUSTRI BELUM ADA di data. Jangan mengarang: minta 1-2 referensi dari pengguna atau amati 3 situs nyata (amati.mjs).'); process.exit(1); }
console.log('INDUSTRI (masukan, bukan arah visual)');
for (const r of dk) console.log(`- [dk] ${r.nama}\n    tugas: ${cut(r.tugas_pengguna)}\n    3 detik: ${cut(r.pertanyaan_3_detik)}\n    aksi utama: ${cut(r.aksi_utama)}\n    isi wajib: ${cut(r.isi_wajib, 220)}\n    kepercayaan: ${cut(r.kepercayaan)}\n    hindari: ${cut(r.anti_pola)}`);
for (const r of up) console.log(`- [uupm] ${r.nama}\n    pertimbangan: ${cut(r.tugas_pengguna)}\n    hindari: ${cut(r.anti_pola)}\n    pola landing: ${cut(r.pola_landing, 80)}`);
if (ref.length) { console.log('\nSITUS YANG PERNAH DIAMATI (rasa, jangan ditiru)'); for (const r of ref) console.log(`- ${r.brand} ${r.url} [${r.level}] cta: ${cut(r.primary_cta, 60)} | section: ${cut(r.section_order, 100)}`); }
if (pola.length) { console.log('\nPOLA LANDING UMUM (bukan kewajiban)'); for (const r of pola) console.log(`- ${r.nama}: ${cut(r.urutan_section, 140)}`); }
