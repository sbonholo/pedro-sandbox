// Asteroid shapes: a sphere pushed in and out by noise, with craters and baked colour.
import * as THREE from '../three.js';
import { mergeVertices } from '../../vendor/addons/utils/BufferGeometryUtils.js';
import { fbm3, noise3, rng, clamp, lerp, smooth } from '../core/util.js';

export function rockGeometry(detail, seed) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, n = p.count;
  const col = new Float32Array(n * 3);
  const rnd = rng(seed * 7919 + 13);
  const craters = [];
  const nc = 4 + Math.floor(rnd() * 5);
  for (let i = 0; i < nc; i++) {
    craters.push({ v: new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(), rad: 0.16 + rnd() * 0.34, depth: 0.05 + rnd() * 0.1 });
  }
  const v = new THREE.Vector3(), o = seed * 3.17;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let r = 1 + 0.34 * fbm3(v.x * 1.3 + o, v.y * 1.3 - o, v.z * 1.3 + o * 0.5, 4);
    const ridge = 1 - Math.abs(noise3(v.x * 3.1 - o, v.y * 3.1 + o, v.z * 3.1));
    r += 0.07 * ridge * ridge + 0.05 * fbm3(v.x * 7 + o, v.y * 7, v.z * 7 - o, 3) + 0.016 * noise3(v.x * 23 - o, v.y * 23, v.z * 23 + o);
    let shade = 0;
    for (const c of craters) {
      const dist = Math.acos(clamp(v.dot(c.v), -1, 1));
      if (dist < c.rad * 1.25) {
        const t = dist / c.rad;
        if (t < 1) { r -= c.depth * (1 - t * t); shade -= 0.22 * (1 - t); } else { r += c.depth * 0.35 * (1 - (t - 1) / 0.25); shade += 0.1; }
      }
    }
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
    const tone = clamp(0.5 + 0.9 * fbm3(v.x * 5 + o, v.y * 5 + 3, v.z * 5 - o, 3) + shade, 0, 1);
    const dust = smooth(0.0, 0.5, fbm3(v.x * 2 - o, v.y * 2, v.z * 2 + 7, 2) + 0.15) * 0.45;
    const cr = lerp(0.06, 0.24, tone), cg = lerp(0.055, 0.205, tone), cb = lerp(0.058, 0.18, tone);
    col[i * 3] = lerp(cr, 0.13, dust); col[i * 3 + 1] = lerp(cg, 0.15, dust); col[i * 3 + 2] = lerp(cb, 0.2, dust);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function rockMaterial() {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.04, envMapIntensity: 0.55 });
}
