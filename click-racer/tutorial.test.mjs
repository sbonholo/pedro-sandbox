/* Plays the 3-step tutorial like a new player. Runner: scripts/tutorial-test/run.mjs in the formigo repo. */
const waitFor = (page, f, ms = 60000) => page.waitForFunction(f, null, { timeout: ms });
const mid = page => { const v = page.viewportSize(); return [v.width / 2, v.height * .66]; };
export default {
  name: 'Click Racer', root: 'click-racer', orient: 'both', walkAll: true, wait: 60000, settle: 2500,
  start: async page => { await page.locator('#playBtn').click({ force: true }); await page.evaluate(() => { __cr.S.gfx = 'low'; }); },
  steps: [
    async (page, t) => { const [x, y] = mid(page); for (let i = 0; i < 12 && await page.evaluate(() => __cr.phase === 'lobby'); i++) t.size === 'desktop' ? await t.key('w', 900) : await t.drag(x, y, x, y - 90, 200, 1500); },
    async (page, t) => { await page.waitForTimeout(1500); const b = await page.locator('#tapBtn').boundingBox(); t.ok(/10/.test(await page.locator('#bigTxt').textContent()), 'the countdown waits for the first tap');
      for (let i = 0; i < 60 && await page.evaluate(() => TutorialKit.step() === 2); i++) { await t.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(40); if (i === 4) await t.shot('2b-tapping'); } await t.shot('2c-between'); },
    async (page, t) => { const [x, y] = mid(page); for (let i = 0; i < 6 && await page.evaluate(() => TutorialKit.active() && __cr.phase === 'race'); i++) t.size === 'desktop' ? await t.key(i % 2 ? 'a' : 'd', 700) : await t.drag(x, y, x + (i % 2 ? -80 : 80), y, 200, 900); }
  ],
  after: async (page, t) => { if (t.size !== 'phone') return; const p = await page.evaluate(() => __cr.phase); t.ok(p !== 'title', 'the game is running: ' + p); },
  startReturning: async page => { await page.locator('#playBtn').click({ force: true }); if (await page.locator('#claimBtn').count()) await page.locator('#claimBtn').click(); },
  replay: async page => { await page.locator('#playBtn').click({ force: true }); await page.locator('[data-open="shop"]').click(); await page.locator('[data-t="set"]').click(); await page.locator('[data-act="tut"]').click(); },
  saves: { 'pedro-click-racer-v1': { v: 1, wins: 90, reb: 1, world: 0, tut: true, races: 9, earned: 400, gfx: 'low', daily: { day: '2026-1-1', streak: 1 }, best: 160 } }
};
