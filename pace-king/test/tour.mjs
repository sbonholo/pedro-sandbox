// Walks through every screen and takes a picture of each.
export default async ({p, Tk, S, until, mode}) => {
  await Tk(40); await S('01-hub');
  await p.evaluate(() => { __pk.sv.tut = 0; __pk.sv.coins = 5000; __pk.sv.snacks = {banana: 2, gel: 1, dates: 1}; __pk.sv.meals = {oats: 1, pasta: 2}; });
  for (const t of ['train', 'shoes', 'food', 'medals']) { await p.click(`[data-tab="${t}"]`); await Tk(50); await S('02-' + t); }
  await p.click('[data-tab="shoes"]'); await Tk(5); await p.click('[data-a="buyshoe"][data-v="2"]'); await Tk(40); await S('03-shoes-bought');
  await p.click('#bMe'); await Tk(5); await p.click('[data-m="kit"][data-v="1"]'); await p.click('[data-m="style"][data-v="3"]'); await Tk(20); await S('04-me'); await p.click('[data-m="done"]');
  await p.click('[data-tab="race"]'); await Tk(5); await p.click('[data-a="race"]'); await Tk(5);
  await p.click('[data-p="snack"][data-v="banana"]'); await p.click('[data-p="snack"][data-v="gel"]'); await p.click('[data-p="meal"][data-v="oats"]'); await Tk(5); await S('05-pre');
  await p.click('[data-p="go"]'); await Tk(5); await S('06-tutorial'); await p.click('#bTut'); await Tk(100); await S('07-count');
  await p.evaluate(() => { window.__bot = {c: 3.0, jit: 0.05}; });
  await until('__pk.g.st==="run"'); await p.waitForTimeout(1000); await Tk(300); await S('08-run');
  await until('__pk.g.dist>1400'); await Tk(2); await S('09-mid');
  await p.evaluate(() => { __bot.c = 4.1; }); await Tk(200); await S('10-sprint'); await until('__pk.g.wall', 300); await Tk(30); await S('11-wall');
  await p.evaluate(() => { __bot.c = 3.0; }); await until('__pk.g.goal-__pk.g.dist<60', 2000); await Tk(2); await S('12-finish-line');
  await until('__pk.st==="res"', 400); await Tk(60); await p.waitForTimeout(900); await S('13-result');
  await p.click('[data-r="home"]'); await Tk(30); await S('14-hub-after');
  await p.click('[data-tab="train"]'); await Tk(5);
  for (const d of ['end', 'spd', 'rhy']) {
    await p.click(`[data-a="drill"][data-v="${d}"]`); await p.evaluate((d) => { window.__bot = d === 'end' ? {c: g => Math.max(1.6, (g.drill.lo + g.drill.hi) / 2)} : d === 'spd' ? {c: g => g.drill.label === 'SPRINT!' ? 3.7 : 2.0} : {c: 2.5}; }, d);
    await until('__pk.g.st==="run"'); await p.waitForTimeout(1000); await Tk(d === 'spd' ? 420 : 600); await S('15-drill-' + d);
    await until('__pk.st==="res"', 900); await Tk(30); await p.waitForTimeout(600); await S('16-drill-res-' + d); await p.click('[data-r="home"]'); await Tk(10); await p.click('[data-tab="train"]'); await Tk(3);
  }
  await p.click('[data-tab="race"]'); await Tk(3); await p.click('[data-a="free"]'); await Tk(3); await p.click('[data-p="go"]'); await p.evaluate(() => { window.__bot = {c: 2.6}; });
  await until('__pk.g.st==="run"'); await p.waitForTimeout(1000); await until('__pk.g.station && __pk.g.station - __pk.g.dist < 40', 3000); await Tk(4); await S('17-free-water');
  await p.click('#bPause'); await Tk(3); await S('18-pause'); await p.click('#bEnd'); await until('__pk.st==="res"', 300); await Tk(20); await p.waitForTimeout(500); await S('19-free-res');
};
