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

const { handler, chatHandler, parseFeedbackReply, systemPrompt, allowedFor, REQUIRED_SKILLS, REQUIRED_SKILLS_MENENGAH, requiredReads, runScan, vdjRequired, vdjFileProblems, previewHandler, vdjTarget, parseCriticReply, criticProblems } = await import("./handler.mjs");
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
assert.equal(bg.model, "claude-sonnet-5-5"); assert.equal(bg.effort, "medium"); assert.equal(bg.provider, undefined, "provider lain masih ada");
assert.equal((await act("brain.set", { effort: "high", model: "claude-opus-5-5" })).data.model, "claude-opus-5-5");
assert.match((await act("brain.set", { effort: "ultra" })).error, /Effort/);
assert.match((await act("brain.set", { model: "model dengan spasi" })).error, /tidak valid/);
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
assert.ok(systemPrompt([...REQUIRED_SKILLS, "vibe-feedback"], "workspace/p", false, false).includes("vibe-feedback/SKILL.md"), "prompt tidak menyuruh membaca feedback pengguna");
assert.ok(!systemPrompt(REQUIRED_SKILLS, "workspace/p", false, false).includes("vibe-feedback/SKILL.md"), "feedback dibaca walau skill dimatikan");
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

// --- prompt sistem: semua skill wajib, riset, motion, gerbang; grill = sistem Pocock tanpa tool tulis
const sk = REQUIRED_SKILLS;
const full = systemPrompt(sk, "workspace/p", false, true);
for (const id of sk) assert.ok(full.includes(id), `skill ${id} tidak disebut di prompt build`);
for (const w of ["RESEARCH.md", "WebSearch", "MOTION WAJIB", "motion.dev", "Lenis", "prefers-reduced-motion", "HF9", "data-signature", "tastecheck.py", "sitescan.py"]) assert.ok(full.includes(w), `prompt build tidak memuat ${w}`);
assert.ok(systemPrompt(sk, "workspace/p", false, false).includes("REVISI"));
assert.ok(full.includes("PERSIST SKIP") && systemPrompt(sk, "workspace/p", false, false).includes("PERSIST SKIP"), "brain harus tahu MASTER.md yang ada diedit, bukan minta --force");
assert.ok(systemPrompt(sk, "workspace/p", false, false).includes("JANGAN memanggil ulang semua skill"), "revisi harus ringan");
assert.ok(systemPrompt(sk, "workspace/p", false, false, "flagship").includes("scroll-sheet.png") && !systemPrompt(sk, "workspace/p", false, false).includes("scroll-sheet.png"), "revisi flagship menilai ulang rubrik");
const mid = systemPrompt(sk, "workspace/p", false, true, "menengah");
const flag = systemPrompt(sk, "workspace/p", false, true, "flagship");
assert.ok(flag.includes("JALUR FLAGSHIP") && flag.includes("--jalur flagship") && flag.includes("JALUR PENUH") && !full.includes("JALUR FLAGSHIP"), "prompt jalur flagship salah");
assert.equal((await act("brain.set", { jalur: "flagship" })).data.jalur, "flagship");
assert.equal((await act("brain.set", { jalur: "penuh" })).data.jalur, "penuh");
assert.ok(mid.includes("JALUR MENENGAH") && mid.includes("--jalur menengah") && !mid.includes("observe.py URL1"), "prompt jalur menengah salah");
for (const w of ["data-signature", "prefers-reduced-motion", "scan.py"]) assert.ok(mid.includes(w), `prompt menengah tidak memuat ${w}`);
assert.ok(REQUIRED_SKILLS_MENENGAH.length < REQUIRED_SKILLS.length && !REQUIRED_SKILLS_MENENGAH.includes("dk-competitor"));
assert.ok(requiredReads("menengah").length < requiredReads("penuh").length);
const gp = systemPrompt(sk, "workspace/p", true);
for (const w of ["FRONTIER", "POHON KEPUTUSAN", "ronde", "recommended", "done", "tidak dibatasi 4"]) assert.ok(gp.includes(w), `prompt grill tidak memuat ${w}`);
const ga = allowedFor("workspace/p", path.join(WS, "p"), true), ba = allowedFor("workspace/p", path.join(WS, "p"), false);
assert.ok(!ga.some((x) => /^(Write|Edit)/.test(x)), "grill boleh menulis file");
assert.ok(ga.includes("WebSearch") && ga.includes("WebFetch"), "grill tidak boleh meneliti");
assert.ok(ba.some((x) => x.includes("sitescan.py")) && ba.includes("WebFetch") && ba.some((x) => x.includes("tastecheck.py")), "allowlist build kurang alat riset/audit");
assert.ok(ga.some((x) => x.includes("observe.py")) && ba.some((x) => x.includes("observe.py")), "observe.py tidak diizinkan untuk riset");
assert.ok(ba.some((x) => x.includes("assets.py")), "assets.py tidak diizinkan untuk build");
assert.ok(ba.includes("Bash(npm:*)") && ba.includes("Bash(node:*)") && !ga.some((x) => x.startsWith("Bash(npm")), "npm/node harus hanya untuk build, bukan grill");

// --- gerbang proses: halaman statis tanpa riset gagal di scan
const pj = (await act("projects.create", { name: "Warung Uji" })).data;
const pdir = path.join(WS, pj.id);
const { execFileSync } = await import("node:child_process");
execFileSync("python", [".claude/skills/dk-core/scripts/search.py", "kasir umkm toko", "--design-system", "-p", "Warung Uji", "--persist", "--tokens", "both", "--out", path.relative(process.cwd(), pdir)], { stdio: "ignore" });
fs.writeFileSync(path.join(pdir, "landing.html"), "<!doctype html><html lang=id><head><title>x</title></head><body><main><h1>Halo</h1></main></body></html>");
const sc = await runScan(path.relative(process.cwd(), pdir).split(path.sep).join("/"));
assert.equal(sc.ok, true);
const joined = sc.lines.join(" ");
for (const c of ["HF9", "HF10", "HF11", "HF12"]) assert.ok(joined.includes(c), `scan server tidak menandai ${c}`);

// --- jalur menengah: 1 kompetitor tanpa bukti observe.py cukup untuk HF12; anti-monoton (HF9/HF11) tetap
const pm = (await act("projects.create", { name: "Warung Tengah" })).data;
const mdir = path.join(WS, pm.id);
execFileSync("python", [".claude/skills/dk-core/scripts/search.py", "kasir umkm toko", "--design-system", "-p", "Warung Tengah", "--persist", "--jalur", "menengah", "--out", path.relative(process.cwd(), mdir)], { stdio: "ignore" });
const ms = fs.readdirSync(path.join(mdir, "design-system")).find((d) => fs.existsSync(path.join(mdir, "design-system", d, "MASTER.md")));
const mfile = path.join(mdir, "design-system", ms, "MASTER.md");
assert.match(fs.readFileSync(mfile, "utf8"), /^- Jalur: menengah/m);
fs.writeFileSync(path.join(mdir, "design-system", ms, "RESEARCH.md"), "# Riset\n\n### Kompetitor 1: Moka\n- Source level: memory-unverified\n- Blocked-reason: jalur menengah, tanpa observe.py\n");
fs.writeFileSync(path.join(mdir, "landing.html"), "<!doctype html><html lang=id><head><title>x</title></head><body><main><h1>Halo</h1></main></body></html>");
const msc = await runScan(path.relative(process.cwd(), mdir).split(path.sep).join("/"));
const mj = msc.lines.join(" ");
assert.ok(!mj.includes("HF12"), `jalur menengah masih menuntut riset penuh: ${mj}`);
for (const c of ["HF9", "HF11"]) assert.ok(mj.includes(c), `jalur menengah melonggarkan ${c}`);

// --- motor vdj: brain, prompt, izin alat, gerbang berkas, pratinjau situs
assert.equal((await act("brain.get")).data.motor, "vdj", "motor default harus vdj");
assert.match((await act("brain.set", { motor: "xyz" })).error, /Motor/);
assert.equal((await act("brain.set", { motor: "dk" })).data.motor, "dk");
assert.equal((await act("brain.set", { motor: "vdj" })).data.motor, "vdj");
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
fs.writeFileSync(path.join(vd, ".vdj", "research.md"), ["a","b","c","d","e","f"].join(String.fromCharCode(10))); fs.writeFileSync(path.join(vd, ".vdj", "design.md"), Array.from({ length: 12 }, (_, i) => "baris " + i).join(String.fromCharCode(10)));
assert.deepEqual(vdjFileProblems(vd, "penuh", true), [], "berkas lengkap harus lolos");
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

// --- kritikus independen: parsing balasan, ambang, perbaikan
const reply = ["Bacaan ide: CMS meja redaksi.", "Total: 6.2", "Design: 6 | a.png | x", "Usability: 6 | b.png | y", "Creativity: 6 | c.png | z", "Content: 8 | d.png | w", "Tes cepat: a) ya", "Perbaikan:", "1. [Usability] artikel-390-s1.png: tabel dipotong", "2. [Design] 1280-s1.png: kartu seragam"].join(String.fromCharCode(10));
const pc = parseCriticReply(reply);
assert.equal(pc.total, 6.2); assert.deepEqual(pc.scores, { design: 6, usability: 6, creativity: 6, content: 8 }); assert.equal(pc.fixes.length, 2);
assert.equal(parseCriticReply("ngawur tanpa format"), null);
assert.equal(parseCriticReply(reply.replace("Total: 6.2", "**Total:** 7,4")).total, 7.4, "markdown tebal dan koma desimal harus terbaca");
assert.ok(criticProblems(pc, "penuh").length > 0, "total 6.2 di bawah ambang penuh 6.5 harus memicu perbaikan");
assert.ok(criticProblems({ ...pc, total: 7.0 }, "penuh").length === 0, "total 7.0 lolos jalur penuh");
assert.ok(criticProblems({ ...pc, total: 7.0 }, "flagship").length > 0, "total 7.0 belum cukup untuk flagship (7.5)");
assert.ok(criticProblems({ ...pc, total: 8, scores: { ...pc.scores, content: 4 } }, "penuh").length > 0, "kriteria < 5 harus memicu perbaikan");
await new Promise((r) => setTimeout(r, 400)); // biarkan aliran file pratinjau selesai sebelum workspace uji dihapus
console.log("OK semua tes lolos");
fs.rmSync(WS, { recursive: true, force: true });
