// Ground-cover geometry: grass tufts, ferns, flowers, mushrooms, rocks, litter leaves
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, simplex } from './noise.js';

export function grassTuft(seed, blades = 7, dry = 0.15) {
  const r = rng(seed), P = [], N = [], C = [], I = [];
  const SEG = 5;
  for (let b = 0; b < blades; b++) {
    const ang = r() * Math.PI * 2, off = r() * 0.06;
    const ox = Math.cos(ang) * off, oz = Math.sin(ang) * off;
    const h = r.range(0.45, 1.0), w = r.range(0.006, 0.011);
    const yaw = r() * Math.PI * 2, bend = r.range(0.15, 0.55) * h;
    const fx = Math.cos(yaw), fz = Math.sin(yaw), rx = -fz, rz = fx;
    const isDry = r() < dry;
    const base = isDry ? [0.22, 0.18, 0.08] : [0.06, 0.10, 0.025];
    const tip = isDry ? [0.55, 0.45, 0.22] : [r.range(0.22, 0.34), r.range(0.36, 0.46), r.range(0.06, 0.1)];
    const b0 = P.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, y = t * h, f = bend * t * t;
      const cx = ox + fx * f, cz = oz + fz * f, ww = w * (1 - t * 0.92);
      const nx = -fx * 0.5, ny = 0.8, nz = -fz * 0.5;
      for (const s of [-1, 1]) {
        P.push(cx + rx * ww * s, y, cz + rz * ww * s);
        const l = Math.hypot(nx + rx * s * 0.3, ny, nz + rz * s * 0.3);
        N.push((nx + rx * s * 0.3) / l, ny / l, (nz + rz * s * 0.3) / l);
        C.push(base[0] + (tip[0] - base[0]) * t, base[1] + (tip[1] - base[1]) * t, base[2] + (tip[2] - base[2]) * t);
      }
    }
    for (let i = 0; i < SEG; i++) { const a = b0 + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}

export function fernPlant(seed) {
  const r = rng(seed), P = [], N = [], UV = [], I = [];
  const fronds = Math.floor(r.range(8, 12)), SEG = 9;
  for (let f = 0; f < fronds; f++) {
    const az = (f / fronds) * Math.PI * 2 + r.range(-0.2, 0.2);
    const len = r.range(0.65, 1.05), wid = len * 0.42;
    const tilt = r.range(0.55, 0.95);
    const dx = Math.cos(az), dz = Math.sin(az);
    let px = 0, py = 0.02, pz = 0;
    let vy = Math.cos(tilt), vh = Math.sin(tilt);
    const b0 = P.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      const rx = -dz, rz = dx;
      const roll = 0.25 * (1 - t);
      for (const s of [-1, 1]) {
        P.push(px + rx * wid * 0.5 * s, py + s * roll * wid * 0.2 - Math.abs(s) * 0.0, pz + rz * wid * 0.5 * s);
        const nx = -dx * vy * 0.4, ny = 1, nz = -dz * vy * 0.4, l = Math.hypot(nx, ny, nz);
        N.push(nx / l, ny / l, nz / l);
        UV.push(s < 0 ? 0 : 1, t);
      }
      const step = len / SEG;
      px += dx * vh * step; pz += dz * vh * step; py += vy * step;
      vy -= 0.24; const l = Math.hypot(vy, vh); vy /= l; vh /= l;
    }
    for (let i = 0; i < SEG; i++) { const a = b0 + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  return g;
}

// tile: 0 bluebell, 1 anemone, 2 celandine (atlas has 3 tiles)
export function flowerGeo(tile, seed) {
  const r = rng(seed), P = [], N = [], UV = [], I = [];
  const h = tile === 0 ? r.range(0.24, 0.34) : r.range(0.12, 0.18), w = h;
  const u0 = tile / 3, u1 = (tile + 1) / 3;
  for (let k = 0; k < 2; k++) {
    const a = k * Math.PI / 2 + r() * 0.5, cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2;
    const b = P.length / 3;
    P.push(-cx, 0, -cz, cx, 0, cz, cx, h, cz, -cx, h, -cz);
    for (let i = 0; i < 4; i++) N.push(0, 1, 0);
    UV.push(u0, 0, u1, 0, u1, 1, u0, 1);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  if (tile > 0) { // upward facing head
    const s = h * 0.42, y = h * 0.62, b = P.length / 3, tl = r.range(-0.3, 0.3);
    P.push(-s, y - tl * s, -s, s, y + tl * s, -s, s, y + tl * s, s, -s, y - tl * s, s);
    for (let i = 0; i < 4; i++) N.push(0, 1, 0);
    const cu = (tile + 0.5) / 3, hw = 0.115, v0 = 0.6 - 0.34, v1 = 0.94;
    UV.push(cu - hw, v0, cu + hw, v0, cu + hw, v1, cu - hw, v1);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  return g;
}

function colorize(g, c) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function merge(gs) {
  // simple non-indexed merge
  const P = [], N = [], C = [];
  for (const g0 of gs) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
export function mushroom(type, seed) {
  const r = rng(seed);
  const cap = [], gs = [];
  if (type === 0) { // bolete: thick stem, broad brown cap
    const R = 0.07 * r.range(0.8, 1.3), Hs = R * r.range(0.9, 1.3);
    const prof = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * Math.PI / 2; prof.push(new THREE.Vector2(Math.cos(a) * R * (1 + 0.05 * Math.sin(t * 9)), Hs + Math.sin(a) * R * 0.55)); }
    prof.reverse(); prof.push(new THREE.Vector2(0.0001, Hs + R * 0.55));
    const top = new THREE.LatheGeometry(prof.reverse(), 24);
    gs.push(colorize(top, [0.20, 0.09, 0.035]));
    const under = new THREE.CircleGeometry(R * 0.98, 24); under.rotateX(Math.PI / 2); under.translate(0, Hs + 0.002, 0);
    gs.push(colorize(under, [0.55, 0.48, 0.18]));
    const stem = new THREE.CylinderGeometry(R * 0.32, R * 0.42, Hs + 0.02, 14); stem.translate(0, Hs / 2 - 0.01, 0);
    gs.push(colorize(stem, [0.62, 0.55, 0.42]));
  } else { // small cluster of slender capped mushrooms
    const n = Math.floor(r.range(3, 7));
    for (let k = 0; k < n; k++) {
      const R = 0.022 * r.range(0.7, 1.3), Hs = r.range(0.04, 0.09);
      const ox = r.range(-0.05, 0.05), oz = r.range(-0.05, 0.05), lean = r.range(-0.3, 0.3);
      const capG = new THREE.SphereGeometry(R, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); capG.scale(1, 0.7, 1); capG.translate(ox + lean * Hs, Hs, oz);
      gs.push(colorize(capG, type === 1 ? [0.75, 0.42, 0.08] : [0.7, 0.66, 0.55]));
      const st = new THREE.CylinderGeometry(R * 0.18, R * 0.25, Hs, 6); st.rotateZ(-lean); st.translate(ox + lean * Hs / 2, Hs / 2, oz);
      gs.push(colorize(st, [0.72, 0.62, 0.42]));
    }
  }
  return merge(gs);
}

// 3D noise for rocks via rotated 2D slices
const n3 = (x, y, z) => (simplex(x, y) + simplex(y + 31.7, z) + simplex(z - 17.3, x + 5.1)) / 3;
export function rockGeo(seed, detail = 22) {
  const r = rng(seed);
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  const sx = r.range(0.9, 1.5), sy = r.range(0.45, 0.8), sz = r.range(0.8, 1.2);
  const o = r() * 100, cut = r.range(-0.35, -0.15);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let d = 1 + 0.28 * n3(v.x * 1.2 + o, v.y * 1.2, v.z * 1.2) + 0.12 * n3(v.x * 3 + o, v.y * 3, v.z * 3)
      + 0.04 * n3(v.x * 8, v.y * 8 + o, v.z * 8) + 0.015 * n3(v.x * 20, v.y * 20, v.z * 20 + o);
    // fracture planes
    d -= 0.12 * Math.max(0, Math.abs(n3(v.x * 0.8 - o, v.y * 0.8, v.z * 0.8)) - 0.1);
    v.multiplyScalar(d); v.x *= sx; v.y *= sy; v.z *= sz;
    if (v.y < cut) v.y = cut + (v.y - cut) * 0.15;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function litterLeafGeo() {
  // folded leaf: midrib raised, edges curled down
  const P = [0, 0.01, -0.5, 0.0, 0.03, 0.5, -0.3, -0.02, 0, 0.3, -0.02, 0, -0.12, 0.0, -0.3, 0.12, 0.0, 0.3];
  const UV = [0, 0.5, 1, 0.5, 0.5, 1, 0.5, 0, 0.2, 0.9, 0.8, 0.1];
  // rotate so leaf length along z: u along length
  const I = [0, 2, 1, 0, 1, 3];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.slice(0, 12), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV.slice(0, 8), 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
