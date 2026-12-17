// Mobile mock behaviour: tab switching and a bottom sheet (Esc / scrim / [data-close-sheet] close it, focus returns).
// Markup: [data-tab="screen-id"] on role=tab buttons; [data-open-sheet="sheet-id"] opens; [data-close-sheet] closes.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  $$('[data-tab]').forEach(tab => tab.addEventListener('click', () => {
    $$('[data-tab]').forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    $$('[data-screen]').forEach(s => { s.hidden = s.id !== tab.dataset.tab; });
    window.scrollTo(0, 0);
  }));
  const scrim = document.querySelector('.scrim'); let opener = null, current = null;
  const open = (id, from) => {
    current = document.getElementById(id); if (!current) return; opener = from;
    current.hidden = false; scrim.hidden = false;
    requestAnimationFrame(() => { current.classList.add('is-open'); scrim.classList.add('is-open'); });
    (current.querySelector('button,[href],input,select,textarea') || current).focus?.();
  };
  const close = () => {
    if (!current) return; const c = current; current = null;
    c.classList.remove('is-open'); scrim.classList.remove('is-open');
    setTimeout(() => { c.hidden = true; scrim.hidden = true; }, 340);
    opener && opener.focus();
  };
  $$('[data-open-sheet]').forEach(b => b.addEventListener('click', () => open(b.dataset.openSheet, b)));
  $$('[data-close-sheet]').forEach(b => b.addEventListener('click', close));
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
