// Pace King: the rules. Pure numbers, no drawing, so robot players can test it.
import {LANE, RACES, SHOES, MEALS, SNACKS, DRILLS, NAMES} from './data.js';

// ZV: length of a sprint zone in metres of scenery. KV: the scenery goes by 1.6 times faster than real life, for more speed.
export const CMAX = 4.4, CMIN = 1.2, G0 = 2.3, MAXLVL = 30, JT = 0.62, JH = 1.05, ZV = 72, KV = 1.6, TURBO = 3.2;
export const need = lvl => 30 + 14 * lvl; // xp from lvl to lvl + 1
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const jumpY = t => t < 0 ? 0 : 4 * JH * (t / JT) * (1 - t / JT);
// Hills: above zero is uphill, below zero is downhill. Flat near the start. z is in metres of scenery.
export const hillAt = z => { const s = Math.sin(z * 0.016 - 0.3); return z < 40 ? 0 : s > 0.45 ? (s - 0.45) / 0.55 : s < -0.45 ? (s + 0.45) / 0.55 : 0; };

// What the runner can do, from stats, shoes and the meal.
export function derive(sv, mealId) {
  const E = sv.stats.end.lvl, S = sv.stats.spd.lvl, R = sv.stats.rhy.lvl;
  const shoe = SHOES[sv.shoe] || SHOES[0], meal = MEALS.find(m => m.id === mealId) || MEALS[0];
  return {
    stride: (1.12 + 0.013 * (S - 1) + shoe.stride) * (1 - (meal.heavy || 0)),
    g0: G0, g1: 2.72 + 0.014 * (E - 1), yw: 0.42,
    pool: Math.round((100 + 4 * (E - 1)) * (1 + (meal.pool || 0))),
    hold: 0.8 + 0.14 * (R - 1),
    flowEff: 0.08 + 0.004 * (R - 1),
    eff: shoe.eff, regen: 1 + (meal.regen || 0), green: 1 - (meal.green || 0),
  };
}
export const overall = sv => Math.round((sv.stats.end.lvl + sv.stats.spd.lvl + sv.stats.rhy.lvl) / 3 * 2.6 + sv.shoe * 4 + 6);
export const strideMul = c => 0.58 + 0.42 * smooth(1.3, 2.3, c);

// Energy used per second at a cadence (steps per second). Below zero means recovering.
export function drainRate(c, P) {
  if (c < 1.5) return -1.6;
  if (c < P.g0) return -0.9 + 1.14 * (c - 1.5) / (P.g0 - 1.5);
  if (c <= P.g1) return (0.24 + 0.08 * (c - P.g0) / (P.g1 - P.g0)) * P.green;
  const y = (c - P.g1) / P.yw;
  return y <= 1 ? 0.32 + 1.6 * Math.pow(y, 1.6) : 1.92 + 8 * (c - P.g1 - P.yw);
}
export const zoneOf = (c, P) => c < 1.5 ? 'walk' : c < P.g0 ? 'easy' : c <= P.g1 ? 'green' : c <= P.g1 + P.yw ? 'push' : 'red';

const action = g => g.mode === 'race' || g.mode === 'free';
function nextStation(d, g) {
  if (!action(g)) return 0;
  if (g.mode === 'race' && g.goal <= 5000) return d < g.goal * 0.6 ? g.goal * 0.6 : 0;
  const n = (Math.floor(d / 5000 + 1e-6) + 1) * 5000;
  return n < g.goal - 800 ? n : 0;
}
function nextZone(d, g) { if (!action(g)) return 0; let z = 176 * g.vs; while (z < d) z += 400 * g.vs; return z + g.zl < g.goal - 80 * g.vs ? z : 0; }

const profile = (type, p, k) => type === 'rabbit' ? 1.05 - 0.05 * smooth(0.25, 0.35, p) - 0.045 * smooth(0.55, 0.65, p)
  : type === 'kick' ? 0.988 + 0.082 * smooth(0.82, 0.88, p)
  : type === 'surge' ? 1 + 0.03 * Math.sin(p * 6.283 * k) : 1;

export function newRun(cfg) {
  const {mode, sv} = cfg, ri = RACES.findIndex(r => r.id === cfg.raceId), race = RACES[ri], P = derive(sv, cfg.mealId);
  // ts: race seconds per real second. vs: race metres per metre of scenery. S: gap between coins. gs: race metres run in one second at a steady pace.
  const ts = race ? race.ts : 10, vs = ts / KV, gs = P.g1 * P.stride * ts;
  const g = {
    mode, raceId: race ? race.id : '', P, ts, vs, gs, S: 0.46 * gs, zl: ZV * vs, mealId: cfg.mealId || 'toast', seed: cfg.seed || 1, tut: !!cfg.tut,
    st: 'count', countT: 3.7, cn: 9, rt: 0, clock: 0, dist: 0, goal: mode === 'race' ? race.km * 1000 : 1e12,
    cv: race ? race.cv : 1, diff: race ? race.diff : 0.2,
    cad: 0, tapCad: 0, avgInt: 0.5, lastTapT: -9, lastSide: 0, holdUntil: 0,
    energy: P.pool, wall: false, flow: 0, streak: 0, speed: 0, zone: 'walk', draft: false,
    boostT: 0, boost: 0, effT: 0, effAmt: 0, slowLeft: 0, slowRate: 0, crashT: 0, crashAmt: 0,
    snacks: (cfg.snackIds || []).map(id => ({id, used: false})),
    // lanes, jumping, things on the road
    x: 0, lane: 0, y: 0, jt: -1, stun: 0, inv: 0, turbo: 0, turboT: 0, magT: 0, padT: 0, hill: 0,
    items: [], gen: 17 * vs, pid: 1, pn: 0, station: 0, stGen: 0, sz: 0, szOn: false, szT: 0,
    coins: 0, clears: 0, jumps: 0, hits: 0, passes: 0, turbos: 0, cleanFrom: 0, cleanBest: 0, zoneBest: 0, zoneCoins: 0,
    rivals: [], pos: 1, bestPos: 99, lastKm: 0, taps: 0, greenT: 0, runT: 0, walls: 0, waters: 0, kick: false, stillT: 0,
    fin: 0, ev: [], drill: null,
  };
  g.station = nextStation(0, g); g.sz = nextZone(0, g);
  if (mode === 'race') {
    const rnd = rng(g.seed * 7919 + 13), n = race.field - 1, names = NAMES.slice();
    for (let i = names.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [names[i], names[j]] = [names[j], names[i]]; }
    const hard = 1 + 0.012 * Math.min(5, cfg.golds || 0), grid = [-1, 1, 0, -1, 1, 0, -1, 1, 0, -1, 1];
    for (let i = 0; i < n; i++) {
      const lane = grid[i % grid.length], row = i < 2 ? 0 : 1 + Math.floor((i - 2) / 3), off = (i % 2 ? 0.45 : -0.45) * (row > 0 ? 1 : 0);
      g.rivals.push({
        name: names[i], base: race.top * hard * (1 - 0.16 * Math.pow(n > 1 ? i / (n - 1) : 0, 1.3)) * (0.992 + 0.016 * rnd()),
        type: ['even', 'rabbit', 'kick', 'surge'][rnd() * 4 | 0], k: 2 + (rnd() * 3 | 0),
        dist: 0, v: 0, fin: 0, lane, off, x: lane * LANE + off, y: 0, jt: -1, zoff: -(row * 1.25 + rnd() * 0.3), wand: 4 + rnd() * 8,
        f: 0.2 + rnd() * 0.3, ph: rnd() * 6.28, react: 0.15 + rnd() * 0.45,
        skin: rnd() * 6 | 0, kit: 1 + (rnd() * 9 | 0), hair: rnd() * 6 | 0, style: rnd() * 4 | 0, shades: rnd() < 0.4 ? 1 : 0, bib: 2 + (rnd() * 97 | 0),
      });
    }
  } else if (mode !== 'free') {
    const d = DRILLS.find(x => x.id === mode);
    g.drill = {dur: d.dur, tin: 0, tot: 0, lo: 0, hi: 0, label: '', score: 0, combo: 0, last: '', lastT: -9};
    if (mode === 'rhy') {
      const beats = []; let t = 2.4, side = 1;
      while (t < d.dur - 0.6) { beats.push({t, side, q: -1}); const e = t - 2.4; t += 1 / (e < 9 ? 2.2 : e < 18 ? 2.6 : e < 27 ? 3 : 2.5); side = 3 - side; }
      g.drill.beats = beats; g.drill.bi = 0;
    }
  }
  spawn(g);
  return g;
}

// ---- things on the road. t: c coin, h hurdle, H hurdle across all lanes, b tall barrier, w water, z turbo bolt, m magnet, p speed pad.
// s: 0 there, 1 taken, 2 jumped over, 3 knocked down. Positions are in race metres; l is the lane (-1 left, 0, 1 right).
const put = (g, t, z, l, h = 0) => g.items.push({id: g.pid++, t, z, l, h, s: 0});
function spawn(g) {
  if (!action(g)) return;
  const VS = g.vs, S = g.S, ZL = g.zl, lim = g.dist + 210 * VS;
  // a water table: a bottle on each side, coins down the middle. You can only have one.
  if (g.station && g.stGen !== g.station && g.station < lim) { g.stGen = g.station; put(g, 'w', g.station, -1); put(g, 'w', g.station, 1); for (let k = -1; k < 3; k++) put(g, 'c', g.station + k * S, 0); }
  while (g.gen < lim) {
    const z = g.gen, k = g.pn++, r = rng(g.seed * 131 + k * 977 + 7);
    if (z > g.goal - 26 * VS) { g.gen = 1e15; break; }
    if (g.station && z > g.station - 12 * VS && z < g.station + 12 * VS) { g.gen = g.station + 12 * VS; continue; }
    const zone = g.sz && z > g.sz - 3 * VS && z < g.sz + ZL;
    const diff = clamp(g.diff + (g.mode === 'free' ? Math.min(0.6, z / 40000) : 0), 0, 1), a = r();
    let L = (r() * 3 | 0) - 1, len = 0, pat;
    const t1 = 0.24 + 0.1 * (1 - diff), t2 = t1 + 0.12, t3 = t2 + 0.18, t4 = t3 + 0.13 * (0.5 + diff), t5 = t4 + 0.09 * (0.3 + diff), t6 = t5 + 0.13;
    pat = zone ? (a < 0.6 ? 'line' : 'pads') : a < t1 ? 'line' : a < t2 ? 'zig' : a < t3 ? 'arc' : a < t4 ? 'gate' : a < t5 ? 'wide' : a < t6 ? 'pick' : 'pads';
    if (g.tut && k < 3) { pat = ['line', 'arc', 'gate'][k]; L = k === 2 ? 1 : 0; }
    if (pat === 'line') { const n = 5 + (r() * 4 | 0); for (let i = 0; i < n; i++) put(g, 'c', z + i * S, L); len = n * S; }
    else if (pat === 'zig') { const L2 = L === 0 ? (r() < 0.5 ? -1 : 1) : 0, n = r() < 0.5 ? 9 : 6; for (let i = 0; i < n; i++) put(g, 'c', z + i * S, (i / 3 | 0) % 2 ? L2 : L); len = n * S; }
    else if (pat === 'arc') { put(g, 'c', z, L); put(g, 'c', z + S, L); put(g, 'h', z + 3.1 * S, L); put(g, 'c', z + 2.5 * S, L, 1.5); put(g, 'c', z + 3.1 * S, L, 1.95); put(g, 'c', z + 3.7 * S, L, 1.5); put(g, 'c', z + 5 * S, L); put(g, 'c', z + 6 * S, L); len = 6.5 * S; }
    else if (pat === 'gate') {
      for (let l = -1; l <= 1; l++) if (l !== L) put(g, 'b', z + 2.2 * S, l);
      const hop = !g.tut && diff > 0.42 && r() < 0.35; if (hop) put(g, 'h', z + 2.2 * S, L);
      for (const q of [0.6, 1.4, 2.2, 3]) put(g, 'c', z + q * S, L, hop && q === 2.2 ? 1.95 : 0); len = 4.2 * S;
    }
    else if (pat === 'wide') { put(g, 'H', z + 2 * S, 0); put(g, 'c', z + 1.4 * S, L, 1.5); put(g, 'c', z + 2 * S, L, 1.95); put(g, 'c', z + 2.6 * S, L, 1.5); len = 4 * S; }
    else if (pat === 'pick') { const b = r(); put(g, 'c', z, L); put(g, 'c', z + 0.8 * S, L); put(g, b < 0.45 ? 'w' : b < 0.75 ? 'z' : 'm', z + 1.8 * S, L); len = 3 * S; }
    else { for (let i = 0; i < 3; i++) { put(g, 'p', z + i * 2.2 * S, L); put(g, 'c', z + (i * 2.2 + 1.1) * S, L); } len = 5.5 * S; }
    g.gen = z + len + (zone ? 0.7 : 1.1 + 1.3 * (1 - diff) + r() * 0.7) * g.gs;
  }
}
const charge = (g, a) => { const was = g.turbo; g.turbo = Math.min(1, g.turbo + a); if (was < 1 && g.turbo >= 1) g.ev.push(['ready']); };
function hit(g, it) {
  it.s = 3;
  if (g.turboT > 0) { g.coins += 2; g.ev.push(['smash', it.t]); return; }
  const drop = Math.min(g.coins, 4);
  g.stun = 0.75; g.inv = 1.6; g.hits++; g.coins -= drop; g.streak = 0; g.flow *= 0.3; g.padT = 0;
  g.energy = Math.max(1, g.energy - g.P.pool * 0.05); g.cleanBest = Math.max(g.cleanBest, g.dist - g.cleanFrom); g.cleanFrom = g.dist;
  g.ev.push(['hit', it.t, drop]);
}
function things(g) {
  const px = g.x, py = g.y, VS = g.vs;
  for (const it of g.items) {
    if (it.s === 1 || it.s === 3) continue; const dz = it.z - g.dist, t = it.t;
    if (t === 'c') {
      const ok = it.h > 1.2 ? py > 0.25 : py < 0.85;
      if ((g.magT > 0 && dz < 1.3 * VS && dz > -0.9 * VS) || (Math.abs(dz) < 0.85 * VS && Math.abs(px - it.l * LANE) < 0.98 && ok)) { it.s = 1; g.coins++; charge(g, 0.03); g.ev.push(['coin', it.h]); }
      continue;
    }
    const lat = t === 'H' || Math.abs(px - it.l * LANE) < 0.98;
    if (!lat) continue;
    if (t === 'h' || t === 'H') { if (it.s === 0 && Math.abs(dz) < 0.35 * VS) { if (py > 0.35) { it.s = 2; g.clears++; charge(g, 0.05); g.ev.push(['clear']); } else if (g.inv <= 0 || g.turboT > 0) hit(g, it); } }
    else if (Math.abs(dz) < 0.7 * VS) {
      if (t === 'b') { if (g.inv <= 0 || g.turboT > 0) hit(g, it); }
      else if (t === 'p') { if (py < 0.3) { it.s = 1; g.padT = 1.7; g.ev.push(['pad']); } }
      else { it.s = 1; if (t === 'w') { g.waters++; g.energy = Math.min(g.P.pool, g.energy + g.P.pool * 0.12); if (g.wall) { g.wall = false; g.ev.push(['unwall']); } } else if (t === 'z') charge(g, 0.6); else g.magT = 9; g.ev.push(['pick', t]); }
    }
  }
  if (g.items.length && g.items[0].z < g.dist - 16 * VS) g.items = g.items.filter(it => it.z > g.dist - 16 * VS);
}

export function jump(g) { if (g.st !== 'run' || g.jt >= 0 || g.stun > 0.35 || !action(g)) return false; g.jt = 0; g.jumps++; g.ev.push(['jump']); return true; }
export function steer(g, d) { if (g.st !== 'run' || !action(g)) return false; const l = clamp(g.lane + d, -1, 1); if (l === g.lane) return false; g.lane = l; g.ev.push(['lane', d]); return true; }
export function fire(g) {
  if (g.st !== 'run' || g.turbo < 1 || g.turboT > 0) return false;
  g.turbo = 0; g.turboT = TURBO; g.turbos++; g.stun = 0;
  g.ev.push(['turbo']); return true;
}

// side: 1 left, 2 right. t: the moment of the tap on the run clock. Every tap is a step; taking turns keeps the flow.
export function tap(g, side, t = g.rt) {
  if (g.st !== 'run') return;
  if (g.mode === 'rhy') judge(g, side, t);
  const dtp = t - g.lastTapT;
  if (dtp < 0.06) return;
  if (dtp > 1.3 || !g.lastSide) g.avgInt = Math.min(Math.max(g.avgInt, 0.3), 0.6);
  else {
    const dev = Math.abs(dtp - g.avgInt) / g.avgInt;
    if (dev < 0.18 && side !== g.lastSide) g.streak++; else if (dev > 0.35) g.streak = Math.max(0, g.streak - 3);
    g.avgInt += (dtp - g.avgInt) * 0.42;
  }
  g.tapCad = Math.min(CMAX, 1 / g.avgInt);
  g.lastTapT = t; g.lastSide = side; g.holdUntil = t + g.P.hold; g.taps++;
  g.ev.push(['tap', side]);
}

function judge(g, side, t) {
  const D = g.drill; let best = null;
  for (let i = D.bi; i < D.beats.length; i++) { const b = D.beats[i]; if (b.t - t > 0.24) break; if (b.q < 0 && b.side === side && Math.abs(b.t - t) <= 0.24 && (!best || Math.abs(b.t - t) < Math.abs(best.t - t))) best = b; }
  if (!best) { D.combo = 0; D.last = 'MISS'; D.lastT = t; return; }
  const e = Math.abs(best.t - t);
  best.q = e < 0.06 ? 1 : e < 0.12 ? 0.7 : 0.35;
  D.last = e < 0.06 ? 'PERFECT' : e < 0.12 ? 'GOOD' : 'OK'; D.lastT = t; D.combo = e < 0.12 ? D.combo + 1 : 0;
  g.ev.push(['beat', best.q]);
}

export function eat(g, i) {
  const s = g.snacks[i]; if (g.st !== 'run' || !s || s.used) return false;
  const f = SNACKS.find(x => x.id === s.id), P = g.P; s.used = true;
  g.energy = Math.min(P.pool, g.energy + P.pool * f.now);
  if (f.slow) { g.slowLeft += P.pool * f.slow; g.slowRate = g.slowLeft / f.dur; }
  if (f.crash) { g.crashT = 18; g.crashAmt = P.pool * f.crash; }
  if (f.boost) { g.boost = f.boost; g.boostT = f.boostT; }
  if (f.effAmt) { g.effAmt = f.effAmt; g.effT = f.effT; }
  if (g.wall && (f.unwall || g.energy >= P.pool * 0.2)) { g.wall = false; g.ev.push(['unwall']); }
  g.ev.push(['eat', f.id]); return true;
}

export function step(g, dt) {
  const P = g.P, TS = g.ts, VS = g.vs, ZL = g.zl, de = dt * g.ts / 10;
  if (g.st === 'count') {
    g.countT -= dt; const n = Math.ceil(g.countT);
    if (n < g.cn && n <= 3 && n >= 1) { g.cn = n; g.ev.push(['count', n]); }
    if (g.countT <= 0) { g.st = 'run'; g.ev.push(['go']); }
    return;
  }
  if (g.st !== 'run') {
    g.cad += (0 - g.cad) * Math.min(1, dt * 1.6); g.speed = g.cad * P.stride * strideMul(g.cad); g.x += (0 - g.x) * Math.min(1, dt * 2);
    if (g.jt >= 0) { g.jt += dt; if (g.jt >= JT) g.jt = -1; } g.y = jumpY(g.jt);
    for (const r of g.rivals) { if (r.fin) { r.v *= Math.exp(-dt * 0.6); r.dist += r.v * dt * TS; } if (r.jt >= 0) { r.jt += dt; if (r.jt >= JT) r.jt = -1; } r.y = jumpY(r.jt); }
    return;
  }
  g.rt += dt;
  const act = action(g), turbo = g.turboT > 0;
  if (g.rt > g.holdUntil && g.jt < 0) { g.tapCad *= Math.exp(-dt / 0.8); g.streak = Math.max(0, g.streak - dt * 4); }
  g.cad += ((g.wall && !turbo ? Math.min(g.tapCad, 1.7) : g.tapCad) - g.cad) * Math.min(1, dt * 6);
  if (g.cad < 0.03) g.cad = 0;
  const c = g.cad, z = zoneOf(c, P);
  if (z !== g.zone) { g.zone = z; g.ev.push(['zone', z]); }
  const ft = Math.min(1, g.streak / 14);
  g.flow += (ft - g.flow) * Math.min(1, dt * (ft > g.flow ? 1.5 : 3));
  if (g.flow > 0.95 && act) charge(g, dt * 0.012);
  // hills
  const hill = act ? hillAt(g.dist / VS) : 0, hs = hill > 0.05 ? 1 : hill < -0.05 ? -1 : 0;
  if (hs !== g.hill) { g.hill = hs; g.ev.push(['hill', hs]); }
  const hv = 1 - 0.07 * hill;
  let v = c * P.stride * strideMul(c) * (1 + 0.03 * g.flow) * hv;
  if (g.boostT > 0) { v *= 1 + g.boost; g.boostT -= de; }
  // TURBO is one fixed speed, a quarter faster than the fastest yellow pace, however you tap
  if (turbo) { v = (P.g1 + P.yw) * P.stride * 1.25 * hv; g.turboT -= dt; if (g.turboT <= 0) g.ev.push(['turboEnd']); }
  if (g.padT > 0) { v *= 1.16; g.padT -= dt; }
  if (g.stun > 0) { v *= 0.5; g.stun -= dt; }
  if (g.inv > 0) g.inv -= dt;
  if (g.magT > 0) { g.magT -= dt; if (g.magT <= 0) g.ev.push(['magEnd']); }
  // sideways and up
  g.x += (g.lane * LANE - g.x) * Math.min(1, dt * 11);
  if (g.jt >= 0) { g.jt += dt; if (g.jt >= JT) { g.jt = -1; g.ev.push(['land']); } } g.y = jumpY(g.jt);

  if (act) {
    let draft = false;
    for (const r of g.rivals) { const d = r.dist - g.dist; if (!r.fin && d > 4 && d < 45 && Math.abs(r.x - g.x) < 1.6) { draft = true; break; } }
    if (draft !== g.draft) { g.draft = draft; if (draft) g.ev.push(['draft']); }
    let d = drainRate(c, P);
    if (d > 0) { d *= (1 - P.eff) * (1 - g.flow * P.flowEff) * (draft ? 0.85 : 1) * (g.szOn ? 0.4 : 1) * (1 + (hill > 0 ? 0.35 : 0.5) * hill); if (g.effT > 0) d *= 1 - g.effAmt; if (turbo) d = 0; } else d *= P.regen;
    // energy follows the race clock, so a long race still has to be paced
    // the wall: about ten real seconds of slow jogging, whatever the race
    g.effT -= de; if (g.wall) g.energy += P.pool * 0.025 * P.regen * dt; else g.energy -= d * de;
    if (g.slowLeft > 0) { const a = Math.min(g.slowLeft, g.slowRate * de); g.energy += a; g.slowLeft -= a; }
    if (g.crashT > 0) { g.crashT -= de; if (g.crashT <= 0) { g.energy -= g.crashAmt; g.ev.push(['crash']); } }
    g.energy = clamp(g.energy, 0, P.pool);
    if (g.energy <= 0 && !g.wall && !turbo) { g.wall = true; g.walls++; g.ev.push(['wall']); }
    else if (g.wall && g.energy >= P.pool * 0.25) { g.wall = false; g.ev.push(['unwall']); }
  }

  g.speed = v; g.dist += v * dt * TS; g.clock += dt * TS; g.runT += dt; if (z === 'green') g.greenT += dt;
  const km = Math.floor(g.dist / 1000); if (km > g.lastKm) { g.lastKm = km; g.ev.push(['km', km]); }

  if (g.drill) {
    const D = g.drill, t = g.rt;
    if (g.mode === 'end') { const m = 2.62 + 0.28 * Math.sin(t * 0.36) + 0.1 * Math.sin(t * 0.9 + 1); D.lo = m - 0.27; D.hi = m + 0.27; D.label = 'FOLLOW THE BAND'; if (t > 3) { D.tot += dt; if (c >= D.lo && c <= D.hi) D.tin += dt; } }
    else if (g.mode === 'spd') {
      const k = t < 4 ? -1 : Math.floor((t - 4) / 6), sprint = k >= 0 && k % 2 === 0, into = t < 4 ? t : (t - 4) % 6;
      D.lo = sprint ? 3.25 : 1.5; D.hi = sprint ? CMAX : 2.35; const lab = sprint ? 'SPRINT!' : 'JOG';
      if (lab !== D.label) { D.label = lab; g.ev.push(['call', sprint]); }
      if (into > 1.4) { D.tot += dt; if (c >= D.lo && c <= D.hi) D.tin += dt; }
    } else {
      D.label = 'TAP ON THE BEAT'; D.lo = D.hi = 0; let sum = 0, n = 0;
      while (D.bi < D.beats.length && D.beats[D.bi].t < t - 0.24) { if (D.beats[D.bi].q < 0) { D.beats[D.bi].q = 0; D.combo = 0; } D.bi++; }
      for (const b of D.beats) if (b.q >= 0) { sum += b.q; n++; }
      D.tin = sum; D.tot = n;
    }
    D.score = D.tot > 0 ? D.tin / D.tot : 0;
    if (t >= D.dur) { g.st = 'done'; g.fin = g.clock; g.ev.push(['drillEnd']); }
    return;
  }

  // water tables and sprint zones
  if (g.station && g.dist > g.station + 18 * VS) g.station = nextStation(g.station, g);
  if (g.station && !g.stAnn && g.station - g.dist < 60 * VS) { g.stAnn = g.station; g.ev.push(['stationAhead']); }
  if (g.sz) {
    if (!g.szOn && g.dist >= g.sz) { g.szOn = true; g.szT = 0; g.ev.push(['zoneIn']); }
    if (g.szOn) {
      g.szT += dt;
      if (g.dist >= g.sz + ZL) {
        const avg = ZL / (g.szT * TS), score = clamp(Math.round(45 + 55 * (avg / (P.g1 * P.stride) - 1) / 0.3), 0, 100), coins = Math.round(5 + score * 0.25);
        g.coins += coins; g.zoneCoins += coins; g.zoneBest = Math.max(g.zoneBest, score); charge(g, 0.15); g.szOn = false; g.sz = nextZone(g.sz + 1, g); g.ev.push(['zoneOut', score, coins]);
      }
    }
  }
  spawn(g); things(g);

  for (const r of g.rivals) {
    if (r.jt >= 0) { r.jt += dt; if (r.jt >= JT) r.jt = -1; } r.y = jumpY(r.jt);
    if (r.fin) { r.v *= Math.exp(-dt * 0.5); r.dist += r.v * dt * TS; continue; }
    if (g.rt < r.react) continue;
    let m = profile(r.type, r.dist / g.goal, r.k) * (1 + 0.012 * Math.sin(g.rt * r.f + r.ph)) * (1 - 0.07 * hillAt(r.dist / VS));
    if (g.sz && r.dist > g.sz && r.dist < g.sz + ZL) m *= 1.05;
    // keep the race close: rivals far ahead ease off, rivals far behind dig in. gap is in real seconds. It fades out near the finish.
    const gap = (r.dist - g.dist) / (r.base * TS), fd = 1 - smooth(g.goal - 110 * VS, g.goal - 50 * VS, g.dist);
    if (gap > 1.2) m *= 1 - Math.min(0.07, (gap - 1.2) * 0.015) * fd; else if (gap < -1.5) m *= 1 + Math.min(0.04, (-gap - 1.5) * 0.01) * fd;
    r.v = r.base * m * (0.4 + 0.6 * Math.min(1, (g.rt - r.react) / 2.5));
    r.dist += r.v * dt * TS;
    if (r.dist >= g.goal) r.fin = g.clock - (r.dist - g.goal) / r.v;
    // obstacles: jump the hurdles, step around the barriers (only worked out near the player)
    const near = (r.dist - g.dist) / VS;
    if (near > -14 && near < 80) {
      for (const it of g.items) {
        const d = (it.z - r.dist) / VS; if (d < 0.2 || d > 6 || it.s === 3) continue;
        if (it.t === 'H' || (it.t === 'h' && it.l === r.lane)) { if (r.jt < 0 && d < 0.5 + r.v * TS / VS * 0.3) r.jt = 0; }
        else if (it.t === 'b' && it.l === r.lane) { let free = r.lane; for (const l of [0, -1, 1]) if (!g.items.some(o => o.t === 'b' && Math.abs(o.z - it.z) < 2 && o.l === l)) { free = l; if (Math.abs(l - r.lane) <= 1) break; } r.lane = free; }
      }
      r.wand -= dt; if (r.wand <= 0) { r.wand = 5 + ((r.ph * 7 + g.rt) % 7); const l = clamp(r.lane + (((r.ph * 13 + g.rt) % 2) < 1 ? -1 : 1), -1, 1); if (!g.items.some(o => o.t === 'b' && o.l === l && o.z > r.dist && o.z < r.dist + 9 * VS)) r.lane = l; }
    }
  }
  for (const r of g.rivals) {
    let tx = r.lane * LANE + r.off;
    const nudge = (ox, od) => { const dz = (od - r.dist) / VS; if (dz > -0.8 && dz < 2 && Math.abs(ox - tx) < 0.75) tx = ox + (tx >= ox ? 0.85 : -0.85); };
    nudge(g.x, g.dist); for (const o of g.rivals) if (o !== r) nudge(o.x, o.dist);
    r.x += (clamp(tx, -3.4, 3.4) - r.x) * Math.min(1, dt * 3.5);
  }
  let pos = 1, behind = null; for (const r of g.rivals) { if (r.fin || r.dist > g.dist) pos++; else if (!behind || r.dist > behind.dist) behind = r; }
  if (pos !== g.pos) {
    if (pos < g.pos && g.rt > 3) { g.passes += g.pos - pos; if (pos < g.bestPos) { charge(g, 0.06 * (g.bestPos - pos)); g.bestPos = pos; } }
    if (g.rt <= 3) g.bestPos = pos;
    g.ev.push(['pos', pos, g.pos, behind ? behind.name : '']); g.pos = pos;
  }
  if (g.mode === 'race' && !g.kick && g.goal - g.dist < 500) { g.kick = true; g.ev.push(['kick']); }
  if (g.mode === 'free') { g.stillT = c < 0.05 ? g.stillT + dt : 0; if (g.stillT > 6 && g.dist > 300) finishFree(g); }
  if (g.dist >= g.goal) {
    g.fin = g.clock - (g.dist - g.goal) / Math.max(0.5, v); g.st = 'done'; g.cleanBest = Math.max(g.cleanBest, g.dist - g.cleanFrom);
    for (const r of g.rivals) if (!r.fin) r.est = g.clock + (g.goal - r.dist) / r.base;
    g.ev.push(['finish', g.pos]);
  }
}

export function finishFree(g) { if (g.st === 'run' && g.mode === 'free') { g.st = 'done'; g.fin = g.clock; g.cleanBest = Math.max(g.cleanBest, g.dist - g.cleanFrom); g.ev.push(['finish', 0]); } }

// What a finished run pays. xp is given to each stat (or one stat for a drill).
export function reward(g) {
  if (g.mode === 'race') {
    const race = RACES.find(r => r.id === g.raceId), pos = g.pos, prize = race.prize[pos - 1] || Math.round(race.prize[2] * 0.3), road = g.coins * g.cv;
    return {prize, road, coins: prize + road, xp: Math.round(race.km * 5 * (pos <= 3 ? 1.3 : 1)) + 8, medal: pos <= 3 ? pos : 0};
  }
  if (g.mode === 'free') { const km = g.dist / 1000, road = g.coins; return {prize: Math.round(km * 3), road, coins: Math.round(km * 3) + road, xp: Math.round(km * 4), medal: 0}; }
  const s = g.drill.score; return {coins: 0, xp: 0, score: s, stars: s >= 0.85 ? 3 : s >= 0.6 ? 2 : s >= 0.3 ? 1 : 0, medal: 0};
}
export const drillXp = (lvl, score) => Math.round((28 + 6 * lvl) * (0.25 + 0.75 * score));
export function addXp(st, xp) { let ups = 0; st.xp += xp; while (st.lvl < MAXLVL && st.xp >= need(st.lvl)) { st.xp -= need(st.lvl); st.lvl++; ups++; } if (st.lvl >= MAXLVL) st.xp = 0; return ups; }
// What the run did, for the goals.
export const feats = g => ({coins: g.coins, clears: g.clears, passes: g.passes, turbos: g.turbos, clean: g.cleanBest / 1000, zone: g.zoneBest, medal: g.mode === 'race' && g.pos <= 3 ? 1 : 0, km: g.dist / 1000});

export function table(g) {
  const rows = g.rivals.map((r, i) => ({name: r.name, time: r.fin || r.est || 0, you: false, i}));
  rows.push({name: '', time: g.fin, you: true, i: -1});
  return rows.sort((a, b) => a.time - b.time);
}

// Robot player for tests. b = {c: cadence or function, jit, snack, skill: 0 to 1 (0 never steers or jumps)}
export function bot(g, b) {
  if (g.st !== 'run') return;
  const want = typeof b.c === 'function' ? b.c(g) : b.c;
  if (b.next === undefined) { b.next = 0; b.side = 1; b.think = 0; }
  if (g.rt >= b.next) { b.side = 3 - b.side; tap(g, b.side, Math.max(b.next, g.rt - 0.05)); b.next = Math.max(b.next, g.rt - 0.05) + (1 / want) * (1 + (Math.random() - 0.5) * (b.jit || 0)); }
  if (b.snack !== false && g.energy < 0.4 * g.P.pool) { const i = g.snacks.findIndex(s => !s.used); if (i >= 0) eat(g, i); }
  const TS = g.ts, VS = g.vs;
  const sk = b.skill ?? 1; if (sk <= 0 || g.drill) return;
  if (g.turbo >= 1) fire(g);
  if (g.rt < b.think) return; b.think = g.rt + 0.06 + (1 - sk) * 0.3;
  const block = [0, 0, 0], val = [0, 0, 0]; let hur = null;
  for (const it of g.items) {
    if (it.s) continue; const d = (it.z - g.dist) / VS; if (d < -0.4 || d > 13) continue;
    if (it.t === 'b') { if (d < 9) block[it.l + 1] = 1; }
    else if (it.t === 'h' || it.t === 'H') { if ((it.t === 'H' || it.l === g.lane) && d < 7 && (hur === null || d < hur)) hur = d; }
    else if (it.t === 'c') val[it.l + 1] += 1 / (1 + d * 0.15);
    else val[it.l + 1] += it.t === 'p' ? 1.5 : 4;
  }
  let best = g.lane, bv = -1e9;
  for (let l = -1; l <= 1; l++) { const v = (block[l + 1] ? -100 : 0) + val[l + 1] - Math.abs(l - g.lane) * 0.4; if (v > bv) { bv = v; best = l; } }
  if (best !== g.lane && Math.random() < 0.25 + 0.75 * sk) steer(g, Math.sign(best - g.lane));
  if (hur !== null && g.jt < 0 && hur < 0.6 + g.speed * TS / VS * 0.3 && Math.random() < 0.2 + 0.8 * sk) jump(g);
}
