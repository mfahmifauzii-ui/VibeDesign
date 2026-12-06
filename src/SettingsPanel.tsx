import React, { useEffect, useState } from "react";
import { Zap, Trash2, Lock } from "lucide-react";

type Api = (action: string, args: any) => Promise<any>;
export type BrainView = { provider: "claude" | "gemini"; model: string; effort: string; claudeModel: string; geminiModel: string; gemini: { hasKey: boolean; last4: string }; efforts: string[] };
export const CLAUDE_MODELS = [{ id: "claude-sonnet-5-5", label: "Sonnet 5.5" }, { id: "claude-opus-5-5", label: "Opus 5.5" }, { id: "claude-fable-5-2", label: "Fable 5.2" }, { id: "claude-haiku-5-5", label: "Haiku 5.5" }];

// Pengaturan brain yang dipakai di Home dan di dalam workspace: provider, model, effort, API key Gemini, koneksi Claude.
type Part = "brain" | "claude" | "gemini";
export default function SettingsPanel({ api, onBrain, parts = ["brain", "claude", "gemini"] }: { api: Api; onBrain?: (b: BrainView) => void; parts?: Part[] }) {
  const show = (p: Part) => parts.includes(p);
  const [brain, setBrain] = useState<BrainView | null>(null);
  const [gm, setGm] = useState<{ id: string; label: string }[]>([]);
  const [keyInput, setKeyInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [claude, setClaude] = useState<{ loggedIn: boolean; email?: string; error?: string } | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [loginUrl, setLoginUrl] = useState("");

  const put = (v: BrainView) => { setBrain(v); onBrain?.(v); };
  const checkClaude = async () => { try { const r = await api("claude.status", {}); setClaude(r); return r; } catch { setClaude({ loggedIn: false, error: "Server tidak merespons" }); return null; } };

  useEffect(() => { api("brain.get", {}).then(setBrain).catch((e) => setMsg(e.message)); checkClaude(); }, []);
  useEffect(() => {
    if (!brain?.gemini.hasKey) { setGm([]); return; }
    api("gemini.models", {}).then((r) => setGm(r.models || [])).catch((e) => setMsg(e.message));
  }, [brain?.gemini.hasKey]);
  useEffect(() => {
    if (!connecting) return;
    const t = setInterval(async () => { const r = await checkClaude(); if (r?.loggedIn) { setConnecting(false); setMsg("Claude terhubung."); } }, 2000);
    return () => clearInterval(t);
  }, [connecting]);

  async function apply(patch: { provider?: string; model?: string; effort?: string }) {
    try { put(await api("brain.set", patch)); setMsg(""); } catch (e: any) { setMsg(e.message); }
  }
  async function saveKey() {
    setBusy(true); setMsg("");
    try { put(await api("gemini.setKey", { key: keyInput })); setKeyInput(""); setMsg("Key valid dan tersimpan di server."); } catch (e: any) { setMsg(`Gagal: ${e.message}`); }
    setBusy(false);
  }
  async function removeKey() { try { put(await api("gemini.clearKey", {})); setMsg("Key dihapus."); } catch (e: any) { setMsg(e.message); } }
  async function connect() {
    setConnecting(true); setLoginUrl(""); setMsg("");
    try { const r = await api("claude.login", {}); if (!r.started) throw new Error(r.error || "Gagal memulai login"); setLoginUrl(r.url || ""); } catch (e: any) { setMsg(e.message); setConnecting(false); }
  }

  const value = brain ? `${brain.provider}:${brain.model}` : "";
  const known = CLAUDE_MODELS.some((m) => `claude:${m.id}` === value) || gm.some((m) => `gemini:${m.id}` === value);

  return (
    <div className="space-y-4">
      {show("brain") && <section className="glass p-3" aria-labelledby="sp-brain">
        <p id="sp-brain" className="font-bold text-[14px]">Brain</p>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button onClick={() => apply({ provider: "claude" })} aria-pressed={brain?.provider !== "gemini"} className={`btn btn-sm btn-flex ${brain?.provider !== "gemini" ? "btn-active" : "btn-ghost"}`}>Claude Code CLI</button>
          <button onClick={() => apply({ provider: "gemini" })} aria-pressed={brain?.provider === "gemini"} className={`btn btn-sm btn-flex ${brain?.provider === "gemini" ? "btn-active" : "btn-ghost"}`}>Gemini API</button>
        </div>
        <label className="flex items-center gap-2 mt-3"><span className="text-[12.5px] shrink-0">Model</span>
          <select value={value} onChange={(e) => { const [p, ...id] = e.target.value.split(":"); apply({ provider: p, model: id.join(":") }); }} className="ml-auto min-w-0 max-w-full glass-input px-2 mono text-[12px]" style={{ height: 44 }}>
            {!known && brain && <option value={value}>{brain.model || "(belum dipilih)"}</option>}
            <optgroup label="Claude">{CLAUDE_MODELS.map((m) => <option key={m.id} value={`claude:${m.id}`}>{m.label}</option>)}</optgroup>
            {gm.length > 0 && <optgroup label="Gemini">{gm.map((m) => <option key={m.id} value={`gemini:${m.id}`}>{m.label}</option>)}</optgroup>}
          </select>
        </label>
        <label className="flex items-center gap-2 mt-3"><span className="text-[12.5px]">Effort</span>
          <select value={brain?.effort || "medium"} onChange={(e) => apply({ effort: e.target.value })} className="ml-auto glass-input px-2 mono text-[12px]" style={{ height: 44 }}>{(brain?.efforts || ["low", "medium", "high", "xhigh", "max"]).map((e) => <option key={e} value={e}>{e}</option>)}</select>
        </label>
        <p className="text-[11.5px] text-[var(--muted)] leading-relaxed mt-2">Di chat bisa juga lewat <span className="mono">/model</span> dan <span className="mono">/effort</span>. Untuk Gemini, effort hanya berlaku di keluarga 2.5.</p>
      </section>}

      {show("claude") && <section className="glass p-3" aria-labelledby="sp-claude">
        <p id="sp-claude" className="font-bold text-[14px]">Koneksi Claude</p>
        <p className="mono text-[11.5px] text-[var(--muted)] mt-1">{claude == null ? "memeriksa…" : claude.loggedIn ? `Terhubung${claude.email ? ` • ${claude.email}` : ""}` : "Belum terhubung"}</p>
        {!claude?.loggedIn && (connecting
          ? <p className="text-[12px] mt-2">Menunggu login di browser… {loginUrl && <a href={loginUrl} target="_blank" rel="noopener noreferrer" className="underline">Buka halaman login</a>}</p>
          : <button onClick={connect} className="btn btn-primary btn-sm w-full mt-2">Hubungkan dengan Claude</button>)}
      </section>}

      {show("gemini") && <section className="glass p-3" aria-labelledby="sp-gemini">
        <p id="sp-gemini" className="font-bold text-[14px]">Gemini API</p>
        <p className="mono text-[11.5px] text-[var(--muted)] mt-1">{brain?.gemini.hasKey ? `Key tersimpan •••• ${brain.gemini.last4}` : "Belum ada key"}</p>
        <input type="password" autoComplete="off" spellCheck={false} value={keyInput} onChange={(e) => setKeyInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && keyInput.trim() && !busy) saveKey(); }} aria-label="API key Gemini" placeholder={brain?.gemini.hasKey ? "Tempel key baru untuk mengganti" : "Tempel API key Gemini"} className="w-full mt-2 glass-input px-3 mono text-[13px] placeholder:text-[var(--muted2)]" style={{ height: 44 }} />
        <div className="flex gap-2 mt-2">
          <button onClick={saveKey} disabled={busy || !keyInput.trim()} className="btn btn-primary btn-sm btn-flex"><Zap size={14} /> {busy ? "Menguji…" : "Uji & simpan"}</button>
          {brain?.gemini.hasKey && <button onClick={removeKey} className="btn btn-ghost btn-sm btn-flex"><Trash2 size={14} /> Hapus key</button>}
        </div>
        <p className="mt-3 flex gap-1.5 text-[11.5px] leading-relaxed text-[var(--muted)]"><Lock size={13} className="shrink-0 mt-0.5" /> Key disimpan di file lokal proyek (workspace/.harness, tidak terenkripsi) dan tidak pernah dikirim balik ke browser. "Uji" hanya memanggil daftar model, tanpa generate.</p>
      </section>}

      {msg && <p role="status" className="text-[12px] [overflow-wrap:anywhere]">{msg}</p>}
    </div>
  );
}
