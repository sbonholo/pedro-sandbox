// Physics tests in Node: launch, braking, a held drift, and robot laps on every track.
// Run: node tools/sim-test.mjs   (exit code 1 if anything fails)
import { Car, DT } from '../src/sim/car.js';
import { Bot } from '../src/sim/bot.js';
import { Track } from '../src/sim/track.js';
import { TRACKS } from '../src/sim/tracks.js';
import { DriftScore } from '../src/sim/score.js';

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const deg = (r) => (r * 180 / Math.PI).toFixed(1);

// 1. launch and top speed on open ground
{
  const c = new Car();
  let t = 0, t100 = 0;
  while (t < 40) { c.step({ throttle: 1 }, null); t += DT; if (!t100 && c.kmh >= 100) t100 = t; }
  check(t100 > 3.5 && t100 < 7.5, `0-100 km/h in ${t100.toFixed(2)} s, ${c.kmh.toFixed(0)} km/h after 40 s, gear ${c.gear}`);
  check(Math.abs(c.heading) < 0.05, `stays straight under full throttle (heading ${deg(c.heading)} deg)`);
}
// 2. braking 100-0
{
  const c = new Car(); c.reset(0, 0, 0, 0, 100 / 3.6);
  let dist = 0;
  for (let i = 0; i < 2000 && c.speed > 0.3; i++) { const z0 = c.z; c.step({ brake: 1 }, null); dist += c.z - z0; }
  check(dist > 30 && dist < 48, `100-0 km/h braking in ${dist.toFixed(1)} m`);
}
// 3. a held drift on open ground: kick, then hold the angle with throttle
for (const tune of [{}, { diff: 'open' }, { diff: 'welded' }, { grip: 0, hp: 500 }, { grip: 1, hp: 380 }]) {
  const c = new Car(tune); c.reset(0, 0, 0, 0, 70 / 3.6);
  let held = 0, maxB = 0, spun = false;
  for (let i = 0; i < 120 * 14; i++) {
    const t = i * DT;
    const b = Math.abs(c.beta);
    let inp;
    if (t < 0.6) inp = { throttle: 0.6, steer: -0.9 };
    else if (t < 0.9) inp = { throttle: 1, steer: -1, kick: true };
    else { const db = (b - (c._pb ?? b)) / DT; inp = { throttle: Math.max(0, Math.min(1, 0.6 + (0.55 - b) * 2.2 - db * 0.9)), steer: -0.2 }; }
    c._pb = b;
    c.step(inp, null);
    if (t > 2 && b > 0.26 && b < 1.3) held += DT;
    maxB = Math.max(maxB, b);
    if (c.spunOut) spun = true;
  }
  const need = tune.grip === 1 ? 4 : 9; // the grippiest setup is meant to be harder to hold
  check(held > need && !spun, `drift ${JSON.stringify(tune)}: held ${held.toFixed(1)} s of 12, max angle ${deg(maxB)} deg, speed now ${c.kmh.toFixed(0)} km/h${spun ? ', SPUN' : ''}`);
}
// 4. handbrake turn starts a slide; letting go of everything recovers grip
{
  const c = new Car(); c.reset(0, 0, 0, 0, 60 / 3.6);
  let maxB = 0;
  for (let i = 0; i < 120 * 1.2; i++) { c.step({ hand: 1, steer: -1 }, null); maxB = Math.max(maxB, Math.abs(c.beta)); }
  for (let i = 0; i < 120 * 3; i++) c.step({ throttle: 0.2 }, null);
  check(maxB > 0.35, `handbrake turn reaches ${deg(maxB)} deg`);
  check(Math.abs(c.beta) < 0.1 || c.speed < 3, `recovers grip after letting go (angle ${deg(c.beta)} deg)`);
}
// 5. robot laps on every track: grip and drift drivers
for (const def of TRACKS) {
  const tr = new Track(def);
  for (const drift of [false, true]) {
    const c = new Car(); const p = tr.at(4, 0);
    c.reset(p.x, p.z, p.heading, p.y, 0);
    const bot = new Bot(tr, { drift, pace: 0.9 });
    const score = new DriftScore(tr);
    let t = 0, lastS = 0, laps = 0, lapT = 0, hits = 0, driftT = 0, spins = 0, wasSpun = false, maxV = 0;
    const inp = {};
    while (t < 300 && laps < 1) {
      bot.control(c, inp);
      c.step(inp, tr);
      score.update(c, DT);
      t += DT;
      if (c.wall && c.wall.impact > 2) hits++;
      if (Math.abs(c.beta) > 0.26) driftT += DT;
      if (c.spunOut && !wasSpun) spins++;
      wasSpun = c.spunOut;
      maxV = Math.max(maxV, c.kmh);
      if (lastS > tr.length * 0.8 && c.s < tr.length * 0.2) { laps++; lapT = t; }
      lastS = c.s;
    }
    score.bank();
    const label = `${def.id} ${drift ? 'drift' : 'grip '}`;
    check(laps === 1, `${label}: lap ${lapT.toFixed(1)} s, top ${maxV.toFixed(0)} km/h, wall hits ${hits}, drifting ${(driftT / Math.max(lapT, 1) * 100).toFixed(0)}%, spins ${spins}, score ${Math.round(score.total)}`);
    if (!drift) check(hits <= 2, `${label}: grip robot keeps off the walls`);
  }
}
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
