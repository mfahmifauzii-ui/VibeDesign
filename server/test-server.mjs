// Tes server: project, migrasi, file, pratinjau, brain, prompt sistem, gerbang proses. Tanpa jaringan dan tanpa biaya.
// Jalankan: node server/test-server.mjs . Memakai .test-workspace/, tidak menyentuh workspace/ milik pengguna.
import http from "node:http";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const WS = path.resolve(".test-workspace");
fs.rmSync(WS, { recursive: true, force: true });
process.env.VIBE_WORKSPACE = WS;
process.env.VIBE_ENV_FILE = path.join(WS, "test.env"); // tes tidak boleh menyentuh .env asli
process.env.CLAUDE_BIN = "claude-bin-yang-tidak-ada"; // tes tidak boleh memakai kuota Claude: hanya memeriksa penyusunan argumen dan jalur galat

// Fixture workspace versi lama (satu project di root) untuk tes migrasi.
fs.mkdirSync(path.join(WS, ".harness"), { recursive: true });
fs.mkdirSync(path.join(WS, "design-system", "lama"), { recursive: true });
fs.writeFileSync(path.join(WS, "landing.html"), "<html>lama</html>");
fs.writeFileSync(path.join(WS, "design-system", "lama", "tokens.css"), ":root{--color-primary:#111;}");
fs.writeFileSync(path.join(WS, "design-system", "lama", "MASTER.md"), "- Project: Kopi Lama\n");
fs.writeFileSync(path.join(WS, ".harness", "records.json"), JSON.stringify({ "designharness-messages": [{ id: "r1", value: { id: "m1", text: "halo lama" } }], "designharness-settings": [{ id: "r2", value: { key: "theme" } }] }));

const { handler, chatHandler, parseFeedbackReply, systemPrompt, allowedFor, vdjRequired, vdjFileProblems, vdjRescueStray, previewHandler, vdjTarget, parseCriticReply, criticProblems } = await import("./handler.mjs");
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
// --- brain (hanya Claude)
const bg = (await act("brain.get")).data;
assert.equal(bg.model, "claude-sonnet-5-5"); assert.equal(bg.effort, "low"); assert.equal(bg.provider, undefined, "provider lain masih ada");
assert.equal((await act("brain.set", { effort: "high", model: "claude-opus-5-5" })).data.model, "claude-opus-5-5");
assert.match((await act("brain.set", { effort: "ultra" })).error, /Effort/);
assert.match((await act("brain.set", { model: "model dengan spasi" })).error, /tidak valid/);
assert.equal((await act("brain.get", {})).data.jalur, "menengah", "jalur default harus menengah");
assert.equal((await act("brain.set", { jalur: "menengah" })).data.jalur, "menengah");
assert.match((await act("brain.set", { jalur: "kilat" })).error, /Jalur/);
assert.equal((await act("brain.set", { jalur: "penuh" })).data.jalur, "penuh");

// --- gambar AI (Cloudflare): banyak akun berurutan, token tidak dikirim balik, estimasi Neurons
const im0 = (await act("image.get")).data;
assert.deepEqual(im0.accounts, []); assert.equal(im0.steps, 1); assert.equal(im0.failover, true);
assert.deepEqual(im0.estimate.filter((e) => [1, 2, 4].includes(e.steps)).map((e) => e.neurons), [58, 96, 173]);
assert.match((await act("image.options", { steps: 9 })).error, /1 sampai 8/);
assert.equal((await act("image.options", { steps: 2, failover: false })).data.failover, false);
assert.match((await act("image.account.save", { accountId: "pendek", token: "x" })).error, /32 karakter/);
assert.match((await act("image.account.save", { accountId: "d0935d64fd68b7096367f1f282660bbe", token: "x y" })).error, /tidak valid/);
const A1 = "d0935d64fd68b7096367f1f282660bbe", A2 = "a".repeat(32);
await act("image.account.save", { label: "Utama", accountId: A1, token: "cfut_" + "a".repeat(30) + "WXYZ" });
const im2 = (await act("image.account.save", { label: "Cadangan", accountId: A2, token: "cfut_" + "b".repeat(30) + "1234" })).data;
assert.deepEqual(im2.accounts.map((a) => a.label), ["Utama", "Cadangan"]); assert.equal(im2.accounts[1].tokenHint, "1234");
assert.ok(!JSON.stringify(im2).includes("cfut_"), "token bocor ke respons");
assert.match((await act("image.account.save", { label: "Dobel", accountId: A1, token: "cfut_" + "c".repeat(30) })).error, /sudah ada/);
assert.deepEqual((await act("image.account.move", { index: 1, dir: -1 })).data.accounts.map((a) => a.label), ["Cadangan", "Utama"]);
assert.match((await act("image.account.move", { index: 0, dir: -1 })).error, /Tidak bisa/);
assert.equal((await act("image.account.save", { index: 0, label: "Ganti nama", accountId: A2 })).data.accounts[0].tokenHint, "1234", "mengubah tanpa token harus mempertahankan token lama");
assert.equal((await act("image.account.remove", { index: 0 })).data.accounts.length, 1);
assert.equal((await act("image.account.remove", { index: 0 })).data.accounts.length, 0);
assert.match((await act("gemini.models")).error, /tidak dikenal/, "action Gemini masih hidup");
assert.equal((await chat({ prompt: "x", project: "tidak-ada" })).at(-1).isError, true, "chat tanpa project valid harus ditolak");

// --- chat: argumen build dan grill tersusun, galat spawn dilaporkan (tanpa memanggil Claude sungguhan)
for (const mode of ["auto", "grill"]) {
  const evc = await chat({ prompt: "tes", reset: true, project: old.id, mode });
  assert.equal(evc.at(-1).isError, true); assert.match(evc.at(-1).text, /Tidak bisa menjalankan claude/, `jalur galat chat ${mode}`);
}
// --- upload file biner + pratinjau menyisipkan gambar lokal
const png = Buffer.from([137, 80, 78, 71, 1, 2, 3]).toString("base64");
assert.equal((await act("files.write", { project: old.id, path: "revamp/logo.png", content: png, encoding: "base64" })).data.ok, true);
assert.equal(fs.readFileSync(path.join(WS, old.id, "revamp", "logo.png")).length, 7);
assert.match((await act("files.write", { project: old.id, path: "../x.txt", content: "x" })).error, /luar project/);
await act("files.write", { project: old.id, path: "landing.html", content: '<img src="revamp/logo.png"><div style="background:url(revamp/logo.png)"></div><img src="https://x.test/a.png">' });
const pv = (await act("files.preview", { project: old.id })).data.content;
assert.equal((pv.match(/data:image\/png;base64,/g) || []).length, 2, "gambar lokal tidak disisipkan");
assert.ok(pv.includes("https://x.test/a.png"), "gambar remote ikut diubah");
assert.match((await act("files.write", { project: old.id, path: ".harness/project.json", content: "{}" })).error, /dilarang/, "upload tidak boleh menimpa metadata project");

// --- auto-learn: Setujui Desain butuh landing.html; tanpa claude (tes) gagal rapi dan tidak mengunci brain
assert.match((await act("learn.approve", { project: (await act("projects.create", { name: "Kosong" })).data.id })).error, /Belum ada desain/);
assert.match((await act("learn.approve", { project: old.id })).error, /claude/i);
assert.match((await act("learn.approve", { project: old.id })).error, /claude/i, "brain tetap terkunci setelah learn gagal");
assert.ok(systemPrompt([...vdjRequired(false), "vibe-feedback"], "workspace/p", false, false).includes("vibe-feedback/SKILL.md"), "prompt tidak menyuruh membaca feedback pengguna");
assert.ok(!systemPrompt(vdjRequired(false), "workspace/p", false, false).includes("vibe-feedback/SKILL.md"), "feedback dibaca walau skill dimatikan");
{ // Claude hanya membalas isi baru; hanya balasan berformat benar yang boleh sampai ke disk
  const good = "---\nname: vibe-feedback\ndescription: x\n---\n\n## Lakukan\n- hero besar (x1; sumber: A, 2026-12-09: minta hero lebih besar)\n\n## Hindari\n(belum ada)\n";
  const ok = parseFeedbackReply("```skill\n" + good + "```\nRINGKAS: hero besar disukai");
  assert.equal(ok.summary, "hero besar disukai"); assert.ok(ok.content.includes("hero besar"));
  for (const bad of ["Aku belum bisa menulis karena izin ditolak", "```skill\n# kosong\n```", "```skill\n" + good.replace("## Hindari", "## Lain") + "```", "```skill\n" + good.replace("name: vibe-feedback", "name: lain") + "```"]) assert.equal(parseFeedbackReply(bad), null, "balasan salah format lolos");
}

// --- lampiran video di chat: server membuat lembar frame (dilewati bila ffmpeg tidak ada)
{
  const { spawnSync } = await import("node:child_process");
  if (!spawnSync("ffmpeg", ["-version"]).error) {
    const vid = path.join(WS, old.id, "uploads", "v.mp4"); fs.mkdirSync(path.dirname(vid), { recursive: true });
    spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=size=320x240:rate=10", "-t", "2", vid]);
    const vs = (await act("files.videoSheet", { project: old.id, path: "uploads/v.mp4" })).data;
    assert.equal(vs.path, "uploads/v-frames.png"); assert.ok(fs.existsSync(path.join(WS, old.id, vs.path)));
  } else console.log("SKIP files.videoSheet (ffmpeg tidak ada)");
}

// --- prompt sistem: jalur, grill = sistem Pocock tanpa tool tulis
assert.equal((await act("brain.set", { jalur: "flagship" })).data.jalur, "flagship");
assert.equal((await act("brain.set", { jalur: "penuh" })).data.jalur, "penuh");
const gp = systemPrompt(["vdj"], "workspace/p", true);
for (const w of ["FRONTIER", "POHON KEPUTUSAN", "ronde", "recommended", "done", "tidak dibatasi 4"]) assert.ok(gp.includes(w), `prompt grill tidak memuat ${w}`);
const ga = allowedFor("workspace/p", path.join(WS, "p"), true), ba = allowedFor("workspace/p", path.join(WS, "p"), false);
assert.ok(!ga.some((x) => /^(Write|Edit)/.test(x)), "grill boleh menulis file");
assert.ok(ga.includes("WebSearch") && ga.includes("WebFetch"), "grill tidak boleh meneliti");
assert.ok(ba.includes("Bash(npm:*)") && ba.includes("Bash(node:*)") && !ga.some((x) => x.startsWith("Bash(npm")), "npm/node hanya untuk build");


// --- prompt vdj, izin alat, gerbang berkas, pratinjau situs
assert.match((await act("skills.toggle", { id: "vdj-ui", on: false })).error, /selalu aktif/, "skill vdj harus inti");
const vs = ["vdj", "vdj-research", "vdj-ux", "vdj-ui", "vdj-jury"];
const vfull = systemPrompt(vs, "workspace/p", false, true, "penuh", "vdj");
assert.ok(vfull.includes("vdj-research") && vfull.includes("landing.html") && vfull.includes("lint.mjs") && vfull.includes("kritikus independen"), "prompt vdj penuh kurang langkah");
assert.ok(!vfull.includes("scan.py") && !vfull.includes("MASTER.md") && !vfull.includes("search.py"), "prompt vdj masih menyebut gerbang dk");
const vmid = systemPrompt(vs, "workspace/p", false, true, "menengah", "vdj");
assert.ok(vmid.includes("JALUR MENENGAH") && !vmid.includes("SERVER menjalankan kritikus"), "jalur menengah vdj harus melewati juri");
assert.ok(systemPrompt(vs, "workspace/p", false, false, "penuh", "vdj").includes("REVISI RINGAN") && systemPrompt(vs, "workspace/p", false, false, "penuh", "vdj").includes(".vdj/design.md"));
assert.ok(systemPrompt(vs, "workspace/p", false, true, "flagship", "vdj").includes("JALUR FLAGSHIP"));
const vg = systemPrompt(vs, "workspace/p", true, true, "penuh", "vdj");
assert.ok(vg.includes("industri.mjs") && !vg.includes("sitescan.py URL"), "grill vdj harus memakai alat riset vdj");
const va = allowedFor("workspace/p", path.join(WS, "p"), false, "vdj"), vga = allowedFor("workspace/p", path.join(WS, "p"), true, "vdj");
assert.ok(va.some((x) => x.includes("Write(workspace/p/**)")) && va.includes("Bash(node:*)") && !va.some((x) => x.includes("scan.py")), "izin build vdj salah");
assert.ok(!vga.some((x) => x.startsWith("Write") || x.startsWith("Edit") || x === "Bash(node:*)") && vga.some((x) => x.includes("industri.mjs")), "grill vdj tidak boleh menulis");
assert.deepEqual(vdjRequired(false), ["vdj", "vdj-research", "vdj-ui"]);
assert.ok(vdjRequired(true).includes("vdj-ux"));
const vd = path.join(WS, "vproj"); fs.mkdirSync(path.join(vd, ".vdj"), { recursive: true });
assert.equal(vdjFileProblems(vd, "penuh", true).length, 2, "proyek kosong harus melaporkan research dan design");
assert.equal(vdjFileProblems(vd, "menengah", true).length, 2);
assert.equal(vdjFileProblems(vd, "penuh", false).length, 0, "revisi tidak menuntut berkas build pertama");
fs.writeFileSync(path.join(vd, ".vdj", "research.md"), ["a","b","c","d","e","f"].join(String.fromCharCode(10)));
assert.equal(vdjFileProblems(vd, "penuh", true).filter((x) => x.includes("Fakta klien")).length, 1, "research tanpa Fakta klien harus ditolak");
fs.writeFileSync(path.join(vd, ".vdj", "research.md"), ["a","b","c","d","e","Fakta klien: tidak ada (klien fiktif)"].join(String.fromCharCode(10))); fs.writeFileSync(path.join(vd, ".vdj", "design.md"), Array.from({ length: 12 }, (_, i) => "baris " + i).join(String.fromCharCode(10)));
assert.deepEqual(vdjFileProblems(vd, "penuh", true), [], "berkas lengkap harus lolos");
// penyelamat berkas nyasar (brain cd ke research/ lalu menulis path relatif)
const rs = path.join(WS, "rproj"); fs.mkdirSync(path.join(rs, "research", "workspace", "rproj", ".vdj"), { recursive: true });
fs.writeFileSync(path.join(rs, "research", "workspace", "rproj", ".vdj", "research.md"), "isi");
assert.deepEqual(vdjRescueStray(rs, "workspace/rproj"), [".vdj/research.md"], "berkas nyasar harus dipindah");
assert.equal(fs.readFileSync(path.join(rs, ".vdj", "research.md"), "utf8"), "isi");
assert.deepEqual(vdjRescueStray(rs, "workspace/rproj"), [], "tidak menimpa berkas yang sudah ada");
// gerbang pola beranda operate
fs.writeFileSync(path.join(vd, ".vdj", "territory.json"), JSON.stringify({ mode: "operate", pola: "kunci" }));
assert.equal(vdjFileProblems(vd, "penuh", true).length, 1, "pola undian yang tidak dipakai harus ditolak");
fs.mkdirSync(path.join(vd, "css"), { recursive: true }); fs.writeFileSync(path.join(vd, "css", "pola.css"), ".p-kunci{}"); fs.writeFileSync(path.join(vd, "landing.html"), '<div class="p-kunci"></div>');
assert.deepEqual(vdjFileProblems(vd, "penuh", true), [], "pola dipakai harus lolos");
fs.rmSync(path.join(vd, "css"), { recursive: true }); fs.rmSync(path.join(vd, "landing.html"));
fs.appendFileSync(path.join(vd, ".vdj", "design.md"), "\nPola undian: menyimpang karena isi spasial");
assert.deepEqual(vdjFileProblems(vd, "penuh", true), [], "alasan menyimpang harus lolos");
// gerbang font: territory persuade tanpa font.json ditolak, lolos bila font.json ada atau ada alasan menyimpang
const dzOri = fs.readFileSync(path.join(vd, ".vdj", "design.md"), "utf8"); fs.writeFileSync(path.join(vd, ".vdj", "design.md"), dzOri.replace(/menyimpang/gi, "berbeda"));
fs.writeFileSync(path.join(vd, ".vdj", "territory.json"), JSON.stringify({ mode: "persuade" }));
assert.equal(vdjFileProblems(vd, "penuh", true).length, 2, "persuade tanpa font.json dan layout.json harus ditolak (dua masalah)");
fs.writeFileSync(path.join(vd, ".vdj", "font.json"), JSON.stringify({ id: "x" }));
assert.equal(vdjFileProblems(vd, "penuh", true).length, 1, "persuade tanpa layout.json harus ditolak");
fs.writeFileSync(path.join(vd, ".vdj", "layout.json"), JSON.stringify({ referensi: [] }));
assert.deepEqual(vdjFileProblems(vd, "penuh", true), [], "font.json ada harus lolos");
fs.rmSync(path.join(vd, ".vdj", "font.json")); fs.rmSync(path.join(vd, ".vdj", "layout.json"));
fs.writeFileSync(path.join(vd, ".vdj", "design.md"), dzOri);
fs.rmSync(path.join(vd, ".vdj", "territory.json"));
// pratinjau situs vdj: sajikan folder project, tolak folder titik dan ekstensi non-statis
const vpj = (await act("projects.create", { name: "Situs Vdj" })).data.id; const vpdir = path.join(WS, vpj);
fs.mkdirSync(path.join(vpdir, "img"), { recursive: true }); fs.mkdirSync(path.join(vpdir, ".vdj"), { recursive: true });
fs.writeFileSync(path.join(vpdir, "landing.html"), "<html>vdj</html>"); fs.writeFileSync(path.join(vpdir, "img", "a.png"), "PNG"); fs.writeFileSync(path.join(vpdir, ".vdj", "design.md"), "rahasia"); fs.writeFileSync(path.join(vpdir, "notes.md"), "x");
const vpv = (url) => { let r = { code: 0, body: "" }; previewHandler({ method: "GET", url }, { setHeader() {}, set statusCode(c) { r.code = c; }, get statusCode() { return r.code; }, end(b) { r.body += b || ""; }, write(b) { r.body += b; }, on() {}, once() {}, emit() {}, writableEnded: false }); return r; };
assert.equal(vpv(`/${vpj}/_vabc/site/landing.html`).code, 200, "landing.html situs harus tersaji");
assert.equal(vpv(`/${vpj}/_vabc/site/img/a.png`).code, 200);
assert.equal(vpv(`/${vpj}/_vabc/site/.vdj/design.md`).code, 404, "folder titik tidak boleh tersaji");
assert.equal(vpv(`/${vpj}/_vabc/site/notes.md`).code, 404, "ekstensi non-statis tidak boleh tersaji");
assert.equal(vpv(`/${vpj}/_vabc/site/../../x.html`).code, 404);
const vdd = (await act("projects.list")).data.projects.find((x) => x.id === vpj);
assert.ok(vdd, "proyek vdj terdaftar");

// --- target lint vdj: app/dist bila ada, selain itu landing.html; prompt memberi tahu brain
assert.equal(vdjTarget("workspace/q", path.join(WS, "belum-ada")), "workspace/q/landing.html");
fs.mkdirSync(path.join(vd, "app", "dist"), { recursive: true }); fs.writeFileSync(path.join(vd, "app", "dist", "index.html"), "<html></html>");
assert.equal(vdjTarget("workspace/vproj", vd), "workspace/vproj/app/dist", "proyek app harus diperiksa lewat app/dist");
assert.ok(systemPrompt(vs, "workspace/p", false, true, "penuh", "vdj").includes("app/dist") && systemPrompt(vs, "workspace/p", false, true, "penuh", "vdj").includes("jangan membuat landing.html tiruan"));

{ const { spawnSync } = await import("node:child_process"); const r = spawnSync(process.execPath, [".claude/skills/vdj/scripts/ref.mjs", "--lint"], { encoding: "utf8" }); assert.equal(r.status, 0, "tautan referensi skill harus utuh: " + r.stdout); }
// --- kit.mjs: salinan kit tanpa cp, pola operate terpasang, app.js demo dibuang
{ const { spawnSync } = await import("node:child_process"); const os = await import("node:os"); const d = fs.mkdtempSync(path.join(os.tmpdir(), "vdj-kit-")); fs.mkdirSync(path.join(d, ".vdj")); fs.writeFileSync(path.join(d, ".vdj", "territory.json"), JSON.stringify({ mode: "operate", pola: "kunci" }));
  const r = spawnSync(process.execPath, [".claude/skills/vdj-ux/scripts/kit.mjs", "cms", d], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr);
  const h = fs.readFileSync(path.join(d, "landing.html"), "utf8"); assert.ok(h.includes("p-kunci") && h.includes("view-pengaturan") && !h.includes('id="tabs"'), "kerangka pola terpasang, demo tabs dibuang");
  assert.ok(fs.existsSync(path.join(d, "css", "pola.css")) && fs.existsSync(path.join(d, "js", "pola.js")) && !fs.existsSync(path.join(d, "pola")), "css/js pola ikut, folder pola tidak");
  assert.ok(!fs.readFileSync(path.join(d, "js", "app.js"), "utf8").includes("UI.table"), "app.js tanpa tabel demo"); fs.rmSync(d, { recursive: true, force: true }); }
// --- tangkapan keadaan punya jatah sendiri; vonis A/B
{ const { capShots } = await import("./vdj.mjs"); const biasa = ["", "a-", "b-"].flatMap((r) => [1280, 390].flatMap((w) => [1, 2, 3].map((i) => `${r}${w}-s${i}.png`)));
  const k = capShots([...biasa, "keadaan-dialog-1280-s1.png", "keadaan-dialog-390-s1.png", "keadaan-kosong-390-s1.png"], 12); assert.ok(k.has("keadaan-dialog-390-s1.png") && k.has("keadaan-kosong-390-s1.png") && k.size === 14, "keadaan tidak boleh tergusur: " + [...k]); }
{ const { ringkas, vonis, gabung } = await import("../bench/ab.mjs"); const mk = (v) => ringkas(v.map((total) => ({ brief: "x", total }))).x;
  assert.equal(vonis(mk([6, 6.1, 5.9]), mk([7, 7.1, 6.9])), "B lebih baik"); assert.equal(vonis(mk([6, 7, 6.5]), mk([6.6, 7.1, 6.2])), "dalam derau"); assert.equal(vonis(mk([6]), mk([9])), "belum cukup sampel");
  assert.equal(gabung({ x: mk([6, 6.1, 5.9]), y: mk([7, 7.1, 6.9]) }, { x: mk([7, 7.1, 6.9]), y: mk([8, 8.1, 7.9]) }).vonis, "B lebih baik"); assert.equal(gabung({ x: mk([6]) }, { x: mk([9]) }).vonis, "belum cukup sampel"); }
// --- kritikus independen: parsing balasan, ambang, perbaikan
const reply = ["Bacaan ide: CMS meja redaksi.", "Total: 6.2", "Design: 6 | a.png | x", "Usability: 6 | b.png | y", "Creativity: 6 | c.png | z", "Content: 8 | d.png | w", "Tes cepat: a) ya", "Perbaikan:", "1. [Usability] artikel-390-s1.png: tabel dipotong", "2. [Design] 1280-s1.png: kartu seragam"].join(String.fromCharCode(10));
const pc = parseCriticReply(reply);
assert.equal(pc.total, 6.2); assert.deepEqual(pc.scores, { design: 6, usability: 6, creativity: 6, content: 8 }); assert.equal(pc.fixes.length, 2);
assert.equal(parseCriticReply("ngawur tanpa format"), null);
{ const { capShots } = await import("./vdj.mjs"); const mk = (rs, c) => rs.flatMap((r) => [1280, 390].flatMap((w) => Array.from({ length: c }, (_, i) => `${r}${w}-s${i + 1}.png`)));
  assert.equal(capShots(mk([""], 7), 16).size, 14, "halaman tunggal tetap utuh"); const k = capShots(mk(["", "a-", "b-", "c-", "d-"], 4), 16); assert.equal(k.size, 16); assert.ok(k.has("a-1280-s1.png") && k.has("d-390-s1.png"), "tiap rute punya wakil"); }
assert.equal(parseCriticReply(reply.replace("Total: 6.2", "**Total:** 7,4")).total, 7.4, "markdown tebal dan koma desimal harus terbaca");
assert.ok(criticProblems(pc, "penuh").length > 0, "total 6.2 di bawah ambang penuh 6.5 harus memicu perbaikan");
assert.ok(criticProblems({ ...pc, total: 6.4 }, "penuh").length > 0 && criticProblems({ ...pc, total: 6.6 }, "penuh").length === 0, "ambang penuh 6.5");
const po = criticProblems({ ...pc, total: 6.0, scores: { Design: 7, Usability: 5.5, Creativity: 8, Content: 7 }, fixes: ["1. [Design] a", "2. [Creativity] b", "3. [Usability] c"] }, "penuh");
assert.ok(po.findIndex((x) => x.includes("[Usability]")) < po.findIndex((x) => x.includes("[Design]")), "temuan kriteria terendah harus diurut paling awal");
assert.ok(criticProblems({ ...pc, total: 7.0 }, "flagship").length > 0, "total 7.0 belum cukup untuk flagship (7.5)");
assert.ok(criticProblems({ ...pc, total: 8, scores: { ...pc.scores, content: 4 } }, "penuh").length > 0, "kriteria < 5 harus memicu perbaikan");
await new Promise((r) => setTimeout(r, 400)); // biarkan aliran file pratinjau selesai sebelum workspace uji dihapus
// --- lint: pola "buatan AI" (WARN, bukan FAIL). Butuh Chrome; dilewati bila tidak ada.
{
  const { spawnSync } = await import("node:child_process");
  const dir = path.join(WS, "lint-pola"); fs.mkdirSync(dir, { recursive: true });
  const lint = (nama, isi) => { const f = path.join(dir, nama); fs.writeFileSync(f, `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{margin:0;font:16px sans-serif;background:#fff;color:#111}section{padding:24px}@media (prefers-reduced-motion:reduce){*{animation:none}}</style>${isi}`); const r = spawnSync(process.execPath, [".claude/skills/vdj-ui/scripts/lint.mjs", f, "--json"], { encoding: "utf8", timeout: 120000 }); try { return JSON.parse(r.stdout); } catch { return null; } };
  const pola = ["faq-akordeon", "langkah-bernomor", "font-pasaran", "gelap-penuh", "garis-aksen"];
  const kena = lint("kena.html", `<style>body{background:#0c0c0e;color:#bbb}h1{font-family:'Space Grotesk',sans-serif}.k{border-top:3px solid #c8f031;padding:12px}.sp{height:1200px}</style><h1>Judul</h1><section><p><span>01</span> Pilih</p><p><span>02</span> Bayar</p><p><span>03</span> Terima</p><p>Teks isi satu yang cukup panjang.</p><p>Teks isi dua yang cukup panjang.</p><p>Teks isi tiga yang cukup panjang.</p><div class="k"><h3>Kartu</h3><p>Isi kartu di sini.</p></div></section><div class="sp"></div><section><h2>Pertanyaan</h2><details><summary>Satu?</summary>a</details><details><summary>Dua?</summary>b</details><details><summary>Tiga?</summary>c</details></section>`);
  if (kena) {
    for (const c of pola) assert.ok(kena.some((x) => x.code === c && x.level === "WARN"), "lint harus WARN " + c);
    const bersih = lint("bersih.html", `<h1>Judul</h1><section><p>Harga 3 kg kopi dan 2 bonus.</p><table><tr><td>1</td></tr><tr><td>2</td></tr><tr><td>3</td></tr></table><div style="border-top:2px solid #ddd"><h3>Pemisah abu</h3></div></section>`);
    assert.deepEqual(bersih.filter((x) => pola.includes(x.code)).map((x) => x.code), [], "halaman bersih tidak boleh kena pola AI");
  } else console.log("tes lint dilewati: Chrome tidak tersedia");
}
// --- undian font tidak menawarkan font yang ditegur lint (font-pasaran)
{
  const { spawnSync } = await import("node:child_process");
  const tags = ["kesehatan", "kuliner", "saas", "teknologi", "fintech", "agensi", "umkm", "alam", "fashion", "musik"];
  for (const t of tags) for (let k = 0; k < 3; k++) {
    const r = spawnSync(process.execPath, [".claude/skills/vdj-ui/scripts/font.mjs", "pair", "--brief", t, "--industri", t, "--n", "8", "--reroll", String(k)], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const kena = r.stdout.split("\n").filter((l) => /^\s+display:/.test(l) && /Space Grotesk|Instrument Serif|Fraunces|Bricolage Grotesque|Sora|Young Serif|Syne|Bodoni/.test(l));
    assert.deepEqual(kena, [], `undian font ${t} menawarkan font pasaran`);
  }
}
console.log("OK semua tes lolos");
fs.rmSync(WS, { recursive: true, force: true });
