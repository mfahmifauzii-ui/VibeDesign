#!/usr/bin/env node
// vdj-ui: undian "bahasa tepi" (cara komponen dibatasi dan dipisah: garis tipis, blok warna, bayangan, foto-memimpin,
// garis tebal+bayangan keras, dst). Dipilih dari industri dan mood, bukan dari kebiasaan.
//   node tepi.mjs --brief "<brief>" [--industri a,b] [--mood x,y] [--n 3] [--reroll N] [--project dir] [--save id]
// Bahasa yang dipakai proyek lain di workspace/*/.vdj/tepi.json dihindari. Simpan pilihan dengan --save id --project dir.
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const o = (k, d) => { const i = args.indexOf(`--${k}`); return i > -1 ? args[i + 1] : d; };
const csv = (f) => { const [h, ...rs] = fs.readFileSync(path.join(here, '..', 'data', f), 'utf8').trim().split(/\r?\n/); const cols = h.split(','); return rs.map((r) => { const v = []; let cur = '', q = false; for (const ch of r) { if (ch === '"') q = !q; else if (ch === ',' && !q) { v.push(cur); cur = ''; } else cur += ch; } v.push(cur); return Object.fromEntries(cols.map((c, i) => [c, v[i] ?? ''])); }); };
const langs = csv('bahasa-tepi.csv');
const brief = (o('brief', '') || '').toLowerCase(), proj = o('project', '');
if (o('save')) {
  const p = langs.find((l) => l.id === o('save')); if (!p) { console.error('id tidak ada'); process.exit(1); }
  if (!proj) { console.error('--save perlu --project'); process.exit(1); }
  const dir = path.join(proj, '.vdj'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'tepi.json'), JSON.stringify({ id: p.id, nama: p.nama, resep_css: p.resep_css, tanggal: new Date().toISOString().slice(0, 10) }, null, 1));
  console.log('tersimpan: ' + p.id); process.exit(0);
}
const { detectTags } = await import('../../vdj-research/scripts/lib/industri-kw.mjs');
let tags = (o('industri', '') || '').split(',').filter(Boolean); if (!tags.length) tags = detectTags(brief);
const moods = (o('mood', '') || '').split(',').filter(Boolean), n = +o('n', 3), reroll = +o('reroll', 0);
const used = new Set();
try { const ws = path.join(process.cwd(), 'workspace'); for (const d of fs.readdirSync(ws)) { const f = path.join(ws, d, '.vdj', 'tepi.json'); if (fs.existsSync(f) && path.resolve(path.join(ws, d)) !== path.resolve(proj || '.')) used.add(JSON.parse(fs.readFileSync(f, 'utf8')).id); } } catch {}
let seed = 2166136261; for (const ch of brief + '|' + reroll) { seed ^= ch.charCodeAt(0); seed = Math.imul(seed, 16777619) >>> 0; }
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const score = (l) => { const it = l.industri.split('|'), mo = l.mood.split('|'), hi = l.hindari.split('|'); if (tags.some((t) => hi.includes(t))) return 0; return 1 + tags.reduce((a, t, i) => a + (it.includes(t) ? (i === 0 ? 4 : 2) : 0), 0) + moods.filter((m) => mo.includes(m)).length * 2 - (used.has(l.id) ? 2 : 0); };
let pool = langs.map((l) => ({ l, s: score(l) })).filter((x) => x.s > 1.5);
if (pool.length < n) pool = langs.map((l) => ({ l, s: score(l) })).filter((x) => x.s > 0);
console.log(`INDUSTRI: ${tags.length ? tags.join(', ') : 'tidak terdeteksi (beri --industri)'}${moods.length ? ' | MOOD: ' + moods.join(', ') : ''}`);
if (used.size) console.log(`Dipakai proyek lain (skor diturunkan): ${[...used].join(', ')}`);
console.log(`Kandidat sesuai: ${pool.length} dari ${langs.length} bahasa\n`);
const pick = []; let cand = pool.slice();
while (pick.length < n && cand.length) { const w = cand.map((x) => x.s * x.s); let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (r > w[i] && i < cand.length - 1) { r -= w[i]; i++; } pick.push(cand[i].l); cand.splice(i, 1); }
pick.forEach((l, k) => console.log(`${k + 1}. ${l.id}: ${l.nama}\n   ciri: ${l.ciri}\n   cocok: ${l.industri.replace(/\|/g, ', ')} | mood: ${l.mood.replace(/\|/g, ', ')}\n   kapan: ${l.kapan_masuk_akal}\n   resep: ${l.resep_css}`));
console.log('\nPilih satu (boleh --reroll N), tulis alasan di .vdj/design.md, simpan: node tepi.mjs --save <id> --project <dir>');
console.log('Garis tebal dan bayangan keras hanya bila merek playful/indie/anti-mapan; tulis alasannya. Menyimpang dari undian hanya bila brief menyebut gaya yang bisa dikutip.');
