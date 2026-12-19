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
      { f: ell([0.1, 0.23, 0.03], [0.05, 0.11, 0.03]), k: 0.04, m: true }, { f: ell([0.1, 0.24, 0.055], [0.033, 0.08, 0.015]), sub: true, k: 0.01, m: true },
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
      { f: ell([0.15, 0.25, 0.0], [0.06, 0.11, 0.04]), k: 0.05, m: true }, { f: ell([0.1, 0.17, 0.2], [0.07, 0.04, 0.07]), k: 0.05, m: true },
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
      { f: ell([0.22, 0.36, 0.08], [0.1, 0.09, 0.1]), k: 0.08, m: true }, { f: ell([0.2, 0.44, -0.04], [0.05, 0.06, 0.03]), k: 0.03, m: true },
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
      { f: ell([0.17, 0.28, -0.02], [0.05, 0.12, 0.04]), k: 0.05, m: true }, { f: ell([0.21, 0.08, 0.2], [0.08, 0.09, 0.12]), k: 0.06, m: true },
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
      { f: ell([0.15, 0.16, -0.02], [0.09, 0.04, 0.05]), k: 0.04, m: true },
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
  const uni = { uSkin: { value: SK }, uScale: { value: 1 }, uHit: { value: 0 }, uKO: { value: 0 }, uTime2: { value: 0 }, tDet: { value: SK === 5 ? tex.scales : tex.wrinkle }, tFur: { value: tex.fur }, uFurLen: { value: 0.03 }, uShells: { value: 12 } };
  const skin = new THREE.MeshPhysicalMaterial({ roughness: 0.6, metalness: 0, clearcoat: SK === 7 ? 0.8 : SK === 0 ? 0.12 : SK === 5 ? 0.25 : 0, clearcoatRoughness: 0.4, sheen: fur ? 0.6 : 0, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.8, 0.75, 0.65) });
  const det = SK === 5 ? 0.006 : SK >= 1 && SK <= 4 ? 0.0015 : 0.004;
  const hook = (fn) => (sh) => { Object.assign(sh.uniforms, uni); fn(sh); };
  const common = (sh, isFur) => {
    sh.vertexShader = 'attribute vec3 aRest; varying vec3 vRest; varying vec3 vLP; varying vec3 vLN; uniform float uFurLen, uShells;\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest = aRest; vLP = position; vLN = normal;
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
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += gE + vec3(1.6,0.35,0.25)*uHit*2.0 + alb*vec3(0.9,0.32,0.22)*pow(1.0-abs(dot(normalize(vNormal), normalize(vViewPosition))),3.0)*0.18;`)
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
function withRest(geo, offset) {
  const g = geo.clone(), p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i) + offset.x; a[i * 3 + 1] = p.getY(i) + offset.y; a[i * 3 + 2] = p.getZ(i) + offset.z; }
  g.setAttribute('aRest', new THREE.BufferAttribute(a, 3));
  return g;
}

export class Beast {
  constructor(build, tex, quality = { shells: 12 }) {
    this.b = { ...build };
    this.root = new THREE.Group();
    this.t = 0; this.phase = 0; this.speed = 0; this.att = 0; this.attKind = ''; this.charge = 0; this.spin = 0; this.hitT = 0; this.ko = 0;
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
    const ride = legTot - (body.hipF[1] + body.hipR[1]) / 2;
    this.ride = ride; this.size = B.half; this.legLen = legTot;
    M.uni.uScale.value = Math.max(0.8, B.half * 0.75);
    M.uni.uFurLen.value = 0.022 * Math.sqrt(B.half);
    M.uni.uShells.value = this.q.shells;
    const add = (parent, geo, mat, rest, own = true, cast = true, proxy = null) => {
      const g = rest ? withRest(geo, rest) : geo;
      const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.userData.own = own && !!rest;
      parent.add(m);
      if (M.fur && rest && mat === M.skin && this.q.shells > 0 && proxy !== 'none') {
        const f = new THREE.InstancedMesh(proxy && proxy !== 'none' ? withRest(proxy, rest) : g, M.furMat, this.q.shells);
        for (let i = 0; i < this.q.shells; i++) f.setMatrixAt(i, new THREE.Matrix4());
        f.frustumCulled = false; f.castShadow = false; f.receiveShadow = true; parent.add(f);
      }
      return m;
    };
    const R = this.root;
    this.bodyP = new THREE.Group(); this.bodyP.position.y = ride; R.add(this.bodyP);
    add(this.bodyP, body.geo, M.skin, new THREE.Vector3(0, 0, 0), true, true, body.lo);
    // head
    this.neck = new THREE.Group(); this.neck.position.set(...body.neck); this.bodyP.add(this.neck);
    this.headP = new THREE.Group(); this.headP.scale.setScalar(hsc); this.neck.add(this.headP);
    const hOff = new THREE.Vector3(...body.neck);
    add(this.headP, head.geo, M.skin, hOff.clone().multiplyScalar(1 / hsc), true, true, head.lo);
    this.jaw = new THREE.Group(); this.jaw.position.set(...head.jaw.pivot); this.headP.add(this.jaw);
    const jg = head.jawGeo.clone(); jg.translate(-head.jaw.pivot[0], -head.jaw.pivot[1], -head.jaw.pivot[2]);
    add(this.jaw, jg, M.skin, hOff.clone().multiplyScalar(1 / hsc).add(new THREE.Vector3(...head.jaw.pivot)));
    if (head.teethGeo) { const t = head.teethGeo.clone(); t.translate(-head.jaw.pivot[0], -head.jaw.pivot[1], -head.jaw.pivot[2]); add(this.jaw, t, M.ivory, null, false, false); }
    if (head.ivoryGeo) add(this.headP, head.ivoryGeo, M.ivory, null, false);
    for (const [x, y, z, r] of head.eyes) for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), M.eye); e.position.set(x * s, y, z);
      e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x * s * 1.6, 0.12, 0.75).normalize());
      this.headP.add(e);
    }
    // legs
    this.legs = [];
    const hips = [[...body.hipF, 1], [-body.hipF[0], body.hipF[1], body.hipF[2], 1], [...body.hipR, -1], [-body.hipR[0], body.hipR[1], body.hipR[2], -1]];
    hips.forEach(([x, y, z, front], i) => {
      const hip = new THREE.Group(); hip.position.set(x, y, z); this.bodyP.add(hip);
      const sy = (ride + y) / legTot; // stretch so every foot touches ground
      const sc = new THREE.Group(); sc.scale.set(ls, ls * sy, ls); hip.add(sc);
      add(sc, leg.upGeo, M.skin, new THREE.Vector3(x, y + ride, z), true, true, leg.upLo);
      const knee = new THREE.Group(); knee.position.y = -leg.Lu; sc.add(knee);
      add(knee, leg.loGeo, M.skin, new THREE.Vector3(x, y + ride - leg.Lu * ls, z), true, true, leg.loLo);
      if (leg.extra) { const e = new THREE.Mesh(leg.extra, M.ivory); e.position.y = -leg.Ll + 0.02; e.castShadow = true; knee.add(e); }
      this.legs.push({ hip, knee, front: front > 0, side: x > 0 ? 1 : -1, i });
    });
    // tail
    const T = TAIL[b.tail]; this.tail = [];
    let par = new THREE.Group(); par.position.set(...body.tail); par.scale.setScalar(Math.max(0.8, B.half * 0.75)); this.bodyP.add(par);
    par.rotation.x = b.tail === 'whip' ? 0.25 : -0.5;
    for (let i = 0; i < T.n; i++) {
      const r0 = T.r0 + (T.r1 - T.r0) * (i / T.n), r1 = T.r0 + (T.r1 - T.r0) * ((i + 1) / T.n);
      const seg = new THREE.Group(); if (i) seg.position.z = -T.len; par.add(seg);
      const g = lathe([[0.0001, 0.01], [r0 * 0.9, 0], [r0, -0.02], [(r0 + r1) / 2, -T.len / 2], [r1, -T.len], [r1 * 0.9, -T.len - 0.02], [0.0001, -T.len - r1]]);
      g.rotateX(Math.PI / 2);
      add(seg, g, M.skin, new THREE.Vector3(body.tail[0], body.tail[1] + ride, body.tail[2] - i * T.len), true, true, 'none');
      this.tail.push(seg); par = seg;
    }
    if (T.tip === 'club') {
      const g = mesh(build([{ f: ell([0, 0, -0.12], [0.17, 0.13, 0.17]) }, { f: sph([0.12, 0, -0.1], 0.1), k: 0.05, m: true }], 0.01, 12), [0, 0, -0.12], 0.3, 40);
      const m = new THREE.Mesh(g, M.ivory); m.castShadow = true; m.position.z = -T.len; par.add(m);
    }
    if (T.tip === 'spikes') {
      const sp = [];
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) sp.push(curved([[0, 0.02, -k * 0.08], [s * 0.12, 0.12, -0.04 - k * 0.1], [s * 0.2, 0.26, -0.1 - k * 0.12]], 0.03, 0.004));
      const m = new THREE.Mesh(merge(sp), M.ivory); m.castShadow = true; m.position.z = -T.len * 0.5; par.add(m);
    }
    this.shadowBlob = null;
  }

  // motion: speed (m/s), turn rate; called every frame
  update(dt, speed, turn = 0) {
    this.t += dt; const t = this.t;
    this.mats.uni.uTime2.value = t;
    this.hitT = Math.max(0, this.hitT - dt * 3); this.mats.uni.uHit.value = this.hitT;
    this.speed += (speed - this.speed) * Math.min(1, dt * 8);
    const sp = Math.abs(this.speed), stride = this.legLen * 2.0;
    this.phase += (sp / stride) * Math.PI * 2 * dt * (this.speed >= 0 ? 1 : -1);
    const gallop = sp > 7;
    const amp = Math.min(0.75, sp / (this.legLen * 7 + 0.5));
    for (const L of this.legs) {
      const off = gallop ? (L.front ? 0 : Math.PI) + (L.side > 0 ? 0 : 0.5) : (L.front === (L.side > 0) ? 0 : Math.PI);
      const s = Math.sin(this.phase + off), c = Math.cos(this.phase + off);
      L.hip.rotation.x = s * amp * (L.front ? 1 : 0.9);
      L.knee.rotation.x = (L.front ? -1 : 1) * Math.max(0, c) * amp * 1.3;
    }
    const breathe = Math.sin(t * 2.2) * 0.012;
    this.bodyP.position.y = this.ride + Math.abs(Math.sin(this.phase)) * amp * 0.06 * this.legLen + breathe;
    this.bodyP.rotation.x = (gallop ? Math.sin(this.phase) * 0.06 : 0) + this.speed * 0.006;
    this.bodyP.rotation.z += ((-turn * 0.12) - this.bodyP.rotation.z) * Math.min(1, dt * 6);
    // head
    let hx = Math.sin(t * 1.3) * 0.03 + (gallop ? Math.sin(this.phase * 2) * 0.04 : 0), hz = 0, jaw = 0.03 + Math.max(0, Math.sin(t * 0.7)) * 0.04;
    if (this.att > 0) {
      const k = 1 - this.att; // 0..1 progress
      const strike = Math.sin(Math.min(1, k * 1.6) * Math.PI);
      hx += strike * 0.45; hz = strike * 0.25 * this.size; jaw = strike * (this.b.head === 'hippo' ? 1.0 : 0.65);
      this.att = Math.max(0, this.att - dt / 0.38);
    }
    if (this.charge > 0) { hx += 0.4; this.charge = Math.max(0, this.charge - dt); }
    this.neck.rotation.x += (hx - this.neck.rotation.x) * Math.min(1, dt * 14);
    this.neck.position.z += (BODYNECK(this) + hz - this.neck.position.z) * Math.min(1, dt * 14);
    this.jaw.rotation.x += (jaw - this.jaw.rotation.x) * Math.min(1, dt * 18);
    // tail
    this.tail.forEach((s, i) => {
      const k = (i + 1) / this.tail.length;
      s.rotation.y = Math.sin(t * 2.4 - i * 0.6) * (0.12 + sp * 0.01) * k + (this.spin > 0 ? Math.sin(i) * 0.2 : 0);
      s.rotation.x = (this.b.tail === 'whip' ? 0.05 : 0.09) + Math.sin(t * 1.7 - i * 0.5) * 0.04;
    });
    if (this.spin > 0) { this.spin = Math.max(0, this.spin - dt / 0.5); this.root.children[0].rotation.y = (1 - this.spin) * Math.PI * 2; }
    else this.root.children[0].rotation.y = 0;
    // KO
    if (this.ko > 0) { this.ko = Math.min(1, this.ko + dt * 1.5); this.bodyP.rotation.z = this.ko * 1.45; this.bodyP.position.y = this.ride * (1 - this.ko * 0.55); this.mats.uni.uKO.value = this.ko; }
  }
  bite() { this.att = 1; }
  hit() { this.hitT = 1; }
}
const BODYNECK = (b) => geoBody(b.b.body).neck[2];
