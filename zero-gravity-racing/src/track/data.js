// Asteroid Highway: the shape of the track as pure maths (no graphics), so it can be tested in Node.
// A position on the track is (s, d): s = metres along the lap, d = metres to the right of the centre line.
import { Vector3, CatmullRomCurve3 } from '../three.js';
import { clamp, smooth, TAU } from '../core/util.js';

export const TRACK_NAME = 'Asteroid Highway';
const BASE_HW = 15; // half width of the road in metres

// Control points of the closed loop, in metres (x, height, z).
const CTRL = [
  [0, 0, 0], [360, 0, 0], [720, 14, -30], [1010, 70, -190], [1120, 120, -470],
  [1010, 100, -740], [760, 40, -850], [520, -30, -760], [420, -70, -540], [200, -60, -420],
  [-20, -30, -560], [-250, 20, -540], [-450, 70, -680], [-700, 100, -760], [-900, 80, -560],
  [-880, 40, -300], [-720, 10, -90], [-440, 0, 0],
];

// Everything on the track, placed by fraction of a lap (0..1).
const FEAT = {
  twists: [{ a: 0.04, b: 0.1, turns: 1 }],
  narrow: [{ a: 0.655, b: 0.715, hw: 9.5 }],
  split: { a: 0.262, b: 0.348, hw: 22, island: 2.6 },
  bridge: { a: 0.43, b: 0.47 },
  checkpoints: [0.25, 0.5, 0.75],
  pads: [
    { f: 0.018, d: 0 }, { f: 0.118, d: -6 }, { f: 0.198, d: -5 }, { f: 0.288, d: -12 }, { f: 0.318, d: -12 },
    { f: 0.79, d: -4 }, { f: 0.865, d: 6 }, { f: 0.955, d: -5 },
  ],
  recharge: [
    { a: 0.15, b: 0.168, d0: -11, d1: -3 }, { a: 0.28, b: 0.33, d0: 7, d1: 17 },
    { a: 0.9, b: 0.918, d0: 2, d1: 11 },
  ],
  rocks: [
    { f: 0.135, d: 8, r: 3 }, { f: 0.185, d: 9, r: 3.2 }, { f: 0.24, d: 7, r: 2.6 },
    { f: 0.62, d: 6, r: 3.2 }, { f: 0.775, d: 7, r: 3 }, { f: 0.8, d: 9.5, r: 2.6 },
    { f: 0.845, d: 6, r: 3.4 }, { f: 0.893, d: -8, r: 3 }, { f: 0.975, d: 8, r: 2.8 },
  ],
  movers: [
    { f: 0.218, c: 0, amp: 8.5, w: 0.6, ph: 0.4, r: 2.3 }, { f: 0.636, c: 0, amp: 8, w: 0.7, ph: 2.1, r: 2.2 },
    { f: 0.822, c: 0, amp: 9, w: 0.55, ph: 4.0, r: 2.4 },
  ],
  barriers: [
    { f: 0.372, side: -1 }, { f: 0.398, side: 1 }, { f: 0.745, side: 1 }, { f: 0.938, side: 1 },
  ],
};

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

export function buildTrackData() {
  const curve = new CatmullRomCurve3(CTRL.map((p) => new Vector3(p[0], p[1], p[2])), true, 'centripetal');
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
    for (const tw of FEAT.twists) {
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
  const sp = FEAT.split;
  for (let i = 0; i < n; i++) {
    const s = i * ds;
    let w = BASE_HW;
    const mix = (a, b, target) => { w += (target - BASE_HW) * smooth(a * L - ramp, a * L, s) * (1 - smooth(b * L, b * L + ramp, s)); };
    for (const nr of FEAT.narrow) mix(nr.a, nr.b, nr.hw);
    mix(sp.a, sp.b, sp.hw);
    hw[i] = w;
    const iw = sp.island * smooth(sp.a * L + 20, sp.a * L + 62, s) * (1 - smooth(sp.b * L - 62, sp.b * L - 20, s));
    isl[i] = iw < 0.05 ? 0 : iw;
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
  const feat = {
    twists: FEAT.twists.map((t) => ({ s0: m(t.a), s1: m(t.b) })),
    split: { s0: m(sp.a), s1: m(sp.b) },
    bridge: { s0: m(FEAT.bridge.a), s1: m(FEAT.bridge.b) },
    checkpoints: FEAT.checkpoints.map(m),
    pads: FEAT.pads.map((p) => ({ s0: m(p.f), s1: m(p.f) + 18, d0: p.d - 3.6, d1: p.d + 3.6 })),
    recharge: FEAT.recharge.map((p) => ({ s0: m(p.a), s1: m(p.b), d0: p.d0, d1: p.d1 })),
    rocks: FEAT.rocks.map((p) => ({ s: m(p.f), d: p.d, r: p.r })),
    movers: FEAT.movers.map((p) => ({ s: m(p.f), c: p.c, amp: p.amp, w: p.w, ph: p.ph, r: p.r })),
    barriers: FEAT.barriers.map((p) => {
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
    name: TRACK_NAME, L, n, ds, pos, T, R, N, kappa, slope, hw, isl, line, roll, feat,
    wrap, delta, at, frame,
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
