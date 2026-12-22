// A/B skill: beberapa sampel per brief, dinilai juri buta yang sama (bench/judge.mjs). Berbiaya (memanggil claude).
//   node bench/ab.mjs jalankan <label> [--n 3] [--brief persuade,operate,experience] [--jalur menengah] [--dir <worktree>] [--paralel 2]
//   --dir: build memakai kode/skill di folder itu (mis. git worktree versi lama); juri dan hasil tetap di repo ini.
//   node bench/ab.mjs banding <labelA> <labelB>
import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";

export function ringkas(rows) {
  const by = {};
  for (const r of rows) if (typeof r.total === "number") (by[r.brief] ||= []).push(r.total);
  return Object.fromEntries(Object.entries(by).map(([k, v]) => { const mean = v.reduce((s, x) => s + x, 0) / v.length; const sd = v.length > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / (v.length - 1)) : 0; return [k, { n: v.length, mean: +mean.toFixed(2), sd: +sd.toFixed(2) }]; }));
}
// "beda" hanya bila selisih melebihi 2x galat baku selisih (kira-kira 95%); n < 3 selalu "belum cukup".
export function vonis(a, b) {
  if (!a || !b || a.n < 3 || b.n < 3) return "belum cukup sampel";
  const d = b.mean - a.mean, se = Math.sqrt(a.sd ** 2 / a.n + b.sd ** 2 / b.n);
  return Math.abs(d) > 2 * se && Math.abs(d) >= 0.3 ? (d > 0 ? "B lebih baik" : "A lebih baik") : "dalam derau";
}

// Gabungan semua brief: rata-rata selisih per brief (tiap brief bobot sama), galat baku dari sebaran dalam brief.
export function gabung(a, b) {
  const keys = Object.keys(a).filter((k) => b[k] && a[k].n >= 3 && b[k].n >= 3);
  if (!keys.length) return { vonis: "belum cukup sampel" };
  const beda = keys.reduce((s, k) => s + b[k].mean - a[k].mean, 0) / keys.length;
  const se = Math.sqrt(keys.reduce((s, k) => s + a[k].sd ** 2 / a[k].n + b[k].sd ** 2 / b[k].n, 0)) / keys.length;
  const vonis = Math.abs(beda) > 2 * se && Math.abs(beda) >= 0.3 ? (beda > 0 ? "B lebih baik" : "A lebih baik") : "dalam derau";
  return { brief: keys.length, beda: +beda.toFixed(2), se: +se.toFixed(2), vonis };
}

const jalan = (args, opts) => new Promise((res) => { const c = spawn(process.execPath, args, opts); let out = "", err = ""; c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (err += d)); c.on("close", () => res({ out, err })); });

async function main() {
  const [cmd, x, y] = process.argv.slice(2);
  const opt = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
  const file = (l) => `bench/hasil/ab-${l}.json`;
  const load = (l) => JSON.parse(fs.readFileSync(file(l), "utf8"));
  if (cmd === "banding" && x && y) {
    const a = ringkas(load(x)), b = ringkas(load(y));
    for (const k of Object.keys({ ...a, ...b })) console.log(k, "| A", JSON.stringify(a[k] || null), "| B", JSON.stringify(b[k] || null), "|", vonis(a[k], b[k]));
    console.log("gabungan", JSON.stringify(gabung(a, b)));
    return;
  }
  if (cmd !== "jalankan" || !/^[\w-]+$/.test(x || "")) { console.error("Pemakaian: node bench/ab.mjs jalankan <label> | banding <A> <B>"); process.exit(2); }
  const briefs = JSON.parse(fs.readFileSync("bench/briefs.json", "utf8"));
  const pick = opt("--brief", Object.keys(briefs).join(",")).split(","), n = Number(opt("--n", 3)), jalur = opt("--jalur", null);
  const dir = path.resolve(opt("--dir", ".")), paralel = Math.max(1, Number(opt("--paralel", 2)) || 1);
  const rows = fs.existsSync(file(x)) ? load(x) : [];
  fs.mkdirSync("bench/hasil", { recursive: true });
  const env = { ...process.env, VDJ_USAGE_LOG: path.resolve(`bench/hasil/ab-${x}-usage.log`) };
  const antre = pick.flatMap((b) => Array.from({ length: n }, (_, k) => ({ b, i: k + 1 }))).filter(({ b, i }) => !rows.some((r) => r.brief === b && r.i === i));
  const satu = async ({ b, i }) => {
    const run = await jalan(["bench/run-build.mjs", `ab-${x}-${b}-${i}`, briefs[b], ...(jalur ? ["--jalur", jalur] : [])], { cwd: dir, env });
    const line = run.out.split("\n").find((l) => l.startsWith('{"id"'));
    if (!line) return console.error(`build gagal: ${b} #${i}\n${run.err || run.out}`);
    const { id, error, menit, tools } = JSON.parse(line), proj = path.join(dir, "workspace", id);
    const target = fs.existsSync(path.join(proj, "app", "dist")) ? path.join(proj, "app", "dist") : path.join(proj, "landing.html");
    if (error || !fs.existsSync(target)) return console.error(`build tanpa hasil: ${b} #${i}\n${run.out.slice(-1500)}`);
    const j = await jalan(["bench/judge.mjs", target, "--label", `${x}-${b}-${i}`], {});
    let total = null; try { total = JSON.parse(j.out.trim().split("\n").pop()).total; } catch {}
    rows.push({ brief: b, i, id, total, menit, tools }); fs.writeFileSync(file(x), JSON.stringify(rows, null, 1));
    console.log(b, i, total, `${menit} mnt`);
  };
  await Promise.all(Array.from({ length: paralel }, async () => { while (antre.length) await satu(antre.shift()); }));
  console.log(JSON.stringify(ringkas(rows)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
