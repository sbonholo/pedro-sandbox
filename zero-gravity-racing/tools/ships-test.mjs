// Every ship on every track. Run: node tools/ships-test.mjs
// Clean laps (no obstacles) with the shared upgrades at 0 and full, and laps by a player who bumps into things.
import { Sim, SHIPS, shipBars } from '../src/game/sim.js';
import { DESIGN_NAMES } from './ship-names.mjs';
import { buildTrackData } from '../src/track/data.js';
import { TRACKS } from '../src/track/tracks.js';
let bad = 0;
function race(td, ship, up, react) {
  const sim = new Sim(td); sim.reset({ mode: 'trial', difficulty: 'normal', laps: 2, ship, up }); sim.running = true;
  const p = sim.player, i = { steer: 0, gas: true, brake: false, boost: false, drift: false, reset: false, dash: 0, throw: false }; let t = 0, th = 0;
  while (t < 400 && !p.finished) {
    th -= 1 / 60;
    if (react && th <= 0) { th = react; const n = Math.sin(t * 1.7 + 1) * 6; i.steer = n - p.d > 2 ? 1 : n - p.d < -2 ? -1 : 0; } // wanders over the road
    i.boost = p.energy > 25 || (p.boosting && p.energy > 3);
    sim.step(1 / 60, i); sim.events.length = 0; t += 1 / 60;
  }
  return t / 2;
}
for (const [name, up, react] of [['clean laps', [], 0], ['clean laps, all upgrades', [3, 3, 3, 3, 3], 0], ['a player who bumps into things', [], 0.2]]) {
  console.log('\n' + name + ' (seconds per lap)');
  const sum = SHIPS.map(() => 0);
  for (const T of TRACKS) {
    const td = buildTrackData(T); if (!react) for (const k of ['rocks', 'movers', 'barriers']) td.feat[k] = [];
    const t = SHIPS.map((_, s) => race(td, s, up, react)), best = t.indexOf(Math.min(...t)), avg = t.reduce((a, b) => a + b) / t.length;
    t.forEach((x, s) => { sum[s] += x / avg / TRACKS.length; });
    const right = SHIPS[best].home === T.id; if (!right && !react) bad++;
    console.log(T.name.padEnd(19) + t.map((x, s) => (DESIGN_NAMES[s] + ' ' + x.toFixed(1)).padStart(13)).join('') + '   fastest: ' + DESIGN_NAMES[best] + (right ? '' : react ? '' : '  NOT ITS TRACK'));
  }
  console.log('average'.padEnd(19) + sum.map((x) => ((x * 100 - 100).toFixed(1) + '%').padStart(13)).join(''));
}
console.log('\nbars: ' + SHIPS.map((_, i) => DESIGN_NAMES[i] + ' ' + shipBars(i).map((b) => Math.round(b[1])).join('/')).join('  '));
console.log(bad ? 'FAILED: a ship is not the fastest on its own track' : 'OK'); process.exit(bad ? 1 : 0);
