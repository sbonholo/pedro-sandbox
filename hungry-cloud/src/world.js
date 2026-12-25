import * as THREE from 'three';
import { B, TYPES } from './models.js';
import { stdMat, floatMat, waterMat, bodyMat } from './materials.js';

export const TILE = 18, N = 12, HALF = TILE * N / 2;
export const val = t => Math.round(Math.pow(1.72, t));
export const TILE_VAL = 45;
const PI = Math.PI;

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PAL = {
  bright: ['#e8483d', '#f5a62b', '#2fa3c9', '#46b36b', '#8f6fd6', '#ff7fa3', '#ffd23f', '#f2f2ee'],
  car: ['#e8483d', '#2f7fd6', '#f2f2ee', '#46b36b', '#f58a2b', '#22a7a0', '#8f6fd6', '#39434f', '#ff8fb0'],
  wall: ['#f6e3c0', '#f2b48c', '#a8d3cf', '#f0c94f', '#e79a8a', '#b7c9e8', '#d7e3b2', '#f4efe6'],
  tower: ['#e9dcc6', '#c9d6df', '#dba98a', '#8fb7c4', '#d9d4cc'],
  tree: ['#4ba34c', '#63b94f', '#3f9345', '#86c04b', '#f2a03d', '#58ad62'],
  shell: ['#ffd9c7', '#ffb3a1', '#fff1df', '#f7c4d8'],
};
const COL = { flower: PAL.bright, tree: PAL.tree, house: PAL.wall, shop: PAL.wall, apt: PAL.wall, tower: PAL.tower, tower2: PAL.tower, sky1: ['#2f8f8a', '#d9603b', '#3b6fb5'], car: PAL.car, shell: PAL.shell, dog: ['#c98a4b', '#f3efe6', '#6b4a35', '#e5b878'], apple: ['#e23b3b', '#e23b3b', '#8bc34a'], hotel: ['#ff8f6b', '#35b5b0', '#ffc84a', '#f07fa5'], fish: ['#ff8f3a', '#ffd23f', '#5ac8e8', '#ff6f91'], bin: ['#2fa37c', '#3b7dd0', '#6b7683'], billboard: ['#3b9ddd', '#ff7fa3', '#46b36b'], starfish: ['#ff8a4f', '#ff6f7f', '#f5b52b'] };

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
  const g = q(); let y = -0.35; for (const [h, c, w] of layers) { g.box(w, h, w, 0, y - h, 0, c); y -= h; } return g.build(0);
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
  city: { name: 'City', verb: 'city', seed: 11, start: [-13, 25], sun: [-0.55, 0.8, 0.5], sunC: '#fff1d6', sunI: 2.7, sky: ['#2f8fe6', '#a9dcf7', '#eaf6fb', '#7cc0ee'], hemi: ['#dcecff', '#c9b39a', 1.45], fog: '#c4e6f8' },
  beach: { name: 'Beach', verb: 'beach', seed: 23, start: [0, 18], sun: [0.6, 0.62, 0.45], sunC: '#ffdfae', sunI: 3.2, sky: ['#1ba3d6', '#8fe0ea', '#fff0d0', '#5cc8dc'], hemi: ['#eef0ff', '#e6b98c', 1.05], fog: '#cdeeee', shoreZ: 45, water: -1.0 },
  ocean: { name: 'Ocean', verb: 'ocean', seed: 37, start: [0, 0], sun: [-0.7, 0.5, -0.1], sunC: '#ffc896', sunI: 3.1, sky: ['#5668c9', '#f59fa0', '#ffdca8', '#c98fc0'], hemi: ['#ffe3e6', '#5f8fd0', 1.45], fog: '#f3bfb4', water: 0 },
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
    if (!T.geo) { T.geo = T.m().build(); const b = T.geo.boundingBox; T.hx = Math.max(-b.min.x, b.max.x); T.hz = Math.max(-b.min.z, b.max.z); T.h = b.max.y; }
    const s = o.s || this.rr(0.92, 1.1), ry = o.ry ?? 0, c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry));
    const it = { type, tier: T.t, val: val(T.t), x, z, y: o.y ?? 0.2, ry, s, hx: (T.hx * c + T.hz * sn) * s, hz: (T.hx * sn + T.hz * c) * s, h: T.h * s, state: 0, t: 0, id: this.items.length, color: o.color || this.pick(COL[type] || PAL.bright), mv: null, shake: 0 };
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
    const plan = ['HHSAHH', 'HPATSH', 'SATKAS', 'ATPCTA', 'HSATSG', 'HWXSHH'], P = 36;
    this.tops = { grass: cityTile('grass'), park: cityTile('park'), pave: cityTile('pave'), lot: cityTile('lot'), dirt: cityTile('dirt') };
    this.bodies = { land: bodyGeo([[0.9, '#8a9099', 18], [2.6, '#a8764a', 17.9], [4.5, '#8d5f3e', 17.4], [5, '#74503a', 15.6], [4, '#5f4334', 12]]) };
    const lay = { H: 'grass', S: 'pave', A: 'pave', P: 'park', T: 'pave', K: 'pave', C: 'pave', W: 'park', G: 'lot', X: 'dirt' };
    const R = this.R;
    for (let bj = 0; bj < 6; bj++) for (let bi = 0; bi < 6; bi++) {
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
    this.put('billboard', -HALF + 36 * 5 + 5, HALF - 36 + 5.4 - 0.0, { y: 0.21, ry: 0, s: 1, ghost: true });
    this.scatter(['cone'], 16, () => { const v = Math.floor(this.rr(1, 6)) * P - HALF, u = this.rr(-100, 100); return R() < 0.5 ? [v, u] : [u, v]; }, { y: 0 });
    // traffic: right-hand lanes on every inner road
    for (let r = 1; r < 6; r++) for (const ax of ['x', 'z']) for (const d of [1, -1]) {
      const lane = [], n = 3, base = this.rr(0, 60); for (let i = 0; i < n; i++) { const t = this.pick(['car', 'car', 'taxi', 'car', 'bus', 'van', 'truck', 'car']); const it = this.put(t, 0, 0, { y: 0, s: 1, ghost: true, mv: { k: 'car', ax, d, o: r * P - HALF + (ax === 'x' ? d * 2.05 : -d * 2.05), p: ((base + i * 72 + this.rr(-9, 9)) % 216 + 216) % 216, v: 0, vm: this.rr(8, 11) } }); if (it) { it.mv.lane = lane; lane.push(it); } }
      this.lanes.push(lane);
    }
  }

  /* ---------- BEACH ---------- */
  beach() {
    this.tops = { sand: flatTile('#f8dcaa'), wood: woodTile(), road: roadTile(), lawn: flatTile('#86c95f', '#74ba4f'), shore: shoreTile() };
    this.bodies = { land: bodyGeo([[1.6, '#e2c184', 18], [3, '#c99a62', 17.8], [4.5, '#a8764a', 17.2], [5, '#8d5f3e', 15.4], [4, '#74503a', 12]]), sea: bodyGeo([[2.4, '#1f9fc4', 17.96], [3, '#1b86b0', 17.95], [3.4, '#176d98', 17.8], [2.4, '#d9bd84', 17], [4, '#a8764a', 13.5]]) };
    const rows = ['lawn', 'lawn', 'road', 'wood', 'sand', 'sand', 'sand', 'sand', 'shore', null, null, null];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.tile(i, j, rows[j], j < 8 && rows[j] === 'sand' ? this.pick([0, PI / 2, PI, -PI / 2]) : 0, j >= 8 ? 'sea' : 'land', j >= 8 ? -1 : 0);
    const X = () => this.rr(-104, 104), R = this.R;
    // hotels and gardens
    this.put('resort', 0, -90, { s: 1, y: 0 }); for (const x of [-88, -61, -32, 32, 61, 88]) this.put('hotel', x, -91 + (x % 2) * 2, { s: 1, y: 0 });
    for (let x = -100; x <= 100; x += 9.5) this.put('palm', x + this.rr(-1, 1), -75.5, { s: this.rr(0.85, 1.1), y: 0, free: true });
    this.scatter(['bush', 'tree', 'planter', 'flower', 'flower', 'flower', 'person3', 'sunbed'], 90, () => [X(), this.rr(-106, -74)], { y: 0 });
    for (let x = -96; x <= 100; x += 24) { this.put('lamp', x, -55.4, { y: 0.21, s: 1, ry: PI }); this.put('busstop', x + 11, -70, { y: 0.21, s: 1, free: true }); }
    this.scatter(['hydrant', 'bin', 'scooter', 'mailbox', 'can', 'can', 'pizza', 'box'], 60, () => [X(), R() < 0.5 ? this.rr(-71, -68) : this.rr(-57.6, -55)], { y: 0.21 });
    for (const d of [1, -1]) { const lane = []; for (let i = 0; i < 7; i++) { const it = this.put(this.pick(['car', 'van', 'taxi', 'car', 'bus', 'car']), 0, 0, { y: 0, s: 1, ghost: true, mv: { k: 'car', ax: 'x', d, o: -63 + d * 2.1, p: i * 30 + this.rr(0, 8), v: 0, vm: this.rr(7, 10), nolight: true } }); it.mv.lane = lane; lane.push(it); } this.lanes.push(lane); }
    // boardwalk
    this.put('ferris', -72, -45, { y: 0.12, s: 1 }); this.put('slide', 66, -44.6, { y: 0.12, s: 1 });
    for (const x of [-46, -18, 12, 40, 92]) this.put(this.pick(['hut', 'shop']), x, -47, { y: 0.12, s: 1 });
    this.scatter(['cart', 'bench', 'planter', 'person', 'person2', 'person3', 'dog', 'bin', 'gull'], 60, () => [X(), this.rr(-53, -37)], { y: 0.12 });
    this.scatter(['can', 'pizza', 'apple', 'ball', 'box'], 60, () => [X(), this.rr(-53, -37)], { y: 0.12, gap: 0.1 });
    for (let n = 0; n < 26; n++) this.put(this.pick(['person', 'person2', 'person3']), 0, 0, { y: 0.12, ghost: true, mv: { k: 'walk', ax: 'x', c: this.rr(-70, 70), o: this.rr(-52, -37.5), a: 30, ph: this.rr(0, 120), v: this.rr(1.1, 1.9) * (R() < 0.5 ? 1 : -1) } });
    // sand
    this.put('pier', 40, 52, { s: 1, y: 0.0 }); for (let i = 1; i < 5; i++) this.put('pier', 40, 52 + i * 12, { s: 1, y: 0.0 });
    for (const x of [-80, -28, 14, 84]) this.put('guard', x, 24, { y: 0, s: 1 });
    this.put('volley', -52, -4, { y: 0, s: 1 }); this.put('volley', 60, 4, { y: 0, s: 1 }); for (const x of [-96, -4, 98]) this.put('hut', x, -22, { y: 0, s: 1 });
    this.put('van', 30, -26, { y: 0, s: 1, ry: 1.2 }); this.put('van', -66, -24, { y: 0, s: 1, ry: 1.7 });
    const S = () => [X(), this.rr(-34, 38)];
    this.scatter(['palm'], 26, () => [X(), this.rr(-34, -14)], { y: 0, s: 0 }); 
    this.scatter(['umbrella', 'umbrella', 'sunbed', 'surfboard', 'cooler'], 170, S, () => ({ y: 0, ry: this.rr(-0.4, 0.4) }));
    this.scatter(['rowboat', 'jetski'], 16, () => [X(), this.rr(28, 38)], { y: 0 });
    this.scatter(['castle', 'coconut', 'cooler', 'person', 'person2', 'person3', 'gull', 'ring'], 150, S, { y: 0 });
    this.scatter(['bucket', 'ball', 'can', 'pizza'], 130, S, { y: 0, gap: 0.15 });
    this.scatter(['shell', 'starfish', 'shell'], 210, () => [X(), this.rr(-30, 41)], { y: 0, gap: 0.1 });
    this.scatter(['shell', 'starfish', 'bucket', 'ball'], 40, () => [this.rr(-13, 13), this.rr(6, 30)], { y: 0, gap: 0.1 });
    for (let n = 0; n < 60; n++) this.put('crab', 0, 0, { y: 0, ghost: true, mv: { k: 'wander', x: X(), z: this.rr(-20, 41), a: this.rr(1.5, 4), ph: this.rr(0, 99), v: this.rr(0.4, 0.9), side: 1 } });
    // sea
    const W = () => [X(), this.rr(62, 104)], w = { y: -1 };
    this.put('lighthouse', -88, 92, { ...w, s: 1 }); this.put('isle', 86, 90, { ...w, s: 1 });
    for (const [t, x, z, r] of [['yacht', -48, 92, 1.2], ['yacht', 8, 98, 1.8]]) this.put(t, x, z, { ...w, ry: r, s: 1 });
    this.scatter(['sail', 'fisher', 'sail'], 9, W, w); this.scatter(['kayak', 'jetski', 'rowboat', 'dolphin', 'shark'], 24, W, w);
    this.scatter(['buoy', 'ring', 'duck', 'duck', 'jelly', 'ring', 'ball'], 60, () => [X(), this.rr(56, 104)], w);
    for (let n = 0; n < 22; n++) this.put('fish', 0, 0, { ...w, ghost: true, mv: { k: 'jump', x: X(), z: this.rr(60, 103), a: this.rr(1.5, 2.6), ph: this.rr(0, 9), v: this.rr(0.7, 1.2), dir: this.rr(0, 6.28) } });
  }

  /* ---------- OCEAN ---------- */
  ocean() {
    this.tops = {}; this.bodies = { sea: bodyGeo([[2.6, '#2a7fc0', 17.96], [3.4, '#2467ad', 17.95], [4, '#1e5296', 17.85], [4, '#1b3f7d', 17.5], [2, '#cfae7a', 16.5], [4, '#8a6a55', 12.5]]) };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.tile(i, j, null, 0, 'sea', 0);
    const A = () => [this.rr(-104, 104), this.rr(-104, 104)], w = { y: 0 };
    this.put('volcano', 62, -62, { ...w, s: 1 }); this.put('cruise', -66, -28, { ...w, s: 1, ry: 0.35 }); this.put('rig', -66, 66, { ...w, s: 1 }); this.put('kraken', 72, 34, { ...w, s: 1 }); this.put('lighthouse', -10, -84, { ...w, s: 1 });
    this.put('cargo', 14, 78, { ...w, s: 1, ry: PI / 2 + 0.2 }); this.put('cargo', -88, 8, { ...w, s: 1, ry: PI - 0.2 }); this.put('cargo', 8, -44, { ...w, s: 1, ry: 1.2 });
    this.scatter(['berg'], 4, () => [this.rr(-96, 20), this.rr(-100, -60)], { ...w, s: 1 });
    this.scatter(['whale', 'whale', 'berg'], 7, A, { ...w, gap: 2 }); this.scatter(['isle', 'yacht', 'tug', 'sub', 'isle'], 22, A, { ...w, gap: 1.5 });
    this.scatter(['sail', 'fisher', 'sail'], 34, A, w); this.scatter(['ice', 'rowboat', 'ice', 'rowboat'], 52, A, w);
    this.scatter(['dolphin', 'shark', 'jetski', 'dolphin'], 66, A, w); this.scatter(['turtle', 'kayak', 'turtle'], 84, A, w);
    this.scatter(['buoy', 'ring', 'crate', 'barrel', 'gull'], 170, A, w); this.scatter(['duck', 'bottle', 'jelly', 'ball', 'duck', 'bottle', 'can'], 320, A, { ...w, gap: 0.2 });
    this.scatter(['duck', 'bottle', 'ball', 'jelly'], 46, () => [this.rr(-14, 14), this.rr(-14, 14)], { ...w, gap: 0.15 });
    for (let n = 0; n < 90; n++) { const [x, z] = n < 14 ? [this.rr(-14, 14), this.rr(-14, 14)] : A(); this.put('fish', 0, 0, { ...w, ghost: true, mv: { k: 'jump', x, z, a: this.rr(1.4, 2.8), ph: this.rr(0, 9), v: this.rr(0.7, 1.3), dir: this.rr(0, 6.28) } }); }
    for (let n = 0; n < 14; n++) { const [x, z] = A(); this.put('dolphin', 0, 0, { ...w, ghost: true, mv: { k: 'jump', x, z, a: this.rr(5, 7), ph: this.rr(0, 9), v: this.rr(0.45, 0.6), dir: this.rr(0, 6.28) } }); }
    for (let n = 0; n < 12; n++) { const [x, z] = A(); this.put(n % 3 ? 'jetski' : 'sail', 0, 0, { ...w, ghost: true, mv: { k: 'circle', x: x * 0.8, z: z * 0.8, a: this.rr(8, 16), ph: this.rr(0, 6), v: n % 3 ? this.rr(0.5, 0.8) : 0.18 } }); }
  }

  /* ---------- build GPU meshes ---------- */
  finish() {
    const c = new THREE.Color(), water = this.map.water;
    for (const [type, list] of this.pending) {
      const fl = water !== undefined && list.some(i => i.y === water && i.type !== 'pier'), g = TYPES[type].geo;
      // the same model can stand on land and float at sea, so split those
      const groups = fl ? [list.filter(i => i.y === water), list.filter(i => i.y !== water)] : [[], list];
      groups.forEach((L, k) => { if (!L.length) return; const m = new THREE.InstancedMesh(g, k ? stdMat() : floatMat(), L.length); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.list = L; m.name = type; L.forEach((it, i) => { it.mesh = m; it.idx = i; m.setColorAt(i, c.set(it.color)); }); this.group.add(m); });
    }
    const mk = (geo, mat, list, shadow) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; m.receiveShadow = shadow; m.list = list; this.group.add(m); return m; };
    const add = (m, list, water) => list.forEach((t, i) => { const p = { mesh: m, idx: i, tile: t }; t.parts.push(p); m.list[i] = p; if (water) t.water = p; });
    for (const k in this.tops) { const L = this.tiles.filter(t => t.top === k); if (L.length) { const m = mk(this.tops[k], stdMat(true), [...L], true); m.setColorAt(0, c.set('#fff')); for (let i = 0; i < L.length; i++) m.setColorAt(i, c.set('#fff')); m.role = 'top'; add(m, L); } }
    for (const k in this.bodies) { const L = this.tiles.filter(t => t.body === k); if (L.length) { const m = mk(this.bodies[k], bodyMat(), [...L], false); m.role = 'body'; add(m, L); } }
    const wl = this.tiles.filter(t => t.body === 'sea'); if (wl.length) { const m = mk(waterGeo(), waterMat(this.map, this.key), [...wl], true); m.role = 'water'; add(m, wl, true); }
    // floating-island shape: deeper in the middle
    this.tiles.forEach(t => { const d = Math.hypot(t.x, t.z) / (HALF * 1.2); t.deep = 0.75 + Math.max(0, 1 - d) * 1.7 + ((t.i * 7 + t.j * 13) % 10) * 0.035; });
    this.total = this.items.reduce((a, i) => a + i.val, 0) + this.tiles.length * TILE_VAL;
    for (const it of this.items) if (!it.mv) { const k = (Math.floor((it.x + HALF) / 6) + 50) * 1000 + Math.floor((it.z + HALF) / 6) + 50; it.cell = k; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(it); }
    this.tileAt = new Map(this.tiles.map(t => [t.i * 100 + t.j, t]));
    this.byTier = Array(11).fill(0); for (const it of this.items) this.byTier[it.tier] += it.val;
    this.occ = null;
  }
  getTile(x, z) { return this.tileAt.get(Math.floor((x + HALF) / TILE) * 100 + Math.floor((z + HALF) / TILE)); }
  dispose() { this.group.traverse(o => { if (o.isInstancedMesh) { o.dispose(); if (o.role) o.geometry.dispose(); } }); this.group.removeFromParent(); }
}
