---
name: dk-ux
description: UX guidelines, micro-mechanics, forms, states, and app completeness. Use when user asks for UX, interaction, form, validation, loading, empty state, error state, input formatting, picker, tabs, segmented control, bottom sheet, modal, filter, search, or app completeness (profile, PIN, password, FAQ, terms, privacy, logout). Use when building any interactive flow. Do NOT trigger for pure visual style.
---

# DK UX - Guidelines + Micro-Mechanics

## Data
- data/ux-guidelines.csv - 205 guidelines (66 from v14 + 69 added in v16 + 70 added in v17 via dk-core/scripts/import_upm.py from ui-ux-pro-max: z-index/stacking, gestures, pull-to-refresh, haptics, WCAG 2.2 focus appearance / accessible authentication / redundant entry, AI interaction, spatial UI, 9 map rules, performance, error recovery). `search.py --design-system` picks the rows relevant to the product (MASTER.md section 7); map, spatial, AI and sustainability rows are only picked when the product touches that topic. Columns: id, category, issue, platform, description, do, dont, code_good, code_bad, severity. Severity: P0 (blocker), P1 (major), P2 (polish). Each row has good/bad code example. Use those examples, do NOT paraphrase into vague advice.

## How To Use
python3 SKILLS/dk-core/scripts/search.py "thousand separator input" --domain ux
python3 SKILLS/dk-core/scripts/search.py "form validation error" --domain ux
python3 SKILLS/dk-core/scripts/search.py "empty state" --domain ux
python3 SKILLS/dk-core/scripts/search.py "badge chip label wraps" --domain ux

## Micro-Mechanics (Non-Negotiable)

### 1. Input Formatting - Thousand Separator
- Amount inputs MUST format live: typing 1000000 -> shows 1.000.000 (ID locale) or 1,000,000 (EN locale). Never show raw 1000000 in a money field.
- Keep raw value in state, formatted value in view. Cursor must NOT jump to end on every keystroke.
- Code pattern in CSV row ux-input-thousand. Use it.

### 2. Picker, Not Blind Dropdown
- Account / destination / category / variant / schedule picker MUST show differentiating info: bank + last 4 digits + balance for accounts, price + stock for variants, date + time + doctor for schedules.
- Never use blind <select> with only names. Use account picker card / sheet with info.

### 3. Tabs vs Segmented Control
- Tabs = content panels. Segmented = mode/scheme/period. See dk-core.
- Never use bottom sheet for main content.

### 4. Validation
- Inline validation, specific message: Nomor HP harus 10-13 digit NOT Input tidak valid.
- Keep user input on error. Never clear form on failed submit.
- Show unsaved-change warning if user leaves dirty form.
- Provide undo where destructive (delete, transfer, cancel).

### 5. 4 States Per Flow
- Loading: Labelled action (Memproses transfer...) + skeleton, NOT generic spinner alone.
- Empty: Explanation + next action button. Never blank screen.
- Error: Specific cause + how to fix + retry. Never Terjadi kesalahan.
- Success / Confirmation: Summary (amount, destination, time, ref) + next steps (receipt, done, back).

## App Completeness (Required for Apps)
Every app with account MUST have:
- Main nav: Max 4-5 destinations, aligned to core tasks.
- Profile / Account: Full screen, NOT just avatar menu.
  - Security: Change PIN / Change Password (with verification + confirmation), biometric / session settings.
  - Help: FAQ / Help Center answering real industry doubts.
  - Legal: Terms (S&K) + Privacy Policy openable/readable.
  - Session: Log Out with confirmation, so session is not cut accidentally.
- Transaction / History: Filter + search that actually works, receipt/detail view.

## Accessibility (P0)
- Contrast: >= 4.5:1 normal text, >= 3:1 large text. Badge meaning NOT color alone.
- Touch: >= 44x44px on touch screens.
- Focus: Visible focus for keyboard. Interactive chips need native semantics + programmatic state.
- Text: Must reflow without clipping at narrow width, zoom, text scaling, spacing overrides. Long URLs/IDs may wrap.
- Motion: Respect prefers-reduced-motion. Rapid interaction may cancel animation, but final state + focus + content must stay correct.
- Dialog: Focus trapped, Escape closes, focus returns to trigger.

## Resilient Text + Compact UI
- Headings: Balanced wrapping is enhancement, NOT guarantee. Design must work with natural wrapping.
- Chips/tags: Wrap or use operable +n disclosure. Compact label stays whole when practical; truncation needs accessible full-value path for keyboard/pointer/touch.
- Live counts need meaningful context (3 unread NOT just 3).

## Forms + Maps + Errors
- Clearing fixed errors: clear error when input becomes valid, keep input.
- Unsaved warnings: warn before leaving dirty form.
- Maps (if any): attribution, accessible popup, cluster label, choropleth legend NOT color-only.
- IME-safe Enter: Enter must NOT submit while IME composing (Chinese/Japanese/Korean input).

## Failure Handling
If UX query returns 0 rows, retry with simpler term (validation instead of inline validation thousand separator). Never invent a guideline ID.
