// Building. Pieces snap to a 4-unit grid: floors, stairs and roofs fill a cell, walls sit on cell edges,
// campfires and lanterns go anywhere. Levels are 3 units apart. Everything built is saved.
import * as THREE from '../three.js';
import { HALF, WATER, clamp } from '../core/config.js';
import { mulberry32 } from '../core/rng.js';
import { part, merge, xf, roughen } from '../core/geo.js';
import { heightAt, SITES } from '../world/heightfield.js';
import { emit } from '../core/events.js';

export const PIECES = [
  { id: 'floor',    name: 'Floor',    slot: 'cell', mats: true, cost: 4, icon: 'i-floor' },
  { id: 'wall',     name: 'Wall',     slot: 'edge', mats: true, cost: 4, icon: 'i-wall' },
  { id: 'door',     name: 'Doorway',  slot: 'edge', mats: true, cost: 3, icon: 'i-door' },
  { id: 'window',   name: 'Window',   slot: 'edge', mats: true, cost: 3, icon: 'i-window' },
  { id: 'roof',     name: 'Roof',     slot: 'cell', mats: true, cost: 4, icon: 'i-roof' },
  { id: 'stairs',   name: 'Stairs',   slot: 'cell', mats: true, cost: 5, icon: 'i-stairs' },
  { id: 'fence',    name: 'Fence',    slot: 'edge', cost: { wood: 2 }, icon: 'i-fence' },
  { id: 'campfire', name: 'Campfire', slot: 'free', cost: { wood: 3, stone: 4 }, icon: 'i-fire' },
  { id: 'lantern',  name: 'Lantern',  slot: 'free', cost: { wood: 2, crystal: 1 }, icon: 'i-lantern' },
];
export const MATS = ['wood', 'stone'];
const DEF = Object.fromEntries(PIECES.map((p) => [p.id, p]));
const G = 4, LEVEL = 3, ROOF_RISE = 2.4;
const WOOD = ['#a47a4a', '#96703f', '#b08755', '#8d683a'], WOOD_D = '#6e4f2c', STONE = ['#9a968d', '#86827a', '#a9a59b', '#77736b'];
const key = (cx, cz) => cx * 4096 + cz;
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _dir = new THREE.Vector3();

export const costOf = (def, mat) => (def.mats ? { [mat]: def.cost } : def.cost);

function geometries() {
  const rnd = mulberry32(8080), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const out = {};
  // Floors
  out['floor:wood'] = merge([0, 1, 2, 3].map((i) => part(box(0.98, 0.24, 3.98), WOOD[i], xf(-1.5 + i, -0.12, 0), 0.05, rnd))
    .concat([-1.4, 1.4].map((z) => part(box(3.98, 0.14, 0.22), WOOD_D, xf(0, -0.31, z), 0.04, rnd))));
  out['floor:stone'] = merge([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => part(box(1.96, 0.3, 1.96), STONE[i], xf(x, -0.15, z), 0.05, rnd)));
  // Walls, doorways, windows
  const wall = (mat, hole) => {
    const parts = [], rows = mat === 'wood' ? 5 : 3, rh = 3 / rows, th = mat === 'wood' ? 0.2 : 0.3;
    for (let i = 0; i < rows; i++) {
      const y0 = i * rh, y1 = y0 + rh, inHole = hole && y0 >= hole[0] - 0.01 && y1 <= hole[1] + 0.01;
      let segs;
      if (inHole) segs = [[-1.97, -0.8], [0.8, 1.97]];
      else if (mat === 'wood') segs = [[-1.97, 1.97]];
      else segs = i % 2 ? [[-1.97, -1], [-1, 1], [1, 1.97]] : [[-1.97, 0], [0, 1.97]];
      for (const [a, b] of segs) parts.push(part(box(b - a - 0.03, rh - 0.04, th), pick(mat === 'wood' ? WOOD : STONE), xf((a + b) / 2, (y0 + y1) / 2, 0), 0.05, rnd));
    }
    if (mat === 'wood') {
      for (const x of [-1.87, 1.87]) parts.push(part(box(0.26, 3, 0.28), WOOD_D, xf(x, 1.5, 0), 0.04, rnd));
      if (hole) {
        for (const x of [-0.8, 0.8]) parts.push(part(box(0.14, hole[1] - hole[0], 0.28), WOOD_D, xf(x, (hole[0] + hole[1]) / 2, 0), 0.04, rnd));
        parts.push(part(box(1.74, 0.14, 0.28), WOOD_D, xf(0, hole[1], 0), 0.04, rnd));
        if (hole[0] > 0) parts.push(part(box(1.9, 0.12, 0.36), WOOD_D, xf(0, hole[0], 0), 0.04, rnd));
      }
    }
    return merge(parts);
  };
  out['wall:wood'] = wall('wood'); out['wall:stone'] = wall('stone');
  out['door:wood'] = wall('wood', [0, 2.4]); out['door:stone'] = wall('stone', [0, 2]);
  out['window:wood'] = wall('wood', [1.2, 2.4]); out['window:stone'] = wall('stone', [1, 2]);
  // Roofs: a sloped slab, low edge at local z = -2, high edge at z = +2
  const th = Math.atan(ROOF_RISE / G), len = (G + 0.7) / Math.cos(th);
  const slope = xf(0, ROOF_RISE / 2 + 0.06, 0, 1, 1, 1, -th, 0, 0);
  const roof = (cols) => merge([0, 1, 2, 3].map((i) => part(box(1.06, 0.16, len), cols[i], new THREE.Matrix4().multiplyMatrices(slope, xf(-1.59 + i * 1.06, 0, 0)), 0.06, rnd)));
  out['roof:wood'] = roof(['#8a5a34', '#7c5030', '#94633a', '#74492b']);
  out['roof:stone'] = roof(['#6f7680', '#636a74', '#7a818b', '#5b616a']);
  // Stairs: rise 3 over the cell, low end at z = -2
  const stairs = (cols, dark) => {
    const parts = [];
    for (let i = 0; i < 6; i++) parts.push(part(box(3.6, 0.16, 0.74), cols[i % 4], xf(0, (i + 1) * 0.5 - 0.08, -2 + 0.36 + i * 0.667), 0.05, rnd));
    for (const x of [-1.86, 1.86]) parts.push(part(box(0.16, 0.34, 5.0), dark, xf(x, 1.36, 0, 1, 1, 1, -Math.atan(0.75), 0, 0), 0.04, rnd));
    return merge(parts);
  };
  out['stairs:wood'] = stairs(WOOD, WOOD_D); out['stairs:stone'] = stairs(STONE, '#6a665f');
  // Fence
  out['fence:wood'] = merge([-1.9, 0, 1.9].map((x) => part(box(0.16, 1.15, 0.16), WOOD_D, xf(x, 0.575, 0), 0.05, rnd))
    .concat([0.5, 0.95].map((y) => part(box(3.9, 0.1, 0.08), pick(WOOD), xf(0, y, 0), 0.05, rnd))));
  // Support posts under raised floors (unit height, top at the origin)
  out['post:wood'] = merge([part(box(0.26, 1, 0.26), WOOD_D, xf(0, -0.5, 0), 0.04, rnd)]);
  out['post:stone'] = merge([part(box(0.34, 1, 0.34), '#77736b', xf(0, -0.5, 0), 0.04, rnd)]);
  // Campfire and lantern (static parts)
  const fire = [part(new THREE.CylinderGeometry(0.5, 0.55, 0.05, 10), '#3a332c', xf(0, 0.03, 0), 0.05, rnd)];
  for (let i = 0; i < 7; i++) { const a = i * 0.898; fire.push(part(roughen(new THREE.IcosahedronGeometry(0.17, 0), 0.2, rnd), pick(STONE), xf(Math.cos(a) * 0.58, 0.1, Math.sin(a) * 0.58), 0.08, rnd)); }
  for (let i = 0; i < 3; i++) fire.push(part(new THREE.CylinderGeometry(0.06, 0.07, 0.85, 6), '#5a4028', xf(0, 0.2, 0, 1, 1, 1, 1.15, i * 2.09, 0), 0.06, rnd));
  out.campfire = merge(fire);
  out.lantern = merge([part(box(0.14, 1.55, 0.14), WOOD_D, xf(0, 0.775, 0), 0.04, rnd), part(box(0.44, 0.08, 0.44), WOOD_D, xf(0, 1.56, 0), 0.04, rnd), part(box(0.3, 0.06, 0.3), WOOD_D, xf(0, 2.16, 0), 0.04, rnd)]);
  out.flame = merge([part(new THREE.ConeGeometry(0.26, 0.8, 6), '#ff8a2a', xf(0, 0.55, 0), 0.05, rnd), part(new THREE.ConeGeometry(0.15, 0.5, 5), '#ffd76a', xf(0.03, 0.45, 0.02), 0.05, rnd)]);
  out.crystal = merge([part(new THREE.OctahedronGeometry(0.2, 0), '#b4f7ef', xf(0, 1.86, 0, 1, 1.5, 1), 0.08, rnd)]);
  return out;
}

// One InstancedMesh that grows as pieces are added.
class Batch {
  constructor(scene, geo, mat) {
    this.scene = scene; this.geo = geo; this.mat = mat; this.cap = 32; this.count = 0; this.owners = [];
    this.make();
  }
  make(old) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, this.cap);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = this.count;
    if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); this.scene.remove(old); old.dispose(); }
    this.scene.add(m); this.mesh = m;
  }
  add(matrix, owner) {
    if (this.count === this.cap) { this.cap *= 2; this.make(this.mesh); }
    const i = this.count++;
    this.mesh.setMatrixAt(i, matrix); this.owners[i] = owner;
    this.mesh.count = this.count; this.mesh.instanceMatrix.needsUpdate = true;
    return i;
  }
  remove(i) {
    const last = this.count - 1;
    if (i !== last) {
      this.mesh.getMatrixAt(last, _m); this.mesh.setMatrixAt(i, _m);
      const o = this.owners[last]; this.owners[i] = o;
      const ref = o.inst.find((r) => r.batch === this && r.i === last);
      if (ref) ref.i = i;
    }
    this.owners.pop(); this.count--;
    this.mesh.count = this.count; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class Build {
  constructor(scene, terrain, colliders, inventory, sound, ambient) {
    Object.assign(this, { scene, terrain, colliders, inventory, sound, ambient });
    this.geo = geometries();
    this.matSolid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.matFlame = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
    this.matCrystal = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: new THREE.Color('#35cdbf'), emissiveIntensity: 1.6 });
    this.batches = {};
    this.pieces = [];
    this.cells = new Map();      // cell -> pieces touching it
    this.slots = new Set();
    this.glows = [];             // campfires and lanterns
    this.lights = [new THREE.PointLight('#ffb060', 0, 18, 2), new THREE.PointLight('#ffb060', 0, 18, 2)];
    for (const l of this.lights) scene.add(l);

    this.active = false; this.removing = false;
    this.sel = 'floor'; this.mat = 'wood'; this.rot = 0; this.level = 0;
    this.aim = null;             // current candidate placement
    this.removeTarget = null;
    this.ghostOk = new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: 0.45, depthWrite: false, fog: false });
    this.ghostBad = new THREE.MeshBasicMaterial({ color: '#ff6a5a', transparent: true, opacity: 0.45, depthWrite: false, fog: false });
    this.ghost = new THREE.Mesh(this.geo['floor:wood'], this.ghostOk);
    this.ghost.visible = false; this.ghost.renderOrder = 6;
    scene.add(this.ghost);
    this.t = 0;
  }

  batch(k) { return this.batches[k] || (this.batches[k] = new Batch(this.scene, this.geo[k], this.matSolid)); }
  cell(cx, cz) { return this.cells.get(key(cx, cz)); }
  link(cx, cz, p) { const k = key(cx, cz); (this.cells.get(k) || this.cells.set(k, []).get(k)).push(p); }
  unlink(cx, cz, p) { const l = this.cells.get(key(cx, cz)); if (l) { const i = l.indexOf(p); if (i >= 0) l.splice(i, 1); } }
  touched(p) {
    if (p.def.slot === 'edge') return p.edge === 'H' ? [[p.cx, p.cz], [p.cx, p.cz - 1]] : [[p.cx, p.cz], [p.cx - 1, p.cz]];
    return [[p.cx, p.cz]];
  }

  // ---- world queries used by the player and camera ----

  // Highest built surface at (x, z) that is not above yMax, or null.
  surfaceAt(x, z, yMax) {
    const cx = Math.floor(x / G), cz = Math.floor(z / G), list = this.cells.get(key(cx, cz));
    if (!list) return null;
    let best = null;
    for (const p of list) {
      if (p.def.slot !== 'cell') continue;
      let s = p.y;
      if (p.id !== 'floor') {
        const a = p.rot * Math.PI / 2, lz = (x - (cx * G + 2)) * Math.sin(a) + (z - (cz * G + 2)) * Math.cos(a), t = clamp((lz + 2) / G, 0, 1);
        s = p.id === 'stairs' ? p.y + LEVEL * t : p.y + ROOF_RISE * t + 0.12;
      }
      if (s <= yMax && (best === null || s > best)) best = s;
    }
    return best;
  }

  // Push a round body out of walls and fences. Changes p.x and p.z.
  collide(p, y, r) {
    const cx = Math.floor(p.x / G), cz = Math.floor(p.z / G);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const list = this.cells.get(key(cx + dx, cz + dz));
      if (!list) continue;
      for (const w of list) {
        if (w.def.slot !== 'edge') continue;
        const h = w.id === 'fence' ? 1.15 : LEVEL;
        if (y + 1.7 < w.y + 0.05 || y + 0.45 > w.y + h) continue;
        const H = w.edge === 'H';
        if (w.id === 'door') { for (const o of [-1.4, 1.4]) pushOut(p, w.x + (H ? o : 0), w.z + (H ? 0 : o), H ? 0.6 : 0.18, H ? 0.18 : 0.6, r); }
        else pushOut(p, w.x, w.z, H ? 2 : 0.18, H ? 0.18 : 2, r);
      }
    }
  }

  // ---- placing ----

  setActive(on) {
    this.active = on; this.removing = false; this.level = 0;
    this.ghost.visible = false; this.aim = null; this.removeTarget = null;
    emit('build');
  }
  select(id) { this.sel = id; this.removing = false; emit('build'); }
  rotate() { this.rot = (this.rot + 1) % 4; emit('build'); }
  toggleMat() { this.mat = this.mat === 'wood' ? 'stone' : 'wood'; emit('build'); }
  changeLevel(d) { this.level = clamp(this.level + d, 0, 4); emit('build'); }
  toggleRemove() { this.removing = !this.removing; emit('build'); }

  groundSnap(cx, cz) {
    const x0 = cx * G, z0 = cz * G;
    const gMax = Math.max(heightAt(x0, z0), heightAt(x0 + G, z0), heightAt(x0, z0 + G), heightAt(x0 + G, z0 + G), heightAt(x0 + 2, z0 + 2), WATER);
    return Math.ceil((gMax + 0.15) * 2) / 2;
  }

  // The height that keeps a new piece lined up with floors already built nearby.
  baseY(cx, cz) {
    const y0 = this.groundSnap(cx, cz), gC = Math.max(heightAt(cx * G + 2, cz * G + 2), WATER);
    let best = null, bd = 1e9;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const list = this.cell(cx + dx, cz + dz);
      if (!list) continue;
      for (const p of list) {
        if (p.def.slot === 'free') continue;
        const cand = p.y - LEVEL * Math.round((p.y - y0) / LEVEL), d = Math.abs(cand - y0) + (dx || dz ? 0.01 : 0) + (p.id === 'floor' ? 0 : 0.02);
        if (d < bd) { bd = d; best = cand; }
      }
    }
    if (best === null) return y0;
    while (best < gC - 0.5) best += LEVEL;
    return best;
  }

  connected(cx, cz, y) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const list = this.cell(cx + dx, cz + dz);
      if (list) for (const p of list) if (p.def.slot !== 'free' && Math.abs(p.y - y) <= LEVEL + 0.05) return true;
    }
    return false;
  }

  // Work out where the selected piece would go for an aim point on the ground.
  candidate(ax, ay, az) {
    const def = DEF[this.sel], c = { id: def.id, def, mat: def.mats ? this.mat : 'wood', rot: this.rot, edge: null, ok: true, why: '' };
    c.cx = Math.floor(ax / G); c.cz = Math.floor(az / G);
    if (def.slot === 'free') {
      c.x = ax; c.z = az;
      const s = this.surfaceAt(ax, az, ay + 0.8), t = heightAt(ax, az);
      c.y = s !== null && s > t ? s : t;
      if (c.y < WATER + 0.05) { c.ok = false; c.why = 'Not in the water'; }
      for (const g of this.glows) if (Math.hypot(g.x - ax, g.z - az) < 1.2 && Math.abs(g.y - c.y) < 1) { c.ok = false; c.why = 'Too close to another one'; }
    } else {
      const base = this.baseY(c.cx, c.cz);
      c.y = base + this.level * LEVEL;
      if (def.slot === 'cell') { c.x = c.cx * G + 2; c.z = c.cz * G + 2; c.slotKey = `c:${c.cx},${c.cz},${Math.round(c.y * 2)}`; }
      else {
        const u = ax - c.cx * G, v = az - c.cz * G, m = Math.min(u, G - u, v, G - v);
        if (m === v) c.edge = 'H'; else if (m === G - v) { c.edge = 'H'; c.cz += 1; } else if (m === u) c.edge = 'V'; else { c.edge = 'V'; c.cx += 1; }
        c.rot = c.edge === 'H' ? 0 : 1;
        c.x = c.edge === 'H' ? c.cx * G + 2 : c.cx * G; c.z = c.edge === 'H' ? c.cz * G : c.cz * G + 2;
        if (this.level === 0 && !this.hasFloorNear(c)) {
          const a = c.edge === 'H' ? [c.x - 2, c.z, c.x + 2, c.z] : [c.x, c.z - 2, c.x, c.z + 2];
          c.y = Math.max(Math.floor(Math.min(heightAt(a[0], a[1]), heightAt(a[2], a[3])) * 2) / 2, WATER);
        }
        c.slotKey = `${c.edge}:${c.cx},${c.cz},${Math.round(c.y * 2)}`;
      }
      const eg = Math.max(heightAt(c.x, c.z), WATER);
      if (this.slots.has(c.slotKey)) { c.ok = false; c.why = 'Something is already built there'; }
      else if (c.y - eg > LEVEL + 0.6 && !this.connected(c.cx, c.cz, c.y)) { c.ok = false; c.why = 'Too high. Build up from a floor or wall first'; }
    }
    if (c.ok && (Math.abs(c.x) > HALF - 12 || Math.abs(c.z) > HALF - 12)) { c.ok = false; c.why = 'Too far out to sea'; }
    if (c.ok) for (const k of ['spawn', 'gate', 'tower', 'hollow', 'beacon']) if (Math.hypot(c.x - SITES[k].x, c.z - SITES[k].z) < 7) { c.ok = false; c.why = 'Too close to the ancient stones'; }
    c.cost = costOf(def, c.mat);
    if (c.ok) { const miss = this.inventory.missing(c.cost); if (miss.length) { c.ok = false; c.why = 'You need ' + miss.map(([k, n]) => `${n} more ${k}`).join(' and '); c.poor = true; } }
    return c;
  }
  hasFloorNear(c) {
    for (const [cx, cz] of c.edge === 'H' ? [[c.cx, c.cz], [c.cx, c.cz - 1]] : [[c.cx, c.cz], [c.cx - 1, c.cz]]) {
      const l = this.cell(cx, cz);
      if (l) for (const p of l) if (p.id === 'floor') return true;
    }
    return false;
  }

  // Every frame while building: follow the camera aim and move the ghost.
  update(dt, camera, player, night) {
    this.t += dt;
    this.animate(dt, player.pos, night);
    if (!this.active) return;
    // Aim: step along the view ray until it meets the ground or something built
    camera.getWorldDirection(_dir);
    const o = camera.position, start = Math.max(0, Math.hypot(o.x - player.pos.x, o.z - player.pos.z) - 1);
    let hx = null, hy = 0, hz = 0;
    for (let s = start; s < start + 20; s += 0.35) {
      const x = o.x + _dir.x * s, y = o.y + _dir.y * s, z = o.z + _dir.z * s;
      const t = Math.max(heightAt(x, z), WATER), b = this.surfaceAt(x, z, y + 0.3), g = b !== null && b > t ? b : t;
      if (y <= g) { hx = x; hy = g; hz = z; break; }
    }
    if (hx === null) { hx = player.pos.x + _dir.x * 7; hz = player.pos.z + _dir.z * 7; hy = Math.max(heightAt(hx, hz), WATER); }
    const dx = hx - player.pos.x, dz = hz - player.pos.z, d = Math.hypot(dx, dz);
    if (d > 13) { hx = player.pos.x + dx / d * 13; hz = player.pos.z + dz / d * 13; hy = Math.max(heightAt(hx, hz), WATER); }

    if (this.removing) {
      let best = null, bd = 3.6;
      const cx = Math.floor(hx / G), cz = Math.floor(hz / G);
      for (let ddx = -1; ddx <= 1; ddx++) for (let ddz = -1; ddz <= 1; ddz++) {
        const l = this.cell(cx + ddx, cz + ddz);
        if (l) for (const p of l) {
          const dd = Math.hypot(p.x - hx, (p.y + (p.def.slot === 'edge' ? 1.5 : 0)) - hy, p.z - hz);
          if (dd < bd) { bd = dd; best = p; }
        }
      }
      this.removeTarget = best; this.aim = null;
      this.ghost.visible = !!best;
      if (best) this.poseGhost(best, this.ghostBad);
      return;
    }
    const c = this.candidate(hx, hy, hz);
    const changed = !this.aim || this.aim.ok !== c.ok || this.aim.why !== c.why;
    this.aim = c;
    this.ghost.visible = true;
    this.poseGhost(c, c.ok ? this.ghostOk : this.ghostBad);
    if (changed) emit('build');
  }

  poseGhost(p, mat) {
    const g = this.geo[p.def.slot === 'free' ? p.id : `${p.id}:${p.mat}`];
    if (this.ghost.geometry !== g) this.ghost.geometry = g;
    this.ghost.material = mat;
    this.ghost.position.set(p.x, p.y + 0.02, p.z);
    this.ghost.rotation.y = p.def.slot === 'free' ? 0 : p.rot * Math.PI / 2;
    this.ghost.scale.setScalar(1.01);
  }

  // Place or remove. Returns a short message when it fails.
  confirm() {
    if (!this.active) return null;
    if (this.removing) {
      if (!this.removeTarget) return 'Aim at something you built';
      const p = this.removeTarget;
      this.inventory.refund(costOf(p.def, p.mat));
      this.removePiece(p);
      this.removeTarget = null; this.ghost.visible = false;
      this.sound.play('remove');
      emit('removed', p);
      return null;
    }
    const c = this.aim;
    if (!c) return null;
    if (!c.ok) { this.sound.play('error'); return c.why; }
    this.inventory.pay(c.cost);
    const p = this.addPiece(c);
    this.sound.play('place');
    this.ambient.burst(p.x, p.y + 0.3, p.z, p.mat === 'stone' ? '#aaa59c' : '#c9a36e', 12, 2.5);
    emit('placed', p);
    return null;
  }

  addPiece(c) {
    const p = { id: c.id, def: DEF[c.id], mat: c.mat, cx: c.cx, cz: c.cz, x: c.x, y: c.y, z: c.z, rot: c.rot, edge: c.edge, inst: [], slotKey: c.slotKey };
    if (p.def.slot === 'free') {
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y, p.z);
      const base = new THREE.Mesh(this.geo[p.id], this.matSolid);
      base.castShadow = true; grp.add(base);
      p.fx = new THREE.Mesh(p.id === 'campfire' ? this.geo.flame : this.geo.crystal, p.id === 'campfire' ? this.matFlame : this.matCrystal);
      grp.add(p.fx);
      this.scene.add(grp);
      p.group = grp;
      p.col = this.colliders.add({ x: p.x, z: p.z, r: p.id === 'campfire' ? 0.7 : 0.22 });
      this.glows.push(p);
    } else {
      _e.set(0, p.rot * Math.PI / 2, 0);
      _m.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e), _s.set(1, 1, 1));
      const b = this.batch(`${p.id}:${p.mat}`);
      p.inst.push({ batch: b, i: b.add(_m, p) });
      this.slots.add(p.slotKey);
      if (p.id === 'floor') {
        this.terrain.clearGrass(p.x, p.z);
        // Legs down to the ground when the floor is raised and nothing is built below it
        const below = (this.cell(p.cx, p.cz) || []).some((o) => o.def.slot === 'cell' && o.y < p.y - 0.1 && o.y > p.y - LEVEL - 0.1);
        if (!below) for (const [ox, oz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) {
          const top = p.y - 0.28, len = top - heightAt(p.x + ox, p.z + oz) + 0.4;
          if (len < 0.75) continue;
          _m.compose(_p.set(p.x + ox, top, p.z + oz), _q.identity(), _s.set(1, len, 1));
          const pb = this.batch(`post:${p.mat}`);
          p.inst.push({ batch: pb, i: pb.add(_m, p) });
        }
      }
    }
    for (const [cx, cz] of this.touched(p)) this.link(cx, cz, p);
    this.pieces.push(p);
    return p;
  }

  removePiece(p) {
    for (const r of p.inst) r.batch.remove(r.i);
    if (p.group) { this.scene.remove(p.group); this.colliders.remove(p.col); this.glows.splice(this.glows.indexOf(p), 1); }
    if (p.slotKey) this.slots.delete(p.slotKey);
    for (const [cx, cz] of this.touched(p)) this.unlink(cx, cz, p);
    this.pieces.splice(this.pieces.indexOf(p), 1);
  }

  // Flames flicker; the two glows nearest the player cast real light.
  animate(dt, pos, night) {
    for (const g of this.glows) {
      if (g.id === 'campfire') { const f = 0.85 + Math.sin(this.t * 11 + g.x) * 0.12 + Math.sin(this.t * 23 + g.z) * 0.08; g.fx.scale.set(f, 0.8 + f * 0.35, f); g.fx.rotation.y = this.t * 2; }
      else g.fx.rotation.y = this.t * 0.8;
      g.d = Math.hypot(g.x - pos.x, g.z - pos.z);
    }
    this._lt = (this._lt || 0) - dt;
    if (this._lt <= 0) { this._lt = 0.4; this.near = this.glows.slice().sort((a, b) => a.d - b.d).slice(0, 2); }
    this.lights.forEach((l, i) => {
      const g = this.near && this.near[i];
      if (!g || g.d > 45 || !this.glows.includes(g)) { l.intensity = 0; return; }
      const fire = g.id === 'campfire';
      l.color.set(fire ? '#ffa24d' : '#7fe8dc');
      l.position.set(g.x, g.y + (fire ? 0.9 : 1.9), g.z);
      l.intensity = (fire ? 26 + Math.sin(this.t * 13 + g.x) * 5 : 16) * (0.35 + 0.65 * night);
    });
  }

  count(id) { let n = 0; for (const p of this.pieces) if (p.id === id) n++; return n; }

  // Save format: [pieceIndex, matIndex, cx, cz, y, rot, edge(0/1/2), x, z]
  serialize() {
    return this.pieces.map((p) => [PIECES.indexOf(p.def), MATS.indexOf(p.mat), p.cx, p.cz, p.y, p.rot, p.edge === 'H' ? 1 : p.edge === 'V' ? 2 : 0, +p.x.toFixed(2), +p.z.toFixed(2)]);
  }
  load(list) {
    this.clear();
    for (const a of list || []) {
      const def = PIECES[a[0]];
      if (!def) continue;
      const c = { id: def.id, mat: MATS[a[1]] || 'wood', cx: a[2], cz: a[3], y: a[4], rot: a[5], edge: a[6] === 1 ? 'H' : a[6] === 2 ? 'V' : null, x: a[7], z: a[8] };
      if (def.slot === 'cell') c.slotKey = `c:${c.cx},${c.cz},${Math.round(c.y * 2)}`;
      else if (def.slot === 'edge') c.slotKey = `${c.edge}:${c.cx},${c.cz},${Math.round(c.y * 2)}`;
      this.addPiece(c);
    }
  }
  clear() { while (this.pieces.length) this.removePiece(this.pieces[this.pieces.length - 1]); }
}

function pushOut(p, bx, bz, hx, hz, r) {
  const qx = clamp(p.x, bx - hx, bx + hx), qz = clamp(p.z, bz - hz, bz + hz), dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = qx + dx / d * r; p.z = qz + dz / d * r; return; }
  if (hx - Math.abs(p.x - bx) < hz - Math.abs(p.z - bz)) p.x = bx + (p.x >= bx ? 1 : -1) * (hx + r);
  else p.z = bz + (p.z >= bz ? 1 : -1) * (hz + r);
}
