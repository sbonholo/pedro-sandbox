// A race in the middle of the pack, to see the rivals, plus the start crane shot.
export default async ({p, Tk, S, until}) => {
  await p.evaluate(() => { __pk.sv.tut = __pk.sv.tut2 = 1; __pk.sv.medals = {park3k: {best: 1, time: 800, golds: 1, runs: 1}, city5k: {best: 3, time: 1500, golds: 0, runs: 1}, river10k: {best: 2, time: 1500, golds: 0, runs: 1}, coast21k: {best: 2, time: 1500, golds: 0, runs: 1}, capital42k: {best: 2, time: 1, golds: 0, runs: 1}}; for (const k of ['end', 'spd', 'rhy']) __pk.sv.stats[k].lvl = location.hash ? 14 : 3; __pk.sv.shoe = location.hash ? 3 : 1; __pk.W.setLook(__pk.sv.look, __pk.sv.shoe); __pk.startRun('race', location.hash ? location.hash.slice(1) : 'city5k'); });
  await Tk(60); await S('p1-crane'); await Tk(60); await S('p2-crane'); await Tk(50); await S('p3-crane');
  await p.evaluate(() => { window.__bot = {c: 2.95, jit: 0.05}; });
  await until('__pk.g.st==="run"'); await p.waitForTimeout(1000); await Tk(240); await S('p4-start');
  await Tk(900); await S('p5-pack'); await Tk(1500); await S('p6-pack'); await Tk(2400); await S('p7-pack');
};
