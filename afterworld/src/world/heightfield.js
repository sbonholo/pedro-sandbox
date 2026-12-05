// The shape of the land. Pure maths (no graphics) so it can be tested on its own.
// One island region: lowland forest, a lake, mountains in the north-east, a waterfall cliff,
// and a small islet across a channel that can only be reached by building a bridge.
import { HALF, SEG, CELL, SEED, sstep, lerp } from '../core/config.js';
import { fbm, ridged } from '../core/rng.js';

export const N = SEG + 1;

// Hand-placed sites. The land is sculpted around them so they always work.
export const SITES = {
  spawn:  { x: 0,    z: 72 },
  lake:   { x: -92,  z: 20 },
  gate:   { x: -66,  z: 34 },
  falls:  { x: 132,  z: 40 },
  tower:  { x: -150, z: -92 },
  hollow: { x: 20,   z: -80 },
  beacon: { x: -196, z: 204 },
};
export const POND_LEVEL = 5.4;       // water surface of the pond under the falls
export const FALLS = { x0: 140, x1: 144, low: 6, high: 21 };

const dist = (x, z, s) => Math.hypot(x - s.x, z - s.z);
const flattenTo = (h, d, rIn, rOut, level) => lerp(h, level, 1 - sstep(rIn, rOut, d));

const BL = Math.hypot(SITES.beacon.x, SITES.beacon.z);
const BUX = SITES.beacon.x / BL, BUZ = SITES.beacon.z / BL;

export function rawHeight(x, z) {
  // Rolling hills
  let h = fbm(x / 150, z / 150, 5, SEED) * 26 + fbm(x / 38, z / 38, 3, SEED + 9) * 5 - 6;

  // Mountains in the north-east
  const md = Math.hypot(x - 120, z + 170);
  const mm = Math.exp(-(md * md) / (120 * 120));
  h += mm * (18 + ridged(x / 70, z / 70, 5, SEED + 3) * 62);

  // Island edge: the land sinks into the sea, with a wobbly coast
  const d = Math.hypot(x, z) / HALF + (fbm(x / 90 + 7.1, z / 90 - 3.3, 3, SEED + 5) - 0.5) * 0.22;
  const fall = 1 - sstep(0.60, 0.92, d);
  h = h * fall + (fall - 1) * 9;

  // Lake basin
  h -= 14 * (1 - sstep(18, 46, dist(x, z, SITES.lake)));

  // Headland pointing at the islet, so the bridge is a fair length
  const s = x * BUX + z * BUZ, l = Math.abs(x * BUZ - z * BUX);
  const w = sstep(168, 196, s) * (1 - sstep(232, 240, s)) * (1 - sstep(8, 20, l));
  if (w > 0) h = Math.max(h, -9 + w * 12.6);

  // The islet, and a ring of deep water that keeps it cut off
  const bd = dist(x, z, SITES.beacon);
  h = Math.max(h, 5 - sstep(5, 30, bd) * 14);
  h = lerp(h, Math.min(h, -4.5), sstep(16, 20, bd) * (1 - sstep(38, 44, bd)));

  // Clearings and special places
  h = flattenTo(h, dist(x, z, SITES.spawn), 12, 40, 4.6);
  h = flattenTo(h, dist(x, z, SITES.gate), 5, 16, 0.35);
  h = flattenTo(h, dist(x, z, SITES.tower), 7, 34, 22);
  const hd = dist(x, z, SITES.hollow);
  h = flattenTo(h, hd, 10, 30, 17);
  h -= 3 * (1 - sstep(3, 10, hd));

  // Waterfall: a flat meadow, a cliff along x = 140..144, and a pond at its foot
  h = flattenTo(h, dist(x, z, SITES.falls), 26, 60, FALLS.low);
  const cd = Math.hypot(x - 166, z - SITES.falls.z);
  h += (FALLS.high - FALLS.low) * sstep(FALLS.x0 + 0.5, FALLS.x1 - 0.5, x) * (1 - sstep(30, 58, cd));
  h -= 2.4 * (1 - sstep(4, 10, Math.hypot(x - 133, z - SITES.falls.z)));
  return h;
}

export const heights = new Float32Array(N * N);
let built = false;

export function buildHeights() {
  if (built) return;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) heights[j * N + i] = rawHeight(-HALF + i * CELL, -HALF + j * CELL);
  built = true;
}

// Exact height of the terrain mesh at any point (same triangles as the mesh).
export function heightAt(x, z) {
  const gx = (x + HALF) / CELL, gz = (z + HALF) / CELL;
  if (gx < 0 || gz < 0 || gx >= SEG || gz >= SEG) return -9;
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * N + i;
  const h00 = heights[k], h10 = heights[k + 1], h01 = heights[k + N], h11 = heights[k + N + 1];
  return fx + fz <= 1
    ? h00 + (h10 - h00) * fx + (h01 - h00) * fz
    : h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
}

// How steep the ground is (0 flat, 1 = 45 degrees).
export function slopeAt(x, z, e = 2) {
  const dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}
