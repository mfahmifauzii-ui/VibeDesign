#!/usr/bin/env python3
"""dk-revamp sitescan (v15): read an existing website BEFORE designing its revamp.

Extracts, from a URL or a saved HTML file/folder:
  content  title, meta description, language, nav, heading outline, section text, CTAs, contacts
           (mailto / tel / wa.me), forms + fields, images with alt
  fonts    heading / body / button family (computed in a browser, or from CSS in static mode),
           sizes per level (h1/h2/h3/body) and the Google Fonts / @font-face sources
  colors   background, text, primary/accent (buttons, links, headers) weighted by area/usage,
           :root custom properties, meta theme-color
  logo     the header logo (img / svg / CSS background), saved as a file, + a class guess of the wordmark
Writes site.json + CONTENT.md + BRAND.md (+ logo.* and screenshot.png in browser mode) into --out.

  python3 SKILLS/dk-revamp/scripts/sitescan.py https://contoh.co.id --out revamp/
  python3 SKILLS/dk-revamp/scripts/sitescan.py saved-page/index.html --out revamp/ --static
  python3 SKILLS/dk-revamp/scripts/sitescan.py https://kompetitor.id --fonts-only --out revamp/competitors/kompetitor.json

Modes: browser (Playwright + Chrome/Chromium; DK_CHROME or /usr/bin/google-chrome) gives computed styles;
--static (stdlib) parses HTML + linked CSS and is a guess: it says so in site.json "mode".
Exit 0 = ok, 2 = could not load the page (blocked, 403, offline): then nothing is invented; ask the
user for a saved page (Ctrl+S) or screenshots and mark the revamp data as user-provided.
"""
import argparse, colorsys, json, os, re, shutil, sys, urllib.parse, urllib.request
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path

UA = "Mozilla/5.0 (compatible; dk-sitescan/15)"
GENERIC = {"sans-serif", "serif", "monospace", "system-ui", "-apple-system", "blinkmacsystemfont", "segoe ui", "helvetica",
           "arial", "helvetica neue", "ui-sans-serif", "ui-serif", "ui-monospace", "apple color emoji", "segoe ui emoji",
           "noto color emoji", "inherit", "initial", "var", "cursive", "fantasy", "times new roman", "georgia"}


# ---------------- colour helpers ----------------
def to_hex(c):
    if not c:
        return None
    c = c.strip().lower()
    m = re.match(r"rgba?\(([^)]+)\)", c)
    if m:
        v = [x for x in re.split(r"[ ,/]+", m.group(1)) if x]
        if len(v) >= 4 and float(v[3].rstrip("%")) / (100 if v[3].endswith("%") else 1) < 0.5:
            return None
        return "#%02X%02X%02X" % tuple(int(float(x)) for x in v[:3])
    m = re.match(r"#([0-9a-f]{3,8})$", c)
    if m:
        h = m.group(1)
        if len(h) in (3, 4):
            h = "".join(ch * 2 for ch in h[:3])
        return "#" + h[:6].upper()
    return None


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def sat_light(h):
    r, g, b = (x / 255 for x in rgb(h))
    hh, l, s = colorsys.rgb_to_hls(r, g, b)
    return s, l, hh


def close(a, b, d=18):
    return sum(abs(x - y) for x, y in zip(rgb(a), rgb(b))) < d


def cluster(weighted):
    out = []
    for h, w in sorted(weighted.items(), key=lambda x: -x[1]):
        for o in out:
            if close(o[0], h):
                o[1] += w
                break
        else:
            out.append([h, w])
    return out


def roles(bg_w, text_w, accent_w):
    bg = cluster(bg_w)
    tx = cluster(text_w)
    acc = cluster(accent_w)
    background = bg[0][0] if bg else "#FFFFFF"
    text = next((h for h, _ in tx if not close(h, background, 60)), "#111111")
    DEFAULTS = {"#0000EE", "#551A8B", "#0000FF", "#EE0000"}  # browser default link colours
    def chroma(items):
        return [(h, w) for h, w in items if h not in DEFAULTS and not close(h, text, 40)
                and sat_light(h)[0] > 0.3 and 0.2 < sat_light(h)[1] < 0.85]
    ch = cluster(dict(chroma(acc))) or cluster(dict(chroma(bg)))
    primary = ch[0][0] if ch else None
    rest = cluster(dict(chroma(acc + bg)))
    accent = next((h for h, _ in rest if abs(sat_light(h)[2] - sat_light(primary)[2]) > 0.08), None) if primary else None
    dark = next((h for h, _ in bg if sat_light(h)[1] < 0.2 and not close(h, background)), None)
    return {"background": background, "text": text, "primary": primary, "accent": accent, "dark_band": dark,
            "all": [h for h, _ in (bg + tx + acc)][:16]}


# ---------------- logo class guess ----------------
def logo_class_guess(font_family, fonts_csv):
    fam = (font_family or "").split(",")[0].strip().strip("'\"")
    return (fonts_csv.get(fam) or {}).get("class") if fam else None


def fonts_table():
    p = Path(__file__).resolve().parent.parent.parent / "dk-typography" / "data" / "google-fonts.csv"
    import csv
    try:
        with open(p, newline="", encoding="utf-8") as f:
            return {r["family"]: r for r in csv.DictReader(f)}
    except OSError:
        return {}


# ---------------- browser mode ----------------
BROWSER_JS = r"""
() => {
  const vis = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && r.width > 1 && r.height > 1; };
  const txt = (el) => (el.innerText || '').replace(/\s+/g, ' ').trim();
  const fam = (el) => getComputedStyle(el).fontFamily;
  const fontUse = {}, sizes = {};
  const add = (k, f, w) => { fontUse[k] = fontUse[k] || {}; fontUse[k][f] = (fontUse[k][f] || 0) + w; };
  for (const [k, q] of [['heading', 'h1,h2,h3'], ['body', 'p,li,td,dd,blockquote'], ['button', 'button,.btn,[class*=button],a[role=button]'], ['nav', 'nav a,header a']]) {
    for (const el of document.querySelectorAll(q)) { if (!vis(el)) continue; const t = txt(el); if (!t) continue;
      add(k, fam(el), Math.min(t.length, 400)); }
  }
  for (const t of ['h1', 'h2', 'h3', 'p']) { const el = [...document.querySelectorAll(t)].find(vis);
    if (el) { const s = getComputedStyle(el); sizes[t] = {px: parseFloat(s.fontSize), weight: s.fontWeight, family: s.fontFamily,
      lh: s.lineHeight, ls: s.letterSpacing, transform: s.textTransform}; } }
  const bg = {}, text = {}, accent = {};
  for (const el of document.body.querySelectorAll('*')) { if (!vis(el)) continue; const s = getComputedStyle(el), r = el.getBoundingClientRect();
    const area = Math.min(r.width, innerWidth) * Math.min(r.height, 3000) / 1000;
    if (s.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor)) bg[s.backgroundColor] = (bg[s.backgroundColor] || 0) + area;
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    if (own) text[s.color] = (text[s.color] || 0) + own.length;
    if (el.matches('button,.btn,[class*=btn],[class*=button],a[href^="https://wa.me"],a[href*="whatsapp"]')) {
      accent[s.backgroundColor] = (accent[s.backgroundColor] || 0) + 40; accent[s.color] = (accent[s.color] || 0) + 5; }
    if (el.matches('a') && own) accent[s.color] = (accent[s.color] || 0) + 3;
  }
  const bodyBg = getComputedStyle(document.body).backgroundColor, htmlBg = getComputedStyle(document.documentElement).backgroundColor;
  bg[!/rgba\(0, 0, 0, 0\)/.test(bodyBg) ? bodyBg : (!/rgba\(0, 0, 0, 0\)/.test(htmlBg) ? htmlBg : 'rgb(255, 255, 255)')] = (bg[bodyBg] || 0) + innerWidth * document.body.scrollHeight / 1000;
  const vars = {}; const rs = getComputedStyle(document.documentElement);
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; }
    for (const r of rules) { if (r.selectorText === ':root' || r.selectorText === 'html') for (const p of r.style) if (p.startsWith('--')) vars[p] = rs.getPropertyValue(p).trim(); } }
  // logo
  const cands = [...document.querySelectorAll('header img, header svg, nav img, nav svg, [class*=logo] img, [class*=logo] svg, img[alt*=logo i], img[src*=logo i], [id*=logo] img, [class*=logo], [id*=logo]')].filter(vis);
  const pri = (e) => /^(IMG|svg|SVG)$/.test(e.tagName) ? 0 : 1;
  cands.sort((a, b) => { if (pri(a) !== pri(b)) return pri(a) - pri(b); const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top + ra.left / 4) - (rb.top + rb.left / 4); });
  let logo = null; const l = cands[0];
  if (l) { const r = l.getBoundingClientRect();
    logo = {tag: l.tagName.toLowerCase(), src: l.currentSrc || l.src || null, alt: l.getAttribute('alt'), w: Math.round(r.width), h: Math.round(r.height),
      svg: l.tagName.toLowerCase() === 'svg' ? l.outerHTML.slice(0, 20000) : (l.querySelector && l.querySelector('svg') ? l.querySelector('svg').outerHTML.slice(0, 20000) : null),
      bgimage: getComputedStyle(l).backgroundImage !== 'none' ? getComputedStyle(l).backgroundImage : null,
      text: txt(l).slice(0, 60) || null, font: fam(l)}; }
  // content
  const outline = [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(h => ({tag: h.tagName.toLowerCase(), text: txt(h).slice(0, 200)}));
  const nav = [...document.querySelectorAll('header a, nav a')].filter(vis).map(a => ({text: txt(a).slice(0, 60), href: a.getAttribute('href')})).filter(x => x.text);
  const ctas = [...document.querySelectorAll('a,button')].filter(vis).filter(a => /btn|button|cta/i.test(a.className + '') || /wa\.me|whatsapp/i.test(a.getAttribute('href') || '') || a.tagName === 'BUTTON')
    .map(a => ({text: txt(a).slice(0, 80), href: a.getAttribute('href')})).filter(x => x.text).slice(0, 40);
  const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  const sections = [...document.querySelectorAll('section, main > div, [id]')].filter(vis).slice(0, 40).map(s => ({id: s.id || null,
    heading: (s.querySelector('h1,h2,h3') ? txt(s.querySelector('h1,h2,h3')) : null), text: txt(s).slice(0, 1500)})).filter(s => s.heading);
  const forms = [...document.querySelectorAll('form')].map(f => ({action: f.getAttribute('action'), fields: [...f.querySelectorAll('input,textarea,select')]
    .map(i => ({name: i.name || i.id, type: i.type || i.tagName.toLowerCase(), label: (i.labels && i.labels[0] ? txt(i.labels[0]) : i.placeholder) || null, required: i.required}))}));
  const images = [...document.querySelectorAll('img')].filter(vis).slice(0, 60).map(i => ({src: i.currentSrc || i.src, alt: i.alt, w: i.naturalWidth, h: i.naturalHeight}));
  const fontLinks = [...document.querySelectorAll('link[href*="fonts.googleapis"], link[href*="fonts.bunny"], link[href*="typekit"]')].map(l => l.href);
  const loaded = []; document.fonts.forEach(f => { if (f.status === 'loaded') loaded.push(f.family.replace(/["']/g, '')); });
  return {title: document.title, description: (document.querySelector('meta[name=description]') || {}).content || null,
    lang: document.documentElement.lang || null, dir: document.documentElement.dir || null,
    theme_color: (document.querySelector('meta[name=theme-color]') || {}).content || null,
    fontUse, sizes, bg, text, accent, vars, logo, outline, nav, ctas, links, sections, forms, images, fontLinks, loaded: [...new Set(loaded)],
    height: document.body.scrollHeight};
}
"""


def chrome_path():
    for c in (os.environ.get("DK_CHROME"), "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", shutil.which("google-chrome"), shutil.which("chromium")):
        if c and Path(c).exists():
            return c
    return None


def scan_browser(target, out, shots=True):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try:
            b = p.chromium.launch()
        except Exception:
            exe = chrome_path()
            if not exe:
                raise
            b = p.chromium.launch(executable_path=exe)
        pg = b.new_page(viewport={"width": 1280, "height": 800}, user_agent=UA)
        url = target if re.match(r"https?://", target) else Path(target).resolve().as_uri()
        resp = pg.goto(url, wait_until="load", timeout=45000)
        if resp is not None and resp.status >= 400:
            raise RuntimeError(f"HTTP {resp.status}")
        pg.wait_for_timeout(1200)
        d = pg.evaluate(BROWSER_JS)
        d["url"] = pg.url
        if shots and out:
            out.mkdir(parents=True, exist_ok=True)
            pg.screenshot(path=str(out / "screenshot-1280.png"), full_page=True)
            pg.set_viewport_size({"width": 390, "height": 844})
            pg.wait_for_timeout(500)
            pg.screenshot(path=str(out / "screenshot-390.png"), full_page=True)
        logo_bytes = None
        lg = d.get("logo") or {}
        src = lg.get("src") or (re.search(r'url\(["\']?([^"\')]+)', lg.get("bgimage") or "") or [None, None])[1]
        if src and src.startswith("file://"):
            fp = Path(urllib.request.url2pathname(urllib.parse.urlparse(src).path))  # Windows: "/D:/x" harus jadi "D:\x"
            if fp.is_file():
                logo_bytes = (fp.read_bytes(), "image/svg+xml" if fp.suffix == ".svg" else "image/" + fp.suffix.lstrip("."))
        elif src and not src.startswith("data:"):
            try:
                r = pg.request.get(urllib.parse.urljoin(d["url"], src))
                if r.ok:
                    logo_bytes = (r.body(), r.headers.get("content-type", ""))
            except Exception:
                pass
        b.close()
    fu = d.pop("fontUse")
    pickf = lambda k: max(fu.get(k, {}).items(), key=lambda x: x[1])[0] if fu.get(k) else None
    d["fonts"] = {"heading": pickf("heading"), "body": pickf("body"), "button": pickf("button"), "nav": pickf("nav"),
                  "sizes": d.pop("sizes"), "sources": d.pop("fontLinks"), "loaded": d.pop("loaded")}
    hx = lambda m: {to_hex(k): v for k, v in m.items() if to_hex(k)}
    bgw, txw, acw = hx(d.pop("bg")), hx(d.pop("text")), hx(d.pop("accent"))
    if d.get("theme_color") and to_hex(d["theme_color"]):
        acw[to_hex(d["theme_color"])] = acw.get(to_hex(d["theme_color"]), 0) + 30
    for k, v in (d.get("vars") or {}).items():
        h = to_hex(v)
        if h and re.search(r"primary|brand|accent|main", k):
            acw[h] = acw.get(h, 0) + 25
    d["colors"] = roles(bgw, txw, acw)
    d["colors"]["vars"] = {k: v for k, v in (d.pop("vars") or {}).items() if to_hex(v)}
    d["mode"] = "browser (computed styles)"
    return d, logo_bytes


# ---------------- static mode ----------------
class Static(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.out = [], defaultdict(list)
        self.cur_h, self.cur_a, self.cur_btn, self.in_title, self.in_style = None, None, None, False, False
        self.title, self.meta, self.css_links, self.inline_css, self.lang = "", {}, [], [], None
        self.logo, self.header_depth, self.text_chunks = None, 0, []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get("class") or "") + " " + (a.get("id") or "")
        if tag == "html":
            self.lang = a.get("lang")
        if tag in ("header", "nav"):
            self.header_depth += 1
        if tag == "title":
            self.in_title = True
        if tag == "style":
            self.in_style = True
        if tag == "meta" and a.get("name"):
            self.meta[a["name"].lower()] = a.get("content")
        if tag == "meta" and a.get("property"):
            self.meta[a["property"].lower()] = a.get("content")
        if tag == "link" and "stylesheet" in (a.get("rel") or "") and a.get("href"):
            self.css_links.append(a["href"])
        if tag in ("h1", "h2", "h3", "h4"):
            self.cur_h = [tag, ""]
        if tag == "a":
            self.cur_a = [a.get("href"), "", cls, self.header_depth > 0]
        if tag == "button":
            self.cur_btn = ""
        if tag == "img":
            self.out["images"].append({"src": a.get("src"), "alt": a.get("alt")})
            if not self.logo and ("logo" in (cls + (a.get("src") or "") + (a.get("alt") or "")).lower() or self.header_depth):
                self.logo = {"tag": "img", "src": a.get("src"), "alt": a.get("alt")}
        if tag == "svg" and not self.logo and ("logo" in cls.lower() or self.header_depth):
            self.logo = {"tag": "svg", "src": None, "alt": a.get("aria-label")}
        if tag in ("input", "textarea", "select"):
            self.out["fields"].append({"name": a.get("name") or a.get("id"), "type": a.get("type") or tag, "label": a.get("placeholder"), "required": "required" in a})
        if a.get("style"):
            self.inline_css.append("x{" + a["style"] + "}")

    def handle_endtag(self, tag):
        if tag in ("header", "nav"):
            self.header_depth = max(0, self.header_depth - 1)
        if tag == "title":
            self.in_title = False
        if tag == "style":
            self.in_style = False
        if tag in ("h1", "h2", "h3", "h4") and self.cur_h:
            self.out["outline"].append({"tag": self.cur_h[0], "text": re.sub(r"\s+", " ", self.cur_h[1]).strip()})
            self.cur_h = None
        if tag == "a" and self.cur_a:
            href, t, cls, inhead = self.cur_a
            t = re.sub(r"\s+", " ", t).strip()
            if inhead and t:
                self.out["nav"].append({"text": t, "href": href})
            if t and (re.search(r"btn|button|cta", cls, re.I) or re.search(r"wa\.me|whatsapp", href or "", re.I)):
                self.out["ctas"].append({"text": t, "href": href})
            self.out["links"].append(href)
            self.cur_a = None
        if tag == "button" and self.cur_btn is not None:
            t = re.sub(r"\s+", " ", self.cur_btn).strip()
            if t:
                self.out["ctas"].append({"text": t, "href": None})
            self.cur_btn = None

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_style:
            self.inline_css.append(data)
            return
        if self.cur_h:
            self.cur_h[1] += data
        if self.cur_a:
            self.cur_a[1] += data
        if self.cur_btn is not None:
            self.cur_btn += data
        if data.strip():
            self.text_chunks.append(data.strip())


def fetch(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        b = r.read()
        return (b, r.headers.get("content-type", "")) if binary else b.decode(r.headers.get_content_charset() or "utf-8", "replace")


def read_any(base, href):
    if re.match(r"https?://", base):
        return fetch(urllib.parse.urljoin(base, href))
    p = (Path(base).parent / href.split("?")[0]).resolve()
    return p.read_text(encoding="utf-8", errors="replace") if p.is_file() else ""


def css_facts(css):
    fams = Counter()
    sel_fam = []
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        sel, body = m.group(1).strip(), m.group(2)
        f = re.search(r"font-family\s*:\s*([^;]+)", body)
        if f and not sel.startswith("@font-face"):
            fam = f.group(1).split(",")[0].strip().strip("'\"")
            if fam.lower() not in GENERIC and not fam.startswith("var("):
                fams[fam] += 1
                sel_fam.append((sel, fam))
    face = re.findall(r"@font-face\s*\{[^}]*font-family\s*:\s*['\"]?([^;'\"]+)", css)
    gf = [urllib.parse.unquote_plus(x).split(":")[0] for x in re.findall(r"family=([^&'\")]+)", css)]
    cols = Counter(h for h in (to_hex(x) for x in re.findall(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)", css)) if h)
    vars_ = dict(re.findall(r"(--[\w-]+)\s*:\s*([^;}{]+)", css))
    return fams, sel_fam, face, gf, cols, vars_


def scan_static(target):
    html = fetch(target) if re.match(r"https?://", target) else Path(target).read_text(encoding="utf-8", errors="replace")
    st = Static()
    st.feed(html)
    css = "\n".join(st.inline_css)
    for href in st.css_links:
        if "fonts.googleapis" in href:
            css += "\n/* " + href + " */\n" + "@import url(" + href + ");"
            continue
        try:
            css += "\n" + read_any(target, href)
        except Exception:
            pass
    fams, sel_fam, face, gf, cols, vars_ = css_facts(css)
    head = next((f for s, f in sel_fam if re.search(r"\bh[1-3]\b|title|heading|display", s)), None)
    body = next((f for s, f in sel_fam if re.search(r"(^|[\s,])(body|html|p)\b", s)), None)
    gfams = list(dict.fromkeys(gf + face))
    fam_all = [f for f, _ in fams.most_common()]
    head = head or (gfams[0] if gfams else (fam_all[0] if fam_all else None))
    body = body or (gfams[1] if len(gfams) > 1 else head)
    bgw, txw, acw = {}, {}, {}
    for sel_body in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        sel, b = sel_body.group(1), sel_body.group(2)
        for prop, val in re.findall(r"(background(?:-color)?|color)\s*:\s*([^;]+)", b):
            h = to_hex(re.findall(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)", val)[0]) if re.findall(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)", val) else None
            if not h:
                continue
            w = 5 if re.search(r"\b(body|html|main|section)\b", sel) else 1
            if prop.startswith("background"):
                (acw if re.search(r"btn|button|cta", sel, re.I) else bgw)[h] = bgw.get(h, 0) + w * 4
            else:
                txw[h] = txw.get(h, 0) + w
    for k, v in vars_.items():
        h = to_hex(v.strip())
        if h and re.search(r"primary|brand|accent|main", k):
            acw[h] = acw.get(h, 0) + 10
    if st.meta.get("theme-color") and to_hex(st.meta["theme-color"]):
        acw[to_hex(st.meta["theme-color"])] = acw.get(to_hex(st.meta["theme-color"]), 0) + 10
    colors = roles(bgw or {"#FFFFFF": 1}, txw or {"#111111": 1}, acw)
    colors["vars"] = {k: v.strip() for k, v in vars_.items() if to_hex(v.strip())}
    o = st.out
    return {"url": target, "title": st.title.strip(), "description": st.meta.get("description") or st.meta.get("og:description"),
            "lang": st.lang, "dir": None, "theme_color": st.meta.get("theme-color"),
            "fonts": {"heading": head, "body": body, "button": None, "nav": None, "sizes": {}, "sources": [x for x in st.css_links if "font" in x],
                      "loaded": gfams, "all_css_families": fam_all[:12]},
            "colors": colors, "logo": st.logo, "outline": o["outline"], "nav": o["nav"], "ctas": o["ctas"][:40], "links": o["links"],
            "sections": [], "forms": [{"action": None, "fields": o["fields"]}] if o["fields"] else [], "images": o["images"][:60],
            "text_sample": " ".join(st.text_chunks)[:6000], "mode": "static (HTML + CSS parse; guess, not computed)"}, None


# ---------------- outputs ----------------
def contacts(d):
    links = [l for l in d.get("links") or [] if l]
    return {"email": sorted({l[7:].split("?")[0] for l in links if l.startswith("mailto:")}),
            "phone": sorted({l[4:] for l in links if l.startswith("tel:")}),
            "whatsapp": sorted({l for l in links if re.search(r"wa\.me|api\.whatsapp|whatsapp\.com/send", l)})}


def content_md(d):
    c = d["contacts"]
    L = [f"# Konten situs lama: {d.get('title') or d.get('url')}", "", f"- URL: {d.get('url')}", f"- Deskripsi meta: {d.get('description') or '-'}",
         f"- Bahasa: {d.get('lang') or '-'}", f"- Mode baca: {d['mode']}", "", "## Navigasi"]
    L += [f"- {n['text']} -> {n['href']}" for n in d.get("nav", [])[:20]] or ["- (tidak terbaca)"]
    L += ["", "## Kerangka judul"] + [f"{'  ' * (int(h['tag'][1]) - 1)}- {h['tag']}: {h['text']}" for h in d.get("outline", [])]
    L += ["", "## Tombol / CTA"] + [f"- {x['text']} -> {x['href']}" for x in d.get("ctas", [])[:20]]
    L += ["", "## Kontak", f"- Email: {', '.join(c['email']) or '-'}", f"- Telepon: {', '.join(c['phone']) or '-'}", f"- WhatsApp: {', '.join(c['whatsapp']) or '-'}"]
    for f in d.get("forms") or []:
        L += ["", "## Formulir"] + [f"- {x.get('label') or x.get('name')} ({x.get('type')}{', wajib' if x.get('required') else ''})" for x in f["fields"]]
    if d.get("sections"):
        L += ["", "## Teks per bagian"]
        for s in d["sections"]:
            L += [f"### {s['heading']}", s["text"][:1200], ""]
    elif d.get("text_sample"):
        L += ["", "## Contoh teks", d["text_sample"][:3000]]
    L += ["", "Pakai teks ini sebagai sumber. Jangan menambah klaim, angka, klien atau testimoni yang tidak ada di sini."]
    return "\n".join(L) + "\n"


def brand_md(d):
    f, c, lg = d["fonts"], d["colors"], d.get("logo") or {}
    sz = f.get("sizes") or {}
    ratio = round(sz["h1"]["px"] / sz["p"]["px"], 2) if sz.get("h1") and sz.get("p") else None
    L = [f"# Brand situs lama: {d.get('title') or d.get('url')}", "", f"Mode baca: {d['mode']}", "", "## Warna (peran ditebak dari pemakaian)",
         f"- background {c['background']}", f"- text {c['text']}", f"- primary {c.get('primary') or '-'}", f"- accent {c.get('accent') or '-'}",
         f"- pita gelap {c.get('dark_band') or '-'}", f"- semua (urut pemakaian): {' '.join(c.get('all', []))}"]
    if c.get("vars"):
        L.append("- variabel CSS: " + ", ".join(f"{k}={v}" for k, v in list(c["vars"].items())[:12]))
    L += ["", "## Font", f"- judul: {f.get('heading') or '-'}", f"- body: {f.get('body') or '-'}", f"- tombol: {f.get('button') or '-'}",
          f"- dimuat: {', '.join(f.get('loaded') or []) or '-'}", f"- sumber: {', '.join(f.get('sources') or []) or '-'}"]
    if sz:
        L.append("- ukuran: " + ", ".join(f"{k} {v['px']}px/{v['weight']}" for k, v in sz.items()) + (f" (rasio h1/body {ratio})" if ratio else ""))
    L += ["", "## Logo", f"- {lg.get('tag') or 'tidak ditemukan'} {lg.get('src') or ''} alt={lg.get('alt')!r}",
          f"- berkas: {d.get('logo_file') or '-'}", f"- tebakan kelas wordmark: {lg.get('class_guess') or 'tidak diketahui (logo gambar: lihat sendiri)'}", "",
          "Langkah berikut: `search.py ... --design-system --brand site.json` (palet ikut brand) lalu",
          "`fontpick.py ... --site site.json --competitor ...` (font dipilih dari situs lama + kompetitor + industri)."]
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description="v15 revamp: extract content, colours, logo and fonts from an existing site")
    ap.add_argument("target", help="URL, HTML file, or folder with index.html")
    ap.add_argument("--out", default="revamp", help="folder (or .json path with --fonts-only)")
    ap.add_argument("--static", action="store_true", help="no browser: parse HTML + CSS only")
    ap.add_argument("--fonts-only", action="store_true", help="competitor mode: fonts + colours + logo class only, one JSON")
    ap.add_argument("--no-shots", action="store_true")
    a = ap.parse_args(argv)
    t = a.target
    if Path(t).is_dir():
        t = str(Path(t) / "index.html")
    out = Path(a.out)
    outdir = out.parent if a.fonts_only and out.suffix == ".json" else out
    d, logo = None, None
    errs = []
    if not a.static:
        try:
            d, logo = scan_browser(t, None if a.fonts_only else outdir, shots=not (a.no_shots or a.fonts_only))
        except Exception as e:
            errs.append(f"browser: {type(e).__name__}: {str(e)[:160]}")
    if d is None:
        try:
            d, logo = scan_static(t)
        except Exception as e:
            errs.append(f"static: {type(e).__name__}: {str(e)[:160]}")
    if d is None:
        print("SITESCAN: halaman tidak bisa dibaca -> " + " | ".join(errs))
        print("Jangan mengarang isi/warna/font. Minta pengguna menyimpan halaman (Ctrl+S, 'Webpage, Complete') atau screenshot,"
              " lalu jalankan sitescan.py pada berkas itu; tandai data sebagai user-provided.")
        return 2
    if errs:
        d["notes"] = errs
    ft = fonts_table()
    lg = d.get("logo") or {}
    if lg:
        lg["class_guess"] = logo_class_guess(lg.get("font"), ft) if lg.get("text") else None
        d["logo"] = lg
    svg_txt = (lg.get("svg") or "") + (logo[0].decode("utf-8", "ignore") if logo and "svg" in logo[1] else "")
    mf = re.search(r'font-family\s*[=:]\s*["\']?([^"\';,]+)', svg_txt)
    if lg and mf and not lg.get("class_guess"):
        lg["font"], lg["class_guess"] = mf.group(1).strip(), logo_class_guess(mf.group(1), ft)
    for k in ("heading", "body"):
        fam = (d["fonts"].get(k) or "").split(",")[0].strip().strip("'\"")
        d["fonts"][k + "_class"] = (ft.get(fam) or {}).get("class") if fam else None
        d["fonts"][k + "_in_csv"] = fam in ft
    d["contacts"] = contacts(d)
    if a.fonts_only:
        small = {k: d.get(k) for k in ("url", "title", "mode", "fonts", "colors", "logo")}
        small["logo"] = {k: v for k, v in (d.get("logo") or {}).items() if k != "svg"} if d.get("logo") else None
        p = out if out.suffix == ".json" else out / "competitor.json"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(small, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"SITESCAN fonts-only: {p} | judul {small['fonts'].get('heading')} ({small['fonts'].get('heading_class')}) | body {small['fonts'].get('body')} | primary {small['colors'].get('primary')} | {small['mode']}")
        return 0
    outdir.mkdir(parents=True, exist_ok=True)
    if logo:
        ext = ".svg" if "svg" in logo[1] else ".png" if "png" in logo[1] else ".jpg" if "jp" in logo[1] else ".webp" if "webp" in logo[1] else ".bin"
        (outdir / ("logo" + ext)).write_bytes(logo[0])
        d["logo_file"] = "logo" + ext
    elif lg.get("svg"):
        (outdir / "logo.svg").write_text(lg["svg"], encoding="utf-8")
        d["logo_file"] = "logo.svg"
    elif lg.get("src") and not re.match(r"https?://|data:", lg["src"] or ""):
        src = (Path(t).parent / lg["src"]).resolve()
        if src.is_file():
            shutil.copy(src, outdir / ("logo" + src.suffix))
            d["logo_file"] = "logo" + src.suffix
    (outdir / "site.json").write_text(json.dumps(d, indent=2, ensure_ascii=False), encoding="utf-8")
    (outdir / "CONTENT.md").write_text(content_md(d), encoding="utf-8")
    (outdir / "BRAND.md").write_text(brand_md(d), encoding="utf-8")
    c = d["colors"]
    print(f"SITESCAN ok ({d['mode']}): {outdir}/site.json, CONTENT.md, BRAND.md{', ' + d['logo_file'] if d.get('logo_file') else ''}")
    print(f"  font judul {d['fonts'].get('heading')} ({d['fonts'].get('heading_class')}) | body {d['fonts'].get('body')} | "
          f"warna bg {c['background']} text {c['text']} primary {c.get('primary')} accent {c.get('accent')} | "
          f"{len(d.get('outline', []))} judul, {len(d.get('ctas', []))} CTA, kontak {sum(len(v) for v in d['contacts'].values())}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
