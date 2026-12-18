#!/usr/bin/env node
// vdj-research layout: undian referensi LAYOUT dari situs nyata (brand ternama / pemenang Awwwards) sesuai industri brief.
//   node layout.mjs --brief "<brief>" [--industri a,b] [--n 3] [--reroll N] [--project dir] [--save id,id]
// Memberi 2 referensi industri yang sama (bentuk berbeda satu sama lain) + 1 referensi lintas industri (rasa).
// Pelajari struktur dan prinsipnya, bukan palet, font, aset, atau teksnya. Data: data/layout-referensi.csv.
// Bukti pengamatan tiap situs: `node struktur.mjs <url> --out research` (tabel section + tangkapan penuh).
import fs from 'node:fs';
import path from 'node:path';
import { detectTags } from './lib/industri-kw.mjs';
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const a = process.argv.slice(2);
const o = (k, d) => { const i = a.indexOf(`--${k}`); return i > -1 ? a[i + 1] : d; };
const parse = () => { const [h, ...rs] = fs.readFileSync(path.join(here, '..', 'data', 'layout-referensi.csv'), 'utf8').trim().split(/\r?\n/); const cols = h.split(','); return rs.map((r) => { const v = []; let cur = '', q = false; for (const ch of r) { if (ch === '"') q = !q; else if (ch === ',' && !q) { v.push(cur); cur = ''; } else cur += ch; } v.push(cur); return Object.fromEntries(cols.map((c, i) => [c, v[i] || ''])); }); };
const refs = parse();
const proj = o('project', '');
if (o('save')) {
  const ids = o('save').split(',').filter(Boolean), hit = ids.map((i) => refs.find((r) => r.id === i)).filter(Boolean);
  if (!hit.length || !proj) { console.error('--save <id,id> perlu --project dan id yang ada'); process.exit(1); }
  const d = path.join(proj, '.vdj'); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'layout.json'), JSON.stringify({ referensi: hit.map((r) => ({ id: r.id, situs: r.situs, kelas: r.kelas })) }, null, 1));
  console.log('tersimpan: ' + hit.map((r) => r.id).join(', ')); process.exit(0);
}
const brief = o('brief', '');
let tags = (o('industri', '') || '').split(',').filter(Boolean);
if (!tags.length) tags = detectTags(brief);
const n = +o('n', 2), reroll = +o('reroll', 0);
let seed = 2166136261; for (const ch of brief + '|L|' + reroll) { seed ^= ch.charCodeAt(0); seed = Math.imul(seed, 16777619) >>> 0; }
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sc = (r) => tags.reduce((s, t, i) => s + (r.industri.split(';').includes(t) ? (i === 0 ? 4 : 2) : 0), 0);
const same = refs.filter((r) => sc(r) > 0), other = refs.filter((r) => sc(r) === 0);
const draw = (pool, k) => { const out = [], p = pool.slice(); while (out.length < k && p.length) { const w = p.map((r) => Math.max(1, sc(r)) ** 2); let x = rnd() * w.reduce((s, y) => s + y, 0), i = 0; while (x > w[i] && i < p.length - 1) { x -= w[i]; i++; } out.push(p.splice(i, 1)[0]); } return out; };
console.log(`INDUSTRI: ${tags.length ? tags.join(', ') : 'tidak terdeteksi (beri --industri)'} | referensi sesuai: ${same.length} dari ${refs.length}\n`);
const pick = draw(same.length ? same : refs, n);
const wild = draw(other.filter((r) => !pick.includes(r)), 1);
const show = (r, lab) => {
  console.log(`${lab} ${r.id} | ${r.situs} (${r.kelas === 'awwwards-sotd' ? 'Awwwards SOTD' : r.kelas === 'awwwards-hm' ? 'Awwwards Honorable Mention' : r.kelas === 'awwwards' ? 'pemenang Awwwards' : 'brand ternama'}) | industri: ${r.industri.replace(/;/g, ', ')}`);
  console.log(`   hero: ${r.hero}\n   urutan: ${r.urutan_section}\n   ritme warna: ${r.ritme_warna}\n   tipografi: ${r.tipografi}\n   visual kunci: ${r.visual_kunci}\n   AMBIL: ${r.prinsip_diambil}\n   JANGAN: ${r.jangan_ditiru}\n`);
};
pick.forEach((r, i) => show(r, `${i + 1}. [industri]`));
wild.forEach((r) => show(r, `${pick.length + 1}. [rasa lintas industri]`));
console.log('Tugas: (1) amati ulang referensi pilihan bila perlu: node .claude/skills/vdj-research/scripts/struktur.mjs https://<situs> --out research, lalu LIHAT full.png;');
console.log('(2) tulis di .vdj/design.md bagian "Referensi layout": situs, apa yang diambil (struktur, skala tipe, ritme, cara pakai media), apa yang sengaja tidak, dan bagaimana urutan section halaman ini berbeda dari referensinya;');
console.log('(3) jangan menyalin palet, font, aset, atau teks. Bila brief menyebut gaya yang bisa dikutip, itu menang atas undian. Simpan: node .claude/skills/vdj-research/scripts/layout.mjs --save <id,id> --project <dir>. --reroll N untuk undian ulang.');
