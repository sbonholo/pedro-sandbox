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
  const FEAT = def.feat, BASE_HW = FEAT.hw || 15; // half width of the road in metres
  const curve = new CatmullRomCurve3(def.ctrl.map((p) => new Vector3(p[0], p[1], p[2])), true, 'centripetal');
  curve.arcLengthDivisions = 8000;
  const L = curve.getLength();
  const n = Math.round(L / 3);
  const ds = L / n;
  const pos = curve.getSpacedPoints(n).slice(0, n);
  const UP = new Vector3(0, 1, 0);

  const T = [], R0 = [], N0 = [];
  for (let i = 0; i < n; i++) {
    const t = pos[(i + 1) % n].clone().sub(pos[(i - 1 + n) % n]).normalize();
    const r = t.clone().cross(UP).normalize();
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

  // Race circuits get grandstands: along the start straight (pit garages on the other side), at the sharpest
  // corners, and where ships land after a jump. i = middle of a 45 metre block, side = -1 left, 1 right.
  const stands = [];
  if (def.gp) {
    for (const m0 of [-130, -82, -34, 14, 62, 110]) stands.push({ i: (Math.round(m0 / ds) + n) % n, side: -1 }, { i: (Math.round(m0 / ds) + n) % n, side: 1, pit: true });
    const block = Math.round(48 / ds), clear = (i) => stands.every((q) => { const g = Math.abs(q.i - i); return Math.min(g, n - g) > block * 2.5; });
    for (const j of jumps) { const i = (j.i1 + Math.round(120 / ds)) % n; if (clear(i)) stands.push({ i, side: 1 }, { i: (i + block) % n, side: 1 }); }
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(k0[b]) - Math.abs(k0[a]));
    let corners = 0;
    for (const i of order) {
      if (corners >= 4 || Math.abs(k0[i]) < 1 / 300) break;
      if (Math.abs(slope[i]) > 0.2 || !clear(i)) continue;
      const side = k0[i] > 0 ? -1 : 1; // the outside of the corner
      stands.push({ i, side }, { i: (i + block) % n, side }); corners++;
    }
  }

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
    checkpoints: [0.25, 0.5, 0.75].map(m),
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
  // Which side of a rock has room to squeeze past.
  for (const rk of feat.rocks) {
    const h = at(hw, rk.s);
    rk.roomL = rk.d - rk.r - -h > 5.2;
    rk.roomR = h - (rk.d + rk.r) > 5.2;
  }

  return {
    id: def.id, name: def.name, def, L, n, ds, pos, T, R, N, kappa, slope, hw, isl, line, roll, feat,
    wrap, delta, at, frame, lift, gap, stands,
    // The gap at s (or null), and the ramp height at s.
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
  for (const j of F.jumps || []) busy.push([j.f - 200 / L, j.f + (j.len + 250) / L]);
  for (const d of F.drops || []) busy.push([d.a - 40 / L, d.b + 90 / L]);
  for (const nr of F.narrow || []) busy.push([nr.a - 0.015, nr.b + 0.015]);
  const used = [];
  const free = (f, gap) => !busy.some(([a, b]) => f > a && f < b) && !used.some((u) => Math.abs(u - f) < gap);
  // On a twisty track there are few gentle stretches, so each round of tries accepts a little more curve.
  const pick = (count, gap, kmax, span) => {
    const out = [];
    for (const relax of def.gp ? [1, 1.5, 2.2, 3.4] : [1, 1.5, 2.2]) {
      for (let i = 0; i < 300 && out.length < count; i++) {
        const f = 0.05 + rnd() * 0.88;
        if (free(f, gap) && maxK(f, span) < kmax * relax) { out.push(f); used.push(f); }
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
  const rocks = pick(def.rocks ?? 8, 0.025 * lenK, 1 / 300, 0.01).map((f, i) => {
    const r = 2.6 + rnd() * 0.8, side = i % 2 ? 1 : -1;
    return { f, d: side * (5.5 + rnd() * 3), r };
  });
  const movers = pick(def.movers ?? 3, 0.022 * lenK, 1 / 300, 0.012).map((f, i) => ({ f, c: 0, amp: 8, w: 0.55 + rnd() * 0.2, ph: i * 2.1, r: 2.3 }));
  const barriers = pick(def.barriers ?? 3, 0.022 * lenK, 1 / 400, 0.012).map((f, i) => ({ f, side: i % 2 ? 1 : -1 }));
  return { pads, recharge, rocks, movers, barriers };
}
