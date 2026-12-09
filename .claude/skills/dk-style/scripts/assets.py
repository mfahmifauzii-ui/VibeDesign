#!/usr/bin/env python3
"""assets.py - dk-style v17: real imagery for generated pages (the skill used to ship text + SVG only).

  python3 assets.py shot  PAGE.html --selector "#hero-app" --out assets/app-screen.png [--width 390] [--scale 2]
        Render a real product screen/component of YOUR page (or a mock HTML) to PNG. Use it for product shots
        inside hero / case study / mockup frames. Works offline.
  python3 assets.py photo "warung kelontong" --out assets/ --count 3 [--license cc0,by]
        Search Openverse (api.openverse.org, CC0/CC-BY only), download, record author + licence + URL in
        assets/CREDITS.md. Needs internet; on failure exits 2 and says so (never writes fake credits).
  python3 assets.py brief "kasir warung" --sections hero,harga,kisah,penutup
        Print the image brief per section: subject, framing, alt text, 3 prompts for an image generator.
        Use when no photo can be fetched; the user (or an image tool) fills assets/, the page references them.
  python3 assets.py gen "<prompt bahasa Inggris>" --out assets/x.webp [--steps 1-8 | --final]
        Generate gambar lewat Cloudflare Workers AI (flux-1-schnell, jatah gratis 10.000 Neurons/hari).
        Butuh CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN di .env. SATU gambar per panggilan.
        Default = DRAFT (1 step, ~58 Neurons): untuk uji komposisi, tunjukkan ke pengguna dulu. --final (4 step, ~173 Neurons)
        hanya setelah pengguna bilang oke; seed tidak didukung API, jadi komposisi final bisa berbeda dari draft. Hasil dikonversi ke WebP (maks 1600px).
        Dicatat di CREDITS.md sebagai "ilustrasi AI". Jangan untuk foto properti/kamar nyata yang dirilis.
  python3 assets.py check PAGE_DIR
        List every <img>/background url() of the page and whether the file exists and is under 400KB.

Rules (dk-style/references/assets.md section 0): >= 2 real images per page; every >320px section has an anchor;
photos never replace the Signature Visual; always alt text; CREDITS.md for anything not made by you.
"""
import argparse, json, os, re, shutil, sys, urllib.error, urllib.parse, urllib.request
from pathlib import Path


def chrome(p):
    try:
        return p.chromium.launch()
    except Exception:
        for exe in [os.environ.get("DK_CHROME")] + [shutil.which(n) for n in ("google-chrome", "chromium", "chromium-browser", "chrome")] + ["/opt/pw-browsers/chromium"]:
            if exe and Path(exe).exists():
                return p.chromium.launch(executable_path=exe, args=["--no-sandbox"])
    raise RuntimeError("no Chrome/Chromium (set DK_CHROME)")


def cmd_shot(a):
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        print("UNVERIFIED: pip install playwright", file=sys.stderr); return 2
    src = Path(a.page).resolve()
    out = Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = chrome(p)
        pg = b.new_page(viewport={"width": a.width, "height": a.height}, device_scale_factor=a.scale)
        pg.goto(src.as_uri()); pg.wait_for_timeout(1200)
        if a.selector:
            pg.locator(a.selector).first.screenshot(path=str(out), omit_background=a.transparent)
        else:
            pg.screenshot(path=str(out), full_page=a.full)
        b.close()
    print(f"OK {out} ({out.stat().st_size // 1024}KB)")
    return 0


def cmd_photo(a):
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    q = urllib.parse.urlencode({"q": a.query, "license": a.license, "page_size": max(a.count * 3, 6), "mature": "false", "category": "photograph"})
    req = urllib.request.Request("https://api.openverse.org/v1/images/?" + q, headers={"User-Agent": "dk-assets/17"})
    try:
        data = json.load(urllib.request.urlopen(req, timeout=20))
    except Exception as e:
        print(f"BLOCKED: tidak bisa menjangkau Openverse ({str(e)[:100]}). Pakai `assets.py brief` dan minta pengguna menaruh foto di {out}/", file=sys.stderr)
        return 2
    credits = out / "CREDITS.md"
    if not credits.exists():
        credits.write_text("# Kredit gambar\n\n", encoding="utf-8")
    got = 0
    for r in data.get("results", []):
        if got >= a.count:
            break
        if (r.get("width") or 0) < 1000:
            continue
        ext = (r.get("filetype") or "jpg").lower().replace("jpeg", "jpg")
        name = re.sub(r"[^a-z0-9]+", "-", a.query.lower()).strip("-") + f"-{got + 1}.{ext}"
        try:
            urllib.request.urlretrieve(r["url"], out / name)
        except Exception as e:
            print("skip", r.get("url"), str(e)[:60]); continue
        with credits.open("a", encoding="utf-8") as fh:
            fh.write(f"- `{name}`: \"{r.get('title') or a.query}\" oleh {r.get('creator') or 'tidak diketahui'}, lisensi {str(r.get('license')).upper()} {r.get('license_version') or ''}, {r.get('foreign_landing_url')}\n")
        got += 1
        print("OK", out / name)
    if not got:
        print("0 foto cocok; ubah kueri.", file=sys.stderr); return 3
    return 0


def _env(k):
    if os.environ.get(k):
        return os.environ[k]
    for d in [Path.cwd(), *Path(__file__).resolve().parents]:
        f = d / ".env"
        if f.exists():
            for ln in f.read_text(encoding="utf-8").splitlines():
                if ln.startswith(k + "="):
                    return ln.split("=", 1)[1].strip()
    return ""


def _accounts():
    """Daftar akun Cloudflare berurutan: CLOUDFLARE_ACCOUNTS (JSON) atau format lama satu akun."""
    try:
        lst = [x for x in json.loads(_env("CLOUDFLARE_ACCOUNTS") or "[]") if x.get("accountId") and x.get("token")]
        if lst:
            return lst
    except Exception:
        pass
    acc, tok = _env("CLOUDFLARE_ACCOUNT_ID"), _env("CLOUDFLARE_API_TOKEN")
    return [{"label": "Akun 1", "accountId": acc, "token": tok}] if acc and tok else []


def _quota_hit(code, body):
    # shortcut: kode galat jatah habis belum diverifikasi ke dokumentasi; 429 atau 4006/"neurons" dianggap habis
    return code == 429 or '"code":4006' in body.replace(" ", "") or "neurons" in body.lower()


def cmd_gen(a):
    import base64
    accounts = _accounts()
    if not accounts:
        print("BLOCKED: tambahkan akun Cloudflare di Settings > Koneksi (atau isi CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN di .env)", file=sys.stderr); return 2
    model = "@cf/black-forest-labs/flux-1-schnell"
    a.used_steps = 4 if a.final else max(1, min(a.steps if a.steps is not None else int(_env("CLOUDFLARE_IMAGE_STEPS") or 1), 8))
    body = json.dumps({"prompt": a.prompt, "steps": a.used_steps}).encode()
    failover = _env("CLOUDFLARE_FAILOVER") != "0"
    img = None
    for n, ac in enumerate(accounts):
        req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{ac['accountId']}/ai/run/{model}", body,
                                     {"Authorization": f"Bearer {ac['token']}", "Content-Type": "application/json", "User-Agent": "dk-assets/17"})
        label = ac.get("label") or f"Akun {n + 1}"
        try:
            res = json.load(urllib.request.urlopen(req, timeout=90))
            img = base64.b64decode(res["result"]["image"]); print(f"akun dipakai: {label}"); break
        except urllib.error.HTTPError as e:
            txt = e.read().decode()
            if failover and n + 1 < len(accounts) and _quota_hit(e.code, txt):
                print(f"{label}: jatah habis (HTTP {e.code}), pindah ke akun berikutnya", file=sys.stderr); continue
            print(f"GAGAL {label} HTTP {e.code}: {txt[:300]}", file=sys.stderr); return 2
        except Exception as e:
            print(f"GAGAL {label}: {str(e)[:200]}", file=sys.stderr); return 2
    if img is None:
        print("GAGAL: semua akun gagal", file=sys.stderr); return 2
    out = Path(a.out).with_suffix(".webp"); out.parent.mkdir(parents=True, exist_ok=True)
    try:
        import io
        from PIL import Image
        im = Image.open(io.BytesIO(img)).convert("RGB"); im.thumbnail((1600, 1600)); im.save(out, "WEBP", quality=82)
    except ImportError:
        out = out.with_suffix(".jpg"); out.write_bytes(img)  # shortcut: tanpa Pillow tetap JPG, pip install pillow
    cr = out.parent / "CREDITS.md"
    if not cr.exists():
        cr.write_text("# Kredit gambar" + chr(10) * 2, encoding="utf-8")
    with cr.open("a", encoding="utf-8") as fh:
        fh.write(f"- `{out.name}`: ilustrasi AI {"final" if a.final else "DRAFT"} {a.used_steps} step ({model}, Cloudflare Workers AI), prompt: {a.prompt}" + chr(10))
    print(f"OK {out} ({out.stat().st_size // 1024}KB) {'FINAL' if a.final else 'DRAFT'} {a.used_steps} step")
    return 0


def cmd_brief(a):
    secs = [s.strip() for s in a.sections.split(",") if s.strip()]
    print(f"# Brief gambar: {a.topic}\n")
    for s in secs:
        print(f"## {s}\n- Subjek: (orang/objek/tempat nyata di dunia {a.topic}, bukan stok generik; ada tangan, alat, atau konteks)\n- Framing: rasio 4/5 atau 16/10, subjek di sepertiga, ruang kosong untuk teks bila overlay\n- Alt: (kalimat yang menjelaskan isi gambar)\n- Prompt 1: foto dokumenter, {a.topic}, cahaya alami, lensa 35mm, tanpa teks, tanpa logo\n- Prompt 2: close-up tangan/objek utama {a.topic}, depth of field dangkal, warna selaras palet halaman\n- Prompt 3: konteks lingkungan {a.topic}, sudut lebar, aktivitas sungguhan\n- Lisensi: (buatan sendiri / hasil generate / CC-BY: catat di CREDITS.md)\n")
    return 0


def cmd_check(a):
    d = Path(a.dir); bad = 0; n = 0
    for f in list(d.rglob("*.html")) + list(d.rglob("*.css")):
        t = f.read_text(encoding="utf-8", errors="ignore")
        refs = re.findall(r"""<img\b[^>]*?src=["']([^"']+)""", t, re.I) + re.findall(r"""url\(\s*['"]?(?!data:)([^)'"]+)""", t)
        for r in refs:
            n += 1
            if r.startswith(("http", "//")):
                print(f"remote  {f.name}: {r[:70]}"); continue
            p = (f.parent / r.split("?")[0].split("#")[0])
            if not p.exists():
                bad += 1; print(f"MISSING {f.name}: {r}")
            elif p.stat().st_size > 400 * 1024:
                print(f"BIG     {f.name}: {r} ({p.stat().st_size // 1024}KB > 400KB, kompres)")
    print(f"{n} referensi gambar, {bad} hilang")
    return 1 if bad else 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("shot"); s.add_argument("page"); s.add_argument("--selector"); s.add_argument("--out", required=True)
    s.add_argument("--width", type=int, default=1280); s.add_argument("--height", type=int, default=800); s.add_argument("--scale", type=float, default=2)
    s.add_argument("--full", action="store_true"); s.add_argument("--transparent", action="store_true")
    ph = sub.add_parser("photo"); ph.add_argument("query"); ph.add_argument("--out", default="assets"); ph.add_argument("--count", type=int, default=3); ph.add_argument("--license", default="cc0,by")
    g = sub.add_parser("gen"); g.add_argument("prompt"); g.add_argument("--out", required=True); g.add_argument("--final", action="store_true"); g.add_argument("--steps", type=int)
    b = sub.add_parser("brief"); b.add_argument("topic"); b.add_argument("--sections", default="hero,fitur,bukti,penutup")
    c = sub.add_parser("check"); c.add_argument("dir")
    a = ap.parse_args()
    return {"shot": cmd_shot, "photo": cmd_photo, "gen": cmd_gen, "brief": cmd_brief, "check": cmd_check}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
