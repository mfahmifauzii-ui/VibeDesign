#!/usr/bin/env python3
"""dk-audit screenshot check (v13). Needs Playwright + a Chromium/Chrome.

Opens each HTML page at 1280px and 390px, saves full-page screenshots, and measures in the real
rendered page:
  OVF  horizontal overflow (page wider than the viewport; names the element that sticks out)
  CLIP text cut off (overflow hidden/clip or ellipsis while the text is longer than its box)
  REP  repeated composition: two consecutive sections with the same layout (HF2), and a hero
       followed by 3+ equal boxes in one row (HF1)
  CON  text contrast < 4.5:1 (3:1 large) from computed colours (HF6)
  TAP  touch target < 44x44px at the mobile width (HF6)
  DEAD with --click: a button / tab / a[href="#"] whose click changes nothing (HF5)
  LONG with --stress (v15): after lengthening headings/buttons/labels/links (+ long word, long email,
       Rp 1.250.000.000.000) the page overflows or text gets clipped where it did not before
  RTL  with --stress (v15): with dir="rtl" the page overflows, or elements stick out past the left edge;
       advice: count of text blocks still aligned with physical text-align:left

  python3 SKILLS/dk-audit/scripts/shotcheck.py build/ --out audit-shots/
  python3 SKILLS/dk-audit/scripts/shotcheck.py build/index.html --click --json

Install once: pip install playwright && python3 -m playwright install chromium
(or point DK_CHROME at an installed Chrome/Chromium). Exit 0 = clean, 1 = findings,
2 = Playwright or browser missing: then every check here is UNVERIFIED, never PASS.
The screenshots are saved for a person or model to look at; the script itself does not judge
beauty, only the measurable checks above.
"""
import argparse, json, os, shutil, sys
from pathlib import Path

VIEWPORTS = [("desktop", 1280, 800), ("mobile", 390, 844)]

MEASURE_JS = r"""
() => {
  const vw = document.documentElement.clientWidth, out = {vw, sw: document.scrollingElement.scrollWidth,
    overflow: [], clipped: [], contrast: [], targets: [], sections: [], unverified: 0};
  const sel = (el) => { const p = []; for (let e = el; e && e !== document.body && p.length < 3; e = e.parentElement) {
      let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (e.classList.length) s += '.' + [...e.classList].slice(0, 2).join('.');
      p.unshift(s); } return p.join(' > '); };
  const visible = (el, s, r) => s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity !== 0 && r.width > 0 && r.height > 0;
  const ownText = (el) => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
  const clippedAnc = (el) => { for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(a).overflowX)) return true; } return false; };
  const rgba = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const L = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const blend = (top, bot) => { const a = top[3]; return [0, 1, 2].map(i => top[i] * a + bot[i] * (1 - a)).concat([1]); };
  const bgOf = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = rgba(s.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } }
      let bg = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg); return bg; };
  const all = [...document.body.querySelectorAll('*')];
  for (const el of all) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(el.tagName)) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!visible(el, s, r)) continue;
    if (r.width <= 1 && r.height <= 1) continue;  // v12: visually-hidden (.sr-only) text for screen readers is intended, not clipped
    // overflow: report the outermost element that sticks out
    if (r.right > vw + 1 && !clippedAnc(el) && s.position !== 'fixed') {
      const pr = el.parentElement && el.parentElement.getBoundingClientRect();
      if (!pr || pr.right <= vw + 1 || el.parentElement === document.body) out.overflow.push({sel: sel(el), right: Math.round(r.right), width: Math.round(r.width)});
    }
    const t = ownText(el);
    if (t) {
      const clipX = el.scrollWidth > el.clientWidth + 1 && /(hidden|clip)/.test(s.overflowX);
      const clipY = el.scrollHeight > el.clientHeight + 1 && /(hidden|clip)/.test(s.overflowY);
      const clamp = s.webkitLineClamp && s.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 1;
      if (clipX || clipY || clamp) out.clipped.push({sel: sel(el), text: t.slice(0, 50), how: s.textOverflow === 'ellipsis' ? 'ellipsis' : clamp ? 'line-clamp' : 'overflow hidden',
        box: Math.round(el.clientWidth) + 'x' + Math.round(el.clientHeight), need: el.scrollWidth + 'x' + el.scrollHeight});
      let fg = rgba(s.color); const bg = bgOf(el);
      // v13: outlined text (transparent fill + -webkit-text-stroke) is read by its stroke colour
      if (fg && fg[3] === 0 && parseFloat(s.webkitTextStrokeWidth) > 0) fg = rgba(s.webkitTextStrokeColor);
      if (!bg) { out.unverified++; }
      else if (fg) {
        const f = fg[3] < 1 ? blend(fg, bg) : fg, fs = parseFloat(s.fontSize), w = parseInt(s.fontWeight) || 400;
        const need = (fs >= 24 || (fs >= 18.66 && w >= 700)) ? 3 : 4.5, cr = ratio(f, bg);
        if (cr < need) out.contrast.push({sel: sel(el), text: t.slice(0, 40), ratio: +cr.toFixed(2), need,
          fg: 'rgb(' + f.slice(0, 3).map(Math.round) + ')', bg: 'rgb(' + bg.slice(0, 3).map(Math.round) + ')'});
      }
    }
  }
  // touch targets (only meaningful on the mobile viewport; caller decides)
  for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [onclick]')) {
    const s = getComputedStyle(el); let r = el.getBoundingClientRect();
    if (!visible(el, s, r)) continue;
    if (r.bottom <= 0 || r.right <= 0 || r.left >= vw) continue;  // v15: off-screen skip links / sr-only are not touch targets
    if (el.tagName === 'A' && el.parentElement && ['P', 'LI', 'TD', 'SPAN', 'SMALL'].includes(el.parentElement.tagName)
        && el.parentElement.textContent.trim().length > el.textContent.trim().length + 3) continue;  // inline link in a sentence (WCAG 2.5.8 exception)
    const lab = el.closest('label'); if (lab) r = lab.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) out.targets.push({sel: sel(el), text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), size: Math.round(r.width) + 'x' + Math.round(r.height)});
  }
  // section layout signatures
  // a card "has an icon" when a small svg/img/icon/emoji sits in it (< 35% of the card height); product photos do not count
  const EMO = /^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\uFE0F\u200D\s]+$/u;
  const isIconCard = (k) => { const kr = k.getBoundingClientRect();
    const m = k.querySelector('svg, img, i, [class*=icon]');
    if (m) { const r = m.getBoundingClientRect(); return r.height > 0 && r.height < 0.35 * kr.height; }
    return [...k.querySelectorAll('*')].some(e => EMO.test(ownText(e)) && ownText(e).length > 0); };
  const secs = [...document.querySelectorAll('section, header, footer, article, [class~=section], [class~=hero]')]
    .filter(s => !s.parentElement.closest('section, article, [class~=section]') && s.getBoundingClientRect().height > 40
      && !(s.tagName === 'HEADER' && !s.querySelector('h1')));
  for (const sec of secs) {
    let best = null;
    for (const c of [sec, ...sec.querySelectorAll('*')]) {
      const kids = [...c.children].filter(k => { const r = k.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
      if (kids.length < 2) continue;
      const rs = kids.map(k => k.getBoundingClientRect());
      const top = rs[0].top, w = rs[0].width;
      const row = rs.filter(r => Math.abs(r.top - top) < 4 && Math.abs(r.width - w) < 4).length;
      if (row >= 2 && (!best || row > best.cols)) best = {cols: row, items: kids.length, aspect: +(rs[0].height / rs[0].width).toFixed(2),
        media: kids.every(isIconCard), tags: kids.map(k => k.tagName).join(',')};
    }
    const h = sec.querySelector('h1, h2, h3'); const r = sec.getBoundingClientRect();
    out.sections.push({sel: sel(sec), top: Math.round(r.top + window.scrollY), hero: !!sec.querySelector('h1'),
      center: h ? getComputedStyle(h).textAlign === 'center' : false, grid: best});
  }
  return out;
}
"""

STATE_JS = """() => document.body.innerHTML.length + ':' + [...document.querySelectorAll('input, select, textarea')].map(e => e.value + e.checked).join('|')
  + ':' + location.href.replace(/#$/, '') + ':' + document.body.innerHTML.split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0)"""


def launch(p):
    try:
        return p.chromium.launch(), "playwright chromium"
    except Exception as e:  # bundled browser missing: try an installed one
        first = str(e).splitlines()[0]
    for exe in [os.environ.get("DK_CHROME")] + [shutil.which(n) for n in ("google-chrome", "chromium", "chromium-browser", "chrome", "msedge")]:
        if exe and Path(exe).exists():
            return p.chromium.launch(executable_path=exe), exe
    raise RuntimeError(first + " | no Chrome/Chromium found (set DK_CHROME)")


def similar(a, b):
    ga, gb = a["grid"], b["grid"]
    return bool(ga and gb and ga["cols"] >= 2 and ga["cols"] == gb["cols"] and abs(ga["items"] - gb["items"]) <= 1
                and abs(ga["aspect"] - gb["aspect"]) <= 0.2 and ga["media"] == gb["media"])


def check_page(browser, page_path, out_dir, click):
    res = {"page": str(page_path), "findings": [], "shots": [], "unverified": 0}
    url = page_path.resolve().as_uri()
    add = lambda code, vp, msg: res["findings"].append({"code": code, "viewport": vp, "msg": msg})
    for name, w, h in VIEWPORTS:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=(name == "mobile"))
        pg = ctx.new_page()
        pg.goto(url, wait_until="load")
        pg.wait_for_timeout(150)
        shot = out_dir / f"{page_path.resolve().parent.name}-{page_path.stem}-{w}.png"
        pg.screenshot(path=str(shot), full_page=True)
        res["shots"].append(str(shot))
        m = pg.evaluate(MEASURE_JS)
        vp = f"{w}px"
        if m["sw"] > m["vw"] + 1:
            culprits = "; ".join(f"{o['sel']} (kanan {o['right']}px, lebar {o['width']}px)" for o in m["overflow"][:4]) or "elemen tidak teridentifikasi"
            add("OVF", vp, f"halaman {m['sw']}px > viewport {m['vw']}px: {culprits}")
        for c in m["clipped"][:8]:
            add("CLIP", vp, f"{c['sel']} \"{c['text']}\" terpotong ({c['how']}, kotak {c['box']}, butuh {c['need']})")
        for c in m["contrast"][:8]:
            add("CON", vp, f"{c['sel']} \"{c['text']}\" kontras {c['ratio']}:1 < {c['need']}:1 ({c['fg']} di {c['bg']})")
        if len(m["contrast"]) > 8:
            add("CON", vp, f"... {len(m['contrast']) - 8} elemen lain")
        res["unverified"] = max(res["unverified"], m["unverified"])
        if name == "mobile":
            for t in m["targets"][:10]:
                add("TAP", vp, f"{t['sel']} \"{t['text']}\" {t['size']}px < 44x44")
            if len(m["targets"]) > 10:
                add("TAP", vp, f"... {len(m['targets']) - 10} target lain")
        secs = sorted(m["sections"], key=lambda s: s["top"])
        if name == "desktop":
            for a, b in zip(secs, secs[1:]):
                if a["hero"] and b["grid"] and b["grid"]["cols"] >= 3 and b["grid"]["items"] == b["grid"]["cols"] and b["grid"]["media"]:
                    add("REP", vp, f"HF1: hero{' rata tengah' if a['center'] else ''} {a['sel']} lalu {b['grid']['cols']} kotak sama lebar dengan ikon/media di {b['sel']}")
                if similar(a, b):
                    add("REP", vp, f"HF2: {a['sel']} dan {b['sel']} berkomposisi sama ({a['grid']['cols']} kolom x {a['grid']['items']} item, rasio {a['grid']['aspect']})")
        if click and name == "desktop":
            dead = []
            n = pg.evaluate("""() => { const els = [...document.querySelectorAll('button, [role=tab], [role=button], a[href="#"], a:not([href])')];
                els.forEach((e, i) => e.setAttribute('data-dk-i', i)); return els.length; }""")
            for i in range(min(n, 40)):
                loc = pg.locator(f"[data-dk-i='{i}']")
                # v12: close dialogs a previous click opened (else a second "open dialog" button looks dead);
                # controls inside a now-closed dialog become invisible and are skipped below
                pg.evaluate("() => document.querySelectorAll('dialog[open]').forEach(d => d.close())")
                if loc.count() == 0 or not loc.first.is_visible():
                    continue
                if loc.first.evaluate("e => ['true'].includes(e.getAttribute('aria-selected')) || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || e.hasAttribute('aria-current')"):
                    continue  # already the active tab/filter/radio: clicking it again is allowed to do nothing
                if loc.first.evaluate("e => e.disabled === true || e.getAttribute('aria-disabled') === 'true'"):
                    continue  # v12: a disabled control (e.g. 'Booking' before a slot is picked) is not dead UI
                label = (loc.first.inner_text() or loc.first.get_attribute("aria-label") or "").strip()[:30]
                before = pg.evaluate(STATE_JS)
                popups = []
                pg.once("dialog", lambda d: (popups.append(1), d.dismiss()))
                loc.first.evaluate("e => e.click()")
                pg.wait_for_timeout(120)
                if pg.url.split("#")[0] != url.split("#")[0]:
                    pg.goto(url, wait_until="load")
                    pg.evaluate("""() => [...document.querySelectorAll('button, [role=tab], [role=button], a[href="#"], a:not([href])')].forEach((e, i) => e.setAttribute('data-dk-i', i))""")
                    continue
                if pg.evaluate(STATE_JS) == before and not popups:
                    dead.append(label or f"#{i}")
            if dead:
                add("DEAD", vp, f"{len(dead)} kontrol tidak mengubah apa pun saat diklik: " + ", ".join(f'"{d}"' for d in dead[:10]))
        ctx.close()
    return res


LONG_JS = r"""
() => {
  const W = 'Pertanggungjawabannya', EMAIL = 'permintaan.penawaran.proyek@perusahaan-konsultan-teknologi.co.id';
  let n = 0;
  for (const el of document.querySelectorAll('h1,h2,h3,h4,button,a,label,th,td,li,dt,dd,.btn,[class*=title],[class*=name],[class*=price],[class*=badge],[class*=tag],[class*=chip]')) {
    const tn = [...el.childNodes].find(x => x.nodeType === 3 && x.textContent.trim().length > 1);
    if (!tn || tn.__dk) continue; tn.__dk = 1;
    const t = tn.textContent;
    if (el.matches('a[href^="mailto:"]') && t.includes('@')) tn.textContent = EMAIL;
    else if (/\d{2,}/.test(t)) tn.textContent = t.replace(/[\d][\d.,]*/, '1.250.000.000.000');
    else if (el.matches('h1,h2,h3,h4')) tn.textContent = t + ' Pengembangan Sistem Manajemen Keuangan Terintegrasi ' + W;
    else tn.textContent = t + ' ' + W;
    n++;
  }
  return n;
}
"""

RTL_JS = r"""
() => { document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar';
  // intentionally hidden off-screen elements (skip links, sr-only) are not layout bugs
  for (const el of document.body.querySelectorAll('*')) { const st = getComputedStyle(el), b = el.getBoundingClientRect();
    if (/(absolute|fixed)/.test(st.position) && (b.right < -100 || b.left > innerWidth + 100 || (b.width <= 1 && b.height <= 1))) el.style.display = 'none'; }
  return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
    const vw = document.documentElement.clientWidth, off = [], left = [];
    const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else if (el.classList.length) s += '.' + [...el.classList].slice(0, 2).join('.'); return s; };
    for (const el of document.body.querySelectorAll('*')) { const st = getComputedStyle(el), b = el.getBoundingClientRect();
      if (st.display === 'none' || st.visibility === 'hidden' || b.width < 2 || b.height < 2 || st.position === 'fixed') continue;
      if (b.left < -2 && (!el.parentElement || el.parentElement.getBoundingClientRect().left >= -2)) off.push(sel(el) + ' (kiri ' + Math.round(b.left) + 'px)');
      if (/^(P|H1|H2|H3|H4|LI|LABEL|TD|TH)$/.test(el.tagName) && st.textAlign === 'left') left.push(sel(el)); }
    r({vw, sw: document.scrollingElement.scrollWidth, off: off.slice(0, 6), offn: off.length, left: left.length, leftEx: left.slice(0, 4)}); }))); }
"""


def stress_page(browser, page_path, out_dir):
    """v15: long-text and RTL stress at 1280 and 390. Findings only for problems the page did not already have."""
    url = page_path.resolve().as_uri()
    out = []
    add = lambda code, vp, msg: out.append({"code": code, "viewport": vp, "msg": msg})
    for name, w, h in VIEWPORTS:
        vp = f"{w}px"
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
        pg = ctx.new_page()
        pg.goto(url, wait_until="load"); pg.wait_for_timeout(150)
        base = pg.evaluate(MEASURE_JS)
        base_clip = {c["sel"] for c in base["clipped"]}
        n = pg.evaluate(LONG_JS); pg.wait_for_timeout(120)
        m = pg.evaluate(MEASURE_JS)
        pg.screenshot(path=str(out_dir / f"{page_path.resolve().parent.name}-{page_path.stem}-{w}-long.png"), full_page=True)
        if m["sw"] > m["vw"] + 1 and not base["sw"] > base["vw"] + 1:
            add("LONG", vp, f"teks panjang ({n} elemen diperpanjang) membuat halaman {m['sw']}px > {m['vw']}px: " + "; ".join(o["sel"] for o in m["overflow"][:4]))
        new_clip = [c for c in m["clipped"] if c["sel"] not in base_clip]
        for c in new_clip[:6]:
            add("LONG", vp, f"{c['sel']} terpotong setelah teks diperpanjang ({c['how']}, kotak {c['box']}, butuh {c['need']}); pakai wrap/min-width:0/overflow-wrap:anywhere atau title")
        pg.goto(url, wait_until="load"); pg.wait_for_timeout(150)
        r = pg.evaluate(RTL_JS)
        pg.screenshot(path=str(out_dir / f"{page_path.resolve().parent.name}-{page_path.stem}-{w}-rtl.png"), full_page=True)
        if r["sw"] > r["vw"] + 1 or r["offn"]:
            add("RTL", vp, f"dengan dir=rtl: lebar {r['sw']}px (viewport {r['vw']}px), {r['offn']} elemen keluar tepi kiri: " + "; ".join(r["off"]))
        if r["left"]:
            add("RTL-ADVICE", vp, f"{r['left']} blok teks masih text-align:left (fisik) di RTL, mis. {', '.join(r['leftEx'])}: pakai text-align:start dan margin-inline/padding-inline")
        ctx.close()
    return out


CODE_HF = {"OVF": "audit checklist 1 (1280/390)", "CLIP": "audit checklist 1", "REP": "HF1/HF2", "CON": "HF6", "TAP": "HF6", "DEAD": "HF5",
           "LONG": "v15 teks panjang", "RTL": "v15 RTL"}


def to_md(results, browser_name, click):
    L = ["# dk-audit shotcheck", "", f"Browser: {browser_name}. Viewport: 1280x800 dan 390x844. Klik kontrol: {'ya' if click else 'tidak (pakai --click)'}.", ""]
    for r in results:
        L.append(f"## {r['page']}")
        L.append("")
        L.append("Screenshot: " + ", ".join(f"`{s}`" for s in r["shots"]))
        if r["unverified"]:
            L.append(f"Kontras UNVERIFIED untuk {r['unverified']} elemen teks di atas gambar/gradasi (cek manual).")
        codes = {f["code"] for f in r["findings"]}
        L.append("")
        stress = any(f["code"] in ("LONG", "RTL", "RTL-ADVICE") for f in r["findings"]) or r.get("stress")
        for code in ("OVF", "CLIP", "REP", "CON", "TAP") + (("DEAD",) if click else ()) + (("LONG", "RTL") if stress else ()):
            L.append(f"- **{code} TRUE** ({CODE_HF[code]})" if code in codes else f"- {code} FALSE ({CODE_HF[code]})")
        if r["findings"]:
            L.append("")
            for f in r["findings"]:
                L.append(f"- `{f['viewport']}` {f['code']}: {f['msg']}")
        L.append("")
    bad = [r["page"] for r in results if any(f["code"] != "RTL-ADVICE" for f in r["findings"])]
    L.append("## Verdict")
    L.append("")
    L.append(f"GAGAL di {len(bad)} halaman." if bad else "Lolos cek terukur di 1280 dan 390. Tetap lihat screenshot-nya: script tidak menilai estetika.")
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description="dk-audit screenshot + rendered-page checks at 1280px and 390px")
    ap.add_argument("target", help="HTML file or folder of pages")
    ap.add_argument("--out", default="audit-shots", help="folder for screenshots + report.md (default audit-shots/)")
    ap.add_argument("--click", action="store_true", help="also click every button/tab and flag controls that change nothing")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--stress", action="store_true", help="v15: also run long-text + RTL stress (codes LONG, RTL; RTL-ADVICE is advice)")
    a = ap.parse_args(argv)
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("UNVERIFIED: Playwright tidak terpasang. pip install playwright && python3 -m playwright install chromium", file=sys.stderr)
        return 2
    t = Path(a.target)
    pages = [t] if t.is_file() else sorted(p for p in t.rglob("*.htm*") if "node_modules" not in p.parts)
    if not pages:
        print("no HTML pages found", file=sys.stderr)
        return 2
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        try:
            browser, name = launch(p)
        except Exception as e:
            print(f"UNVERIFIED: browser tidak bisa dijalankan: {e}", file=sys.stderr)
            return 2
        results = [check_page(browser, pg, out, a.click) for pg in pages]
        if a.stress:
            for r, pg in zip(results, pages):
                r["findings"] += stress_page(browser, pg, out)
        browser.close()
    if a.json:
        print(json.dumps({"browser": name, "results": results, "codes": sorted({f["code"] for r in results for f in r["findings"]})}, ensure_ascii=False, indent=1))
    else:
        md = to_md(results, name, a.click)
        (out / "report.md").write_text(md, encoding="utf-8")
        print(md)
    return 1 if any(f["code"] != "RTL-ADVICE" for r in results for f in r["findings"]) else 0


if __name__ == "__main__":
    sys.exit(main())
