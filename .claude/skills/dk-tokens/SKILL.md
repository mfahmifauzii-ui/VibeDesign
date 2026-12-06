---
name: dk-tokens
description: Design tokens, MASTER.md persistence, and token export. Use when user asks for design system, tokens, MASTER.md, sistem desain, token, warna + font + spacing, or when starting a new project that needs a persisted design system. Use when converting palette + style + typography into CSS variables or DTCG JSON. Do NOT trigger for one-off color questions.
---

# DK Tokens - Design System + Persist

## Fungsi skill ini
Mengubah palet + gaya + tipografi hasil pencarian menjadi satu sumber kebenaran, lalu menyimpannya agar halaman berikutnya memakai token yang sama.

## Lapisan token
Seed (nilai CSV) -> peran (color.primary, color.surface, color.text...) -> komponen (button.primary.bg = color.primary). Pakai token untuk warna dan nilai yang berulang. Nilai komposisi sekali pakai (posisi, ukuran art, rotasi, koordinat SVG) boleh mentah (dk-audit melaporkannya sebagai saran TK, bukan gagal).

## Perintah
python3 SKILLS/dk-core/scripts/search.py "SaaS dashboard" --design-system -p "MyApp" --tokens both
python3 SKILLS/dk-core/scripts/search.py "SaaS dashboard" --design-system -p "MyApp" --persist --tokens both --preview
python3 SKILLS/dk-core/scripts/search.py "SaaS dashboard" --design-system -p "MyApp" --persist --page "dashboard"

--tokens dtcg|css|both, --preview, --persist, --page, dan --jalur semuanya butuh --design-system (script error bila tidak).
--persist menulis tiap file (MASTER.md, tokens.json, tokens.css, preview.html) hanya bila file itu belum ada, jadi menambah --tokens kemudian tetap menulis file token yang belum ada. --out <folder> mengubah lokasi design-system/ (default: folder saat ini).
tokens.css/tokens.json juga memuat dimensi: --space-1..32 (4-128px), --text-xs..6xl (12-112px), --text-display / --text-display-app (clamp), --leading-display, --tracking-display, --section-y, --block-gap, --group-gap, --radius-sm/control/card (dari rentang radius baris gaya), --tap-min 44px, --content-max, --app-max, --shadow-1/2 (dari kata bayangan baris gaya, warna dicampur dari --color-text), --border-w. preview.html sendiri lolos dk-audit scan.py + shotcheck.py.
Token memuat on-primary / on-cta, dipilih dengan kontras WCAG di antara putih, teks palet, dan latar palet, tidak pernah hard-coded.
"fintech dashboard" cocok ke saas-b2b-dashboard, bukan baris fintech: cek slug yang dicetak script sebelum persist.

## Struktur persist
design-system/
  myapp/
    MASTER.md
    preview.html
    tokens.json
    tokens.css
    pages/dashboard.md

Pengambilan hierarkis: saat membangun halaman (mis. Checkout), cek dulu design-system/<slug>/pages/checkout.md. Bila ada, aturannya MENGALAHKAN Master. Bila tidak, pakai Master saja. Jangan menggabungkan keduanya diam-diam.
Keamanan: file yang sudah ada dilewati kecuali --force diberikan DAN pengguna mengizinkannya secara eksplisit. Baca file yang ada sebelum membuat ulang.

## Template MASTER.md (blok wajib)
1. Ringkasan & Asumsi (industri, gaya, seed, jalur, koherensi, tujuan, pertanyaan 3 detik, asumsi)
2. Konsep + Signature Move + Signature Visual + resep komposisi (thesis, 3 klise, 1 move, 1 visual, kode resep, anti-scope)
3. Kontrak Token 4 Lapis (base, density, theme/mesh, Lapis 1-4, tabs vs segmented, ikon + radius)
4. Palet + Kedalaman (4 permukaan + elevasi/bayangan, dengan hex dari CSV)
5. Tipografi (display, body, mono, skala, tabular-nums, font_pair_id)
6. Struktur Layar + Kelengkapan Menu (termasuk Profil: PIN/password, FAQ, S&K, Privasi, Keluar)
7. UX Micro-Mechanics + State Map (format input, picker, validasi, loading/empty/error/success)
8. Copy + Aset (headline, CTA, kalimat penenang, gaya ikon, keluarga aset dari dk-style references/assets.md)
9. Motion + Verifikasi (0 Hard-Fail, rubrik >= 8,5, taste >= 9/12 setelah putaran kritik)
