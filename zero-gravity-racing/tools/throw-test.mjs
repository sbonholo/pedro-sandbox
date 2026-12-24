// Throwing asteroids, and upgrades. Run: node tools/throw-test.mjs
import { Sim, THROW, kitOf, PARTS, MAX_UP } from '../src/game/sim.js';
import { buildTrackData } from '../src/track/data.js';
import { TRACKS } from '../src/track/tracks.js';
let bad = 0; const ok = (c, t) => { console.log((c ? '  ok  ' : '  BAD ') + t); if (!c) bad++; };
const inp = (o) => ({ steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0, throw: false, ...o });
const make = (T, o) => { const sim = new Sim(buildTrackData(T)); sim.reset({ mode: 'race', difficulty: 'normal', laps: 3, autopilot: false, ...o }); sim.running = true; return sim; };
for (const T of TRACKS) {
  let thrown = 0, hits = 0, slow = 0;
  for (let k = 0; k < 12; k++) {
    const sim = make(T), p = sim.player; for (let i = 0; i < 60 * (5 + k * 3); i++) { p.auto = true; sim.step(1 / 60, inp()); } p.auto = false; sim.events.length = 0;
    const t = sim.targetFor(p); if (!t) continue;
    const v0 = t.v; sim.step(1 / 60, inp({ throw: true })); p.auto = true; thrown++;
    let hit = false; for (let i = 0; i < 180 && !hit; i++) { sim.step(1 / 60, inp()); hit = sim.events.some((e) => e.type === 'smash' && e.r !== p); }
    if (hit) { hits++; const r = sim.events.find((e) => e.type === 'smash').r; if (r.v < 0.7 * v0) slow++; }
  }
  ok(thrown > 0 && hits / thrown >= 0.6, `${T.name}: ${hits} of ${thrown} asteroids hit, ${slow} slowed the ship a lot`);
}
{ const sim = make(TRACKS[0]), p = sim.player; for (let i = 0; i < 5; i++) { sim.step(1 / 60, inp({ throw: true })); }
  ok(p.ammo === 0 && sim.events.some((e) => e.type === 'noammo'), 'starts with ' + THROW.start + ', then empty');
  for (let i = 0; i < 60 * (THROW.refill * 4); i++) sim.step(1 / 60, inp()); ok(p.ammo === THROW.max && !sim.shots.length, 'fills up to ' + THROW.max + ', and old asteroids are gone'); }
{ const sim = make(TRACKS[0], { mode: 'trial' }); sim.step(1 / 60, inp({ throw: true })); ok(!sim.shots.length, 'none in a time trial'); }
{ // A friend's asteroid: hits a ship that does nothing, misses one that rolls at the right moment.
  const run = (roll) => { const sim = make(TRACKS[1], { mode: 'online' }), p = sim.player; for (let i = 0; i < 240; i++) { p.auto = true; sim.step(1 / 60, inp()); } p.auto = false;
    const o = { peer: 'x', present: true, s: sim.td.wrap(p.s - 80), dist: p.dist - 80, d: p.d, h: 0 }; sim.others = [o]; sim.addShot(o, o.dist, o.d, p.v + THROW.speed, p); sim.events.length = 0; let hit = false;
    for (let i = 0; i < 150; i++) { const q = sim.shots[0], gap = q ? sim.td.delta(p.s, q.s) : 99; sim.step(1 / 60, inp({ dash: roll && gap < 26 && gap > 0 ? (p.d > 0 ? -1 : 1) : 0 })); hit = hit || sim.events.some((e) => e.type === 'smash' && e.r === p); } return hit; };
  ok(run(false) && !run(true), 'a friend\'s asteroid hits, and a barrel roll dodges it'); }
{ const a = kitOf(), b = kitOf(PARTS.map(() => MAX_UP)); ok(Object.values(a).every((v) => v === 1), 'without upgrades every number is 1');
  ok(Object.keys(a).every((n) => (n === 'drain' || n === 'hit' ? b[n] < 1 : b[n] > 1)), 'every upgrade makes the ship better'); }
console.log(bad ? `FAILED (${bad})` : 'OK'); process.exit(bad ? 1 : 0);
