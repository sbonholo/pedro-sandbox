// Geometry toolkit: everything in the game is modelled in code from these pieces.
// Shapes are built, bent and displaced, given crisp-or-smooth normals, UVs with even texel density,
// a vertex tint, and (for characters) a bone, then merged so each character or city block is a few draw calls.
import * as THREE from '../three.js';
import { fbm3 } from '../core/util.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const KEEP = ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight'];
const D2R = Math.PI / 180;

export function col3(c) { if (Array.isArray(c)) return c; if (typeof c === 'number' && c <= 4) return [c, c, c]; const k = new THREE.Color(c); return [k.r, k.g, k.b]; }

export function tint(g, c) {
  const [r, gg, b] = col3(c), n = g.attributes.position.count;
  let a = g.attributes.color; if (!a) { a = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('color', a); }
  for (let i = 0; i < n; i++) a.setXYZ(i, r, gg, b);
  return g;
}

// Finish a geometry: non-indexed, with exactly position / normal / uv / colour (+ skin if present).
export function fin(g, c) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (c !== undefined && c !== null) tint(g, c); else if (!g.attributes.color) tint(g, 1);
  g.morphAttributes = {}; g.clearGroups();
  return g;
}

// p: position, r: rotation in degrees (pitch x, yaw y, roll z; yaw is applied last), s: scale (number or [x,y,z]).
export function xf(g, p, r, s) {
  _p.set(0, 0, 0); _q.identity(); _s.set(1, 1, 1);
  if (p) _p.set(p[0], p[1], p[2]);
  if (r) _q.setFromEuler(_e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'YXZ'));
  if (s !== undefined && s !== null) { if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]); }
  g.applyMatrix4(_m.compose(_p, _q, _s));
  return g;
}
export const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
// A copy mirrored left-to-right (x -> -x) with the triangle winding corrected.
export function mirror(g) {
  const c = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(c.attributes)) {
    const a = c.attributes[k], n = a.itemSize, arr = a.array;
    if (k === 'position' || k === 'normal') for (let i = 0; i < a.count; i++) arr[i * n] = -arr[i * n];
    for (let t = 0; t < a.count; t += 3) for (let j = 0; j < n; j++) { const x = arr[(t + 1) * n + j]; arr[(t + 1) * n + j] = arr[(t + 2) * n + j]; arr[(t + 2) * n + j] = x; }
  }
  return c;
}

// Hard edges stay hard, gentle curves become smooth. Use after any deformation.
export function crease(g, deg = 38) { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'uv' && k !== 'color') g.deleteAttribute(k); return THREE.toCreasedNormals(g, deg * D2R); }

// Box-projected UVs: s tiles per metre, so every surface gets the same texel density.
export function boxUV(g, s = 1) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, n = p.count; const uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2);
  for (let i = 0; i < n; i += 3) {
    const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i);
    const ux = p.getX(i + 1) - ax, uy = p.getY(i + 1) - ay, uz = p.getZ(i + 1) - az, vx = p.getX(i + 2) - ax, vy = p.getY(i + 2) - ay, vz = p.getZ(i + 2) - az;
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      if (nx >= ny && nx >= nz) uv.setXY(i + k, z * s, y * s); else if (ny >= nz) uv.setXY(i + k, x * s, z * s); else uv.setXY(i + k, x * s, y * s);
    }
  }
  g.setAttribute('uv', uv);
  return g;
}
export function uvScale(g, su, sv, ou = 0, ov = 0) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov); return g; }

// ---------------------------------------------------------------- primitives
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const rbox = (w, h, d, r = 0.02, seg = 2) => new THREE.RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
export const sph = (r, ws = 16, hs = 12, a0 = 0, a1 = Math.PI * 2, t0 = 0, t1 = Math.PI) => new THREE.SphereGeometry(r, ws, hs, a0, a1, t0, t1);
export const cyl = (rt, rb, h, seg = 16, open = false, hseg = 1) => new THREE.CylinderGeometry(rt, rb, h, seg, hseg, open);
export const cone = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg);
export const caps = (r, len, cs = 4, rs = 12) => new THREE.CapsuleGeometry(r, len, cs, rs);
export const tor = (R, r, rs = 8, ts = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc);
export const lathe = (pts, seg = 20, a0 = 0, a1 = Math.PI * 2) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg, a0, a1);
export const hull = (pts) => new THREE.ConvexGeometry(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));

// A flat outline given thickness and a chamfer. Lies in XY, centred on Z.
export function plate(pts, depth, bevel = 0.008, bseg = 1) {
  const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(1e-3, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: bseg, steps: 1, curveSegments: 6 });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

// A lumpy stone. detail 1 = 80 faces, 2 = 320, 3 = 1280. smooth: false keeps facets.
export function rock(r, detail = 2, seed = 1, amp = 0.3, freq = 1.3, smooth = true) {
  let g = new THREE.IcosahedronGeometry(r, detail); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    _p.fromBufferAttribute(p, i); const l = _p.length() || 1; const x = _p.x / l, y = _p.y / l, z = _p.z / l;
    const n = fbm3(x * freq + seed * 3.1, y * freq + seed * 1.7, z * freq - seed * 2.3, 4);
    const k = 1 + (n - 0.5) * 2 * amp; p.setXYZ(i, _p.x * k, _p.y * k, _p.z * k);
  }
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  if (smooth) { g = THREE.mergeVertices(g, 1e-4); g.computeVertexNormals(); g = g.toNonIndexed(); } else g.computeVertexNormals();
  return g;
}

// A tube with a changing radius along a smooth path (tails, horns, cables, limbs, branches).
export function tube(pts, radii, rs = 8, seg = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const N = seg || (pts.length - 1) * 4, fr = curve.computeFrenetFrames(N, false);
  const rad = (t) => (typeof radii === 'function' ? radii(t) : Array.isArray(radii) ? (() => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)); return radii[i] + (radii[i + 1] - radii[i]) * (f - i); })() : radii);
  const pos = [], uv = [], idx = [], len = curve.getLength();
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = curve.getPointAt(t), r = rad(t), n = fr.normals[i], b = fr.binormals[i];
    for (let j = 0; j <= rs; j++) {
      const a = (j / rs) * Math.PI * 2, cs = Math.cos(a) * r, sn = Math.sin(a) * r;
      pos.push(c.x + n.x * cs + b.x * sn, c.y + n.y * cs + b.y * sn, c.z + n.z * cs + b.z * sn); uv.push(j / rs, t * len);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j, b2 = a + rs + 1; idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
  // end caps
  for (const [i, flip] of [[0, false], [N, true]]) {
    if (rad(i / N) < 1e-4) continue;
    const c = curve.getPointAt(i / N), ci = pos.length / 3; pos.push(c.x, c.y, c.z); uv.push(0.5, (i / N) * len);
    for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j; if (flip) idx.push(ci, a, a + 1); else idx.push(ci, a + 1, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- deformers
// Wrap a shape that faces +Z around a cylinder of radius R ('y' = around the vertical axis, 'x' = around the horizontal one).
export function bend(g, R, axis = 'y') {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (axis === 'y') { const t = x / R; p.setXYZ(i, (R + z) * Math.sin(t), y, (R + z) * Math.cos(t) - R); } else { const t = y / R; p.setXYZ(i, x, (R + z) * Math.sin(t), (R + z) * Math.cos(t) - R); }
  }
  p.needsUpdate = true; return g;
}
// Scale the cross-section along an axis from k0 (at the low end) to k1 (at the high end).
export function taper(g, axis, k0, k1) {
  g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, ai = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const lo = b.min.getComponent(ai), span = b.max.getComponent(ai) - lo || 1, c = [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], k = k0 + (k1 - k0) * ((v[ai] - lo) / span);
    for (let j = 0; j < 3; j++) if (j !== ai) v[j] = c[j] + (v[j] - c[j]) * k;
    p.setXYZ(i, v[0], v[1], v[2]);
  }
  return g;
}
// Push vertices in and out with noise, for organic or broken surfaces.
export function lumpy(g, amp, freq = 2, seed = 0) {
  const p = g.attributes.position; g.computeBoundingSphere(); const c = g.boundingSphere.center;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = fbm3(x * freq + seed, y * freq + seed * 1.3, z * freq - seed, 3) - 0.5;
    _p.set(x - c.x, y - c.y, z - c.z).normalize(); p.setXYZ(i, x + _p.x * n * amp * 2, y + _p.y * n * amp * 2, z + _p.z * n * amp * 2);
  }
  return g;
}
export function warpFn(g, fn) { const p = g.attributes.position, v = [0, 0, 0]; for (let i = 0; i < p.count; i++) { v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); fn(v); p.setXYZ(i, v[0], v[1], v[2]); } return g; }

// ---------------------------------------------------------------- skinning
export function skin(g, bone) {
  const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return g;
}
// fn(x, y, z) -> [boneA, boneB, weightOfB]
export function skinBlend(g, fn) {
  const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const r = fn(p.getX(i), p.getY(i), p.getZ(i)); si[i * 4] = r[0]; si[i * 4 + 1] = r[1]; sw[i * 4] = 1 - r[2]; sw[i * 4 + 1] = r[2]; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

export function merge(list) { const g = THREE.mergeGeometries(list, false); for (const x of list) x.dispose(); return g; }

// Collects finished pieces per material, then turns each pile into one mesh.
export class Batch {
  constructor() { this.b = {}; }
  add(key, g, c) { (this.b[key] || (this.b[key] = [])).push(fin(g, c)); return this; }
  geometries() { const out = {}; for (const k in this.b) if (this.b[k].length) out[k] = merge(this.b[k]); this.b = {}; return out; }
  meshes(mats, o = {}) {
    const out = [], gs = this.geometries();
    for (const k in gs) {
      const m = new THREE.Mesh(gs[k], mats[k]); m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; m.name = k;
      if (o.layer) m.layers.set(o.layer);
      out.push(m);
    }
    return out;
  }
}

// Many copies of one shape (rubble, lamp posts, debris): one draw call per shape.
export class Inst {
  constructor(geometry, material, o = {}) { this.g = geometry; this.mat = material; this.items = []; this.o = o; }
  add(p, r, s, c) { this.items.push({ p, r, s, c }); return this; }
  build() {
    const n = this.items.length; if (!n) return null;
    const m = new THREE.InstancedMesh(this.g, this.mat, n); const col = new THREE.Color();
    this.items.forEach((it, i) => {
      _p.set(it.p[0], it.p[1], it.p[2]); _q.setFromEuler(_e.set((it.r ? it.r[0] : 0) * D2R, (it.r ? it.r[1] : 0) * D2R, (it.r ? it.r[2] : 0) * D2R));
      if (typeof it.s === 'number') _s.set(it.s, it.s, it.s); else if (it.s) _s.set(it.s[0], it.s[1], it.s[2]); else _s.set(1, 1, 1);
      m.setMatrixAt(i, _m.compose(_p, _q, _s));
      if (it.c !== undefined) { const c = col3(it.c); m.setColorAt(i, col.setRGB(c[0], c[1], c[2])); } else if (this.o.colors) m.setColorAt(i, col.setRGB(1, 1, 1));
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = this.o.cast !== false; m.receiveShadow = this.o.receive !== false; m.computeBoundingSphere();
    return m;
  }
}
