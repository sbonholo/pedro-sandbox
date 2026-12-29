// The new moves: real swipes and button presses, then pictures of every new thing on the road and the podium.
export default async ({p, Tk, S, until, mode}) => {
  const ev = (f, a) => p.evaluate(f, a), ok = (c, m) => { console.log(c ? '  ok' : '  FAILED', m); if (!c) process.exitCode = 1; };
  const swipe = (dx, dy) => ev(([dx, dy]) => { const h = document.getElementById('hud'), x = innerWidth / 2, y = innerHeight * 0.6, o = {bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true}; h.dispatchEvent(new PointerEvent('pointerdown', {...o, clientX: x, clientY: y})); h.dispatchEvent(new PointerEvent('pointermove', {...o, clientX: x + dx / 2, clientY: y + dy / 2})); h.dispatchEvent(new PointerEvent('pointermove', {...o, clientX: x + dx, clientY: y + dy})); window.dispatchEvent(new PointerEvent('pointerup', {...o, clientX: x + dx, clientY: y + dy})); }, [dx, dy]);
  await Tk(10); await ev(() => { __pk.sv.tut = __pk.sv.tut2 = 0; });
  await p.click('[data-a="race"]'); await Tk(3); await p.click('[data-p="go"]'); await Tk(3); await S('m00-howto'); await p.click('#bTut');
  await ev(() => { window.__bot = {c: 2.75, skill: 0}; }); await until('__pk.g.st==="run"'); await p.waitForTimeout(950); await Tk(60); await S('m01-start');
  // first hurdle of the lesson: hint, then a real swipe up
  ok(await until('document.getElementById("hint").className==="up" && !document.getElementById("hint").hidden', 400), 'jump hint shows before the first hurdle'); await p.waitForTimeout(250); await S('m02-hint-up');
  await until('__pk.g.items.some(i=>i.t==="h"&&!i.s&&(i.z-__pk.g.dist)/__pk.g.vs<2.2)', 300); await swipe(0, -90); ok(await ev(() => __pk.g.jt >= 0), 'swipe up starts a jump'); await Tk(14); await S('m03-jump');
  await Tk(40); ok(await ev(() => __pk.g.clears === 1 && __pk.g.hits === 0), 'the hurdle was cleared');
  ok(await until('["l","r"].includes(document.getElementById("hint").className) && !document.getElementById("hint").hidden', 400), 'dodge hint shows before the barriers'); await S('m04-hint-side');
  await swipe(90, 0); ok(await ev(() => __pk.g.lane === 1), 'swipe right moves one lane right'); await Tk(40); await S('m05-dodged'); await Tk(60);
  ok(await ev(() => __pk.g.hits === 0), 'no hit after dodging');
  await swipe(-90, 0); await Tk(5); await swipe(-90, 0); ok(await ev(() => __pk.g.lane === -1), 'two swipes left reach the left lane'); await swipe(-90, 0); ok(await ev(() => __pk.g.lane === -1), 'cannot leave the road');
  // turbo button
  await ev(() => { __pk.g.turbo = 1; }); await Tk(3); await S('m06-turbo-ready'); await p.dispatchEvent('#bTurbo', 'pointerdown'); ok(await ev(() => __pk.g.turboT > 0 && __pk.g.turbos === 1), 'TURBO button fires'); await Tk(50); await S('m07-turbo');
  await Tk(200);
  // a hit: run into a hurdle without jumping
  await ev(() => { window.__bot = {c: 2.75, skill: 0}; __pk.g.inv = 0; }); const h0 = await ev(() => __pk.g.hits);
  await until('__pk.g.items.some(i=>(i.t==="h"||i.t==="b")&&!i.s&&i.z>__pk.g.dist&&(i.z-__pk.g.dist)/__pk.g.vs<12)', 900); await ev(() => { const g = __pk.g, it = g.items.find(i => (i.t === 'h' || i.t === 'b') && !i.s && i.z > g.dist); g.lane = it.l; g.inv = 0; }); await Tk(30); await S('m08a-before-hit');
  await until(`__pk.g.hits>${h0}`, 200); await Tk(8); await S('m08-hit'); ok(await ev((h0) => __pk.g.hits > h0, h0), 'running into something costs coins and time');
  // sprint zone, with a skilled robot from here on
  await ev(() => { window.__bot = {c: g => g.szOn ? 3.6 : 2.8, skill: 1, snack: false}; });
  await until('__pk.g.sz && __pk.g.sz-__pk.g.dist<140', 2000); await Tk(2); await S('m09-zone-ahead'); await until('__pk.g.szOn', 600); await Tk(70); await S('m10-zone');
  ok(await until('__pk.g.zoneBest>0', 900), 'sprint zone scored ' + await ev(() => __pk.g.zoneBest + ', coins ' + __pk.g.zoneCoins));
  await until('__pk.g.station && __pk.g.station-__pk.g.dist<60', 2000); await Tk(4); await S('m11-water');
  await ev(() => { __pk.g.magT = 9; }); await Tk(60); await S('m12-magnet');
  await until('__pk.g.goal-__pk.g.dist<70', 3000); await Tk(2); await S('m13-finish-line');
  await until('__pk.g.st==="done"', 300); await Tk(60); await S('m14-done'); await Tk(90); await S('m15-podium');
  ok(await until('__pk.st==="res"', 300), 'results shown, place ' + await ev(() => __pk.sum.pos + ', road coins ' + __pk.sum.run.road + ', goals done ' + __pk.sum.run.goals.length)); await Tk(40); await p.waitForTimeout(700); await S('m16-results');
  await p.click('[data-r="home"]'); await Tk(30); await S('m17-hub-goals');
};
