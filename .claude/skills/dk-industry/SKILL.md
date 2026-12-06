---
name: dk-industry
description: Industry reasoning, product patterns, palettes, landing page patterns, anti-patterns. Use when user names an industry, product type, or business domain: fintech, BPR, e-wallet, paylater, bank syariah, emas digital, PPOB, SaaS, POS, e-commerce, UMKM, batik, skincare, luxury, healthcare, klinik, telemedis, posyandu, edtech, bimbel, pesantren, kampus, hospitality, hotel, restaurant, cafe, katering, umrah, wedding, real-estate, kost, perumahan, automotive, bengkel, motor listrik, agency, editorial, berita, nonprofit, zakat, donasi, consumer app, crypto, gaming, manufacturing, logistics, ekspedisi, legal, local service, laundry, gym, public service, layanan desa, agritech, events, tiket konser, media sosial, dating, streaming musik, OTT, CRM, invoice, inventori, kalender, catatan, habit tracker, meditasi, sleep tracker, pengingat obat, portal pasien, klinik hewan, coworking, daycare, lansia, cybersecurity, password manager, VPN, LMS, flashcard, form builder, e-sign, crowdfunding, forum, lelang, status page, portal developer, dokumentasi, museum, bioskop, maskapai, newsletter, produk digital. Use when choosing palette, palet warna, color for an industry, pola landing page, landing page pattern, section order, or industry-specific UX. Do NOT trigger for generic style or font questions without industry context.
---

# DK Industry - Reasoning + Palettes

## What This Skill Does
Turns an industry slug into a concrete decision: pattern, style priority, color mood, typography mood, key effects, anti-patterns, checklist, signature move type.

## Data Files
- data/products.csv (177 products, 21 categories, 44 Indonesia-focused, 72 added in v16 from ui-ux-pro-max: social, dating, OTT, CRM, invoice, habit/sleep/cycle trackers, cybersecurity, e-sign, LMS, forum, auction, patient portal, ...), colors.csv (1 WCAG-checked palette per product), ui-reasoning.csv (pattern, style priority, moods, anti-patterns, checklist), landing.csv (35 landing patterns, domain `landing`/`lp`). --design-system prints all of them for the picked product.

## How To Use
1. Map user brief to ONE slug in products.csv. If no exact match, pick closest parent and say so. Never invent a new slug.
2. Run search to get the row:
python3 SKILLS/dk-core/scripts/search.py "fintech banking" --domain product
python3 SKILLS/dk-core/scripts/search.py "fintech banking" --domain reasoning
python3 SKILLS/dk-core/scripts/search.py "fintech banking" --design-system -p "Bank Kita"
python3 SKILLS/dk-core/scripts/search.py "clinic" --domain color
python3 SKILLS/dk-core/scripts/search.py "umrah package" --domain landing
python3 SKILLS/dk-core/scripts/search.py "calculator loan" --domain lp
3. Use returned row verbatim for pattern, style_priority (ordered), color_mood, anti_patterns, checklist.
4. Base palette comes from colors.csv for that slug (one per product). Tints/shades and one extra accent are allowed (dk-core Hard Rule 3); keep contrast passing.
5. Single-word queries (e.g. "fintech") tie across sub-types. Use 2+ words (industry + sub-type) or the slug.

## Decision Rules
- Fintech / BPR / Investment: Trust > decoration. No neon, no playful rounded fonts on money, no gamification on serious actions. Currency must use tabular-nums + thousand separator. Always show fee/interest/tax clearly.
- E-commerce: Image ratio locked (4/5 or 1/1). Cart must calculate live: qty +/- updates subtotal + shipping. No discount popup covering first screen.
- Healthcare: Calm, high legibility, clear emergency info, no fear-mongering. Booking must show doctor, schedule, cost upfront.
- Luxury: Space, restraint, no discount badge / countdown, no bouncy spring. Transitions calm: cubic-bezier(0.16, 1, 0.3, 1).
- Hospitality: Real photos drive bookings. No stock-only hero. Show room, surroundings, price clarity.
- Edtech: Progress visible and honest. No fake streaks. Empty state must give next action.
- Crypto/Web3: Show risk + fees + network clearly. No hype like 10x. No fake APY without source.
- Syariah / Islamic (bank syariah, zakat, umrah, pesantren): name the akad or license correctly, Arabic text only where meaningful, no generic mosque/crescent clip-art. Show the license (OJK/DPS, BAZNAS/LAZ, PPIU) with a way to check it.
- Public Service: plain language, requirements checklist before any form, no login wall for information, large text and high contrast for all ages.
- Indonesian market in general: Rupiah with thousand separator (1.000.000), WIB/WITA/WIT where time matters, WhatsApp as a real channel (prefilled message), QRIS/VA/e-wallet payment, COD where relevant. Mockups may show sample BPOM/halal/izin numbers if labelled "contoh"; real products show the real number.
- Legal: No gavel/clip-art cliche. Language firm but understandable. Consultation must state next step + confidentiality.

## Signature Move Types (Pick ONE)
From ui-reasoning.csv: live calculator, variant+cart drawer, filter+estimator, practice-area navigator, collection/material switcher, prompt/output comparator, syllabus explorer, availability/booking summary, etc. A Signature Move must be INTERACTIVE and change output when user changes input. A static hero is NOT a Signature Move.

## Landing Page Pattern
Use the landing row as a section checklist (what must be covered), not as layout: layout comes from dk-core references/recipes.md. Keep the product's signature move inside the hero or right after it. Check `avoid` and `id_market_notes` before building.

## Completeness
Every product row lists completeness_required. For apps, that includes account screens (see dk-ux). For web, that includes FAQ, pricing/terms clarity, contact, next-step CTA.

## Failure Handling
- If search returns 0 rows: report miss, retry with parent industry (e.g. healthcare instead of dental clinic luxury). Do NOT invent a product row.
- If user asks for industry not in CSV: use closest row + flag gap in MASTER.md as TODO: add product row. Do NOT hallucinate palette.
