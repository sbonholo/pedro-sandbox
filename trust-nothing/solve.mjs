// node trust-nothing/solve.mjs  -> proves every level can be finished (breadth-first search over button presses)
import { LEVELS } from './src/levels.js'; import { initLevel, step } from './src/sim.js';
const ACT = [[1, 0], [1, 1], [0, 0], [0, 1], [-1, 0], [-1, 1]];
function key(s) { let k = `${(s.p.x / 3) | 0},${(s.p.y / 3) | 0},${Math.round(s.p.vy / 90)},${s.p.on},${s.p.jh},${s.g},${s.rev},${s.trig.join('')},${s.door.x | 0},${s.door.y | 0}`; for (const id of s.order) { const o = s.o[id]; if (o.tw || o.off || o.moved) k += `|${id}${(o.x / 5) | 0},${(o.y / 5) | 0},${o.off}`; } for (const q of s.q) k += '|q' + Math.round((q.at - s.t) * 12); return k; }
function solve(L) {
  const s0 = initLevel(L), nodes = [{ st: s0, par: -1, a: 0 }], seen = new Set([key(s0)]); let qi = 0;
  while (qi < nodes.length && nodes.length < 900000) {
    const n = nodes[qi]; const st = n.st; n.st = null;
    for (let a = 0; a < 6; a++) { const s2 = structuredClone(st), inp = { x: ACT[a][0], j: ACT[a][1] }; for (let i = 0; i < 6 && !s2.dead && !s2.won; i++) step(s2, L, inp); if (s2.dead || s2.t > 26) continue; if (s2.won) { let path = [a], p = qi; while (nodes[p].par >= 0) { path.push(nodes[p].a); p = nodes[p].par; } return { path: path.reverse(), n: nodes.length }; } for (const id of s2.order) if (s2.o[id].tw) s2.o[id].moved = 1; const k = key(s2); if (seen.has(k)) continue; seen.add(k); nodes.push({ st: s2, par: qi, a }); }
    qi++;
  }
  return { path: null, n: nodes.length };
}
const only = process.argv[2] ? [+process.argv[2] - 1] : LEVELS.map((_, i) => i);
for (const i of only) { const t0 = Date.now(), r = solve(LEVELS[i]); console.log(String(i + 1).padStart(2), LEVELS[i].name.padEnd(20), r.path ? `OK  ${(r.path.length * 0.05).toFixed(1)}s  jumps ${r.path.filter((a, k) => ACT[a][1] && (!k || !ACT[r.path[k - 1]][1])).length}` : 'NO SOLUTION', `(${r.n} states, ${Date.now() - t0} ms)`); }
if (process.argv[3] === 'trace') { const i = only[0], L = LEVELS[i], r = solve(L), s = initLevel(L); let out = ''; r.path.forEach((a, k) => { for (let j = 0; j < 6; j++) step(s, L, { x: ACT[a][0], j: ACT[a][1] }); out += `${(k * 0.05).toFixed(2)} a${a} x${s.p.x.toFixed(0)} y${s.p.y.toFixed(0)} on${s.p.on} ${s.won ? 'WON' : ''}${s.dead ? 'DEAD' : ''} door${s.door.x | 0},${s.door.y | 0}\n`; }); console.log(out); }
