import React from "react";
import { ChevronDown, Terminal } from "lucide-react";

export type Step = { k: "tool" | "text" | "think"; v: string };

// Markdown ringan (paragraf, list, judul, **tebal**, *miring*, `kode`, blok kode). Hanya elemen React, tanpa HTML mentah.
function inline(s: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const t = m[0], k = `${key}-${i++}`;
    if (t.startsWith("**")) out.push(<strong key={k} className="font-semibold">{t.slice(2, -2)}</strong>);
    else if (t.startsWith("`")) out.push(<code key={k} className="mono text-[12px] px-1 py-0.5 rounded bg-[var(--glass-strong)] border border-[var(--border)]">{t.slice(1, -1)}</code>);
    else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

export function Md({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let para: string[] = [], list: { ordered: boolean; items: string[] } | null = null, code: string[] | null = null, k = 0;
  const flushPara = () => {
    if (!para.length) return;
    const id = k++;
    out.push(<p key={id} className="mt-2.5 first:mt-0">{para.map((l, i) => <React.Fragment key={i}>{i > 0 && <br />}{inline(l, `p${id}-${i}`)}</React.Fragment>)}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const id = k++, Tag = list.ordered ? "ol" : "ul";
    out.push(<Tag key={id} className={`mt-2 pl-5 space-y-1 ${list.ordered ? "list-decimal" : "list-disc"}`}>{list.items.map((it, i) => <li key={i} className="pl-0.5">{inline(it, `l${id}-${i}`)}</li>)}</Tag>);
    list = null;
  };
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    if (code) {
      if (/^```/.test(raw.trim())) { out.push(<pre key={k++} className="mono text-[12px] mt-2 p-2.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto whitespace-pre">{code.join("\n")}</pre>); code = null; }
      else code.push(raw);
      continue;
    }
    if (/^```/.test(raw.trim())) { flushPara(); flushList(); code = []; continue; }
    if (!raw.trim()) { flushPara(); flushList(); continue; }
    const h = raw.match(/^#{1,3}\s+(.*)$/);
    if (h) { flushPara(); flushList(); out.push(<p key={k++} className="mt-3.5 first:mt-0 font-semibold">{inline(h[1], `h${k}`)}</p>); continue; }
    const li = raw.match(/^\s*([-*•]|\d+\.)\s+(.*)$/);
    if (li) {
      flushPara();
      const ordered = /\d/.test(li[1]);
      if (list && list.ordered !== ordered) flushList();
      (list ||= { ordered, items: [] }).items.push(li[2]);
      continue;
    }
    flushList();
    para.push(raw.trim());
  }
  flushPara(); flushList();
  if (code) out.push(<pre key={k++} className="mono text-[12px] mt-2 p-2.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] overflow-x-auto whitespace-pre">{(code as string[]).join("\n")}</pre>);
  return <div className="text-[13.5px] leading-[1.65] [overflow-wrap:anywhere]">{out}</div>;
}

// Bagian proses seperti Claude: header dengan chevron, terbuka saat bekerja, ringkas saat selesai.
export function Steps({ steps, running, open, onToggle }: { steps: Step[]; running: boolean; open: boolean; onToggle: () => void }) {
  if (!steps.length && !running) return null;
  const tools = steps.filter((s) => s.k === "tool").length;
  const lastLive = [...steps].reverse().find((s) => s.k !== "text");
  const summary = running ? (lastLive?.v ?? "Berpikir…") : `${tools || steps.length} langkah`;
  return (
    <div className="mb-2.5">
      <button onClick={onToggle} aria-expanded={open} className="steps-head">
        <ChevronDown size={14} className={`shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} />
        {running && <span className="steps-dot" aria-hidden="true" />}
        <span className="font-semibold shrink-0">{running ? "Bekerja" : "Proses"}</span>
        <span className="mono text-[11px] text-[var(--muted)] truncate">{summary}</span>
      </button>
      {open && (
        <ol className="steps-list" aria-label="Langkah yang dikerjakan">
          {steps.map((s, i) => (
            <li key={i} className={s.k === "tool" ? "mono text-[11.5px] flex items-start gap-1.5" : s.k === "think" ? "text-[12.5px] italic text-[var(--muted)]" : "text-[12.5px] text-[var(--muted)]"}>
              {s.k === "tool" && <Terminal size={11} className="mt-[3px] shrink-0" />}
              <span className="[overflow-wrap:anywhere]">{s.v}</span>
            </li>
          ))}
          {running && <li className="text-[12px] text-[var(--muted2)]">…</li>}
        </ol>
      )}
    </div>
  );
}
