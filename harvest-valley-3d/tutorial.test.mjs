// Plays the first-play tutorial like a new player. Run by scripts/tutorial-test/run.mjs in sbonholo/formigo.
const mid = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const stepNo = p => p.evaluate(() => TutorialKit.step());
// one push of the thumb stick (or W A S D) towards a place on the farm
const go = async (p, t, x, z) => {
  const q = await p.evaluate(([x, z]) => { const G = __farm, a = G.player, y = G.cam.yaw, dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(y), s = Math.sin(y); return { l, ix: (dx * c - dz * s) / l, iy: (dx * s + dz * c) / l, h: document.querySelector('#bar').getBoundingClientRect().top }; }, [x, z]);
  const v = p.viewportSize(), cx = v.width * .2, cy = Math.min(v.height * .72, q.h - 60); await t.drag(cx, cy, cx + q.ix * 44, cy + q.iy * 44, 120, Math.min(2500, q.l * 220)); return q.l;
};
const wheat = p => p.evaluate(() => { const G = __farm, a = G.player; let b = null, bd = 1e9; for (const k in G.S.tiles) { const T = G.S.tiles[k]; if (!T.c || T.g < 1) continue; const [i, j] = k.split(',').map(Number), d = Math.hypot(i * 2 + 1 - a.x, j * 2 + 1 - a.z); if (d < bd) { bd = d; b = [i * 2 + 1, j * 2 + 1]; } } return { at: b, near: G.target?.t === 'reap' }; });
export default {
  name: 'Harvest Valley 3D', root: 'harvest-valley-3d', orient: 'both', wait: 150000, settle: 3000,
  start: async p => { await p.locator('#go:not([disabled])').click(); await p.evaluate(() => { const G = __farm, draw = G.draw; G.hooks.quality('fast'); let at = 0; G.draw = () => { if (performance.now() - at > 1500) { draw(); at = performance.now(); } }; }); await p.waitForTimeout(1500); }, // few pictures: the test machine has no graphics card
  steps: [
    async (p, t) => { for (let i = 0; i < 10 && await stepNo(p) === 1; i++) { await go(p, t, -2, 6); if (!i) await t.shot('1b-walk'); } },
    async (p, t) => { for (let i = 0; i < 60 && await stepNo(p) === 2; i++) { const w = await wheat(p); if (!w.near) { await go(p, t, ...w.at); continue; } const c = await mid(p, '#act'); await t.drag(c.x, c.y, c.x + 1, c.y, 100, 900); if (i < 40 && !p.__s) { p.__s = 1; await t.shot('2b-harvest'); } } },
    async (p, t) => { await p.waitForTimeout(5000); await t.shot('3b-light'); for (let i = 0; i < 60 && !(await p.evaluate(() => __farm.target?.t === 'market')); i++) await go(p, t, -9, 18.6);
      await p.waitForTimeout(2000); await t.shot('3c-stand'); for (let i = 0; i < 6 && !(await p.evaluate(() => __farm.ui.panel)); i++) { const c = await mid(p, '#act'); await t.drag(c.x, c.y, c.x + 1, c.y, 100, 200); await p.waitForTimeout(1500); } await p.waitForTimeout(800); t.log(JSON.stringify(await p.evaluate(() => { const v = document.querySelector('#tutorial-kit').shadowRoot.querySelector('.v'), b = v?.querySelector('.b'); return [TutorialKit.step(), __farm.ui.panel, __farm.S.st, v?.style.visibility, b?.style.cssText, b?.textContent]; }))); await t.shot('3d-sell'); await p.locator('[data-do=sellAll]').click(); }
  ],
  saves: { 'pedro-harvest-valley-3d-v1': { v: 1, money: 6120, xp: 20, level: 2, day: 3, hour: 10, inv: { wheat: 4, egg: 2 }, seeds: { wheat: 8, carrot: 4 }, lands: ['home'], builds: [{ id: 1, k: 'coop', x: 21, z: 3, r: 0, l: 1 }], tiles: { '-8,-2': { c: 'wheat', g: .6, w: .5 }, '-9,-2': { c: null, g: 0, w: 0 } }, animals: [], drops: [], goal: 4, st: { harvest: 12, plant: 6, water: 9, egg: 2 }, nid: 5 } },
  after: async (p, t) => t.ok(await p.evaluate(() => !document.body.classList.contains('tut') && !__farm.guide), 'the goal shows again and the light is off'),
  replay: async p => { await p.locator('#go:not([disabled])').click(); await p.waitForTimeout(1500); await p.evaluate(() => __farm.ui.open('menu')); await p.locator('[data-do=howTo]').click(); }
};
