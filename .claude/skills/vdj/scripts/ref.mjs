#!/usr/bin/env node
// ref: baca referensi skill per BAGIAN (heading ##), bukan per berkas. Hemat token: peta dulu, lalu hanya bagian yang dibutuhkan langkah itu.
//   node ref.mjs <skill>                      peta: berkas#bagian | ukuran | cuplikan
//   node ref.mjs <skill> konsep#metode ...    cetak bagian itu (berkas saja = semua bagiannya; awalan id cukup, mis. warna#empat; tautan [[berkas#bagian]] di dalamnya ditampilkan di akhir)
//   node ref.mjs <skill> --cari "kata kunci"  daftar bagian paling relevan (tanpa isi); tambah --isi untuk mencetak 2 teratas
//   node ref.mjs --lint                       semua skill: tautan [[...]] dan `ref.mjs ...` di SKILL.md harus menunjuk bagian yang ada
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/^(.{1,26})(?:-.*)?$/, '$1');
const files = (skill) => { const out = []; for (const d of ['references', 'kit']) { const p = join(ROOT, skill, d); if (existsSync(p)) for (const f of readdirSync(p)) if (f.endsWith('.md')) out.push([f.replace(/\.md$/, ''), join(p, f)]); } return out; };
export function sections(skill) {
  const res = [];
  for (const [name, p] of files(skill)) {
    const lines = readFileSync(p, 'utf8').split('\n'); let cur = { file: name, id: 'awal', title: '(pembuka)', body: [] };
    for (const l of lines) { const m = /^## (.+)/.exec(l); if (m) { res.push(cur); cur = { file: name, id: slug(m[1]), title: m[1], body: [l] }; } else cur.body.push(l); }
    res.push(cur);
  }
  return res.filter((s) => s.body.join('').trim()).map((s) => ({ ...s, text: s.body.join('\n').trim() }));
}
const args = process.argv.slice(2);
if (args[0] === '--lint') {
  let bad = 0; const skills = readdirSync(ROOT).filter((d) => existsSync(join(ROOT, d, 'SKILL.md')));
  for (const sk of skills) {
    const secs = sections(sk), ok = { has: (r) => { const [f, id] = r.split('#'); return secs.some((x) => x.file === f && (!id || x.id.startsWith(id))); } };
    const docs = [[`${sk}/SKILL.md`, readFileSync(join(ROOT, sk, 'SKILL.md'), 'utf8')], ...secs.map((s) => [`${sk}/${s.file}#${s.id}`, s.text])];
    for (const [where, t] of docs) for (const m of t.matchAll(/\[\[([^\]]+)\]\]|ref\.mjs (?:[a-z-]+ )((?:[a-z0-9-]+(?:#[a-z0-9-]+)?[ ,]*)+)/g)) {
      const refs = m[1] ? [m[1]] : m[2].split(/[ ,]+/).filter(Boolean);
      for (const r of refs) if (!r.startsWith('-') && r !== 'berkas#bagian' && !ok.has(r)) { bad++; console.log(`PUTUS ${where}: ${r}`); }
    }
  }
  console.log(bad ? `${bad} tautan putus` : 'OK semua tautan'); process.exit(bad ? 1 : 0);
}
const skill = args.shift(); if (!skill || !existsSync(join(ROOT, skill))) { console.error('Pemakaian: ref.mjs <skill> [berkas#bagian ...] | --cari "kata" | --lint'); process.exit(2); }
const secs = sections(skill);
if (!args.length) { for (const s of secs) console.log(`${s.file}#${s.id} | ${Math.ceil(s.text.length / 4)}tok | ${s.title.slice(0, 70)}`); process.exit(0); }
if (args[0] === '--cari') {
  const q = (args[1] || '').toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const rank = secs.map((s) => ({ s, n: q.reduce((a, w) => a + (s.title.toLowerCase().includes(w) ? 5 : 0) + (s.text.toLowerCase().split(w).length - 1), 0) })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 5);
  for (const { s, n } of rank) console.log(`${s.file}#${s.id} | ${Math.ceil(s.text.length / 4)}tok | skor ${n}`);
  if (args.includes('--isi')) for (const { s } of rank.slice(0, 2)) console.log(`\n=== ${s.file}#${s.id}\n${s.text}`);
  process.exit(0);
}
const links = new Set();
for (const a of args) {
  const [f, id] = a.split('#'); const hit = secs.filter((s) => s.file === f && (!id || s.id === id || s.id.startsWith(id)));
  if (!hit.length) { console.error(`Tidak ada: ${a} (jalankan tanpa argumen untuk peta)`); process.exitCode = 1; continue; }
  for (const s of hit) { console.log(`=== ${s.file}#${s.id}\n${s.text}\n`); for (const m of s.text.matchAll(/\[\[([^\]]+)\]\]/g)) links.add(m[1]); }
}
if (links.size) console.log(`Tautan terkait (baca bila perlu): ${[...links].join(', ')}`);
