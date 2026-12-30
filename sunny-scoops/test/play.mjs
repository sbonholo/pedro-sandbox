// Plays the first steps like a real player: chop, buy parts, build the cart, buy ice cream, sell on the beach.
export default async ({p, Tk, S, ok, go, mode}) => {
  const ev = (f, a) => p.evaluate(f, a);
  await Tk(5); await p.click('#bPlay'); await p.waitForTimeout(700); await ev(() => __ss.closeCard()); await Tk(5);
  // 1 chop wood
  for (let i = 0; i < 12 && await ev(() => __ss.sv.wood) < 8; i++) {
    const t = await ev(() => { const t = __ss.place('tree'); return [t.x, t.z]; }); await go(t[0] + 1.3, t[1] + 1.3);
    await ev(() => { const g = __ss; g.sim(1 / 30); if (!g.act || g.act.k !== 'chop') return; g.in.act = true; g.press(); for (let k = 0; k < 400 && g.act && g.act.k === 'chop'; k++) g.sim(1 / 30); g.in.act = false; for (let k = 0; k < 60; k++) g.sim(1 / 30); });
    if (i === 0) await S('p1-chop');
  }
  ok(await ev(() => __ss.sv.wood) >= 8, 'chopped 8 wood'); await Tk(20); ok(await ev(() => __ss.sv.tut) === 1, 'step 1 done');
  // 2 buy parts
  const st = await ev(() => __ss.W.stalls.map(s => [s.kind, s.x, s.z]));
  const stall = k => st.find(s => s[0] === k);
  await go(stall('tool')[1], stall('tool')[2] + 0.6); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'stall' && __ss.act.v === 'tool'), 'at the tool shed');
  await p.click('#bAct'); await Tk(12); await S('p2-toolshed');
  await p.click('[data-a="part"][data-v="wheel"]'); await p.click('[data-a="part"][data-v="wheel"]'); await p.click('[data-a="part"][data-v="cooler"]'); await Tk(3);
  ok(await ev(() => __ss.sv.parts.wheel === 2 && __ss.sv.parts.cooler === 1 && __ss.sv.money === 24), 'bought 2 wheels and a cooler, $24 left');
  await p.click('#sheetX'); await Tk(20); ok(await ev(() => !__ss.modal), 'sheet closed');
  // 3 build the cart
  await go(-28.5, -12.4); await Tk(3); ok(await ev(() => __ss.act && __ss.act.k === 'bench' && __ss.act.hold), 'build button ready');
  await ev(() => { const g = __ss; g.in.act = true; g.press(); for (let k = 0; k < 80; k++) g.sim(1 / 30); }); await S('p3-building');
  await ev(() => { const g = __ss; for (let k = 0; k < 200 && !g.sv.cart.built; k++) g.sim(1 / 30); g.in.act = false; });
  ok(await ev(() => __ss.sv.cart.built), 'cart built'); await p.waitForTimeout(1100); await Tk(15); await S('p4-built');
  await p.click('[data-a="paint"][data-v="1"]'); await Tk(3); await p.click('#sheetX'); await Tk(20);
  // 4 buy ice cream: walk to the cart first, take it, push it to the market
  const c = await ev(() => [__ss.cartPos.x, __ss.cartPos.z]); await go(c[0] - 1.6, c[1] - 1.2); await Tk(2);
  if (!await ev(() => __ss.sv.cart.held)) { ok(await ev(() => __ss.act && __ss.act.k === 'take'), 'take cart offered'); await p.click('#bAct'); await Tk(10); } ok(await ev(() => __ss.sv.cart.held), 'holding the cart');
  await go(-10, -14); await go(stall('ice')[1] + 1, stall('ice')[2] + 1); await Tk(3); await S('p5-push');
  ok(await ev(() => __ss.act && __ss.act.k === 'stall' && __ss.act.v === 'ice'), 'at scoop supply');
  await p.click('#bAct'); await Tk(12); await S('p6-supply');
  for (const f of ['van', 'cho', 'str']) await p.click(`[data-a="tubbuy"][data-v="${f}"]`); await p.click('[data-a="cones"]'); await Tk(3);
  ok(await ev(() => __ss.sv.stock.van === 12 && __ss.sv.stock.cho === 12 && __ss.sv.stock.str === 12 && __ss.sv.cones === 12 && __ss.sv.money === 2), 'bought 3 tubs and cones, $2 left');
  await p.click('#sheetX'); await Tk(20);
  // 5 sell on the beach
  await go(0, -14); await go(0, 6); await go(-6, 12); await Tk(5); await S('p7-beach');
  await p.click('#bBell'); await Tk(5); await S('p8-bell');
  let sold = 0;
  for (let i = 0; i < 6 && sold < 3; i++) {
    await ev(() => { const g = __ss; for (let k = 0; k < 600 && !(g.act && g.act.k === 'serve'); k++) g.sim(1 / 30); });
    if (!await ev(() => __ss.act && __ss.act.k === 'serve')) { await p.click('#bBell').catch(() => {}); continue; }
    await ev(() => { __ss.press(); __ss.in.act = false; }); await Tk(25); if (sold === 0) await S('p9-serve');
    for (;;) { const o = await ev(() => __ss.serving ? __ss.serving.order : null); if (!o) break; for (const id of o.scoops) await p.click(`.tub[data-v="${id}"]`); if (o.top) await p.click(`.top-b[data-v="${o.top}"]`); if (sold === 0) { await Tk(3); await S('p10-cone'); } await p.click('[data-a="give"]'); sold++; await Tk(30); if (sold === 1) await S('p11-given'); }
  }
  ok(sold >= 3, 'sold 3 ice creams'); await Tk(40);
  ok(await ev(() => __ss.sv.tut === 5 && __ss.sv.served >= 3 && __ss.sv.money > 10), 'first steps finished, money ' + await ev(() => __ss.sv.money)); await S('p12-done');
};
