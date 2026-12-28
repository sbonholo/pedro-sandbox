// Map grid: walls, collision, line of sight and path finding. Even rows/columns can be thin (walls), odd ones wide (rooms).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { vn } from './tex.js';
export class Grid {
  constructor(rows, wOdd, wEven = wOdd, solid = '#wXL') {
    this.rows = rows; this.h = rows.length; this.w = Math.max(...rows.map((r) => r.length)); this.sol = solid; this.over = {};
    this.xs = new Float32Array(this.w + 1); this.zs = new Float32Array(this.h + 1);
    for (let i = 0; i < this.w; i++) this.xs[i + 1] = this.xs[i] + (i % 2 ? wOdd : wEven); for (let j = 0; j < this.h; j++) this.zs[j + 1] = this.zs[j] + (j % 2 ? wOdd : wEven);
    this.W = this.xs[this.w]; this.D = this.zs[this.h]; this.circles = []; this.boxes = []; this.hash = new Map();
  }
  ch(i, j) { if (i < 0 || j < 0 || i >= this.w || j >= this.h) return '#'; const o = this.over[j * this.w + i]; return o || this.rows[j][i] || '#'; }
  set(i, j, c) { this.over[j * this.w + i] = c; }
  solid(i, j) { return this.sol.includes(this.ch(i, j)); }
  idx(a, v) { let lo = 0, hi = a.length - 2; if (v <= a[0]) return 0; if (v >= a[hi + 1]) return hi; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; }
  ix(x) { return this.idx(this.xs, x); } jz(z) { return this.idx(this.zs, z); }
  cx(i) { return (this.xs[i] + this.xs[i + 1]) / 2; } cz(j) { return (this.zs[j] + this.zs[j + 1]) / 2; }
  find(c) { const out = []; for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (this.ch(i, j) === c) out.push({ i, j, x: this.cx(i), z: this.cz(j) }); return out; }
  blocked(x, z) { return this.solid(this.ix(x), this.jz(z)); }
  addCircle(x, z, r) { const c = { x, z, r }; this.circles.push(c); const k = ((x / 4) | 0) + ',' + ((z / 4) | 0); (this.hash.get(k) || this.hash.set(k, []).get(k)).push(c); return c; }
  removeCircle(c) { const k = ((c.x / 4) | 0) + ',' + ((c.z / 4) | 0), l = this.hash.get(k); if (l) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } const j = this.circles.indexOf(c); if (j >= 0) this.circles.splice(j, 1); }
  addBox(x0, z0, x1, z1) { this.boxes.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) }); }
  box(p, r, b) { const nx = Math.max(b.x0, Math.min(p.x, b.x1)), nz = Math.max(b.z0, Math.min(p.z, b.z1)), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz; if (d2 >= r * r) return; if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; } else { const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bo = b.z1 - p.z, m = Math.min(l, rr, t, bo); if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r; } }
  collide(p, r) {
    for (let pass = 0; pass < 2; pass++) {
      const i0 = this.ix(p.x - r), i1 = this.ix(p.x + r), j0 = this.jz(p.z - r), j1 = this.jz(p.z + r), b = this._b || (this._b = {});
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (this.solid(i, j)) { b.x0 = this.xs[i]; b.x1 = this.xs[i + 1]; b.z0 = this.zs[j]; b.z1 = this.zs[j + 1]; this.box(p, r, b); }
      for (const bx of this.boxes) if (p.x > bx.x0 - r && p.x < bx.x1 + r && p.z > bx.z0 - r && p.z < bx.z1 + r) this.box(p, r, bx);
      const hx = (p.x / 4) | 0, hz = (p.z / 4) | 0;
      for (let a = hx - 1; a <= hx + 1; a++) for (let c = hz - 1; c <= hz + 1; c++) { const l = this.hash.get(a + ',' + c); if (!l) continue; for (const o of l) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = r + o.r; if (d < m && d > 1e-5) { p.x += (dx / d) * (m - d); p.z += (dz / d) * (m - d); } } }
    }
    p.x = Math.max(r, Math.min(this.W - r, p.x)); p.z = Math.max(r, Math.min(this.D - r, p.z));
  }
  los(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.22); for (let k = 1; k < n; k++) { const t = k / n; if (this.blocked(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
  // A* over cells; returns points (cell centres) from a to b, or null
  path(ax, az, bx, bz, max = 4000) {
    const w = this.w, si = this.ix(ax), sj = this.jz(az), ti = this.ix(bx), tj = this.jz(bz), S = sj * w + si, Tt = tj * w + ti; if (this.solid(ti, tj)) return null; if (S === Tt) return [{ x: bx, z: bz }];
    const g = new Map([[S, 0]]), f = new Map([[S, 0]]), from = new Map(), open = [S], closed = new Set(); let n = 0;
    while (open.length && n++ < max) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (f.get(open[k]) < f.get(open[bi])) bi = k; const cur = open.splice(bi, 1)[0]; if (cur === Tt) break; closed.add(cur); const ci = cur % w, cj = (cur / w) | 0, x = this.cx(ci), z = this.cz(cj);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (this.solid(ni, nj)) continue; if (di && dj && (this.solid(ci + di, cj) || this.solid(ci, cj + dj))) continue; const k = nj * w + ni; if (closed.has(k)) continue; const ng = g.get(cur) + Math.hypot(this.cx(ni) - x, this.cz(nj) - z); if (g.has(k) && ng >= g.get(k)) continue; from.set(k, cur); g.set(k, ng); f.set(k, ng + Math.hypot(this.cx(ti) - this.cx(ni), this.cz(tj) - this.cz(nj))); if (!open.includes(k)) open.push(k); }
    }
    if (!from.has(Tt)) return null; const out = [{ x: bx, z: bz }]; let c = from.get(Tt); while (c !== undefined && c !== S) { out.push({ x: this.cx(c % w), z: this.cz((c / w) | 0) }); c = from.get(c); } return out.reverse();
  }
  openCells() { if (!this._open) { this._open = []; for (let j = 1; j < this.h; j += 2) for (let i = 1; i < this.w; i += 2) if (!this.solid(i, j)) this._open.push({ x: this.cx(i), z: this.cz(j), i, j }); } return this._open; }
}
// wall faces with world-space UVs. opts: uS (metres per repeat across), vS (metres per repeat up; 0 = stretch once over H), jitter, doorH, sill, top
export function wallGeo(G, H, { uS = 3, vS = 0, jitter = 0, doorH = 2.15, sill = 0.95, top = 2.2, wall = '#', plain = false, seg = 1.1 } = {}) {
  const pos = [], uv = [], nor = [], idx = [], panes = []; let n = 0;
  const jit = (x, y, z, o) => { if (!jitter) { o[0] = x; o[1] = y; o[2] = z; return; } const a = vn(x * 0.45 + 7, z * 0.45 + y * 0.31, 64, 64) - 0.5, b = vn(z * 0.45 + 3, x * 0.45 - y * 0.37, 64, 64) - 0.5, c = vn(x * 1.3, z * 1.3 + y, 64, 64) - 0.5, k = y < 0.05 ? 0.3 : 1; o[0] = x + (a * 2 + c * 0.5) * jitter * k; o[1] = y; o[2] = z + (b * 2 + c * 0.5) * jitter * k; };
  const o = [0, 0, 0];
  // quad on a vertical plane from (x0,z0)-(x1,z1), y0..y1, facing (nx,nz)
  const quad = (x0, z0, x1, z1, y0, y1, nx, nz) => {
    const len = Math.hypot(x1 - x0, z1 - z0), su = jitter ? Math.max(1, Math.round(len / seg)) : 1, sv = jitter ? Math.max(1, Math.round((y1 - y0) / seg)) : 1, base = n;
    for (let b = 0; b <= sv; b++) for (let a = 0; a <= su; a++) { const x = x0 + ((x1 - x0) * a) / su, z = z0 + ((z1 - z0) * a) / su, y = y0 + ((y1 - y0) * b) / sv; jit(x, y, z, o); pos.push(o[0], o[1], o[2]); nor.push(nx, 0, nz); const along = nx ? z : x; uv.push(along / uS, vS ? y / vS : y / H); n++; }
    for (let b = 0; b < sv; b++) for (let a = 0; a < su; a++) { const p = base + b * (su + 1) + a; idx.push(p, p + 1, p + su + 1, p + 1, p + su + 2, p + su + 1); }
  };
  const vs = (i, j) => { const c = G.ch(i, j); return c === '#' || c === 'w' || c === 'X'; }, DOOR = 'dDLE';
  const side = (i, j, y0, y1) => { const x0 = G.xs[i], x1 = G.xs[i + 1], z0 = G.zs[j], z1 = G.zs[j + 1]; const t = (di, dj) => !vs(i + di, j + dj) && i + di >= 0 && j + dj >= 0 && i + di < G.w && j + dj < G.h; if (t(0, -1)) quad(x1, z0, x0, z0, y0, y1, 0, -1); if (t(0, 1)) quad(x0, z1, x1, z1, y0, y1, 0, 1); if (t(-1, 0)) quad(x0, z0, x0, z1, y0, y1, -1, 0); if (t(1, 0)) quad(x1, z1, x1, z0, y0, y1, 1, 0); };
  for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) {
    const c = G.ch(i, j);
    if (c === wall) side(i, j, 0, H); else if (plain) continue;
    else if (c === 'w') { side(i, j, 0, sill); side(i, j, top, H); const x0 = G.xs[i], x1 = G.xs[i + 1], z0 = G.zs[j], z1 = G.zs[j + 1]; panes.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: Math.max(x1 - x0, z1 - z0), rot: x1 - x0 > z1 - z0 ? 0 : Math.PI / 2, y: (sill + top) / 2, h: top - sill, t: Math.min(x1 - x0, z1 - z0) }); }
    else if (DOOR.includes(c)) { const x0 = G.xs[i], x1 = G.xs[i + 1], z0 = G.zs[j], z1 = G.zs[j + 1]; if (!vs(i, j - 1)) quad(x1, z0, x0, z0, doorH, H, 0, -1); if (!vs(i, j + 1)) quad(x0, z1, x1, z1, doorH, H, 0, 1); if (!vs(i - 1, j)) quad(x0, z0, x0, z1, doorH, H, -1, 0); if (!vs(i + 1, j)) quad(x1, z1, x1, z0, doorH, H, 1, 0); const b = n; pos.push(x0, doorH, z0, x1, doorH, z0, x1, doorH, z1, x0, doorH, z1); for (let k = 0; k < 4; k++) nor.push(0, -1, 0); uv.push(0, 0.6, 0.3, 0.6, 0.3, 0.64, 0, 0.64); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); n += 4; }
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  if (jitter) { g.deleteAttribute('normal'); g = mergeVertices(g, 0.001); g.computeVertexNormals(); }
  g.userData.panes = panes; return g;
}
export function planeGeo(x0, z0, x1, z1, y, uS, up = true, seg = 0, bump = 0) {
  const nx = seg ? Math.max(1, Math.round((x1 - x0) / seg)) : 1, nz = seg ? Math.max(1, Math.round((z1 - z0) / seg)) : 1, pos = [], uv = [], idx = [];
  for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) { const x = x0 + ((x1 - x0) * a) / nx, z = z0 + ((z1 - z0) * b) / nz; pos.push(x, y + (bump ? (vn(x * 0.4, z * 0.4, 64, 64) - 0.5) * bump + (vn(x * 1.1 + 9, z * 1.1, 64, 64) - 0.5) * bump * 0.4 : 0), z); uv.push(x / uS, z / uS); }
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const p = b * (nx + 1) + a; if (up) idx.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2); else idx.push(p, p + 1, p + nx + 1, p + 1, p + nx + 2, p + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3();
// merge textured parts into one geometry: [geometry, position, rotation, scale]
export function mergeT(parts) {
  const gs = parts.map(([g, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => { g = g.index ? g.toNonIndexed() : g.clone(); const sc = typeof s === 'number' ? [s, s, s] : s; g.applyMatrix4(m4.compose(p4.set(...p), q4.setFromEuler(e4.set(...r)), s4.set(...sc))); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); return g; });
  return mergeGeometries(gs);
}
export function inst(geo, mat, list, shadow = true) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([p, r = [0, 0, 0], s = 1], i) => { const sc = typeof s === 'number' ? [s, s, s] : s; m.setMatrixAt(i, m4.compose(p4.set(...p), q4.setFromEuler(e4.set(...r)), s4.set(...sc))); }); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m; }
