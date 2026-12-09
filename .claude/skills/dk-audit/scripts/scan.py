#!/usr/bin/env python3
"""dk-audit static scanner (v14). Python 3 stdlib only.

Reads the built HTML / CSS / JS of a page or folder and reports dk-audit Hard-Fails and slop
signs with file:line evidence, as markdown (default) or JSON.

  python3 SKILLS/dk-audit/scripts/scan.py build/ --out audit-scan.md
  python3 SKILLS/dk-audit/scripts/scan.py index.html --tokens src/tokens.css --json

What it decides from source alone (no browser):
  HF1  hero + 3+ identical icon cards as the main section under it
  HF2  two consecutive sections with the same card grid (+ CTA)
  HF3  ratings / user counts / testimonials with no source and no "contoh" label
  TK   (advice, v13: not a Hard-Fail) raw hex or px outside the token file
  HF5  button / tab / a[href="#"] with no handler anywhere in the scripts
  HF6  contrast < 4.5:1 (3:1 large) for CSS rules whose background is resolvable,
       touch targets with an explicit size < 44px (partial: shotcheck.py measures the real page)
  S1   purple-blue default gradient      S2  emoji used as icons
  S3   one font family for everything    S4  lorem ipsum / placeholder copy
  HF8  (v15) heading serif in a segment whose rule forbids serif (MASTER.md Font-segment / Serif-policy)
  HF9-HF12 (v16, only when MASTER.md sits in design-system/<slug>/): no motion / no reduced-motion block, MASTER.md placeholders left,
       no data-signature element, RESEARCH.md missing or unfilled
  W14  (v17.3, warning) process notes (benchmark, kompetitor, source level, signature visual) shown as visitor copy
  W12  (v15) serif in a conditional segment without Serif-reason; W13 heading font differs from MASTER.md
  W1-W11 (v14, warnings only) AI-slop patterns: buzzword copy, gradient text, blur blobs, glass
       everywhere, eyebrow on every heading, 100+ stat strip, icon tiles, fake window dots,
       cream+serif+terracotta default, AI-default fonts only, coloured glow. See references/slop-patterns.md.
HF7 (thousand separator, confirmation on risky flows) is always UNVERIFIED here: walk the flow.

Exit code: 0 = no HF/slop finding (TK advice does not count), 1 = at least one HF or slop finding, 2 = nothing to scan.
"""
import argparse, colorsys, json, re, subprocess, sys
from html.parser import HTMLParser
from pathlib import Path

HTML_EXT = {".html", ".htm"}
CSS_EXT = {".css"}
JS_EXT = {".js", ".mjs", ".jsx", ".ts", ".tsx", ".vue", ".svelte"}
SKIP_DIRS = {"node_modules", ".git", "dist-cache", "__pycache__"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}

HEX_RE = re.compile(r"(?<![\w&#/])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![\w-])")
PX_RE = re.compile(r"(?<![\w.#-])(-?\d*\.?\d+)px\b")
EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF\U0001F000-\U0001F2FF☀-☄☇-✒✕-➿⭐⭕⌚⌛⏩-⏺]")
LOREM_RE = re.compile(r"lorem ipsum|dolor sit amet|consectetur adipiscing|\[(?:placeholder|judul|headline|isi teks)\]", re.I)
GENERIC_FONTS = {"serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-sans-serif", "ui-serif",
                 "ui-monospace", "-apple-system", "blinkmacsystemfont", "inherit", "initial", "unset", "emoji",
                 "segoe ui emoji", "apple color emoji", "noto color emoji"}
NAMED = {"white": "#ffffff", "black": "#000000", "transparent": None, "red": "#ff0000", "blue": "#0000ff",
         "purple": "#800080", "gray": "#808080", "grey": "#808080", "silver": "#c0c0c0", "navy": "#000080"}

# HF3: proof that looks real
PROOF_RES = [
    (re.compile(r"\b[0-5][.,]\d\s*(?:/\s*5|★|bintang|stars?|rating)", re.I), "rating"),
    (re.compile(r"★{3,}|⭐{2,}"), "rating bintang"),
    (re.compile(r"\(?\b\d[\d.,]*\s*[kKmMrb]*\+?\s*(?:ulasan|reviews?|ratings?|penilaian)\b", re.I), "jumlah ulasan"),
    (re.compile(r"\b\d[\d.,]*\s*(?:[kKmM]|rb|ribu|juta|jt)?\+\s*(?:users?|pengguna|customers?|pelanggan|members?|anggota|downloads?|unduhan|perusahaan|companies|teams?|tim|merchants?|mitra|umkm|klien|clients?|developers?|pengembang|creators?|kreator|sellers?|penjual|students?|siswa|pelajar|orders?|pesanan|transaksi|transactions?)\b", re.I), "klaim jumlah"),
    (re.compile(r"\b(?:trusted by|dipercaya (?:oleh )?)\s*\d[\d.,]*\s*(?:[kKmM]|rb|ribu|juta)?\+?", re.I), "klaim dipercaya"),
    (re.compile(r"\b\d{2,3}(?:[.,]\d)?\s*%\s*(?:kepuasan|satisfaction|uptime|faster|lebih cepat|growth|pertumbuhan|happy|puas)", re.I), "persentase klaim"),
]
LABEL_RE = re.compile(r"\b(?:menurut|situs lama|dari situs|data situs|contoh|sampel|sample|ilustrasi|illustrative|dummy|data demo|demo data|sumber|source|placeholder data)\b", re.I)
TESTI_CLASS = re.compile(r"testimon|review|quote", re.I)
INTERACTIVE_SEL = re.compile(r"(?:^|[\s>+~,(])(?:button|a|input|select|textarea|summary)\b|\.(?:btn|button|tab|chip|pill|icon-btn|nav-link|cta|toggle)\b|\[role=['\"]?(?:button|tab)", re.I)


# ---------------------------------------------------------------- colour helpers
def parse_color(v):
    v = (v or "").strip().lower()
    if v in NAMED:
        v = NAMED[v]
        if v is None:
            return None
    m = re.fullmatch(r"#([0-9a-f]{3,8})", v or "")
    if m:
        h = m.group(1)
        if len(h) in (3, 4):
            h = "".join(c * 2 for c in h[:3])
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    m = re.fullmatch(r"rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)", v or "")
    if m:
        if m.group(4) and m.group(4) not in ("1", "100%") and float(m.group(4).rstrip("%")) < (100 if "%" in m.group(4) else 1):
            return None  # translucent: background unknown
        return tuple(int(float(x)) for x in m.groups()[:3])
    m = re.fullmatch(r"hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%.*\)", v or "")
    if m:
        r, g, b = colorsys.hls_to_rgb(float(m.group(1)) / 360, float(m.group(3)) / 100, float(m.group(2)) / 100)
        return (round(r * 255), round(g * 255), round(b * 255))
    return None


def colors_in(v):
    out = []
    for m in re.finditer(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black|purple|blue|navy)\b", v):
        c = parse_color(m.group(0))
        if c:
            out.append(c)
    return out


def lum(c):
    def ch(x):
        x /= 255
        return x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    r, g, b = c
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def hue_sat(c):
    h, l, s = colorsys.rgb_to_hls(*(x / 255 for x in c))
    return h * 360, s, l


def hexs(c):
    return "#%02x%02x%02x" % c


# ---------------------------------------------------------------- CSS parsing
def blank_comments(text):
    return re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group()), text, flags=re.S)


def parse_css(text, base_line=1):
    """Very small CSS reader: returns rules [{sel, parents, decls:[(prop, value, line)]}]."""
    text = blank_comments(text)
    rules, stack, start = [], [], 0

    def decl(seg, off):
        if ":" not in seg or not seg.strip():
            return None
        lead = len(seg) - len(seg.lstrip())
        p, v = seg.split(":", 1)
        return (p.strip().lower(), v.strip(), base_line + text.count("\n", 0, off + lead))

    for i, ch in enumerate(text):
        if ch == "{":
            sel = text[start:i].strip()
            stack.append({"sel": sel, "parents": [s["sel"] for s in stack], "decls": [],
                          "line": base_line + text.count("\n", 0, start + len(text[start:i]) - len(text[start:i].lstrip()))})
            start = i + 1
        elif ch == ";":
            if stack:
                d = decl(text[start:i], start)
                if d:
                    stack[-1]["decls"].append(d)
            start = i + 1
        elif ch == "}":
            if stack:
                d = decl(text[start:i], start)
                if d:
                    stack[-1]["decls"].append(d)
                rules.append(stack.pop())
            start = i + 1
    return rules


def is_token_scope(rule):
    sels = [rule["sel"]] + rule["parents"]
    return any(re.search(r":root|\[data-theme|^html$|\.theme-|\[data-mode", s.strip()) for s in sels)


# ---------------------------------------------------------------- HTML tree
class Node:
    __slots__ = ("tag", "attrs", "children", "parent", "line", "file")

    def __init__(self, tag, attrs, parent, line, file):
        self.tag, self.attrs, self.children, self.parent, self.line, self.file = tag, attrs, [], parent, line, file

    def cls(self):
        return (self.attrs.get("class") or "").split()

    def elements(self):
        return [c for c in self.children if isinstance(c, Node)]

    def iter(self):
        for c in self.children:
            if isinstance(c, Node):
                yield c
                yield from c.iter()

    def text(self):
        out = []
        for c in self.children:
            out.append(c[0] if isinstance(c, tuple) else c.text() if c.tag not in ("script", "style") else "")
        return " ".join(x for x in out if x.strip())

    def texts(self):
        """(text, line) pairs of every text node below."""
        for c in self.children:
            if isinstance(c, tuple):
                yield c
            elif c.tag not in ("script", "style"):
                yield from c.texts()

    def sig(self):
        return (self.tag, tuple(sorted(x for x in self.cls() if not re.search(r"--|is-|active|selected", x))),
                tuple(c.tag for c in self.elements()))

    def desc(self):
        idp = "#" + self.attrs["id"] if self.attrs.get("id") else ""
        cl = "".join("." + c for c in self.cls()[:2])
        return f"<{self.tag}{idp}{cl}>"


class TreeBuilder(HTMLParser):
    def __init__(self, file):
        super().__init__(convert_charrefs=True)
        self.file = file
        self.root = Node("#root", {}, None, 1, file)
        self.cur = self.root
        self.styles, self.scripts, self.inline_styles, self.colour_attrs = [], [], [], []

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        line = self.getpos()[0]
        n = Node(tag, a, self.cur, line, self.file)
        self.cur.children.append(n)
        if a.get("style"):
            self.inline_styles.append((n, a["style"], line))
        for k in ("fill", "stroke", "color", "bgcolor", "stop-color"):
            if k in a and HEX_RE.search(a[k]):
                self.colour_attrs.append((n, k, a[k], line))
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID and self.cur.tag == tag:
            self.cur = self.cur.parent

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def handle_data(self, data):
        line = self.getpos()[0]
        if self.cur.tag == "style":
            self.styles.append((data, line))
        elif self.cur.tag == "script":
            self.scripts.append(data)
        elif data.strip():
            self.cur.children.append((data.strip(), line))


# ---------------------------------------------------------------- scanner
class Scan:
    def __init__(self, root, token_files):
        self.root = Path(root)
        self.files = self._collect()
        self.token_files = {Path(t).resolve() for t in token_files}
        self.token_files |= {f.resolve() for f in self.files if re.search(r"token", f.name, re.I)}
        self.findings = []
        self.assumed = []
        self.vars = {}
        self.css_rules = []  # (file, rule)
        self.pages = []  # (file, TreeBuilder)
        self.scripts = ""

    def _collect(self):
        if self.root.is_file():
            files = [self.root]
            # a single HTML page: also scan local CSS/JS it links to
            txt = self.root.read_text(encoding="utf-8", errors="replace")
            for ref in re.findall(r"""(?:href|src)=["']([^"':]+\.(?:css|js|mjs))["']""", txt):
                p = (self.root.parent / ref).resolve()
                if p.exists():
                    files.append(p)
            return files
        return sorted(p for p in self.root.rglob("*") if p.is_file() and not (set(p.parts) & SKIP_DIRS)
                      and p.suffix.lower() in HTML_EXT | CSS_EXT | JS_EXT | {".json"})

    def rel(self, f):
        try:
            return str(Path(f).resolve().relative_to((self.root if self.root.is_dir() else self.root.parent).resolve()))
        except ValueError:
            return str(f)

    assumed = None

    def add(self, code, file, line, msg):
        self.findings.append({"code": code, "file": self.rel(file), "line": line, "msg": msg})

    # ---------- load
    def load(self):
        for f in self.files:
            ext = f.suffix.lower()
            txt = f.read_text(encoding="utf-8", errors="replace")
            if ext in CSS_EXT:
                for r in parse_css(txt):
                    self.css_rules.append((f, r))
            elif ext in HTML_EXT:
                tb = TreeBuilder(f)
                tb.feed(txt)
                self.pages.append((f, tb))
                for css, line in tb.styles:
                    for r in parse_css(css, line):
                        self.css_rules.append((f, r))
                self.scripts += "\n".join(tb.scripts)
            elif ext in JS_EXT:
                self.scripts += "\n" + txt
            elif ext == ".json" and f.resolve() in self.token_files:
                self._json_tokens(txt)
        for f, r in self.css_rules:
            for p, v, _ in r["decls"]:
                if p.startswith("--") and (is_token_scope(r) or f.resolve() in self.token_files):
                    self.vars.setdefault(p, v)

    def _json_tokens(self, txt):
        try:
            data = json.loads(txt)
        except ValueError:
            return

        def walk(d, path):
            if isinstance(d, dict):
                if "$value" in d:
                    self.vars.setdefault("--" + "-".join(path), str(d["$value"]))
                for k, v in d.items():
                    if not k.startswith("$"):
                        walk(v, path + [k])
        walk(data, [])

    def resolve(self, v, depth=0):
        if depth > 8 or "var(" not in v:
            return v

        def rep(m):
            name, fb = m.group(1), m.group(2)
            if name in self.vars:
                return self.resolve(self.vars[name], depth + 1)
            return fb.strip() if fb else ""
        return self.resolve(re.sub(r"var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)", rep, v), depth + 1)

    # ---------- HF4 raw values
    def hf4(self):
        for f, r in self.css_rules:
            if f.resolve() in self.token_files:
                continue
            for p, v, line in r["decls"]:
                if p.startswith("--") and is_token_scope(r):
                    continue  # token layer declared in :root / theme scope
                self._raw(f, line, f"{r['sel'][:40]} {{ {p}: {v[:60]} }}", v)
        for f, tb in self.pages:
            for n, st, line in tb.inline_styles:
                self._raw(f, line, f'{n.desc()} style="{st[:60]}"', st)
            for n, k, v, line in tb.colour_attrs:
                self.add("TK", f, line, f'hex mentah di atribut {k}="{v}" pada {n.desc()}')
        for f in self.files:
            if f.suffix.lower() in JS_EXT and f.resolve() not in self.token_files:
                for i, l in enumerate(f.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
                    for m in re.finditer(r"""['"`]([^'"`]*)['"`]""", l):
                        s = m.group(1)
                        if HEX_RE.fullmatch(s.strip()) or re.search(r"\b\d+px\b", s) and not re.search(r"\b[01]px\b", s):
                            self.add("TK", f, i, f"nilai mentah di kode JS: '{s[:50]}'")

    def _raw(self, f, line, ctx, v):
        hx = HEX_RE.findall(v)
        px = [m for m in PX_RE.findall(v) if abs(float(m)) > 1]
        if hx or px:
            what = ", ".join(hx[:3] + [p + "px" for p in px[:3]])
            self.add("TK", f, line, f"{what} di luar token: {ctx}")

    # ---------- HF6 static contrast + touch target
    def _px(self, v):
        v = self.resolve(v).strip()
        m = re.fullmatch(r"(-?\d*\.?\d+)(px|rem|em)?", v)
        if not m:
            return None
        n = float(m.group(1))
        return n * 16 if m.group(2) in ("rem", "em") else n

    def _bg_of(self, decls):
        for p, v, _ in decls:
            if p in ("background", "background-color"):
                rv = self.resolve(v)
                if "url(" in rv:
                    return "image", None
                if "color-mix(" in rv or "var(" in rv:
                    return "image", None  # v13: color-mix / unresolved var cannot be computed statically -> shotcheck CON decides
                cs = colors_in(rv)
                if "gradient" in rv:
                    return "gradient", cs
                if cs:
                    return "solid", cs[:1]
        return None, None

    def hf6(self):
        by_sel = {}
        page_bg = [(255, 255, 255)]
        for f, r in self.css_rules:
            kind, cs = self._bg_of(r["decls"])
            if kind in ("solid", "gradient") and cs:
                for s in r["sel"].split(","):
                    by_sel[s.strip()] = cs
                    if s.strip() in ("body", "html", ":root"):
                        page_bg = cs
        for f, r in self.css_rules:
            if any(x.startswith("@") and "media" not in x for x in r["parents"]) or r["sel"].startswith("@"):
                continue
            d = {p: v for p, v, _ in r["decls"]}
            line = next((l for p, v, l in r["decls"] if p == "color"), r["line"])
            if "color" in d:
                fg = parse_color(self.resolve(d["color"]))
                if fg:
                    kind, bgs = self._bg_of(r["decls"])
                    src = "latar aturan ini"
                    if kind == "image":
                        bgs = None
                    elif not bgs:
                        # nearest ancestor selector with a known background, else body
                        parts = r["sel"].split(",")[0].split()
                        bgs, src = page_bg, "latar body (asumsi)"
                        for k in range(len(parts) - 1, 0, -1):
                            anc = " ".join(parts[:k])
                            if anc in by_sel:
                                bgs, src = by_sel[anc], f"latar {anc}"
                                break
                    if bgs:
                        fs = self._px(d.get("font-size", "16px")) or 16
                        bold = d.get("font-weight", "400").strip() in ("bold", "700", "800", "900")
                        need = 3.0 if fs >= 24 or (fs >= 18.66 and bold) else 4.5
                        worst = min(bgs, key=lambda b: contrast(fg, b))
                        ratio = contrast(fg, worst)
                        if ratio < need:
                            msg = f"kontras {ratio:.2f}:1 < {need}:1 pada `{r['sel'][:50]}` (teks {hexs(fg)} di {src} {hexs(worst)})"
                            if src.endswith("(asumsi)"):
                                # v12: background only guessed (body). In the A/B test most of these were text on a dark
                                # header/bar declared elsewhere, i.e. false. Listed for shotcheck CON, not counted as HF6.
                                self.assumed.append({"code": "HF6?", "file": self.rel(f), "line": line, "msg": msg})
                            else:
                                self.add("HF6", f, line, msg)
            if any(INTERACTIVE_SEL.search(part.strip().split()[-1]) for part in r["sel"].split(",") if part.strip()):  # v14: `.btn .ico` is an icon inside a button, not a target
                dims = [self._px(d.get(k, "")) for k in ("width", "height", "inline-size", "block-size")]
                dims = [x for x in dims if x]
                if len(dims) >= 2 and max(dims) < 44 and max(dims) - min(dims) <= 4 and re.search(r"\binput\b|checkbox|radio", r["sel"], re.I):
                    continue  # v12: square checkbox/radio box; its 44px target is usually the label -> shotcheck TAP measures that
                for p in ("height", "min-height", "width", "min-width", "inline-size", "block-size", "min-inline-size", "min-block-size"):
                    if p in d:
                        n = self._px(d[p])
                        if n is not None and 0 < n < 44:
                            ln = next(l for pp, v, l in r["decls"] if pp == p)
                            self.add("HF6", f, ln, f"target sentuh {p}: {n:g}px < 44px pada `{r['sel'][:50]}`")

    # ---------- slop S1 gradient, S3 fonts
    def s1_s3(self):
        fams = {}
        for f, r in self.css_rules:
            for p, v, line in r["decls"]:
                rv = self.resolve(v)
                if "gradient(" in rv and p.startswith(("background", "border-image", "--")) is not False:
                    hs = [hue_sat(c) for c in colors_in(rv)]
                    blue = [h for h, s, l in hs if 195 <= h < 252 and s > 0.35]
                    purple = [h for h, s, l in hs if 252 <= h <= 300 and s > 0.3]
                    if blue and purple and not p.startswith("--"):
                        self.add("S1", f, line, f"gradasi ungu-biru default: {p}: {v[:70]}")
                if p == "font-family" or p == "font":
                    fam = rv.split(",")[0].strip().strip("'\"").lower()
                    if p == "font":
                        mm = re.search(r"(?:\d[\w.%/]*\s+)([\"']?[A-Za-z][^,]*)", rv)
                        fam = mm.group(1).strip().strip("'\"").lower() if mm else ""
                    if fam and fam not in GENERIC_FONTS:
                        fams.setdefault(fam, (f, line))
        for f, tb in self.pages:
            for n in tb.root.iter():
                c = " ".join(n.cls())
                if re.search(r"bg-gradient-to-\w+", c) and re.search(r"from-(?:blue|indigo|sky|cyan)-\d+", c + " " + c) and re.search(r"(?:to|via)-(?:purple|violet|fuchsia|indigo)-\d+|from-(?:purple|violet)-\d+", c):
                    self.add("S1", f, n.line, f"gradasi ungu-biru Tailwind: class=\"{c[:80]}\"")
                elif re.search(r"from-(?:purple|violet|indigo)-\d+", c) and re.search(r"to-(?:blue|indigo|sky|purple|pink)-\d+", c):
                    self.add("S1", f, n.line, f"gradasi ungu-biru Tailwind: class=\"{c[:80]}\"")
        if self.pages and len(fams) <= 1:
            where = next(iter(fams.values()), (self.pages[0][0], 1))
            name = next(iter(fams), "font bawaan browser / system-ui")
            self.add("S3", where[0], where[1], f"satu font untuk semua: hanya '{name}' (tidak ada pasangan heading/body)")
        self.fonts = sorted(fams)

    # ---------- per-page DOM checks
    def dom(self):
        for f, tb in self.pages:
            self._emoji(f, tb.root)
            self._lorem(f, tb.root)
            secs = self._sections(tb.root)
            self._hf1_hf2(f, secs)
            self._hf3(f, secs or [tb.root])
            self._hf5(f, tb.root)

    def _emoji(self, f, root):
        for n in root.iter():
            if n.tag in ("script", "style"):
                continue
            own = [t for t in n.children if isinstance(t, tuple)]
            for t, line in own:
                if not EMOJI_RE.search(t):
                    continue
                only = not EMOJI_RE.sub("", t).strip(" ️‍")
                lead = EMOJI_RE.match(t.strip())
                iconish = re.search(r"icon|ico\b|emoji|badge|feature", " ".join(n.cls()), re.I)
                if only or iconish or (lead and n.tag in ("h1", "h2", "h3", "h4", "button", "a", "li", "span", "label", "strong", "dt")):
                    self.add("S2", f, line, f"emoji dipakai sebagai ikon di {n.desc()}: \"{t[:30]}\"")

    def _lorem(self, f, root):
        for t, line in root.texts():
            if LOREM_RE.search(t):
                self.add("S4", f, line, f"teks placeholder: \"{t[:50]}\"")

    def _sections(self, root):
        out = []

        def walk(n):
            for c in n.elements():
                if c.tag in ("section", "header", "footer", "article") or (c.tag == "div" and re.search(r"\bsection\b|\bhero\b", " ".join(c.cls()))):
                    if c.tag == "header" and not any(x.tag == "h1" for x in c.iter()):
                        continue  # a plain nav bar, not the hero
                    out.append(c)
                elif c.tag not in ("nav", "script", "style"):
                    walk(c)
        walk(root)
        return out

    def _cards(self, sec):
        best = None
        for n in [sec] + list(sec.iter()):
            els = [e for e in n.elements() if e.tag not in ("script", "style")]
            if len(els) < 3:
                continue
            groups = {}
            for e in els:
                groups.setdefault(e.sig(), []).append(e)
            sig, g = max(groups.items(), key=lambda kv: len(kv[1]))
            if len(g) >= 3 and len(g) >= 0.75 * len(els) and g[0].elements():
                if not best or len(g) > len(best[1]):
                    best = (n, g, sig)
        return best

    def _icon(self, card):
        for e in card.iter():
            c = " ".join(e.cls())
            if e.tag in ("svg", "i", "img") or re.search(r"icon|ico\b", c):
                return (e.tag, tuple(sorted(e.cls())))
            first = next((t for t, _ in e.texts()), "")
            if first and EMOJI_RE.match(first):
                return ("emoji", ())
            if e.tag in ("h2", "h3", "h4", "p"):
                return None
        return None

    def _hf1_hf2(self, f, secs):
        if not secs:
            return
        hero_i = next((i for i, s in enumerate(secs) if any(x.tag == "h1" for x in s.iter())), 0)
        info = [self._cards(s) for s in secs]
        hero = secs[hero_i]
        centered = bool(re.search(r"center|text-center|centered", " ".join(hero.cls()) + " " + " ".join(c for x in hero.iter() for c in x.cls())))
        if hero_i + 1 < len(secs) and info[hero_i + 1]:
            cont, g, sig = info[hero_i + 1]
            icons = [self._icon(c) for c in g]
            sec = secs[hero_i + 1]
            other = [x for x in sec.iter() if x.tag in ("img", "table", "figure", "form", "video", "canvas", "dl", "ol")
                     and not any(x is y or x in list(c.iter()) for c in g for y in [c])]
            if all(icons) and len(set(icons)) == 1 and not other:
                self.add("HF1", f, sec.line, f"bagian pertama di bawah hero{' (hero rata tengah)' if centered else ''} = {len(g)} kartu identik {g[0].desc()} dengan ikon seragam {icons[0][0]}, tanpa struktur lain")
        for i in range(len(secs) - 1):
            a, b = info[i], info[i + 1]
            if a and b and a[2][2] == b[2][2] and abs(len(a[1]) - len(b[1])) <= 1:
                cta = lambda g: all(any(x.tag in ("a", "button") for x in c.iter()) for c in g)
                if cta(a[1]) == cta(b[1]):
                    self.add("HF2", f, secs[i + 1].line, f"{secs[i].desc()} (baris {secs[i].line}) dan {secs[i + 1].desc()} memakai grid kartu yang sama: {len(a[1])} vs {len(b[1])} kartu, isi kartu {'/'.join(a[2][2])}{', CTA di tiap kartu' if cta(a[1]) else ''}")

    def _hf3(self, f, secs):
        for s in secs:
            txt = s.text()
            labelled = LABEL_RE.search(txt) or any(x.tag == "cite" or "data-source" in x.attrs for x in s.iter())
            if labelled:
                continue
            hits = []
            for t, line in s.texts():
                for rx, kind in PROOF_RES:
                    m = rx.search(t)
                    if m:
                        hits.append((line, kind, m.group(0)))
            for x in s.iter():
                if x.tag == "blockquote" or TESTI_CLASS.search(" ".join(x.cls())):
                    hits.append((x.line, "testimoni", x.desc()))
                    break
            seen = set()
            for line, kind, m in hits:
                if (line, kind) not in seen:
                    seen.add((line, kind))
                    self.add("HF3", f, line, f"{kind} tampak nyata tanpa sumber/label 'contoh': \"{m.strip()[:40]}\"")

    def _hf5(self, f, root):
        js = self.scripts
        generic = re.search(r"""querySelectorAll\(\s*['"]button['"]\s*\)|getElementsByTagName\(\s*['"]button['"]""", js)
        forms_wired = re.search(r"""['"]submit['"]|onsubmit|\.submit\(""", js)
        for n in root.iter():
            a = n.attrs
            role = a.get("role", "")
            dead_link = n.tag == "a" and (a.get("href", None) in (None, "", "#") or a.get("href", "").startswith("javascript:"))
            if not (n.tag == "button" or role in ("tab", "button") or (n.tag == "input" and a.get("type") in ("button",)) or dead_link):
                continue
            if any(k.startswith(("on", "@", "v-on", "x-on", "hx-", ":on", "wire:")) for k in a) or a.get("disabled") is not None and "disabled" in a:
                continue
            if n.tag == "button" and a.get("type", "submit") in ("submit", "reset"):
                form = n.parent
                while form and form.tag != "form":
                    form = form.parent
                if form and (form.attrs.get("action") or forms_wired or any(k.startswith("on") for k in form.attrs)):
                    continue
            if generic and n.tag == "button":
                continue
            hooks = []
            if a.get("id"):
                hooks.append(re.escape(a["id"]))
            hooks += [re.escape(c) for c in n.cls() if len(c) > 2]
            hooks += [re.escape(k) for k in a if k.startswith("data-")]
            hooks += [re.escape(k[5:]).replace("\\-", "[-A-Za-z]?") for k in a if k.startswith("data-")]
            if role == "tab" and re.search(r"""\[role=['"]?tab""", js):
                continue
            if any(re.search(r"""[#.'"\[\s]""" + h + r"""\b""", js) for h in hooks):
                continue
            label = n.text()[:30] or a.get("aria-label", "")
            self.add("HF5", f, n.line, f"{n.desc()} \"{label}\" tanpa handler (tidak ada onclick, id/class/data-* yang dipakai skrip, atau form dengan action)")

    def run(self):
        self.load()
        self.hf4()
        self.hf6()
        self.s1_s3()
        self.dom()
        self.ai_slop()
        self.font_fit()
        self.process_gates()
        return self.findings

    # ---------- v15: font fit vs the segment rule recorded in MASTER.md (font-context.csv)
    SERIF_CLASSES = {"serif-text", "serif-display", "didone", "serif-inscription"}
    master_path = None

    def _master(self):
        if self.master_path:
            return Path(self.master_path) if Path(self.master_path).is_file() else None
        base = self.root if self.root.is_dir() else self.root.parent
        for d in (base, base.parent, base.parent.parent):
            hits = sorted(d.glob("design-system/*/MASTER.md")) + sorted(d.glob("MASTER.md"))
            if hits:
                return hits[0]
        return None

    def font_fit(self):
        m = self._master()
        self.font_rule = None
        if not m:
            return
        txt = m.read_text(encoding="utf-8", errors="ignore")
        get = lambda k: (re.search(rf"^- {k}:\s*(.+)$", txt, re.M) or [None, ""])[1].strip()
        seg, pol, reason = get("Font-segment"), get("Serif-policy"), get("Serif-reason")
        display = (re.search(r"^- Display ([^|]+)\|", txt, re.M) or [None, ""])[1].strip()
        allowed_fams = {x.strip().lower() for x in re.findall(r"(?:Body|Mono) ([^|\n]+)", (re.search(r"^- Display .+$", txt, re.M) or [""])[0])}
        change = get("Font-change-reason")
        if not seg or seg == "-":
            return
        gf = {}
        try:
            import csv as _csv
            with open(Path(__file__).resolve().parent.parent.parent / "dk-typography" / "data" / "google-fonts.csv", newline="", encoding="utf-8") as fh:
                gf = {r["family"].lower(): r for r in _csv.DictReader(fh)}
        except OSError:
            return
        try:  # Fontshare display fonts: serif ones obey the same Serif-policy
            with open(Path(__file__).resolve().parent.parent.parent / "dk-typography" / "data" / "display-fonts.csv", newline="", encoding="utf-8") as fh:
                gf.update({r["family"].lower(): {**r, "class": "serif-display" if r["class"] == "serif" else "sans"} for r in _csv.DictReader(fh)})
        except OSError:
            pass
        heads = []
        for f, r in self.css_rules:
            if not re.search(r"(^|[\s,>])(h1|h2|h3)\b|display|hero|heading|title|headline", r["sel"], re.I):
                continue
            for p, v, line in r["decls"]:
                if p in ("font-family", "font", "--font-display", "--font-heading", "--font-head"):
                    fam = self.resolve(v).split(",")[0].strip().strip("'\"")
                    if p == "font":
                        mm = re.search(r"['\"]([^'\"]+)['\"]", self.resolve(v))
                        fam = mm.group(1) if mm else ""
                    if fam and fam.lower() in gf:
                        heads.append((f, line, fam))
        for p, v, line in [(p, v, line) for f, r in self.css_rules for p, v, line in r["decls"] if p in ("--font-display", "--font-heading", "--font-head")]:
            fam = self.resolve(v).split(",")[0].strip().strip("'\"")
            if fam.lower() in gf and not any(h[2] == fam for h in heads):
                heads.append((self.files[0], line, fam))
        self.font_rule = {"master": str(m), "segment": seg, "serif": pol, "display": display, "headings": sorted({h[2] for h in heads})}
        seen = set()
        for f, line, fam in heads:
            cls = gf[fam.lower()]["class"]
            if fam in seen:
                continue
            seen.add(fam)
            if cls in self.SERIF_CLASSES and pol == "forbidden":
                self.add("HF8", f, line, f"judul {fam} ({cls}) padahal serif DILARANG untuk segmen {seg} (font-context.csv). Ganti ke suara sans dari fontpick.py")
            elif cls in self.SERIF_CLASSES and pol == "conditional" and (not reason or reason == "-"):
                self.add("W12", f, line, f"judul {fam} ({cls}) di segmen {seg} (serif bersyarat) tanpa Serif-reason di MASTER.md")
            if display and fam.lower() != display.lower() and fam.lower() not in allowed_fams and cls != "mono" and not change:
                self.add("W13", f, line, f"judul {fam} menyimpang dari keputusan font MASTER.md ({display}) tanpa 'Font-change-reason:'")

    # ---------- v16: process gates. Only for pages built through the full pipeline, i.e. a MASTER.md inside design-system/<slug>/.
    # They make "I skipped the concept / research / motion step" a failure instead of a silent omission.
    def process_gates(self):
        m = self._master()
        if not m or m.parent.parent.name != "design-system":
            return
        texts = [(f, f.read_text(encoding="utf-8", errors="replace")) for f in self.files if f.suffix.lower() in HTML_EXT | CSS_EXT | JS_EXT]
        allt = "\n".join(t for _, t in texts)
        first = next((f for f, _ in texts if f.suffix.lower() in HTML_EXT), self.files[0])
        trans = len(re.findall(r"(?<![\w-])transition\s*:", allt))
        entrance = re.search(r"@keyframes|(?<![\w-])animation(?:-name)?\s*:|IntersectionObserver|view-timeline|animation-timeline|from\s+[\"'][^\"']*motion|(?<![\w.])(?:inView|animate)\s*\(", allt)
        if trans < 3 or not entrance:
            self.add("HF9", first, 1, f"gerak kurang: {trans} transition (min 3) dan {'ada' if entrance else 'TIDAK ada'} animasi masuk (@keyframes / animation / IntersectionObserver / Motion inView-animate). Terapkan preset motion dari MASTER.md bagian 9")
        if (trans or entrance) and not re.search(r"prefers-reduced-motion", allt):
            self.add("HF9", first, 1, "ada gerak tapi tidak ada @media (prefers-reduced-motion: reduce)")
        for i, line in enumerate(m.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
            if "(isi" in line:
                self.add("HF10", m, i, f"MASTER.md masih berisi placeholder: {line.strip()[:90]}")
        if "data-signature" not in allt:
            self.add("HF11", first, 1, "tidak ada elemen data-signature (Signature Visual wajib, tampil di layar pertama)")
        rs = m.parent / "RESEARCH.md"
        mt = m.read_text(encoding="utf-8", errors="ignore")
        if re.search(r"^- Jalur:\s*flagship", mt, re.M):
            self.flagship_gate(texts, first)
        if re.search(r"^- Research status:\s*skipped-by-user", mt, re.M):
            return
        # Jalur menengah: riset ringan (>= 1 kompetitor bertingkat sumber, tanpa bukti observe.py),
        # >= 1 keputusan ber-bukti, >= 1 gambar nyata. Gerbang anti-monoton HF9-HF11 tetap sama.
        self.menengah = bool(re.search(r"^- Jalur:\s*menengah", mt, re.M))
        # Jalur flagship: kompetitor + referensi rasa lintas industri (### Referensi N:), keduanya diamati observe.py.
        self.flagship = bool(re.search(r"^- Jalur:\s*flagship", mt, re.M))
        need = 1 if self.menengah else 3
        if not rs.is_file():
            self.add("HF12", m, 1, "RESEARCH.md tidak ada (riset kompetitor dk-competitor wajib, >= 3 kompetitor)")
        else:
            rt = rs.read_text(encoding="utf-8", errors="ignore")
            for i, line in enumerate(rt.splitlines(), 1):
                if "(isi" in line:
                    self.add("HF12", rs, i, f"RESEARCH.md belum diisi: {line.strip()[:90]}")
            lv = re.findall(r"Source level:\s*(observed|user-provided|memory-unverified)", rt)
            if len(lv) < need:
                self.add("HF12", rs, 1, f"RESEARCH.md hanya punya {len(lv)} kompetitor bertingkat sumber valid (min {need})")
            if not self.menengah:
                self.research_evidence(rs, rt)
        self.industry_gate(m, mt, rs)
        self.research_decisions(m)
        self.visual_gate(m, texts, first)

    # ---------- v17: evidence gates. Research must come from observation, layout must follow research, pages need real imagery.
    @staticmethod
    def ev_folder(rs, text):
        """Evidence path as written in RESEARCH.md. observe.py writes to <project>/research/, so try the project root too."""
        rel = text.strip().strip("`").split()[0]
        cands = [rs.parent / rel, rs.parent.parent.parent / rel, Path.cwd() / rel]
        return next((c.resolve() for c in cands if (c / "evidence.json").is_file()), cands[0].resolve())

    # ---------- v17.1: the industry must come from research, and competitors must be of that industry.
    def industry_gate(self, m, mt, rs):
        src = re.search(r"^- Industry-source:\s*(\S+)", mt, re.M)
        if not src:
            return  # MASTER.md from before v17.1: not judged
        kind = src.group(1)
        if kind == "catalog-bm25":
            self.add("HF15", m, 1, "industri dipilih BM25 dari teks brief, tanpa klasifikasi dari riset. Setelah riset tulis industry.json (skema: search.py --validate-industry) lalu jalankan search.py --industry; atau --product <slug> bila baris katalog yang cocok sudah ada")
        kw = []
        if kind == "industry.json":
            ij = m.parent / "industry.json"
            if not ij.is_file():
                self.add("HF15", m, 1, "MASTER.md menyebut industry.json tetapi filenya tidak ada di folder design-system")
            else:
                r = subprocess.run([sys.executable, str(Path(__file__).resolve().parents[2] / "dk-core" / "scripts" / "search.py"), "--validate-industry", str(ij)], capture_output=True, text=True)
                if r.returncode != 0:
                    self.add("HF15", ij, 1, "industry.json tidak valid: " + " ".join(r.stdout.split())[:300])
                try:
                    kw = [k.lower() for k in json.loads(ij.read_text(encoding="utf-8")).get("keywords", [])]
                except Exception:
                    kw = []
        if not rs.is_file() or not kw:
            return
        rt = rs.read_text(encoding="utf-8", errors="ignore")
        need = 1 if self.menengah or self.flagship else 2
        direct = 0
        for b in re.split(r"(?m)^###\s+Kompetitor\s*\d*[:\s]", rt)[1:]:
            name = b.splitlines()[0].strip()[:50] if b.strip() else "?"
            lvl = re.search(r"Source level:\s*(observed|user-provided|memory-unverified)", b)
            if not lvl or lvl.group(1) != "observed":
                continue
            jn = re.search(r"^- Jenis:\s*(langsung|direktori|artikel)", b, re.M)
            if not jn:
                self.add("HF15", rs, 1, f"{name}: baris 'Jenis: langsung|direktori|artikel' belum diisi (langsung = situs bisnis yang menjual layanan yang sama; direktori/artikel tidak dihitung sebagai kompetitor)")
                continue
            if jn.group(1) != "langsung":
                continue
            ev = re.search(r"^- Evidence:\s*(.+)$", b, re.M)
            ej = self.ev_folder(rs, ev.group(1)) / "evidence.json" if ev else None
            try:
                e = json.loads(ej.read_text(encoding="utf-8"))
            except Exception:
                continue  # HF12 already reports missing evidence
            blob = " ".join(str(e.get(k, "")) for k in ("title", "description", "headings", "nav", "ctas", "sections")).lower()
            if not any(k in blob for k in kw):
                self.add("HF15", rs, 1, f"{name}: halaman yang diamati tidak menyebut satu pun kata kunci industri ({', '.join(kw)}); kemungkinan bukan situs sejenis. Tulis 'Jenis: direktori|artikel' atau ganti kompetitor")
                continue
            direct += 1
        if direct < need:
            self.add("HF15", rs, 1, f"hanya {direct} kompetitor 'langsung' yang diamati dan relevan (min {need}). Direktori/agregator/artikel boleh jadi konteks, tidak dihitung")

    def research_evidence(self, rs, rt):
        parts = re.split(r"(?m)^###\s+(Kompetitor|Referensi)\s*\d*[:\s]", rt)
        blocks = list(zip(parts[1::2], parts[2::2]))
        ok = refs = 0
        for kind, b in blocks:
            name = b.splitlines()[0].strip()[:50] if b.strip() else "?"
            lvl = re.search(r"Source level:\s*(observed|user-provided|memory-unverified)", b)
            if not lvl:
                continue
            ev = re.search(r"^- Evidence:\s*(.+)$", b, re.M)
            if lvl.group(1) == "observed":
                if not ev:
                    self.add("HF12", rs, 1, f"{name}: 'observed' tanpa baris 'Evidence:' (jalankan dk-competitor/scripts/observe.py dan tulis foldernya)")
                    continue
                folder = self.ev_folder(rs, ev.group(1))
                ej = folder / "evidence.json"
                if not ej.is_file() or not list(folder.glob("*.png")):
                    self.add("HF12", rs, 1, f"{name}: folder Evidence '{ev.group(1).strip()[:60]}' tidak berisi evidence.json + screenshot")
                    continue
                try:
                    st = json.loads(ej.read_text(encoding="utf-8")).get("status")
                except Exception:
                    st = None
                if st != "ok":
                    self.add("HF12", rs, 1, f"{name}: evidence.json status '{st}', bukan ok (situs diblokir: turunkan ke memory-unverified + Blocked-reason)")
                    continue
                if not re.search(r"^- Motion & micro-animation:\s*\S", b, re.M) or re.search(r"^- Motion & micro-animation:\s*\(isi", b, re.M):
                    self.add("HF12", rs, 1, f"{name}: baris 'Motion & micro-animation' belum diisi dari observed.md")
                    continue
                if kind == "Referensi":
                    if not re.search(r"^- Adegan:\s*[^(\s]", b, re.M):
                        self.add("HF12", rs, 1, f"{name}: referensi tanpa baris 'Adegan:' (salin bagian 'Adegan scroll' observed.md + apa yang dipinjam)")
                        continue
                    refs += 1
                    continue
                ok += 1
            elif not re.search(r"Blocked-reason:\s*\S", b):
                self.add("HF12", rs, 1, f"{name}: bukan observed dan tanpa 'Blocked-reason:' (kenapa situs tidak dibuka? tulis pesan error nyata)")
        if getattr(self, "flagship", False):
            if ok < 1 or refs < 2:
                self.add("HF12", rs, 1, f"jalur flagship: {ok} kompetitor dan {refs} referensi rasa observed (min 1 kompetitor + 2 '### Referensi N:' dengan Evidence dan baris 'Adegan:')")
        elif ok < 2:
            self.add("HF12", rs, 1, f"hanya {ok} kompetitor observed dengan bukti (min 2 dari 3). Jalankan observe.py; bila semua situs diblokir, tulis Blocked-reason di tiap kompetitor dan Research status: memory-unverified")

    def research_decisions(self, m):
        mt = m.read_text(encoding="utf-8", errors="ignore")
        dec = [l for l in mt.splitlines() if re.match(r"\s*- Keputusan (konten|layout|motion):", l) and "(isi" not in l and re.search(r"<-\s*bukti:\s*\S{6,}", l)]
        need = 1 if getattr(self, "menengah", False) else 3
        if len(dec) < need:
            self.add("HF13", m, 1, f"MASTER.md bagian 2 hanya punya {len(dec)} (min {need}) 'Keputusan ... <- bukti: ...' (konten, layout, motion; tiap baris menyebut kompetitor/URL sumbernya)")

    # ---------- HF16 (jalur flagship): a scroll scene must exist and heavy media must stay within budget.
    IMG_MAX, VID_MAX = 600_000, 6_000_000

    def flagship_gate(self, texts, first):
        allt = "\n".join(t for _, t in texts)
        pages = [(f, t) for f, t in texts if f.suffix.lower() in HTML_EXT]
        if not re.search(r"data-scene\s*=", allt):
            self.add("HF16", first, 1, "jalur flagship tanpa adegan scroll: beri elemen adegan atribut data-scene=\"<id dari scenes.csv atau referensi>\" (sticky stage / scrub)")
        if not re.search(r"scrub\s*:|animation-timeline\s*:|ScrollTrigger|(?<![\w.])scroll\s*\(|position\s*:\s*sticky", allt):
            self.add("HF16", first, 1, "tidak ada gerak terikat scroll (ScrollTrigger scrub, Motion scroll(), animation-timeline, atau sticky stage)")
        ln = lambda t, i: t[:i].count("\n") + 1
        for f, t in pages:
            first_img = re.search(r"<img\b[^>]*>", t, re.I)
            if first_img and re.search(r"loading=[\"']?lazy", first_img.group(0), re.I):
                self.add("HF16", f, ln(t, first_img.start()), "gambar pertama (calon LCP) memakai loading=lazy: hapus lazy, beri fetchpriority=high")
            for v in re.finditer(r"<video\b[^>]*>", t, re.I):
                if "poster=" not in v.group(0).lower():
                    self.add("HF16", f, ln(t, v.start()), "<video> tanpa poster: layar kosong sampai video dimuat")
            for mm in re.finditer(r"""(?:src|poster)=["']([^"'#?]+)""", t, re.I):
                src = mm.group(1)
                if src.startswith(("http", "data:", "//")):
                    continue
                fp = f.parent / src
                if fp.is_file():
                    size, lim = fp.stat().st_size, self.VID_MAX if fp.suffix.lower() in (".mp4", ".webm", ".mov") else self.IMG_MAX
                    if size > lim:
                        self.add("HF16", f, ln(t, mm.start()), f"{src} {size // 1000} KB > {lim // 1000} KB: kompres (WebP/AVIF q70-80 lebar <= 2400px; video H.264/WebM tanpa audio)")

    def visual_gate(self, m, texts, first):
        mt = m.read_text(encoding="utf-8", errors="ignore")
        if re.search(r"(?m)^\s*-\s*Foto[^\n:]*:\s*(?:Foto:\s*)?tidak diperlukan\s*-\s*(?!<)\S{10,}", mt):
            return
        pages = [(f, t) for f, t in texts if f.suffix.lower() in HTML_EXT]
        css_all = "\n".join(t for f, t in texts if f.suffix.lower() in CSS_EXT | HTML_EXT)
        imgs = []
        for f, t in pages:
            for mm in re.finditer(r"<img\b[^>]*>", t, re.I):
                tag = mm.group(0)
                src = re.search(r"""src=["']([^"']+)""", tag)
                alt = re.search(r"""alt=["']([^"']*)""", tag)
                imgs.append((f, src.group(1) if src else "", alt.group(1) if alt else None))
            imgs += [(f, "video", "-") for _ in re.finditer(r"<video\b|<picture\b", t, re.I)]
        bgs = re.findall(r"background(?:-image)?\s*:[^;{}]*url\(\s*['\"]?(?!data:image/svg)([^)'\"]+)", css_all, re.I)
        count = len(imgs) + len(bgs)
        for f, src, alt in imgs:
            if src and not src.startswith(("http", "data:", "//", "video")) and not (f.parent / src.split("?")[0]).exists():
                self.add("HF14", f, 1, f"gambar '{src[:60]}' tidak ada di disk")
            if alt is None:
                self.add("HF14", f, 1, f"<img src='{src[:50]}'> tanpa atribut alt (kosongkan alt=\"\" bila dekoratif)")
        need = 1 if getattr(self, "menengah", False) else 2
        if count < need:
            self.add("HF14", first, 1, f"hanya {count} gambar nyata (min {need}) (<img>/<video>/background url): foto, screenshot produk (assets.py shot), atau tulis 'Foto: tidak diperlukan - alasan >= 10 huruf' di MASTER.md bagian 8")

    # ---------- v14: AI-slop warnings W1-W11 (advice, like TK: do not fail the gate)
    # Each is a pattern seen in AI-generated pages. One hit is not a crime; several together = template look.
    PROCESS_RE = re.compile(r"\b(?:benchmark(?:ing)?|kompetitor|competitor|research\.md|master\.md|source level|signature (?:visual|move)|hard-fail)\b", re.I)
    BUZZ = re.compile(r"\b(?:unlock|elevate|seamless(?:ly)?|empower(?:ing)?|supercharge|revolutioni[sz]e|next[- ]level|game[- ]chang\w*|cutting[- ]edge|state[- ]of[- ]the[- ]art|leverage|synergy|transform your|take your \w+ to the next|in today'?s (?:fast[- ]paced|digital)|solusi (?:terbaik|terdepan|inovatif|terpercaya)|era digital|di era|tingkatkan bisnis anda|wujudkan|bersama kami|mitra terpercaya|inovasi tanpa batas|satu langkah lebih maju)\b", re.I)
    SERIF_DEFAULT = {"fraunces", "playfair display", "cormorant garamond", "cormorant", "dm serif display", "lora", "young serif", "instrument serif", "libre baskerville", "eb garamond"}
    AI_FONTS = {"inter", "poppins", "roboto", "open sans", "montserrat", "lato"}

    def ai_slop(self):
        css = [(f, r, p, self.resolve(v), line) for f, r in self.css_rules for p, v, line in r["decls"]]
        # W2 gradient text
        for f, r, p, v, line in css:
            if p in ("background-clip", "-webkit-background-clip") and "text" in v:
                self.add("W2", f, line, f"teks bergradasi (background-clip:text) di `{r['sel'][:50]}`")
        # W3 blur blobs / orbs
        for f, r, p, v, line in css:
            m = re.search(r"blur\((\d+(?:\.\d+)?)(px|rem)\)", v) if p in ("filter", "-webkit-filter") else None
            if m and float(m.group(1)) * (16 if m.group(2) == "rem" else 1) >= 40:
                self.add("W3", f, line, f"blob/orb buram {m.group(0)} di `{r['sel'][:50]}` (dekorasi pengisi)")
        # W4 glass everywhere
        glass = [(f, line, r) for f, r, p, v, line in css if p in ("backdrop-filter", "-webkit-backdrop-filter") and "blur" in v]
        if len(glass) >= 3:
            for f, line, r in glass[:3]:
                self.add("W4", f, line, f"kaca buram di {len(glass)} aturan (mis. `{r['sel'][:40]}`): glassmorphism di mana-mana")
        # W11 coloured glow shadows
        glow = []
        for f, r, p, v, line in css:
            if p == "box-shadow" or p == "text-shadow":
                for m in re.finditer(r"(\d+)px\s+(\d+)px\s+(\d+)px[^,]*?(#[0-9a-fA-F]{6}|rgba?\([^)]*\))", v):
                    c = parse_color(m.group(4))
                    if c and int(m.group(3)) >= 24:
                        h, sat, l = hue_sat(c)
                        if sat > 0.5 and 0.25 < l < 0.8:
                            glow.append((f, line, r))
        if len(glow) >= 3:
            for f, line, r in glow[:3]:
                self.add("W11", f, line, f"bayangan glow berwarna di {len(glow)} aturan (mis. `{r['sel'][:40]}`): kesan 'AI startup gelap'")
        # W9 house default: warm cream ground + serif display + orange/terracotta accent
        bg = None
        for f, r, p, v, line in css:
            if p in ("background", "background-color", "--color-background", "--bg", "--color-bg") and re.search(r"(^|,)\s*(:root|html|body)\b", r["sel"]) or p in ("--color-background", "--bg", "--color-bg", "--paper", "--cream"):
                cs = colors_in(v)
                if cs:
                    bg = (f, line, cs[0])
                    break
        warm_bg = bg and (lambda h, sat, l: 20 <= h <= 55 and sat >= 0.2 and l >= 0.88)(*hue_sat(bg[2]))
        serif = any(x in self.SERIF_DEFAULT for x in getattr(self, "fonts", []))
        orange = False
        for f, r, p, v, line in css:
            if p.startswith("--") and re.search(r"accent|cta|primary|brand|terra|rust|clay", p):
                for c in colors_in(v):
                    h, sat, l = hue_sat(c)
                    if 5 <= h <= 32 and sat >= 0.4 and 0.3 <= l <= 0.65:
                        orange = True
        if warm_bg and serif and orange:
            self.add("W9", bg[0], bg[1], f"tampilan default AI: latar krem {hexs(bg[2])} + serif display ({', '.join(x for x in self.fonts if x in self.SERIF_DEFAULT)}) + aksen oranye/terakota. Pilih arketipe palet lain (search.py --palette)")
        # W10 only AI-default fonts
        fams = set(getattr(self, "fonts", []))
        if fams and fams <= self.AI_FONTS:
            self.add("W10", self.pages[0][0] if self.pages else self.files[0], 1, f"hanya font default AI: {', '.join(sorted(fams))}. Suara tipografi tidak berkarakter (lihat voices.csv)")
        for f, tb in self.pages:
            root = tb.root
            # W1 buzzwords
            hits = []
            for t, line in root.texts():
                for m in self.BUZZ.finditer(t):
                    hits.append((line, m.group(0)))
            if len({h[1].lower() for h in hits}) >= 2:
                for line, w in hits[:6]:
                    self.add("W1", f, line, f"kata klise AI: \"{w}\"")
            # W14 (v17.3) process notes leaked into visitor copy
            for tx, line in root.texts():
                m = self.PROCESS_RE.search(tx)
                if m:
                    self.add("W14", f, line, f"catatan proses tampil sebagai copy: \"{m.group(0)}\" di \"{tx.strip()[:50]}\". Salin hanya isi untuk pengunjung; riset, benchmark, dan istilah skill tinggal di RESEARCH.md/MASTER.md")
            # W6 stat strip of round numbers with +/%
            stats = [(line, t.strip()) for t, line in root.texts() if re.fullmatch(r"\s*(?:\d{1,3}(?:[.,]\d{3})*|\d+(?:[.,]\d+)?)\s*(?:\+|k\+|K\+|rb\+|jt\+)\s*|\s*(?:99(?:[.,]9+)?|100)\s*%\s*", t)]
            if len(stats) >= 2:
                for line, t in stats[:4]:
                    self.add("W6", f, line, f"angka bulat ber-plus \"{t}\" ({len(stats)} di halaman): pita statistik khas template. Ganti dengan bukti yang bisa dicek (nama proyek, tahun, layar produk)")
            els = list(root.iter())
            # W5 eyebrow above most h2
            h2s = [n for n in els if n.tag == "h2"]
            eb = 0
            for h in h2s:
                sib = h.parent.elements() if h.parent else []
                i = sib.index(h) if h in sib else -1
                prev = sib[i - 1] if i > 0 else None
                if prev is not None and prev.tag in ("p", "span", "div", "small") and len(prev.text().split()) <= 5 and \
                        re.search(r"eyebrow|kicker|overline|label|tag|badge|pill|chip|section-?title|subtitle|pre", " ".join(prev.cls()), re.I):
                    eb += 1
            if len(h2s) >= 4 and eb >= 0.6 * len(h2s):
                self.add("W5", f, h2s[0].line, f"label kecil (eyebrow/pill) di atas {eb} dari {len(h2s)} h2: ritme template. Sisakan di 1-2 bagian")
            # W7 repeated icon tiles
            tiles = [n for n in els if re.search(r"icon|ico\b|glyph", " ".join(n.cls()), re.I) and n.tag in ("div", "span", "i", "figure")
                     and any(c.tag == "svg" for c in n.elements())]
            if len(tiles) >= 6:
                self.add("W7", f, tiles[0].line, f"{len(tiles)} kotak ikon berulang (ikon dalam kotak bulat di tiap kartu). Ganti sebagian dengan isi nyata: angka, potongan layar, diagram")
            # W8 fake window chrome dots
            for n in els:
                kids = n.elements()
                dots = [c for c in kids if c.tag in ("span", "div", "i", "b") and re.search(r"dot|traffic", " ".join(c.cls()), re.I)]
                ctx = " ".join(n.cls() + (n.parent.cls() if n.parent else []))
                if len(dots) == 3 and len(kids) <= 4 and re.search(r"window|browser|chrome|titlebar|terminal|mock|frame|toolbar|bar", ctx, re.I):
                    self.add("W8", f, n.line, f"tiga titik jendela palsu {n.desc()}: ilustrasi 'browser/terminal' generik. Tunjukkan layar atau data yang sebenarnya")
                    break



HF_NAMES = {
    "HF1": "Hero + 3+ kartu ikon identik", "HF2": "Dua bagian berurutan berpola sama",
    "HF3": "Bukti/angka tampak nyata tanpa sumber",
    "HF5": "Kontrol tanpa handler", "HF6": "Kontras < 4.5:1 / target < 44px (statis, sebagian)",
    "HF7": "Format angka + konfirmasi alur berisiko",
    "HF8": "Serif dipakai di segmen yang melarang serif (v15)",
    "HF9": "Halaman tanpa gerak / tanpa prefers-reduced-motion (v16)",
    "HF10": "MASTER.md masih berisi placeholder (v16)",
    "HF11": "Tidak ada Signature Visual (data-signature) (v16)",
    "HF12": "Riset kompetitor tidak ada / tanpa bukti observasi (v16/v17)",
    "HF13": "Layout/konten tidak diturunkan dari riset (v17)",
    "HF14": "Halaman tanpa gambar nyata / gambar rusak (v17)",
    "HF15": "Industri tidak berasal dari riset / kompetitor bukan sejenis (v17.1)",
    "HF16": "Jalur flagship: tanpa adegan scroll (data-scene + gerak terikat scroll) atau media melebihi anggaran",
}
AI_NAMES = {"W1": "Kata klise AI di copy", "W2": "Teks bergradasi", "W3": "Blob/orb buram sebagai dekorasi", "W4": "Glassmorphism di mana-mana",
            "W5": "Eyebrow/pill di atas hampir semua judul", "W6": "Pita angka bulat ber-plus (100+, 99%)", "W7": "Kotak ikon berulang",
            "W8": "Jendela palsu (3 titik)", "W9": "Default krem + serif + terakota", "W10": "Hanya font default AI (Inter/Poppins/Roboto...)",
            "W11": "Glow berwarna", "W12": "Serif bersyarat tanpa alasan tertulis (v15)", "W13": "Font judul menyimpang dari MASTER.md (v15)",
            "W14": "Catatan proses (benchmark, kompetitor, source level) tampil sebagai copy (v17.3)"}
SLOP_NAMES = {"S1": "Gradasi ungu-biru default", "S2": "Emoji sebagai ikon", "S3": "Satu font untuk semua", "S4": "Lorem ipsum / placeholder"}
RUBRIC = {"S1": 4, "S2": 8, "S3": 5, "S4": 7}


def report(scan, findings, target, limit):
    by = {}
    for x in findings:
        by.setdefault(x["code"], []).append(x)
    L = [f"# dk-audit scan: {target}", "",
         f"Berkas dipindai: {len(scan.files)} ({len(scan.pages)} HTML, {sum(1 for f in scan.files if f.suffix == '.css')} CSS, "
         f"{sum(1 for f in scan.files if f.suffix.lower() in JS_EXT)} JS). Token: {', '.join(scan.rel(t) for t in sorted(scan.token_files)) or 'tidak ada berkas token'} "
         f"({len(scan.vars)} variabel). Font: {', '.join(scan.fonts) or '-'}.", "", "## Hard-Fail (pemindai statis)", ""]
    for code, name in HF_NAMES.items():
        if code == "HF7":
            L.append(f"- **{code} UNVERIFIED** {name}: tidak bisa dari kode; ketik 1000000 dan jalani alur transfer/checkout.")
        elif code in by:
            L.append(f"- **{code} TRUE** {name}: {len(by[code])} temuan")
        else:
            note = " (statis; jalankan shotcheck.py untuk kontras dan ukuran terhitung)" if code == "HF6" else \
                   " (statis; klik tetap perlu dicek, shotcheck.py --click)" if code == "HF5" else ""
            L.append(f"- {code} FALSE {name}{note}")
    L += ["", "## Ciri slop", ""]
    for code, name in SLOP_NAMES.items():
        L.append(f"- **{code} TRUE** {name} (kriteria {RUBRIC[code]} maks 0): {len(by[code])} temuan" if code in by else f"- {code} FALSE {name}")
    wcodes = [c for c in AI_NAMES if c in by]
    L += ["", f"## Peringatan pola slop AI (v14, tidak menggagalkan): {len(wcodes)} pola", "",
          "Satu pola belum tentu salah. Tiga atau lebih bersamaan = halaman terlihat seperti template AI. Lihat dk-audit/references/slop-patterns.md.", ""]
    for code in wcodes:
        L.append(f"- **{code}** {AI_NAMES[code]}: {len(by[code])} temuan")
    if "TK" in by:
        L += ["", f"## Saran token (TK, tidak menggagalkan): {len(by['TK'])} nilai mentah di luar token", "",
              "v13: px/hex mentah untuk komposisi atau seni (posisi, ukuran display, SVG) boleh. Pindahkan ke token hanya warna/ukuran yang dipakai ulang."]
    hard = [c for c in by if c.startswith("HF")]
    slop = [c for c in by if c.startswith("S")]
    L += ["", "## Verdict", ""]
    if hard or slop:
        L.append(f"GAGAL: {', '.join(sorted(hard) + sorted(slop))}. Jangan handoff; perbaiki lalu pindai ulang.")
    else:
        L.append("Lolos pemindaian statis. Belum verdict akhir: HF7 UNVERIFIED, HF6 penuh dan overflow 1280/390 perlu shotcheck.py, rubrik 12 kriteria tetap dinilai.")
    if scan.assumed:
        L += ["", f"## Perlu dicek di browser ({len(scan.assumed)}, tidak dihitung HF6)", "",
              "Latar di bawah ini hanya ditebak (body). Jalankan shotcheck.py: CON mengukur latar yang sebenarnya.", ""]
        L += [f"- `{x['file']}:{x['line']}` {x['msg']}" for x in scan.assumed[:limit]]
        if len(scan.assumed) > limit:
            L.append(f"- ... {len(scan.assumed) - limit} lagi")
    if any(x["code"] != "TK" for x in findings):
        L += ["", "## Bukti (berkas:baris)", ""]
        for code in sorted(c for c in by if c != "TK"):
            L.append(f"### {code} {HF_NAMES.get(code) or SLOP_NAMES.get(code) or AI_NAMES.get(code)}")
            for x in by[code][:limit]:
                L.append(f"- `{x['file']}:{x['line']}` {x['msg']}")
            if len(by[code]) > limit:
                L.append(f"- ... {len(by[code]) - limit} lagi (pakai --limit 0 untuk semua)")
            L.append("")
    return "\n".join(L).rstrip() + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description="dk-audit static scanner: Hard-Fail + slop with file:line evidence")
    ap.add_argument("target", help="HTML file or build folder")
    ap.add_argument("--tokens", action="append", default=[], help="token file(s); files named *token* are found automatically")
    ap.add_argument("--json", action="store_true", help="print JSON instead of markdown")
    ap.add_argument("--out", help="write the markdown report here")
    ap.add_argument("--master", help="v15: MASTER.md with Font-segment / Serif-policy (default: design-system/*/MASTER.md near the target)")
    ap.add_argument("--limit", type=int, default=12, help="evidence lines per code (0 = all)")
    a = ap.parse_args(argv)
    if not Path(a.target).exists():
        print(f"not found: {a.target}", file=sys.stderr)
        return 2
    s = Scan(a.target, a.tokens)
    s.master_path = a.master
    if not s.files:
        print("no HTML/CSS/JS files found", file=sys.stderr)
        return 2
    fs = s.run()
    if a.json:
        gate = [x for x in fs if x["code"] != "TK" and not x["code"].startswith("W")]
        warn = sorted({x["code"] for x in fs if x["code"].startswith("W")})
        print(json.dumps({"target": a.target, "codes": sorted({x["code"] for x in gate}), "advice": {"TK": sum(1 for x in fs if x["code"] == "TK")}, "ai_slop_warnings": warn, "findings": fs, "check_in_browser": s.assumed, "font_rule": getattr(s, "font_rule", None)}, ensure_ascii=False, indent=1))
    else:
        md = report(s, fs, a.target, a.limit or 10 ** 6)
        if a.out:
            Path(a.out).parent.mkdir(parents=True, exist_ok=True)  # v12: --out into a new folder no longer crashes
            Path(a.out).write_text(md, encoding="utf-8")
            print(f"report: {a.out} ({sum(1 for x in fs if x['code'] != 'TK' and not x['code'].startswith('W'))} findings, {sum(1 for x in fs if x['code'] == 'TK')} TK advice, AI-slop warnings: {', '.join(sorted({x['code'] for x in fs if x['code'].startswith('W')})) or '-'})")
        else:
            print(md)
    return 1 if any(x["code"] != "TK" and not x["code"].startswith("W") for x in fs) else 0


if __name__ == "__main__":
    sys.exit(main())
