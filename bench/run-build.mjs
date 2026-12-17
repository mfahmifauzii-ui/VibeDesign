// Menjalankan satu build lewat chatHandler (motor aktif di brain.json) tanpa UI, lalu mencetak biaya dari usage.json.
//   node bench/run-build.mjs "<nama project>" "<brief>" [--jalur penuh|menengah]
import fs from "node:fs";
const args = process.argv.slice(2); const name = args[0]; const brief = args[1];
const jalur = args.includes("--jalur") ? args[args.indexOf("--jalur") + 1] : null;
if (!name || !brief) { console.error('Pemakaian: node bench/run-build.mjs "<nama>" "<brief>" [--jalur x]'); process.exit(2); }
const { handler, chatHandler } = await import("../server/handler.mjs");
const act = (action, a) => new Promise((res) => { const req = { method: "POST", headers: { host: "x" }, on(e, f) { if (e === "data") f(JSON.stringify({ action, args: a })); if (e === "end") f(); } }; handler(req, { setHeader() {}, end(b) { res(JSON.parse(b)); } }); });
if (jalur) await act("brain.set", { jalur });
const sum = () => { try { const u = JSON.parse(fs.readFileSync("workspace/.harness/usage.json", "utf8")); let c = 0, r = 0; for (const day of Object.values(u)) for (const e of Object.values(day)) { c += e.cost; r += e.runs; } return { c, r }; } catch { return { c: 0, r: 0 }; } };
const before = sum();
const pr = await act("projects.create", { name }); const id = pr.data.id || pr.data.project?.id;
const t0 = Date.now(); let tools = 0, done = null; const hist = {};
await new Promise((resolve) => {
  const req = { method: "POST", headers: { host: "x" }, on(e, f) { if (e === "data") f(JSON.stringify({ prompt: brief, project: id, reset: true })); if (e === "end") f(); } };
  chatHandler(req, { setHeader() {}, statusCode: 200, on() {}, write: (l) => { const o = JSON.parse(l); if (o.t === "tool") { tools++; hist[o.name] = (hist[o.name] || 0) + 1; } if (o.t === "done") done = o; }, end: resolve });
});
const after = sum();
console.log(JSON.stringify({ id, menit: +((Date.now() - t0) / 60000).toFixed(1), tools, hist, biayaUSD: +(after.c - before.c).toFixed(2), runs: after.r - before.r, error: done?.isError || false }));
console.log((done?.text || "").slice(0, 1500));
