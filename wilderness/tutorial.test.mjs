// Plays the first-play tutorial like a new player. Run by scripts/tutorial-test/run.mjs in sbonholo/formigo.
const mid = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const stepNo = p => p.evaluate(() => TutorialKit.step());
const press = async (p, t, sel) => { const c = await mid(p, sel); await t.tap(c.x, c.y); };
const go = async (p, t, x, z) => { // one push of the left thumb towards a place
  const q = await p.evaluate(([x, z]) => { const { PL, CAM } = __WEE, dx = x - PL.pos.x, dz = z - PL.pos.z, l = Math.hypot(dx, dz) || 1, fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw); return { l, iy: (dx * fx + dz * fz) / l, ix: (dz * fx - dx * fz) / l }; }, [x, z]);
  const v = p.viewportSize(), cx = v.width * .22, cy = v.height * .72; await t.drag(cx, cy, cx + q.ix * 50, cy - q.iy * 50, 100, Math.min(2500, q.l * 200)); };
const next = p => p.evaluate(() => { const { RES, PL, INTER, count } = __WEE, need = ['stick', 'stone', 'fiber'].filter(k => count(k) < 2); let b = null, bd = 1e9; for (const o of RES.pickups) { if (!o.alive || !need.includes(o.item)) continue; const d = Math.hypot(o.x - PL.pos.x, o.z - PL.pos.z); if (d < bd) { bd = d; b = o; } } return { x: b?.x, z: b?.z, d: bd, near: INTER.target?.kind === 'pickup' && need.includes(INTER.target.item), need }; });
export default {
  name: 'Wilderness', root: 'wilderness', orient: 'both', wait: 170000, settle: 2000,
  start: async (p, t) => { await p.waitForFunction(() => window.__WEE && !document.querySelector('#menu').classList.contains('hidden'), null, { timeout: 170000 }); await press(p, t, (await p.evaluate(() => __WEE.hasSave())) ? '#bContinue' : '#bNew'); },
  steps: [
    async (p, t) => { for (let i = 0; i < 12 && await stepNo(p) === 1; i++) await go(p, t, -8, 46 + i * 3); },
    async (p, t) => { await p.waitForTimeout(6000); await t.shot('2a-shows'); for (let i = 0; i < 90 && await stepNo(p) === 2; i++) { const n = await next(p); if (!n.need.length) break; if (n.near) { if (!p.__s) { p.__s = 1; await t.shot('2b-pickup'); } await press(p, t, '#tAct'); await p.waitForTimeout(1500); } else await go(p, t, n.x, n.z); } },
    async (p, t) => { await press(p, t, '#tBag'); await p.waitForTimeout(800); await t.shot('3b-bag'); await press(p, t, '#pnl [data-tab=craft]'); await p.waitForTimeout(800); await t.shot('3c-craft'); await press(p, t, '#pnl [data-craft="0"]'); }
  ],
  saves: { 'wee_save_v1': { v: 1, t: 1766000000000, pl: { x: -8, y: 5, z: 44, yaw: 2.6, st: { hp: 90, food: 70, water: 66, stam: 100, warm: 70, oxy: 100 }, maxStam: 100, spawn: { x: -8, z: 42 }, wet: 0, cam: 2.6 }, inv: { slots: [{ id: 'stick', n: 3 }], sel: 0, equip: { backpack: false, coat: false } }, w: { day: 2, tod: 9, flags: {}, discovered: {}, bestiary: {}, ach: {}, quest: 1, stats: { kills: 0, crafted: 0, built: 0, dist: 120, nights: 1 }, got: {}, explored: '', weather: 'clear', wh: 5, snow: 0 }, res: { t: [], r: [], b: [], p: [] }, chests: [], logs: [], st: [] } },
  after: async (p, t) => t.ok(await p.evaluate(() => !document.body.classList.contains('tut')), 'the quest shows again')
};
