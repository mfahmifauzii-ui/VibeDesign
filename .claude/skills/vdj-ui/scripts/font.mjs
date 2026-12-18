#!/usr/bin/env node
// Self-host a font (performance + no third-party request): downloads woff2 files and prints
// @font-face CSS plus <link rel="preload"> tags, or with --next a next/font/local snippet.
//   node font.mjs fontshare <slug> <weights>        e.g. fontshare satoshi 400,500,700
//   node font.mjs google "<Family Name>" <weights>  e.g. google "Inter Tight" 400,600   (variable: 100..900)
//                                                   axes: google "Instrument Sans" "wdth,wght@75..100,400..700"
//   options: --italic  --ext (also latin-ext: Polish, Czech, Turkish...)  --dir public/fonts  --as "Display"
//            --next  write to src/fonts and print a next/font/local block for src/app/fonts.ts
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
// vdj-ui: `node font.mjs search "<kata>"` mencari data/font.csv (nama, karakter, cocok_untuk), maks 8 baris
if (args[0] === 'search') {
  const q = (args.slice(1).join(' ') || '').toLowerCase().split(/\s+/).filter(Boolean);
  const csvPath = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'data', 'font.csv');
  const [head, ...rows] = fs.readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);
  const hit = rows.map(r => ({ r, s: q.filter(w => r.toLowerCase().includes(w)).length })).filter(x => x.s || !q.length).sort((a, b) => b.s - a.s).slice(0, 8);
  console.log(head.replace(/,/g, ' | ')); for (const x of hit) console.log(x.r.replace(/,/g, ' | '));
  console.log('\nUnduh: node font.mjs <fontshare|google> <slug|Family> <bobot> --as "Nama"');
  process.exit(0);
}
// vdj-ui: `node font.mjs pair --brief "<brief>" [--industri a,b] [--mood x,y] [--n 3] [--reroll N] [--exclude id,id] [--project dir] [--save id]`
// Undian pasangan font yang cocok industri (data/pasangan-font.csv, tag industri dan mood), seed dari brief + reroll.
// Font yang sudah dipakai proyek lain di workspace/*/.vdj/font.json dihindari supaya antar-proyek tidak seragam.
if (args[0] === 'pair') {
  const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  const parse = (f) => { const [h, ...rs] = fs.readFileSync(path.join(here, '..', 'data', f), 'utf8').trim().split(/\r?\n/); const cols = h.split(','); return rs.map((r) => { const v = []; let cur = '', q = false; for (const ch of r) { if (ch === '"') q = !q; else if (ch === ',' && !q) { v.push(cur); cur = ''; } else cur += ch; } v.push(cur); return Object.fromEntries(cols.map((c, i) => [c, v[i] || ''])); }); };
  const o = (k, d) => { const i = args.indexOf(`--${k}`); return i > -1 ? args[i + 1] : d; };
  const brief = (o('brief', '') || '').toLowerCase();
  const KW = { kesehatan: 'klinik|dokter|gigi|rumah sakit|kesehatan|health|medis|apotek|terapi|dental|fisioterapi', kuliner: 'restoran|cafe|kafe|makan|kuliner|bakery|roti|dapur|menu|catering|food|warung|resto', kopi: 'kopi|coffee|roaster|roastery|teh|tea|minuman', fintech: 'fintech|pembayaran|payment|bank|pinjaman|investasi|keuangan|dompet|asuransi|akuntansi|pembukuan|pajak', saas: 'saas|software|platform|dashboard|aplikasi web|crm|erp', teknologi: 'teknologi|tech|\\bai|\\bit|developer|cloud|cyber|data|api|robot|iot', edukasi: 'sekolah|kursus|bootcamp|belajar|edukasi|kampus|universitas|course|akademi|\\bles', properti: 'properti|rumah|apartemen|real estate|perumahan|kpr|interior', fashion: 'fashion|busana|pakaian|brand baju|streetwear|butik|couture|sepatu', kecantikan: 'kecantikan|skincare|salon|spa|beauty|kosmetik|makeup|barber|wellness', otomotif: 'mobil|motor|otomotif|bengkel|kendaraan|\\bev|\\bcar', travel: 'travel|wisata|tour|liburan|tiket|trip|destinasi', hospitality: 'hotel|resor|resort|villa|penginapan|homestay|glamping', hukum: 'hukum|pengacara|law|notaris|legal|konsultan hukum', agensi: 'agensi|agency|studio|kreatif|portofolio|portfolio|desain|branding|produksi', anak: 'anak|kids|bayi|baby|parenting|playgroup|mainan', olahraga: 'olahraga|gym|fitness|futsal|sport|yoga|lari|golf|padel|klub', musik: 'musik|music|band|konser|festival|label|\\bdj', umkm: 'umkm|toko|usaha|warung|lokal|jasa|laundry|service|katering', ngo: 'ngo|yayasan|donasi|sosial|komunitas|nonprofit|relawan|charity', industri: 'pabrik|manufaktur|konstruksi|logistik|industri|tambang|kontraktor|distribusi', media: 'media|berita|majalah|blog|artikel|podcast|newsletter|jurnal', game: 'game|esports|gaming|gim', ecommerce: 'e-commerce|ecommerce|toko online|marketplace|belanja|shop|retail', luxury: 'mewah|luxury|premium|eksklusif|jewelry|perhiasan', alam: 'alam|pertanian|kebun|organik|lingkungan|outdoor|camping|hutan|nature', event: 'event|pameran|expo|wedding|pernikahan|konferensi|acara', arsitektur: 'arsitek|arsitektur|studio desain|kontraktor|interior', startup: 'startup|mvp|launch|rilis produk', b2b: 'b2b|enterprise|korporat|perusahaan|solusi bisnis|konsultan' };
  let tags = (o('industri', '') || '').split(',').filter(Boolean);
  if (!tags.length) {
    // kata utuh (bukan potongan: "Bandung" bukan "band"); urut kemunculan di brief, tag pertama paling berat
    const hits = Object.entries(KW).map(([t, re]) => { const m = new RegExp('(?:^|[^a-z0-9])(?:' + re.replace(/ /g, '\\s') + ')(?![a-z0-9])').exec(' ' + brief + ' '); return m ? [t, m.index] : null; }).filter(Boolean).sort((a, b) => a[1] - b[1]);
    tags = hits.map(([t]) => t);
  }
  if (tags.includes('kopi') && !tags.includes('kuliner')) tags.push('kuliner');
  const moods = (o('mood', '') || '').split(',').filter(Boolean);
  const n = +o('n', 3), reroll = +o('reroll', 0);
  const excl = new Set((o('exclude', '') || '').split(',').filter(Boolean));
  const proj = o('project', '');
  // riwayat: display yang sudah dipakai proyek lain
  const used = new Set();
  try { const ws = path.join(process.cwd(), 'workspace'); for (const d of fs.readdirSync(ws)) { const f = path.join(ws, d, '.vdj', 'font.json'); if (fs.existsSync(f) && path.resolve(path.join(ws, d)) !== path.resolve(proj || '-')) { try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.display) used.add(j.display); } catch {} } } } catch {}
  const pairs = parse('pasangan-font.csv'), fonts = Object.fromEntries(parse('font.csv').map((f) => [f.nama, f]));
  if (o('save')) {
    const p0 = pairs.find((p) => p.id === o('save')); if (!p0) { console.error('id tidak ada'); process.exit(1); }
    if (!proj) { console.error('--save perlu --project'); process.exit(1); }
    const dir = path.join(proj, '.vdj'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'font.json'), JSON.stringify({ id: p0.id, display: p0.display, text: p0.text, aksen: p0.aksen, tags }, null, 1)); console.log('tersimpan', p0.id); process.exit(0);
  }
  let seed = 2166136261; for (const ch of brief + '|' + reroll) { seed ^= ch.charCodeAt(0); seed = Math.imul(seed, 16777619) >>> 0; }
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const score = (p) => { const it = p.industri.split('|'), mo = p.mood.split('|'); return (tags.length ? tags.reduce((a, t, i) => a + (it.includes(t) ? (i === 0 ? 4 : 2) : 0), 0) : 1) + moods.filter((m) => mo.includes(m)).length; };
  let pool = pairs.filter((p) => !excl.has(p.id) && !used.has(p.display));
  const matched = tags.length ? pool.filter((p) => score(p) >= 2) : pool;
  console.log(`INDUSTRI: ${tags.length ? tags.join(', ') : 'tidak terdeteksi (undian bebas; beri --industri)'}${moods.length ? ' | MOOD: ' + moods.join(', ') : ''}`);
  if (used.size) console.log(`Dihindari (dipakai proyek lain): ${[...used].join(', ')}`);
  console.log(`Kandidat sesuai: ${matched.length} dari ${pairs.length} pasangan\n`);
  const pick = []; let cand = matched.slice();
  while (pick.length < n && cand.length) {
    const w = cand.map((p) => Math.pow(score(p), 2)); let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (r > w[i] && i < cand.length - 1) { r -= w[i]; i++; }
    const c = cand[i]; pick.push(c); cand = cand.filter((p) => p.display !== c.display && p.mood.split('|')[0] !== c.mood.split('|')[0] || (cand.length < 6 && p.display !== c.display));
  }
  pick.forEach((p, k) => {
    console.log(`${k + 1}. ${p.id}\n   display: ${p.display} | teks: ${p.text}${p.aksen ? ' | aksen: ' + p.aksen : ''}\n   industri: ${p.industri.replace(/\|/g, ', ')} | mood: ${p.mood.replace(/\|/g, ', ')}\n   catatan: ${p.catatan}`);
    for (const nm of new Set([p.display, p.text, p.aksen].filter(Boolean))) { const f = fonts[nm]; if (f) console.log(`   unduh: node .claude/skills/vdj-ui/scripts/font.mjs ${f.sumber} ${f.sumber === 'google' ? '"' + f.slug + '"' : f.slug} ${f.bobot.replace(/;/g, ',')} --dir ${proj ? proj + '/fonts' : 'fonts'}`); }
  });
  console.log('\nPilih satu (boleh reroll: --reroll N), tulis alasan di .vdj/design.md, simpan: node font.mjs pair --save <id> --project <dir>');
  console.log('Yang tidak dipilih bukan alasan memakai Inter/Playfair/Fraunces-refleks. Menyimpang dari undian hanya bila brief menyebut font atau gaya yang bisa dikutip.');
  process.exit(0);
}
const flags = new Set(args.filter((a) => a === '--italic' || a === '--ext' || a === '--next'));
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i > -1 ? args[i + 1] : d; };
const [provider, family, weights = '400'] = args.filter((a, i) => !a.startsWith('--') && !['--dir', '--as'].includes(args[i - 1]));
if (!provider || !family) {
  console.error('usage: node font.mjs <fontshare|google> <family> <weights> [--italic] [--as Name] [--dir fonts]');
  process.exit(1);
}
const next = flags.has('--next');
const dir = path.resolve(opt('dir', next ? 'src/fonts' : 'fonts'));
fs.mkdirSync(dir, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

let cssUrl;
if (provider === 'fontshare') {
  const ws = weights.split(',').flatMap((w) => (flags.has('--italic') ? [w, `${+w + 1}`] : [w])).join(',');
  cssUrl = `https://api.fontshare.com/v2/css?f[]=${family}@${ws}&display=swap`;
} else if (provider === 'google') {
  // Raw axis spec passes through, e.g. "wdth,wght@75..100,400..700" for a width axis.
  const range = weights.includes('..') ? weights : weights.split(',').join(';');
  const axis = weights.includes('@') ? weights
    : flags.has('--italic') ? `ital,wght@${range.split(';').flatMap((w) => [`0,${w}`, `1,${w}`]).join(';')}` : `wght@${range}`;
  cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:${axis}&display=swap`;
} else { console.error('provider must be fontshare or google'); process.exit(1); }

const res = await fetch(cssUrl, { headers: { 'user-agent': UA } });
if (!res.ok) { console.error(`font CSS request failed ${res.status}: ${cssUrl}`); process.exit(1); }
const css = await res.text();
const blocks = css.match(/@font-face\s*{[^}]+}/g) || [];
// Google splits by unicode subset; keep latin + latin-ext only.
const keep = blocks.filter((b, i) => provider !== 'google' || /\/\* latin(-ext)? \*\//.test(css.slice(css.lastIndexOf('/*', css.indexOf(b)), css.indexOf(b))) || !/unicode-range/.test(b));
const name = opt('as', family.replace(/(^|-)(\w)/g, (_, s, c) => (s ? ' ' : '') + c.toUpperCase()));
const out = [];
const preloads = [];
const local = [];
const seen = new Set();
const wanted = new Set(weights.split(','));
for (const b of keep) {
  const src = (b.match(/url\(['"]?([^'")]+\.woff2)['"]?\)/) || [])[1];
  if (!src) continue;
  const weight = (b.match(/font-weight:\s*([^;]+);/) || [])[1]?.trim() || '400';
  const style = (b.match(/font-style:\s*([^;]+);/) || [])[1]?.trim() || 'normal';
  const range = (b.match(/unicode-range:\s*([^;]+);/) || [])[1]?.trim();
  const stretch = (b.match(/font-stretch:\s*([^;]+);/) || [])[1]?.trim();
  const subset = range && /U\+0100/.test(range) && !/U\+0000/.test(range) ? '-ext' : '';
  if (subset && !flags.has('--ext')) continue;
  if (provider === 'fontshare' && !wanted.has(String(+weight - (style === 'italic' ? 1 : 0))) && !wanted.has(weight)) continue;
  const key = `${weight}|${style}|${subset}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const file = `${name.toLowerCase().replace(/\s+/g, '-')}-${weight.replace(/\s+/g, '_')}-${style}${subset}.woff2`;
  const buf = Buffer.from(await (await fetch(src.startsWith('//') ? `https:${src}` : src, { headers: { 'user-agent': UA } })).arrayBuffer());
  fs.writeFileSync(path.join(dir, file), buf);
  out.push(`@font-face {\n  font-family: '${name}';\n  src: url('/fonts/${file}') format('woff2');\n  font-weight: ${weight};\n  font-style: ${style};${stretch ? `\n  font-stretch: ${stretch};` : ''}\n  font-display: swap;${range ? `\n  unicode-range: ${range};` : ''}\n}`);
  const rel = path.relative(path.resolve('src/app'), path.join(dir, file)).split(path.sep).join('/');
  local.push(`    { path: '${rel.startsWith('.') ? rel : `./${rel}`}', weight: '${weight}', style: '${style}' },`);
  if (!subset && style === 'normal') preloads.push(`<link rel="preload" href="/fonts/${file}" as="font" type="font/woff2" crossorigin />`);
  console.error(`saved ${file} (${Math.round(buf.length / 1024)} KB)`);
}
if (!out.length) { console.error('no woff2 found in provider CSS'); process.exit(1); }
if (next) {
  const id = name.replace(/[^a-z0-9]+(.)?/gi, (_, c) => (c ? c.toUpperCase() : '')).replace(/^./, (c) => c.toLowerCase());
  const cssVar = `--font-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  console.log(`// src/app/fonts.ts  (add ${id}.variable to <html className>, use var(${cssVar}) in CSS)
import localFont from 'next/font/local';
export const ${id} = localFont({
  src: [
${local.join('\n')}
  ],
  variable: '${cssVar}',
  display: 'swap',
});`);
  process.exit(0);
}
console.log(`/* ${family} (${provider}) */\n${out.join('\n')}`);
console.log(`\n<!-- preload in the layout <head> (only fonts used above the fold) -->\n${[...new Set(preloads)].slice(0, 2).join('\n')}`);
