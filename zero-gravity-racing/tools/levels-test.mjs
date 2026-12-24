// Builds the first levels and races each one without graphics.
//   node tools/levels-test.mjs [how many]
import { levelDef, levelAI } from '../src/track/levels.js';
import { buildTrackData } from '../src/track/data.js';
import { Sim } from '../src/game/sim.js';

const count = +process.argv[2] || 40;
const input = { steer: 0, gas: false, brake: false, boost: false, drift: false, reset: false, dash: 0 };
let fail = 0;
for (let n = 1; n <= count; n++) {
  const def = levelDef(n);
  const td = buildTrackData(def);
  let minR = 1e9, slope = 0, close = 1e9;
  for (let i = 0; i < td.n; i++) { minR = Math.min(minR, 1 / Math.abs(td.kappa[i])); slope = Math.max(slope, Math.abs(td.slope[i])); }
  // Two parts of the road may pass each other, but never touch.
  for (let i = 0; i < td.n; i += 3) for (let j = i + 60; j < td.n; j += 3) if (td.n - j + i >= 60 && !td.feat.loops.some((l) => { const a = i * td.ds, b = j * td.ds; return a > l.s0 - 130 && b < l.s1 + 130; })) close = Math.min(close, td.pos[i].distanceTo(td.pos[j]));
  const sim = new Sim(td);
  sim.reset({ mode: 'race', ai: levelAI(n), laps: 2, autopilot: true }); sim.running = true;
  const c = {};
  let t = 0;
  while (t < 400 && !sim.racers.every((r) => r.finished)) { sim.step(1 / 60, input); t += 1 / 60; for (const e of sim.events) c[e.type] = (c[e.type] || 0) + 1; sim.events.length = 0; }
  const ok = sim.racers.every((r) => r.finished), order = sim.standings(), you = sim.player;
  // A simple keyboard player: left, right, brake, nothing else.
  const h = new Sim(td); h.reset({ mode: 'trial', difficulty: 'normal', laps: 2 }); h.running = true;
  const key = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0 }, p = h.player;
  let ht = 0, think = 0, falls = 0;
  while (ht < 300 && !p.finished) {
    if ((think -= 1 / 60) <= 0) {
      think = 0.125;
      const err = td.lineAt(p.s + p.v * 0.6) * 0.5 - (p.d + p.v * Math.sin(p.vphi) * 0.45);
      key.steer = err > 2 ? 1 : err < -2 ? -1 : 0;
      let k = 0; for (const a of [40, 80, 130]) k = Math.max(k, Math.abs(td.kappaAt(p.s + a)));
      key.brake = p.v > Math.sqrt(95 / Math.max(k, 1e-4)) + 10;
      key.boost = k < 1 / 600 && p.energy > 30;
    }
    h.step(1 / 60, key); ht += 1 / 60;
    for (const e of h.events) if (e.type === 'fall') falls++;
    h.events.length = 0;
  }
  const bad = !ok || !p.finished || (c.fall || 0) > 6 || falls > 0 || minR < 60 || close < 40;
  if (bad) fail++;
  console.log(`${String(n).padStart(3)} ${def.name.padEnd(18)} ${td.L.toFixed(0)} m  R ${minR.toFixed(0)}  steep ${slope.toFixed(2)}  gap to self ${close.toFixed(0)}  drops ${td.feat.drops.length} jumps ${td.feat.jumps.length} twists ${td.feat.twists.length} loops ${td.feat.loops.length} tunnels ${td.feat.tunnels.length} stars ${td.feat.stars.length} rocks ${td.feat.rocks.length}/${td.feat.movers.length}/${td.feat.barriers.length}  first ${order[0].finishTime.toFixed(1)}  last ${order[9].finishTime.toFixed(1)}  autopilot ${you.place}. ${you.finishTime.toFixed(1)}  keyboard ${ht.toFixed(1)}  wall ${c.wall || 0} crash ${c.crash || 0} fall ${c.fall || 0} reset ${c.reset || 0}${bad ? '  <-- BAD' : ''}`);
}
console.log(fail ? `FAILED (${fail})` : 'OK');
process.exit(fail ? 1 : 0);
