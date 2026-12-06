---
name: dk-tokens
description: Design tokens, MASTER.md persistence, and token export. Use when user asks for design system, tokens, MASTER.md, sistem desain, token, warna + font + spacing, or when starting a new project that needs a persisted design system. Use when converting palette + style + typography into CSS variables or DTCG JSON. Do NOT trigger for one-off color questions.
---

# DK Tokens - Design System + Persist

## What This Skill Does
Turns retrieved palette + style + typography into a single source of truth, then persists it so later pages reuse the same tokens.

## Token layers
Seed (CSV values) -> role (color.primary, color.surface, color.text...) -> component (button.primary.bg = color.primary). Use tokens for colours and values that repeat. One-off composition values (positions, art sizes, rotations, SVG coordinates) may be raw (dk-audit reports them as TK advice, not a fail).

## Commands
python3 SKILLS/dk-core/scripts/search.py "SaaS dashboard" --design-system -p "MyApp" --tokens both
python3 SKILLS/dk-core/scripts/search.py "SaaS dashboard" --design-system -p "MyApp" --persist --tokens both --preview
python3 SKILLS/dk-core/scripts/search.py "SaaS dashboard" --design-system -p "MyApp" --persist --page "dashboard"

--tokens dtcg|css|both, --preview, --persist and --page all require --design-system (the script errors otherwise).
--persist writes each file (MASTER.md, tokens.json, tokens.css, preview.html) only if that file does not exist yet, so adding --tokens later still writes the missing token files. --out <folder> changes where design-system/ goes (default: current folder).
tokens.css/tokens.json also hold dimensions: --space-1..32 (4-128px), --text-xs..6xl (12-112px), v13 --text-display / --text-display-app (clamp), --leading-display, --tracking-display, --section-y, --block-gap, --group-gap, --radius-sm/control/card (from the style row's radius range), --tap-min 44px, --content-max, --app-max, --shadow-1/2 (from the style row's shadow word, colour mixed from --color-text), --border-w. preview.html passes dk-audit scan.py + shotcheck.py itself.
Tokens include on-primary / on-cta, chosen by WCAG contrast among white, palette text and palette background, never hard-coded.
"fintech dashboard" matches saas-b2b-dashboard, not a fintech row: check the slug the script prints before persisting.

## Persist Structure
design-system/
  myapp/
    MASTER.md
    preview.html
    tokens.json
    tokens.css
    pages/dashboard.md

Hierarchical retrieval: When building a page (e.g. Checkout), first check design-system/<slug>/pages/checkout.md. If exists, its rules OVERRIDE Master. If not, use Master exclusively. Never merge both silently.
Safety: existing files are skipped unless --force is passed AND the user explicitly authorized it. Read the existing file before regenerating.

## MASTER.md Template (Required Blocks)
1. Ringkasan & Asumsi (industry, style, seed, goal, 3-second question, assumptions)
2. Konsep + Signature Move + Signature Visual + resep komposisi (thesis, 3 cliches, 1 move, 1 visual, recipe codes, anti-scope)
3. Kontrak Token 4 Lapis (base, density, theme/mesh, Lapis 1-4, tabs vs segmented, icon + radius)
4. Palet + Kedalaman (4 surfaces + elevation/shadow, with hex from CSV)
5. Tipografi (display, body, mono, scale, tabular-nums, font_pair_id)
6. Struktur Layar + Kelengkapan Menu (incl. Profile: PIN/password, FAQ, S&K, Privacy, Log Out)
7. UX Micro-Mechanics + State Map (input format, picker, validation, loading/empty/error/success)
8. Copy + Aset (headline, CTA, micro-reassurance, icon style, asset family from dk-style references/assets.md)
9. Motion + Verifikasi (0 Hard-Fail, rubric >= 8.5, taste >= 9/12 after critique round)
