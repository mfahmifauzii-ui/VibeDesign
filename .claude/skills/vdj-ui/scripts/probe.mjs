import { resolve } from 'node:path'; import { launch } from './lib/cdp.mjs'; import { resolveTarget } from './lib/static.mjs';
const [page_, w = '1280', expr] = process.argv.slice(2);
const rt = await resolveTarget(page_); const b = await launch(); try { const p = await b.newPage({ width: +w, height: +w < 700 ? 844 : 800 }); await p.goto(rt.target, { settle: 1500 }); console.log(JSON.stringify(await p.eval(expr), null, 1)); } finally { await b.close(); rt.close(); }
