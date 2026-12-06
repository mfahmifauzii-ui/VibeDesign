---
name: dk-typography
description: Font decision, pairings, type scales, Google Fonts, RTL and long-text typography. Use when user asks for font, typography, font apa, tipografi, ganti font, heading font, pairing, serif atau sans, font kompetitor, or when choosing display/body/mono fonts. Use when needing Google Fonts URL or CSS import, Arabic/Hebrew RTL text, or text that must survive long translations. Do NOT trigger for color or layout alone.
---

# DK Typography v15 - font yang tepat sasaran, bukan sekadar cocok

A font is right when it hits four targets at once: the **industry** (what the category needs to signal), the **audience** (who must read it, on what screen), the **competitors** (how to stand apart from them) and the **brand that already exists** (what customers already recognise). A logo is only one signal. Never pick by style habit.

## Rule 1 - serif must be earned (v15)
`data/font-context.csv` gives every industry segment (39, every product maps to one) a serif policy:
- **forbidden** - software house / IT consulting, SaaS, devtools, AI, fintech apps, e-commerce, healthcare, edtech, government, automotive, logistics, gaming... Serif headings fail the audit (`scan.py` HF8).
- **conditional** - bank/BPR, syariah, F&B, beauty, school/campus, nonprofit, creative agency... A serif may win only with a written reason (`--serif-reason "..."`, >= 20 chars, e.g. "BPR since 1978, nasabah mostly retirees, logo is serif"). Without it `scan.py` warns W12.
- **allowed** - media/news, law firm/notary, fashion/luxury, hotel/villa/fine dining, wedding, premium property, museum/culture. Still scored like any other class; serif is never automatic.
Each row also lists forbidden classes (rounded for IT, techno for clinics...), the target tone, the default audience and the usual competitor fonts.

## Rule 2 - decide with fontpick.py, write the 5 reasons
```
python3 SKILLS/dk-typography/scripts/fontpick.py "software house konsultan IT" -p "Nama"
python3 SKILLS/dk-typography/scripts/fontpick.py "jasa aplikasi" --site revamp/site.json --competitor revamp/competitors/a.json --competitor revamp/competitors/b.json --write design-system/FONT-DECISION.md
python3 SKILLS/dk-typography/scripts/fontpick.py "klinik gigi" --existing "Poppins,Poppins" --audience lansia
python3 SKILLS/dk-typography/scripts/fontpick.py "BPR koperasi" --serif-reason "BPR berdiri 1978, nasabah mayoritas pensiunan, logo serif"
python3 SKILLS/dk-typography/scripts/fontpick.py --list-segments
```
It scores every type voice (`data/voices.csv`, 38) plus the brand's current fonts on: **industri** (allowed class + tone), **audiens** (body legibility; `lansia`, `anak`, `teknis`, `b2b`, `premium`, `umum`), **pembeda** (same family/class as competitors is penalised, an allowed class no competitor uses is rewarded), **kontinuitas** (keep or evolve the existing font when it fits; logo class +4 only), **risiko** (AI-default fonts Inter/Poppins/Roboto/Fraunces/Playfair -10, very common -4). Output: top 3, the winner's 5 written reasons, the excluded list with the rule that excluded each.
Copy the 5 reasons into MASTER.md section 5 (`--design-system` writes them for you). Changing the font later = add `- Font-change-reason: ...` in MASTER.md, else `scan.py` warns W13.

## Where the inputs come from
1. **Existing site** (revamp): `dk-revamp/scripts/sitescan.py URL --out revamp/` reads the computed heading/body fonts, sizes, colours, logo. Keep the old font when it fits the segment and is not an AI default; replace it when it breaks the rule (e.g. serif on IT) and say so.
2. **Competitors** (2-5): `sitescan.py URL --fonts-only --out revamp/competitors/<name>.json`, or type `--competitor "Name:Heading,Body"` from screenshots. Blocked site -> use the segment's `competitor_pattern` (marked memory-unverified). Write the competitor type map in MASTER.md section 2 (dk-competitor dimension 5).
3. **Logo**: wordmark class if readable (sitescan guesses it from SVG text). Never copy the logo font into headings just because it is the logo.
4. **No site, no logo**: guess the segment from the brief; fontpick still applies the cocok/dilarang table.

## Data
- `data/font-context.csv` - 39 segments: keywords, products, serif policy, allowed/forbidden classes, tone, audience_key, competitor_pattern, differentiate, reason.
- `data/voices.csv` - 38 voices (v14 16 + 22 new: Geist, Plex, Mona, Red Hat, Sora/Manrope, Onest, Chivo, Lexend/Atkinson, Public Sans, techno, sport, news serif, legal serif, luxury, beauty, F&B, fashion, Latin+Arab, Hedvig, Albert, Urbanist...). Columns add `class`, `tone`, `styles` (style ids from dk-style it suits), `alt_heading` (2 same-class swaps), `rtl_font`. `fraunces-default` stays `auto=0`.
- `data/google-fonts.csv` - 206 Google Fonts (from 125). Columns: family, category, **class** (17: neo-grotesk, grotesk-character, geometric, humanist, rounded, condensed, wide, techno, mono, slab, serif-text, serif-display, didone, serif-inscription, display-heavy, script, pixel), **tone**, weights, **subsets** (arabic, hebrew, vietnamese...), license, **body_ok**, **commonness** (2 = AI default, 1 = very common), best_for. Category, weights, subsets and license come from Google Fonts metadata (google-font-metadata 6.x); class/tone are curated.
- `data/typography.csv` - 51 legacy industry pairings (`--voice industry`); v15 gates them too: a serif pairing in a segment that does not allow it is replaced by the top fontpick voice.
- Search: `--domain fonts` (class/tone searchable), `--domain voice` (finds voices by style id in `styles`), `--domain fontcontext` (alias `segment`).
```
python3 SKILLS/dk-core/scripts/search.py "neo-grotesk teknis" --domain fonts
python3 SKILLS/dk-core/scripts/search.py "swiss-grid" --domain voice
python3 SKILLS/dk-core/scripts/search.py "software house" --domain segment
python3 SKILLS/dk-core/scripts/search.py "arabic" --domain fonts
```

## Pairing rules
- Display: 1 family for headings, legible at 32-56px desktop, 28-36px mobile. Display-only fonts (`body_ok=0`: Anton, Bebas, Unbounded, Darker Grotesque, Instrument Serif...): headings only.
- Body: 1 family, 16-18px, line-height 1.5+ for long text, healthcare, fintech.
- Mono: numbers, codes, amounts, OTP, account numbers; `font-variant-numeric: tabular-nums` for money and tables.
- Scale: 12/14/16/20/24/32/40/56/80/112; display/body >= 4 desktop, >= 2.2 at 390.
- Weights: heading 600-700 (or 400 for display faces that have only 400), body 400-500. Import only weights the font has (voices.csv css_import already does).
- `font-display: swap`; fallback by category (tokens.css does it).

## RTL and long text
Read `references/rtl-long-text.md` when the page will be translated, carries Arabic/Hebrew, long Indonesian compounds, long emails or big Rupiah amounts. Test with `shotcheck.py --stress` (codes LONG, RTL).

## Failure handling
- fontpick exit 3 (no segment): run `--list-segments`, pass `--segment <id>`. Never guess a font.
- A font not in google-fonts.csv (e.g. a licensed brand font found by sitescan): fontpick marks it unverified; keep it only if the brand owns the licence, write that in MASTER.md.
