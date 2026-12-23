#!/usr/bin/env node
// vdj-ui periksa: lint.mjs dan shots.mjs sekaligus (paralel), satu perintah satu putaran.
//   node periksa.mjs <halaman|folder|URL> --out <dir> [--hash '#a,#b'] [--max N] [--scale 0.6] [--widths 1280,390]
import { execFile } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const target = args.find((a, i) => !a.startsWith('--') && !String(args[i - 1] || '').startsWith('--'));
if (!target) { console.error('Pemakaian: node periksa.mjs <halaman> --out <dir> [--hash "#a,#b"] [--max N] [--scale 0.6]'); process.exit(2); }
const run = (skrip, a) => new Promise((res) => execFile(process.execPath, [join(HERE, skrip), ...a], { maxBuffer: 8 * 1024 * 1024, timeout: 240000, windowsHide: true },
  (e, out, err) => res({ code: e ? (typeof e.code === 'number' ? e.code : 2) : 0, text: (out + err).trim() })));
const [lint, shots] = await Promise.all([run('lint.mjs', [target]), run('shots.mjs', args)]);
console.log(`== lint\n${lint.text}\n== tangkapan\n${shots.text}`);
process.exit(lint.code || shots.code);
