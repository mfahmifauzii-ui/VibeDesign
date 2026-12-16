#!/usr/bin/env python3
"""observe.py - dk-competitor v17: open a REAL site in a browser and record evidence.

  python3 observe.py URL [URL ...] --out research/ [--video] [--hover 8]

Per URL it writes research/<slug>/ with:
  desktop-fold.png  desktop-full.png  mobile-fold.png  mobile-full.png   (screenshots)
  evidence.json   sections (order, height, heading, visuals), headings, CTAs, nav, price strings, forms,
                  images, fonts, colours, motion (CSS transitions/animations/keyframes, libs, scroll reveals,
                  hover diffs), status
  observed.md     human-readable summary to paste into RESEARCH.md under the competitor block
  scroll.webm     (only with --video) 1280 scroll recording to study micro-animation
  scroll-sheet.png (with --video + ffmpeg) 4x4 frames of that recording, 0.5 s apart: look at it to judge motion

Honesty rules: a site that does not load gets status "blocked" and exit code 2 for that URL; never invent data.
RESEARCH.md may only say `Source level: observed` for a competitor when `Evidence: <this folder>` points to a
folder holding evidence.json (status ok) and a screenshot; scan.py HF12 checks that.
Exit 0 = every URL observed, 2 = at least one blocked / browser missing.
Set DK_CHROME to a Chrome/Chromium binary when Playwright's own browser is not installed.
"""
import argparse, json, os, re, shutil, sys, datetime
from pathlib import Path
from urllib.parse import urlparse

try:
    from playwright.sync_api import sync_playwright
except Exception:
    print("UNVERIFIED: Playwright tidak terpasang. pip install playwright && python3 -m playwright install chromium", file=sys.stderr)
    sys.exit(2)

EXTRACT_JS = r"""
() => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const txt = e => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
  const out = {};
  out.title = document.title; 
  out.description = (document.querySelector('meta[name=description]') || {}).content || '';
  out.lang = document.documentElement.lang || '';
  out.docHeight = Math.round(document.documentElement.scrollHeight);
  // sections: top-level blocks of main/body in reading order
  const root = document.querySelector('main') || document.body;
  let blocks = [...root.children].filter(vis);
  if (blocks.length < 3) blocks = [...document.querySelectorAll('section, header, footer, [class*=section]')].filter(vis);
  out.sections = blocks.slice(0, 40).map((b, i) => {
    const r = b.getBoundingClientRect();
    const h = b.querySelector('h1,h2,h3');
    const imgs = b.querySelectorAll('img,picture,video,canvas').length;
    const svgs = b.querySelectorAll('svg').length;
    const bg = getComputedStyle(b).backgroundImage !== 'none';
    const cards = [...b.querySelectorAll('li,article,[class*=card]')].filter(vis).length;
    const btns = b.querySelectorAll('button,a[class*=btn],a[class*=button],[role=button]').length;
    return { i, tag: b.tagName.toLowerCase(), cls: (b.className && b.className.toString().slice(0, 60)) || '', top: Math.round(r.top + scrollY), height: Math.round(r.height),
      heading: h ? txt(h).slice(0, 120) : '', words: txt(b).split(' ').length, images: imgs, svgs, bgImage: bg, cards, buttons: btns };
  });
  out.headings = [...document.querySelectorAll('h1,h2,h3')].filter(vis).slice(0, 40).map(h => ({ tag: h.tagName.toLowerCase(), text: txt(h).slice(0, 140), px: Math.round(parseFloat(getComputedStyle(h).fontSize)) }));
  out.nav = [...document.querySelectorAll('nav a, header a')].filter(vis).slice(0, 14).map(a => txt(a).slice(0, 40)).filter(Boolean);
  const ctaSel = 'button, a[class*=btn], a[class*=button], a[class*=cta], [role=button], input[type=submit]';
  out.ctas = [...document.querySelectorAll(ctaSel)].filter(vis).slice(0, 30).map(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect();
    return { text: txt(e).slice(0, 60) || e.value || '', bg: s.backgroundColor, color: s.color, radius: s.borderRadius, h: Math.round(r.height), above: r.top < innerHeight }; }).filter(c => c.text);
  const body = document.body.innerText || '';
  out.prices = [...new Set((body.match(/(?:Rp\.?\s?|IDR\s?|\$|USD\s?)\d[\d.,]*(?:\s?(?:rb|ribu|jt|juta|k|\/\s?\w+))?/gi) || []))].slice(0, 20);
  out.forms = [...document.querySelectorAll('form')].filter(vis).slice(0, 6).map(f => ({ fields: [...f.querySelectorAll('input,select,textarea')].map(i => ({ type: i.type || i.tagName.toLowerCase(), name: i.name || i.id || '', ph: i.placeholder || '', label: ((i.labels && i.labels[0]) ? txt(i.labels[0]) : (i.getAttribute('aria-label') || '')).slice(0, 40), inputmode: i.inputMode || '', required: i.required })), action: f.getAttribute('action') || '' }));
  const imgs = [...document.images].filter(vis);
  out.images = { count: imgs.length, withAlt: imgs.filter(i => i.alt && i.alt.trim()).length, lazy: imgs.filter(i => i.loading === 'lazy').length, svgInline: document.querySelectorAll('svg').length, video: document.querySelectorAll('video').length,
    sample: imgs.slice(0, 8).map(i => ({ src: (i.currentSrc || i.src).slice(0, 140), w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height), alt: (i.alt || '').slice(0, 80) })) };
  const h1 = document.querySelector('h1') || document.querySelector('h2');
  const cs = e => e ? getComputedStyle(e) : null;
  const hs = cs(h1), bs = cs(document.querySelector('p') || document.body);
  out.fonts = { heading: hs ? hs.fontFamily.split(',')[0].replace(/["']/g, '').trim() : '', headingPx: hs ? Math.round(parseFloat(hs.fontSize)) : 0, headingWeight: hs ? hs.fontWeight : '', headingTransform: hs ? hs.textTransform : '',
    body: bs ? bs.fontFamily.split(',')[0].replace(/["']/g, '').trim() : '', bodyPx: bs ? Math.round(parseFloat(bs.fontSize)) : 0, mono: [...new Set([...document.querySelectorAll('code,pre,[class*=mono],[class*=price],[class*=number]')].slice(0, 20).map(e => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim()))].slice(0, 3) };
  out.fonts.ratio = out.fonts.bodyPx ? +(out.fonts.headingPx / out.fonts.bodyPx).toFixed(1) : 0;
  out.colors = { bodyBg: cs(document.body).backgroundColor, bodyText: cs(document.body).color, link: cs(document.querySelector('a')) ? cs(document.querySelector('a')).color : '', primaryCta: out.ctas[0] ? out.ctas[0].bg : '' };
  // radius / shadow vocabulary
  const radii = {}, shadows = {};
  [...document.querySelectorAll('button,a,img,section>div,li,article,[class*=card]')].filter(vis).slice(0, 200).forEach(e => { const s = getComputedStyle(e); if (s.borderRadius !== '0px') radii[s.borderRadius] = (radii[s.borderRadius] || 0) + 1; if (s.boxShadow !== 'none') shadows[s.boxShadow.slice(0, 60)] = (shadows[s.boxShadow.slice(0, 60)] || 0) + 1; });
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' x' + v);
  out.surface = { radii: top(radii), shadows: top(shadows) };
  // motion: CSS rules we can read + libraries
  let trans = 0, anims = 0, kf = 0, reduced = false, unreadable = 0, viewTransition = false; const kfNames = [], transProps = {};
  for (const ss of document.styleSheets) { let rules; try { rules = ss.cssRules; } catch (e) { unreadable++; continue; }
    const walk = rs => { for (const r of rs) { if (r.type === 7) { kf++; if (kfNames.length < 12) kfNames.push(r.name); }
      else if (r.type === 4) { if (/prefers-reduced-motion/.test(r.conditionText || r.media.mediaText)) reduced = true; walk(r.cssRules); }
      else if (/view-transition/.test(r.cssText || '')) { viewTransition = true; }
      else if (r.style) { if (r.style.transitionProperty && r.style.transitionProperty !== 'all' || r.style.transition) { trans++; (r.style.transitionProperty || '').split(',').forEach(p => { p = p.trim(); if (p) transProps[p] = (transProps[p] || 0) + 1; }); }
        if (r.style.animationName && r.style.animationName !== 'none' || r.style.animation) anims++; } } };
    walk(rules); }
  const w = window, scripts = [...document.scripts].map(s => s.src).join(' ');
  const libs = []; const L = (n, c) => c && libs.push(n);
  L('GSAP', w.gsap || /gsap/i.test(scripts)); L('ScrollTrigger', w.ScrollTrigger); L('Lottie', w.lottie || /lottie/i.test(scripts) || document.querySelector('lottie-player,dotlottie-player'));
  L('Framer Motion', /framer/i.test(scripts) || document.querySelector('[data-framer-name],[data-projection-id]')); L('AOS', w.AOS || document.querySelector('[data-aos]'));
  L('Lenis/Locomotive', w.Lenis || /lenis|locomotive/i.test(scripts) || document.querySelector('.lenis,[data-scroll-container]')); L('Swiper', w.Swiper || /swiper/i.test(scripts)); L('Three.js', w.THREE || /three/i.test(scripts));
  L('Rive', /rive/i.test(scripts)); L('Webflow IX', w.Webflow || document.querySelector('[data-w-id]'));
  out.motion = { cssTransitionRules: trans, cssAnimationRules: anims, keyframes: kf, keyframeNames: kfNames, transitionProps: top(transProps), hasReducedMotionBlock: reduced, unreadableSheets: unreadable, libs,
    viewTransition, splitText: [...document.querySelectorAll('h1,h2,h3,a,p')].filter(e => { const k = [...e.querySelectorAll('span,div')].filter(c => !c.children.length && (c.textContent || '').trim().length === 1); return k.length >= 6; }).length,
    videoAutoplay: document.querySelectorAll('video[autoplay]').length, stickyElements: [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).position === 'sticky').length };
  const meta = n => (document.querySelector('meta[name="' + n + '"],meta[property="' + n + '"]') || {}).content || '';
  const html = document.documentElement.outerHTML.slice(0, 400000);
  const st = []; const S = (n, c) => c && st.push(n);
  S('Next.js', w.__NEXT_DATA__ || /\/_next\//.test(html)); S('Nuxt', w.__NUXT__ || /\/_nuxt\//.test(html)); S('React', document.querySelector('[data-reactroot]') || w.React);
  S('Vue', w.Vue || document.querySelector('[data-v-app]')); S('Angular', document.querySelector('[ng-version]')); S('Astro', document.querySelector('astro-island'));
  S('WordPress', /wp-content|wp-includes/.test(html)); S('Elementor', /elementor/.test(html)); S('Webflow', document.documentElement.hasAttribute('data-wf-site'));
  S('Wix', /wixstatic/.test(html)); S('Squarespace', /squarespace/i.test(html)); S('Framer', /framerusercontent/.test(html)); S('Shopify', w.Shopify); S('jQuery', w.jQuery); S('Bootstrap', /bootstrap/i.test(scripts));
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(x => { try { const j = JSON.parse(x.textContent); return [].concat(j['@graph'] || j).map(y => [].concat(y['@type'] || []).join('/')).join(', '); } catch (e) { return ''; } }).filter(Boolean);
  out.stack = { generator: meta('generator'), detected: st, jsonLd: ld.slice(0, 6) };
  out.seo = { keywordsMeta: meta('keywords'), canonical: (document.querySelector('link[rel=canonical]') || {}).href || '', hreflang: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map(l => l.hreflang).slice(0, 12), ogTitle: meta('og:title') };
  return out;
}
"""

REVEAL_PRE = """() => { window.__dk = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.height > 20 && r.width > 40; }).slice(0, 4000);
  return window.__dk.map(e => { const s = getComputedStyle(e); return { o: +s.opacity, t: s.transform }; }); }"""
REVEAL_POST = """() => window.__dk.map(e => { const s = getComputedStyle(e); return { o: +s.opacity, t: s.transform }; })"""


def slugify(url):
    u = urlparse(url if "//" in url else "https://" + url)
    return re.sub(r"[^a-z0-9]+", "-", (u.netloc + u.path).lower()).strip("-") or "site"


def launch(p):
    try:
        return p.chromium.launch()
    except Exception as e:
        first = str(e).splitlines()[0]
    for exe in [os.environ.get("DK_CHROME")] + [shutil.which(n) for n in ("google-chrome", "chromium", "chromium-browser", "chrome", "msedge")] + ["/opt/pw-browsers/chromium"]:
        if exe and Path(exe).exists():
            return p.chromium.launch(executable_path=exe, args=["--no-sandbox"])
    raise RuntimeError(first + " | no Chrome/Chromium found (set DK_CHROME)")


def scroll_through(page):
    page.evaluate("""async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 350) { scrollTo(0, y); await new Promise(r => setTimeout(r, 140)); } await new Promise(r => setTimeout(r, 500)); scrollTo(0, 0); }""")
    page.wait_for_timeout(400)


def hover_probe(page, limit):
    """Hover the first N buttons/cards and record which computed props change (the real micro-interaction)."""
    sel = "button, a[class*=btn], a[class*=button], [role=button], [class*=card], article, nav a"
    els = page.query_selector_all(sel)
    res, seen = [], set()
    for el in els:
        if len(res) >= limit:
            break
        try:
            if not el.is_visible():
                continue
            box = el.bounding_box()
            if not box or box["width"] < 30 or box["height"] < 20 or box["y"] > 5000:
                continue
            el.scroll_into_view_if_needed(timeout=800)
            props = "transform,boxShadow,backgroundColor,color,borderColor,opacity,textDecorationLine,filter"
            before = el.evaluate("(e,p)=>{const s=getComputedStyle(e);return Object.fromEntries(p.split(',').map(k=>[k,s[k]]))}", props)
            label = (el.inner_text() or "").strip()[:40] or el.evaluate("e=>e.tagName+'.'+String(e.className).slice(0,30)")
            if label in seen:
                continue
            seen.add(label)
            el.hover(timeout=800)
            page.wait_for_timeout(380)
            after = el.evaluate("(e,p)=>{const s=getComputedStyle(e);return Object.fromEntries(p.split(',').map(k=>[k,s[k]]))}", props)
            tr = el.evaluate("e=>getComputedStyle(e).transition.slice(0,80)")
            diff = {k: [before[k], after[k]] for k in before if before[k] != after[k]}
            res.append({"el": label, "changes": diff, "transition": tr})
            page.mouse.move(0, 0)
        except Exception:
            continue
    return res


STAGES_JS = r"""() => { const vh = innerHeight, seen = new Set(), out = [];
  for (const e of document.querySelectorAll('body *')) { if (getComputedStyle(e).position !== 'sticky') continue;
    let c = e.parentElement; while (c && c !== document.body && c.getBoundingClientRect().height < vh * 1.5) c = c.parentElement;
    // a sticky header's wrapper spans the whole page: not a scene
    if (!c || c === document.body || seen.has(c) || c.getBoundingClientRect().height > document.documentElement.scrollHeight * 0.6) continue; seen.add(c);
    const r = c.getBoundingClientRect(), h = c.querySelector('h1,h2,h3');
    c.setAttribute('data-dk-stage', out.length);
    out.push({ top: Math.round(r.top + scrollY), heightVh: +(r.height / vh).toFixed(1), stickyVh: +(e.getBoundingClientRect().height / vh).toFixed(1),
      heading: h ? (h.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80) : '', images: c.querySelectorAll('img,picture,video,canvas').length, svgs: c.querySelectorAll('svg').length });
    if (out.length >= 6) break; }
  return out; }"""
SAMPLE_JS = r"""i => [...document.querySelector('[data-dk-stage=\"' + i + '\"]').querySelectorAll('*')].slice(0, 300).map(e => { const s = getComputedStyle(e); return s.transform + '|' + (+s.opacity).toFixed(2) + '|' + s.clipPath; })"""


def scene_probe(page):
    """Sticky stages taller than 1.5 viewport + how many descendants change with scroll inside them (scrub)."""
    stages = page.evaluate(STAGES_JS)
    vh = page.evaluate("innerHeight")
    for i, st in enumerate(stages):
        span = max(0, st["heightVh"] * vh - vh)
        samples = []
        for k in range(5):
            page.evaluate(f"scrollTo(0, {st['top'] + span * k / 4})")
            page.wait_for_timeout(300)
            samples.append(page.evaluate(SAMPLE_JS, i))
        cols = list(zip(*samples))
        st["scrubbed"] = sum(1 for c in cols if len(set(c)) >= 3)
    page.evaluate("scrollTo(0, 0)")
    return stages


def observe(url, out_root, want_video, hover_n, timeout_ms):
    slug = slugify(url)
    d = Path(out_root) / slug
    d.mkdir(parents=True, exist_ok=True)
    ev = {"url": url, "slug": slug, "checked": datetime.date.today().isoformat(), "status": "blocked", "reason": ""}
    with sync_playwright() as p:
        b = launch(p)
        try:
            # --- desktop
            ctx = b.new_context(viewport={"width": 1280, "height": 800}, locale="id-ID", record_video_dir=str(d / "_vid") if want_video else None, record_video_size={"width": 1280, "height": 800} if want_video else None)
            page = ctx.new_page()
            try:
                resp = page.goto(url if "//" in url else "https://" + url, wait_until="domcontentloaded", timeout=timeout_ms)
                page.wait_for_timeout(2200)
                ev["httpStatus"] = resp.status if resp else None
                if resp and resp.status >= 400:
                    raise RuntimeError(f"HTTP {resp.status}")
            except Exception as e:
                ev["reason"] = str(e).splitlines()[0][:200]
                (d / "evidence.json").write_text(json.dumps(ev, ensure_ascii=False, indent=1), encoding="utf-8")
                return ev
            # dismiss obvious cookie banners (best effort, never required)
            for t in ("Accept", "Setuju", "Terima", "Allow all", "OK", "Got it", "Mengerti"):
                try:
                    page.get_by_role("button", name=re.compile(rf"^{t}", re.I)).first.click(timeout=400)
                    break
                except Exception:
                    pass
            page.screenshot(path=str(d / "desktop-fold.png"))
            pre = page.evaluate(REVEAL_PRE)
            scroll_through(page)
            post = page.evaluate(REVEAL_POST)
            reveal = sum(1 for a, c in zip(pre, post) if (c["o"] - a["o"] > 0.5 or (a["t"] != c["t"] and a["t"] not in ("none", "")) and c["o"] >= a["o"]))
            data = page.evaluate(EXTRACT_JS)
            data["motion"]["scrollRevealElements"] = reveal
            data["motion"]["hoverProbe"] = hover_probe(page, hover_n)
            data["motion"]["scenes"] = scene_probe(page)
            page.screenshot(path=str(d / "desktop-full.png"), full_page=True)
            ev.update(data)
            ctx.close()
            vids = list((d / "_vid").glob("*.webm")) if want_video else []
            if vids:
                shutil.move(str(vids[0]), d / "scroll.webm")
                ff = shutil.which("ffmpeg")
                if ff:  # contact sheet: motion becomes something a model can look at (1 frame / 0.5 s)
                    import subprocess
                    subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(d / "scroll.webm"), "-vf", "fps=2,scale=480:-1,tile=4x4", "-frames:v", "1", str(d / "scroll-sheet.png")])
                shutil.rmtree(d / "_vid", ignore_errors=True)
            # --- mobile
            mctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="id-ID")
            mp = mctx.new_page()
            mp.goto(url if "//" in url else "https://" + url, wait_until="domcontentloaded", timeout=timeout_ms)
            mp.wait_for_timeout(1800)
            mp.screenshot(path=str(d / "mobile-fold.png"))
            scroll_through(mp)
            mp.screenshot(path=str(d / "mobile-full.png"), full_page=True)
            ev["mobile"] = mp.evaluate("() => ({ overflowX: document.documentElement.scrollWidth > innerWidth + 2, h1Px: Math.round(parseFloat(getComputedStyle(document.querySelector('h1')||document.body).fontSize)), stickyBottom: [...document.querySelectorAll('*')].some(e => { const s = getComputedStyle(e); return s.position === 'fixed' && e.getBoundingClientRect().bottom >= innerHeight - 2 && e.getBoundingClientRect().height < 120; }) })")
            mctx.close()
            ev["status"] = "ok"
        finally:
            b.close()
    (d / "evidence.json").write_text(json.dumps(ev, ensure_ascii=False, indent=1), encoding="utf-8")
    (d / "observed.md").write_text(summary(ev), encoding="utf-8")
    return ev


def summary(ev):
    if ev["status"] != "ok":
        return f"# {ev['url']}\nstatus: blocked ({ev.get('reason')})\n"
    f, m, s = ev["fonts"], ev["motion"], ev["surface"]
    secs = "\n".join(f"  {x['i']+1}. [{x['height']}px] {x['heading'] or '(tanpa judul)'} | gambar {x['images']}, svg {x['svgs']}, kartu {x['cards']}, tombol {x['buttons']}" for x in ev["sections"][:14])
    hov = "\n".join(f"  - {h['el']}: " + (", ".join(f"{k} {v[0][:18]} -> {v[1][:18]}" for k, v in h["changes"].items()) or "tidak ada perubahan") for h in m["hoverProbe"][:8])
    ctas = ", ".join(sorted({c["text"] for c in ev["ctas"] if c["above"]}))[:200]
    return f"""# {ev['url']} (observed {ev['checked']})
- Urutan section (UI Craft/konten):
{secs}
- Judul: h1 {f['headingPx']}px {f['heading']} / body {f['bodyPx']}px {f['body']} (rasio {f['ratio']}), weight {f['headingWeight']}
- CTA di layar pertama: {ctas}
- Nav: {', '.join(ev['nav'][:10])}
- Harga yang tampil: {', '.join(ev['prices'][:10]) or '(tidak ada di halaman ini)'}
- Form: {len(ev['forms'])} form, field: {', '.join(sorted({fl['type'] for fm in ev['forms'] for fl in fm['fields']}))}
- Gambar: {ev['images']['count']} img ({ev['images']['withAlt']} beralt), {ev['images']['svgInline']} svg inline, {ev['images']['video']} video
- Permukaan: radius {', '.join(s['radii'])}; bayangan {', '.join(s['shadows'][:2])}
- Motion: {m['cssTransitionRules']} aturan transition, {m['cssAnimationRules']} aturan animation, {m['keyframes']} keyframes ({', '.join(m['keyframeNames'][:6])}); pustaka: {', '.join(m['libs']) or 'tidak terdeteksi'}; reduced-motion: {m['hasReducedMotionBlock']}; elemen muncul saat scroll: {m['scrollRevealElements']}; sticky: {m['stickyElements']}
- Stack (cara membangun): {', '.join(ev.get('stack', {}).get('detected', []) + m['libs']) or 'tidak terdeteksi'}; generator: {ev.get('stack', {}).get('generator') or '-'}; JSON-LD: {', '.join(ev.get('stack', {}).get('jsonLd', [])) or '-'}
- Keyword/SEO: title "{ev.get('title', '')[:90]}"; description "{ev.get('description', '')[:140]}"; meta keywords: {ev.get('seo', {}).get('keywordsMeta') or '-'}; hreflang: {', '.join(ev.get('seo', {}).get('hreflang', [])) or '-'}
- Adegan scroll (sticky > 1,5 layar; scrub = elemen yang berubah di >= 3 dari 5 titik scroll): {'; '.join(f"{x['heading'] or '(tanpa judul)'} {x['heightVh']}vh, stage {x['stickyVh']}vh, gambar {x['images']}, svg {x['svgs']}, scrub {x.get('scrubbed', 0)}" for x in m.get('scenes', [])) or 'tidak ada'}; View Transitions: {m.get('viewTransition')}; teks dipecah per huruf: {m.get('splitText', 0)}
- Hover (diukur):
{hov}
- Mobile: overflow-x {ev['mobile']['overflowX']}, h1 {ev['mobile']['h1Px']}px, bar bawah tetap {ev['mobile']['stickyBottom']}
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("urls", nargs="+")
    ap.add_argument("--out", default="research", help="folder bukti (default research/)")
    ap.add_argument("--video", action="store_true", help="rekam scroll 1280 ke scroll.webm")
    ap.add_argument("--hover", type=int, default=8, help="jumlah elemen yang di-hover untuk ukur micro-interaction")
    ap.add_argument("--timeout", type=int, default=25000, help="batas buka halaman dalam MILIDETIK (default 25000 = 25 detik). Nilai < 1000 dianggap detik dan dikali 1000")
    a = ap.parse_args()
    if 0 < a.timeout < 1000:
        print(f"PERINGATAN: --timeout dalam milidetik; {a.timeout} dibaca {a.timeout} detik ({a.timeout * 1000} ms)", file=sys.stderr)
        a.timeout *= 1000
    bad = 0
    for u in a.urls:
        try:
            ev = observe(u, a.out, a.video, a.hover, a.timeout)
        except RuntimeError as e:
            print(f"UNVERIFIED: {e}", file=sys.stderr)
            return 2
        if ev["status"] == "ok":
            print(f"OK      {u} -> {Path(a.out) / ev['slug']}  ({len(ev['sections'])} section, {ev['motion']['cssTransitionRules']} transition, {len(ev['motion']['hoverProbe'])} hover)")
        else:
            bad += 1
            print(f"BLOCKED {u} -> {ev['reason']}  (tulis Source level turun + Blocked-reason di RESEARCH.md, jangan mengarang)")
    return 2 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
