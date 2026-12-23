#!/usr/bin/env node
// vdj-ui lint: PAGAR mekanis, bukan sumber kualitas. Diukur di browser asli pada 1280 dan 390.
//   node lint.mjs <halaman.html|file-url> [--json]
// FAIL = perbaiki sebelum diserahkan. WARN = perbaiki atau pahami alasannya. Kualitas visual dinilai dengan mata (references/periksa.md).
import { resolve, dirname, join } from 'node:path';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch } from './lib/cdp.mjs';
import { resolveTarget } from './lib/static.mjs';

const args = process.argv.slice(2); const json = args.includes('--json');
const target = args.find(a => !a.startsWith('--'));
if (!target) { console.error('Pemakaian: node lint.mjs <halaman.html> [--json]'); process.exit(2); }

// dijalankan di dalam halaman; mengembalikan temuan sebagai [{level, code, msg}]
const IN_PAGE = `(async () => {
  const out = []; const add = (level, code, msg) => out.push({ level, code, msg });
  const W = innerWidth, H = innerHeight, mobile = W < 700;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > .05; };
  // overflow horizontal
  if (document.documentElement.scrollWidth > W + 1) add('FAIL', 'overflow-x', 'Overflow horizontal: scrollWidth ' + document.documentElement.scrollWidth + ' > ' + W);
  // gambar
  for (const im of document.images) { if (!im.hasAttribute('alt')) add('FAIL', 'img-alt', 'Gambar tanpa alt: ' + (im.getAttribute('src') || '')); else if (im.complete && im.naturalWidth === 0) add('FAIL', 'img-rusak', 'Gambar gagal dimuat: ' + im.getAttribute('src')); }
  // placeholder / sisa
  const txt = document.body.innerText || '';
  if (/lorem ipsum|\\[ISI|TODO|FIXME/i.test(txt)) add('FAIL', 'placeholder', 'Sisa placeholder (lorem/[ISI/TODO) di teks.');
  // catatan pembuat dan data tiruan yang bocor ke halaman (juri menandainya sebagai cacat nyata)
  const leak = txt.match(/ilustrasi untuk mockup|angka (?:ilustrasi|contoh|karangan)|data (?:contoh|dummy)|0000[- ]?0000|(?<![\\d.,])0{3,}(?![\\d.,])|@[a-z0-9-]+\\.example|\\.example\\b|contoh@|nama@|your@|xxx+|placeholder|isi di sini|coming soon/i);
  if (leak) add('FAIL', 'catatan-bocor', 'Teks pembuat/placeholder terlihat di halaman: "' + leak[0] + '". Hapus catatan atau isi dengan nilai yang meyakinkan.');
  // foto yang sama dipakai berulang pada ukuran besar (karya terasa tipis)
  { const seenSrc = {}; for (const im of document.images) { const r = im.getBoundingClientRect(); if (r.width >= 200 && r.height >= 120 && vis(im)) (seenSrc[im.currentSrc || im.src] ||= []).push(Math.round(r.width) + 'x' + Math.round(r.height)); }
    const rep = Object.entries(seenSrc).filter(([, v]) => v.length >= 2); if (rep.length) add('WARN', 'foto-berulang', rep.length + ' foto dipakai >= 2 kali pada ukuran besar: ' + rep.slice(0, 2).map(([k, v]) => k.split('/').pop() + ' (' + v.join(', ') + ')').join('; ') + '. Pakai foto lain per tempat atau potong berbeda.'); }
  // section tinggi yang separuhnya kosong (desktop)
  if (!mobile) { const empty = []; for (const s of document.querySelectorAll('main > section, body > section, section')) { const r = s.getBoundingClientRect(); if (r.height < 420 || r.width < W * .8 || !vis(s)) continue; const mid = r.left + r.width / 2; let L = 0, R = 0;
      for (const e of s.querySelectorAll('h1,h2,h3,h4,p,li,a,button,img,svg,canvas,video,input,textarea,figure,blockquote,table,picture')) { if (!vis(e)) continue; const b = e.getBoundingClientRect(); if (b.width < 8 || b.height < 8) continue; if (b.left < mid - 8) L++; if (b.right > mid + 8) R++; }
      const bg = getComputedStyle(s).backgroundImage !== 'none'; if (!bg && (L === 0 || R === 0)) empty.push((s.id || s.className || 'section').toString().slice(0, 24) + ' (' + Math.round(r.height) + 'px)'); }
    if (empty.length) add('WARN', 'setengah-kosong', 'Section tinggi dengan satu sisi kosong tanpa isi: ' + empty.slice(0, 3).join('; ') + '. Isi sisi itu dengan elemen bermakna atau pendekkan section.'); }
  // navigasi mobile yang dipangkas tanpa pengganti
  if (mobile) { const anchors = new Set([...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && document.getElementById(h.slice(1)))); const bar = document.querySelector('header, nav'); if (bar && anchors.size >= 3) { const ctl = [...bar.querySelectorAll('a,button,summary,[role=button]')].filter(vis); const hasMenu = ctl.some(c => /menu|buka|nav|burger|toggle/i.test((c.getAttribute('aria-label') || '') + (c.getAttribute('class') || '') + (c.innerText || ''))); if (ctl.length <= 2 && !hasMenu) add('WARN', 'nav-mobile-kosong', 'Navigasi mobile hanya ' + ctl.length + ' kontrol padahal ada ' + anchors.size + ' tujuan; tambah menu atau tab bawah.'); } }
  if (document.querySelectorAll('h1').length !== 1) add('WARN', 'h1', 'Jumlah h1 = ' + document.querySelectorAll('h1').length + ' (harus 1).');
  if (!document.documentElement.lang) add('WARN', 'lang', 'Atribut lang tidak ada.');
  const dead = [...document.querySelectorAll('a')].filter(a => !a.getAttribute('href') || a.getAttribute('href') === '#').length;
  if (dead) add('WARN', 'tautan-mati', dead + ' tautan href="#" atau kosong (wajar di mockup, pastikan disengaja).');
  // css: transition all, reduced motion
  let css = window.__extraCss || ''; for (const s of document.styleSheets) { try { for (const r of s.cssRules) css += r.cssText + '\\n'; } catch {} }
  if (/transition:\\s*all\\b/.test(css)) add('FAIL', 'transition-all', 'transition: all ditemukan; sebut properti yang dianimasikan.');
  if (!/prefers-reduced-motion/.test(css)) add('WARN', 'reduced-motion', 'Tidak ada aturan prefers-reduced-motion di CSS.');
  if (/(letter-spacing|text-transform:\\s*uppercase)/.test(css) && /(letter-spacing:\\s*\\.?[1-3]\\d*em)/.test(css) && /uppercase/.test(css)) add('WARN', 'eyebrow', 'Ada kapital + letter-spacing lebar; pastikan bukan eyebrow di atas tiap heading.');
  if (/linear-gradient\\([^)]*(#8b5cf6|#7c3aed|#a855f7|#6366f1|#4f46e5)/i.test(css)) add('FAIL', 'gradien-ungu', 'Gradien ungu/indigo terdeteksi.');
  // target sentuh
  if (mobile) {
    let small = [];
    for (const e of document.querySelectorAll('a,button,input,select,summary,[role=button]')) {
      if (!vis(e)) continue; const p = e.parentElement; if (e.tagName === 'A' && p && /^(P|LI|SPAN|SMALL)$/.test(p.tagName) && p.textContent.trim().length > e.textContent.trim().length + 10) continue;
      const r = e.getBoundingClientRect(); if (r.height < 40 || r.width < 40) small.push((e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 20) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    }
    if (small.length) add('WARN', 'tap-target', small.length + ' target sentuh < 40px di 390: ' + small.slice(0, 4).join('; '));
    // tabel yang digulir horizontal di 390: kolom (status, tanggal) tersembunyi di luar layar; harus jadi kartu bertumpuk
    const cut = [];
    for (const e of document.querySelectorAll('body *')) {
      const c = getComputedStyle(e); if (!/auto|scroll/.test(c.overflowX) || !vis(e)) continue;
      if (e.scrollWidth > e.clientWidth + 2 && (e.tagName === 'TABLE' || e.querySelector('table'))) cut.push((e.className ? '.' + String(e.className).split(' ')[0] : e.tagName.toLowerCase()) + ' ' + e.scrollWidth + '>' + e.clientWidth);
    }
    if (cut.length) add('FAIL', 'tabel-mobile', 'Tabel digulir horizontal di 390 (kolom tersembunyi): ' + [...new Set(cut)].join('; ') + '. Ubah baris jadi kartu bertumpuk di mobile (judul penuh, lalu status dan tanggal sebaris).');
    // UI atas (bar, nav, sidebar yang menumpuk) memakan > 30% layar pertama
    const tall = [];
    for (const e of document.querySelectorAll('header, nav, aside, [role=banner]')) {
      if (!vis(e) || e.querySelector('h1, img, video, canvas') || e.closest('footer')) continue;
      const r = e.getBoundingClientRect(), pos = getComputedStyle(e).position;
      if (r.top < 120 && r.bottom > H * .3 && pos !== 'fixed') tall.push((e.className ? '.' + String(e.className).split(' ')[0] : e.tagName.toLowerCase()) + ' bawah=' + Math.round(r.bottom) + 'px');
    }
    if (tall.length) add('WARN', 'kepala-layar-tinggi', 'UI atas menutup > 30% layar pertama di 390: ' + tall.slice(0, 3).join('; ') + '. Pakai bar ringkas + tab bawah.');
    // tombol terjepit: teks pendek terbungkus 3+ baris
    const cramped = [];
    for (const e of document.querySelectorAll('button, .btn, [role=button]')) {
      if (!vis(e)) continue; const c = getComputedStyle(e), lh = parseFloat(c.lineHeight) || parseFloat(c.fontSize) * 1.3, r = e.getBoundingClientRect();
      if ((e.textContent || '').trim().length < 32 && (r.height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) > lh * 2.4) cramped.push((e.textContent || '').trim().slice(0, 22));
    }
    if (cramped.length) add('WARN', 'tombol-terjepit', cramped.length + ' tombol terbungkus 3+ baris di 390: ' + cramped.slice(0, 3).join('; ') + '. Beri lebar penuh satu baris.');
  }
  // kontras (hanya teks di atas bidang solid; gambar dilewati)
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const parse = s => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
  const bgOf = e => { for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.backgroundImage !== 'none') return null; const b = parse(c.backgroundColor); if (b && b.a > .9) return b.c; } return [255, 255, 255]; };
  let low = [];
  const imgs = [...document.images].filter(vis).map(i => { const r = i.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY }; });
  for (const e of document.querySelectorAll('p,li,a,button,span,h1,h2,h3,dt,dd,small,b,label')) {
    if (!vis(e) || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > H * 6) continue;
    if (getComputedStyle(e).position !== 'fixed' && imgs.some(m => r.left < m.r && r.right > m.l && r.top + scrollY < m.b && r.bottom + scrollY > m.t)) continue; // di atas gambar: dinilai dengan mata
    const fg = parse(getComputedStyle(e).color), bg = bgOf(e); if (!fg || !bg || fg.a < .9) continue;
    const L1 = lum(fg.c), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    const fs = parseFloat(getComputedStyle(e).fontSize), big = fs >= 24 || (fs >= 18.7 && +getComputedStyle(e).fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5)) low.push((e.textContent || '').trim().slice(0, 18) + ' ' + ratio.toFixed(1));
  }
  if (low.length) add('WARN', 'kontras', low.length + ' teks di bawah AA pada latar solid: ' + low.slice(0, 4).join('; '));
  // side-stripe: garis tebal di satu sisi kotak berradius (border satu sisi, bayangan inset satu sisi, atau pseudo-elemen tipis); tic AI T6
  const stripes = []; const pxv = v => parseFloat(v) || 0;
  for (const e of document.querySelectorAll('body *')) {
    if (!vis(e) || /^(HR|BLOCKQUOTE|TR|TD|TH|SVG|PATH|CIRCLE|RECT|LINE)$/i.test(e.tagName)) continue;
    const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (r.width < 40 || r.height < 24) continue;
    const nm = (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ')[0] : e.tagName.toLowerCase());
    const bw = [c.borderTopWidth, c.borderRightWidth, c.borderBottomWidth, c.borderLeftWidth].map(pxv);
    if (pxv(c.borderTopLeftRadius) + pxv(c.borderTopRightRadius) > 0 && bw.filter(w => w >= 3).length === 1 && bw.filter(w => w === 0).length === 3) stripes.push(nm + ' border-' + ['top', 'right', 'bottom', 'left'][bw.findIndex(w => w >= 3)] + ' ' + Math.max(...bw) + 'px');
    for (const m of (c.boxShadow.match(/(-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px(?: (-?[\\d.]+)px)? inset/g) || [])) { const n = m.split(' ').map(pxv); if (Math.abs(n[0]) >= 3 && n[1] === 0 && n[2] === 0) stripes.push(nm + ' inset-shadow ' + n[0] + 'px'); }
    for (const ps of ['::before', '::after']) { const pc = getComputedStyle(e, ps); if (pc.content === 'none' || pc.position !== 'absolute') continue; const w = pxv(pc.width), h = pxv(pc.height); if (w >= 2 && w <= 8 && h >= r.height * .5 && (pc.left === '0px' || pc.right === '0px')) stripes.push(nm + ps + ' ' + w + 'px'); }
  }
  if (stripes.length) add('FAIL', 'side-stripe', stripes.length + ' garis tebal di satu sisi kotak berradius (tic AI): ' + [...new Set(stripes)].slice(0, 4).join('; ') + '. Pakai border penuh, latar tipis, atau ikon di depan.');
  // pola yang membuat halaman terbaca "buatan AI" (diadaptasi dari AdrianKrebs/design-slop-cop, MIT). WARN: kadang memang pas, asal beralasan.
  if (!window.__light) {
    const bawah = [...document.querySelectorAll('details')].filter(d => vis(d) && d.getBoundingClientRect().top + scrollY >= document.documentElement.scrollHeight / 2);
    const judulFaq = [...document.querySelectorAll('h2,h3')].some(h => /^\\s*(faq|tanya[- ]jawab|pertanyaan (yang )?(sering|umum))/i.test(h.textContent || ''));
    if (bawah.length >= 3 || judulFaq) add('WARN', 'faq-akordeon', 'FAQ/akordeon penutup khas template. Jawab keberatan di dekat keputusannya (harga, form), kecuali daftar tanya-jawab memang tugas halaman.');
    let urut = 0, terpanjang = 0;
    for (const e of document.querySelectorAll('body *')) {
      if (e.children.length || !vis(e) || e.closest('table,select,svg,[class*=pagin]')) continue;
      const m = (e.textContent || '').trim().match(/^0?([1-9])[.)]?$/); if (!m) continue;
      urut = +m[1] === urut + 1 ? urut + 1 : (+m[1] === 1 ? 1 : 0); terpanjang = Math.max(terpanjang, urut);
    }
    if (terpanjang >= 3) add('WARN', 'langkah-bernomor', 'Deret langkah 1-2-3 khas template. Pakai penanda dari subjeknya (waktu, tempat, ukuran) atau tanpa nomor.');
    const pasaran = [...new Set([...document.querySelectorAll('h1,h2')].filter(vis).map(h => getComputedStyle(h).fontFamily.split(',')[0].replace(/["']/g, '').trim()).filter(f => /^(Space Grotesk|Instrument Serif|Fraunces|Bricolage Grotesque|Sora|Young Serif|Syne|Bodoni)/i.test(f)))];
    if (pasaran.length) add('WARN', 'font-pasaran', 'Font judul yang jadi default buatan AI: ' + pasaran.join(', ') + '. Pilih lain, atau tulis alasannya di design.md.');
    let teks = 0, gelap = 0;
    for (const e of document.querySelectorAll('p,li,dd,td')) {
      if (!vis(e) || (e.textContent || '').trim().length < 4) continue;
      let n = e, bg = null; while (n && !bg) { const c = getComputedStyle(n).backgroundColor.match(/[\\d.]+/g); if (c && (c.length < 4 || +c[3] > .9)) bg = c.map(Number); n = n.parentElement; }
      teks++; if (bg && .2126 * bg[0] + .7152 * bg[1] + .0722 * bg[2] < 60) gelap++;
    }
    if (teks >= 5 && gelap / teks >= .7) add('WARN', 'gelap-penuh', 'Hampir semua teks di latar gelap (mode gelap bawaan). Pakai hanya bila subjek atau konteks pakainya meminta, dan tulis alasannya.');
    const aksen = [...document.querySelectorAll('body *')].filter(e => {
      if (!vis(e) || /^(TABLE|TR|TD|TH|BLOCKQUOTE|BUTTON|HR|FOOTER)$/.test(e.tagName) || !e.querySelector('h1,h2,h3,h4,strong,b,[class*=judul],[class*=title]')) return false;
      const c = getComputedStyle(e), w = [c.borderTopWidth, c.borderLeftWidth, c.borderRightWidth, c.borderBottomWidth].map(parseFloat);
      const i = w[0] >= 2 && !w[1] && !w[2] && !w[3] ? 0 : (w[1] >= 2 && !w[0] && !w[2] && !w[3] ? 1 : -1); if (i < 0) return false;
      const k = ((i ? c.borderLeftColor : c.borderTopColor).match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
      return Math.max(...k) - Math.min(...k) > 40; // berwarna, bukan abu pemisah
    });
    if (aksen.length) add('WARN', 'garis-aksen', aksen.length + ' kartu/blok bergaris aksen di satu tepi (tic AI). Pakai latar, jarak, atau tipografi untuk memisahkan.');
  }
  // teks terpotong horizontal oleh overflow hidden/clip (judul nowrap berukuran vw, papan nama, nama panjang)
  const clipped = [];
  for (const e of document.querySelectorAll('body *')) {
    const c = getComputedStyle(e); if (!/hidden|clip/.test(c.overflowX) || !vis(e)) continue;
    if (e.clientWidth <= 2 || e.scrollWidth <= e.clientWidth + 1 || !(e.textContent || '').trim()) continue; // clientWidth <= 2: teks sr-only sengaja disembunyikan secara visual
    // hanya bila TEKS-nya sendiri melewati tepi elemen (gambar atau bidang warna yang meluap sengaja tidak dihitung)
    const er = e.getBoundingClientRect(); let over = false;
    const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode()) && !over;) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1 && (r.right > er.right + 1 || r.left < er.left - 1)) { over = true; break; } }
    if (over) clipped.push((e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 16) + '" ' + e.scrollWidth + '>' + e.clientWidth);
  }
  if (clipped.length) add('FAIL', 'teks-terpotong', clipped.length + ' elemen memotong teks secara horizontal: ' + clipped.slice(0, 3).join('; '));
  // UI tetap menimpa teks saat skrol turun
  const fixed = [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'fixed');
  if (fixed.length && !window.__light) {
    const total = document.documentElement.scrollHeight - H; let hits = new Set();
    for (let y = 0; y <= total; y += Math.round(H * .6)) {
      scrollTo(0, y); await sleep(750);
      for (const f of fixed) {
        if (!vis(f)) continue; const fr = f.getBoundingClientRect();
        if (fr.width >= W * .9 && (fr.top <= 2 || fr.bottom >= H - 2)) continue; // bar aplikasi penuh lebar di tepi atas/bawah (tab bar, app bar): menimpa isi yang bergulir itu wajar
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = walker.nextNode());) {
          if (!n.textContent.trim() || f.contains(n.parentElement) || getComputedStyle(n.parentElement).position === 'fixed') continue;
          const rg = document.createRange(); rg.selectNodeContents(n);
          for (const r of rg.getClientRects()) { if (r.width < 4 || r.height < 4) continue; if (r.left < fr.right && r.right > fr.left && r.top < fr.bottom && r.bottom > fr.top && r.bottom > 0 && r.top < H) hits.add(Math.round(y) + ':' + (f.className || f.tagName) + ' menimpa "' + n.textContent.trim().slice(0, 18) + '"'); }
        }
      }
    }
    scrollTo(0, 0);
    if (hits.size) add('WARN', 'ui-tetap-menimpa', 'UI tetap menimpa teks pada ' + hits.size + ' posisi: ' + [...hits].slice(0, 3).join('; '));
  }
  // nada cerita (design.md: "Nada: cerita"): satu ajakan, tanpa harga dan form booking terlihat di beranda
  if (window.__nada && !window.__light) {
    const lab = t => t.trim().toLowerCase().replace(/\\s+/g, ' ');
    const acts = [...document.querySelectorAll('a,button')].filter(e => vis(e) && (e.textContent || '').trim().length < 40 && /\\b(pesan|reserve|book(?:ing)?|cek ketersediaan|check availability|beli|buy|cek tanggal|lihat kamar|lihat tarif)\\b/i.test(e.textContent || ''));
    const labels = [...new Set(acts.map(e => lab(e.textContent)))];
    if (labels.length > 1) add('FAIL', 'nada-jualan', 'Nada cerita: ' + labels.length + ' label ajakan berbeda terlihat (' + labels.slice(0, 5).join(' | ') + '). Pakai SATU label (mis. Reserve) dan hapus sisanya; panel pemesanan baru muncul setelah label itu diklik.');
    const harga = (document.body.innerText || '').match(/(?:IDR|Rp\\.?|USD|US\\$|\\$)\\s?\\d[\\d.,]*/);
    if (harga) add('FAIL', 'nada-jualan', 'Nada cerita: harga terlihat di beranda ("' + harga[0] + '"). Pindahkan tarif ke halaman kamar; beranda bercerita.');
    const tgl = [...document.querySelectorAll('input[type=date],input[type=datetime-local],select')].filter(vis).length;
    if (tgl) add('FAIL', 'nada-jualan', 'Nada cerita: ' + tgl + ' kontrol formulir pemesanan terlihat di beranda (tanggal/tamu/resor). Sembunyikan di balik satu tombol Reserve.');
  }
  return out;
})()`;

let nada = false; try { const d = statSync(resolve(target)).isDirectory() ? resolve(target) : dirname(resolve(target)); nada = /^\s*Nada:\s*cerita/im.test(readFileSync(join(d, '.vdj', 'design.md'), 'utf8')); } catch {}
const rt = await resolveTarget(target); // URL, folder (mis. app/dist, disajikan otomatis), atau berkas
const all = [];
try {
  // dua lebar diperiksa bersamaan, masing-masing di browser sendiri (tab latar menahan animasi)
  const hasil = await Promise.all([1280, 390].map(async (w) => { const b = await launch(); const found = []; try {
    const mobile = w < 700; const p = await b.newPage({ width: w, height: mobile ? 844 : 800, mobile });
    await p.goto(rt.target, { settle: 2200 });
    await p.scrollThrough({ step: 400, delay: 160 });
    await new Promise(r => setTimeout(r, 1800)); // biarkan tween palet/intro selesai sebelum mengukur kontras
    // CSS eksternal di file:// tidak bisa dibaca lewat cssRules (beda origin): baca dari disk/URL lalu titipkan ke halaman
    const hrefs = await p.eval("[...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href)");
    let extra = '';
    for (const h of hrefs) { try { extra += h.startsWith('file:') ? readFileSync(fileURLToPath(h), 'utf8') : await (await fetch(h)).text(); extra += '\n'; } catch {} }
    await p.eval('window.__extraCss = ' + JSON.stringify(extra));
    await p.eval('window.__nada = ' + nada);
    let res = await p.eval(IN_PAGE);
    // app satu halaman dengan rute hash (nav/sidebar): periksa tiap rute juga (tabel di layar tersembunyi baru terlihat setelah dibuka)
    const routes = await p.eval(`[...new Set([...document.querySelectorAll('nav a[href^="#"], aside a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && document.getElementById('view-' + h.slice(1)) || document.querySelector('[data-view="' + h.slice(1) + '"]')))].slice(0, 6)`);
    for (const r of routes) {
      await p.eval('location.hash = ' + JSON.stringify(r)); await new Promise(x => setTimeout(x, 900));
      await p.eval('window.__light = true');
      for (const f of await p.eval(IN_PAGE)) res.push({ ...f, msg: '[rute ' + r + '] ' + f.msg });
    }
    await p.eval('window.__light = false; location.hash = ""');
    for (const r of res) found.push({ ...r, w });
    for (const e of p.errors) found.push({ level: 'FAIL', code: 'konsol', msg: e, w });
  } finally { await b.close(); }
  return found; }));
  all.push(...hasil.flat());
} finally { rt.close(); }

// gabungkan temuan sama antar lebar
const seen = new Map();
for (const r of all) { const k = r.level + r.code + r.msg; if (seen.has(k)) seen.get(k).w += '+' + r.w; else seen.set(k, { ...r, w: String(r.w) }); }
const list = [...seen.values()].sort((a, b) => (a.level === b.level ? 0 : a.level === 'FAIL' ? -1 : 1));
if (json) console.log(JSON.stringify(list, null, 1));
else {
  for (const r of list) console.log(`${r.level} ${r.code} [${r.w}]: ${r.msg}`);
  const f = list.filter(r => r.level === 'FAIL').length, w = list.length - f;
  console.log(f ? `\nGAGAL: ${f} FAIL, ${w} WARN` : `\nLULUS: 0 FAIL, ${w} WARN`);
}
process.exit(list.some(r => r.level === 'FAIL') ? 1 : 0);
