// Plays every room with the real rules, then looks for ways to beat it with fewer echoes than par.
import { LEVELS } from '../src/levels.js';
import { SOLUTIONS } from './solutions.mjs';
import { parseRoom, World, LOOP, SPEED, HZ } from '../src/sim.js';

export function play(room, echoes, plan) {
  const w = new World(room, echoes);
  let i = 0, waited = 0, res = null;
  while (!res && w.tick < LOOP) {
    const s = plan[i];
    if (!s) return { w, res: 'saved' };
    let ix = 0, iz = 0;
    if (Array.isArray(s)) {
      const dx = s[0] - w.p.x, dz = s[1] - w.p.z, d = Math.hypot(dx, dz);
      if (d < 0.08) { i++; continue; }
      const k = Math.min(1, d / (SPEED / HZ)); ix = dx / d * Math.max(k, 0.13); iz = dz / d * Math.max(k, 0.13);
    } else if (typeof s === 'number') { if (waited++ >= s * HZ) { waited = 0; i++; continue; } }
    else { if (w.on[s]) { i++; continue; } }
    res = w.step(ix, iz);
  }
  return { w, res };
}

// Breadth-first over (cell, time) for one attempt against fixed echoes. Coarse but uses the real door/beam states.
function canWin(room, echoes) {
  const STEP = Math.round(HZ / SPEED), T = Math.floor(LOOP / STEP);
  const w = new World(room, echoes); w.p.x = -9; w.p.z = -9; w.settle();
  const snaps = [];
  for (let t = 0; t <= LOOP; t++) { if (t % STEP === 0) snaps.push({ on: { ...w.on }, door: [...w.doorOpen], beams: [...w.beams] }); w.tick++; w.settle(); }
  let front = new Set([room.start.x + ',' + room.start.z]);
  for (let t = 1; t <= T; t++) {
    const s = snaps[t], next = new Set();
    for (const k of front) { const [x, z] = k.split(',').map(Number);
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = w.cell(x + dx, z + dz); if (!c || c.type === 'wall' || c.type === 'gap') continue;
        if (c.type === 'bridge' && !s.on[c.ch]) continue;
        if (c.type === 'door') { const i = room.doors.findIndex(d => d.x === c.x && d.z === c.z); if (!s.door[i] && !(dx === 0 && dz === 0)) continue; }
        if (room.lasers.some((l, i) => { const al = (c.x - l.x) * l.dx + (c.z - l.z) * l.dz, sd = Math.abs((c.x - l.x) * l.dz) + Math.abs((c.z - l.z) * l.dx); return sd < .3 && al > 0 && s.beams[i] > al + .1; })) continue;
        if (c.x === room.exit.x && c.z === room.exit.z) return true;
        next.add(c.x + ',' + c.z);
      } }
    front = next;
  }
  return false;
}
// Candidate echoes: walk (by shortest path) to up to 2 interesting spots, waiting a while at the first.
function candidates(room, echoes) {
  const spots = [...room.plates, ...room.doors];
  for (const l of room.lasers) for (let n = 1; ; n++) { const x = l.x + l.dx * n, z = l.z + l.dz * n, c = room.cells[z * room.w + x]; if (!c || c.type === 'wall') break; spots.push({ x, z }); }
  const out = [];
  const go = (w, spot) => { // follow live BFS until there or stuck
    for (let n = 0; n < 240; n++) {
      if (Math.hypot(w.p.x - spot.x, w.p.z - spot.z) < .1) return true;
      const from = [Math.round(w.p.x), Math.round(w.p.z)], prev = new Map([[from + '', null]]), q = [from]; let hit = null;
      while (q.length) { const [x, z] = q.shift(); if (x === spot.x && z === spot.z) { hit = [x, z]; break; }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + a, z + b]; if (prev.has(k + '') || w.solid(w.cell(...k))) continue; prev.set(k + '', [x, z]); q.push(k); } }
      if (!hit) return false;
      let step = hit; while (prev.get(step + '') && prev.get(step + '') + '' !== from + '') step = prev.get(step + '');
      const t = prev.get(hit + '') ? step : [spot.x, spot.z];
      const dx = t[0] - w.p.x, dz = t[1] - w.p.z, d = Math.hypot(dx, dz) || 1;
      const r = w.step(dx / d * Math.min(1, d / (SPEED / HZ)), dz / d * Math.min(1, d / (SPEED / HZ)));
      if (r) return r === 'zap';
    }
    return false;
  };
  for (const a of spots) for (const pre of [0, 1.5, 3]) for (const wait of [1, 2.5, 4]) for (const b of [null, ...spots]) {
    if (!b && wait > 1) continue; if (a === b) continue;
    const w = new World(room, echoes);
    let ok = true; for (let i = 0; i < pre * HZ; i++) w.step(0, 0);
    ok = go(w, a); if (ok && b && !w.rec.zap) { for (let i = 0; i < wait * HZ && ok; i++) ok = !w.step(0, 0); ok = ok && go(w, b); }
    if (ok) out.push(w.rec);
  }
  return out;
}
function beatable(room, n, echoes = []) {
  if (canWin(room, echoes)) return echoes.length;
  if (echoes.length >= n) return null;
  for (const c of candidates(room, echoes)) { const r = beatable(room, n, [...echoes, c]); if (r !== null) return r; }
  return null;
}

let bad = 0;
if (process.argv[1].endsWith('solve.mjs')) {
  LEVELS.forEach((L, i) => {
    const room = parseRoom(L), echoes = []; let last, log = [];
    SOLUTIONS[i].forEach(plan => { last = play(room, echoes, plan); log.push(last.res + '@' + (last.w.tick / HZ).toFixed(1)); if (last.res !== 'win') echoes.push(last.w.rec); });
    const good = last.res === 'win' && echoes.length === L.par && last.w.cogBy >= 0;
    if (!good) bad++;
    // full search of fewer echoes; for the finale only up to 2 (more takes too long)
    const lim = Math.min(L.par - 1, 2); let short = 'n/a';
    if (lim >= 0) { const t0 = Date.now(); const lvl = i === 9 ? 1 : lim; const r = beatable(room, lvl); short = r === null ? `none with <=${lvl}` : `BEATEN WITH ${r}`; if (r !== null) bad++; short += ` (${Date.now() - t0}ms)`; }
    console.log(String(i + 1).padStart(2), L.name.padEnd(16), good ? 'OK ' : 'BAD', log.join(' '), '| cog by', last.w.cogBy, '| par', L.par, '| shorter:', short);
  });
  process.exit(bad ? 1 : 0);
}
