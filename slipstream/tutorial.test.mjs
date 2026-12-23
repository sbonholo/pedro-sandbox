/* Plays the 3-step tutorial like a new player. Runner: scripts/tutorial-test/run.mjs in the formigo repo. */
const KEYS = { throttle: 'w', left: 'a', right: 'd', hand: ' ' };
const game = page => page.evaluate(() => { const g = __slipstream, c = g.car, p = g.track.at((c.s || 0) + 14, 0); let d = p.heading - c.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); return { on: TutorialKit.active(), step: TutorialKit.step(), kmh: c.kmh, beta: c.beta, d, slide: g.slideT, state: g.state, wall: c.wallDist }; });
/* hold several buttons at once, like two thumbs */
async function hands(page, t) {
  let down = []; const cdp = t.size === 'desktop' ? null : await page.context().newCDPSession(page);
  const set = async want => { if (want.join() === down.join()) return;
    if (!cdp) { for (const k of down) if (!want.includes(k)) await page.keyboard.up(KEYS[k]); for (const k of want) if (!down.includes(k)) await page.keyboard.down(KEYS[k]); down = want; return; }
    const pts = []; for (const k of want) { const b = await page.locator(`#touch [data-ctl=${k}]`).boundingBox(); pts.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, id: Object.keys(KEYS).indexOf(k) }); }
    if (down.length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (pts.length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts }); down = want; };
  return set;
}
async function drive(page, t, n, plan) {
  const set = await hands(page, t); let shot = false;
  for (const a = Date.now(); Date.now() - a < 150000;) { const g = await game(page); if (!g.on || g.step !== n) break; await set(plan(g)); if (!shot && g.slide > .2) { shot = true; await t.shot(n + 'b-sliding'); } await page.waitForTimeout(60); }
  t.log('step ' + n + ' done: ' + JSON.stringify(await game(page))); await set([]);
}
const line = g => g.d > .05 ? ['right'] : g.d < -.05 ? ['left'] : [];
let side = 'right';
export default {
  name: 'Slipstream', root: 'slipstream', orient: 'both', wait: 200000, settle: 2500, args: ['--window-size=1280,800'],
  start: async page => { await page.locator('#menu [data-act=start]').waitFor(); await page.evaluate(() => { __slipstream.setSetting('quality', 'low'); __slipstream.monitor = () => {}; __slipstream.resScale = .5; __slipstream.resize(); }); await page.locator('#menu [data-act=start]').click({ force: true }); await page.waitForFunction(() => __slipstream.state === 'race', null, { timeout: 200000 }); },
  steps: [
    (page, t) => drive(page, t, 1, g => ['throttle', ...line(g)]),
    (page, t) => drive(page, t, 2, g => { side = g.d < -.02 ? 'left' : 'right'; return g.kmh < 50 ? ['throttle', ...line(g)] : ['throttle', side, 'hand']; }),
    (page, t) => drive(page, t, 3, g => g.kmh < 50 && Math.abs(g.beta) < .2 ? ['throttle', ...line(g)] : Math.abs(g.beta) < .3 ? ['throttle', side, 'hand'] : ['throttle'])
  ],
  after: async (page, t) => t.ok(await page.evaluate(() => __slipstream.state === 'race'), 'the drive goes on'),
  replay: async page => { await page.locator('#menu [data-act=settings]').click({ force: true }); await page.locator('[data-act=learn]').click({ force: true }); await page.waitForFunction(() => __slipstream.state === 'race', null, { timeout: 200000 }); },
  saves: { 'slipstream-apex-drift-v1': { settings: { quality: 'low', touch: 'auto' }, car: { paint: 'blue' }, track: 'tokyo', mode: 'free', records: { 'tokyo:free': { best: 5400, bestChain: 2100, lap: 0, stars: 0, runs: 3 } }, stats: { totalScore: 9000, longest: 6, runs: 3 }, seenHelp: false } }
};
