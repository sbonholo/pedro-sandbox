// First-play tutorial, played with touch in a real browser (The Perfect Heist). Runner: scripts/tutorial-test in sbonholo/formigo.
const LOW = { preset: 'low', resolution: 0.6, texture: 0, shadows: 0, lighting: 0, reflections: 0, motionBlur: false, tuned: true };
const moved = (page, n) => page.evaluate((k) => TutorialKit.step() !== k || !TutorialKit.active(), n);
const menu = async (page, name) => { const b = page.locator('#menuList button', { hasText: name }); await b.waitFor({ state: 'visible', timeout: 150000 }); await page.evaluate((s) => { Object.assign(__game.settings, s); __game.R.apply(__game.settings); }, LOW); await b.click(); };
const playing = (page) => page.waitForFunction(() => __game.mode === 'play' && !document.getElementById('fade').classList.contains('on'), null, { timeout: 150000 });
export default {
  name: 'The Perfect Heist', root: 'perfect-heist', orient: 'both', wait: 60000, settle: 3000,
  start: async (page) => { await menu(page, 'New Game'); await page.locator('#sheetBody .card').first().click(); await playing(page); await page.waitForTimeout(900); },
  steps: [
    async (page, t) => { const v = page.viewportSize(); for (let i = 0; i < 20 && !(await moved(page, 1)); i++) await t.drag(v.width * 0.24, v.height * 0.6, v.width * 0.24, v.height * 0.6 - 70, 200, 2500); },
    async (page, t) => { const v = page.viewportSize(); for (let i = 0; i < 6 && !(await moved(page, 2)); i++) { await t.drag(v.width * 0.6, v.height * 0.45, v.width * 0.6 + 130, v.height * 0.45, 500, 300); await page.waitForTimeout(900); } },
    async (page, t) => { const b = await page.locator('#tCrouch').boundingBox(), hit = () => t.tap(b.x + b.width / 2, b.y + b.height / 2);
      await hit(); await page.waitForFunction(() => __game.player.crouched, null, { timeout: 30000 }); t.ok(true, 'the button makes the player crouch'); await page.waitForTimeout(700); await t.shot('3b-crouched'); await hit(); },
  ],
  saves: { 'pedro.perfect-heist.v1': { settings: LOW, profile: { collection: { sun: true }, achievements: { first: 1 }, best: { apprentice: { score: 9000, rank: 'B', time: 900 } }, completed: 1, room: { wall: 0, mood: 0, floor: 0 } }, mission: null, manual: null } },
  after: async (page, t) => {
    await page.waitForTimeout(3000);
    t.ok(await page.evaluate(() => __game.mode === 'play' && !__game.player.crouched && !__game.guards.frozen), 'the mission goes on and the guards are awake');
    t.ok(await page.locator('#subs div').count() > 0, 'the briefing starts after the tutorial'); await t.shot('5-briefing');
  },
  replay: async (page) => { await menu(page, 'Continue'); await playing(page); await page.waitForTimeout(800); await page.locator('#tMenu').click(); await page.locator('#sheetBody button', { hasText: 'Tutorial' }).click(); },
};
