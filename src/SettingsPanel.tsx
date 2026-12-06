import React, { useEffect, useState } from "react";

type Api = (action: string, args: any) => Promise<any>;
export type BrainView = { model: string; effort: string; claudeModel: string; efforts: string[]; jalur?: string; jalurs?: string[] };
export const JALUR_HINT: Record<string, string> = { penuh: "Riset 3 kompetitor ber-bukti, semua gerbang (default)", menengah: "Riset ringan 1-2 kompetitor, gerbang anti-monoton tetap" };
export const CLAUDE_MODELS = [{ id: "claude-sonnet-5-5", label: "Sonnet 5.5" }, { id: "claude-opus-5-5", label: "Opus 5.5" }, { id: "claude-fable-5-2", label: "Fable 5.2" }, { id: "claude-haiku-5-5", label: "Haiku 5.5" }];

// Pengaturan brain yang dipakai di Home dan di dalam workspace: model, effort, koneksi Claude. Brain hanya Claude Code CLI.
type Part = "brain" | "claude";
export default function SettingsPanel({ api, onBrain, parts = ["brain", "claude"] }: { api: Api; onBrain?: (b: BrainView) => void; parts?: Part[] }) {
  const show = (p: Part) => parts.includes(p);
  const [brain, setBrain] = useState<BrainView | null>(null);
  const [msg, setMsg] = useState("");
  const [claude, setClaude] = useState<{ loggedIn: boolean; email?: string; error?: string } | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [loginUrl, setLoginUrl] = useState("");

  const put = (v: BrainView) => { setBrain(v); onBrain?.(v); };
  const checkClaude = async () => { try { const r = await api("claude.status", {}); setClaude(r); return r; } catch { setClaude({ loggedIn: false, error: "Server tidak merespons" }); return null; } };

  useEffect(() => { api("brain.get", {}).then(setBrain).catch((e) => setMsg(e.message)); checkClaude(); }, []);
  useEffect(() => {
    if (!connecting) return;
    const t = setInterval(async () => { const r = await checkClaude(); if (r?.loggedIn) { setConnecting(false); setMsg("Claude terhubung."); } }, 2000);
    return () => clearInterval(t);
  }, [connecting]);

  async function apply(patch: { model?: string; effort?: string; jalur?: string }) {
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
        <label className="flex items-center gap-2 mt-3"><span className="text-[12.5px]">Jalur</span>
          <select value={brain?.jalur || "penuh"} onChange={(e) => apply({ jalur: e.target.value })} className="ml-auto glass-input px-2 mono text-[12px]" style={{ height: 44 }}>{(brain?.jalurs || ["penuh", "menengah"]).map((j) => <option key={j} value={j}>{j}</option>)}</select>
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

      {msg && <p role="status" className="text-[12px] [overflow-wrap:anywhere]">{msg}</p>}
    </div>
  );
}
