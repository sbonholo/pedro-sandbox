// Plays the built game in a real browser. node test/browser.mjs <outdir> [w h] [rooms...]
import { createRequire } from 'node:module';
import { SOLUTIONS } from './solutions.mjs';
const require = createRequire('/opt/npm-tools/');
const { chromium } = require('playwright');
const [out, w = 390, h = 844, ...only] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1.5), hasTouch: +w < 600, isMobile: +w < 600 });
const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' || /shader|THREE/i.test(m.text())) errs.push(m.text().slice(0, 400)); });
await pg.goto(new URL("../index.html", import.meta.url).href); await pg.waitForFunction(() => window.__echo && window.__echo.view.title.visible, null, { timeout: 60000 }); await pg.waitForTimeout(2500);
const shot = n => pg.screenshot({ path: `${out}/${n}.png` });
await shot('title');
// same walker as test/solve.mjs, run inside the page
await pg.evaluate(() => { window.__plan = plan => { let i = 0, waited = 0; window.__done = false; window.__bot = w => { for (;;) { const s = plan[i]; if (s === undefined) { window.__done = true; return [0, 0]; } if (Array.isArray(s)) { const dx = s[0] - w.p.x, dz = s[1] - w.p.z, d = Math.hypot(dx, dz); if (d < .08) { i++; continue; } const k = Math.max(.19, Math.min(1, d / (4.4 / 60))); return [dx / d * k, dz / d * k]; } if (typeof s === 'number') { if (waited++ >= s * 60) { waited = 0; i++; continue; } return [0, 0]; } if (w.on[s]) { i++; continue; } return [0, 0]; } }; }; });
const list = only.length ? only.map(Number) : SOLUTIONS.map((_, i) => i + 1);
for (const n of list) {
  await pg.evaluate(i => { window.__bot = null; window.__echo.start(i); }, n - 1); await pg.waitForTimeout(1500); await shot(`r${n}-start`);
  let got = '';
  for (let a = 0; a < SOLUTIONS[n - 1].length; a++) {
    const last = a === SOLUTIONS[n - 1].length - 1;
    await pg.evaluate(p => window.__plan(p), SOLUTIONS[n - 1][a]);
    if (last) { await pg.waitForTimeout(1300); await shot(`r${n}-play`); }
    await pg.waitForFunction(k => window.__done || window.__echo.mode === 'win' || window.__echo.n > k || window.__echo.mode === 'freeze', a, { timeout: 90000 });
    if (!last) { await pg.evaluate(() => { window.__echo.echoNow(); }); await pg.evaluate(() => { window.__bot = () => [0, 0]; }); if (a === 0 && n === 2) { await pg.waitForFunction(() => window.__echo.mode === 'rewind'); await shot('rewind'); } await pg.waitForFunction(k => window.__echo.n > k && window.__echo.mode === 'ready', a, { timeout: 60000 }); }
  }
  got = await pg.evaluate(() => window.__echo.mode); await pg.waitForFunction(() => document.getElementById('win').hidden === false, null, { timeout: 40000 }).catch(() => {});
  if ([2, 10].includes(n)) { await pg.waitForTimeout(3500); await shot(`r${n}-win`); }
  console.log(n, got, await pg.evaluate(() => document.getElementById('goals').innerText.replace(/\n/g, ' ')));
}
await pg.evaluate(() => document.getElementById('wrooms').click()); await pg.waitForTimeout(800); await shot('rooms');
console.log('errors:', errs.length ? [...new Set(errs)] : 'none'); await b.close();
