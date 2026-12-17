// Page-side fingerprint: what a visitor's eye weighs (layout skeleton, type, colour, tics, motion),
// measured from the rendered DOM. Runs inside the page via Runtime.evaluate.
function fp() {
  const W = innerWidth, H = innerHeight;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'HEAD', 'TITLE', 'BR', 'PATH', 'DEFS', 'G']);
  const els = [...document.querySelectorAll('body *')].filter(e => !SKIP.has(e.tagName));
  const cs = new Map();
  const st = e => { let s = cs.get(e); if (!s) { s = getComputedStyle(e); cs.set(e, s); } return s; };
  const rect = e => e.getBoundingClientRect();
  const visible = e => { const r = rect(e), s = st(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const parse = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const hex = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const hsl = c => { const r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s, l }; };
  const fam = s => (s.fontFamily.split(',')[0] || '').replace(/["']/g, '').trim().toLowerCase();
  const px = v => parseFloat(v) || 0;
  const docH = Math.max(document.documentElement.scrollHeight, 1);

  // ---- sections: direct children of main/body, descending through single big wrappers
  let root = document.querySelector('main') || document.body;
  for (let i = 0; i < 4; i++) { const kids = [...root.children].filter(k => !SKIP.has(k.tagName) && visible(k)); if (kids.length === 1 && rect(kids[0]).height > docH * 0.6) root = kids[0]; else break; }
  const secEls = [...root.children].filter(k => !SKIP.has(k.tagName) && visible(k) && rect(k).height >= 60);
  const bgOf = e => { let n = e; while (n) { const c = parse(st(n).backgroundColor); if (c && c.a > 0.5) return c; n = n.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const textElsOf = root2 => [...root2.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && visible(e));
  const sections = secEls.map(s => {
    const r = rect(s), te = textElsOf(s);
    const center = te.length ? te.filter(e => st(e).textAlign === 'center').length / te.length : 0;
    const imgs = s.querySelectorAll('img,video,canvas,picture,svg').length;
    const kids = [...s.querySelectorAll('*')].filter(visible);
    const rows = new Map(); for (const k of kids) { const rr = rect(k); if (rr.width < W * 0.12 || rr.width > W * 0.7 || rr.height < 40) continue; const key = Math.round((rr.top + scrollY) / 20); rows.set(key, (rows.get(key) || 0) + 1); }
    const cols = rows.size ? Math.min(6, Math.max(...rows.values())) : 1;
    return { tag: s.tagName.toLowerCase(), h: +(r.height / docH).toFixed(3), center: +center.toFixed(2), imgs, cols, bg: hex(bgOf(s)) };
  });

  // ---- text: type, tics
  const te = textElsOf(document.body);
  const famW = {}, sizeW = {}; let tw = 0, upperTracked = 0, dotJoin = 0, mono = 0, centered = 0, tinyLabels = 0;
  const MONO = /mono|courier|consolas|menlo|plex mono|space mono|jetbrains|fira code|source code|geist mono/;
  for (const e of te) {
    const s = st(e), len = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').length; if (!len) continue;
    const f = fam(s); famW[f] = (famW[f] || 0) + len; tw += len;
    const fs = px(s.fontSize); sizeW[Math.round(fs)] = (sizeW[Math.round(fs)] || 0) + len;
    if (s.textAlign === 'center') centered += len;
    if (MONO.test(s.fontFamily.toLowerCase())) mono += len;
    const txt = e.textContent.trim();
    if (s.textTransform === 'uppercase' && fs <= 15 && px(s.letterSpacing) >= fs * 0.06 && txt.length < 60) upperTracked++;
    if (fs <= 13 && txt.length < 40) tinyLabels++;
    if (/\s[·•]\s/.test(txt) && txt.length < 90) dotJoin++;
  }
  const topFam = Object.entries(famW).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k);
  const h1 = document.querySelector('h1');
  const h1s = h1 ? st(h1) : null;
  const headFam = h1s ? fam(h1s) : (topFam[0] || '');
  const bodyFam = topFam.find(f => f !== headFam) || topFam[0] || '';
  const emoji = (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).filter(c => !'©®™'.includes(c)).length;
  // serif = the stack's generic fallback is plain `serif`/`ui-serif` (not sans-serif), or the first family is a known serif
  const serifHeading = h1s ? (() => {
    const toks = h1s.fontFamily.toLowerCase().split(',').map(t => t.replace(/["']/g, '').trim());
    if (toks.some(t => t === 'serif' || t === 'ui-serif')) return true;
    if (toks.some(t => t === 'sans-serif' || t === 'ui-sans-serif' || t === 'system-ui')) return false;
    return /georgia|times|fraunces|playfair|cormorant|garamond|dm serif|lora|merriweather|newsreader|instrument serif|bodoni|gilda|gloock|young serif|libre caslon|source serif/.test(toks[0] || '');
  })() : false;
  const condensedHead = h1s ? /bebas|oswald|anton|league gothic|barlow condensed|fjalla|archivo narrow|condensed/.test(h1s.fontFamily.toLowerCase()) : false;

  // ---- colour: area-weighted backgrounds, saturated accents
  const bgW = {}, accW = {};
  for (const e of els) {
    if (!visible(e)) continue; const s = st(e), r = rect(e), area = Math.min(r.width, W) * Math.min(r.height, H * 2);
    const c = parse(s.backgroundColor);
    if (c && c.a > 0.5 && area > W * 120) { const k = hex(c); bgW[k] = (bgW[k] || 0) + area; }
    const isAct = e.tagName === 'BUTTON' || e.tagName === 'A' || e.getAttribute('role') === 'button' || /btn|button|cta/.test((e.className + '').toLowerCase());
    for (const col of [isAct && c, parse(s.color)]) { if (!col || col.a < 0.5) continue; const h = hsl(col); if (h.s > 0.35 && h.l > 0.15 && h.l < 0.85) { const k = hex(col); accW[k] = (accW[k] || 0) + (isAct ? 4 : 1) * (isAct ? 1 : Math.min(area, 40000) / 4000); } }
  }
  const body = bgOf(document.body);
  const bgTop = Object.entries(bgW).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => [k, +(v / Object.values(bgW).reduce((a, b) => a + b, 0)).toFixed(2)]);
  const accTop = Object.entries(accW).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  const dominantBg = bgTop[0] ? bgTop[0][0] : hex(body);
  const dark = (() => { const c = parse('rgb(' + parseInt(dominantBg.slice(1, 3), 16) + ',' + parseInt(dominantBg.slice(3, 5), 16) + ',' + parseInt(dominantBg.slice(5, 7), 16) + ')'); return hsl(c).l < 0.35; })();

  // ---- shape: radius, shadow, borders, gradients, cards
  const rad = { sharp: 0, small: 0, medium: 0, large: 0, pill: 0 }; let shadows = 0, gradients = 0, purpleBlue = 0;
  for (const e of els) {
    if (!visible(e)) continue; const s = st(e), r = rect(e);
    const isBox = (parse(s.backgroundColor)?.a > 0.5) || s.borderTopWidth !== '0px' || s.boxShadow !== 'none';
    if (isBox && r.width > 24 && r.height > 20 && r.width < W * 0.9) { const br = px(s.borderTopLeftRadius); if (br === 0) rad.sharp++; else if (br <= 4) rad.small++; else if (br <= 12) rad.medium++; else if (br < r.height / 2 - 1) rad.large++; else rad.pill++; }
    if (s.boxShadow !== 'none' && r.width > 60) shadows++;
    if (/gradient/.test(s.backgroundImage)) { gradients++; if (/(rgb\([^)]*\)).*(rgb\([^)]*\))/.test(s.backgroundImage)) { const cs2 = [...s.backgroundImage.matchAll(/rgba?\(([^)]+)\)/g)].map(m => hsl({ r: +m[1].split(',')[0], g: +m[1].split(',')[1], b: +m[1].split(',')[2] })); if (cs2.some(c => c.h > 250 && c.h < 290 && c.s > .3) && cs2.some(c => c.h > 200 && c.h < 250 && c.s > .3)) purpleBlue++; } }
  }
  let cardGroups = 0, cardCount = 0;
  for (const p of els) {
    const kids = [...p.children].filter(k => visible(k)); if (kids.length < 3 || kids.length > 12) continue;
    const r0 = rect(kids[0]); if (r0.width < 120 || r0.width > W * 0.5) continue;
    const same = kids.every(k => { const r = rect(k); return Math.abs(r.width - r0.width) < r0.width * 0.12 && Math.abs(r.height - r0.height) < r0.height * 0.3; });
    const boxed = kids.every(k => { const s = st(k); return s.boxShadow !== 'none' || s.borderTopWidth !== '0px' || (parse(s.backgroundColor)?.a > 0.5 && px(s.borderTopLeftRadius) > 0); });
    if (same && boxed) { cardGroups++; cardCount += kids.length; }
  }

  // ---- imagery
  const imgs = [...document.querySelectorAll('img,picture,video')].filter(visible).length;
  const bgImgs = els.filter(e => visible(e) && /url\(/.test(st(e).backgroundImage)).length;
  const svgs = [...document.querySelectorAll('svg')].filter(visible).length;
  const canvases = [...document.querySelectorAll('canvas')].filter(visible).length;
  let firstViewImg = 0; for (const e of document.querySelectorAll('img,video,canvas,picture')) { const r = rect(e); if (r.top < H && r.width * Math.min(r.height, H - r.top) > W * H * 0.12) firstViewImg = 1; }
  for (const e of els) { if (/url\(/.test(st(e).backgroundImage)) { const r = rect(e); if (r.top < H && r.width * Math.min(r.height, H - r.top) > W * H * 0.2) firstViewImg = 1; } }

  // ---- motion signals
  const scripts = [...document.scripts].map(s => (s.src || '') + ' ' + (s.textContent || '').slice(0, 400000)).join(' ').toLowerCase();
  const resources = performance.getEntriesByType('resource').map(r => r.name.toLowerCase()).join(' ');
  const motionReady = document.documentElement.dataset.motionReady || '';
  const lib = n => (new RegExp(n)).test(scripts) || (new RegExp(n)).test(resources);
  const anims = els.filter(e => { const s = st(e); return s.animationName !== 'none' || (s.transitionDuration !== '0s' && s.transitionProperty !== 'none'); }).length;
  const hasKeyframes = [...document.styleSheets].some(ss => { try { return [...ss.cssRules].some(r => r.type === 7); } catch { return false; } });
  const bigCanvas = [...document.querySelectorAll('canvas')].some(c => { const r = c.getBoundingClientRect(); return r.width * r.height > W * H * 0.25; });
  const glState = (document.querySelector('canvas[data-gl-state]') || {}).dataset?.glState || '';
  const motion = { ready: motionReady, glState, bigCanvas, anims, keyframes: hasKeyframes, gsap: lib('gsap|scrolltrigger') || !!window.gsap || motionReady === 'gsap-lenis', lenis: lib('lenis|locomotive-scroll') || document.documentElement.classList.contains('lenis') || !!window.Lenis || !!window.__lenis, three: lib('three\\.|three@|new three|ogl@|babylon|pixi') || !!window.THREE || bigCanvas, motionLib: lib('motion\\.dev|from [\'"]motion|framer'), reveal: !!document.querySelector('[data-reveal],[data-aos],.reveal,[data-enter]'), reducedMotion: /prefers-reduced-motion/.test([...document.styleSheets].map(ss => { try { return [...ss.cssRules].map(r => r.cssText).join(' '); } catch { return ''; } }).join(' ')) };

  // ---- floor measures (used by floor-lint)
  const h1b = h1 ? rect(h1).bottom : 0;
  let ctaVisible = false;
  for (const e of els) {
    if (e.tagName !== 'A' && e.tagName !== 'BUTTON') continue;
    const r = rect(e); if (!visible(e) || r.top < 0 || r.bottom > H) continue;
    const s = st(e), c = parse(s.backgroundColor);
    if ((c && c.a > 0.5) || s.borderTopWidth !== '0px') { ctaVisible = true; break; }
  }
  let words1 = 0;
  for (const e of te) { const r = rect(e); if (r.top < H && r.bottom > 0) words1 += [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').split(/\s+/).filter(Boolean).length; }
  const boxed = e => { const s = st(e); return (parse(s.backgroundColor)?.a > 0.5 || s.boxShadow !== 'none' || s.borderTopWidth !== '0px') && px(s.borderTopLeftRadius) > 0 && rect(e).width > 100 && rect(e).height > 60; };
  let nestedCards = 0;
  for (const e of els) { if (!visible(e) || !boxed(e)) continue; let p = e.parentElement, d = 0; while (p && d++ < 3) { if (boxed(p)) { nestedCards++; break; } p = p.parentElement; } }
  let tapSmall = 0;
  if (W < 600) for (const e of els) { if ((e.tagName === 'A' || e.tagName === 'BUTTON') && visible(e)) { const r = rect(e), s = st(e); const buttonish = parse(s.backgroundColor)?.a > 0.5 || s.borderTopWidth !== '0px' || e.closest('nav,header,footer'); if (buttonish && (r.height < 44 || r.width < 44)) tapSmall++; } }
  let minLeft = W; for (const e of te) { if (e.closest('header,nav,footer')) continue; const r = rect(e); if (r.width > 4 && r.left >= 0 && r.left < W && r.left < minLeft) minLeft = r.left; }
  const bodyText = document.body.innerText || '';
  const floor = { signature: document.querySelectorAll('[data-signature]').length,
    h1Bottom: Math.round(h1b), ctaVisible, wordsFirstView: words1, nestedCards, tapSmall, minLeft: Math.round(minLeft),
    overflowX: document.documentElement.scrollWidth > W + 1, imgNoAlt: [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).length,
    deadLinks: document.querySelectorAll('a[href="#"],a:not([href])').length, residue: /lorem ipsum|\[nama|\[isi |placeholder text|\bTODO\b/i.test(bodyText),
    fakeProof: (bodyText.match(/\bno\.?\s?1\b|#1\b|★|\b[45][.,]\d\s?\/\s?5\b|\b\d{1,3}[.,]?\d{3}\+/gi) || []).slice(0, 6), lang: document.documentElement.lang || '',
  };
  const nav = document.querySelector('nav,header');
  return {
    floor,
    viewport: { w: W, h: H }, docH,
    sections, sectionCount: sections.length,
    hero: { h1: h1 ? h1.textContent.trim().slice(0, 90) : '', h1Size: h1s ? px(h1s.fontSize) : 0, h1Align: h1s ? h1s.textAlign : '', h1Upper: h1s ? h1s.textTransform === 'uppercase' : false, image: firstViewImg },
    type: { head: headFam, body: bodyFam, families: topFam, sizes: Object.entries(sizeW).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => +k), centeredRatio: +(centered / Math.max(tw, 1)).toFixed(2), monoRatio: +(mono / Math.max(tw, 1)).toFixed(2), serifHeading, condensedHead },
    color: { bg: dominantBg, bgs: bgTop, accents: accTop, dark },
    shape: { radius: rad, shadows, gradients, purpleBlue, cardGroups, cardCount },
    imagery: { imgs, bgImgs, svgs, canvases },
    tics: { upperTracked, dotJoin, tinyLabels, emoji, purpleBlue, cardGroups, monoRatio: +(mono / Math.max(tw, 1)).toFixed(2) },
    motion, nav: nav ? { sticky: ['sticky', 'fixed'].includes(st(nav).position) } : null,
  };
}
export const FINGERPRINT_JS = '(' + fp.toString() + ')()';
