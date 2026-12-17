// Checks measured in a rendered page (fingerprints at 1280 / 390 / 1920). Shared by floor-lint (a build)
// and observe (human reference sites, to measure how often each check fires on pages people made).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
// Thresholds. data/calibration.json (written by `observe.mjs --calibrate`) overrides these defaults.
export const DEFAULTS = {
  eyebrowFail: 2, dotFail: 2, nestedCardsWarn: 7, wordsWarn: 184, monoWarn: 0.06, tapSmallWarn: 0,
};
export function thresholds() {
  const f = join(HERE, '..', '..', 'data', 'calibration.json');
  if (!existsSync(f)) return { ...DEFAULTS, source: 'default' };
  try { return { ...DEFAULTS, ...JSON.parse(readFileSync(f, 'utf8')).thresholds, source: 'calibration.json' }; } catch { return { ...DEFAULTS, source: 'default' }; }
}

const hex2 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// r = result of renderPage with widths 1280, 390, 1920. Returns [{level, code, msg, ev}]
export function renderFindings(r, { assignment = null, isUrl = false, T = thresholds() } = {}) {
  const out = []; const add = (level, code, msg, ev = '') => out.push({ level, code, msg, ev });
  const d = r.widths[1280].fp, m = r.widths[390]?.fp, wide = r.widths[1920]?.fp;
  const operate = assignment?.mode === 'operate' || assignment?.platform === 'app'; // app shells: full-width, no hero imagery
  const errs = r.widths[1280].errors || [];
  if (errs.length) add('FAIL', 'R16-console', `${errs.length} error di konsol browser (skrip atau sumber gagal dimuat).`, errs.slice(0, 2).join(' | '));
  if (assignment) {
    // the dealt world's signature move must exist in the page and be marked
    if (!d.floor.signature) add('FAIL', 'R18-signature', 'Tidak ada elemen [data-signature]: gerakan khas dunia terpilih belum dibangun atau belum ditandai.', assignment.world.signature);
    // the dealt motion tier must actually have run (not silently fallen back to CSS)
    const tier = assignment.dealt?.motionTier;
    if (tier && tier !== 'css' && !operate) {
      const m = d.motion;
      if (m.ready !== 'gsap-lenis' && m.ready !== 'reduced') add('FAIL', 'R19-motion-tier', `Tier gerak '${tier}' tidak aktif (html[data-motion-ready]='${m.ready}'). Skrip gagal dimuat atau tidak terpasang; halaman jatuh ke CSS saja.`);
      else if (tier === 'webgl' && !m.glState && !m.bigCanvas) add('FAIL', 'R19-motion-tier', "Tier 'webgl' tanpa canvas WebGL yang aktif (data-gl-state kosong).");
    }
  }
  if (d.tics.upperTracked >= T.eyebrowFail) add('FAIL', 'R1-eyebrow', `${d.tics.upperTracked} label huruf kapital berjarak (eyebrow). Label memakai huruf biasa.`);
  else if (d.tics.upperTracked > 0) add('WARN', 'R1-eyebrow', `${d.tics.upperTracked} label huruf kapital berjarak (eyebrow).`);
  if (d.tics.dotJoin >= T.dotFail) add('FAIL', 'R2-dot-meta', `${d.tics.dotJoin} string meta disambung titik-tengah (A · B · C).`);
  else if (d.tics.dotJoin > 0) add('WARN', 'R2-dot-meta', `${d.tics.dotJoin} string meta disambung titik-tengah.`);
  if (d.tics.emoji > 0) add('FAIL', 'R3-emoji', `${d.tics.emoji} emoji di konten (jangan dipakai sebagai ikon).`);
  if (d.shape.purpleBlue > 0) add('WARN', 'R4-gradient', 'Gradien ungu-ke-biru terdeteksi (ada di 13% situs manusia terkalibrasi; pastikan ini keputusan, bukan default).');
  if (d.floor.nestedCards >= T.nestedCardsWarn) add('WARN', 'R5-card-in-card', `${d.floor.nestedCards} kartu di dalam kartu.`);
  if (assignment?.platform !== 'app' && !(d.floor.h1Bottom > 0 && d.floor.h1Bottom <= d.viewport.h && d.floor.ctaVisible)) add('WARN', 'R6-hero-fold', 'Judul dan satu aksi utama sebaiknya terlihat tanpa scroll di 1280x800 (pengukuran ini meleset di ~50% situs manusia, jadi hanya peringatan).', `h1 bawah=${d.floor.h1Bottom}px, aksi terlihat=${d.floor.ctaVisible}`);
  if (d.floor.wordsFirstView > T.wordsWarn) add('WARN', 'R7-words', `${d.floor.wordsFirstView} kata di layar pertama (target ~80).`);
  if (m?.floor.overflowX) add('FAIL', 'R8-mobile-overflow', 'Halaman bergeser horizontal di 390px.');
  if (m && m.floor.tapSmall > T.tapSmallWarn) add('WARN', 'R8-tap-target', `${m.floor.tapSmall} target sentuh < 44px di 390px.`);
  if (isUrl && !d.floor.lang) add('WARN', 'F7-lang', 'Elemen <html> tanpa atribut lang (diukur di DOM hasil render).');
  if (d.floor.imgNoAlt > 0) add('FAIL', 'R10-alt', `${d.floor.imgNoAlt} gambar tanpa atribut alt.`);
  if (d.floor.residue) add('FAIL', 'R10-residue', 'Teks sisa (lorem ipsum / [nama] / TODO) ditemukan.');
  if (d.floor.deadLinks > 0) add('WARN', 'R10-dead-link', `${d.floor.deadLinks} tautan mati (href="#" atau tanpa href).`);
  if (d.hero.h1Align === 'center' && d.shape.cardGroups >= 1) add('WARN', 'R11-rut', 'Kepala tengah di atas kelompok kartu (rut kategori).');
  if (d.tics.monoRatio > T.monoWarn) add('WARN', 'R12-mono', `${Math.round(d.tics.monoRatio * 100)}% teks memakai font mono (kebiasaan model).`);
  if (d.type.condensedHead && d.hero.h1Upper) add('WARN', 'R12-condensed-caps', 'Judul kondensed huruf kapital (kebiasaan model).', d.type.head);
  const [R, G, B] = hex2(d.color.bg); const mx = Math.max(R, G, B), mn = Math.min(R, G, B), light = (mx + mn) / 510, warm = R >= G && G >= B && (R - B) > 10;
  if (d.type.serifHeading && light > 0.85 && warm && (mx - mn) / 255 > 0.04) add('WARN', 'R13-cream-serif', 'Latar krem + judul serif (kombinasi default model).', `${d.color.bg} + ${d.type.head}`);
  if (!operate && !d.hero.image) add('WARN', 'R17-hero-visual', 'Layar pertama tanpa gambar/video/canvas besar (88% situs manusia terkalibrasi membukanya dengan visual).');
  if (!operate && d.imagery.imgs + d.imagery.bgImgs + d.imagery.canvases === 0) add('WARN', 'R14-no-imagery', 'Tidak ada gambar/video/canvas nyata sama sekali.');
  if (assignment) {
    const w = [assignment.world, ...assignment.challengers].find(x => x.id === (assignment.chosen || assignment.world.id)) || assignment.world;
    const diff = Math.hypot(...hex2(w.palette.ground).map((v, i) => v - hex2(d.color.bg)[i]));
    const fams = [w.type.display, w.type.body, w.type.mono].filter(Boolean).map(f => f.toLowerCase());
    if (diff > 90 && !d.type.families.some(f => fams.includes(f))) add('WARN', 'R15-world', 'Halaman tidak memakai palet maupun font dari dunia yang ditugaskan. Jika sengaja, catat alasannya di DESIGN.md.', `bg ${d.color.bg} vs ground ${w.palette.ground}; font ${d.type.families.join(',')}`);
  }
  return out;
}
