#!/usr/bin/env node
// vdj-ux kit: salin kit ke proyek TANPA cp/mv (di aplikasi, Bash hanya mengizinkan node/npm/npx).
//   node kit.mjs cms <folder-proyek> [--pola auto|<id>|none]    index.html -> landing.html, css/ js/ ikut; --pola (default auto: dari .vdj/territory.json mode operate)
//                                                              mengganti isi #view-daftar dengan kerangka kit/cms/pola/<id>.html dan menyederhanakan js/app.js (tanpa tabel demo)
//   node kit.mjs mobile390 <folder-proyek>                      isi kit/mobile390 -> landing.html + berkas pendamping
import { cpSync, existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'kit');
const a = process.argv.slice(2); const name = a[0], dir = a[1] && resolve(a[1]);
let pola = 'auto'; const i = a.indexOf('--pola'); if (i > 0) pola = a[i + 1] || 'auto';
if (!['cms', 'mobile390'].includes(name) || !dir) { console.error('Pemakaian: node kit.mjs cms|mobile390 <folder-proyek> [--pola auto|<id>|none]'); process.exit(2); }
mkdirSync(dir, { recursive: true });
cpSync(join(KIT, name), dir, { recursive: true, filter: (src) => !/[\\/]kit[\\/]cms[\\/]pola([\\/]|$)/.test(src) });
if (existsSync(join(dir, 'index.html')) && !existsSync(join(dir, 'landing.html'))) renameSync(join(dir, 'index.html'), join(dir, 'landing.html'));
const out = [`Kit ${name} disalin ke ${dir} (index.html -> landing.html).`];
if (name === 'cms') {
  let id = pola;
  if (id === 'auto') { try { const t = JSON.parse(readFileSync(join(dir, '.vdj', 'territory.json'), 'utf8')); id = t.mode === 'operate' && /^[a-z]+$/.test(t.pola || '') ? t.pola : 'none'; } catch { id = 'none'; } }
  if (id !== 'none') {
    const sk = join(KIT, 'cms', 'pola', `${id}.html`);
    if (!/^[a-z]+$/.test(id) || !existsSync(sk)) { console.error(`Pola "${id}" tidak ada. Pilihan: ${readdirSync(join(KIT, 'cms', 'pola')).map((f) => f.replace('.html', '')).join(', ')}`); process.exit(2); }
    const lp = join(dir, 'landing.html'); let h = readFileSync(lp, 'utf8');
    const re = /(<section class="view" id="view-daftar"[^>]*>)[\s\S]*?(<\/section>\s*<section class="view" id="view-pengaturan")/;
    if (!re.test(h)) { console.error('Penanda #view-daftar tidak ditemukan di landing.html (kit berubah?).'); process.exit(2); }
    h = h.replace(re, (_, o, c) => `${o}\n${readFileSync(sk, 'utf8').trim()}\n      ${c}`);
    writeFileSync(lp, h);
    // app.js demo memakai #tabel/#tabs/#muat-ulang yang kini tidak ada: sisakan dialog dan rute saja.
    const ap = join(dir, 'js', 'app.js'), src = readFileSync(ap, 'utf8'), k = src.indexOf('  var dlg = UI.dialog');
    if (k > 0) writeFileSync(ap, `/* Penyambungan kit CMS dengan kerangka pola "${id}": dialog dan rute. Isi data pola langsung di HTML atau tambahkan skrip di sini. */\n(function () {\n${src.slice(k)}`);
    out.push(`Kerangka pola "${id}" dimasukkan ke #view-daftar (css/pola.css dan js/pola.js sudah tersalin, kelas p-${id} terpakai); js/app.js disederhanakan (tabel demo dibuang). Ganti semua [ISI ...] di landing.html dan timpa css/tokens.css dengan token design.md.`);
  } else out.push('Tanpa kerangka pola: beranda memakai tab + tabel demo; sambungkan data di js/app.js dan ganti [ISI ...].');
}
console.log(out.join('\n'));
