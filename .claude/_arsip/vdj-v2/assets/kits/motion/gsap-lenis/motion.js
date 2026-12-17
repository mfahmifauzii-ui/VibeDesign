// Tier "gsap-lenis": smooth scroll (Lenis) + scroll-driven motion (GSAP ScrollTrigger).
// Markup API: data-enter (hero entrance, runs once)  data-reveal="up|fade|clip|lines"  data-stagger="80" on a parent
//             data-parallax="0.15" (fraction of element height)  data-magnetic (buttons follow the pointer, desktop only)
// Honors prefers-reduced-motion (no smooth scroll, no movement). Content stays visible if this module fails to load.
// Classic script (not type=module) so it also runs when index.html is opened from disk; libraries load via import().
(async () => {
const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
  import('https://esm.sh/gsap@3'), import('https://esm.sh/gsap@3/ScrollTrigger'), import('https://esm.sh/lenis@1'),
]);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
gsap.registerPlugin(ScrollTrigger);

function showAll() { document.querySelectorAll('[data-reveal],[data-enter]').forEach(el => el.classList.add('is-in')); }
if (reduce) { showAll(); root.dataset.motionReady = 'reduced'; }
else {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;

  // split a heading into lines for data-reveal="lines" (words wrapped, grouped by offsetTop)
  const splitLines = el => {
    const words = el.textContent.trim().split(/\s+/); el.textContent = '';
    const spans = words.map(w => { const s = document.createElement('span'); s.textContent = w + ' '; s.style.display = 'inline-block'; el.appendChild(s); return s; });
    const lines = []; let top = null;
    spans.forEach(s => { if (s.offsetTop !== top) { lines.push([]); top = s.offsetTop; } lines[lines.length - 1].push(s); });
    el.textContent = '';
    return lines.map(l => { const wrap = document.createElement('span'); wrap.style.cssText = 'display:block;overflow:hidden'; const inner = document.createElement('span'); inner.style.display = 'block'; inner.textContent = l.map(s => s.textContent).join('').trim(); wrap.appendChild(inner); el.appendChild(wrap); return inner; });
  };

  const parents = [...document.querySelectorAll('[data-stagger]')];
  parents.forEach(p => { const gap = (+p.dataset.stagger || 80) / 1000; [...p.querySelectorAll('[data-reveal]')].forEach((el, i) => { el.dataset.delay = i * gap * 1000; }); });

  document.querySelectorAll('[data-reveal]').forEach(el => {
    const kind = el.dataset.reveal || 'up', delay = (+el.dataset.delay || 0) / 1000;
    el.classList.add('is-in'); // hand control to GSAP: remove CSS start state, animate from here
    el.style.transition = 'none';
    const st = { trigger: el, start: 'top 88%', once: true };
    if (kind === 'lines') { const lines = splitLines(el); gsap.set(el, { opacity: 1 }); gsap.from(lines, { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.08, delay, scrollTrigger: st }); }
    else if (kind === 'clip') gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1, ease: 'power3.out', delay, scrollTrigger: st });
    else if (kind === 'fade') gsap.from(el, { opacity: 0, duration: 0.9, ease: 'power2.out', delay, scrollTrigger: st });
    else gsap.from(el, { opacity: 0, y: 28, duration: 0.9, ease: 'power3.out', delay, scrollTrigger: st });
  });

  document.querySelectorAll('[data-parallax]').forEach(el => {
    const k = parseFloat(el.dataset.parallax) || 0.15;
    gsap.fromTo(el, { yPercent: -k * 100 }, { yPercent: k * 100, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  if (fine) document.querySelectorAll('[data-magnetic]').forEach(el => {
    const strength = 0.25; const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); qx((e.clientX - (r.left + r.width / 2)) * strength); qy((e.clientY - (r.top + r.height / 2)) * strength); });
    el.addEventListener('pointerleave', () => { qx(0); qy(0); });
  });

  const enter = [...document.querySelectorAll('[data-enter]')];
  if (enter.length) { enter.forEach(el => { el.classList.add('is-in'); el.style.transition = 'none'; }); gsap.from(enter, { opacity: 0, y: 36, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.1 }); }

  addEventListener('load', () => ScrollTrigger.refresh());
  root.dataset.motionReady = 'gsap-lenis';
}
})().catch(err => { console.warn('[vdj] motion not loaded; content stays visible', err); });
