import * as THREE from 'three';
import { fbm, smooth } from './noise.js';
export const SUN_DIR = new THREE.Vector3(0.62, 0.36, -0.75).normalize();
export const ARENA_R = 14;
export const RIVER_GLSL = '';
export function height(x, z) {
  const r = Math.hypot(x, z);
  if (r < ARENA_R + 1.5) return 0;
  const berm = 0.9 * Math.exp(-Math.pow((r - (ARENA_R + 5)) / 3.5, 2));
  return berm + smooth(ARENA_R + 2, 80, r) * (Math.max(0, fbm(x * 0.01, z * 0.01, 4) * 14 + 4)) + 0.25 * fbm(x * 0.15, z * 0.15, 3) * smooth(ARENA_R + 1.5, ARENA_R + 4, r);
}
export function normalAt(x, z, e = 0.15) {
  const hx = height(x + e, z) - height(x - e, z), hz = height(x, z + e) - height(x, z - e);
  return new THREE.Vector3(-hx, 2 * e, -hz).normalize();
}
export const riverInfo = () => ({ d: 100, w: 1, side: 1 });
