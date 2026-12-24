// Lays out each land. No graphics here: just where everything stands, plus roads and fields for the painter.
import { REGIONS, TYPES } from './data.js';
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const TAU = Math.PI * 2;

export function layout(i) {
  const G = REGIONS[i], R = G.R, rnd = rng(77 + i * 991), objs = [], feats = [], keep = [];
  const F = (type, o) => { feats.push({ type, ...o }); };
  const free = (x, z, r) => Math.hypot(x, z) < R - r - 2 && !objs.some(o => Math.abs(o.x - x) < 14 && Math.hypot(o.x - x, o.z - z) < (o.r + r) * 1.02) && !keep.some(k => Math.hypot(k.x - x, k.z - z) < k.r + r);
  const put = (t, x, z, rot = 0, force) => { const r = TYPES[t].r; if (!force && !free(x, z, r)) return false; objs.push({ t, x, z, r, rot, k: 0.92 + rnd() * 0.16 }); return true; };
  const scatter = (t, n, a, b, ok = () => true, rot) => { let c = 0; for (let j = 0; j < n * 30 && c < n; j++) { const q = rnd() * TAU, d = Math.sqrt(a * a + rnd() * (b * b - a * a)), x = Math.cos(q) * d, z = Math.sin(q) * d; if (ok(x, z) && put(t, x, z, rot ?? rnd() * TAU)) c++; } };
  const clump = (t, n, cx, cz, r) => { for (let j = 0, c = 0; j < n * 30 && c < n; j++) { const q = rnd() * TAU, d = Math.sqrt(rnd()) * r; if (put(t, cx + Math.cos(q) * d, cz + Math.sin(q) * d, rnd() * TAU)) c++; } };
  const offRoad = w => (x, z) => !feats.some(f => (f.type === 'ring' && Math.abs(Math.hypot(x, z) - f.r) < f.w / 2 + w) || (f.type === 'road' && segD(x, z, f) < f.w / 2 + w) || (f.type === 'pond' && Math.hypot(x - f.x, z - f.z) < f.r + w));

  if (i === 0) {
    F('ring', { r: 45, w: 5, c: '#c99b62' }); F('road', { x1: -70, z1: 0, x2: 70, z2: 0, w: 5, c: '#c99b62' }); F('road', { x1: 0, z1: -45, x2: 0, z2: 45, w: 4, c: '#c99b62' });
    F('field', { x: -21, z: -20, w: 26, d: 24, c: '#8a5a35', c2: '#a06d42' }); F('field', { x: -21, z: 20, w: 26, d: 22, c: '#7f5231', c2: '#96643c' }); F('field', { x: 22, z: 21, w: 28, d: 24, c: '#8fd05c', c2: '#9bdb66' }); F('pond', { x: 31, z: 30, r: 5 });
    keep.push({ x: 0, z: 0, r: 3.5 }, { x: 31, z: 30, r: 5 });
    for (let a = -32; a <= -10; a += 2.4) for (let b = -31; b <= -10; b += 2.1) put('corn', a, b, rnd() * 6);
    for (let a = -32; a <= -10; a += 3.2) for (let b = 11; b <= 30; b += 3) put(rnd() < 0.75 ? 'pumpkin' : 'hay', a + rnd(), b + rnd(), rnd() * 6);
    put('scarecrow', -34.5, -20); put('scarecrow', -7.6, -20, 1); put('scarecrow', -7.6, 21); put('scarecrow', -35, 21);
    put('barn', 26, -27, -0.5); put('silo', 18.5, -31); put('silo', 15, -28); put('house', 14, -14, -0.4); put('tractor', 24, -15, 1); put('pickup', 8, -8, 2.4); put('windmill', 35, -14);
    for (let a = 8.6; a <= 36; a += 2) { put('fence', a, 8.6); put('fence', a, 33.4); } for (let b = 10.5; b < 33; b += 2) { put('fence', 7.6, b, Math.PI / 2); put('fence', 37, b, Math.PI / 2); }
    clump('cow', 9, 21, 19, 11); clump('sheep', 9, 22, 22, 11); scatter('chicken', 34, 4, 42, offRoad(-9));
    put('barn', -52, -26, 0.9); put('house', -55, 20, 1.5); put('windmill', -28, 54); put('windmill', 45, 40); put('barn', 12, 56, 3); put('house', 30, 52, 3); put('silo', -47, -35); put('tractor', 52, -14, 2); put('tractor', -14, 53); put('pickup', 48, 14, 1); put('pickup', -48, 6, 0.3);
    scatter('tree', 34, 49, 67); scatter('bush', 26, 47, 67); scatter('hay', 16, 47, 66); scatter('cow', 6, 48, 64); scatter('sheep', 8, 48, 64); scatter('pumpkin', 14, 47, 66); scatter('bush', 8, 6, 40, offRoad(1));
  }
  if (i === 1) {
    F('disc', { r: 60, c: '#f0d9a6' }); F('ring', { r: 56, w: 9, c: '#c98f55', plank: 1 }); F('road', { x1: -95, z1: 0, x2: 56, z2: 0, w: 9, c: '#c98f55', plank: 1 }); F('road', { x1: 20, z1: -95, x2: 0, z2: 0, w: 8, c: '#c98f55', plank: 1 }); F('disc', { r: 16, c: '#ffe9c9', tiles: 1 });
    keep.push({ x: -80, z: 0, r: 5 });
    put('wheel', 0, 0, 0.3); for (let k = 0; k < 14; k++) { const q = k / 14 * TAU + 0.2; put('hut', Math.cos(q) * 43, Math.sin(q) * 43, Math.PI / 2 - q + Math.PI); } for (let k = 0; k < 9; k++) { const q = k / 9 * TAU + 0.35; put('kiosk', Math.cos(q) * 24, Math.sin(q) * 24, Math.PI / 2 - q); }
    for (let k = 0; k < 16; k++) { const q = k / 16 * TAU + 0.1; put('palm', Math.cos(q) * 33, Math.sin(q) * 33, k); } scatter('icecream', 8, 48, 62, undefined); scatter('ball', 10, 14, 48); scatter('surf', 10, 34, 48);
    for (let k = 0; k < 11; k++) { const q = k / 11 * TAU + 0.5; put('boat', Math.cos(q) * 90, Math.sin(q) * 90, q); } put('light', 66, 52, 0); put('light', -58, -62, 0); for (let k = 0; k < 6; k++) { const q = k / 6 * TAU + 0.8; put('guard', Math.cos(q) * 80, Math.sin(q) * 80, Math.PI / 2 - q); }
    for (let j = 0; j < 48; j++) { const q = rnd() * TAU, d = 66 + rnd() * 20, x = Math.cos(q) * d, z = Math.sin(q) * d; if (put('umbrella', x, z, rnd() * 6)) { put('chair', x + 2.4, z + 0.5, 0.3); if (rnd() < 0.6) put('chair', x - 2.4, z + 0.5, -0.3); } }
    scatter('ball', 22, 63, 90); scatter('crab', 30, 62, 90); scatter('surf', 14, 63, 90); scatter('palm', 24, 62, 90);
  }
  if (i === 2) {
    F('ring', { r: 88, w: 8, c: '#a86a3e', rail: 1 }); F('road', { x1: -78, z1: 0, x2: 78, z2: 0, w: 15, c: '#e0a566' }); F('road', { x1: 0, z1: -86, x2: 0, z2: 125, w: 9, c: '#e0a566' }); keep.push({ x: 0, z: 100, r: 8 }, { x: -6, z: 60, r: 6 });
    for (let a = -66; a <= 66; a += 12) for (const s of [-1, 1]) if (Math.abs(a) > 5) put(Math.abs(a) % 24 < 12 && Math.abs(a) > 8 ? 'saloon' : 'shop', a, s * 14.5, s > 0 ? Math.PI : 0);
    for (let k = 0; k < 20; k++) { const q = k / 34 * TAU + 2.2; put('train', Math.cos(q) * 88, Math.sin(q) * 88, -q); } for (let k = 0; k < 5; k++) put('derrick', -52 + (k % 3) * 15, -52 - Math.floor(k / 3) * 15); put('tower', 26, 30); put('tower', -30, 32); put('tower', 48, -34); put('tower', 80, 24);
    for (const [a, b] of [[45, 58], [-55, 58], [62, -60], [20, -70], [-108, 30], [108, -20], [-100, -45], [60, 98], [-50, 104], [30, -108]]) put('mesa', a, b, a); clump('tent', 9, 34, 48, 16); clump('wagon', 7, -34, 44, 16); scatter('jeep', 12, 20, 120, offRoad(0)); scatter('barrel', 34, 8, 80); scatter('cactus', 60, 24, 121, offRoad(1)); scatter('rock', 34, 24, 120, offRoad(1)); scatter('tumble', 26, 10, 118);
  }
  if (i === 3) {
    F('pond', { x: -58, z: 46, r: 34, ice: 1 }); F('ring', { r: 74, w: 11, c: '#cfdcec' }); F('road', { x1: 150, z1: 40, x2: 0, z2: 0, w: 11, c: '#cfdcec' }); F('road', { x1: 0, z1: 0, x2: -150, z2: 30, w: 11, c: '#cfdcec' }); F('disc', { r: 22, c: '#dbe5f1', tiles: 1 }); keep.push({ x: 128, z: 32, r: 9 });
    put('lodge', 0, -34, 0); for (let k = 0; k < 9; k++) { const q = k / 9 * TAU + 0.3; put('chalet', Math.cos(q) * 44, Math.sin(q) * 44, Math.PI / 2 - q + Math.PI); } for (let k = 0; k < 14; k++) { const q = k / 14 * TAU; put('cabin', Math.cos(q) * 92, Math.sin(q) * 92, Math.PI / 2 - q + Math.PI); }
    for (let k = 0; k < 7; k++) put('lift', 40 + k * 11, -36 - k * 14, 0.7); clump('igloo', 11, -62, 92, 28); clump('spire', 16, 84, 84, 34); clump('spire', 8, -110, -60, 24); clump('penguin', 26, -58, 48, 34); put('lodge', -90, -84, 0.6); put('lodge', 70, -112, -0.4); scatter('plow', 12, 66, 82); scatter('snowman', 34, 14, 140); scatter('sled', 20, 20, 140, offRoad(1)); scatter('pine', 105, 52, 146, offRoad(2));
  }
  if (i === 4) {
    const B = 52, W = 15; for (let g = -3; g <= 3; g++) { const p = g * B, L = Math.sqrt(Math.max(0, 174 * 174 - p * p)); F('road', { x1: -L, z1: p, x2: L, z2: p, w: W, c: '#5c6070', lane: 1 }); F('road', { x1: p, z1: -L, x2: p, z2: L, w: W, c: '#5c6070', lane: 1 }); }
    keep.push({ x: 166, z: -34, r: 9 });
    for (let a = -4; a < 4; a++) for (let b = -4; b < 4; b++) {
      const cx = (a + 0.5) * B, cz = (b + 0.5) * B, d = Math.hypot(cx, cz); if (d > 158) continue; const park = (a === 0 && b === 0) || (a === -2 && b === 1) || (a === 1 && b === -3);
      F('block', { x: cx, z: cz, w: B - W, c: park ? '#83c463' : '#c9c3bd', park }); if (park) { for (let k = 0; k < 9; k++) put('ctree', cx + (rnd() - 0.5) * 30, cz + (rnd() - 0.5) * 30, k); continue; }
      const q = [[-9, -9], [9, -9], [-9, 9], [9, 9]]; q.forEach(([x, z], n) => { const v = rnd(), t = d < 80 ? (v < 0.4 ? 'sky' : v < 0.75 ? 'tall' : 'office') : d < 125 ? (v < 0.25 ? 'tall' : v < 0.55 ? 'office' : v < 0.8 ? 'store' : 'town') : (v < 0.2 ? 'office' : v < 0.55 ? 'store' : 'town'); put(t === 'store' && n % 2 ? 'town' : t, cx + x, cz + z, z > 0 ? 0 : Math.PI); });
      for (const s of [-1, 1]) { put('lamp', cx + s * 17, cz + 17.2, s > 0 ? 0 : Math.PI); put('hydrant', cx + s * 12, cz - 17.4); } if (rnd() < 0.3) put('board', cx, cz + 17, 0); if (rnd() < 0.16) put('crane', cx, cz, rnd() * 6);
    }
    for (let j = 0; j < 86; j++) { const g = Math.floor(rnd() * 7) - 3, p = g * B, s = rnd() < 0.5 ? 1 : -1, u = (rnd() - 0.5) * 300, hor = rnd() < 0.5, t = rnd() < 0.18 ? 'bus' : rnd() < 0.45 ? 'taxi' : 'car'; const x = hor ? u : p + s * 3.7, z = hor ? p - s * 3.7 : u; if (put(t, x, z, hor ? s * Math.PI / 2 : (s > 0 ? 0 : Math.PI))) { const o = objs[objs.length - 1]; o.lane = 1; } }
  }
  return { objs, feats, keep };
}
export function segD(x, z, s) { const dx = s.x2 - s.x1, dz = s.z2 - s.z1, t = Math.max(0, Math.min(1, ((x - s.x1) * dx + (z - s.z1) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - s.x1 - dx * t, z - s.z1 - dz * t); }
// bridges join land i to land i+1
export const BRIDGES = REGIONS.slice(0, -1).map((a, i) => { const b = REGIONS[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d; return { x1: a.x + ux * (a.R - 8), z1: a.z + uz * (a.R - 8), x2: b.x - ux * (b.R - 8), z2: b.z - uz * (b.R - 8), ux, uz, gx: a.x + ux * (a.R + 1), gz: a.z + uz * (a.R + 1), w: 8 + i * 1.6 }; });
export function regionAt(x, z) { let best = 0, bd = 1e9; REGIONS.forEach((r, i) => { const d = Math.hypot(x - r.x, z - r.z) - r.R; if (d < bd) { bd = d; best = i; } }); return best; }
export function clampTo(x, z, open, only = -1) { // keeps a storm on land it may visit
  let bx = x, bz = z, bd = 1e9; const tryP = (px, pz) => { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; bx = px; bz = pz; } };
  REGIONS.forEach((r, i) => { if (only >= 0 ? i !== only : i > open) return; const d = Math.hypot(x - r.x, z - r.z), m = r.R - 2.5; if (d <= m) { bd = 0; bx = x; bz = z; } else tryP(r.x + (x - r.x) / d * m, r.z + (z - r.z) / d * m); });
  if (only < 0) BRIDGES.forEach((b, i) => { if (i >= open || bd === 0) return; const dx = b.x2 - b.x1, dz = b.z2 - b.z1, L = Math.hypot(dx, dz), t = Math.max(0, Math.min(L, (x - b.x1) * b.ux + (z - b.z1) * b.uz)), px = b.x1 + b.ux * t, pz = b.z1 + b.uz * t, d = Math.hypot(x - px, z - pz), m = b.w / 2 - 1; if (d <= m) { bd = 0; bx = x; bz = z; } else tryP(px + (x - px) / d * m, pz + (z - pz) / d * m); });
  return [bx, bz];
}
