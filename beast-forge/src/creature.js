// Procedural beast: SDF-meshed body/head/legs, rig, procedural animation, skin + fur shells
import * as THREE from 'three';
import { ell, sph, cone, build, mesh } from './sdf.js';
import { tube } from './trees.js';
import { part } from './parts.js';

// ---------------- shapes ----------------
const BODY = {
  scrapper: () => ({
    sdf: build([
      { f: ell([0, 0.03, 0.34], [0.29, 0.37, 0.42]) }, { f: ell([0, -0.12, 0.5], [0.19, 0.29, 0.24]), k: 0.12 },
      { f: ell([0, 0.07, -0.12], [0.23, 0.27, 0.42]), k: 0.18 }, { f: ell([0, 0.07, -0.52], [0.27, 0.31, 0.3]), k: 0.16 },
      { f: ell([0.16, 0.21, 0.47], [0.1, 0.19, 0.16]), k: 0.08, m: true }, { f: ell([0.19, 0.02, -0.55], [0.13, 0.25, 0.21]), k: 0.1, m: true },
      { f: ell([0.2, -0.12, 0.5], [0.11, 0.2, 0.14]), k: 0.08, m: true },
      { f: cone([0, 0.12, 0.6], [0, 0.38, 0.96], 0.21, 0.14), k: 0.12 }, { f: ell([0, 0.25, 0.76], [0.15, 0.17, 0.24]), k: 0.1 },
      { f: cone([0, 0.33, 0.46], [0, 0.29, -0.5], 0.035, 0.035), k: 0.12 },
    ], 0.006, 7),
    c: [0, 0.08, 0.15], half: 1.12, res: 96,
    hipF: [0.2, -0.2, 0.5], hipR: [0.2, -0.16, -0.55], neck: [0, 0.4, 1.0], tail: [0, 0.15, -0.78],
  }),
  lean: () => ({
    sdf: build([
      { f: ell([0, 0.0, 0.38], [0.21, 0.36, 0.36]) }, { f: ell([0, -0.12, 0.45], [0.14, 0.26, 0.2]), k: 0.1 },
      { f: ell([0, 0.1, -0.12], [0.15, 0.2, 0.42]), k: 0.16 }, { f: ell([0, 0.08, -0.52], [0.19, 0.25, 0.28]), k: 0.14 },
      { f: ell([0.12, 0.18, 0.42], [0.07, 0.17, 0.13]), k: 0.07, m: true }, { f: ell([0.14, 0.02, -0.56], [0.1, 0.24, 0.18]), k: 0.09, m: true },
      { f: ell([0.15, -0.1, 0.45], [0.08, 0.18, 0.11]), k: 0.07, m: true },
      { f: cone([0, 0.1, 0.6], [0, 0.33, 0.95], 0.15, 0.1), k: 0.1 }, { f: cone([0, 0.27, 0.42], [0, 0.26, -0.5], 0.025, 0.025), k: 0.1 },
    ], 0.004, 8),
    c: [0, 0.05, 0.12], half: 1.1, res: 92,
    hipF: [0.14, -0.22, 0.46], hipR: [0.14, -0.14, -0.58], neck: [0, 0.35, 0.97], tail: [0, 0.16, -0.78],
  }),
  barrel: () => ({
    sdf: build([
      { f: ell([0, 0, 0], [0.72, 0.68, 1.22]) }, { f: ell([0, 0.02, 0.62], [0.72, 0.7, 0.7]), k: 0.3 },
      { f: ell([0, -0.25, 0.05], [0.7, 0.55, 1.0]), k: 0.3 }, { f: ell([0, 0.05, -0.72], [0.66, 0.62, 0.6]), k: 0.3 },
      { f: ell([0.42, 0.25, 0.62], [0.28, 0.3, 0.35]), k: 0.25, m: true }, { f: ell([0.4, 0.1, -0.72], [0.32, 0.4, 0.4]), k: 0.25, m: true },
      { f: cone([0, 0.12, 1.1], [0, 0.22, 1.42], 0.52, 0.45), k: 0.2 },
      { f: ell([0, 0.18, 1.15], [0.6, 0.1, 0.07]), k: 0.1 }, { f: ell([0, 0.14, 1.28], [0.58, 0.1, 0.07]), k: 0.1 },
      { f: ell([0.48, -0.3, 0.75], [0.26, 0.4, 0.32]), k: 0.2, m: true }, { f: ell([0.46, -0.25, -0.78], [0.3, 0.42, 0.38]), k: 0.2, m: true },
    ], 0.01, 4),
    c: [0, 0, 0.15], half: 1.85, res: 104,
    hipF: [0.46, -0.46, 0.78], hipR: [0.45, -0.42, -0.82], neck: [0, 0.24, 1.48], tail: [0, 0.12, -1.25],
  }),
  bison: () => ({
    sdf: build([
      { f: ell([0, 0, -0.05], [0.52, 0.55, 1.0]) }, { f: ell([0, 0.45, 0.45], [0.48, 0.55, 0.58]), k: 0.3 },
      { f: ell([0, 0.0, 0.55], [0.56, 0.62, 0.55]), k: 0.25 }, { f: ell([0, -0.1, 0.62], [0.36, 0.5, 0.4]), k: 0.2 },
      { f: ell([0, 0.0, -0.72], [0.44, 0.44, 0.4]), k: 0.25 },
      { f: ell([0.3, 0.42, 0.55], [0.22, 0.34, 0.3]), k: 0.2, m: true },
      { f: cone([0, 0.08, 0.9], [0, -0.04, 1.2], 0.44, 0.36), k: 0.2 },
      { f: ell([0.36, -0.28, 0.62], [0.2, 0.36, 0.28]), k: 0.15, m: true }, { f: ell([0.32, -0.2, -0.74], [0.2, 0.36, 0.26]), k: 0.15, m: true },
    ], 0.01, 4.5),
    c: [0, 0.1, 0.12], half: 1.6, res: 100,
    hipF: [0.34, -0.42, 0.62], hipR: [0.3, -0.34, -0.76], neck: [0, -0.02, 1.25], tail: [0, 0.18, -1.05],
  }),
  armored: () => {
    const plates = [];
    for (let i = 0; i < 7; i++) { const z = -0.95 + i * 0.32; plates.push({ f: ell([0, 0.5 - Math.abs(z) * 0.08, z], [0.5 - Math.abs(z) * 0.1, 0.14, 0.17]), k: 0.03 }); }
    for (let i = 0; i < 5; i++) { const z = -0.7 + i * 0.36; plates.push({ f: ell([0.55, 0.15, z], [0.12, 0.16, 0.15]), k: 0.03, m: true }); }
    for (let i = 0; i < 6; i++) { const z = -0.8 + i * 0.32; plates.push({ f: cone([0, 0.6 - Math.abs(z) * 0.08, z], [0, 0.74 - Math.abs(z) * 0.1, z - 0.06], 0.07, 0.015), k: 0.02 }); }
    return {
      sdf: build([
        { f: ell([0, 0, 0], [0.64, 0.55, 1.15]) }, { f: ell([0, -0.15, 0.1], [0.6, 0.45, 0.95]), k: 0.2 },
        { f: cone([0, 0.08, 1.0], [0, 0.18, 1.32], 0.42, 0.38), k: 0.18 },
        { f: ell([0.44, -0.3, 0.7], [0.24, 0.36, 0.3]), k: 0.18, m: true }, { f: ell([0.44, -0.28, -0.74], [0.26, 0.38, 0.32]), k: 0.18, m: true },
        ...plates,
      ], 0.008, 5),
      c: [0, 0.08, 0.12], half: 1.7, res: 104,
      hipF: [0.44, -0.4, 0.72], hipR: [0.44, -0.38, -0.76], neck: [0, 0.2, 1.38], tail: [0, 0.08, -1.18],
    };
  },
};

// heads: neck joint at origin, facing +z. eyes: [x,y,z,r] (mirrored). extras for ivory parts.
const NOSTRIL = (x, y, z, r) => ({ f: sph([x, y, z], r), sub: true, k: 0.01, m: true });
const HEAD = {
  jaws: () => ({
    sdf: build([
      { f: ell([0, 0.06, 0.1], [0.16, 0.15, 0.19]) }, { f: cone([0, 0.03, 0.2], [0, 0.0, 0.5], 0.1, 0.058), k: 0.08 },
      { f: ell([0.07, 0.13, 0.23], [0.06, 0.035, 0.07]), k: 0.05, m: true }, { f: ell([0.1, 0.0, 0.14], [0.075, 0.085, 0.1]), k: 0.06, m: true },
      { f: sph([0, 0.015, 0.5], 0.042), k: 0.03 }, NOSTRIL(0.018, 0.02, 0.538, 0.012),
      { f: sph([0.1, 0.105, 0.27], 0.032), sub: true, k: 0.015, m: true },
      { f: ell([0, -0.035, 0.36], [0.075, 0.012, 0.14]), sub: true, k: 0.01 },
    ], 0.003, 14),
    c: [0, 0.06, 0.25], half: 0.4, res: 80,
    jaw: { sdf: build([{ f: cone([0, -0.02, 0.05], [0, -0.05, 0.43], 0.075, 0.045) }]), c: [0, -0.04, 0.24], half: 0.3, res: 48, pivot: [0, -0.04, 0.12] },
    eyes: [[0.1, 0.105, 0.265, 0.03]], teeth: { n: 6, z0: 0.2, z1: 0.46, w: 0.055, y: -0.05, len: 0.045 },
  }),
  tusks: () => ({
    sdf: build([
      { f: ell([0, 0.08, 0.08], [0.24, 0.24, 0.28]) }, { f: cone([0, 0.02, 0.25], [0, -0.02, 0.56], 0.15, 0.12), k: 0.1 },
      { f: ell([0, -0.02, 0.58], [0.13, 0.11, 0.04]), k: 0.03 }, NOSTRIL(0.045, -0.01, 0.62, 0.025),
      { f: ell([0.1, 0.17, 0.2], [0.07, 0.04, 0.07]), k: 0.05, m: true },
      { f: sph([0.14, 0.15, 0.25], 0.03), sub: true, k: 0.015, m: true },
    ], 0.005, 12),
    c: [0, 0.06, 0.25], half: 0.48, res: 80,
    jaw: { sdf: build([{ f: cone([0, -0.02, 0.1], [0, -0.06, 0.45], 0.11, 0.08) }]), c: [0, -0.04, 0.27], half: 0.3, res: 48, pivot: [0, -0.06, 0.15] },
    eyes: [[0.14, 0.15, 0.25, 0.028]],
    ivory: (out) => { for (const s of [-1, 1]) out.push(curved([[0.11 * s, -0.08, 0.42], [0.17 * s, -0.02, 0.55], [0.2 * s, 0.12, 0.6], [0.16 * s, 0.22, 0.55]], 0.035, 0.006)); },
  }),
  hippo: () => ({
    sdf: build([
      { f: ell([0, 0.14, 0.08], [0.36, 0.28, 0.32]) }, { f: ell([0, 0.04, 0.42], [0.4, 0.27, 0.3]), k: 0.18 },
      { f: sph([0.15, 0.2, 0.6], 0.08), k: 0.06, m: true }, NOSTRIL(0.15, 0.26, 0.64, 0.025),
      { f: ell([0.22, 0.36, 0.08], [0.1, 0.09, 0.1]), k: 0.08, m: true }, 
      { f: ell([0.3, 0.02, 0.3], [0.12, 0.12, 0.18]), k: 0.1, m: true },
    ], 0.008, 9),
    c: [0, 0.12, 0.25], half: 0.58, res: 84,
    jaw: { sdf: build([{ f: ell([0, -0.12, 0.3], [0.36, 0.13, 0.32]) }]), c: [0, -0.12, 0.3], half: 0.42, res: 56, pivot: [0, -0.06, 0.02] },
    eyes: [[0.22, 0.42, 0.13, 0.035]], teeth: { n: 2, z0: 0.48, z1: 0.52, w: 0.24, y: -0.03, len: 0.13 },
  }),
  horn: () => ({
    sdf: build([
      { f: ell([0, 0.06, 0.12], [0.28, 0.27, 0.36]) }, { f: ell([0, -0.02, 0.48], [0.24, 0.2, 0.28]), k: 0.15 },
      { f: ell([0, 0.14, 0.4], [0.16, 0.12, 0.2]), k: 0.1 }, NOSTRIL(0.12, -0.02, 0.72, 0.03),
      { f: ell([0.21, 0.08, 0.2], [0.08, 0.09, 0.12]), k: 0.06, m: true },
    ], 0.008, 9),
    c: [0, 0.04, 0.3], half: 0.55, res: 84,
    jaw: { sdf: build([{ f: ell([0, -0.16, 0.36], [0.2, 0.09, 0.3]) }]), c: [0, -0.16, 0.36], half: 0.36, res: 48, pivot: [0, -0.1, 0.1] },
    eyes: [[0.21, 0.13, 0.3, 0.026]],
    ivory: (out) => {
      out.push(curved([[0, 0.12, 0.62], [0, 0.32, 0.72], [0, 0.55, 0.72], [0, 0.7, 0.62]], 0.12, 0.012));
      out.push(curved([[0, 0.2, 0.42], [0, 0.32, 0.45], [0, 0.42, 0.42]], 0.07, 0.01));
    },
  }),
  antlers: () => ({
    sdf: build([
      { f: ell([0, 0.08, 0.06], [0.15, 0.16, 0.2]) }, { f: cone([0, 0.03, 0.2], [0, -0.04, 0.48], 0.1, 0.07), k: 0.08 },
      { f: ell([0.08, 0.14, 0.2], [0.05, 0.035, 0.07]), k: 0.04, m: true }, NOSTRIL(0.025, -0.03, 0.53, 0.014),
      { f: sph([0.1, 0.12, 0.2], 0.028), sub: true, k: 0.012, m: true },
    ], 0.003, 14),
    c: [0, 0.04, 0.22], half: 0.4, res: 80,
    jaw: { sdf: build([{ f: cone([0, -0.02, 0.08], [0, -0.07, 0.42], 0.07, 0.05) }]), c: [0, -0.05, 0.24], half: 0.28, res: 48, pivot: [0, -0.04, 0.1] },
    eyes: [[0.1, 0.12, 0.2, 0.026]],
    ivory: (out) => {
      for (const s of [-1, 1]) {
        const base = [[0.07 * s, 0.2, 0.02], [0.2 * s, 0.38, -0.05], [0.38 * s, 0.55, -0.02], [0.55 * s, 0.72, 0.06], [0.62 * s, 0.9, 0.16]];
        out.push(curved(base, 0.04, 0.012));
        out.push(curved([[0.2 * s, 0.38, -0.05], [0.25 * s, 0.5, 0.12], [0.26 * s, 0.6, 0.22]], 0.025, 0.008));
        out.push(curved([[0.38 * s, 0.55, -0.02], [0.4 * s, 0.75, -0.12], [0.42 * s, 0.9, -0.1]], 0.024, 0.008));
        out.push(curved([[0.55 * s, 0.72, 0.06], [0.7 * s, 0.82, 0.0], [0.8 * s, 0.9, 0.04]], 0.02, 0.007));
      }
    },
  }),
  croc: () => ({
    sdf: build([
      { f: ell([0, 0.05, 0.02], [0.24, 0.16, 0.26]) }, { f: ell([0, 0.0, 0.48], [0.16, 0.085, 0.48]), k: 0.12 },
      { f: sph([0.11, 0.15, 0.06], 0.06), k: 0.04, m: true }, { f: sph([0.05, 0.07, 0.9], 0.03), k: 0.03, m: true },
      NOSTRIL(0.04, 0.09, 0.93, 0.012),
    ], 0.005, 16),
    c: [0, 0.03, 0.38], half: 0.62, res: 88,
    jaw: { sdf: build([{ f: ell([0, -0.04, 0.42], [0.15, 0.05, 0.48]) }]), c: [0, -0.04, 0.42], half: 0.55, res: 64, pivot: [0, -0.04, -0.02] },
    eyes: [[0.11, 0.185, 0.075, 0.026]], teeth: { n: 9, z0: 0.12, z1: 0.86, w: 0.13, y: -0.06, len: 0.05 },
  }),
};

// legs: hip at origin hanging down. upper [Lu], lower [Ll] including foot
const LEG = {
  paws: () => ({ Lu: 0.38, Ll: 0.37,
    up: build([{ f: cone([0, 0, 0], [0, -0.38, 0.03], 0.11, 0.07) }, { f: ell([0, -0.1, -0.01], [0.1, 0.16, 0.12]), k: 0.08 }], 0.004, 14),
    lo: build([{ f: cone([0, 0, 0], [0, -0.33, 0.0], 0.065, 0.048) }, { f: ell([0, -0.35, 0.05], [0.065, 0.035, 0.085]), k: 0.04 }], 0.003, 18),
    claws: 0 }),
  stompers: () => ({ Lu: 0.28, Ll: 0.27,
    up: build([{ f: cone([0, 0, 0], [0, -0.28, 0], 0.21, 0.17) }, { f: ell([0, -0.08, 0], [0.22, 0.16, 0.2]), k: 0.1 }], 0.006, 10),
    lo: build([{ f: cone([0, 0, 0], [0, -0.22, 0], 0.16, 0.17) }, { f: ell([0, -0.24, 0.02], [0.19, 0.05, 0.2]), k: 0.08 }], 0.006, 10),
    nails: 4, nailR: 0.17 }),
  sprinter: () => ({ Lu: 0.43, Ll: 0.52,
    up: build([{ f: cone([0, 0, 0], [0, -0.43, 0.05], 0.1, 0.045) }, { f: ell([0, -0.1, 0], [0.09, 0.19, 0.12]), k: 0.08 }], 0.003, 16),
    lo: build([{ f: cone([0, 0, 0], [0, -0.48, 0.0], 0.042, 0.03) }, { f: ell([0, -0.5, 0.04], [0.045, 0.028, 0.07]), k: 0.03 }], 0.002, 20),
    claws: 0 }),
  raptor: () => ({ Lu: 0.4, Ll: 0.45,
    up: build([{ f: cone([0, 0, 0], [0, -0.4, -0.08], 0.13, 0.06) }, { f: ell([0, -0.12, -0.02], [0.11, 0.18, 0.14]), k: 0.09 }], 0.004, 14),
    lo: build([{ f: cone([0, 0, 0], [0, -0.4, 0.06], 0.06, 0.04) }, { f: ell([0, -0.42, 0.1], [0.06, 0.03, 0.1]), k: 0.04 }], 0.003, 16),
    claws: 3 }),
  titan: () => ({ Lu: 0.38, Ll: 0.37,
    up: build([{ f: cone([0, 0, 0], [0, -0.38, 0], 0.3, 0.25) }, { f: ell([0, -0.1, 0], [0.31, 0.2, 0.28]), k: 0.12 }], 0.008, 8),
    lo: build([{ f: cone([0, 0, 0], [0, -0.32, 0], 0.24, 0.26) }, { f: ell([0, -0.34, 0.0], [0.28, 0.05, 0.28]), k: 0.1 }], 0.008, 8),
    nails: 5, nailR: 0.26 }),
};

// curved tapered tube (horns, tusks, antlers, claws)
function curved(pts, r0, r1) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const P = curve.getPoints(14), R = P.map((_, i) => r0 + (r1 - r0) * Math.pow(i / (P.length - 1), 0.9));
  const B = { p: [], n: [], uv: [], w: [], ph: [], i: [], get count() { return this.p.length / 3; } };
  tube(B, P, R, 12, 1, P.map(() => 0), null);
  // tip cap
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setIndex(B.i);
  return g;
}
function merge(geos) {
  const P = [], N = [], I = []; let o = 0;
  for (const g of geos) {
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    P.push(...p); N.push(...n);
    const idx = g.index ? g.index.array : [...Array(p.length / 3).keys()];
    for (const i of idx) I.push(i + o);
    o += p.length / 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I); return g;
}
function teethGeo(t) {
  const gs = [];
  for (const s of [-1, 1]) for (let i = 0; i < t.n; i++) {
    const z = t.z0 + (t.z1 - t.z0) * (t.n > 1 ? i / (t.n - 1) : 0);
    const c = new THREE.ConeGeometry(t.len * 0.32, t.len, 8); c.translate(s * t.w * (1 - i / (t.n * 2.2)), t.y + t.len / 2, z);
    gs.push(c);
  }
  return merge(gs);
}
function nailsGeo(n, r) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 1.6, s = new THREE.SphereGeometry(r * 0.22, 10, 8);
    s.scale(1, 0.6, 0.8); s.translate(Math.sin(a) * r * 0.85, 0, Math.cos(a) * r * 0.85); gs.push(s);
  }
  return merge(gs);
}
function clawsGeo(n) {
  const gs = [];
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.035; gs.push(curved([[x, 0.02, 0.12], [x, 0.0, 0.17], [x, -0.03, 0.19]], 0.014, 0.002)); }
  return merge(gs);
}
function lathe(prof, seg = 16) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.computeVertexNormals(); return g; }

// ---------------- geometry cache ----------------
const cache = new Map();
const cached = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
export function geoBody(id) { return cached('b' + id, () => { const s = BODY[id](); return { ...s, geo: mesh(s.sdf, s.c, s.half, s.res), lo: mesh(s.sdf, s.c, s.half, 48) }; }); }
export function geoHead(id) {
  return cached('h' + id, () => {
    const s = HEAD[id]();
    const out = { ...s, geo: mesh(s.sdf, s.c, s.half, s.res), lo: mesh(s.sdf, s.c, s.half, 40), jawGeo: mesh(s.jaw.sdf, s.jaw.c, s.jaw.half, s.jaw.res) };
    const iv = []; if (s.ivory) s.ivory(iv);
    out.ivoryGeo = iv.length ? merge(iv) : null;
    out.teethGeo = s.teeth ? teethGeo(s.teeth) : null;
    return out;
  });
}
export function geoLeg(id) {
  return cached('l' + id, () => {
    const s = LEG[id]();
    const hu = Math.max(0.28, s.Lu / 2 + 0.16), hl = Math.max(0.28, s.Ll / 2 + 0.14);
    return { ...s, upGeo: mesh(s.up, [0, -s.Lu / 2, 0], hu, 56), loGeo: mesh(s.lo, [0, -s.Ll / 2, 0.03], hl, 56),
      upLo: mesh(s.up, [0, -s.Lu / 2, 0], hu, 28), loLo: mesh(s.lo, [0, -s.Ll / 2, 0.03], hl, 28),
      extra: s.nails ? nailsGeo(s.nails, s.nailR) : s.claws ? clawsGeo(s.claws) : null };
  });
}
// ears are separate meshes so they can twitch, flatten and droop. p = centre, r = radii, axis = long axis
const EARS = {
  jaws: { p: [0.1, 0.23, 0.03], r: [0.05, 0.11, 0.03], tilt: 0.18 },
  tusks: { p: [0.15, 0.25, 0.0], r: [0.06, 0.11, 0.04], tilt: 0.4 },
  hippo: { p: [0.2, 0.44, -0.04], r: [0.05, 0.06, 0.03], tilt: 0.3 },
  horn: { p: [0.17, 0.28, -0.02], r: [0.05, 0.12, 0.04], tilt: 0.35 },
  antlers: { p: [0.15, 0.16, -0.02], r: [0.09, 0.04, 0.05], axis: 'x', tilt: 0 },
};
function mirrorGeo(g) {
  const m = g.clone(); m.scale(-1, 1, 1);
  const ix = m.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return m;
}
export function geoEar(id) {
  return cached('e' + id, () => {
    const E = EARS[id]; if (!E) return null;
    const [rx, ry, rz] = E.r, X = E.axis === 'x';
    const c = X ? [rx * 0.75, 0, 0] : [0, ry * 0.75, 0];
    const cav = X ? ell([rx * 0.85, ry * 0.45, 0], [rx * 0.7, ry * 0.45, rz * 0.6]) : ell([0, ry * 0.82, rz * 0.55], [rx * 0.62, ry * 0.72, rz * 0.45]);
    const sdf = build([{ f: ell(c, E.r) }, { f: cav, sub: true, k: 0.008 }], 0.002, 20);
    const geo = mesh(sdf, c, Math.max(rx, ry, rz) * 1.45, 30);
    const pivot = X ? [E.p[0] - rx * 0.75, E.p[1], E.p[2]] : [E.p[0], E.p[1] - ry * 0.75, E.p[2]];
    return { geo, mir: mirrorGeo(geo), pivot, E };
  });
}
const TAIL = {
  stub: { n: 2, len: 0.1, r0: 0.07, r1: 0.04 },
  whip: { n: 10, len: 0.13, r0: 0.07, r1: 0.012 },
  club: { n: 7, len: 0.16, r0: 0.1, r1: 0.05, tip: 'club' },
  spikes: { n: 7, len: 0.15, r0: 0.11, r1: 0.05, tip: 'spikes' },
};

// ---------------- materials ----------------
const PAT = /* glsl */`
float h3(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb3(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn3(p); p*=2.03; a*=0.5; } return s; }
float vor3(vec3 p){ vec3 i=floor(p), f=fract(p); float d=9.0;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 g=vec3(x,y,z); vec3 o=vec3(h3(i+g),h3(i+g+13.1),h3(i+g+27.7)); d=min(d,length(g+o-f)); }
  return d; }
uniform int uSkin; uniform float uScale, uHit, uKO, uTime2;
vec3 sl(vec3 c){ return pow(c, vec3(2.2)); }
// returns albedo; rough, metal, emissive via out
vec3 skinCol(vec3 P, out float rough, out float metal, out vec3 emis){
  vec3 p = P / uScale; float n = fb3(p*4.0); float belly = smoothstep(0.05, -0.35, p.y);
  rough = 0.6; metal = 0.0; emis = vec3(0.0);
  vec3 c;
  if (uSkin==0){ c = mix(sl(vec3(0.44,0.40,0.38)), sl(vec3(0.62,0.50,0.45)), belly*0.8); c = mix(c, sl(vec3(0.27,0.25,0.25)), smoothstep(0.1,0.55,p.y)*0.7); c *= 0.8+0.4*n; c *= 0.9+0.2*fb3(p*13.0); rough = 0.58; }
  else if (uSkin==1){ c = mix(sl(vec3(0.46,0.44,0.40)), sl(vec3(0.78,0.74,0.66)), belly); c = mix(c, sl(vec3(0.20,0.19,0.18)), smoothstep(0.15,0.55,p.y+n*0.2)); c*=0.85+0.3*n; rough=0.75; }
  else if (uSkin==2){ float s = sin(p.z*17.0 + fb3(p*2.5)*5.0 + p.y*5.0 + abs(p.x)*3.0); float st = smoothstep(0.55,0.8,s)*smoothstep(-0.55,0.05,p.y);
    c = mix(sl(vec3(0.86,0.45,0.12)), sl(vec3(0.94,0.9,0.82)), belly); c = mix(c, sl(vec3(0.05,0.04,0.04)), st); c*=0.9+0.2*n; rough=0.75; }
  else if (uSkin==3){ float v = vor3(p*vec3(9.0,9.0,7.0)); float ring = smoothstep(0.42,0.36,v)*smoothstep(0.16,0.24,v);
    c = mix(sl(vec3(0.80,0.60,0.30)), sl(vec3(0.92,0.86,0.72)), belly); c = mix(c, c*0.75, smoothstep(0.2,0.1,v)); c = mix(c, sl(vec3(0.07,0.05,0.04)), ring*(1.0-belly)); rough=0.75; }
  else if (uSkin==4){ float s = sin(p.z*22.0 + sin(p.y*7.0)*1.8 + fb3(p*3.0)*3.0); c = mix(sl(vec3(0.93,0.92,0.88)), sl(vec3(0.04,0.04,0.045)), smoothstep(-0.1,0.15,s)); rough=0.75; }
  else if (uSkin==5){ c = mix(sl(vec3(0.24,0.28,0.14)), sl(vec3(0.72,0.66,0.42)), belly); c *= 0.75+0.45*fb3(p*9.0); rough = 0.5; }
  else if (uSkin==6){ c = sl(vec3(1.0,0.78,0.36))*(0.85+0.25*n); rough = 0.22+0.15*n; metal = 1.0; }
  else { float v = abs(fb3(p*5.0)-0.5); float vein = 1.0-smoothstep(0.0,0.016,v); c = sl(vec3(0.035,0.032,0.04)); rough=0.16;
    emis = vec3(5.0,0.9,0.08)*vein*(0.75+0.25*sin(uTime2*2.5+p.z*6.0)); }
  return c;
}`;

export function makeMaterials(skinId, tex, env = null) {
  const SK = ['hide', 'wolf', 'tiger', 'leopard', 'zebra', 'croc', 'gold', 'obsidian'].indexOf(skinId);
  const fur = SK >= 1 && SK <= 4;
  const uni = { uSkin: { value: SK }, uScale: { value: 1 }, uHit: { value: 0 }, uKO: { value: 0 }, uTime2: { value: 0 }, tDet: { value: SK === 5 ? tex.scales : tex.wrinkle }, tFur: { value: tex.fur }, uFurLen: { value: 0.03 }, uShells: { value: 12 }, uSpine: { value: 0 } };
  const skin = new THREE.MeshPhysicalMaterial({ roughness: 0.6, metalness: 0, clearcoat: SK === 7 ? 0.8 : SK === 0 ? 0.12 : SK === 5 ? 0.25 : 0, clearcoatRoughness: 0.4, sheen: fur ? 0.6 : 0, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.8, 0.75, 0.65) });
  const det = SK === 5 ? 0.006 : SK >= 1 && SK <= 4 ? 0.0015 : 0.004;
  const hook = (fn) => (sh) => { Object.assign(sh.uniforms, uni); fn(sh); };
  const common = (sh, isFur) => {
    sh.vertexShader = 'attribute vec3 aRest; attribute float aBend; varying vec3 vRest; varying vec3 vLP; varying vec3 vLN; uniform float uFurLen, uShells, uSpine;\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest = aRest; vLP = position; vLN = normal;
      transformed.x += uSpine * aBend * transformed.z * transformed.z * 0.22;
      ${isFur ? 'float layer = (float(gl_InstanceID)+1.0)/uShells; transformed += objectNormal*layer*uFurLen; transformed.y -= layer*layer*uFurLen*0.35; vRest.x = layer;' : ''}`);
    sh.fragmentShader = `varying vec3 vRest; varying vec3 vLP; varying vec3 vLN; uniform sampler2D tDet, tFur; uniform float uFurLen;\n${PAT}\n` + sh.fragmentShader;
  };
  skin.onBeforeCompile = hook((sh) => {
    common(sh, false);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      float gR, gM; vec3 gE; vec3 alb = skinCol(vRest, gR, gM, gE);
      ${fur ? 'alb *= 0.5;' : ''}
      diffuseColor.rgb = alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;')
      .replace('#include <normal_fragment_maps>', `{
        vec3 bw = pow(abs(normalize(vLN)), vec3(4.0)); bw /= dot(bw, vec3(1.0));
        float s = uSkin==0 ? 0.9 : 1.7;
        float hh = texture2D(tDet, vLP.zy*s).b*bw.x + texture2D(tDet, vLP.xz*s).b*bw.y + texture2D(tDet, vLP.xy*s).b*bw.z;
        vec3 vp = -vViewPosition; vec3 dpx = dFdx(vp), dpy = dFdy(vp); float dhx = dFdx(hh)*${det}, dhy = dFdy(hh)*${det};
        vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1);
        vec3 gg = sign(dt)*(dhx*r1 + dhy*r2); normal = normalize(abs(dt)*normal - gg*(uSkin==0 ? 5.0 : 7.0));
      }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += gE + vec3(1.2,0.22,0.12)*uHit*1.2 + alb*vec3(0.9,0.32,0.22)*pow(1.0-abs(dot(normalize(vNormal), normalize(vViewPosition))),3.0)*0.18;`)
      .replace('#include <opaque_fragment>', `outgoingLight *= 1.0 - uKO*0.35;\n#include <opaque_fragment>`);
  });
  skin.customProgramCacheKey = () => 'beast-skin-' + SK;
  let furMat = null;
  if (fur) {
    furMat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, alphaTest: 0.5, alphaToCoverage: true });
    furMat.onBeforeCompile = hook((sh) => {
      common(sh, true);
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
        float layer = vRest.x;
        vec3 bw = pow(abs(normalize(vLN)), vec3(3.0)); bw /= dot(bw, vec3(1.0));
        float d = 3.2;
        vec4 f = texture2D(tFur, vLP.zy*d)*bw.x + texture2D(tFur, vLP.xz*d)*bw.y + texture2D(tFur, vLP.xy*d)*bw.z;
        float strand = f.r*(0.75+0.45*f.g);
        diffuseColor.a = step(layer, strand);
        float gR, gM; vec3 gE; vec3 alb = skinCol(vLP*0.0 + vRestBase, gR, gM, gE);
        diffuseColor.rgb = alb * mix(0.45, 1.15, layer);`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vec3(1.6,0.35,0.25)*uHit*1.5;`);
      // rest position for pattern = vertex rest attribute (stored separately)
      sh.vertexShader = sh.vertexShader.replace('varying vec3 vRest;', 'varying vec3 vRest; varying vec3 vRestBase;').replace('vRest = aRest;', 'vRest = aRest; vRestBase = aRest;');
      sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vRest;', 'varying vec3 vRest; varying vec3 vRestBase;');
    });
    furMat.customProgramCacheKey = () => 'beast-fur-' + SK;
  }
  for (const m of [skin, furMat]) if (m) { m.envMap = env; m.envMapIntensity = 0.55; }
  const ivory = new THREE.MeshPhysicalMaterial({ envMap: env, envMapIntensity: 0.6, color: new THREE.Color(0.62, 0.54, 0.4), roughness: 0.38, clearcoat: 0.4 });
  const eye = new THREE.MeshPhysicalMaterial({ envMap: env, envMapIntensity: 1, color: 0xffffff, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 });
  eye.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vEP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEP = normalize(position);');
    sh.fragmentShader = 'varying vec3 vEP;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      float z = vEP.z; float a = atan(vEP.y, vEP.x);
      float iris = smoothstep(0.74, 0.79, z), pupil = smoothstep(0.92, 0.94, z);
      vec3 ic = mix(vec3(0.42,0.2,0.03), vec3(0.95,0.62,0.12), smoothstep(0.8,0.93,z)) * (0.8 + 0.25*sin(a*23.0));
      vec3 c = mix(vec3(0.05,0.03,0.02), ic, iris); c = mix(c, vec3(0.003), pupil);
      diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.18 * smoothstep(0.74,0.79,vEP.z);');
  };
  eye.customProgramCacheKey = () => 'beast-eye';
  const mouth = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.32, 0.06, 0.07), roughness: 0.4 });
  return { skin, furMat, ivory, eye, mouth, uni, fur };
}

// ---------------- the creature ----------------
function withRest(geo, offset, bend = 0) {
  const g = geo.clone(), p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i) + offset.x; a[i * 3 + 1] = p.getY(i) + offset.y; a[i * 3 + 2] = p.getZ(i) + offset.z; }
  g.setAttribute('aRest', new THREE.BufferAttribute(a, 3));
  g.setAttribute('aBend', new THREE.BufferAttribute(new Float32Array(p.count).fill(bend), 1));
  return g;
}
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const E3 = (x) => x * x * (3 - 2 * x);
// gait phase offsets per leg [front+x, front-x, rear+x, rear-x]: lateral walk, trot, rotary gallop
const GAIT = [[0.25, 0.75, 0, 0.5], [0, 0.5, 0.5, 0], [0.55, 0.45, 0, 0.1]], DUTY = [0.64, 0.5, 0.38];
const IDLE = { k: 'idle' }, KO = { k: 'ko' };
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _d = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);

export class Beast {
  constructor(build, tex, quality = { shells: 12 }) {
    this.b = { ...build };
    this.root = new THREE.Group();
    this.t = 0; this.speed = 0; this.att = 0; this.spin = 0; this.hitT = 0; this.ko = 0; this.foot = 0;
    this.lvx = 0; this.lvz = 0; this.wr = 0; this.pvz = 0; this.acc = 0; this.gph = 0; this.gAmp = 0; this.beta = 0.6; this.ikW = 1; this.lookY = 0;
    this.blink = 1 + Math.random() * 3; this.blinkT = 0; this.twT = 1 + Math.random() * 3; this.tw = 0; this.twS = 1;
    this.c = { neckX: 0, neckY: 0, neckZ: 0, jaw: 0.03, crouch: 0, pitch: 0, roll: 0, ears: 0, droop: 0, squint: 0, tailX: 0, tailY: 0, lunge: 0, lift: 0, hop: 0, spinY: 0, spine: 0 };
    this.tex = tex; this.q = quality;
    this.make();
  }
  dispose() {
    this.root.traverse((o) => { if (o.geometry && o.userData.own) o.geometry.dispose(); });
    for (const m of Object.values(this.mats)) if (m && m.dispose) m.dispose();
  }
  make() {
    const b = this.b, B = part('body', b.body);
    const body = geoBody(b.body), head = geoHead(b.head), leg = geoLeg(b.legs);
    const M = (this.mats = makeMaterials(b.skin, this.tex, this.q.env));
    const ls = B.legScale, hsc = B.headScale;
    const legTot = (leg.Lu + leg.Ll) * ls;
    const ride = legTot * 0.93 - Math.max(body.hipF[1], body.hipR[1]); // knees keep a natural bend
    this.ride = ride; this.size = B.half; this.legLen = legTot; this.neckZ0 = body.neck[2];
    M.uni.uScale.value = Math.max(0.8, B.half * 0.75);
    M.uni.uFurLen.value = 0.022 * Math.sqrt(B.half);
    M.uni.uShells.value = this.q.shells;
    const add = (parent, geo, mat, rest, own = true, cast = true, proxy = null, bend = 0) => {
      const g = rest ? withRest(geo, rest, bend) : geo;
      const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.userData.own = own && !!rest;
      parent.add(m);
      if (M.fur && rest && mat === M.skin && this.q.shells > 0 && proxy !== 'none') {
        const f = new THREE.InstancedMesh(proxy ? withRest(proxy, rest, bend) : g, M.furMat, this.q.shells);
        for (let i = 0; i < this.q.shells; i++) f.setMatrixAt(i, new THREE.Matrix4());
        f.frustumCulled = false; f.castShadow = false; f.receiveShadow = true; f.userData.own = !!proxy; parent.add(f);
      }
      return m;
    };
    const R = this.root;
    this.bodyP = new THREE.Group(); this.bodyP.rotation.order = 'YXZ'; this.bodyP.position.y = ride; R.add(this.bodyP);
    add(this.bodyP, body.geo, M.skin, new THREE.Vector3(0, 0, 0), true, true, body.lo, 1);
    this.bodyMeshes = this.bodyP.children.slice();
    // head
    this.neck = new THREE.Group(); this.neck.rotation.order = 'YXZ'; this.neck.position.set(...body.neck); this.bodyP.add(this.neck);
    this.headP = new THREE.Group(); this.headP.scale.setScalar(hsc); this.neck.add(this.headP);
    const hOff = new THREE.Vector3(...body.neck), hRest = hOff.clone().multiplyScalar(1 / hsc);
    add(this.headP, head.geo, M.skin, hRest, true, true, head.lo);
    this.jaw = new THREE.Group(); this.jaw.position.set(...head.jaw.pivot); this.headP.add(this.jaw);
    const jg = head.jawGeo.clone(); jg.translate(-head.jaw.pivot[0], -head.jaw.pivot[1], -head.jaw.pivot[2]);
    add(this.jaw, jg, M.skin, hRest.clone().add(new THREE.Vector3(...head.jaw.pivot)));
    if (head.teethGeo) { const t = head.teethGeo.clone(); t.translate(-head.jaw.pivot[0], -head.jaw.pivot[1], -head.jaw.pivot[2]); const tm = add(this.jaw, t, M.ivory, null, false, false); tm.userData.own = true; }
    if (head.ivoryGeo) add(this.headP, head.ivoryGeo, M.ivory, null, false);
    this.eyes = [];
    for (const [x, y, z, r] of head.eyes) for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), M.eye); e.position.set(x * s, y, z); e.userData.own = true;
      const d0 = new THREE.Vector3(x * s * 1.6, 0.12, 0.75).normalize();
      e.quaternion.setFromUnitVectors(_z, d0); this.headP.add(e);
      this.eyes.push({ m: e, d0, cur: d0.clone() });
    }
    this.ears = [];
    const eg = geoEar(b.head);
    if (eg) for (const s of [1, -1]) {
      const pv = new THREE.Vector3(eg.pivot[0] * s, eg.pivot[1], eg.pivot[2]);
      const grp = new THREE.Group(); grp.position.copy(pv); this.headP.add(grp);
      add(grp, s > 0 ? eg.geo : eg.mir, M.skin, hRest.clone().add(pv), true, true, 'none');
      this.ears.push({ g: grp, s, tilt: eg.E.tilt, x: eg.E.axis === 'x' });
    }
    // legs: two-bone IK chains (hip -> knee), uniform scale
    this.legs = [];
    const bendR = b.legs === 'stompers' || b.legs === 'titan' ? -1 : 1;
    const hips = [[...body.hipF, 1], [-body.hipF[0], body.hipF[1], body.hipF[2], 1], [...body.hipR, -1], [-body.hipR[0], body.hipR[1], body.hipR[2], -1]];
    hips.forEach(([x, y, z, front], i) => {
      const hip = new THREE.Group(); hip.rotation.order = 'ZXY'; hip.position.set(x, y, z); this.bodyP.add(hip);
      const sc = new THREE.Group(); sc.scale.setScalar(ls); hip.add(sc);
      add(sc, leg.upGeo, M.skin, new THREE.Vector3(x, y + ride, z), true, true, leg.upLo);
      const knee = new THREE.Group(); knee.position.y = -leg.Lu; sc.add(knee);
      add(knee, leg.loGeo, M.skin, new THREE.Vector3(x, y + ride - leg.Lu * ls, z), true, true, leg.loLo);
      let ex = null;
      if (leg.extra) { ex = new THREE.Mesh(leg.extra, M.ivory); ex.position.y = -leg.Ll + 0.02; ex.castShadow = true; knee.add(ex); }
      this.legs.push({ hip, knee, ex, front: front > 0, side: x > 0 ? 1 : -1, i, hx: x, hy: y, hz: z, a: leg.Lu * ls, b: leg.Ll * ls, bend: front > 0 ? 1 : bendR, off: GAIT[0][i], sw: false });
    });
    // tail
    const T = TAIL[b.tail]; this.tail = [];
    let par = new THREE.Group(); par.position.set(...body.tail); par.scale.setScalar(Math.max(0.8, B.half * 0.75)); this.bodyP.add(par);
    par.rotation.order = 'YXZ'; this.tailBase = par; this.tailX0 = body.tail[0]; this.tailZ0 = body.tail[2]; this.tailRX = b.tail === 'whip' ? 0.25 : -0.5;
    par.rotation.x = this.tailRX;
    for (let i = 0; i < T.n; i++) {
      const r0 = T.r0 + (T.r1 - T.r0) * (i / T.n), r1 = T.r0 + (T.r1 - T.r0) * ((i + 1) / T.n);
      const seg = new THREE.Group(); if (i) seg.position.z = -T.len; par.add(seg);
      const g = lathe([[0.0001, 0.01], [r0 * 0.9, 0], [r0, -0.02], [(r0 + r1) / 2, -T.len / 2], [r1, -T.len], [r1 * 0.9, -T.len - 0.02], [0.0001, -T.len - r1]]);
      g.rotateX(Math.PI / 2);
      add(seg, g, M.skin, new THREE.Vector3(body.tail[0], body.tail[1] + ride, body.tail[2] - i * T.len), true, true, 'none');
      g.dispose();
      this.tail.push(seg); par = seg;
    }
    if (T.tip === 'club') {
      const g = mesh(build([{ f: ell([0, 0, -0.12], [0.17, 0.13, 0.17]) }, { f: sph([0.12, 0, -0.1], 0.1), k: 0.05, m: true }], 0.01, 12), [0, 0, -0.12], 0.3, 40);
      const m = new THREE.Mesh(g, M.ivory); m.castShadow = true; m.position.z = -T.len; m.userData.own = true; par.add(m);
    }
    if (T.tip === 'spikes') {
      const sp = [];
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) sp.push(curved([[0, 0.02, -k * 0.08], [s * 0.12, 0.12, -0.04 - k * 0.1], [s * 0.2, 0.26, -0.1 - k * 0.12]], 0.03, 0.004));
      const m = new THREE.Mesh(merge(sp), M.ivory); m.castShadow = true; m.position.z = -T.len * 0.5; m.userData.own = true; par.add(m);
    }
  }
  reset() { this.ko = 0; this.mats.uni.uKO.value = 0; this.bodyP.rotation.set(0, 0, 0); this.c.roll = 0; this.c.spinY = 0; this.ikW = 1; }

  // m: { vx, vz (world velocity), yawRate, y (height above ground), pose, look (world point), tired, hurt (0..1), land (0..1) }
  update(dt, m = {}) {
    if (typeof m === 'number') m = {};
    this.t += dt; const t = this.t, uni = this.mats.uni, c = this.c, L = this.legLen, S = this.size;
    uni.uTime2.value = t;
    this.hitT = Math.max(0, this.hitT - dt * 3); uni.uHit.value = this.hitT;
    let P = m.pose || IDLE;
    if (this.ko > 0) P = KO;
    else if (!m.pose && this.att > 0) { // garage show-off bite
      const k = 1 - this.att; this.att = Math.max(0, this.att - dt / 0.7);
      P = k < 0.35 ? { k: 'light', v: 'bite', ph: 'wind', t: k / 0.35 } : k < 0.5 ? { k: 'light', v: 'bite', ph: 'active', t: (k - 0.35) / 0.15 } : { k: 'light', v: 'bite', ph: 'rec', t: (k - 0.5) / 0.5 };
    }
    // locomotion state in the body's frame
    const yaw = this.root.rotation.y, cy = Math.cos(yaw), sy = Math.sin(yaw), vx = m.vx || 0, vz = m.vz || 0, k10 = Math.min(1, dt * 10);
    this.lvx += (vx * cy - vz * sy - this.lvx) * k10; this.lvz += (vx * sy + vz * cy - this.lvz) * k10;
    this.wr += (clamp(m.yawRate || 0, -8, 8) - this.wr) * Math.min(1, dt * 8);
    const acc = (this.lvz - this.pvz) / Math.max(dt, 1e-3); this.pvz = this.lvz; this.acc += (clamp(acc, -40, 40) - this.acc) * Math.min(1, dt * 5);
    const spd = Math.hypot(this.lvx, this.lvz), sp = spd + Math.abs(this.wr) * S * 0.45; this.speed = spd;
    const air = (m.y || 0) > 0.04;
    const g = sp / L > 7 ? 2 : sp / L > 2.4 ? 1 : 0;
    this.beta += (DUTY[g] - this.beta) * Math.min(1, dt * 3);
    this.gAmp += (clamp(sp / 0.5, 0, 1) - this.gAmp) * Math.min(1, dt * 6);
    const stride = clamp(0.3 * L + spd * 0.07, 0.25 * L, 1.05 * L);
    const fq = clamp((this.beta * sp) / stride, this.gAmp > 0.05 ? 1.1 : 0, 4.6);
    this.gph = (this.gph + fq * dt) % 1;
    const beta = this.beta, Ts = fq > 0.01 ? beta / fq : 0;

    // ---- pose targets ----
    const T = { neckX: 0, neckY: 0, neckZ: 0, jaw: 0.03, crouch: 0, pitch: 0, roll: 0, ears: 0, droop: 0, squint: 0, tailX: 0, tailY: 0, lunge: 0, lift: 0, hop: 0, spinY: 0, spine: clamp(this.wr * 0.12, -0.6, 0.6) };
    const k = P.k, ph = P.ph, s = P.t || 0, hd = this.b.head, tl = this.b.tail;
    let rate = 9, ikOn = true;
    if (k === 'light') {
      rate = 20; const F = P.fin ? 1.25 : 1, sd = P.side || 1;
      if (ph === 'wind') {
        T.neckX = -0.3 * s * F; T.neckZ = -0.08 * s; T.jaw = 0.5 * s; T.ears = s; T.crouch = 0.05 * s; T.pitch = -0.06 * s; T.lunge = -0.05 * s;
        if (P.v === 'sweep') T.neckY = 0.7 * sd * s; if (P.v === 'lunge') T.crouch = 0.1 * s; if (P.v === 'snap') T.neckX = -0.5 * s;
      } else if (ph === 'active') {
        T.neckX = 0.42 * F; T.neckZ = 0.3 * F + (P.v === 'lunge' ? 0.15 : 0); T.jaw = 0.55 * (1 - s); T.ears = 1; T.pitch = 0.08; T.lunge = P.v === 'lunge' ? 0.22 : 0.1;
        if (P.v === 'sweep') { T.neckY = 0.7 * sd * (1 - 2 * s); T.spine = -0.3 * sd; }
        if (P.v === 'snap') { T.neckX = 0.05; T.neckY = 0.45 * sd * Math.sin(s * Math.PI); }
      } else { const r = 1 - E3(s); T.neckX = 0.42 * r; T.neckZ = 0.3 * r; T.ears = r; T.pitch = 0.08 * r; T.lunge = 0.1 * r; rate = 10; }
    } else if (k === 'heavy') {
      rate = 16;
      const jawW = hd === 'hippo' ? 1.15 : hd === 'croc' ? 0.85 : hd === 'jaws' ? 0.6 : 0.12, up = hd === 'horn' || hd === 'tusks';
      if (ph === 'wind') {
        T.crouch = 0.15 * s; T.pitch = -0.1 * s; T.lunge = -0.14 * s; T.neckX = (up ? 0.5 : 0.35) * s; T.neckZ = -0.12 * s; T.ears = 1; T.jaw = jawW * s; T.squint = 0.4 * s; T.tailX = 0.12 * s;
        T.neckY = Math.sin(t * 40) * 0.03 * s;
      } else if (ph === 'active') {
        T.lunge = 0.35; T.ears = 1; T.crouch = 0.05;
        if (up) { T.neckX = 0.5 - 1.05 * E3(s); T.pitch = -0.16 * s; if (hd === 'tusks') T.neckY = 0.35 * (P.side || 1) * s; }
        else if (hd === 'antlers') { T.neckX = 0.65; T.lunge = 0.45; T.pitch = 0.12; }
        else { T.neckX = 0.35; T.neckZ = 0.42; T.jaw = jawW * (1 - E3(Math.min(1, s * 1.6))); T.pitch = 0.08; }
        if (P.hold) { rate = 14; T.jaw = 0.12; T.neckZ = 0.2; if (hd === 'croc') { T.roll = P.holdT * 8; T.crouch = 0.12; } else { T.neckY = Math.sin(t * 16) * 0.35; T.neckX = 0.15 + Math.sin(t * 23) * 0.12; } }
      } else { const r = 1 - E3(s); T.lunge = 0.35 * r; T.neckX = 0.3 * r; T.crouch = 0.05 * r; rate = 8; }
    } else if (k === 'charge') {
      rate = 12; T.ears = 1; T.squint = 0.5; T.neckX = 0.5; T.crouch = ph === 'wind' ? 0.12 * s : 0.04; T.pitch = ph === 'active' ? 0.08 : 0;
      if (ph === 'rec') { T.neckX = 0.5 * (1 - s); T.crouch = 0; }
    } else if (k === 'special') {
      rate = 14; T.ears = 1;
      if (tl === 'stub') {
        if (ph === 'wind') { T.pitch = -0.32 * E3(s); T.lift = E3(s); T.crouch = 0.05 * s; T.neckX = -0.2 * s; T.jaw = 0.5 * s; }
        else if (ph === 'active') { T.pitch = 0.14; T.crouch = 0.14; T.jaw = 0.3; rate = 30; }
        else { T.pitch = 0.14 * (1 - s); T.crouch = 0.14 * (1 - s); }
      } else if (tl === 'whip') { if (ph === 'active') { T.spinY = s * TAU; T.hop = Math.sin(s * Math.PI) * 0.12; rate = 60; } }
      else if (tl === 'club') {
        if (ph === 'wind') { T.tailX = 0.3 * E3(s); T.crouch = 0.06 * s; T.pitch = -0.06 * s; }
        else if (ph === 'active') { T.tailX = 0.3 - 0.45 * E3(s); T.pitch = 0.1; T.crouch = 0.1; rate = 30; }
        else T.tailX = -0.15 * (1 - s);
      } else {
        const sd = P.side || 1;
        if (ph === 'wind') { T.tailY = -0.2 * sd * s; T.spinY = -0.3 * sd * s; }
        else if (ph === 'active') { T.spinY = (-0.3 + 1.9 * E3(s)) * sd; T.tailY = 0.25 * sd; rate = 30; }
        else T.spinY = 1.6 * sd * (1 - E3(s));
      }
    } else if (k === 'block') { rate = 14; T.crouch = 0.1; T.neckX = 0.32; T.neckZ = -0.12; T.ears = 1; T.squint = 0.5; T.pitch = -0.04; T.jaw = 0.12; }
    else if (k === 'dodge') { rate = 18; const sd = P.side || 1; T.crouch = s < 0.15 ? 0.14 : 0; T.hop = Math.sin(s * Math.PI) * 0.16; T.roll = -sd * Math.sin(s * Math.PI) * 0.3; T.ears = 1; T.neckX = 0.2; T.spine = sd * 0.35 * Math.sin(s * Math.PI); }
    else if (k === 'stagger') { rate = 14; const r = 1 - s; T.neckY = Math.sin(t * 26) * 0.32 * r; T.neckX = -0.25 * r; T.pitch = -0.12 * r; T.squint = 0.9 * r; T.droop = 0.6 * r; T.jaw = 0.35 * r; T.lunge = -0.1 * r; T.crouch = 0.06 * r; }
    else if (k === 'held') { rate = 12; T.squint = 1; T.droop = 0.8; T.jaw = 0.4; T.neckY = Math.sin(t * 20) * 0.3; T.roll = P.roll ? P.roll * 8 : 0; T.crouch = 0.1; ikOn = !P.roll; }
    else if (k === 'air') { T.neckX = -0.25; T.droop = 0.5; T.squint = 0.5; T.jaw = 0.3; }
    else if (k === 'ko') { ikOn = false; T.droop = 1; T.squint = 1; T.jaw = 0.35; T.neckX = 0.35; T.tailX = -0.06; }
    else { const tired = m.tired || 0; T.jaw = 0.03 + tired * (0.22 + Math.sin(t * 9) * 0.08); T.neckX = tired * 0.12; T.droop = (m.hurt || 0) * 0.35; }
    T.crouch += (m.land || 0) * 0.16;
    if (Math.abs(T.roll) < 0.01 && Math.abs(c.roll) > Math.PI) c.roll = wrap(c.roll);
    if (Math.abs(T.spinY) < 0.01 && Math.abs(c.spinY) > Math.PI) c.spinY = wrap(c.spinY);
    const kk = Math.min(1, dt * rate);
    for (const key in T) c[key] += (T[key] - c[key]) * kk;
    this.ikW += ((ikOn && Math.abs(wrap(c.roll)) < 0.9 ? 1 : 0) - this.ikW) * Math.min(1, dt * 7);
    // head look target
    let lookY = 0;
    if (m.look && k !== 'ko') lookY = clamp(wrap(Math.atan2(m.look.x - this.root.position.x, m.look.z - this.root.position.z) - yaw), -0.7, 0.7) * 0.55;
    this.lookY += (lookY - this.lookY) * Math.min(1, dt * 4);
    // ear twitch + blink
    if ((this.twT -= dt) <= 0) { this.twT = 1.5 + Math.random() * 4; this.tw = 1; this.twS = Math.random() < 0.5 ? -1 : 1; }
    this.tw = Math.max(0, this.tw - dt * 4);
    if ((this.blink -= dt) <= 0) { this.blink = 2 + Math.random() * 4; this.blinkT = 0.16; }
    let bl = 0; if (this.blinkT > 0) { this.blinkT -= dt; bl = Math.sin((1 - Math.max(0, this.blinkT) / 0.16) * Math.PI); }

    // ---- body ----
    const bob = -Math.abs(Math.cos(this.gph * TAU * (g === 2 ? 1 : 2))) * 0.03 * L * this.gAmp;
    const rock = g === 2 ? Math.sin(this.gph * TAU) * 0.06 * this.gAmp : 0;
    const tired = m.tired || 0, breathe = Math.sin(t * (2 + tired * 3.5));
    const bp = this.bodyP;
    bp.position.set(0, this.ride - c.crouch * L + bob + c.hop * L + breathe * 0.005 * S, clamp(c.lunge * S * 0.5, -0.2 * L, 0.35 * L));
    bp.rotation.set(c.pitch + clamp(-this.acc * 0.01, -0.1, 0.1) + rock, c.spinY, c.roll + clamp(-this.wr * spd * 0.03, -0.22, 0.22));
    if (this.ko > 0) { this.ko = Math.min(1, this.ko + dt * 1.5); const e = E3(this.ko); bp.rotation.z = c.roll * (1 - e) + e * 1.45; bp.position.y = this.ride * (1 - e * 0.55); uni.uKO.value = this.ko; }
    const br = breathe * (0.01 + tired * 0.02);
    for (const bm of this.bodyMeshes) bm.scale.set(1 + br * 0.6, 1 + br, 1);
    uni.uSpine.value = c.spine;
    const sk = c.spine * 0.22, shift = (z) => sk * z * z, slope = (z) => Math.atan(2 * sk * z);
    // neck, jaw
    const sway = Math.sin(t * 1.3) * 0.03 + (g === 2 ? Math.sin(this.gph * TAU * 2) * 0.04 * this.gAmp : 0);
    this.neck.position.x = shift(this.neckZ0); this.neck.position.z = this.neckZ0 + c.neckZ * S * 0.5;
    this.neck.rotation.set(c.neckX + sway, c.neckY + this.lookY + slope(this.neckZ0), 0);
    this.jaw.rotation.x = c.jaw;
    // ears
    const tw = this.tw * this.twS * Math.sin(this.tw * 9);
    for (const e of this.ears) {
      if (e.x) e.g.rotation.set(0, e.s * c.ears * 0.7 + tw * 0.3, -e.s * (c.droop * 0.6 - 0.05));
      else e.g.rotation.set(-0.08 - c.ears * 0.95 - c.droop * 0.25 + tw * 0.25, tw * 0.2 * e.s, -e.s * (e.tilt + c.droop * 0.9 + c.ears * 0.15));
    }
    // eyes: track the look target, blink, squint
    const lid = Math.max(0.1, 1 - bl * 0.9 - c.squint * 0.45);
    for (const E of this.eyes) {
      _d.copy(E.d0);
      if (m.look && k !== 'ko') {
        _v.copy(m.look); this.headP.worldToLocal(_v); _v.sub(E.m.position).normalize();
        const a = E.d0.angleTo(_v); _d.lerp(_v, a > 0.55 ? 0.55 / a : 1).normalize();
      }
      E.cur.lerp(_d, Math.min(1, dt * 12)).normalize();
      E.m.quaternion.setFromUnitVectors(_z, E.cur); E.m.scale.set(1, lid, 1);
    }
    // ---- legs: gait phase -> foot target (root frame) -> two-bone IK ----
    bp.updateMatrix(); _m.copy(bp.matrix).invert();
    const groundY = -(m.y || 0), cS = Math.cos(c.spinY), sS = Math.sin(c.spinY);
    for (const Lg of this.legs) {
      let dOff = GAIT[g][Lg.i] - Lg.off; dOff -= Math.round(dOff); Lg.off = (Lg.off + dOff * Math.min(1, dt * 4) + 1) % 1;
      const hx = Lg.hx + shift(Lg.hz), hz = Lg.hz; Lg.hip.position.x = hx;
      let fx = hx * 1.04, fz = hz, fy = groundY;
      if (air) { fy = this.ride + Lg.hy - L * 0.78; fz += (Lg.front ? 0.14 : -0.14) * L; }
      else {
        const vhx = this.lvx + this.wr * hz, vhz = this.lvz - this.wr * hx;
        let Dx = vhx * Ts, Dz = vhz * Ts; const Dl = Math.hypot(Dx, Dz), Dm = 1.1 * L; if (Dl > Dm) { Dx *= Dm / Dl; Dz *= Dm / Dl; }
        const p = (this.gph + Lg.off) % 1; let ox, oz, lift = 0;
        if (p < beta) { const u = p / beta; ox = Dx * (0.5 - u); oz = Dz * (0.5 - u); if (Lg.sw) { Lg.sw = false; if (this.gAmp > 0.4) this.foot++; } }
        else { const u = (p - beta) / (1 - beta), e = E3(u); ox = Dx * (e - 0.5); oz = Dz * (e - 0.5); lift = Math.sin(Math.PI * u) * (0.05 + Math.min(0.16, sp * 0.016)) * L; Lg.sw = true; }
        fx += ox * this.gAmp; fz += oz * this.gAmp; fy += lift * this.gAmp + c.hop * L * 0.85;
        if (Lg.front && c.lift > 0) { fy += c.lift * 0.42 * L; fz += c.lift * 0.12 * L; }
      }
      _v.set(fx * cS + fz * sS, fy, -fx * sS + fz * cS).applyMatrix4(_m);
      const dx = _v.x - hx, dy = _v.y - Lg.hy, dz = _v.z - hz, a = Lg.a, b = Lg.b;
      const rz = Math.atan2(dx, -dy), dn = Math.hypot(dx, dy);
      const D = clamp(Math.hypot(dn, dz), Math.abs(a - b) + 1e-3, (a + b) * 0.999);
      const aj = Math.atan2(dz, dn), al = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), kn = Math.PI - Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1));
      const w = this.ikW, hX = Lg.bend > 0 ? al - aj : -(aj + al), kX = Lg.bend > 0 ? -kn : kn;
      Lg.hip.rotation.set(hX * w + (Lg.front ? 0.35 : -0.3) * (1 - w), 0, rz * w + Lg.side * 0.2 * (1 - w));
      Lg.knee.rotation.x = kX * w + (Lg.bend > 0 ? -0.7 : 0.7) * (1 - w);
      if (Lg.ex) Lg.ex.rotation.x = -(Lg.hip.rotation.x + Lg.knee.rotation.x);
    }
    // ---- tail ----
    const tb = this.tailBase;
    tb.position.x = this.tailX0 + shift(this.tailZ0);
    tb.rotation.set(this.tailRX + c.tailX * 0.6, slope(this.tailZ0) + c.tailY, 0);
    const limp = this.ko > 0 ? 0.15 : 1;
    this.tail.forEach((sg, i) => {
      const kf = (i + 1) / this.tail.length;
      sg.rotation.y = (Math.sin(t * 2.4 - i * 0.6) * (0.12 + sp * 0.01) * kf + this.wr * 0.03) * limp + c.tailY * 0.5;
      sg.rotation.x = (tl === 'whip' ? 0.05 : 0.09) + Math.sin(t * 1.7 - i * 0.5) * 0.04 * limp + c.tailX;
    });
  }
  bite() { this.att = 1; }
  hit() { this.hitT = 1; }
}
