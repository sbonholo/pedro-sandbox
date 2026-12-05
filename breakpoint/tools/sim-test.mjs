// Runs whole matches in Node with 20 bots: every arena in every mode. Checks that each match ends with a winner,
// nobody ends up with broken numbers, and the pace is sensible. Run from the breakpoint folder: node tools/sim-test.mjs
import { Match, DT } from '../src/sim/match.js';
import { ARENA_ORDER } from '../src/sim/arenas.js';
import { ABILITY_ORDER } from '../src/sim/player.js';
import { rng } from '../src/core/util.js';

const args = process.argv.slice(2);
const only = args.find((a) => !a.startsWith('-'));
const verbose = args.includes('-v');
const runs = Number((args.find((a) => a.startsWith('-n=')) || '-n=2').slice(3));
let bad = 0;

function roster(seed, skillBase) {
  const r = rng(seed);
  return Array.from({ length: 20 }, (_, i) => ({ name: 'Bot' + i, bot: true, skill: Math.min(1, Math.max(0, skillBase + r.range(-0.3, 0.3))), ability: r.pick(ABILITY_ORDER), team: i % 4 }));
}

for (const mode of ['classic', 'team', 'chaos', 'speed']) {
  for (const arena of ARENA_ORDER) {
    if (only && only !== arena && only !== mode) continue;
    for (let k = 0; k < runs; k++) {
      const seed = 1000 + k * 77 + arena.length * 13 + mode.length;
      const M = new Match({ arena, mode, seed, spectate: true, roster: roster(seed, 0.5) });
      M.start();
      const outs = []; let steps = 0, stuck = 0; const t0 = Date.now(); const hits = {}; let banners = [];
      while (M.phase === 'live' && steps < 60 * 400) {
        M.step(); steps++;
        for (const e of M.events) { if (e.type === 'out') { outs.push(e.t); if (verbose) console.log('   out', e.t.toFixed(1), 'bot', e.id, 'skill', M.players[e.id].skill.toFixed(2), 'at', e.x.toFixed(1), e.y.toFixed(1), e.z.toFixed(1), e.drowned ? 'drowned' : '', 'hits', M.players[e.id].stats.hits); } if (e.type === 'banner') banners.push(Math.round(e.t) + ':' + e.title); hits[e.type] = (hits[e.type] || 0) + 1; }
        M.events.length = 0;
        for (const p of M.players) if (!isFinite(p.x + p.y + p.z + p.vx + p.vy + p.vz)) { console.log('  NaN player', p.id, 'at', M.t.toFixed(2)); bad++; M.phase = 'done'; break; }
      }
      const ms = Date.now() - t0;
      let line = `${mode.padEnd(8)}${arena.padEnd(11)} seed ${seed}  t=${M.t.toFixed(1).padStart(6)}s  `;
      if (mode === 'speed') {
        const fin = M.players.filter((p) => p.done).map((p) => p.finishT).sort((a, b) => a - b);
        const falls = M.players.reduce((s, p) => s + p.stats.falls, 0);
        line += `finished ${fin.length}/20  best ${fin.length ? fin[0].toFixed(1) : '-'}  median ${fin.length ? fin[Math.floor(fin.length / 2)].toFixed(1) : '-'}  falls ${falls}  sections ${M.arena.course.sections.join(',')} len ${M.arena.course.length.toFixed(0)}`;
        if (fin.length < 12) { line += '  <-- FEW FINISHERS'; bad++; }
        if (verbose) for (const p of M.players) if (!p.done) console.log('   dnf bot', p.id, 'skill', p.skill.toFixed(2), 'z', p.z.toFixed(1), 'seq', p.seq, 'falls', p.stats.falls);
      } else {
        const q = (f) => outs.length ? outs[Math.min(outs.length - 1, Math.floor(outs.length * f))].toFixed(0) : '-';
        const b = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const o of outs) b[Math.min(9, Math.floor(o / 20))]++;
        line += `winner ${String(M.winner ? M.winner.id : 'none').padStart(2)} skill ${M.winner ? M.winner.skill.toFixed(2) : '-'}  outs per 20s: ${b.map((x) => String(x).padStart(2)).join(' ')}`;
        if (!M.winner || M.phase !== 'done') { line += '  <-- NO WINNER'; bad++; }
        if (M.t > 300) { line += '  <-- TOO LONG'; }
        if (M.t < 60) { line += '  <-- TOO SHORT'; }
      }
      console.log(line + `  (${ms} ms)`);
      if (verbose) { console.log('   events', JSON.stringify(hits)); console.log('   ' + banners.join('  ')); }
    }
  }
}
console.log(bad ? `\n${bad} problem(s)` : '\nall matches ended cleanly');
process.exit(bad ? 1 : 0);
