// Robot players, used to set the rival speeds (top) in data.js. node test/bots.mjs [top multiplier]
// pro: steady green pace, jumps and dodges everything. kid: taps at one speed and misses some moves. tapper: only taps.
import {newRun, step, bot} from '../src/game.js';
import {RACES} from '../src/data.js';
const mk = (l, shoe) => ({stats: {end: {lvl: l, xp: 0}, spd: {lvl: l, xp: 0}, rhy: {lvl: l, xp: 0}}, shoe});
const plan = [[1, 0, 'toast', []], [3, 1, 'oats', ['banana']], [7, 2, 'oats', ['banana', 'banana']], [12, 3, 'chicken', ['banana', 'dates', 'banana']], [18, 4, 'pasta', ['dates', 'gel', 'coco']], [25, 5, 'salmon', ['gel', 'gel', 'dates']]];
const kinds = {pro: g => ({c: gg => gg.szOn || gg.goal - gg.dist < 40 * gg.vs ? 3.7 : gg.energy < gg.P.pool * 0.15 ? gg.P.g0 + 0.1 : gg.P.g1 + 0.1, jit: 0.08, skill: 1}), kid: g => ({c: gg => gg.szOn ? 3.4 : 2.8, jit: 0.3, skill: 0.5}), tapper: g => ({c: 2.8, jit: 0.3, skill: 0})};
const tm = s => (s >= 3600 ? (s / 3600 | 0) + ':' + String(s / 60 % 60 | 0).padStart(2, '0') : (s / 60 | 0)) + ':' + String(s % 60 | 0).padStart(2, '0');
function run(race, p, kind, seed) {
  const g = newRun({mode: 'race', raceId: race.id, sv: mk(p[0], p[1]), mealId: p[2], snackIds: p[3], seed}), b = kinds[kind](g);
  let n = 0; while (g.st !== 'done' && n++ < 4e5) { bot(g, b); step(g, 1 / 60); g.ev.length = 0; } return g;
}
RACES.forEach((race, i) => {
  for (const d of [-1, 0, 1]) { const p = plan[i + d]; if (!p) continue; let line = `${race.short.padEnd(5)} lvl ${String(p[0]).padStart(2)} shoe ${p[1]}`;
    for (const kind of ['pro', 'kid', 'tapper']) { const gs = [1, 2, 3, 4, 5, 6].map(s => run(race, p, kind, s * 17 + 3)), a = f => gs.reduce((x, g) => x + f(g), 0) / gs.length;
      line += ` | ${kind} ${gs.map(g => g.pos).join('')} ${tm(a(g => g.fin))} ${(race.km * 1000 / a(g => g.fin)).toFixed(2)}m/s coins ${a(g => g.coins) | 0} hits ${a(g => g.hits).toFixed(1)} walls ${a(g => g.walls).toFixed(1)} tb ${a(g => g.turbos) | 0} real ${(a(g => g.fin) / race.ts) | 0}s`; }
    console.log(line + ` | top ${race.top}`);
  }
});
