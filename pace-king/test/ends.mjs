// Finish a race fast and look at the result screen and a close-up of the runner.
export default async ({p, Tk, S, until}) => {
  await p.evaluate(() => { __pk.sv.tut = __pk.sv.tut2 = 1; for (const k of ['end', 'spd', 'rhy']) __pk.sv.stats[k].lvl = 4; __pk.startRun('race', 'park3k'); window.__bot = {c: 3.0}; });
  await Tk(70); await S('e0-crane'); await Tk(70); await S('e1-crane');
  await until('__pk.g.st==="run"'); await p.waitForTimeout(1000); await Tk(300); await S('e2-run');
  await p.evaluate(() => { __pk.g.dist = __pk.g.goal - 420; }); await Tk(120); await S('e3-kick');
  await until('__pk.g.st==="done"'); await Tk(100); await S('e4-done');
  await until('__pk.st==="res"'); await Tk(90); await p.waitForTimeout(700); await S('e5-res');
};
