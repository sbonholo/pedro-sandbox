/* Plays the 3-step tutorial like a new player. Runner: scripts/tutorial-test/run.mjs in the formigo repo. */
const step = page => page.evaluate(() => TutorialKit.step());
const press = (page, t, q) => { const l = page.locator(q).first(); return t.size === 'desktop' ? l.click({ force: true }) : l.tap({ force: true }); }; // a mouse click would switch the game to mouse controls
const loop = async (page, n, act) => { for (const a = Date.now(); Date.now() - a < 150000 && await step(page) === n;) await act(); };
const mid = async (page, id) => { const b = await page.locator(id).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const toPlay = async page => { await page.waitForFunction(() => window.MF && window.__ready && !MF.game.busy && document.querySelector('#loading').hidden, null, { timeout: 200000 }); };
const intro = async (page, t) => { await page.waitForFunction(() => MF.game.mission.cine, null, { timeout: 200000 }); await press(page, t, '#bSkip'); await page.waitForFunction(() => MF.game.state === 'play' && !MF.game.mission.cine && MF.game.mission.step === 'avenue', null, { timeout: 200000 }); };
export default {
  name: 'Monsterfall', root: 'monsterfall', url: 'index.html?q=low&tex=128&hero=256&scale=0.5', orient: 'both', wait: 200000, settle: 3000,
  start: async (page, t) => { await toPlay(page); await press(page, t, '#menu [data-do="new"]'); await intro(page, t); },
  steps: [
    async (page, t) => { const v = page.viewportSize(), x = v.width * .19, y = v.height * .72; await loop(page, 1, () => t.size === 'desktop' ? t.key('w', 700) : t.drag(x, y, x, y - 60, 150, 900)); },
    async (page, t) => { const v = page.viewportSize(); let i = 0; await loop(page, 2, async () => { if (t.size === 'desktop') await t.tap(v.width / 2, v.height / 2); else await t.tap(...await mid(page, '#tAtk')); await page.waitForTimeout(250); if (i++ === 2) await t.shot('2b-combo'); }); },
    async (page, t) => { await loop(page, 3, async () => { if (t.size === 'desktop') await t.key('Shift', 90); else await t.tap(...await mid(page, '#tDodge')); await page.waitForTimeout(700); }); }
  ],
  after: async (page, t) => t.ok(await page.evaluate(() => MF.game.state === 'play' && MF.game.player.hp === MF.game.player.maxHp), 'the mission goes on, not a scratch'),
  startReturning: async (page, t) => { await toPlay(page); await press(page, t, '#menu [data-do="continue"]'); },
  replay: async (page, t) => { await toPlay(page); await press(page, t, '#menu [data-do="continue"]'); await page.waitForFunction(() => MF.game.state === 'play' && !MF.game.mission.cine, null, { timeout: 200000 }); await press(page, t, '#bPause'); await press(page, t, '[data-do="p-controls"]'); await press(page, t, '[data-do="learn"]'); },
  saves: { 'pedro.monsterfall.v1': { v: 1, prog: { level: 2, xp: 40, shards: 30 }, mission: { cp: 0, done: false, runs: 0, best: null, seenIntro: true } } }
};
