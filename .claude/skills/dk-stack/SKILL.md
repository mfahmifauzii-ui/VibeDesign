---
name: dk-stack
description: Stack-specific implementation guidelines. Use when user names a stack: React, Next.js, Vue, Nuxt, Svelte, Astro, Angular, Laravel, HTML+Tailwind, shadcn/ui, SwiftUI, Jetpack Compose, React Native, Flutter, JavaFX, WPF, WinUI, Avalonia, Uno, UWP, Three.js, or when building code for a specific framework. Use when retheming an existing app. Do NOT trigger for style or industry choice alone.
---

# DK Stack - Implementation Guidelines

## Data
- data/stacks.csv - 24 stacks, ONE row per stack. Columns: id, stack, key, guidelines, token_format, component_notes, version_note. Only uwp is marked Legacy; there are no per-version rows. If the user is on an older major (e.g. Svelte 4), say the row describes the current version.

## How To Use
python3 SKILLS/dk-core/scripts/search.py "form validation" --stack react
python3 SKILLS/dk-core/scripts/search.py "responsive layout" --stack html-tailwind
python3 SKILLS/dk-core/scripts/search.py "tableview binding" --stack javafx
python3 SKILLS/dk-core/scripts/search.py "mobile" --domain stack
--stack takes key or id (react, html, html-tailwind, compose, rn ...) and always returns that stack's row. For topic rules (validation, layout) use --domain ux; stacks.csv only holds per-stack conventions.

## General Rules (All Stacks)
- Never assume stack. If repo exists, inspect framework + styling lib versions, routes, components, styles, existing tokens first. Keep current component structure, behavior, business logic when retheming.
- Reuse semantic tokens: background, surface, foreground, primary, border, ring. Add missing roles using installed lib conventions. Do NOT create parallel theme system.
- Migrate in small batches: Replace hard-coded styles one component at a time. Changing tokens alone will NOT affect styles that do NOT use tokens.
- Verify after each batch: Contrast, hover/focus/disabled, responsive, each supported light/dark mode.

## Stack Cheat Sheet (Full In CSV)
- HTML + Tailwind: :root CSS vars + tailwind config. Default. Use Tailwind utilities, no inline hex.
- React / Next.js: CSS vars + tailwind.config / CSS Modules. App Router + RSC aware. Server components: no browser-only APIs.
- Vue / Nuxt: CSS vars + scoped styles. Composition API. Nuxt auto-imports aware.
- Svelte / Astro: CSS vars + scoped. Island architecture for Astro.
- Angular: CSS vars + SCSS tokens. Use Angular Material / CDK patterns if present.
- Laravel Blade / Livewire / Inertia: Blade + Tailwind. Server-rendered, keep Blade structure.
- SwiftUI: Color + Font tokens. Native patterns, SF Symbols, Dynamic Type.
- Jetpack Compose: Color + Typography. Material 3, Compose theming.
- React Native: StyleSheet tokens. Mobile-first, 44px touch, no web CSS.
- Flutter: ThemeData. Widget tree, Material 3.
- JavaFX / WPF / WinUI / Avalonia / Uno / UWP: XAML / CSS tokens. Desktop density, keyboard, focus.
- Three.js: WebGL + CSS overlay. 3D + 2D overlay tokens must match.

## Theme Migration Checklist (For Retheme)
- Audit: Find hard-coded values in stylesheets, inline styles, utilities like bg-blue-600 or text-[#1e293b].
- Map: Reuse semantic roles. Add missing roles.
- Migrate: Replace hard-coded with token refs in small batches.
- Verify: Text/UI contrast, hover/focus/disabled, responsive, each theme after each batch.

## Failure Handling
If stack query returns 0 rows, ask user for stack + version. Never assume React for a Flutter project.
