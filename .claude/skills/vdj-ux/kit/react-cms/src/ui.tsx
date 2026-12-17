// VDJ operate kit: primitives for CMS / dashboard screens. Names follow Midas templates (Button, Input, Select,
// Table, Tabs, Dialog, Toast, Tag, Card, List, Skeleton) so a screen maps 1:1 to Midas instances later.
// Colours, radius, spacing, fonts come only from tokens.css. Every data component has real loading/empty/error states.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export function Button({ variant = 'primary', loading, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger'; loading?: boolean }) {
  return <button {...p} disabled={p.disabled || loading} aria-busy={loading || undefined} className={`btn btn--${variant} ${p.className ?? ''}`}>{loading ? 'Memproses…' : children}</button>;
}

export function Input({ label, error, hint, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? id + '-e' : hint ? id + '-h' : undefined} {...p} />
      {error ? <p id={id + '-e'} className="field__error" role="alert">{error}</p> : hint ? <p id={id + '-h'} className="field__hint">{hint}</p> : null}
    </div>
  );
}

export function Select({ label, options, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...p}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    </div>
  );
}

export function Tag({ tone = 'neutral', children }: { tone?: 'neutral' | 'accent' | 'good' | 'bad'; children: ReactNode }) {
  return <span className={`tag tag--${tone}`}>{children}</span>;
}

export function Card({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return <section className="card">{(title || actions) && <header className="card__head"><h3>{title}</h3><div>{actions}</div></header>}{children}</section>;
}

export function Skeleton({ rows = 5 }: { rows?: number }) {
  return <div className="skeleton" aria-hidden="true">{Array.from({ length: rows }, (_, i) => <span key={i} style={{ width: `${92 - (i % 3) * 14}%` }} />)}</div>;
}

export type Column<T> = { key: keyof T & string; header: string; render?: (row: T) => ReactNode; sortable?: boolean; align?: 'right' };
export type AsyncState<T> = { status: 'loading' } | { status: 'error'; message: string; retry?: () => void } | { status: 'ready'; rows: T[] };

export function Table<T extends { id: string | number }>({ columns, state, empty = 'Belum ada data.', onRow }: { columns: Column<T>[]; state: AsyncState<T>; empty?: string; onRow?: (row: T) => void }) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  if (state.status === 'loading') return <Skeleton />;
  if (state.status === 'error') return <div className="state state--error" role="alert"><p>{state.message}</p>{state.retry && <Button variant="ghost" onClick={state.retry}>Coba lagi</Button>}</div>;
  if (!state.rows.length) return <div className="state"><p>{empty}</p></div>;
  const rows = sort ? [...state.rows].sort((a, b) => (a[sort.key as keyof T] > b[sort.key as keyof T] ? 1 : -1) * sort.dir) : state.rows;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr>{columns.map(c => (
          <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined} style={{ textAlign: c.align }}>
            {c.sortable ? <button className="th-btn" onClick={() => setSort(s => ({ key: c.key, dir: s?.key === c.key && s.dir === 1 ? -1 : 1 }))}>{c.header}</button> : c.header}
          </th>))}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.id} onClick={onRow ? () => onRow(r) : undefined} tabIndex={onRow ? 0 : undefined} onKeyDown={onRow ? e => { if (e.key === 'Enter') onRow(r); } : undefined}>{columns.map(c => <td key={c.key} style={{ textAlign: c.align }}>{c.render ? c.render(r) : String(r[c.key] ?? '')}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ tabs }: { tabs: { id: string; label: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const base = useId();
  return (
    <div className="tabs">
      <div role="tablist" className="tabs__list" onKeyDown={e => { const i = tabs.findIndex(t => t.id === active); if (e.key === 'ArrowRight') setActive(tabs[(i + 1) % tabs.length].id); if (e.key === 'ArrowLeft') setActive(tabs[(i - 1 + tabs.length) % tabs.length].id); }}>
        {tabs.map(t => <button key={t.id} role="tab" id={`${base}-${t.id}`} aria-selected={t.id === active} aria-controls={`${base}-p-${t.id}`} tabIndex={t.id === active ? 0 : -1} onClick={() => setActive(t.id)}>{t.label}</button>)}
      </div>
      {tabs.map(t => <div key={t.id} role="tabpanel" id={`${base}-p-${t.id}`} aria-labelledby={`${base}-${t.id}`} hidden={t.id !== active}>{t.panel}</div>)}
    </div>
  );
}

export function Dialog({ open, title, onClose, children, danger }: { open: boolean; title: string; onClose: () => void; children: ReactNode; danger?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} className={`dialog ${danger ? 'dialog--danger' : ''}`} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose(); }}><h3>{title}</h3>{children}</dialog>;
}

type ToastItem = { id: number; tone: 'good' | 'bad' | 'neutral'; text: string };
let push: (t: Omit<ToastItem, 'id'>) => void = () => {};
export const toast = (text: string, tone: ToastItem['tone'] = 'neutral') => push({ text, tone });
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => { push = t => { const id = Date.now() + Math.random(); setItems(s => [...s, { ...t, id }]); setTimeout(() => setItems(s => s.filter(x => x.id !== id)), 4500); }; return () => { push = () => {}; }; }, []);
  return <div className="toaster" aria-live="polite">{items.map(t => <div key={t.id} className={`toast toast--${t.tone}`}>{t.text}</div>)}</div>;
}

export function List<T extends { id: string | number }>({ items, render, empty = 'Belum ada item.' }: { items: T[]; render: (i: T) => ReactNode; empty?: string }) {
  if (!items.length) return <div className="state"><p>{empty}</p></div>;
  return <ul className="list">{items.map(i => <li key={i.id}>{render(i)}</li>)}</ul>;
}
