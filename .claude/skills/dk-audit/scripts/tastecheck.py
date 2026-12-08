#!/usr/bin/env python3
"""dk-audit taste check (v14). Needs Playwright + Chromium/Chrome; Pillow optional (blank-band check).

Measures signals that make a page look flat, then saves screenshots for the visual critique round
(dk-audit "Putaran Kritik Visual"). These are ADVICE (T-codes), not Hard-Fails: a model or person
still looks at the screenshots and scores the taste rubric.

  T1 RATIO  largest text in the first screen / body text size is low
            (web 1280 < 3.5, 390 < 2.2; app screens < 1.9) -> no dominant element
  T2 STEPS  more than 6 distinct heading sizes (mushy scale) or display size < 40px at 1280
  T3 BLANK  a near-uniform band taller than 45% of the viewport (dead area)   [needs Pillow]
  T4 TEXT   a section taller than 320px with no visual (svg/img/canvas/video/background-image or a short text >= 64px)
  T5 SIG    no element marked data-signature, or it starts below 1.5 screens
  T6 FLAT   fewer than 3 distinct surface colours covering >= 3% of the page
  T7 RHYTHM (v14, web 1280) three sections in a row with the same heading alignment + side-by-side card
            grid, or most section headings centred

  python3 SKILLS/dk-audit/scripts/tastecheck.py build/ --out taste/
  python3 SKILLS/dk-audit/scripts/tastecheck.py app/index.html --app --out taste/   # folder tanpa index.html: memakai *.html di folder itu (mis. landing.html)   # 390 only, clicks every [data-nav]

Exit 0 = no advice, 1 = advice found, 2 = Playwright/browser missing (UNVERIFIED).
"""
import argparse, json, os, shutil, sys
from pathlib import Path

MEASURE = r"""
(app) => {
  const vw = innerWidth, vh = innerHeight, H = document.scrollingElement.scrollHeight;
  const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && r.width > 0 && r.height > 0; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const sizes = {}, hsizes = {}; let maxTop = 0, maxEl = '';
  for (let n; (n = w.nextNode());) {
    const t = n.textContent.trim(); if (!t) continue;
    const e = n.parentElement; if (!e || !vis(e)) continue;
    const fs = Math.round(parseFloat(getComputedStyle(e).fontSize));
    sizes[fs] = (sizes[fs] || 0) + t.length;
    // v15: mono labels and decorative numbers (01, 100+, 3/6) are not heading steps
    const cs = getComputedStyle(e);
    if (!/mono|courier|consol/i.test(cs.fontFamily) && !/^[\d\s+.,%:\/x-]{1,8}$/i.test(t)) hsizes[fs] = (hsizes[fs] || 0) + t.length;
    const r = e.getBoundingClientRect();
    if (r.top + scrollY < vh && r.bottom > 0 && fs > maxTop) { maxTop = fs; maxEl = t.slice(0, 40); }
  }
  let body = 16, best = 0;
  for (const [k, v] of Object.entries(sizes)) if (v > best) { best = v; body = +k; }
  const steps = Object.keys(hsizes).map(Number).filter(s => s >= body * 1.15 && hsizes[s] >= 4).sort((a, b) => a - b);
  const hasVisual = (el) => el.matches('svg,img,canvas,video,picture') || el.querySelector('svg,img,canvas,video,picture') ||
    [el, ...el.querySelectorAll('*')].some(x => { const c = getComputedStyle(x), b = c.backgroundImage;
      const pb = getComputedStyle(x, '::before').backgroundImage, pa = getComputedStyle(x, '::after').backgroundImage;
      if ((pb && pb !== 'none') || (pa && pa !== 'none')) return true;
      return (b && b !== 'none') || (parseFloat(c.fontSize) >= 64 && x.textContent.trim().length > 0 && x.textContent.trim().length < 40); });
  let secs = app ? [...document.querySelectorAll('[data-screen]')] : [...document.querySelectorAll('main > *, body > section, body > header')];
  secs = secs.filter(s => vis(s) && s.getBoundingClientRect().height > 320 && !s.matches('footer, nav, [data-no-visual], #faq, .faq'));
  const textOnly = secs.filter(s => !hasVisual(s)).map(s => (s.tagName.toLowerCase() + (s.id ? '#' + s.id : s.classList[0] ? '.' + s.classList[0] : '')) );
  const sig = document.querySelector('[data-signature]');
  let sigInfo = null;
  if (sig) { const r = sig.getBoundingClientRect(); sigInfo = {top: Math.round(r.top + scrollY), h: Math.round(r.height), what: sig.getAttribute('data-signature') || sig.tagName.toLowerCase()}; }
  const area = {};
  for (const e of document.querySelectorAll('body, body *')) {
    if (!vis(e)) continue; const s = getComputedStyle(e); const c = s.backgroundColor;
    if (!c || c === 'rgba(0, 0, 0, 0)' || c === 'transparent') continue;
    const r = e.getBoundingClientRect(); area[c] = (area[c] || 0) + r.width * r.height;
  }
  const total = vw * H; const surfaces = Object.entries(area).filter(([c, a]) => a / total >= 0.03).length;
  // v14 T7 rhythm: per top-level section -> heading alignment, repeated-card count, background
  const rhythm = [];
  if (!app) {
    let all = [...document.querySelectorAll('main > *, body > section, body > header')].filter(s => vis(s) && !s.matches('nav, footer') && s.getBoundingClientRect().height > 160);
    const bgOf = (e) => { let x = e; while (x && x !== document.documentElement) { const c = getComputedStyle(x).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; x = x.parentElement; } return 'page'; };
    for (const s of all) {
      const h = s.querySelector('h1, h2');
      const align = h ? getComputedStyle(h).textAlign : 'none';
      const hr = h ? h.getBoundingClientRect() : null, sr = s.getBoundingClientRect();
      const centered = !!h && (align === 'center' || (hr && Math.abs((hr.left + hr.width / 2) - (sr.left + sr.width / 2)) < 24 && hr.width < sr.width * 0.8));
      let cards = 0;
      for (const p of s.querySelectorAll('*')) {
        const kids = [...p.children].filter(vis);
        if (kids.length < 3) continue;
        const key = (k) => k.tagName + '.' + [...k.classList].filter(c => !/active|is-|--/.test(c)).sort().join('.');
        const cnt = {}; kids.forEach(k => { cnt[key(k)] = (cnt[key(k)] || 0) + 1; });
        const m = Math.max(...Object.values(cnt));
        const big = kids.filter(k => k.getBoundingClientRect().height > 80);
        // a card grid = at least 2 tall siblings side by side on one row (stacked list rows do not count)
        const tops = {}; big.forEach(k => { const t = Math.round(k.getBoundingClientRect().top / 6); tops[t] = (tops[t] || 0) + 1; });
        const sideBySide = Math.max(0, ...Object.values(tops)) >= 2;
        if (m >= 3 && big.length >= 3 && sideBySide) cards = Math.max(cards, m);
      }
      rhythm.push({id: s.tagName.toLowerCase() + (s.id ? '#' + s.id : s.classList[0] ? '.' + s.classList[0] : ''), centered, cards, bg: bgOf(s)});
    }
  }
  return {vw, vh, H, body, maxTop, maxEl, steps, textOnly, sig: sigInfo, surfaces, rhythm};
}
"""


def blank_band(png, vh):
    try:
        from PIL import Image
    except ImportError:
        return None
    im = Image.open(png).convert("L")
    w, h = im.size
    im = im.resize((48, h))
    px = im.load()
    run = best = 0
    for y in range(h):
        row = [px[x, y] for x in range(48)]
        if max(row) - min(row) < 6:
            run += 1
            best = max(best, run)
        else:
            run = 0
    return round(best / vh, 2)


def launch(p):
    try:
        return p.chromium.launch(), "playwright-chromium"
    except Exception:
        exe = os.environ.get("DK_CHROME") or next((shutil.which(n) for n in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome") if shutil.which(n)), None)
        if not exe:
            raise
        return p.chromium.launch(executable_path=exe), exe


def judge(m, label, app, blank, wide):
    adv = []
    ratio = round(m["maxTop"] / max(m["body"], 1), 2)
    need = 1.9 if app else (3.5 if wide else 2.2)
    if ratio < need:
        adv.append(("T1", f"{label}: teks terbesar di layar pertama {m['maxTop']}px / body {m['body']}px = {ratio} < {need} (\"{m['maxEl']}\")"))
    if len(m["steps"]) > 6:
        adv.append(("T2", f"{label}: {len(m['steps'])} ukuran heading berbeda {m['steps']} (pilih 3-4 anak tangga)"))
    if wide and not app and m["maxTop"] < 40:
        adv.append(("T2", f"{label}: ukuran display terbesar {m['maxTop']}px < 40px"))
    if blank is not None and blank > 0.45:
        adv.append(("T3", f"{label}: pita kosong seragam setinggi {int(blank * 100)}% viewport"))
    for s in m["textOnly"][:6]:
        adv.append(("T4", f"{label}: bagian {s} > 320px tanpa visual (svg/img/latar bergambar)"))
    if not app or label.endswith(":beranda") or ":" not in label:
        if not m["sig"]:
            adv.append(("T5", f"{label}: tidak ada elemen data-signature"))
        elif m["sig"]["top"] > 1.5 * m["vh"]:
            adv.append(("T5", f"{label}: signature '{m['sig']['what']}' baru muncul di y={m['sig']['top']}px (> 1,5 layar)"))
    rh = m.get("rhythm") or []
    if wide and len(rh) >= 4:
        for i in range(len(rh) - 2):
            a_, b_, c_ = rh[i:i + 3]
            if a_["cards"] and b_["cards"] and c_["cards"] and a_["centered"] == b_["centered"] == c_["centered"]:
                adv.append(("T7", f"{label}: tiga bagian berturut-turut berpola sama (judul {'tengah' if a_['centered'] else 'kiri'} + grid kartu): {a_['id']}, {b_['id']}, {c_['id']}. Ubah salah satu jadi daftar bernomor, tabel, zig-zag, atau satu kartu besar"))
                break
        cen = sum(1 for x in rh if x["centered"])
        if cen >= 4 and cen >= 0.6 * len(rh):
            adv.append(("T7", f"{label}: {cen} dari {len(rh)} bagian berjudul rata tengah. Ritme template; pakai judul kiri/asimetris di sebagian besar bagian"))
    if m["surfaces"] < 3:
        adv.append(("T6", f"{label}: hanya {m['surfaces']} warna permukaan >= 3% luas (datar)"))
    return ratio, adv


WAIT = 1500


def check(browser, page, out, app):
    url = page.resolve().as_uri()
    res = {"page": str(page), "shots": [], "metrics": {}, "advice": []}
    vps = [("390", 390, 844)] if app else [("1280", 1280, 800), ("390", 390, 844)]
    for name, w, h in vps:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, reduced_motion="reduce")
        pg = ctx.new_page()
        pg.goto(url, wait_until="load")
        pg.wait_for_timeout(400)
        targets = [None]
        if app:
            targets = pg.evaluate("() => [...new Set([...document.querySelectorAll('[data-nav]')].map(e => e.getAttribute('data-nav')))]") or [None]
        for t in targets:
            if t:
                pg.locator(f"[data-nav='{t}']").first.evaluate("e => e.click()")
                pg.wait_for_timeout(WAIT)  # v13: after nav click wait for simulated loading (A/B: 350ms caught skeletons)
                pg.evaluate("() => scrollTo(0, 0)")
            label = f"{page.stem}@{name}" + (f":{t}" if t else "")
            shot = out / (label.replace("@", "-").replace(":", "-") + ".png")
            pg.screenshot(path=str(shot), full_page=not app)
            m = pg.evaluate(MEASURE, app)
            ratio, adv = judge(m, label, app, blank_band(shot, h), w >= 1000)
            res["shots"].append(str(shot))
            res["metrics"][label] = {"ratio": ratio, "body": m["body"], "max": m["maxTop"], "steps": m["steps"], "surfaces": m["surfaces"], "signature": m["sig"], "text_only": m["textOnly"]}
            res["advice"] += [{"code": c, "msg": s} for c, s in adv]
        ctx.close()
    return res


def main(argv=None):
    ap = argparse.ArgumentParser(description="dk-audit taste signals + screenshots for the critique round")
    ap.add_argument("target")
    ap.add_argument("--out", default="taste-shots")
    ap.add_argument("--app", action="store_true", help="mobile app: 390px only, click every [data-nav] and shoot each screen")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--wait", type=int, default=1500, help="ms to wait after each nav click (default 1500)")
    a = ap.parse_args(argv)
    global WAIT
    WAIT = a.wait
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("UNVERIFIED: Playwright tidak terpasang", file=sys.stderr)
        return 2
    t = Path(a.target)
    skip = ("node_modules", "design-system", "research", "revamp", "shots", "taste", "assets")
    pages = [t] if t.is_file() else sorted(p for p in t.rglob("index.htm*") if not set(skip) & set(p.parts))
    if not pages and t.is_dir():
        pages = sorted(p for p in t.glob("*.htm*"))  # halaman tunggal bernama lain (mis. landing.html)
    if not pages:
        print("no index.html or *.html found", file=sys.stderr)
        return 2
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        try:
            br, _ = launch(p)
        except Exception as e:
            print(f"UNVERIFIED: browser: {e}", file=sys.stderr)
            return 2
        results = [check(br, pg, out, a.app) for pg in pages]
        br.close()
    if a.json:
        print(json.dumps({"results": results, "codes": sorted({x["code"] for r in results for x in r["advice"]})}, ensure_ascii=False, indent=1))
    else:
        L = ["# dk-audit tastecheck (saran, bukan Hard-Fail)", ""]
        for r in results:
            L += [f"## {r['page']}", "", "Screenshot (lihat sendiri untuk rubrik taste): " + ", ".join(f"`{s}`" for s in r["shots"]), ""]
            for k, v in r["metrics"].items():
                L.append(f"- {k}: rasio {v['ratio']} (maks {v['max']}px / body {v['body']}px), heading {v['steps']}, permukaan {v['surfaces']}, signature {v['signature']['what'] if v['signature'] else '-'}")
            L += [""] + [f"- **{x['code']}** {x['msg']}" for x in r["advice"]] + ([""] if r["advice"] else ["Tidak ada saran terukur. Tetap nilai rubrik taste dari screenshot.", ""])
        md = "\n".join(L)
        (out / "taste.md").write_text(md, encoding="utf-8")
        print(md)
    return 1 if any(r["advice"] for r in results) else 0


if __name__ == "__main__":
    sys.exit(main())
