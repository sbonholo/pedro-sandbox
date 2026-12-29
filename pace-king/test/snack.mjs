// Snack and water buttons during a race.
export default async ({p, Tk, S, until}) => {
  await p.evaluate(() => { __pk.sv.tut = 1; __pk.sv.snacks = {banana: 2, gel: 2}; for (const k of ['end', 'spd', 'rhy']) __pk.sv.stats[k].lvl = 3; __pk.startRun('race', 'city5k', 'toast', ['banana', 'gel', 'banana']); window.__bot = {c: 3.0, water: false, snack: false}; });
  await until('__pk.g.st==="run"'); await p.waitForTimeout(1000); await until('__pk.g.stOpen', 2000); await Tk(3); await S('s1-water');
  await p.dispatchEvent('#bWater', 'pointerdown'); await Tk(3); await p.dispatchEvent('[data-s="1"]', 'pointerdown'); await Tk(20); await S('s2-eaten');
  console.log('  water taken', await p.evaluate(() => __pk.g.waters), 'snack used', await p.evaluate(() => __pk.g.snacks[1].used));
};
