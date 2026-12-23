// Runs whole races without graphics and prints what happened. Use it after changing the track or the physics.
//   node tools/sim-test.mjs
import { buildTrackData } from '../src/track/data.js';
import { Sim } from '../src/game/sim.js';

import { TRACKS } from '../src/track/tracks.js';
import { DIFF_ORDER } from '../src/game/sim.js';
const only = process.argv[2];
const input = { steer: 0, gas: false, brake: false, boost: false, drift: false, reset: false, dash: 0 };
let fail = 0;

for (const T of TRACKS) {
  if (only && T.id !== only) continue;
  const tdx = buildTrackData(T.id);
  console.log(`\n=== ${tdx.name}: ${tdx.L.toFixed(0)} m`);
  for (const difficulty of DIFF_ORDER) {
    const sim = new Sim(tdx);
    sim.reset({ mode: 'race', difficulty, laps: 2, autopilot: true });
    sim.running = true;
    const counts = {};
    let t = 0;
    while (t < 600 && !sim.racers.every((r) => r.finished)) {
      sim.step(1 / 60, input); t += 1 / 60;
      for (const e of sim.events) if (!e.r.isPlayer) counts[e.type] = (counts[e.type] || 0) + 1;
      sim.events.length = 0;
      for (const r of sim.racers) if (!isFinite(r.s + r.d + r.v + r.phi + r.vphi)) { console.log('NaN in racer', r.name); fail++; t = 999; }
    }
    const order = sim.standings(), you = sim.player;
    const ai = order.filter((r) => !r.isPlayer);
    const ok = order.every((r) => r.finished);
    console.log(`  ${difficulty.padEnd(10)} finished=${ok} autopilot you ${you.place}th ${you.finishTime.toFixed(1)}s  AI ${ai[0].finishTime.toFixed(1)}..${ai[ai.length - 1].finishTime.toFixed(1)}s  AI hits: crash ${counts.crash || 0} wall ${counts.wall || 0} zap ${counts.zap || 0} reset ${counts.reset || 0}`);
    if (!ok) fail++;
  }
}
const td = buildTrackData('highway');

// Time trial, and a player who never steers (should scrape the walls but never get stuck or break).
{
  const sim = new Sim(td);
  sim.reset({ mode: 'trial', difficulty: 'normal', laps: 1 });
  sim.running = true;
  const noSteer = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0 };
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
  const key = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0 };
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

// Jumps: with the gas on every speed clears the gap; rolling off the ramp slowly falls in and is put back on the far side.
for (const j of td.feat.jumps) for (const [name, v, gas] of [['slow, gas on', 20, true], ['full boost', 190, true], ['no gas', 30, false]]) {
  const sim = new Sim(td);
  sim.reset({ mode: 'trial', difficulty: 'normal', laps: 1 });
  sim.running = true;
  const p = sim.player, seen = [];
  p.lapDone = 0; p.cpNext = 9; p.s = p.dist = j.s0 - (gas ? 80 : 15); p.v = v;
  const key = { steer: 0, gas, brake: false, boost: v > 150, drift: false, reset: false, dash: 0 };
  for (let i = 0; i < 260; i++) { sim.step(1 / 60, key); for (const e of sim.events) seen.push(e.type); sim.events.length = 0; }
  const good = gas ? seen.includes('land') && !seen.includes('fall') : seen.includes('fall') && seen.includes('reset') && p.s > j.s1;
  console.log(`jump at ${j.s0.toFixed(0)} m, ${name}: ${good ? 'ok' : 'WRONG'} (${seen.filter((x) => /jump|land|fall|reset/.test(x)).join(', ')})`);
  if (!good) fail++;
}

// Barrel roll: one press hops the ship about 7 metres sideways, and a second press straight after is ignored.
{
  const sim = new Sim(td);
  sim.reset({ mode: 'trial', difficulty: 'normal', laps: 1 });
  sim.running = true;
  const key = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0 };
  const p = sim.player;
  for (let i = 0; i < 180; i++) sim.step(1 / 60, key);
  const d0 = p.d;
  key.dash = 1; sim.step(1 / 60, key); key.dash = 0;
  for (let i = 0; i < 12; i++) sim.step(1 / 60, key);
  key.dash = 1; sim.step(1 / 60, key); key.dash = 0; // too soon: must not start a second roll
  for (let i = 0; i < 30; i++) sim.step(1 / 60, key);
  const moved = p.d - d0, rolls = sim.events.filter((e) => e.type === 'dash').length;
  console.log(`\nbarrel roll: moved ${moved.toFixed(1)} m to the right, ${rolls} roll(s) started`);
  if (moved < 5 || moved > 9 || rolls !== 1) fail++;
}
// Drift boost: hold a slide through the tight S section, let go, and get a kick.
{
  const sim = new Sim(td);
  sim.reset({ mode: 'trial', difficulty: 'normal', laps: 1 });
  sim.running = true;
  const key = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0 };
  const p = sim.player;
  p.dist = p.s = 0.395 * td.L; p.d = 0; p.v = 120; p.lapDone = 0;
  let boosts = 0, t = 0, maxSlip = 0;
  while (t < 6) {
    const k = td.kappaAt(p.s + 15);
    key.steer = Math.abs(k) > 1 / 400 ? Math.sign(k) : 0;
    key.drift = Math.abs(k) > 1 / 260;
    sim.step(1 / 60, key); t += 1 / 60;
    maxSlip = Math.max(maxSlip, Math.abs(p.slip));
    for (const e of sim.events) if (e.type === 'driftboost') boosts++;
    sim.events.length = 0;
  }
  console.log(`drift: biggest slide angle ${(maxSlip * 57.3).toFixed(0)} degrees, ${boosts} drift boost(s)`);
  if (boosts < 1) fail++;
}

console.log(fail ? `\nFAILED (${fail})` : '\nOK');
process.exit(fail ? 1 : 0);
