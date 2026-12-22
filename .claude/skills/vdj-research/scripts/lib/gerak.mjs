// vdj-research gerak: rekam gerak nyata sebuah situs (durasi, easing, properti) dengan browser asli.
// Tiga sumber: (1) Web Animations API dipantau saat memuat, menggulir, dan hover (CSS transition/animation dan WAAPI),
// (2) deklarasi transition di CSS terhitung (yang dipakai komponen dan cara situs menyetel gerak),
// (3) selisih gaya terhitung pada elemen yang di-hover (menangkap gerak berbasis JS seperti rAF/GSAP yang tidak lewat WAAPI),
// plus 4 bingkai (0, 150, 350, 600 ms) elemen pertama yang bergerak. Hanya halaman publik; tidak menyimpan sumber.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SAMPLER = `(() => {
  if (window.__gs) return; window.__ga = new Map();
  const skip = ['offset', 'easing', 'composite', 'computedOffset'];
  window.__gs = setInterval(() => { for (const a of document.getAnimations()) {
    if (window.__ga.has(a)) continue;
    let t = {}, tg = null, props = [];
    try { t = a.effect.getTiming(); tg = a.effect.target; props = [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(x => !skip.includes(x))))]; } catch (e) {}
    if (a.transitionProperty) props = [a.transitionProperty];
    const cls = tg && typeof tg.className === 'string' && tg.className.trim() ? '.' + tg.className.trim().split(/\\s+/)[0] : '';
    window.__ga.set(a, { type: a.constructor.name, target: tg ? tg.tagName.toLowerCase() + cls : '', dur: Number.isFinite(+t.duration) ? +t.duration : 0, delay: +t.delay || 0, easing: t.easing || '', iter: t.iterations === Infinity ? 'tak hingga' : (t.iterations || 1), props: props.join(',') });
  } }, 30);
})()`;

const STATIS = `(() => {
  const m = new Map();
  for (const e of document.querySelectorAll('*')) {
    const c = getComputedStyle(e), d = c.transitionDuration;
    if (!d || /^(0s)(, 0s)*$/.test(d)) continue;
    const k = [c.transitionProperty, d, c.transitionTimingFunction, c.transitionDelay].join(' | ');
    m.set(k, (m.get(k) || 0) + 1);
  }
  const keyframes = new Set();
  for (const ss of document.styleSheets) { try { for (const r of ss.cssRules) if (r.type === 7) keyframes.add(r.name); } catch (e) {} }
  return { trans: [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10), keyframes: [...keyframes].slice(0, 12) };
})()`;

const KANDIDAT = `(() => {
  document.querySelectorAll('[data-gk]').forEach(e => e.removeAttribute('data-gk'));
  const seen = new Set(), out = [];
  const els = [...document.querySelectorAll('a,button,[role=button],[role=tab],summary,[tabindex="0"]')];
  for (const e of els) {
    const r = e.getBoundingClientRect(), t = (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 28);
    if (r.width < 30 || r.height < 20 || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
    const key = e.tagName + t + Math.round(r.top / 40); if (seen.has(key)) continue; seen.add(key);
    e.setAttribute('data-gk', String(out.length)); out.push({ i: out.length, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), nama: e.tagName.toLowerCase() + (t ? ' "' + t + '"' : '') });
    if (out.length >= 8) break;
  }
  return out;
})()`;
const SNAP = i => `(() => { const e = document.querySelector('[data-gk="${i}"]'); if (!e) return []; return [e, ...[...e.querySelectorAll('*')].slice(0, 6)].map(x => { const c = getComputedStyle(x), r = x.getBoundingClientRect(); return { n: x.tagName.toLowerCase(), v: { transform: c.transform, opacity: c.opacity, latar: c.backgroundColor, bayangan: c.boxShadow, warna: c.color, ukuran: Math.round(r.width) + 'x' + Math.round(r.height) } }; }); })()`;

export async function mulaiGerak(p) { await p.eval(SAMPLER); }

export async function selesaiGerak(p, dir) {
  const L = ['# Gerak (diamati dengan browser asli)', ''];
  await p.eval('window.scrollTo(0, 0)'); await sleep(400);
  const cand = await p.eval(KANDIDAT);
  const hasil = [];
  let framed = false;
  for (const c of cand) {
    await p.move(1, 1); await sleep(250);
    const before = await p.eval(SNAP(c.i));
    const waktu = [0, 60, 150, 300, 600], snaps = [];
    await p.move(c.x, c.y);
    let t0 = Date.now();
    for (const w of waktu) { const sisa = w - (Date.now() - t0); if (sisa > 0) await sleep(sisa); snaps.push({ w, s: await p.eval(SNAP(c.i)) }); }
    if (!framed && JSON.stringify(snaps[0].s) !== JSON.stringify(snaps[snaps.length - 1].s)) {
      framed = true; await p.move(1, 1); await sleep(300); await p.move(c.x, c.y); t0 = Date.now();
      for (const [n, w] of [[1, 0], [2, 150], [3, 350], [4, 600]]) { const sisa = w - (Date.now() - t0); if (sisa > 0) await sleep(sisa); writeFileSync(join(dir, `gerak-${n}.png`), await p.screenshot()); }
    }
    // properti yang berubah antara sebelum dan akhir, dan kapan mencapai nilai akhir
    const akhir = snaps[snaps.length - 1].s, ubah = [];
    akhir.forEach((el, idx) => { const b = before[idx]; if (!b) return; for (const k of Object.keys(el.v)) if (el.v[k] !== b.v[k]) {
      const sel = snaps.find(x => x.s[idx] && x.s[idx].v[k] === el.v[k]); ubah.push(`${el.n}.${k}: ${String(b.v[k]).slice(0, 40)} -> ${String(el.v[k]).slice(0, 40)} (nilai akhir tercapai sekitar ${sel ? sel.w : '>600'} ms)`); } });
    hasil.push({ nama: c.nama, ubah: ubah.slice(0, 4) });
    await p.move(1, 1); await sleep(200);
  }
  const { anim, statis } = await (async () => ({ anim: await p.eval(`[...window.__ga.values()]`), statis: await p.eval(STATIS) }))();
  const agg = new Map();
  for (const a of anim) { const dur = a.dur > 40 ? Math.round(a.dur / 10) * 10 : Math.round(a.dur), delay = Math.round(a.delay / 10) * 10; const k = [a.type, dur, delay, a.easing, a.props].join('|'); const g = agg.get(k) || { ...a, dur, delay, n: 0, contoh: new Set() }; g.n++; g.contoh.add(a.target); agg.set(k, g); }
  L.push('## Animasi yang terpantau (Web Animations: CSS transition, CSS animation, WAAPI)');
  if (!agg.size) L.push('- tidak ada yang terpantau; gerak situs ini kemungkinan berbasis JS (rAF, GSAP, Motion) dan tidak lewat WAAPI. Lihat selisih gaya di bawah dan bingkai gerak-*.png');
  [...agg.values()].sort((a, b) => b.n - a.n).slice(0, 14).forEach(g => L.push(`- ${g.type} x${g.n}: ${g.dur} ms${g.delay ? ' (tunda ' + g.delay + ' ms)' : ''}, ${g.easing || 'linear'}${g.iter !== 1 ? ', ulang ' + g.iter : ''} | ${g.props || '-'} | ${[...g.contoh].slice(0, 3).join(', ')}`));
  L.push('', '## Deklarasi transition di CSS (properti | durasi | easing | tunda: jumlah elemen)');
  statis.trans.forEach(([k, n]) => L.push(`- ${k}: ${n}`));
  if (!statis.trans.length) L.push('- tidak ada');
  L.push('', `## @keyframes: ${statis.keyframes.join(', ') || 'tidak ada (atau lintas-domain)'}`);
  L.push('', '## Hover pada elemen interaktif (selisih gaya terhitung, sampel 0/60/150/300/600 ms)');
  hasil.forEach(h => L.push(h.ubah.length ? `- ${h.nama}: ${h.ubah.join('; ')}` : `- ${h.nama}: tidak ada perubahan gaya terukur`));
  if (!hasil.length) L.push('- tidak ada elemen interaktif di layar pertama');
  L.push('', framed ? 'Bingkai: gerak-1..4.png (0, 150, 350, 600 ms setelah hover elemen pertama yang berubah).' : 'Bingkai: tidak dibuat (tidak ada elemen yang berubah saat hover).',
    '', 'Catatan: gerak yang dipicu skrol atau jam JS (GSAP ScrollTrigger, rAF) hanya terlihat bila lewat WAAPI; jangan menyimpulkan "tidak ada gerak" dari satu berkas ini. Pelajari durasi dan easing, bukan menyalin kodenya.');
  writeFileSync(join(dir, 'gerak.md'), L.join('\n') + '\n');
  return { anim: agg.size, hover: hasil.filter(h => h.ubah.length).length, framed };
}
