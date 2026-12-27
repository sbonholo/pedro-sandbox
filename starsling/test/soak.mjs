// node test/soak.mjs -> the autopilot plays many fast runs with the real rules and reports how far it gets and why it loses
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 200, height: 420 }, deviceScaleFactor: 1 });
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
await page.goto('file://' + path.join(here, '..', 'index.html'));
await page.waitForFunction(() => window.__starsling);
const RUNS = +(process.env.RUNS || 12), Q = +(process.env.Q || 0.3), START = +(process.env.START || 0);
const res = await page.evaluate(({ RUNS, Q, START }) => {
  const s = window.__starsling, out = [];
  s.save.tutorial = true; s.save.sound = false; s.G.debugStart = START;
  for (let r = 0; r < RUNS; r++) {
    s.startRun(); s.G.bot = true; s.G.botQ = Q;
    let steps = 0, bad = '';
    while (s.G.state === 'play' && steps < 60 * 60 * 6) {
      s.sim(120); steps += 120;
      if (!isFinite(s.ship.x) || !isFinite(s.ship.y) || !isFinite(s.G.waveY) || !isFinite(s.G.camY)) { bad = 'NaN'; break; }
      if (s.planets.length > 14 || s.shards.length > 56 || s.mines.length > 20) { bad = 'pool ' + s.planets.length + '/' + s.shards.length + '/' + s.mines.length; break; }
      for (let i = 1; i < s.planets.length; i++) { const a = s.planets[i - 1], b = s.planets[i]; if (Math.hypot(a.x - b.x, a.y - b.y) < a.capR + b.capR) bad = 'overlap at ' + b.index; if (Math.abs(b.x) + b.capR > 7.2) bad = 'outside wall at ' + b.index; }
      if (bad) break;
    }
    out.push({ secs: Math.round(steps / 60), score: s.R.score, planets: s.R.planets, perfects: s.R.perfects, shards: s.R.shards, banks: s.R.banks, zone: s.G.zone + 1, why: s.G.state === 'play' ? 'still alive' : s.G.why, bad });
    // leave the dying state
    s.G.state = 'over';
  }
  return { out, save: s.save, spare: s.spare.length };
}, { RUNS, Q, START });
for (const r of res.out) console.log(JSON.stringify(r));
console.log('save', JSON.stringify(res.save), 'spare planets', res.spare);
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await browser.close();
