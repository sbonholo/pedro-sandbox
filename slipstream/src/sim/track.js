// A track as pure maths: a closed centre line sampled every STEP metres, with height, half width,
// direction, left normal and curvature at each sample. Also answers "where is this point on the
// road?" quickly, for physics, barriers, scoring and placement. No graphics here.

import { clamp } from '../core/util.js';

export const STEP = 2;

function catmull(p0, p1, p2, p3, t) {
  // Centripetal Catmull-Rom (alpha 0.5) avoids loops and cusps on uneven spacing.
  const d = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-6, 0.5);
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const tt = t1 + (t2 - t1) * t;
  const out = [];
  for (let k = 0; k < p0.length; k++) {
    const A1 = ((t1 - tt) * p0[k] + (tt - t0) * p1[k]) / (t1 - t0);
    const A2 = ((t2 - tt) * p1[k] + (tt - t1) * p2[k]) / (t2 - t1);
    const A3 = ((t3 - tt) * p2[k] + (tt - t2) * p3[k]) / (t3 - t2);
    const B1 = ((t2 - tt) * A1 + (tt - t0) * A2) / (t2 - t0);
    const B2 = ((t3 - tt) * A2 + (tt - t1) * A3) / (t3 - t1);
    out.push(((t2 - tt) * B1 + (tt - t1) * B2) / (t2 - t1));
  }
  return out;
}

export class Track {
  constructor(def) {
    this.def = def;
    const P = def.points;
    const n = P.length;
    // 1. Dense polyline through the control points.
    const dense = [];
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      const segs = Math.max(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.5));
      for (let k = 0; k < segs; k++) dense.push(catmull(p0, p1, p2, p3, k / segs));
    }
    // 2. Resample by arc length.
    const cum = [0];
    for (let i = 1; i <= dense.length; i++) {
      const a = dense[i - 1], b = dense[i % dense.length];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = cum[dense.length];
    const N = Math.round(total / STEP);
    this.N = N;
    this.length = total;
    this.step = total / N;
    const x = (this.x = new Float32Array(N));
    const z = (this.z = new Float32Array(N));
    const y = (this.y = new Float32Array(N));
    const hw = (this.hw = new Float32Array(N));
    let j = 0;
    for (let i = 0; i < N; i++) {
      const s = i * this.step;
      while (cum[j + 1] < s) j++;
      const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
      const a = dense[j], b = dense[(j + 1) % dense.length];
      x[i] = a[0] + (b[0] - a[0]) * t;
      z[i] = a[1] + (b[1] - a[1]) * t;
      y[i] = a[2] + (b[2] - a[2]) * t;
      hw[i] = a[3] + (b[3] - a[3]) * t;
    }
    // 3. Smooth height and width a little more (no sudden steps).
    for (let pass = 0; pass < 6; pass++) {
      const yy = y.slice(), ww = hw.slice();
      for (let i = 0; i < N; i++) {
        let sy = 0, sw = 0;
        for (let k = -4; k <= 4; k++) { const m = (i + k + N) % N; sy += yy[m]; sw += ww[m]; }
        y[i] = sy / 9; hw[i] = sw / 9;
      }
    }
    // 4. Directions, normals, curvature (positive = turning left), slope.
    const fx = (this.fx = new Float32Array(N));
    const fz = (this.fz = new Float32Array(N));
    const curv = (this.curv = new Float32Array(N));
    const slope = (this.slope = new Float32Array(N));
    for (let i = 0; i < N; i++) {
      const a = (i - 1 + N) % N, b = (i + 1) % N;
      const dx = x[b] - x[a], dz = z[b] - z[a];
      const l = Math.hypot(dx, dz) || 1;
      fx[i] = dx / l; fz[i] = dz / l;
      slope[i] = (y[b] - y[a]) / l;
    }
    for (let i = 0; i < N; i++) {
      const a = (i - 2 + N) % N, b = (i + 2) % N;
      // heading change over 4 steps; left turn means forward rotates toward +left (fz, -fx)
      const cross = fx[a] * fz[b] - fz[a] * fx[b];
      const dot = fx[a] * fx[b] + fz[a] * fz[b];
      curv[i] = -Math.atan2(cross, dot) / (4 * this.step);
    }
    // Smoothed curvature for "are we in a corner" questions.
    const cs = (this.curvSmooth = new Float32Array(N));
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = -6; k <= 6; k++) s += curv[(i + k + N) % N];
      cs[i] = s / 13;
    }
    this.tunnels = (def.tunnels || []).map(([a, b]) => [a * total, b * total]);
    this.corners = this.findCorners();
  }

  idx(i) { return ((i % this.N) + this.N) % this.N; }
  lx(i) { return this.fz[i]; }
  lz(i) { return -this.fx[i]; }

  inTunnel(s) {
    s = ((s % this.length) + this.length) % this.length;
    for (const [a, b] of this.tunnels) if (s >= a && s <= b) return true;
    return false;
  }

  /** Corner zones: runs of samples where the road bends tighter than radius 90 m. */
  findCorners() {
    const out = [];
    const th = 1 / 90;
    let start = -1;
    // start scanning at a straight sample so a corner never wraps around index 0 unnoticed
    let s0 = 0;
    for (let i = 0; i < this.N; i++) if (Math.abs(this.curvSmooth[i]) < th * 0.5) { s0 = i; break; }
    for (let k = 0; k <= this.N; k++) {
      const i = (s0 + k) % this.N;
      const on = Math.abs(this.curvSmooth[i]) > th;
      if (on && start < 0) start = i;
      if (!on && start >= 0) {
        const len = ((i - start + this.N) % this.N);
        if (len * this.step > 18) {
          let peak = 0, dir = 0;
          for (let m = 0; m < len; m++) { const c = this.curvSmooth[(start + m) % this.N]; if (Math.abs(c) > Math.abs(peak)) peak = c; dir += c; }
          out.push({ a: start, b: i, len, radius: 1 / Math.abs(peak), dir: Math.sign(dir), id: out.length });
        }
        start = -1;
      }
    }
    // index lookup: corner id for each sample, -1 if none
    this.cornerAt = new Int16Array(this.N).fill(-1);
    for (const c of out) for (let m = 0; m < c.len; m++) this.cornerAt[(c.a + m) % this.N] = c.id;
    return out;
  }

  /**
   * Project a world point onto the centre line. hint is the last known sample index (search
   * near it); pass -1 for a full search. Returns a reusable object (do not keep it).
   */
  project(px, pz, hint = -1, out = this._q || (this._q = {})) {
    const N = this.N;
    let best = -1, bd = Infinity;
    if (hint >= 0) {
      for (let k = -40; k <= 40; k++) {
        const i = (hint + k + N) % N;
        const dx = px - this.x[i], dz = pz - this.z[i];
        const d = dx * dx + dz * dz;
        if (d < bd) { bd = d; best = i; }
      }
    }
    if (best < 0 || bd > 60 * 60) {
      bd = Infinity;
      for (let i = 0; i < N; i++) {
        const dx = px - this.x[i], dz = pz - this.z[i];
        const d = dx * dx + dz * dz;
        if (d < bd) { bd = d; best = i; }
      }
    }
    // refine on the segment toward the better neighbour
    const i = best;
    const fwd = (px - this.x[i]) * this.fx[i] + (pz - this.z[i]) * this.fz[i];
    const j = fwd >= 0 ? (i + 1) % N : (i - 1 + N) % N;
    const ax = this.x[i], az = this.z[i], bx = this.x[j], bz = this.z[j];
    const sx = bx - ax, sz = bz - az;
    const t = clamp(((px - ax) * sx + (pz - az) * sz) / (sx * sx + sz * sz || 1), 0, 1);
    const cx = ax + sx * t, cz = az + sz * t;
    const lo = fwd >= 0 ? i : j;
    const tt = fwd >= 0 ? t : 1 - t;
    const hi = (lo + 1) % N;
    const lfx = this.fx[lo] + (this.fx[hi] - this.fx[lo]) * tt;
    const lfz = this.fz[lo] + (this.fz[hi] - this.fz[lo]) * tt;
    const ll = Math.hypot(lfx, lfz) || 1;
    out.i = best;
    out.lo = lo;
    out.t = tt;
    out.s = (lo + tt) * this.step;
    out.fx = lfx / ll; out.fz = lfz / ll;
    // lateral offset, positive to the left of travel
    out.d = (px - cx) * (out.fz) + (pz - cz) * (-out.fx);
    out.hw = this.hw[lo] + (this.hw[hi] - this.hw[lo]) * tt;
    out.y = this.y[lo] + (this.y[hi] - this.y[lo]) * tt;
    out.slope = this.slope[lo] + (this.slope[hi] - this.slope[lo]) * tt;
    out.curv = this.curvSmooth[lo];
    return out;
  }

  /** Point at distance s along the lap, offset d metres to the left. */
  at(s, d = 0, out = {}) {
    const L = this.length;
    s = ((s % L) + L) % L;
    const f = s / this.step;
    const lo = Math.floor(f) % this.N, hi = (lo + 1) % this.N, t = f - Math.floor(f);
    const fx = this.fx[lo] + (this.fx[hi] - this.fx[lo]) * t;
    const fz = this.fz[lo] + (this.fz[hi] - this.fz[lo]) * t;
    const l = Math.hypot(fx, fz) || 1;
    out.fx = fx / l; out.fz = fz / l;
    out.x = this.x[lo] + (this.x[hi] - this.x[lo]) * t + out.fz * d;
    out.z = this.z[lo] + (this.z[hi] - this.z[lo]) * t - out.fx * d;
    out.y = this.y[lo] + (this.y[hi] - this.y[lo]) * t;
    out.hw = this.hw[lo] + (this.hw[hi] - this.hw[lo]) * t;
    out.heading = Math.atan2(out.fx, out.fz);
    out.i = lo;
    return out;
  }
}
