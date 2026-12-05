// Trees, rocks, bushes and crystals. Everything you can gather is a "node" with a stable id,
// so the save file only has to remember which ids are used up.
import * as THREE from '../three.js';
import { HALF, SEED, clamp } from '../core/config.js';
import { fbm, mulberry32 } from '../core/rng.js';
import { part, merge, xf, roughen } from '../core/geo.js';
import { heightAt, slopeAt, SITES } from './heightfield.js';

export const KINDS = {
  pine:    { hp: 3, item: 'wood',    n: [3, 4],   r: 0.45, verb: 'Chop',  what: 'pine tree',      tool: 'i-axe',  regrow: 240 },
  oak:     { hp: 3, item: 'wood',    n: [3, 5],   r: 0.5,  verb: 'Chop',  what: 'oak tree',       tool: 'i-axe',  regrow: 240 },
  elder:   { hp: 8, item: 'wood',    n: [14, 18], r: 1.5,  verb: 'Chop',  what: 'elder tree',     tool: 'i-axe',  regrow: 900 },
  rock:    { hp: 3, item: 'stone',   n: [2, 4],   r: 0.9,  verb: 'Break', what: 'rock',           tool: 'i-pick', regrow: 300 },
  crystal: { hp: 4, item: 'crystal', n: [1, 2],   r: 0.6,  verb: 'Mine',  what: 'crystal',        tool: 'i-pick', regrow: 600 },
  berry:   { hp: 1, item: 'berries', n: [2, 3],   r: 0,    verb: 'Pick',  what: 'berries',        tool: 'i-hand', regrow: 180 },
};

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _c = new THREE.Color();

// Many copies of one mesh, split into map sectors so off-screen forest is skipped.
export class InstancedSet {
  constructor(scene, geo, mat, items, opt = {}) {
    this.items = items;
    this.ref = new Array(items.length);
    const S = 160, groups = new Map();
    items.forEach((it, i) => {
      const k = Math.floor((it.x + HALF) / S) + ',' + Math.floor((it.z + HALF) / S);
      (groups.get(k) || groups.set(k, []).get(k)).push(i);
    });
    for (const idxs of groups.values()) {
      const m = new THREE.InstancedMesh(geo, mat, idxs.length);
      m.castShadow = !!opt.cast; m.receiveShadow = !!opt.receive;
      idxs.forEach((i, k) => {
        this.ref[i] = { m, k };
        this.set(i);
        if (items[i].tint) m.setColorAt(k, _c.setScalar(1).multiplyScalar(items[i].tint));
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      m.matrixAutoUpdate = false;
      scene.add(m);
    }
  }
  // tilt: lean over (falling tree). scale: 0 hides it.
  set(i, tilt = 0, scale = 1) {
    const it = this.items[i], r = this.ref[i];
    _e.set(tilt, it.ry, 0, 'YXZ');
    _m.compose(_p.set(it.x, it.y, it.z), _q.setFromEuler(_e), _s.setScalar(Math.max(0.0001, it.s * scale)));
    r.m.setMatrixAt(r.k, _m);
    r.m.instanceMatrix.needsUpdate = true;
  }
}

function swaying(mat, uTime, strength, minY) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float swayPh = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.27;
        float swayK = max(0.0, position.y - ${minY.toFixed(2)}) * ${strength.toFixed(3)};
        transformed.x += sin(uTime * 1.3 + swayPh + position.y * 0.5) * swayK;
        transformed.z += cos(uTime * 1.1 + swayPh * 1.3) * swayK * 0.7;
      #endif`);
  };
  mat.customProgramCacheKey = () => 'sway' + strength + '_' + minY;
  return mat;
}

function geometries(rnd) {
  const blob = (detail) => roughen(new THREE.IcosahedronGeometry(1, detail), 0.17, rnd);
  const pine = merge([
    part(new THREE.CylinderGeometry(0.14, 0.26, 2.0, 6), '#6b4a2f', xf(0, 1.0, 0), 0.08, rnd),
    part(new THREE.ConeGeometry(1.55, 2.3, 7), '#2c6537', xf(0, 2.5, 0), 0.10, rnd),
    part(new THREE.ConeGeometry(1.2, 2.0, 7), '#33703d', xf(0, 3.75, 0, 1, 1, 1, 0, 0.4, 0), 0.10, rnd),
    part(new THREE.ConeGeometry(0.85, 1.7, 7), '#3b7b44', xf(0, 4.9, 0, 1, 1, 1, 0, 0.9, 0), 0.10, rnd),
    part(new THREE.ConeGeometry(0.5, 1.2, 6), '#45874b', xf(0, 5.85, 0), 0.10, rnd),
  ]);
  const oak = merge([
    part(new THREE.CylinderGeometry(0.2, 0.34, 2.4, 6), '#70502f', xf(0, 1.2, 0), 0.08, rnd),
    part(blob(1), '#4f8f3a', xf(0, 3.5, 0, 1.75, 1.3, 1.75), 0.10, rnd),
    part(blob(0), '#467f33', xf(1.05, 3.0, 0.3, 1.15), 0.10, rnd),
    part(blob(0), '#5a9a40', xf(-0.95, 3.1, -0.5, 1.25), 0.10, rnd),
    part(blob(0), '#66a646', xf(0.1, 4.45, -0.1, 1.1, 0.9, 1.1), 0.10, rnd),
  ]);
  const elderParts = [part(new THREE.CylinderGeometry(0.8, 1.5, 10, 8), '#5c4330', xf(0, 5, 0), 0.08, rnd)];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + 0.3;
    elderParts.push(part(new THREE.ConeGeometry(0.55, 2.6, 5), '#553d2b', xf(Math.cos(a) * 1.5, 0.7, Math.sin(a) * 1.5, 1, 1, 1, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9), 0.08, rnd));
    elderParts.push(part(blob(1), ['#3f7f35', '#4a8c3a', '#58993f', '#3a7631', '#6aa644'][i], xf(Math.cos(a) * 3.2, 10.5 + (i % 2) * 1.6, Math.sin(a) * 3.2, 3.4, 2.5, 3.4), 0.10, rnd));
  }
  elderParts.push(part(blob(1), '#7fae4a', xf(0, 13.6, 0, 3.8, 2.8, 3.8), 0.10, rnd));
  const elder = merge(elderParts);
  const rock = merge([part(roughen(new THREE.IcosahedronGeometry(1, 1), 0.2, rnd), '#8d877d', xf(0, 0.45, 0, 1.15, 0.78, 1.0), 0.13, rnd)]);
  const bush = merge([
    part(blob(0), '#4c8a3c', xf(0, 0.5, 0, 0.75, 0.6, 0.75), 0.10, rnd),
    part(blob(0), '#427a35', xf(0.5, 0.4, 0.2, 0.55), 0.10, rnd),
    part(blob(0), '#579a42', xf(-0.45, 0.42, -0.25, 0.6), 0.10, rnd),
  ]);
  const berryParts = [];
  for (let i = 0; i < 10; i++) {
    const a = rnd() * 6.283, y = 0.45 + rnd() * 0.5, r = 0.55 + rnd() * 0.25;
    berryParts.push(part(new THREE.OctahedronGeometry(0.1, 0), i % 3 ? '#d23b57' : '#9a35a8', xf(Math.cos(a) * r, y, Math.sin(a) * r), 0.1, rnd));
  }
  const berries = merge(berryParts);
  const cParts = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + rnd(), lean = i === 0 ? 0 : 0.35 + rnd() * 0.35, hgt = i === 0 ? 1.9 : 1.0 + rnd() * 0.6;
    const g = new THREE.ConeGeometry(0.2 + rnd() * 0.08, hgt, 5).translate(0, hgt / 2, 0);
    cParts.push(part(g, ['#8ff0e4', '#63d8cc', '#b4f7ef', '#55c8c0', '#7fe8dc'][i], xf(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, 1, 1, 1, Math.sin(a) * lean, 0, -Math.cos(a) * lean), 0.12, rnd));
  }
  const crystal = merge(cParts);
  return { pine, oak, elder, rock, bush, berries, crystal };
}

export class Flora {
  constructor(scene, colliders, uTime) {
    const rnd = mulberry32(SEED + 101);
    const G = geometries(mulberry32(4242));
    const lamb = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
    const mats = {
      pine: swaying(lamb(), uTime, 0.016, 1.6), oak: swaying(lamb(), uTime, 0.02, 2.0), elder: swaying(lamb(), uTime, 0.012, 7),
      rock: lamb(), bush: swaying(lamb(), uTime, 0.03, 0.2), berries: lamb(),
      crystal: lamb({ emissive: new THREE.Color('#2fbfb2'), emissiveIntensity: 0.85 }),
    };
    this.crystalMat = mats.crystal;

    const lists = { pine: [], oak: [], elder: [], rock: [], boulder: [], bush: [], berry: [], crystal: [] };
    this.nodes = [];
    this.falling = [];
    const tooClose = (x, z) => {
      for (const [k, r] of [['spawn', 17], ['gate', 12], ['tower', 9], ['hollow', 5], ['beacon', 7]]) if (Math.hypot(x - SITES[k].x, z - SITES[k].z) < r) return true;
      return Math.hypot(x - SITES.falls.x - 4, z - SITES.falls.z) < 14;
    };
    const node = (kind, x, z, s, ry) => {
      const y = heightAt(x, z) - (kind === 'rock' || kind === 'crystal' ? 0.08 : 0.05);
      const K = KINDS[kind], n = { id: this.nodes.length, kind, x, y, z, s, hp: K.hp, alive: true, respawn: 0, idx: lists[kind].length, r: K.r * s };
      lists[kind].push({ x, y, z, s, ry, tint: 0.86 + rnd() * 0.28 });
      this.nodes.push(n);
      if (K.r) n.col = colliders.add({ x, z, r: K.r * s, node: n });
      return n;
    };

    // Scatter over the land on a jittered grid
    const STEP = 6;
    for (let gz = -HALF + 8; gz < HALF - 8; gz += STEP) for (let gx = -HALF + 8; gx < HALF - 8; gx += STEP) {
      const x = gx + rnd() * STEP, z = gz + rnd() * STEP, r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd(), ry = rnd() * 6.283;
      const h = heightAt(x, z);
      if (h < 1.1 || tooClose(x, z)) continue;
      const sl = slopeAt(x, z), fd = fbm(x / 70, z / 70, 3, SEED + 40);
      if (h > 31 && r3 < 0.014 && sl < 0.9) { node('crystal', x, z, 0.8 + r4 * 0.5, ry); continue; }
      if (sl < 0.62 && h < 46 && fd > 0.44 && r1 < (fd - 0.36) * 2.4 * (h > 30 ? 0.4 : 1)) {
        if (r2 < 0.014 && h < 18 && sl < 0.25) node('elder', x, z, 0.9 + r4 * 0.45, ry);
        else if (h > 21 || fbm(x / 45 + 30, z / 45, 2, SEED + 60) > 0.56) node('pine', x, z, 0.9 + r4 * 0.8, ry);
        else node('oak', x, z, 0.85 + r4 * 0.6, ry);
        continue;
      }
      const rocky = sl > 0.4 || h > 28;
      if (r2 < (rocky ? 0.10 : 0.035)) { node('rock', x, z, 0.7 + r4 * 0.6, ry); continue; }
      if (r2 < (rocky ? 0.16 : 0.05)) {
        const s = 1.6 + r4 * r4 * 3.2, y = h - 0.3 * s;
        lists.boulder.push({ x, y, z, s, ry, tint: 0.8 + rnd() * 0.3 });
        colliders.add({ x, z, r: s * 0.95 });
        continue;
      }
      if (r3 < 0.03 && h < 22 && sl < 0.4) {
        const s = 0.9 + r4 * 0.5, y = h - 0.05;
        lists.bush.push({ x, y, z, s, ry, tint: 0.88 + rnd() * 0.24 });
        const n = { id: this.nodes.length, kind: 'berry', x, y, z, s, hp: 1, alive: true, respawn: 0, idx: lists.berry.length, r: 0 };
        lists.berry.push({ x, y, z, s, ry });
        this.nodes.push(n);
      }
    }
    // Hand-placed crystals at special places
    const ring = (site, count, rad, s0) => {
      for (let i = 0; i < count; i++) {
        const a = i / count * 6.283 + rnd() * 0.5, r = rad * (0.75 + rnd() * 0.5);
        node('crystal', SITES[site].x + Math.cos(a) * r, SITES[site].z + Math.sin(a) * r, s0 + rnd() * 0.5, rnd() * 6.283);
      }
    };
    ring('hollow', 9, 9, 0.9); ring('beacon', 6, 9, 1.0); ring('tower', 2, 9, 0.8);
    node('crystal', SITES.falls.x + 5, SITES.falls.z - 9, 1, 1); node('crystal', SITES.falls.x + 6, SITES.falls.z + 9.5, 0.9, 2);
    // A few rocks and trees near the start so the first tasks are easy
    for (let i = 0; i < 5; i++) { const a = 0.6 + i * 1.25; node('rock', SITES.spawn.x + Math.cos(a) * (18 + i * 1.5), SITES.spawn.z + Math.sin(a) * (18 + i * 1.5), 0.8, a); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 2.2; node(i % 2 ? 'oak' : 'pine', SITES.spawn.x + Math.cos(a) * (22 + i), SITES.spawn.z + Math.sin(a) * (22 + i), 1 + rnd() * 0.3, a); }

    this.sets = {
      pine: new InstancedSet(scene, G.pine, mats.pine, lists.pine, { cast: true }),
      oak: new InstancedSet(scene, G.oak, mats.oak, lists.oak, { cast: true }),
      elder: new InstancedSet(scene, G.elder, mats.elder, lists.elder, { cast: true }),
      rock: new InstancedSet(scene, G.rock, mats.rock, lists.rock, { cast: true, receive: true }),
      boulder: new InstancedSet(scene, G.rock, mats.rock, lists.boulder, { cast: true, receive: true }),
      bush: new InstancedSet(scene, G.bush, mats.bush, lists.bush, { cast: true }),
      berry: new InstancedSet(scene, G.berries, mats.berries, lists.berry),
      crystal: new InstancedSet(scene, G.crystal, mats.crystal, lists.crystal, { cast: true }),
    };
    this.counts = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.length]));
  }

  // Start the "used up" animation. Trees fall, everything else shrinks.
  fell(n) {
    n.alive = false;
    n.respawn = KINDS[n.kind].regrow;
    this.falling.push({ n, t: 0 });
  }
  hide(n) { n.alive = false; this.sets[n.kind].set(n.idx, 0, 0); }
  show(n) { n.alive = true; n.hp = KINDS[n.kind].hp; n.respawn = 0; this.sets[n.kind].set(n.idx, 0, 1); }
  // A quick wobble when hit
  nudge(n, k) { if (n.alive) this.sets[n.kind].set(n.idx, k, 1); }

  update(dt, px, pz) {
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i], tree = f.n.kind === 'pine' || f.n.kind === 'oak' || f.n.kind === 'elder';
      f.t += dt / (tree ? 0.9 : 0.25);
      const t = clamp(f.t, 0, 1);
      this.sets[f.n.kind].set(f.n.idx, tree ? t * t * 1.45 : 0, tree ? 1 - Math.max(0, t - 0.75) * 4 : 1 - t);
      if (f.t >= 1) { this.sets[f.n.kind].set(f.n.idx, 0, 0); this.falling.splice(i, 1); }
    }
    // Regrow, but never right next to the player
    this._tick = (this._tick || 0) + dt;
    if (this._tick > 1) {
      for (const n of this.nodes) {
        if (n.alive) continue;
        n.respawn -= this._tick;
        if (n.respawn <= 0 && Math.hypot(n.x - px, n.z - pz) > 26) this.show(n);
      }
      this._tick = 0;
    }
  }

  // Save format: [[id, secondsLeft], ...]
  serialize() { return this.nodes.filter((n) => !n.alive).map((n) => [n.id, Math.round(n.respawn)]); }
  load(list) {
    for (const [id, left] of list || []) { const n = this.nodes[id]; if (n) { this.hide(n); n.respawn = left; } }
  }
  reset() { for (const n of this.nodes) if (!n.alive) this.show(n); this.falling.length = 0; }
}
