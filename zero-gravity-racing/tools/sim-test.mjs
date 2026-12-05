// Runs whole races without graphics and prints what happened. Use it after changing the track or the physics.
//   node tools/sim-test.mjs
import { buildTrackData } from '../src/track/data.js';
import { Sim } from '../src/game/sim.js';

const td = buildTrackData();
console.log(`${td.name}: ${td.L.toFixed(0)} m, ${td.n} samples`);
const input = { steer: 0, gas: false, brake: false, boost: false, drift: false, reset: false };
let fail = 0;

for (const difficulty of ['easy', 'normal', 'hard']) {
  const sim = new Sim(td);
  sim.reset({ mode: 'race', difficulty, laps: 3, autopilot: true });
  sim.running = true;
  const counts = {};
  let t = 0, vTop = 0;
  while (t < 400 && !sim.racers.every((r) => r.finished)) {
    sim.step(1 / 60, input); t += 1 / 60;
    for (const e of sim.events) { const k = e.type + (e.r.isPlayer ? ':you' : ''); counts[k] = (counts[k] || 0) + 1; }
    sim.events.length = 0;
    vTop = Math.max(vTop, sim.player.v);
    for (const r of sim.racers) if (!isFinite(r.s + r.d + r.v + r.phi + r.vphi)) { console.log('NaN in racer', r.name); fail++; t = 999; }
  }
  const order = sim.standings();
  console.log(`\n${difficulty}: all finished = ${order.every((r) => r.finished)} after ${t.toFixed(0)} s, autopilot top speed ${(vTop * 3.6).toFixed(0)} km/h`);
  for (const r of order) console.log(`  ${String(r.place).padStart(2)}. ${r.name.padEnd(7)} ${r.finished ? r.finishTime.toFixed(2).padStart(7) : '   DNF '}  best lap ${isFinite(r.bestLap) ? r.bestLap.toFixed(2) : '-'}  vmax ${(r.vmax0 * 3.6).toFixed(0)} skill ${r.skill.toFixed(2)}`);
  console.log('  events', JSON.stringify(counts));
  if (!order.every((r) => r.finished)) fail++;
}

// Time trial, and a player who never steers (should scrape the walls but never get stuck or break).
{
  const sim = new Sim(td);
  sim.reset({ mode: 'trial', difficulty: 'normal', laps: 1 });
  sim.running = true;
  const noSteer = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false };
  let t = 0;
  while (t < 300 && !sim.player.finished) { sim.step(1 / 30, noSteer); t += 1 / 30; }
  console.log(`\nno steering, 1 lap: finished = ${sim.player.finished} in ${t.toFixed(1)} s`);
  if (!sim.player.finished) fail++;
}
// A beginner on a keyboard: left / right / nothing only, decides 8 times a second, never brakes or boosts.
for (const style of ['beginner', 'careful']) {
  const sim = new Sim(td);
  sim.reset({ mode: 'trial', difficulty: 'normal', laps: 2 });
  sim.running = true;
  const key = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false };
  const p = sim.player, counts = {};
  let t = 0, think = 0;
  while (t < 300 && !p.finished) {
    think -= 1 / 60;
    if (think <= 0) {
      think = 0.125;
      const ahead = p.d + p.v * Math.sin(p.vphi) * 0.45;      // where the ship will be in half a second
      const aim = td.lineAt(p.s + p.v * 0.6) * 0.5;
      const err = aim - ahead;
      key.steer = err > 2 ? 1 : err < -2 ? -1 : 0;
      if (style === 'careful') {
        const k = Math.abs(td.kappaAt(p.s + 80));
        key.brake = p.v > Math.sqrt(90 / Math.max(k, 1e-4)) + 8;
        key.drift = Math.abs(td.kappaAt(p.s + 20)) > 1 / 150 && p.v > 80;
        key.boost = k < 1 / 600 && p.energy > 30;
      }
    }
    sim.step(1 / 60, key); t += 1 / 60;
    for (const e of sim.events) counts[e.type] = (counts[e.type] || 0) + 1;
    sim.events.length = 0;
  }
  console.log(`\n${style} keyboard player, 2 laps: finished = ${p.finished}, laps ${p.lapTimes.map((x) => x.toFixed(1)).join(' / ')}`, JSON.stringify(counts));
  if (!p.finished) fail++;
}

console.log(fail ? `\nFAILED (${fail})` : '\nOK');
process.exit(fail ? 1 : 0);
