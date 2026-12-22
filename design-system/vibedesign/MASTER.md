# MASTER.md - VibeDesign

> Design system UI aplikasi VibeDesign (graphite-lime + Geist). Hex/font diubah hanya dengan alasan tertulis di file ini (bagian 4/5).

## 1. Ringkasan & Asumsi
- Project: VibeDesign
- Product: SaaS - AI Tool (saas-ai-tool) | Category: SaaS
- Decision profile: Prompt clarity, trust
- 3-second question: Apa yang AI ini bisa lakukan untuk gue?
- Primary action: Coba prompt + lihat output
- Regulation / trust: AI transparency, data use
- Serif-policy: forbidden
- Serif-reason: -
- Mode: baru
- 3 directions (from style_priority):
  - aman: editorial
  - beda: swiss-grid
  - berani: neo-grotesque
- Final direction: berani -> Neo Grotesque (neo-grotesque) - radius 4-12px, shadow Minimal, icon linear

## 3. Kontrak Token 4 Lapis
- Lapis 1 Seed: primary #D4FF3A, secondary #2A2F2B, cta #D4FF3A
- Lapis 2 Map: seed.primary -> color.brand, seed.background -> color.background
- Lapis 3 Alias: color.primary, color.on-primary, color.background, color.surface, color.text, color.text-muted, color.border, color.success, color.warning, color.error
- Lapis 4 Component: button.primary.bg = color.primary, button.primary.text = color.on-primary, card.bg = color.surface, input.border = color.border
- Icon + radius: linear + 4-12px
- Dimensi (di tokens.css): --space-1..32 (4-128px), --text-xs..6xl (12-112px), --text-display (clamp, v13), --section-y/--block-gap/--group-gap (ritme v13), --radius-sm/control/card 4/8/12px dari radius style, --tap-min 44px, --shadow-1/2 dari shadow style (Minimal). Pakai var() untuk nilai yang berulang; px mentah untuk komposisi/seni boleh (saran TK).

## 4. Palet + Kedalaman
- Primary #D4FF3A | Secondary #2A2F2B | CTA #D4FF3A
- Background #111312 | Surface #1B1E1C | Border #2E3330
- Text #F2F5F0 / Muted #A3ABA5
- Success / Warning / Error: #12B76A / #F79009 / #F04438
- Notes: v14 archetype graphite-lime: Gelap grafit dengan aksen lime elektrik. Developer, performa, malam. (industry palette kept for success/warning/error)
- Industry palette (for reference): primary #1C1917, cta #7C3AED, background #FAF7F2. Use it instead (--palette industry) only if the brand already owns those colours.
- Contrast (WCAG, computed):
  - text/background: 16.96 OK
  - text/surface: 15.29 OK
  - text_muted/background: 7.93 OK
  - on-cta/cta: 16.14 OK
  - on-primary/primary: 16.14 OK

## 5. Tipografi
- Pairing: Geist presisi (geist-precise)
- Alasan :
  - industri: kelas neo-grotesk diizinkan untuk Produk AI; nada cocok: presisi, teknis; pernah dipakai untuk SaaS
  - audiens: audiens umum: body Geist (neo-grotesk) mudah dibaca
  - pembeda: tanpa data kompetitor: dibandingkan dengan pola umum segmen (memory-unverified)
  - kontinuitas: tidak ada data situs/logo lama
  - risiko: tidak umum
- Display Geist | Body Geist | Mono Geist Mono
- Scale: body 16-18, lalu lompat: 24 / 40 / display clamp sampai 112 (v13: rasio display/body >= 4 di desktop, >= 2,2 di 390). tabular-nums untuk uang
- Import: @import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');

## 6. Struktur Layar + Kelengkapan
- Completeness: Home; Playground; History; Profile
- Landing pattern: Pricing-First SaaS (lp-saas-pricing-first) - category + BM25
  - Sections: Short hero > Pricing table > What each plan includes > Comparison > FAQ > CTA
  - Hero: One line value + price anchor | CTA: CTA per plan card
  - Trust: Money-back/cancel policy, payment methods
  - Pasar Indonesia: Show monthly price in Rupiah, QRIS/VA payment logos

## Motion dan batasan
- Motion tier: Standard (motion.dev + Lenis).
- Anti-pola: tanpa hype, tanpa output palsu, ikon satu keluarga (linear), tanpa emoji.
