#!/usr/bin/env node
// vdj-ui assets: AI images for mockups via Cloudflare Workers AI (flux-1-schnell). Mockups may use AI photos.
//   node assets.mjs gen "<English prompt>" --out img/hero.jpg [--final | --steps 1-8] [--raw] [--project <dir>]
// Credentials: CLOUDFLARE_ACCOUNTS (JSON list of {label, accountId, token}) or CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN,
// read from the environment or the nearest .env (project folder, then the folders above this skill). Tokens are never printed.
//   node assets.mjs batch [--steps N] [--project <dir>] "img/a.jpg=<prompt>" "img/b.jpg=<prompt>"   (semua gambar dibuat bersamaan)
// DRAFT = 1 step (fast, free tier friendly); --final = 4 steps, only after the user approves the draft.
// The model outputs a square image (~1024px): place it in a figure.slot (object-fit: cover crops it to the slot).
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const cmd = args[0];
if (cmd === 'batch') {
  const opsi = [], item = [];
  for (let i = 1; i < args.length; i++) { const a = args[i]; if (a === '--steps' || a === '--project') opsi.push(a, args[++i]); else if (a.startsWith('--')) opsi.push(a); else item.push(a); }
  if (!item.length || item.some((x) => x.indexOf('=') < 1)) { console.error('Pemakaian: node assets.mjs batch [--steps N] [--project dir] "img/a.jpg=<prompt>" ...'); process.exit(2); }
  const kode = await Promise.all(item.map((x) => new Promise((res) => { const i = x.indexOf('='); spawn(process.execPath, [fileURLToPath(import.meta.url), 'gen', x.slice(i + 1), '--out', x.slice(0, i), ...opsi], { stdio: 'inherit' }).on('close', res); })));
  process.exit(kode.some((c) => c !== 0) ? 2 : 0);
}
const o = { out: null, steps: null, final: false, raw: false, project: process.cwd() };
const prompt = args[1] && !args[1].startsWith('--') ? args[1] : null;
for (let i = 2; i < args.length; i++) {
  const a = args[i], n = () => args[++i];
  if (a === '--out') o.out = n(); else if (a === '--steps') o.steps = parseInt(n(), 10); else if (a === '--final') o.final = true;
  else if (a === '--raw') o.raw = true; else if (a === '--project') o.project = resolve(n());
  else { console.error('Argumen tidak dikenal: ' + a); process.exit(2); }
}
if (cmd !== 'gen' || !prompt || !o.out) { console.error('Pemakaian: node assets.mjs gen "<prompt bahasa Inggris>" --out img/hero.jpg [--final|--steps N] [--raw] [--project dir]'); process.exit(2); }

function envVar(k) {
  if (process.env[k]) return process.env[k];
  const dirs = []; for (const start of [o.project, HERE]) { let d = start; for (let i = 0; i < 8; i++) { dirs.push(d); const p = dirname(d); if (p === d) break; d = p; } }
  for (const d of dirs) {
    const f = join(d, '.env'); if (!existsSync(f)) continue;
    for (const ln of readFileSync(f, 'utf8').split(/\r?\n/)) if (ln.startsWith(k + '=')) return ln.slice(k.length + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return '';
}
function accounts() {
  try { const l = JSON.parse(envVar('CLOUDFLARE_ACCOUNTS') || '[]').filter(x => x.accountId && x.token); if (l.length) return l; } catch {}
  const id = envVar('CLOUDFLARE_ACCOUNT_ID'), tok = envVar('CLOUDFLARE_API_TOKEN');
  return id && tok ? [{ label: 'Akun 1', accountId: id, token: tok }] : [];
}
const quotaHit = (code, body) => code === 429 || body.replace(/\s/g, '').includes('"code":4006') || /neurons/i.test(body);

// style bible: .vdj/style.txt (cahaya, lensa, palet, grain) ditempel di setiap prompt supaya semua gambar satu keluarga.
// Tanpa style.txt dipakai sufiks netral. --raw mematikan keduanya.
let styled = prompt;
if (!o.raw) {
  const sf = join(o.project, '.vdj', 'style.txt');
  const bible = existsSync(sf) ? readFileSync(sf, 'utf8').replace(/\s+/g, ' ').trim() : '';
  styled = `${prompt}. ${bible || 'Documentary photograph, candid, natural light, shallow depth of field, film grain'}. No text, no letters, no signs, no logos, no watermark`;
}
const accs = accounts();
if (!accs.length) { console.error('BLOCKED: tidak ada akun Cloudflare. Isi CLOUDFLARE_ACCOUNTS (atau CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN) di .env VibeDesign.'); process.exit(2); }
// Token "proxy" = lingkungan cloud: proxy HTTPS mengganti placeholder dengan kredensial Cloudflare. fetch Node tidak memakai proxy kecuali NODE_USE_ENV_PROXY=1, jadi jalankan ulang sekali dengan itu.
if (accs.some((a) => a.token === 'proxy') && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' } }); process.exit(r.status ?? 2);
}
const steps = o.final ? 4 : Math.max(1, Math.min(o.steps ?? (parseInt(envVar('CLOUDFLARE_IMAGE_STEPS'), 10) || 1), 8));
const model = '@cf/black-forest-labs/flux-1-schnell';
const failover = envVar('CLOUDFLARE_FAILOVER') !== '0';

let img = null, used = '';
for (const [n, ac] of accs.entries()) {
  const label = ac.label || `Akun ${n + 1}`;
  try {
    const call = (noAuth) => fetch(`https://api.cloudflare.com/client/v4/accounts/${ac.accountId}/ai/run/${model}`, {
      method: 'POST', headers: { Authorization: `Bearer ${noAuth || ac.token === 'proxy' ? 'proxy-injected' : ac.token}`, 'Content-Type': 'application/json', 'User-Agent': 'vdj-assets/2' },
      body: JSON.stringify({ prompt: styled, steps }), signal: AbortSignal.timeout(90000),
    });
    let res = await call(false);
    const txt = await res.text();
    if (!res.ok) {
      if (failover && n + 1 < accs.length && quotaHit(res.status, txt)) { console.error(`${label}: jatah habis (HTTP ${res.status}), pindah ke akun berikutnya`); continue; }
      console.error(`GAGAL ${label} HTTP ${res.status}: ${txt.slice(0, 300).replace(ac.token, '***')}`); process.exit(2);
    }
    img = Buffer.from(JSON.parse(txt).result.image, 'base64'); used = label; break;
  } catch (e) { console.error(`GAGAL ${label}: ${String(e.message).slice(0, 200)}`); process.exit(2); }
}
if (!img) { console.error('GAGAL: semua akun gagal'); process.exit(2); }

const out = resolve(o.project, o.out); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, img);
const cr = join(dirname(out), 'CREDITS.md'); if (!existsSync(cr)) writeFileSync(cr, '# Kredit gambar (mockup)\n\n');
appendFileSync(cr, `- \`${out.split(/[\\/]/).pop()}\`: gambar AI ${o.final ? 'final' : 'DRAFT'} ${steps} step (${model}, Cloudflare Workers AI), prompt: ${prompt}\n`);
console.log(`OK ${out} (${Math.round(img.length / 1024)}KB) ${o.final ? 'FINAL' : 'DRAFT'} ${steps} step, akun ${used}`);
