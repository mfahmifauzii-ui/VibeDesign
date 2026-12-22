// A/B skill: beberapa sampel per brief, dinilai juri buta yang sama (bench/judge.mjs). Berbiaya (memanggil claude).
//   node bench/ab.mjs jalankan <label> [--n 3] [--brief persuade,operate,experience] [--jalur menengah]
//   (ubah skill / checkout cabang lain, lalu jalankan lagi dengan label lain)
//   node bench/ab.mjs banding <labelA> <labelB>
import fs from "node:fs"; import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";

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

function main() {
  const [cmd, x, y] = process.argv.slice(2);
  const opt = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
  const file = (l) => `bench/hasil/ab-${l}.json`;
  const load = (l) => JSON.parse(fs.readFileSync(file(l), "utf8"));
  if (cmd === "banding" && x && y) {
    const a = ringkas(load(x)), b = ringkas(load(y));
    for (const k of Object.keys({ ...a, ...b })) console.log(k, "| A", JSON.stringify(a[k] || null), "| B", JSON.stringify(b[k] || null), "|", vonis(a[k], b[k]));
    return;
  }
  if (cmd !== "jalankan" || !/^[\w-]+$/.test(x || "")) { console.error("Pemakaian: node bench/ab.mjs jalankan <label> | banding <A> <B>"); process.exit(2); }
  const briefs = JSON.parse(fs.readFileSync("bench/briefs.json", "utf8"));
  const pick = opt("--brief", Object.keys(briefs).join(",")).split(","), n = Number(opt("--n", 3)), jalur = opt("--jalur", null);
  const rows = fs.existsSync(file(x)) ? load(x) : [];
  fs.mkdirSync("bench/hasil", { recursive: true });
  for (const b of pick) for (let i = rows.filter((r) => r.brief === b).length + 1; i <= n; i++) {
    const run = spawnSync(process.execPath, ["bench/run-build.mjs", `ab-${x}-${b}-${i}`, briefs[b], ...(jalur ? ["--jalur", jalur] : [])], { encoding: "utf8" });
    const line = (run.stdout || "").split("\n").find((l) => l.startsWith('{"id"'));
    if (!line) { console.error(`build gagal: ${b} #${i}\n${run.stderr || run.stdout}`); continue; }
    const { id, error } = JSON.parse(line);
    const target = fs.existsSync(`workspace/${id}/app/dist`) ? `workspace/${id}/app/dist` : `workspace/${id}/landing.html`;
    if (error || !fs.existsSync(target)) { console.error(`build tanpa hasil: ${b} #${i}`); continue; }
    const j = spawnSync(process.execPath, ["bench/judge.mjs", target, "--label", `${x}-${b}-${i}`], { encoding: "utf8" });
    let total = null; try { total = JSON.parse((j.stdout || "").trim().split("\n").pop()).total; } catch {}
    rows.push({ brief: b, i, id, total }); fs.writeFileSync(file(x), JSON.stringify(rows, null, 1));
    console.log(b, i, total);
  }
  console.log(JSON.stringify(ringkas(rows)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
