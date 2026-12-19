// Procedural tree generator: trunk with root flare & buttress lobes, recursive branches, leaf-cluster cards
import * as THREE from 'three';
import { rng } from './noise.js';

const UP = new THREE.Vector3(0, 1, 0);
const tmp = new THREE.Vector3();

class Buf {
  constructor() { this.p = []; this.n = []; this.uv = []; this.w = []; this.ph = []; this.i = []; }
  get count() { return this.p.length / 3; }
  geometry(withPh) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(this.w, 1));
    if (withPh) g.setAttribute('aPh', new THREE.Float32BufferAttribute(this.ph, 1));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

function perp(d) {
  const a = Math.abs(d.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0);
  return new THREE.Vector3().crossVectors(d, a).normalize();
}

// Tube along pts with radii; rmod(theta, i) multiplies radius (buttress lobes)
export function tube(B, pts, radii, radial, uRep, ws, rmod, vScale = 2.4) {
  const n = pts.length, base = B.count;
  const T = [], N = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    T.push(new THREE.Vector3().subVectors(b, a).normalize());
  }
  N[0] = perp(T[0]);
  for (let i = 1; i < n; i++) {
    const axis = new THREE.Vector3().crossVectors(T[i - 1], T[i]);
    const s = axis.length();
    N[i] = N[i - 1].clone();
    if (s > 1e-6) { axis.divideScalar(s); N[i].applyAxisAngle(axis, Math.asin(Math.min(1, s))); }
    N[i].addScaledVector(T[i], -N[i].dot(T[i])).normalize();
  }
  let v = 0;
  for (let i = 0; i < n; i++) {
    if (i) v += pts[i].distanceTo(pts[i - 1]);
    const Bn = new THREE.Vector3().crossVectors(T[i], N[i]);
    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const dx = N[i].x * c + Bn.x * s, dy = N[i].y * c + Bn.y * s, dz = N[i].z * c + Bn.z * s;
      const r = radii[i] * (rmod ? rmod(th, i) : 1);
      B.p.push(pts[i].x + dx * r, pts[i].y + dy * r, pts[i].z + dz * r);
      B.n.push(dx, dy, dz);
      B.uv.push((j / radial) * uRep, v / vScale);
      B.w.push(ws[i]); B.ph.push(0);
    }
  }
  const R = radial + 1;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
    const a = base + i * R + j, b = a + R;
    B.i.push(a, b, a + 1, b, b + 1, a + 1);
  }
}

export const PRESETS = {
  oak: { H: [19, 24], R0: [0.55, 0.75], crown: 0.3, children: [8, 5, 4], angle: [1.0, 0.8, 0.75], lenRatio: [0.48, 0.5, 0.45],
    lenTaper: 0.55, radRatio: [0.62, 0.55, 0.5], tropism: [0.03, 0.05, 0.06], wiggle: [0.035, 0.12, 0.18, 0.22], droop: [0, 0.06, 0.05],
    leafDen: [0, 0, 1.1, 2.4], leafSize: 1.35, radial: [22, 10, 6], lobes: 5, roots: 6, lean: 0.06 },
  beech: { H: [25, 31], R0: [0.42, 0.56], crown: 0.48, children: [9, 5, 4], angle: [0.72, 0.75, 0.7], lenRatio: [0.33, 0.5, 0.45],
    lenTaper: 0.6, radRatio: [0.55, 0.55, 0.5], tropism: [0.015, 0.07, 0.06], wiggle: [0.02, 0.09, 0.15, 0.2], droop: [0, 0.03, 0.05],
    leafDen: [0, 0, 1.0, 2.3], leafSize: 1.25, radial: [20, 9, 6], lobes: 4, roots: 5, lean: 0.03 },
  young: { H: [11, 16], R0: [0.16, 0.25], crown: 0.38, children: [7, 4, 3], angle: [0.85, 0.75, 0.65], lenRatio: [0.38, 0.5, 0.45],
    lenTaper: 0.5, radRatio: [0.55, 0.55, 0.5], tropism: [0.02, 0.06, 0.05], wiggle: [0.04, 0.12, 0.18, 0.2], droop: [0, 0.04, 0.04],
    leafDen: [0, 0, 1.6, 2.6], leafSize: 1.05, radial: [14, 7, 5], lobes: 3, roots: 3, lean: 0.07 },
  bush: { H: [0.4, 0.5], R0: [0.05, 0.07], crown: 0.0, children: [7, 4, 3], angle: [0.42, 0.85, 0.75], lenRatio: [7.0, 0.5, 0.45], absLen: [2.4, 3.8],
    lenTaper: 0.2, radRatio: [0.9, 0.5, 0.5], tropism: [0.02, 0.05, 0.05], wiggle: [0.05, 0.14, 0.2, 0.2], droop: [0, 0.08, 0.05],
    leafDen: [0, 1.4, 2.6, 3.4], leafSize: 0.62, radial: [6, 5, 4], lobes: 0, roots: 0, lean: 0.0 },
};

const LOD = [
  { radial: 1, leafDen: 1, leafSize: 1, tube: 2 },
  { radial: 0.5, leafDen: 0.42, leafSize: 1.5, tube: 2 },
  { radial: 0.34, leafDen: 0.16, leafSize: 2.3, tube: 1 },
];

export function makeTree(kind, seed, lodLevel = 0) {
  const P = PRESETS[kind], L = LOD[lodLevel];
  const r = rng(seed), rl = rng(seed * 7 + 3);
  const bark = new Buf(), leaves = new Buf();
  const H = r.range(...P.H), R0 = r.range(...P.R0);
  const lobePh = r() * 6.28;
  const anchors = [];
  const randUnit = (rr) => tmp.set(rr() * 2 - 1, rr() * 2 - 1, rr() * 2 - 1).normalize().clone();
  const rad = (lvl) => Math.max(3, Math.round(P.radial[Math.min(lvl, 2)] * L.radial));

  function grow(start, dir, len, rad0, level, w0) {
    const segLen = [0.5, 0.45, 0.32, 0.22][level];
    const n = Math.max(3, Math.ceil(len / segLen));
    const pts = [start.clone()], radii = [], ws = [];
    const d = dir.clone(), p = start.clone();
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      d.addScaledVector(UP, P.tropism[Math.min(level, 2)]);
      d.addScaledVector(randUnit(r), P.wiggle[level]);
      d.y -= (P.droop[Math.min(level, 2)] || 0) * t;
      d.normalize();
      p.addScaledVector(d, len / n);
      pts.push(p.clone());
    }
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (level === 0) {
        radii.push(Math.max(0.02, rad0 * Math.pow(1 - t * 0.92, 1.15)) + rad0 * 0.85 * Math.exp(-(pts[i].y + 0.6) / 0.8));
      } else radii.push(Math.max(0.006, rad0 * Math.pow(1 - t * 0.88, 1.2)));
      ws.push(level === 0 ? Math.pow(t, 2) * 0.15 : w0 + t * (0.25 + level * 0.15));
    }
    if (level <= L.tube) {
      const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
      const uRep = Math.max(1, Math.round((2 * Math.PI * meanR) / 1.1));
      const rmod = level === 0 && P.lobes ? (th, i) => {
        const hgt = pts[i].y + 0.6;
        return 1 + 0.55 * Math.exp(-hgt / 0.9) * Math.pow(Math.max(0, Math.sin(P.lobes * th + lobePh)), 2) + 0.03 * Math.sin(th * 11 + i);
      } : null;
      tube(bark, pts, radii, rad(level), uRep, ws, rmod);
    }
    // leaves along branch
    const den = P.leafDen[level] * L.leafDen;
    if (den > 0) {
      const cnt = Math.round(len * den + rl());
      for (let k = 0; k < cnt; k++) {
        const t = 0.3 + 0.7 * rl();
        const fi = t * n, i0 = Math.floor(fi), i1 = Math.min(n, i0 + 1);
        const pos = pts[i0].clone().lerp(pts[i1], fi - i0);
        anchors.push({ p: pos, d: dir.clone(), w: w0 + t * 0.6 });
      }
    }
    // children
    if (level < 3) {
      const nc = P.children[level];
      const a = perp(dir), b = new THREE.Vector3().crossVectors(dir, a);
      const startT = level === 0 ? P.crown : 0.18;
      for (let k = 0; k < nc; k++) {
        const t = startT + (0.97 - startT) * ((k + r()) / nc);
        const fi = t * n, i0 = Math.floor(fi), i1 = Math.min(n, i0 + 1);
        const pos = pts[i0].clone().lerp(pts[i1], fi - i0);
        const lt = pts[i1].clone().sub(pts[i0]).normalize();
        const az = k * 2.39996 + r() * 0.6;
        const out = a.clone().multiplyScalar(Math.cos(az)).addScaledVector(b, Math.sin(az));
        const pitch = P.angle[level] * r.range(0.8, 1.2);
        const cd = lt.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(out, Math.sin(pitch));
        if (level === 0) cd.y += 0.15;
        cd.normalize();
        let clen = (P.absLen && level === 0 ? r.range(...P.absLen) : len * P.lenRatio[level]) * (1 - t * P.lenTaper) * r.range(0.8, 1.15);
        if (level === 0 && !P.absLen) clen = H * P.lenRatio[0] * (1 - (t - P.crown) * P.lenTaper) * r.range(0.8, 1.15);
        const crad = radii[Math.round(fi)] * P.radRatio[level];
        grow(pos, cd, clen, crad, level + 1, ws[Math.round(fi)]);
      }
    }
  }

  const lean = new THREE.Vector3(r.range(-1, 1) * P.lean, 1, r.range(-1, 1) * P.lean).normalize();
  grow(new THREE.Vector3(0, -0.6, 0), lean, H + 0.6, R0, 0, 0);

  // surface roots
  for (let k = 0; k < P.roots; k++) {
    const az = (k / P.roots) * Math.PI * 2 + lobePh / P.lobes + r.range(-0.2, 0.2);
    const len = r.range(1.8, 3.6) * (R0 / 0.6);
    const pts = [], radii = [], ws = [];
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const t = i / n, d = R0 * 0.6 + t * len;
      pts.push(new THREE.Vector3(Math.cos(az + Math.sin(t * 3 + k) * 0.15) * d, 0.35 * Math.pow(1 - t, 2) - 0.12 * t + 0.05 * Math.sin(t * 9 + k), Math.sin(az + Math.sin(t * 3 + k) * 0.15) * d));
      radii.push(R0 * 0.32 * Math.pow(1 - t, 1.3) + 0.02); ws.push(0);
    }
    tube(bark, pts, radii, Math.max(4, Math.round(8 * L.radial)), 1, ws, null);
  }

  // canopy center
  const ctr = new THREE.Vector3();
  anchors.forEach((a) => ctr.add(a.p)); if (anchors.length) ctr.divideScalar(anchors.length);
  ctr.y -= 1.0;
  const corners = [[-0.5, 0, 0, 0], [0.5, 0, 1, 0], [0.5, 1, 1, 1], [-0.5, 1, 0, 1]];
  for (const A of anchors) {
    const s = P.leafSize * L.leafSize * rl.range(0.75, 1.25);
    const outw = A.p.clone().sub(ctr).normalize();
    const nrm = randUnit(rl).addScaledVector(UP, 0.5).addScaledVector(outw, 0.7).normalize();
    const up = A.d.clone().addScaledVector(nrm, -A.d.dot(nrm)).addScaledVector(randUnit(rl), 0.5);
    up.addScaledVector(nrm, -up.dot(nrm)).normalize();
    const right = new THREE.Vector3().crossVectors(nrm, up);
    const var0 = rl() < 0.5 ? 0 : 0.5;
    const base = leaves.count, ph = rl();
    const origin = A.p.clone().addScaledVector(up, -0.08 * s);
    for (const [cx, cy, u, v] of corners) {
      const vp = origin.clone().addScaledVector(right, cx * s).addScaledVector(up, cy * s);
      // slight cup
      vp.addScaledVector(nrm, -Math.abs(cx) * 0.18 * s);
      const vn = vp.clone().sub(ctr).normalize().multiplyScalar(0.7).addScaledVector(nrm, 0.3).normalize();
      leaves.p.push(vp.x, vp.y, vp.z); leaves.n.push(vn.x, vn.y, vn.z);
      leaves.uv.push(var0 + u * 0.5, v); leaves.w.push(A.w + 0.25 + cy * 0.3); leaves.ph.push(ph);
    }
    leaves.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { bark: bark.geometry(false), leaves: leaves.geometry(true), height: H, radius: R0 };
}

// fallen log (horizontal mossy trunk) in local space along +x
export function makeLog(seed, len, rad) {
  const r = rng(seed), B = new Buf();
  const pts = [], radii = [], ws = [];
  const n = Math.ceil(len / 0.35);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(new THREE.Vector3(t * len - len / 2, rad * 0.75 + Math.sin(t * 3 + seed) * 0.08, Math.sin(t * 2.2 + seed) * 0.25));
    radii.push(rad * (1 - t * 0.3) * (1 + 0.04 * Math.sin(t * 40)) * (i === 0 || i === n ? 0.85 : 1)); ws.push(0);
  }
  const ph = r() * 6;
  tube(B, pts, radii, 18, Math.max(1, Math.round(2 * Math.PI * rad / 1.1)), ws, (th, i) => 1 + 0.06 * Math.sin(th * 7 + ph + i * 0.3) + 0.04 * Math.sin(th * 13 + i));
  // broken stubs
  for (let k = 0; k < 4; k++) {
    const t = r.range(0.15, 0.85), x = t * len - len / 2;
    const az = r.range(-1, 1) * 1.2 + (k % 2 ? Math.PI : 0);
    const o = new THREE.Vector3(x, rad * 0.75, 0);
    const d = new THREE.Vector3(r.range(-0.3, 0.3), Math.cos(az), Math.sin(az)).normalize();
    const l = r.range(0.4, 1.4), rr = rad * r.range(0.15, 0.3);
    const p2 = [o.clone(), o.clone().addScaledVector(d, l * 0.5), o.clone().addScaledVector(d, l)];
    tube(B, p2, [rr, rr * 0.8, rr * 0.5], 8, 1, [0, 0, 0], null);
  }
  return B.geometry(false);
}

// thin stick for forest-floor debris
export function makeStick(seed) {
  const r = rng(seed), B = new Buf();
  const len = r.range(0.4, 1.6), rad = r.range(0.008, 0.025);
  const pts = [], radii = [], ws = [];
  let d = new THREE.Vector3(1, 0, 0), p = new THREE.Vector3(-len / 2, rad, 0);
  for (let i = 0; i <= 6; i++) { pts.push(p.clone()); radii.push(rad * (1 - i / 9)); ws.push(0); d.add(new THREE.Vector3(0, r.range(-0.05, 0.05), r.range(-0.3, 0.3))).normalize(); p.addScaledVector(d, len / 6); }
  tube(B, pts, radii, 5, 1, ws, null, 0.6);
  const f = new THREE.Vector3().copy(pts[3]), fd = new THREE.Vector3(r.range(0.3, 1), 0.1, r.range(-1, 1)).normalize();
  tube(B, [f, f.clone().addScaledVector(fd, len * 0.2), f.clone().addScaledVector(fd, len * 0.35)], [rad * 0.6, rad * 0.5, rad * 0.3], 4, 1, [0, 0, 0], null, 0.6);
  return B.geometry(false);
}
