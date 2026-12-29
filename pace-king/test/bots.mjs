// Robot players: how fast can a runner with given stats finish each race? Used to set rival speeds in data.js.
import {newRun, step, bot} from '../src/game.js';
import {RACES, TS} from '../src/data.js';
const mk = (l, shoe) => ({stats: {end: {lvl: l, xp: 0}, spd: {lvl: l, xp: 0}, rhy: {lvl: l, xp: 0}}, shoe});
function run(race, sv, c, o = {}) {
  const g = newRun({mode: 'race', raceId: race.id, sv, mealId: o.meal || 'toast', snackIds: o.snacks || [], seed: o.seed || 3});
  const b = {c: gg => (gg.goal - gg.dist < 350 ? 4.2 : c + (o.wob ? o.wob * Math.sin(gg.rt * 0.9) : 0)), jit: o.jit || 0, water: o.water ?? 1};
  let n = 0; while (g.st !== 'done' && n++ < 4e5) { bot(g, b); step(g, 1 / 30); g.ev.length = 0; }
  return g;
}
const best = (race, sv, o) => { let bg = null, bc = 0; for (let c = 2.3; c < 3.9; c += 0.02) { const g = run(race, sv, c, o); if (!bg || g.fin < bg.fin) { bg = g; bc = c; } } return [bg, bc]; };
const tm = s => (s >= 3600 ? (s / 3600 | 0) + ':' + String(s / 60 % 60 | 0).padStart(2, '0') : (s / 60 | 0)) + ':' + String(s % 60 | 0).padStart(2, '0');
const plan = [[1, 0, 'toast', []], [3, 1, 'oats', ['banana']], [7, 2, 'oats', ['banana', 'banana']], [12, 3, 'chicken', ['banana', 'dates', 'banana']], [18, 4, 'pasta', ['dates', 'gel', 'coco']], [25, 5, 'salmon', ['gel', 'gel', 'dates']]];
RACES.forEach((race, i) => {
  for (const d of [-1, 0, 1]) { const p = plan[i + d]; if (!p) continue; const sv = mk(p[0], p[1]);
    const [g, c] = best(race, sv, {meal: p[2], snacks: p[3]});
    const [k] = best(race, sv, {meal: p[2], snacks: p[3], jit: 0.25, wob: 0.18, water: 0.6});
    console.log(race.name.padEnd(22), 'lvl', String(p[0]).padStart(2), 'shoe', p[1], '| perfect', tm(g.fin), (race.km * 1000 / g.fin).toFixed(2) + ' m/s', 'cad', c.toFixed(2), 'pos', g.pos, 'real', (g.fin / TS / 60).toFixed(1) + 'min', '| sloppy', tm(k.fin), (race.km * 1000 / k.fin).toFixed(2), 'pos', k.pos, 'green', (g.greenT / g.runT * 100 | 0) + '%', 'walls', g.walls, '| top rival', race.top);
  }
});
