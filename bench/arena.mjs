// Arena benchmark: tiap peserta dibangun oleh `claude -p` dengan model dan effort yang SAMA, di folder terpisah yang hanya berisi skill peserta.
//   node bench/arena.mjs <brief-id> <peserta> [--model claude-sonnet-5-5] [--effort medium]
// peserta: baseline | uupm | impeccable | awwwards | frontend-design | interface-design | unslop   (vdj dijalankan lewat bench/run-build.mjs karena memakai server VibeDesign)
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { spawn, execSync } from "node:child_process";
const [briefId, who, ...rest] = process.argv.slice(2);
const opt = (k, d) => (rest.includes(k) ? rest[rest.indexOf(k) + 1] : d);
const model = opt("--model", "claude-sonnet-5-5"), effort = opt("--effort", "medium");
const briefs = JSON.parse(fs.readFileSync("bench/briefs.json", "utf8"));
const brief = briefs[briefId]; if (!brief || !who) { console.error("Pemakaian: node bench/arena.mjs <brief-id> <peserta>"); process.exit(2); }
const home = os.homedir();
const SRC = {
  uupm: [[path.join(home, ".claude/plugins/cache/ui-ux-pro-max-skill/ui-ux-pro-max/2.15.0/.claude/skills/ui-ux-pro-max"), "ui-ux-pro-max"]],
  impeccable: [["bench/vendor/pbakaus__impeccable/.claude/skills/impeccable", "impeccable"]],
  awwwards: [["bench/vendor/awwwards/awwwards", "awwwards"]],
  baseline: [],
  "frontend-design": [["bench/vendor/anthropics__skills/skills/frontend-design", "frontend-design"]],
  "interface-design": [["bench/vendor/dammyjay93__interface-design/.claude/skills/interface-design", "interface-design"]],
  unslop: [["bench/vendor/heydamir__unslop/skills/unslop", "unslop"]],
};
if (!SRC[who]) { console.error("Peserta tidak dikenal: " + who); process.exit(2); }
const dir = path.resolve(process.env.BENCH_ARENA || path.join(os.tmpdir(), "vdj-arena"), briefId, who + (process.env.BENCH_I ? "-" + process.env.BENCH_I : ""));
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, ".claude/skills"), { recursive: true });
for (const [src, name] of SRC[who]) fs.cpSync(path.resolve(src), path.join(dir, ".claude/skills", name), { recursive: true });
const hint = { uupm: "Gunakan skill ui-ux-pro-max.", impeccable: "Gunakan skill impeccable.", awwwards: "Gunakan skill awwwards.", baseline: "", "frontend-design": "Gunakan skill frontend-design.", "interface-design": "Gunakan skill interface-design.", unslop: "Bangun halamannya, lalu jalankan skill unslop pada hasilnya." }[who];
const prompt = `${hint} ${brief}\n\nKetentuan keluaran: situs statis HTML/CSS/JS tanpa build step (tanpa Next.js/npm install). Berkas utama WAJIB index.html di folder kerja ini; aset lain di sub-folder. Ini mockup untuk presentasi klien: nama dan angka karangan yang masuk akal boleh. Jangan menulis di luar folder ini. Langsung kerjakan tanpa bertanya atau menunggu persetujuan. Selesai bila halaman terlihat benar di 1280px dan 390px; jawab ringkas.`;
const tools = ["Read", "Write", "Edit", "Glob", "Grep", "Skill", "WebSearch", "WebFetch", "Bash(node:*)", "Bash(npx:*)", "Bash(python:*)", "Bash(python3:*)", "Bash(sh:*)", "Bash(bash:*)", "Bash(ls:*)", "Bash(mkdir:*)", "Bash(cp:*)", "Bash(.claude/skills/*)"];
const claude = process.env.CLAUDE_BIN || [path.join(process.env.APPDATA || "", "npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe"), path.join(home, ".local/bin/claude")].find((p) => fs.existsSync(p)) || "claude";
const args = ["-p", "--output-format", "json", "--model", model, "--effort", effort, "--setting-sources", "project", "--strict-mcp-config", "--allowedTools", ...tools];
const t0 = Date.now();
const c = spawn(claude, args, { cwd: dir, stdio: ["pipe", "pipe", "pipe"], windowsHide: true, shell: false });
const kill = setTimeout(() => c.kill(), 30 * 60 * 1000);
let out = ""; c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", () => {});
c.on("close", () => {
  clearTimeout(kill); let ev = {}; try { ev = JSON.parse(out); } catch {}
  const res = { dir, brief: briefId, who, menit: +((Date.now() - t0) / 60000).toFixed(1), biayaUSD: +(ev.total_cost_usd || 0).toFixed(2), turns: ev.num_turns, error: !!ev.is_error || !fs.existsSync(path.join(dir, "index.html")), index: fs.existsSync(path.join(dir, "index.html")) };
  fs.writeFileSync(path.join(dir, "_hasil.json"), JSON.stringify({ ...res, usage: ev.usage }, null, 1)); fs.writeFileSync(path.join(dir, "_jawaban.txt"), String(ev.result || ""));
  console.log(JSON.stringify(res));
});
c.stdin.end(prompt);
