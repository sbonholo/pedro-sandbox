// What place does a beginner get at different tapping speeds? And how do the drills score?
import {newRun, step, bot, tap} from '../src/game.js';
const sv = (l, shoe = 0) => ({stats: {end: {lvl: l, xp: 0}, spd: {lvl: l, xp: 0}, rhy: {lvl: l, xp: 0}}, shoe});
for (const [race, l, shoe] of [['park3k', 1, 0], ['city5k', 2, 0], ['capital42k', 18, 4]]) for (const c of [2.2, 2.5, 2.8, 3.1, 3.4, 3.8, 4.2]) {
  const pos = [], w = [], co = [];
  for (let k = 0; k < 8; k++) { const g = newRun({mode: 'race', raceId: race, sv: sv(l, shoe), seed: k * 31 + 5}), b = {c, jit: 0.3, skill: 0.5}; let n = 0; while (g.st !== 'done' && n++ < 3e5) { bot(g, b); step(g, 1 / 60); g.ev.length = 0; } pos.push(g.pos); w.push(g.walls); co.push(g.coins); }
  console.log(race, 'lvl', l, 'taps/s', c.toFixed(1), 'places', pos.join(' '), 'walls', (w.reduce((a, b) => a + b) / 8).toFixed(1), 'coins', co.reduce((a, b) => a + b) / 8 | 0);
}
for (const jit of [0, 0.15, 0.3]) { const g = newRun({mode: 'end', sv: sv(1)}), b = {c: gg => Math.max(1.6, (gg.drill.lo + gg.drill.hi) / 2), jit}; while (g.st !== 'done') { bot(g, b); step(g, 1 / 60); g.ev.length = 0; } console.log('steady drill, jitter', jit, 'score', (g.drill.score * 100 | 0) + '%'); }
for (const err of [0, 0.04, 0.08, 0.13]) { const g = newRun({mode: 'rhy', sv: sv(1)}); while (g.st !== 'done') { for (const b of g.drill.beats) if (b.q < 0 && !b.done && g.rt >= b.t + (b.e ?? (b.e = (Math.random() * 2 - 1) * err))) { b.done = 1; tap(g, b.side, b.t + b.e); } step(g, 1 / 120); g.ev.length = 0; } console.log('metronome drill, timing error up to', err * 1000, 'ms, score', (g.drill.score * 100 | 0) + '%'); }
{ const g = newRun({mode: 'free', sv: sv(5, 1), seed: 9}), b = {c: 2.8, jit: 0.2, skill: 0.8}; let n = 0; while (g.st !== 'done' && g.dist < 12000 && n++ < 4e5) { bot(g, b); step(g, 1 / 60); g.ev.length = 0; } console.log('free run to 12 km: real s', (g.rt | 0), 'coins', g.coins, 'hits', g.hits, 'walls', g.walls, 'energy', (g.energy / g.P.pool * 100 | 0) + '%', 'zones best', g.zoneBest); }
