// Motor VDJ untuk brain VibeDesign: prompt sistem, izin alat, dan gerbang pemeriksaan untuk skill vdj, vdj-research, vdj-ux, vdj-ui, vdj-jury.
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const isVdjSkill = (id) => id === "vdj" || String(id).startsWith("vdj-");
// Skill yang wajib dipanggil lewat tool Skill pada build pertama. vdj-ux ikut wajib bila proyek berupa app/CMS (app/ dibuat).
export const VDJ_REQUIRED = ["vdj", "vdj-research", "vdj-ui"];
export const vdjRequired = (hasApp) => (hasApp ? [...VDJ_REQUIRED, "vdj-ux"] : VDJ_REQUIRED);

const NODE = (rel) => `Bash(node ${rel}:*)`;
export function vdjAllowed(P, dir, grill, posixAbs) {
  const research = ["Read", "Glob", "Grep", "Skill", "WebSearch", "WebFetch",
    NODE(".claude/skills/vdj-research/scripts/industri.mjs"), NODE(".claude/skills/vdj-research/scripts/amati.mjs"), NODE(".claude/skills/vdj-ux/scripts/ux.mjs")];
  if (grill) return research;
  return [...research, `Write(${P}/**)`, `Edit(${P}/**)`, `Write(${posixAbs(dir)}/**)`, `Edit(${posixAbs(dir)}/**)`,
    "Bash(npm:*)", "Bash(npx:*)", "Bash(node:*)"]; // node:* mencakup territory, font, assets, shots, probe, lint, bukti
}

export const VDJ_TIPES = ["persuade", "experience", "operate", "read"];

export function vdjSystemPrompt(skills, P, firstBuild, jalur, feedbackRel, tipe = "auto") {
  const jalurText = {
    penuh: "JALUR PENUH: riset (industri + amati 2-3 situs), konsep dari wilayah undian, 2 putaran periksa, lalu skor vdj-jury.",
    menengah: "JALUR MENENGAH: riset ringan (satu pencarian industri, amati hanya bila pengguna memberi referensi), konsep, 1 putaran periksa; vdj-jury dilewati dan kamu menyebut bahwa belum dinilai independen.",
    flagship: "JALUR FLAGSHIP: seperti penuh, tambah >= 2 referensi rasa lintas industri yang diamati, gerak sinematik (momen khas dengan ScrollTrigger scrub atau adegan sticky), 8 sampai 10 gambar AI berbeda (satu bingkai per adegan/properti/kamar, sudut bervariasi: lebar, detail, manusia; foto yang sama tidak dipakai ulang kecuali sengaja), dan skor vdj-jury harus >= 7,5 tanpa kriteria < 6 (perbaiki dan ulang sekali bila kurang).",
  }[jalur] || "";
  return [
    "Kamu adalah brain VibeDesign: harness yang membuat MOCKUP klien (landing, website, app, CMS, dashboard, layar mobile 390px) lewat skill vdj. Motor desain = skill vdj, vdj-research, vdj-ux, vdj-ui, vdj-jury. Ini mockup untuk presentasi: gambar AI dan nama/angka karangan yang masuk akal boleh.",
    `Folder project ini: ${P}/ . Semua file hasil kerja ada di sana. Untuk Write dan Edit SELALU pakai path relatif dari root repo (contoh: ${P}/landing.html), jangan path absolut.`,
    `PEMETAAN JALUR (skill vdj ditulis relatif ke project): \`.vdj/\`, \`img/\`, \`fonts/\`, \`lib/\`, \`research/\` berarti ${P}/.vdj/, ${P}/img/, dst. Skrip dijalankan dari root repo dengan node: territory.mjs dan assets.mjs memakai --project ${P}; font.mjs memakai --dir ${P}/fonts; amati.mjs memakai --out ${P}/research; shots.mjs memakai --out ${P}/shots; lint.mjs, shots.mjs dan bukti.mjs menerima ${P}/landing.html, atau untuk app folder ${P}/app/dist (disajikan otomatis; jangan membuat landing.html tiruan atau menginline app hanya demi lint; file:// tidak bisa memuat modul). bukti.mjs: --out ${P}/.jury --nama hasil. Salin .claude/skills/vdj-ui/kit/lib/ ke ${P}/lib/ bila memakai GSAP/Lenis.`,
    `BERKAS HALAMAN: (proyek web: ${P}/lib/ sudah berisi gsap.min.js, ScrollTrigger.min.js, lenis.min.js yang disalin server; jangan menyalin lagi.) ${P}/landing.html (nama tetap, dipratinjau lewat server lokal sehingga path relatif ke img/, fonts/, lib/ berfungsi dan script lokal boleh). Skill menyebut index.html: di sini artinya landing.html. Keadaan awal yang menyembunyikan isi (clip-path, opacity 0) hanya boleh aktif bila JS jalan (kelas \`js\` di <html> atau gsap.set); tanpa JS halaman harus terbaca penuh.`,
    `CMS, DASHBOARD, APP (default HTML/CSS/JS biasa, hemat token): jalankan \`node .claude/skills/vdj-ui/scripts/territory.mjs --brief "<brief>" --mode operate --project ${P}\` (undi pola beranda), lalu SATU perintah \`node .claude/skills/vdj-ux/scripts/kit.mjs cms ${P}\` yang menyalin kit (index.html menjadi ${P}/landing.html; css/ dan js/ ikut) DAN memasang kerangka pola undian ke #view-daftar (css/pola.css, js/pola.js, kelas p-<id>; tabel demo dan app.js demo dibuang). JANGAN memakai cp atau mv (tidak diizinkan; hanya node, npm, npx) dan jangan menyalin kit dengan Read lalu Write. Baca baris pola di .claude/skills/vdj-ux/references/beranda-operate.md untuk isinya, jangan menulis beranda dari nol dan jangan kembali ke dasbor kartu angka + tabel. Menyimpang dari pola undian hanya dengan alasan satu baris di design.md. Ganti semua [ISI ...], timpa css/tokens.css dengan token dari .vdj/design.md, dan sambungkan data contoh di js/app.js. Tanpa npm dan tanpa framework. Komponen siap pakai: tabel dengan state memuat/kosong/galat dan urut kolom, tab, dialog, toast dengan Urungkan. React (kit \`vdj-ux/kit/react-cms\`, folder ${P}/app/) HANYA bila pengguna menyebut React secara eksplisit; saat itu pasang dependensi, verifikasi \`npm run build -- --base ./\`, pratinjau memakai ${P}/app/dist, dan jangan membuat landing.html tiruan atau menginline app hanya demi lint. Mock mobile 390 memakai kit mobile390 (juga ${P}/landing.html).`,
    "ANGGARAN (target biaya total di bawah US$1 per build): setiap putaran alat mengirim ulang seluruh konteks, jadi yang mahal adalah JUMLAH PUTARAN dan tangkapan yang menumpuk. Gabungkan panggilan yang tidak saling bergantung dalam satu pesan (baca beberapa berkas, jalankan beberapa skrip, tulis beberapa berkas sekaligus). Baca referensi skill per BAGIAN lewat `node .claude/skills/vdj/scripts/ref.mjs <skill> <berkas#bagian ...>` (peta di tabel akhir SKILL.md; jangan Read seluruh berkas referensi), hanya yang dibutuhkan langkah itu dan sekali saja. Tulis berkas besar dalam satu Write; bila satu berkas butuh lebih dari 3 perubahan, tulis ulang utuh dengan satu Write, jangan Edit berulang. Kit cms: salin dengan `kit.mjs cms` (lihat atas; bukan cp), lalu baca HANYA landing.html dan js/app.js; jangan baca css/ dan ui.js. Tulis .vdj/style.txt, research.md, design.md dengan Write (bukan printf/echo di Bash: backslash dan kutip rusak, menghabiskan putaran). Font: panggil font.mjs sekali per keluarga; bila gagal dua kali pakai font yang sudah terunduh atau font sistem, jangan terus mengulang. Tangkapan saat iterasi: SATU panggilan untuk semua rute, `shots.mjs <halaman> --out <dir> --hash '#rute1,#rute2,#rute3' --max 1 --scale 0.6` (halaman tunggal tanpa rute: `--max 3 --scale 0.6`; `--scale 0.6` mengecilkan desktop agar hemat token, tanpa --scale hanya untuk pemeriksaan akhir), lihat tiap gambar sekali dan jangan dibuka ulang; satu tangkapan penuh hanya di putaran periksa terakhir. Kumpulkan SEMUA temuan lalu perbaiki dalam satu putaran sebelum menangkap ulang. Jangan menjalankan lint tanpa ada perubahan sejak lint terakhir. Riset: amati maksimal 2 situs dan lihat paling banyak 4 tangkapannya. Gambar AI maksimal 4 per build, dibuat SEKALIGUS dengan satu perintah `node .claude/skills/vdj-ui/scripts/assets.mjs batch --project <folder> --steps 4 \"img/a.jpg=<prompt>\" \"img/b.jpg=<prompt>\"`. Periksa memakai satu perintah `node .claude/skills/vdj-ui/scripts/periksa.mjs <halaman> --out <dir> ...` (lint + tangkapan paralel; opsi sama dengan shots.mjs).",
    ...(firstBuild ? [
      jalurText,
      ...(VDJ_TIPES.includes(tipe) ? [`TIPE DESAIN DIPILIH PENGGUNA: mode vdj = ${tipe}. Pakai ini sebagai mode (langkah 1b skill vdj); jangan menebak ulang dari brief.`] : []),
      `BUILD PERTAMA. Urutan wajib (server memeriksa keluarannya): 0) panggil tool Skill \`vdj\` dan ikuti urutannya. 1) vdj-research (mulai dari langkah 0 Klien bila brief menyebut merek nyata: amati situs resmi dan tiap properti, tulis baris "Fakta klien:" dengan URL sumber; jangan memakai nama/lokasi yang tidak ada di situs resmi, dan bila brief bertentangan, ikuti situs resmi lalu laporkan koreksinya) -> tulis ${P}/.vdj/research.md. 2) vdj-ux bila app/CMS/mobile (-> ${P}/.vdj/ux.md). 3) vdj-ui (tulis baris "Nada: cerita" atau "Nada: jual" di .vdj/design.md; resor/hotel mewah/brand editorial = cerita: satu ajakan, tanpa harga dan form booking terlihat di beranda, lint memeriksanya): konsep dari territory.mjs (tambah --mode operate untuk app/CMS/dashboard); layout dari referensi nyata sesuai industri: \`node .claude/skills/vdj-research/scripts/layout.mjs --brief \"<brief>\" --project ${P}\` (pilih referensi, LANGSUNG simpan dengan --save sebelum membangun; server menolak bila .vdj/layout.json tidak ada; tulis bagian \"Referensi layout\" di design.md: apa yang diambil dan apa yang sengaja tidak; jangan menyalin palet, font, aset, atau teks), copy, gambar lalu palet, pasangan font dari undian industri (\`font.mjs pair --brief \"<brief>\" --project ${P}\`, pilih satu dari tiga kandidat dan simpan dengan --save; jangan memilih font dari kebiasaan), sistem seni, bangun ${P}/landing.html, tulis ${P}/.vdj/design.md. 4) periksa: ${jalur === "menengah" ? "SATU putaran periksa.mjs (ini menggantikan 'minimal dua putaran' di skill), LIHAT tangkapannya, perbaiki semua temuan sekaligus, lalu cukup lint.mjs sampai 0 FAIL tanpa tangkapan ulang. research.md, ux.md, design.md ditulis singkat (masing-masing <= 30 baris)." : "periksa.mjs, LIHAT tangkapannya dan perbaiki, minimal dua putaran, lint 0 FAIL."} ${jalur === "menengah" ? "" : "5) Setelah kamu selesai, SERVER menjalankan kritikus independen (vdj-jury, buta) dan memberi daftar perbaikan bila skornya rendah; kamu tidak perlu menulis kartu skor sendiri."}`,
      "Server menghitung panggilan Skill kamu dan memeriksa berkas .vdj/research.md, .vdj/design.md, dan hasil lint (0 FAIL, termasuk pemeriksaan mobile 390 dan setiap rute #hash). Yang terlewat akan diminta ulang.",
    ] : [
      `REVISI RINGAN: ${P}/landing.html sudah ada. Edit file yang ada, jangan ulang dari nol dan jangan riset ulang kecuali pengguna minta referensi atau arah baru. Baca ${P}/.vdj/design.md (Concept Card dan sistem seni) dan patuhi. Panggil tool Skill vdj-ui saja (vdj-ux bila menyangkut alur/state). Setelah mengubah: lint.mjs sampai 0 FAIL, shots.mjs lalu LIHAT tangkapannya. Keputusan yang berubah ditulis ulang di design.md. Brief yang menyebut gaya dengan kata yang bisa dikutip menang atas undian.`,
    ]),
    ...(skills.includes("vibe-feedback") ? [`PELAJARAN DARI PENGGUNA: baca ${feedbackRel} sebelum mendesain atau merevisi. Itu kumpulan revisi dan persetujuan pengguna dari project sebelumnya; terapkan "Lakukan", jauhi "Hindari".`] : []),
    `Tulis HANYA di dalam ${P}/. JANGAN memakai cd ke subfolder: direktori kerja shell bertahan antar-perintah, dan berkas relatif jatuh di tempat salah. Selalu jalankan perintah dari akar repo dan tulis path lengkap ${P}/... (mis. ${P}/.vdj/research.md).`,
    "Jawab ringkas (maksimal 8 baris) dalam Bahasa Indonesia santai (gue/lo): konsep satu kalimat, keputusan utama, hasil periksa (angka lint, skor bila ada), asumsi dan data karangan, dan apa yang belum dicek. Jangan tempel kode di jawaban.",
    `Skill yang boleh dipakai: ${skills.join(", ") || "(tidak ada)"}.`,
  ].join("\n");
}

// Penyelamat: bila brain menulis dengan direktori kerja shell yang salah (mis. setelah cd research), berkas .vdj/ dan lainnya
// jatuh di <proyek>/<subfolder>/<P>/... (P = workspace/<id>). Salin yang belum ada ke tempat benar. Mengembalikan daftar berkas yang dipindah.
export function vdjRescueStray(dir, P) {
  const moved = [];
  try {
    for (const sub of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!sub.isDirectory() || sub.name.startsWith(".")) continue;
      const stray = path.join(dir, sub.name, ...P.split("/"));
      if (!fs.existsSync(stray)) continue;
      const walk = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = path.join(rel, e.name), from = path.join(d, e.name); if (e.isDirectory()) walk(from, r); else { const to = path.join(dir, r); if (!fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); moved.push(r.split(path.sep).join("/")); } } } };
      walk(stray, "");
    }
  } catch { /* penyelamatan best-effort */ }
  return moved;
}

// Pemeriksaan berkas (murni, bisa diuji): mengembalikan daftar masalah.
export function vdjFileProblems(dir, jalur, firstBuild) {
  const out = [];
  if (!firstBuild) return out;
  const nonEmpty = (f, minLines) => { try { return fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter((l) => l.trim()).length >= minLines; } catch { return false; } };
  if (!nonEmpty(".vdj/research.md", 5)) out.push("Berkas .vdj/research.md belum ada atau terlalu kosong (vdj-research: industri, pengguna, isi wajib, referensi).");
  // Gerbang riset klien: research.md harus punya baris "Fakta klien:" (fakta dengan sumber http, atau tegas fiktif/tidak terverifikasi)
  try {
    const rm = fs.readFileSync(path.join(dir, ".vdj", "research.md"), "utf8"); const line = (rm.match(/^\s*Fakta klien:(.*)$/im) || [])[1];
    if (rm.split("\n").filter((l) => l.trim()).length >= 5 && (!line || !(/https?:\/\//i.test(rm) || /fiktif|tidak terverifikasi|tidak ada/i.test(line)))) out.push("Berkas .vdj/research.md belum punya baris \"Fakta klien:\" yang valid: amati situs resmi klien (amati.mjs) dan tulis fakta terverifikasi dengan URL sumber, atau tulis \"tidak ada (klien fiktif)\". Jangan memakai nama properti/lokasi yang tidak ada di situs resmi.");
  } catch { /* research.md belum ada: sudah dilaporkan di atas */ }
  if (!nonEmpty(".vdj/design.md", 10)) out.push("Berkas .vdj/design.md belum ada atau terlalu kosong (vdj-ui: Concept Card, palet per peran, font, bentuk section).");
  // Gerbang font: proyek persuade/experience (territory.json tanpa mode operate) harus memilih pasangan font dari undian industri
  // (font.mjs pair ... --save <id> --project <dir> menulis .vdj/font.json) atau menulis alasan "menyimpang" di design.md.
  try {
    const t0 = JSON.parse(fs.readFileSync(path.join(dir, ".vdj", "territory.json"), "utf8"));
    if (t0.mode !== "operate" && !fs.existsSync(path.join(dir, ".vdj", "font.json")) && !fs.existsSync(path.join(dir, "app", "dist", "index.html"))) {
      let dz = ""; try { dz = fs.readFileSync(path.join(dir, ".vdj", "design.md"), "utf8"); } catch {}
      if (!/menyimpang/i.test(dz)) out.push("Pasangan font belum dari undian industri: jalankan `node .claude/skills/vdj-ui/scripts/font.mjs pair --brief \"<brief>\" --project " + path.relative(process.cwd(), dir).split(path.sep).join("/") + "`, pilih satu kandidat, simpan dengan --save <id>, lalu unduh fontnya (atau tulis alasan \"menyimpang\" di .vdj/design.md bila brief menyebut font tertentu).");
    }
  } catch { /* tidak ada territory.json: gerbang tidak berlaku */ }
  // Gerbang layout: proyek persuade/experience harus memilih referensi layout (layout.mjs --save) atau menulis alasan "menyimpang".
  try {
    const t1 = JSON.parse(fs.readFileSync(path.join(dir, ".vdj", "territory.json"), "utf8"));
    if (t1.mode !== "operate" && !fs.existsSync(path.join(dir, ".vdj", "layout.json")) && !fs.existsSync(path.join(dir, "app", "dist", "index.html"))) {
      let dz = ""; try { dz = fs.readFileSync(path.join(dir, ".vdj", "design.md"), "utf8"); } catch {}
      if (!/menyimpang/i.test(dz)) out.push("Referensi layout belum dipilih: jalankan `node .claude/skills/vdj-research/scripts/layout.mjs --brief \"<brief>\" --project " + path.relative(process.cwd(), dir).split(path.sep).join("/") + "`, pelajari referensinya, tulis bagian \"Referensi layout\" di .vdj/design.md (diambil / sengaja tidak), lalu simpan dengan --save <id,id>.");
    }
  } catch { /* tidak ada territory.json: gerbang tidak berlaku */ }
  // Gerbang pola beranda operate: bila territory.mjs --mode operate mengundi pola, proyek HTML harus memakai kerangkanya
  // (css/pola.css tersalin dan kelas p-<id> dipakai di HTML/JS) atau mencatat alasan menyimpang ("menyimpang") di design.md.
  try {
    const t = JSON.parse(fs.readFileSync(path.join(dir, ".vdj", "territory.json"), "utf8"));
    if (t.mode === "operate" && /^[a-z]+$/.test(t.pola || "") && !fs.existsSync(path.join(dir, "app", "dist", "index.html"))) {
      const read = (f) => { try { return fs.readFileSync(path.join(dir, f), "utf8"); } catch { return ""; } };
      const jsDir = path.join(dir, "js");
      const code = [read("landing.html"), ...(fs.existsSync(jsDir) ? fs.readdirSync(jsDir).filter((f) => f.endsWith(".js") && f !== "pola.js").map((f) => read("js/" + f)) : [])].join("\n");
      const dipakai = fs.existsSync(path.join(dir, "css", "pola.css")) && new RegExp("\\bp-" + t.pola + "\\b").test(code);
      const alasan = /menyimpang/i.test(read(".vdj/design.md"));
      if (!dipakai && !alasan) out.push(`Beranda operate belum memakai kerangka pola undian "${t.pola}": jalankan \`node .claude/skills/vdj-ux/scripts/kit.mjs cms <folder> --pola ${t.pola}\` (memasang kerangka ke #view-daftar; css/pola.css dan kelas p-${t.pola} harus terpakai), atau tulis di .vdj/design.md satu baris alasan "menyimpang" dari pola undian.`);
    }
  } catch { /* tidak ada territory.json operate: gerbang tidak berlaku */ }
  return out;
}

// Yang diperiksa lint: app/dist bila ada (disajikan otomatis oleh skrip), selain itu landing.html. Path relatif ke root repo.
export function vdjTarget(P, dir) { return fs.existsSync(path.join(dir, "app", "dist", "index.html")) ? `${P}/app/dist` : `${P}/landing.html`; }

// Pagar mekanis: lint.mjs dari vdj-ui dengan --json. ok:false bila browser tidak ada (tidak memblokir).
export function runVdjLint(target) {
  return new Promise((resolve) => {
    execFile(process.execPath, [".claude/skills/vdj-ui/scripts/lint.mjs", target, "--json"], { cwd: process.cwd(), timeout: 240000, maxBuffer: 8 * 1024 * 1024, windowsHide: true }, (e, out) => {
      try {
        const list = JSON.parse(out); const fails = list.filter((f) => f.level === "FAIL");
        resolve({ ok: true, count: fails.length, lines: fails.slice(0, 5).map((f) => `${f.code} [${f.w}]: ${String(f.msg).slice(0, 170)}`) });
      } catch { resolve({ ok: false, count: 0, lines: [] }); }
    });
  });
}

// ---------- Kritikus independen (vdj-jury) yang dijalankan SERVER, bukan brain pembuat ----------
export const CRITIC_MIN = { penuh: 6.5, flagship: 7.5 }; // ambang total; kriteria apa pun < 5 juga memicu perbaikan

// Mengurai balasan kritikus ("Total: 6.2", "Design: 6 | berkas | bukti", ...). null bila format tidak dikenali.
export function parseCriticReply(text) {
  const t = String(text || "");
  const num = (re) => { const m = t.match(re); return m ? parseFloat(m[1].replace(",", ".")) : null; };
  const total = num(/^\s*\**Total\**:\s*\**\s*([\d.,]+)/im);
  const scores = { design: num(/^\s*\**Design\**:\s*([\d.,]+)/im), usability: num(/^\s*\**Usability\**:\s*([\d.,]+)/im), creativity: num(/^\s*\**Creativity\**:\s*([\d.,]+)/im), content: num(/^\s*\**Content\**:\s*([\d.,]+)/im) };
  if (total == null || Object.values(scores).some((v) => v == null)) return null;
  const fixAt = t.search(/^\s*\**Perbaikan\**:/im);
  const fixes = fixAt < 0 ? [] : t.slice(fixAt).split(/\r?\n/).slice(1).map((l) => l.trim()).filter((l) => /^\d+[.)]/.test(l));
  return { total, scores, fixes, raw: t };
}

// Masalah yang harus diperbaiki brain berdasarkan skor kritikus (kosong = lolos).
export function criticProblems(parsed, jalur) {
  if (!parsed) return [];
  const min = CRITIC_MIN[jalur] || 0; const out = [];
  const low = Object.entries(parsed.scores).filter(([, v]) => v < 5).map(([k, v]) => `${k} ${v}`);
  if (min && parsed.total < min) out.push(`total ${parsed.total} < ${min}`);
  if (low.length) out.push(`kriteria di bawah 5: ${low.join(", ")}`);
  // temuan kriteria bernilai terendah dikerjakan lebih dulu (urutan stabil untuk skor sama)
  const rank = (f) => { const m = String(f).match(/^\s*\d*\.?\s*\[(\w+)\]/); const k = m && Object.keys(parsed.scores).find((x) => x.toLowerCase() === m[1].toLowerCase()); return k ? parsed.scores[k] : 99; };
  const fixes = parsed.fixes.map((f, i) => [f, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  return out.length ? [...out, ...fixes.slice(0, 8)] : [];
}

export function criticPrompt() {
  return [
    "Kamu juri desain yang skeptis. Kamu menilai sebuah mockup hanya dari bukti di folder kerja ini: kamu tidak tahu apa maksud pembuatnya dan tidak boleh mencari tahu. Hanya baca berkas di folder ini (rubrik.md dan bukti/). Jangan membaca kode.",
    "Bukti: bukti/shots/ berisi tangkapan PNG (tanpa awalan = halaman pembuka; awalan nama-rute = layar lain; 1280 = desktop, 390 = mobile; -sN = urutan layar; awalan keadaan- = setelah interaksi: dialog, menu, detail, galat form, data kosong/galat), bukti/pagar-mekanis.txt, bukti/teks-terlihat.txt.",
    "Langkah: 1) baca rubrik.md. 2) Lihat SEMUA tangkapan satu per satu, desktop lalu mobile. 3) Baca pagar-mekanis.txt dan teks-terlihat.txt. 4) Tulis satu kalimat bacaan idemu sebelum menilai. 5) Nilai tiap kriteria 1-10 dengan bukti `kriteria: skor | berkas | apa yang terlihat`; tanpa bukti tanpa poin; 8 ke atas butuh tiga bukti spesifik. Untuk app/CMS/dashboard baca Creativity sebagai ketepatan ritme dan satu momen khas. 6) Tes cepat: (a) bingkai pertama kuat sebagai poster? (b) tiap section/layar berbeda bentuk? (c) mobile dirancang atau menyusut? (d) hal paling terasa buatan AI/template dan di berkas mana? (e) jika logo diganti kompetitor, apakah halaman tetap jalan? 7) Perbaikan berurut dampak, maksimal 8, bentuk `[kriteria] berkas: apa yang salah, apa yang diubah`. 8) Total = 0.4 Design + 0.3 Usability + 0.2 Creativity + 0.1 Content.",
    "Keluaran persis (tanpa tambahan lain):",
    "Bacaan ide: ...", "Total: x.x", "Design: x | berkas | bukti", "Usability: x | berkas | bukti", "Creativity: x | berkas | bukti", "Content: x | berkas | bukti", "Tes cepat: a) ... b) ... c) ... d) ... e) ...", "Perbaikan:", "1. [kriteria] berkas: ...",
  ].join("\n");
}

// Membatasi jumlah tangkapan yang dibaca kritikus (token gambar menumpuk di konteksnya): jatah per rute dan lebar = max(2, max / jumlah kelompok) (halaman tunggal tetap terlihat utuh), lalu total <= max
// dengan membuang layar mobile lanjutan lebih dulu. Mengembalikan nama berkas yang dipertahankan.
export function capShots(names, max = 12) {
  // tangkapan keadaan (interaksi) punya jatah sendiri (maks 4) supaya tidak tergusur layar biasa
  const isState = (n) => n.startsWith("keadaan-");
  const states = ["dialog", "detail", "menu", "kosong", "galatform", "galat"].flatMap((s) => names.filter((n) => n.startsWith(`keadaan-${s}-`)).sort().reverse().slice(0, 1)).slice(0, 4);
  const info = names.filter((n) => !isState(n)).map((n) => { const m = /^(?:(.*)-)?(\d+)-s(\d+)\.png$/.exec(n); return { n, g: m ? `${m[1] || ""}|${m[2]}` : n, w: m ? +m[2] : 0, i: m ? +m[3] : 1 }; });
  const groups = new Set(info.map((x) => x.g)).size, per = Math.max(2, Math.floor(max / Math.max(1, groups)));
  let keep = info.filter((x) => x.i <= per);
  while (keep.length > max) { const drop = [...keep].reverse().find((x) => x.i > 1 && x.w < 700) || [...keep].reverse().find((x) => x.i > 1) || keep[keep.length - 1]; keep = keep.filter((x) => x !== drop); }
  return new Set([...keep.map((x) => x.n), ...states]);
}

// Mengumpulkan bukti buta (bukti.mjs, rute hash otomatis) ke folder sementara terpisah dari repo; mengembalikan folder itu.
export function collectCriticEvidence(target, os, { scale = 0.75, max = 12 } = {}) {
  return new Promise((resolve) => {
    const stage = fs.mkdtempSync(path.join(os.tmpdir(), "vdj-kritikus-"));
    execFile(process.execPath, [".claude/skills/vdj-jury/scripts/bukti.mjs", target, "--nama", "hasil", "--out", path.join(stage, "raw"), "--scale", String(scale)], { cwd: process.cwd(), timeout: 420000, maxBuffer: 8 * 1024 * 1024, windowsHide: true }, () => {
      try {
        const src = path.join(stage, "raw", "hasil", "bukti");
        if (!fs.existsSync(path.join(src, "shots"))) return resolve({ ok: false, stage });
        fs.cpSync(src, path.join(stage, "bukti"), { recursive: true });
        const sd = path.join(stage, "bukti", "shots"); const kept = capShots(fs.readdirSync(sd), max); for (const f of fs.readdirSync(sd)) if (!kept.has(f)) fs.rmSync(path.join(sd, f), { force: true });
        fs.copyFileSync(path.join(process.cwd(), ".claude", "skills", "vdj-jury", "references", "rubrik.md"), path.join(stage, "rubrik.md"));
        fs.rmSync(path.join(stage, "raw"), { recursive: true, force: true });
        resolve({ ok: true, stage });
      } catch { resolve({ ok: false, stage }); }
    });
  });
}

export function criticCard(parsed, before, rawPath) {
  const sc = parsed.scores;
  return [`# Kartu skor kritikus independen (dijalankan server)`, `Perkiraan, bukan afiliasi Awwwards. Kritikus independen: subagent baru, hanya bukti (tangkapan, pagar mekanis, teks terlihat).`, ``,
    `**Total:** ${parsed.total}${before != null ? ` (sebelum perbaikan: ${before})` : ""}  |  Design ${sc.design}, Usability ${sc.usability}, Creativity ${sc.creativity}, Content ${sc.content}`, ``,
    `## Balasan kritikus`, parsed.raw.trim(), ``].join("\n");
}
