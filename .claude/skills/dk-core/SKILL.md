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
**Penuh** (new product/brand, multi-section page, multi-screen app, design system). Tiap langkah punya keluaran yang diperiksa; melewatkannya = gagal di `scan.py` (HF9-HF12) atau di pemeriksaan server.

0. **Skill trace (wajib, tidak boleh dilewati)** - panggil tool Skill untuk SEMUA ini sebelum menulis halaman: dk-core, dk-competitor, dk-industry, dk-style, dk-typography, dk-ux, dk-motion-charts-icons, dk-stack, dk-tokens, dk-audit (+ dk-revamp bila situs lama ada). Baca referensinya di langkah yang menyebutnya. Menyebut skill di jawaban tanpa memanggilnya tidak dihitung.
1. **Brief** - name, industry slug (dk-industry products.csv), platform (web / app 390), primary action, user. Infer what you can. **Existing site?** -> Mode revamp: dk-revamp steps 1-3 now (sitescan site + competitors, fontpick).
2. **Riset (dk-competitor, wajib, rinci; v17: AMATI, jalankan `dk-competitor/scripts/observe.py`)** - minimal 3 kompetitor nyata di industri yang sama (cari lewat WebSearch, buka lewat WebFetch / `sitescan.py URL --fonts-only`). Per kompetitor isi 4D + tipografi + tingkat sumber di `RESEARCH.md` (Pain Point spesifik, User Flow langkah demi langkah, UI Craft, UX Micro-Mechanics, Typography). Tambah bagian Suara pengguna (>= 3 keluhan bersumber URL). Akhiri dengan peta pembeda: 3 klise + 2 celah + peta tipografi. `scan.py` HF12 sekarang menuntut bukti observasi (folder Evidence berisi evidence.json + screenshot) untuk >= 2 kompetitor. Tidak bisa dibuka = turunkan tingkat sumber (user-provided / memory-unverified) dan tulis; jangan mengarang angka. `scan.py` HF12 gagal bila RESEARCH.md kosong atau kurang dari 3 kompetitor.
3. **Industry + variety + tokens** - `search.py "<brief>" --design-system -p "<Name>" --persist --tokens both --out <folder project>` (revamp: add `--brand revamp/site.json --font-decision design-system/FONT-DECISION.json`; competitors without revamp: `--competitor "Name:Heading,Body"`). Script memilih product, reasoning, landing pattern, 3 style directions, palet + suara tipe, **resep komposisi, preset motion, aturan UX, dan objek aset** lalu menuliskannya ke MASTER.md. Read the style row's `css_cues` and `goes_generic_when` (`--domain style`).
4. **Konsep** - isi semua `(isi ...)` di MASTER.md bagian 2: thesis 1 kalimat, 3 klise dan 2 celah (dari RESEARCH.md), Signature Move, **1 Signature Visual**, anti-scope. `scan.py` HF10 gagal selama masih ada `(isi`.
5. **Komposisi** - v17: urutan section, konten, dan layout diturunkan dari RESEARCH.md (pola kompetitor + keluhan pengguna), dicatat sebagai >= 3 baris `Keputusan ... <- bukti: ...` di MASTER.md bagian 2 (HF13). Resep dari script hanyalah cadangan: ganti/buang bila riset menunjuk bentuk lain, jangan jadi 3 kartu/3 langkah seragam karena resepnya begitu. Resep sudah dipilih script (hero + 3 bagian + S8, dan beranda/layar app bila relevan). Baca deskripsinya di MASTER.md bagian 2 dan `references/recipes.md` (skala tipografi + **Pecah ritme**). Boleh mengganti resep hanya dengan alasan tertulis; tidak ada tiga bagian berbentuk sama berturut-turut.
6. **Assets** - read `../dk-style/references/assets.md`. v17: halaman wajib punya gambar nyata (HF14, min 2): screenshot produk hasil render (`dk-style/scripts/assets.py shot`), foto berlisensi (`assets.py photo`, kredit di CREDITS.md) atau foto dari pengguna (`assets.py brief`). Pakai objek dan pola yang disarankan MASTER.md bagian 8; satu keluarga aset; no section taller than 320px without a visual anchor; no filler illustration (v14 §7).
7. **Build** - dk-stack rules; dk-ux: terapkan SEMUA aturan UX yang tercantum di MASTER.md bagian 7 (real states, real calculations, thousand separators, konfirmasi alur berisiko). **Motion wajib**: terapkan preset di MASTER.md bagian 9 dengan CSS `transition`/`@keyframes` + `IntersectionObserver` kecil (halaman HTML mandiri, tanpa GSAP eksternal), hanya transform/opacity, plus blok `@media (prefers-reduced-motion: reduce)`. Setiap tombol/kartu interaktif punya hover/press/focus state bergerak; hero punya gerak masuk; Signature Visual bergerak bermakna. `scan.py` HF9 gagal bila tidak ada. Glance at the closest example in references/examples/ for level of finish only; jangan menyalin komposisinya.
8. **Audit** - dk-audit: scan.py (HF1-HF14, v16/v17 gerbang proses + bukti) + shotcheck.py (Hard-Fail; `--stress` for long text + RTL when the page is translated or carries Arabic/Hebrew), then the **visual critique round** (tastecheck.py, look at your own screenshots, taste rubric, fix, re-shoot). At least 1 round. Pass = 0 Hard-Fail, rubric >= 8.5, taste >= 9/12, **AI-slop warnings <= 2 W codes and 0 T7** (v14, `../dk-audit/references/slop-patterns.md`).

Tabel gerbang (apa yang memeriksa tiap langkah): 0 = server/Skill trace | 2 = HF12 | 4 = HF10 + HF11 | 5 = T7/HF2 | 7 = HF9 + HF5 | 8 = HF1-HF8 + taste.

## Signature Visual (wajib, 1 per page / app)
One distinctive element people would remember and describe ("the page with the answer sheet"). Rules:
- Drawn in SVG/CSS from the industry's own world (receipt, answer sheet, dropper bottle, build log, gate card, queue ticket), not a generic blob or icon.
- Visible in the first screen at 1280 and 390 (app: home screen). Mark it `data-signature="<what>"` so tastecheck.py finds it.
- It carries information too (estimate total, score, balance, next slot), not decoration only.
- Echo its shape language once lower on the page, never more than twice.

## Variety (v14)
`search.py --seed "<name>"` picks aman/beda/berani from the product's style priority (override --direction). The design-system run also picks palette archetype (32) + type voice from the seed, filtered by industry fit, never the auto=0 defaults (cream-terracotta, Fraunces+Inter), never warm ground + serif together, and the hero/section recipes (43) by category fit with distinct shapes. Two projects in one industry may look alike; what must hold is that each fits its industry. Skips archetypes/voices already used by other MASTER.md files in the same `design-system/` folder (history, only when they share that folder).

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
python3 SKILLS/dk-core/scripts/search.py "hero" --domain recipe
python3 SKILLS/dk-core/scripts/search.py "software house konsultan IT" --design-system -p "Nefa Contoh" --competitor "A:Poppins,Poppins" --competitor "B:Montserrat,Open Sans"
python3 SKILLS/dk-core/scripts/search.py "BPR koperasi" --design-system -p "BPR Contoh" --brand "#0B5D4B,#E0A526" --serif-reason "BPR berdiri 1978, nasabah mayoritas pensiunan, logo serif"
```
Revamp: `python3 SKILLS/dk-revamp/scripts/sitescan.py URL --out revamp/`, then `--brand revamp/site.json`. Fonts: `python3 SKILLS/dk-typography/scripts/fontpick.py "<brief>" --site ... --competitor ...`.
After editing CSVs/docs: `python3 SKILLS/dk-core/scripts/selftest.py`. After editing a description: `check_triggers.py` (offline proxy; `--run-claude` where Claude Code is signed in).

## References (load only at that step)
- `data/recipes.csv` (43 recipes: hero H1-H12, section S1-S19, app M1-M12; `--domain recipe`) and `references/recipes.md` - type scale + rhythm principles (step 5)
- `../dk-style/references/assets.md` - patterns, textures, SVG objects, placeholder photos, mockup sample data (step 6)
- `../dk-audit/references/critique.md` - taste rubric + critique loop (step 8)
- `../dk-audit/references/slop-patterns.md` - 22 AI-slop patterns, which tool flags each (step 8)
- `references/examples/` - bold finished examples with ALASAN.md (step 7)
- `../dk-revamp/SKILL.md` - revamp of an existing site: sitescan, brand palette, content inventory (step 1)
- `../dk-typography/references/rtl-long-text.md` - long text + RTL rules (step 7-8)
