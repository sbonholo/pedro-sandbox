/* Plays the 3-step tutorial like a new player. Runner: scripts/tutorial-test/run.mjs in the formigo repo. */
const mid = async l => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const rub = async (page, t, more) => { /* short rubs over the tattoo, resting in between so the pain drops */
  const b = await page.locator('#cv').boundingBox();
  for (let i = 0; i < 160 && await more(); i++) { const y = b.y + b.height * (.18 + (i * 5 % 32) / 100); await t.drag(b.x + b.width * .25, y, b.x + b.width * .75, y, 240); await page.waitForTimeout(120); }
};
export default {
  name: 'Ink Boss', root: 'ink-boss', orient: 'both', walkAll: true,
  start: async page => page.waitForSelector('#take, #tools .tab'),
  steps: [
    async (page, t) => { t.ok(await page.locator('#want .chip').count() === 2, 'the first customer has two easy wishes'); await t.tap(...await mid(page.locator('#take'))); await page.waitForTimeout(500); await t.shot('1b-stamps');
      t.ok(await page.locator('#hint').isHidden(), 'no second hint under the tutorial'); await t.tap(...await mid(page.locator('#tools .st.want'))); },
    async (page, t) => { t.ok(await page.locator('#wish .chip.ok').count() === 2, 'one stamp grants both wishes'); await t.tap(...await mid(page.locator('#done'))); },
    async (page, t) => { await t.shot('3a-hand'); let n = 0; await rub(page, t, async () => { if (n++ === 4) await t.shot('3b-inking'); return page.evaluate(() => TutorialKit.active()); }); }
  ],
  after: async (page, t) => { if (t.size !== 'phone' || await page.locator('#take').isVisible()) return;
    await rub(page, t, async () => await page.locator('#nextc').count() === 0); await page.waitForTimeout(900);
    t.ok(await page.locator('#nextc').isVisible(), 'the first tattoo can be finished'); await t.shot('5-result'); },
  startReturning: async (page) => { await page.waitForTimeout(300); },
  replay: async page => { if (await page.locator('#back').isVisible()) await page.locator('#back').click(); await page.locator('#help').click(); },
  saves: { inkboss: { cash: 140, xp: 90, own: ['heart', 'star', 'bolt', 'rose', 'anchor', 'flame', 'banner', 'skull'], ink: ['black', 'red', 'blue', 'gold', 'green'], needle: 1, chair: 0, book: [], snd: 1, cust: { i: 3, w: [['stamp', 'skull'], ['mirror']], part: 'back' }, job: null, free: null, tip: 1 } }
};
