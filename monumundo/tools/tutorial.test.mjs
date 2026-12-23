// First-play tutorial, played with touch in a real browser (Monumundo). Runner: scripts/tutorial-test in sbonholo/formigo.
const step = (page) => page.evaluate(() => (TutorialKit.active() ? TutorialKit.step() : 0));
export default {
  name: 'Monumundo', root: 'monumundo', orient: 'both', wait: 60000, settle: 3000, locale: 'pt-BR',
  start: (page) => page.locator('#play').click(),
  steps: [
    async (page, t) => { const y = page.viewportSize().height * 0.6; for (let i = 0; i < 6 && (await step(page)) === 1; i++) { await t.drag(150, y, 150 + 90, y, 500); await page.waitForTimeout(700); } },
    async (page, t) => { const v = page.viewportSize(); await t.tap(v.width / 2, v.height * 0.6); },
    async (page, t) => { const v = page.viewportSize(), y = v.height * 0.45; await page.waitForTimeout(1200);
      await t.drag(v.width / 2, y, v.width / 2, y + 90, 24); await page.waitForTimeout(3000);
      if ((await step(page)) === 3) await page.locator('#bd').tap(); }, // the test machine is slow: when the flick arrives as a slow drag, use the button
  ],
  // two returning players in one: a site under way in this version, and the old Arranha-Céu tutorial flag
  saves: { 'arranha.me5': { coins: 64, up: { skip: 1, slow: 0, fix: 0, coin: 0 }, crew: 1, best: { giza: { s: 820, st: 2 } }, n: 1, hint: {} }, 'arranha.tut4': 1 },
  after: async (page, t) => {
    await page.waitForTimeout(5000); const s = await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('arranha.run5')), m = JSON.parse(localStorage.getItem('arranha.me5')); return { r: !!r, hint: m.hint, hud: !document.getElementById('hud').hidden }; });
    t.ok(s.hud && s.r && s.hint.drag && s.hint.turn && s.hint.drop && !s.hint.tap, 'the first building goes on, with no other tip'); await t.shot('5-goes-on');
  },
  replay: async (page) => { await page.locator('#play').click(); await page.waitForTimeout(1500); await page.locator('#pb').click(); await page.locator('#ht').click(); },
};
