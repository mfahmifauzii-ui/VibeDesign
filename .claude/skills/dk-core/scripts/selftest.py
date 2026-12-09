#!/usr/bin/env python3
"""DK selftest v15: runs every search.py example written in README.md / SKILL.md files and
checks data integrity. Run after editing any CSV or doc:
  python3 SKILLS/dk-core/scripts/selftest.py
Exit 0 = all pass."""
import csv, json, re, shlex, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILLS = HERE.parent.parent
SEARCH = HERE / "search.py"
sys.path.insert(0, str(HERE))
import search as S  # noqa: E402
AUDIT = SKILLS / "dk-audit"

fails = []
DATA = "--data" in sys.argv  # hanya cek data CSV/dokumen: lewati browser (shotcheck, flows) dan pemindaian 181 preview.html


def check(ok, msg):
    print(("PASS " if ok else "FAIL ") + msg)
    if not ok:
        fails.append(msg)


# 1. every documented command runs and returns rows
docs = sorted(SKILLS.glob("*/SKILL.md")) + [p for p in [SKILLS.parent / "README.md"] if p.exists()]
cmds = []
for d in docs:
    for line in d.read_text(encoding="utf-8").splitlines():
        line = line.strip().strip("`")
        if line.startswith("python3 SKILLS/dk-core/scripts/search.py"):
            cmds.append((d.relative_to(SKILLS.parent), line))
check(len(cmds) > 0, f"found {len(cmds)} documented search.py commands")
with tempfile.TemporaryDirectory() as tmp:
    for src, c in cmds:
        argv = shlex.split(c)[2:]
        r = subprocess.run([sys.executable, "-I", str(SEARCH), *argv], cwd=tmp, capture_output=True, text=True)
        out = r.stdout + r.stderr
        ok = r.returncode == 0 and ("score=" in out or "DESIGN SYSTEM" in out or "seed=" in out)
        check(ok, f"{src}: {c[len('python3 SKILLS/dk-core/scripts/search.py '):]}" + ("" if ok else f"  -> exit {r.returncode}: {out.strip()[-200:]}"))

# 2. data integrity
rows = {d: S.load(d)[0] for d in S.DOMAINS}
style_ids = {r["id"]: r for r in rows["style"]}
slugs = [r["slug"] for r in rows["product"]]
check(len(slugs) == len(set(slugs)), "product slugs unique")
check(all(s.strip() in style_ids for r in rows["product"] for s in r["style_priority"].split(";")), "every style_priority id exists in styles.csv")
check(not [s.strip() for r in rows["product"] for s in r["style_priority"].split(";") if style_ids.get(s.strip(), {}).get("status") == "deprecated"], "no product points to a deprecated style")
check(set(slugs) == {r["product_slug"] for r in rows["color"]}, "colors.csv has exactly one palette per product")
check(set(slugs) == {r["product_slug"] for r in rows["reasoning"]}, "ui-reasoning.csv covers every product")
hexre = re.compile(r"^#[0-9A-Fa-f]{6}$")
check(all(hexre.match(v) for r in rows["color"] for k, v in r.items() if k not in ("product_slug", "notes", "contrast_text", "contrast_muted")), "all palette values are #RRGGBB")
fams = {r["family"] for r in rows["fonts"]}
check(all(r[f] in fams for r in rows["typography"] for f in ("heading_font", "body_font", "mono_font")), "every pairing font is in google-fonts.csv")
# fonts: real families only (v9 shipped 90 placeholder rows "Font-31".."Font-120")
check(not [r["family"] for r in rows["fonts"] if re.match(r"^Font-\d+$", r["family"])], "google-fonts.csv has no placeholder families")
check(len(fams) == len(rows["fonts"]), "google-fonts.csv families unique")
check(all(r["category"] in {"Sans", "Serif", "Display", "Mono", "Handwriting"} for r in rows["fonts"]), "font categories valid")
fw = {r["family"]: set(r["weights"].split(";")) for r in rows["fonts"]}
bad_imp = []
for r in rows["typography"]:
    for fam, ws in re.findall(r"family=([^:&]+)(?::wght@([0-9;]+))?", r["css_import"]):
        fam = fam.replace("+", " ")
        if fam not in fw or (ws and not set(ws.split(";")) <= fw[fam]):
            bad_imp.append(r["id"])
check(not bad_imp, f"every css_import family + weight exists in google-fonts.csv ({len(bad_imp)} bad)")
tids = [r["id"] for r in rows["typography"]]
check(len(tids) == len(set(tids)) and not [i for i in tids if re.match(r"^pair-\d+$", i)], "typography ids unique, no filler 'pair-N' rows")
# every product has an exact font pairing (v9: 21 did not)
triples = {(r["heading_font"], r["body_font"], r["mono_font"]) for r in rows["typography"]}
nofont = [p["slug"] for p in rows["product"] if tuple(x.strip() for x in p["font_mood"].split("+")) not in triples]
check(not nofont, f"every product font_mood has an exact typography row ({len(nofont)} missing: {', '.join(nofont[:5])})")
# landing patterns
lids = [r["id"] for r in rows["landing"]]
check(len(lids) >= 30 and len(lids) == len(set(lids)), f"landing.csv has >= 30 unique patterns ({len(lids)})")
lcats = {c.strip() for r in rows["landing"] for c in r["categories"].split(";")}
pcats = {p["category"] for p in rows["product"]}
check(pcats <= lcats, f"every product category has a landing pattern (missing: {', '.join(sorted(pcats - lcats)) or '-'})")
check(lcats <= pcats, f"landing categories all exist in products.csv (unknown: {', '.join(sorted(lcats - pcats)) or '-'})")
check(len(slugs) >= 100, f"products.csv has >= 100 rows ({len(slugs)})")
# design-system picks the right style id for every product
built = {p["slug"]: S.build(p["name"], "aman") for p in rows["product"]}
bad = [s for s, p in zip(slugs, rows["product"]) if built[s]["product"]["slug"] != s]
check(not bad, f"design-system finds every product by its own name ({len(bad)} wrong: {', '.join(bad[:5])})")
bad = [p["slug"] for p in rows["product"] if built[p["slug"]]["style"].get("id") != p["style_priority"].split(";")[0].strip()]
check(not bad, f"design-system picks style_priority[0] exactly ({len(bad)} wrong)")
bad = [s for s, d in built.items() if not d["landing"]]
check(not bad, f"design-system picks a landing pattern for every product ({len(bad)} missing)")
# retrieval regression (v10.1): briefs in ID + EN -> expected product, from tests/product-cases.csv.
# Add a row whenever a brief picks the wrong product; never delete a row to make this pass.
with open(SKILLS / "dk-core" / "tests" / "product-cases.csv", newline="", encoding="utf-8") as f:
    cases = list(csv.DictReader(f))
check(len(cases) >= 30 and {c["lang"] for c in cases} >= {"id", "en"}, f"product-cases.csv has >= 30 briefs in id + en ({len(cases)})")
check(not [c["expected"] for c in cases if c["expected"] not in set(slugs)], "every expected slug in product-cases.csv exists")
def product_conf_weak(q):
    res = S.rank_products(q, 3)
    return S.product_confidence(q, res)[0]


miss = []
for c in cases:
    got = (S.rank_products(c["query"], 1) or [(0, {"slug": "-"})])[0][1]["slug"]
    if got != c["expected"]:
        miss.append(f"'{c['query']}' -> {got} (want {c['expected']})")
check(not miss, f"product retrieval regression ({len(cases) - len(miss)}/{len(cases)} right)" + "".join(f"\n  - {m}" for m in miss))
# v17: weak-match gate. Briefs the catalogue does not cover must be flagged; every known-good case must pass the gate.
weak_ok = [c["query"] for c in cases if product_conf_weak(c["query"])]
check(not weak_ok, f"no known-good brief trips the weak-product gate ({len(weak_ok)} do)" + "".join(f"\n  - {q}" for q in weak_ok))
# Brief-suite (plan tahap 6): expect = right slug, or "-" when the catalogue has no row and the brief must be rejected.
# status=gap = known wrong today; when a gap starts passing, set it to ok (a silent fix must be noticed, not ignored).
with open(SKILLS / "dk-core" / "tests" / "briefs.csv", newline="", encoding="utf-8") as f:
    suite = list(csv.DictReader(f))
def _pick(q):
    res = S.rank_products(q, 5)
    return "-" if not res or S.product_confidence(q, res)[0] else res[0][1]["slug"]
regress = [f"'{b['brief']}' -> {_pick(b['brief'])} (want {b['expect']})" for b in suite if b["status"] == "ok" and _pick(b["brief"]) != b["expect"]]
promote = [b["brief"] for b in suite if b["status"] == "gap" and _pick(b["brief"]) == b["expect"]]
gaps = [b for b in suite if b["status"] == "gap"]
check(not regress, f"brief-suite: no regression ({len(suite) - len(gaps)} ok, {len(gaps)} known gaps of {len(suite)})" + "".join(f"\n  - {m}" for m in regress))
check(not promote, "brief-suite: every gap row still fails (else mark it ok)" + "".join(f"\n  - {q}" for q in promote))
check(not [b["expect"] for b in suite if b["expect"] not in set(slugs) | {"-"}], "brief-suite: every expected slug exists")
# enrich.py (plan: unggul dari ui-ux-pro-max): token warna lengkap, reasoning tanpa boilerplate, katalog font penuh
_col = list(csv.DictReader(open(SKILLS / "dk-industry/data/colors.csv", encoding="utf-8")))
check(all(c.get("on_primary") and c.get("on_cta") and c.get("ring") and c.get("muted") for c in _col), "colors.csv: token on_primary/on_cta/ring/muted terisi untuk semua produk")
check(all(float(c["contrast_muted"]) >= 4.5 for c in _col), "colors.csv: text_muted >= 4.5:1 pada background")
_rs = list(csv.DictReader(open(SKILLS / "dk-industry/data/ui-reasoning.csv", encoding="utf-8")))
check(not [r["product_slug"] for r in _rs if "clear hierarchy, real data" in r["pattern"] or r["checklist"].startswith("Checklist: 3-second")], "ui-reasoning.csv: tanpa pattern/checklist boilerplate")
check(all(r.get("confidence") and r.get("decision_rules") and json.loads(r["decision_rules"]) for r in _rs), "ui-reasoning.csv: confidence + decision_rules (JSON) terisi")
check(len(S.load("fontsall")[0]) >= 1900, "google-fonts-all.csv memuat katalog penuh (>= 1900 keluarga)")
for q in ["peternakan ayam", "studio yoga"]:
    check(product_conf_weak(q), f"weak-product gate flags uncovered brief: '{q}'")
# v17.1: industry.json (industry born from research) - validator, rejection cases, end-to-end build
SAMPLE = json.loads((SKILLS / "dk-core" / "tests" / "industry-sample.json").read_text(encoding="utf-8"))
check(S.validate_industry(SAMPLE) == [], "tests/industry-sample.json is a valid industry.json")


def _bad(mod):
    x = json.loads(json.dumps(SAMPLE))
    mod(x)
    return S.validate_industry(x)


for label, mod in [("unknown category", lambda x: x.update(category="Barbershop")),
                   ("one evidence only", lambda x: x.update(evidence=x["evidence"][:1])),
                   ("duplicate section shapes", lambda x: x["recipes"].update(sections=["S1", "S1", "S2"])),
                   ("recipe reason too short", lambda x: x["recipes"].update(reason="ok")),
                   ("slug already in catalogue", lambda x: x.update(slug="local-beauty")),
                   ("unknown style id", lambda x: x.update(style_priority="neon-xyz")),
                   ("missing keywords", lambda x: x.pop("keywords")),
                   ("close recipe S8 chosen as section", lambda x: x["recipes"].update(sections=["S1", "S2", "S8"]))]:
    check(bool(_bad(mod)), f"industry.json rejected: {label}")
with tempfile.TemporaryDirectory() as tmp:
    r = subprocess.run([sys.executable, "-I", str(SEARCH), "website uji fixture", "--design-system", "-p", "Kang Cukur", "--industry", str(SKILLS / "dk-core" / "tests" / "industry-sample.json"),
                        "--persist", "--tokens", "both", "--out", tmp], capture_output=True, text=True)
    mp = Path(tmp) / "design-system" / "kang-cukur" / "MASTER.md"
    mt = mp.read_text(encoding="utf-8") if mp.exists() else ""
    check(r.returncode == 0 and "Industry-source: industry.json" in mt and "dipilih Claude dari riset" in mt and (mp.parent / "industry.json").exists(),
          "--industry build: MASTER.md records the source + research recipes, industry.json copied" + ("" if r.returncode == 0 else f" -> {r.stdout[-200:]}{r.stderr[-200:]}"))
    check("hero H11" in mt, "--industry build uses the recipes written in industry.json (hero H11)")
# v17.2: every industry that has benchmarks needs >= 5 OBSERVED brands, each with evidence on disk (products.csv must come from observation)
r = subprocess.run([sys.executable, "-I", str(SKILLS / "dk-industry" / "scripts" / "benchmark.py"), "check", "--min", "5"], capture_output=True, text=True)
check(r.returncode == 0, "dk-industry benchmarks: >= 5 observed brands per benchmarked industry, evidence present" + ("" if r.returncode == 0 else " -> " + r.stdout.strip().replace(chr(10), " | ")))
# synonyms.csv: one phrase must not sit in two groups (the later one would silently win)
seen, dup = {}, []
with open(S.SYN_FILE, newline="", encoding="utf-8") as f:
    for i, r in enumerate(csv.DictReader(f)):
        for t in r["terms"].split(";"):
            k = tuple(S.tokenize(t))
            if k in seen and seen[k] != i:
                dup.append(" ".join(k))
            seen[k] = i
check(not dup, f"synonyms.csv: no phrase in two groups ({', '.join(dup) or '-'})")
# seed: reorders differ
check(S.seed_of("Kopi Kita") != S.seed_of("Kita Kopi"), "seed differs for reordered names")

# 3. palette contrast is a hard check since v10 (v9: info only)
weak = []
for c in rows["color"]:
    for n, v, ok in S.contrast_report(c):
        if ok != "OK":
            weak.append(f"{c['product_slug']} {n}={v}")
check(not weak, f"every palette passes WCAG 4.5:1 on text, muted, on-cta, on-primary ({len(weak)} below)" + "".join(f"\n  - {w}" for w in weak))

# 4. trigger case file is valid and the offline keyword proxy passes
r = subprocess.run([sys.executable, "-I", str(HERE / "check_triggers.py")], capture_output=True, text=True)
last = (r.stdout.strip().splitlines() or [""])[-1]
check(r.returncode == 0, f"check_triggers.py proxy: {last}" + ("" if r.returncode == 0 else "\n" + "\n".join(l for l in r.stdout.splitlines() if l.startswith(("FAIL", "CASE")))))

# 5. dk-audit scanners (v11): fixtures in dk-audit/tests/fixtures, expectations in tests/audit-cases.csv.
# Slop pages must fail with every listed code; clean pages must have zero findings.
AUD = SKILLS / "dk-audit"
with open(AUD / "tests" / "audit-cases.csv", newline="", encoding="utf-8") as f:
    acases = list(csv.DictReader(f))
check(len(acases) >= 4 and {c["kind"] for c in acases} == {"slop", "clean"}, f"audit-cases.csv has >= 4 fixtures, slop + clean ({len(acases)})")
for c in acases:
    fx = AUD / "tests" / "fixtures" / c["fixture"]
    r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "scan.py"), str(fx), "--json"], capture_output=True, text=True)
    try:
        got = set(json.loads(r.stdout)["codes"])
    except ValueError:
        got = {"<crash: " + r.stderr.strip()[-120:] + ">"}
    want = {x for x in c["scan_must_have"].split(";") if x}
    ok = got >= want and (got == set() if c["kind"] == "clean" else bool(got)) and r.returncode == (1 if want else 0)
    check(ok, f"scan.py {c['fixture']} ({c['kind']}): {', '.join(sorted(got)) or 'no findings'}"
          + ("" if ok else f"  -> want {', '.join(sorted(want)) or 'none'}, missing {', '.join(sorted(want - got)) or '-'}"))
try:
    import playwright  # noqa: F401
    have_pw = True
except ImportError:
    have_pw = False
have_pw = have_pw and not DATA
if not have_pw:
    print("SKIP shotcheck.py: Playwright not installed here (UNVERIFIED, not PASS). pip install playwright && python3 -m playwright install chromium")
else:
    with tempfile.TemporaryDirectory() as tmp:
        for c in acases:
            fx = AUD / "tests" / "fixtures" / c["fixture"]
            r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "shotcheck.py"), str(fx), "--click", "--json", "--out", tmp],
                               capture_output=True, text=True, timeout=300)
            if r.returncode == 2:
                print(f"SKIP shotcheck.py {c['fixture']}: browser not available (UNVERIFIED, not PASS): {r.stderr.strip()[-160:]}")
                continue
            try:
                got = set(json.loads(r.stdout)["codes"])
            except ValueError:
                got = {"<crash: " + r.stderr.strip()[-120:] + ">"}
            want = {x for x in c["shot_must_have"].split(";") if x}
            ok = got >= want and (got == set() if c["kind"] == "clean" else bool(got))
            check(ok, f"shotcheck.py {c['fixture']} ({c['kind']}) 1280+390: {', '.join(sorted(got)) or 'no findings'}"
                  + ("" if ok else f"  -> want {', '.join(sorted(want)) or 'none'}, missing {', '.join(sorted(want - got)) or '-'}"))

# 6. v12: the generator's own output must pass the audit (v11 preview.html failed HF4 + HF5).
# Every product: tokens.css has the dimension tokens; preview.html is scan.py-clean. Three products: shotcheck too.
need = ["--space-4", "--text-base", "--radius-card", "--radius-control", "--tap-min", "--shadow-1", "--border-w"]
bad_tok = [p["slug"] for p in rows["product"] if not all(n in S.tokens_css(built[p["slug"]]) for n in need)]
check(not bad_tok, f"tokens.css has dimension tokens for every product ({len(bad_tok)} missing)")
with tempfile.TemporaryDirectory() as tmp:
    bad_prev = []
    for p in ([] if DATA else rows["product"]):
        f = Path(tmp) / p["slug"] / "preview.html"
        f.parent.mkdir()
        f.write_text(S.preview_html(built[p["slug"]], p["name"]), encoding="utf-8")
        r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "scan.py"), str(f.parent), "--json"], capture_output=True, text=True)
        if r.returncode != 0:
            bad_prev.append(p["slug"] + ":" + ",".join(json.loads(r.stdout or '{"codes":["crash"]}')["codes"]))
    if not DATA: check(not bad_prev, f"generated preview.html passes scan.py for all {len(rows['product'])} products ({len(bad_prev)} fail: {', '.join(bad_prev[:4])})")
    if have_pw:
        for slug in ("fintech-bpr", "local-sport-venue", "saas-akuntansi-umkm"):
            r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "shotcheck.py"), str(Path(tmp) / slug), "--click", "--json", "--out", tmp], capture_output=True, text=True, timeout=300)
            if r.returncode == 2:
                print(f"SKIP shotcheck preview {slug}: no browser (UNVERIFIED)"); continue
            got = json.loads(r.stdout)["codes"] if r.stdout.strip().startswith("{") else ["crash"]
            check(not got, f"shotcheck.py generated preview.html {slug}: {', '.join(got) or 'no findings'}")

# 7. v12: reference examples in dk-core/references/examples must stay clean and their flows must work.
EX = SKILLS / "dk-core" / "references" / "examples"
exs = sorted(d for d in EX.iterdir() if d.is_dir()) if EX.exists() else []
check(len(exs) >= 2, f"references/examples has >= 2 examples ({len(exs)})")
for d in exs:
    miss = [f for f in ("MASTER.md", "ALASAN.md", "tokens.css", "tokens.json", "index.html") if not (d / f).exists()]
    master = (d / "MASTER.md").read_text(encoding="utf-8") if (d / "MASTER.md").exists() else ""
    check(not miss and "(isi" not in master, f"example {d.name}: files complete, MASTER.md filled" + (f" (missing {', '.join(miss)})" if miss else ""))
    r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "scan.py"), str(d), "--json"], capture_output=True, text=True)
    got = json.loads(r.stdout)["codes"] if r.stdout.strip().startswith("{") else ["crash"]
    check(not got, f"scan.py example {d.name}: {', '.join(got) or 'no findings'}")
    if have_pw:
        with tempfile.TemporaryDirectory() as tmp:
            r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "shotcheck.py"), str(d), "--click", "--json", "--out", tmp], capture_output=True, text=True, timeout=300)
        if r.returncode == 2:
            print(f"SKIP shotcheck example {d.name}: no browser (UNVERIFIED)"); continue
        got = json.loads(r.stdout)["codes"] if r.stdout.strip().startswith("{") else ["crash"]
        check(not got, f"shotcheck.py example {d.name} 1280+390: {', '.join(got) or 'no findings'}")
        # v13: examples must also have no taste advice and a signature element
        with tempfile.TemporaryDirectory() as tmp:
            args = [sys.executable, "-I", str(AUD / "scripts" / "tastecheck.py"), str(d), "--json", "--out", tmp] + (["--app"] if d.name.endswith("-app") else [])
            r = subprocess.run(args, capture_output=True, text=True, timeout=300)
        got = json.loads(r.stdout)["codes"] if r.stdout.strip().startswith("{") else ["crash"]
        check(not got, f"tastecheck.py example {d.name}: {', '.join(got) or 'no advice'}")
if have_pw and (EX / "flows_test.py").exists():
    r = subprocess.run([sys.executable, "-I", str(EX / "flows_test.py")], capture_output=True, text=True, timeout=300)
    if r.returncode == 2:
        print("SKIP flows_test.py: no browser (UNVERIFIED)")
    else:
        last = (r.stdout.strip().splitlines() or [""])[-1]
        check(r.returncode == 0, f"flows_test.py reference examples: {last}" + ("" if r.returncode == 0 else "\n" + "\n".join(l for l in r.stdout.splitlines() if l.startswith("FAIL"))))
else:
    print("SKIP flows_test.py: Playwright not installed (UNVERIFIED, not PASS)")

# 8. v13: taste references exist and are linked from dk-core; recipes count 15-20
import re as _re
rcp = list(csv.DictReader(open(SKILLS / "dk-core" / "data" / "recipes.csv", encoding="utf-8")))
check(len(rcp) >= 35 and len({r["id"] for r in rcp}) == len(rcp) and {r["kind"] for r in rcp} == {"hero", "section", "app-home", "app-screen"}, f"recipes.csv has >= 35 unique recipes of 4 kinds ({len(rcp)})")
core = (SKILLS / "dk-core" / "SKILL.md").read_text(encoding="utf-8")
for ref in ("references/recipes.md", "dk-style/references/assets.md", "dk-audit/references/critique.md"):
    check(ref.split("/")[-1] in core and (SKILLS / (ref if ref.startswith("dk-") else "dk-core/" + ref)).exists(), f"dk-core links existing {ref}")

# 9. v14: variety layer (palettes.csv + voices.csv) and AI-slop warnings (scan.py W1-W11)
pals = list(csv.DictReader(open(SKILLS / "dk-style" / "data" / "palettes.csv", encoding="utf-8")))
vos = list(csv.DictReader(open(SKILLS / "dk-typography" / "data" / "voices.csv", encoding="utf-8")))
bad = []
for r in pals:
    for a_, b_ in (("text", "background"), ("text", "surface"), ("text_muted", "background"), ("text_muted", "surface"), ("on_cta", "cta")):
        if S.contrast(r[a_], r[b_]) < 4.5:
            bad.append(f"{r['id']} {a_}/{b_} {S.contrast(r[a_], r[b_]):.2f}")
check(len(pals) >= 12 and not bad, f"palettes.csv: {len(pals)} archetypes, all role pairs >= 4.5:1 ({', '.join(bad) or 'ok'})")
fams = {r["family"] for r in csv.DictReader(open(SKILLS / "dk-typography" / "data" / "google-fonts.csv", encoding="utf-8"))}
miss = sorted({f for v in vos for f in (v["heading_font"], v["body_font"], v["mono_font"]) if f not in fams})
check(len(vos) >= 12 and not miss, f"voices.csv: {len(vos)} voices, every font in google-fonts.csv ({', '.join(miss) or 'ok'})")
cats = sorted({p["category"] for p in rows["product"]})
thin = [c for c in cats if sum(c in r["fits"].split(";") for r in pals if r["auto"] == "1") < 3]
check(not thin, f"every product category fits >= 3 auto palettes ({', '.join(thin) or 'ok'})")
picked, combos, bad_combo, bad_coh = set(), set(), [], []
for p in rows["product"]:
    for i in range(6):
        st = (S.pick_style(p, S.DIRECTIONS[i % 3])[1] or (None, None, None))[2] or {}
        pal, vo, _, _ = S.pick_variety(p, S.seed_of(f"proj {p['slug']} {i}"), {"palette": set(), "voice": set()}, style=st)
        sc, why = S.coherence.score(p, st, pal, vo)
        if sc < 0:
            bad_coh.append(f"{p['slug']}:{st.get('id')}+{pal['id']}+{vo['id']}={sc}")
        picked.add(pal["id"]); combos.add((pal["id"], vo["id"]))
        if pal["auto"] != "1" or vo["auto"] != "1" or (pal["ground"] in S.WARM_GROUNDS and vo["voice"] == "serif"):
            bad_combo.append(f"{p['slug']}:{pal['id']}+{vo['id']}")
check(not bad_combo and len(picked) >= 12, f"pick_variety: {len(picked)} palettes / {len(combos)} combos over {len(rows['product'])}x6 projects; never default or warm+serif ({', '.join(bad_combo[:3]) or 'ok'})")
check(not bad_coh, f"pick_variety: setiap kombinasi gaya x palet x suara koheren (skor >= 0) ({', '.join(bad_coh[:3]) or 'ok'})")
C = S.coherence
_prod = {"category": "SaaS", "color_mood": "Professional navy + green"}
_pal = {r["id"]: r for r in pals}
check(C.score(_prod, {"id": "swiss-grid"}, _pal["sky-tomato"], None)[0] < C.score(_prod, {"id": "swiss-grid"}, _pal["sky-graphite"], None)[0],
      "coherence: palet riang kalah dari palet tepercaya untuk SaaS")
check(C.score({"category": "Automotive", "color_mood": "orange"}, {"id": "warm-organic"}, _pal["ocean-night"], None)[0] < 0,
      "coherence: gaya hangat + palet gelap-dingin bernilai negatif")
_fp = S.fontpick.pick("kopi susu cafe", project="Kopi Kita")
check(_fp and "arabic-latin" not in [r["id"] for r in _fp["ranked"]] and "arabic-latin" in [r["id"] for r in S.fontpick.pick("bank syariah", project="x")["ranked"]],
      "fontpick: suara arabic-latin hanya untuk segmen syariah / aksara Arab")
# diversity.py: monoton lintas proyek terukur (halaman sama = MIRIP, contoh berbeda = beda; 5 brief demo beragam)
_ex = SKILLS / "dk-core" / "references" / "examples"
r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "diversity.py"), str(_ex / "kucek-app"), str(_ex / "pekan-musik"), str(_ex / "kucek-app" / "index.html"), "--json", "--no-shots"], capture_output=True, text=True)
_d = json.loads(r.stdout) if r.stdout.strip().startswith("{") else {}
_pairs = {(Path(x["a"]).parent.name, Path(x["b"]).parent.name): x["score"] for x in _d.get("pairs", [])}
check(_d.get("similar") == 1 and _pairs.get(("kucek-app", "pekan-musik"), 1) < 0.75, f"diversity.py halaman: sama = MIRIP, contoh berbeda = beda ({_pairs or r.stderr[-150:]})")
r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "diversity.py"), "--demo", "--json"], capture_output=True, text=True)
_d = json.loads(r.stdout) if r.stdout.strip().startswith("{") else {}
_pal = {x["palette"] for x in _d.get("designs", [])}
check(r.returncode == 0 and len(_pal) >= 4 and all((x["coherence"] or 0) >= 0 for x in _d.get("designs", [])), f"diversity.py --demo: 0 pasangan mirip, {len(_pal)}/5 palet berbeda, koherensi >= 0")
r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "scan.py"), str(AUD / "tests" / "ai-slop"), "--json"], capture_output=True, text=True)
w = set(json.loads(r.stdout).get("ai_slop_warnings", [])) if r.stdout.strip().startswith("{") else {"crash"}
want = {"W1", "W2", "W3", "W4", "W5", "W6", "W8", "W9", "W14"}
check(w >= want, f"scan.py ai-slop fixture warns {', '.join(sorted(w))} (want {', '.join(sorted(want - w)) or 'all'})")
quiet = []
for d in [AUD / "tests" / "fixtures" / c["fixture"] for c in acases if c["kind"] == "clean"] + exs:
    r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "scan.py"), str(d), "--json"], capture_output=True, text=True)
    ww = json.loads(r.stdout).get("ai_slop_warnings", []) if r.stdout.strip().startswith("{") else ["crash"]
    if ww:
        quiet.append(f"{d.name}:{','.join(ww)}")
check(not quiet, f"clean fixtures + examples have no AI-slop warnings ({', '.join(quiet) or 'ok'})")

# 10. v15: font decision (font-context.csv + fontpick.py), revamp scan (sitescan.py), brand palette,
# font-fit audit (scan.py HF8/W12/W13) and long-text/RTL stress (shotcheck.py --stress).
TY = SKILLS / "dk-typography"
RV = SKILLS / "dk-revamp"
import fontpick as FP  # noqa: E402  (search.py already put dk-typography/scripts on sys.path)
gfr = list(csv.DictReader(open(TY / "data" / "google-fonts.csv", encoding="utf-8")))
CLASSES = {"neo-grotesk", "grotesk-character", "geometric", "humanist", "rounded", "condensed", "wide", "techno", "mono", "slab",
           "serif-text", "serif-display", "didone", "serif-inscription", "display-heavy", "script", "pixel"}
check(len(gfr) >= 200 and all(r["class"] in CLASSES for r in gfr), f"google-fonts.csv: {len(gfr)} fonts, every class valid")
check(all(r["body_ok"] in ("0", "1") and r["commonness"] in ("0", "1", "2") and r["subsets"] for r in gfr), "google-fonts.csv body_ok/commonness/subsets filled")
check({r["family"] for r in gfr if r["commonness"] == "2"} >= {"Inter", "Roboto", "Poppins", "Fraunces", "Playfair Display"}, "AI-default fonts flagged commonness=2")
segs = list(csv.DictReader(open(TY / "data" / "font-context.csv", encoding="utf-8")))
badc = [s_["id"] for s_ in segs if not set(FP.split(s_["allowed_classes"]) + FP.split(s_["forbidden_classes"])) <= CLASSES]
check(not badc and all(s_["serif"] in ("forbidden", "conditional", "allowed") for s_ in segs), f"font-context.csv: {len(segs)} segments, classes + serif policy valid ({', '.join(badc) or 'ok'})")
mapped = [p_ for s_ in segs for p_ in FP.split(s_["products"])]
check(sorted(mapped) == sorted(slugs), f"every product maps to exactly one font segment ({len(set(slugs) - set(mapped))} missing, {len(mapped) - len(set(mapped))} double)")
conf = [s_["id"] for s_ in segs if s_["serif"] == "forbidden" and not SERIF_SET.issubset(set(FP.split(s_["forbidden_classes"])))] if (SERIF_SET := FP.SERIF_CLASSES) else []
check(not conf, f"segments with serif=forbidden also forbid every serif class ({', '.join(conf) or 'ok'})")
vrows = list(csv.DictReader(open(TY / "data" / "voices.csv", encoding="utf-8")))
gfam = {r["family"]: r for r in gfr}
vbad = [v["id"] for v in vrows if v["class"] != gfam.get(v["heading_font"], {}).get("class") or any(a not in gfam for a in FP.split(v["alt_heading"]) + ([v["rtl_font"]] if v["rtl_font"] else []))]
check(len(vrows) >= 35 and not vbad, f"voices.csv: {len(vrows)} voices, class matches heading font, alt/rtl fonts exist ({', '.join(vbad) or 'ok'})")
wbad = []
for v in vrows:
    for fam_, w_ in re.findall(r"family=([^:&]+):wght@([\d;]+)", v["css_import"]):
        f_ = fam_.replace("+", " ")
        if not set(w_.split(";")) <= set(gfam[f_]["weights"].split(";")):
            wbad.append(f"{v['id']}:{f_}")
check(not wbad, f"voices.csv css_import asks only for weights the font has ({', '.join(wbad) or 'ok'})")
sids = set(style_ids)
check(all(set(FP.split(v["styles"])) <= sids for v in vrows), "voices.csv styles column uses real style ids")
styles_cov = [sid for sid, r in style_ids.items() if r.get("status") == "active" and not any(sid in FP.split(v["styles"]) for v in vrows)]
check(not styles_cov, f"every active style has >= 1 curated voice ({', '.join(styles_cov) or 'ok'})")
# font regression cases
fc = list(csv.DictReader(open(TY / "tests" / "font-cases.csv", encoding="utf-8")))
ffail = []
for c in fc:
    argv = [c["brief"], "--json", "-p", "selftest"]
    for tok in [t.strip() for t in re.split(r"\s(?=--)", c["args"]) if t.strip()]:
        k, _, v = tok.partition("=")
        argv += [k, v.replace(";", ",")]
    r = subprocess.run([sys.executable, "-I", str(TY / "scripts" / "fontpick.py"), *argv], capture_output=True, text=True)
    try:
        d = json.loads(r.stdout)
    except ValueError:
        ffail.append(f"{c['id']}: crash {r.stderr[-120:]}"); continue
    w_ = d["ranked"][0]
    if d["segment"]["id"] != c["segment"] or d["segment"]["serif"] != c["serif"]:
        ffail.append(f"{c['id']}: segment {d['segment']['id']}/{d['segment']['serif']} != {c['segment']}/{c['serif']}")
    if w_["class"] in FP.split(c["winner_not_class"]):
        ffail.append(f"{c['id']}: winner {w_['heading']} is {w_['class']}")
    if c["winner_class_in"] and w_["class"] not in FP.split(c["winner_class_in"]):
        ffail.append(f"{c['id']}: winner class {w_['class']} not in {c['winner_class_in']}")
    if len(w_["why"]) != 5 or not all(w_["why"].values()):
        ffail.append(f"{c['id']}: winner lacks 5 written reasons")
check(not ffail, f"font-cases.csv: {len(fc)} briefs -> segment, serif policy, winner class ({'; '.join(ffail[:4]) or 'ok'})")
# design-system never hands a serif voice to a segment that forbids it (all products x 6 project names)
dsbad = []
for p_ in rows["product"]:
    for i in range(6):
        nm = f"proj {p_['slug']} {i}"
        f_ = FP.pick(p_["name"], product=p_["slug"], project=nm)
        pal_, vo_, _, _ = S.pick_variety(p_, S.seed_of(nm), {"palette": set(), "voice": set()}, font=f_)
        cls_ = gfam[vo_["heading_font"]]["class"]
        if (f_["segment"]["serif"] != "allowed" and cls_ in FP.SERIF_CLASSES) or cls_ in FP.split(f_["segment"]["forbidden_classes"]):
            dsbad.append(f"{p_['slug']}:{vo_['id']}")
check(not dsbad, f"--design-system voice respects the segment rule for {len(rows['product'])}x6 projects ({', '.join(dsbad[:4]) or 'ok'})")
# sitescan on fixtures: browser (if available) + static
fx = RV / "tests" / "fixtures"
with tempfile.TemporaryDirectory() as tmp:
    for mode in (["--static"], []):
        r = subprocess.run([sys.executable, "-I", str(RV / "scripts" / "sitescan.py"), str(fx / "legacy-it"), "--out", f"{tmp}/s{len(mode)}", *mode], capture_output=True, text=True)
        js = Path(tmp) / f"s{len(mode)}" / "site.json"
        if r.returncode != 0 or not js.exists():
            check(False, f"sitescan {'static' if mode else 'browser'} on legacy-it: exit {r.returncode} {r.stdout[-160:]}")
            continue
        d = json.loads(js.read_text(encoding="utf-8"))
        got = (FP.first_family(d["fonts"]["heading"]), d["colors"]["primary"], d["colors"]["background"], d["colors"]["text"], d.get("logo_file"),
               sorted(d["contacts"]["email"]), len([h for h in d["outline"] if h["tag"] == "h3"]))
        want = ("Poppins", "#1E5EFF", "#FFFFFF", "#16213A", "logo.svg", ["halo@kodekita.test"], 3)
        check(got == want, f"sitescan {'static' if mode else 'browser'} legacy-it: font/primary/bg/text/logo/email/h3 {got if got != want else 'ok'}")
        check((Path(tmp) / f"s{len(mode)}" / "CONTENT.md").read_text(encoding="utf-8").count("Konsultasi Gratis") >= 1, f"sitescan {'static' if mode else 'browser'}: CONTENT.md carries the CTA text")
    comps = []
    for c in ("comp-a", "comp-b", "comp-c"):
        out_ = Path(tmp) / f"{c}.json"
        subprocess.run([sys.executable, "-I", str(RV / "scripts" / "sitescan.py"), str(fx / c), "--fonts-only", "--out", str(out_)], capture_output=True, text=True)
        comps.append(str(out_))
    ok_ = all(Path(c).exists() for c in comps)
    r = subprocess.run([sys.executable, "-I", str(TY / "scripts" / "fontpick.py"), "jasa pembuatan aplikasi", "--site", f"{tmp}/s0/site.json", "--json",
                        *sum([["--competitor", c] for c in comps], [])], capture_output=True, text=True)
    d = json.loads(r.stdout) if r.stdout.strip().startswith("{") else {}
    w_ = (d.get("ranked") or [{}])[0]
    check(ok_ and w_.get("class") not in (None, "geometric") and "kompetitor" in w_.get("why", {}).get("pembeda", ""),
          f"fontpick with sitescan site + 3 geometric competitors picks a different class ({w_.get('heading')} {w_.get('class')})")
    # brand palette from site.json: roles kept, contrast fixed
    r = subprocess.run([sys.executable, "-I", str(SEARCH), "jasa pembuatan aplikasi", "--design-system", "-p", "Kodekita", "--brand", f"{tmp}/s0/site.json", "--persist", "--tokens", "css", "--out", tmp], capture_output=True, text=True)
    m_ = (Path(tmp) / "design-system" / "kodekita" / "MASTER.md")
    mt = m_.read_text(encoding="utf-8") if m_.exists() else ""
    check("#1E5EFF" in mt and "Mode: revamp" in mt and "FAIL" not in mt.split("Contrast")[-1].split("##")[0] and "Font-segment: software-house" in mt,
          "--brand site.json: MASTER.md keeps brand primary, revamp mode, contrast OK, font segment written")
    for hexes in ("#FFE600,#00C2FF", "#7FDBFF,#FF851B,#F5F5F5,#333333", "#0B5D4B"):
        b_ = S.brand_palette(S.load_brand(hexes), {})
        badp = [n for n, v_, ok in S.contrast_report(b_) if ok != "OK"]
        check(not badp, f"brand_palette({hexes}) passes every contrast pair ({', '.join(badp) or 'ok'})")
# font-fit audit + stress fixtures
r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "scan.py"), str(AUD / "tests" / "fixtures" / "serif-it"), "--json"], capture_output=True, text=True)
d = json.loads(r.stdout) if r.stdout.strip().startswith("{") else {}
check("HF8" in d.get("codes", []) and r.returncode == 1, f"scan.py fixture serif-it -> HF8 ({d.get('codes')})")
try:
    import playwright  # noqa: F401
    have_pw = True
except ImportError:
    have_pw = False
have_pw = have_pw and not DATA
if have_pw:
    with tempfile.TemporaryDirectory() as tmp:
        for name, want in (("stress-bad", {"LONG", "RTL", "RTL-ADVICE"}), ("stress-good", set())):
            r = subprocess.run([sys.executable, "-I", str(AUD / "scripts" / "shotcheck.py"), str(AUD / "tests" / "fixtures" / name), "--stress", "--json", "--out", tmp], capture_output=True, text=True)
            got = set(json.loads(r.stdout)["codes"]) & {"LONG", "RTL", "RTL-ADVICE"} if r.stdout.strip().startswith("{") else {"crash"}
            check(got == want, f"shotcheck --stress {name}: {sorted(got)} (want {sorted(want)})")
else:
    print("SKIP shotcheck --stress fixtures: Playwright not installed (UNVERIFIED, not PASS)")
# fontpick documented commands run (those without file arguments)
for d_ in [TY / "SKILL.md"]:
    for line in d_.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line.startswith("python3 SKILLS/dk-typography/scripts/fontpick.py") and "--site" not in line:
            argv = shlex.split(line)[2:]
            r = subprocess.run([sys.executable, "-I", str(TY / "scripts" / "fontpick.py"), *argv], capture_output=True, text=True)
            check(r.returncode == 0 and ("Dipilih" in r.stdout or "serif=" in r.stdout), f"dk-typography doc: fontpick.py {' '.join(argv)[:60]}")


# 11. v16: recipes, motion, objects, style tokens, doc counts, process gates
cats = sorted({r["category"] for r in rows["product"]})
rcp_ok = lambda r, c: (r["fits"] == "*" or c in r["fits"].split(";")) and c not in r["avoid"].split(";")
bad_cat = [c for c in cats if not [r for r in rcp if r["kind"] == "hero" and rcp_ok(r, c)] or len({r["shape"] for r in rcp if r["kind"] == "section" and r["id"] != "S8" and rcp_ok(r, c)}) < 4]
check(not bad_cat, f"every product category has >= 1 hero and >= 4 distinct section shapes in recipes.csv ({', '.join(bad_cat) or 'ok'})")
bad_pick = []
for pr in rows["product"]:
    rc = S.pick_recipes(pr, S.seed_of(pr["name"]))
    shapes = [rc["hero"]["shape"]] + [r["shape"] for r in rc["sections"]]
    if len(rc["sections"]) != 3 or len(set(shapes)) != len(shapes) or not rcp_ok(rc["hero"], pr["category"]):
        bad_pick.append(pr["slug"])
check(not bad_pick, f"pick_recipes gives a fitting hero + 3 sections of distinct shape for all products ({', '.join(bad_pick[:4]) or 'ok'})")
mrows = list(csv.DictReader(open(SKILLS / "dk-motion-charts-icons" / "data" / "motion.csv", encoding="utf-8")))
msets = list(csv.DictReader(open(SKILLS / "dk-motion-charts-icons" / "data" / "motion-sets.csv", encoding="utf-8")))
mids = {r["id"] for r in mrows}
check(len(mids) == len(mrows) and not [i for r in msets for i in r["ids"].split(";") if i and i not in mids], f"motion-sets.csv only references real motion ids ({len(mrows)} presets)")
tier_cats = {c for r in msets if r["role"] == "tier" for c in r["keywords"].split(";")}
bad_mo = []
for pr in rows["product"]:
    mo = S.pick_motion(pr, S.seed_of(pr["name"]))
    roles = {r for r, _, _ in mo["items"]}
    if not {"reveal", "hover", "press", "state", "reduced"} <= roles:
        bad_mo.append(pr["slug"])
check(not bad_mo, f"pick_motion gives reveal/hover/press/state/reduced for all products ({', '.join(bad_mo[:4]) or 'ok'}); categories without explicit tier use standard")
scenes = list(csv.DictReader(open(SKILLS / "dk-motion-charts-icons" / "data" / "scenes.csv", encoding="utf-8")))
bad_sc = [r["id"] for r in scenes if not r["source"].startswith("http") or not r["evidence"] or [i for i in r["motion_ids"].split(";") if i not in mids]]
check(scenes and not bad_sc, f"scenes.csv: every scene has a source URL, evidence path and real motion ids ({', '.join(bad_sc) or len(scenes)})")
cine = [k for r in msets if r["tier"] == "cinematic" and r["role"] == "tier" for k in r["keywords"].split(";")]
slugs = {pr["slug"]: pr for pr in rows["product"]}
bad_ci = [k for k in cine if k not in slugs or not S.pick_motion(slugs[k], 1)["scenes"]]
check(cine and not bad_ci, f"cinematic tier slugs exist and get scenes ({', '.join(bad_ci) or len(cine)})")
dfs = list(csv.DictReader(open(SKILLS / "dk-typography" / "data" / "display-fonts.csv", encoding="utf-8")))
bad_df = [r["family"] for r in dfs if r["class"] not in ("serif", "sans") or f"f[]={r['slug']}@" not in r["css_import"] or not r["license"]]
check(dfs and not bad_df, f"display-fonts.csv: class serif|sans, Fontshare css_import per slug, licence noted ({', '.join(bad_df) or len(dfs)})")
objs = {r["category"] for r in csv.DictReader(open(SKILLS / "dk-style" / "data" / "objects.csv", encoding="utf-8"))}
check(set(cats) <= objs, f"objects.csv covers every product category ({', '.join(sorted(set(cats) - objs)) or 'ok'})")
badst = [r["id"] for r in rows["style"] if r.get("status") == "active" and (not re.match(r"^\d+-\d+px$", r["radius"]) or r["shadow"].strip().lower() in ("", "per css_cues"))]
check(not badst, f"every active style has a readable radius (N-Mpx) and shadow word ({', '.join(badst[:5]) or 'ok'})")
ux_ids = {r["id"] for r in rows["ux"]}
check(set(S.UX_CORE) <= ux_ids, "UX_CORE ids all exist in ux-guidelines.csv")
# doc counts must match the data they describe (v16: docs drifted after data grew)
def doc_has(f, pat, n):
    t = (SKILLS / f).read_text(encoding="utf-8") if not f.startswith("..") else (SKILLS.parent.parent / f[3:]).read_text(encoding="utf-8")
    m = re.search(pat, t)
    return bool(m) and int(m.group(1)) == n, (m.group(1) if m else "none")
pal_n = len(list(csv.DictReader(open(SKILLS / "dk-style" / "data" / "palettes.csv", encoding="utf-8"))))
icon_n = len(list(csv.DictReader(open(SKILLS / "dk-motion-charts-icons" / "data" / "icons.csv", encoding="utf-8"))))
stack_n = len(list(csv.DictReader(open(SKILLS / "dk-stack" / "data" / "stacks.csv", encoding="utf-8"))))
cnt = [("dk-industry/SKILL.md", r"products\.csv \((\d+) produk", len(rows["product"])), ("dk-ux/SKILL.md", r"ux-guidelines\.csv - (\d+) panduan", len(rows["ux"])),
       ("dk-motion-charts-icons/SKILL.md", r"motion\.csv - (\d+) preset GSAP", len(mrows)), ("dk-motion-charts-icons/SKILL.md", r"icons\.csv - (\d+) ikon terkurasi", icon_n),
       ("dk-style/SKILL.md", r"styles\.csv - (\d+) gaya", len(rows["style"])), ("dk-style/SKILL.md", r"(\d+) arketipe palet", pal_n),
       ("dk-stack/SKILL.md", r"stacks\.csv - (\d+) stack", stack_n), ("dk-core/SKILL.md", r"recipes\.csv`? \((\d+) resep", len(rcp)),
       ("../README.md", r"(\d+) produk,", len(rows["product"])), ("../README.md", r"\| (\d+) panduan UX", len(rows["ux"])), ("../README.md", r"\| (\d+) gaya,", len(rows["style"])),
       ("../README.md", r"(\d+) arketipe palet", pal_n), ("../README.md", r"(\d+) motion, \d+ grafik", len(mrows)), ("../README.md", r"(\d+) ikon", icon_n), ("../README.md", r"\| (\d+) stack \|", stack_n),
       ("../README.md", r"(\d+) resep komposisi", len(rcp))]
drift = []
for f, pat, n in cnt:
    ok, got = doc_has(f, pat, n)
    if not ok:
        drift.append(f"{f}: docs say {got}, data has {n}")
check(not drift, "doc counts match the CSVs (" + ("; ".join(drift) or "ok") + ")")
# process gates: a full-pipeline project with placeholders / no motion / no research must fail; a filled one passes
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run([sys.executable, "-I", str(SEARCH), "kasir umkm toko", "--design-system", "-p", "Toko Uji", "--persist", "--tokens", "both", "--out", tmp], capture_output=True, text=True)
    proj = Path(tmp) / "design-system" / "toko-uji"
    page = Path(tmp) / "landing.html"
    page.write_text("<!doctype html><html lang=id><head><title>x</title></head><body><main><h1>Halo</h1><p>Teks</p></main></body></html>", encoding="utf-8")
    scan = lambda: set(json.loads(subprocess.run([sys.executable, "-I", str(AUDIT / "scripts" / "scan.py"), str(page), "--master", str(proj / "MASTER.md"), "--json"], capture_output=True, text=True).stdout or '{"codes":["crash"]}')["codes"])
    c0 = scan()
    check({"HF9", "HF10", "HF11", "HF12", "HF13", "HF14"} <= c0, f"process gates fire on an empty page + unfilled MASTER/RESEARCH ({sorted(c for c in c0 if c.startswith('HF') and int(c[2:]) >= 9)})")
    mt = (proj / "MASTER.md").read_text(encoding="utf-8")
    (proj / "MASTER.md").write_text(re.sub(r"\(isi[^)\n]*\)", "terisi", mt), encoding="utf-8")
    for nm in ("a", "b"):
        ev = proj / "research" / nm
        ev.mkdir(parents=True)
        (ev / "evidence.json").write_text(json.dumps({"status": "ok"}), encoding="utf-8")
        (ev / "desktop-fold.png").write_bytes(b"\x89PNG")
    blk = lambda n, extra: f"\n### Kompetitor {n}: K{n}\n- Source level: {extra}\n- Motion & micro-animation: hover naik 2px\n"
    rt = ("# R\n" + blk(1, "observed | Tanggal cek: 2026-12-07\n- Evidence: research/a") + blk(2, "observed | Tanggal cek: 2026-12-07\n- Evidence: research/b")
          + blk(3, "memory-unverified | Tanggal cek: 2026-12-07\n- Blocked-reason: ERR_TUNNEL_CONNECTION_FAILED") + "\n" + "\n".join(f"- Keluhan: x{i} | Sumber: https://example.com/{i} | Dampak ke desain: y" for i in range(3)) + "\nResearch status: observed\n")
    (proj / "RESEARCH.md").write_text(rt, encoding="utf-8")
    (page.parent / "f1.png").write_bytes(b"\x89PNG"); (page.parent / "f2.png").write_bytes(b"\x89PNG")
    page.write_text("<!doctype html><html lang=id><head><title>x</title><style>a{transition:opacity .2s}b{transition:transform .2s}i{transition:color .2s}.r{animation:u .5s both}@keyframes u{from{opacity:0}}@media (prefers-reduced-motion:reduce){*{animation:none;transition:none}}</style></head><body><main><h1 data-signature=\"x\">Halo</h1><p>Teks</p><img src=\"f1.png\" alt=\"a\"><img src=\"f2.png\" alt=\"b\"></main></body></html>", encoding="utf-8")
    c1 = scan()
    G = {"HF9", "HF10", "HF11", "HF12", "HF13", "HF14"}
    check(not (G & c1), f"process gates pass once motion, signature, MASTER, RESEARCH evidence and images are filled ({sorted(c1 & G)})")
    (proj / "RESEARCH.md").write_text(rt.replace("- Evidence: research/b", "- Evidence: research/nope"), encoding="utf-8")
    check("HF12" in scan(), "HF12 fires when an 'observed' competitor points at a missing evidence folder")
    (proj / "RESEARCH.md").write_text(rt, encoding="utf-8"); page.write_text(page.read_text(encoding="utf-8").replace('<img src="f1.png" alt="a"><img src="f2.png" alt="b">', ""), encoding="utf-8")
    check("HF14" in scan(), "HF14 fires on a page without real images")
    # jalur flagship: competitors alone are not enough; 2 observed taste references with an 'Adegan:' line are
    page.write_text(page.read_text(encoding="utf-8").replace("<p>Teks</p>", '<p>Teks</p><img src="f1.png" alt="a"><img src="f2.png" alt="b">'), encoding="utf-8")
    (proj / "MASTER.md").write_text(re.sub(r"(?m)^- Jalur: \w+", "- Jalur: flagship", (proj / "MASTER.md").read_text(encoding="utf-8")), encoding="utf-8")
    check("HF12" in scan(), "jalur flagship: HF12 fires without observed taste references")
    ref = lambda n, ev: f"\n### Referensi {n}: R{n}\n- Source level: observed\n- Evidence: research/{ev}\n- Motion & micro-animation: scrub\n- Adegan: sticky stage 5vh, scrub 13\n"
    (proj / "RESEARCH.md").write_text(rt + ref(1, "a") + ref(2, "b"), encoding="utf-8")
    check("HF12" not in scan(), "jalur flagship: HF12 passes with 1+ competitor and 2 observed references")
    check("HF16" in scan(), "jalur flagship: HF16 fires on a page without a scroll scene")
    page.write_text(page.read_text(encoding="utf-8").replace("<p>Teks</p>", '<section data-scene="scene-cutout-stage" style="height:400vh"><div style="position:sticky;top:0">x</div></section>'), encoding="utf-8")
    check("HF16" not in scan(), "jalur flagship: HF16 passes with data-scene + sticky stage")
    (page.parent / "f2.png").write_bytes(b"\x89PNG" + b"0" * 700_000)
    check("HF16" in scan(), "jalur flagship: HF16 fires on an image over the 600 KB budget")

# assets.py cutout: background connected to the edge goes transparent, a light hole inside the object stays
try:
    from PIL import Image, ImageDraw
    with tempfile.TemporaryDirectory() as tmp:
        im = Image.new("RGB", (200, 160), (250, 250, 248)); d = ImageDraw.Draw(im)
        d.ellipse((50, 30, 150, 130), fill=(40, 90, 60)); d.ellipse((90, 70, 110, 90), fill=(252, 252, 250))
        im.save(Path(tmp) / "o.png")
        subprocess.run([sys.executable, "-I", str(SKILLS / "dk-style" / "scripts" / "assets.py"), "cutout", str(Path(tmp) / "o.png"), "--out", str(Path(tmp) / "c")], capture_output=True)
        c = Image.open(Path(tmp) / "c.webp").convert("RGBA")
        check(c.getpixel((0, 0))[3] == 0 and c.getpixel((c.width // 2, c.height // 2))[3] == 255, "assets.py cutout: edge background transparent, inner light area kept")
except ImportError:
    print("SKIP assets.py cutout test (Pillow not installed)")

print(f"\n{len(fails)} failure(s)")
sys.exit(1 if fails else 0)
