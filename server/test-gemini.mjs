// Tes server: brain Gemini (server Gemini palsu), project, migrasi. Tanpa jaringan dan tanpa biaya.
// Jalankan: node server/test-gemini.mjs . Memakai .test-workspace/, tidak menyentuh workspace/ milik pengguna.
import http from "node:http";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const WS = path.resolve(".test-workspace");
fs.rmSync(WS, { recursive: true, force: true });
process.env.VIBE_WORKSPACE = WS;
process.env.GEMINI_RETRY_MS = "10";

// Fixture workspace versi lama (satu project di root) untuk tes migrasi.
fs.mkdirSync(path.join(WS, ".harness"), { recursive: true });
fs.mkdirSync(path.join(WS, "design-system", "lama"), { recursive: true });
fs.writeFileSync(path.join(WS, "landing.html"), "<html>lama</html>");
fs.writeFileSync(path.join(WS, "design-system", "lama", "tokens.css"), ":root{--color-primary:#111;}");
fs.writeFileSync(path.join(WS, "design-system", "lama", "MASTER.md"), "- Project: Kopi Lama\n");
fs.writeFileSync(path.join(WS, ".harness", "records.json"), JSON.stringify({ "designharness-messages": [{ id: "r1", value: { id: "m1", text: "halo lama" } }], "designharness-settings": [{ id: "r2", value: { key: "theme" } }] }));

const KEY = "AIzaTESTKEY_0123456789abcdef";
const seen = [];
const mock = http.createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c));
  req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (req.headers["x-goog-api-key"] !== KEY) { res.statusCode = 403; return res.end(JSON.stringify({ error: { message: "API key not valid" } })); }
    if (req.url.startsWith("/v1beta/models?")) return res.end(JSON.stringify({ models: [{ name: "models/gemini-2.5-flash", displayName: "Gemini 2.5 Flash", supportedGenerationMethods: ["generateContent"] }, { name: "models/embedding-001", supportedGenerationMethods: ["embedContent"] }] }));
    if (globalThis.__fail503 > 0) { globalThis.__fail503--; res.statusCode = 503; return res.end(JSON.stringify({ error: { message: "high demand" } })); }
    const body = JSON.parse(b); seen.push(body);
    const P = body.systemInstruction.parts[0].text.match(/Folder project ini: (\S+)\//)[1]; // folder project dari prompt sistem
    const step = body.contents.filter((c) => c.parts.some((p) => p.functionResponse)).length;
    const parts = [
      [{ functionCall: { name: "write_file", args: { path: `${P}/landing.html`, content: "<html>ok</html>" } } }, { functionCall: { name: "write_file", args: { path: "../evil.txt", content: "x" } } }, { functionCall: { name: "write_file", args: { path: `.test-workspace/${process.env.OTHER_ID}/landing.html`, content: "x" } } }, { functionCall: { name: "read_file", args: { path: ".claude/skills/dk-core/SKILL.md" } } }, { functionCall: { name: "run_script", args: { script: "scan", args: ["--out", "C:/Windows/x"] } } }],
      [{ text: "Landing dibuat." }],
    ][Math.min(step, 1)];
    res.end(JSON.stringify({ candidates: [{ content: { role: "model", parts } }] }));
  });
});
await new Promise((r) => mock.listen(0, "127.0.0.1", r));
process.env.GEMINI_BASE = `http://127.0.0.1:${mock.address().port}`;

const { handler, chatHandler } = await import("./handler.mjs");
const act = (action, args = {}) => new Promise((resolve) => {
  const req = { method: "POST", headers: { host: "x" }, on(e, f) { if (e === "data") f(JSON.stringify({ action, args })); if (e === "end") f(); } };
  handler(req, { setHeader() {}, end(b) { resolve(JSON.parse(b)); } });
});
const chat = (payload) => new Promise((resolve) => {
  const out = [];
  const req = { method: "POST", headers: { host: "x" }, on(e, f) { if (e === "data") f(JSON.stringify(payload)); if (e === "end") f(); } };
  chatHandler(req, { setHeader() {}, statusCode: 200, on() {}, write: (l) => out.push(JSON.parse(l)), end: () => resolve(out.length ? out : [{ t: "done", isError: true, text: "kosong" }]) });
});

// --- migrasi workspace lama
const list0 = (await act("projects.list")).data.projects;
assert.equal(list0.length, 1, "migrasi harus membuat satu project");
const old = list0[0];
assert.equal(old.id, "proyek-pertama"); assert.equal(old.name, "Kopi Lama"); assert.equal(old.hasLanding, true);
assert.ok(!fs.existsSync(path.join(WS, "landing.html")), "file lama masih di root");
assert.equal((await act("records.list", { collection: "designharness-messages", project: old.id })).data.records[0].value.text, "halo lama");
assert.equal((await act("records.list", { collection: "designharness-settings" })).data.records.length, 1, "setting global ikut hilang");

// --- project: buat, daftar, isolasi, rename, hapus
const created = (await act("projects.create", { name: "Klinik Gigi Medan" })).data;
assert.match(created.id, /^klinik-gigi-medan-[a-z0-9]{4}$/);
assert.match((await act("projects.create", { name: "  " })).error, /wajib/);
await act("records.create", { collection: "designharness-messages", project: created.id, value: { text: "pesan klinik" } });
assert.equal((await act("records.list", { collection: "designharness-messages", project: created.id })).data.records.length, 1);
assert.equal((await act("records.list", { collection: "designharness-messages", project: old.id })).data.records.length, 1, "pesan bocor antar project");
assert.match((await act("files.read", { project: created.id, path: "../proyek-pertama/landing.html" })).error, /luar project/, "baca lintas project lolos");
assert.match((await act("files.list", { project: "../etc" })).error, /tidak valid/);
assert.match((await act("files.list", { project: "tidak-ada" })).error, /tidak ditemukan/);
assert.equal((await act("projects.rename", { id: created.id, name: "Klinik Baru" })).data.name, "Klinik Baru");
assert.match((await act("projects.delete", { id: created.id, confirm: "salah" })).error, /Konfirmasi/);
assert.equal((await act("projects.delete", { id: created.id, confirm: created.id })).data.ok, true);
assert.ok(!fs.existsSync(path.join(WS, created.id)), "folder project belum terhapus");

const other = (await act("projects.create", { name: "Lain" })).data; process.env.OTHER_ID = other.id;
// --- daftar berhalaman
for (const n of ["A", "B", "C"]) await act("projects.create", { name: n });
const pg1 = (await act("projects.list", { offset: 0, limit: 2 })).data, pg3 = (await act("projects.list", { offset: 4, limit: 2 })).data;
assert.equal(pg1.total, 5); assert.equal(pg1.projects.length, 2); assert.equal(pg3.projects.length, 1);
assert.notEqual(pg1.projects[0].id, pg3.projects[0].id);
assert.equal((await act("projects.get", { id: other.id })).data.name, "Lain");
// --- brain + Gemini
assert.equal((await act("brain.get")).data.model, "claude-sonnet-5-5");
assert.equal((await act("brain.get")).data.effort, "medium");
assert.match((await act("brain.set", { provider: "gemini" })).error, /API key/);
assert.match((await act("gemini.setKey", { key: "AIzaWRONGKEY_0123456789abcdefg" })).error, /not valid/);
assert.match((await act("gemini.setKey", { key: "AQ.Ab8RN6WRONGKEY0123456789abcdef" })).error, /not valid/, "key berformat AQ. ditolak sebelum sampai ke Google");
assert.match((await act("gemini.setKey", { key: "ada spasi di dalam key ini" })).error, /spasi/);
const set = await act("gemini.setKey", { key: KEY });
assert.equal(set.data.gemini.last4, "cdef"); assert.ok(!JSON.stringify(set).includes(KEY), "key bocor ke klien");
assert.equal((await act("gemini.models")).data.models.length, 1);
await act("brain.set", { provider: "gemini", model: "gemini-2.5-flash", effort: "high" });
assert.equal((await act("brain.set", { effort: "ultra" })).error?.includes("Effort"), true);

assert.equal((await chat({ prompt: "x", project: "tidak-ada" })).at(-1).isError, true, "chat tanpa project valid harus ditolak");
const ev = await chat({ prompt: "Bikinin landing kopi", reset: true, project: old.id });
const tools = ev.filter((e) => e.t === "tool").map((e) => e.label);
assert.equal(ev.at(-1).text, "Landing dibuat."); assert.equal(ev.at(-1).isError, false);
assert.equal(tools.length, 5);
assert.equal(fs.readFileSync(path.join(WS, old.id, "landing.html"), "utf8"), "<html>ok</html>");
assert.ok(!fs.existsSync("evil.txt"), "tulis di luar project lolos");
assert.ok(!fs.existsSync(path.join(WS, other.id, "landing.html")), "tulis ke project lain lolos");
const resp = seen[1].contents.at(-1).parts.map((p) => p.functionResponse.response);
assert.ok(resp[0].result, "write ke folder project gagal");
assert.match(resp[1].error, /workspace/, "path luar tidak ditolak");
assert.match(resp[2].error, /workspace/, "tulis ke project lain tidak ditolak");
assert.ok(resp[3].result.includes("name: dk-core"), "baca skill gagal");
assert.match(resp[4].error, /ditolak/, "argumen path luar tidak ditolak");
assert.equal(seen[0].generationConfig.thinkingConfig.thinkingBudget, 24576, "effort high -> budget");
assert.ok(!JSON.stringify(seen).includes(KEY), "key ikut terkirim ke dalam isi permintaan");

// --- Google sibuk: sekali 503 -> berhasil setelah coba ulang; terus-menerus 503 -> gagal tapi riwayat tersimpan
globalThis.__fail503 = 1;
const evRetry = await chat({ prompt: "lagi", reset: true, project: old.id });
assert.ok(evRetry.some((e) => e.t === "think" && /sibuk/.test(e.text)), "tidak ada coba ulang");
assert.equal(evRetry.at(-1).isError, false);
globalThis.__fail503 = 99;
const evFail = await chat({ prompt: "gagal terus", reset: true, project: old.id });
assert.equal(evFail.at(-1).isError, true); assert.match(evFail.at(-1).text, /high demand/);
const hist = JSON.parse(fs.readFileSync(path.join(WS, old.id, ".harness", "gemini-history.json"), "utf8"));
assert.match(hist.at(-1).parts[0].text, /Terputus/, "riwayat tidak disimpan saat gagal");
globalThis.__fail503 = 0;
await act("gemini.clearKey");
assert.equal((await act("brain.get")).data.provider, "claude");
console.log("OK semua tes lolos");
mock.close();
fs.rmSync(WS, { recursive: true, force: true });
