// Server lokal VibeDesign: satu endpoint POST /api/actions {action, args}. Tanpa dependensi.
import fs from "node:fs";
import os from "node:os";
import zlib from "node:zlib";
import { runGemini, listGeminiModels } from "./gemini.mjs";
import path from "node:path";
import { spawn, execFile } from "node:child_process";

// VIBE_WORKSPACE hanya untuk tes: tes tidak boleh menyentuh workspace/ milik pengguna.
export const WORKSPACE = path.resolve(process.env.VIBE_WORKSPACE || path.join(process.cwd(), "workspace"));
const STORE = path.join(WORKSPACE, ".harness", "records.json"); // data global (tema, learning, pengaturan)
const MAX_READ = 1024 * 1024;
const MAX_WRITE = 5 * 1024 * 1024;

fs.mkdirSync(path.dirname(STORE), { recursive: true });

// ---------- Project: workspace/<id>/ berisi hasil generate + .harness/ (pesan chat, sesi brain, project.json) ----------
const ID_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;
const PROJECT_COLLECTIONS = new Set(["designharness-messages"]); // koleksi yang disimpan per project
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
  const core = id.startsWith("dk-"); // modul bawaan "VibeDesign": selalu aktif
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

const CLAUDE_BIN = process.env.CLAUDE_BIN ||
  [path.join(process.env.APPDATA || "", "npm", "node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe")].find((p) => fs.existsSync(p)) || "claude";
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


// ---------- Pengaturan brain (provider, model, effort) + rahasia (API key Gemini, tidak pernah dikirim ke klien) ----------
const BRAIN_FILE = path.join(WORKSPACE, ".harness", "brain.json");
const SECRETS_FILE = path.join(WORKSPACE, ".harness", "secrets.json");
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const MODEL_RE = /^[\w.:-]{1,80}$/;
const DEFAULT_BRAIN = { provider: "claude", claudeModel: "claude-sonnet-5-5", geminiModel: "", effort: "medium" };
const readJson = (f, d) => { try { return { ...d, ...JSON.parse(fs.readFileSync(f, "utf8")) }; } catch { return { ...d }; } };
const loadBrain = () => readJson(BRAIN_FILE, DEFAULT_BRAIN);
const loadSecrets = () => readJson(SECRETS_FILE, {});
const writeSecret = (obj) => fs.writeFileSync(SECRETS_FILE, JSON.stringify(obj), { mode: 0o600 });
function brainView() {
  const b = loadBrain(), key = loadSecrets().geminiKey || "";
  return { provider: b.provider, effort: b.effort, claudeModel: b.claudeModel, geminiModel: b.geminiModel, model: b.provider === "gemini" ? b.geminiModel : b.claudeModel,
    gemini: { hasKey: !!key, last4: key ? key.slice(-4) : "" }, efforts: EFFORTS };
}

const cleanEnv = () => { const e = { ...process.env }; delete e.ANTHROPIC_API_KEY; delete e.ANTHROPIC_AUTH_TOKEN; return e; }; // pakai login langganan, bukan kunci API
let loginChild = null, loginUrl = "";

// Ringkasan design system terbaru di sebuah project (palet, font, pola) dari tokens.css + MASTER.md.
function designOf(dir) {
  const root = path.join(dir, "design-system");
  if (!fs.existsSync(root)) return null;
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
      return { id: e.name, name: meta.name, created: meta.created || 0, updated, hasLanding: fs.existsSync(path.join(d, "landing.html")) };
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
  for (const n of ["session.json", "gemini-history.json"]) { const s = path.join(hdir(WORKSPACE), n); if (fs.existsSync(s)) fs.renameSync(s, path.join(hdir(d), n)); }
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
  "brain.set": ({ provider, model, effort }) => {
    const b = loadBrain();
    if (provider !== undefined) { if (!["claude", "gemini"].includes(provider)) throw new Error("Provider tidak dikenal"); b.provider = provider; }
    if (effort !== undefined) { if (!EFFORTS.includes(effort)) throw new Error(`Effort harus salah satu: ${EFFORTS.join(", ")}`); b.effort = effort; }
    if (model !== undefined) { if (!MODEL_RE.test(String(model))) throw new Error("Nama model tidak valid"); if (b.provider === "gemini") b.geminiModel = model; else b.claudeModel = model; }
    if (b.provider === "gemini" && !loadSecrets().geminiKey) throw new Error("Isi API key Gemini dulu di Settings");
    fs.writeFileSync(BRAIN_FILE, JSON.stringify(b)); return brainView();
  },
  "gemini.setKey": async ({ key }) => {
    key = String(key || "").trim();
    key = key.replace(/^["']|["']$/g, ""); // tempelan sering membawa tanda kutip
    // Format key Google berubah-ubah (AIza..., AQ.Ab...): cukup cek karakter aman dan panjang, validitas sebenarnya diuji ke Google.
    if (!/^[\w.~-]{20,300}$/.test(key)) throw new Error("API key tidak boleh mengandung spasi atau simbol aneh, dan minimal 20 karakter");
    await listGeminiModels(key); // uji kunci (hanya daftar model, tanpa generate) sebelum disimpan
    writeSecret({ ...loadSecrets(), geminiKey: key }); return brainView();
  },
  "gemini.clearKey": () => {
    const sec = loadSecrets(); delete sec.geminiKey; writeSecret(sec);
    const b = loadBrain(); if (b.provider === "gemini") { b.provider = "claude"; fs.writeFileSync(BRAIN_FILE, JSON.stringify(b)); }
    return brainView();
  },
  "gemini.models": async () => {
    const key = loadSecrets().geminiKey; if (!key) throw new Error("API key Gemini belum diisi");
    return { models: await listGeminiModels(key) };
  },
  "skills.list": () => ({ skills: listSkills() }),
  "skills.toggle": ({ id, on }) => {
    if (!NAME_RE.test(String(id)) || !fs.existsSync(path.join(SKILLS_DIR, id, "SKILL.md"))) throw new Error("Skill tidak ditemukan");
    if (id.startsWith("dk-")) throw new Error("VibeDesign (modul bawaan) selalu aktif");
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
    execFile(CLAUDE_BIN, ["auth", "status"], { env: cleanEnv(), timeout: 15000, windowsHide: true }, (e, out) => {
      try { const j = JSON.parse(out); resolve({ loggedIn: !!j.loggedIn, method: j.authMethod || "", email: j.email || "" }); }
      catch { resolve({ loggedIn: false, error: "CLI claude tidak ditemukan atau tidak merespons" }); }
    });
  }),
  // Membungkus `claude auth login` (OAuth resmi lewat browser); aplikasi tidak pernah memegang token.
  "claude.login": () => new Promise((resolve) => {
    if (loginChild) return resolve({ started: true, url: loginUrl });
    loginUrl = "";
    const c = spawn(CLAUDE_BIN, ["auth", "login", "--claudeai"], { env: cleanEnv(), stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    loginChild = c;
    const t = setTimeout(() => c.kill(), 5 * 60 * 1000);
    const grab = (d) => { const m = String(d).match(/https:\/\/[^\s"']+/); if (m && !loginUrl && /^https:\/\/([\w-]+\.)*(claude\.ai|claude\.com|anthropic\.com)\//.test(m[0])) loginUrl = m[0]; };
    c.stdout.on("data", grab); c.stderr.on("data", grab);
    c.on("close", () => { clearTimeout(t); loginChild = null; });
    c.on("error", (e) => { loginChild = null; resolve({ started: false, error: e.message }); });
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
    const dir = projDir(project), abs = safe(dir, "landing.html");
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
    return { path: "landing.html", content: html };
  },
  "files.write": ({ project, path: p, content, encoding }) => {
    if (typeof content !== "string" || content.length > MAX_WRITE) throw new Error("Konten tidak valid atau terlalu besar");
    const dir = projDir(project), abs = safe(dir, p); if (abs === dir) throw new Error("Path tidak valid");
    fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, encoding === "base64" ? Buffer.from(content, "base64") : content); return { ok: true };
  },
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

const allowedFor = (P, dir) => [
  "Read", "Glob", "Grep", "Skill", `Write(${P}/**)`, `Edit(${P}/**)`, `Write(${posixAbs(dir)}/**)`, `Edit(${posixAbs(dir)}/**)`,
  PY(".claude/skills/dk-core/scripts/search.py"), PY(".claude/skills/dk-typography/scripts/fontpick.py"), PY(".claude/skills/dk-audit/scripts/scan.py"), PY(".claude/skills/dk-audit/scripts/shotcheck.py"), PY(".claude/skills/dk-audit/scripts/tastecheck.py"), PY(".claude/skills/dk-revamp/scripts/sitescan.py"),
];

function systemPrompt(skills, provider = "claude", P = "workspace", grill = false) {
  return [
    "Kamu adalah brain VibeDesign: harness yang membuat landing page lewat skill dk-* (Design Knowledge).",
    `Folder project ini: ${P}/ . Semua file hasil kerja ada di sana. Untuk Write dan Edit SELALU pakai path relatif dari root repo (contoh: ${P}/landing.html), jangan path absolut.`,
    "Alur: ikuti skill dk-core jalur Penuh. Data warna/font/pola WAJIB dari search.py, bukan dari ingatan.",
    `Design system: python .claude/skills/dk-core/scripts/search.py "<brief>" --design-system -p "<Nama>" --persist --tokens both --out ${P}`,
    `Hasil akhir: ${P}/landing.html (nama file tetap landing.html karena itu yang dipratinjau, juga untuk mockup aplikasi mobile 390px), satu file HTML mandiri (CSS inline, tanpa framework, tanpa gambar atau script eksternal; Google Fonts via @import boleh). Tulis HANYA di dalam ${P}/.`,
    `Sebelum selesai jalankan: python .claude/skills/dk-audit/scripts/scan.py ${P} --out ${P}/audit-scan.md lalu perbaiki Hard-Fail yang muncul.`,
    `Lalu ukur halaman asli di browser: python .claude/skills/dk-audit/scripts/shotcheck.py ${P}/landing.html --click --out ${P}/audit-shots. Perbaiki temuan TAP/OVF/CLIP/CON/DEAD, jalankan ulang sekali. Laporkan hasil ukurnya, jangan menebak.`,
    "Kalau sudah ada landing.html, itu revisi: edit file yang ada, jangan ulang dari nol.",
    "Jawab ringkas dalam Bahasa Indonesia santai (gue/lo): keputusan desain utama, hasil audit, dan apa yang belum dicek. Jangan tempel kode di jawaban.",
    `Skill yang boleh dipakai: ${skills.join(", ") || "(tidak ada)"}.`,
    ...(grill ? [
      "MODE GRILL (giliran ini): JANGAN membuat atau mengubah file apa pun dan jangan menjalankan skrip desain. Tugasmu hanya mengajukan 3 sampai 4 pertanyaan klarifikasi yang paling menentukan arah hasil (pengguna utama, fitur inti, gaya visual, hal yang harus dihindari).",
      "Tiap pertanyaan punya 2 sampai 4 opsi konkret dan singkat. Tandai TEPAT SATU opsi sebagai rekomendasimu dengan \"recommended\": true. Opsi lain TIDAK diberi field itu. Jangan membuat opsi bertuliskan 'Lainnya' (UI menambahkannya).",
      'Akhiri jawabanmu dengan satu blok kode berpenanda vibe-questions berisi JSON valid: {"questions":[{"id":"q1","header":"Pengguna","question":"...","multiSelect":false,"options":[{"label":"...","description":"...","recommended":true},{"label":"...","description":"..."}]}]}. header maksimal 14 karakter. Sebelum blok boleh ada satu kalimat pengantar.',
    ] : []),
    ...(provider === "gemini" ? [`Alat yang tersedia: list_dir, read_file, write_file (hanya ${P}/), run_script (script: search | fontpick | scan | shotcheck | tastecheck; args = array). Baca .claude/skills/dk-core/SKILL.md dulu, lalu jalankan search.py SEKALI dan segera tulis landing.html (maksimal sekitar 10 langkah baca/cari sebelum menulis). Setelah file tertulis baru audit. Contoh run_script search: args ["<brief>","--design-system","-p","<Nama>","--persist","--tokens","both","--out","${P}"].`] : []),
  ].join("\n");
}

function toolLabel(name, input = {}) {
  const base = (v) => String(v || "").split(/[\\/]/).pop();
  if (name === "Bash") return String(input.command || "").replace(/^python\s+\.claude\/skills\//, "").slice(0, 70);
  if (name === "Skill") return `skill ${input.skill || ""}`;
  if (name === "Read" || name === "Write" || name === "Edit") return `${name} ${base(input.file_path)}`;
  return name;
}

export { posixAbs };
export function chatHandler(req, res) {
  const line = (obj) => res.write(JSON.stringify(obj) + "\n");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) { res.statusCode = 403; return res.end(); }
  let body = ""; req.on("data", (c) => { if (body.length < 20000) body += c; });
  req.on("end", () => {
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
    if (brain.provider === "gemini") {
      const key = loadSecrets().geminiKey; const ac = new AbortController();
      res.on("close", () => ac.abort());
      const done = (text, isError) => { busy = false; line({ t: "done", text, isError }); res.end(); };
      if (!key || !brain.geminiModel) return done("Gemini belum siap: isi API key dan pilih model di Settings atau pakai /model.", true);
      const enabled = listSkills().filter((s) => s.on).map((s) => s.id);
      const gu = { input: 0, output: 0 };
      res.on("close", () => recordUsage("gemini", brain.geminiModel, gu));
      return runGemini({ prompt, reset, key, model: brain.geminiModel, effort: brain.effort, system: systemPrompt(enabled, "gemini", P, mode === "grill"), root: process.cwd(), workspace: dir, skillsDir: SKILLS_DIR, enabledSkills: enabled, historyFile: path.join(hdir(dir), "gemini-history.json"), emit: line, signal: ac.signal, onUsage: (m) => { gu.input += m?.promptTokenCount || 0; gu.output += (m?.candidatesTokenCount || 0) + (m?.thoughtsTokenCount || 0); } })
        .then((text) => done(text, false), (e) => done(`Gemini gagal: ${String(e.message).split(key).join("***")}`, true));
    }

    let sessionId = null;
    if (!reset) { try { const sid = JSON.parse(fs.readFileSync(SESSION_FILE, "utf8")).sessionId; if (UUID_RE.test(sid)) sessionId = sid; } catch {} }
    const skills = listSkills().filter((s) => s.on);
    const off = listSkills().filter((s) => !s.on).map((s) => s.id);
    const args = ["-p", "--output-format", "stream-json", "--verbose", "--model", brain.claudeModel, "--effort", brain.effort, "--allowedTools", ...allowedFor(P, dir),
      "--append-system-prompt", systemPrompt(skills.map((s) => s.id), "claude", P, mode === "grill")];
    if (off.length) args.push("--disallowedTools", ...off.flatMap((id) => [`Skill(${id})`, `Read(.claude/skills/${id}/**)`]));
    if (sessionId) args.push("--resume", sessionId);

    const env = cleanEnv();
    const child = spawn(CLAUDE_BIN, args, { cwd: process.cwd(), env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    const kill = setTimeout(() => child.kill(), 15 * 60 * 1000);
    child.stdin.end(prompt);
    res.on("close", () => { if (!child.killed && child.exitCode === null) child.kill(); });

    let buf = "", errText = "", finished = false;
    const handle = (raw) => {
      let ev; try { ev = JSON.parse(raw); } catch { return; }
      if (ev.type === "system" && ev.session_id && UUID_RE.test(ev.session_id)) { sessionId = ev.session_id; fs.writeFileSync(SESSION_FILE, JSON.stringify({ sessionId })); }
      else if (ev.type === "assistant") {
        for (const b of ev.message?.content || []) {
          if (b.type === "thinking" && b.thinking) line({ t: "think", text: b.thinking });
          else if (b.type === "text" && b.text && !/not logged in/i.test(b.text)) line({ t: "text", text: b.text });
          else if (b.type === "tool_use") line({ t: "tool", name: b.name, label: toolLabel(b.name, b.input) });
        }
      } else if (ev.type === "result") {
        finished = true;
        const u = ev.usage || {};
        recordUsage("claude", brain.claudeModel, { input: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), output: u.output_tokens || 0, cost: ev.total_cost_usd || 0 });
        const text = /not logged in|\/login/i.test(ev.result || "") ? "Claude CLI belum login. Jalankan `claude auth login` di terminal, lalu kirim ulang prompt." : (ev.result || "");
        line({ t: "done", text, isError: !!ev.is_error });
      }
    };
    child.stdout.on("data", (c) => { buf += c; let i; while ((i = buf.indexOf("\n")) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 1); } });
    child.stderr.on("data", (c) => { if (errText.length < 2000) errText += c; });
    child.on("error", (e) => { line({ t: "done", text: `Tidak bisa menjalankan claude: ${e.message}`, isError: true }); finished = true; });
    child.on("close", () => {
      clearTimeout(kill); busy = false;
      if (buf.trim()) handle(buf);
      if (!finished) line({ t: "done", text: `Brain berhenti tanpa hasil. ${errText.trim().split("\n").pop() || ""}`, isError: true });
      res.end();
    });
  });
}

export function handler(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(body)); };
  if (req.method !== "POST") return send(405, { error: "Method tidak didukung" });
  // Tolak request lintas-origin dari halaman web lain (server hanya untuk UI ini).
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return send(403, { error: "Origin ditolak" });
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
