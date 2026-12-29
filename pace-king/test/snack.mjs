// Snack button and the keyboard controls during a race.
export default async ({p, Tk, S, until}) => {
  const ok = (c, m) => { console.log(c ? '  ok' : '  FAILED', m); if (!c) process.exitCode = 1; };
  await p.evaluate(() => { __pk.sv.tut = __pk.sv.tut2 = 1; __pk.sv.snacks = {banana: 2, gel: 2}; for (const k of ['end', 'spd', 'rhy']) __pk.sv.stats[k].lvl = 3; __pk.startRun('race', 'city5k', 'toast', ['banana', 'gel', 'banana']); window.__bot = {c: 3.0, skill: 0, snack: false}; });
  await until('__pk.g.st==="run"'); await Tk(120); await p.dispatchEvent('[data-s="1"]', 'pointerdown'); await Tk(20); await S('s1-eaten');
  ok(await p.evaluate(() => __pk.g.snacks[1].used), 'snack button eats the snack');
  await p.evaluate(() => { window.__bot = null; }); const t0 = await p.evaluate(() => __pk.g.taps);
  await p.keyboard.press('ArrowLeft'); await Tk(12); await p.keyboard.press('ArrowRight'); ok(await p.evaluate((t0) => __pk.g.taps === t0 + 2, t0), 'arrow keys are steps');
  await p.keyboard.press('d'); ok(await p.evaluate(() => __pk.g.lane === 1), 'D moves right'); await p.keyboard.press('a'); await p.keyboard.press('a'); ok(await p.evaluate(() => __pk.g.lane === -1), 'A moves left');
  await p.keyboard.press('w'); ok(await p.evaluate(() => __pk.g.jt >= 0), 'W jumps'); await Tk(50);
  await p.evaluate(() => { __pk.g.turbo = 1; }); await p.keyboard.press('Shift'); ok(await p.evaluate(() => __pk.g.turboT > 0), 'Shift fires TURBO'); await Tk(20); await S('s2-keys');
  await p.keyboard.press('Escape'); await Tk(3); ok(await p.evaluate(() => !document.getElementById('pause').hidden), 'Escape pauses'); await S('s3-pause-goals');
};
