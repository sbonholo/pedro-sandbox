export default async ({p, Tk, S, until}) => {
  await Tk(30); await S('1-hub');
  await p.evaluate(() => { __pk.sv.tut = __pk.sv.tut2 = 1; });
  await p.click('[data-a="race"]'); await Tk(5); await S('2-pre');
  await p.click('[data-p="go"]'); await Tk(40); await S('3-count');
  await p.evaluate(() => { window.__bot = {c: 2.9}; });
  await until('__pk.g.st==="run"'); await Tk(150); await S('4-run');
  await Tk(400); await S('5-run2');
};
