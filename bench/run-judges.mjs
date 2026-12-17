// Menilai semua entri secara buta (label acak), 3 paralel. Peta label -> peserta disimpan terpisah dan tidak diberikan ke juri.
import fs from "node:fs"; import crypto from "node:crypto"; import { spawn } from "node:child_process";
const vdj = { operate: "workspace/bench-cms-vdj-x5fe/landing.html", persuade: "workspace/bench-biaya-landing-igwt/landing.html", experience: "workspace/bench-experience-vdj-o19s/landing.html" };
const entries = [];
for (const b of ["operate", "persuade", "experience"]) for (const w of ["vdj", "baseline", "uupm", "impeccable", "awwwards"]) entries.push({ brief: b, who: w, target: w === "vdj" ? vdj[b] : `bench/arena/${b}/${w}/index.html`, label: crypto.randomBytes(3).toString("hex") });
fs.mkdirSync("bench/hasil", { recursive: true }); fs.writeFileSync("bench/hasil/_peta.json", JSON.stringify(entries, null, 1));
let i = 0; const res = [];
const worker = async () => { while (i < entries.length) { const e = entries[i++]; await new Promise((ok) => { const c = spawn(process.execPath, ["bench/judge.mjs", e.target, "--label", e.label, "--out", `bench/hasil/${e.label}.json`], { stdio: ["ignore", "pipe", "pipe"] }); let o = ""; c.stdout.on("data", (d) => (o += d)); c.on("close", () => { res.push({ ...e, out: o.trim() }); console.log(e.brief, e.who, o.trim()); ok(); }); }); } };
await Promise.all([worker(), worker(), worker()]);
