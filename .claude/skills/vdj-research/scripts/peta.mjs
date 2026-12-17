#!/usr/bin/env node
// vdj-research peta: peta kompetitor berbasis TEKS (tanpa gambar, tanpa token mentah) lewat browser headless Obscura.
//   node peta.mjs <url...> [--out .vdj/kompetitor.md] [--obscura /jalur/obscura] [--max 40]
// Obscura dicari di: --obscura, env VDJ_OBSCURA, lalu PATH. Hanya halaman publik; tidak menyimpan sumber.
// Keluaran dipadatkan skrip (maks --max baris) supaya brain tidak membaca halaman mentah. Untuk rasa visual tetap pakai amati.mjs (Chrome).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const a = process.argv.slice(2); const urls = []; let out = '.vdj/kompetitor.md', bin = process.env.VDJ_OBSCURA || 'obscura', max = 40;
for (let i = 0; i < a.length; i++) {
  if (a[i] === '--out') out = a[++i]; else if (a[i] === '--obscura') bin = a[++i]; else if (a[i] === '--max') max = +a[++i];
  else if (/^https?:/.test(a[i])) urls.push(a[i]);
}
if (!urls.length) { console.error('Pemakaian: node peta.mjs <url...> [--out berkas] [--obscura jalur] [--max 40]'); process.exit(2); }

const jalan = (url) => new Promise((res) => {
  const p = spawn(bin, ['fetch', url, '--dump', 'html', '--wait-until', 'load', '--timeout', '30'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let o = ''; const t = setTimeout(() => p.kill(), 60000);
  p.stdout.on('data', d => { o += d; if (o.length > 6e6) p.kill(); });
  p.on('error', e => { clearTimeout(t); res({ err: e.code === 'ENOENT' ? 'obscura tidak ditemukan (set VDJ_OBSCURA atau --obscura)' : e.message }); });
  p.on('close', () => { clearTimeout(t); res(o.length > 500 ? { html: o } : { err: 'kosong/diblokir' }); });
});

const strip = s => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const all = (h, re) => [...h.matchAll(re)].map(m => strip(m[1])).filter(Boolean);
const uniq = xs => [...new Set(xs)];

function baca(html) {
  const h = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, '');
  const meta = (h.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)/i) || [])[1] || '';
  const nav = uniq(all((h.match(/<(?:header|nav)[\s\S]*?<\/(?:header|nav)>/i) || [''])[0], /<a[^>]*>([\s\S]*?)<\/a>/gi).map(x => x.replace(/^(.+?)\s+\1$/, '$1')).filter(x => x.length < 24)).slice(0, 8);
  const rapat = x => { const w = x.split(' '); const n = w.length / 2; return Number.isInteger(n) && w.slice(0, n).join(' ') === w.slice(n).join(' ') ? w.slice(0, n).join(' ') : x; };
  const cta = [...new Map(all(h, /<(?:a|button)[^>]*>([\s\S]*?)<\/(?:a|button)>/gi).map(rapat).filter(x => x.length >= 3 && x.length < 28 &&
    /^(get|start|try|book|buy|sign up|join|request|talk|contact|shop|order|see|view|learn|download|mulai|coba|daftar|pesan|hubungi|beli|lihat|booking)/i.test(x) && !/^(sign in|log in|masuk)/i.test(x)).map(x => [x.toLowerCase(), x])).values()].slice(0, 4);
  const linkTeks = all(h, /<a[^>]*>([\s\S]*?)<\/a>/gi);
  const body = strip(h);
  return {
    title: strip((h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''),
    meta: meta.trim(),
    h1: all(h, /<h1[^>]*>([\s\S]*?)<\/h1>/gi)[0] || '',
    h2: uniq(all(h, /<h2[^>]*>([\s\S]*?)<\/h2>/gi)).slice(0, 12),
    nav, cta,
    harga: linkTeks.some(x => /^(pricing|plans?|harga|paket)\b/i.test(x)) || all(h, /<h2[^>]*>([\s\S]*?)<\/h2>/gi).some(x => /pricing|harga|plans?\b/i.test(x)) || /(\$|€|£|Rp\.?)\s?\d+([.,]\d+)?\s?(\/|per)\s?(mo|month|bln|bulan|user)/i.test(body),
    bukti: [/(trusted by|used by|loved by|powering|dipercaya oleh|dipakai oleh)/i.test(body) && 'logo/pelanggan', (/<blockquote/i.test(h) || /testimonial|what (our )?(customers|users|clients) say|kata (pelanggan|mereka)|ulasan pelanggan/i.test(body)) && 'testimoni',
      /\b(\d{1,3}(,\d{3})+|\d+(\.\d+)?\s?[kKmMbB]|\d+(\.\d+)?\s?(rb|jt))\+?\s+(customers|users|teams|companies|businesses|developers|pelanggan|pengguna|bisnis|perusahaan|downloads)/i.test(body) && 'angka', /case stud|studi kasus|customer stor/i.test(body) && 'studi kasus', /\bfaq\b|frequently asked|pertanyaan (umum|yang sering)/i.test(body) && 'FAQ'].filter(Boolean),
    kata: body.split(' ').length,
  };
}

const tema = [['fitur/produk', /feature|product|fitur|produk|how it works|cara kerja|solution/i], ['harga', /pricing|price|plan|harga|paket/i],
  ['bukti/testimoni', /customer|testimonial|trusted|review|ulasan|story|stories|case/i], ['FAQ', /faq|question|pertanyaan/i],
  ['integrasi', /integrat|connect|works with/i], ['keamanan', /secur|privacy|complian|aman/i], ['CTA akhir', /get started|start|ready|mulai|coba|contact|hubungi/i], ['tim/tentang', /about|team|tentang|kami|mission/i]];

const hasil = await Promise.all(urls.map(async u => ({ u, host: new URL(u).hostname.replace(/^www\./, ''), ...(await jalan(u)) })));
const ok = hasil.filter(x => x.html).map(x => ({ ...x, d: baca(x.html) }));
const gagal = hasil.filter(x => !x.html);

const L = [`# Peta kompetitor (teks)`, `diamati ${new Date().toISOString().slice(0, 10)} | ${ok.length}/${hasil.length} situs terbaca | engine obscura (render tidak setia Chrome: abaikan warna/efek)`];
for (const { host, d } of ok) {
  L.push(`## ${host}`, `- h1: ${d.h1.slice(0, 90) || '-'} (${d.h1.split(' ').filter(Boolean).length} kata)`,
    `- seksi (h2): ${d.h2.slice(0, 7).map(x => x.slice(0, 32)).join(' > ') || '-'}`,
    `- CTA: ${d.cta.join(' | ') || '-'} | nav: ${d.nav.slice(0, 6).join(', ') || '-'}`,
    `- bukti: ${d.bukti.join(', ') || '-'} | harga tampil: ${d.harga ? 'ya' : 'tidak'}`);
}
if (ok.length > 1) {
  const hit = tema.map(([n, re]) => [n, ok.filter(x => x.d.h2.some(h => re.test(h)) || (n === 'harga' && x.d.harga)).length]);
  const wajib = hit.filter(([, c]) => c >= Math.ceil(ok.length * 0.6)).map(([n]) => n);
  const unik = hit.filter(([, c]) => c === 1).map(([n]) => n);
  const ctaCount = {}; ok.forEach(x => x.d.cta.forEach(c => { const k = c.toLowerCase(); ctaCount[k] = (ctaCount[k] || 0) + 1; }));
  const topCta = Object.entries(ctaCount).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, c]) => `${k} x${c}`);
  const rata = Math.round(ok.reduce((s, x) => s + x.d.h1.split(' ').filter(Boolean).length, 0) / ok.length);
  L.push('## Sintesis (otomatis, periksa dengan akal sehat)', `- ada di >=60% situs (wajib): ${wajib.join(', ') || '-'}`, `- hanya di satu situs (peluang pembeda): ${unik.join(', ') || '-'}`,
    `- CTA terbanyak: ${topCta.join(' | ') || '-'} | panjang h1 rata-rata: ${rata} kata`, `- celah pembeda: (isi manual 1 kalimat: apa yang belum dilakukan satupun kompetitor)`);
}
if (gagal.length) L.push(`## Dilewati`, ...gagal.map(x => `- ${x.host}: ${x.err}`));

const teks = L.slice(0, max).join('\n') + '\n';
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, teks);
console.log(teks); console.error(`-> ${out} (${teks.split('\n').length - 1} baris)`);
