---
name: dk-revamp
description: Revamp or redesign of an existing website or app from its live URL or saved pages. Use when user asks to revamp, redesign situs, perbarui website, rombak tampilan, situs lama, modernize or redesign an existing website, existing site, keep our brand colours, or gives a URL of their current site to improve. Extracts content, colours, logo and fonts before designing. Do NOT trigger for a brand-new product with no existing site.
---

# DK Revamp v15 - baca situs lama dulu, baru desain

A revamp keeps what customers already recognise (logo, brand colours, real content, working contact paths) and fixes what is wrong (hierarchy, generic look, wrong font for the industry, broken mobile). Designing a revamp from a text brief alone loses the brand. This skill runs BEFORE dk-core step 2.

## Langkah
1. **Scan the existing site** (each important page, at least home):
   `python3 SKILLS/dk-revamp/scripts/sitescan.py https://situs-lama.co.id --out revamp/`
   Writes `site.json`, `CONTENT.md` (nav, heading outline, section text, CTAs, contacts, forms), `BRAND.md` (colour roles, fonts + sizes, logo), `logo.*`, `screenshot-1280.png`, `screenshot-390.png`.
   Blocked / 403 / offline (exit 2): never invent the content. Ask the user once for a saved page (browser Ctrl+S, "Webpage, Complete") or screenshots, run sitescan on the saved HTML (`--static` if no browser), and mark the data `user-provided`. Text read by a fetch tool counts for content only, not for colours or fonts.
2. **Scan 2-5 competitors** (fonts + colours + logo class only):
   `python3 SKILLS/dk-revamp/scripts/sitescan.py https://kompetitor.id --fonts-only --out revamp/competitors/kompetitor.json`
   Blocked -> type what screenshots show (`fontpick.py --competitor "Nama:Heading,Body"`) or fall back to the segment's competitor_pattern (memory-unverified). Fill dk-competitor dimension 5 (typography map).
3. **Decide the font** (dk-typography): `fontpick.py "<brief>" --site revamp/site.json --competitor revamp/competitors/*.json --write design-system/FONT-DECISION.md`. Keep the old font when it fits the segment; replace it when it breaks the rule and write why.
4. **Design system that follows the brand**, run: `python3 SKILLS/dk-core/scripts/search.py "<brief>" --design-system -p "<Name>" --brand revamp/site.json --font-decision design-system/FONT-DECISION.json --persist --tokens both`
   `--brand` builds the palette from the site's own background / text / primary / accent; colours are only shifted when contrast fails, and every shift is written in MASTER.md (the original brand hex stays allowed for the logo and large art). Without a site: `--brand "#1E5EFF,#FFB020"` from the logo or brand guide; if the old colours are unknown add `--revamp` so MASTER.md still says Mode: revamp. `--out` is the folder that will hold design-system/ (passing design-system itself is corrected).
5. **Content inventory**: every section, CTA, contact path and form field in CONTENT.md must have a place in the new page (merge or reorder allowed; dropping one = write why in MASTER.md). Fix typos found on the old site; never add clients, numbers or testimonials that are not in CONTENT.md.
6. **Logo**: use `revamp/logo.*` as is (never redraw or recolour the mark). If only a raster logo exists, size it so it stays sharp (<= its natural width). If there is no logo file, a text wordmark in the heading font is the fallback; say so.
7. Continue with dk-core steps 3-8 (concept, composition, assets, build, audit). Audit adds `shotcheck.py --stress` when the site has or will have English/Arabic versions.

## What to compare in the report (before -> after)
Screenshot old vs new at 1280 and 390, h1/body ratio (BRAND.md sizes), font + reason, palette kept vs adjusted, content coverage (sections, CTAs, contacts), audit codes.

## Revamp checklist
- [ ] sitescan ran (or user-provided pages scanned); data level written in MASTER.md
- [ ] Palette from `--brand`, adjustments listed
- [ ] Font from fontpick with 5 reasons; serif only where the segment allows it
- [ ] Every CONTENT.md section / CTA / contact / form field placed
- [ ] Original logo file used, not redrawn
- [ ] Old-vs-new screenshots side by side
