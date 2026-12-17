// Brief words -> the English tags used by worlds.json (fits/avoid), macrostructures.json and industries.json.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');
export const ALIAS = { klinik: 'clinic health', gigi: 'clinic health dental', dokter: 'clinic health', apotek: 'health', obat: 'health', kopi: 'cafe coffee food', kafe: 'cafe food', cafe: 'cafe food', resto: 'restaurant food', restoran: 'restaurant food', warung: 'food local', roti: 'bakery food', kue: 'bakery food', hotel: 'hotel hospitality travel', penginapan: 'hotel hospitality', villa: 'hotel property', wisata: 'travel', tur: 'travel', bengkel: 'repair automotive local', motor: 'automotive', mobil: 'automotive', kos: 'property', properti: 'property', rumah: 'property', sekolah: 'education', bimbel: 'education', kampus: 'education', kursus: 'education', bank: 'finance fintech', keuangan: 'finance fintech', invoice: 'finance saas', akuntansi: 'accounting finance', toko: 'retail local', tiket: 'events', konser: 'events music', acara: 'events', nikah: 'wedding', pernikahan: 'wedding', salon: 'beauty local', kecantikan: 'beauty', cukur: 'barber local', barbershop: 'barber local', logistik: 'logistics', ekspedisi: 'logistics', pengiriman: 'logistics', game: 'gaming', gim: 'gaming', pemerintah: 'gov', desa: 'gov', hukum: 'legal', notaris: 'legal', yayasan: 'ngo', zakat: 'ngo', donasi: 'ngo', pertanian: 'agri', petani: 'agri', olahraga: 'sports', gym: 'sports', musik: 'music', galeri: 'art', fotografer: 'photography', kerajinan: 'craft', batik: 'fashion craft culture', busana: 'fashion', fashion: 'fashion', berita: 'media news', umkm: 'umkm local', cms: 'saas', dashboard: 'saas analytics', ai: 'ai tech', startup: 'saas tech', aplikasi: 'app', dompet: 'finance fintech wallet', studio: 'agency' };
export function expandWords(text) {
  const raw = String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return new Set(raw.flatMap(w => [w, ...(ALIAS[w] ? ALIAS[w].split(' ') : [])]));
}
let _ind = null;
export function industries() { if (!_ind) _ind = JSON.parse(readFileSync(join(DATA, 'industries.json'), 'utf8')).industries; return _ind; }
// Best matching industries for a brief: key tokens (exact) score 2, a product name or cue word (4+ letters) scores 1.
export function findIndustries(text, n = 3) {
  const words = expandWords(text); const raw = [...new Set(String(text).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 4))];
  const scored = industries().map(e => {
    const toks = e.k.split('-'); let sc = 0;
    for (const t of toks) if (t.length >= 3 && words.has(t)) sc += 2;
    if (words.has(e.k)) sc += 2;
    const hay = (e.ex.map(x => x.join(' ')).join(' ') + ' ' + e.sig).toLowerCase();
    for (const w of raw) if (hay.includes(w)) sc += 1;
    return { e, sc };
  }).filter(x => x.sc >= 2).sort((a, b) => b.sc - a.sc);
  return scored.slice(0, n).map(x => x.e);
}
