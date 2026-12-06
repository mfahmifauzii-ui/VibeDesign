---
name: dk-stack
description: Stack-specific implementation guidelines. Use when user names a stack: React, Next.js, Vue, Nuxt, Svelte, Astro, Angular, Laravel, HTML+Tailwind, shadcn/ui, SwiftUI, Jetpack Compose, React Native, Flutter, JavaFX, WPF, WinUI, Avalonia, Uno, UWP, Three.js, or when building code for a specific framework. Use when retheming an existing app. Do NOT trigger for style or industry choice alone.
---

# DK Stack - Panduan Implementasi

## Data
- data/stacks.csv - 24 stack, SATU baris per stack. Kolom: id, stack, key, guidelines, token_format, component_notes, version_note. Hanya uwp yang ditandai Legacy; tidak ada baris per versi. Bila pengguna memakai versi mayor lama (mis. Svelte 4), katakan bahwa baris itu menjelaskan versi terkini.

## Cara pakai
python3 SKILLS/dk-core/scripts/search.py "form validation" --stack react
python3 SKILLS/dk-core/scripts/search.py "responsive layout" --stack html-tailwind
python3 SKILLS/dk-core/scripts/search.py "tableview binding" --stack javafx
python3 SKILLS/dk-core/scripts/search.py "mobile" --domain stack
--stack menerima key atau id (react, html, html-tailwind, compose, rn ...) dan selalu mengembalikan baris stack itu. Untuk aturan topik (validasi, layout) pakai --domain ux; stacks.csv hanya memuat konvensi per stack.

## Aturan umum (semua stack)
- Jangan menebak stack. Bila repo ada, periksa versi framework + pustaka styling, route, komponen, style, token yang sudah ada lebih dulu. Pertahankan struktur komponen, perilaku, dan logika bisnis saat mengganti tema.
- Pakai ulang token semantik: background, surface, foreground, primary, border, ring. Tambah peran yang kurang mengikuti konvensi pustaka yang terpasang. JANGAN membuat sistem tema paralel.
- Migrasi dalam batch kecil: ganti style hard-coded satu komponen sekali jalan. Mengubah token saja TIDAK memengaruhi style yang tidak memakai token.
- Verifikasi setelah tiap batch: kontras, hover/focus/disabled, responsif, setiap mode terang/gelap yang didukung.

## Contekan stack (lengkap di CSV)
- HTML + Tailwind: :root CSS vars + tailwind config. Default. Pakai utilitas Tailwind, tanpa hex inline.
- React / Next.js: CSS vars + tailwind.config / CSS Modules. Sadar App Router + RSC. Server component: tanpa API khusus browser.
- Vue / Nuxt: CSS vars + scoped style. Composition API. Sadar auto-import Nuxt.
- Svelte / Astro: CSS vars + scoped. Arsitektur island untuk Astro.
- Angular: CSS vars + token SCSS. Pakai pola Angular Material / CDK bila ada.
- Laravel Blade / Livewire / Inertia: Blade + Tailwind. Render di server, pertahankan struktur Blade.
- SwiftUI: token Color + Font. Pola native, SF Symbols, Dynamic Type.
- Jetpack Compose: Color + Typography. Material 3, tema Compose.
- React Native: token StyleSheet. Mobile-first, sentuh 44px, tanpa CSS web.
- Flutter: ThemeData. Pohon widget, Material 3.
- JavaFX / WPF / WinUI / Avalonia / Uno / UWP: token XAML / CSS. Kepadatan desktop, keyboard, fokus.
- Three.js: WebGL + overlay CSS. Token overlay 3D + 2D wajib senada.

## Checklist migrasi tema (untuk retheme)
- Audit: cari nilai hard-coded di stylesheet, style inline, utilitas seperti bg-blue-600 atau text-[#1e293b].
- Petakan: pakai ulang peran semantik. Tambah peran yang kurang.
- Migrasi: ganti hard-coded dengan referensi token dalam batch kecil.
- Verifikasi: kontras teks/UI, hover/focus/disabled, responsif, setiap tema setelah tiap batch.

## Penanganan gagal
Bila kueri stack menghasilkan 0 baris, tanya stack + versi ke pengguna. Jangan menganggap React untuk proyek Flutter.
