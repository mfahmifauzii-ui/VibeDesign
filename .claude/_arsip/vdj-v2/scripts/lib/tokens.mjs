// World + dealt constraints -> design tokens (CSS variables and a JSON form reused later for Design IR / Midas).
// Colours are named by role. Text-capable colours are nudged until they reach WCAG 4.5:1 on the ground.
// Density and the world's type voice change spacing and display weight, so worlds differ in structure, not only paint.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const lum = c => { const [r, g, b] = c.map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// push `fg` toward black or white (whichever helps) until it reaches `min` contrast on `bg`
function ensureContrast(fg, bg, min = 4.5) {
  if (cr(fg, bg) >= min) return fg;
  const target = lum(bg) > 0.4 ? [0, 0, 0] : [255, 255, 255];
  for (let t = 0.05; t <= 1; t += 0.05) { const c = mix(fg, target, t); if (cr(c, bg) >= min) return c; }
  return target;
}
const onColor = bg => (cr([255, 255, 255], bg) >= cr([0, 0, 0], bg) ? [255, 255, 255] : [10, 10, 10]);

// ---- Google Fonts: which weights exist (metadata cached for 7 days; offline falls back to safe sets)
const CACHE = join(tmpdir(), 'vdj-gfonts-meta.json');
async function fontMeta() {
  try { if (existsSync(CACHE) && Date.now() - JSON.parse(readFileSync(CACHE, 'utf8')).at < 7 * 864e5) return JSON.parse(readFileSync(CACHE, 'utf8')).map; } catch {}
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const txt = await (await fetch('https://fonts.google.com/metadata/fonts', { signal: ctl.signal })).text(); clearTimeout(t);
    const list = JSON.parse(txt.replace(/^\)\]\}'\s*/, '')).familyMetadataList;
    const map = {}; for (const f of list) map[f.family.toLowerCase()] = [...new Set(Object.keys(f.fonts).filter(k => /^\d+$/.test(k)).map(Number))].sort((a, b) => a - b);
    writeFileSync(CACHE, JSON.stringify({ at: Date.now(), map })); return map;
  } catch { return null; }
}
const nearest = (avail, want) => avail.reduce((b, w) => (Math.abs(w - want) < Math.abs(b - want) ? w : b), avail[0]);
export function gfont(name, weights) {
  const fam = name.trim().replace(/ /g, '+');
  const ws = [...new Set(weights || [])].sort((a, b) => a - b); // css2 wants ascending, unique weights
  return `https://fonts.googleapis.com/css2?family=${fam}${ws.length && !(ws.length === 1 && ws[0] === 400) ? ':wght@' + ws.join(';') : ''}&display=swap`;
}
const pickWeights = (meta, name, want, safe) => {
  const avail = meta?.[name.toLowerCase()];
  if (!avail || !avail.length) return safe;           // unknown font or offline: safest request
  const chosen = want.filter(w => avail.includes(w)); return chosen.length ? chosen : [nearest(avail, want[0])];
};

const DENSITY = { airy: 1.25, balanced: 1, dense: 0.8 };

export async function makeTokens(a) {
  const w = [a.world, ...a.challengers].find(x => x.id === (a.chosen || a.world.id)) || a.world;
  const d = a.dealt, p = w.palette, ground = hex(p.ground), ink = hex(p.ink), accent = hex(p.accent), accent2 = hex(p.accent2);
  const dark = lum(ground) < 0.2;
  const surface = mix(ground, dark ? [255, 255, 255] : [0, 0, 0], dark ? 0.06 : 0.04);
  const surface2 = mix(ground, dark ? [255, 255, 255] : [0, 0, 0], dark ? 0.12 : 0.08);
  const line = mix(ground, ink, 0.18);
  const inkSoft = ensureContrast(mix(ground, ink, 0.72), ground, 4.5);
  const accentInk = ensureContrast(accent, ground, 4.5);
  // semantic state colours are independent of the world's accents (a delete button is never the brand teal)
  const danger = ensureContrast(dark ? [249, 112, 102] : [180, 35, 24], ground, 4.5), success = ensureContrast(dark ? [71, 205, 137] : [6, 118, 71], ground, 4.5);
  const colors = {
    ground: toHex(ground), surface: toHex(surface), 'surface-2': toHex(surface2), line: toHex(line),
    ink: toHex(ink), 'ink-soft': toHex(inkSoft), accent: toHex(accent), 'accent-ink': toHex(accentInk), 'on-accent': toHex(onColor(accent)),
    'accent-2': toHex(accent2), 'accent-2-ink': toHex(ensureContrast(accent2, ground, 4.5)), 'on-accent-2': toHex(onColor(accent2)),
    danger: toHex(danger), 'on-danger': toHex(onColor(danger)), success: toHex(success), 'on-success': toHex(onColor(success)),
  };
  const r = d.typeScaleRatio, fluid = a.mode === 'persuade' || a.mode === 'experience';
  const px = n => +n.toFixed(2);
  // a steep ratio (1.618) would give 280px headings: cap each step at a size a page can hold
  const CAP = { 2: 40, 3: 52, 4: 68, 5: 88, 6: 112, 7: 152 };
  const steps = {}; for (let i = -1; i <= 7; i++) steps[i] = i <= 0 ? 16 * r ** (i * 0.5) : Math.min(16 * r ** i, CAP[i] ?? 1e9);
  // fluid between 360px and 1440px viewports: clamp(min, intercept + slope*vw, max)
  const step = i => {
    const max = steps[i], min = i <= 1 ? max : Math.max(16, max * 0.62);
    if (!fluid || i <= 1 || max - min < 1) return `${px(max / 16)}rem`;
    const slope = (max - min) / (1440 - 360) * 100, intercept = min - slope * 3.6;
    return `clamp(${px(min / 16)}rem, ${px(intercept / 16)}rem + ${px(slope)}vw, ${px(max / 16)}rem)`;
  };
  const radius = d.radius.name === 'tajam' ? [0, 2, 2] : d.radius.name === 'lembut' ? [4, 6, 8] : d.radius.name === 'bulat' ? [10, 16, 20] : [0, 0, 999];
  const dens = DENSITY[w.density] ?? 1, b = d.spacingBase;
  const fonts = { display: w.type.display, body: w.type.body, mono: w.type.mono || null };
  const meta = await fontMeta();
  const heavy = /tebal|berat|tegas|gemuk|bold|fat|ekstrem|lebar/i.test(w.type.voice), thin = /tipis|halus|ringan|tinggi/i.test(w.type.voice);
  const wantDisplay = heavy ? 700 : thin ? 400 : 500;
  const dispW = pickWeights(meta, fonts.display, [wantDisplay, 400], [400]);
  const bodyW = pickWeights(meta, fonts.body, [400, 500, 600, 700], [400, 700]);
  const monoW = fonts.mono ? pickWeights(meta, fonts.mono, [400, 500], [400]) : null;
  const ff = (n, generic = 'sans-serif') => `"${n}", system-ui, ${generic}`;
  const stamp = `/* VDJ world:${w.id} macro:${a.macro.id} seed:${a.seed} */`;
  const lines = [stamp, ':root{'];
  for (const [k, v] of Object.entries(colors)) lines.push(`  --color-${k}:${v};`);
  lines.push(`  --font-display:${ff(fonts.display)};`, `  --font-body:${ff(fonts.body)};`);
  if (fonts.mono) lines.push(`  --font-mono:"${fonts.mono}", ui-monospace, monospace;`);
  lines.push(`  --weight-display:${nearest(dispW, wantDisplay)};`, '  --weight-body:400;', '  --weight-strong:600;');
  for (let i = -1; i <= 7; i++) lines.push(`  --step-${i < 0 ? 'm1' : i}:${step(i)};`);
  const sp = [1, 2, 3, 4, 6, 8, 12, 16];
  for (let i = 1; i <= 8; i++) lines.push(`  --space-${i}:${Math.round(b * sp[i - 1] * (i >= 5 ? dens : 1))}px;`);
  lines.push(`  --radius-s:${radius[0]}px;`, `  --radius-m:${radius[1]}px;`, `  --radius-l:${radius[2]}px;`, `  --container:${a.mode === 'operate' ? '1440px' : w.density === 'dense' ? '1320px' : '1200px'};`, '  --gutter:clamp(16px, 4vw, 48px);', `  --ease-out:cubic-bezier(.22,1,.36,1);`, '  --dur-1:160ms; --dur-2:320ms; --dur-3:640ms;', '}');
  const css = lines.join('\n') + '\n';
  const fontLinks = [{ family: fonts.display, url: gfont(fonts.display, dispW) }, { family: fonts.body, url: gfont(fonts.body, bodyW) }, ...(fonts.mono ? [{ family: fonts.mono, url: gfont(fonts.mono, monoW) }] : [])];
  return { css, colors, fonts, fontLinks, json: { world: w.id, macro: a.macro.id, seed: a.seed, colors, fonts, weights: { display: dispW, body: bodyW, mono: monoW }, density: w.density, typeScaleRatio: r, spacingBase: b, radius: { s: radius[0], m: radius[1], l: radius[2] }, motionTier: d.motionTier }, dark, stamp, world: w };
}
