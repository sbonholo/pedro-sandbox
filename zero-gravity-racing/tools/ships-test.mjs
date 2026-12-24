// Is every ship worth picking? A simulated phone player (gas on, arrows and boost, never brakes) drives each ship on each
// track, once as a careful driver who sees everything early and once as a beginner who reacts late and hits more things.
//   node tools/ships-test.mjs
import { Sim, SHIPS, TUNE } from '../src/game/sim.js';
import { buildTrackData } from '../src/track/data.js';
import { TRACKS } from '../src/track/tracks.js';
const NAMES = ['Falcon', 'Manta', 'Dart', 'UFO'];
function lap(td, ship, sloppy, phase) {
  const sim = new Sim(td); sim.reset({ mode: 'trial', difficulty: 'normal', laps: 2, ship }); sim.running = true;
  const p = sim.player, i = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0 }, c = {};
  let t = 0, think = phase * 0.02, see = sloppy ? 75 : 170;
  while (t < 400 && !p.finished) {
    if ((think -= 1 / 60) <= 0) {
      think = sloppy ? 0.22 : 0.125;
      const hw = td.hwAt(p.s + p.v * 0.6) - 3; let aim = td.lineAt(p.s + p.v * 0.6) * 0.5;
      for (const rk of [...td.feat.rocks, ...td.feat.movers.map((m) => ({ s: m.s, d: td.moverD(m, sim.time + td.delta(m.s, p.s) / Math.max(p.v, 30)), r: m.r }))]) { const a = td.delta(rk.s, p.s), m = rk.r + 3.4; if (a > 0 && a < see && Math.abs(aim - rk.d) < m) { aim = rk.d + (rk.d > 0 ? -m : m); break; } }
      for (const b of td.feat.barriers) { const a = td.delta(b.s, p.s); if (a > 0 && a < see * 1.1) aim = b.side < 0 ? Math.max(aim, 7) : Math.min(aim, -7); }
      const err = Math.max(-hw, Math.min(hw, aim)) - (p.d + p.v * Math.sin(p.vphi) * 0.35);
      i.steer = err > 1.6 ? 1 : err < -1.6 ? -1 : 0;
      let k = 0; for (const a of [40, 90, 150]) k = Math.max(k, Math.abs(td.kappaAt(p.s + a)));
      i.boost = k < 1 / 400 && p.energy > 25;
    }
    sim.step(1 / 60, i); t += 1 / 60;
    for (const e of sim.events) if (e.r === p) c[e.type] = (c[e.type] || 0) + 1;
    sim.events.length = 0;
  }
  return { t: p.finished ? p.finishTime : 999, hits: (c.crash || 0) + (c.zap || 0) + (c.wall || 0), falls: c.fall || 0 };
}
let fail = 0;
for (const sloppy of [false, true]) {
  const best = SHIPS.map(() => 0), sum = SHIPS.map(() => 0);
  console.log(sloppy ? '\nbeginner' : 'careful driver');
  for (const T of TRACKS) {
    const td = buildTrackData(T), r = SHIPS.map((_, s) => { const runs = [0, 1, 2, 3, 4].map((k) => lap(td, s, sloppy, k)); return { t: runs.reduce((a, q) => a + q.t, 0) / 5, hits: runs.reduce((a, q) => a + q.hits, 0) / 5, falls: runs.reduce((a, q) => a + q.falls, 0) }; });
    const lo = Math.min(...r.map((q) => q.t)); best[r.findIndex((q) => q.t === lo)]++;
    r.forEach((q, s) => { sum[s] += q.t / r[0].t; if (q.t > 900 || q.falls) fail++; });
    console.log('  ' + T.name.padEnd(20) + r.map((q, s) => `${NAMES[s]} ${q.t.toFixed(1)} s (${q.hits.toFixed(1)} hits)${q.t === lo ? ' *' : ''}`).join('   '));
  }
  console.log('  wins ' + NAMES.map((n, s) => `${n} ${best[s]}`).join(', ') + ' | time against the Falcon ' + sum.map((x) => ((x / TRACKS.length - 1) * 100).toFixed(1) + '%').join(', '));
  if (Math.max(...best) === TRACKS.length) { fail++; console.log('  one ship wins everywhere'); }
}
// Straight-line and turning numbers, for the bars on the Ship screen.
console.log(fail ? `FAILED (${fail})` : 'OK');
