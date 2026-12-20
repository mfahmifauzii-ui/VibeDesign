---
name: vdj-jury
description: Menilai mockup atau situs seperti juri desain, dari bukti saja (tangkapan layar, hasil pagar mekanis, teks terlihat), oleh kritikus buta yang tidak melihat kode atau niat pembuat; hasilnya kartu skor dengan bukti dan daftar perbaikan berurut. Use when the user asks to review, critique, score, rate, roast or QA a mockup, landing page, app screen or website (local file or URL), asks whether a design is good enough, or when vdj needs the final independent check. Dipanggil oleh vdj di langkah akhir. Do NOT use for building or redesigning (use vdj-ui).
---

# vdj-jury

Tugas: skor jujur dari apa yang terlihat, bukan dari apa yang dimaksud pembuat. Kritikus **buta**: ia hanya menerima tangkapan, hasil pagar mekanis, dan teks terlihat. Tanpa kode, tanpa `design.md`, tanpa penjelasan. Orang yang tahu niatnya menilai niat, bukan layar.

Bukan afiliasi Awwwards. Bobot (Design 40, Usability 30, Creativity 20, Content 10) memakai penjurian publik mereka; skornya perkiraan.

## Alur

1. **Target.** Halaman lokal (`.html`) atau berkas hasil `vdj-ui`/`vdj-ux`. URL daring hanya bila publik; halaman di balik login tidak bisa dinilai.
2. **Bukti.** Untuk situs hidup (URL publik) atau halaman yang berat gerak, jalankan `node .claude/skills/vdj-jury/scripts/tangkap.mjs <url> --out <folder>` (Playwright: bingkai gulir, pengukuran terhitung, hover/fokus/menu); hasilnya `pengukuran.md` diberikan ke kritikus bersama `shots/`. Untuk halaman lokal tetap: `node .claude/skills/vdj-jury/scripts/bukti.mjs <halaman> --nama <nama>`. Keluaran di `.jury/<nama>/bukti/`: `shots/` (1280 dan 390, per layar), `pagar-mekanis.txt` (overflow, teks terpotong, kontras, target sentuh, UI tetap menimpa, dsb.), `teks-terlihat.txt`.
   - **Periksa bukti nyata sebelum menilai.** Buka satu tangkapan. Halaman kosong, galat, atau gambar gagal = tidak ada yang dinilai; hentikan dan beri tahu pengguna.
3. **Nilai.** (Di aplikasi VibeDesign langkah 2-4 dijalankan otomatis oleh server pada jalur penuh/flagship; kartunya `.jury/server/kartu-skor.md`.) Dengan subagent (disarankan, wajib bila kamu ikut membuat halaman ini di percakapan yang sama): beri subagent **baru** isi `references/brief-kritikus.md` dengan tiga jalurnya terisi (rubrik, folder bukti, tujuan kartu). Jangan beri apa pun lagi, dan **jangan pernah** `references/kalibrasi.md`. Satu kritikus baru tiap penilaian, supaya tidak terpaku pada skor sebelumnya. Tanpa subagent: nilai sendiri dengan brief yang sama hanya dari bukti, tandai "skor sendiri, tidak independen".
4. **Kartu skor** di `.jury/<nama>/kartu-skor.md` dan ringkasannya di percakapan (format di `references/kartu-skor.md`). Gunakan `references/kalibrasi.md` hanya untuk menulis perkiraan akhir.
5. **Bandingkan dengan niat** setelah skor jadi: tanya pengguna atau baca `design.md`. Bila bacaan satu kalimat kritikus tentang halaman tidak cocok dengan Concept Card, konsepnya belum sampai ke layar; itu perbaikan di halaman, bukan di skor.
6. **Uji terasa AI** (opsional, disarankan untuk landing page): jalankan `references/brief-terasa-ai.md` dengan versi lama dan pembanding nyata; skor rubrik dan skor ini bisa berlawanan, dan keduanya dilaporkan.
7. **Perbaikan** menjadi pekerjaan putaran berikut di `vdj-ui`. Jangan berdebat naik skor; bantah hanya dengan menunjuk tangkapan yang salah dibaca.

## Aturan

- Tiap skor punya bukti: nama berkas tangkapan + apa yang terlihat. Tanpa bukti, tanpa poin.
- Yang tidak bisa dinilai dari gambar diam (rasa gerak, suara) ditulis "tidak dinilai".
- Mockup tidak dinilai pada SEO, WPO, atau kelengkapan meta; hanya pada Design, Usability, Creativity, Content.
- Isi karangan yang wajar (nama, harga contoh) tidak mengurangi Content; tulisan ngawai di gambar, placeholder tersisa, dan kata isian mengurangi.
- Jangan memberi skor di atas 8 tanpa tiga bukti spesifik. Skor 9 hampir tidak pernah.

## Atribusi

Rubrik dan konsep kritikus buta disarikan dari skill `jury` oleh juliobsz (MIT, `LICENSE-juliobsz`).
