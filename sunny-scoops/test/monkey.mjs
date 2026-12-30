// A wild player: random walking, random buttons, random taps on every sheet. Nothing may break and money may never go wrong.
export default async ({p, Tk, S, ok, mode}) => {
  const ev = (f, a) => p.evaluate(f, a), rich = process.env.RICH === '1';
  await Tk(5); await p.click('#bPlay'); await p.waitForTimeout(700); await ev(() => __ss.closeCard());
  if (rich) await ev(() => { const g = __ss, s = g.sv; s.money = 30000; s.wood = 500; s.tut = 5; s.cart.built = true; s.cart.prog = 1; s.cart.held = true; s.stock = {van: 12, cho: 12, str: 12}; s.cones = 24; s.rod = 1; g.setLook(); g.refreshCart(); });
  const spots = [[-30, -12.5], [0, -39], [-10, -34], [10, -34], [34, 9], [57, -31], [69, 71], [-6, 12], [-55, -30], [-38.5, -12.5], [20, 30]];
  let seed = 7; const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 520; i++) {
    const r = R();
    if (r < 0.08) await ev(() => { const g = __ss, t = g.place('tree'); if (t && !g.modal && !g.serving && !g.fishing) { g.pl.x = t.x + 1.2; g.pl.z = t.z + 1.2; g.step(3, 1 / 30); g.in.act = true; g.press(); g.step(120, 1 / 30); g.in.act = false; g.step(40, 1 / 30); } });
    else if (r < 0.14) await ev(() => { const g = __ss; if (g.modal || g.serving || g.fishing || !g.sv.cart.built) return; g.pl.x = -6 + Math.random() * 30; g.pl.z = 10 + Math.random() * 10; g.pl.ry = 0; g.grab(); g.cartPos.x = g.pl.x; g.cartPos.z = g.pl.z + 1.4; g.step(5, 1 / 30); g.bellCd = 0; g.ringBell(); for (let k = 0; k < 500 && !(g.act && g.act.k === 'serve'); k++) g.sim(1 / 30); g.press(); g.in.act = false; g.step(20, 1 / 30); });
    else if (r < 0.22) { const s = spots[Math.floor(R() * spots.length)]; await ev(([x, z]) => { const g = __ss; if (!g.modal && !g.serving && !g.fishing) { g.pl.x = x + Math.random() * 2 - 1; g.pl.z = z + Math.random() * 2 - 1; if (g.sv.cart.held) { g.cartPos.x = g.pl.x; g.cartPos.z = g.pl.z + 1.4; } } g.step(8, 1 / 30); }, s); }
    else if (r < 0.42) await ev(([a, b]) => { const g = __ss; g.in.x = a * 2 - 1; g.in.y = b * 2 - 1; g.step(30, 1 / 30); g.in.x = g.in.y = 0; }, [R(), R()]);
    else if (r < 0.6) await ev(() => { const g = __ss; if (document.querySelector('#acts.off')) return; g.in.act = true; g.press(); g.step(40, 1 / 30); g.in.act = false; g.step(4, 1 / 30); });
    else if (r < 0.66) await ev(() => { __ss.ringBell(); __ss.step(60, 1 / 30); });
    else if (r < 0.7) await ev(k => { const g = __ss, f = [g.openGoals, g.openBag, g.openPause, () => g.letGo(false)][k]; if (!document.querySelector('#card.on')) f(); g.step(6, 1 / 30); }, Math.floor(R() * 4));
    else if (r < 0.95) { const n = await ev(k => { const bs = [...document.querySelectorAll('.sheet.on [data-a], #card.on [data-a]')].filter(b => b.dataset.a !== 'newgame2' && b.dataset.a !== 'newgame'); if (!bs.length) return 0; const b = bs[Math.floor(k * bs.length)]; b.click(); __ss.step(5, 1 / 30); return bs.length; }, R()); if (!n) await Tk(10); }
    else await ev(() => { const g = __ss; g.sv.tod = Math.random(); if (document.querySelector('.sheet.on') && Math.random() < 0.7) document.querySelector('#sheetX').click(); g.step(20, 1 / 30); });
    if (i % 20 === 0) { const st = await ev(() => { const s = __ss.sv; return [s.money, s.wood, s.cones, Object.values(s.stock).join(','), s.served, s.shop.lvl, s.house.lvl, __ss.pl.x, __ss.pl.z, __ss.pl.y]; }); if (st.some((v, k) => typeof v === 'number' && (!Number.isFinite(v) || (k < 7 && v < -0.001)))) throw new Error('bad state ' + JSON.stringify(st)); if (String(st[3]).split(',').some(v => +v < 0)) throw new Error('negative stock ' + st[3]); }
  }
  const s = await ev(() => { const s = __ss.sv; return {money: s.money, wood: s.wood, served: s.served, shop: s.shop, house: s.house, day: s.day, flav: s.flav.length, up: s.cart.up, fish: s.st.fish}; }); console.log('  end state', JSON.stringify(s));
  ok(Number.isFinite(s.money) && s.money >= 0, 'money is fine after the wild run'); await S('m-end');
};
