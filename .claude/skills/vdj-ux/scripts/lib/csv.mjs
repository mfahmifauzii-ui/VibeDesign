// CSV kecil yang paham tanda kutip dan baris baru di dalam sel. Mengembalikan array objek.
import { readFileSync } from 'node:fs';
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  const [h, ...r] = rows; return r.filter(x => x.length > 1).map(x => Object.fromEntries(h.map((k, i) => [k, x[i] ?? ''])));
}
export const readCsv = p => parseCsv(readFileSync(p, 'utf8'));
// skor sederhana: kata kueri vs kolom berbobot, dengan sinonim Indonesia-Inggris
const SIN = { barber: 'barbershop local service', barbershop: 'barber local service grooming', pangkas: 'barbershop barber', kasir: 'pos retail point of sale', warung: 'retail umkm grocery', toko: 'retail ecommerce store', klinik: 'clinic healthcare', restoran: 'restaurant food', kafe: 'cafe coffee', hotel: 'hotel hospitality', sekolah: 'education school', bank: 'banking fintech', dompet: 'wallet fintech', travel: 'travel tourism', properti: 'real estate property', kos: 'real estate rental', bengkel: 'automotive repair', laundry: 'laundry local service', gym: 'fitness gym', salon: 'beauty salon' };
export function expand(q) { const w = q.toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length > 2); const e = new Set(w); for (const x of w) if (SIN[x]) SIN[x].split(' ').forEach(y => e.add(y)); return [...e]; }
export function rank(rows, q, cols, limit) {
  const ws = expand(q);
  const sc = rows.map(r => ({ r, s: ws.reduce((t, w) => t + cols.reduce((u, [c, wt]) => u + ((r[c] || '').toLowerCase().includes(w) ? wt : 0), 0), 0) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  const top = sc.length ? sc[0].s : 0; // buang hasil yang skornya jauh di bawah yang terbaik (mengurangi derau)
  return sc.filter(x => x.s >= top * .6).slice(0, limit).map(x => x.r);
}
