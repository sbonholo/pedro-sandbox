// Plays the first-play tutorial like a new player. Run by scripts/tutorial-test/run.mjs in sbonholo/formigo.
const mid = (p, sel) => p.evaluate(s => { const e = s ? document.querySelector(s) : document.querySelector('#tutorial-kit').shadowRoot.querySelector('.ring'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const stepNo = p => p.evaluate(() => TutorialKit.step());
// the test machine has no graphics card: hold the picture still during a tap, or the tap arrives as a long press
const still = (p, on) => p.evaluate(v => __g.set({ paused: v }), on);
const press = async (p, t, sel) => { await still(p, true); const c = await mid(p, sel); if (c) await t.tap(c.x, c.y); await still(p, false); return c; };
const old = { v: 1, money: 240, corn: 40, day: 4, t: .3, basket: { brown: 2, white: 0, cream: 1, blue: 0 }, vals: 14, thrown: 22, got: 9, sold: 6, planted: 2, pets: 3, hatched: 0, earned: 60, goal: 4, gift: 1, carried: 1, fairAt: 6,
  birds: [{ id: 1, x: 0, z: 3, name: 'Henrietta', breed: 'red', sex: 'f', age: 1, hunger: .3, thirst: .2, dirty: .2, happy: .7, trust: .4, egg: .4 }, { id: 2, x: 2, z: 2, name: 'Pepper', breed: 'barred', sex: 'f', age: 1, hunger: .3, thirst: .2, dirty: .2, happy: .7, trust: .3, egg: .2 }],
  items: [['coop', -5, -3.5, .5, 1], ['oak', 5.5, -2.5, 1, 1]], helpers: [], eggs: [], cows: [], dog: 0, fences: [], nests: [], land: [] };
export default {
  name: 'Free Range', root: 'free-range', orient: 'both', wait: 60000, settle: 3000,
  start: async p => { await p.locator('#go:not([disabled])').click(); await p.evaluate(() => __g.step(90)); },
  steps: [
    async (p, t) => { for (let i = 0; i < 12 && await stepNo(p) === 1; i++) { await p.waitForTimeout(1200); await p.evaluate(() => { if (!window.__ev) { window.__ev = []; for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(k, e => __ev.push([k, e.target.id || e.target.tagName, Math.round(e.clientX), Math.round(e.clientY), Math.round(performance.now()), Math.round(e.timeStamp), e.button]), true); } }); const c = await press(p, t); t.log(JSON.stringify(c) + JSON.stringify(await p.evaluate(() => [__ev.splice(0), __g.G.thrown, __g.G.corn, !!__g.sel, __g.selI?.k, TutorialKit.step()]))); await p.waitForTimeout(700); } await p.evaluate(() => __g.step(40)); await t.shot('1b-corn'); },
    async (p, t) => { for (let i = 0; i < 8 && !(await p.evaluate(() => !!__g.raid)); i++) { await p.waitForTimeout(700); await p.evaluate(() => { if (!window.__ev) { window.__ev = []; for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(k, e => __ev.push([k, e.target.id || e.target.tagName, Math.round(e.clientX), Math.round(e.clientY), Math.round(performance.now()), Math.round(e.timeStamp), e.button]), true); } }); const c = await press(p, t); t.log(JSON.stringify(c) + JSON.stringify(await p.evaluate(() => [__ev.splice(0), __g.G.thrown, __g.G.corn, !!__g.sel, __g.selI?.k, TutorialKit.step()]))); await p.waitForTimeout(700); }
      await p.waitForTimeout(1200); await t.shot('2b-grab'); for (let i = 0; i < 12 && await stepNo(p) === 2 && await p.evaluate(() => !!__g.raid); i++) { const c = await mid(p, '#grab'); if (c) await Promise.all([t.drag(c.x, c.y, c.x + 1, c.y, 200, 3500), p.waitForTimeout(900).then(() => p.evaluate(() => __g.step(45)))]); } },
    async (p, t) => { await press(p, t, '#d-market'); await p.waitForFunction(() => !!document.querySelector('#sheet:not([hidden]) .big')); await p.waitForTimeout(600); await t.shot('3b-market'); await press(p, t, '#sheet .big[data-a=sell]'); }
  ],
  saves: { 'pedro-free-range-1': old },
  after: async (p, t) => { const g = await p.evaluate(() => ({ sold: __g.G.sold, thrown: __g.G.thrown, tut: document.body.classList.contains('tut') })); t.ok(!g.tut, 'the goal shows again: ' + JSON.stringify(g)); },
  replay: async p => { await p.locator('#go').click(); await p.waitForTimeout(1500); await p.locator('#d-market').click(); await p.locator('[data-a=tut]').click(); }
};
