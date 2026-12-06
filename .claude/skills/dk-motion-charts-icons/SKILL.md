---
name: dk-motion-charts-icons
description: Motion presets, chart types, and icon system. Use when user asks for animation, motion, GSAP, transition, easing, chart, grafik, dashboard chart, bar chart, line chart, donut, or icons, ikon apa, icon pack, Lucide, Phosphor. Use when building dashboards, data screens, or animated interactions. Do NOT trigger for static layout alone.
---

# DK Motion + Charts + Icons

## Data
- data/motion.csv - 48 GSAP presets (20 v14 + 15 from ui-ux-pro-max + 13 written for VibeDesign: press, error shake, check draw, pull-to-refresh, swipe-dismiss, FLIP, text reveal, marquee, magnetic, dropdown, switch, reorder, scroll progress). Columns: id, name, tier, gsap_code, css_fallback, do, dont, performance_note. Tier: Subtle / Standard / Complex.
- data/motion-sets.csv - which presets each tier uses per role (reveal, list, hover, press, page, state, ambient, signature, reduced) and which product categories belong to which tier. `search.py --design-system` reads it and writes the chosen set to MASTER.md section 9; `--domain motionset` lists it.
- data/charts.csv - 25 chart types. Columns: id, chart_type, best_for, avoid_for, encoding_rules, interaction.
- data/icons.csv - 112 curated icons. Columns: id, name, phosphor_name, lucide_name, style, use_for. Style must match style row (linear/duotone/broken/filled).

## Motion
python3 SKILLS/dk-core/scripts/search.py "fade slide" --domain motion
(--domain gsap still works as an alias.)
python3 SKILLS/dk-core/scripts/search.py "card hover" --domain motion

### Rules
- The tier comes from motion-sets.csv by product category (design-system prints it): Subtle for fintech/healthcare/legal and similar, Standard for SaaS/e-commerce/edtech and the rest, Complex for gaming/events/agency (one cinematic moment per page).
- **Motion is mandatory in every generated page** (v16): every preset in MASTER.md section 9 must exist in the page. A single HTML file has no GSAP, so implement with CSS `transition`/`@keyframes` + a small `IntersectionObserver`, using `css_fallback` as the guide and `gsap_code` as the reference for values. scan.py HF9 fails a page with fewer than 3 transitions, no entrance animation, or no `prefers-reduced-motion` block.
- Animate transform / opacity ONLY. Never animate layout props (width/height/top/left) for performance.
- Respect prefers-reduced-motion: provide reduced version, no parallax / no auto-play heavy motion.
- Duration: 150-300ms for UI feedback, 300-500ms for view transitions. Never 1000ms+ for button feedback.
- Easing: Use token easing. Default calm: cubic-bezier(0.16, 1, 0.3, 1). Never bouncy spring for luxury/fintech/legal.
- GSAP snippet in CSV includes framework notes + Do/Dont + performance notes. Use it, do NOT write GSAP from memory.

### Tiers
- Subtle: Fade, slight slide 8-12px, soft scale 0.98-1.0. For data, finance, health.
- Standard: Slide + fade, staggered cards 40-60ms, hover lift 2-4px. For SaaS, e-commerce, edtech.
- Complex: Playful, 3D tilt, playful stagger. Only gaming / consumer playful.

## Charts
python3 SKILLS/dk-core/scripts/search.py "trend over time" --domain chart
python3 SKILLS/dk-core/scripts/search.py "comparison" --domain chart

### Rules
- Trend over time: Line / area chart. X = time, Y = value. Never use pie for trend.
- Comparison: Bar chart (horizontal if labels long). Never use 3D bar.
- Part-to-whole: Donut (max 5 slices) + legend + values. Never pie with 8+ slices.
- Distribution: Histogram / box. Never donut for distribution.
- Encoding: Color NOT sole encoding. Use labels + values + pattern. Donut/bar must show numbers, not just color.
- Interaction: Hover tooltip with exact value + date. Filter must update chart + table together.
- Accessibility: Chart needs data table alternative or aria-label summary. Choropleth needs legend + NOT color-only.

## Icons
python3 SKILLS/dk-core/scripts/search.py "transfer" --domain icons
python3 SKILLS/dk-core/scripts/search.py "wallet" --domain icons

### Rules
- Never use emoji as icons. Use SVG: Phosphor / Lucide (web) / SF Symbols (iOS) / Material Symbols (Android).
- One family per context. Do NOT mix linear + filled + duotone randomly in same nav.
- Style must match style row: editorial -> linear, warm-organic -> duotone/broken, brutalist -> filled/bold, luxury -> linear/monogram.
- No tonal circle for every icon. Do NOT wrap every menu icon in identical tonal circle with same thin linear line. Vary by context: nav active = filled, nav inactive = linear, primary action = filled.
- Touch + Label: Icon-only button MUST have aria-label. Icon + label for nav, NOT icon alone for ambiguous actions.
- Custom SVG: Allowed for thematic illustration, but forbid Corporate Memphis with broken proportions.
