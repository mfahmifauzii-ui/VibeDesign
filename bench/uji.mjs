// Uji head-to-head: build tiap peserta x brief x sampel, dinilai 2 juri buta + Design Slop Cop. Berbiaya. Bisa dilanjutkan.
//   node bench/uji.mjs [--peserta a,b] [--brief x,y] [--n 3] [--paralel 3] | node bench/uji.mjs ringkas
// Butuh pembanding di bench/vendor/ (clone repo skill; design-slop-cop + node_modules playwright).
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import http from "node:http"; import { execFile } from "node:child_process";

const opt = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const OUT = "bench/hasil/uji.json", JURI = ["claude-opus-5-5", "claude-sonnet-5-6"];
const briefs = JSON.parse(fs.readFileSync("bench/briefs.json", "utf8"));
const rows = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : [];
const simpan = () => fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
const jalan = (args, env = {}, cwd = process.cwd()) => new Promise((res) => execFile(process.execPath, args, { cwd, env: { ...process.env, ...env }, maxBuffer: 32 * 1024 * 1024, timeout: 45 * 60 * 1000 }, (e, out, err) => res({ out: out || "", err: err || String(e || "") })));
const barisJson = (out, awal) => { const l = out.split("\n").find((x) => x.startsWith(awal)); return l ? JSON.parse(l) : null; };

async function slop(file) {
  const root = path.dirname(file);
  const tipe = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };
  const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/^\/$/, "/" + path.basename(file))); if (!p.startsWith(root) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", tipe[path.extname(p)] || "application/octet-stream"); fs.createReadStream(p).pipe(r); });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const { out } = await jalan(["bench/vendor/AdrianKrebs__design-slop-cop/check.js", `http://127.0.0.1:${srv.address().port}/`, "--json"]);
  srv.close();
  try { const j = JSON.parse(out); return { skor: j.score, pola: j.patterns.filter((p) => p.triggered).map((p) => p.id) }; } catch { return null; }
}

async function satu({ who, brief, i }) {
  let file, biaya, menit;
  const log = path.resolve(`bench/hasil/uji-${who}-${brief}-${i}-usage.log`);
  if (who.startsWith("vdj")) { // vdj-menengah dsb: jalur diambil dari brain.json saat dijalankan
    fs.rmSync(log, { force: true });
    const r = await jalan(["bench/run-build.mjs", `uji-${brief}-${i}`, briefs[brief]], { VDJ_USAGE_LOG: log });
    const j = barisJson(r.out, '{"id"'); if (!j || j.error) return console.error(`build gagal ${who} ${brief} #${i}: ${(r.err || r.out).slice(-800)}`);
    const proj = path.resolve("workspace", j.id), dist = path.join(proj, "app", "dist", "index.html");
    file = fs.existsSync(dist) ? dist : path.join(proj, "landing.html");
    biaya = fs.existsSync(log) ? +fs.readFileSync(log, "utf8").trim().split("\n").reduce((s, l) => s + (JSON.parse(l).cost || 0), 0).toFixed(3) : null; menit = j.menit;
    fs.rmSync(log, { force: true });
  } else {
    const r = await jalan(["bench/arena.mjs", brief, who], { BENCH_I: String(i) });
    const j = barisJson(r.out, '{"dir"'); if (!j || j.error) return console.error(`build gagal ${who} ${brief} #${i}: ${(r.err || r.out).slice(-800)}`);
    file = path.join(j.dir, "index.html"); biaya = j.biayaUSD; menit = j.menit;
  }
  if (!fs.existsSync(file)) return console.error(`tanpa hasil ${who} ${brief} #${i}`);
  const juri = {};
  for (const m of JURI) {
    const label = `uji-${brief}-${Math.random().toString(36).slice(2, 8)}`, tmp = path.join(os.tmpdir(), label + ".json");
    await jalan(["bench/judge.mjs", file, "--label", label, "--model", m, "--out", tmp]);
    try { const j = JSON.parse(fs.readFileSync(tmp, "utf8")); juri[m] = { total: j.parsed.total, scores: j.parsed.scores, shots: j.shots, cost: j.costUSD }; } catch { console.error(`juri ${m} gagal ${who} ${brief} #${i}`); }
  }
  rows.push({ who, brief, i, biaya, menit, juri, slop: await slop(file), file }); simpan();
  console.log(who, brief, i, JURI.map((m) => juri[m]?.total).join("/"), `US$${biaya}`, `${menit} mnt`);
}

const rata = (v) => (v.length ? +(v.reduce((s, x) => s + x, 0) / v.length).toFixed(2) : null);
function ringkas() {
  for (const who of [...new Set(rows.map((r) => r.who))]) {
    const x = rows.filter((r) => r.who === who);
    const skor = (r) => rata(Object.values(r.juri).map((j) => j.total));
    const per = Object.fromEntries(Object.keys(briefs).map((b) => [b, rata(x.filter((r) => r.brief === b).map(skor).filter((v) => v != null))]));
    console.log(who, JSON.stringify({ n: x.length, total: rata(x.map(skor).filter((v) => v != null)), ...per, juri: Object.fromEntries(JURI.map((m) => [m, rata(x.map((r) => r.juri[m]?.total).filter((v) => v != null))])), slop: rata(x.map((r) => r.slop?.skor).filter((v) => v != null)), biaya: rata(x.map((r) => r.biaya).filter((v) => v != null)), menit: rata(x.map((r) => r.menit)) }));
  }
}

if (process.argv[2] === "ringkas") ringkas();
else {
  const peserta = opt("--peserta", "vdj,impeccable,frontend-design,interface-design,unslop").split(","), pilih = opt("--brief", Object.keys(briefs).join(",")).split(",");
  const antre = [];
  for (let i = 1; i <= Number(opt("--n", 3)); i++) for (const brief of pilih) for (const who of peserta) if (!rows.some((r) => r.who === who && r.brief === brief && r.i === i)) antre.push({ who, brief, i });
  console.log(`antrean ${antre.length}`);
  await Promise.all(Array.from({ length: Number(opt("--paralel", 3)) }, async () => { while (antre.length) await satu(antre.shift()).catch((e) => console.error(e.message)); }));
  ringkas();
}
