import { Sim, DX, DZ } from '../src/sim.js';
import { K, ITEMS, RECIPES, BUILD, TECH, PACK, W, NP } from '../src/data.js';
import assert from 'node:assert';
const run = (s, t) => { for (let i = 0; i < t * 30; i++) s.tick(1 / 30); };
const line = (s, a, b) => { const p = [[...a]]; let [x, z] = a; while (x !== b[0]) { x += Math.sign(b[0] - x); p.push([x, z]); } while (z !== b[1]) { z += Math.sign(b[1] - z); p.push([x, z]); } const pl = s.planBelt(p); assert(pl.ok, 'belt plan ok ' + JSON.stringify(pl)); s.layBelt(pl); };
const rich = () => { const s = new Sim(); s.cash = 1e12; for (const t in TECH) s.tech.add(t); s.level = 20; for (let i = 0; i < NP * NP; i++) s.land.add(i); return s; };
// 1. A beginner's first line, with the starting money only
{ const s = new Sim(); const o = 24;
  assert(s.place('silo', o + 1, o + 1, 0)); assert(s.place('smelter', o + 5, o + 1, 0)); assert(s.place('dock', o + 9, o + 1, 0));
  line(s, s.outCell(s.at(o + 1, o + 1)), [o + 5, o + 1]); line(s, s.outCell(s.at(o + 5, o + 1)), [o + 9, o + 1]);
  const c = s.cash; run(s, 60); console.log('starter line: cash', c, '->', s.cash.toFixed(0), 'level', s.level, 'goal', s.goal, 'per min', s.perMin()); assert(s.c.soldBy[K.iron] > 20); assert(s.goal >= 5);
  const d = JSON.parse(JSON.stringify(s.save())), s2 = new Sim(d); assert.deepEqual({ ...s2.save(), at: 0 }, { ...s.save(), at: 0 }); run(s2, 20); assert(s2.cash > s.cash); console.log('save and reload ok'); }
// 2. Every recipe works when its inputs arrive, in every rotation
for (const r of Object.values(RECIPES)) for (let rot = 0; rot < 4; rot++) {
  const s = rich(); const e = s.place(r.m, 20, 20, rot); s.setRecipe(e, r.id); const [x, z] = s.outCell(e); s.place('belt', x, z, rot); s.place('dock', x + (rot === 0 ? 1 : rot === 2 ? -2 : 0), z + (rot === 1 ? 1 : rot === 3 ? -2 : 0), 0);
  for (let i = 0; i < 100 * 30; i++) { for (const [k] of r.in) s.give(e, k, 0); s.tick(1 / 30); } assert(s.c.soldBy[r.out] > 0, r.id + rot); }
console.log('all', Object.keys(RECIPES).length, 'recipes sell in all 4 directions');
// 3. Splitter shares evenly, sorter sorts, crossing crosses, arm lifts, packer boxes, warehouse, lab
{ const s = rich(); s.place('silo', 10, 10, 0); line(s, [12, 10], [14, 10]); s.place('splitter', 15, 10, 0); line(s, [15, 9], [15, 5]); line(s, [15, 11], [15, 16]); const a = s.place('store', 15, 3, 0), b = s.place('store', 15, 17, 0); run(s, 60); console.log('splitter', a.q.length, b.q.length); assert(Math.abs(a.q.length - b.q.length) <= 1 && a.q.length > 15); }
{ const s = rich(); const q = s.place('store', 10, 10, 0); for (let i = 0; i < 40; i++) q.q.push(i % 2 ? K.gear : K.iron); line(s, [12, 10], [14, 10]); const o = s.place('sorter', 15, 10, 0); o.flt = K.gear; s.place('belt', 16, 10, 0); const f = s.place('store', 17, 10, 0); s.place('belt', 15, 9, 3); const u = s.place('store', 15, 7, 0); run(s, 40); console.log('sorter', f.q.length, u.q.length); assert(f.q.length === 20 && f.q.every(k => k === K.gear) && u.q.every(k => k === K.iron)); }
{ const s = rich(); const a = s.place('store', 10, 10, 0); for (let i = 0; i < 20; i++) a.q.push(K.gear); line(s, [12, 10], [20, 10]); const x = s.place('store', 21, 10, 0); const b = s.place('store', 15, 4, 1); for (let i = 0; i < 20; i++) b.q.push(K.iron); const oc = s.outCell(b); line(s, oc, [oc[0], 16]); const y = s.place('store', oc[0], 17, 0); assert(s.at(oc[0], 10).t === 'junction'); run(s, 40); console.log('crossing', x.q.length, y.q.length); assert(x.q.length === 20 && x.q.every(k => k === K.gear) && y.q.length === 20); }
{ const s = rich(); const a = s.place('silo', 10, 10, 0), m = s.place('smelter', 13, 10, 0), arm = s.place('arm', 12, 10, 0); run(s, 30); assert(m.n >= 3, 'arm feeds'); const p = s.place('packer', 16, 10, 0); s.place('arm', 15, 10, 0); s.place('arm', 18, 10, 0); s.place('dock', 19, 10, 0); run(s, 40); assert(s.c.boxed > 5); console.log('arms and packer', s.c.armMoves, s.c.boxed); const l = s.place('lab', 30, 30, 0), r0 = s.rp; for (let i = 0; i < 300; i++) { s.give(l, K.phone, 0); s.tick(1 / 30); } assert(s.rp > r0 + 50); }
// 4. Items are never lost or duplicated on belts with a loop, and spacing holds
{ const s = rich(); line(s, [10, 10], [14, 10]); line(s, [14, 10], [14, 14]); line(s, [14, 14], [10, 14]); line(s, [10, 14], [10, 10]); let n = 0; for (let i = 0; i < 900; i++) { if (i % 20 === 0 && n < 25 && s.give(s.at(12, 10), K.gear, 0)) n++; s.tick(1 / 30); } let c = 0; for (const b of s.belts) { c += b.items.length; for (let i = 1; i < b.items.length; i++) assert(b.items[i - 1].p - b.items[i].p > .3); } console.log('loop', n, c); assert(n === c); }
// 5. Power shortage slows machines; big factory speed
{ const s = rich(); for (let i = 0; i < 20; i++) s.place('smelter', 2 + i * 2, 2, 1); run(s, .1); assert(s.power.r < 1); const r = s.power.r; s.place('turbine', 2, 8, 0); s.place('turbine', 6, 8, 0); run(s, .1); assert(s.power.r === 1); console.log('low power ratio', r.toFixed(2), 'fixed by turbines'); }
{ const s = rich(); for (let z = 0; z < W; z += 2) { s.place('silo', 0, z, 0); for (let x = 2; x < W - 2; x++) s.place('belt', x, z, 0); s.place('dock', W - 2, z, 0); } const t = Date.now(); run(s, 60); console.log(s.ents.size, 'pieces, 60 s simulated in', Date.now() - t, 'ms'); }
console.log('ALL OK');
