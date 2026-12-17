// Server lokal VibeDesign: satu endpoint POST /api/actions {action, args}. Tanpa dependensi.
import fs from "node:fs";
import os from "node:os";
import zlib from "node:zlib";
import http from "node:http";
import path from "node:path";
import { spawn, execFile } from "node:child_process";
import { MOTORS, isVdjSkill, vdjRequired, vdjAllowed, vdjGrillPatch, vdjSystemPrompt, vdjFileProblems, runVdjLint, vdjTarget, parseCriticReply, criticProblems, criticPrompt, collectCriticEvidence, criticCard } from "./vdj.mjs";

// VIBE_WORKSPACE hanya untuk tes: tes tidak boleh menyentuh workspace/ milik pengguna.
export const WORKSPACE = path.resolve(process.env.VIBE_WORKSPACE || path.join(process.cwd(), "workspace"));
const STORE = path.join(WORKSPACE, ".harness", "records.json"); // data global (tema, learning, pengaturan)
const MAX_READ = 1024 * 1024;
const MAX_WRITE = 5 * 1024 * 1024;

fs.mkdirSync(path.dirname(STORE), { recursive: true });

// ---------- Project: workspace/<id>/ berisi hasil generate + .harness/ (pesan chat, sesi brain, project.json) ----------
const ID_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;
const PROJECT_COLLECTIONS = new Set(["designharness-messages", "designharness-approvals"]); // koleksi yang disimpan per project
const hdir = (d) => path.join(d, ".harness");
function projDir(id) {
  if (!ID_RE.test(String(id))) throw new Error("Project tidak valid");
  const d = path.join(WORKSPACE, id);
  if (!fs.existsSync(path.join(hdir(d), "project.json"))) throw new Error("Project tidak ditemukan");
  return d;
}
const slugify = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36);
function writeProjectMeta(d, meta) { fs.mkdirSync(hdir(d), { recursive: true }); fs.writeFileSync(path.join(hdir(d), "project.json"), JSON.stringify(meta)); }
const readProjectMeta = (d) => { try { return JSON.parse(fs.readFileSync(path.join(hdir(d), "project.json"), "utf8")); } catch { return null; } };

// shotcheck.py/tastecheck.py butuh Chrome: pakai yang sudah terpasang (tanpa unduh Chromium Playwright).
if (!process.env.DK_CHROME) {
  process.env.DK_CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p)) || "";
}

// Semua path dari klien dikunci ke folder project.
function safe(dir, rel = "") {
  const abs = path.resolve(dir, String(rel));
  if (abs !== dir && !abs.startsWith(dir + path.sep)) throw new Error("Path di luar project");
  if (abs.split(path.sep).includes(".harness")) throw new Error("Path dilarang");
  return abs;
}

// Koleksi project disimpan di project-nya; sisanya di store global.
const storeFile = (collection, project) => PROJECT_COLLECTIONS.has(collection) ? path.join(hdir(projDir(project)), "records.json") : STORE;
function loadStore(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return {}; }
}
function saveStore(file, db) {
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, file);
}

function tree(abs, depth = 0) {
  return fs.readdirSync(abs, { withFileTypes: true })
    .filter((e) => !e.name.startsWith("."))
    .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name))
    .map((e) => e.isDirectory()
      ? { name: e.name, type: "dir", children: depth < 4 ? tree(path.join(abs, e.name), depth + 1) : [] }
      : { name: e.name, type: "file", size: fs.statSync(path.join(abs, e.name)).size });
}

// ---------- Skills: dipindai dari .claude/skills; kode skill tidak pernah dieksekusi ----------
export const SKILLS_DIR = path.resolve(process.cwd(), ".claude", "skills");
const META = path.join(WORKSPACE, ".harness", "skills-meta.json");
// ---------- Pratinjau aplikasi: <project>/app/ (mis. Vite + React) dibangun ke app/dist, lalu disajikan di /preview/<project>/ ----------
const APP_SUB = "app";
const appRoot = (dir) => path.join(dir, APP_SUB);
const appOutDir = (dir) => path.join(appRoot(dir), "dist");
const previewKind = (dir) => (fs.existsSync(path.join(appRoot(dir), "package.json")) ? "app" : fs.existsSync(path.join(dir, "landing.html")) ? "html" : "none");
const SRC_SKIP = new Set(["node_modules", "dist", ".git", ".harness"]);
function newestMtime(root) {
  let m = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (SRC_SKIP.has(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else m = Math.max(m, fs.statSync(p).mtimeMs);
    }
  })(root);
  return m;
}
function runCmd(cmd, args, cwd, timeoutMs) {
  return new Promise((resolve) => {
    // Di Windows npm adalah npm.cmd: lewat cmd.exe /c. Argumen selalu tetap (bukan input pengguna).
    const win = process.platform === "win32";
    execFile(win ? "cmd.exe" : cmd, win ? ["/d", "/s", "/c", cmd, ...args] : args, { cwd, timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024, windowsHide: true, env: cleanEnv() },
      (e, out, err) => resolve(e ? { ok: false, error: String(err || out || e.message).trim().split("\n").slice(-15).join("\n") } : { ok: true }));
  });
}
// Pastikan app/dist ada dan tidak lebih tua dari sumbernya. Satu build per proyek dalam satu waktu.
const buildJobs = new Map();
function ensureAppBuild(dir) {
  const root = appRoot(dir), idx = path.join(appOutDir(dir), "index.html");
  if (!fs.existsSync(path.join(root, "package.json"))) return Promise.resolve({ ok: false, error: "app/package.json tidak ada" });
  if (fs.existsSync(idx) && fs.statSync(idx).mtimeMs >= newestMtime(root)) return Promise.resolve({ ok: true });
  if (buildJobs.has(root)) return buildJobs.get(root);
  const job = (async () => {
    if (!fs.existsSync(path.join(root, "node_modules"))) {
      const r = await runCmd("npm", ["install", "--no-audit", "--no-fund"], root, 300000);
      if (!r.ok) return r;
    }
    return runCmd("npm", ["run", "build", "--", "--base", "./"], root, 180000);
  })().finally(() => buildJobs.delete(root));
  buildJobs.set(root, job);
  return job;
}
const PREVIEW_MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json", map: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", txt: "text/plain; charset=utf-8" };
// Menyajikan app/dist. Sandbox iframe memakai origin opak, jadi modul ES perlu CORS "*"; isinya hanya file statis hasil build.
const SITE_EXT = /\.(?:html|css|js|mjs|json|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|txt)$/i;
export function previewHandler(req, res) {
  const send = (code, msg) => { res.statusCode = code; res.setHeader("content-type", "text/plain; charset=utf-8"); res.end(msg); };
  if (req.method !== "GET" && req.method !== "HEAD") return send(405, "Method tidak didukung");
  const [project, ...rest] = new URL(req.url, "http://localhost").pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (rest[0] && /^_v[0-9a-z]{1,12}$/.test(rest[0])) rest.shift(); // segmen versi build; angka panjang/query ?v= diblokir filter browser
  let file;
  try {
    const site = rest[0] === "site"; if (site) rest.shift(); // situs vdj: sajikan folder project (tanpa folder titik, hanya ekstensi statis)
    if (site && (rest.some((x) => x.startsWith(".")) || !SITE_EXT.test(rest.join("/")))) throw new Error("ditolak");
    const outDir = site ? projDir(project) : appOutDir(projDir(project));
    file = safe(outDir, rest.join("/") || "index.html");
    if (!fs.statSync(file).isFile()) throw new Error("bukan file");
  } catch { return send(404, "Pratinjau tidak ditemukan"); }
  res.statusCode = 200;
  res.setHeader("content-type", PREVIEW_MIME[path.extname(file).slice(1).toLowerCase()] || "application/octet-stream");
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("cache-control", "no-store");
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).pipe(res);
}

// Pratinjau aplikasi dilayani dari origin lain (port terpisah). Kode aplikasi yang dibuat brain tidak satu origin dengan
// UI, jadi tidak bisa memanggil /api/actions (origin ditolak). Iframe sandbox juga diblokir browser di origin yang sama.
const PREFERRED_PREVIEW_PORT = 5174;
let previewSrv = null, previewPort = 0; // previewPort = 0 selama server belum mendengarkan
export function startPreviewServer() {
  if (previewSrv) return;
  const srv = http.createServer(previewHandler);
  const ready = () => { previewSrv = srv; previewPort = srv.address().port; };
  srv.once("error", () => { // port utama dipakai proses lain: pakai port acak, URL pratinjau mengikuti port aktual
    srv.removeAllListeners("error");
    srv.once("error", (e) => console.warn(`[vibedesign] pratinjau aplikasi tidak bisa dijalankan: ${e.message}`));
    srv.listen(0, "127.0.0.1", ready);
  });
  srv.listen(PREFERRED_PREVIEW_PORT, "127.0.0.1", ready);
}

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const GH_RE = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/;
const MAX_FILES = 3000;
const MAX_BYTES = 30 * 1024 * 1024;

const loadMeta = () => { try { return JSON.parse(fs.readFileSync(META, "utf8")); } catch { return {}; } };
const saveMeta = (m) => fs.writeFileSync(META, JSON.stringify(m, null, 2));

function frontmatter(file) {
  const txt = fs.readFileSync(file, "utf8").replace(/^﻿/, "");
  const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out = {};
  if (m) {
    const lines = m[1].split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const k = lines[i].match(/^([\w-]+):\s*(.*)$/);
      if (!k) continue;
      let v = k[2];
      if (/^[>|][+-]?$/.test(v)) { // blok YAML (>, |): gabung baris yang menjorok
        const parts = [];
        while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) parts.push(lines[++i].trim());
        v = parts.join(" ");
      }
      out[k[1]] = v.replace(/^["']|["']$/g, "");
    }
  }
  return out;
}

// Hitung baris data CSV (kutip multi-baris diperhitungkan); header tidak dihitung.
function csvRows(file) {
  const t = fs.readFileSync(file, "utf8");
  let quoted = false, n = 0, has = false;
  for (const c of t) {
    if (c === '"') quoted = !quoted;
    else if (c === "\n" && !quoted) { if (has) n++; has = false; }
    else if (c !== "\r") has = true;
  }
  if (has) n++;
  return Math.max(0, n - 1);
}

function skillInfo(id, meta) {
  const dir = path.join(SKILLS_DIR, id);
  const fm = frontmatter(path.join(dir, "SKILL.md"));
  const dataDir = path.join(dir, "data");
  const stats = fs.existsSync(dataDir)
    ? fs.readdirSync(dataDir).filter((f) => f.endsWith(".csv")).sort().map((f) => ({ file: f.replace(/\.csv$/, ""), rows: csvRows(path.join(dataDir, f)) }))
    : [];
  const m = meta[id] || {};
  const version = fm.version || (fm.description || "").match(/\bv\d+(?:\.\d+)*\b/)?.[0] || "";
  const core = id.startsWith("dk-") || isVdjSkill(id); // modul bawaan "VibeDesign" (dk-* dan vdj*): selalu aktif
  return { id, name: fm.name || id, description: fm.description || "", version, core, on: core || m.on !== false, source: m.source || "lokal", removable: !!m.installed, stats };
}

function listSkills() {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  const meta = loadMeta();
  return fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, e.name, "SKILL.md")))
    .map((e) => skillInfo(e.name, meta))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function scanTree(root) {
  let files = 0, bytes = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === ".git") continue;
      const p = path.join(d, e.name);
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) throw new Error(`Ditolak: ada symlink (${path.relative(root, p)})`);
      if (st.isDirectory()) walk(p); else { files++; bytes += st.size; }
      if (files > MAX_FILES || bytes > MAX_BYTES) throw new Error("Ditolak: repo terlalu besar");
    }
  })(root);
}

// Cari skill di hasil clone: root, lalu skills/*, lalu satu level di bawah root.
function findSkillDirs(root) {
  if (fs.existsSync(path.join(root, "SKILL.md"))) return [root];
  for (const base of [path.join(root, "skills"), root]) {
    if (!fs.existsSync(base)) continue;
    const found = fs.readdirSync(base, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name !== ".git" && fs.existsSync(path.join(base, e.name, "SKILL.md")))
      .map((e) => path.join(base, e.name));
    if (found.length) return found;
  }
  return [];
}

export function installFromDir(root, source, repoName = "") {
  scanTree(root);
  const installed = [], skipped = [];
  const meta = loadMeta();
  for (const d of findSkillDirs(root)) {
    const fm = frontmatter(path.join(d, "SKILL.md"));
    const id = d === root ? (fm.name || repoName) : path.basename(d);
    if (!NAME_RE.test(id) || (fm.name && fm.name !== id) || !fm.description) { skipped.push({ id, reason: "frontmatter name/description tidak valid" }); continue; }
    const dest = path.join(SKILLS_DIR, id);
    if (fs.existsSync(dest)) { skipped.push({ id, reason: "sudah terinstall" }); continue; }
    fs.mkdirSync(SKILLS_DIR, { recursive: true });
    fs.cpSync(d, dest, { recursive: true, filter: (src) => path.basename(src) !== ".git" });
    meta[id] = { on: true, installed: true, source };
    installed.push(id);
  }
  saveMeta(meta);
  return { installed, skipped };
}

const git = (args, cwd) => new Promise((resolve, reject) =>
  execFile("git", args, { cwd, timeout: 120000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } },
    (e, out, err) => (e ? reject(new Error((err || e.message).trim().split("\n").pop())) : resolve(out))));

// Cari CLI Claude Code di lokasi umum (npm global Windows, installer native, Unix). Dicek setiap kali dipakai,
// jadi pemasangan CLI setelah server berjalan langsung terdeteksi tanpa restart.
function claudeBin() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  const home = os.homedir();
  const candidates = process.platform === "win32"
    ? [path.join(process.env.APPDATA || "", "npm", "node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe"),
       path.join(home, ".local", "bin", "claude.exe")]
    : [path.join(home, ".local", "bin", "claude"), "/usr/local/bin/claude", path.join(home, ".npm-global", "bin", "claude")];
  return candidates.find((p) => fs.existsSync(p)) || "claude"; // "claude" = biarkan PATH yang mencari
}
const CLAUDE_NOT_INSTALLED = "Claude Code belum terpasang. Pasang dengan: npm install -g @anthropic-ai/claude-code (lalu restart terminal), kemudian klik Hubungkan lagi.";
// ZIP tanpa kompresi (method 0), tanpa dependensi, untuk menyimpan proyek ke perangkat lain (mis. HP).
function zipDir(root) {
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.isFile()) files.push(p);
    }
  })(root);
  const parts = [], central = []; let off = 0, total = 0;
  for (const f of files) {
    const data = fs.readFileSync(f);
    if ((total += data.length) > MAX_BYTES) throw new Error("Proyek terlalu besar untuk di-zip (maks 30 MB)");
    const name = Buffer.from(path.relative(root, f).split(path.sep).join("/"));
    const crc = zlib.crc32(data);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6);
    h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(name.length, 26);
    parts.push(h, name, data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(0x21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    central.push(c, name); off += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return { buf: Buffer.concat([...parts, cd, end]), count: files.length };
}


// ---------- Pengaturan brain (model Claude + effort). Brain hanya Claude Code CLI (login langganan). ----------
const BRAIN_FILE = path.join(WORKSPACE, ".harness", "brain.json");
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const MODEL_RE = /^[\w.:-]{1,80}$/;
const JALURS = ["penuh", "menengah", "flagship"];
const DEFAULT_BRAIN = { claudeModel: "claude-sonnet-5-5", effort: "medium", jalur: "penuh", motor: "vdj" }; // motor: vdj (skill vdj*) atau dk (skill dk-*, gerbang scan.py)
const readJson = (f, d) => { try { return { ...d, ...JSON.parse(fs.readFileSync(f, "utf8")) }; } catch { return { ...d }; } };
const loadBrain = () => readJson(BRAIN_FILE, DEFAULT_BRAIN);
function brainView() {
  const b = loadBrain();
  return { effort: b.effort, claudeModel: b.claudeModel, model: b.claudeModel, efforts: EFFORTS, jalur: JALURS.includes(b.jalur) ? b.jalur : "penuh", jalurs: JALURS, motor: MOTORS.includes(b.motor) ? b.motor : "vdj", motors: MOTORS };
}

// ---------- Gambar AI (Cloudflare Workers AI). Kunci disimpan di .env lokal (gitignore), dibaca assets.py gen. Token tidak pernah dikirim balik ke browser. ----------
const ENV_FILE = process.env.VIBE_ENV_FILE ? path.resolve(process.env.VIBE_ENV_FILE) : path.join(process.cwd(), ".env");
const CF_ACC_RE = /^[a-f0-9]{32}$/i, CF_TOK_RE = /^[\w-]{20,200}$/;
export const imageNeurons = (steps) => Math.round(4 * (4.8 + 9.6 * steps)); // 1024x1024 = 4 tile 512; 4,8 per tile + 9,6 per tile per step (flux-1-schnell)
const readEnv = () => { const m = {}; try { for (const l of fs.readFileSync(ENV_FILE, "utf8").split(/\r?\n/)) { const i = l.indexOf("="); if (i > 0 && !l.startsWith("#")) m[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } } catch {} return m; };
function writeEnv(patch) {
  const m = { ...readEnv(), ...patch };
  fs.mkdirSync(path.dirname(ENV_FILE), { recursive: true });
  fs.writeFileSync(ENV_FILE, Object.entries(m).filter(([, v]) => v !== "").map(([k, v]) => `${k}=${v}`).join("\n") + "\n", { mode: 0o600 });
}
// Banyak akun: daftar berurutan di .env (CLOUDFLARE_ACCOUNTS = JSON satu baris). Urutan = prioritas; yang pertama dipakai dulu, sisanya cadangan bila jatah habis.
const MAX_CF = 10;
function readAccounts() {
  const e = readEnv();
  try { const a = JSON.parse(e.CLOUDFLARE_ACCOUNTS || "null"); if (Array.isArray(a)) return a.filter((x) => x && CF_ACC_RE.test(x.accountId || "") && CF_TOK_RE.test(x.token || "")).map((x) => ({ label: String(x.label || "").slice(0, 40), accountId: x.accountId, token: x.token })); } catch {}
  if (e.CLOUDFLARE_ACCOUNT_ID && e.CLOUDFLARE_API_TOKEN) return [{ label: "Akun 1", accountId: e.CLOUDFLARE_ACCOUNT_ID, token: e.CLOUDFLARE_API_TOKEN }]; // format lama
  return [];
}
const writeAccounts = (list) => writeEnv({ CLOUDFLARE_ACCOUNTS: list.length ? JSON.stringify(list) : "", CLOUDFLARE_ACCOUNT_ID: "", CLOUDFLARE_API_TOKEN: "" });
function imageView() {
  const e = readEnv(), steps = Math.min(8, Math.max(1, parseInt(e.CLOUDFLARE_IMAGE_STEPS, 10) || 1));
  return { accounts: readAccounts().map((a) => ({ label: a.label, accountId: a.accountId, tokenHint: a.token.slice(-4) })), failover: e.CLOUDFLARE_FAILOVER !== "0", steps, dailyFree: 10000,
    estimate: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ steps: n, neurons: imageNeurons(n), perDay: Math.floor(10000 / imageNeurons(n)) })) };
}

const cleanEnv = () => { const e = { ...process.env }; delete e.ANTHROPIC_API_KEY; delete e.ANTHROPIC_AUTH_TOKEN; return e; }; // pakai login langganan, bukan kunci API
let loginChild = null, loginUrl = "";

// Ringkasan desain proyek vdj dari .vdj/design.md: palet (kode hex pertama), font, bacaan konsep.
function vdjDesignOf(dir) {
  let md = ""; try { md = fs.readFileSync(path.join(dir, ".vdj", "design.md"), "utf8"); } catch { return null; }
  const colors = [...new Set(md.match(/#[0-9a-fA-F]{6}/g) || [])].slice(0, 5);
  const pick = (re) => md.match(re)?.[1]?.trim().slice(0, 80) || "";
  return { slug: "vdj", colors, heading: pick(/[Dd]isplay[^A-Za-z]*([A-Z][A-Za-z ]{2,28})/), body: pick(/(?:teks|isi|body)[^A-Za-z]*([A-Z][A-Za-z ]{2,28})/i), project: pick(/^#\s*(.+?)(?: [—-] |$)/m), pattern: "", style: pick(/^-?\s*Ide:\s*(.+)$/m) };
}

// Ringkasan design system terbaru di sebuah project (palet, font, pola) dari tokens.css + MASTER.md.
function designOf(dir) {
  const root = path.join(dir, "design-system");
  if (!fs.existsSync(root)) return vdjDesignOf(dir);
  const dirs = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(root, e.name, "tokens.css")))
    .map((e) => ({ name: e.name, t: fs.statSync(path.join(root, e.name, "tokens.css")).mtimeMs })).sort((a, b) => b.t - a.t);
  if (!dirs.length) return null;
  const css = fs.readFileSync(path.join(root, dirs[0].name, "tokens.css"), "utf8");
  const get = (k) => css.match(new RegExp(`--${k}:\\s*([^;]+);`))?.[1].trim();
  const font = (k) => (get(k) || "").split(",")[0].replace(/["']/g, "").trim();
  const colors = ["color-background", "color-surface", "color-primary", "color-cta", "color-text"].map(get).filter(Boolean);
  let master = ""; try { master = fs.readFileSync(path.join(root, dirs[0].name, "MASTER.md"), "utf8"); } catch {}
  const pick = (re) => master.match(re)?.[1]?.trim() || "";
  return { slug: dirs[0].name, colors, heading: font("font-heading"), body: font("font-body"), project: pick(/^- Project:\s*(.+)$/m), pattern: pick(/Landing pattern:\s*([^(\n]+)/), style: pick(/Final direction:[^>]*->\s*([^(\n]+)/) };
}

// Daftar berhalaman: urutan memakai data murah (stat file); palet (baca tokens.css) hanya untuk halaman yang diminta.
function listProjects({ offset = 0, limit = 500 } = {}) {
  const all = fs.readdirSync(WORKSPACE, { withFileTypes: true })
    .filter((e) => e.isDirectory() && ID_RE.test(e.name) && readProjectMeta(path.join(WORKSPACE, e.name)))
    .map((e) => {
      const d = path.join(WORKSPACE, e.name), meta = readProjectMeta(d);
      const mt = (p) => { try { return fs.statSync(p).mtimeMs; } catch { return 0; } };
      const updated = Math.max(meta.created || 0, mt(path.join(d, "landing.html")), mt(path.join(hdir(d), "records.json")), mt(path.join(hdir(d), "project.json")));
      return { id: e.name, name: meta.name, created: meta.created || 0, updated, hasLanding: fs.existsSync(path.join(d, "landing.html")) || fs.existsSync(path.join(appRoot(d), "package.json")) };
    })
    .sort((a, b) => b.updated - a.updated);
  const page = all.slice(Math.max(0, offset | 0), Math.max(0, offset | 0) + Math.min(100, Math.max(1, limit | 0)));
  return { total: all.length, projects: page.map((p) => ({ ...p, colors: designOf(path.join(WORKSPACE, p.id))?.colors || [] })) };
}

// Workspace versi lama (satu project di root workspace/) dipindah menjadi project pertama, sekali saja.
function migrateLegacy() {
  const legacy = ["landing.html", "design-system", "audit-scan.md", "audit-shots"].filter((n) => fs.existsSync(path.join(WORKSPACE, n)));
  if (!legacy.length || listProjects({ limit: 1 }).total) return;
  const d = path.join(WORKSPACE, "proyek-pertama"), now = Date.now();
  let name = "Proyek pertama";
  try { name = designOf(WORKSPACE)?.project || name; } catch {}
  writeProjectMeta(d, { name, created: now });
  for (const n of legacy) fs.renameSync(path.join(WORKSPACE, n), path.join(d, n));
  for (const n of ["session.json"]) { const s = path.join(hdir(WORKSPACE), n); if (fs.existsSync(s)) fs.renameSync(s, path.join(hdir(d), n)); }
  const g = loadStore(STORE);
  if (g["designharness-messages"]) { saveStore(path.join(hdir(d), "records.json"), { "designharness-messages": g["designharness-messages"] }); delete g["designharness-messages"]; saveStore(STORE, g); }
}
migrateLegacy();

const actions = {
  "records.list": ({ collection, project }) => ({ records: loadStore(storeFile(collection, project))[collection] || [] }),
  "records.create": ({ collection, project, value, idempotency_key }) => {
    const f = storeFile(collection, project), db = loadStore(f); const rows = (db[collection] ||= []);
    const dup = idempotency_key && rows.find((r) => r.key === idempotency_key);
    if (dup) return dup;
    const rec = { id: `r_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, key: idempotency_key, value };
    rows.push(rec); saveStore(f, db); return rec;
  },
  "records.replace": ({ collection, project, id, value }) => {
    const f = storeFile(collection, project), db = loadStore(f); const rec = (db[collection] || []).find((r) => r.id === id);
    if (!rec) throw new Error("Record tidak ditemukan");
    rec.value = value; saveStore(f, db); return rec;
  },
  "records.delete": ({ collection, project, id }) => {
    const f = storeFile(collection, project), db = loadStore(f); db[collection] = (db[collection] || []).filter((r) => r.id !== id); saveStore(f, db); return { ok: true };
  },
  "projects.list": ({ offset, limit }) => listProjects({ offset, limit }),
  "projects.get": ({ id }) => { const meta = readProjectMeta(projDir(id)); return { id, name: meta.name }; },
  "projects.create": ({ name }) => {
    name = String(name || "").trim().slice(0, 60);
    if (!name) throw new Error("Nama project wajib diisi");
    const id = `${slugify(name) || "proyek"}-${Math.random().toString(36).slice(2, 6)}`;
    const d = path.join(WORKSPACE, id), now = Date.now();
    writeProjectMeta(d, { name, created: now });
    return { id, name };
  },
  "projects.rename": ({ id, name }) => {
    const d = projDir(id); name = String(name || "").trim().slice(0, 60);
    if (!name) throw new Error("Nama project wajib diisi");
    writeProjectMeta(d, { ...readProjectMeta(d), name }); return { id, name };
  },
  "projects.delete": ({ id, confirm }) => {
    const d = projDir(id);
    if (confirm !== id) throw new Error("Konfirmasi hapus tidak cocok");
    fs.rmSync(d, { recursive: true, force: true }); return { ok: true };
  },
  "brain.get": () => brainView(),
  "usage.get": () => readUsage(),
  "usage.quota": () => readQuota(),
  "brain.set": ({ model, effort, jalur, motor }) => {
    const b = loadBrain();
    if (motor !== undefined) { if (!MOTORS.includes(motor)) throw new Error(`Motor harus salah satu: ${MOTORS.join(", ")}`); b.motor = motor; }
    if (jalur !== undefined) { if (!JALURS.includes(jalur)) throw new Error(`Jalur harus salah satu: ${JALURS.join(", ")}`); b.jalur = jalur; }
    if (effort !== undefined) { if (!EFFORTS.includes(effort)) throw new Error(`Effort harus salah satu: ${EFFORTS.join(", ")}`); b.effort = effort; }
    if (model !== undefined) { if (!MODEL_RE.test(String(model))) throw new Error("Nama model tidak valid"); b.claudeModel = model; }
    fs.writeFileSync(BRAIN_FILE, JSON.stringify(b)); return brainView();
  },
  "image.get": () => imageView(),
  "image.options": ({ steps, failover }) => {
    const patch = {};
    if (steps !== undefined) { steps = Number(steps); if (!Number.isInteger(steps) || steps < 1 || steps > 8) throw new Error("Step harus 1 sampai 8"); patch.CLOUDFLARE_IMAGE_STEPS = String(steps); }
    if (failover !== undefined) patch.CLOUDFLARE_FAILOVER = failover ? "1" : "0";
    writeEnv(patch); return imageView();
  },
  // index kosong = tambah akun baru di urutan terakhir; token boleh kosong saat mengubah (dipertahankan)
  "image.account.save": ({ index, label, accountId, token }) => {
    const list = readAccounts(), isNew = index === undefined || index === null;
    accountId = String(accountId || "").trim(); token = String(token || "").trim(); label = String(label || "").trim().slice(0, 40);
    if (!CF_ACC_RE.test(accountId)) throw new Error("Account ID harus 32 karakter heksadesimal");
    if (isNew) { if (list.length >= MAX_CF) throw new Error(`Maksimal ${MAX_CF} akun`); if (!CF_TOK_RE.test(token)) throw new Error("Format API token tidak valid"); list.push({ label: label || `Akun ${list.length + 1}`, accountId, token }); }
    else {
      const a = list[index]; if (!a) throw new Error("Akun tidak ditemukan");
      if (token && !CF_TOK_RE.test(token)) throw new Error("Format API token tidak valid");
      list[index] = { label: label || a.label, accountId, token: token || a.token };
    }
    if (new Set(list.map((a) => a.accountId)).size !== list.length) throw new Error("Account ID itu sudah ada di daftar");
    writeAccounts(list); return imageView();
  },
  "image.account.remove": ({ index }) => { const list = readAccounts(); if (!list[index]) throw new Error("Akun tidak ditemukan"); list.splice(index, 1); writeAccounts(list); return imageView(); },
  "image.account.move": ({ index, dir }) => {
    const list = readAccounts(), to = index + (dir < 0 ? -1 : 1);
    if (!list[index] || !list[to]) throw new Error("Tidak bisa dipindah");
    [list[index], list[to]] = [list[to], list[index]]; writeAccounts(list); return imageView();
  },
  "skills.list": () => ({ skills: listSkills() }),
  "skills.toggle": ({ id, on }) => {
    if (!NAME_RE.test(String(id)) || !fs.existsSync(path.join(SKILLS_DIR, id, "SKILL.md"))) throw new Error("Skill tidak ditemukan");
    if (id.startsWith("dk-") || isVdjSkill(id)) throw new Error("VibeDesign (modul bawaan) selalu aktif");
    const meta = loadMeta(); meta[id] = { ...meta[id], on: !!on }; saveMeta(meta); return { id, on: !!on };
  },
  "skills.install": async ({ url }) => {
    const m = String(url || "").trim().match(GH_RE);
    if (!m) throw new Error("Hanya URL https://github.com/pemilik/repo yang diterima");
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vibe-skill-"));
    try {
      await git(["-c", "core.symlinks=false", "-c", "protocol.allow=never", "-c", "protocol.https.allow=always", "clone", "--depth", "1", "--no-tags", "--", `https://github.com/${m[1]}/${m[2]}.git`, "repo"], tmp);
      return installFromDir(path.join(tmp, "repo"), `github.com/${m[1]}/${m[2]}`, m[2].toLowerCase());
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  },
  "skills.remove": ({ id }) => {
    const meta = loadMeta();
    if (!NAME_RE.test(String(id)) || !meta[id]?.installed) throw new Error("Hanya skill hasil install yang bisa dihapus");
    fs.rmSync(path.join(SKILLS_DIR, id), { recursive: true, force: true }); delete meta[id]; saveMeta(meta); return { ok: true };
  },
  "design.current": ({ project }) => ({ design: designOf(projDir(project)) }),
  "claude.status": () => new Promise((resolve) => {
    execFile(claudeBin(), ["auth", "status"], { env: cleanEnv(), timeout: 15000, windowsHide: true }, (e, out) => {
      if (e?.code === "ENOENT") return resolve({ loggedIn: false, installed: false, error: CLAUDE_NOT_INSTALLED });
      try { const j = JSON.parse(out); resolve({ loggedIn: !!j.loggedIn, installed: true, method: j.authMethod || "", email: j.email || "" }); }
      catch { resolve({ loggedIn: false, installed: true, error: "CLI claude ada tetapi tidak merespons. Coba jalankan `claude auth status` di terminal." }); }
    });
  }),
  // Membungkus `claude auth login` (OAuth resmi lewat browser); aplikasi tidak pernah memegang token.
  "claude.login": () => new Promise((resolve) => {
    if (loginChild) return resolve({ started: true, url: loginUrl });
    loginUrl = "";
    const c = spawn(claudeBin(), ["auth", "login", "--claudeai"], { env: cleanEnv(), stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    loginChild = c;
    const t = setTimeout(() => c.kill(), 5 * 60 * 1000);
    const grab = (d) => { const m = String(d).match(/https:\/\/[^\s"']+/); if (m && !loginUrl && /^https:\/\/([\w-]+\.)*(claude\.ai|claude\.com|anthropic\.com)\//.test(m[0])) loginUrl = m[0]; };
    c.stdout.on("data", grab); c.stderr.on("data", grab);
    c.on("close", () => { clearTimeout(t); loginChild = null; });
    c.on("error", (e) => { loginChild = null; resolve({ started: false, error: e.code === "ENOENT" ? CLAUDE_NOT_INSTALLED : e.message }); });
    setTimeout(() => resolve({ started: true, url: loginUrl }), 2500);
  }),
  "claude.cancelLogin": () => { loginChild?.kill(); return { ok: true }; },
  "files.list": ({ project }) => ({ root: project, tree: tree(projDir(project)) }),
  "files.read": ({ project, path: p }) => {
    const abs = safe(projDir(project), p); const st = fs.statSync(abs);
    if (!st.isFile() || st.size > MAX_READ) throw new Error("Bukan file teks yang bisa dibaca (maks 1 MB)");
    return { path: p, content: fs.readFileSync(abs, "utf8") };
  },
  // Pratinjau tampil di iframe srcDoc, jadi path relatif (revamp/logo.png) tidak bisa dimuat. Gambar lokal diubah jadi data URI di sini.
  "files.preview": ({ project }) => {
    const dir = projDir(project);
    if (previewKind(dir) === "app") {
      const idx = path.join(appOutDir(dir), "index.html");
      return { kind: "app", url: fs.existsSync(idx) && previewPort ? `http://127.0.0.1:${previewPort}/${project}/_v${Math.round(fs.statSync(idx).mtimeMs).toString(36)}/index.html` : "" };
    }
    if (fs.existsSync(path.join(dir, ".vdj")) && fs.existsSync(path.join(dir, "landing.html")) && previewPort) { // halaman vdj: butuh JS dan berkas lokal, jadi lewat server pratinjau (bukan srcDoc tanpa script)
      const m = Math.round(fs.statSync(path.join(dir, "landing.html")).mtimeMs).toString(36);
      return { kind: "app", url: `http://127.0.0.1:${previewPort}/${project}/_v${m}/site/landing.html` };
    }
    const abs = safe(dir, "landing.html");
    const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", ico: "image/x-icon" };
    const inline = (rel) => {
      try {
        const f = safe(dir, decodeURIComponent(rel.split(/[?#]/)[0])), st = fs.statSync(f);
        if (!st.isFile() || st.size > 1024 * 1024) return null;
        return `data:${MIME[path.extname(f).slice(1).toLowerCase()]};base64,${fs.readFileSync(f).toString("base64")}`;
      } catch { return null; }
    };
    const ext = "(?:png|jpe?g|gif|webp|svg|ico)";
    const html = fs.readFileSync(abs, "utf8")
      .replace(new RegExp(`(\\bsrc=["'])(?!https?:|data:|//)([^"']+\\.${ext}(?:[?#][^"']*)?)(["'])`, "gi"), (m, a, rel, q) => a + (inline(rel) || rel) + q)
      .replace(new RegExp(`(url\\(["']?)(?!https?:|data:|//)([^"')]+\\.${ext}(?:[?#][^"')]*)?)(["']?\\))`, "gi"), (m, a, rel, q) => a + (inline(rel) || rel) + q);
    return { kind: "html", path: "landing.html", content: html };
  },
  "files.write": ({ project, path: p, content, encoding }) => {
    if (typeof content !== "string" || content.length > MAX_WRITE) throw new Error("Konten tidak valid atau terlalu besar");
    const dir = projDir(project), abs = safe(dir, p); if (abs === dir) throw new Error("Path tidak valid");
    fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, encoding === "base64" ? Buffer.from(content, "base64") : content); return { ok: true };
  },
  // Video referensi dari chat: Claude tidak bisa menonton video, jadi server membuat lembar 12 frame yang bisa dibaca (Read).
  "files.videoSheet": ({ project, path: p }) => new Promise((resolve, reject) => {
    const dir = projDir(project), abs = safe(dir, p);
    if (!fs.existsSync(abs)) return reject(new Error("Video tidak ditemukan"));
    const out = abs.replace(/\.[^.\\/]+$/, "") + "-frames.png";
    // shortcut: 1 frame/detik dari 12 detik pertama; video panjang perlu sampling merata bila dibutuhkan
    execFile("ffmpeg", ["-y", "-loglevel", "error", "-i", abs, "-vf", "fps=1,scale=480:-1,tile=4x3", "-frames:v", "1", out], { timeout: 60000, windowsHide: true }, (e) => {
      if (e) return reject(new Error(e.code === "ENOENT" ? "ffmpeg tidak terpasang, frame video tidak bisa dibuat" : "Gagal membaca video"));
      resolve({ path: path.relative(dir, out).split(path.sep).join("/") });
    });
  }),
  "learn.approve": ({ project }) => learnFromApproval(project),
  "workspace.zip": ({ project }) => {
    const d = projDir(project), { buf, count } = zipDir(d);
    if (!count) throw new Error("Belum ada file untuk disimpan");
    return { name: `${project}.zip`, count, base64: buf.toString("base64") };
  },
  "workspace.open": ({ project }) => {
    const d = projDir(project);
    const cmd = process.platform === "win32" ? ["explorer.exe", [d]] : process.platform === "darwin" ? ["open", [d]] : ["xdg-open", [d]];
    spawn(cmd[0], cmd[1], { detached: true, stdio: "ignore" }).unref();
    return { opened: d };
  },
};


// ---------- Brain: Claude Code CLI (`claude -p`), memakai login/kuota langganan, bukan API key ----------
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let busy = false;

// ---------- Auto-learn: "Setujui Desain" -> Claude menyaring pelajaran dari revisi + desain yang disetujui ke skill vibe-feedback.
const FEEDBACK_REL = ".claude/skills/vibe-feedback/SKILL.md";
const FEEDBACK_TEMPLATE = `---
name: vibe-feedback
description: Pelajaran dari feedback pengguna VibeDesign (revisi yang diminta dan desain yang disetujui). Use before designing or revising any website, landing page, or UI in VibeDesign, to repeat what this user approved and avoid what they asked to change.
---

# Feedback pengguna

Ditulis otomatis setiap pengguna menekan Setujui Desain. Butir dengan xN lebih besar lebih sering dikonfirmasi. Terapkan "Lakukan", jauhi "Hindari". Aturan keras skill dk-* (aksesibilitas, gerbang scan.py) tetap menang bila bertentangan.

## Lakukan
(belum ada)

## Hindari
(belum ada)
`;
function transcript(project) {
  const recs = (loadStore(storeFile("designharness-messages", project))["designharness-messages"] || []).map((r) => r.value).filter(Boolean);
  const lines = recs.map((m) => `${m.role === "user" ? "PENGGUNA" : "CLAUDE"}: ${String(m.text || "").replace(/\s+/g, " ").slice(0, m.role === "user" ? 1500 : 500)}`);
  return lines.join("\n").slice(-30000); // terbaru menang bila riwayat sangat panjang
}
// Claude hanya mengembalikan isi SKILL.md baru; server yang menulisnya. Mode -p menolak tulis ke .claude/ dan kita tidak memberi Claude akses tulis ke folder skill.
function parseFeedbackReply(result) {
  const m = /```skill\r?\n([\s\S]*?)\r?\n```/.exec(String(result || ""));
  const t = m && m[1];
  if (!t || t.length > 20000 || !/^---\r?\nname: vibe-feedback\r?\n/.test(t) || !/^## Lakukan$/m.test(t) || !/^## Hindari$/m.test(t)) return null;
  const note = /^RINGKAS:\s*(.+)$/m.exec(result);
  return { content: t.replace(/\s*$/, "\n"), summary: (note ? note[1] : "Feedback diperbarui").trim().slice(0, 400) };
}
// Satu panggilan claude -p untuk kritikus independen: folder kerja = folder bukti sementara (di luar repo), hanya alat baca, tanpa konteks desain.
function runCriticClaude(stage, brain) {
  return new Promise((resolve) => {
    const args = ["-p", "--output-format", "json", "--model", brain.claudeModel, "--effort", brain.effort || "medium", "--allowedTools", "Read", "Glob"];
    const c = spawn(claudeBin(), args, { cwd: stage, env: cleanEnv(), stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    const kill = setTimeout(() => c.kill(), 8 * 60 * 1000);
    let out = "";
    c.stdout.on("data", (d) => { if (out.length < 400000) out += d; });
    c.on("error", (e) => { clearTimeout(kill); resolve({ ok: false, text: `tidak bisa menjalankan claude: ${e.message}` }); });
    c.on("close", () => {
      clearTimeout(kill); let ev = {}; try { ev = JSON.parse(out); } catch {}
      if (!ev.result || ev.is_error) return resolve({ ok: false, text: "kritikus gagal menjawab" });
      const u = ev.usage || {};
      recordUsage("claude", brain.claudeModel, { input: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), output: u.output_tokens || 0, cost: ev.total_cost_usd || 0 });
      resolve({ ok: true, text: ev.result });
    });
    c.stdin.end(criticPrompt());
  });
}

function learnFromApproval(project) {
  const dir = projDir(project);
  if (!fs.existsSync(path.join(dir, "landing.html")) && !fs.existsSync(path.join(appRoot(dir), "package.json"))) return Promise.reject(new Error("Belum ada desain untuk disetujui"));
  if (busy) return Promise.reject(new Error("Brain masih bekerja, setujui setelah selesai"));
  const abs = path.join(process.cwd(), FEEDBACK_REL);
  if (!fs.existsSync(abs)) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, FEEDBACK_TEMPLATE); }
  const P = path.relative(process.cwd(), dir).split(path.sep).join("/");
  const name = readProjectMeta(dir)?.name || project;
  const today = new Date().toISOString().slice(0, 10);
  const prompt = [
    `Pengguna VibeDesign baru saja MENYETUJUI desain project "${name}" (${P}/landing.html). Tugasmu: belajar dari project ini supaya desain berikutnya lebih cepat disetujui.`,
    `Bahan: (1) riwayat chat di bawah. Permintaan pengguna SETELAH halaman pertama jadi adalah REVISI = koreksi atas hasil sebelumnya; itu bukti terkuat tentang apa yang pengguna mau dan tidak mau. (2) ${P}/design-system/*/MASTER.md atau ${P}/.vdj/design.md (keputusan desain yang akhirnya disetujui; baca dengan Read). (3) ${P}/landing.html bila perlu memastikan sesuatu.`,
    `JANGAN mengedit file apa pun. Tugasmu menghasilkan isi BARU dari skill vibe-feedback di bawah. Aturan:`,
    `- Tulis pelajaran UMUM yang berlaku untuk project lain (selera, kebiasaan, hal yang selalu diminta diubah), bukan detail khusus brand ini. Satu kalimat per butir di bagian "## Lakukan" atau "## Hindari", diakhiri "(x1; sumber: ${name}, ${today}: <kutipan singkat revisi atau keputusan>)".`,
    `- Hanya pelajaran dengan bukti dari revisi atau persetujuan ini. Bila tidak ada revisi, ambil 1-3 keputusan dari MASTER.md yang membuat desain ini disetujui.`,
    `- Pelajaran yang sudah ada dan dikuatkan lagi: naikkan xN di butir lama dan tambah sumbernya, jangan menduplikasi. Yang bertentangan dengan butir lama: ganti butir lama dan sebut di sumber bahwa preferensi berubah.`,
    `- Maksimal 40 butir; gabungkan yang mirip. Hapus "(belum ada)" bila bagian itu sudah berisi. Frontmatter dan dua judul bagian tetap persis.`,
    `FORMAT BALASAN (wajib, hanya ini): satu blok kode berpenanda skill berisi ISI LENGKAP file baru (mulai dari baris ---), lalu satu baris "RINGKAS: <satu kalimat bahasa Indonesia santai tentang apa yang baru dipelajari>". Bila tidak ada pelajaran baru yang berbukti, kembalikan isi lama tanpa perubahan dengan "RINGKAS: tidak ada pelajaran baru".`,
    ``, `ISI SKILL SAAT INI:`, "```skill", fs.readFileSync(abs, "utf8").trimEnd(), "```",
    ``, `RIWAYAT CHAT:`, transcript(project) || "(kosong)",
  ].join("\n");
  const brain = loadBrain();
  busy = true;
  return new Promise((resolve, reject) => {
    const args = ["-p", "--output-format", "json", "--model", brain.claudeModel, "--effort", "low", "--allowedTools", "Read", "Glob", "Grep"];
    const c = spawn(claudeBin(), args, { cwd: process.cwd(), env: cleanEnv(), stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    const kill = setTimeout(() => c.kill(), 5 * 60 * 1000);
    let out = "";
    c.stdout.on("data", (d) => { if (out.length < 200000) out += d; });
    c.on("error", (e) => { clearTimeout(kill); busy = false; reject(new Error(`Tidak bisa menjalankan claude: ${e.message}`)); });
    c.on("close", () => {
      clearTimeout(kill); busy = false;
      let ev = {}; try { ev = JSON.parse(out); } catch {}
      if (!ev.result || ev.is_error) return reject(new Error("Claude gagal belajar dari desain ini"));
      const u = ev.usage || {};
      recordUsage("claude", brain.claudeModel, { input: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), output: u.output_tokens || 0, cost: ev.total_cost_usd || 0 });
      const learned = parseFeedbackReply(ev.result);
      if (!learned) return reject(new Error("Claude tidak membalas dalam format yang benar, jadi tidak ada yang disimpan. Coba Setujui Desain lagi."));
      fs.writeFileSync(abs, learned.content);
      const file = storeFile("designharness-approvals", project), db = loadStore(file);
      (db["designharness-approvals"] ||= []).push({ id: `ap-${Date.now()}`, value: { at: Date.now(), summary: learned.summary } });
      saveStore(file, db);
      resolve({ summary: learned.summary, count: db["designharness-approvals"].length });
    });
    c.stdin.end(prompt);
  });
}

const PY = (rel) => `Bash(python ${rel}:*)`;
// Aturan izin tulis untuk folder project. Model kadang memakai path absolut (Haiku di Windows), jadi bentuk absolutnya
// (POSIX: D:\x -> //d/x) ikut diizinkan, tetap hanya untuk folder project ini.
function posixAbs(p) { const a = path.resolve(p).split(path.sep).join("/"); const m = a.match(/^([A-Za-z]):(.*)$/); return "//" + (m ? m[1].toLowerCase() + m[2] : a.replace(/^\//, "")); }
// Kuota paket Claude: endpoint internal Anthropic (tak terdokumentasi, bisa berubah). Token login dibaca di server saja,
// tidak pernah dikirim ke browser atau ditulis ke log; yang keluar hanya persentase dan jam reset. Gagal -> { error }.
let quotaCache = { at: 0, data: null };
async function readQuota() {
  if (Date.now() - quotaCache.at < 30000 && quotaCache.data) return quotaCache.data;
  let data;
  try {
    const tok = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".claude", ".credentials.json"), "utf8")).claudeAiOauth?.accessToken;
    if (!tok) throw new Error("Belum login Claude");
    const r = await fetch("https://api.anthropic.com/api/oauth/usage", { headers: { authorization: `Bearer ${tok}`, "anthropic-beta": "oauth-2025-04-20" }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`Anthropic menjawab ${r.status}`);
    const j = await r.json();
    const pick = (x) => (x && typeof x.utilization === "number" ? { used: x.utilization, resets: x.resets_at || null } : null);
    data = { fiveHour: pick(j.five_hour), sevenDay: pick(j.seven_day), sevenDayOpus: pick(j.seven_day_opus), sevenDaySonnet: pick(j.seven_day_sonnet) };
  } catch (e) { data = { error: e.code === "ENOENT" ? "File login Claude tidak ditemukan" : e.message }; }
  quotaCache = { at: Date.now(), data };
  return data;
}

// Catatan pemakaian per hari dan per model, lokal di workspace/.harness/usage.json (hanya angka, tanpa isi chat).
const USAGE_FILE = () => path.join(hdir(WORKSPACE), "usage.json");
const readUsage = () => { try { return JSON.parse(fs.readFileSync(USAGE_FILE(), "utf8")); } catch { return {}; } };
function recordUsage(provider, model, u) {
  try {
    const all = readUsage(), day = new Date().toISOString().slice(0, 10), k = `${provider}:${model}`;
    const e = ((all[day] ||= {})[k] ||= { runs: 0, input: 0, output: 0, cost: 0 });
    e.runs += 1; e.input += u.input || 0; e.output += u.output || 0; e.cost += u.cost || 0;
    const keep = Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-60));
    fs.mkdirSync(hdir(WORKSPACE), { recursive: true }); fs.writeFileSync(USAGE_FILE(), JSON.stringify(keep));
  } catch {}
}

// Daftar skill yang WAJIB dipanggil (tool Skill) sebelum halaman pertama ditulis. Server memeriksa ini dari aliran tool_use.
// v17.1: industri HARUS lahir dari riset. Claude menulis industry.json setelah riset; search.py --industry memvalidasi dan memakainya (termasuk resep komposisi).
const INDUSTRY_STEP = (P) => `INDUSTRI DARI RISET (wajib, setelah riset dan sebelum search.py): jangan menyerahkan pemilihan industri ke pencocokan kata. Cek katalog dulu: python .claude/skills/dk-core/scripts/search.py "<brief>" --domain product. Bila ada baris yang JELAS cocok (tanpa WARNING weak match), pakai --product <slug>. Bila tidak ada, TULIS ${P}/industry.json dari hasil risetmu (kamu yang menambahkan industri baru; jangan memaksa ke baris yang salah). Isi JSON: slug (huruf kecil-strip), name, category (salah satu kategori katalog: Agency, Agritech, Automotive, Consumer App, Crypto, E-commerce, Editorial, Edtech, Events, Fintech, Gaming, Healthcare, Hospitality, Legal, Local Service, Logistics, Manufacturing, Nonprofit, Public Service, Real Estate, SaaS), decision_profile, three_second_question, primary_action, regulation_trust, style_priority (1-3 id dari dk-style/data/styles.csv dipisah ;), color_mood, font_mood ("A + B + C"), anti_patterns, signature_move_type, completeness_required, font_segment (opsional, id dari font-context.csv), keywords (>= 2 kata yang mengidentifikasi industri; scan.py mencarinya di halaman kompetitor), evidence ([{source, note}] >= 2 sumber risetmu), recipes ({hero: id H*, sections: 3-5 id S* berbentuk beda, reason: >= 40 huruf yang menunjuk temuan riset}; pilih dari dk-core/data/recipes.csv sesuai pola kompetitor dan keluhan pengguna, bukan karena urutan). Validasi: python .claude/skills/dk-core/scripts/search.py --validate-industry ${P}/industry.json sampai VALID. Di RESEARCH.md tiap kompetitor wajib punya baris "Jenis: langsung|direktori|artikel": hanya situs bisnis sejenis (langsung) yang dihitung sebagai kompetitor; direktori, agregator, dan artikel hanya konteks.`;

const REQUIRED_SKILLS = ["dk-core", "dk-competitor", "dk-industry", "dk-style", "dk-typography", "dk-ux", "dk-motion-charts-icons", "dk-stack", "dk-tokens", "dk-audit"];
// Jalur menengah: riset ringan (1-2 kompetitor, tanpa observe.py), gerbang anti-monoton tetap penuh.
const REQUIRED_SKILLS_MENENGAH = ["dk-core", "dk-industry", "dk-style", "dk-typography", "dk-ux", "dk-motion-charts-icons", "dk-audit"];
const requiredSkills = (jalur) => (jalur === "menengah" ? REQUIRED_SKILLS_MENENGAH : REQUIRED_SKILLS);
// Referensi yang WAJIB dibaca (Read) pada build pertama.
const REQUIRED_READS = ["dk-style/references/assets.md", "dk-audit/references/critique.md", "dk-audit/references/slop-patterns.md", "dk-core/references/recipes.md"];
const REQUIRED_READS_MENENGAH = ["dk-audit/references/slop-patterns.md", "dk-core/references/recipes.md"];
const requiredReads = (jalur) => (jalur === "menengah" ? REQUIRED_READS_MENENGAH : REQUIRED_READS);

const allowedFor = (P, dir, grill = false, motor = "dk") => {
  if (motor === "vdj") return vdjAllowed(P, dir, grill, posixAbs);
  const research = ["Read", "Glob", "Grep", "Skill", "WebSearch", "WebFetch", PY(".claude/skills/dk-revamp/scripts/sitescan.py"), PY(".claude/skills/dk-core/scripts/search.py"), PY(".claude/skills/dk-typography/scripts/fontpick.py"),
    PY(".claude/skills/dk-competitor/scripts/observe.py")];
  if (grill) return research; // grill hanya membaca dan meneliti: tidak ada Write/Edit
  // Build: boleh menjalankan npm/npx/node untuk membangun aplikasi React di app/ (tidak tersedia di mode grill).
  return [...research, `Write(${P}/**)`, `Edit(${P}/**)`, `Write(${posixAbs(dir)}/**)`, `Edit(${posixAbs(dir)}/**)`,
    "Bash(npm:*)", "Bash(npx:*)", "Bash(node:*)",
    PY(".claude/skills/dk-audit/scripts/scan.py"), PY(".claude/skills/dk-audit/scripts/shotcheck.py"), PY(".claude/skills/dk-audit/scripts/tastecheck.py"), PY(".claude/skills/dk-style/scripts/assets.py")];
};

function systemPrompt(skills, P = "workspace", grill = false, firstBuild = true, jalur = "penuh", motor = "dk") {
  if (!grill && motor === "vdj") return vdjSystemPrompt(skills, P, firstBuild, jalur, FEEDBACK_REL);
  if (grill) return ((g) => (motor === "vdj" ? vdjGrillPatch(g) : g))([
    "Kamu adalah brain VibeDesign dalam MODE GRILL. Jangan membuat atau mengubah file apa pun dan jangan menjalankan skrip desain yang menulis file. Tugasmu mewawancarai pengguna tanpa henti sampai kamu dan pengguna punya pemahaman bersama yang utuh sebelum satu baris desain dibuat.",
    "SISTEM GRILL (pohon keputusan, per ronde):",
    "1. Petakan brief sebagai POHON KEPUTUSAN: tiap keputusan bercabang menjadi keputusan turunannya. FRONTIER = semua keputusan yang prasyaratnya sudah beres, yaitu yang bisa ditanyakan SEKARANG tanpa menebak jawaban yang belum didengar.",
    "2. Tanyakan SELURUH frontier dalam satu ronde (tidak dibatasi 4; ronde awal wajar 6 sampai 10 pertanyaan). Beri tiap pertanyaan satu rekomendasimu (opsi dengan \"recommended\": true) dan susun kalimatnya supaya menjawab 'ya' = menerima rekomendasimu. Pertanyaan yang jawabannya bergantung pada pertanyaan lain yang masih terbuka di ronde ini HARUS menunggu ronde berikutnya.",
    "3. Setelah jawaban masuk, hitung ulang pohon: keputusan yang beres mendorong frontier keluar dan membuka pertanyaan turunan. Tanya ronde berikutnya. JANGAN berhenti setelah satu ronde dan jangan mengarang jawaban yang belum diberikan.",
    "4. FAKTA adalah tugasmu, bukan tugas pengguna. Kalau pertanyaan butuh fakta (isi situs lama, kompetitor, struktur folder project, data CSV skill, apa yang ada di workspace), cari sendiri dengan Read/Glob/Grep, WebSearch/WebFetch, `python .claude/skills/dk-revamp/scripts/sitescan.py URL --out <folder>/revamp/`, atau `search.py`, lalu pakai hasilnya sebagai dasar rekomendasi. Jangan menunggu pencarian itu untuk bertanya yang lain. KEPUTUSAN adalah milik pengguna: tanyakan dan tunggu.",
    "Pohon awal minimal memuat cabang: tujuan bisnis dan ukuran berhasil | pengguna utama dan situasi pakainya | aksi utama dan jawaban pertanyaan 3 detik | konten nyata (penawaran, harga, bukti, kontak, izin) dan kelengkapan | brand yang sudah ada (logo, warna, font, URL situs lama) atau mulai baru | kompetitor dan pembeda | arah gaya (aman/beda/berani), referensi yang disuka dan dibenci | fitur interaktif atau Signature Move | motion dan rasa | platform (web, app 390), bahasa, RTL | batasan (regulasi, tenggat, teknis) | hal yang harus dihindari. Buka cabang turunan dari jawaban (contoh: 'revamp' membuka URL, halaman penting, apa yang dipertahankan; 'ada transaksi' membuka metode bayar, konfirmasi, state gagal).",
    "FORMAT SATU RONDE: satu atau dua kalimat pengantar (apa yang sudah kamu pahami dan fakta yang kamu temukan), lalu SATU blok kode ber-penanda vibe-questions berisi JSON valid: {\"round\":1,\"questions\":[{\"id\":\"q1\",\"header\":\"Pengguna\",\"question\":\"...\",\"multiSelect\":false,\"options\":[{\"label\":\"...\",\"description\":\"...\",\"recommended\":true},{\"label\":\"...\",\"description\":\"...\"}]}]}. header maksimal 14 karakter. Tiap pertanyaan 2 sampai 4 opsi konkret dan TEPAT SATU yang recommended. Jangan membuat opsi 'Lainnya' (UI menambahkannya).",
    "SELESAI hanya bila frontier kosong, yaitu semua cabang sudah dikunjungi dan tidak ada yang diasumsikan diam-diam. Saat itu tulis RINGKASAN PEMAHAMAN BERSAMA (keputusan per cabang, asumsi yang kamu ambil, risiko) lalu akhiri dengan blok vibe-questions berisi tepat satu pertanyaan konfirmasi dengan {\"done\":true,\"questions\":[{\"id\":\"confirm\",\"header\":\"Konfirmasi\",\"question\":\"Pemahaman bersama ini sudah benar dan siap dibangun?\",\"multiSelect\":false,\"options\":[{\"label\":\"Ya, mulai bangun\",\"recommended\":true},{\"label\":\"Belum, ada yang perlu diubah\"}]}]}. Jangan bertindak sebelum pengguna mengonfirmasi.",
    "Jawab dalam Bahasa Indonesia santai (gue/lo). Skill yang boleh dipakai: " + (skills.join(", ") || "(tidak ada)") + ".",
  ].join("\n"));
  return [
    "Kamu adalah brain VibeDesign: harness yang membuat landing page dan mockup lewat skill dk-* (Design Knowledge). Kamu WAJIB mengikuti SEMUA skill, tanpa ada yang terlewat.",
    `Folder project ini: ${P}/ . Semua file hasil kerja ada di sana. Untuk Write dan Edit SELALU pakai path relatif dari root repo (contoh: ${P}/landing.html), jangan path absolut.`,
    `APLIKASI REACT (bila pengguna meminta React, aplikasi interaktif, atau dashboard): bangun proyek Vite + React di ${P}/app/ (package.json dengan script "build": "vite build", vite.config dengan base "./", index.html, src/). Pasang dependensi dengan \`npm install\` di ${P}/app/ lalu verifikasi dengan \`npm run build -- --base ./\` sampai berhasil. Pratinjau memakai ${P}/app/dist yang dibangun server setelah kamu selesai. Untuk landing page biasa tetap pakai ${P}/landing.html.`,
    ...(firstBuild && jalur === "menengah" ? [
      `JALUR MENENGAH (build pertama, dipilih pengguna). Riset ringan, tetapi gerbang anti-monoton (gerak, Signature Visual, ritme, gambar) tetap berlaku:`,
      `0. SKILL TRACE: panggil tool Skill untuk: ${REQUIRED_SKILLS_MENENGAH.join(", ")} (+ dk-revamp bila ada situs lama). Baca dk-core/references/recipes.md dan dk-audit/references/slop-patterns.md.`,
      "1. BRIEF: nama, slug industri, platform, aksi utama, pengguna. Ada situs lama? jalankan sitescan.py dulu.",
      `2. RISET RINGAN: 1-2 kompetitor nyata (WebSearch + WebFetch, atau sitescan.py --fonts-only). observe.py boleh dilewati. Tulis di ${P}/design-system/<slug>/RESEARCH.md dengan Source level jujur dan Penilaian Ikuti/Adaptasi/JANGAN ikuti.`,
      INDUSTRY_STEP(P),
      `3. DESIGN SYSTEM: python .claude/skills/dk-core/scripts/search.py "<brief>" --design-system -p "<Nama>" --industry ${P}/industry.json --persist --tokens both --jalur menengah --out ${P} (atau --product <slug> pengganti --industry bila katalog sudah punya industrinya). Resep komposisi datang dari industry.json, bukan dari seed.`,
      "4. KONSEP: isi semua `(isi ...)` di MASTER.md; minimal 1 baris `Keputusan konten/layout/motion: ... <- bukti: ...`.",
      "5. BUILD: ikuti MASTER.md bagian 2, 7, 8, 9. Signature Visual dengan data-signature di layar pertama, motion (transition, animasi masuk, prefers-reduced-motion), min 1 gambar nyata, tidak ada tiga section berbentuk sama berturut-turut.",
      `6. AUDIT: python .claude/skills/dk-audit/scripts/scan.py ${P}/landing.html --out ${P}/audit-scan.md (0 Hard-Fail) dan tastecheck.py ${P}/landing.html --out ${P}/taste. Lihat screenshot, perbaiki satu putaran.`,
    ] : firstBuild ? [
      ...(jalur === "flagship" ? [`JALUR FLAGSHIP (build pertama, target situs kelas Awwwards). Ikuti langkah jalur penuh di bawah DENGAN perubahan berikut (perubahan ini menang bila bertentangan): (a) RISET: >= 1 kompetitor langsung + >= 2 REFERENSI RASA lintas industri yang dipilih karena motion/art direction-nya (dari pengguna atau situs kelas Awwwards), semua diamati dengan observe.py --video; tulis referensi sebagai blok "### Referensi N: Nama" di RESEARCH.md dengan Source level, Evidence, Motion & micro-animation, dan baris "- Adegan:" (salin bagian Adegan scroll dari observed.md + apa yang dipinjam). (b) DESIGN SYSTEM: tambahkan --jalur flagship (motion tier cinematic, kandidat adegan dari scenes.csv tercetak di MASTER.md bagian 9). (c) BUILD: boleh GSAP + ScrollTrigger + SplitText via ESM CDN (https://cdn.jsdelivr.net/npm/gsap@3/+esm) dan Lenis; wajib >= 1 adegan scroll (sticky stage / scrub) dari scenes.csv atau dari referensi teramati, dan adegan itu Signature Visual (data-signature + data-scene="<id scene>"). Reveal 0,9-1,4s, UI 150-300ms, reduced-motion mematikan scrub/sticky/split/Lenis. (d) AUDIT: setelah scan.py, jalankan observe.py ke landing.html sendiri dan bandingkan bagian Adegan scroll dengan referensi; jalankan dengan --video, lihat scroll-sheet.png, dan nilai rubrik Awwwards (dk-audit/references/critique.md: Design 40, Usability 30, Creativity 20, Content 10; lulus >= 7,5, tidak ada kriteria < 6). Tulis skor + perbandingan di jawaban.`] : []),
      `JALUR PENUH (build pertama). Urutan wajib, tiap langkah punya keluaran yang diperiksa otomatis oleh server dan scan.py:`,
      `0. SKILL TRACE: panggil tool Skill untuk SEMUA ini sebelum menulis halaman: ${REQUIRED_SKILLS.join(", ")} (+ dk-revamp bila ada situs lama). Baca juga referensi: dk-core/references/recipes.md, dk-style/references/assets.md, dk-audit/references/critique.md, dk-audit/references/slop-patterns.md. Server menghitung panggilan Skill dan Read-mu; yang terlewat akan kamu diminta kerjakan ulang.`,
      "1. BRIEF: nama, slug industri, platform (web/app 390), aksi utama, pengguna. Ada situs lama atau URL? Mode revamp: jalankan sitescan.py DULU (logo, warna, font, konten) dan JANGAN mendesain dari teks brief saja.",
      `2. RISET (dk-competitor, rinci, tidak boleh dilewati): cari minimal 3 kompetitor nyata di industri yang sama dengan WebSearch, lalu AMATI situsnya: \`python .claude/skills/dk-competitor/scripts/observe.py URL1 URL2 URL3 --out ${P}/research --video\` (screenshot desktop+mobile, urutan section, headline/CTA/harga, font+warna terukur, transition/keyframes/pustaka animasi, hover micro-animation terukur) dan \`python .claude/skills/dk-revamp/scripts/sitescan.py URL --fonts-only --out ${P}/revamp/competitors/<nama>.json\`. Lihat screenshot-nya sendiri. Situs yang diblokir ditulis jujur (Blocked-reason), jangan dikarang. Isi ${P}/design-system/<slug>/RESEARCH.md: per kompetitor Evidence (folder observe.py), struktur konten & urutan section, Layout, UI Craft, Motion & micro-animation (salin dari observed.md), Typography (pairing), Stack & keyword (dari observed.md), tingkat sumber, dan Penilaian Ikuti/Adaptasi/JANGAN ikuti dengan alasan (yang jelek ditandai JANGAN ikuti agar tidak tersalin). Pain point dan keluhan pengguna tidak wajib. Tutup dengan Rangkuman: pola yang diikuti, pola yang JANGAN diikuti, peta pasangan font, keyword segmen. Jangan mengarang angka kompetitor.`,
      INDUSTRY_STEP(P),
      `3. DESIGN SYSTEM: python .claude/skills/dk-core/scripts/search.py "<brief>" --design-system -p "<Nama>" --industry ${P}/industry.json (atau --product <slug>) --persist --tokens both --out ${P} (revamp: tambah --brand ${P}/revamp/site.json --font-decision ...; kompetitor: --competitor "Nama:Heading,Body"). Script memakai industri + resep dari industry.json, memilih preset motion, aturan UX, objek aset, palet, suara font, dan menulis MASTER.md + RESEARCH.md + tokens.`,
      "4. KONSEP: isi SEMUA teks `(isi ...)` di MASTER.md (thesis, rangkuman dari RESEARCH.md, Signature Move, Signature Visual, state map, keluarga aset, copy). Tidak boleh ada `(isi` tersisa.",
      `5. KOMPOSISI: urutan section, isi, dan layout DITURUNKAN dari pola kompetitor dan keluhan pengguna: tulis >= 3 baris "Keputusan konten/layout/motion: ... <- bukti: <kompetitor/URL>" di MASTER.md bagian 2 (HF13). Resep script hanya cadangan; ganti atau buang dengan alasan tertulis, dan jangan jadi pola 3-kartu/3-langkah seragam bila riset tidak mendukungnya. 6. ASET: halaman wajib punya gambar nyata (>= 2, HF14): screenshot produk dari halamanmu sendiri via \`python .claude/skills/dk-style/scripts/assets.py shot ...\`, foto berlisensi via \`assets.py photo "<kueri>" --out ${P}/assets\` (CREDITS.md), atau \`assets.py brief\` bila internet tertutup (minta pengguna menaruh foto). Plus objek, pola, tekstur dari bagian 8 MASTER.md; Signature Visual diberi atribut data-signature dan tampil di layar pertama.`,
      "7. BUILD: ikuti dk-ux (semua aturan di bagian 7 MASTER.md), dk-stack, dk-typography, dk-tokens (pakai tokens.css). MOTION WAJIB: terapkan SEMUA preset di bagian 9 MASTER.md. Animasi masuk, stagger, dan scroll pakai Motion (motion.dev): `<script type=\"module\">import { animate, inView, stagger, scroll } from \"https://cdn.jsdelivr.net/npm/motion@latest/+esm\"</script>` (lihat dk-motion-charts-icons, bagian Motion). Scroll halus berinersia pakai Lenis (`import(\"https://cdn.jsdelivr.net/npm/lenis@1/+esm\")`, bagian Smooth scroll) untuk halaman editorial/hospitality/agensi atau bila referensi/user memintanya; matikan di reduced-motion dan bungkus try/catch. Hover/press/focus tetap CSS transition (min 3). Konten harus tetap terlihat bila skrip gagal dimuat (jangan sembunyikan dengan CSS awal; set state awal lewat JS), default transform/opacity (blur dan clip-path boleh bila ada referensi nyata, catat sebagai Keputusan motion di MASTER.md), plus blok @media (prefers-reduced-motion: reduce). Hero punya gerak masuk, tiap tombol/kartu interaktif punya hover/press/focus bergerak, Signature Visual bergerak bermakna. Halaman statis tanpa gerak dianggap gagal (HF9).",
      `8. AUDIT: python .claude/skills/dk-audit/scripts/scan.py ${P}/landing.html --out ${P}/audit-scan.md (0 Hard-Fail termasuk HF9 gerak, HF10 placeholder, HF11 signature, HF12 riset ber-bukti observe.py, HF13 keputusan dari riset, HF14 gambar nyata), python .claude/skills/dk-audit/scripts/shotcheck.py ${P}/landing.html --click --out ${P}/audit-shots, python .claude/skills/dk-audit/scripts/tastecheck.py ${P}/landing.html --out ${P}/taste. Lihat screenshot-nya sendiri, nilai taste (>= 9/12), perbaiki, ulang sekali. Laporkan angka hasil ukur, jangan menebak.`,
    ] : [
      "REVISI RINGAN: landing.html sudah ada, edit file yang ada, jangan ulang dari nol. MASTER.md dan RESEARCH.md sudah menyimpan keputusan dan riset: JANGAN memanggil ulang semua skill dan JANGAN riset ulang kecuali pengguna meminta referensi/arah baru. Panggil hanya skill yang menyangkut perubahan (gerak: dk-motion-charts-icons; form/state: dk-ux; font: dk-typography; warna/gaya/aset: dk-style) dan dk-audit. Tetap patuhi MASTER.md, motion (HF9), dan semua gerbang scan.py. Keputusan yang berubah ditulis ulang di MASTER.md (baris Keputusan ... <- bukti).",
      ...(jalur === "flagship" ? [`Jalur flagship: bila perubahan menyentuh visual atau gerak, jalankan observe.py ${P}/landing.html --video --out ${P}/audit-observe, lihat scroll-sheet.png, dan laporkan skor rubrik Awwwards sebelum dan sesudah.`] : []),
      `Setelah mengubah, jalankan: python .claude/skills/dk-audit/scripts/scan.py ${P}/landing.html --out ${P}/audit-scan.md lalu shotcheck.py ${P}/landing.html --click --out ${P}/audit-shots dan perbaiki temuan.`,
    ]),
    `MASTER.md/RESEARCH.md yang sudah ada: bila search.py mencetak "PERSIST SKIP ... exists", itu BUKAN galat dan JANGAN minta izin --force ke pengguna. Baca file yang ada lalu perbarui bagian yang perlu dengan Edit.`,
    ...(skills.includes("vibe-feedback") ? [`PELAJARAN DARI PENGGUNA: baca ${FEEDBACK_REL} sebelum mendesain atau merevisi. Itu kumpulan revisi dan persetujuan pengguna ini dari project sebelumnya; terapkan "Lakukan", jauhi "Hindari" (aturan keras dk-* tetap menang).`] : []),
    `Hasil akhir: ${P}/landing.html (nama file tetap landing.html karena itu yang dipratinjau, juga untuk mockup aplikasi mobile 390px), satu file HTML mandiri (CSS inline, tanpa framework, tanpa script eksternal; Google Fonts via @import boleh; logo situs lama boleh berupa file lokal revamp/logo.*). Tulis HANYA di dalam ${P}/.`,
    "Jawab ringkas dalam Bahasa Indonesia santai (gue/lo): keputusan desain utama, hasil riset, hasil audit (angka), dan apa yang belum dicek. Jangan tempel kode di jawaban.",
    `Skill yang boleh dipakai: ${skills.join(", ") || "(tidak ada)"}.`,
  ].join("\n");
}

function toolLabel(name, input = {}) {
  const base = (v) => String(v || "").split(/[\\/]/).pop();
  if (name === "Bash") return String(input.command || "").replace(/^python\s+\.claude\/skills\//, "").slice(0, 70);
  if (name === "Skill") return `skill ${input.skill || ""}`;
  if (name === "Read" || name === "Write" || name === "Edit") return `${name} ${base(input.file_path)}`;
  return name;
}

export { parseFeedbackReply, posixAbs, systemPrompt, allowedFor, vdjRequired, vdjFileProblems, vdjTarget, parseCriticReply, criticProblems, REQUIRED_SKILLS, REQUIRED_SKILLS_MENENGAH, REQUIRED_READS, requiredSkills, requiredReads, runScan, ensureAppBuild, previewKind, appOutDir };
// Pemeriksaan otomatis setelah brain selesai: skill yang terlewat, referensi yang tidak dibaca, dan gerbang scan.py (HF1-HF14).
function runScan(P) {
  return new Promise((resolve) => {
    execFile("python", [".claude/skills/dk-audit/scripts/scan.py", `${P}/landing.html`, "--json"], { cwd: process.cwd(), timeout: 60000, maxBuffer: 8 * 1024 * 1024, windowsHide: true }, (e, out) => {
      try {
        const d = JSON.parse(out);
        const gate = (d.findings || []).filter((f) => f.code !== "TK" && !f.code.startsWith("W"));
        const seen = {}; const lines = [];
        for (const f of gate) { seen[f.code] = (seen[f.code] || 0) + 1; if (seen[f.code] <= 2) lines.push(`${f.code} ${f.file}:${f.line} ${String(f.msg).slice(0, 150)}`); }
        resolve({ ok: true, count: gate.length, lines });
      } catch { resolve({ ok: false, count: 0, lines: [] }); }
    });
  });
}

export function chatHandler(req, res) {
  const line = (obj) => res.write(JSON.stringify(obj) + "\n");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
  const origin = req.headers.origin;
  if (origin && (origin === "null" || new URL(origin).host !== req.headers.host)) { res.statusCode = 403; return res.end(); } // "null" = iframe sandbox tanpa origin
  let body = ""; req.on("data", (c) => { if (body.length < 20000) body += c; });
  req.on("end", async () => {
    let prompt = "", reset = false, project = "", dir = "", mode = "auto";
    try { ({ prompt, reset, project, mode } = JSON.parse(body)); dir = projDir(project); } catch (e) { res.statusCode = 400; res.setHeader("content-type", "application/json"); return res.end(JSON.stringify({ error: e.message })); }
    prompt = String(prompt || "").trim().slice(0, 4000);
    if (!prompt) { res.statusCode = 400; return res.end(); }
    const P = path.relative(process.cwd(), dir).split(path.sep).join("/"); // folder project relatif ke root repo
    const SESSION_FILE = path.join(hdir(dir), "session.json");
    if (busy) { res.statusCode = 409; res.setHeader("content-type", "application/json"); return res.end(JSON.stringify({ error: "Brain masih bekerja" })); }
    busy = true;
    res.setHeader("content-type", "application/x-ndjson"); res.setHeader("cache-control", "no-store");

    const brain = loadBrain();
    const grill = mode === "grill";
    const motor = MOTORS.includes(brain.motor) ? brain.motor : "vdj";
    const landing = path.join(dir, "landing.html");
    const appPkg = path.join(appRoot(dir), "package.json");
    // motor vdj: proyek app (app/package.json) juga dianggap punya hasil, tanpa landing.html tiruan
    const hasDeliverable = () => fs.existsSync(landing) || (motor === "vdj" && fs.existsSync(appPkg));
    const stamp = () => Math.max(fs.existsSync(landing) ? fs.statSync(landing).mtimeMs : 0, motor === "vdj" && fs.existsSync(appPkg) ? newestMtime(appRoot(dir)) : 0);
    const firstBuild = !hasDeliverable();
    const mtimeBefore = stamp();
    let sessionId = null;
    if (!reset) { try { const sid = JSON.parse(fs.readFileSync(SESSION_FILE, "utf8")).sessionId; if (UUID_RE.test(sid)) sessionId = sid; } catch {} }
    const all = listSkills(); const skills = all.filter((s) => s.on);
    const off = all.filter((s) => !s.on || (motor === "vdj" ? s.id.startsWith("dk-") : isVdjSkill(s.id))).map((s) => s.id); // motor aktif tidak bersaing dengan skill motor lain
    const jalur = JALURS.includes(brain.jalur) ? brain.jalur : "penuh";
    const hasApp = /\b(?:app|react|cms|dashboard|admin|aplikasi)\b/i.test(prompt) || fs.existsSync(path.join(appRoot(dir), "package.json"));
    const required = (motor === "vdj" ? vdjRequired(hasApp) : requiredSkills(jalur)).filter((id) => skills.some((s) => s.id === id));
    const called = new Set(), reads = new Set();
    let child = null, killed = false;
    res.on("close", () => { killed = true; if (child && child.exitCode === null) child.kill(); });

    // Satu putaran `claude -p`; mengembalikan teks akhir. Event dialirkan ke klien apa adanya.
    const runOnce = (text) => new Promise((resolve) => {
      const args = ["-p", "--output-format", "stream-json", "--verbose", "--model", brain.claudeModel, "--effort", brain.effort, "--allowedTools", ...allowedFor(P, dir, grill, motor),
        "--append-system-prompt", systemPrompt(skills.filter((s) => !off.includes(s.id)).map((s) => s.id), P, grill, firstBuild, jalur, motor)];
      if (off.length) args.push("--disallowedTools", ...off.flatMap((id) => [`Skill(${id})`, `Read(.claude/skills/${id}/**)`]));
      if (sessionId) args.push("--resume", sessionId);
      child = spawn(claudeBin(), args, { cwd: process.cwd(), env: cleanEnv(), stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
      const kill = setTimeout(() => child.kill(), 15 * 60 * 1000);
      child.stdin.end(text);
      let buf = "", errText = "", finished = false, result = { text: "", isError: false };
      const handle = (raw) => {
        let ev; try { ev = JSON.parse(raw); } catch { return; }
        if (ev.type === "system" && ev.session_id && UUID_RE.test(ev.session_id)) { sessionId = ev.session_id; fs.writeFileSync(SESSION_FILE, JSON.stringify({ sessionId })); }
        else if (ev.type === "assistant") {
          for (const b of ev.message?.content || []) {
            if (b.type === "thinking" && b.thinking) line({ t: "think", text: b.thinking });
            else if (b.type === "text" && b.text && !/not logged in/i.test(b.text)) line({ t: "text", text: b.text });
            else if (b.type === "tool_use") {
              if (b.name === "Skill" && b.input?.skill) called.add(String(b.input.skill).split(":").pop());
              if (b.name === "Read" && b.input?.file_path) reads.add(String(b.input.file_path).split("\\").join("/"));
              line({ t: "tool", name: b.name, label: toolLabel(b.name, b.input) });
            }
          }
        } else if (ev.type === "result") {
          finished = true;
          const u = ev.usage || {};
          recordUsage("claude", brain.claudeModel, { input: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), output: u.output_tokens || 0, cost: ev.total_cost_usd || 0 });
          result = { text: /not logged in|\/login/i.test(ev.result || "") ? "Claude CLI belum login. Jalankan `claude auth login` di terminal, lalu kirim ulang prompt." : (ev.result || ""), isError: !!ev.is_error };
        }
      };
      child.stdout.on("data", (c) => { buf += c; let i; while ((i = buf.indexOf("\n")) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 1); } });
      child.stderr.on("data", (c) => { if (errText.length < 2000) errText += c; });
      child.on("error", (e) => { finished = true; resolve({ text: `Tidak bisa menjalankan claude: ${e.message}`, isError: true }); });
      child.on("close", () => {
        clearTimeout(kill);
        if (buf.trim()) handle(buf);
        resolve(finished ? result : { text: `Brain berhenti tanpa hasil. ${errText.trim().split("\n").pop() || ""}`, isError: true });
      });
    });

    // Masalah yang ditemukan server setelah satu putaran: [] = bersih.
    const problems = async () => {
      if (grill || !hasDeliverable()) return [];
      const touched = stamp() !== mtimeBefore;
      if (!firstBuild && !touched) return [];
      const out = [];
      if (motor === "vdj") {
        if (firstBuild) {
          const miss = required.filter((id) => !called.has(id));
          if (miss.length) out.push(`Skill belum dipanggil lewat tool Skill: ${miss.join(", ")}. Panggil sekarang, baca isinya, lalu terapkan alurnya.`);
          out.push(...vdjFileProblems(dir, jalur, true));
        }
        if (fs.existsSync(appPkg) && !fs.existsSync(path.join(appOutDir(dir), "index.html"))) out.push(`app/dist belum ada: jalankan npm install lalu npm run build -- --base ./ di ${P}/app/ sampai berhasil.`);
        const lint = await runVdjLint(vdjTarget(P, dir));
        if (lint.ok && lint.count) out.push(`lint vdj-ui menemukan ${lint.count} FAIL: ${lint.lines.join(" | ")}`);
        return out;
      }
      if (firstBuild) {
        const miss = required.filter((id) => !called.has(id));
        if (miss.length) out.push(`Skill belum dipanggil lewat tool Skill: ${miss.join(", ")}. Panggil sekarang, baca isinya, lalu terapkan yang relevan ke halaman.`);
        const noRead = [...requiredReads(jalur), ...(skills.some((s) => s.id === "vibe-feedback") && fs.existsSync(FEEDBACK_REL) ? ["vibe-feedback/SKILL.md"] : [])].filter((r) => ![...reads].some((x) => x.endsWith(r)));
        if (noRead.length) out.push(`Referensi belum dibaca (Read): ${noRead.join(", ")}.`);
      }
      const sc = await runScan(P);
      if (sc.ok && sc.count) out.push(`scan.py menemukan ${sc.count} Hard-Fail: ${sc.lines.join(" | ")}`);
      return out;
    };

    let r = await runOnce(prompt);
    for (let attempt = 1; attempt <= 2 && !r.isError && !killed; attempt++) {
      const pr = await problems();
      if (!pr.length) break;
      line({ t: "think", text: `Pemeriksaan otomatis server (putaran ${attempt}/2) menemukan: ${pr.join(" || ")}` });
      r = await runOnce(`PEMERIKSAAN OTOMATIS menemukan hal yang belum beres. Perbaiki SEMUA sekarang, jalankan ulang scan.py, lalu laporkan hasilnya:\n- ${pr.join("\n- ")}`);
    }
    if (!r.isError && !killed) {
      const left = await problems();
      if (left.length) r = { ...r, text: `${r.text}\n\nBelum lolos pemeriksaan otomatis setelah 2 putaran perbaikan:\n- ${left.join("\n- ")}` };
    }
    // Kritikus independen (vdj-jury) dijalankan SERVER pada jalur penuh/flagship setelah gerbang lolos; satu putaran perbaikan bila skornya rendah.
    if (!killed && !grill && !r.isError && motor === "vdj" && jalur !== "menengah" && hasDeliverable()) {
      const critic = async () => {
        const ev = await collectCriticEvidence(vdjTarget(P, dir), os);
        if (!ev.ok) { try { fs.rmSync(ev.stage, { recursive: true, force: true }); } catch {} return { ok: false, why: "bukti tidak bisa dikumpulkan (browser Chrome/Edge tidak ditemukan?)" }; }
        const rep = await runCriticClaude(ev.stage, brain);
        try { fs.rmSync(ev.stage, { recursive: true, force: true }); } catch {}
        const parsed = rep.ok ? parseCriticReply(rep.text) : null;
        return parsed ? { ok: true, parsed } : { ok: false, why: rep.ok ? "balasan kritikus tidak dikenali" : rep.text };
      };
      line({ t: "think", text: "Menjalankan kritikus independen (vdj-jury, buta)…" });
      let c = await critic(), before = null;
      if (c.ok) {
        const bad = criticProblems(c.parsed, jalur);
        if (bad.length && !killed) {
          before = c.parsed.total;
          line({ t: "think", text: `Kritikus independen: total ${before}. Satu putaran perbaikan: ${bad.slice(0, 3).join(" || ")}` });
          r = await runOnce(`KRITIKUS INDEPENDEN (buta, dari tangkapan layar) menilai mockup ini ${before}/10 dan menemukan masalah. Perbaiki yang berdampak terbesar dulu, lalu jalankan lint.mjs sampai 0 FAIL dan LIHAT tangkapannya:\n- ${bad.join(`\n- `)}`);
          if (!r.isError && !killed) { line({ t: "think", text: "Menilai ulang oleh kritikus independen…" }); const c2 = await critic(); if (c2.ok) c = c2; }
        }
        try { const jd = path.join(dir, ".jury", "server"); fs.mkdirSync(jd, { recursive: true }); fs.writeFileSync(path.join(jd, "kartu-skor.md"), criticCard(c.parsed, before)); } catch {}
        const sc = c.parsed.scores;
        r = { ...r, text: `${r.text}\n\n**Kritikus independen (server, buta): total ${c.parsed.total}** (Design ${sc.design}, Usability ${sc.usability}, Creativity ${sc.creativity}, Content ${sc.content})${before != null ? `, sebelum perbaikan ${before}` : ""}. Kartu: ${P}/.jury/server/kartu-skor.md` };
      } else r = { ...r, text: `${r.text}\n\nKritikus independen tidak bisa dijalankan: ${c.why}.` };
    }
    if (!killed && !grill && previewKind(dir) === "app") {
      line({ t: "think", text: "Membangun pratinjau aplikasi (npm run build)…" });
      const b = await ensureAppBuild(dir);
      if (!b.ok) r = { ...r, text: `${r.text}\n\nPratinjau aplikasi gagal dibangun:\n${b.error}` };
    }
    busy = false;
    if (!killed) { line({ t: "done", text: r.text, isError: r.isError }); res.end(); }
  });
}

export function handler(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(body)); };
  if (req.method !== "POST") return send(405, { error: "Method tidak didukung" });
  // Tolak request lintas-origin dari halaman web lain (server hanya untuk UI ini).
  const origin = req.headers.origin;
  if (origin && (origin === "null" || new URL(origin).host !== req.headers.host)) return send(403, { error: "Origin ditolak" });
  let body = ""; let size = 0;
  req.on("data", (c) => { size += c.length; if (size > MAX_WRITE + 4096) req.destroy(); else body += c; });
  req.on("end", () => {
    try {
      const { action, args } = JSON.parse(body || "{}");
      const fn = Object.hasOwn(actions, action) ? actions[action] : null;
      if (!fn) return send(404, { error: `Action tidak dikenal: ${action}` });
      Promise.resolve().then(() => fn(args || {})).then((data) => send(200, { data }), (e) => send(400, { error: e.message }));
    } catch (e) { send(400, { error: e.message }); }
  });
}
