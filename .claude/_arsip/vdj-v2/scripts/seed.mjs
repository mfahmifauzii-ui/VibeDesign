#!/usr/bin/env node
// VDJ seed: assigns the visual world, macrostructure and dealt constraints for a build.
// The roll is what keeps different briefs from converging on the same page. Run it BEFORE any design code.
//   node seed.mjs --brief "barbershop Kemang" --mode persuade --platform web --industry "barber local"
//   options: --project <dir>  --seed <n>  --pin-world <id>  --pin-macro <id>  --reroll "<reason>"
//            --history <file> (default ~/.vdj/history.json)  --json
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { expandWords, findIndustries } from './lib/tags.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = join(HERE, '..', 'data');
const load = f => JSON.parse(readFileSync(join(DATA, f), 'utf8'));

const args = process.argv.slice(2); const o = { mode: 'persuade', platform: 'web', industry: '', project: process.cwd(), json: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i], n = () => args[++i];
  if (a === '--brief') o.brief = n(); else if (a === '--mode') o.mode = n(); else if (a === '--platform') o.platform = n();
  else if (a === '--industry') o.industry = n(); else if (a === '--project') o.project = resolve(n()); else if (a === '--seed') o.seed = parseInt(n(), 10);
  else if (a === '--pin-world') o.pinWorld = n(); else if (a === '--pin-macro') o.pinMacro = n(); else if (a === '--reroll') o.reroll = n();
  else if (a === '--history') o.history = resolve(n()); else if (a === '--json') o.json = true; else if (a === '--choose') n();
  else { console.error('Argumen tidak dikenal: ' + a); process.exit(2); }
}
const chooseIdx = args.indexOf('--choose');
if (chooseIdx >= 0) {
  // record which candidate won the direction test (assigned world or a challenger); floor-lint reads this
  const id = args[chooseIdx + 1]; const f = join(o.project, '.vdj', 'assignment.json');
  if (!existsSync(f)) { console.error('Belum ada penugasan di ' + o.project + '. Jalankan undian dulu.'); process.exit(2); }
  const a = JSON.parse(readFileSync(f, 'utf8')); const all = [a.world, ...a.challengers];
  const w = all.find(x => x.id === id);
  if (!w) { console.error(`--choose harus salah satu dari: ${all.map(x => x.id).join(', ')}`); process.exit(2); }
  a.chosen = id; a.chosenAt = new Date().toISOString(); writeFileSync(f, JSON.stringify(a, null, 1));
  console.log(`Dunia terpilih: ${id}${id === a.world.id ? ' (sesuai penugasan)' : ' (penantang menang; stempel CSS harus memakai dunia ini)'}`);
  process.exit(0);
}
if (!o.brief) { console.error('Butuh --brief "<ringkasan brief>"'); process.exit(2); }
if (!['persuade', 'experience', 'operate', 'read'].includes(o.mode)) { console.error('--mode: persuade | experience | operate | read'); process.exit(2); }
if (!['web', 'app'].includes(o.platform)) { console.error('--platform: web | app'); process.exit(2); }

const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hist = o.history || join(homedir(), '.vdj', 'history.json');
const history = existsSync(hist) ? JSON.parse(readFileSync(hist, 'utf8')) : [];
const adir = join(o.project, '.vdj'); const afile = join(adir, 'assignment.json');
let prev = existsSync(afile) ? JSON.parse(readFileSync(afile, 'utf8')) : null;
let rerolls = 0;
if (o.reroll != null) {
  if (!prev) { console.error('--reroll butuh assignment.json yang sudah ada di ' + adir); process.exit(2); }
  if (prev.rerolls >= 1) { console.error('Reroll sudah dipakai sekali untuk penugasan ini. Terima arah yang ada atau minta pengguna menyematkan arah (--pin-world).'); process.exit(3); }
  if (!o.reroll.trim()) { console.error('--reroll butuh alasan tertulis.'); process.exit(2); }
  rerolls = prev.rerolls + 1;
  o.seed = undefined;
}
const seed = Number.isInteger(o.seed) ? o.seed : randomInt(1, 2 ** 31 - 1);
const rnd = mulberry32(seed);
const pick = (arr, w) => { const tot = w.reduce((s, x) => s + x, 0); if (tot <= 0) return arr[Math.floor(rnd() * arr.length)]; let r = rnd() * tot; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; };

const W = load('worlds.json').worlds, M = load('macrostructures.json').structures;
const words = expandWords(o.brief + ' ' + o.industry);
// whole-token match; substring match only when both sides are 5+ letters ('ai' must never match 'repair')
const tagHit = tags => tags.filter(t => words.has(t) || (t.length >= 5 && [...words].some(w => w.length >= 5 && (t.includes(w) || w.includes(t))))).length;

const recentWorlds = new Set(history.slice(-6).map(h => h.world)), recentFam = history.slice(-2).map(h => h.family), recentMacro = new Set(history.slice(-4).map(h => h.macro));
if (prev && o.reroll != null) { recentWorlds.add(prev.world.id); recentMacro.add(prev.macro.id); }
const notes = [];

let wpool = W.filter(w => w.mode.includes(o.mode));
let assignedWorld;
if (o.pinWorld) { assignedWorld = W.find(w => w.id === o.pinWorld); if (!assignedWorld) { console.error('Dunia tidak ada: ' + o.pinWorld); process.exit(2); } if (!assignedWorld.mode.includes(o.mode)) notes.push(`PERINGATAN: dunia '${o.pinWorld}' tidak ditandai untuk mode ${o.mode}; ia hanya meminjamkan tipe, palet, kepadatan, satu gerakan.`); }
else {
  // 1) worlds that suit the industry and are not wrong for it; 2) prefer the ones not used recently;
  // 3) a suitable-but-recent world beats an unsuitable fresh one.
  const suitable = wpool.filter(w => tagHit(w.fits) > 0 && !tagHit(w.avoid));
  let cand;
  if (suitable.length) {
    const fresh = suitable.filter(w => !recentWorlds.has(w.id));
    if (fresh.length >= 2) cand = fresh; else { cand = suitable; notes.push('Dunia yang cocok hampir semuanya baru dipakai; salah satunya dipakai ulang (bobot keterbaruan berlaku).'); }
  } else {
    cand = wpool.filter(w => !recentWorlds.has(w.id) && !tagHit(w.avoid));
    notes.push('Tidak ada dunia yang ditandai cocok dengan industri ini; undian dibuka lebar (pertimbangkan menambah dunia ke katalog).');
    if (cand.length < 3) cand = wpool;
  }
  const wt = cand.map(w => { let x = 1; const hit = tagHit(w.fits); x *= (1 + Math.min(hit, 3) * 1.5) ** 2; if (tagHit(w.avoid)) x *= 0.12; if (recentFam.includes(w.family)) x *= 0.3; return x; });
  assignedWorld = pick(cand, wt);
}
const others = (o.mode === 'operate' ? W : wpool).filter(w => w.id !== assignedWorld.id && w.family !== assignedWorld.family && !recentWorlds.has(w.id));
const fitOthers = others.filter(w => tagHit(w.fits) > 0 && !tagHit(w.avoid));
const ch1Pool = fitOthers.length ? fitOthers : others;
const ch1 = pick(ch1Pool, ch1Pool.map(w => 1 + tagHit(w.fits)));
const farPool = others.filter(w => w.family !== ch1.family && tagHit(w.fits) === 0);
const ch2 = farPool.length ? pick(farPool, farPool.map(() => 1)) : pick(others.filter(w => w.id !== ch1.id), others.filter(w => w.id !== ch1.id).map(() => 1));

let mpool = M.filter(m => m.modes.includes(o.mode) && m.platform.includes(o.platform));
let assignedMacro;
if (o.pinMacro) { assignedMacro = M.find(m => m.id === o.pinMacro); if (!assignedMacro) { console.error('Macrostructure tidak ada: ' + o.pinMacro); process.exit(2); } }
else {
  let c = mpool.filter(m => !recentMacro.has(m.id)); if (c.length < 2) { c = mpool; notes.push('Filter keterbaruan macrostructure dilonggarkan.'); }
  assignedMacro = pick(c, c.map(m => 1 + 3 * Math.min(tagHit(m.fits || []), 4)));
}
const altMacroPool = mpool.filter(m => m.id !== assignedMacro.id); const altMacro = altMacroPool.length ? pick(altMacroPool, altMacroPool.map(() => 1)) : null;

// dealt constraints: composition decisions the model would otherwise default
const persuasive = o.mode === 'persuade' || o.mode === 'experience';
const heroForms = persuasive ? ['tipografi memimpin (tanpa gambar besar)', 'foto/objek nyata memimpin', 'produk bekerja (UI atau demo) memimpin', 'data/diagram memimpin', 'komposisi poster tipografi + gambar menyatu'] : ['shell produk nyata terlihat sejak layar pertama'];
const scaleRatios = [1.2, 1.25, 1.333, 1.5, 1.618]; const spacing = [4, 8];
const radius = pick([['tajam', '0-2px'], ['lembut', '6-8px'], ['bulat', '14-20px'], ['campuran terkendali', '0px untuk blok, pil untuk aksi']], [1, 1.4, 1, 0.8]);
const tiers = ['css', 'gsap-lenis', 'webgl'];
const tech = new Set(['tech', 'ai', 'developer', 'gaming', 'fintech', 'hardware', 'saas', 'science']);
const techy = [...words].some(w => tech.has(w));
// persuade/experience default to scroll-driven motion (GSAP + Lenis); CSS-only is the rare case; WebGL needs a technical subject
const tierWeights = o.mode === 'experience' ? (techy ? [0.4, 3.5, 3] : [0.5, 5, 1]) : (techy ? [0.8, 4, 2] : [1, 5, 0.3]);
const tier = o.mode === 'operate' ? 'css' : o.mode === 'read' ? 'css' : pick(tiers, tierWeights);
const dealt = {
  heroForm: pick(heroForms, heroForms.map(() => 1)),
  typeScaleRatio: pick(scaleRatios, scaleRatios.map(() => 1)),
  spacingBase: pick(spacing, [1, 2]),
  radius: { name: radius[0], value: radius[1] },
  motionTier: tier,
  motionRule: tier === 'css' ? 'CSS transition/keyframes + IntersectionObserver; satu momen khas' : tier === 'gsap-lenis' ? 'GSAP + Lenis (references Awwwards engine); satu adegan scroll + satu momen khas + kontinuitas antar-state' : 'OGL/WebGL untuk satu objek khas (hanya subjek teknis), dengan fallback statis dan reduced-motion',
};

const assignment = {
  version: 1, createdAt: new Date().toISOString(), brief: o.brief, mode: o.mode, platform: o.platform, industry: o.industry, seed, rerolls,
  rerollReason: o.reroll ?? null, pinned: !!(o.pinWorld || o.pinMacro),
  world: assignedWorld, challengers: [ch1, ch2], macro: assignedMacro, altMacro, dealt, notes,
};
mkdirSync(adir, { recursive: true });
writeFileSync(afile, JSON.stringify(assignment, null, 1));
mkdirSync(dirname(hist), { recursive: true });
const histEntry = { ts: assignment.createdAt, brief: o.brief.slice(0, 120), mode: o.mode, world: assignedWorld.id, family: assignedWorld.family, macro: assignedMacro.id, seed };
if (o.reroll != null) { const h = history.filter(x => !(x.seed === prev.seed && x.brief.startsWith(o.brief.slice(0, 120)))); history.length = 0; history.push(...h); }
history.push(histEntry); writeFileSync(hist, JSON.stringify(history.slice(-200), null, 1));

if (o.json) { console.log(JSON.stringify(assignment, null, 1)); process.exit(0); }
const p = assignedWorld.palette, ty = assignedWorld.type;
console.log(`VDJ seed=${seed} mode=${o.mode} platform=${o.platform}${rerolls ? ' REROLL#' + rerolls : ''}${assignment.pinned ? ' PIN' : ''}`);
console.log(`DUNIA ${assignedWorld.id} (${assignedWorld.name}; ${assignedWorld.family}): ${assignedWorld.source}`);
console.log(`  palet ground ${p.ground} ink ${p.ink} aksen ${p.accent} ${p.accent2} | tipe ${ty.display} + ${ty.body}${ty.mono ? ' + ' + ty.mono : ''} (${ty.voice}) | ${assignedWorld.density}`);
console.log(`  khas: ${assignedWorld.signature} | gerak: ${assignedWorld.motion} | dilarang: ${assignedWorld.ban}`);
console.log(`PENANTANG ${[ch1, ch2].map(c => c.id + ' (' + c.signature + ')').join(' ; ')}`);
console.log(`MACRO ${assignedMacro.id}: ${assignedMacro.shape.join(' > ')} | khas: ${assignedMacro.signature_layout} | RUT: ${assignedMacro.rut}${altMacro ? ' | alt: ' + altMacro.id : ''}`);
console.log(`TENTUKAN hero=${dealt.heroForm} | skala=${dealt.typeScaleRatio} | spasi=${dealt.spacingBase}px | radius=${dealt.radius.name} ${dealt.radius.value} | gerak=${dealt.motionTier}`);
if (notes.length) console.log('CATATAN ' + notes.join(' '));
const ind = findIndustries(o.brief + ' ' + o.industry, 1)[0];
if (ind) console.log(`INDUSTRI ${ind.k}${ind.sig ? ': isi wajib ' + ind.sig : ''}${ind.anti ? ' | hindari: ' + ind.anti : ''} (contoh brand di indeks belum diverifikasi)`);
console.log(`Stempel CSS: /* VDJ world:${assignedWorld.id} macro:${assignedMacro.id} seed:${seed} */`);
