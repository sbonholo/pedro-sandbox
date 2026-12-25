import * as THREE from 'three';
import { B, TYPES } from './models.js';
import { stdMat, floatMat, waterMat, K } from './materials.js';

export const TILE = 18, N = 18, HALF = TILE * N / 2;
export const val = t => Math.round(Math.pow(1.72, t));
export const TILE_VAL = 45;
/* the one rule of the game: what is bigger than the circle can not be eaten. circle(L) is the circle at the start of size L */
export const RIM = 1.12, radius = L => 1.35 * Math.pow(1.33, L - 1), circle = L => radius(L) * RIM;
const fits = (t, rad) => { while (t < 10 && circle(t) < rad) t++; return t; };
const PI = Math.PI;

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PAL = {
  bright: ['#b9382f', '#d08a2c', '#2f7f9a', '#4c8a55', '#6f5a9e', '#c9708a', '#d9b43a', '#e6e4de'],
  car: ['#a32a26', '#274f86', '#e4e4e2', '#1d1f22', '#8c9196', '#c9ccce', '#3b4a3c', '#5b2a2a', '#b9bdc0', '#30455c'],
  wall: ['#cdbb98', '#b98a6c', '#9fb0ae', '#c2ad7a', '#a9766a', '#a7b0ba', '#b9bda0', '#d6d0c3'],
  tower: ['#b9ae9b', '#9aa4ab', '#a5836d', '#7d929b', '#b4b0a6'],
  tree: ['#4f7a35', '#5f8438', '#456b30', '#738a3c', '#b0702c', '#587d43'],
  shell: ['#ead2c4', '#dba898', '#f0e6d8', '#d8b7c4'],
};
const COL = { flower: PAL.bright, tree: PAL.tree, house: PAL.wall, shop: ['#96503c', '#a9836a', '#7f5a48', '#b39a7c', '#8a6f63'], apt: PAL.wall, tower: PAL.tower, tower2: PAL.tower, sky1: ['#2f8f8a', '#d9603b', '#3b6fb5'], car: PAL.car, shell: PAL.shell, dog: ['#c98a4b', '#f3efe6', '#6b4a35', '#e5b878'], apple: ['#e23b3b', '#e23b3b', '#8bc34a'], hotel: ['#ff8f6b', '#35b5b0', '#ffc84a', '#f07fa5'], fish: ['#ff8f3a', '#ffd23f', '#5ac8e8', '#ff6f91'], bin: ['#2fa37c', '#3b7dd0', '#6b7683'], billboard: ['#3b9ddd', '#ff7fa3', '#46b36b'], starfish: ['#ff8a4f', '#ff6f7f', '#f5b52b'] };

/* ---------- ground tiles ---------- */
const q = () => new B();
function cityTile(kind) { // one quarter of a block; the road runs along -x and -z
  const g = q(), R = '#59606c', L = '#f4f1e8', H = 9;
  g.box(18, 0.4, 18, 0, -0.4, 0, R);
  for (let i = 0; i < 4; i++) { const p = -1.9 + i * 3.1; g.flat(0.11, 1.7, -H + 0.055, 0.02, p, '#ffd76a').flat(1.7, 0.11, p, 0.02, -H + 0.055, '#ffd76a'); }
  for (let i = 0; i < 4; i++) { const p = -8.5 + i * 1.0; g.flat(0.5, 1.6, p, 0.02, -3.9, L).flat(1.6, 0.5, -3.9, 0.02, p, L); }
  g.box(14, 0.2, 14, 2, 0, 2, '#cdc6b9', {}).box(14.0, 0.21, 0.35, 2, 0, -4.83, '#f1ece2').box(0.35, 0.21, 14.0, -4.83, 0, 2, '#f1ece2');
  for (let i = 0; i < 7; i++) g.flat(0.05, 1.95, -3.7 + i * 2, 0.212, -3.65, '#bfb8aa').flat(1.95, 0.05, -3.65, 0.212, -3.7 + i * 2, '#bfb8aa');
  const S = 11.7, c = 9 - S / 2;
  if (kind === 'grass') g.box(S, 0.26, S, c, 0, c, '#7cc35a');
  if (kind === 'park') { g.box(S, 0.26, S, c, 0, c, '#74bd52'); g.flat(2.2, S, 7.9, 0.275, c, '#ead9b0').flat(S - 2.2, 2.2, c - 1.1, 0.275, 7.9, '#ead9b0'); }
  if (kind === 'pave') { g.box(S, 0.24, S, c, 0, c, '#cfc6b8'); for (let i = 0; i < 4; i++) g.flat(0.06, S, -1.2 + i * 3, 0.25, c, '#b5ab9b').flat(S, 0.06, c, 0.25, -1.2 + i * 3, '#b5ab9b'); }
  if (kind === 'lot') { g.box(S, 0.22, S, c, 0, c, '#6b727e'); for (let i = 0; i < 4; i++) g.flat(0.12, 4.6, -1.8 + i * 3, 0.232, 0.2, '#ffffff'); }
  if (kind === 'dirt') { g.box(S, 0.24, S, c, 0, c, '#c79a62'); g.ball(1.6, 3, 0.1, 4, '#b98950', { s: [1.4, 0.35, 1] }); }
  return g.build(0);
}
function flatTile(c, c2) { const g = q().box(18, 0.4, 18, 0, -0.4, 0, c); if (c2) for (let i = 0; i < 5; i++) g.flat(2.2 + (i % 3), 0.35, -6 + i * 3.1, 0.015, -5 + ((i * 7) % 5) * 2.6, c2, { ry: 0.3 - i * 0.12 }); return g.build(0); }
function roadTile() { const g = q().box(18, 0.4, 18, 0, -0.4, 0, '#59606c'); for (let i = 0; i < 4; i++) g.flat(2.3, 0.24, -6.75 + i * 4.5, 0.02, 0, '#ffd76a'); g.box(18, 0.2, 4.5, 0, 0, -6.75, '#e2dccf').box(18, 0.2, 4.5, 0, 0, 6.75, '#e2dccf').box(18, 0.21, 0.3, 0, 0, -4.4, '#f4efe4').box(18, 0.21, 0.3, 0, 0, 4.4, '#f4efe4'); return g.build(0); }
function woodTile() { const g = q().box(18, 0.4, 18, 0, -0.4, 0, '#7b5531'); for (let i = 0; i < 12; i++) g.box(17.98, 0.12, 1.38, 0, 0, -8.25 + i * 1.5, ['#c99a62', '#bd8c53', '#d4a76f'][i % 3]); return g.build(0); }
function shoreTile() { const g = new THREE.PlaneGeometry(18, 18, 2, 12); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = (P.getZ(i) + 9) / 18; P.setY(i, -2.6 * t * t * (3 - 2 * t) * 1.0); } g.computeVertexNormals(); return q().add(g, '#f3d49e', 0, 0, 0).build(0); }
function bodyGeo(layers) { // the thick chunk of earth (or sea) under each tile
  const g = q(); let y = -0.35; for (const [h, c, w] of layers) { g.box(w, h, w, 0, y - h, 0, c, { mat: K.ROCK }); y -= h; } return g.build(0);
}
function waterGeo() { // top grid plus a skirt that hangs down the sides
  const S = 10, g = new THREE.PlaneGeometry(TILE, TILE, S, S); g.rotateX(-PI / 2);
  const P = g.attributes.position, pos = [...P.array], idx = [...g.index.array], n = S + 1;
  const edge = []; for (let i = 0; i < S; i++) edge.push(i); for (let i = 0; i < S; i++) edge.push(i * n + S); for (let i = S; i > 0; i--) edge.push(S * n + i); for (let i = S; i > 0; i--) edge.push(i * n);
  const base = pos.length / 3; edge.forEach(e => pos.push(P.getX(e), -2.6, P.getZ(e)));
  edge.forEach((e, k) => { const k2 = (k + 1) % edge.length; idx.push(e, edge[k2], base + k, edge[k2], base + k2, base + k); });
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
}

/* ---------- maps ---------- */
export const MAPS = {
  city: { name: 'City', verb: 'city', seed: 11, start: [7, 9], sun: [-0.62, 0.66, 0.42], sunC: '#ffe9c8', sunI: 4.0, sky: ['#2c62a8', '#8fb8dc', '#d9e4ea', '#8a8f8c'], hemi: ['#c4d4e8', '#8a8072', 1.7], fog: '#c3d2dc' },
  beach: { name: 'Beach', verb: 'beach', seed: 23, start: [0, 27], sun: [0.66, 0.5, 0.36], sunC: '#ffd9a2', sunI: 4.0, sky: ['#2a6cae', '#94c2da', '#f2e3c4', '#7f9aa0'], hemi: ['#c8d6ea', '#ad9670', 1.6], fog: '#d6dcd6', shoreZ: 63, water: -1.0 },
  ocean: { name: 'Ocean', verb: 'ocean', seed: 37, start: [0, 0], sun: [-0.72, 0.42, -0.34], sunC: '#ffcf9c', sunI: 3.8, sky: ['#34557f', '#a9a9b4', '#f0cf9f', '#5b7180'], hemi: ['#d2d8e4', '#54707f', 1.7], fog: '#cfc0b0', water: 0 },
};

export class World {
  constructor(key) {
    this.key = key; this.map = MAPS[key]; this.R = rng(this.map.seed); this.group = new THREE.Group();
    this.items = []; this.tiles = []; this.movers = []; this.pending = new Map(); this.grid = new Map(); this.lanes = []; this.occ = new Map();
    this[key]();
    this.finish();
  }
  pick(a) { return a[Math.floor(this.R() * a.length)]; }
  rr(a, b) { return a + (b - a) * this.R(); }
  /* placing things */
  put(type, x, z, o = {}) {
    const T = TYPES[type]; if (!T) throw new Error('no model ' + type);
    if (!T.geo) { T.geo = T.m().build(0.3, type); const b = T.geo.boundingBox; T.hx = Math.max(-b.min.x, b.max.x); T.hz = Math.max(-b.min.z, b.max.z); T.h = b.max.y; const P = T.geo.attributes.position; T.rad = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > -0.25) T.rad = Math.max(T.rad, Math.hypot(P.getX(i), P.getZ(i))); }
    const s = Math.min(o.s || this.rr(0.92, 1.1), circle(10) * 0.99 / T.rad), t = fits(T.t, T.rad * s), ry = o.ry ?? 0, c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry));
    const it = { type, tier: t, val: val(t), rad: T.rad * s, x, z, y: o.y ?? 0.2, ry, s, hx: (T.hx * c + T.hz * sn) * s, hz: (T.hx * sn + T.hz * c) * s, h: T.h * s, state: 0, t: 0, id: this.items.length, color: o.color || this.pick(COL[type] || PAL.bright), mv: null, shake: 0 };
    it.r = Math.max(it.hx, it.hz);
    if (Math.abs(x) > HALF - 0.6 || Math.abs(z) > HALF - 0.6) return null;
    if (o.free) { if (T.t >= 4 && Math.hypot(x - this.map.start[0], z - this.map.start[1]) < T.t * 1.6 + 5) return null; if (this.hit(it, o.gap ?? 0.35)) return null; }
    if (!o.ghost) this.mark(it);
    this.items.push(it); let L = this.pending.get(type); if (!L) this.pending.set(type, L = []); L.push(it);
    if (o.mv) { it.mv = o.mv; this.movers.push(it); }
    return it;
  }
  mark(it) { for (let i = Math.floor((it.x - it.hx) / 6); i <= Math.floor((it.x + it.hx) / 6); i++) for (let j = Math.floor((it.z - it.hz) / 6); j <= Math.floor((it.z + it.hz) / 6); j++) { const k = i * 1000 + j; let a = this.occ.get(k); if (!a) this.occ.set(k, a = []); a.push(it); } }
  hit(it, gap) { for (let i = Math.floor((it.x - it.hx - gap) / 6); i <= Math.floor((it.x + it.hx + gap) / 6); i++) for (let j = Math.floor((it.z - it.hz - gap) / 6); j <= Math.floor((it.z + it.hz + gap) / 6); j++) for (const o of this.occ.get(i * 1000 + j) || []) if (Math.abs(o.x - it.x) < o.hx + it.hx + gap && Math.abs(o.z - it.z) < o.hz + it.hz + gap) return true; return false; }
  scatter(types, n, area, o = {}) { let ok = 0; for (let k = 0; k < n * 5 && ok < n; k++) { const [x, z] = area(); if (this.put(this.pick(types), x, z, { ry: this.rr(0, PI * 2), free: true, ...(typeof o === 'function' ? o(x, z) : o) })) ok++; } }
  tile(i, j, top, rot = 0, body = 'land', y = 0) { this.tiles.push({ i, j, x: (i + 0.5) * TILE - HALF, z: (j + 0.5) * TILE - HALF, top, rot, body, y, state: 0, t: 0, parts: [], water: null }); }

  /* ---------- CITY ---------- */
  city() {
    const plan = ['HHHSAHHHH', 'HPSATSPHH', 'HSATKTASG', 'SATKTATAH', 'HATTPCTSH', 'SKATSATAH', 'HGASHSSPH', 'HWSXHHTHH', 'HHHSHGHHH'], P = 36, B = 9;
    this.tops = { grass: cityTile('grass'), park: cityTile('park'), pave: cityTile('pave'), lot: cityTile('lot'), dirt: cityTile('dirt') };
    this.bodies = { land: bodyGeo([[0.9, '#7b7a77', 18], [2.6, '#86684a', 17.97], [4.5, '#705540', 17.94], [5, '#5c4736', 17.9], [4, '#4a3a2e', 17.86]]) };
    const lay = { H: 'grass', S: 'pave', A: 'pave', P: 'park', T: 'pave', K: 'pave', C: 'pave', W: 'park', G: 'lot', X: 'dirt' };
    const R = this.R;
    for (let bj = 0; bj < B; bj++) for (let bi = 0; bi < B; bi++) {
      const k = plan[bj][bi], cx = -HALF + P * (bi + 0.5), cz = -HALF + P * (bj + 0.5);
      for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) this.tile(bi * 2 + a, bj * 2 + c, lay[k], [[0, PI / 2], [-PI / 2, PI]][a][c]);
      const at = (t, x, z, o) => this.put(t, cx + x, cz + z, { y: 0.24, s: 1, ...o });
      const face = (x, z) => Math.abs(x) > Math.abs(z) ? (x > 0 ? PI / 2 : -PI / 2) : (z > 0 ? 0 : PI);
      if (k === 'H') { for (const x of [-6.3, 6.3]) for (const z of [-6.6, 6.6]) { at('house', x, z, { ry: z > 0 ? 0 : PI }); } this.scatter(['tree', 'pine', 'bush', 'tree'], 9, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.24 }); this.scatter(['flower', 'ball', 'dog', 'apple'], 12, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.24 }); }
      if (k === 'S') { for (let i = -1; i <= 1; i++) { at('shop', i * 7.7, 7.2, { ry: 0 }); at('shop', i * 7.7, -7.2, { ry: PI }); } this.scatter(['box', 'can', 'pizza', 'crate', 'bin', 'crate'], 12, () => [cx + this.rr(-11, 11), cz + this.rr(-2.4, 2.4)], { y: 0.24 }); }
      if (k === 'A') { const v = R() < 0.5; for (const x of [-6, 6]) for (const z of [-6, 6]) at((x * z > 0) === v ? 'apt' : 'brick', x, z, { s: 0.98, ry: z > 0 ? 0 : PI }); }
      if (k === 'T') { const t = this.pick(['tower', 'tower2']); at(t, -4.6, -4.2, {}); this.scatter(['tree', 'planter', 'bench', 'scooter', 'cart', 'person', 'person2'], 16, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.24 }); }
      if (k === 'K') { at('sky1', 0, 0, {}); this.scatter(['planter', 'person2', 'bench', 'person'], 10, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.24 }); }
      if (k === 'C') { at('hall', 0, -3, {}); this.scatter(['planter', 'bench', 'pigeon', 'pigeon', 'pigeon', 'person', 'person3', 'cart'], 24, () => [cx + this.rr(-11, 11), cz + this.rr(5.8, 11)], { y: 0.24 }); }
      if (k === 'G') { at('gas', 0, 0, { ry: 0 }); this.scatter(['cone', 'can', 'bin'], 9, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.22 }); }
      if (k === 'X') { at('crane', -5, -5, {}); at('truck', 6, 4, { ry: 0.4 }); this.scatter(['cone', 'crate', 'barrel', 'cone', 'crate', 'person2'], 26, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.24 }); }
      if (k === 'W') { at('ferris', 0, -3.5, {}); at('cart', -7, 7.5, {}); at('cart', 6, 8.5, {}); at('van', 9, -1, { ry: 0 }); this.scatter(['person', 'person2', 'person3', 'bench', 'tree', 'flower', 'pizza', 'can'], 30, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.27 }); }
      if (k === 'P') { if (bj === 3) at('fountain', 0, 0, {}); else at('fountain', 0, 0, {}); for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9], [-9, 0.1], [0, -10]]) at(R() < 0.5 ? 'tree' : 'pine', x + this.rr(-1, 1), z + this.rr(-1, 1), { s: this.rr(0.85, 1.15) }); at('bench', -4.6, 4.6, { ry: 2.4 }); at('bench', 4.8, -4.8, { ry: -0.8 }); this.scatter(['bush', 'dog', 'person', 'person3', 'ball'], 11, () => [cx + this.rr(-11, 11), cz + this.rr(-11, 11)], { y: 0.27 }); this.scatter(['flower', 'flower', 'flower', 'pigeon', 'apple', 'pizza', 'can'], 75, () => [cx + this.rr(-11.3, 11.3), cz + this.rr(-11.3, 11.3)], { y: 0.27, gap: 0.12 }); }
      // pavements
      const ring = () => { const u = this.rr(-13, 13), v = 12.9 + this.rr(-0.55, 0.55); return this.pick([[u, v], [u, -v], [v, u], [-v, u]]); };
      for (const [x, z] of [[13.3, 6], [-13.3, -6], [6, -13.3], [-6, 13.3]]) at('lamp', x, z, { y: 0.21, ry: face(x, z) });
      if (R() < 0.45) { const s = R() < 0.5 ? 1 : -1; at('busstop', 0, s * 12.8, { ry: s > 0 ? 0 : PI, y: 0.21 }); }
      this.scatter(['hydrant', 'bin', 'mailbox', 'bin', 'planter', 'scooter', 'bench'], 5, () => { const [x, z] = ring(); return [cx + x, cz + z]; }, (x, z) => ({ y: 0.21, ry: face(x - cx, z - cz) }));
      this.scatter(['can', 'pizza', 'box', 'pigeon', 'apple', 'can'], 12, () => { const [x, z] = ring(); return [cx + x, cz + z]; }, { y: 0.21, gap: 0.1 });
      for (let n = 0; n < 4; n++) { const s = R() < 0.5 ? 1 : -1, ax = R() < 0.5 ? 'x' : 'z', off = s * this.rr(12.4, 13.4); this.put(this.pick(['person', 'person2', 'person3']), cx, cz, { y: 0.21, ghost: true, mv: { k: 'walk', ax, c: ax === 'x' ? cx : cz, o: (ax === 'x' ? cz : cx) + off, a: 12.5, ph: this.rr(0, 50), v: this.rr(1.1, 1.8) * (R() < 0.5 ? 1 : -1) } }); }
    }
    this.put('billboard', -HALF + 36 * 8 + 5, HALF - 36 + 5.4, { y: 0.21, ry: 0, s: 1, ghost: true });
    this.scatter(['cone'], 36, () => { const v = Math.floor(this.rr(1, B)) * P - HALF, u = this.rr(-152, 152); return R() < 0.5 ? [v, u] : [u, v]; }, { y: 0 });
    // traffic: right-hand lanes on every inner road
    for (let r = 1; r < B; r++) for (const ax of ['x', 'z']) for (const d of [1, -1]) {
      const lane = [], n = 3, base = this.rr(0, 60); for (let i = 0; i < n; i++) { const t = this.pick(['car', 'car', 'taxi', 'car', 'bus', 'van', 'truck', 'car']); const it = this.put(t, 0, 0, { y: 0, s: 1, ghost: true, mv: { k: 'car', ax, d, o: r * P - HALF + (ax === 'x' ? d * 2.05 : -d * 2.05), p: ((base + i * 108 + this.rr(-14, 14)) % 324 + 324) % 324, v: 0, vm: this.rr(8, 11) } }); if (it) { it.mv.lane = lane; lane.push(it); } }
      this.lanes.push(lane);
    }
  }

  /* ---------- BEACH ---------- */
  beach() {
    this.tops = { sand: flatTile('#f8dcaa'), wood: woodTile(), road: roadTile(), lawn: flatTile('#86c95f'), shore: shoreTile() };
    this.bodies = { land: bodyGeo([[1.6, '#c9ab78', 18], [3, '#a98a5c', 17.98], [4.5, '#8a6a48', 17.94], [5, '#6f553c', 17.9], [4, '#5a4534', 17.86]]), sea: bodyGeo([[2.4, '#2c8a90', 17.96], [3, '#1f6f7c', 17.94], [3.4, '#175564', 17.92], [2.4, '#a8946a', 17.9], [4, '#806a4e', 17.88]]) };
    const rows = ['lawn', 'lawn', 'lawn', 'road', 'wood', 'sand', 'sand', 'sand', 'sand', 'sand', 'sand', 'sand', 'shore'], z0 = j => j * TILE - HALF;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.tile(i, j, rows[j] || null, rows[j] === 'sand' ? this.pick([0, PI / 2, PI, -PI / 2]) : 0, j >= 12 ? 'sea' : 'land', j >= 12 ? -1 : 0);
    const M = HALF - 4, X = () => this.rr(-M, M), R = this.R, n = k => Math.round(k * 1.5);
    // two rows of hotels and gardens
    this.put('resort', 0, -146, { s: 1, y: 0 }); this.put('resort', -104, -148, { s: 1, y: 0 }); for (const x of [-142, -66, -36, 36, 66, 104, 138]) this.put('hotel', x, -146 + (x % 2) * 2, { s: 1, y: 0 });
    for (const x of [-140, -84, -28, 28, 84, 140]) this.put('hotel', x, -122, { s: 1, y: 0 }); for (const x of [-112, 0, 112]) this.put('slide', x, -121, { s: 0.95, y: 0 });
    for (let x = -M; x <= M; x += 9.5) { this.put('palm', x + this.rr(-1, 1), -110.8, { s: this.rr(0.85, 1.1), y: 0, free: true }); this.put('palm', x + this.rr(-2, 2), -133, { s: this.rr(0.85, 1.1), y: 0, free: true }); }
    this.scatter(['bush', 'tree', 'planter', 'flower', 'flower', 'flower', 'person3', 'sunbed', 'tree'], 230, () => [X(), this.rr(-160, -110)], { y: 0 });
    for (let x = -M; x <= M; x += 22) { this.put('lamp', x, -91.4, { y: 0.21, s: 1, ry: PI }); this.put('busstop', x + 11, -106, { y: 0.21, s: 1, free: true }); }
    this.scatter(['hydrant', 'bin', 'scooter', 'mailbox', 'can', 'can', 'pizza', 'box'], 100, () => [X(), R() < 0.5 ? this.rr(-107, -104) : this.rr(-93.6, -91)], { y: 0.21 });
    for (const d of [1, -1]) { const lane = []; for (let i = 0; i < 10; i++) { const it = this.put(this.pick(['car', 'van', 'taxi', 'car', 'bus', 'car']), 0, 0, { y: 0, s: 1, ghost: true, mv: { k: 'car', ax: 'x', d, o: -99 + d * 2.1, p: i * 32 + this.rr(0, 8), v: 0, vm: this.rr(7, 10), nolight: true } }); it.mv.lane = lane; lane.push(it); } this.lanes.push(lane); }
    // boardwalk
    this.put('ferris', -108, -81, { y: 0.12, s: 1 }); this.put('ferris', 70, -81, { y: 0.12, s: 1 }); this.put('slide', 118, -80.6, { y: 0.12, s: 1 }); this.put('slide', -24, -80.6, { y: 0.12, s: 1 });
    for (const x of [-146, -78, -54, 6, 30, 48, 92, 146]) this.put(this.pick(['hut', 'shop']), x, -83, { y: 0.12, s: 1 });
    this.scatter(['cart', 'bench', 'planter', 'person', 'person2', 'person3', 'dog', 'bin', 'gull'], 95, () => [X(), this.rr(-89, -73)], { y: 0.12 });
    this.scatter(['can', 'pizza', 'apple', 'ball', 'box'], 100, () => [X(), this.rr(-89, -73)], { y: 0.12, gap: 0.1 });
    for (let k = 0; k < 42; k++) this.put(this.pick(['person', 'person2', 'person3']), 0, 0, { y: 0.12, ghost: true, mv: { k: 'walk', ax: 'x', c: this.rr(-115, 115), o: this.rr(-88, -73.5), a: 30, ph: this.rr(0, 120), v: this.rr(1.1, 1.9) * (R() < 0.5 ? 1 : -1) } });
    // sand
    for (const px of [58, -96]) for (let i = 0; i < 6; i++) this.put('pier', px, 70 + i * 12, { s: 1, y: 0.0 });
    for (const x of [-140, -70, -24, 22, 84, 136]) this.put('guard', x, 42, { y: 0, s: 1 });
    for (const [x, z] of [[-60, 6], [84, 12], [-124, -20], [30, -30]]) this.put('volley', x, z, { y: 0, s: 1 }); for (const x of [-146, -92, -4, 52, 110, 150]) this.put('hut', x, -58, { y: 0, s: 1 });
    this.put('van', 36, -62, { y: 0, s: 1, ry: 1.2 }); this.put('van', -70, -60, { y: 0, s: 1, ry: 1.7 }); this.put('van', 128, -62, { y: 0, s: 1, ry: 1.4 });
    const S = () => [X(), this.rr(-70, 56)];
    this.scatter(['palm'], 46, () => [X(), this.rr(-70, -44)], { y: 0, s: 0 });
    this.scatter(['umbrella', 'umbrella', 'sunbed', 'surfboard', 'cooler'], 330, S, () => ({ y: 0, ry: this.rr(-0.4, 0.4) }));
    this.scatter(['rowboat', 'jetski'], 26, () => [X(), this.rr(44, 55)], { y: 0 });
    this.scatter(['castle', 'coconut', 'cooler', 'person', 'person2', 'person3', 'gull', 'ring'], 300, S, { y: 0 });
    this.scatter(['bucket', 'ball', 'can', 'pizza'], 240, S, { y: 0, gap: 0.15 });
    this.scatter(['shell', 'starfish', 'shell'], 340, () => [X(), this.rr(-60, 60)], { y: 0, gap: 0.1 });
    this.scatter(['shell', 'starfish', 'bucket', 'ball'], 40, () => [this.rr(-13, 13), this.rr(14, 40)], { y: 0, gap: 0.1 });
    for (let k = 0; k < 90; k++) this.put('crab', 0, 0, { y: 0, ghost: true, mv: { k: 'wander', x: X(), z: this.rr(-50, 60), a: this.rr(1.5, 4), ph: this.rr(0, 99), v: this.rr(0.4, 0.9), side: 1 } });
    // sea
    const wz = () => [X(), this.rr(84, 158)], w = { y: -1 };
    this.put('lighthouse', -134, 142, { ...w, s: 1 }); this.put('lighthouse', 142, 104, { ...w, s: 1 }); this.put('isle', 116, 146, { ...w, s: 1 }); this.put('isle', -40, 150, { ...w, s: 1 }); this.put('whale', 14, 146, { ...w, s: 1, ry: 1.1 });
    for (const [t, x, z, r] of [['yacht', -60, 122, 1.2], ['yacht', 8, 116, 1.8], ['yacht', 92, 124, 0.7], ['tug', -14, 128, 2.2]]) this.put(t, x, z, { ...w, ry: r, s: 1 });
    this.scatter(['sail', 'fisher', 'sail'], n(14), wz, w); this.scatter(['kayak', 'jetski', 'rowboat', 'dolphin', 'shark'], n(34), wz, w);
    this.scatter(['buoy', 'ring', 'duck', 'duck', 'jelly', 'ring', 'ball'], n(80), () => [X(), this.rr(76, 158)], w);
    for (let k = 0; k < 40; k++) this.put('fish', 0, 0, { ...w, ghost: true, mv: { k: 'jump', x: X(), z: this.rr(80, 157), a: this.rr(1.5, 2.6), ph: this.rr(0, 9), v: this.rr(0.7, 1.2), dir: this.rr(0, 6.28) } });
  }

  /* ---------- OCEAN ---------- */
  ocean() {
    this.tops = {}; this.bodies = { sea: bodyGeo([[2.6, '#1f6580', 17.96], [3.4, '#17506a', 17.94], [4, '#103c54', 17.92], [4, '#0c2e42', 17.9], [3, '#8f7c5c', 17.88]]) };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.tile(i, j, null, 0, 'sea', 0);
    const M = HALF - 4, A = () => [this.rr(-M, M), this.rr(-M, M)], w = { y: 0 }, near0 = () => [this.rr(-14, 14), this.rr(-14, 14)];
    this.put('volcano', 104, -108, { ...w, s: 1 }); this.put('volcano', -118, 116, { ...w, s: 0.85 }); this.put('cruise', -104, -46, { ...w, s: 1, ry: 0.35 }); this.put('cruise', 96, 96, { ...w, s: 1, ry: 2.4 }); this.put('rig', -52, 98, { ...w, s: 1 }); this.put('rig', 34, -112, { ...w, s: 1 }); this.put('kraken', 116, 22, { ...w, s: 1 }); this.put('kraken', -64, -118, { ...w, s: 1 }); this.put('lighthouse', -14, -138, { ...w, s: 1 }); this.put('lighthouse', 140, -34, { ...w, s: 1 });
    for (const [x, z, r] of [[22, 124, PI / 2 + 0.2], [-138, 14, PI - 0.2], [12, -62, 1.2], [64, -66, 0.3], [-34, 54, 2.1], [62, 52, 1.7], [-140, -110, 0.6]]) this.put('cargo', x, z, { ...w, s: 1, ry: r });
    this.scatter(['berg'], 9, () => [this.rr(-150, 60), this.rr(-154, -84)], { ...w, s: 1 });
    this.scatter(['whale', 'whale', 'berg'], 17, A, { ...w, gap: 2 }); this.scatter(['isle', 'yacht', 'tug', 'sub', 'isle'], 48, A, { ...w, gap: 1.5 });
    this.scatter(['sail', 'fisher', 'sail'], 76, A, w); this.scatter(['ice', 'rowboat', 'ice', 'rowboat'], 116, A, w);
    this.scatter(['dolphin', 'shark', 'jetski', 'dolphin'], 146, A, w); this.scatter(['turtle', 'kayak', 'turtle'], 186, A, w);
    this.scatter(['buoy', 'ring', 'crate', 'barrel', 'gull'], 360, A, w); this.scatter(['duck', 'bottle', 'jelly', 'ball', 'duck', 'bottle', 'can'], 640, A, { ...w, gap: 0.2 });
    this.scatter(['duck', 'bottle', 'ball', 'jelly'], 46, near0, { ...w, gap: 0.15 });
    for (let n = 0; n < 170; n++) { const [x, z] = n < 14 ? near0() : A(); this.put('fish', 0, 0, { ...w, ghost: true, mv: { k: 'jump', x, z, a: this.rr(1.4, 2.8), ph: this.rr(0, 9), v: this.rr(0.7, 1.3), dir: this.rr(0, 6.28) } }); }
    for (let n = 0; n < 28; n++) { const [x, z] = A(); this.put('dolphin', 0, 0, { ...w, ghost: true, mv: { k: 'jump', x, z, a: this.rr(5, 7), ph: this.rr(0, 9), v: this.rr(0.45, 0.6), dir: this.rr(0, 6.28) } }); }
    for (let n = 0; n < 24; n++) { const [x, z] = A(); this.put(n % 3 ? 'jetski' : 'sail', 0, 0, { ...w, ghost: true, mv: { k: 'circle', x: x * 0.85, z: z * 0.85, a: this.rr(8, 16), ph: this.rr(0, 6), v: n % 3 ? this.rr(0.5, 0.8) : 0.18 } }); }
  }

  /* ---------- build GPU meshes ---------- */
  finish() {
    const c = new THREE.Color(), water = this.map.water; this.meshes = []; let slots = this.items.length;
    this.col = new Float32Array(this.items.length * 3); for (const it of this.items) { c.set(it.color); this.col.set([c.r, c.g, c.b], it.id * 3); it.slot = it.id; }
    const mk = (geo, mat, list, role, o = {}) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; m.castShadow = !!o.cast; m.receiveShadow = true; m.count = 0; m.list = list; m.role = role; m.big = o.big ?? 99; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (o.color) { m.setColorAt(0, c); m.instanceColor.array.fill(1); m.tint = o.color === 2; } this.group.add(m); this.meshes.push(m); for (const p of list) p.mesh = m; return m; };
    for (const [type, list] of this.pending) {
      const T = TYPES[type], fl = water !== undefined && list.some(i => i.y === water && i.type !== 'pier');
      // the same model can stand on land and float at sea, so split those
      const groups = fl ? [list.filter(i => i.y === water), list.filter(i => i.y !== water)] : [[], list];
      groups.forEach((L, k) => { if (L.length) mk(T.geo, k ? stdMat() : floatMat(), L, 'item', { cast: true, color: 2, big: Math.max(T.hx, T.hz, T.h) }); });
    }
    const add = (geo, mat, L, role) => { if (!L.length) return; const list = L.map(t => { const p = { tile: t, slot: slots++ }; t.parts.push(p); return p; }); mk(geo, mat, list, role, { color: role === 'water' ? 0 : 1 }); };
    for (const k in this.tops) add(this.tops[k], stdMat(true), this.tiles.filter(t => t.top === k), 'top');
    for (const k in this.bodies) add(this.bodies[k], stdMat(true), this.tiles.filter(t => t.body === k), 'body');
    const wm = this.tiles.some(t => t.body === 'sea') ? waterMat(this.map, this.key) : null; if (wm) add(waterGeo(), wm, this.tiles.filter(t => t.body === 'sea'), 'water');
    this.M = new Float32Array(slots * 16); this.tiles.forEach(t => { t.deep = 1; });
    this.around(wm);
    this.total = this.items.reduce((a, i) => a + i.val, 0) + this.tiles.length * TILE_VAL;
    for (const it of this.items) if (!it.mv) { const k = (Math.floor((it.x + HALF) / 6) + 50) * 1000 + Math.floor((it.z + HALF) / 6) + 50; it.cell = k; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(it); }
    this.tileAt = new Map(this.tiles.map(t => [t.i * 100 + t.j, t]));
    this.byTier = Array(11).fill(0); for (const it of this.items) this.byTier[it.tier] += it.val;
    this.occ = null;
  }
  getTile(x, z) { return this.tileAt.get(Math.floor((x + HALF) / TILE) * 100 + Math.floor((z + HALF) / TILE)); }
  /* the world outside the map, all the way to the horizon */
  around(wm) {
    const R = this.R, FAR = 1500, H2 = HALF, k = this.key, g = q(), add = (x0, x1, z0, z1, c, y = -0.02) => g.flat(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, c), ring = (c, y) => { add(-FAR, FAR, -FAR, -H2, c, y); add(-FAR, FAR, H2, FAR, c, y); add(-FAR, -H2, -H2, H2, c, y); add(H2, FAR, -H2, H2, c, y); };
    const spots = [], sea = [];
    if (k === 'city') { ring('#59606c'); const P = 36, n = 9; for (let i = -n; i < 9 + n; i++) for (let j = -n; j < 9 + n; j++) { if (i >= 0 && i < 9 && j >= 0 && j < 9) continue; const cx = -H2 + P * (i + 0.5), cz = -H2 + P * (j + 0.5), park = R() < 0.16; g.box(27, 0.2, 27, cx, 0, cz, '#cdc6b9').flat(23.6, 23.6, cx, 0.22, cz, park || R() < 0.45 ? '#7cc35a' : '#cfc6b8'); if (park) continue; const near = Math.hypot(cx, cz) / 420, tall = Math.max(0.25, 1 - near); for (const x of [-6, 6]) for (const z of [-6, 6]) if (R() < 0.88) spots.push([cx + x, cz + z, this.rr(8.5, 11), (5 + R() * R() * 42 * tall), this.rr(8.5, 11)]); } }
    if (k === 'beach') { const z = [-FAR, -108, -90, -72, 54]; add(-FAR, FAR, -FAR, -H2, '#86c95f'); for (const s of [-1, 1]) { const a = s < 0 ? -FAR : H2, b = s < 0 ? -H2 : FAR; add(a, b, -H2, -108, '#86c95f'); add(a, b, -108, -90, '#59606c'); add(a, b, -90, -72, '#c99a62', 0.1); add(a, b, -72, 54, '#f8dcaa'); const sg = shoreGeo(b - a); g.add(sg, '#f3d49e', (a + b) / 2, 0, 63); sea.push([a, b, 54, 72 + 90]); } sea.push([-FAR, FAR, H2, FAR]); void z;
      for (let n = 0; n < 420; n++) { const x = this.rr(-520, 520), zz = this.rr(-620, -114); if (Math.abs(x) < H2 + 8 && zz > -H2 - 8) continue; spots.push([x, zz, this.rr(9, 18), 5 + R() * R() * 34, this.rr(9, 14)]); } }
    if (k === 'ocean') { sea.push([-FAR, FAR, -FAR, -H2], [-FAR, FAR, H2, FAR], [-FAR, -H2, -H2, H2], [H2, FAR, -H2, H2]); }
    if (g.parts.length) { const m = new THREE.Mesh(g.build(0), stdMat(true)); m.receiveShadow = true; this.group.add(m); this.own = [m.geometry]; } else this.own = [];
    for (const [a, b, c, d] of sea) { const pg = new THREE.PlaneGeometry(b - a, d - c, Math.min(120, Math.ceil((b - a) / 14)), Math.min(120, Math.ceil((d - c) / 14))); pg.rotateX(-PI / 2); const m = new THREE.Mesh(pg, wm); m.position.set((a + b) / 2, this.map.water - 0.02, (c + d) / 2); m.receiveShadow = true; this.group.add(m); this.own.push(pg); }
    if (spots.length) { const bg = q().box(1, 1, 1, 0, 0, 0, '#ffffff', { paint: 1, mat: K.FACADE }).build(0), m = new THREE.InstancedMesh(bg, stdMat(), spots.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color(); spots.forEach(([x, z, w, h, d], i) => { M.compose(new THREE.Vector3(x, 0.1, z), Q, new THREE.Vector3(w, h, d)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(this.pick([...PAL.wall, ...PAL.tower, '#96503c', '#8a5a48']))); }); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.group.add(m); this.own.push(bg); }
    // trees around the edge
    if (k !== 'ocean') { const T = TYPES.tree; T.geo ??= T.m().build(0.3, 'tree'); const L = []; for (let i = 0; i < 900 && L.length < 420; i++) { const a = R() * 6.283, r = H2 + 6 + R() * R() * 330, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r * 1.2; if ((Math.abs(x) < H2 + 3 && Math.abs(z) < H2 + 3) || (k === 'beach' && z > -112)) continue; if (spots.some(s => Math.abs(s[0] - x) < s[2] / 2 + 2 && Math.abs(s[1] - z) < s[4] / 2 + 2)) continue; if (k === 'city') { const f = v => (((v + H2) % 36) + 36) % 36; if (f(x) < 6 || f(x) > 30 || f(z) < 6 || f(z) > 30) continue; } L.push([x, z]); } const m = new THREE.InstancedMesh(T.geo, stdMat(), L.length), M = new THREE.Matrix4(), c = new THREE.Color(); L.forEach(([x, z], i) => { const s = this.rr(0.9, 1.5); m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, 0.1, z)); m.setColorAt(i, c.set(this.pick(PAL.tree))); }); m.frustumCulled = false; this.group.add(m); }
    // the pit that shows when the ground is eaten, and the edge of the map
    const pit = new THREE.PlaneGeometry(HALF * 2, HALF * 2); pit.rotateX(-PI / 2); const pm = new THREE.Mesh(q().add(pit, '#8f7c5c', 0, 0, 0, { mat: K.SAND }).build(0), stdMat(true)); pm.position.y = -17; pm.receiveShadow = true; this.group.add(pm); this.pit = pm; this.own.push(pm.geometry); const wl = q(); for (const s of [-1, 1]) wl.box(HALF * 2, 17, 0.2, 0, -17.3, s * (HALF + 0.12), '#7a6046', { mat: K.ROCK }).box(0.2, 17, HALF * 2, s * (HALF + 0.12), -17.3, 0, '#7a6046', { mat: K.ROCK }); const wall = new THREE.Mesh(wl.build(0), stdMat(true)); this.group.add(wall); this.wall = wall; this.own.push(wall.geometry); pm.visible = wall.visible = false;
    const eg = new THREE.RingGeometry(1, 1.0075, 4, 1); eg.rotateZ(PI / 4); eg.rotateX(-PI / 2); eg.scale(HALF * Math.SQRT2, 1, HALF * Math.SQRT2); const em = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: 0.75, depthWrite: false })); em.position.y = 0.55; this.group.add(em); this.own.push(eg);
  }
  dispose() { this.group.traverse(o => { if (o.isInstancedMesh) { o.dispose(); if (o.role && o.role !== 'item') o.geometry.dispose(); } }); this.own.forEach(g => g.dispose()); this.group.removeFromParent(); }
}
function shoreGeo(w) { const g = new THREE.PlaneGeometry(w, 18, 2, 12); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = (P.getZ(i) + 9) / 18; P.setY(i, -2.6 * t * t * (3 - 2 * t)); } g.computeVertexNormals(); return g; }
