---
name: dk-core
description: Orchestrator for Design Knowledge v15. Use when user asks to design, build, redesign, mockup, or review any website, landing page, mobile app, dashboard, or product UI. Use when user says buatkan mockup, redesign, design system, landing page, aplikasi, website, or names an industry. Do NOT trigger for pure logo-only, slide-only, or banner-only requests. Do NOT trigger for generic coding without UI.
---

# DK Core - Orchestrator (v15)

Goal: pages that are correct AND memorable. Data (palette, fonts, industry reasoning) comes from the CSVs; composition, signature and assets come from your judgment, guided by the references below. Safe-but-flat is a failure, not a pass.

## Hard Rules
1. Stack: detect from repo or brief; if unknown and it matters, ask once (HTML / React / Next / Flutter / SwiftUI).
2. Never present a 0-result search as data. Retry once with a narrower query or --domain.
3. Base palette + font pair come from search.py, not memory. v14: the design-system output picks a **palette archetype** (dk-style/data/palettes.csv) and a **type voice** (dk-typography/data/voices.csv) per project; use them. Switch with `--palette <id>` / `--voice <id>` to one of the printed alternatives if the concept needs it; `--palette industry` / `--voice industry` only when the brand already owns those colours/fonts. Never fall back to cream + serif + terracotta by habit (scan W9). Tints/shades (color-mix) and one extra accent are fine; say so in MASTER.md.
4. Never use --force without explicit user authorization.
5. v15 fonts: the type voice comes from the segment rule + fontpick scoring (dk-typography). Serif is forbidden for IT/SaaS/fintech apps/health/edtech/gov/automotive and similar segments, conditional (needs `--serif-reason`) for banks, F&B, beauty, campus, nonprofit, creative agency, and allowed for media, law, fashion, hospitality, wedding, premium property, culture. MASTER.md section 5 must carry the 5 written reasons (industri, audiens, pembeda kompetitor, kontinuitas brand, risiko).
6. v15 revamp: when an existing site/app exists (URL, saved pages, screenshots), run **dk-revamp first**: extract content, colours, logo and fonts, then `--brand` so the palette follows the brand. Never design a revamp from the text brief alone.

## Pilih jalur
**Ringkas** (1 screen / 1 component / 1 question, no new brand): read MASTER.md if it exists, else max 2 searches; build; Hard-Fail list + 1 critique round. Say you used Jalur Ringkas.
**Penuh** (new product/brand, multi-section page, multi-screen app, design system):

1. **Brief** - name, industry slug (dk-industry products.csv), platform (web / app 390), primary action, user. Infer what you can. **Existing site?** -> Mode revamp: dk-revamp steps 1-3 now (sitescan site + competitors, fontpick).
2. **Industry + variety** - `search.py "<brief>" --design-system -p "<Name>"` (revamp: add `--brand revamp/site.json --font-decision design-system/FONT-DECISION.json`; competitors without revamp: `--competitor "Name:Heading,Body"`): product, reasoning, landing pattern, 3 style directions, palette archetype (or brand palette) + type voice from the font segment rule, 2 alternatives, the font segment + why. Read the style row's `css_cues` and `goes_generic_when` (`--domain style`).
3. **Concept** - 1-sentence thesis, 3 cliches to avoid, 1 Signature Move (behaviour) and **1 Signature Visual** (below). Competitor research (dk-competitor) only if asked or browsable.
4. **Tokens** - same command + `--persist --tokens both`. Writes design-system/<slug>/MASTER.md + tokens.
5. **Composition** - read `references/recipes.md`. Pick 1 hero/home recipe + 2-4 section/screen recipes; write the codes in MASTER.md. Apply its type scale (display/body >= 4 desktop, >= 2.2 at 390) and the v14 **Pecah ritme** rules: no 3 same-shaped sections in a row, headings left by default, background change every 2-3 sections.
6. **Assets** - read `../dk-style/references/assets.md`. Plan one asset family (pattern + texture + SVG objects + placeholder photos). No section taller than 320px without a visual anchor. v14 §7: no filler illustration (blobs, isometric servers, fake 3-dot windows); for services/B2B the product screens and the client's process are the objects.
7. **Build** - dk-stack rules; dk-ux micro-mechanics: real states (loading/empty/error/success), real calculations, thousand separators, confirmation on risky flows. Glance at the closest example in references/examples/ for level of finish.
8. **Audit** - dk-audit: scan.py (v15: HF8 serif in a forbidden segment) + shotcheck.py (Hard-Fail; `--stress` for long text + RTL when the page is translated or carries Arabic/Hebrew), then the **visual critique round** (tastecheck.py, look at your own screenshots, taste rubric, fix, re-shoot). At least 1 round. Pass = 0 Hard-Fail, rubric >= 8.5, taste >= 9/12, **AI-slop warnings <= 2 W codes and 0 T7** (v14, `../dk-audit/references/slop-patterns.md`).

## Signature Visual (wajib, 1 per page / app)
One distinctive element people would remember and describe ("the page with the answer sheet"). Rules:
- Drawn in SVG/CSS from the industry's own world (receipt, answer sheet, dropper bottle, build log, gate card, queue ticket), not a generic blob or icon.
- Visible in the first screen at 1280 and 390 (app: home screen). Mark it `data-signature="<what>"` so tastecheck.py finds it.
- It carries information too (estimate total, score, balance, next slot), not decoration only.
- Echo its shape language once lower on the page, never more than twice.

## Variety (v14)
`search.py --seed "<name>"` picks aman/beda/berani from the product's style priority (override --direction). The design-system run also picks palette archetype + type voice from the seed, filtered by industry fit, never the auto=0 defaults (cream-terracotta, Fraunces+Inter), never warm ground + serif together, and skips archetypes/voices already used by other MASTER.md files in the same `design-system/` folder. Two projects in one industry should not share hero recipe, signature, palette or voice.

## Style rules are suggestions (v13)
Radius, shadow and icon style from the style row are a starting point. Break them on purpose when the composition needs it (a sharp ticket inside a rounded UI, a hard shadow on one sticker, a full-bleed dark band). Keep: one icon family, contrast, 44px targets, no purple-blue AI gradient default. Raw px for composition/art is fine; put repeated values in tokens.

## Tabs vs Segmented
Tabs = different content panels. Segmented = mode/period in one container. Bottom sheet only for secondary actions.

## Output
MASTER.md + tokens (Penuh) or named tokens (Ringkas); screens with real states; Hard-Fail list + rubric + taste score before/after critique.

## Search commands
SKILLS = folder holding the dk-* skills. One script: `python3 SKILLS/dk-core/scripts/search.py`. Domains: product, color, reasoning, landing (lp), style, typography, fonts, ux, motion, chart, icons, stack, palette, voice (v14), fontcontext (alias segment, v15). Exit 3 = 0 results.
```
python3 SKILLS/dk-core/scripts/search.py "booking bengkel motor" --design-system -p "Garasi Kita" --persist --tokens both
python3 SKILLS/dk-core/scripts/search.py "thousand separator input" --domain ux
python3 SKILLS/dk-core/scripts/search.py "kost booking" --domain landing
python3 SKILLS/dk-core/scripts/search.py --seed "Bank Kita"
python3 SKILLS/dk-core/scripts/search.py "saturated bold" --domain palette
python3 SKILLS/dk-core/scripts/search.py "condensed" --domain voice
python3 SKILLS/dk-core/scripts/search.py "software house konsultan IT" --design-system -p "Nefa Contoh" --competitor "A:Poppins,Poppins" --competitor "B:Montserrat,Open Sans"
python3 SKILLS/dk-core/scripts/search.py "BPR koperasi" --design-system -p "BPR Contoh" --brand "#0B5D4B,#E0A526" --serif-reason "BPR berdiri 1978, nasabah mayoritas pensiunan, logo serif"
```
Revamp: `python3 SKILLS/dk-revamp/scripts/sitescan.py URL --out revamp/`, then `--brand revamp/site.json`. Fonts: `python3 SKILLS/dk-typography/scripts/fontpick.py "<brief>" --site ... --competitor ...`.
After editing CSVs/docs: `python3 SKILLS/dk-core/scripts/selftest.py`. After editing a description: `check_triggers.py` (offline proxy; `--run-claude` where Claude Code is signed in).

## References (load only at that step)
- `references/recipes.md` - web hero/section recipes, app recipes, type scale + rhythm (step 5)
- `../dk-style/references/assets.md` - patterns, textures, SVG objects, placeholder photos, mockup sample data (step 6)
- `../dk-audit/references/critique.md` - taste rubric + critique loop (step 8)
- `../dk-audit/references/slop-patterns.md` - 22 AI-slop patterns, which tool flags each (step 8)
- `references/examples/` - bold finished examples with ALASAN.md (step 7)
- `../dk-revamp/SKILL.md` - revamp of an existing site: sitescan, brand palette, content inventory (step 1)
- `../dk-typography/references/rtl-long-text.md` - long text + RTL rules (step 7-8)
