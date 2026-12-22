// Juri buta untuk benchmark: bukti (tangkapan 1280 + 390, teks terlihat) -> kritikus claude -p (model berbeda dari pembuat) -> skor.
//   node bench/judge.mjs <target halaman|folder> --label <kode-acak> --out bench/hasil/<berkas>.json [--model claude-opus-5-5] [--effort low]
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
import { collectCriticEvidence, criticPrompt, parseCriticReply } from "../server/vdj.mjs";
const a = process.argv.slice(2); const target = a[0]; const opt = (k, d) => (a.includes(k) ? a[a.indexOf(k) + 1] : d);
const label = opt("--label", "x"), out = opt("--out", `bench/hasil/${label}.json`), model = opt("--model", "claude-opus-5-5"), effort = opt("--effort", "low");
const ev = await collectCriticEvidence(target, os);
if (!ev.ok) { console.error("bukti gagal: " + target); process.exit(1); }
fs.copyFileSync("bench/rubrik-netral.md", path.join(ev.stage, "rubrik.md"));
fs.writeFileSync(path.join(ev.stage, "bukti", "pagar-mekanis.txt"), "(tidak tersedia; nilai dari tangkapan dan teks terlihat saja)\n");
const claude = process.env.CLAUDE_BIN || [path.join(process.env.APPDATA || "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe")].find((p) => fs.existsSync(p)) || "claude";
const shots = fs.readdirSync(path.join(ev.stage, "bukti", "shots")).length;
const res = await new Promise((resolve) => {
  const c = spawn(claude, ["-p", "--output-format", "json", "--model", model, "--effort", effort, "--setting-sources", "project,local", "--strict-mcp-config", "--allowedTools", "Read", "Glob"], { cwd: ev.stage, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
  let o = ""; c.stdout.on("data", (d) => (o += d)); c.stderr.on("data", () => {}); const k = setTimeout(() => c.kill(), 10 * 60 * 1000);
  c.on("close", () => { clearTimeout(k); try { resolve(JSON.parse(o)); } catch { resolve({}); } }); c.stdin.end(criticPrompt());
});
fs.rmSync(ev.stage, { recursive: true, force: true });
const parsed = parseCriticReply(res.result);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ label, target, shots, model, effort, costUSD: +(res.total_cost_usd || 0).toFixed(3), parsed: parsed && { total: parsed.total, scores: parsed.scores, fixes: parsed.fixes }, raw: res.result }, null, 1));
console.log(JSON.stringify({ label, shots, total: parsed?.total ?? null, scores: parsed?.scores ?? null, costUSD: +(res.total_cost_usd || 0).toFixed(3) }));
