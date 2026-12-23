// Sisi pembanding Taste Skill dan bukti pemakaian skill dari transkrip Claude Code. Berbiaya (memanggil claude).
//   node bench/taste.mjs build <folder-skill-taste> <brief: persuade|operate|experience>
//   node bench/taste.mjs bukti <sessionId>
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process";

const NAMA = "design-taste-frontend";

function bukti(sessionId) {
  const root = path.join(os.homedir(), ".claude", "projects");
  const file = fs.readdirSync(root).map((d) => path.join(root, d, `${sessionId}.jsonl`)).find((f) => fs.existsSync(f));
  if (!file) return { error: "transkrip tidak ditemukan" };
  const calls = new Map();
  for (const l of fs.readFileSync(file, "utf8").split("\n")) {
    let ev; try { ev = JSON.parse(l); } catch { continue; }
    for (const b of Array.isArray(ev.message?.content) ? ev.message.content : []) {
      if (b.type === "tool_use") calls.set(b.id, { name: b.name, input: b.input || {}, ok: null });
      if (b.type === "tool_result" && calls.has(b.tool_use_id)) calls.get(b.tool_use_id).ok = !b.is_error;
    }
  }
  const skill = [], skrip = {};
  for (const c of calls.values()) {
    if (c.name === "Skill") skill.push(`${c.input.skill}${c.ok ? "" : " (GAGAL)"}`);
    if (c.name !== "Bash") continue;
    for (const m of String(c.input.command).matchAll(/\bnode\s+["']?[^\s"']*skills\/([\w-]+)\/scripts\/([\w-]+\.mjs)/g)) {
      const k = `${m[1]}/${m[2]}`; skrip[k] ||= { ok: 0, gagal: 0 }; skrip[k][c.ok ? "ok" : "gagal"]++;
    }
  }
  return { transkrip: file, skill, skrip };
}

function build(skillSrc, brief) {
  const briefs = JSON.parse(fs.readFileSync(new URL("./briefs.json", import.meta.url), "utf8"));
  if (!briefs[brief] || !fs.existsSync(path.join(skillSrc, "SKILL.md"))) { console.error("Pemakaian: node bench/taste.mjs build <folder-skill-taste> <persuade|operate|experience>"); process.exit(2); }
  // di luar repo supaya CLAUDE.md dan skill VDJ tidak ikut termuat
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "bench-taste-"));
  fs.cpSync(skillSrc, path.join(dir, ".claude", "skills", NAMA), { recursive: true });
  const env = { ...process.env, CHROME_PATH: process.env.CHROME_PATH || "/usr/bin/google-chrome" };
  delete env.ANTHROPIC_API_KEY; delete env.ANTHROPIC_AUTH_TOKEN; delete env.CLOUDFLARE_API_TOKEN; delete env.CLOUDFLARE_ACCOUNT_ID;
  const sys = `Ini mockup untuk presentasi klien. Panggil tool Skill \`${NAMA}\` lebih dulu dan ikuti alurnya, termasuk menjalankan skripnya. Tulis hasil sebagai index.html di direktori kerja ini. Jawab ringkas dalam Bahasa Indonesia.`;
  const t0 = Date.now();
  const r = spawnSync("claude", ["-p", "--setting-sources", "project,local", "--strict-mcp-config", "--output-format", "json", "--model", "claude-sonnet-5-5", "--effort", JSON.parse(fs.readFileSync(new URL("../workspace/.harness/brain.json", import.meta.url), "utf8")).effort,
    "--allowedTools", "Skill", "Read", "Glob", "Grep", "Write", "Edit", "WebSearch", "WebFetch", "Bash(node:*)", "Bash(npm:*)", "Bash(npx:*)", "--append-system-prompt", sys],
    { cwd: dir, env, input: briefs[brief], encoding: "utf8", timeout: 30 * 60 * 1000, maxBuffer: 1 << 26 });
  let res = {}; try { res = JSON.parse(r.stdout); } catch {}
  console.log(JSON.stringify({ dir, hasil: fs.existsSync(path.join(dir, "index.html")), menit: +((Date.now() - t0) / 60000).toFixed(1), biayaUSD: +(res.total_cost_usd || 0).toFixed(2), error: res.is_error ?? r.stderr.slice(-500), sessionId: res.session_id, ...(res.session_id ? bukti(res.session_id) : {}), jawaban: String(res.result || "").slice(0, 1000) }, null, 1));
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "build" && a && b) build(path.resolve(a), b);
else if (cmd === "bukti" && a) console.log(JSON.stringify(bukti(a), null, 1));
else { console.error("Pemakaian: node bench/taste.mjs build <folder-skill> <brief> | bukti <sessionId>"); process.exit(2); }
