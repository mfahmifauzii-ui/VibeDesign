// Brain alternatif: Gemini lewat API key. Agent loop dengan function calling, alat terbatas ke workspace + skill.
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";

const BASE = process.env.GEMINI_BASE || "https://generativelanguage.googleapis.com";
const PYTHON = process.env.PYTHON_BIN || "python";
const MAX_STEPS = 25;
const SCRIPTS = { search: "dk-core/scripts/search.py", fontpick: "dk-typography/scripts/fontpick.py", scan: "dk-audit/scripts/scan.py", shotcheck: "dk-audit/scripts/shotcheck.py", tastecheck: "dk-audit/scripts/tastecheck.py" };

const TOOLS = [{
  functionDeclarations: [
    { name: "list_dir", description: "Daftar isi folder (workspace/ atau .claude/skills/).", parameters: { type: "OBJECT", properties: { path: { type: "STRING" } }, required: ["path"] } },
    { name: "read_file", description: "Baca file teks di workspace/ atau .claude/skills/<skill aktif>/.", parameters: { type: "OBJECT", properties: { path: { type: "STRING" } }, required: ["path"] } },
    { name: "write_file", description: "Tulis file teks. Hanya boleh di dalam workspace/.", parameters: { type: "OBJECT", properties: { path: { type: "STRING" }, content: { type: "STRING" } }, required: ["path", "content"] } },
    { name: "run_script", description: "Jalankan skrip skill: search (dk-core search.py), fontpick, atau scan (audit). args = argumen CLI sebagai array.", parameters: { type: "OBJECT", properties: { script: { type: "STRING", enum: Object.keys(SCRIPTS) }, args: { type: "ARRAY", items: { type: "STRING" } } }, required: ["script", "args"] } },
  ],
}];

export async function listGeminiModels(key) {
  const res = await fetch(`${BASE}/v1beta/models?pageSize=200`, { headers: { "x-goog-api-key": key } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error?.message || `Gemini menolak (${res.status})`);
  return (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent") && /gemini/i.test(m.name))
    .map((m) => ({ id: m.name.replace(/^models\//, ""), label: m.displayName || m.name }));
}

// Anggaran berpikir hanya untuk keluarga 2.5; model lain memakai default-nya sendiri.
function thinkingConfig(model, effort) {
  if (!/2\.5/.test(model)) return undefined;
  const budget = { low: 1024, medium: 8192, high: 24576, xhigh: 32768, max: 32768 }[effort] ?? 8192;
  return { thinkingBudget: Math.min(budget, /flash/.test(model) ? 24576 : 32768) };
}

export async function runGemini({ onUsage, prompt, reset, key, model, effort, system, root, workspace, skillsDir, enabledSkills, historyFile, emit, signal }) {
  const inside = (base, abs) => { const r = path.relative(base, abs); return !r.startsWith("..") && !path.isAbsolute(r); };
  const resolve = (rel, write) => {
    const abs = path.resolve(root, String(rel || ""));
    if (abs.split(path.sep).includes(".harness")) throw new Error("Path dilarang");
    const inWs = inside(workspace, abs);
    if (write) { if (!inWs || abs === workspace) throw new Error("Tulis hanya boleh di workspace/"); return abs; }
    if (inWs) return abs;
    if (inside(skillsDir, abs)) {
      const id = path.relative(skillsDir, abs).split(path.sep)[0];
      if (id && !enabledSkills.includes(id)) throw new Error(`Skill ${id} tidak aktif`);
      return abs;
    }
    throw new Error("Path di luar workspace/ dan .claude/skills/");
  };

  const exec = {
    list_dir: ({ path: p }) => fs.readdirSync(resolve(p), { withFileTypes: true }).filter((e) => !e.name.startsWith(".")).map((e) => e.name + (e.isDirectory() ? "/" : "")).join("\n") || "(kosong)",
    read_file: ({ path: p }) => {
      const abs = resolve(p); const st = fs.statSync(abs);
      if (!st.isFile() || st.size > 200 * 1024) throw new Error("Bukan file teks atau terlalu besar (maks 200 KB)");
      return fs.readFileSync(abs, "utf8");
    },
    write_file: ({ path: p, content }) => {
      if (typeof content !== "string" || content.length > 2 * 1024 * 1024) throw new Error("Konten tidak valid atau terlalu besar");
      const abs = resolve(p, true); fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, content); return `ok (${content.length} karakter)`;
    },
    run_script: ({ script, args }) => new Promise((ok, fail) => {
      const rel = SCRIPTS[script]; if (!rel) return fail(new Error("Skrip tidak dikenal"));
      if (!enabledSkills.includes(rel.split("/")[0])) return fail(new Error("Skill tidak aktif"));
      const list = Array.isArray(args) ? args.map(String) : [];
      if (list.length > 30 || list.some((a) => a.length > 500)) return fail(new Error("Argumen terlalu banyak/panjang"));
      for (const a of list) { // argumen mirip path harus tetap di workspace/ atau skill
        if (/[\\/]|^[a-zA-Z]:|\.\./.test(a) && !a.startsWith("--")) { try { resolve(a); } catch { return fail(new Error(`Argumen ditolak: ${a}`)); } }
      }
      execFile(PYTHON, [path.join(skillsDir, rel), ...list], { cwd: root, timeout: 60000, maxBuffer: 1024 * 1024, windowsHide: true }, (e, out, err) =>
        e && !out ? fail(new Error((err || e.message).slice(0, 600))) : ok(String(out || err).slice(0, 8000)));
    }),
  };
  const label = (name, a = {}) => name === "run_script" ? `run_script ${a.script} ${(a.args || []).join(" ")}`.slice(0, 80) : `${name} ${String(a.path || "").split(/[\\/]/).pop()}`;

  let contents = [];
  if (!reset) { try { contents = JSON.parse(fs.readFileSync(historyFile, "utf8")); } catch {} }
  contents.push({ role: "user", parts: [{ text: prompt }] });

  let finalText = "";
  // Google kadang menjawab 429/500/503/504 sesaat (model ramai): coba lagi dengan jeda 3, 6, 12 detik sebelum menyerah.
  const post = async (body) => {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`${BASE}/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body), signal: AbortSignal.any([signal, AbortSignal.timeout(Number(process.env.GEMINI_TIMEOUT_MS) || 120000)]) }); // satu permintaan yang menggantung tidak boleh menahan run selamanya
      const j = await res.json().catch(() => ({}));
      if (res.ok) { onUsage?.(j.usageMetadata); return j; }
      if (![429, 500, 503, 504].includes(res.status) || attempt >= 3) throw new Error(j.error?.message || `Gemini menolak (${res.status})`);
      const wait = (Number(process.env.GEMINI_RETRY_MS) || 3000) * 2 ** attempt;
      emit({ t: "think", text: `Google sibuk (${res.status}), coba lagi dalam ${Math.round(wait / 100) / 10} detik…` });
      await new Promise((r) => setTimeout(r, wait));
    }
  };
  // Riwayat dibatasi ~300 KB; potong dari awal sampai kembali ke pesan user biasa agar pasangan call/response utuh.
  const save = () => {
    while (JSON.stringify(contents).length > 300 * 1024 && contents.length > 2) {
      contents.shift();
      while (contents.length && !(contents[0].role === "user" && contents[0].parts.some((p) => p.text))) contents.shift();
    }
    fs.writeFileSync(historyFile, JSON.stringify(contents));
  };
  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const body = { systemInstruction: { parts: [{ text: system }] }, contents, tools: TOOLS };
      const tc = thinkingConfig(model, effort); if (tc) body.generationConfig = { thinkingConfig: tc };
      const j = await post(body);
      const cand = j.candidates?.[0];
      const parts = cand?.content?.parts || [];
      if (!parts.length) throw new Error(`Gemini tidak memberi jawaban${cand?.finishReason ? ` (${cand.finishReason})` : ""}`);
      contents.push({ role: "model", parts });
      const text = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("");
      if (text) { emit({ t: "text", text }); finalText = text; }
      const calls = parts.filter((p) => p.functionCall);
      if (!calls.length) break;
      const responses = [];
      for (const { functionCall: fc } of calls) {
        emit({ t: "tool", name: fc.name, label: label(fc.name, fc.args) });
        let out;
        try { if (!exec[fc.name]) throw new Error("Alat tidak dikenal"); out = { result: await exec[fc.name](fc.args || {}) }; }
        catch (e) { out = { error: e.message }; }
        responses.push({ functionResponse: { name: fc.name, response: out } });
      }
      contents.push({ role: "user", parts: responses });
      if (step === MAX_STEPS - 1) finalText = finalText || "Berhenti: batas langkah tercapai.";
    }
  } catch (e) {
    // Simpan kemajuan agar percobaan berikutnya tidak membaca ulang semuanya; giliran model penutup menjaga urutan tetap valid.
    contents.push({ role: "model", parts: [{ text: `(Terputus: ${e.message}. Lanjutkan dari hasil di atas.)` }] });
    save();
    throw e;
  }
  save();
  return finalText;
}
