import React, { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Trash2, X, Settings, Sun, Moon, FolderOpen } from "lucide-react";
import SettingsPanel from "./SettingsPanel";
import { fileToB64, MAX_UPLOAD } from "./upload";

type Api = (action: string, args: any) => Promise<any>;
type Project = { id: string; name: string; updated: number; hasLanding: boolean; colors: string[] };
const PAGE = 12;

function ago(ts: number) {
  const m = Math.max(0, Date.now() - ts) / 60000;
  if (m < 1) return "baru saja";
  if (m < 60) return `${Math.floor(m)} menit lalu`;
  if (m < 1440) return `${Math.floor(m / 60)} jam lalu`;
  if (m < 43200) return `${Math.floor(m / 1440)} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID");
}

// Menjadi true sekali saja saat elemen mendekati layar.
function useInView<T extends Element>(rootMargin: string) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen] as const;
}

// Thumbnail lazy: landing.html baru diambil dan di-render setelah kartu mendekati layar.
function Thumb({ p, api }: { p: Project; api: Api }) {
  const [ref, seen] = useInView<HTMLDivElement>("300px");
  const [html, setHtml] = useState("");
  useEffect(() => {
    if (!seen || !p.hasLanding) return;
    let live = true;
    api("files.read", { project: p.id, path: "landing.html" }).then((r) => live && setHtml(r.content || "")).catch(() => {});
    return () => { live = false; };
  }, [seen, p.id, p.hasLanding, p.updated]);
  return (
    <div ref={ref} className="relative aspect-[16/10] overflow-hidden border-b border-[var(--border)] bg-[var(--glass-strong)]">
      {html ? (
        <iframe title={`Pratinjau ${p.name}`} sandbox="" srcDoc={html} tabIndex={-1} aria-hidden="true" className="absolute left-0 top-0 border-0 bg-white pointer-events-none origin-top-left" style={{ width: 1280, height: 800, transform: "scale(var(--thumb-scale))" }} />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          {p.colors.length > 0
            ? <div className="flex h-full w-full">{p.colors.map((c) => <i key={c} className="flex-1" style={{ background: c }} />)}</div>
            : <span className="mono text-[11px] text-[var(--muted2)]">{p.hasLanding ? "memuat…" : "belum ada halaman"}</span>}
        </div>
      )}
    </div>
  );
}

export default function Home({ api }: { api: Api }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<Project | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setThemeState] = useState<string>(document.documentElement.dataset.theme || "dark");
  const delDlg = useRef<HTMLDialogElement>(null);
  const setDlg = useRef<HTMLDialogElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  useEffect(() => { if (del) delDlg.current?.showModal(); }, [del]);
  useEffect(() => { if (settingsOpen) setDlg.current?.showModal(); }, [settingsOpen]);

  // Halaman berikutnya dimuat saat sentinel di dasar daftar mendekati layar.
  const loadMore = useCallback(async (from: number) => {
    if (loadingRef.current) return;
    loadingRef.current = true; setLoading(true);
    try {
      const r = await api("projects.list", { offset: from, limit: PAGE });
      setProjects((prev) => (from === 0 ? r.projects : [...prev, ...r.projects.filter((x: Project) => !prev.some((p) => p.id === x.id))]));
      setTotal(r.total); setError("");
    } catch (e: any) { setError(e.message); setTotal((t) => t ?? 0); }
    loadingRef.current = false; setLoading(false);
  }, [api]);
  useEffect(() => { loadMore(0); }, []);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || total === null || projects.length >= total) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) loadMore(projects.length); }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [projects.length, total, loadMore]);

  async function create() {
    if (!name.trim() || busy) return;
    setBusy(true);
    try { const r = await api("projects.create", { name }); location.hash = `#/p/${r.id}`; }
    catch (e: any) { setError(e.message); setBusy(false); }
  }
  // Upload Folder = project baru bernama folder itu; isi folder jadi file project (tanpa folder induknya).
  const folderInput = useRef<HTMLInputElement>(null);
  const [uploadMsg, setUploadMsg] = useState("");
  const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  async function uploadFolder(files: FileList | null) {
    const all = Array.from(files || []); if (!all.length || busy) return;
    const rel = (f: File) => ((f as any).webkitRelativePath || f.name) as string;
    const folder = rel(all[0]).split("/")[0] || "Folder";
    const skip = /(^|\/)(node_modules|\.git|\.harness|\.next|dist|build|\.DS_Store)(\/|$)/;
    const list = all.filter((f) => !skip.test(rel(f)));
    const ok = list.filter((f) => f.size <= MAX_UPLOAD).slice(0, 300);
    const skipped = list.length - ok.length;
    setBusy(true); setError("");
    try {
      const r = await api("projects.create", { name: folder });
      let failed = 0;
      for (const [i, f] of ok.entries()) {
        setUploadMsg(`Mengunggah ${folder}: ${i + 1}/${ok.length}…`);
        try { await api("files.write", { project: r.id, path: rel(f).split("/").slice(1).join("/") || f.name, content: await fileToB64(f), encoding: "base64" }); } catch { failed++; }
      }
      if (failed || skipped) sessionStorage.setItem("vd-upload-note", `${ok.length - failed} file diunggah${failed ? `, ${failed} gagal` : ""}${skipped ? `, ${skipped} dilewati (>3,5 MB atau lebih dari 300 file)` : ""}.`);
      location.hash = `#/p/${r.id}`;
    } catch (e: any) { setError(e.message); setUploadMsg(""); setBusy(false); }
    finally { if (folderInput.current) folderInput.current.value = ""; }
  }
  async function remove() {
    if (!del) return;
    const target = del; delDlg.current?.close();
    try { await api("projects.delete", { id: target.id, confirm: target.id }); setProjects((p) => p.filter((x) => x.id !== target.id)); setTotal((t) => (t == null ? t : t - 1)); }
    catch (e: any) { setError(e.message); }
  }
  async function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next; setThemeState(next);
    try {
      const r = await api("records.list", { collection: "designharness-settings" });
      const rec = (r.records || []).find((x: any) => x.value?.key === "theme");
      const value = { key: "theme", theme: next };
      if (rec) await api("records.replace", { collection: "designharness-settings", id: rec.id, value });
      else await api("records.create", { collection: "designharness-settings", value, idempotency_key: "designharness-theme" });
    } catch {}
  }

  return (
    <div className="theme-shell min-h-[100dvh] text-[var(--text)]" style={{ ["--thumb-scale" as any]: 0.2 }}>
      <header className="border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="max-w-[1200px] mx-auto px-4 h-[56px] flex items-center gap-2">
          <div className="brand-mark shrink-0" aria-hidden="true">V/</div>
          <span className="font-semibold tracking-[-0.02em] text-[15px]">VibeDesign</span>
          <button onClick={() => setSettingsOpen(true)} className="btn btn-ghost btn-sm ml-auto"><Settings size={15} /> <span className="hidden sm:inline">Settings</span></button>
          {!isPhone && <button onClick={() => folderInput.current?.click()} disabled={busy} className="btn btn-ghost btn-sm"><FolderOpen size={15} /> <span className="hidden sm:inline">Upload Folder</span></button>}
          <input ref={folderInput} type="file" multiple {...({ webkitdirectory: "", directory: "" } as any)} hidden aria-hidden="true" tabIndex={-1} onChange={(e) => uploadFolder(e.target.files)} />
          <button onClick={() => setCreating(true)} className="btn btn-primary btn-sm"><Plus size={15} /> Project baru</button>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 py-8">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[28px] font-semibold tracking-[-0.03em]">Project</h1>
          {total !== null && <span className="mono text-[12px] text-[var(--muted)]">{total} project • tersimpan di folder workspace/ di PC ini</span>}
        </div>
        {error && <p role="alert" className="mt-3 text-[13px]">Gagal: {error}</p>}
        {uploadMsg && <p role="status" className="mt-3 mono text-[12px] text-[var(--accent)]">{uploadMsg}</p>}

        <ul className="mt-6 grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))] list-none p-0">
          <li>
            {creating ? (
              <form onSubmit={(e) => { e.preventDefault(); create(); }} className="glass p-4 h-full flex flex-col justify-center gap-3 min-h-[200px]">
                <label htmlFor="pname" className="text-[13px] font-semibold">Nama project</label>
                <input id="pname" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="mis. Kedai Kopi Lawas" className="glass-input px-3 text-[14px]" style={{ height: 44 }} />
                <div className="flex gap-2">
                  <button type="submit" disabled={!name.trim() || busy} className="btn btn-primary btn-sm btn-flex">{busy ? "Membuat…" : "Buat dan buka"}</button>
                  <button type="button" onClick={() => { setCreating(false); setName(""); }} className="btn btn-ghost btn-sm btn-flex">Batal</button>
                </div>
              </form>
            ) : (
              <button onClick={() => setCreating(true)} className="w-full h-full min-h-[200px] rounded-[12px] border border-dashed border-[var(--border2)] grid place-items-center text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--muted)]">
                <span className="flex flex-col items-center gap-2 text-[14px] font-medium"><Plus size={22} />Project baru</span>
              </button>
            )}
          </li>

          {projects.map((p) => (
            <li key={p.id} className="relative">
              <a href={`#/p/${p.id}`} className="glass block overflow-hidden hover:border-[var(--muted)] focus-visible:border-[var(--accent)]">
                <Thumb p={p} api={api} />
                <div className="px-3 py-2.5">
                  <p className="font-semibold text-[14px] truncate pr-10">{p.name}</p>
                  <p className="mono text-[11px] text-[var(--muted)] mt-0.5">Diubah {ago(p.updated)}</p>
                </div>
              </a>
              <button onClick={() => setDel(p)} aria-label={`Hapus project ${p.name}`} title="Hapus project" className="btn btn-ghost btn-icon-sm absolute right-2 bottom-2 !bg-[var(--bg)]"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>

        <div ref={sentinel} aria-hidden="true" className="h-px" />
        {loading && <p role="status" className="mt-4 mono text-[12px] text-[var(--muted)]">Memuat project…</p>}
        {total === 0 && !error && <p className="mt-6 text-[13px] text-[var(--muted)] max-w-[52ch]">Belum ada project. Buat satu, lalu ceritakan bisnismu di chat. Brain membuat halaman dan menyimpan semuanya di folder project.</p>}
      </main>

      <dialog ref={delDlg} onClose={() => setDel(null)} aria-labelledby="del-title" className="m-auto w-full max-w-[420px] rounded-[12px] border border-[var(--border2)] bg-[var(--glass-strong)] p-5 text-[var(--text)] backdrop:bg-black/60">
        {del && (<>
          <div className="flex items-start"><h2 id="del-title" className="text-[17px] font-semibold">Hapus “{del.name}”?</h2><button onClick={() => delDlg.current?.close()} aria-label="Tutup" className="btn btn-ghost btn-icon-sm ml-auto"><X size={16} /></button></div>
          <p className="text-[13px] text-[var(--muted)] mt-2 leading-relaxed">Semua file hasil generate dan riwayat chat project ini dihapus dari PC. Tidak bisa dibatalkan.</p>
          <div className="flex gap-2 mt-4"><button onClick={() => delDlg.current?.close()} className="btn btn-ghost btn-flex">Batal</button><button onClick={remove} className="btn btn-primary btn-flex">Hapus permanen</button></div>
        </>)}
      </dialog>

      <dialog ref={setDlg} onClose={() => setSettingsOpen(false)} aria-labelledby="set-title" className="m-auto w-full max-w-[480px] max-h-[88dvh] overflow-y-auto rounded-[12px] border border-[var(--border2)] bg-[var(--glass-strong)] p-5 text-[var(--text)] backdrop:bg-black/60">
        {settingsOpen && (<>
          <div className="flex items-start"><div><h2 id="set-title" className="text-[18px] font-semibold">Settings</h2><p className="text-[13px] text-[var(--muted)] mt-1">Berlaku untuk semua project.</p></div><button onClick={() => setDlg.current?.close()} aria-label="Tutup settings" className="btn btn-ghost btn-icon-sm ml-auto"><X size={16} /></button></div>
          <div className="mt-4"><SettingsPanel api={api} /></div>
          <div className="mt-4 flex items-center gap-2"><span className="text-[12.5px] font-semibold">Tampilan</span><button onClick={toggleTheme} className="btn btn-ghost btn-sm ml-auto">{theme === "dark" ? <Moon size={15} /> : <Sun size={15} />} {theme === "dark" ? "Dark" : "Light"}</button></div>
          <button onClick={() => setDlg.current?.close()} className="btn btn-main btn-ghost w-full mt-4">Selesai</button>
        </>)}
      </dialog>
    </div>
  );
}
