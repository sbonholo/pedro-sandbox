// How the ship feels to a person, in numbers.
//   node tools/feel-test.mjs [laps] [folder that holds src/, to compare with an older copy]
// 1. A tap and a hold on a straight. 2. Holding the arrow in bends of several sizes at top speed.
// 3. A phone player on each track and strength: automatic gas, arrows and boost only, never brakes.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const dir = pathToFileURL(resolve(process.argv[3] || '.') + '/').href;
const { Sim, TUNE } = await import(dir + 'src/game/sim.js');
const { buildTrackData } = await import(dir + 'src/track/data.js');
const { TRACKS } = await import(dir + 'src/track/tracks.js');
const key = () => ({ steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0 });

// A made-up endless road with one bend size, everything else empty.
const road = (k, hw = 15) => ({ L: 1e6, name: 'x', lift: [], feat: { jumps: [], pads: [], recharge: [], rocks: [], movers: [], barriers: [], checkpoints: [], drops: [] },
  wrap: (s) => s, delta: (a, b) => a - b, kappaAt: () => k, bendAt: () => k, hwAt: () => hw, slopeAt: () => 0, islandAt: () => 0, liftAt: () => 0, lineAt: () => 0, gapAt: () => null, moverD: () => 0, grid: () => ({ dist: 0, d: 0 }) });
const run = (td, v, secs, press) => {
  const sim = new Sim(td); sim.reset({ mode: 'trial', difficulty: 'normal', laps: 9 }); sim.running = true;
  const p = sim.player, i = key(), out = []; p.v = v;
  for (let t = 0; t < secs; t += 1 / 60) { press(i, t, p); sim.step(1 / 60, i); out.push([t, p.d, p.v]); }
  return out;
};
// The road itself: no hard corners (more than 1.2 degrees of sudden bend in 3 metres), and hands off no wall is hit hard.
let bad = 0;
for (const T of TRACKS) for (const up of [[], [3, 3, 3, 3, 3]]) { // a new ship, and one with every upgrade
  const td = buildTrackData(T); let worst = 0, where = 0;
  for (let i = 0; i < td.n; i++) { const t = (j) => td.T[(i + j + td.n) % td.n], q = t(1).clone().sub(t(0)).sub(t(0).clone().sub(t(-1))).length() * 57.3; if (q > worst) { worst = q; where = i * td.ds; } }
  const sim = new Sim(td); sim.reset({ mode: 'trial', difficulty: 'normal', laps: 1, up }); sim.running = true;
  let hits = 0; for (let t = 0; t < 200 && !sim.player.finished; t += 1 / 60) { sim.step(1 / 60, key()); hits += sim.events.filter((e) => e.type === 'wall').length; sim.events.length = 0; }
  if (worst > 1.2 || hits) bad++;
  console.log(`${T.name}${up.length ? ' (all upgrades)' : ''}: sharpest corner ${worst.toFixed(2)} degrees at ${where | 0} m, walls hit without touching the arrows ${hits}`);
}
console.log(bad ? 'FAILED: the road throws the ship around' : 'OK: smooth road');
const hold = run(road(0, 500), 135, 2, (i) => { i.steer = 1; }), tap = run(road(0, 500), 135, 1.5, (i, t) => { i.steer = t < 0.12 ? 1 : 0; });
const when = (o, d) => (o.find((q) => q[1] >= d) || [NaN])[0].toFixed(2);
const stop = run(road(0, 500), 135, 2, (i, t) => { i.steer = t < 0.6 ? 1 : 0; }), at = (o, t) => o[Math.min(o.length - 1, Math.round(t * 60))][1];
console.log(`hold: 1 m after ${when(hold, 1)} s, 5 m after ${when(hold, 5)} s, 10 m after ${when(hold, 10)} s | tap 0.12 s moves ${at(tap, 1.4).toFixed(1)} m | after letting go the ship still slides ${(at(stop, 1.9) - at(stop, 0.6)).toFixed(1)} m`);
for (const R of [70, 85, 100, 130, 180]) {
  const o = run(road(1 / R, 500), 138, 3, (i) => { i.steer = 1; });
  console.log(`bend R ${R}: holding the arrow, pushed out ${Math.max(0, -Math.min(...o.map((q) => q[1]))).toFixed(1)} m, speed after 3 s ${(o[o.length - 1][2] * 3.6).toFixed(0)} km/h`);
}
for (const T of TRACKS) for (const n of ['easy', 'normal', 'hard', 'extreme', 'impossible']) {
  const td = buildTrackData(T), sim = new Sim(td); sim.reset({ mode: 'race', difficulty: n, laps: +process.argv[2] || 2 }); sim.running = true;
  const p = sim.player, i = key(), c = {}; let t = 0, think = 0, wall = 0;
  while (t < 300 && !p.finished) {
    if ((think -= 1 / 60) <= 0) {
      think = 0.125;
      const hw = td.hwAt(p.s + p.v * 0.6) - 3; let aim = td.lineAt(p.s + p.v * 0.6) * 0.5;
      for (const rk of [...td.feat.rocks, ...td.feat.movers.map((m) => ({ s: m.s, d: td.moverD(m, sim.time + td.delta(m.s, p.s) / Math.max(p.v, 30)), r: m.r }))]) { const a = td.delta(rk.s, p.s), m = rk.r + 3.4; if (a > 0 && a < 170 && Math.abs(aim - rk.d) < m) { aim = rk.d + (rk.d > 0 ? -m : m); break; } }
      for (const b of td.feat.barriers) { const a = td.delta(b.s, p.s); if (a > 0 && a < 190) aim = b.side < 0 ? Math.max(aim, 7) : Math.min(aim, -7); }
      const err = Math.max(-hw, Math.min(hw, aim)) - (p.d + p.v * Math.sin(p.vphi) * 0.35);
      i.steer = err > 1.6 ? 1 : err < -1.6 ? -1 : 0;
      let k = 0; for (const a of [40, 90, 150]) k = Math.max(k, Math.abs(td.kappaAt(p.s + a)));
      i.boost = k < 1 / 500 && p.energy > 30;
    }
    sim.step(1 / 60, i); t += 1 / 60; if (p.wallT > 0) wall += 1 / 60;
    for (const e of sim.events) if (e.r === p) c[e.type] = (c[e.type] || 0) + 1;
    sim.events.length = 0;
  }
  const ai = sim.racers.filter((r) => !r.isPlayer).map((r) => sim.estimate(r)).sort((a, b) => a - b);
  console.log(`${T.name}, ${n}: place ${p.place}, ${t.toFixed(1)} s (best other ${ai[0].toFixed(1)}, last ${ai[8].toFixed(1)}), on the wall ${wall.toFixed(1)} s, hits ${c.crash || 0} zaps ${c.zap || 0} falls ${c.fall || 0}`);
}
