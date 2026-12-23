// First-play tutorial, played with touch in a real browser (Arranha-Céu). Runner: scripts/tutorial-test in sbonholo/formigo.
// The gap is in the middle of the building, so the middle of the screen; the hand shows where the piece is.
const hand = (page) => page.evaluate(() => { const h = document.querySelector('#tutorial-kit')?.shadowRoot.querySelector('.hand'); return h ? { x: parseFloat(h.style.left) + 21, y: parseFloat(h.style.top) + 3 } : null; });
const step = (page) => page.evaluate(() => (TutorialKit.active() ? TutorialKit.step() : 0));
export default {
  name: 'Arranha-Céu', root: 'arranha-ceu', orient: 'both', wait: 60000, settle: 3000, locale: 'pt-BR',
  start: (page) => page.locator('#play').click(),
  steps: [
    async (page, t) => { const y = page.viewportSize().height * 0.6; for (let i = 0; i < 6 && (await step(page)) === 1; i++) { await t.drag(150, y, 150 + 90, y, 500); await page.waitForTimeout(700); } },
    async (page, t) => { const v = page.viewportSize(); await t.tap(v.width / 2, v.height * 0.6); },
    async (page, t) => { const v = page.viewportSize(), y = v.height * 0.45; await page.waitForTimeout(1200);
      for (let i = 0; i < 12; i++) { const h = await hand(page), d = h ? v.width / 2 - h.x : 0; if (!h || Math.abs(d) < 14) break; await t.drag(v.width / 2, y, v.width / 2 + Math.sign(d) * 27, y, 300); await page.waitForTimeout(1200); }
      await t.shot('3b-lined-up'); await t.drag(v.width / 2, y, v.width / 2, y + 90, 24); await page.waitForTimeout(3000);
      if ((await step(page)) === 3) await page.locator('#bd').tap(); }, // the test machine is slow: when the flick arrives as a slow drag, use the button
  ],
  saves: { 'arranha.save4': { v: 4, i: 0, b: { N: 3, F: 2, s: 0, i: 0 }, p: 0, fl: 0, sc: 120, mix: 0, ws: 1, fx: 0, w: 1, day: 3, cash: 6, u: { team: 0, op: 0, skip: 0, crew: 0 }, a: null, nx: 'o', hist: [], due: 24, g: [[1, 1, 1, 1, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]] }, 'arranha.tut4': 1 },
  after: async (page, t) => { await page.waitForTimeout(6000); t.ok(await page.evaluate(() => !document.getElementById('hud').hidden && document.getElementById('note').hidden && /^\d+\/\d+$/.test(document.getElementById('dy').textContent)), 'the first building starts, with no other card on top'); await t.shot('5-first-building'); },
  replay: async (page) => { await page.evaluate(() => 0); if (await page.locator('#pause').isVisible()) await page.locator('#quit').click(); await page.locator('#how').click(); },
};
