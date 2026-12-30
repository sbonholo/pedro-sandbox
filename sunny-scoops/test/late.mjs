// The later game, with money and wood given: upgrades, flavors, the shop, the house, fishing, sleeping, saving.
export default async ({p, Tk, S, ok, go, mode}) => {
  const ev = (f, a) => p.evaluate(f, a);
  await Tk(5); await p.click('#bPlay'); await p.waitForTimeout(700); await ev(() => __ss.closeCard());
  await ev(() => { const g = __ss, s = g.sv; s.money = 60000; s.wood = 900; s.tut = 5; s.cart.built = true; s.cart.prog = 1; s.cart.held = true; s.stock = {van: 12, cho: 12, str: 12}; s.cones = 24; s.served = 30; g.refreshCart(); }); await Tk(5);
  const st = await ev(() => __ss.W.stalls.map(s => [s.kind, s.x, s.z])), stall = k => st.find(s => s[0] === k);
  // workshop: every upgrade
  await go(-30, -12.5); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'bench'), 'at the workbench'); await p.click('#bAct'); await Tk(10); await S('l1-workshop');
  for (const k of ['wheels', 'cooler', 'bell', 'umb', 'scoop']) for (let i = 0; i < 3; i++) await p.click(`[data-a="upg"][data-v="${k}"]`);
  ok(await ev(() => Object.values(__ss.sv.cart.up).every(v => v === 3)), 'all cart upgrades at 3'); await p.click('[data-a="paint"][data-v="3"]'); await p.click('#sheetX'); await Tk(10); await S('l2-cart-max');
  // flavors and toppings
  await go(-10, -14); await go(stall('ice')[1] + 1, stall('ice')[2] + 1); await Tk(3); await p.click('#bAct'); await Tk(10);
  for (let i = 0; i < 9; i++) await p.click('[data-a="unlock"]'); for (const t of ['spr', 'sau', 'che']) await p.click(`[data-a="topbuy"][data-v="${t}"]`); await p.click('[data-a="waffle"]'); await p.click('[data-a="waffle"]'); await Tk(3); await S('l3-supply-all');
  ok(await ev(() => __ss.sv.flav.length === 12 && __ss.sv.tops.length === 3 && __ss.sv.waffle === 2), '12 flavors, 3 toppings, best cones'); await p.click('#sheetX'); await Tk(10);
  // big orders
  await go(0, -14); await go(2, 10); await Tk(5); await p.click('#bBell');
  await ev(() => { const g = __ss; for (let k = 0; k < 900 && !(g.act && g.act.k === 'serve'); k++) g.sim(1 / 30); g.press(); g.in.act = false; }); await Tk(25);
  const o = await ev(() => __ss.serving && __ss.serving.order); ok(!!o, 'serving a big order: ' + JSON.stringify(o));
  for (const id of o.scoops) await p.click(`.tub[data-v="${id}"]`); if (o.top) await p.click(`.top-b[data-v="${o.top}"]`); await Tk(3); await S('l4-big-order');
  const m0 = await ev(() => __ss.sv.money); await p.click('[data-a="give"]'); await Tk(20); ok(await ev(() => __ss.streak) === 1, 'perfect cone, paid ' + (await ev(() => __ss.sv.money) - m0)); await ev(() => __ss.closeServe()); await Tk(10);
  // shop
  await go(34, 9.5); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'plotinfo' && __ss.act.v === 'shop'), 'at the shop plot'); await p.click('#bAct'); await Tk(10); await S('l5-shop-plot');
  for (let lvl = 1; lvl <= 3; lvl++) {
    await p.click('[data-a="plotbuy"]'); await Tk(5); ok(await ev(() => __ss.sv.shop.paid), 'paid for shop level ' + lvl);
    await go(34, 11); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'plot'), 'build offered');
    await ev(() => { const g = __ss; g.in.act = true; g.press(); for (let k = 0; k < 40; k++) g.sim(1 / 30); }); if (lvl === 1) await S('l6-shop-building');
    await ev(() => { const g = __ss; for (let k = 0; k < 900 && g.sv.shop.paid; k++) g.sim(1 / 30); g.in.act = false; g.closeCard(); });
    ok(await ev(l => __ss.sv.shop.lvl === l, lvl), 'shop level ' + lvl + ' built'); await ev(() => { __ss.cam.yaw = Math.PI; __ss.cam.dist = 22; }); await go(34, 17 + lvl); await Tk(60); await S('l7-shop-' + lvl);
    if (lvl < 3) { const c = await ev(() => [__ss.B.shop.counters[0].x, __ss.B.shop.counters[0].z]); await go(c[0], c[1] + 1); await Tk(3); await p.click('#bAct'); await Tk(10); if (lvl === 1) await S('l8-shop-panel'); }
  }
  await ev(() => { __ss.sv.shop.till = 55; }); const c = await ev(() => [__ss.B.shop.counters[0].x, __ss.B.shop.counters[0].z]), m1 = await ev(() => __ss.sv.money); await go(c[0], c[1] + 0.5); await Tk(5); ok(await ev(() => __ss.sv.money) >= m1 + 55, 'collected the till');
  // house
  await ev(() => { __ss.cam.yaw = Math.PI; __ss.letGo(false); }); await go(40, -8); await go(57, -31); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'plotinfo' && __ss.act.v === 'house'), 'at the house plot'); await p.click('#bAct'); await Tk(10);
  for (let lvl = 1; lvl <= 3; lvl++) {
    await p.click('[data-a="plotbuy"]'); await Tk(5); await go(58, -29); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'plot'), 'house build offered');
    await ev(() => { const g = __ss; g.in.act = true; g.press(); for (let k = 0; k < 1200 && g.sv.house.paid; k++) g.sim(1 / 30); g.in.act = false; g.closeCard(); });
    ok(await ev(l => __ss.sv.house.lvl === l, lvl), 'house level ' + lvl + ' built'); await ev(() => { __ss.cam.dist = 24; }); await go(58, -24); await Tk(60); await S('l9-house-' + lvl);
    const d = await ev(() => [__ss.B.house.door.x, __ss.B.house.door.z]); await go(d[0], d[1] + 0.8); await Tk(3); ok(await ev(() => __ss.act && __ss.act.label === 'Go in'), 'door found'); await p.click('#bAct'); await Tk(10); if (lvl === 1) await S('l10-house-panel');
  }
  await p.click('[data-a="look"][data-v="shirt:3"]'); await p.click('[data-a="look"][data-v="style:2"]'); await Tk(3);
  const day = await ev(() => __ss.sv.day); await p.click('[data-a="sleep"]'); await p.waitForTimeout(1400); await Tk(10); ok(await ev(() => __ss.sv.day) === day + 1 && await ev(() => __ss.sv.buffs.rest) === 1, 'slept, new day, rested'); await S('l11-morning'); await ev(() => __ss.closeCard());
  // fishing
  await go(46, -22); await go(12, -27); await go(stall('tool')[1], stall('tool')[2] + 0.6, 2500); await Tk(3); ok(await ev(() => __ss.act && __ss.act.v === 'tool'), 'walked to the tool shed'); await p.click('#bAct'); await Tk(10); await p.click('[data-a="rod"]'); await p.click('[data-a="axe"]'); await Tk(3); ok(await ev(() => __ss.sv.rod === 1 && __ss.sv.axe === 1), 'bought a rod and an axe'); await p.click('#sheetX'); await Tk(10);
  await ev(() => { __ss.cam.yaw = 0; }); await go(0, -20); await go(8, -7); await go(60, -7, 2500); await go(69, 20, 2500); await go(69, 71, 2500); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'fish'), 'fish offered at the pier end, at z ' + await ev(() => __ss.pl.z.toFixed(1)));
  await p.click('#bAct'); await Tk(30); await S('l12-fishing');
  let caught = 0; for (let i = 0; i < 8 && caught < 2; i++) {
    await ev(() => { const g = __ss; for (let k = 0; k < 600 && g.fishing.st !== 'bite'; k++) g.sim(1 / 30); }); await Tk(2); await p.click('[data-a="hook"]'); await Tk(4); if (i === 0) await S('l13-reel');
    await ev(() => { const g = __ss, f = g.fishing; for (let k = 0; k < 900 && f.st === 'reel'; k++) { g.in.act = f.fp > f.zp + f.zw / 2; g.sim(1 / 30); } g.in.act = false; });
    if (await ev(() => __ss.fishing.win)) caught++; await Tk(3); if (i === 0) await S('l14-caught'); await p.click('[data-a="hook"]'); await Tk(3);
  }
  ok(caught >= 2, 'caught 2 fish'); await p.click('[data-a="fishx"]'); await Tk(10); ok(await ev(() => !__ss.fishing), 'stopped fishing');
  // bag, goals, pause
  await p.click('#bBag'); await Tk(8); await S('l15-bag'); await p.click('#sheetX'); await Tk(8); await p.click('#bGoals'); await Tk(8); await S('l16-goals'); await p.click('#sheetX'); await Tk(8); await p.click('#bPause'); await Tk(8); await S('l17-pause'); await p.click('[data-a="close"]'); await Tk(8);
  // night
  await ev(() => { __ss.sv.tod = 0.9; __ss.cam.yaw = 0.2; }); await go(69, 30); await go(40, 14); await Tk(40); await S('l18-night');
  // save and come back
  const snap = await ev(() => { const g = __ss; g.sim(9); return JSON.stringify([g.sv.money, g.sv.shop.lvl, g.sv.house.lvl, g.sv.flav.length, g.sv.rod, g.sv.day]); });
  await p.reload(); await p.waitForFunction(() => window.__ss && window.__ss.step); await Tk(5);
  ok(await ev(() => { const g = __ss; return JSON.stringify([g.sv.money, g.sv.shop.lvl, g.sv.house.lvl, g.sv.flav.length, g.sv.rod, g.sv.day]); }) === snap, 'save and reload keep everything ' + snap);
  ok(await p.textContent('#bPlay') === 'Keep playing', 'title offers to keep playing'); await S('l19-title-again');
};
