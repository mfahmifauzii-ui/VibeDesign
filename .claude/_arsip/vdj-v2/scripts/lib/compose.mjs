// Composition: hero variants (keyed to the dealt heroForm) and section stubs (one per macrostructure part).
// Each variant uses a structurally different grid, so two briefs differ in layout, not only in colour.
// Every slot is a labelled [ISI ...] placeholder to be replaced by an AI image (mockups may use AI photos). The world's signature move is a
// required data-signature attribute on the element that carries it (floor-lint fails when it is missing).

export const HERO_FORMS = {
  'tipografi memimpin (tanpa gambar besar)': 'type',
  'foto/objek nyata memimpin': 'photo',
  'produk bekerja (UI atau demo) memimpin': 'product',
  'data/diagram memimpin': 'data',
  'komposisi poster tipografi + gambar menyatu': 'poster',
  'shell produk nyata terlihat sejak layar pertama': 'product',
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function heroHtml(kind, { demo, tier, signature }) {
  const T = (real, ph) => (demo ? real : ph);
  const h1 = T('Contoh judul untuk uji kit', '[ISI judul: satu gagasan yang hanya benar untuk bisnis ini]');
  const lead = T('Kalimat pendukung singkat untuk menguji tata letak.', '[ISI satu kalimat: apa yang dijual dan untuk siapa]');
  const cta = T('Aksi utama', '[ISI aksi utama]');
  const mag = tier === 'gsap-lenis' || tier === 'webgl' ? ' data-magnetic' : '';
  const gl = tier === 'webgl' ? '    <canvas data-gl-hero aria-hidden="true"></canvas>\n' : '';
  const sig = `data-signature="${esc(signature)}"`;
  const slot = (label, cls = '') => `<figure class="slot ${cls}" role="img" aria-label="${demo ? 'Slot contoh' : label}"><span>${demo ? 'Slot contoh' : label}</span></figure>`;
  const cta1 = `<a class="btn" href="#isi" data-enter${mag}>${cta}</a>`;
  switch (kind) {
    case 'photo':
      return `  <section class="hero hero--photo" aria-labelledby="judul" ${sig}>\n${gl}    ${slot('[ISI gambar: assets.mjs gen, lalu taruh <img> di figure ini]', 'hero__media')}\n    <div class="hero__body container"><h1 id="judul" data-enter>${h1}</h1><p class="hero__lead" data-enter>${lead}</p>${cta1}</div>\n  </section>`;
    case 'product':
      return `  <section class="hero hero--product container" aria-labelledby="judul" ${sig}>\n${gl}    <div class="hero__body"><h1 id="judul" data-enter>${h1}</h1><p class="hero__lead" data-enter>${lead}</p>${cta1}</div>\n    ${slot('[ISI gambar produk: assets.mjs gen atau tangkapan layar]', 'hero__frame')}\n  </section>`;
    case 'data':
      return `  <section class="hero hero--data container" aria-labelledby="judul" ${sig}>\n${gl}    <div class="hero__figure" data-enter><p class="hero__number">${T('00', '[ISI angka terbesar (boleh karangan yang masuk akal)]')}</p><p class="hero__source">${T('Sumber contoh', '[ISI keterangan angka]')}</p></div>\n    <div class="hero__body"><h1 id="judul" data-enter>${h1}</h1><p class="hero__lead" data-enter>${lead}</p>${cta1}</div>\n  </section>`;
    case 'poster':
      return `  <section class="hero hero--poster" aria-labelledby="judul" ${sig}>\n${gl}    ${slot('[ISI gambar poster: assets.mjs gen, satu objek besar]', 'hero__media')}\n    <h1 id="judul" class="hero__stamp" data-enter>${h1}</h1>\n    <div class="hero__body container"><p class="hero__lead" data-enter>${lead}</p>${cta1}</div>\n  </section>`;
    default: // type
      return `  <section class="hero hero--type container" aria-labelledby="judul" ${sig}>\n${gl}    <h1 id="judul" data-enter>${h1}</h1>\n    <div class="hero__row"><p class="hero__lead" data-enter>${lead}</p>${cta1}</div>\n  </section>`;
  }
}

export const HERO_CSS = `
/* hero variants: each one a different grid */
.hero{position:relative}
.hero canvas{position:absolute;inset:0;width:100%;height:100%;z-index:0}
.hero h1,.hero__body,.hero__row,.hero__figure{position:relative;z-index:1}
.hero__lead{max-width:34ch;font-size:var(--step-1);color:var(--color-ink-soft)}
.hero--type{display:grid;align-content:end;gap:var(--space-5);min-height:min(88svh,860px);padding-block:var(--space-7)}
.hero--type h1{font-size:var(--step-7);line-height:.92;max-width:11ch}
.hero__row{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:var(--space-5)}
.hero--photo{display:grid;min-height:min(92svh,900px);align-items:end}
.hero--photo .hero__media{position:absolute;inset:0;margin:0}
.hero--photo .hero__body{display:grid;gap:var(--space-4);justify-items:start;padding-block:var(--space-7);max-width:calc(var(--container))}
.hero--photo h1{font-size:var(--step-6);max-width:14ch;background:var(--color-ground);padding:var(--space-3) var(--space-4)}
.hero--product{display:grid;gap:var(--space-6);padding-block:var(--space-7)}
.hero--product .hero__body{display:grid;gap:var(--space-4);justify-items:start;max-width:46rem}
.hero--product .hero__frame{min-height:min(52svh,520px);margin:0}
.hero--data{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:var(--space-6);align-items:center;min-height:min(80svh,780px);padding-block:var(--space-7)}
.hero__number{font-family:var(--font-display);font-size:clamp(5rem,22vw,16rem);line-height:.85}
.hero__source{margin-top:var(--space-3);color:var(--color-ink-soft)}
.hero--data .hero__body{display:grid;gap:var(--space-4);justify-items:start}
.hero--poster{display:grid;min-height:min(92svh,900px);overflow:clip}
.hero--poster>*{grid-area:1/1}
.hero--poster .hero__media{margin:0;min-height:100%}
.hero__stamp{align-self:center;justify-self:start;margin-left:var(--gutter);font-size:var(--step-7);line-height:.88;max-width:9ch;mix-blend-mode:difference;color:var(--color-ground)}
.hero--poster .hero__body{align-self:end;display:grid;gap:var(--space-4);justify-items:start;padding-block:var(--space-6)}
@media (max-width:760px){.hero--data{grid-template-columns:1fr}.hero--type h1{font-size:var(--step-6)}.hero__stamp{font-size:var(--step-6)}}
`;

export const SLOT_CSS = `
/* slots: put an <img> inside (AI image from assets.mjs); it is cropped to the slot */
.slot{display:grid;place-items:center;min-height:220px;margin:0;border:1.5px dashed var(--color-line);background:var(--color-surface);color:var(--color-ink-soft);text-align:center;padding:var(--space-4);overflow:clip}
.slot img{width:100%;height:100%;min-height:inherit;object-fit:cover;display:block}
.slot:has(img){border:0;padding:0;background:none}
`;

// layout primitives for section stubs; the rotation guarantees neighbours differ and never builds three equal cards
const PRIMS = ['split', 'split-r', 'wide', 'ledger', 'statement', 'columns'];

export function sectionsHtml(shape, seed, demo, tier) {
  const rev = tier === 'css' ? 'up' : 'lines';
  let last = '', last2 = '';
  return shape.map((part, i) => {
    const pool = PRIMS.filter(p => p !== last && p !== last2);
    const prim = pool[(seed + i * 7) % pool.length]; last2 = last; last = prim;
    const label = esc(part);
    const h = demo ? `Contoh bagian ${i + 1}` : `[ISI judul: ${label}]`;
    const p = demo ? 'Teks contoh agar reveal dan jarak bisa diuji.' : `[ISI isi nyata untuk: ${label}]`;
    const slot = `<figure class="slot" role="img" aria-label="${demo ? 'Slot contoh' : 'slot aset'}"><span>${demo ? 'Slot contoh' : '[ISI gambar: assets.mjs gen]'}</span></figure>`;
    const head = `<h2 data-reveal="${rev}">${h}</h2>`;
    const body = `<p data-reveal>${p}</p>`;
    let inner;
    if (prim === 'split') inner = `<div class="s-split"><div>${head}${body}</div>${slot}</div>`;
    else if (prim === 'split-r') inner = `<div class="s-split s-split--r">${slot}<div>${head}${body}</div></div>`;
    else if (prim === 'wide') inner = `<div class="s-wide">${head}${slot}${body}</div>`;
    else if (prim === 'ledger') inner = `<div class="s-ledger">${head}<dl>${[1, 2, 3, 4].map(n => `<div data-reveal><dt>${demo ? 'Label ' + n : '[ISI label]'}</dt><dd>${demo ? 'Nilai ' + n : '[ISI nilai]'}</dd></div>`).join('')}</dl></div>`;
    else if (prim === 'statement') inner = `<div class="s-statement"><h2 data-reveal="${rev}">${h}</h2>${body}</div>`;
    else inner = `<div class="s-columns">${head}<div class="s-columns__grid"><div data-reveal>${demo ? 'Kolom contoh A' : '[ISI kolom A]'}</div><div data-reveal>${demo ? 'Kolom contoh B, lebih panjang agar lebar berbeda' : '[ISI kolom B: panjang berbeda dari A]'}</div></div></div>`;
    return `  <section class="section container s-${prim}" id="${i === 0 ? 'isi' : 'bagian-' + (i + 1)}" data-part="${label}">${inner}</section>`;
  }).join('\n');
}

export const SECTION_CSS = `
/* section primitives (rotated so neighbours never match) */
.s-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:var(--space-6);align-items:center}
.s-split--r{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}
.s-split h2,.s-wide h2,.s-columns h2,.s-ledger h2{margin-bottom:var(--space-4)}
.s-wide{display:grid;gap:var(--space-4)}
.s-wide .slot{min-height:min(48svh,460px)}
.s-ledger{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:var(--space-6)}
.s-ledger dl{margin:0;display:grid}
.s-ledger dl>div{display:flex;justify-content:space-between;gap:var(--space-4);padding:var(--space-3) 0;border-bottom:1px solid var(--color-line)}
.s-ledger dt{color:var(--color-ink-soft)}.s-ledger dd{margin:0;font-weight:var(--weight-strong);font-variant-numeric:tabular-nums}
.s-statement{min-height:60svh;display:grid;align-content:center;gap:var(--space-5)}
.s-statement h2{font-size:var(--step-6);max-width:16ch;line-height:.98}
.s-columns__grid{display:grid;grid-template-columns:1fr 2fr;gap:var(--space-6)}
@media (max-width:760px){.s-split,.s-split--r,.s-ledger,.s-columns__grid{grid-template-columns:1fr}.s-statement h2{font-size:var(--step-5)}}
`;
