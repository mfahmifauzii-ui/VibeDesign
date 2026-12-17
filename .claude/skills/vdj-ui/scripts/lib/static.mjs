// Menyajikan folder statis (mis. app/dist hasil Vite) di 127.0.0.1 supaya modul ES jalan (file:// memblokirnya).
// resolveTarget(t): URL http(s) dipakai apa adanya; folder disajikan otomatis; selain itu berkas lokal.
import http from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', txt: 'text/plain' };
export async function serveDir(dir) {
  const root = resolve(dir);
  const srv = http.createServer((req, res) => {
    let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.statusCode = 400; return res.end(); }
    if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(root, p));
    if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', MIME[extname(f).slice(1).toLowerCase()] || 'application/octet-stream');
    res.end(readFileSync(f));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}/index.html`, close: () => srv.close() };
}
export async function resolveTarget(t) {
  if (/^https?:/i.test(t)) return { target: t, close() {} };
  const abs = resolve(t);
  if (existsSync(abs) && statSync(abs).isDirectory()) { const s = await serveDir(abs); return { target: s.url, close: s.close }; }
  return { target: abs, close() {} };
}
