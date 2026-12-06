#!/usr/bin/env python3
"""dk-audit diversity: apakah hasil beberapa proyek terlihat sama? (monoton lintas proyek)

Dua mode:
  1. Halaman jadi: bandingkan 2+ halaman HTML (file atau folder berisi index.html / landing.html).
     Dimensi: warna (keluarga hue + terang/gelap), font, bentuk & urutan section, radius, dan bila
     Playwright + Pillow tersedia, screenshot layar pertama 1280x800 (visual).
       python3 SKILLS/dk-audit/scripts/diversity.py projA/landing.html projB/landing.html projC/
  2. Brief: jalankan search.py --design-system untuk beberapa brief lalu bandingkan pilihan
     gaya, palet, suara tipe, resep hero/section, dan skor koherensi.
       python3 SKILLS/dk-audit/scripts/diversity.py --briefs "klinik gigi:Senyum" "kopi susu cafe:Kopi Kita"
       python3 SKILLS/dk-audit/scripts/diversity.py --demo      # 5 brief bawaan lintas industri

Pasangan dengan kemiripan >= --threshold (default 0.75) ditandai MIRIP.
Exit 0 = tidak ada pasangan mirip, 1 = ada, 2 = masukan salah.
"""
import argparse, json, math, re, subprocess, sys
from difflib import SequenceMatcher
from html.parser import HTMLParser
from itertools import combinations
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILLS = HERE.parent.parent
sys.path.insert(0, str(SKILLS / "dk-core" / "scripts"))
from coherence import hue_family, _rgb  # noqa: E402

DEMO = ["klinik gigi keluarga:Senyum Sehat", "kopi susu cafe:Kopi Kita", "SaaS invoice UMKM:Tagih", "bengkel motor:Garasi Kita",
        "tiket konser musik:Pekan Bunyi"]
GENERIC = {"serif", "sans-serif", "monospace", "system-ui", "ui-sans-serif", "ui-serif", "ui-monospace", "cursive", "fantasy",
           "inherit", "initial", "-apple-system", "blinkmacsystemfont", "segoe ui", "arial", "helvetica", "helvetica neue", "var"}


# ---------- halaman ----------
class Node:
    __slots__ = ("tag", "attrs", "kids", "parent")

    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.kids, self.parent = tag, attrs, [], parent

    def walk(self):
        yield self
        for k in self.kids:
            yield from k.walk()


VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root", {}, None)
        self.cur = self.root
        self.styles, self.css_links, self._in_style = [], [], False

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        n = Node(tag, a, self.cur)
        self.cur.kids.append(n)
        if tag == "link" and "stylesheet" in a.get("rel", ""):
            self.css_links.append(a.get("href", ""))
        if tag == "style":
            self._in_style = True
        if tag not in VOID:
            self.cur = n

    def handle_endtag(self, tag):
        if tag == "style":
            self._in_style = False
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def handle_data(self, d):
        if self._in_style:
            self.styles.append(d)


def page_file(p):
    p = Path(p)
    if p.is_dir():
        for name in ("landing.html", "index.html"):
            if (p / name).is_file():
                return p / name
        hits = sorted(p.glob("*.html"))
        return hits[0] if hits else None
    return p if p.is_file() else None


def css_of(f, t):
    css = "\n".join(t.styles)
    for href in t.css_links:
        if href.startswith(("http", "//")):
            continue
        cf = (f.parent / href.split("?")[0])
        if cf.is_file():
            css += "\n" + cf.read_text(encoding="utf-8", errors="ignore")
    for m in re.finditer(r"@import\s+url\(['\"]?([^'\")]+\.css)['\"]?\)", css):
        cf = f.parent / m.group(1)
        if cf.is_file():
            css += "\n" + cf.read_text(encoding="utf-8", errors="ignore")
    return css


def color_vec(css):
    vec = {}
    hexes = re.findall(r"#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b", css)
    for h in hexes:
        if len(h) == 3:
            h = "".join(c * 2 for c in h)
        fam = hue_family("#" + h)
        if fam == "neutral":
            r, g, b = _rgb("#" + h)
            fam = "neutral-dark" if (r + g + b) / 3 < 0.35 else "neutral-light"
        vec[fam] = vec.get(fam, 0) + 1
    bg = re.search(r"--color-background\s*:\s*(#[0-9a-fA-F]{6})", css)
    if bg:
        r, g, b = _rgb(bg.group(1))
        vec["ground-dark" if (r + g + b) / 3 < 0.35 else "ground-light"] = max(3, sum(vec.values()) // 4)
    return vec


def fonts_of(css):
    fams = set()
    for m in re.finditer(r"font-family\s*:\s*([^;}{]+)", css):
        for part in m.group(1).split(","):
            name = part.strip().strip("'\"").lower()
            if name and not name.startswith("var(") and name not in GENERIC:
                fams.add(name)
                break
    for m in re.finditer(r"family=([A-Za-z0-9+]+)", css):
        fams.add(m.group(1).replace("+", " ").lower())
    return fams


def radii_of(css):
    return {v.strip() for v in re.findall(r"border-radius\s*:\s*([^;}{]+)", css) if "var(" not in v} | \
           {v.strip() for v in re.findall(r"--radius[\w-]*\s*:\s*([^;}{]+)", css)}


def shape(sec):
    tags = [n.tag for n in sec.walk()]
    imgs, svgs = tags.count("img") + tags.count("video") + tags.count("picture"), tags.count("svg")
    if "table" in tags:
        kind = "table"
    elif "form" in tags or tags.count("input") >= 2:
        kind = "form"
    else:
        kind = "text"
        for n in sec.walk():  # grid = 3+ siblings sharing a class
            cls = [k.attrs.get("class", "").split(" ")[0] for k in n.kids if k.attrs.get("class")]
            top = max((cls.count(c) for c in set(cls)), default=0)
            if top >= 3:
                kind = f"grid{min(top, 6)}"
                break
            lis = [k for k in n.kids if k.tag == "li"]
            if len(lis) >= 4 and kind == "text":
                kind = "list"
    media = "+img" if imgs else ("+svg" if svgs else "")
    return kind + media


def sections(root):
    main = next((n for n in root.walk() if n.tag == "main"), None)
    secs = [n for n in root.walk() if n.tag in ("section", "header", "footer")]
    if not secs and main:
        secs = [k for k in main.kids if k.tag not in ("script", "style")]
    return [shape(s) for s in secs]


def page_features(p):
    f = page_file(p)
    if not f:
        return None
    t = Tree()
    t.feed(f.read_text(encoding="utf-8", errors="ignore"))
    css = css_of(f, t)
    return {"file": str(f), "color": color_vec(css), "fonts": fonts_of(css), "sections": sections(t.root), "radii": radii_of(css)}


def cosine(a, b):
    keys = set(a) | set(b)
    num = sum(a.get(k, 0) * b.get(k, 0) for k in keys)
    den = math.sqrt(sum(v * v for v in a.values())) * math.sqrt(sum(v * v for v in b.values()))
    return num / den if den else 0.0


def jaccard(a, b):
    return len(a & b) / len(a | b) if (a | b) else 1.0


def screenshots(files):
    """Thumbnail RGB 32x20 layar pertama per file; {} bila Playwright/Pillow tidak ada."""
    try:
        from playwright.sync_api import sync_playwright
        from PIL import Image
        import io, os, shutil
    except Exception:
        return {}
    out = {}
    try:
        with sync_playwright() as p:
            try:
                br = p.chromium.launch()
            except Exception:
                exe = os.environ.get("DK_CHROME") or next((shutil.which(n) for n in ("google-chrome", "chromium", "chromium-browser") if shutil.which(n)), None)
                if not exe:
                    return {}
                br = p.chromium.launch(executable_path=exe)
            pg = br.new_page(viewport={"width": 1280, "height": 800})
            for f in files:
                pg.goto(Path(f).resolve().as_uri())
                pg.wait_for_timeout(600)  # animasi masuk selesai
                img = Image.open(io.BytesIO(pg.screenshot())).convert("RGB").resize((32, 20))
                raw = img.tobytes()
                out[f] = [tuple(raw[i:i + 3]) for i in range(0, len(raw), 3)]
            br.close()
    except Exception:
        return {}
    return out


def visual_sim(a, b):
    d = sum(abs(x - y) for pa, pb in zip(a, b) for x, y in zip(pa, pb)) / (len(a) * 3 * 255)
    return 1 - d


W = {"warna": 0.3, "font": 0.25, "struktur": 0.25, "radius": 0.05, "visual": 0.15}


def compare_pages(paths, threshold, use_shots=True):
    feats = []
    for p in paths:
        ft = page_features(p)
        if not ft:
            print(f"ERROR: tidak ada HTML di {p}")
            sys.exit(2)
        feats.append(ft)
    shots = screenshots([f["file"] for f in feats]) if use_shots else {}
    rows = []
    for a, b in combinations(feats, 2):
        dims = {"warna": cosine(a["color"], b["color"]), "font": jaccard(a["fonts"], b["fonts"]),
                "struktur": SequenceMatcher(None, a["sections"], b["sections"]).ratio(), "radius": jaccard(a["radii"], b["radii"])}
        if a["file"] in shots and b["file"] in shots:
            dims["visual"] = visual_sim(shots[a["file"]], shots[b["file"]])
        tot = sum(W[k] * v for k, v in dims.items()) / sum(W[k] for k in dims)
        rows.append((a["file"], b["file"], round(tot, 2), {k: round(v, 2) for k, v in dims.items()}))
    return feats, rows, bool(shots)


# ---------- brief ----------
def design_of(brief, name):
    r = subprocess.run([sys.executable, "-I", str(SKILLS / "dk-core" / "scripts" / "search.py"), brief, "--design-system", "-p", name],
                       capture_output=True, text=True)
    out = r.stdout
    final = re.search(r"Direction \w+: (\S+) <= final", out)
    var = re.search(r"Variety[^:]*: palette=(\S+) \((\w[\w-]*)\) \| voice=(\S+)", out)
    rec = re.search(r"Recipes[^:]*: hero (H\d+)[^+]*\+ ([^|\n]+)", out)
    coh = re.search(r"koherensi (-?\d+)", out)
    if not (final and var):
        return {"brief": brief, "name": name, "error": out.strip()[-200:] or r.stderr.strip()[-200:]}
    secs = set(re.findall(r"\bS\d+\b", rec.group(2))) if rec else set()
    return {"brief": brief, "name": name, "style": final.group(1), "palette": var.group(1), "ground": var.group(2), "voice": var.group(3),
            "hero": rec.group(1) if rec else "", "sections": secs, "coherence": int(coh.group(1)) if coh else None}


def compare_briefs(specs, threshold):
    ds = []
    for s in specs:
        brief, _, name = s.partition(":")
        ds.append(design_of(brief.strip(), (name or brief).strip()))
    bad = [d for d in ds if "error" in d]
    if bad:
        for d in bad:
            print(f"ERROR {d['brief']}: {d['error']}")
        sys.exit(2)
    rows = []
    for a, b in combinations(ds, 2):
        dims = {"gaya": float(a["style"] == b["style"]), "palet": float(a["palette"] == b["palette"]), "suara": float(a["voice"] == b["voice"]),
                "hero": float(a["hero"] == b["hero"]), "section": jaccard(a["sections"], b["sections"]), "latar": float(a["ground"] == b["ground"])}
        w = {"gaya": 0.2, "palet": 0.3, "suara": 0.2, "hero": 0.15, "section": 0.1, "latar": 0.05}
        rows.append((a["name"], b["name"], round(sum(w[k] * v for k, v in dims.items()), 2), dims))
    return ds, rows


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pages", nargs="*", help="file HTML atau folder proyek")
    ap.add_argument("--briefs", nargs="+", metavar="BRIEF:NAMA", help="bandingkan keluaran search.py --design-system")
    ap.add_argument("--demo", action="store_true", help="5 brief bawaan lintas industri")
    ap.add_argument("--threshold", type=float, default=0.75)
    ap.add_argument("--no-shots", action="store_true", help="lewati perbandingan screenshot")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    if a.demo or a.briefs:
        specs = (a.briefs or []) + (DEMO if a.demo else [])
        if len(specs) < 2:
            print("ERROR: butuh >= 2 brief"); return 2
        items, rows = compare_briefs(specs, a.threshold)
        mirip = [r for r in rows if r[2] >= a.threshold]
        if a.json:
            print(json.dumps({"designs": [{**d, "sections": sorted(d["sections"])} for d in items],
                              "pairs": [{"a": x, "b": y, "score": s, "dims": d} for x, y, s, d in rows], "similar": len(mirip)}, ensure_ascii=False))
            return 1 if mirip else 0
        print("Keluaran design system per brief:")
        for d in items:
            print(f"- {d['name']:<18} gaya={d['style']:<16} palet={d['palette']:<16} ({d['ground']}) suara={d['voice']:<18} hero={d['hero']} section={','.join(sorted(d['sections']))} koherensi={d['coherence']}")
        n = len(items)
        print(f"Keragaman: {len({d['style'] for d in items})}/{n} gaya, {len({d['palette'] for d in items})}/{n} palet, "
              f"{len({d['voice'] for d in items})}/{n} suara, {len({d['hero'] for d in items})}/{n} hero")
    else:
        if len(a.pages) < 2:
            print("ERROR: butuh >= 2 halaman (atau --briefs / --demo)"); return 2
        items, rows, shot = compare_pages(a.pages, a.threshold, not a.no_shots)
        mirip = [r for r in rows if r[2] >= a.threshold]
        if a.json:
            print(json.dumps({"pages": [f["file"] for f in items], "visual": shot,
                              "pairs": [{"a": x, "b": y, "score": s, "dims": d} for x, y, s, d in rows], "similar": len(mirip)}, ensure_ascii=False))
            return 1 if mirip else 0
        print(f"Halaman: {len(items)} | screenshot: {'ya' if shot else 'tidak (Playwright/Pillow tidak ada; dimensi visual dilewati)'}")
    print(f"Kemiripan berpasangan (MIRIP bila >= {a.threshold}):")
    for x, y, s, d in sorted(rows, key=lambda r: -r[2]):
        tag = "MIRIP" if s >= a.threshold else "beda "
        dims = " ".join(f"{k}={v:.2f}" for k, v in d.items())
        print(f"  {tag} {s:.2f}  {Path(x).parent.name if '/' in x else x} vs {Path(y).parent.name if '/' in y else y}  [{dims}]")
    print(f"Hasil: {len(mirip)} pasangan mirip dari {len(rows)}" + (" -> ganti palet/suara/resep salah satunya (search.py --palette/--voice/--direction) atau ubah komposisi" if mirip else ""))
    return 1 if mirip else 0


if __name__ == "__main__":
    sys.exit(main())
