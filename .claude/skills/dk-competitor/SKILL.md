---
name: dk-competitor
description: Competitor and reference research in 4 dimensions plus a typography map. Use when user asks for competitor research, riset kompetitor, bandingin, referensi, contoh website, awwwards, mobbin, or when starting a new project that needs differentiation. Use before concept brief. Do NOT trigger for pure execution without research.
---

# DK Competitor - 4D Research Protocol

## Why This Exists
Surface research makes UI copy cliches. This protocol forces real differentiation.

## 4 + 1 Dimensions (Required Per Competitor)
For EACH of 3-5 real products/sites, record ALL 4 (+ typography when fonts will be chosen):

1. Pain Point: Emotional / cost / time / risk barrier that makes user abandon or hesitate. Must be specific: Fee transfer antar bank tidak jelas sampai akhir flow NOT user bingung.
2. User Flow: Real step sequence from entry to goal, incl. branches, confirmation, exit/cancel path. Example: Pilih rekening -> input nominal -> cek biaya -> konfirmasi PIN -> receipt.
3. UI Craft: Layout, hierarchy, surface/gradient/mesh, elevation/shadow, radius, typography/numbers, icon style (linear/duotone/broken/filled/illustration).
4. UX Micro-Mechanics: Small interactions that make it feel real: input formatting (thousand separator), picker (account/destination with info), tabs vs segmented choice, inline validation, labelled loading, empty state with exit, receipt/confirmation clarity.

5. Typography (v15): heading + body family, class (google-fonts.csv), h1/body ratio, case/weight habits. Source: `dk-revamp/scripts/sitescan.py URL --fonts-only` (observed) or screenshots (user-provided). Output a type map: which classes the segment already owns, which allowed class nobody uses. Feed it to `dk-typography/scripts/fontpick.py --competitor`.

## Differentiation Map (Required Output)
- 3 Cliches to Avoid: Uniform patterns that make product look like category copy. Forbidden as main structure. Example fintech: (1) Hero gradient ungu-biru + 3 kartu ikon seragam, (2) Bottom sheet for everything, (3) Fake balance / fake testimonial numbers.
- 2 Gaps (Differentiators): Real user needs competitors ignore or make hard. These become UX flow or Signature Move. Example: (1) Fee transparency upfront, (2) Account picker with balance + last digits.

## Source Levels (Required On Every Finding)
This skill has NO competitor data files. Every finding must carry one source level:
- observed: you opened the real site/app in this session. Record URL + date checked.
- user-provided: from screenshots, links or notes the user gave.
- memory-unverified: from model knowledge only. May be outdated or wrong.

## Kedalaman minimum (v16, diperiksa scan.py HF12)
- Minimal **3 kompetitor** di industri yang sama (sub-jenis yang sama bila ada; 1 rujukan lintas industri boleh sebagai tambahan, bukan pengganti). Tulis di `RESEARCH.md` (dibuat oleh `search.py --persist`), satu blok per kompetitor dengan baris `Source level:`.
- Pain Point harus spesifik dan dapat dicek ("biaya admin baru muncul di langkah 4"), bukan "pengguna bingung". User Flow minimal 5 langkah termasuk cabang batal. UI Craft menyebut radius, kerapatan, permukaan, ikon, dan ukuran judul. Micro-Mechanics menyebut format input, picker, validasi, dan state.
- Cari kompetitor lewat WebSearch (kueri industri + "Indonesia" bila pasar lokal), buka tiap situs lewat WebFetch dan, untuk font + warna, `sitescan.py URL --fonts-only`. Catat URL dan tanggal untuk tingkat `observed`.
- Tutup dengan peta pembeda: 3 klise, 2 celah, peta tipografi. 3 klise + 2 celah itulah yang masuk MASTER.md bagian 2 dan menentukan Signature Move.
- Jalur Ringkas tetap boleh melewatkan skill ini; Jalur Penuh tidak.

## v17: Observe, do not recall
Research means looking at the real site, with evidence on disk. Reading search snippets or recalling from memory is NOT observed.
```
python3 SKILLS/dk-competitor/scripts/observe.py URL1 URL2 URL3 --out research/ --video
```
Per site it writes `research/<slug>/`: desktop + mobile screenshots (fold and full), `evidence.json`, `observed.md` and optional `scroll.webm`. It measures: section order and height with heading, images/svg/cards/buttons per section; headline, CTA texts, nav, prices shown; fonts, h1/body ratio, colours, radius and shadow vocabulary; motion (CSS transition/animation rules, keyframe names, GSAP/Lottie/Framer/AOS/Lenis detected, elements revealed on scroll) and **hover micro-interactions** (which computed properties change on hover, with the transition used); mobile overflow, h1 size, sticky bottom bars. Open the PNGs and LOOK at them, then copy facts from `observed.md` into RESEARCH.md (`Evidence:`, `Konten & urutan section`, `Motion & micro-animation`).
- Blocked site (exit 2, status blocked): write `Source level: memory-unverified` + `Blocked-reason: <the real error>`; never present it as observed.
- Voice of user: RESEARCH.md `## Suara pengguna` needs >= 3 real complaints with source URLs (App Store / Play Store / G2 / Google Maps / forums, via WebSearch + WebFetch). Each complaint says how it changes the design.
- Decisions: MASTER.md section 2 `Keputusan konten / layout / motion: ... <- bukti: <kompetitor + file or URL>` (>= 3). Layout and content come from here; dk-core recipes are only the fallback.
- Gates: scan.py HF12 fails when fewer than 2 competitors are observed with evidence on disk, or the voice section has < 3 sourced complaints; HF13 fails without the 3 decision lines.

## How To Research (Pick The First That Applies)
1. Browser available: run observe.py on 3-5 real products. Level = observed (only with Evidence folder).
2. No browsing, user can help: ask once for 3 competitor names/links/screenshots. Level = user-provided.
3. Neither: write at most 3 competitors from memory, level = memory-unverified, and say so to the user in one line. Treat the 3 cliches + 2 gaps as hypotheses to validate, not facts.
4. Jalur Ringkas (dk-core): skip this skill entirely.
Fill references/competitor-template.md per competitor. Never invent numbers (fees, ratings, user counts) for a competitor.

## Output Contract
- Paste into MASTER.md Section 2 with `Research status:` set to the lowest source level used (observed > user-provided > memory-unverified), or `skipped-by-user` + reason.
- memory-unverified research does NOT block the build, but the Signature Move must be justified by the user's brief, not only by a guessed gap.
- Never present a guessed competitor flow as observed fact.

## Failure Handling
- If a site blocks access, say so and drop to the next level for that competitor.
- If competitor is not in same industry, say why it is a cross-industry reference (e.g. flow from e-commerce checkout applied to fintech top-up).
