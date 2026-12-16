#!/usr/bin/env python3
"""DK Search v13 - BM25 retrieval over the CSVs of all dk-* skills. Python 3 stdlib only.

One shared copy lives in dk-core/scripts/. Every skill calls this file.
SKILLS = the folder holding dk-core, dk-industry, ... (e.g. ~/.claude/skills).

Examples:
  python3 SKILLS/dk-core/scripts/search.py "fintech banking" --domain product
  python3 SKILLS/dk-core/scripts/search.py "editorial" --domain style
  python3 SKILLS/dk-core/scripts/search.py "fade slide" --domain motion
  python3 SKILLS/dk-core/scripts/search.py "umrah package" --domain landing
  python3 SKILLS/dk-core/scripts/search.py "form validation" --stack react
  python3 SKILLS/dk-core/scripts/search.py "fintech BPR" --design-system -p "BPR Sejahtera" --tokens css
  python3 SKILLS/dk-core/scripts/search.py "fintech BPR" --design-system -p "BPR Sejahtera" --persist --tokens both --preview
  python3 SKILLS/dk-core/scripts/search.py --seed "BPR Sejahtera"

Exit codes: 0 = results, 2 = usage error, 3 = 0 results (never present as data).
"""
import argparse, csv, hashlib, json, math, re, sys
from collections import Counter
from pathlib import Path

SKILLS_BASE = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(SKILLS_BASE / "dk-typography" / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import fontpick  # noqa: E402  v15 font decision (segment gate + scoring)
import coherence  # noqa: E402  skor koherensi gaya x palet x suara

# domain -> (skill folder, csv, searchable fields)
DOMAINS = {
    "product":    ("dk-industry", "products.csv", ["slug", "name", "category", "decision_profile", "three_second_question", "primary_action", "style_priority", "color_mood"]),
    "color":      ("dk-industry", "colors.csv", ["product_slug", "notes"]),
    "reasoning":  ("dk-industry", "ui-reasoning.csv", ["product_slug", "pattern", "style_priority", "color_mood", "anti_patterns"]),
    "landing":    ("dk-industry", "landing.csv", ["id", "name", "categories", "best_for", "section_order", "hero", "id_market_notes"]),
    "style":      ("dk-style", "styles.csv", ["id", "name", "keywords", "best_for", "description", "css_cues"]),
    "typography": ("dk-typography", "typography.csv", ["id", "name", "heading_font", "body_font", "mono_font", "mood", "best_for"]),
    "fonts":      ("dk-typography", "google-fonts.csv", ["family", "category", "class", "tone", "best_for"]),
    "fontsall":   ("dk-typography", "google-fonts-all.csv", ["family", "category", "classifications", "keywords"]),
    "ux":         ("dk-ux", "ux-guidelines.csv", ["id", "category", "issue", "description", "do", "dont"]),
    "motion":     ("dk-motion-charts-icons", "motion.csv", ["id", "name", "tier", "do", "dont"]),
    "chart":      ("dk-motion-charts-icons", "charts.csv", ["id", "chart_type", "best_for", "encoding_rules"]),
    "icons":      ("dk-motion-charts-icons", "icons.csv", ["id", "name", "phosphor_name", "lucide_name", "use_for"]),
    "stack":      ("dk-stack", "stacks.csv", ["id", "stack", "key", "guidelines", "component_notes"]),
    "palette":    ("dk-style", "palettes.csv", ["id", "name", "ground", "fits", "mood"]),
    "voice":      ("dk-typography", "voices.csv", ["id", "name", "voice", "class", "heading_font", "body_font", "fits", "tone", "styles", "notes"]),
    "fontcontext": ("dk-typography", "font-context.csv", ["id", "name", "keywords", "serif", "tone", "competitor_pattern", "reason"]),
    "recipe":     ("dk-core", "recipes.csv", ["id", "kind", "name", "shape", "fits", "description"]),
    "object":     ("dk-style", "objects.csv", ["category", "objects", "pattern", "texture", "photo_placeholder"]),
    "motionset":  ("dk-motion-charts-icons", "motion-sets.csv", ["tier", "role", "keywords", "ids", "note"]),
    "scene":      ("dk-motion-charts-icons", "scenes.csv", ["id", "name", "layers", "timeline", "fits"]),
    "displayfont": ("dk-typography", "display-fonts.csv", ["family", "class", "role", "tone", "best_for"]),
    # v17: imported from ui-ux-pro-max (MIT) by dk-core/scripts/import_upm.py
    "react":      ("dk-stack", "react-performance.csv", ["No", "Category", "Issue", "Keywords", "Description", "Do", "Don't"]),
    "web":        ("dk-stack", "app-interface.csv", ["No", "Category", "Issue", "Keywords", "Platform", "Description", "Do", "Don't"]),
}
ALIASES = {"gsap": "motion", "icon": "icons", "font": "fonts", "all-fonts": "fontsall", "colors": "color", "products": "product", "styles": "style", "charts": "chart", "stacks": "stack", "lp": "landing", "landing-page": "landing", "palettes": "palette", "voices": "voice", "type-voice": "voice", "font-context": "fontcontext", "segment": "fontcontext", "recipes": "recipe", "objects": "object", "motion-sets": "motionset", "scenes": "scene", "display": "displayfont", "fontshare": "displayfont", "react-performance": "react", "app-interface": "web", "app": "web"}
DIRECTIONS = ["aman", "beda", "berani"]


def tokenize(s):
    return re.findall(r"[a-z0-9]+", str(s).lower())


def load(domain):
    folder, fname, fields = DOMAINS[domain]
    p = SKILLS_BASE / folder / "data" / fname
    if not p.exists():
        sys.exit(f"ERROR: data file missing: {p}. Install all dk-* skills in the same folder.")
    with open(p, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f)), fields


# ---------- query/row analysis (v10.1) ----------
# v10 bugs came from plain BM25 over raw tokens:
#  1. EN/ID vocabulary gap: rows say "Edtech - Anak", briefs say "kids education" -> few or no hits.
#  2. generic words ("app", "online", "toko") got full weight; "app" sits 3x in every "Consumer App" row.
#  3. slug/name/category counted the same as long text fields.
# Fix: one analyzer for rows and queries (synonym groups -> one concept, stop words dropped,
# generic words kept at low weight), plus a head-field boost for the product domain.
SYN_FILE = Path(__file__).resolve().parent.parent / "data" / "synonyms.csv"
GENERIC_W = 0.25
HEAD_W = 2.0
HEAD_FIELDS = {"product": ["slug", "name", "category"]}
_LEX = None


def lexicon():
    """phrase (tuple of tokens) -> (concept, weight). Longest phrase wins when analysing."""
    global _LEX
    if _LEX is None:
        lex = {}
        if SYN_FILE.exists():
            with open(SYN_FILE, newline="", encoding="utf-8") as f:
                for i, r in enumerate(csv.DictReader(f)):
                    terms = [tuple(tokenize(t)) for t in r["terms"].split(";") if tokenize(t)]
                    kind = r["kind"].strip()
                    for t in terms:
                        if kind == "stop":
                            lex[t] = (None, 0.0)
                        elif kind == "generic":
                            lex[t] = (t[0] if len(t) == 1 else "_".join(t), GENERIC_W)
                        else:
                            lex[t] = (f"~{i}", 1.0)
        _LEX = (lex, max((len(k) for k in lex), default=1))
    return _LEX


def analyze(s):
    """Text -> list of (term, weight). Synonym phrases collapse to one concept id."""
    lex, maxn = lexicon()
    toks, out, i = tokenize(s), [], 0
    while i < len(toks):
        for n in range(min(maxn, len(toks) - i), 0, -1):
            hit = lex.get(tuple(toks[i:i + n]))
            if hit:
                if hit[0] is not None:
                    out.append(hit)
                i += n
                break
        else:
            out.append((toks[i], 1.0))
            i += 1
    return out


def bm25(docs, query, fields, top_k=5, head=None):
    """BM25 over analysed text. head = fields whose term counts are multiplied by HEAD_W."""
    q = {}
    for t, w in analyze(query):
        q[t] = max(q.get(t, 0.0), w)
    if not q or not docs:
        return []
    head = [f for f in (head or []) if f in fields]
    texts = []
    for d in docs:
        tf = Counter()
        for f in fields:
            fw = HEAD_W if f in head else 1.0
            for t, _ in analyze(d.get(f, "")):
                tf[t] += fw
        texts.append(tf)
    N = len(docs)
    df = Counter(t for tf in texts for t in tf)
    lens = [sum(tf.values()) for tf in texts]
    avg = sum(lens) / N or 1
    k1, b = 1.5, 0.75
    out = []
    for d, tf, dl in zip(docs, texts, lens):
        score = 0.0
        for t, w in q.items():
            if tf[t]:
                idf = math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5))
                score += w * idf * tf[t] * (k1 + 1) / (tf[t] + k1 * (1 - b + b * (dl or 1) / avg))
        if score > 0:
            out.append((score, d))
    out.sort(key=lambda x: x[0], reverse=True)
    return out[:top_k]


def rank_products(query, top_k=5):
    """Product retrieval used by --domain product, --design-system and selftest."""
    rows, fields = load("product")
    return bm25(rows, query, fields, top_k, head=HEAD_FIELDS["product"])


def product_confidence(query, res):
    """v17: BM25 always returns a #1, even for a brief the catalogue does not cover ('barbershop' -> Restoran).
    Weak = #1 barely beats #2 (ratio < 1.05) AND covers < 75% of the brief's concepts. Returns (weak, coverage, missing)."""
    if not res:
        return True, 0.0, []
    qt = {}
    for t, w in analyze(query):
        qt[t] = max(qt.get(t, 0.0), w)
    rows, fields = load("product")
    top = res[0][1]
    have = {t for f in fields for t, _ in analyze(top.get(f, ""))}
    tot = sum(qt.values()) or 1.0
    cov = sum(w for t, w in qt.items() if t in have) / tot
    ratio = res[0][0] / res[1][0] if len(res) > 1 and res[1][0] else 9.9
    only_generic = not any(w >= 1.0 and t in have for t, w in qt.items())  # 'studio yoga' cocok hanya lewat kata umum 'studio'
    return ((ratio < 1.05 and cov < 0.75) or only_generic), cov, [t for t in qt if t not in have]


INDUSTRY_COLS = ["slug", "name", "category", "decision_profile", "three_second_question", "primary_action", "regulation_trust",
                 "style_priority", "color_mood", "font_mood", "anti_patterns", "signature_move_type", "completeness_required"]


def validate_industry(d):
    """v17: industry.json is written by Claude AFTER research when the catalogue has no row for the brief.
    Returns a list of error strings ([] = valid). Everything the build relies on is checked here, not trusted."""
    errs = []
    if not isinstance(d, dict):
        return ["industry.json must be a JSON object"]
    for k in INDUSTRY_COLS:
        if not isinstance(d.get(k), str) or not d[k].strip():
            errs.append(f"'{k}' missing or empty")
    prods, _ = load("product")
    cats = sorted({r["category"] for r in prods})
    if isinstance(d.get("slug"), str) and not re.fullmatch(r"[a-z0-9][a-z0-9-]{2,47}", d["slug"]):
        errs.append("'slug' must match [a-z0-9-], 3-48 chars")
    if d.get("slug") in {r["slug"] for r in prods}:
        errs.append(f"slug '{d.get('slug')}' already exists in the catalogue: use --product {d.get('slug')} instead of a draft")
    if d.get("category") and d["category"] not in cats:
        errs.append(f"'category' must be one of the catalogue categories (recipes, motion, objects and landing key off it): {', '.join(cats)}")
    styles, _ = load("style")
    sty = {r["id"]: r for r in styles}
    ids = [x.strip() for x in str(d.get("style_priority", "")).split(";") if x.strip()]
    bad = [i for i in ids if i not in sty or sty[i].get("status") == "deprecated"]
    if not 1 <= len(ids) <= 3 or bad:
        errs.append(f"'style_priority' must be 1-3 ids from styles.csv joined by ';'" + (f" (unknown/deprecated: {', '.join(bad)})" if bad else ""))
    ev = d.get("evidence")
    if not isinstance(ev, list) or len(ev) < 2 or not all(isinstance(e, dict) and str(e.get("source", "")).strip() and len(str(e.get("note", "")).strip()) >= 10 for e in ev):
        errs.append("'evidence' must list >= 2 research sources: [{\"source\": \"URL or research/<folder>\", \"note\": \">= 10 chars: what it shows about this industry\"}]")
    kw = d.get("keywords")
    if not isinstance(kw, list) or len(kw) < 2 or not all(isinstance(k, str) and len(k.strip()) >= 3 for k in kw):
        errs.append("'keywords' must be >= 2 lowercase words that identify this industry (scan.py checks competitor pages for them)")
    if d.get("font_segment"):
        seg_ids = {r["id"] for r in load("fontcontext")[0]}
        if d["font_segment"] not in seg_ids:
            errs.append(f"'font_segment' unknown: {d['font_segment']} (see font-context.csv ids)")
    rc = d.get("recipes")
    if not isinstance(rc, dict):
        errs.append("'recipes' missing: {\"hero\": \"H..\", \"sections\": [\"S..\", 3-5 ids], \"reason\": \"why, from the research\"}")
    else:
        by = {r["id"]: r for r in load("recipe")[0]}
        cat = d.get("category", "")
        h = by.get(rc.get("hero"))
        if not h or h["kind"] != "hero":
            errs.append("recipes.hero must be a hero id (H1..H12) from recipes.csv")
        elif cat in h["avoid"].split(";"):
            errs.append(f"recipes.hero {h['id']} is marked avoid for {cat}")
        secs = [by.get(i) for i in (rc.get("sections") or [])]
        if not 3 <= len(secs) <= 5 or any(not r or r["kind"] != "section" or r["id"] == "S8" for r in secs):
            errs.append("recipes.sections must be 3-5 section ids (S1..S19, not S8: the close is added automatically)")
        else:
            if len({r["shape"] for r in secs}) != len(secs):
                errs.append("recipes.sections must have different shapes")
            errs += [f"recipes.sections {r['id']} is marked avoid for {cat}" for r in secs if cat in r["avoid"].split(";")]
        if len(str(rc.get("reason", "")).strip()) < 40:
            errs.append("recipes.reason must be >= 40 chars: which research finding (competitor/complaint) justifies this composition")
    return errs


def load_industry(path):
    try:
        d = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        raise SystemExit(f"--industry: cannot read {path}: {e}")
    errs = validate_industry(d)
    if errs:
        raise SystemExit("INDUSTRY.JSON INVALID (" + str(path) + "):\n  - " + "\n  - ".join(errs))
    return d


def seed_of(name):
    """Stable seed 0-9999 from the project name. sha256, so anagrams/reorders differ
    (v8 used sum(ord) % 100: 'Kopi Kita' == 'Kita Kopi')."""
    norm = re.sub(r"\s+", " ", name.strip().lower())
    return int(hashlib.sha256(norm.encode("utf-8")).hexdigest(), 16) % 10000


# ---------- contrast (WCAG 2.x) ----------
def _lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hexv):
    h = hexv.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def contrast(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def on_color(bg, c):
    """Pick the palette colour (white, text or background) that contrasts most with bg."""
    return max(["#FFFFFF", c["text"], c["background"]], key=lambda x: contrast(bg, x))


# ---------- design system assembly ----------
def pick_style(prod, direction):
    rows, _ = load("style")
    by_id = {r["id"]: r for r in rows}
    prio = [s.strip() for s in prod.get("style_priority", "").split(";") if s.strip()]
    dirs = []
    for i, sid in enumerate(prio[:3]):
        r = by_id.get(sid)
        if r and r.get("status") == "deprecated":
            r = None
        dirs.append((DIRECTIONS[i], sid, r))
    return dirs, next((d for d in dirs if d[0] == direction), dirs[0] if dirs else None)


def pick_typography(prod, query):
    rows, fields = load("typography")
    want = [x.strip().lower() for x in prod.get("font_mood", "").split("+")]
    best, best_score = None, -1
    for r in rows:
        have = [r["heading_font"].lower(), r["body_font"].lower(), r["mono_font"].lower()]
        s = sum(1 for w, h in zip(want, have) if w and (h == w or h.startswith(w + " ") or h.startswith(w)))
        if s > best_score:
            best, best_score = r, s
    if best_score == 3:
        return best, "exact font_mood match"
    if best_score >= 1:
        return best, f"closest to font_mood '{prod.get('font_mood')}' ({best_score}/3 fonts match) - no exact pairing row in typography.csv"
    res = bm25(rows, query, fields, 1)
    return (res[0][1], "BM25 on query (font_mood had no match)") if res else ({}, "none")


def pick_landing(prod):
    """Landing pattern for a product: rows whose categories include the product category,
    ranked by BM25 on the product name + slug + primary action."""
    rows, fields = load("landing")
    cat = prod.get("category", "").strip().lower()
    pool = [r for r in rows if cat in [c.strip().lower() for c in r["categories"].split(";")]]
    if not pool:
        return {}, "no landing pattern lists this category"
    q = " ".join([prod.get("name", ""), prod.get("slug", "").replace("-", " "), prod.get("primary_action", "")])
    res = bm25(pool, q, fields, 1)
    return (res[0][1], "category + BM25") if res else (pool[0], "category match (first row)")



# ---------- v16: recipes, motion, ux, objects are picked by script (steps 5, 6, 7 are no longer left to memory) ----------
def _rot(xs, k):
    return xs[k % len(xs):] + xs[:k % len(xs)] if xs else []


def pick_recipes(prod, seed, spec=None):
    rows, _ = load("recipe")
    cat = prod.get("category", "")
    if spec:  # v17: chosen by Claude from the research (validated by validate_industry), not by seed rotation
        by = {r["id"]: r for r in rows}
        out = {"hero": by[spec["hero"]], "sections": [by[i] for i in spec["sections"]], "close": by["S8"], "app": None, "reason": spec["reason"].strip()}
    else:
        ok = lambda r: (r["fits"] == "*" or cat in r["fits"].split(";")) and cat not in r["avoid"].split(";")
        pool = lambda kind: [r for r in rows if r["kind"] == kind and r["id"] != "S8" and ok(r)] or [r for r in rows if r["kind"] == kind and r["id"] != "S8" and cat not in r["avoid"].split(";")]
        hero = _rot(pool("hero"), seed)[0]
        secs = _distinct(_rot(pool("section"), seed // 5), 3, {hero["shape"]})
        out = {"hero": hero, "sections": secs, "close": next(r for r in rows if r["id"] == "S8"), "app": None, "reason": None}
    pool = lambda kind: [r for r in rows if r["kind"] == kind and (r["fits"] == "*" or cat in r["fits"].split(";")) and cat not in r["avoid"].split(";")] or [r for r in rows if r["kind"] == kind]
    if "profile" in prod.get("completeness_required", "").lower() or cat == "Consumer App":
        home = _rot(pool("app-home"), seed // 3)[0]
        out["app"] = {"home": home, "screens": _distinct(_rot(pool("app-screen"), seed // 11), 3, set())}
    return out


def _distinct(xs, n, used):
    out = []
    for r in xs:
        if r["shape"] not in used and len(out) < n:
            out.append(r); used.add(r["shape"])
    return out


def pick_motion(prod, seed, tier=None):
    sets, _ = load("motionset")
    mrows, _ = load("motion")
    by = {r["id"]: r for r in mrows}
    cat = prod.get("category", "")
    tiers = [r for r in sets if r["role"] == "tier"]
    # slug match (cinematic) wins over category match; --motion-tier overrides both
    tier = tier or next((r["tier"] for r in tiers if prod.get("slug", "") in r["keywords"].split(";")), None)         or next((r["tier"] for r in tiers if cat in r["keywords"].split(";")), "standard")
    items = []
    for r in sets:
        if r["role"] in ("tier", "signature", "reduced") or r["tier"] != tier:
            continue
        ids = [i for i in r["ids"].split(";") if i in by]
        if ids:
            items.append((r["role"], by[_rot(ids, seed)[0]], r["note"]))
    blob = " ".join([prod.get("signature_move_type", ""), prod.get("primary_action", ""), prod.get("name", "")]).lower()
    sig = next((r for r in sets if r["role"] == "signature" and any(k and k in blob for k in r["keywords"].split(";"))), None)
    if sig:
        have = {r["id"] for _, r, _ in items}
        cand = [i for i in sig["ids"].split(";") if i in by and i not in have]
        if cand:
            items.append(("signature", by[cand[0]], sig["note"]))
    red = next(r for r in sets if r["role"] == "reduced")
    items.append(("reduced", by[red["ids"]], red["note"]))
    scenes = []
    if tier == "cinematic":
        q = " ".join([prod.get("name", ""), prod.get("slug", ""), cat, prod.get("primary_action", "")])
        rows, fields = load("scene")
        scenes = [r for _, r in bm25(rows, q, fields, 3)] or rows[:3]
    return {"tier": tier, "items": items, "scenes": scenes}


UX_CORE = ["ux-reduced-motion", "ux-touch-44", "ux-focus-visible", "ux-contrast", "ux-empty-action", "ux-error-specific", "ux-btn-loading", "ux-label-visible"]


def pick_ux(prod):
    rows, fields = load("ux")
    blob = " ".join([prod.get("name", ""), prod.get("primary_action", ""), prod.get("signature_move_type", ""), prod.get("regulation_trust", "")]).lower()
    # kategori khusus hanya relevan bila produknya memang menyentuh topik itu
    gate = {"Map": ("peta", "map", "lokasi", "rute", "gis"), "Spatial UI": ("spatial", "vr", "ar "), "AI Interaction": (" ai", "ai ", "chatbot", "asisten", "prompt"), "Sustainability": ("video", "streaming", "ott")}
    rows = [r for r in rows if r["category"] not in gate or any(k in " " + blob + " " for k in gate[r["category"]])]
    q = " ".join([prod.get("category", ""), prod.get("primary_action", ""), prod.get("signature_move_type", ""), prod.get("regulation_trust", ""), "form state input validation"])
    got = [r for _, r in bm25(rows, q, fields, 10)]
    ids = {r["id"] for r in got}
    by = {r["id"]: r for r in rows}
    return got + [by[i] for i in UX_CORE if i in by and i not in ids]


def pick_objects(prod):
    rows, _ = load("object")
    return next((r for r in rows if r["category"] == prod.get("category", "")), rows[0])


def industry_md(ds):
    d = ds.get("industry")
    if not d:
        return ""
    ev = "; ".join(f"{e['source']} ({e['note'][:60]})" for e in d["evidence"])
    return f" (draf industri baru, belum di katalog; keywords: {', '.join(d['keywords'])}; bukti: {ev})"


def recipes_md(rc):
    def line(r):
        return f"  - {r['id']} {r['name']} ({r['shape']}): {r['description']}"
    who = (f"dipilih Claude dari riset (industry.json). Alasan: {rc['reason']}" if rc.get("reason") else
           "dipilih script dari seed nama proyek, BUKAN dari riset: cadangan saja; ganti dengan resep dari RESEARCH.md bila bentuknya tidak cocok, tulis alasannya")
    out = [f"- Resep komposisi ({who}): hero {rc['hero']['id']} + bagian {', '.join(r['id'] for r in rc['sections'])} + penutup S8", line(rc["hero"])]
    out += [line(r) for r in rc["sections"]] + [line(rc["close"])]
    if rc["app"]:
        out.append(f"- Resep app 390: beranda {rc['app']['home']['id']} + layar {', '.join(r['id'] for r in rc['app']['screens'])}")
        out += [line(rc["app"]["home"])] + [line(r) for r in rc["app"]["screens"]]
    return "\n".join(out)


def motion_md(mo):
    out = [f"- Motion tier: {mo['tier']}. Semua gerak WAJIB ada di halaman (CSS transition/@keyframes + IntersectionObserver, atau Motion via ESM untuk masuk/scroll/stagger), dan satu blok `@media (prefers-reduced-motion: reduce)`. scan.py HF9 gagal bila tidak ada. Preset adalah titik awal, bukan pagar: gerak lain boleh bila ada referensi nyata (video/situs teramati) dan ditulis sebagai baris `Keputusan motion: ... <- bukti: ...`. Pengecualian yang diizinkan: `filter: blur` (hanya teks/foto yang sedang masuk, sebentar) dan `clip-path`/radius/mask (kapsul, lengkung, kata bermasker). Default tetap transform/opacity; jangan animasikan width/height/top/left. Uji di HP kelas menengah, dan di reduced-motion semuanya jadi fade pendek. Scroll halus: pakai Lenis (lihat dk-motion-charts-icons) bila referensi memakainya atau user ingin scroll fluid."]
    for role, r, note in mo["items"]:
        out.append(f"  - [{role}] {r['id']} ({r['tier']}): {note} | CSS: {r['css_fallback']} | GSAP rujukan: {r['gsap_code'][:160]} | Do: {r['do'][:110]} | Don't: {r['dont'][:110]}")
    if mo.get("scenes"):
        out.append("- Tier cinematic: GSAP + ScrollTrigger (+ SplitText) boleh dipakai, Lenis untuk scroll. Halaman wajib punya >= 1 adegan scroll (scenes.csv) sebagai Signature Visual; reveal 0,9-1,4s, UI/state tetap 150-300ms. Reduced-motion: matikan scrub, sticky stage, split, dan Lenis. Kandidat adegan (teramati, ganti bila riset menunjuk yang lain):")
        for r in mo["scenes"]:
            out.append(f"  - {r['id']} {r['name']} [{r['source']}; bukti {r['evidence']}]: {r['scroll_length']}. Lapisan: {r['layers']}. Timeline: {r['timeline']}. Mobile: {r['mobile']}. Reduced: {r['reduced']}")
    out.append("- Token gerak di tokens.css: --ease-out, --dur-fast, --dur-base, --dur-slow. Pakai token, bukan angka mentah.")
    return "\n".join(out)


def ux_md(rows):
    return "\n".join(f"  - {r['id']} [{r['severity']}] {r['issue']}: {r['do'][:140]}" for r in rows)


def objects_md(o):
    return (f"- Objek SVG khas kategori {o['category']} (pilih 2-3, gambar dengan data nyata dari halaman): {o['objects']}\n"
            f"- Pola: {o['pattern']} | Tekstur: {o['texture']} | Foto placeholder: {o['photo_placeholder']}")


def research_md(ds, proj):
    p = ds["product"]
    blocks = "\n".join(f"""
### Kompetitor {i}: (isi nama + URL)
- Source level: (isi: observed | user-provided | memory-unverified) | Tanggal cek: (isi)
- Jenis: (isi: langsung = situs bisnis yang menjual layanan yang sama | direktori = situs yang mendaftar banyak bisnis | artikel = daftar/ulasan; hanya 'langsung' dihitung sebagai kompetitor)
- Evidence: (isi: folder hasil `observe.py`, mis. research/nama-situs; wajib bila observed. Situs tidak bisa dibuka: ganti dengan `Blocked-reason: <pesan error>`)
- Struktur konten & urutan section: (isi: salin dari observed.md; headline, CTA, harga, urutan section, apa yang sengaja tidak ditampilkan)
- Layout: (isi: grid, hierarki, kerapatan, whitespace, pola navigasi, perilaku mobile)
- UI Craft: (isi: permukaan, radius, warna, ikon, perlakuan foto/ilustrasi)
- Motion & micro-animation: (isi: salin hover/transition/keyframes/pustaka terukur dari observed.md; apa yang terasa hidup dan apa yang mati)
- Typography: (isi: font judul + body, pairing, kelas, rasio h1/body)
- Stack & keyword: (isi: framework/CMS/pustaka dari observed.md; title, H1/H2, label nav, wording CTA)
- Penilaian: (isi: Ikuti | Adaptasi | JANGAN ikuti per aspek + satu kalimat alasan; yang jelek atau tidak cocok ditandai JANGAN ikuti)""" for i in (1, 2, 3))
    return f"""# RESEARCH.md - {proj}

> Protokol dk-competitor. Minimal 3 kompetitor nyata di industri {p.get('name')}. Setiap temuan memakai tingkat sumber: observed (kamu membuka situsnya sesi ini, catat URL + tanggal), user-provided, memory-unverified. Jangan mengarang angka kompetitor. Hapus semua teks `(isi ...)` setelah diisi. Tambahkan kompetitor ke-4/5 bila perlu.

## Konteks industri
- Pertanyaan 3 detik pengguna: {p.get('three_second_question')}
{blocks}

## Rangkuman
- Pola yang diikuti atau diadaptasi (sumber): (isi)
- Pola yang JANGAN diikuti dan alasannya: (isi)
- Peta pasangan font: kelas font yang sudah dimiliki segmen vs kelas yang belum dipakai siapa pun: (isi)
- Keyword dan nada bahasa segmen: (isi)

## Status riset
Research status: (isi: observed | user-provided | memory-unverified | skipped-by-user)
"""


# ---------- v14 variety: palette archetype + type voice ----------
# v9-v13 data leaned on one look: 64/104 CTA colours red-orange, Fraunces as heading in 14 products,
# editorial/warm-organic first in 45 products -> "krem + serif + terakota" on every brief.
# v14 picks a palette archetype (dk-style/data/palettes.csv) and a type voice (dk-typography/data/voices.csv)
# per project from the seed, filtered by industry fit, never the auto=0 defaults, and skips ids already
# used by other projects in the same design-system/ folder (history).
WARM_GROUNDS = {"warm", "warm-bright"}


def used_variety(out_dir):
    used = {"palette": set(), "voice": set()}
    base = Path(out_dir).resolve() / "design-system"
    if base.is_dir():
        for m in base.glob("*/MASTER.md"):
            for line in m.read_text(encoding="utf-8", errors="ignore").splitlines():
                mm = re.match(r"- Variety-(palette|voice): ([a-z0-9-]+)", line.strip())
                if mm:
                    used[mm.group(1)].add(mm.group(2))
    return used


def _fit(rows, cat):
    ok = [r for r in rows if r.get("auto") == "1" and cat in [c.strip() for c in r["fits"].split(";")]]
    if len(ok) < 3:
        ok += [r for r in rows if r.get("auto") == "1" and r not in ok and cat not in [c.strip() for c in r["avoid"].split(";")]]
    return ok


def pick_variety(prod, seed, used, want_palette=None, want_voice=None, font=None, style=None):
    """Palet + suara tipe untuk satu proyek. Seed berputar hanya di antara pasangan yang koheren
    (coherence.score >= skor terbaik - 3 dan >= 0), jadi variasi tidak pernah keluar dari kecocokan."""
    pals, _ = load("palette")
    vos, _ = load("voice")
    cat = prod.get("category", "")
    notes = []
    if want_palette and want_palette != "industry":
        pal = next((r for r in pals if r["id"] == want_palette), None)
        if not pal:
            sys.exit(f"ERROR: --palette '{want_palette}' not in palettes.csv")
        pcands = [pal]
    else:
        pcands = _fit(pals, cat)
        fresh = [r for r in pcands if r["id"] not in used["palette"]]
        if fresh and len(fresh) < len(pcands):
            notes.append(f"skipped palettes already used in this folder: {', '.join(sorted(used['palette']))}")
        pcands = fresh or pcands
    if want_voice and want_voice != "industry":
        vo = next((r for r in vos if r["id"] == want_voice), None)
        if not vo:
            sys.exit(f"ERROR: --voice '{want_voice}' not in voices.csv")
        vcands = [vo]
        if font and font.get("excluded_ids") and want_voice in font["excluded_ids"]:
            notes.append(f"WARNING: --voice {want_voice} is excluded for segment {font['segment']['id']}: {font['excluded_ids'][want_voice]}")
    elif font and font.get("ranked"):
        # voices come from fontpick (segment gate + scoring); only its top 4 may be paired
        by_id = {r["id"]: r for r in vos}
        vcands = [by_id[r["id"]] for r in font["ranked"] if r["id"] in by_id][:4]
    else:
        vcands = _fit(vos, cat)
    fresh_v = [r for r in vcands if r["id"] not in used["voice"]]
    if fresh_v and len(fresh_v) < len(vcands):
        notes.append(f"skipped voices already used in this folder: {', '.join(sorted(used['voice']))}")
    vcands = fresh_v or vcands
    ranked = coherence.rank_pairs(prod, style, pcands, vcands)
    best = ranked[0][0]
    top = [r for r in ranked if r[0] >= max(best - 3, 0)] or ranked[:1]
    # one entry per palette so the seed really changes the look
    seen, pool = set(), []
    for r in top:
        if r[1]["id"] not in seen:
            seen.add(r[1]["id"]); pool.append(r)
    pool = pool[:6]
    k = seed % len(pool)
    pool = pool[k:] + pool[:k]
    sc, pal, vo, why = pool[0]
    if sc < 0:
        notes.append(f"WARNING: koherensi {sc} (< 0): {'; '.join(why)}. Pilih --palette/--voice lain atau --direction lain.")
    alts = [(r[1]["id"], r[2]["id"]) for r in pool[1:3]]
    return pal, vo, alts, notes + [f"koherensi {sc} (terbaik {best}, {len(pool)} kandidat koheren): {'; '.join(why) or 'tanpa benturan'}"]


class WeakProduct(Exception):
    pass


def build(query, direction, product=None, allow_weak=False, industry=None):
    prods, pf = load("product")
    ql = query.strip().lower()
    exact = [p for p in prods if ql in (p["slug"].lower(), p["name"].lower())]
    if product:
        exact = [p for p in prods if product.lower() in (p["slug"].lower(), p["name"].lower())]
        if not exact:
            raise SystemExit(f"--product '{product}' is not a slug/name in products.csv. Run: search.py \"<brief>\" --domain product")
    src = "forced-slug" if product else "catalog-bm25"
    if industry:
        prod, src, exact = {k: industry[k] for k in INDUSTRY_COLS}, "industry.json", []
    elif exact:
        prod = exact[0]
    else:
        res = rank_products(query, 3)
        if not res:
            return None
        weak, cov, missing = product_confidence(query, res)
        if weak and not allow_weak:
            raise WeakProduct(f"PRODUCT MATCH WEAK for '{query}': #1 '{res[0][1]['slug']}' covers {cov:.0%} of the brief (not found: {', '.join(missing) or '-'}) and barely beats #2 '{res[1][1]['slug']}'. "
                              f"Do NOT build on it. Pick a slug from: {', '.join(r['slug'] for _, r in res)} and re-run with --product <slug>, "
                              "or add a product row (dk-industry/data/products.csv), or pass --allow-weak after telling the user the industry is not in the catalogue.")
        prod = res[0][1]
    colors, _ = load("color")
    color = next((c for c in colors if c["product_slug"] == prod["slug"]), None)
    if industry and not color:
        color = None  # draft industry: the palette comes from the archetype layer (palettes.csv), never from a hand-written hex
    dirs, chosen = pick_style(prod, direction)
    typo, typo_note = pick_typography(prod, query)
    landing, landing_note = pick_landing(prod)
    return {"landing": landing, "landing_note": landing_note, "product": prod, "color": color, "directions": dirs, "style": chosen[2] if chosen and chosen[2] else {},
            "direction": chosen[0] if chosen else "", "typography": typo, "typography_note": typo_note, "industry_src": src, "industry": industry}


SPACE = [(1, 4), (2, 8), (3, 12), (4, 16), (6, 24), (8, 32), (12, 48), (16, 64), (24, 96), (32, 128)]
TEXT = [("xs", 12), ("sm", 14), ("base", 16), ("lg", 20), ("xl", 24), ("2xl", 32), ("3xl", 40), ("4xl", 56), ("5xl", 80), ("6xl", 112)]


def radius_tokens(style):
    """v12: radius from the style row ("0-8px" -> sm 0, control 4, card 8). Default 8-12px."""
    m = re.match(r"\s*(\d+)\s*-\s*(\d+)", (style or {}).get("radius", "") or "")
    lo, hi = (int(m.group(1)), int(m.group(2))) if m else (8, 12)
    return {"sm": lo, "control": (lo + hi) // 2, "card": hi}


def shadow_tokens(style):
    """v12: elevation from the style row's shadow word. Colour is mixed from --color-text, never a raw hex."""
    w = ((style or {}).get("shadow", "") or "").lower()
    ink = "color-mix(in srgb, var(--color-text) {}%, transparent)"
    if "hard" in w and "soft" not in w:
        return {"1": "2px 2px 0 var(--color-text)", "2": "4px 4px 0 var(--color-text)"}
    if any(k in w for k in ("minimal", "border", "grid", "print", "canvas", "command", "system")):
        return {"1": f"0 1px 2px {ink.format(8)}", "2": f"0 2px 8px {ink.format(10)}"}
    return {"1": f"0 1px 3px {ink.format(10)}", "2": f"0 8px 24px {ink.format(12)}"}


def tokens_dtcg(ds):
    c, t = ds["color"], ds["typography"]
    roles = ["primary", "secondary", "cta", "background", "surface", "text", "text_muted", "border", "success", "warning", "error"]
    color = {r.replace("_", "-"): {"$value": c[r], "$type": "color"} for r in roles}
    color["on-primary"] = {"$value": on_color(c["primary"], c), "$type": "color"}
    color["on-cta"] = {"$value": on_color(c["cta"], c), "$type": "color"}
    font = {k: {"$value": t.get(f, ""), "$type": "fontFamily"} for k, f in (("heading", "heading_font"), ("body", "body_font"), ("mono", "mono_font"))}
    dim = lambda v: {"$value": f"{v}px", "$type": "dimension"}
    return {"color": color, "font": font,
            "space": {str(k): dim(v) for k, v in SPACE},
            "radius": {k: dim(v) for k, v in radius_tokens(ds.get("style")).items()},
            "fontSize": {k: dim(v) for k, v in TEXT},
            "size": {"tap-min": dim(44), "content-max": dim(1200), "app-max": dim(480)}}


FALLBACK = {"Serif": "Georgia, serif", "Mono": "ui-monospace, monospace", "Sans": "system-ui, sans-serif",
            "Display": "system-ui, sans-serif", "Handwriting": "cursive"}


def fallback(family, default):
    rows, _ = load("fonts")
    cat = next((r["category"] for r in rows if r["family"] == family), "")
    return FALLBACK.get(cat, default)


def tokens_css(ds):
    d = tokens_dtcg(ds)
    lines = [f"  --color-{k}: {v['$value']};" for k, v in d["color"].items()]
    t = ds["typography"]
    h, b, m = t.get("heading_font", ""), t.get("body_font", ""), t.get("mono_font", "")
    lines += [f'  --font-heading: "{h}", {fallback(h, "Georgia, serif")};',
              f'  --font-body: "{b}", {fallback(b, "system-ui, sans-serif")};',
              f'  --font-mono: "{m}", {fallback(m, "ui-monospace, monospace")};']
    # v12: dimensions live in the token file too, so components never need raw px (dk-audit HF4)
    lines += ["  " + " ".join(f"--space-{k}: {v['$value']};" for k, v in d["space"].items())]
    lines += ["  " + " ".join(f"--text-{k}: {v['$value']};" for k, v in d["fontSize"].items())]
    lines += ["  " + " ".join(f"--radius-{k}: {v['$value']};" for k, v in d["radius"].items())]
    lines += ["  " + " ".join(f"--{k}: {v['$value']};" for k, v in d["size"].items())]
    lines += [f"  --shadow-{k}: {v};" for k, v in shadow_tokens(ds.get("style")).items()]
    lines += ["  --border-w: 1px;"]
    # v13: dramatic display scale + rhythm (dk-core references/recipes.md). Suggestions, not limits.
    lines += ["  --text-display: clamp(2.75rem, 1.2rem + 7vw, 7rem); --text-display-app: clamp(2rem, 1rem + 6vw, 2.75rem);",
              "  --leading-display: 0.95; --tracking-display: -0.035em; --leading-body: 1.55;",
              "  --section-y: clamp(4rem, 2rem + 8vw, 9rem); --group-gap: var(--space-4); --block-gap: clamp(2rem, 1rem + 4vw, 4rem);",
              "  --ease-out: cubic-bezier(0.16, 1, 0.3, 1); --dur-fast: 150ms; --dur-base: 250ms; --dur-slow: 500ms;"]
    imp = t.get("css_import", "")
    return (imp + "\n" if imp else "") + ":root {\n" + "\n".join(lines) + "\n}\n"


# ---------- v15 revamp: palette that follows the existing brand ----------
def _mix(a, b, t):
    ra, rb = [int(a.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)], [int(b.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]
    return "#%02X%02X%02X" % tuple(round(x + (y - x) * t) for x, y in zip(ra, rb))


def _fix_for(fg_pick, bg, minimum=4.5, toward="#000000"):
    """Move bg toward black (or white) in small steps until the best on-colour reaches the minimum."""
    cur, steps = bg, 0
    while contrast(cur, fg_pick(cur)) < minimum and steps < 40:
        cur, steps = _mix(cur, toward, 0.05), steps + 1
    return cur


def load_brand(spec):
    """spec = sitescan site.json path, or '#primary[,#accent[,#background[,#text]]]'."""
    if spec and Path(spec).is_file():
        d = json.loads(Path(spec).read_text(encoding="utf-8"))
        c = d.get("colors", {})
        return {"primary": c.get("primary"), "accent": c.get("accent"), "background": c.get("background"), "text": c.get("text"),
                "dark_band": c.get("dark_band"), "source": f"sitescan {d.get('url')} ({d.get('mode')})",
                "fonts": d.get("fonts", {}), "logo": d.get("logo")}
    parts = [x.strip().upper() for x in (spec or "").split(",") if x.strip()]
    if not parts or not all(re.match(r"#[0-9A-F]{6}$", x) for x in parts):
        sys.exit("ERROR: --brand needs a sitescan site.json or '#RRGGBB[,#accent[,#bg[,#text]]]'")
    keys = ["primary", "accent", "background", "text"]
    b = dict(zip(keys, parts))
    b["source"] = "typed by hand"
    return b


def brand_palette(brand, base):
    """Build palette roles from the brand's own colours; contrast fixed, every change written down."""
    notes = []
    bg = brand.get("background") or "#FFFFFF"
    text = brand.get("text") or ("#111111" if luminance(bg) > 0.4 else "#F5F5F5")
    if contrast(text, bg) < 4.5:
        new = "#111111" if luminance(bg) > 0.4 else "#F5F5F5"
        notes.append(f"text {text} -> {new} (kontras {contrast(text, bg):.2f} < 4.5)")
        text = new
    primary = brand.get("primary") or brand.get("dark_band") or text
    accent = brand.get("accent")
    surface = "#FFFFFF" if luminance(bg) > 0.4 and bg.upper() != "#FFFFFF" else _mix(bg, text, 0.04)
    muted = _mix(text, bg, 0.35)
    while contrast(muted, bg) < 4.5 or contrast(muted, surface) < 4.5:
        muted = _mix(muted, text, 0.15)
    c = dict(base or {})
    c.update({"background": bg, "surface": surface, "text": text, "text_muted": muted, "border": _mix(text, bg, 0.85),
              "secondary": _mix(primary, bg, 0.85)})
    pick = lambda x: on_color(x, {"text": text, "background": bg})
    toward = "#000000" if luminance(primary) < 0.5 else "#FFFFFF"
    p2 = _fix_for(pick, primary, toward=toward)
    if p2 != primary:
        notes.append(f"primary {primary} -> {p2} untuk kontras teks di atasnya (warna brand asli tetap boleh untuk logo/ilustrasi besar)")
    cta = accent if accent and contrast(accent, bg) >= 3 else p2
    cta2 = _fix_for(pick, cta, toward="#000000" if luminance(cta) < 0.5 else "#FFFFFF")
    if cta2 != cta:
        notes.append(f"cta {cta} -> {cta2} untuk kontras")
    c.update({"primary": p2, "cta": cta2, "brand_original": {"primary": primary, "accent": accent, "background": bg}})
    c["notes"] = f"v15 palet dari brand ({brand.get('source')})" + ("; " + "; ".join(notes) if notes else "; tanpa penyesuaian")
    return c


def css_import_for(head, body, mono=""):
    rows_, _ = load("fonts")
    by = {r["family"]: r for r in rows_}
    parts = []
    for fam, want in ((head, [400, 500, 600, 700]), (body, [400, 500, 600, 700]), (mono, [400, 500])):
        if not fam or fam in [x[0] for x in parts] or fam not in by:
            continue
        have = [int(w) for w in by[fam]["weights"].split(";")]
        parts.append((fam, [w for w in want if w in have] or have[:1]))
    q = "&".join(f"family={f.replace(' ', '+')}:wght@{';'.join(map(str, w))}" for f, w in parts)
    return f"@import url('https://fonts.googleapis.com/css2?{q}&display=swap');" if parts else ""


def contrast_report(c):
    checks = [("text/background", c["text"], c["background"], 4.5), ("text/surface", c["text"], c["surface"], 4.5),
              ("text_muted/background", c["text_muted"], c["background"], 4.5),
              ("on-cta/cta", on_color(c["cta"], c), c["cta"], 4.5),
              ("on-primary/primary", on_color(c["primary"], c), c["primary"], 4.5)]
    return [(n, round(contrast(a, b), 2), "OK" if contrast(a, b) >= m else f"FAIL <{m}") for n, a, b, m in checks]


def font_why(ds, t):
    f = ds.get("font_decision") or {}
    r = next((x for x in f.get("ranked", []) if x["id"] == t.get("id")), None)
    if not r:
        return "  - (isi: industri / audiens / pembeda kompetitor / kontinuitas brand / risiko)"
    comp = f.get("competitor_source", "")
    return "\n".join(f"  - {k}: {v}" for k, v in r["why"].items()) + f"\n  - sumber data kompetitor: {comp}"


def master_md(ds, proj, seed):
    p, c, s, t = ds["product"], ds["color"] or {}, ds["style"], ds["typography"]
    dirs = "\n".join(f"  - {d}: {sid}" + ("" if r else " (missing/deprecated in styles.csv)") for d, sid, r in ds["directions"])
    contr = "\n".join(f"  - {n}: {v} {ok}" for n, v, ok in contrast_report(c)) if c else "  - (no palette)"
    return f"""# MASTER.md - {proj}

> Generated by DK Search v15 from products.csv / palettes.csv / voices.csv / font-context.csv. Hex/font may be changed by hand only with a written reason in this file (section 4/5); then re-run scan.py.

## 1. Ringkasan & Asumsi
- Project: {proj}
- Product: {p.get('name')} ({p.get('slug')}) | Category: {p.get('category')}
- Decision profile: {p.get('decision_profile')}
- 3-second question: {p.get('three_second_question')}
- Primary action: {p.get('primary_action')}
- Regulation / trust: {p.get('regulation_trust')}
- Seed: {seed} (sha256 of project name)
- Variety-palette: {ds['variety']['palette']['id'] if ds['variety']['palette_on'] else 'industry'}
- Variety-voice: {ds['variety']['voice']['id'] if ds['variety']['voice_on'] else 'industry'}
- Coherence: {next((n for n in ds['variety']['notes'] if n.startswith('koherensi')), '-')}
- Font-segment: {(ds.get('font_decision') or {}).get('segment', {}).get('id', '-')}
- Serif-policy: {(ds.get('font_decision') or {}).get('segment', {}).get('serif', '-')}
- Serif-reason: {((ds.get('font_decision') or {}).get('inputs') or {}).get('serif_reason') or '-'}
- Jalur: {ds.get('jalur', 'penuh')}
- Industry-source: {ds.get('industry_src', 'catalog-bm25')}{industry_md(ds)}
- Mode: {'revamp (brand: ' + ds['brand'].get('source', '') + ')' if ds.get('brand') else ('revamp (warna/font lama tidak terbaca)' if ds.get('revamp') else 'baru')}
- 3 directions (from style_priority):
{dirs}
- Final direction: {ds['direction']} -> {s.get('name')} ({s.get('id')}) - radius {s.get('radius')}, shadow {s.get('shadow')}, icon {s.get('icon_style')}

## 2. Konsep + Riset 4D + Signature Move
- Thesis: (1 kalimat)
- Research status: (isi: observed | user-provided | memory-unverified | skipped-by-user) - rincian ada di RESEARCH.md di folder ini (wajib >= 3 kompetitor, 4D + tipografi, tingkat sumber)
- 3 Cliches to avoid: (isi)
- 2 Gaps: (isi)
- Signature Move type: {p.get('signature_move_type')}
- Signature visual (wajib 1): (isi: elemen khas yang diingat, dibuat dengan SVG/CSS, tampil di layar pertama, beri atribut data-signature; ambil bahan dari objek di bagian 8)
- Keputusan dari riset (v17, wajib >= 3; layout dan konten diturunkan dari kompetitor dan referensi, resep di bawah hanya cadangan):
  - Keputusan konten: (isi) <- bukti: (isi nama kompetitor + file evidence atau URL keluhan)
  - Keputusan layout: (isi) <- bukti: (isi nama kompetitor + file evidence atau URL keluhan)
  - Keputusan motion: (isi) <- bukti: (isi hover/transition terukur dari observed.md)
{recipes_md(ds['recipes'])}
- Alasan bila resep di atas diganti atau dibuang: (isi: tulis `tetap dipakai` atau alasannya)
- Anti-scope: (isi)

## 3. Kontrak Token 4 Lapis
- Lapis 1 Seed: primary {c.get('primary')}, secondary {c.get('secondary')}, cta {c.get('cta')}
- Lapis 2 Map: seed.primary -> color.brand, seed.background -> color.background
- Lapis 3 Alias: color.primary, color.on-primary, color.background, color.surface, color.text, color.text-muted, color.border, color.success, color.warning, color.error
- Lapis 4 Component: button.primary.bg = color.primary, button.primary.text = color.on-primary, card.bg = color.surface, input.border = color.border
- Icon + radius: {s.get('icon_style')} + {s.get('radius')}
- Dimensi (di tokens.css): --space-1..32 (4-128px), --text-xs..6xl (12-112px), --text-display (clamp, v13), --section-y/--block-gap/--group-gap (ritme v13), --radius-sm/control/card {'/'.join(str(v) for v in radius_tokens(s).values())}px dari radius style, --tap-min 44px, --shadow-1/2 dari shadow style ({s.get('shadow')}). Pakai var() untuk nilai yang berulang; px mentah untuk komposisi/seni boleh (v13, saran TK).

## 4. Palet + Kedalaman
- Primary {c.get('primary')} | Secondary {c.get('secondary')} | CTA {c.get('cta')}
- Background {c.get('background')} | Surface {c.get('surface')} | Border {c.get('border')}
- Text {c.get('text')} / Muted {c.get('text_muted')}
- Success / Warning / Error: {c.get('success')} / {c.get('warning')} / {c.get('error')}
- Notes: {c.get('notes')}
- Industry palette (v13, for reference): primary {(ds.get('industry_color') or {}).get('primary')}, cta {(ds.get('industry_color') or {}).get('cta')}, background {(ds.get('industry_color') or {}).get('background')}. Use it instead (--palette industry) only if the brand already owns those colours.
- Contrast (WCAG, computed):
{contr}

## 5. Tipografi
- Pairing: {t.get('name')} ({t.get('id')}) - {ds['typography_note']}
- Font-decision: {t.get('id')}
- Alasan (v15, wajib 5, tulis ulang dengan kata sendiri bila perlu):
{font_why(ds, t)}
- Display {t.get('heading_font')} | Body {t.get('body_font')} | Mono {t.get('mono_font')}
- Scale: body 16-18, lalu lompat: 24 / 40 / display clamp sampai 112 (v13: rasio display/body >= 4 di desktop, >= 2,2 di 390). tabular-nums untuk uang
- Import: {t.get('css_import')}

## 6. Struktur Layar + Kelengkapan
- Completeness: {p.get('completeness_required')}
- Landing pattern: {ds['landing'].get('name')} ({ds['landing'].get('id')}) - {ds['landing_note']}
  - Sections: {ds['landing'].get('section_order')}
  - Hero: {ds['landing'].get('hero')} | CTA: {ds['landing'].get('cta_placement')}
  - Trust: {ds['landing'].get('trust_elements')}
  - Pasar Indonesia: {ds['landing'].get('id_market_notes')}

## 7. UX Micro-Mechanics + State Map
- Aturan dk-ux yang berlaku untuk produk ini (dipilih script; terapkan semuanya, tiap baris punya contoh kode di `search.py --domain ux`):
{ux_md(ds['ux'])}
- State map yang harus bisa dicapai: loading, empty, error, success (isi: sebutkan layar/komponen tempat tiap state muncul)

## 8. Copy + Aset
- Headline / CTA ({p.get('primary_action')}) / micro-reassurance: (isi)
- Icons: {s.get('icon_style')}, one family, no emoji
{objects_md(ds['objects'])}
- Keluarga aset yang dipilih untuk halaman ini: (isi: satu keluarga, mis. garis teknis + grid, atau organik + kertas)
- Foto & gambar (v17, wajib): (isi: daftar gambar per section + sumbernya (assets.py photo / shot / buatan sendiri), atau `Foto: tidak diperlukan - <alasan>`)

## 9. Motion + Verifikasi
{motion_md(ds['motion'])}
- Audit: dk-audit (0 Hard-Fail, rubrik >= 8.5, kritik visual taste >= 9/12 setelah >= 1 putaran)
- Anti-patterns: {p.get('anti_patterns')}
"""


def preview_html(ds, proj):
    """v12: token preview that passes dk-audit scan.py + shotcheck.py itself (v11 used raw px and a dead button)."""
    c, t, s, p = ds["color"], ds["typography"], ds["style"], ds["product"]
    esc = lambda x: str(x or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    keys = ("primary", "secondary", "cta", "background", "surface", "text", "text-muted", "border")
    sw = "".join(f'<li class="sw"><span class="chip" style="background:var(--color-{k})"></span><code>--color-{k}</code></li>' for k in keys)
    css = tokens_css(ds)
    return f"""<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(proj)} - Pratinjau token</title>
<style>{css}
*{{box-sizing:border-box}}body{{margin:0;font-family:var(--font-body);font-size:var(--text-base);background:var(--color-background);color:var(--color-text)}}
main{{max-width:var(--content-max);margin:0 auto;padding:var(--space-6) var(--space-4)}}h1{{font-family:var(--font-heading);font-size:var(--text-2xl);margin:0 0 var(--space-2)}}
.muted{{color:var(--color-text-muted)}}.sws{{list-style:none;padding:0;margin:var(--space-6) 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--space-16),1fr));gap:var(--space-3)}}
.sw{{display:grid;gap:var(--space-1);font-size:var(--text-xs)}}.sw code{{font-family:var(--font-mono);overflow-wrap:anywhere}}
.chip{{display:block;aspect-ratio:1;border:var(--border-w) solid var(--color-border);border-radius:var(--radius-card);box-shadow:var(--shadow-1)}}
.cta{{min-height:var(--tap-min);padding:0 var(--space-6);border:0;border-radius:var(--radius-control);background:var(--color-cta);color:var(--color-on-cta);font:inherit;font-weight:600;cursor:pointer}}
.status{{min-height:var(--space-6);font-size:var(--text-sm)}}</style></head>
<body><main><h1>{esc(proj)}</h1><p class="muted">{esc(p.get('three_second_question'))}</p>
<p>Gaya: {esc(s.get('name'))} &middot; Tipografi: {esc(t.get('name'))} &middot; Aksi utama: {esc(p.get('primary_action'))}</p>
<ul class="sws" aria-label="Warna token">{sw}</ul>
<button class="cta" id="copy" type="button">Salin tokens.css</button><p class="status" id="status" role="status"></p>
<textarea id="src" hidden>{esc(css)}</textarea></main>
<script>document.getElementById('copy').addEventListener('click',async()=>{{const st=document.getElementById('status');const txt=document.getElementById('src').value;
try{{await navigator.clipboard.writeText(txt);st.textContent='tokens.css tersalin ('+txt.length+' karakter).';}}catch(e){{st.textContent='Browser menolak akses clipboard. Buka tokens.css di folder yang sama.';}}}});</script></body></html>"""


def write_once(path, content, force):
    if path.exists() and not force:
        print(f"PERSIST SKIP: {path} exists. Read it first; overwrite only with --force after explicit user approval.")
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    print(f"PERSISTED: {path}")


def print_rows(results, label):
    print(f"=== DK SEARCH: {label} ({len(results)} rows) ===")
    for score, r in results:
        print(f"- score={score:.3f} {json.dumps(r, ensure_ascii=False)[:800]}")


def main():
    ap = argparse.ArgumentParser(description="DK BM25 search v14 (shared by all dk-* skills)")
    ap.add_argument("query", nargs="?", default="")
    ap.add_argument("--domain", default=None, help="product (default), color, reasoning, landing (alias lp), style, typography, fonts, ux, motion (alias gsap), chart, icons, stack")
    ap.add_argument("--stack", default="", help="stack key or id from stacks.csv (e.g. react, html, javafx); implies --domain stack")
    ap.add_argument("--rtl", choices=["full", "partial"], default=None, help="style domain: full = only rtl_level full; partial = full + partial")
    ap.add_argument("--all-styles", action="store_true", help="style domain: include supplemental (deprecated is always excluded)")
    ap.add_argument("--top", type=int, default=5)
    ap.add_argument("--design-system", action="store_true")
    ap.add_argument("-p", "--project", default="")
    ap.add_argument("--direction", choices=DIRECTIONS, default=None, help="override seed-picked direction")
    ap.add_argument("--tokens", choices=["dtcg", "css", "both"], default=None)
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--persist", action="store_true")
    ap.add_argument("--page", default="")
    ap.add_argument("--out", default=".", help="folder that will hold design-system/ (default: current dir)")
    ap.add_argument("--force", action="store_true", help="overwrite existing persisted files - ONLY with explicit user approval")
    ap.add_argument("--palette", default=None, help="v14: palette archetype id from dk-style/data/palettes.csv, or 'industry' for the product palette (default: seed-picked archetype)")
    ap.add_argument("--voice", default=None, help="v14: type voice id from dk-typography/data/voices.csv, or 'industry' for the product font_mood (default: seed-picked voice)")
    ap.add_argument("--jalur", choices=["penuh", "menengah", "flagship"], default="penuh", help="penuh: riset 3 kompetitor ber-bukti; menengah: riset ringan, gerbang anti-monoton tetap; flagship: kompetitor + referensi rasa lintas industri, motion tier cinematic + adegan scroll wajib (scan.py membaca baris Jalur di MASTER.md)")
    ap.add_argument("--motion-tier", choices=["subtle", "standard", "complex", "cinematic"], default=None, help="ganti tier motion dari produk; cinematic = adegan scroll dari scenes.csv (GSAP/ScrollTrigger/Lenis)")
    ap.add_argument("--revamp", action="store_true", help="v15: mark MASTER.md Mode: revamp even without --brand (old colours unknown)")
    ap.add_argument("--brand", default=None, help="v15 revamp: sitescan site.json or '#primary,#accent,#bg,#text'; palette follows the existing brand")
    ap.add_argument("--font-decision", default=None, help="v15: FONT-DECISION.json from fontpick.py --write; its winner becomes the typography")
    ap.add_argument("--competitor", action="append", default=[], help="v15: competitor sitescan JSON or 'Name:Heading,Body' (fed to fontpick)")
    ap.add_argument("--audience", default=None, help="v15: umum|teknis|lansia|anak|premium|b2b (fontpick)")
    ap.add_argument("--serif-reason", default=None, help="v15: written reason that allows a serif in a 'conditional' segment")
    ap.add_argument("--product", default=None, help="v17: force the industry by slug (products.csv); skips the weak-match gate")
    ap.add_argument("--industry", default=None, help="v17: industry.json written by Claude after research (draft industry when the catalogue has no row); validated, also supplies the recipes")
    ap.add_argument("--validate-industry", default=None, metavar="PATH", help="v17: validate an industry.json and exit (0 = valid)")
    ap.add_argument("--allow-weak", action="store_true", help="v17: build even when the product match is weak (say so to the user)")
    ap.add_argument("--seed", metavar="PROJECT", help="print seed + seed-picked direction index for a project name and exit")
    a = ap.parse_args()
    if a.validate_industry:
        try:
            errs = validate_industry(json.loads(Path(a.validate_industry).read_text(encoding="utf-8")))
        except (OSError, ValueError) as e:
            errs = [f"cannot read {a.validate_industry}: {e}"]
        print("INDUSTRY.JSON VALID" if not errs else "INDUSTRY.JSON INVALID:\n  - " + "\n  - ".join(errs))
        sys.exit(1 if errs else 0)
    if a.industry and a.product:
        ap.error("--industry and --product are exclusive")
    if a.industry and a.palette == "industry":
        ap.error("--palette industry needs a catalogue colour row; a draft industry (--industry) uses palette archetypes")

    if a.seed is not None and not a.design_system:
        sd = seed_of(a.seed)
        print(f"seed={sd} direction={DIRECTIONS[sd % 3]}")
        return
    q = a.query.strip()
    if not q:
        ap.error('query required, e.g. search.py "fintech banking" --domain product')
    if (a.tokens or a.preview or a.persist or a.page or a.brand or a.font_decision) and not a.design_system:
        ap.error("--tokens / --preview / --persist / --page need --design-system")

    domain = ALIASES.get(a.domain, a.domain) if a.domain else ("stack" if a.stack else "product")
    if domain not in DOMAINS:
        ap.error(f"unknown --domain '{a.domain}'. Valid: {', '.join(DOMAINS)} (aliases: {', '.join(ALIASES)})")

    if not a.design_system:
        rows, fields = load(domain)
        if domain == "style":
            rows = [r for r in rows if r.get("status") != "deprecated" and (a.all_styles or r.get("status") == "active")]
            if a.rtl:
                ok = {"full"} if a.rtl == "full" else {"full", "partial"}
                rows = [r for r in rows if r.get("rtl_level") in ok]
        if domain == "stack" and a.stack:
            k = a.stack.lower()
            rows = [r for r in rows if k in (r["key"].lower(), r["id"].lower())]
            if not rows:
                print(f"0 results: stack '{a.stack}' not in stacks.csv. Ask user for stack + version. Do NOT present 0-result as data.")
                sys.exit(3)
            res = bm25(rows, q, fields, a.top) or [(0.0, r) for r in rows]
            print_rows(res, f"query='{q}' stack={a.stack} (stack row returned even if query terms do not match)")
            return
        res = rank_products(q, a.top) if domain == "product" else bm25(rows, q, fields, a.top)
        if not res:
            print(f"0 results for query '{q}' domain={domain}. Retry once with a broader term or another --domain. Do NOT present 0-result as data.")
            sys.exit(3)
        print_rows(res, f"query='{q}' domain={domain}")
        if domain == "product":
            weak, cov, missing = product_confidence(q, res)
            if weak:
                print(f"WARNING (v17): weak match. #1 covers {cov:.0%} of the brief (not found: {', '.join(missing) or '-'}) and barely beats #2. The catalogue probably has no row for this industry; do not treat #1 as the answer.")
        return

    proj = a.project or a.seed or ""
    if Path(a.out).name == "design-system":  # v15: --out design-system/ would nest design-system/design-system/
        a.out = str(Path(a.out).parent)
    sd = seed_of(proj) if proj else None
    direction = a.direction or (DIRECTIONS[sd % 3] if sd is not None else "aman")
    try:
        ds = build(q, direction, a.product, a.allow_weak, load_industry(a.industry) if a.industry else None)
    except WeakProduct as e:
        print(f"DESIGN-SYSTEM: {e}")
        sys.exit(3)
    if not ds:
        print(f"DESIGN-SYSTEM: 0 product rows for '{q}'. Retry with parent industry. Do NOT invent a palette.")
        sys.exit(3)
    p = ds["product"]
    # v14 variety layer
    vseed = sd if sd is not None else seed_of(q)
    # v15 font decision: segment gate + scoring (existing site, competitors, audience, brand), or a saved decision
    brand = load_brand(a.brand) if a.brand else None
    if a.font_decision:
        font = json.loads(Path(a.font_decision).read_text(encoding="utf-8"))
    else:
        existing = None
        if brand and (brand.get("fonts") or {}).get("heading"):
            existing = {"heading": fontpick.first_family(brand["fonts"]["heading"]), "body": fontpick.first_family(brand["fonts"].get("body"))}
        font = fontpick.pick(q, product=p["slug"], existing=existing, comps=[fontpick.parse_competitor(c) for c in a.competitor],
                             logo_class=((brand or {}).get("logo") or {}).get("class_guess"), audience=a.audience,
                             serif_reason=a.serif_reason, project=proj or q)
    if font:
        font["excluded_ids"] = {e["id"]: e["why"] for e in font.get("excluded", [])}
    pal, vo, alts, vnotes = pick_variety(p, vseed, used_variety(a.out), a.palette, a.voice, None if a.font_decision else font, ds.get("style"))
    if a.font_decision and font and font.get("ranked"):
        w = font["ranked"][0]
        vo = {"id": w["id"], "name": w["name"], "voice": w.get("class"), "heading_font": w["heading"], "body_font": w["body"],
              "mono_font": w.get("mono") or "IBM Plex Mono", "notes": "dari FONT-DECISION", "css_import": w.get("css_import") or css_import_for(w["heading"], w["body"], w.get("mono") or "IBM Plex Mono")}
    ds["font_decision"] = font
    ds["recipes"], ds["motion"], ds["ux"], ds["objects"] = pick_recipes(p, vseed, (ds.get("industry") or {}).get("recipes")), pick_motion(p, vseed, a.motion_tier or ("cinematic" if a.jalur == "flagship" else None)), pick_ux(p), pick_objects(p)
    ds["revamp"] = a.revamp
    ds["jalur"] = a.jalur
    ds["industry_color"], ds["industry_typography"] = ds["color"], ds["typography"]
    ds["variety"] = {"palette": pal, "voice": vo, "alts": alts, "notes": vnotes,
                     "palette_on": a.palette != "industry", "voice_on": a.voice != "industry"}
    if a.palette != "industry" and not a.brand:
        base_c = dict(ds["color"] or {})
        for k, v in (("success", "#12B76A"), ("warning", "#F79009"), ("error", "#F04438")):  # draft industry has no catalogue colour row
            base_c.setdefault(k, v)
        for k in ("background", "surface", "text", "text_muted", "primary", "cta", "secondary", "border"):
            base_c[k] = pal[k]
        base_c["notes"] = f"v14 archetype {pal['id']}: {pal['mood']} (industry palette kept for success/warning/error)"
        ds["color"] = base_c
    if a.voice == "industry" and font:
        h = (ds["typography"] or {}).get("heading_font", "")
        cls = fontpick.font_class(fontpick.load()[0], h)
        seg = font["segment"]
        if cls and (cls in fontpick.split(seg["forbidden_classes"]) or (cls in fontpick.SERIF_CLASSES and seg["serif"] == "forbidden")
                    or (cls in fontpick.SERIF_CLASSES and seg["serif"] == "conditional" and not a.serif_reason)):
            ds["typography_note"] = f"v15: industry pairing heading {h} ({cls}) is not allowed for segment {seg['id']} (serif {seg['serif']}); using voice {vo['id']}"
            a.voice = None
    if brand:
        ds["color"] = brand_palette(brand, ds["industry_color"])
        ds["variety"]["palette_on"] = False
        ds["brand"] = brand
    if a.voice != "industry":
        ds["typography"] = {"id": vo["id"], "name": vo["name"], "heading_font": vo["heading_font"], "body_font": vo["body_font"],
                            "mono_font": vo["mono_font"], "mood": vo["notes"], "css_import": vo["css_import"]}
        ds["typography_note"] = (ds.get("typography_note") if str(ds.get("typography_note", "")).startswith("v15") else
                                 f"v15 type voice '{vo['id']}' ({vo.get('voice')}) from fontpick ranking (segment {font['segment']['id']}, serif {font['segment']['serif']}); industry pairing was {ds['industry_typography'].get('name')}" if font else
                                 f"v14 type voice '{vo['voice']}' (seed-picked, industry fit); industry pairing was {ds['industry_typography'].get('name')}")
    if a.persist:  # v12: write files before printing, so a closed pipe (| head) cannot skip them
        name = proj or p["slug"]
        safe = re.sub(r"[^a-z0-9-]+", "-", name.lower()).strip("-") or p["slug"]
        base = Path(a.out).resolve() / "design-system" / safe
        if a.page:
            page = re.sub(r"[^a-z0-9-]+", "-", a.page.lower()).strip("-")
            write_once(base / "pages" / f"{page}.md",
                       f"# {name} - Page: {a.page}\n\n> Overrides MASTER.md only where stated below.\n\n## Deviations\n- (isi hanya perbedaan dari MASTER.md)\n", a.force)
        else:
            write_once(base / "MASTER.md", master_md(ds, name, sd if sd is not None else "-"), a.force)
            write_once(base / "RESEARCH.md", research_md(ds, name), a.force)
            if ds.get("industry"):
                write_once(base / "industry.json", json.dumps(ds["industry"], indent=2, ensure_ascii=False), a.force)
            if a.tokens in ("dtcg", "both"):
                write_once(base / "tokens.json", json.dumps(tokens_dtcg(ds), indent=2, ensure_ascii=False), a.force)
            if a.tokens in ("css", "both"):
                write_once(base / "tokens.css", tokens_css(ds), a.force)
            if a.preview:
                write_once(base / "preview.html", preview_html(ds, name), a.force)

    print(f"=== DESIGN SYSTEM: '{p['name']}' slug={p['slug']} ===")
    print(f"Seed: {sd if sd is not None else '(no -p given: direction defaults to aman)'}")
    for d, sid, r in ds["directions"]:
        mark = " <= final" if d == ds["direction"] else ""
        print(f"Direction {d}: {sid}{'' if r else ' (missing/deprecated)'}{mark}")
    v = ds["variety"]
    print(f"Variety (v15): palette={v['palette']['id'] if v['palette_on'] else ('brand' if ds.get('brand') else 'industry')} ({v['palette']['ground']}) | voice={v['voice']['id'] if v['voice_on'] else 'industry'} ({v['voice']['heading_font']} / {v['voice']['body_font']})")
    if v["alts"]:
        print("  Alternatives (palette, voice): " + "; ".join(f"{x} + {y}" for x, y in v["alts"]) + "  -> --palette/--voice to switch; 'industry' = old product palette/fonts")
    for n in v["notes"]:
        print("  " + n)
    if font:
        fs = font["segment"]
        win = next((r for r in font["ranked"] if r["id"] == v["voice"]["id"]), None)
        print(f"Font segment (v15): {fs['id']} | serif {fs['serif']} | forbidden classes: {fs['forbidden_classes']}")
        if win:
            print("  Why this voice: " + " | ".join(f"{k}: {x}" for k, x in win["why"].items()))
        print("  Full reasons + competitors: fontpick.py ... --write design-system/FONT-DECISION.md (record 5 reasons in MASTER.md section 5)")
    if ds.get("brand"):
        print(f"Brand palette (v15): {ds['color']['notes']}")
    print(f"Product: {json.dumps(p, ensure_ascii=False)}")
    print(f"Color: {json.dumps(ds['color'], ensure_ascii=False)}")
    print(f"Style: {json.dumps(ds['style'], ensure_ascii=False)}")
    print(f"Typography ({ds['typography_note']}): {json.dumps(ds['typography'], ensure_ascii=False)}")
    print(f"Landing ({ds['landing_note']}): {json.dumps(ds['landing'], ensure_ascii=False)}")
    rc = ds["recipes"]
    print(f"Recipes ({'dari riset: industry.json' if rc.get('reason') else 'v16, dipilih seed, bukan riset'}): hero {rc['hero']['id']} {rc['hero']['name']} + " + ", ".join(f"{r['id']} {r['name']}" for r in rc["sections"]) + f" + {rc['close']['id']}" + (f" | app: {rc['app']['home']['id']} + " + ", ".join(r['id'] for r in rc['app']['screens']) if rc["app"] else ""))
    mo = ds["motion"]
    print(f"Motion (v16, tier {mo['tier']}): " + "; ".join(f"{role}={r['id']}" for role, r, _ in mo["items"]))
    if mo.get("scenes"):
        print("Scenes (cinematic): " + ", ".join(r["id"] for r in mo["scenes"]))
    print("UX rules (v16): " + ", ".join(r["id"] for r in ds["ux"]))
    print(f"Assets (v16): {ds['objects']['objects']} | pola {ds['objects']['pattern']}")
    if ds["color"]:
        print("Contrast: " + "; ".join(f"{n} {v} {ok}" for n, v, ok in contrast_report(ds["color"])))
    if a.tokens in ("dtcg", "both"):
        print("\n--- tokens.json (DTCG) ---\n" + json.dumps(tokens_dtcg(ds), indent=2, ensure_ascii=False))
    if a.tokens in ("css", "both"):
        print("\n--- tokens.css ---\n" + tokens_css(ds))


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:  # v13: `| head` closes the pipe; files were already written (v12)
        sys.stderr.close()
