// The shape of a track as pure maths (no graphics), so it can be tested in Node. Track definitions are in tracks.js.
// A position on the track is (s, d): s = metres along the lap, d = metres to the right of the centre line.
import { Vector3, CatmullRomCurve3 } from '../three.js';
import { clamp, smooth, TAU, rng } from '../core/util.js';
import { TRACKS, findTrack } from './tracks.js';
export { TRACKS, findTrack };


function blur(src, w, passes) {
  const n = src.length;
  let a = src;
  for (let p = 0; p < passes; p++) {
    const out = new Float32Array(n);
    let sum = 0;
    for (let j = -w; j <= w; j++) sum += a[(j + n) % n];
    for (let i = 0; i < n; i++) {
      out[i] = sum / (2 * w + 1);
      sum += a[(i + w + 1) % n] - a[(i - w + n) % n];
    }
    a = out;
  }
  return a;
}

// id: a track id, or a whole track definition (the builder tries out designs before they have one).
export function buildTrackData(id) {
  const def = (typeof id === 'object' && id) || findTrack(id) || TRACKS[0];
  let FEAT = def.feat; const BASE_HW = FEAT.hw || 15; // half width of the road in metres
  const curve = new CatmullRomCurve3(def.ctrl.map((p) => new Vector3(p[0], p[1], p[2])), true, 'centripetal');
  curve.arcLengthDivisions = 8000;
  const UP = new Vector3(0, 1, 0);
  let L = curve.getLength(), pos = null, side = null;
  if (FEAT.loops && FEAT.loops.length) { const w = addLoops(curve, L, FEAT); L = w.L; pos = w.pos; side = w.side; FEAT = w.feat; }
  const n = pos ? pos.length : Math.round(L / 3);
  const ds = L / n;
  if (!pos) pos = curve.getSpacedPoints(n).slice(0, n);

  const T = [], R0 = [], N0 = [];
  for (let i = 0; i < n; i++) {
    const t = pos[(i + 1) % n].clone().sub(pos[(i - 1 + n) % n]).normalize();
    // Inside a loop the road goes over its own head, so "right" is remembered from where the loop began.
    const r = side && side[i] ? side[i].clone().addScaledVector(t, -side[i].dot(t)).normalize() : t.clone().cross(UP).normalize();
    T.push(t); R0.push(r); N0.push(r.clone().cross(t).normalize());
  }
  const dT = [];
  for (let i = 0; i < n; i++) dT.push(T[(i + 1) % n].clone().sub(T[(i - 1 + n) % n]).multiplyScalar(1 / (2 * ds)));

  // Flat curvature, used for banking and the racing line.
  let k0 = new Float32Array(n);
  for (let i = 0; i < n; i++) k0[i] = dT[i].dot(R0[i]);
  k0 = blur(k0, 5, 2);

  // Roll of the road: banking in turns, plus full corkscrew twists.
  let bank = new Float32Array(n);
  for (let i = 0; i < n; i++) bank[i] = -clamp(k0[i] * 62, -0.44, 0.44);
  bank = blur(bank, 14, 2);
  const roll = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let th = bank[i];
    const s = i * ds;
    for (const tw of FEAT.twists || []) {
      const t = clamp((s - tw.a * L) / ((tw.b - tw.a) * L), 0, 1);
      th += TAU * tw.turns * (t * t * t * (t * (6 * t - 15) + 10));
    }
    roll[i] = th;
  }
  const R = [], N = [];
  for (let i = 0; i < n; i++) {
    const c = Math.cos(roll[i]), sn = Math.sin(roll[i]);
    R.push(R0[i].clone().multiplyScalar(c).addScaledVector(N0[i], sn));
    N.push(N0[i].clone().multiplyScalar(c).addScaledVector(R0[i], -sn));
  }
  let kappa = new Float32Array(n);
  const slope = new Float32Array(n);
  for (let i = 0; i < n; i++) { kappa[i] = dT[i].dot(R[i]); slope[i] = T[i].y; }
  kappa = blur(kappa, 4, 2);

  // Road half width and the island that splits the road in two.
  const ramp = 45;
  const hw = new Float32Array(n), isl = new Float32Array(n);
  const sp = FEAT.split || { a: 2, b: 2.1, hw: BASE_HW, island: 0 };
  for (let i = 0; i < n; i++) {
    const s = i * ds;
    let w = BASE_HW;
    const mix = (a, b, target) => { w += (target - BASE_HW) * smooth(a * L - ramp, a * L, s) * (1 - smooth(b * L, b * L + ramp, s)); };
    for (const nr of FEAT.narrow || []) mix(nr.a, nr.b, nr.hw);
    mix(sp.a, sp.b, sp.hw);
    hw[i] = w;
    const iw = sp.island * smooth(sp.a * L + 20, sp.a * L + 62, s) * (1 - smooth(sp.b * L - 62, sp.b * L - 20, s));
    isl[i] = iw < 0.05 ? 0 : iw;
  }

  // Gaps in the road. Each one has a ramp before it (lift = how far the road rises above its own line, in metres)
  // and a stretch with no road at all (gap = 1).
  const RAMP = 36, LIP = 2.6;
  const jumps = (FEAT.jumps || []).map((j) => {
    const i0 = Math.round((j.f * L) / ds), i1 = i0 + Math.round(j.len / ds);
    const up = j.up, g = j.g;
    return { i0, i1, s0: i0 * ds, s1: i1 * ds, up, g, dur: (up + Math.sqrt(up * up + 2 * g * LIP)) / g };
  });
  const lift = new Float32Array(n), gap = new Uint8Array(n);
  for (const j of jumps) {
    for (let i = j.i0 - Math.round(RAMP / ds); i <= j.i0; i++) { const t = 1 - ((j.i0 - i) * ds) / RAMP; lift[(i + n) % n] = LIP * t * t; }
    for (let i = j.i0; i < j.i1; i++) gap[i % n] = 1;
  }

  // Racing line for the AI: drift toward the inside of the turn that is coming.
  let line = new Float32Array(n);
  for (let i = 0; i < n; i++) line[i] = clamp(k0[(i + 14) % n] * 2600, -1, 1) * (hw[i] - 5);
  line = blur(line, 24, 2);

  const wrap = (s) => ((s % L) + L) % L;
  const delta = (a, b) => { let x = (a - b) % L; if (x > L / 2) x -= L; else if (x < -L / 2) x += L; return x; };
  const at = (arr, s) => {
    const u = wrap(s) / ds, i0 = Math.floor(u) % n, t = u - Math.floor(u);
    return arr[i0] + (arr[(i0 + 1) % n] - arr[i0]) * t;
  };
  const frame = (s, P, t, r, nn) => {
    const u = wrap(s) / ds, i0 = Math.floor(u) % n, i1 = (i0 + 1) % n, f = u - Math.floor(u);
    if (P) P.lerpVectors(pos[i0], pos[i1], f);
    if (t) t.lerpVectors(T[i0], T[i1], f).normalize();
    if (r) r.lerpVectors(R[i0], R[i1], f).normalize();
    if (nn) nn.lerpVectors(N[i0], N[i1], f).normalize();
  };

  const m = (f) => f * L;
  const auto = def.auto ? autoFeatures(def, L, n, ds, k0, hw) : {};
  const F = { ...auto, ...Object.fromEntries(Object.entries(FEAT).filter(([, v]) => v != null)) };
  const feat = {
    twists: (FEAT.twists || []).map((t) => ({ s0: m(t.a), s1: m(t.b) })),
    split: FEAT.split ? { s0: m(sp.a), s1: m(sp.b) } : null,
    bridge: FEAT.bridge ? { s0: m(FEAT.bridge.a), s1: m(FEAT.bridge.b) } : null,
    jumps,
    loops: (FEAT.loops || []).map((l) => ({ s0: m(l.a), s1: m(l.b) })),
    checkpoints: [0.25, 0.5, 0.75].map((f) => { const l = (FEAT.loops || []).find((q) => f > q.a - 20 / L && f < q.b + 20 / L); return m(l ? l.b + 40 / L : f); }),
    drops: (FEAT.drops || (FEAT.plunge ? [FEAT.plunge] : [])).map((d) => ({ s0: m(d.a), s1: m(d.b) })),
    pads: [...F.pads, ...(FEAT.addPads || [])].map((p) => ({ s0: m(p.f), s1: m(p.f) + 18, d0: p.d - 3.6, d1: p.d + 3.6 })),
    recharge: F.recharge.map((p) => ({ s0: m(p.a), s1: m(p.b), d0: p.d0, d1: p.d1 })),
    rocks: F.rocks.map((p) => ({ s: m(p.f), d: p.d, r: p.r })),
    movers: F.movers.map((p) => ({ s: m(p.f), c: p.c, amp: p.amp, w: p.w, ph: p.ph, r: p.r })),
    barriers: F.barriers.map((p) => {
      const h = at(hw, m(p.f));
      return { s: m(p.f), side: p.side, d0: p.side < 0 ? -h : 3, d1: p.side < 0 ? -3 : h };
    }),
  };
  // Nothing to crash into inside a loop, or just before and after it.
  const off = (s, e) => !feat.loops.some((l) => e > l.s0 - 45 && s < l.s1 + 45);
  for (const k of ['rocks', 'movers', 'barriers']) feat[k] = feat[k].filter((q) => off(q.s, q.s));
  for (const k of ['pads', 'recharge']) feat[k] = feat[k].filter((q) => off(q.s0, q.s1));
  feat.tunnels = placeTunnels(feat, L, delta);
  feat.stars = placeStars(def, feat, L, wrap, delta, (s) => at(hw, s), (s) => at(isl, s));
  // Which side of a rock has room to squeeze past.
  for (const rk of feat.rocks) {
    const h = at(hw, rk.s);
    rk.roomL = rk.d - rk.r - -h > 5.2;
    rk.roomR = h - (rk.d + rk.r) > 5.2;
  }

  return {
    id: def.id, name: def.name, def, L, n, ds, pos, T, R, N, kappa, slope, hw, isl, line, roll, feat,
    wrap, delta, at, frame, lift, gap,
    // The gap at s (or null), and the ramp height at s.
    loopAt: (s) => { for (const l of feat.loops) if (s > l.s0 && s < l.s1) return l; return null; },
    gapAt: (s) => { for (const j of jumps) if (s > j.s0 && s < j.s1) return j; return null; },
    liftAt: (s) => { for (const j of jumps) if (s <= j.s0 && s > j.s0 - RAMP) { const t = 1 - (j.s0 - s) / RAMP; return LIP * t * t; } return 0; },
    kappaAt: (s) => at(kappa, s),
    hwAt: (s) => at(hw, s),
    islandAt: (s) => at(isl, s),
    lineAt: (s) => at(line, s),
    slopeAt: (s) => at(slope, s),
    moverD: (mv, time) => mv.c + mv.amp * Math.sin(mv.w * time + mv.ph),
    // Start grid: two columns behind the line. k = 0 is pole position.
    grid: (k) => ({ dist: -(12 + Math.floor(k / 2) * 11 + (k % 2) * 5.5), d: k % 2 ? 5 : -5 }),
    index: (s) => Math.round(wrap(s) / ds) % n,
  };
}

// Loop-the-loops. FEAT.loops = [{ f, r, side }]: f = where it starts (fraction of the lap without loops), r = radius
// at the top in metres. The road swings 24 m to one side, goes over, comes down 24 m on the other side and swings back,
// so the way in and the way out never touch. Every other feature moves along to keep its place on the road.
const SWING = 24, APPROACH = 122;
function addLoops(curve, L0, FEAT) {
  const n0 = Math.round(L0), base = curve.getSpacedPoints(n0).slice(0, n0), B = (i) => base[((i % n0) + n0) % n0];
  const UP = new Vector3(0, 1, 0), tan = (i) => B(i + 2).clone().sub(B(i - 2)).normalize(), rgt = (i) => tan(i).cross(UP).normalize();
  const quint = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
  const list = FEAT.loops.map((l) => {
    // The shape from the side: the bend tightens and opens gently, so it is a teardrop, not a circle.
    const r = l.r || 50, len = Math.round((Math.PI * 2 * r) / 0.8), pts = []; let a = 0, x = 0, y = 0, area = 0;
    const kap = (u) => Math.min(1, u / 0.2, (1 - u) / 0.2);
    for (let j = 0; j < len; j++) area += kap((j + 0.5) / len);
    for (let j = 0; j <= len; j++) { pts.push([x, y]); a += (kap((j + 0.5) / len) / area) * Math.PI * 2; x += Math.cos(a); y += Math.sin(a); }
    const X = pts[len][0], i0 = Math.round(l.f * n0);
    return { i0, i1: i0 + Math.max(2, Math.round(X)), pts, len, X, Y: pts[len][1], g: l.side || 1 };
  }).sort((p, q) => p.i0 - q.i0);
  const P = [], side = [], cum = new Float32Array(n0 + 1), marks = []; let total = 0;
  const put = (p, s) => { if (P.length) total += p.distanceTo(P[P.length - 1]); P.push(p); side.push(s); };
  let i = 0;
  while (i < n0) {
    const l = list.find((q) => q.i0 === i);
    if (l) {
      const t = tan(i), r0 = rgt(i), r1 = rgt(l.i1), up = r0.clone().cross(t).normalize(), A = B(i), C = B(l.i1);
      const miss = C.clone().sub(A.clone().addScaledVector(t, l.X).addScaledVector(up, l.Y)), start = P.length;
      for (let j = 0; j <= l.len; j++) {
        const u = j / l.len, e = quint(u), r = r0.clone().lerp(r1, e).normalize();
        put(A.clone().addScaledVector(t, l.pts[j][0]).addScaledVector(up, l.pts[j][1]).addScaledVector(miss, e).addScaledVector(r, l.g * SWING * (2 * e - 1)), r);
        if (j === 0) l.s0 = total;
      }
      l.s1 = total; marks.push(l);
      for (let k = i; k <= Math.min(l.i1, n0); k++) cum[k] = total;
      i = l.i1 + 1; continue;
    }
    let off = 0;
    for (const q of list) {
      if (i < q.i0 && i > q.i0 - APPROACH) off -= q.g * SWING * quint((i - q.i0 + APPROACH) / APPROACH);
      if (i > q.i1 && i < q.i1 + APPROACH) off += q.g * SWING * (1 - quint((i - q.i1) / APPROACH));
    }
    put(off ? B(i).clone().addScaledVector(rgt(i), off) : B(i), null); cum[i] = total; i++;
  }
  const L = total + P[P.length - 1].distanceTo(P[0]); cum[n0] = L;
  // Even steps of about 3 metres.
  const n = Math.round(L / 3), pos = [], out = []; let k = 0, d = 0, seg = P[1].distanceTo(P[0]);
  for (let j = 0; j < n; j++) {
    const s = (j / n) * L;
    while (d + seg < s) { d += seg; k++; seg = P[(k + 1) % P.length].distanceTo(P[k % P.length]); }
    pos.push(P[k % P.length].clone().lerp(P[(k + 1) % P.length], (s - d) / seg)); out.push(side[k % P.length] || null);
  }
  const F = (f) => { const u = clamp(f, 0, 1) * n0, a = Math.min(n0 - 1, Math.floor(u)); return (cum[a] + (cum[a + 1] - cum[a]) * (u - a)) / L; };
  const feat = {};
  for (const key in FEAT) {
    const move = (o) => { const c = { ...o }; for (const w of ['f', 'a', 'b']) if (typeof c[w] === 'number') c[w] = F(c[w]); return c; };
    const v = FEAT[key];
    feat[key] = key === 'loops' ? marks.map((l) => ({ a: l.s0 / L, b: l.s1 / L })) : Array.isArray(v) ? v.map(move) : v && typeof v === 'object' ? move(v) : v;
  }
  return { L, pos, side: out, feat };
}

// Neon tunnels: up to three stretches with rings of light round the road, away from flights and loops.
function placeTunnels(feat, L, delta) {
  const out = [], len = 240;
  const clear = (s) => [...feat.jumps.map((j) => [j.s0 - 130, j.s1 + 330]), ...feat.loops.map((l) => [l.s0 - 60, l.s1 + 60]), ...(feat.split ? [[feat.split.s0 - 60, feat.split.s1 + 60]] : []), ...feat.drops.map((d) => [d.s0 - 80, d.s0 + 60])]
    .every(([a, b]) => s + len < a || s > b);
  for (const want of [0.12, 0.42, 0.7]) {
    for (let k = 0; k < 14; k++) {
      const s = want * L + k * 0.02 * L;
      if (s + len > L - 120 || out.some((t) => s < t.s1 + 300)) break;
      if (clear(s)) { out.push({ s0: s, s1: s + len }); break; }
    }
  }
  return out;
}

// Star trails to collect. g = which trail a star belongs to; take a whole trail for a free burst of speed.
function placeStars(def, feat, L, wrap, delta, hwAt, islAt) {
  const rnd = rng((def.seed || 7) * 31 + 5), out = [];
  const bad = (s, d) => Math.abs(d) > hwAt(s) - 3 || (islAt(s) > 0 && Math.abs(d) < islAt(s) + 2.6)
    || feat.jumps.some((j) => s > j.s0 - 45 && s < j.s1 + 60)
    || feat.rocks.some((q) => Math.abs(delta(q.s, s)) < q.r + 9 && Math.abs(q.d - d) < q.r + 3.4)
    || feat.movers.some((q) => Math.abs(delta(q.s, s)) < 12)
    || feat.barriers.some((q) => Math.abs(delta(q.s, s)) < 16 && d > q.d0 - 3 && d < q.d1 + 3);
  let g = 0;
  const trail = (s0, gap, count) => {
    for (let k = 0; k < 10; k++) {
      const w = hwAt(s0) - 4, c = (rnd() * 2 - 1) * w * 0.5, amp = (rnd() * 2 - 1) * w * 0.55, turns = 0.5 + rnd() * 0.6, list = [];
      for (let i = 0; i < count; i++) list.push({ s: wrap(s0 + i * gap), d: c + amp * Math.sin((i / (count - 1)) * 6.283 * turns), g });
      if (list.every((q) => !bad(q.s, q.d))) { out.push(...list); g++; return; }
    }
  };
  for (const l of feat.loops) trail(l.s0 + (l.s1 - l.s0) * 0.12, (l.s1 - l.s0) * 0.76 / 9, 10);
  const step = Math.max(520, L / 13);
  for (let s = 260; s < L - 260; s += step) {
    const a = s + rnd() * step * 0.4;
    if (feat.loops.every((l) => a + 120 < l.s0 || a > l.s1 + 40)) trail(a, 15, 8);
  }
  return out;
}

// Places pads, recharge strips, rocks, drifting debris and energy curtains on a track that does not list them.
// Hazards go on gentle stretches only, never near the start, a twist, the split or the bridge, and always
// leave a clear lane. Seeded, so the track is the same on every device.
function autoFeatures(def, L, n, ds, k0, hw) {
  const rnd = rng(def.seed || 7);
  const kAt = (f) => Math.abs(k0[Math.round(f * n) % n]);
  const maxK = (f, span) => { let k = 0; for (let g = f - span; g <= f + span; g += 0.002) k = Math.max(k, kAt(((g % 1) + 1) % 1)); return k; };
  const hwAt = (f) => hw[Math.round(f * n) % n];
  const busy = [[0.94, 1.0], [0.0, 0.045], [0.245, 0.258], [0.495, 0.508], [0.745, 0.758]];
  const F = def.feat;
  for (const t of F.twists || []) busy.push([t.a - 0.015, t.b + 0.015]);
  if (F.split) busy.push([F.split.a - 0.02, F.split.b + 0.01]);
  if (F.bridge) busy.push([F.bridge.a - 0.01, F.bridge.b + 0.01]);
  for (const l of F.loops || []) busy.push([l.a - 60 / L, l.b + 60 / L]);
  for (const j of F.jumps || []) busy.push([j.f - 200 / L, j.f + (j.len + (def.level ? 150 : 250)) / L]);
  // On levels there can be things to dodge on the way down a drop, once you have seen over the edge.
  for (const d of F.drops || []) if (def.level > 3) busy.push([d.a - 40 / L, d.a + (d.b - d.a) * 0.45], [d.b - 20 / L, d.b + 60 / L]); else busy.push([d.a - 40 / L, d.b + 90 / L]);
  for (const nr of F.narrow || []) busy.push([nr.a - 0.015, nr.b + 0.015]);
  const used = [];
  const free = (f, gap) => !busy.some(([a, b]) => f > a && f < b) && !used.some((u) => Math.abs(u - f) < gap);
  // On a twisty track there are few gentle stretches, so each round of tries accepts a little more curve.
  const pick = (count, gap, kmax, span) => {
    const out = [];
    for (const relax of def.level ? [1, 1.5, 2.2, 3.4] : [1, 1.5, 2.2]) {
      for (let i = 0; i < 300 && out.length < count; i++) {
        const f = 0.05 + rnd() * 0.88;
        if (free(f, relax > 2 ? gap * 0.7 : gap) && maxK(f, span) < kmax * relax) { out.push(f); used.push(f); }
      }
    }
    return out.sort((a, b) => a - b);
  };
  const lenK = 5000 / L; // keep spacing in metres roughly the same on long and short tracks
  const pads = pick(7, 0.035 * lenK, 1 / 450, 0.012).map((f, i) => ({ f, d: [0, -6, 6, -4, 4, 0, -7][i % 7] }));
  const recharge = pick(3, 0.05 * lenK, 1 / 500, 0.015).map((f, i) => {
    const side = i % 2 ? 1 : -1, h = hwAt(f);
    return { a: f, b: f + 85 / L, d0: side < 0 ? -h + 2 : 2, d1: side < 0 ? -2 : h - 2 };
  });
  // Levels have little free road: place the special obstacles first, then fill up with rocks.
  const spots = def.level ? { m: pick(def.movers, 0.022 * lenK, 1 / 300, 0.012), b: pick(def.barriers, 0.022 * lenK, 1 / 400, 0.012) } : null;
  const rocks = pick(def.rocks ?? 8, 0.025 * lenK, 1 / 300, 0.01).map((f, i) => {
    const r = 2.6 + rnd() * 0.8, side = i % 2 ? 1 : -1;
    return { f, d: side * (5.5 + rnd() * 3), r };
  });
  const movers = (spots ? spots.m : pick(def.movers ?? 3, 0.022 * lenK, 1 / 300, 0.012)).map((f, i) => ({ f, c: 0, amp: 8, w: (0.55 + rnd() * 0.2) * (def.pace || 1), ph: i * 2.1, r: 2.3 }));
  const barriers = (spots ? spots.b : pick(def.barriers ?? 3, 0.022 * lenK, 1 / 400, 0.012)).map((f, i) => ({ f, side: i % 2 ? 1 : -1 }));
  return { pads, recharge, rocks, movers, barriers };
}
