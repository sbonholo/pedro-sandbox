import { fbm, simplex, smooth } from './noise.js';
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(0.30, 0.30, -1.0).normalize();
export const WATER_Y = 0;

export const riverX = (z) => 6 * Math.sin(z * 0.018) + 3 * Math.sin(z * 0.047 + 1.3) + 1.5 * Math.sin(z * 0.11 + 0.4);
export const riverDX = (z) => 6 * 0.018 * Math.cos(z * 0.018) + 3 * 0.047 * Math.cos(z * 0.047 + 1.3) + 1.5 * 0.11 * Math.cos(z * 0.11 + 0.4);
export const riverW = (z) => 3.7 + 1.0 * Math.sin(z * 0.07 + 2.0) + 0.7 * simplex(z * 0.05, 3.3);

export function riverInfo(x, z) {
  const rx = riverX(z), s = riverDX(z);
  return { d: Math.abs(x - rx) / Math.sqrt(1 + s * s), w: riverW(z), side: Math.sign(x - rx) };
}

export function height(x, z) {
  const { d, w } = riverInfo(x, z);
  const hills = Math.max(0, fbm(x * 0.006, z * 0.006, 4) * 18 + 6) + fbm(x * 0.025 + 50, z * 0.025, 3) * 2.0;
  let land = 0.38 + 1.3 * smooth(w + 0.5, w + 10, d) + 0.35 * fbm(x * 0.12, z * 0.12, 3) * smooth(w - 1, w + 3, d)
    + hills * smooth(w + 5, w + 75, d) + 0.07 * fbm(x * 0.9, z * 0.9, 2);
  if (d < w + 1.2) {
    const t = Math.min(1, d / w);
    const bed = -1.2 * Math.pow(1 - t * t, 0.7) - 0.05 + 0.12 * fbm(x * 0.4, z * 0.4, 3);
    land = bed + (land - bed) * smooth(w - 0.9, w + 1.2, d);
  }
  return land;
}

export function normalAt(x, z, e = 0.15) {
  const hx = height(x + e, z) - height(x - e, z), hz = height(x, z + e) - height(x, z - e);
  return new THREE.Vector3(-hx, 2 * e, -hz).normalize();
}

// GLSL twin of the river function, for shaders
export const RIVER_GLSL = /* glsl */`
float riverX(float z){ return 6.0*sin(z*0.018)+3.0*sin(z*0.047+1.3)+1.5*sin(z*0.11+0.4); }
`;
