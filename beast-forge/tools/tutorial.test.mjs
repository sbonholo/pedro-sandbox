// First-play tutorial, played with touch in a real browser (Beast Forge). Runner: scripts/tutorial-test in sbonholo/formigo.
const F = (page) => page.evaluate(() => { const g = __game.F; return { step: TutorialKit.active() ? TutorialKit.step() : 0, state: g.state, on: g.on, d: g.on ? Math.hypot(g.e.x - g.p.x, g.e.z - g.p.z) : 0, hp: g.on ? g.e.hp / g.e.st.health : 1, me: g.on ? g.p.hp / g.p.st.health : 1, time: g.time }; });
const fast = async (page) => { for (const k of ['1', '2', '3', '4']) await page.keyboard.press(k); };
export default {
  name: 'Beast Forge', root: 'beast-forge', url: 'index.html?q=balanced&density=0.02&tex=128&shadow=512', orient: 'both', wait: 90000, settle: 5000,
  // The game's own debug keys turn the forest and the picture effects off: the test machine draws in software.
  start: async (page, t) => { const a = Date.now(); await page.locator('#garage').waitFor({ state: 'visible', timeout: 280000 }); t.log(`ready ${Math.round((Date.now() - a) / 1000)} s after the page loaded`); await fast(page); await page.waitForTimeout(1500); },
  steps: [
    async (page) => { await page.locator('#fight').click(); },
    async (page, t) => { const s = await F(page); t.ok(s.time === 90 && s.me === 1, 'the clock and the rival wait'); const b = await page.locator('#stick').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; for (let i = 0; i < 30 && (await F(page)).step === 2; i++) await t.drag(x, y, x, y - 50, 200, 1500); },
    async (page, t) => { const b = await page.locator('#b1').boundingBox(); for (let i = 0; i < 20 && (await F(page)).step === 3; i++) { await t.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1500); if (!i) await t.shot('3b-bite'); } },
  ],
  saves: { 'beastforge.v1': { gems: 300, owned: ['body:scrapper', 'legs:paws', 'head:jaws', 'tail:stub', 'skin:wolf', 'skin:hide'], build: { body: 'scrapper', legs: 'paws', head: 'jaws', tail: 'stub', skin: 'wolf' }, name: 'Fang', wins: 2, losses: 1, quality: 'balanced', qv: 3, lastLoss: false, sound: true, fresh: false } },
  after: async (page, t) => { if (t.size !== 'phone' || !(await F(page)).on) return; const a = await F(page); await page.waitForTimeout(6000); const b = await F(page); t.ok(b.hp < 1 && b.time < a.time, 'the fight goes on and the clock runs'); },
  replay: async (page) => { await page.locator('#garage').waitFor({ state: 'visible', timeout: 280000 }); await fast(page); await page.waitForTimeout(800); await page.locator('#help').click(); },
};
