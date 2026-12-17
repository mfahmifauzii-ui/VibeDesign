// Tier "css": IntersectionObserver reveal for [data-reveal]. No dependencies.
// data-reveal="up|fade|clip"  data-delay="120" (ms)  data-stagger on a parent staggers its [data-reveal] children.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const items = [...document.querySelectorAll('[data-reveal]')];
document.querySelectorAll('[data-stagger]').forEach(p => {
  const gap = +p.dataset.stagger || 80; [...p.querySelectorAll('[data-reveal]')].forEach((el, i) => { el.dataset.delay = i * gap; });
});
const show = el => { el.style.transitionDelay = (el.dataset.delay || 0) + 'ms'; el.classList.add('is-in'); };
if (reduce || !('IntersectionObserver' in window)) items.forEach(show);
else {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  items.forEach(el => io.observe(el));
}
document.documentElement.dataset.motionReady = 'css';
