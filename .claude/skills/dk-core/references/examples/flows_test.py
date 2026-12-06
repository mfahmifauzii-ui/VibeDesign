"""Flow test for the v13 reference examples. python3 flows_test.py [--out shots/]
Exit 0 = pass, 1 = a flow failed, 2 = no browser (UNVERIFIED)."""
import os, shutil, sys, pathlib, tempfile
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print("UNVERIFIED: Playwright not installed"); sys.exit(2)
B = pathlib.Path(__file__).resolve().parent
EXE = next((e for e in [os.environ.get("DK_CHROME")] + [shutil.which(n) for n in ("google-chrome", "chromium", "chromium-browser", "chrome")] if e), None)
res = []
def ok(name, cond, info=""):
    res.append(cond); print(("PASS " if cond else "FAIL ") + name + (" :: " + info if info else ""))
with sync_playwright() as p:
    try:
        br = p.chromium.launch()
    except Exception:
        if not EXE:
            print("UNVERIFIED: no Chrome/Chromium"); sys.exit(2)
        br = p.chromium.launch(executable_path=EXE)
    pg = br.new_page(viewport={"width": 390, "height": 844})
    pg.on("pageerror", lambda e: ok("no JS error", False, str(e)))
    pg.goto((B / "pekan-musik/index.html").as_uri()); pg.wait_for_timeout(200)
    ok("musik: default dua malam total", pg.inner_text("#s-total") == "Rp294.000", pg.inner_text("#s-total"))
    pg.click("#q-plus"); pg.click("#q-plus")
    ok("musik: 3 tiket all-in", pg.inner_text("#s-total") == "Rp882.000" and pg.inner_text("#stub-total") == "Rp882.000", pg.inner_text("#s-total"))
    pg.click("#q-plus"); ok("musik: batas 4 tiket", pg.is_disabled("#q-plus") and "Maksimal" in pg.inner_text("#buy-err"))
    ok("musik: tier habis disabled", pg.is_disabled("input[value=tepi]"))
    pg.click("#tab-min"); ok("musik: tab Minggu", pg.is_visible("#day-min") and not pg.is_visible("#day-sab"))
    pg.click("#checkout"); ok("musik: dialog total", "Rp1.176.000" in pg.inner_text("#dlg-sum"))
    pg.click("#dlg-pay"); ok("musik: validasi nama", "nama" in pg.inner_text("#f-err").lower())
    pg.fill("#f-name", "Rina"); pg.fill("#f-mail", "rina@contoh.id"); pg.click("#dlg-pay"); pg.wait_for_timeout(800)
    ok("musik: sukses dengan kode", "PMPK-" in pg.inner_text("#done-text"))
    pg.goto((B / "kucek-app/index.html").as_uri()); pg.wait_for_timeout(200)
    pg.click("[data-nav=pesan]"); ok("kucek: estimasi 5 kg reguler", pg.inner_text("#est") == "Rp40.000")
    pg.click("input[name=svc][value='14000']", force=True); pg.click("#kg-plus")
    ok("kucek: kilat 6 kg", pg.inner_text("#est") == "Rp84.000", pg.inner_text("#est"))
    pg.click("#p-go"); ok("kucek: wajib pilih slot", "waktu" in pg.inner_text("#p-err"))
    pg.click("input[name=slot] >> nth=0", force=True); pg.click("#p-go"); ok("kucek: sheet konfirmasi", pg.is_visible("#sheet") and "Rp84.000" in pg.inner_text("#sh-sum"))
    pg.click("#sh-yes"); pg.wait_for_timeout(700); ok("kucek: sukses", pg.is_visible("#ok"))
    pg.click("[data-nav=riwayat]"); pg.click(".f[data-f=proses]")
    ok("kucek: filter diproses", pg.locator("#list li:visible").count() == 1)
    pg.click("[data-nav=profil]"); ok("kucek: profil + keluar", pg.is_visible("#logout"))
    br.close()
print(f"{sum(res)}/{len(res)} pass"); sys.exit(0 if all(res) else 1)
