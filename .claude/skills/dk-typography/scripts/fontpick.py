#!/usr/bin/env python3
"""dk-typography fontpick (v15): choose fonts that hit the target, not fonts that merely fit.

Inputs (all optional except a way to find the segment):
  brief / --segment / --product      which industry segment (dk-typography/data/font-context.csv)
  --site site.json                   the existing website, from dk-revamp/scripts/sitescan.py (fonts, logo)
  --existing "Heading,Body"          or the existing fonts typed by hand
  --competitor c.json | "Name:Heading,Body"   repeat 2-5x: competitor sites (sitescan --fonts-only) or typed
  --logo-class geometric             wordmark class if a logo exists (only one signal, never the decision)
  --audience umum|teknis|lansia|anak|premium|b2b
  --script arabic|hebrew             text in that script must really appear on the page
  --serif-reason "..."               written justification; needed before a serif can win a 'conditional' segment

Scores every type voice (voices.csv) + the brand's current fonts on 5 written factors:
  industri (fit + tone), audiens, pembeda kompetitor, kontinuitas brand, risiko (AI-default fonts)
Serif gate: segment serif=forbidden -> serif voices are excluded; conditional -> excluded unless
--serif-reason; allowed -> scored like any other class. Forbidden classes never win.

  python3 SKILLS/dk-typography/scripts/fontpick.py "software house konsultan IT" \
      --site revamp/site.json --competitor c1.json --competitor c2.json -p "Nefatech" --write design-system/FONT-DECISION.md
  python3 SKILLS/dk-typography/scripts/fontpick.py "klinik gigi" --existing "Poppins,Poppins" --audience lansia
  python3 SKILLS/dk-typography/scripts/fontpick.py --list-segments

Exit 0 = pick made, 2 = usage error, 3 = no segment matched (pass --segment).
Python 3 stdlib only.
"""
import argparse, csv, hashlib, json, re, sys
from collections import Counter
from pathlib import Path

TYPO = Path(__file__).resolve().parent.parent
SKILLS = TYPO.parent
SERIF_CLASSES = {"serif-text", "serif-display", "didone", "serif-inscription"}
AUDIENCE = {  # body/heading class preferences per audience
    "umum": {"good": {"humanist", "neo-grotesk", "geometric"}, "bad": {"condensed", "wide", "techno", "mono", "script", "pixel"}},
    "lansia": {"good": {"humanist", "neo-grotesk"}, "bad": {"condensed", "wide", "techno", "mono", "script", "pixel", "didone"}},
    "teknis": {"good": {"neo-grotesk", "mono", "grotesk-character"}, "bad": {"rounded", "script", "didone"}},
    "b2b": {"good": {"neo-grotesk", "grotesk-character", "humanist"}, "bad": {"rounded", "script", "pixel"}},
    "anak": {"good": {"rounded", "geometric", "display-heavy"}, "bad": {"mono", "didone", "serif-text", "condensed"}},
    "premium": {"good": {"serif-display", "didone", "wide", "neo-grotesk"}, "bad": {"rounded", "pixel", "techno"}},
}


def rows(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def split(v):
    return [x.strip() for x in (v or "").split(";") if x.strip()]


def load():
    fonts = {r["family"]: r for r in rows(TYPO / "data" / "google-fonts.csv")}
    voices = rows(TYPO / "data" / "voices.csv")
    segs = rows(TYPO / "data" / "font-context.csv")
    prods = {r["slug"]: r for r in rows(SKILLS / "dk-industry" / "data" / "products.csv")}
    return fonts, voices, segs, prods


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s.lower())).strip()


def match_segment(segs, brief="", segment=None, product=None):
    """Returns (segment row, how). Phrase match on keywords, longest phrase wins; product slug map as fallback."""
    if segment:
        s = next((x for x in segs if x["id"] == segment), None)
        return (s, "--segment") if s else (None, f"unknown segment '{segment}'")
    if product:
        s = next((x for x in segs if product in split(x["products"])), None)
        if s:
            return s, f"product {product}"
    b = f" {norm(brief)} "
    best, score = None, 0
    for s in segs:
        hit = [k for k in split(s["keywords"]) if f" {norm(k)} " in b]
        sc = sum(len(norm(k)) for k in hit)
        if sc > score:
            best, score = s, sc
    return (best, "kata kunci brief") if best else (None, "no keyword matched")


def font_class(fonts, fam):
    r = fonts.get(fam)
    return r["class"] if r else None


def first_family(v):
    v = (v or "").split(",")[0].strip().strip("'\"")
    return v


def site_fonts(path):
    """Read heading/body family from a sitescan.py JSON."""
    d = json.loads(Path(path).read_text(encoding="utf-8"))
    f = d.get("fonts", {})
    return {"name": d.get("title") or d.get("url") or Path(path).stem, "heading": first_family(f.get("heading")),
            "body": first_family(f.get("body")), "logo_class": (d.get("logo") or {}).get("class_guess")}


def parse_competitor(v):
    if v.endswith(".json") and Path(v).is_file():
        return site_fonts(v)
    name, _, fams = v.partition(":")
    if not fams:
        name, fams = "?", v
    parts = [x.strip() for x in fams.split(",")]
    return {"name": name.strip(), "heading": parts[0], "body": parts[1] if len(parts) > 1 else parts[0], "logo_class": None}


def candidates(fonts, voices, existing):
    out = []
    for v in voices:
        if v.get("auto") != "1":
            continue
        out.append({"id": v["id"], "name": v["name"], "heading": v["heading_font"], "body": v["body_font"], "mono": v["mono_font"],
                    "tone": set(split(v["tone"])), "fits": set(split(v["fits"])), "avoid": set(split(v["avoid"])),
                    "rtl": v.get("rtl_font", ""), "alt": split(v.get("alt_heading")), "css_import": v["css_import"], "source": "voices.csv",
                    "only_for": split(v.get("only_for"))})
    if existing and existing.get("heading"):
        h, b = existing["heading"], existing.get("body") or existing["heading"]
        known = h in fonts
        tone = set(split(fonts[h]["tone"])) if known else set()
        out.append({"id": "brand-existing", "name": f"Font brand sekarang ({h} / {b})", "heading": h, "body": b, "mono": "",
                    "tone": tone, "fits": set(), "avoid": set(), "rtl": "", "alt": [], "css_import": "", "source": "situs existing",
                    "unknown": not known})
    return out


def jitter(seed, cid):
    return int(hashlib.sha256(f"{seed}|{cid}".encode()).hexdigest(), 16) % 100 / 50.0  # 0..2, deterministic


def score(c, seg, fonts, prods, comps, existing, logo_class, audience, script, serif_reason, seed):
    hc, bc = font_class(fonts, c["heading"]), font_class(fonts, c["body"])
    allowed, forbidden = set(split(seg["allowed_classes"])), set(split(seg["forbidden_classes"]))
    why, pts = {}, {}
    # ---- gates
    if c.get("only_for"):
        need = c["only_for"]
        ok = (script and f"script:{script}" in need) or f"segment:{seg['id']}" in need
        if not ok:
            return None, f"suara khusus ({', '.join(need)}): bukan untuk segmen {seg['id']} tanpa aksara yang diminta"
    if hc is None:
        return None, f"{c['heading']} tidak ada di google-fonts.csv (tidak terverifikasi)"
    if hc in forbidden or (bc and bc in forbidden):
        bad = hc if hc in forbidden else bc
        return None, f"kelas '{bad}' dilarang untuk segmen {seg['id']}"
    if hc in SERIF_CLASSES:
        if seg["serif"] == "forbidden":
            return None, f"serif dilarang untuk {seg['name']}: {seg['reason']}"
        if seg["serif"] == "conditional" and len((serif_reason or "").strip()) < 20:
            return None, "serif bersyarat di segmen ini: butuh --serif-reason tertulis (>= 20 karakter)"
    # ---- 1. industri
    cats = {prods[p]["category"] for p in split(seg["products"]) if p in prods}
    seg_tone = set(split(seg["tone"]))
    t = c["tone"] & seg_tone
    s1 = (12 if hc in allowed else 0) + min(len(t), 3) * 7 + (5 if c["fits"] & cats else 0) - (10 if c["avoid"] & cats or "*" in c["avoid"] else 0)
    pts["industri"] = s1
    why["industri"] = (f"kelas {hc} {'diizinkan' if hc in allowed else 'netral'} untuk {seg['name']}; nada cocok: {', '.join(sorted(t)) or 'tidak ada'}"
                       + (f"; pernah dipakai untuk {', '.join(sorted(c['fits'] & cats))}" if c["fits"] & cats else ""))
    if hc in SERIF_CLASSES and seg["serif"] == "conditional":
        why["industri"] += f"; serif diizinkan dengan alasan: \"{serif_reason.strip()}\""
        s1 += 6
        pts["industri"] = s1
    # ---- 2. audiens
    audience = audience or seg.get("audience_key") or "umum"
    a = AUDIENCE.get(audience, AUDIENCE["umum"])
    s2 = (6 if bc in a["good"] else 0) + (4 if hc in a["good"] else 0) - (8 if bc in a["bad"] else 0) - (3 if hc in a["bad"] else 0)
    if fonts.get(c["body"], {}).get("body_ok") == "0":
        s2 -= 8
    if script:
        ok = bool(c["rtl"]) or script in split(fonts.get(c["body"], {}).get("subsets", ""))
        s2 += 5 if ok else -15
    pts["audiens"] = s2
    why["audiens"] = (f"audiens {audience or 'umum'}: body {c['body']} ({bc}) {'mudah dibaca' if bc in a['good'] else ('kurang cocok' if bc in a['bad'] else 'netral')}"
                      + (" ; body tidak disarankan untuk paragraf" if fonts.get(c["body"], {}).get("body_ok") == "0" else "")
                      + (f"; aksara {script}: {'ada pasangan ' + (c['rtl'] or c['body']) if (c['rtl'] or script in split(fonts.get(c['body'], {}).get('subsets', ''))) else 'TIDAK didukung'}" if script else ""))
    # ---- 3. pembeda kompetitor
    s3, notes = 0, []
    if comps:
        ch = [x["heading"] for x in comps if x.get("heading")]
        cc = Counter(font_class(fonts, h) or "?" for h in ch)
        same = sum(1 for h in ch if h.lower() == c["heading"].lower())
        if same:
            s3 -= 12 * same / len(ch) + 6
            notes.append(f"{same}/{len(ch)} kompetitor memakai {c['heading']} juga")
        top, n = cc.most_common(1)[0]
        if hc == top and n / len(ch) >= 0.5:
            s3 -= 7
            notes.append(f"kelas {hc} = kelas mayoritas kompetitor ({n}/{len(ch)})")
        elif hc not in cc:
            s3 += 10
            notes.append(f"tidak ada kompetitor ber-kelas {hc}")
        if any((x.get("body") or "").lower() == c["body"].lower() for x in comps):
            s3 -= 3
            notes.append(f"body {c['body']} juga dipakai kompetitor")
        why["pembeda"] = "; ".join(notes) or "tidak bertabrakan dengan kompetitor"
    else:
        pat = split(seg["competitor_pattern"])
        if any(p.split(" (")[0].lower() == c["heading"].lower() for p in pat):
            s3 -= 8
            notes.append(f"{c['heading']} termasuk pola umum segmen (memory-unverified)")
        why["pembeda"] = ("; ".join(notes) or "tanpa data kompetitor: dibandingkan dengan pola umum segmen (memory-unverified)")
    pts["pembeda"] = s3
    # ---- 4. kontinuitas brand
    s4, n4 = 0, []
    if existing and existing.get("heading"):
        ec = font_class(fonts, existing["heading"])
        if c["id"] == "brand-existing":
            if ec and ec not in forbidden and not (ec in SERIF_CLASSES and seg["serif"] != "allowed"):
                s4 += 12
                n4.append("mempertahankan font brand menjaga ingatan pelanggan")
        elif ec and hc == ec:
            s4 += 5
            n4.append(f"kelas sama dengan font lama ({existing['heading']}, {ec}): evolusi, bukan putus")
        elif ec in SERIF_CLASSES and seg["serif"] == "forbidden":
            n4.append(f"font lama {existing['heading']} serif salah sasaran untuk segmen ini: ganti")
    if logo_class:
        if hc == logo_class:
            s4 += 4
            n4.append(f"senada dengan logo ({logo_class}); logo hanya satu sinyal")
        else:
            n4.append(f"beda kelas dengan logo ({logo_class}): logo tetap gambar, judul tidak wajib meniru")
    pts["kontinuitas"] = s4
    why["kontinuitas"] = "; ".join(n4) or "tidak ada data situs/logo lama"
    # ---- 5. risiko default AI
    com = int(fonts.get(c["heading"], {}).get("commonness", "0") or 0)
    s5 = 0 if c["id"] == "brand-existing" else -10 * (com == 2) - 4 * (com == 1)
    pts["risiko"] = s5
    why["risiko"] = {2: f"{c['heading']} adalah font default AI", 1: f"{c['heading']} sangat umum"}.get(com, "tidak umum") if c["id"] != "brand-existing" else "font milik brand"
    total = sum(pts.values()) + jitter(seed, c["id"])
    return {"id": c["id"], "name": c["name"], "heading": c["heading"], "body": c["body"], "mono": c["mono"], "class": hc,
            "body_class": bc, "score": round(total, 1), "points": pts, "why": why, "alt_heading": c["alt"], "rtl_font": c["rtl"],
            "css_import": c["css_import"], "source": c["source"]}, None


def pick(brief="", segment=None, product=None, existing=None, comps=None, logo_class=None, audience=None, script=None,
         serif_reason=None, project=""):
    fonts, voices, segs, prods = load()
    seg, how = match_segment(segs, brief, segment, product)
    if not seg:
        return None
    seed = project or brief
    res, excluded = [], []
    for c in candidates(fonts, voices, existing):
        r, err = score(c, seg, fonts, prods, comps or [], existing, logo_class, audience, script, serif_reason, seed)
        (res.append(r) if r else excluded.append({"id": c["id"], "heading": c["heading"], "why": err}))
    res.sort(key=lambda r: -r["score"])
    return {"segment": {k: seg[k] for k in ("id", "name", "serif", "allowed_classes", "forbidden_classes", "tone", "audience",
                                           "competitor_pattern", "differentiate", "reason")}, "segment_match": how,
            "inputs": {"brief": brief, "existing": existing, "competitors": comps or [], "logo_class": logo_class,
                       "audience": audience or seg.get("audience_key") or "umum", "script": script, "serif_reason": serif_reason},
            "competitor_source": "observed/user-provided" if comps else "memory-unverified (competitor_pattern)",
            "ranked": res, "excluded": excluded}


def to_md(d, top=3):
    s = d["segment"]
    L = [f"# Keputusan font: {s['name']}", "",
         f"- Segmen: `{s['id']}` (cocok lewat {d['segment_match']}). Serif: **{s['serif']}**. Kelas dilarang: {s['forbidden_classes'].replace(';', ', ')}.",
         f"- Alasan aturan: {s['reason']}",
         f"- Pola kompetitor: {', '.join(x['name'] + ' = ' + x['heading'] + '/' + x['body'] for x in d['inputs']['competitors']) or s['competitor_pattern'].replace(';', ', ') + ' (memory-unverified)'}",
         f"- Arah pembeda: {s['differentiate']}"]
    ex = d["inputs"].get("existing")
    if ex:
        L.append(f"- Situs existing: judul {ex.get('heading')}, body {ex.get('body')}")
    L += ["", "| # | Pilihan | Judul / Body / Mono | Skor | industri | audiens | pembeda | kontinuitas | risiko |", "|---|---|---|---|---|---|---|---|---|"]
    for i, r in enumerate(d["ranked"][:top], 1):
        p = r["points"]
        L.append(f"| {i} | {r['id']} | {r['heading']} / {r['body']} / {r['mono'] or '-'} | {r['score']} | {p['industri']} | {p['audiens']} | {p['pembeda']} | {p['kontinuitas']} | {p['risiko']} |")
    w = d["ranked"][0]
    L += ["", f"## Dipilih: {w['heading']} / {w['body']}" + (f" / {w['mono']}" if w["mono"] else ""), "",
          f"Kenapa tepat sasaran (bukan sekadar cocok):",
          f"1. Industri: {w['why']['industri']}.", f"2. Audiens: {w['why']['audiens']}.", f"3. Pembeda kompetitor: {w['why']['pembeda']}.",
          f"4. Kontinuitas brand: {w['why']['kontinuitas']}.", f"5. Risiko: {w['why']['risiko']}."]
    if w["alt_heading"]:
        L.append(f"\nAlternatif judul sekelas: {', '.join(w['alt_heading'])}.")
    if w["css_import"]:
        L += ["", "```css", w["css_import"], "```"]
    L += ["", "## Tidak dipakai (aturan)"] + [f"- {e['heading']} ({e['id']}): {e['why']}" for e in d["excluded"][:12]]
    L += ["", "Catat di MASTER.md: `Font-decision: <id>` + 5 alasan di atas. Jangan ganti font tanpa memperbarui alasan."]
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description="v15 font decision: segment + existing site + competitors + audience")
    ap.add_argument("brief", nargs="?", default="")
    ap.add_argument("--segment"); ap.add_argument("--product")
    ap.add_argument("--site", help="sitescan.py JSON of the existing site")
    ap.add_argument("--existing", help='"Heading,Body" of the existing site')
    ap.add_argument("--competitor", action="append", default=[], help="sitescan JSON or 'Name:Heading,Body' (repeat)")
    ap.add_argument("--logo-class"); ap.add_argument("--audience", choices=sorted(AUDIENCE))
    ap.add_argument("--script", choices=["arabic", "hebrew"]); ap.add_argument("--serif-reason")
    ap.add_argument("-p", "--project", default="")
    ap.add_argument("--top", type=int, default=3); ap.add_argument("--json", action="store_true")
    ap.add_argument("--write", help="write the Markdown decision (and .json next to it)")
    ap.add_argument("--list-segments", action="store_true")
    a = ap.parse_args(argv)
    if a.list_segments:
        for s in load()[2]:
            print(f"{s['id']:24} serif={s['serif']:11} {s['name']}")
        return 0
    if not (a.brief or a.segment or a.product):
        ap.error("give a brief, --segment or --product")
    existing, logo = None, a.logo_class
    if a.site:
        sf = site_fonts(a.site)
        existing = {"heading": sf["heading"], "body": sf["body"]}
        logo = logo or sf["logo_class"]
    elif a.existing:
        p = [x.strip() for x in a.existing.split(",")]
        existing = {"heading": p[0], "body": p[1] if len(p) > 1 else p[0]}
    comps = [parse_competitor(c) for c in a.competitor]
    d = pick(a.brief, a.segment, a.product, existing, comps, logo, a.audience, a.script, a.serif_reason, a.project)
    if not d:
        print(f"0 segmen cocok untuk '{a.brief}'. Jalankan --list-segments lalu ulangi dengan --segment <id>. Jangan menebak font.")
        return 3
    if a.write:
        Path(a.write).parent.mkdir(parents=True, exist_ok=True)
        Path(a.write).write_text(to_md(d, a.top), encoding="utf-8")
        Path(a.write).with_suffix(".json").write_text(json.dumps(d, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(d, indent=2, ensure_ascii=False) if a.json else to_md(d, a.top))
    return 0


if __name__ == "__main__":
    sys.exit(main())
