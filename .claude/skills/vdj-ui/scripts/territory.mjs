#!/usr/bin/env node
// vdj-ui territory: menarik 2 dari 5 wilayah ide supaya konsep antar-brief tidak konvergen.
//   node territory.mjs --brief "<brief>" [--reroll N] [--pin W1,W3] [--mode operate]  (operate: pola bentuk layar app/CMS)
// Deterministik per (brief, reroll). Wilayah ketiga bebas dipilih sendiri. --pin hanya bila pengguna
// menyebut wilayahnya dengan kata yang bisa dikutip. Keluaran: 2 wilayah + pertanyaan pemicu.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2); const o = { brief: '', reroll: 0, pin: null, project: process.cwd(), mode: '' };
for (let i = 0; i < a.length; i++) { if (a[i] === '--brief') o.brief = a[++i]; else if (a[i] === '--reroll') o.reroll = +a[++i] || 0; else if (a[i] === '--pin') o.pin = a[++i].split(','); else if (a[i] === '--project') o.project = resolve(a[++i]); else if (a[i] === '--mode') o.mode = a[++i]; }
if (!o.brief) { console.error('Pemakaian: node territory.mjs --brief "<brief>" [--reroll N] [--pin W1,W3]'); process.exit(2); }
const lines = readFileSync(join(HERE, '..', 'data', 'wilayah-konsep.csv'), 'utf8').trim().split(/\r?\n/);
const head = lines[0].split(','); const rows = lines.slice(1).map(l => { const c = l.split(','); return Object.fromEntries(head.map((k, i) => [k, c[i]])); });
const ids = [...new Set(rows.map(r => r.id))];
let h = 2166136261; for (const ch of `${o.brief}|${o.reroll}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
const rnd = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
let pick = o.pin && o.pin.length ? o.pin.filter(x => ids.includes(x)).slice(0, 2) : [];
const pool = ids.filter(x => !pick.includes(x));
while (pick.length < 2) pick.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
const free = ids.filter(x => !pick.includes(x));
console.log(`WILAYAH UNDIAN (reroll ${o.reroll})`);
for (const id of pick) { const rs = rows.filter(r => r.id === id); console.log(`\n${id} ${rs[0].wilayah}`); for (const r of rs) console.log(`  - ${r.pertanyaan_pemicu}  [contoh jangkar: ${r.contoh_jangkar}]`); }
// pola layout undian: hero + 3 keluarga section wajib (menghindari kerangka yang sama antar-brief)
const HEROES = ['poster nama (nama mega + bingkai empat sudut)', 'kerja dulu (hero adalah karyanya/produknya langsung)', 'pernyataan (kalimat besar tanpa gambar)', 'adegan layar penuh (foto/video tepi ke tepi)', 'bingkai terbagi (garis kuat membelah viewport)', 'daftar langsung (hero adalah indeks/daftar)'];
const FAMS = ['poster', 'daftar indeks + pratinjau (HANYA bila isi benar-benar daftar dengan gambar berbeda per baris)', 'pasangan asimetris', 'dinding galeri', 'pita film/geser horizontal (HANYA bila berurutan)', 'narasi lengket', 'pernyataan besar', 'data/fakta (HANYA fakta nyata)', 'media penuh', 'footer sebagai penutup'];
const OP = o.mode === 'operate';
const HEROES_OP = ['triase (daftar yang butuh keputusan hari ini sebagai pembuka)', 'satu angka kunci + tren + tindakan berikutnya', 'papan kolom status (kanban)', 'jadwal/kalender sebagai beranda', 'daftar + detail terbelah (master-detail)', 'editor kerja langsung sebagai beranda', 'kotak cari besar sebagai beranda'];
const FAMS_OP = ['tabel dengan panel detail yang menggeser isi (bukan menimpa)', 'garis waktu per tanggal', 'papan kolom status', 'kartu orang/entitas dengan jejak aktivitas', 'formulir bertahap (wizard) dengan progres', 'kalender bulan', 'daftar dikelompokkan per tenggat atau hari', 'denah/peta bila isi spasial', 'editor dua kolom (isi + pratinjau)', 'satu grafik yang menjawab satu pertanyaan'];
const HERO_ID = ['triase', 'kunci', 'papan', 'jadwal', 'terbelah', 'editor', 'cari'];
const hero = (OP ? HEROES_OP : HEROES)[Math.floor(rnd() * (OP ? HEROES_OP : HEROES).length)];
const fp = [...(OP ? FAMS_OP : FAMS)]; const fams = []; while (fams.length < 3) fams.push(fp.splice(Math.floor(rnd() * fp.length), 1)[0]);
if (OP) {
console.log(`\nPOLA LAYAR UNDIAN (operate)`); console.log(`  ${OP ? 'beranda' : 'hero'}: ${hero}`); if (OP) console.log(`  resep beranda: vdj-ux/references/beranda-operate.md (id ${HERO_ID[HEROES_OP.indexOf(hero)]}); kerangka: vdj-ux/kit/cms/pola/${HERO_ID[HEROES_OP.indexOf(hero)]}.html`); for (const f of fams) console.log(`  ${OP ? 'layar wajib berbentuk' : 'section wajib'}: ${f}`);
console.log(`  Wajib dipakai. Menyimpang hanya bila isi brief menuntut; tulis satu baris alasannya di design.md. Section lain bebas, tapi bentuk tiap section berbeda dari tetangganya.`);
} else {
  console.log(`\nLAYOUT: tidak diundi acak (pola acak membuat hasil seragam). Ambil dari referensi nyata sesuai industri:`);
  console.log(`  node .claude/skills/vdj-research/scripts/layout.mjs --brief ${JSON.stringify(o.brief || '<brief>')} --project ${o.project || '<dir>'}`);
  console.log(`  Pilih referensi, tulis di .vdj/design.md apa yang diambil dan apa yang sengaja tidak, simpan dengan --save <id,id>.`);
}
// Catatan ringkas dari references/ (brain jarang membuka berkasnya, jadi intinya dicetak di sini).
const CATATAN = [
  'Gerak: masuk 180-220ms cubic-bezier(.22,1,.36,1); keluar lebih singkat (~160ms ease-in); hover warna 150ms; satu momen khas, bukan fade-up di tiap section.',
  'Gerak: hanya transform/opacity/clip-path; reduced-motion menampilkan semua isi.',
  'Keadaan tidak tersedia, kosong, dan gagal ditulis jelas, tidak disembunyikan.',
  ...(OP ? [
    'Konfirmasi ringan = toast; galat yang menghalangi = pesan di tempat. Detail baris = UI.sheet (lembar bawah di mobile), bukan ditumpuk di bawah daftar.',
    'Pilihan 2-6 dengan rincian = kartu radio; grafik hanya bila menjawab satu pertanyaan; angka penentu besar dengan label kecil.',
  ] : [
    'Komponen ditunjukkan dengan data masuk akal (tarif, tanggal, status), bukan di atas latar kosong; bukti sosial hanya angka yang konsisten.',
    'Satu atau dua pola khas yang turun dari konsep (mis. banding gambar sebelum-sesudah), bukan katalog efek.',
  ]),
];
console.log(`\nCATATAN POLA (terapkan; rincian bila perlu: ref.mjs vdj-ui mikro-interaksi gerak):`); for (const c of CATATAN) console.log(`  - ${c}`);
console.log(`\nIde ketiga: bebas, boleh dari ${free.join(', ')}. Tulis 3 ide, nilai, pilih satu, isi Concept Card di .vdj/design.md.`);
try { const d = join(o.project, '.vdj'); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'territory.json'), JSON.stringify({ brief: o.brief, reroll: o.reroll, wilayah: pick, hero, fams, ...(OP ? { mode: 'operate', pola: HERO_ID[HEROES_OP.indexOf(hero)] } : {}) }, null, 1)); } catch {}
