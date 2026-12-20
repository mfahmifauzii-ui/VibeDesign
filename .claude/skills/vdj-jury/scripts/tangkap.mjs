#!/usr/bin/env node
// Tangkap bukti situs hidup (publik atau lokal) seperti dilihat pengunjung, dengan Playwright:
//  - tutup banner cookie, gulir dengan roda mouse (memicu reveal dan smooth-scroll), bingkai viewport per posisi gulir
//  - desktop 1280x800 dan mobile 390x844
//  - PENGUKURAN per bingkai: teks tertutup elemen tetap (uji elementFromPoint), kontras terhitung, target sentuh kecil,
//    overflow horizontal, bingkai tanpa teks; per halaman: galat konsol, permintaan gagal, heading, gambar tanpa alt,
//    kontrol tanpa nama, teks di kanvas, waktu muat, pergeseran tata letak
//  - INTERAKSI: hover dan fokus (desktop), menu mobile dibuka; bingkai tengah transisi
//   node tangkap.mjs <url> --out <folder> [--desktop 9] [--mobile 6]
// Hasil: shots/*.png, teks-terlihat.txt, pengukuran.md (ringkas untuk kritikus), pengukuran.json.
// Perlu Playwright (require('playwright') atau /opt/node-tools/node_modules/playwright). Di sandbox cloud: NODE_USE_ENV_PROXY=1.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = req('/opt/node-tools/node_modules/playwright'); }
const a = process.argv.slice(2); let url = null, out = null, nd = 9, nm = 6;
for (let i = 0; i < a.length; i++) { if (a[i] === '--out') out = a[++i]; else if (a[i] === '--desktop') nd = +a[++i]; else if (a[i] === '--mobile') nm = +a[++i]; else url = a[i]; }
if (!url || !out) { console.error('Pemakaian: node tangkap.mjs <url> --out <folder> [--desktop N] [--mobile N]'); process.exit(2); }
if (!/^[a-z]+:/i.test(url)) url = 'https://' + url;
out = resolve(out); mkdirSync(join(out, 'shots'), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ACC = /^(accept|accept all|allow all|allow|agree|i agree|got it|ok|okay|alle akzeptieren|akzeptieren|accepter|tout accepter|aceitar|aceitar tudo|aceitar todos|aceptar|accetta|accetto|setuju|terima|continue|close|dismiss|reject all|decline)\b/i;

async function tutupCookie(p) {
  try {
    await p.evaluate((src) => {
      const re = new RegExp(src, 'i');
      const btns = [...document.querySelectorAll('button,a,[role=button]')].filter(b => re.test((b.innerText || '').trim()) && b.getBoundingClientRect().width > 0);
      const inCookie = btns.filter(b => b.closest('[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[id*=gdpr i],[class*=gdpr i],[class*=cc-],[id*=onetrust i],[id*=cookiebot i],[role=dialog]'));
      (inCookie[0] || null)?.click();
    }, ACC.source);
    await sleep(600);
    await p.evaluate(() => { document.querySelectorAll('[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[id*=gdpr i],[id*=onetrust i],[id*=cookiebot i]').forEach(e => { const s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'sticky') e.remove(); }); document.body.style.overflow = ''; });
  } catch {}
}

// Dijalankan di dalam halaman pada posisi gulir sekarang. Mengembalikan angka dan cuplikan, bukan kode.
function ukurBingkai() {
  const vw = innerWidth, vh = innerHeight;
  const sel = (e) => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (e.className && typeof e.className === 'string') s += '.' + e.className.trim().split(/\s+/)[0]; return s; };
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const parse = (s) => { const m = (s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const bgOf = (e) => { let n = e, acc = null; while (n && n.nodeType === 1) { const s = getComputedStyle(n); if (s.backgroundImage && s.backgroundImage !== 'none') return null; const c = parse(s.backgroundColor); if (c && c.a > 0.02) { if (c.a >= 0.95) return c; acc = acc || c; } n = n.parentElement; } if (document.querySelector('canvas,video')) return null; return acc && acc.a >= 0.5 ? acc : (acc ? null : { r: 255, g: 255, b: 255, a: 1 }); };
  const ownText = (e) => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  const cands = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,a,button,span,label,div,td,th,summary,figcaption,blockquote')].filter(e => ownText(e).length >= 3 && vis(e)).slice(0, 500);
  const res = { teksTertutup: [], kontrasGagal: [], targetKecil: [], tekskecil: 0, chars: 0, overflowX: document.documentElement.scrollWidth > vw + 1, elemenTetap: [] };
  const fixed = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); return (s.position === 'fixed' || s.position === 'sticky') && vis(e); }).slice(0, 40);
  res.elemenTetap = [...new Set(fixed.map(sel))].slice(0, 6);
  for (const e of cands) {
    const t = ownText(e); res.chars += t.length;
    const r = e.getBoundingClientRect();
    const px = Math.min(Math.max(r.left + r.width / 2, 1), vw - 1), py = Math.min(Math.max(r.top + Math.min(r.height / 2, 20), 1), vh - 1);
    const top = document.elementFromPoint(px, py);
    if (top && !e.contains(top) && !top.contains(e) && !(top.tagName === 'HTML' || top.tagName === 'BODY')) {
      let n = top, tetap = null; while (n && n !== document.body) { const s = getComputedStyle(n); if (s.position === 'fixed' || s.position === 'sticky') { tetap = n; break; } n = n.parentElement; }
      const tr = top.getBoundingClientRect();
      // hanya bila penutup berukuran berarti dan bukan latar dekoratif tanpa teks
      if (tetap && tr.width * tr.height > 900) {
        // header tetap berlatar solid menutupi isi yang sedang digulir adalah normal; yang bermasalah adalah penutup transparan/kaca (teks bertabrakan)
        let solid = false, q = tetap, d = 0; while (q && d++ < 4) { const cs2 = getComputedStyle(q); const c2 = parse(cs2.backgroundColor); if (c2 && c2.a >= 0.9 && !(cs2.backdropFilter && cs2.backdropFilter !== 'none' && c2.a < 0.97)) { solid = true; break; } q = q.parentElement; }
        res.teksTertutup.push({ teks: t.slice(0, 40), oleh: sel(tetap), solid });
      }
    }
    const cs = getComputedStyle(e); const fs = parseFloat(cs.fontSize);
    if (fs < 12) res.tekskecil++;
    const fg = parse(cs.color), bg = bgOf(e);
    if (fg && bg && fg.a > 0.5) {
      const L1 = lum(fg), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const besar = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700);
      if (ratio < (besar ? 3 : 4.5)) res.kontrasGagal.push({ teks: t.slice(0, 30), rasio: +ratio.toFixed(2) });
    }
  }
  for (const e of document.querySelectorAll('a[href],button,[role=button],input:not([type=hidden]),select,textarea,summary')) {
    if (!vis(e)) continue; const r = e.getBoundingClientRect();
    if (Math.min(r.width, r.height) < 40) res.targetKecil.push({ teks: (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 24), ukuran: Math.round(r.width) + 'x' + Math.round(r.height) });
  }
  return res;
}

async function ukurHalaman(p) {
  return await p.evaluate(async () => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const nama = (e) => (e.innerText || e.textContent || e.getAttribute('aria-label') || e.getAttribute('title') || e.querySelector('img[alt]')?.getAttribute('alt') || '').trim();
    const cls = await new Promise(res => { let v = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) v += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {} setTimeout(() => res(v), 300); });
    const nav = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByType('paint').find(x => x.name === 'first-contentful-paint');
    return {
      judul: document.title, lang: document.documentElement.lang || '(kosong)',
      h1: document.querySelectorAll('h1').length, h2: document.querySelectorAll('h2').length,
      gambarTanpaAlt: [...document.querySelectorAll('img')].filter(i => vis(i) && !i.hasAttribute('alt')).length,
      kontrolTanpaNama: [...document.querySelectorAll('a[href],button,[role=button]')].filter(e => vis(e) && !nama(e)).length,
      kanvas: document.querySelectorAll('canvas').length, panjangTeks: document.body.innerText.length,
      muatMs: nav ? Math.round(nav.loadEventEnd) : null, fcpMs: fcp ? Math.round(fcp.startTime) : null, cls: +cls.toFixed(3),
    };
  }).catch(() => ({}));
}

async function lari(browser, nama, opts, n, mobile) {
  const ctx = await browser.newContext(opts); const p = await ctx.newPage();
  const galat = [], gagal = [];
  p.on('console', m => { if (m.type() === 'error') galat.push(m.text().slice(0, 140)); });
  p.on('pageerror', e => galat.push('pageerror: ' + String(e.message).slice(0, 140)));
  p.on('requestfailed', r => gagal.push((r.failure()?.errorText || 'gagal') + ' ' + r.url().slice(0, 90)));
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await sleep(5000); await tutupCookie(p); await sleep(800);
  const h = opts.viewport.height; let i = 0, sama = 0, prev = null, iter = 0;
  const bingkai = [], interaksi = [];
  await p.mouse.move(opts.viewport.width / 2, h / 2);
  while (i < n && iter++ < n * 3) {
    const buf = await p.screenshot();
    if (prev && buf.equals(prev)) { if (++sama >= 2) break; continue; } else sama = 0;
    prev = buf; i++; writeFileSync(join(out, 'shots', `${nama}-s${i}.png`), buf);
    bingkai.push({ n: i, ...(await p.evaluate(ukurBingkai).catch(() => ({}))) });
    for (let k = 0; k < 3; k++) {
      await p.mouse.wheel(0, Math.round(h * 0.34));
      if (!mobile && k === 0 && i >= 2 && i <= 4) { await sleep(220); writeFileSync(join(out, 'shots', `${nama}-t${i}.png`), await p.screenshot()); await sleep(130); } else await sleep(350);
    }
    await sleep(1200); await tutupCookie(p);
  }
  const halaman = await ukurHalaman(p);
  if (!mobile) {
    // interaksi desktop: hover dan fokus pada kontrol di layar pertama
    try {
      await p.evaluate(() => scrollTo(0, 0)); await p.mouse.wheel(0, -20000); await sleep(1500);
      const kontrol = await p.evaluate(() => [...document.querySelectorAll('a[href],button,[role=button]')].filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 20 && r.height > 14 && r.top >= 0 && r.bottom < 200 && r.left >= 0 && r.right <= innerWidth && s.visibility !== 'hidden' && (e.innerText || '').trim(); }).slice(0, 3).map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, t: e.innerText.trim().replace(/\s+/g, ' ').slice(0, 20) }; }));
      for (const k of kontrol) {
        const clip = { x: Math.max(0, k.x - 6), y: Math.max(0, k.y - 6), width: Math.min(k.w + 12, 400), height: Math.min(k.h + 12, 120) };
        await p.mouse.move(2, 2); await sleep(250); const s1 = await p.screenshot({ clip });
        await p.mouse.move(k.x + k.w / 2, k.y + k.h / 2); await sleep(450); const s2 = await p.screenshot({ clip });
        interaksi.push(`hover "${k.t}": ${s1.equals(s2) ? 'TIDAK ada perubahan visual' : 'ada perubahan visual'}`);
      }
      await p.mouse.move(2, 2);
      const fokus = [];
      for (let t = 0; t < 3; t++) { await p.keyboard.press('Tab'); await sleep(150); fokus.push(await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const ada = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none'); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 20), ada }; })); }
      const f = fokus.filter(Boolean); interaksi.push(f.length ? `fokus keyboard (Tab 1-3): ${f.map(x => `"${x.t}" ${x.ada ? 'terlihat' : 'TIDAK terlihat'}`).join('; ')}` : 'fokus keyboard: Tab tidak memfokuskan kontrol apa pun');
    } catch { interaksi.push('interaksi desktop gagal dijalankan'); }
  } else {
    // menu mobile: cari tombol menu di bagian atas, klik, simpan bingkai
    try {
      await p.mouse.wheel(0, -20000); await sleep(1500);
      const klik = await p.evaluate(() => {
        const sem = /(hamburger|burger|menu|nav(igation)?|toggle|buka|open)/i, buang = /(quote|contact|kontak|cart|keranjang|bag|account|akun|login|masuk|search|cari|store|shop|book|buy|subscribe|get in touch|call|wa\b|whatsapp)/i;
        const els = [...document.querySelectorAll('button,[role=button],summary,a,div,span,label')].filter(e => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); if (!(((r.top >= 0 && r.top < 130) || (r.bottom <= innerHeight && r.bottom > innerHeight - 130)) && r.width > 16 && r.height > 16 && r.width < 200 && st.visibility !== 'hidden' && +st.opacity > 0.05)) return false; if (['DIV', 'SPAN', 'LABEL'].includes(e.tagName) && st.cursor !== 'pointer') return false; return true; });
        const skor = (e) => { const nama = ((e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('title') || '') + ' ' + (e.innerText || '')).trim(); const cl = (e.className && e.className.toString ? e.className.toString() : '') + ' ' + (e.id || ''); let n = 0; if (buang.test(nama)) return -1; if (sem.test(nama)) n += 6; if (sem.test(cl) && !buang.test(cl)) n += 3; if (e.tagName === 'BUTTON' || e.getAttribute('role') === 'button' || e.tagName === 'SUMMARY') n += 3; if (e.tagName === 'A') n -= 2; if (!nama && e.querySelector('svg,i,span,img') && e.getBoundingClientRect().right > innerWidth * 0.55) n += 2; if (e.getAttribute('aria-expanded') !== null || e.getAttribute('aria-controls')) n += 3; return n; };
        const urut = els.map(e => ({ e, n: skor(e) })).filter(x => x.n >= 4).sort((x, y) => y.n - x.n);
        const m = urut[0]?.e; if (!m) return null; const r = m.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: (m.innerText || m.getAttribute('aria-label') || 'ikon').trim().replace(/\s+/g, ' ').slice(0, 20) };
      });
      if (!klik) interaksi.push('menu mobile: tombol menu tidak dapat dikenali di 130px teratas atau terbawah (mungkin tidak ada, atau bukan kontrol standar)');
      else {
        const urlAwal = p.url(); const sebelum = await p.screenshot();
        await p.mouse.click(klik.x, klik.y); await sleep(1200);
        const sesudah = await p.screenshot(); writeFileSync(join(out, 'shots', `${nama}-menu.png`), sesudah);
        if (p.url() !== urlAwal) { interaksi.push(`menu mobile: klik "${klik.t}" membuka halaman lain, bukan menu (deteksi mungkin salah)`); await p.goBack().catch(() => {}); }
        else interaksi.push(`menu mobile: klik "${klik.t}" -> ${sebelum.equals(sesudah) ? 'TIDAK ada perubahan visual (menu tidak terbukti terbuka)' : 'tampilan berubah, menu terbuka; lihat ' + nama + '-menu.png'}`);
      }
    } catch { interaksi.push('menu mobile: gagal dijalankan'); }
  }
  if (!mobile) writeFileSync(join(out, 'teks-terlihat.txt'), (await p.evaluate(() => document.body.innerText)).slice(0, 8000));
  await ctx.close(); return { n: i, bingkai, halaman, galat, gagal, interaksi };
}

function ringkas(nama, r) {
  const L = []; const uniq = (arr, k) => { const s = new Map(); for (const x of arr) s.set(k(x), x); return [...s.values()]; };
  L.push(`## ${nama} (${r.n} bingkai)`);
  const tab = r.bingkai.filter(b => b.teksTertutup?.some(x => !x.solid));
  if (tab.length) { const semua = uniq(tab.flatMap(b => b.teksTertutup.filter(x => !x.solid)), x => x.teks); L.push(`- BERTABRAKAN: teks tembus/menimpa dengan elemen tetap berlatar transparan atau kaca di ${tab.length} dari ${r.n} bingkai (bingkai ${tab.map(b => 's' + b.n).join(', ')}). Contoh: ${semua.slice(0, 5).map(x => `"${x.teks}" oleh ${x.oleh}`).join('; ')}`); } else L.push('- Tabrakan teks dengan elemen tetap transparan: tidak terdeteksi');
  const sol = r.bingkai.filter(b => b.teksTertutup?.some(x => x.solid)); if (sol.length) L.push(`- Catatan: pada ${sol.length} bingkai isi yang digulir tertutup elemen tetap berlatar solid (normal; abaikan kecuali judul penting terpotong di bingkai itu).`);
  const tetap = [...new Set(r.bingkai.flatMap(b => b.elemenTetap || []))]; if (tetap.length) L.push(`- Elemen tetap/sticky terlihat: ${tetap.join(', ')}`);
  const kon = uniq(r.bingkai.flatMap(b => b.kontrasGagal || []), x => x.teks); L.push(`- Kontras di bawah WCAG AA (terhitung): ${kon.length} teks unik${kon.length ? '; terburuk: ' + kon.sort((a, b) => a.rasio - b.rasio).slice(0, 5).map(x => `"${x.teks}" ${x.rasio}:1`).join('; ') : ''}`);
  const tk = uniq(r.bingkai.flatMap(b => b.targetKecil || []), x => x.teks + x.ukuran); L.push(`- Target sentuh/klik < 40px: ${tk.length}${tk.length ? '; contoh: ' + tk.slice(0, 5).map(x => `"${x.teks}" ${x.ukuran}`).join('; ') : ''}`);
  const kecil = Math.max(0, ...r.bingkai.map(b => b.tekskecil || 0)); if (kecil) L.push(`- Teks di bawah 12px: hingga ${kecil} elemen dalam satu bingkai`);
  const ox = r.bingkai.filter(b => b.overflowX).length; L.push(`- Overflow horizontal: ${ox ? ox + ' bingkai' : 'tidak'}`);
  const kosong = r.bingkai.filter(b => (b.chars || 0) < 25); L.push(`- Bingkai hampir tanpa teks DOM (< 25 karakter): ${kosong.length ? kosong.map(b => 's' + b.n).join(', ') : 'tidak ada'}`);
  const h = r.halaman; if (h && h.judul !== undefined) L.push(`- Halaman: h1=${h.h1}, h2=${h.h2}, lang=${h.lang}, gambar tanpa alt=${h.gambarTanpaAlt}, tautan/tombol tanpa nama=${h.kontrolTanpaNama}, kanvas=${h.kanvas}, panjang teks DOM=${h.panjangTeks}${h.kanvas && h.panjangTeks < 300 ? ' (teks kemungkinan digambar di kanvas)' : ''}; FCP=${h.fcpMs}ms, load=${h.muatMs}ms, layout shift=${h.cls}`);
  L.push(`- Galat konsol: ${r.galat.length}${r.galat.length ? '; contoh: ' + uniq(r.galat.map(x => ({ x })), o => o.x).slice(0, 3).map(o => o.x).join(' | ') : ''}`);
  L.push(`- Permintaan gagal: ${r.gagal.length}${r.gagal.length ? '; contoh: ' + [...new Set(r.gagal)].slice(0, 3).join(' | ') : ''}`);
  for (const x of r.interaksi) L.push(`- Interaksi: ${x}`);
  return L.join('\n');
}

const b = await pw.chromium.launch();
const d = await lari(b, '1280', { viewport: { width: 1280, height: 800 } }, nd, false);
const m = await lari(b, '390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, nm, true);
await b.close();
const md = ['# Pengukuran otomatis (Playwright)', 'Angka dihitung dari halaman hidup pada tiap bingkai gulir; ini bukti terukur, bukan penilaian. Elemen "tertutup" diuji dengan elementFromPoint (teks yang titik tengahnya ditimpa elemen tetap).', '', ringkas('Desktop 1280', d), '', ringkas('Mobile 390', m), '', 'Bingkai tengah transisi: shots/1280-t2..t4.png (diambil 220ms setelah mulai gulir). Hover/fokus/menu: lihat butir Interaksi.'].join('\n');
writeFileSync(join(out, 'pengukuran.md'), md); writeFileSync(join(out, 'pengukuran.json'), JSON.stringify({ desktop: d, mobile: m }, null, 1));
writeFileSync(join(out, 'pagar-mekanis.txt'), md);
console.log(`OK ${url}: ${d.n} bingkai desktop, ${m.n} mobile -> ${out}`);
