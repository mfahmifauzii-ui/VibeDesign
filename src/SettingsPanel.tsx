import React, { useEffect, useState } from "react";

type Api = (action: string, args: any) => Promise<any>;
export type BrainView = { model: string; effort: string; claudeModel: string; efforts: string[]; jalur?: string; jalurs?: string[]; motor?: string; motors?: string[] };
export const JALUR_HINT: Record<string, string> = { penuh: "Riset industri + 2-3 situs, konsep, periksa, skor juri (default)", menengah: "Riset ringan, 1 putaran periksa, tanpa skor juri", flagship: "Seperti penuh + referensi rasa lintas industri, gerak sinematik, skor juri >= 7,5" };
export const MOTOR_HINT: Record<string, string> = { vdj: "Skill vdj: konsep, gambar lalu palet, lint dan skor juri (default)", dk: "Skill dk-*: gerbang scan.py HF1-HF15 (motor lama)" };
export const CLAUDE_MODELS = [{ id: "claude-sonnet-5-5", label: "Sonnet 5.5" }, { id: "claude-opus-5-5", label: "Opus 5.5" }, { id: "claude-fable-5-2", label: "Fable 5.2" }, { id: "claude-haiku-5-5", label: "Haiku 5.5" }];

// Pengaturan brain yang dipakai di Home dan di dalam workspace: model, effort, koneksi Claude. Brain hanya Claude Code CLI.
type Part = "brain" | "claude" | "image";
type CfAccount = { label: string; accountId: string; tokenHint: string };
type ImageView = { accounts: CfAccount[]; failover: boolean; steps: number; dailyFree: number; estimate: { steps: number; neurons: number; perDay: number }[] };
export default function SettingsPanel({ api, onBrain, parts = ["brain", "claude", "image"] }: { api: Api; onBrain?: (b: BrainView) => void; parts?: Part[] }) {
  const show = (p: Part) => parts.includes(p);
  const [brain, setBrain] = useState<BrainView | null>(null);
  const [msg, setMsg] = useState("");
  const [claude, setClaude] = useState<{ loggedIn: boolean; email?: string; error?: string } | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [loginUrl, setLoginUrl] = useState("");
  const [img, setImg] = useState<ImageView | null>(null);
  const [fLabel, setFLabel] = useState("");
  const [fAcc, setFAcc] = useState("");
  const [fTok, setFTok] = useState("");
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [imgMsg, setImgMsg] = useState("");

  const put = (v: BrainView) => { setBrain(v); onBrain?.(v); };
  const checkClaude = async () => { try { const r = await api("claude.status", {}); setClaude(r); return r; } catch { setClaude({ loggedIn: false, error: "Server tidak merespons" }); return null; } };

  const loadImg = (v: ImageView) => setImg(v);
  useEffect(() => { api("brain.get", {}).then(setBrain).catch((e) => setMsg(e.message)); checkClaude(); if (show("image")) api("image.get", {}).then(loadImg).catch((e) => setImgMsg(e.message)); }, []);
  async function imgCall(action: string, args: any, ok: string) {
    try { loadImg(await api(action, args)); setImgMsg(ok); return true; } catch (e: any) { setImgMsg(e.message); return false; }
  }
  const resetForm = () => { setFLabel(""); setFAcc(""); setFTok(""); setEditIdx(null); };
  async function saveAccount() {
    if (await imgCall("image.account.save", { index: editIdx ?? undefined, label: fLabel, accountId: fAcc, token: fTok }, editIdx === null ? "Akun ditambahkan." : "Akun diperbarui.")) resetForm();
  }
  function startEdit(i: number) { const a = img!.accounts[i]; setEditIdx(i); setFLabel(a.label); setFAcc(a.accountId); setFTok(""); setImgMsg(""); }
  const est = img?.estimate.find((e) => e.steps === img.steps);
  useEffect(() => {
    if (!connecting) return;
    const t = setInterval(async () => { const r = await checkClaude(); if (r?.loggedIn) { setConnecting(false); setMsg("Claude terhubung."); } }, 2000);
    return () => clearInterval(t);
  }, [connecting]);

  async function apply(patch: { model?: string; effort?: string; jalur?: string; motor?: string }) {
    try { put(await api("brain.set", patch)); setMsg(""); } catch (e: any) { setMsg(e.message); }
  }
  async function connect() {
    setConnecting(true); setLoginUrl(""); setMsg("");
    try { const r = await api("claude.login", {}); if (!r.started) throw new Error(r.error || "Gagal memulai login"); setLoginUrl(r.url || ""); } catch (e: any) { setMsg(e.message); setConnecting(false); }
  }

  const value = brain?.model || "";
  const known = CLAUDE_MODELS.some((m) => m.id === value);

  return (
    <div className="space-y-4">
      {show("brain") && <section className="glass p-3" aria-labelledby="sp-brain">
        <p id="sp-brain" className="font-bold text-[14px]">Brain: Claude Code CLI</p>
        <label className="flex items-center gap-2 mt-3"><span className="text-[12.5px] shrink-0">Model</span>
          <select value={value} onChange={(e) => apply({ model: e.target.value })} className="ml-auto min-w-0 max-w-full glass-input px-2 mono text-[12px]" style={{ height: 44 }}>
            {!known && brain && <option value={value}>{brain.model || "(belum dipilih)"}</option>}
            {CLAUDE_MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 mt-3"><span className="text-[12.5px]">Effort</span>
          <select value={brain?.effort || "medium"} onChange={(e) => apply({ effort: e.target.value })} className="ml-auto glass-input px-2 mono text-[12px]" style={{ height: 44 }}>{(brain?.efforts || ["low", "medium", "high", "xhigh", "max"]).map((e) => <option key={e} value={e}>{e}</option>)}</select>
        </label>
        <label className="flex items-center gap-2 mt-3"><span className="text-[12.5px]">Motor</span>
          <select value={brain?.motor || "vdj"} onChange={(e) => apply({ motor: e.target.value })} className="ml-auto glass-input px-2 mono text-[12px]" style={{ height: 44 }}>{(brain?.motors || ["vdj", "dk"]).map((m) => <option key={m} value={m}>{m}</option>)}</select>
        </label>
        <p className="text-[11.5px] text-[var(--muted)] leading-relaxed mt-1">{MOTOR_HINT[brain?.motor || "vdj"]}</p>
        <label className="flex items-center gap-2 mt-3"><span className="text-[12.5px]">Jalur</span>
          <select value={brain?.jalur || "penuh"} onChange={(e) => apply({ jalur: e.target.value })} className="ml-auto glass-input px-2 mono text-[12px]" style={{ height: 44 }}>{(brain?.jalurs || ["penuh", "menengah", "flagship"]).map((j) => <option key={j} value={j}>{j}</option>)}</select>
        </label>
        <p className="text-[11.5px] text-[var(--muted)] leading-relaxed mt-1">{JALUR_HINT[brain?.jalur || "penuh"]}</p>
        <p className="text-[11.5px] text-[var(--muted)] leading-relaxed mt-2">Di chat bisa juga lewat <span className="mono">/model</span>, <span className="mono">/effort</span>, dan <span className="mono">/jalur</span>.</p>
      </section>}

      {show("claude") && <section className="glass p-3" aria-labelledby="sp-claude">
        <p id="sp-claude" className="font-bold text-[14px]">Koneksi Claude</p>
        <p className="mono text-[11.5px] text-[var(--muted)] mt-1">{claude == null ? "memeriksa…" : claude.loggedIn ? `Terhubung${claude.email ? ` • ${claude.email}` : ""}` : "Belum terhubung"}</p>
        {!claude?.loggedIn && (connecting
          ? <p className="text-[12px] mt-2">Menunggu login di browser… {loginUrl && <a href={loginUrl} target="_blank" rel="noopener noreferrer" className="underline">Buka halaman login</a>}</p>
          : <button onClick={connect} className="btn btn-primary btn-sm w-full mt-2">Hubungkan dengan Claude</button>)}
      </section>}

      {show("image") && <section className="glass p-3" aria-labelledby="sp-image">
        <p id="sp-image" className="font-bold text-[14px]">Gambar AI: Cloudflare Workers AI</p>
        <p className="text-[11.5px] text-[var(--muted)] leading-relaxed mt-1">Model flux-1-schnell. Kunci disimpan di <span className="mono">.env</span> lokal, tidak masuk git, dan tidak dikirim balik ke browser. Akun paling atas dipakai lebih dulu; sisanya cadangan.</p>
        <ol className="mt-3 space-y-2" aria-label="Akun Cloudflare, urut prioritas">
          {(img?.accounts || []).map((a, i, all) => (
            <li key={a.accountId} className="glass-input p-2" aria-current={i === 0 ? "true" : undefined}>
              <div className="flex items-center gap-2">
                <span className="mono text-[11px] px-1.5 rounded border border-[var(--border,currentColor)]">{i === 0 ? "Utama" : `Cadangan ${i}`}</span>
                <span className="text-[13px] font-semibold truncate">{a.label}</span>
              </div>
              <p className="mono text-[11px] text-[var(--muted)] mt-1">{a.accountId.slice(0, 6)}…{a.accountId.slice(-4)} • token …{a.tokenHint}</p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                <button aria-label={`Naikkan prioritas ${a.label}`} disabled={i === 0} onClick={() => imgCall("image.account.move", { index: i, dir: -1 }, "")} className="btn btn-ghost btn-sm" style={{ minHeight: 44, minWidth: 44 }}>↑</button>
                <button aria-label={`Turunkan prioritas ${a.label}`} disabled={i === all.length - 1} onClick={() => imgCall("image.account.move", { index: i, dir: 1 }, "")} className="btn btn-ghost btn-sm" style={{ minHeight: 44, minWidth: 44 }}>↓</button>
                <button onClick={() => startEdit(i)} className="btn btn-ghost btn-sm" style={{ minHeight: 44 }}>Ubah</button>
                <button onClick={() => { if (confirm(`Hapus akun "${a.label}"?`)) imgCall("image.account.remove", { index: i }, "Akun dihapus."); }} className="btn btn-ghost btn-sm" style={{ minHeight: 44 }}>Hapus</button>
              </div>
            </li>
          ))}
          {img && !img.accounts.length && <li className="text-[12px] text-[var(--muted)]">Belum ada akun. Tambahkan di bawah.</li>}
        </ol>
        <div className="mt-3 border-t border-[var(--border,rgba(128,128,128,.3))] pt-3">
          <p className="text-[12.5px] font-semibold">{editIdx === null ? "Tambah akun" : `Ubah akun: ${img?.accounts[editIdx]?.label}`}</p>
          <label className="block mt-2"><span className="text-[12.5px]">Nama (opsional)</span>
            <input value={fLabel} onChange={(e) => setFLabel(e.target.value)} maxLength={40} placeholder="mis. Akun Gmail kedua" className="w-full mt-1 glass-input px-2 text-[12px]" style={{ height: 44 }} /></label>
          <label className="block mt-2"><span className="text-[12.5px]">Account ID</span>
            <input value={fAcc} onChange={(e) => setFAcc(e.target.value)} autoComplete="off" spellCheck={false} placeholder="32 karakter heksadesimal" className="w-full mt-1 glass-input px-2 mono text-[12px]" style={{ height: 44 }} /></label>
          <label className="block mt-2"><span className="text-[12.5px]">API token Workers AI</span>
            <input type="password" value={fTok} onChange={(e) => setFTok(e.target.value)} autoComplete="off" spellCheck={false} placeholder={editIdx === null ? "Tempel token" : "Kosongkan untuk mempertahankan token lama"} className="w-full mt-1 glass-input px-2 mono text-[12px]" style={{ height: 44 }} /></label>
          <div className="flex gap-2 mt-3">
            <button onClick={saveAccount} className="btn btn-primary btn-sm flex-1" style={{ minHeight: 44 }}>{editIdx === null ? "Tambah akun" : "Simpan perubahan"}</button>
            {editIdx !== null && <button onClick={resetForm} className="btn btn-ghost btn-sm" style={{ minHeight: 44 }}>Batal</button>}
          </div>
        </div>
        <label className="flex items-start gap-2 mt-3" style={{ minHeight: 44 }}>
          <input type="checkbox" checked={img?.failover ?? true} onChange={(e) => imgCall("image.options", { failover: e.target.checked }, "")} className="mt-1" style={{ width: 20, height: 20 }} />
          <span className="text-[12.5px] leading-snug">Pindah otomatis ke akun berikutnya bila jatah harian akun yang dipakai habis</span>
        </label>
        <label className="flex items-center gap-2 mt-2"><span className="text-[12.5px] shrink-0">Step</span>
          <select value={img?.steps ?? 1} onChange={(e) => imgCall("image.options", { steps: Number(e.target.value) }, "")} className="ml-auto min-w-0 glass-input px-2 mono text-[12px]" style={{ height: 44 }}>
            {(img?.estimate || []).map((e) => <option key={e.steps} value={e.steps}>{e.steps} step • ±{e.neurons} Neurons{e.steps === 1 ? " (draft)" : e.steps === 4 ? " (final)" : ""}</option>)}
          </select>
        </label>
        <p className="text-[11.5px] text-[var(--muted)] leading-relaxed mt-1" aria-live="polite">{est ? `Satu gambar 1024×1024 ±${est.neurons} Neurons. Jatah gratis ${img!.dailyFree.toLocaleString("id-ID")} per hari per akun cukup untuk ±${est.perDay} gambar. Perkiraan dari harga resmi; cek angka asli di dashboard Cloudflare.` : "Memuat…"}</p>
        {imgMsg && <p role="status" className="text-[12px] mt-2 [overflow-wrap:anywhere]">{imgMsg}</p>}
      </section>}

      {msg && <p role="status" className="text-[12px] [overflow-wrap:anywhere]">{msg}</p>}
    </div>
  );
}
