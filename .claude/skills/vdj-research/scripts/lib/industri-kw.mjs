// Deteksi tag industri dari brief (dipakai font.mjs pair dan layout.mjs). Kata utuh, urut kemunculan; tag pertama paling berat.
export const KW = { kesehatan: 'klinik|dokter|gigi|rumah sakit|kesehatan|health|medis|apotek|terapi|dental|fisioterapi', kuliner: 'restoran|cafe|kafe|makan|kuliner|bakery|roti|dapur|menu|catering|food|warung|resto', kopi: 'kopi|coffee|roaster|roastery|teh|tea|minuman', fintech: 'fintech|pembayaran|payment|bank|pinjaman|investasi|keuangan|dompet|asuransi|akuntansi|pembukuan|pajak', saas: 'saas|software|platform|dashboard|aplikasi web|crm|erp', teknologi: 'teknologi|tech|\\bai|\\bit|developer|cloud|cyber|data|api|robot|iot', edukasi: 'sekolah|kursus|bootcamp|belajar|edukasi|kampus|universitas|course|akademi|\\bles', properti: 'properti|rumah|apartemen|real estate|perumahan|kpr|interior', fashion: 'fashion|busana|pakaian|brand baju|streetwear|butik|couture|sepatu', kecantikan: 'kecantikan|skincare|salon|spa|beauty|kosmetik|makeup|barber|wellness', otomotif: 'mobil|motor|otomotif|bengkel|kendaraan|\\bev|\\bcar', travel: 'travel|wisata|tour|liburan|tiket|trip|destinasi', hospitality: 'hotel|resor|resort|villa|penginapan|homestay|glamping', hukum: 'hukum|pengacara|law|notaris|legal|konsultan hukum', agensi: 'agensi|agency|studio|kreatif|portofolio|portfolio|desain|branding|produksi', anak: 'anak|kids|bayi|baby|parenting|playgroup|mainan', olahraga: 'olahraga|gym|fitness|futsal|sport|yoga|lari|golf|padel|klub', musik: 'musik|music|band|konser|festival|label|\\bdj', umkm: 'umkm|toko|usaha|warung|lokal|jasa|laundry|service|katering', ngo: 'ngo|yayasan|donasi|sosial|komunitas|nonprofit|relawan|charity', industri: 'pabrik|manufaktur|konstruksi|logistik|industri|tambang|kontraktor|distribusi', media: 'media|berita|majalah|blog|artikel|podcast|newsletter|jurnal', game: 'game|esports|gaming|gim', ecommerce: 'e-commerce|ecommerce|toko online|marketplace|belanja|shop|retail', luxury: 'mewah|luxury|premium|eksklusif|jewelry|perhiasan', alam: 'alam|pertanian|kebun|organik|lingkungan|outdoor|camping|hutan|nature', event: 'event|pameran|expo|wedding|pernikahan|konferensi|acara', arsitektur: 'arsitek|arsitektur|studio desain|kontraktor|interior', startup: 'startup|mvp|launch|rilis produk', b2b: 'b2b|enterprise|korporat|perusahaan|solusi bisnis|konsultan' };
import fs from 'node:fs';
import path from 'node:path';
const dataDir = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..', 'data');
const STOP = new Set('landing page website web situs halaman untuk dan yang dari dengan buat bikin brand toko usaha bisnis kami kita anda jasa layanan baru modern profesional mockup desain design company perusahaan the for and online digital app aplikasi platform tool'.split(' '));
// alias: tag yang belum punya data font/layout sendiri meminjam tag terdekat (bobot lebih rendah karena ditaruh belakang)
const ALIAS = { crypto: ['fintech', 'teknologi'], pemerintah: ['ngo', 'edukasi'], budaya: ['media', 'arsitektur'], aplikasi: ['startup', 'teknologi'] };
let _rows = null;
function rows() {
  if (_rows) return _rows;
  const csv = (f) => { const [h, ...rs] = fs.readFileSync(path.join(dataDir, f), 'utf8').trim().split(/\r?\n/); const cols = h.split(','); return rs.map((r) => { const v = []; let cur = '', q = false; for (const ch of r) { if (ch === '"') q = !q; else if (ch === ',' && !q) { v.push(cur); cur = ''; } else cur += ch; } v.push(cur); return Object.fromEntries(cols.map((c, i) => [c, v[i] || ''])); }); };
  try {
    const tag = Object.fromEntries(csv('industri-tag.csv').map((r) => [r.nama, r.tag.split('|').filter(Boolean)]));
    const toks = (s) => (s.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length >= 3 && !STOP.has(w));
    const rs = csv('industri.csv').map((r) => ({ nama: r.nama, tags: tag[r.nama] || [], tk: new Set(toks(r.nama + ' ' + r.kata_kunci)) })).filter((r) => r.tags.length);
    const df = {}; for (const r of rs) for (const w of r.tk) df[w] = (df[w] || 0) + 1;
    _rows = { rs, df, toks };
  } catch { _rows = { rs: [], df: {}, toks: () => [] }; }
  return _rows;
}
// cocokkan brief ke baris industri (385 industri di industri.csv) dengan bobot kata langka; mengembalikan tag baris terbaik
export function matchIndustri(brief) {
  const { rs, df, toks } = rows(); const bt = [...new Set(toks(brief || ''))]; if (!bt.length || !rs.length) return null;
  let best = null, bs = 0;
  for (const r of rs) {
    let s = 0;
    for (const w of bt) { const hit = r.tk.has(w) || (w.length >= 5 && [...r.tk].some((x) => x.length >= 5 && (x.startsWith(w) || w.startsWith(x)))); if (hit) s += Math.log(rs.length / (df[w] || 1)); }
    if (s > bs) { bs = s; best = r; }
  }
  return bs >= 3 ? { nama: best.nama, tags: best.tags, skor: +bs.toFixed(1) } : null;
}
export function detectTags(brief) {
  const b = (brief || '').toLowerCase();
  const hits = Object.entries(KW).map(([t, re]) => { const m = new RegExp('(?:^|[^a-z0-9])(?:' + re.replace(/ /g, '\\s') + ')(?![a-z0-9])').exec(' ' + b + ' '); return m ? [t, m.index] : null; }).filter(Boolean).sort((a, b2) => a[1] - b2[1]);
  const GEN = ['umkm', 'startup', 'b2b', 'ecommerce', 'teknologi', 'saas'];
  const kw = [...hits.filter(([t]) => !GEN.includes(t)), ...hits.filter(([t]) => GEN.includes(t))].map(([t]) => t);
  const m = matchIndustri(brief);
  const tags = [...new Set([...(m ? m.tags : []), ...kw])];
  if (tags.includes('kopi') && !tags.includes('kuliner')) tags.push('kuliner');
  for (const x of [...tags]) for (const al of ALIAS[x] || []) if (!tags.includes(al)) tags.push(al);
  return tags;
}
