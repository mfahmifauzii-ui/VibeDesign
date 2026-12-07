#!/usr/bin/env python3
"""benchmark.py - dk-industry v17.2: products.csv must be built from OBSERVED brands, not from memory.

  python3 benchmark.py observe <industry-slug> "Brand=https://url" ... [--shots DIR]
        Opens each site with dk-competitor/scripts/observe.py, keeps evidence.json + observed.md under
        dk-industry/data/evidence/<industry>/<brand>/, writes screenshots to --shots (NOT into the repo), and prints a
        compact summary (fonts, dominant colours from the screenshot, nav, CTAs, prices, section order, motion).
  python3 benchmark.py add FILE.json
        Appends rows to data/benchmarks.csv. FILE.json = list of objects with the benchmarks.csv columns; the
        qualitative fields (layout, main_flow, features, content, ux) are written by whoever LOOKED at the page.
  python3 benchmark.py report [--min 5]
        Per industry: observed brand count, and which products.csv rows still have fewer than --min observed brands.
  python3 benchmark.py check [--min 5]
        Exit 1 if a product listed in benchmarks.csv has < --min rows with level=observed, or a row points to a missing evidence.json.

Honesty rules: level=observed only when evidence.json exists with status ok. A site that does not load is recorded as
level=blocked with the reason; it does not count. Never fill colours/fonts from memory: they come from evidence + screenshot.
"""
import argparse, csv, json, re, shutil, subprocess, sys, tempfile
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
IND = HERE.parent
SKILLS = IND.parent
DATA = IND / "data"
BENCH = DATA / "benchmarks.csv"
EVID = DATA / "evidence"
OBSERVE = SKILLS / "dk-competitor" / "scripts" / "observe.py"
COLS = ["industry", "brand", "url", "kind", "origin", "checked", "level", "heading_font", "body_font", "colors", "nav", "primary_cta",
        "prices", "section_order", "layout", "main_flow", "features", "content", "ux", "evidence"]


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def dominant_colors(png, n=5):
    """Top colours of a screenshot, quantised; photo-heavy pages give a photo palette, so read it together with the image."""
    try:
        from PIL import Image
    except Exception:
        return []
    im = Image.open(png).convert("RGB")
    im.thumbnail((160, 160))
    q = im.quantize(colors=12, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()
    cnt = Counter(q.get_flattened_data() if hasattr(q, 'get_flattened_data') else q.getdata())
    out = []
    for idx, c in cnt.most_common(n):
        r, g, b = pal[idx * 3: idx * 3 + 3]
        out.append(f"#{r:02X}{g:02X}{b:02X} {round(100 * c / sum(cnt.values()))}%")
    return out


def page_text(url, limit=3500):
    """Visible text of the page (what a visitor reads: services, prices, steps). Saved next to evidence.json."""
    import os
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            try:
                b = p.chromium.launch()
            except Exception:
                b = p.chromium.launch(executable_path=os.environ["DK_CHROME"], args=["--no-sandbox"])
            pg = b.new_page(viewport={"width": 1280, "height": 900})
            pg.goto(url, wait_until="domcontentloaded", timeout=45000)
            pg.wait_for_timeout(2500)
            t = pg.evaluate("document.body.innerText")
            b.close()
        return re.sub(r"\n{3,}", "\n\n", t).strip()[:limit]
    except Exception as e:  # noqa: BLE001
        return f"(page text unavailable: {e})"


def read_rows():
    if not BENCH.exists():
        return []
    with open(BENCH, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def cmd_observe(a):
    shots = Path(a.shots or tempfile.mkdtemp(prefix="dk-bench-"))
    shots.mkdir(parents=True, exist_ok=True)
    print(f"screenshots -> {shots}")
    for pair in a.sites:
        brand, _, url = pair.partition("=")
        if not url:
            print(f"SKIP '{pair}': use Brand=https://url")
            continue
        tmp = shots / ("_" + slug(brand))
        r = subprocess.run([sys.executable, str(OBSERVE), url, "--out", str(tmp)], capture_output=True, text=True, timeout=240)
        dirs = [d for d in tmp.glob("*") if d.is_dir()] if tmp.exists() else []
        ev = dirs[0] / "evidence.json" if dirs else None
        if not ev or not ev.is_file():
            print(f"BLOCKED {brand} {url}: {(r.stdout + r.stderr).strip().splitlines()[-1][:160] if (r.stdout + r.stderr).strip() else 'no output'}")
            continue
        e = json.loads(ev.read_text(encoding="utf-8"))
        if e.get("status") != "ok":
            print(f"BLOCKED {brand} {url}: status {e.get('status')} {e.get('reason', '')[:120]}")
            continue
        dest = EVID / slug(a.industry) / slug(brand)
        dest.mkdir(parents=True, exist_ok=True)
        shutil.copy(ev, dest / "evidence.json")
        if (dirs[0] / "observed.md").is_file():
            shutil.copy(dirs[0] / "observed.md", dest / "observed.md")
        (dest / "text.txt").write_text(page_text(url), encoding="utf-8")
        fold = dirs[0] / "desktop-fold.png"
        f = e.get("fonts", {})
        secs = [f"{s.get('heading') or '-'}" for s in e.get("sections", [])[:12]]
        print(f"\n== {brand}  {url}\n   shots: {dirs[0]}\n   title: {e.get('title')}\n   fonts: {f.get('heading')} / {f.get('body')} (h1 {f.get('headingPx')}px, ratio {f.get('ratio')})"
              f"\n   colours(screenshot): {', '.join(dominant_colors(fold)) if fold.is_file() else '-'}\n   nav: {e.get('nav')}\n   ctas: {[c.get('text') for c in e.get('ctas', [])[:5]]}"
              f"\n   prices: {e.get('prices')[:6] if e.get('prices') else '-'}\n   sections: {secs}\n   forms: {[[x.get('name') for x in fm.get('fields', [])] for fm in e.get('forms', [])]}"
              f"\n   motion libs: {e.get('motion', {}).get('libs')} reduced-motion: {e.get('motion', {}).get('hasReducedMotionBlock')}\n   evidence: {dest.relative_to(SKILLS.parent)}")


def cmd_add(a):
    new = json.loads(Path(a.file).read_text(encoding="utf-8"))
    rows = read_rows()
    have = {(r["industry"], r["brand"].lower()) for r in rows}
    n = 0
    for r in new:
        miss = [c for c in COLS if c not in r]
        if miss:
            raise SystemExit(f"{r.get('brand')}: missing columns {miss}")
        if r["level"] == "observed":
            ev = DATA / r["evidence"] if r["evidence"] else None
            if not ev or not (ev.parent / "evidence.json").is_file():
                raise SystemExit(f"{r['brand']}: level=observed needs an evidence folder with evidence.json ({r['evidence']})")
            for k in ("layout", "main_flow", "features", "content", "ux"):
                if len(str(r[k]).strip()) < 12:
                    raise SystemExit(f"{r['brand']}: '{k}' is empty/too short; describe what you saw, do not leave it for later")
        if (r["industry"], r["brand"].lower()) in have:
            continue
        rows.append({c: r[c] for c in COLS})
        n += 1
    with open(BENCH, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLS)
        w.writeheader()
        w.writerows(rows)
    print(f"added {n} rows, total {len(rows)}")


def counts():
    c = defaultdict(int)
    for r in read_rows():
        if r["level"] == "observed":
            c[r["industry"]] += 1
    return c


def cmd_report(a):
    c = counts()
    with open(DATA / "products.csv", newline="", encoding="utf-8") as f:
        prods = [r["slug"] for r in csv.DictReader(f)]
    done = [s for s in prods if c.get(s, 0) >= a.min]
    print(f"products with >= {a.min} observed brands: {len(done)}/{len(prods)}")
    for k, v in sorted(c.items()):
        print(f"  {k}: {v} observed" + ("" if k in prods else "  (not in products.csv yet)"))


def cmd_check(a):
    c = counts()
    bad = []
    for r in read_rows():
        if r["level"] == "observed" and not (DATA / r["evidence"]).exists():
            bad.append(f"{r['industry']}/{r['brand']}: evidence missing {r['evidence']}")
    for k, v in c.items():
        if v < a.min:
            bad.append(f"{k}: only {v} observed brands (min {a.min})")
    print("\n".join(bad) if bad else f"benchmarks OK ({len(c)} industries)")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    o = sub.add_parser("observe"); o.add_argument("industry"); o.add_argument("sites", nargs="+"); o.add_argument("--shots")
    d = sub.add_parser("add"); d.add_argument("file")
    r = sub.add_parser("report"); r.add_argument("--min", type=int, default=5)
    k = sub.add_parser("check"); k.add_argument("--min", type=int, default=5)
    a = ap.parse_args()
    {"observe": cmd_observe, "add": cmd_add, "report": cmd_report, "check": cmd_check}[a.cmd](a)
