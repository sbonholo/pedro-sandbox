// Plays the first-play tutorial like a new player. Run by scripts/tutorial-test/run.mjs in sbonholo/formigo.
const mid = (p, sel) => p.evaluate(s => { const e = s ? document.querySelector(s) : document.querySelector('#tutorial-kit').shadowRoot.querySelector('.ring'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const stepNo = p => p.evaluate(() => TutorialKit.step());
// The test machine has no graphics card and a finger tap there lasts a second, which the farm reads as a long press.
// So a tap on the farm itself is sent to the picture as one quick down and up; buttons get real touches.
const tapFarm = p => p.evaluate(() => { const r = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.ring'); if (!r || r.style.display === 'none') return; const b = r.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, el = document.elementFromPoint(x, y); for (const k of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(k, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, button: 0 })); });
const press = async (p, t, sel) => { const c = await mid(p, sel); if (c) await t.tap(c.x, c.y); };
const nextCard = async p => { await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#tutorial-kit').shadowRoot.querySelector('button.n').click()); };
const until = async (p, n, f) => { for (let i = 0; i < 12 && await stepNo(p) === n; i++) { await p.evaluate(() => __g.step(8)); await p.waitForTimeout(700); if (await stepNo(p) !== n) break; await f(p); await p.waitForTimeout(700); } };
const old = { v: 1, money: 240, corn: 40, day: 4, t: .3, basket: { brown: 2, white: 0, cream: 1, blue: 0 }, vals: 14, thrown: 22, got: 9, sold: 6, planted: 2, pets: 3, hatched: 0, earned: 60, goal: 4, gift: 1, carried: 1, fairAt: 6,
  birds: [{ id: 1, x: 0, z: 3, name: 'Henrietta', breed: 'red', sex: 'f', age: 1, hunger: .3, thirst: .2, dirty: .2, happy: .7, trust: .4, egg: .4 }, { id: 2, x: 2, z: 2, name: 'Pepper', breed: 'barred', sex: 'f', age: 1, hunger: .3, thirst: .2, dirty: .2, happy: .7, trust: .3, egg: .2 }],
  items: [['coop', -5, -3.5, .5, 1], ['oak', 5.5, -2.5, 1, 1]], helpers: [], eggs: [], cows: [], dog: 0, fences: [], nests: [], land: [] };
export default {
  name: 'Free Range', root: 'free-range', orient: 'both', wait: 60000, settle: 3000,
  start: async p => { await p.locator('#go:not([disabled])').click(); await p.evaluate(() => __g.step(90)); },
  // This game has a full tutorial (Pedro asked for one): 12 steps, two of them picture cards at the end.
  steps: [
    async p => { await nextCard(p); },
    async p => { await p.evaluate(() => { const c = document.querySelector('#c'), f = (k, x, y) => c.dispatchEvent(new PointerEvent(k, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, button: 0 })), w = innerWidth, h = innerHeight; f('pointerdown', w * .7, h * .5); for (let i = 1; i < 9; i++) f('pointermove', w * (.7 - i * .05), h * .5); f('pointerup', w * .3, h * .5); }); },
    async p => { await p.evaluate(() => document.querySelector('#c').dispatchEvent(new WheelEvent('wheel', { deltaY: -300, bubbles: true, cancelable: true }))); },
    async (p, t) => { await press(p, t, '#d-corn_'); await p.waitForTimeout(1200); await t.shot('4a-corn-on'); await until(p, 4, tapFarm); await t.shot('4b-corn'); },
    async (p, t) => { await until(p, 5, tapFarm); await t.shot('5b-card'); },
    async (p, t) => { await until(p, 6, () => press(p, t, '#card [data-a=pet]')); },
    async (p, t) => { for (let i = 0; i < 8 && !(await p.evaluate(() => !!__g.raid)); i++) { await p.waitForTimeout(700); await tapFarm(p); await p.waitForTimeout(700); }
      await p.waitForTimeout(1200); await t.shot('7b-grab'); for (let i = 0; i < 12 && await stepNo(p) === 7 && await p.evaluate(() => !!__g.raid); i++) { const c = await mid(p, '#grab'); if (c) await Promise.all([t.drag(c.x, c.y, c.x + 1, c.y, 200, 3500), p.waitForTimeout(900).then(() => p.evaluate(() => __g.step(45)))]); } },
    async (p, t) => { await press(p, t, '#d-market'); await p.waitForFunction(() => !!document.querySelector('#sheet:not([hidden]) .big')); await p.waitForTimeout(600); await t.shot('8b-market'); await press(p, t, '#sheet .big[data-a=sell]'); },
    async (p, t) => { await press(p, t, '#d-plants'); await p.waitForTimeout(1200); await t.shot('9b-plants'); await press(p, t, '#sheet [data-a="place:sunflower"]'); },
    async (p, t) => { await until(p, 10, () => press(p, t, '#p-ok')); },
    async p => { await nextCard(p); },
    async p => { await nextCard(p); }
  ],
  saves: { 'pedro-free-range-1': old },
  after: async (p, t) => { const g = await p.evaluate(() => ({ sold: __g.G.sold, thrown: __g.G.thrown, tut: document.body.classList.contains('tut') })); t.ok(!g.tut, 'the goal shows again: ' + JSON.stringify(g)); },
  replay: async p => { await p.locator('#go').click(); await p.waitForTimeout(1500); await p.locator('#d-market').click(); await p.locator('#sheet [data-a=guide]').click(); await p.locator('[data-a=tut]').click(); }
};
