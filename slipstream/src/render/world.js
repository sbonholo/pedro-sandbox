// The drivable world for one track: road surface, lane paint, kerbs, barriers, the light pool
// (a few real lights that hop to the lamps nearest the car), wet-road reflection streaks, the
// environment map used for reflections on the car, and the track's own scenery (env-*.js).

import * as THREE from '../three.js';
import { roadTextures, laneTexture, streakTexture } from './textures.js';
import { buildTokyo } from './env-tokyo.js';
import { buildTouge } from './env-touge.js';
import { buildUnderground } from './env-underground.js';
import { clamp } from '../core/util.js';

export const WALL = 0.55; // barrier face sits this far outside the road edge (matches physics)

/**
 * A ribbon that follows the track. profile: list of [out, up] points (out = metres outside the
 * road edge on that side, up = metres above the road). side: +1 left, -1 right, 0 = centre
 * (then out is a plain lateral offset, + left). from/to: lap distances. Returns geometry with
 * u = along the profile (0..1), v = metres along the track / vScale.
 */
export function ribbon(track, profile, { side = 1, from = 0, to = track.length, every = track.step, vScale = 4, closed = false, edge = true } = {}) {
  const pos = [], uv = [], idx = [];
  const plen = [0];
  for (let k = 1; k < profile.length; k++) plen.push(plen[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]));
  const P = plen[plen.length - 1] || 1;
  const p = {};
  const rows = Math.max(1, Math.round((to - from) / every));
  for (let r = 0; r <= rows; r++) {
    const s = from + (to - from) * (r / rows);
    track.at(s, 0, p);
    const lx = p.fz, lz = -p.fx;
    for (let k = 0; k < profile.length; k++) {
      const [o, up] = profile[k];
      const lat = side === 0 ? o : side * ((edge ? p.hw : 0) + o);
      pos.push(p.x + lx * lat, p.y + up, p.z + lz * lat);
      uv.push(plen[k] / P, s / vScale);
    }
    if (r < rows) {
      const a = r * profile.length, b = (r + 1) * profile.length;
      for (let k = 0; k < profile.length - 1; k++) {
        // winding chosen so faces point outward/up for side = +1; flipped for -1
        if (side >= 0) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1);
        else idx.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Place items every `gap` metres. cb(s, p) where p = track.at(s). */
export function along(track, gap, cb, start = 0) {
  const p = {};
  for (let s = start; s < track.length - 1; s += gap) cb(s, track.at(s, 0, p));
}

export class World {
  constructor(track, renderer, quality) {
    this.track = track;
    this.def = track.def;
    this.quality = quality;
    this.group = new THREE.Group();
    this.lamps = [];   // { x, y, z, color(THREE.Color), power }
    this.streaks = []; // reflection sources: { x, y, z, color, size }
    this.updaters = [];
    this.disposables = [];

    this.buildRoad();
    const builder = { tokyo: buildTokyo, touge: buildTouge, underground: buildUnderground }[this.def.id];
    this.theme = builder(this, track, quality);
    this.buildLightPool();
    this.buildStreaks();
    this.buildEnvMap(renderer);
  }

  add(obj) { this.group.add(obj); return obj; }

  mesh(geo, mat, { shadow = false, receive = false } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = receive;
    m.matrixAutoUpdate = false; m.updateMatrix();
    this.group.add(m);
    return m;
  }

  buildRoad() {
    const t = this.track;
    const kind = this.def.id === 'underground' ? 'concrete' : this.def.id;
    const size = this.quality >= 2 ? 512 : 256;
    const tx = roadTextures(kind, size);
    const wet = this.def.wet;
    const mat = new THREE.MeshStandardMaterial({
      map: tx.map, roughnessMap: tx.roughnessMap, normalMap: tx.normalMap,
      roughness: 1 - wet * 0.25, metalness: 0.05 + wet * 0.12,
      normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 0.6 + wet * 1.4,
      color: new THREE.Color().setScalar(0.85),
    });
    for (const k of ['map', 'roughnessMap', 'normalMap']) mat[k].repeat.set(1, 1);
    this.roadMat = mat;
    // Road: u across in metres / 8, v along / 8 (texture is 8 m square)
    const cols = 6;
    const pos = [], uv = [], idx = [];
    const p = {};
    const rows = t.N;
    for (let r = 0; r <= rows; r++) {
      const s = (r % t.N) * t.step + (r === t.N ? t.length - (t.N - 1) * t.step - t.step : 0);
      t.at(r === t.N ? t.length : r * t.step, 0, p);
      const lx = p.fz, lz = -p.fx;
      const W = p.hw + WALL + 0.2;
      for (let c = 0; c <= cols; c++) {
        const d = -W + (2 * W * c) / cols;
        // slight crown so water would run off, and the edges dip a little
        const crown = 0.05 * (1 - Math.pow(Math.abs(d) / W, 2));
        pos.push(p.x + lx * d, p.y + crown, p.z + lz * d);
        uv.push(d / 8, (r * t.step) / 8);
      }
      void s;
      if (r < rows) {
        const a = r * (cols + 1), b = (r + 1) * (cols + 1);
        for (let c = 0; c < cols; c++) idx.push(a + c, a + c + 1, b + c, a + c + 1, b + c + 1, b + c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.road = this.mesh(g, mat, { receive: true });

    // Lane paint: solid edge lines, dashed centre line(s), on a separate decal layer.
    const paintMat = new THREE.MeshStandardMaterial({
      color: this.def.id === 'touge' ? 0xe8e4d8 : 0xdedede, roughness: 0.55, metalness: 0,
      emissive: 0xffffff, emissiveIntensity: this.def.id === 'touge' ? 0.05 : 0.02,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const dashTex = laneTexture();
    const dashMat = paintMat.clone();
    dashMat.map = dashTex; dashMat.alphaMap = dashTex; dashMat.transparent = true;
    const yellow = paintMat.clone(); yellow.color.setHex(0xe0a420);
    this.disposables.push(paintMat, dashMat, yellow);
    const y = 0.055;
    for (const side of [1, -1]) {
      this.mesh(ribbon(t, [[-0.55, y], [-0.38, y]], { side }), this.def.id === 'touge' ? yellow : paintMat);
    }
    const lanes = this.def.id === 'tokyo' ? [-2.7, 2.7] : this.def.id === 'touge' ? [0] : [];
    for (const d of lanes) {
      const g2 = ribbon(t, [[d - 0.08, y + 0.005], [d + 0.08, y + 0.005]], { side: 0, vScale: 9 });
      this.mesh(g2, dashMat);
    }
  }

  /** A few real point lights hop to whichever lamps are nearest the camera's view ahead. */
  buildLightPool() {
    const n = this.quality >= 3 ? 6 : this.quality >= 2 ? 4 : this.quality >= 1 ? 3 : 2;
    this.pool = [];
    for (let i = 0; i < n; i++) {
      const L = new THREE.PointLight(0xffffff, 0, 34, 1.6);
      L.position.set(0, -999, 0);
      this.group.add(L);
      this.pool.push(L);
    }
  }

  /** Wet-road reflections: glowing streaks on the road under lights, stretched toward the eye. */
  buildStreaks() {
    const wet = this.def.wet;
    const max = this.quality >= 2 ? 48 : 24;
    const g = new THREE.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2); // lies on the ground, extends toward -z
    const mat = new THREE.MeshBasicMaterial({
      map: streakTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      opacity: 0.32 * wet + 0.08, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false,
    });
    const m = new THREE.InstancedMesh(g, mat, max);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.renderOrder = 2;
    this.group.add(m);
    this.streakMesh = m;
    this.streakMax = max;
  }

  /** Reflections for car paint and wet road: render a tiny version of the theme's lights. */
  buildEnvMap(renderer) {
    const pm = new THREE.PMREMGenerator(renderer);
    const scene = this.theme.envScene();
    this.envTex = pm.fromScene(scene, 0.02).texture;
    pm.dispose();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }

  /** Per frame: move the light pool, update reflection streaks, theme animations. */
  update(dt, time, camera, carPos) {
    const lamps = this.lamps;
    if (lamps.length) {
      // score lamps by distance from a point a little ahead of the camera
      const fx = carPos.x + (carPos.x - camera.position.x) * 0.6, fz = carPos.z + (carPos.z - camera.position.z) * 0.6;
      const best = this._best || (this._best = []);
      best.length = 0;
      for (let i = 0; i < lamps.length; i++) {
        const L = lamps[i];
        const d = (L.x - fx) * (L.x - fx) + (L.z - fz) * (L.z - fz);
        if (d > 90 * 90) continue;
        best.push(d, i);
      }
      // partial selection of the nearest pool.length
      const pick = [];
      for (let k = 0; k < this.pool.length; k++) {
        let bi = -1, bd = Infinity;
        for (let j = 0; j < best.length; j += 2) if (best[j] < bd && !pick.includes(best[j + 1])) { bd = best[j]; bi = best[j + 1]; }
        if (bi < 0) break;
        pick.push(bi);
      }
      for (let k = 0; k < this.pool.length; k++) {
        const P = this.pool[k];
        if (k < pick.length) {
          const L = lamps[pick[k]];
          P.position.set(L.x, L.y, L.z); P.color.copy(L.color);
          P.distance = L.range || 34;
          P.intensity += ((L.power || 60) - P.intensity) * Math.min(1, dt * 10);
        } else P.intensity = 0;
      }
    }
    // reflection streaks for the nearest sources
    const S = this.streaks, m = this.streakMesh;
    if (S.length && m) {
      const cx = camera.position.x, cz = camera.position.z;
      const near = this._near || (this._near = []);
      near.length = 0;
      for (let i = 0; i < S.length; i++) {
        const s = S[i];
        const d = (s.x - cx) * (s.x - cx) + (s.z - cz) * (s.z - cz);
        if (d < 140 * 140) near.push(d, i);
      }
      const mtx = this._m || (this._m = new THREE.Matrix4());
      const q = this._q || (this._q = new THREE.Quaternion());
      const sc = this._s || (this._s = new THREE.Vector3());
      const ps = this._p || (this._p = new THREE.Vector3());
      const up = this._up || (this._up = new THREE.Vector3(0, 1, 0));
      let count = 0;
      // crude nearest-first: sort pairs (small arrays)
      const order = [];
      for (let j = 0; j < near.length; j += 2) order.push(j);
      order.sort((a, b) => near[a] - near[b]);
      for (const j of order) {
        if (count >= this.streakMax) break;
        const s = S[near[j + 1]];
        // direction from the light's foot toward the camera, on the ground
        let dx = cx - s.x, dz = cz - s.z;
        const dl = Math.hypot(dx, dz) || 1;
        dx /= dl; dz /= dl;
        const ang = Math.atan2(-dx, -dz);
        q.setFromAxisAngle(up, ang);
        const len = clamp(dl * 0.35, 3, 22) * (s.size || 1);
        sc.set((s.width || 1.2) * (s.size || 1), 1, len);
        ps.set(s.x, s.groundY + 0.07, s.z);
        mtx.compose(ps, q, sc);
        m.setMatrixAt(count, mtx);
        m.setColorAt(count, s.color);
        count++;
      }
      m.count = count;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    for (const u of this.updaters) u(dt, time, camera, carPos);
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    });
    for (const d of this.disposables) d.dispose && d.dispose();
    if (this.envTex) this.envTex.dispose();
  }
}
