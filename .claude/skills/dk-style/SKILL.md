---
name: dk-style
description: Visual styles, elevation, radius, icon style, mesh gradient rules. Use when user asks for a style, look, aesthetic, visual direction, gaya apa, style, minimalis, luxury, brutalist, editorial, swiss, warm organic, bento, glass, dark, or when choosing between 3 directions (aman / beda / berani). Use when picking radius, shadow, gradient, or icon style. Do NOT trigger for palette hex or font pairing alone.
---

# DK Style - Visual System

## Data
- data/styles.csv - 80 styles. Columns: id, name, keywords, best_for, avoid_for, radius, shadow, icon_style, rtl_level, status, description, css_cues, goes_generic_when. `radius` must read `N-Mpx` and `shadow` must contain a word the token builder knows (hard / soft / minimal / border / print); selftest enforces both for active styles, otherwise the style silently falls back to 8-12px.
- data/objects.csv - per product category: signature objects to draw in SVG, pattern, texture, photo placeholder style (`--domain object`). Status: active (default), supplemental (only for explicit variant intent), deprecated (never use, redirect to canonical).

## How To Use
python3 SKILLS/dk-core/scripts/search.py "editorial" --domain style
python3 SKILLS/dk-core/scripts/search.py "luxury dark" --domain style
python3 SKILLS/dk-core/scripts/search.py "editorial" --domain style --rtl full
python3 SKILLS/dk-core/scripts/search.py "dashboard" --domain style --all-styles
- Default output: status=active only (the script filters).
- Supplemental: add --all-styles, only if user explicitly asks variant/system intent (e.g. Ant Design, Carbon).
- Deprecated: always excluded by the script. Never use.

## 3 Directions (Aman / Beda / Berani)
The 3 directions are the product's style_priority in order: 1st = aman, 2nd = beda, 3rd = berani. search.py --design-system -p "<name>" prints all 3 and picks the final by seed (override with --direction aman|beda|berani). MASTER.md records all 3 + final. Pick outside the priority list only if the user asks or the concept clearly needs it (say why).

## Style Rules
- editorial: radius 0-8px, soft layered shadow, linear / custom line-art. Space, typography hierarchy, no neon.
- swiss-grid: radius 0-4px, minimal / border shadow, linear icon. Grid, tabular-nums, precision.
- luxury-dark: radius 0-8px, soft layered + champagne accent, linear / monogram. Deep charcoal + warm mesh, calm motion.
- warm-organic: radius 12-20px, soft warm shadow, duotone / broken. Earthy, friendly, high legibility.
- bento-modular: radius 12-20px, light hover elevation, duotone / broken. Modular cards, dynamic etalase.
- brutalist: radius 0-4px, hard / border shadow, filled / bold. Raw, high contrast, no soft gradient.
- neo-grotesque: radius 4-12px, minimal shadow, linear / duotone. Clean corporate modern.
- minimal: radius 8-16px, soft shadow, linear. Quiet, gallery-like.
- retro-print: radius 4-12px, print texture, duotone. Texture, classic print, no clip-art.
- playful-3d: radius 16-28px, layered colorful, filled / 3d. Only gaming / consumer playful, never fintech/legal.
Full definitions in styles.csv (CSV wins over this summary). Treat radius/shadow as a starting point.

## Depth, radius, gradients (v13: suggestions, not rules)
- Style row radius/shadow are the default. Mixing on purpose is allowed: e.g. rounded app cards + one sharp ticket, soft shadows + one hard-shadow sticker, flat page + one full-bleed dark band. Avoid 4+ unrelated radius values with no reason.
- Gradients: soft mesh / multi-point on hero, header or cards is fine when text contrast passes. Avoid purple-blue "AI" gradient as a default, neon orbs, rainbow.
- Shadow colours: prefer token-mixed colours (color-mix with --color-text) so dark mode follows.
- Assets (patterns, textures, SVG objects, placeholder photos): references/assets.md.

## RTL
Every style row has rtl_level: full (mirrors clean), partial (needs component/motion tweak), caveats (encodes reading direction: kinetic type, LTR timeline, maps). Use --rtl full for Arabic/Hebrew/Persian/Urdu (--rtl partial also allows partial rows). Filter is applied before ranking.

## Failure Handling
If style query returns 0 rows, retry with broader term (minimal instead of minimalist luxury editorial). Never invent a new style name.

## v14 data
- `data/palettes.csv`: 32 palette archetypes (light, dark, saturated, warm-bright grounds) with contrast-checked roles; `auto=0` rows (cream-terracotta) are never picked automatically. `search.py --domain palette`, `--design-system --palette <id>`.
- `styles.csv` columns `css_cues` (what the style looks like in CSS) and `goes_generic_when` (how it turns into a template).
