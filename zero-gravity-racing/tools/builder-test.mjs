// Builds every preset shape and some hand-drawn ones with every option, then races them.
//   node tools/builder-test.mjs
import { presetLoop, strokeToLoop, makeTrackDef, packDesign, unpackDesign, OPTS } from '../src/track/builder.js';
import { registerTrack } from '../src/track/tracks.js';
import { buildTrackData } from '../src/track/data.js';
import { Sim } from '../src/game/sim.js';

let fail = 0;
const input = { steer: 0, gas: false, brake: false, boost: false, drift: false, reset: false, dash: 0 };
const shapes = { oval: presetLoop('oval'), bean: presetLoop('bean'), eight: presetLoop('eight'), r1: presetLoop('random', 1), r2: presetLoop('random', 7), r3: presetLoop('random', 42) };
// A wobbly hand-drawn square, and a zig-zag star with sharp points.
const square = [], star = [];
for (let i = 0; i <= 80; i++) { const t = i / 80, s = t * 4, k = Math.floor(s) % 4, f = s - Math.floor(s); const c = [[0.1, 0.1], [0.9, 0.1], [0.9, 0.9], [0.1, 0.9]]; const a = c[k], b = c[(k + 1) % 4]; square.push([a[0] + (b[0] - a[0]) * f + Math.sin(i) * 0.005, a[1] + (b[1] - a[1]) * f]); }
for (let i = 0; i <= 100; i++) { const a = (i / 100) * Math.PI * 2, r = i % 10 < 5 ? 0.42 : 0.18; star.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]); }
shapes.square = strokeToLoop(square).loop; shapes.star = strokeToLoop(star).loop;
console.log('too small:', strokeToLoop([[0.5, 0.5], [0.52, 0.52], [0.51, 0.53], [0.5, 0.51], [0.5, 0.5], [0.52, 0.5], [0.53, 0.5], [0.5, 0.49]]).error);
console.log('line:', strokeToLoop(Array.from({ length: 30 }, (_, i) => [0.1 + i * 0.025, 0.5])).error);

for (const [name, loop] of Object.entries(shapes)) {
  for (const opts of [{ size: 'short', hills: 'big', cork: true, obstacles: 'lots', sky: 'storm' }, { size: 'long', hills: 'flat', cork: false, obstacles: 'none', sky: 'ring' }]) {
    const res = makeTrackDef({ name, loop, opts });
    if (res.error) { console.log(`${name.padEnd(6)} ${opts.size}: ERROR ${res.error}`); continue; }
    const again = makeTrackDef(unpackDesign(packDesign({ name, loop, opts })));
    if (again.def.id !== res.def.id) { console.log('  packed design gives a different track!'); fail++; }
    registerTrack(res.def);
    const td = buildTrackData(res.def.id);
    let minR = 1e9, maxS = 0;
    for (let i = 0; i < td.n; i++) { minR = Math.min(minR, 1 / Math.abs(td.kappa[i])); maxS = Math.max(maxS, Math.abs(td.slope[i])); }
    const sim = new Sim(td);
    sim.reset({ mode: 'race', difficulty: 'hard', laps: 1, autopilot: true });
    sim.running = true;
    let t = 0;
    while (t < 400 && !sim.racers.every((r) => r.finished)) { sim.step(1 / 30, input); t += 1 / 30; }
    const ok = sim.racers.every((r) => r.finished);
    if (!ok) fail++;
    console.log(`${name.padEnd(6)} ${opts.size.padEnd(6)} ${td.L.toFixed(0).padStart(5)} m  min radius ${minR.toFixed(0)}  slope ${(maxS * 100).toFixed(0)}%  bridges ${res.info.bridges} cork ${res.info.cork}  rocks ${td.feat.rocks.length}  1 lap: all finished=${ok} in ${t.toFixed(0)} s`);
  }
}
console.log(fail ? `FAILED (${fail})` : 'OK');
process.exit(fail ? 1 : 0);
