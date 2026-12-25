// How hard each level is. A good player (reacts 8 times a second, uses boost, throws asteroids) races 3 laps on every track,
// with the ship made for that track, with 0, half and all upgrades. Prints the finishing places and the gap to the best rival.
// Run: node tools/level-test.mjs
import { Sim, SHIPS } from '../src/game/sim.js';
import { buildTrackData } from '../src/track/data.js';
import { TRACKS } from '../src/track/tracks.js';
const tds = TRACKS.map((T) => buildTrackData(T)), avg = {}; let bad = 0;
export function race(td, level, up, seed) {
  const sim = new Sim(td); sim.reset({ mode: 'race', difficulty: level, laps: 3, ship: SHIPS.findIndex((s) => s.home === td.id), up, seed }); sim.running = true;
  const p = sim.player, i = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0, throw: false }; let t = 0, think = 0;
  while (t < 400 && !p.finished) {
    i.throw = false;
    if ((think -= 1 / 60) <= 0) {
      think = 0.125; const hw = td.hwAt(p.s + p.v * 0.6) - 3; let aim = td.lineAt(p.s + p.v * 0.6) * 0.5;
      for (const rk of [...td.feat.rocks, ...td.feat.movers.map((m) => ({ s: m.s, d: td.moverD(m, sim.time + td.delta(m.s, p.s) / Math.max(p.v, 30)), r: m.r }))]) { const a = td.delta(rk.s, p.s), m = rk.r + 3.4; if (a > 0 && a < 170 && Math.abs(aim - rk.d) < m) aim = rk.d + (aim >= rk.d ? m : -m); }
      for (const b of td.feat.barriers) { const a = td.delta(b.s, p.s); if (a > 0 && a < 190) aim = b.side < 0 ? Math.max(aim, 7) : Math.min(aim, -7); }
      const err = Math.max(-hw, Math.min(hw, aim)) - (p.d + p.v * Math.sin(p.vphi) * 0.35); i.steer = err > 1.6 ? 1 : err < -1.6 ? -1 : 0;
      let k = 0; for (const a of [40, 90, 150]) k = Math.max(k, Math.abs(td.kappaAt(p.s + a)));
      i.boost = k < 1 / 500 && p.energy > 30; i.throw = p.ammo > 0 && sim.racers.some((r) => { const a = td.delta(r.s, p.s); return r !== p && a > 15 && a < 120 && Math.abs(r.d - p.d) < 6; });
    }
    sim.step(1 / 60, i); sim.events.length = 0; t += 1 / 60;
  }
  return { place: p.place, gap: Math.min(...sim.racers.filter((r) => !r.isPlayer).map((r) => sim.estimate(r))) - p.finishTime };
}
for (const level of ['easy', 'normal', 'hard', 'extreme', 'impossible']) for (const [name, up] of [['no upgrades', []], ['half', [2, 1, 2, 1, 1]], ['all upgrades', [3, 3, 3, 3, 3]]]) {
  const o = tds.map((td) => race(td, level, up, 7)), m = o.reduce((a, x) => a + x.place, 0) / o.length, g = o.reduce((a, x) => a + x.gap, 0) / o.length; (avg[name] ||= []).push(g);
  console.log(level.padEnd(11) + name.padEnd(13) + 'places ' + o.map((x) => String(x.place).padStart(2)).join(' ') + '  average ' + m.toFixed(1) + '  ahead of the best rival ' + g.toFixed(1) + ' s');
}
for (const k in avg) for (let n = 1; n < 5; n++) if (avg[k][n] >= avg[k][n - 1]) bad++;
console.log(bad ? 'FAILED: a level is easier than the one before it' : 'OK: every level is harder than the one before it'); process.exit(bad ? 1 : 0);
