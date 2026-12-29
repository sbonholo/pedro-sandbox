// Pace King: the rules. Pure numbers, no drawing, so robot players can test it.
import {TS, RACES, SHOES, MEALS, SNACKS, DRILLS, NAMES} from './data.js';

export const CMAX = 4.3, CMIN = 1.2, G0 = 2.3, MAXLVL = 30;
export const need = lvl => 30 + 14 * lvl; // xp from lvl to lvl + 1
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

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
  if (c < 1.5) return -1.2;
  if (c < P.g0) return -0.6 + 0.84 * (c - 1.5) / (P.g0 - 1.5);
  if (c <= P.g1) return (0.24 + 0.08 * (c - P.g0) / (P.g1 - P.g0)) * P.green;
  const y = (c - P.g1) / P.yw;
  return y <= 1 ? 0.32 + 1.6 * Math.pow(y, 1.6) : 1.92 + 8 * (c - P.g1 - P.yw);
}
export const zoneOf = (c, P) => c < 1.5 ? 'walk' : c < P.g0 ? 'easy' : c <= P.g1 ? 'green' : c <= P.g1 + P.yw ? 'push' : 'red';

function nextStation(d, g) {
  if (g.mode !== 'race' && g.mode !== 'free') return 0;
  if (g.mode === 'race' && g.goal <= 5000) return d < g.goal / 2 ? g.goal / 2 : 0;
  const n = (Math.floor(d / 5000 + 1e-6) + 1) * 5000;
  return n < g.goal - 800 ? n : 0;
}

const profile = (type, p, k) => type === 'rabbit' ? 1.05 - 0.05 * smooth(0.25, 0.35, p) - 0.045 * smooth(0.55, 0.65, p)
  : type === 'kick' ? 0.988 + 0.082 * smooth(0.82, 0.88, p)
  : type === 'surge' ? 1 + 0.03 * Math.sin(p * 6.283 * k) : 1;

export function newRun(cfg) {
  const {mode, sv} = cfg, race = RACES.find(r => r.id === cfg.raceId), P = derive(sv, cfg.mealId);
  const g = {
    mode, raceId: race ? race.id : '', P, mealId: cfg.mealId || 'toast', seed: cfg.seed || 1,
    st: 'count', countT: 3.7, cn: 9, rt: 0, clock: 0, dist: 0, goal: mode === 'race' ? race.km * 1000 : 1e12,
    cad: 0, tapCad: 0, avgInt: 0.5, lastTapT: -9, lastSide: 0, holdUntil: 0,
    energy: P.pool, wall: false, flow: 0, streak: 0, speed: 0, zone: 'walk', draft: false,
    boostT: 0, boost: 0, effT: 0, effAmt: 0, slowLeft: 0, slowRate: 0, crashT: 0, crashAmt: 0,
    snacks: (cfg.snackIds || []).map(id => ({id, used: false})),
    station: 0, stAnn: false, stOpen: false, stTaken: false,
    rivals: [], pos: 1, lastKm: 0, taps: 0, greenT: 0, runT: 0, walls: 0, waters: 0, kick: false, stillT: 0,
    fin: 0, ev: [], drill: null,
  };
  g.station = nextStation(0, g);
  if (mode === 'race') {
    const rnd = rng(g.seed * 7919 + 13), n = race.field - 1, names = NAMES.slice();
    for (let i = names.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [names[i], names[j]] = [names[j], names[i]]; }
    const hard = 1 + 0.012 * Math.min(5, cfg.golds || 0);
    const lanes = [-1.25, 1.25, -2.5, 2.5, -3.4, 3.4, -0.65, 0.65, -1.9, 1.9, -3, 3];
    for (let i = 0; i < n; i++) {
      const lane = lanes[i % lanes.length];
      g.rivals.push({
        name: names[i], base: race.top * hard * (1 - 0.16 * Math.pow(n > 1 ? i / (n - 1) : 0, 1.3)) * (0.992 + 0.016 * rnd()),
        type: ['even', 'rabbit', 'kick', 'surge'][rnd() * 4 | 0], k: 2 + (rnd() * 3 | 0),
        dist: 0, v: 0, fin: 0, lane, x: lane, zoff: -(Math.floor(i / 4) * 1.15 + rnd() * 0.3 + (i < 4 ? 0 : 0.2)),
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
  return g;
}

// side: 1 left, 2 right. t: the moment of the tap on the run clock.
export function tap(g, side, t = g.rt) {
  if (g.st !== 'run') return;
  if (g.mode === 'rhy') judge(g, side, t);
  const dtp = t - g.lastTapT;
  if (side === g.lastSide && dtp < 0.9) { if (dtp > 0.07) { g.streak = 0; g.ev.push(['wrong', side]); } return; }
  if (dtp < 0.07) return;
  if (dtp > 1.3 || !g.lastSide) g.avgInt = Math.min(Math.max(g.avgInt, 0.3), 0.6);
  else {
    const dev = Math.abs(dtp - g.avgInt) / g.avgInt;
    if (dev < 0.16) g.streak++; else if (dev > 0.32) g.streak = Math.max(0, g.streak - 4);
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

export function grabWater(g) {
  if (g.st !== 'run' || !g.stOpen || g.stTaken) return false;
  g.stTaken = true; g.waters++; g.energy = Math.min(g.P.pool, g.energy + g.P.pool * 0.1);
  if (g.wall) { g.wall = false; g.ev.push(['unwall']); }
  g.ev.push(['water']); return true;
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
  const P = g.P;
  if (g.st === 'count') {
    g.countT -= dt; const n = Math.ceil(g.countT);
    if (n < g.cn && n <= 3 && n >= 1) { g.cn = n; g.ev.push(['count', n]); }
    if (g.countT <= 0) { g.st = 'run'; g.ev.push(['go']); }
    return;
  }
  if (g.st !== 'run') { g.cad += (0 - g.cad) * Math.min(1, dt * 1.6); g.speed = g.cad * P.stride * strideMul(g.cad); for (const r of g.rivals) if (r.fin) { r.v *= Math.exp(-dt * 0.6); r.dist += r.v * dt * TS; } return; }
  g.rt += dt;
  if (g.rt > g.holdUntil) { g.tapCad *= Math.exp(-dt / 0.8); g.streak = Math.max(0, g.streak - dt * 4); }
  g.cad += ((g.wall ? Math.min(g.tapCad, 1.7) : g.tapCad) - g.cad) * Math.min(1, dt * 6);
  if (g.cad < 0.03) g.cad = 0;
  const c = g.cad, z = zoneOf(c, P);
  if (z !== g.zone) { g.zone = z; g.ev.push(['zone', z]); }
  const ft = Math.min(1, g.streak / 14);
  g.flow += (ft - g.flow) * Math.min(1, dt * (ft > g.flow ? 1.5 : 3));
  let v = c * P.stride * strideMul(c) * (1 + 0.025 * g.flow);
  if (g.boostT > 0) { v *= 1 + g.boost; g.boostT -= dt; }

  if (g.mode === 'race' || g.mode === 'free') {
    let draft = false;
    for (const r of g.rivals) { const d = r.dist - g.dist; if (!r.fin && d > 4 && d < 45) { draft = true; break; } }
    if (draft !== g.draft) { g.draft = draft; if (draft) g.ev.push(['draft']); }
    let d = drainRate(c, P);
    if (d > 0) { d *= (1 - P.eff) * (1 - g.flow * P.flowEff) * (draft ? 0.9 : 1); if (g.effT > 0) d *= 1 - g.effAmt; } else d *= P.regen;
    if (g.wall) d = -P.pool * 0.02 * P.regen;
    g.effT -= dt; g.energy -= d * dt;
    if (g.slowLeft > 0) { const a = Math.min(g.slowLeft, g.slowRate * dt); g.energy += a; g.slowLeft -= a; }
    if (g.crashT > 0) { g.crashT -= dt; if (g.crashT <= 0) { g.energy -= g.crashAmt; g.ev.push(['crash']); } }
    g.energy = clamp(g.energy, 0, P.pool);
    if (g.energy <= 0 && !g.wall) { g.wall = true; g.walls++; g.ev.push(['wall']); }
    else if (g.wall && g.energy >= P.pool * 0.22) { g.wall = false; g.ev.push(['unwall']); }
  }

  g.speed = v; g.dist += v * dt * TS; g.clock += dt * TS; g.runT += dt; if (z === 'green') g.greenT += dt;
  const km = Math.floor(g.dist / 1000); if (km > g.lastKm) { g.lastKm = km; g.ev.push(['km', km]); }

  if (g.station) {
    const ds = g.station - g.dist;
    if (!g.stAnn && ds < 400) { g.stAnn = true; g.ev.push(['stationAhead']); }
    if (!g.stOpen && ds < 70 && ds > -130) { g.stOpen = true; g.ev.push(['stationOpen']); }
    if (ds <= -130) { if (!g.stTaken) g.ev.push(['missWater']); g.stOpen = g.stAnn = g.stTaken = false; g.station = nextStation(g.station, g); g.ev.push(['stationClose']); }
  }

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

  for (const r of g.rivals) {
    if (r.fin) { r.v *= Math.exp(-dt * 0.5); r.dist += r.v * dt * TS; continue; }
    if (g.rt < r.react) continue;
    let m = profile(r.type, r.dist / g.goal, r.k) * (1 + 0.012 * Math.sin(g.rt * r.f + r.ph));
    const gap = (r.dist - g.dist) / r.base;
    if (gap > 25) m *= 1 - Math.min(0.03, (gap - 25) * 0.0008); else if (gap < -25) m *= 1 + Math.min(0.03, (-gap - 25) * 0.0008);
    r.v = r.base * m * (0.4 + 0.6 * Math.min(1, (g.rt - r.react) / 2.5));
    r.dist += r.v * dt * TS;
    if (r.dist >= g.goal) r.fin = g.clock - (r.dist - g.goal) / r.v;
  }
  for (const r of g.rivals) {
    let tx = r.lane;
    const near = (ox, od) => { const dz = (od - r.dist) / TS; if (dz > -0.4 && dz < 1.7 && Math.abs(ox - r.x) < 0.8) tx = ox + (r.x >= ox ? 0.95 : -0.95); };
    near(0, g.dist); for (const o of g.rivals) if (o !== r) near(o.x, o.dist);
    r.x += (clamp(tx, -3.5, 3.5) - r.x) * Math.min(1, dt * 1.4);
  }
  let pos = 1; for (const r of g.rivals) if (r.fin || r.dist > g.dist) pos++;
  if (pos !== g.pos) { g.ev.push(['pos', pos, g.pos]); g.pos = pos; }
  if (g.mode === 'race' && !g.kick && g.goal - g.dist < 500) { g.kick = true; g.ev.push(['kick']); }
  if (g.mode === 'free') { g.stillT = c < 0.05 ? g.stillT + dt : 0; if (g.stillT > 6 && g.dist > 300) finishFree(g); }
  if (g.dist >= g.goal) {
    g.fin = g.clock - (g.dist - g.goal) / Math.max(0.5, v); g.st = 'done';
    for (const r of g.rivals) if (!r.fin) r.est = g.clock + (g.goal - r.dist) / r.base;
    g.ev.push(['finish', g.pos]);
  }
}

export function finishFree(g) { if (g.st === 'run' && g.mode === 'free') { g.st = 'done'; g.fin = g.clock; g.ev.push(['finish', 0]); } }

// What a finished run pays. xp is given to each stat (or one stat for a drill).
export function reward(g) {
  if (g.mode === 'race') {
    const race = RACES.find(r => r.id === g.raceId), pos = g.pos;
    return {coins: race.prize[pos - 1] || Math.round(race.prize[2] * 0.3), xp: Math.round(race.km * 5 * (pos <= 3 ? 1.3 : 1)) + 8, medal: pos <= 3 ? pos : 0};
  }
  if (g.mode === 'free') { const km = g.dist / 1000; return {coins: Math.round(km * 9), xp: Math.round(km * 4), medal: 0}; }
  const s = g.drill.score; return {coins: 0, xp: 0, score: s, stars: s >= 0.85 ? 3 : s >= 0.6 ? 2 : s >= 0.3 ? 1 : 0, medal: 0};
}
export const drillXp = (lvl, score) => Math.round((28 + 6 * lvl) * (0.25 + 0.75 * score));
export function addXp(st, xp) { let ups = 0; st.xp += xp; while (st.lvl < MAXLVL && st.xp >= need(st.lvl)) { st.xp -= need(st.lvl); st.lvl++; ups++; } if (st.lvl >= MAXLVL) st.xp = 0; return ups; }

export function table(g) {
  const rows = g.rivals.map(r => ({name: r.name, time: r.fin || r.est || 0, you: false}));
  rows.push({name: '', time: g.fin, you: true});
  return rows.sort((a, b) => a.time - b.time);
}

// Robot player for tests. b = {c: cadence or function, jit, water, snack}
export function bot(g, b) {
  if (g.st !== 'run') return;
  const want = typeof b.c === 'function' ? b.c(g) : b.c;
  if (b.next === undefined) { b.next = 0; b.side = 1; }
  if (g.rt >= b.next) { b.side = 3 - b.side; tap(g, b.side, Math.max(b.next, g.rt - 0.05)); b.next = Math.max(b.next, g.rt - 0.05) + (1 / want) * (1 + (Math.random() - 0.5) * (b.jit || 0)); }
  if (b.water !== false && g.stOpen && !g.stTaken && Math.random() < (b.water || 1)) grabWater(g);
  if (b.snack !== false && g.energy < 0.4 * g.P.pool) { const i = g.snacks.findIndex(s => !s.used); if (i >= 0) eat(g, i); }
}
