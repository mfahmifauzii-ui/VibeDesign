// Minimal Chrome DevTools Protocol client. Zero dependencies: Node 22+ (global WebSocket) and a local
// Chrome or Edge. Opens only pages on this machine (file:, localhost) unless allowRemote is set.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export function findChrome() {
  const list = [
    process.env.VDJ_CHROME, process.env.DK_CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return list.find(p => existsSync(p)) || null;
}

export function toUrl(target) {
  if (/^(https?|file):/i.test(target)) return target;
  return pathToFileURL(target).href;
}

export function isLocalUrl(u) {
  if (u.startsWith('file:')) return true;
  try { const h = new URL(u).hostname; return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.localhost') || h.endsWith('.test'); } catch { return false; }
}

export async function launch({ chrome = findChrome() } = {}) {
  if (!chrome) throw new Error('Chrome/Edge tidak ditemukan. Set VDJ_CHROME ke path chrome.exe.');
  const profile = mkdtempSync(join(tmpdir(), 'vdj-chrome-'));
  const proc = spawn(chrome, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
    '--mute-audio', '--disable-extensions', '--force-color-profile=srgb',
    // Chrome menolak start sebagai root (kontainer/CI) tanpa --no-sandbox
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });
  let dead = false; proc.on('exit', () => { dead = true; });
  const portFile = join(profile, 'DevToolsActivePort');
  let port = null;
  for (let i = 0; i < 100 && !dead; i++) {
    // Chrome may still hold the file (EBUSY on Windows): treat a failed read as "not ready yet"
    try { if (existsSync(portFile)) { port = readFileSync(portFile, 'utf8').split('\n')[0].trim(); if (port) break; } } catch { port = null; }
    await sleep(150);
  }
  if (!port) { try { proc.kill(); } catch {} throw new Error('Chrome tidak membuka port DevTools.'); }
  const info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', () => rej(new Error('WebSocket DevTools gagal')), { once: true }); });

  let seq = 0; const pending = new Map(); const listeners = [];
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    else if (m.method) for (const l of listeners) l(m);
  });
  // every command has a deadline: a page that hangs the renderer must fail the check, not hang the lint
  const send = (method, params = {}, sessionId, ms = 45000) => new Promise((res, rej) => {
    const id = ++seq; const t = setTimeout(() => { pending.delete(id); rej(new Error(`CDP timeout ${ms}ms: ${method}`)); }, ms);
    pending.set(id, { res: v => { clearTimeout(t); res(v); }, rej: e => { clearTimeout(t); rej(e); } });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });

  async function close() {
    try { ws.close(); } catch {}
    try { proc.kill(); } catch {}
    await sleep(300);
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }

  async function newPage({ width = 1280, height = 800, mobile = false, allowRemote = false } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => send(m, p, sessionId);
    await call('Page.enable'); await call('Runtime.enable'); await call('Log.enable');
    const errors = [];
    listeners.push(m => {
      if (m.sessionId !== sessionId) return; const p = m.params || {};
      let msg = null;
      if (m.method === 'Runtime.exceptionThrown') msg = 'exception: ' + (p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || '').split('\n')[0];
      else if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') msg = 'console.error: ' + (p.args || []).map(a => a.value ?? a.description ?? '').join(' ');
      else if (m.method === 'Log.entryAdded' && p.entry?.level === 'error') msg = `${p.entry.source}: ${p.entry.text} ${p.entry.url || ''}`;
      if (msg && !/favicon/i.test(msg) && errors.length < 20) errors.push(msg.slice(0, 200));
    });
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    if (mobile) await call('Emulation.setTouchEmulationEnabled', { enabled: true });
    const waitEvent = (name, ms = 20000) => new Promise(res => {
      const t = setTimeout(() => { off(); res(false); }, ms);
      const fn = m => { if (m.sessionId === sessionId && m.method === name) { clearTimeout(t); off(); res(true); } };
      const off = () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
      listeners.push(fn);
    });
    const page = {
      width, height, errors,
      async goto(target, { settle = 700 } = {}) {
        const url = toUrl(target);
        if (!allowRemote && !isLocalUrl(url)) throw new Error(`Halaman non-lokal ditolak: ${url}`);
        const loaded = waitEvent('Page.loadEventFired');
        await call('Page.navigate', { url });
        await loaded; await sleep(settle);
      },
      async eval(expression) {
        const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
      },
      // scroll top to bottom in steps so IntersectionObserver reveals and lazy images fire, then return to top
      async scrollThrough({ step = 500, delay = 120, max = 60 } = {}) {
        const h = await page.eval('document.documentElement.scrollHeight');
        let y = 0, n = 0;
        while (y < h && n++ < max) { await page.eval(`window.scrollTo(0, ${y})`); await sleep(delay); y += step; }
        await page.eval('window.scrollTo(0, 0)'); await sleep(250);
      },
      async screenshot({ full = false, maxHeight = 16000, scale = 1 } = {}) {
        let params = { format: 'png', captureBeyondViewport: false };
        if (scale !== 1) params = { format: 'png', captureBeyondViewport: false, clip: { x: await page.eval('window.scrollX'), y: await page.eval('window.scrollY'), width, height: await page.eval('window.innerHeight'), scale } };
        if (full) {
          const h = Math.min(await page.eval('Math.ceil(document.documentElement.scrollHeight)'), maxHeight);
          params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: h, scale } };
        }
        const r = await call('Page.captureScreenshot', params);
        return Buffer.from(r.data, 'base64');
      },
      async close() { try { await send('Target.closeTarget', { targetId }); } catch {} },
    };
    return page;
  }
  return { newPage, close, chrome };
}
