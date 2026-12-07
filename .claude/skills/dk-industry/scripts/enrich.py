#!/usr/bin/env python3
"""enrich.py - tutup celah data dk-* terhadap ui-ux-pro-max (MIT, lihat dk-core/data/UPM-LICENSE.txt). Idempoten dan aditif.

  python3 enrich.py [UPM_DATA_DIR]      (UPM_DATA_DIR hanya perlu untuk bagian 3 dan 4)

1. colors.csv: token lengkap (on_primary, on_secondary, on_cta, on_error, muted, ring) + rasio kontras teks. Dihitung, bukan disalin.
2. ui-reasoning.csv: baris boilerplate diganti fakta unik dari products.csv (pertanyaan 3 detik, aksi utama, kelengkapan, regulasi)
   dan css_cues gaya teratas; tambah severity, confidence (benchmarked bila >= 5 brand teramati), decision_rules (JSON), source.
3. typography.csv: pasangan font UPM yang belum ada dan kedua fontnya ada di google-fonts.csv terkurasi (id typ-upm-NNN).
4. google-fonts-all.csv: seluruh katalog Google Fonts UPM (family, kategori, ranking, kata kunci); 206 font terkurasi tetap di google-fonts.csv.
"""
import csv, json, re, sys
from pathlib import Path

SK = Path(__file__).resolve().parents[2]
IND, STY, TYP = SK / "dk-industry/data", SK / "dk-style/data", SK / "dk-typography/data"


def rd(p):
    return list(csv.DictReader(open(p, encoding="utf-8", newline="")))


def wr(p, rows, cols):
    with open(p, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore", lineterminator="\n")
        w.writeheader(); w.writerows(rows)


def lum(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def ratio(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


def on(bg, c):
    return max(["#FFFFFF", c["text"], "#000000"], key=lambda x: ratio(bg, x))


def mix(a, b, t):
    a, b = a.lstrip("#"), b.lstrip("#")
    return "#" + "".join(f"{round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t):02X}" for i in (0, 2, 4))


def colors():
    p = IND / "colors.csv"; rows = rd(p); cols = list(rows[0].keys())
    add = ["on_primary", "on_secondary", "on_cta", "on_error", "muted", "ring", "contrast_text", "contrast_muted"]
    for r in rows:
        r.update(on_primary=on(r["primary"], r), on_secondary=on(r["secondary"], r), on_cta=on(r["cta"], r), on_error=on(r["error"], r),
                 muted=mix(r["background"], r["surface"], 0.5) if ratio(r["background"], r["surface"]) < 1.2 else mix(r["background"], r["text"], 0.06),
                 ring=r["cta"], contrast_text=f"{ratio(r['text'], r['background']):.1f}", contrast_muted=f"{ratio(r['text_muted'], r['background']):.1f}")
    wr(p, rows, cols + [c for c in add if c not in cols])
    low = [r["product_slug"] for r in rows if float(r["contrast_muted"]) < 4.5]
    print(f"colors.csv: +{len(add)} kolom; text_muted < 4.5:1 pada {len(low)} produk" + (f" (contoh {low[:3]})" if low else ""))


def reasoning():
    p = IND / "ui-reasoning.csv"; rows = rd(p); cols = list(rows[0].keys())
    prod = {r["slug"]: r for r in rd(IND / "products.csv")}
    cues = {r["id"]: r["css_cues"] for r in rd(STY / "styles.csv")}
    observed = {}
    for r in rd(IND / "benchmarks.csv"):
        if r["level"] == "observed":
            observed[r["industry"]] = observed.get(r["industry"], 0) + 1
    n = 0
    for r in rows:
        pr = prod[r["product_slug"]]
        if "clear hierarchy, real data, honest CTA" in r["pattern"]:
            r["pattern"] = f"Jawab dalam 3 detik: {pr['three_second_question']} | Aksi utama: {pr['primary_action']}"; n += 1
        if r["checklist"].startswith("Checklist: 3-second"):
            r["checklist"] = f"Halaman wajib: {pr['completeness_required']} | Kepercayaan: {pr['regulation_trust']} | kontras 4.5:1; tombol 44px; state lengkap"
        if r["key_effects"].startswith("Soft mesh if allowed"):
            top = (r["style_priority"].split(";") or [""])[0].strip()
            if cues.get(top):
                r["key_effects"] = cues[top]
        must = [x.strip() for x in pr["completeness_required"].split(";") if x.strip()]
        avoid = [x.strip() for x in pr["anti_patterns"].split(";") if x.strip()]
        r["decision_rules"] = json.dumps({"must_have": must, "avoid": avoid}, ensure_ascii=False)
        r["severity"] = "HIGH" if re.search(r"hukum|medis|kesehatan|keuangan|izin|OJK|BPOM|regulasi|pajak|syariah|halal", pr["regulation_trust"], re.I) else "MEDIUM"
        k = observed.get(r["product_slug"], 0)
        r["confidence"] = f"benchmarked:{k}" if k >= 5 else "catalog-unverified"
        r["source"] = "dk-industry/data/benchmarks.csv" if k >= 5 else "catalog-draft; belum ada pengamatan brand"
    wr(p, rows, cols + [c for c in ("decision_rules", "severity", "confidence", "source") if c not in cols])
    left = sum("clear hierarchy" in r["pattern"] for r in rows)
    print(f"ui-reasoning.csv: {n} pattern boilerplate diganti; sisa boilerplate {left}; benchmarked {sum(r['confidence'].startswith('benchmarked') for r in rows)}/{len(rows)}")


def pairs(U):
    p = TYP / "typography.csv"; rows = rd(p); cols = list(rows[0].keys())
    nz = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
    have = {(nz(r["heading_font"]), nz(r["body_font"])) for r in rows}
    cur = {r["family"] for r in rd(TYP / "google-fonts.csv")}  # invarian dk: font pasangan harus ada di katalog terkurasi
    new = 0
    for u in rd(U / "typography.csv"):
        if (nz(u["Heading Font"]), nz(u["Body Font"])) in have:
            continue
        if u["Heading Font"] not in cur or u["Body Font"] not in cur:
            continue
        new += 1
        rows.append({"id": f"typ-upm-{new:03d}", "name": u["Font Pairing Name"], "heading_font": u["Heading Font"], "body_font": u["Body Font"], "mono_font": "IBM Plex Mono",
                     "mood": u["Mood/Style Keywords"], "best_for": u["Best For"], "google_url": u["Google Fonts URL"], "css_import": u["CSS Import"]})
    if new:
        wr(p, rows, cols)
    print(f"typography.csv: +{new} pasangan dari UPM (total {len(rows)})")


def fonts_all(U):
    out = TYP / "google-fonts-all.csv"
    cur = {r["family"] for r in rd(TYP / "google-fonts.csv")}
    rows = [{"family": u["Family"], "category": u["Category"], "classifications": u["Classifications"], "keywords": u["Keywords"],
             "popularity_rank": u["Popularity Rank"], "curated": "1" if u["Family"] in cur else "0", "url": u["Google Fonts URL"]} for u in rd(U / "google-fonts.csv")]
    wr(out, rows, ["family", "category", "classifications", "keywords", "popularity_rank", "curated", "url"])
    print(f"google-fonts-all.csv: {len(rows)} keluarga ({len(cur)} terkurasi)")


if __name__ == "__main__":
    colors(); reasoning()
    if len(sys.argv) > 1:
        U = Path(sys.argv[1]); pairs(U); fonts_all(U)
