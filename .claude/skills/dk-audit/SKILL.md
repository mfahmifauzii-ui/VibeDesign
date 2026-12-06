---
name: dk-audit
description: Anti-slop audit, hard-fail check, rubric scoring, and visual taste critique. Use when user asks for audit, review, critique, cek, audit, nilai, kurang apa, kenapa jelek, kurang menarik, datar, anti-slop, hard-fail, or at the end of any build before handoff. Use when validating a design against accessibility, completeness, and visual quality. Do NOT trigger for starting a new design.
---

# DK Audit - Hard-Fail + Rubric + Taste Critique (v14)

Three gates, all must pass before handoff:
1. **Hard-Fail** = 0 TRUE (correctness: things users hit).
2. **Rubric** 12 criteria >= 8.5/10 (completeness + quality, with evidence).
3. **Taste** >= 9/12 after at least one visual critique round (does it look designed, not just correct).

## Run the tools
```
python3 SKILLS/dk-audit/scripts/scan.py build/ --out audit-scan.md          # static: HF1-3, HF5, HF6 (partial), slop S1-S4, TK advice, AI-slop warnings W1-W11 (v14), font fit HF8/W12/W13 (v15, reads MASTER.md)
python3 SKILLS/dk-audit/scripts/shotcheck.py build/ --click --out shots/    # browser 1280+390: OVF CLIP REP CON TAP DEAD
python3 SKILLS/dk-audit/scripts/shotcheck.py build/ --stress --out shots/   # v15: long text (LONG) + dir=rtl (RTL, RTL-ADVICE), *-long.png / *-rtl.png
python3 SKILLS/dk-audit/scripts/tastecheck.py build/ --out taste/           # taste signals T1-T7 + screenshots (app: --app); T7 = repeated rhythm (v14)
```
- Exit 2 from a browser script = Playwright/browser missing: those checks are UNVERIFIED, never PASS.
- Scanners cannot see everything: HF7 is always manual; contrast on images/gradients is UNVERIFIED; closed panels are not clicked.
- TK (raw hex/px outside tokens) is advice since v13, not a Hard-Fail. Fix repeated values; leave one-off art/composition values.

## Hard-Fail
| ID | Fail when | Verify |
|----|-----------|--------|
| HF1 | Main section under the hero is 3+ identical icon cards and nothing else | scan HF1 / shot REP |
| HF2 | Two consecutive sections with the same grid + card + CTA pattern | scan HF2 / shot REP |
| HF3 | A metric, testimonial, rating, balance or registration number looks real but has no source and no "contoh" label | scan HF3 + read copy |
| HF5 | A button, filter, tab or cart control does nothing | scan HF5 + shot DEAD |
| HF6 | Contrast < 4.5:1 (3:1 large), or touch target < 44x44 on touch screens | shot CON/TAP |
| HF7 | Money input without thousand separator, or risky flow (pay, transfer, checkout) without confirmation + total | type 1000000; walk the flow |
Report each as TRUE / FALSE / UNVERIFIED with file:line or what was clicked. Mockup sample data (numbers, reviews, BPOM/NIB/halal numbers) is fine when labelled "contoh" nearby or by one visible "data contoh" note.

| HF8 | (v15) Heading font in a serif class while MASTER.md `Serif-policy: forbidden` (segment from dk-typography/data/font-context.csv) | scan.py HF8; fix with a voice from fontpick.py |
| HF9 | (v16) Page has no motion: < 3 `transition`, no entrance animation (`@keyframes` / `animation` / IntersectionObserver), or no `prefers-reduced-motion` block | scan.py HF9; apply MASTER.md section 9 |
| HF10 | (v16) MASTER.md still contains `(isi ...)` placeholders | scan.py HF10 |
| HF11 | (v16) No element with `data-signature` | scan.py HF11 |
| HF12 | (v16) RESEARCH.md missing, unfilled, or fewer than 3 competitors with a valid `Source level:` | scan.py HF12 |

| HF13 | (v17) MASTER.md section 2 has fewer than 3 `Keputusan konten/layout/motion: ... <- bukti: ...` lines | scan.py HF13 |
| HF14 | (v17) Fewer than 2 real images (`<img>`, `<video>`, background url), broken image path, or `<img>` without alt; waived only by `Foto: tidak diperlukan - <reason>` in MASTER.md section 8 | scan.py HF14; `assets.py check` |

HF12 (v17) also fails when fewer than 2 competitors are `observed` with an `Evidence:` folder (evidence.json status ok + screenshot) or RESEARCH.md has < 3 sourced user complaints.

HF9-HF14 apply only to pages built through the full pipeline (a MASTER.md inside `design-system/<slug>/`).

Font fit warnings (v15): W12 serif in a `conditional` segment without `Serif-reason`; W13 heading font differs from MASTER.md Display without `Font-change-reason`.

## Rubric (12 x 0 / 0.5 / 1; pass >= 10.5 = 8.5/10)
1 Kekhasan industri - 2 Jawaban pertanyaan 3 detik - 3 Kejujuran bukti - 4 Warna, permukaan, kedalaman - 5 Tipografi (skala dramatis, tabular-nums) - 6 Ritme + komposisi (resep, anti-monoton) - 7 Copy + mikroteks - 8 Aset visual (tidak ada bagian kosong, satu keluarga aset) - 9 Gerak bermakna + reduced motion - 10 Responsif, target sentuh, aksesibilitas - 11 Konsistensi token - 12 Fungsi nyata, state, kelengkapan layar.
An HF that is TRUE caps its criterion at 0 (HF1/2->6, HF3->3, HF5/7->12, HF6->10). Slop S1->4, S2->8, S3->5, S4->7. Never give 1 without evidence.

## AI-slop warnings (v14)
`references/slop-patterns.md` lists 22 patterns that make AI pages look alike (cream+serif+terracotta, blobs, gradient text, eyebrow on every heading, 100+ stat strip, icon tiles, fake 3-dot windows, buzzwords, same-shaped sections...). scan.py flags 11 (W1-W11), tastecheck flags rhythm (T7), the rest are manual. Warnings do not fail the gate, but handoff target is <= 2 W codes and 0 T7; name any that remain and why.

## Visual critique round (wajib, >= 1)
Read `references/critique.md`. Short version: run tastecheck.py, **open the screenshots as images and look at them**, score K1 Hierarki, K2 Kontras ukuran, K3 Kepadatan + ritme, K4 Kekhasan (signature), K5 Aset + kedalaman, K6 Rasa akhir (0/1/2 each), write the 3 highest-impact fixes, apply, re-shoot, re-score. Report before/after scores.

## Report format
Hard-Fail: HF1 FALSE, HF3 FALSE, HF5 FALSE (shot --click 0 DEAD), HF7 FALSE (typed 1000000 -> 1.000.000; confirm dialog shows total) ...
Rubric: 1=1, 2=1, 3=1, ... sum 11/12 = 9.2/10
Taste: round 1 = 7/12 (K2=0: h1 40px; K5=1) -> fixes: ... -> round 2 = 10/12
Verdict: PASS / FAIL (reasons) + fix list.

## Checklist before handoff
[ ] scan.py exit 0, shotcheck.py exit 0 (or every finding explained)  [ ] HF7 walked by hand  [ ] v15: no HF8; `--stress` clean when the page is translated or RTL
[ ] taste >= 9/12 with screenshot evidence; signature visible in first screen at 1280 and 390
[ ] states loading/empty/error/success reachable  [ ] sample data labelled
Never claim a check you did not run.
