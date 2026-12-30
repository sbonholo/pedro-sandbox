// Small maths helpers shared by every module. No imports, so it also runs in Node.
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// Seeded random numbers (mulberry32), so the world is the same on every device.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function h3(x, y, z) {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// 3D value noise, -1..1. Points close together share a cell, so the 8 corner values of recent cells are remembered:
// painting a planet or shaping a rock asks for the same few cells over and over.
const CELLS = 1024, cellX = new Int32Array(CELLS).fill(0x7fffffff), cellY = new Int32Array(CELLS), cellZ = new Int32Array(CELLS), corner = new Float64Array(CELLS * 8);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const m = (Math.imul(xi, 73) ^ Math.imul(yi, 179) ^ Math.imul(zi, 283)) & (CELLS - 1), o = m * 8;
  if (cellX[m] !== xi || cellY[m] !== yi || cellZ[m] !== zi) {
    cellX[m] = xi; cellY[m] = yi; cellZ[m] = zi;
    for (let i = 0; i < 8; i++) corner[o + i] = h3(xi + (i & 1), yi + ((i >> 1) & 1), zi + (i >> 2));
  }
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const a = corner[o], b = corner[o + 1], c = corner[o + 2], d = corner[o + 3], e = corner[o + 4], f = corner[o + 5], g = corner[o + 6], h = corner[o + 7];
  const lo = lerp(lerp(a, b, u), lerp(c, d, u), v), hi = lerp(lerp(e, f, u), lerp(g, h, u), v);
  return lerp(lo, hi, w) * 2 - 1;
}

export function fbm3(x, y, z, oct = 4) {
  let amp = 0.5, sum = 0, f = 1;
  for (let i = 0; i < oct; i++) { sum += amp * noise3(x * f, y * f, z * f); f *= 2.03; amp *= 0.5; }
  return sum;
}

export function fmtTime(t) {
  if (!isFinite(t) || t == null) return '-:--.--';
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
