// Plays every race, drill and the free run to the end, and checks saving, resuming, buying and erasing.
export default async ({p, Tk, S, until, mode}) => {
  const ev = (f, a) => p.evaluate(f, a), ok = (c, m) => { if (!c) throw new Error('CHECK FAILED: ' + m); console.log('  ok', m); };
  const fast = (n) => p.evaluate((n) => { for (let i = 0; i < n && __pk.st === 'race'; i++) __pk.sim(1 / 30); __pk.tick(1 / 60); __pk.hud(); }, n);
  await Tk(10); await ev(() => { __pk.sv.tut = __pk.sv.tut2 = 1; __pk.sv.coins = 99999; });
  // buy everything
  await p.click('[data-tab="shoes"]'); for (let i = 1; i <= 5; i++) { await p.click(`[data-a="buyshoe"][data-v="${i}"]`); await Tk(2); }
  await p.click('[data-tab="food"]'); for (const id of ['burger', 'oats', 'chicken', 'pasta', 'salmon']) for (let k = 0; k < 3; k++) await p.click(`[data-a="buymeal"][data-v="${id}"]`);
  for (const id of ['candy', 'banana', 'orange', 'dates', 'coco', 'gel']) for (let k = 0; k < 7; k++) await p.click(`[data-a="buysnack"][data-v="${id}"]`);
  ok(await ev(() => __pk.sv.shoes.length === 6 && __pk.sv.shoe === 5 && __pk.sv.meals.salmon === 3 && __pk.sv.snacks.gel === 7), 'bought shoes and food');
  await ev(() => { for (const k of ['end', 'spd', 'rhy']) __pk.sv.stats[k].lvl = 26; });
  const races = ['park3k', 'city5k', 'river10k', 'coast21k', 'capital42k', 'world42k'], meals = ['burger', 'oats', 'chicken', 'pasta', 'salmon', 'salmon'], sn = [['candy', 'banana'], ['orange'], ['dates', 'coco', 'gel'], ['gel', 'gel', 'dates'], ['gel', 'coco', 'orange'], ['candy', 'dates', 'gel']];
  for (let i = 0; i < races.length; i++) {
    await p.click('[data-tab="race"]'); await Tk(2); await p.click(`[data-a="race"][data-v="${races[i]}"]`); await Tk(2);
    await p.click(`[data-p="meal"][data-v="${meals[i]}"]`); while (await p.$('.slot.full')) await p.click('.slot.full'); for (const s of sn[i]) await p.click(`[data-p="snack"][data-v="${s}"]`);
    await p.click('[data-p="go"]'); await ev(() => { window.__bot = {c: g => g.goal - g.dist < 400 ? 4 : g.P.g1 + 0.12, jit: 0.1}; });
    ok(await until('__pk.g.st==="run"'), races[i] + ' started');
    if (i === 2) { // save, quit, resume
      await fast(2500); await p.click('#bPause'); await Tk(2); await p.click('#bQuit'); await Tk(5);
      ok(await ev(() => __pk.st === 'hub' && __pk.sv.resume && __pk.sv.resume.dist > 1000), 'run saved on quit'); await S('a-resume-banner');
      const d0 = await ev(() => __pk.sv.resume.dist); await p.click('[data-a="resume"]'); await until('__pk.g.st==="run"'); ok(await ev((d0) => Math.abs(__pk.g.dist - d0) < 60, d0), 'resumed at the same place');
    }
    for (let k = 0; k < 400 && await ev(() => __pk.g.st === 'run'); k++) await fast(1500);
    ok(await until('__pk.st==="res"', 200), races[i] + ' finished, place ' + await ev(() => __pk.sum.pos + ' time ' + Math.round(__pk.sum.time) + ' walls ' + __pk.g.walls + ' waters ' + __pk.g.waters + ' snacks used ' + __pk.g.snacks.filter(s => s.used).length));
    await Tk(20); await p.waitForTimeout(450); if (i === 5) await S('a-world-result'); await p.click('[data-r="home"]'); await Tk(4);
  }
  ok(await ev(() => Object.keys(__pk.sv.medals).length === 6 && __pk.sv.tot.races === 6), 'six medals saved');
  await p.click('[data-tab="medals"]'); await Tk(5); await S('a-medals'); await p.click('[data-tab="race"]'); await Tk(30); await S('a-hub-night');
  // wall test
  await ev(() => { for (const k of ['end', 'spd', 'rhy']) __pk.sv.stats[k].lvl = 1; __pk.startRun('race', 'park3k'); window.__bot = {c: 4.2}; });
  await until('__pk.g.st==="run"'); ok(await until('__pk.g.wall', 300), 'hit the wall when sprinting'); ok(await until('!__pk.g.wall', 300), 'recovered from the wall'); await ev(() => __pk.goHub());
  // drills
  for (const d of ['end', 'spd', 'rhy']) { await ev((d) => { __pk.startRun(d, ''); window.__bot = d === 'end' ? {c: g => Math.max(1.6, (g.drill.lo + g.drill.hi) / 2)} : d === 'spd' ? {c: g => g.drill.label === 'SPRINT!' ? 3.7 : 2} : null; }, d);
    await until('__pk.g.st==="run"');
    if (d === 'rhy') await ev(() => { const g = __pk.g; for (let i = 0; i < 3000 && g.st === 'run'; i++) { for (const b of g.drill.beats) if (b.q < 0 && Math.abs(b.t - g.rt) < 0.02) __pk.G.tap(g, b.side, b.t + 0.01); __pk.sim(1 / 60); } });
    ok(await until('__pk.st==="res"', 900), d + ' drill done, score ' + await ev(() => Math.round(__pk.sum.score * 100))); await ev(() => __pk.goHub()); }
  // free run that stops by standing still
  await ev(() => { __pk.startRun('free', ''); window.__bot = {c: g => g.dist > 1200 ? 0.0001 : 2.6}; }); await until('__pk.g.st==="run"');
  ok(await until('__pk.st==="res"', 900), 'free run ended when the runner stood still, km ' + await ev(() => __pk.sum.km.toFixed(2))); await ev(() => __pk.goHub());
  // reload keeps progress, erase clears it
  await ev(() => __pk.save()); await p.reload(); await p.waitForFunction(() => window.__pk); await Tk(5);
  ok(await ev(() => __pk.sv.tot.races >= 6 && __pk.sv.shoe === 5), 'progress kept after reload');
  await p.click('#bMe'); await p.click('[data-m="reset"]'); await p.click('[data-m="reset"]'); await Tk(5); ok(await ev(() => __pk.sv.coins === 30 && __pk.sv.shoe === 0), 'erase progress works');
};
