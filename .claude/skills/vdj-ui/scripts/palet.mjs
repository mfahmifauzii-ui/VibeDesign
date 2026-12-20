#!/usr/bin/env node
// vdj-ui palet: turunkan palet dari TEORI WARNA yang menyesuaikan subjek (bukan daftar larangan).
//   node palet.mjs --brief "<brief>" [--industri a,b] [--brand "#0F3B38"] [--hue 195] [--alt 1]
//                  [--harmoni analog|komplemen|split|triad|mono] [--nilai terang|gelap] [--kroma rendah|sedang|tinggi]
//                  [--project dir]   (menulis .vdj/palet.json)
// Keputusan berurutan: (1) hue dasar dari makna industri (data/warna-makna.csv) atau merek atau gambar (--hue/--brand),
// (2) harmoni menurut tugas (komplemen = aksen aksi yang menonjol; analog = tenang; triad = bermain; mono = editorial),
// (3) nilai terang/gelap menurut konteks pakai, (4) kroma menurut energi. Lalu dicek kontrasnya (WCAG).
// Ini titik awal yang beralasan: sesuaikan dengan gambar yang lolos dan tulis alasannya di design.md.
import fs from 'node:fs';
import path from 'node:path';
import { detectTags } from '../../vdj-research/scripts/lib/industri-kw.mjs';
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const a = process.argv.slice(2);
const o = (k, d) => { const i = a.indexOf(`--${k}`); return i > -1 ? a[i + 1] : d; };

// --- warna: OKLCH <-> sRGB
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const enc = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const dec = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
function lin(L, C, h) {
  const ar = (h * Math.PI) / 180, aa = C * Math.cos(ar), bb = C * Math.sin(ar);
  const l_ = L + 0.3963377774 * aa + 0.2158037573 * bb, m_ = L - 0.1055613458 * aa - 0.0638541728 * bb, s_ = L - 0.0894841775 * aa - 1.291485548 * bb;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
function rgbOf(L, C, h) { let c = C; for (let i = 0; i < 40; i++) { const v = lin(L, c, h); if (v.every((x) => x >= -0.0005 && x <= 1.0005)) return v.map((x) => enc(clamp01(x))); c *= 0.93; } return lin(L, 0, h).map((x) => enc(clamp01(x))); }
const hex = (rgb) => '#' + rgb.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const P = (L, C, h) => hex(rgbOf(L, C, h));
const lum = (hx) => { const v = [1, 3, 5].map((i) => dec(parseInt(hx.slice(i, i + 2), 16) / 255)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const cr = (x, y) => { const p = lum(x), q = lum(y); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); };
function hexToOklch(hx) { const [r, g, b] = [1, 3, 5].map((i) => dec(parseInt(hx.slice(i, i + 2), 16) / 255)); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, aa = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s; return { L, C: Math.hypot(aa, bb), h: ((Math.atan2(bb, aa) * 180) / Math.PI + 360) % 360 }; }

// --- data
const csv = (f) => { const [h, ...rs] = fs.readFileSync(path.join(here, '..', 'data', f), 'utf8').trim().split(/\r?\n/); const cols = h.split(','); return rs.map((r) => { const v = []; let cur = '', q = false; for (const ch of r) { if (ch === '"') q = !q; else if (ch === ',' && !q) { v.push(cur); cur = ''; } else cur += ch; } v.push(cur); return Object.fromEntries(cols.map((c, i) => [c, v[i] || ''])); }); };
const wm = csv('warna-makna.csv');
let tags = (o('industri', '') || '').split(',').filter(Boolean); if (!tags.length) tags = detectTags(o('brief', ''));
const row = tags.map((t) => wm.find((r) => r.tag === t)).find(Boolean) || null;

// --- keputusan
let hue, sumber, alasan = [];
if (o('brand')) { const k = hexToOklch(o('brand')); hue = k.h; sumber = `merek ${o('brand')} (h ${Math.round(hue)})`; alasan.push('Warna merek menang atas makna industri: palet dibangun di sekitarnya.'); }
else if (o('hue')) { hue = +o('hue'); sumber = `hue manual ${hue} (mis. dari gambar yang lolos)`; }
else if (row) { const alts = [row.hue, ...row.hue_alt.split(';').filter(Boolean)]; const i = Math.min(+o('alt', 0), alts.length - 1); hue = +alts[i]; sumber = `industri ${row.tag}${i ? ' (alternatif ' + i + ')' : ''} (h ${hue})`; alasan.push('Makna: ' + row.makna + '.'); alasan.push('Kapan berbeda: ' + row.kapan_beda + '.'); }
else { hue = 250; sumber = 'tidak ada petunjuk industri: hue 250 sebagai titik awal netral, ganti dengan hue dari gambar'; }
const harmoni = o('harmoni', (row && row.harmoni) || 'komplemen');
const nilai = o('nilai', (row && row.nilai) || 'terang');
const kroma = o('kroma', (row && row.kroma) || 'sedang');
const CA = { rendah: 0.075, sedang: 0.13, tinggi: 0.2 }[kroma] || 0.13, CT = { rendah: 0.01, sedang: 0.018, tinggi: 0.028 }[kroma] || 0.018;
const rot = { analog: [30], komplemen: [180], split: [150, 210], triad: [120, 240], mono: [0] }[harmoni] || [180];
const hAks = (hue + rot[0]) % 360, hAks2 = rot[1] !== undefined ? (hue + rot[1]) % 360 : null;
const light = nilai !== 'gelap';

// --- peran
const pal = {};
if (light) {
  pal.bidang = P(0.97, CT, hue); pal.bidang2 = P(0.93, CT * 1.4, hue); pal.garis = P(0.85, CT * 1.5, hue);
  pal.teks = P(0.22, CT * 2, hue); pal.teksRedam = P(0.46, CT * 2, hue);
  pal.jeda = P(0.3, Math.min(CA, 0.11), hue); pal.teksJeda = P(0.96, CT, hue);
} else {
  pal.bidang = P(0.16, CT, hue); pal.bidang2 = P(0.21, CT * 1.3, hue); pal.garis = P(0.31, CT * 1.4, hue);
  pal.teks = P(0.95, CT, hue); pal.teksRedam = P(0.72, CT * 1.5, hue);
  pal.jeda = P(0.94, CT * 1.2, hue); pal.teksJeda = P(0.2, CT * 2, hue);
}
function aksen(h, c) { // cari L: tombol terbaca, teks di atasnya lolos 4.5
  const putih = '#FFFFFF', tinta = pal.teks;
  // hue hangat (kuning-oranye) terlihat kusam bila digelapkan demi teks putih: pakai aksen terang dengan teks tinta
  if (light && h >= 40 && h <= 130) { for (let L = 0.84; L >= 0.7; L -= 0.01) { const x = P(L, Math.min(c * 1.3, 0.19), h); if (cr(x, tinta) >= 7) return { x, on: tinta }; } }
  for (let L = light ? 0.58 : 0.8; light ? L >= 0.3 : L <= 0.9; L += light ? -0.01 : 0.01) { const x = P(L, c, h); const on = light ? putih : pal.bidang; if (cr(x, on) >= 4.5) return { x, on }; }
  const x = P(light ? 0.4 : 0.85, c, h); return { x, on: light ? putih : pal.bidang };
}
const ak = aksen(hAks, CA); pal.aksen = ak.x; pal.teksAksen = ak.on;
if (hAks2 !== null) { const k2 = aksen(hAks2, CA * 0.9); pal.aksen2 = k2.x; pal.teksAksen2 = k2.on; }

// --- keluaran
console.log(`SUMBER HUE : ${sumber}${tags.length ? ' | tag: ' + tags.slice(0, 3).join(', ') : ''}`);
console.log(`KEPUTUSAN  : harmoni ${harmoni} (aksen h ${Math.round(hAks)}${hAks2 !== null ? ' dan ' + Math.round(hAks2) : ''}) | nilai ${light ? 'terang' : 'gelap'} | kroma ${kroma}`);
for (const l of alasan) console.log('  - ' + l);
const gl = { komplemen: 'aksen berlawanan hue = aksi paling menonjol di atas bidang tenang', analog: 'aksen bertetangga = tenang dan menyatu', split: 'aksen terpecah = kontras tanpa kasar', triad: 'tiga hue merata = bermain dan energik', mono: 'satu hue = editorial; hirarki dari nilai dan ukuran, aksen dari kroma' };
console.log(`  - Harmoni ${harmoni}: ${gl[harmoni] || ''}.`);
console.log(`  - Nilai ${light ? 'terang: dibaca lama, dipercaya, siang hari' : 'gelap: suasana, produk bercahaya, malam, intensitas'}.`);
console.log('\nPERAN (OKLCH -> hex)');
const names = { bidang: 'bidang utama (±60%)', bidang2: 'bidang kedua (±30%)', garis: 'garis dan pemisah', teks: 'teks', teksRedam: 'teks sekunder', jeda: 'bidang jeda (section kontras)', teksJeda: 'teks di bidang jeda', aksen: 'aksen aksi (±10%: tombol, status)', teksAksen: 'teks di atas aksen', aksen2: 'aksen kedua', teksAksen2: 'teks di atas aksen kedua' };
for (const [k, v] of Object.entries(pal)) console.log(`  ${k.padEnd(10)} ${v}  ${names[k] || ''}`);
console.log('\nKONTRAS (WCAG)');
const chk = (lbl, x, y, min) => { const r = cr(x, y); console.log(`  ${lbl.padEnd(26)} ${r.toFixed(1).padStart(5)}  ${r >= min ? 'lolos' : 'GAGAL (min ' + min + ')'}`); return r >= min; };
chk('teks / bidang', pal.teks, pal.bidang, 4.5); chk('teks sekunder / bidang', pal.teksRedam, pal.bidang, 4.5); chk('teks / bidang kedua', pal.teks, pal.bidang2, 4.5);
chk('teks jeda / jeda', pal.teksJeda, pal.jeda, 4.5); chk('teks aksen / aksen', pal.teksAksen, pal.aksen, 4.5); if (!chk('aksen / bidang (UI)', pal.aksen, pal.bidang, 3)) console.log('  catatan: aksen terang di bidang terang: gelapkan teks tombol atau letakkan aksen di bidang jeda yang gelap; border 1px bila perlu batas komponen. Garis tebal dan bayangan keras hanya bila bahasa tepi halaman memintanya (scripts/tepi.mjs).');
console.log('\nCSS');
console.log(':root{' + Object.entries(pal).map(([k, v]) => `--${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}:${v}`).join(';') + '}');
console.log('\nCara pakai: 60% bidang, 30% bidang kedua/jeda, 10% aksen (aksen = aksi dan status, bukan hiasan). Ganti hue bila gambar yang lolos memberi hue lain; tulis alasan keputusan hue, harmoni, nilai, kroma di .vdj/design.md. Alternatif hue: --alt 1, 2. Referensi: references/warna.md.');
if (o('project')) { const d = path.join(o('project'), '.vdj'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'palet.json'), JSON.stringify({ sumber, harmoni, nilai: light ? 'terang' : 'gelap', kroma, hue: Math.round(hue), palet: pal }, null, 1)); console.log('tersimpan: ' + path.join(d, 'palet.json')); }
