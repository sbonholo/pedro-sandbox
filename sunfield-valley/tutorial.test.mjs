// Plays the first-play tutorial like a new player. Run by scripts/tutorial-test/run.mjs in sbonholo/formigo.
const ring = p => p.evaluate(() => { const e = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.ring'); if (!e || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
const stepNo = p => p.evaluate(() => TutorialKit.step());
const tapRing = (n, until) => async (p, t) => { await p.waitForTimeout(1500); await t.shot(n + 'b-target'); for (let i = 0; i < 20 && await stepNo(p) === n && !(until && await until(p)); i++) { const c = await ring(p); if (c) await t.tap(c.x, c.y); await p.waitForTimeout(1200); } };
export default {
  name: 'Sunfield Valley', root: 'sunfield-valley', orient: 'both', wait: 150000, settle: 3000,
  start: async p => { await p.locator('#go:not([disabled])').click(); await p.evaluate(() => __farm.hooks.quality('fast')); },
  steps: [tapRing(1), tapRing(2), async (p, t) => { await tapRing(3, p => p.evaluate(() => !!__farm.ui.panel))(p, t); await p.waitForTimeout(800); await t.shot('3c-sell'); await p.locator('[data-do=sellAll]').click(); }],
  saves: { 'pedro-sunfield-valley-v1': { v: 1, money: 480, xp: 12, level: 2, day: 3, hour: 10, inv: { wheat: 4, egg: 2 }, seeds: { wheat: 5 }, lands: ['home'], builds: [{ id: 1, k: 'coop', x: -20, z: 3, r: 0, l: 1 }], tiles: { '6,-2': { c: 'wheat', g: .6, w: .5 }, '7,-2': { c: null, g: 0, w: 0 } }, animals: [], drops: [], goal: 4, st: { harvest: 8, plant: 5, water: 6, egg: 2 }, nid: 5 } },
  after: async (p, t) => t.ok(await p.evaluate(() => !document.body.classList.contains('tut')), 'the goal shows again'),
  replay: async p => { await p.locator('#go:not([disabled])').click(); await p.waitForTimeout(1500); await p.evaluate(() => __farm.ui.open('menu')); await p.locator('[data-do=howTo]').click(); }
};
