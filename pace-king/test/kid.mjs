// What place does a beginner get in the first race at different tapping speeds? And how do the drills score?
import {newRun, step, bot, tap} from '../src/game.js';
const sv = l => ({stats: {end: {lvl: l, xp: 0}, spd: {lvl: l, xp: 0}, rhy: {lvl: l, xp: 0}}, shoe: 0});
for (const [race, l] of [['park3k', 1], ['city5k', 1], ['city5k', 3]]) for (const c of [2.2, 2.5, 2.7, 2.9, 3.1, 3.3, 3.6, 4.1]) {
  const pos = [], tm = [], w = [];
  for (let k = 0; k < 12; k++) { const g = newRun({mode: 'race', raceId: race, sv: sv(l), seed: k * 31 + 5}), b = {c, jit: 0.3, water: 0.7}; let n = 0; while (g.st !== 'done' && n++ < 3e5) { bot(g, b); step(g, 1 / 60); g.ev.length = 0; } pos.push(g.pos); tm.push(g.fin); w.push(g.walls); }
  console.log(race, 'lvl', l, 'taps/s', c.toFixed(1), 'places', pos.join(' '), 'walls', (w.reduce((a, b) => a + b) / 12).toFixed(1));
}
for (const jit of [0, 0.15, 0.3]) { const g = newRun({mode: 'end', sv: sv(1)}), b = {c: gg => Math.max(1.6, (gg.drill.lo + gg.drill.hi) / 2), jit}; while (g.st !== 'done') { bot(g, b); step(g, 1 / 60); g.ev.length = 0; } console.log('steady drill, jitter', jit, 'score', (g.drill.score * 100 | 0) + '%'); }
for (const err of [0, 0.04, 0.08, 0.13]) { const g = newRun({mode: 'rhy', sv: sv(1)}); while (g.st !== 'done') { for (const b of g.drill.beats) if (b.q < 0 && !b.done && g.rt >= b.t + (b.e ?? (b.e = (Math.random() * 2 - 1) * err))) { b.done = 1; tap(g, b.side, b.t + b.e); } step(g, 1 / 120); g.ev.length = 0; } console.log('metronome drill, timing error up to', err * 1000, 'ms, score', (g.drill.score * 100 | 0) + '%'); }
