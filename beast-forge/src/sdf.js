// Signed distance primitives + marching-cubes mesher (organic creature shapes)
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { simplex } from './noise.js';

export const ell = (c, r) => (x, y, z) => {
  const dx = (x - c[0]) / r[0], dy = (y - c[1]) / r[1], dz = (z - c[2]) / r[2];
  const k0 = Math.sqrt(dx * dx + dy * dy + dz * dz), k1 = Math.sqrt((dx / r[0]) ** 2 + (dy / r[1]) ** 2 + (dz / r[2]) ** 2);
  return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const sph = (c, r) => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
// round cone (capsule with two radii), iq
export const cone = (a, b, r1, r2) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const yv = px * bx + py * by + pz * bz, zv = yv - l2;
    const qx = px * l2 - bx * yv, qy = py * l2 - by * yv, qz = pz * l2 - bz * yv;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yv * yv * l2, z2 = zv * zv * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zv) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yv) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yv * rr) * il2 - r1;
  };
};
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const n3 = (x, y, z) => (simplex(x, y) + simplex(y + 31.7, z) + simplex(z - 17.3, x + 5.1)) / 3;

// shape: [{f, k, sub?}] -> sdf; mirrorX duplicates prims with x<>0 automatically when m:true
export function build(prims, noiseAmp = 0, noiseFreq = 8) {
  const list = [];
  for (const p of prims) {
    list.push(p);
    if (p.m) list.push({ ...p, f: (x, y, z) => p.f(-x, y, z), m: false });
  }
  return (x, y, z) => {
    let d = 1e9;
    for (const p of list) {
      const v = p.f(x, y, z);
      if (p.sub) d = smax(d, -v, p.k || 0.02);
      else d = d > 1e8 ? v : smin(d, v, p.k || 0.05);
    }
    if (noiseAmp && Math.abs(d) < noiseAmp * 3) d += noiseAmp * n3(x * noiseFreq, y * noiseFreq, z * noiseFreq);
    return d;
  };
}

const mcCache = {};
const dummy = new THREE.MeshBasicMaterial();
export function mesh(sdf, center, half, res) {
  const mc = mcCache[res] || (mcCache[res] = new MarchingCubes(res, dummy, false, false, 400000));
  const S = mc.size, S2 = S * S, hs = mc.halfsize, f = mc.field;
  for (let z = 0; z < S; z++) {
    const pz = center[2] + ((z - hs) / hs) * half;
    for (let y = 0; y < S; y++) {
      const py = center[1] + ((y - hs) / hs) * half, o = S2 * z + S * y;
      for (let x = 0; x < S; x++) {
        const px = center[0] + ((x - hs) / hs) * half;
        f[o + x] = -sdf(px, py, pz) / half;
      }
    }
  }
  mc.isolation = 0;
  for (let i = 0; i < mc.normal_cache.length; i++) mc.normal_cache[i] = 0;
  mc.update();
  const n = mc.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = center[0] + mc.positionArray[i * 3] * half;
    pos[i * 3 + 1] = center[1] + mc.positionArray[i * 3 + 1] * half;
    pos[i * 3 + 2] = center[2] + mc.positionArray[i * 3 + 2] * half;
    let nx = mc.normalArray[i * 3], ny = mc.normalArray[i * 3 + 1], nz = mc.normalArray[i * 3 + 2];
    const l = Math.hypot(nx, ny, nz) || 1; nor[i * 3] = nx / l; nor[i * 3 + 1] = ny / l; nor[i * 3 + 2] = nz / l;
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g = mergeVertices(g, 1e-5);
  g.computeBoundingSphere();
  return g;
}
