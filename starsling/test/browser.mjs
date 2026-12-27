// node test/browser.mjs [outDir] -> opens the built game, lets the autopilot play, checks every screen, and saves pictures
// W, H, DSF set the screen. SECS is how long the autopilot plays before it lets the rift win.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || path.join(here, 'shots');
const W = +(process.env.W || 390), H = +(process.env.H || 844), DSF = +(process.env.DSF || 1), SECS = +(process.env.SECS || 60), TAG = process.env.TAG || '';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DSF });
const errs = [];
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels/.test(m.text())) errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
const shot = (n) => page.screenshot({ path: path.join(out, TAG + n + '.png') });
await page.goto('file://' + path.join(here, '..', 'index.html'));
await page.waitForFunction(() => window.__starsling, null, { timeout: 20000 });
await page.evaluate(() => { window.__starsling.G.lockQuality = true; });
const st = () => page.evaluate(() => { const s = window.__starsling; return { state: s.G.state, score: s.R.score, planets: s.R.planets, perfects: s.R.perfects, shards: s.R.shards, zone: s.G.zone, mode: s.ship.mode, t: +s.G.time.toFixed(1), gap: +(s.ship.y - s.G.waveY).toFixed(1), why: s.G.why, n: s.planets.length, tut: s.G.tut }; });
await page.waitForTimeout(5000);
await shot('menu');
if (process.env.ZONE) await page.evaluate((z) => { const s = window.__starsling; s.G.debugStart = (z - 1) * 8; s.save.tutorial = true; }, +process.env.ZONE);
await page.click('#btnPlay');
console.log('first run', JSON.stringify(await st()));
await page.waitForTimeout(1500); await shot('tutorial');
await page.evaluate(() => { const s = window.__starsling; s.G.bot = true; s.G.botQ = 0.34; });
let k = 0, botOn = true;
for (let i = 0; i < 90; i++) {
  await page.waitForTimeout(4000);
  const s = await st();
  if (i % 3 === 0) console.log(JSON.stringify(s));
  if (botOn && i % 4 === 2) await shot('play' + (k++));
  if (botOn && s.t > SECS && !s.tut) { botOn = false; await page.evaluate(() => { window.__starsling.G.bot = false; }); }
  if (!botOn && s.state === 'play' && s.gap < 9) { await shot('rift' + (k++)); }
  if (s.state === 'over') break;
}
await page.waitForTimeout(1500);
console.log('over', JSON.stringify(await st()), await page.evaluate(() => document.querySelector('#over .in').innerText.replace(/\n+/g, ' | ')));
await shot('over');
await page.click('#btnOverShips'); await page.waitForTimeout(800); await shot('ships');
console.log('ships', await page.evaluate(() => document.querySelector('#shipList').innerText.replace(/\n+/g, ' | ')));
await page.click('#btnShopClose'); await page.click('#btnOverMenu'); await page.waitForTimeout(1500);
console.log('menu again', JSON.stringify(await st()), await page.evaluate(() => JSON.stringify(window.__starsling.save)));
console.log(errs.length ? errs.length + ' problems, first: ' + errs[0].slice(0, 500) : 'no console errors');
await browser.close();
