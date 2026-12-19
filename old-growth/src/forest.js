// Assemble the world: terrain, trees (3 LODs), rocks, logs, ground cover scatter
import * as THREE from 'three';
import { rng, simplex, smooth } from './noise.js';
import { height, normalAt, riverInfo, riverX, riverW } from './world.js';
import { makeTree, makeLog, makeStick } from './trees.js';
import { grassTuft, fernPlant, flowerGeo, mushroom, rockGeo, litterLeafGeo } from './veg.js';
import { patch, depthMat, groundMaterial, rockMaterial, barkMaterial } from './mat.js';

export const pathX = (z) => riverX(z) - riverW(z) - 3.2;
const hash = (x, z, s) => ((Math.imul(x | 0, 73856093) ^ Math.imul(z | 0, 19349663) ^ Math.imul(s, 83492791)) >>> 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler();

function compose(x, y, z, yaw, s, sy = s, normal = null, tiltAmt = 1) {
  _q.setFromAxisAngle(_up, yaw);
  if (normal) { _q2.setFromUnitVectors(_up, _p.copy(_up).lerp(normal, tiltAmt).normalize()); _q.premultiply(_q2); }
  return _m.compose(_s.set(x, y, z), _q, new THREE.Vector3(s, sy, s)).clone();
}

const yieldUI = () => new Promise((r) => setTimeout(r, 0));

export async function buildWorld({ scene, T, atlases, density, progress }) {
  const world = { lodMeshes: [], placements: [], scatterSets: [], logs: [] };

  // ---------------- Terrain ----------------
  progress('Sculpting terrain');
  await yieldUI();
  const N = density < 0.6 ? 460 : 720;
  const cx = pathX(-10), cz = -20, SX = 330, SZ = 430;
  const warp = (u) => 0.14 * u + 0.86 * u * u * u;
  const pos = new Float32Array((N + 1) * (N + 1) * 3), riv = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) {
    const z = cz + warp(j / N * 2 - 1) * SZ;
    for (let i = 0; i <= N; i++) {
      const x = cx + warp(i / N * 2 - 1) * SX, k = j * (N + 1) + i;
      pos[k * 3] = x; pos[k * 3 + 1] = height(x, z); pos[k * 3 + 2] = z;
      const ri = riverInfo(x, z); riv[k] = ri.d - ri.w;
    }
  }
  const idx = new Uint32Array(N * N * 6);
  let t = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
    idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d;
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tg.setAttribute('aRiv', new THREE.BufferAttribute(riv, 1));
  tg.setIndex(new THREE.BufferAttribute(idx, 1));
  tg.computeVertexNormals();
  tg.computeBoundingSphere();
  const terrain = new THREE.Mesh(tg, groundMaterial(T));
  terrain.receiveShadow = true; terrain.castShadow = true;
  scene.add(terrain);
  world.terrain = terrain;

  // ---------------- Materials ----------------
  const leafMat = new THREE.MeshStandardMaterial({ map: atlases.leaf, alphaTest: 0.38, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0 });
  const leafO = { wind: 'leaf', attrs: ['aW', 'aPh'], translucent: 0.6, noFlip: true };
  patch(leafMat, 'leaf', leafO);
  const leafDepth = depthMat('leaf', leafO, atlases.leaf, 0.38);
  const barkMat = barkMaterial(T, 'bark', 1, 'tree');
  const logMat = barkMaterial(T, 'log', 2.2, 'none');
  const stickMat = barkMaterial(T, 'stick', 0.4, 'none');
  const rockMat = rockMaterial(T);
  const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, metalness: 0 });
  patch(grassMat, 'grass', { wind: 'grass', translucent: 0.55, noFlip: true });
  const fernMat = new THREE.MeshStandardMaterial({ map: atlases.fern, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0 });
  const fernO = { wind: 'fern', translucent: 0.6, noFlip: true };
  patch(fernMat, 'fern', fernO);
  const fernDepth = depthMat('fern', fernO, atlases.fern, 0.42);
  const flowerMat = new THREE.MeshStandardMaterial({ map: atlases.flower, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0 });
  patch(flowerMat, 'flower', { wind: 'grass', translucent: 0.45, noFlip: true });
  const mushMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
  patch(mushMat, 'mush', { translucent: 0.25 });
  const litterMat = new THREE.MeshStandardMaterial({ map: atlases.litter, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.75, metalness: 0 });
  patch(litterMat, 'litter', { attrs: ['aTile'], translucent: 0.35, vert: { '#include <uv_vertex>': '#include <uv_vertex>\n vMapUv.x = (vMapUv.x + aTile) * 0.25;' } });
  world.mats = { leafMat, barkMat, grassMat, fernMat, litterMat };

  // ---------------- Trees ----------------
  const KINDS = ['oak', 'beech', 'young', 'bush'];
  const VARS = 3;
  const geos = {};
  let gi = 0;
  for (const k of KINDS) {
    geos[k] = [];
    for (let v = 0; v < VARS; v++) {
      progress(`Growing trees ${++gi}/${KINDS.length * VARS}`);
      await yieldUI();
      const seed = 1000 + KINDS.indexOf(k) * 97 + v * 13;
      geos[k].push([0, 1, 2].map((l) => makeTree(k, seed, l)));
    }
  }
  // placements
  const R = rng(4242), P = world.placements;
  const X0 = -260, X1 = 260, Z0 = -400, Z1 = 130, CELL = 8.5 / Math.sqrt(Math.max(0.5, density));
  for (let z = Z0; z < Z1; z += CELL) for (let x = X0; x < X1; x += CELL) {
    if (R() > 0.82) { R(); R(); continue; }
    const px = x + R() * CELL, pz = z + R() * CELL;
    const ri = riverInfo(px, pz);
    if (ri.d < ri.w + 1.6) continue;
    if (pz > -70 && pz < 30 && Math.abs(px - pathX(pz)) < 3.2) continue;
    const roll = R();
    const kind = roll < 0.3 ? 'oak' : roll < 0.72 ? 'beech' : 'young';
    P.push({ x: px, z: pz, kind, v: Math.floor(R() * VARS), yaw: R() * 6.283, s: R.range(0.85, 1.15), tone: R() });
  }
  // a few hero trunks framing the shot
  for (const [dz, dx, kind] of [[-6, -3.5, 'oak'], [-15, -6.5, 'beech'], [-24, 3.0, 'oak'], [-9, -9, 'beech'], [3, -6, 'oak']]) {
    const z = dz, x = pathX(z) + dx;
    P.push({ x, z, kind, v: Math.floor(Math.abs(dz)) % VARS, yaw: dz, s: 1.1, tone: 0.5 });
  }
  // understory bushes
  const BCELL = 6 / Math.sqrt(Math.max(0.5, density));
  for (let z = -230; z < 90; z += BCELL) for (let x = -160; x < 160; x += BCELL) {
    const px = x + R() * BCELL, pz = z + R() * BCELL;
    if (R() > 0.33 + 0.25 * simplex(px * 0.03, pz * 0.03)) continue;
    const ri = riverInfo(px, pz);
    if (ri.d < ri.w + 1.2) continue;
    if (pz > -70 && pz < 30 && Math.abs(px - pathX(pz)) < 2.2) continue;
    P.push({ x: px, z: pz, kind: 'bush', v: Math.floor(R() * VARS), yaw: R() * 6.283, s: R.range(0.7, 1.3), tone: R() });
  }
  for (const p of P) {
    // sit the base slightly below the lowest nearby ground
    let y = height(p.x, p.z);
    for (const [ox, oz] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) y = Math.min(y, height(p.x + ox, p.z + oz));
    p.y = y;
  }
  const maxCount = {};
  for (const p of P) { const key = p.kind + p.v; maxCount[key] = (maxCount[key] || 0) + 1; }
  const meshes = {};
  for (const k of KINDS) for (let v = 0; v < VARS; v++) for (let l = 0; l < 3; l++) {
    const cap = maxCount[k + v] || 1, G = geos[k][v][l];
    const bark = new THREE.InstancedMesh(G.bark, barkMat, cap);
    const leaf = new THREE.InstancedMesh(G.leaves, leafMat, cap);
    bark.customDepthMaterial = barkMat.userData.depth; leaf.customDepthMaterial = leafDepth;
    bark.castShadow = leaf.castShadow = l < 2; bark.receiveShadow = leaf.receiveShadow = true;
    bark.count = leaf.count = 0;
    bark.instanceMatrix.setUsage(THREE.DynamicDrawUsage); leaf.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(bark, leaf);
    meshes[k + v + l] = { bark, leaf };
  }
  world.treeMeshes = meshes;
  const cB = new THREE.Color(), cL = new THREE.Color();
  world.assignLOD = (cam) => {
    for (const key in meshes) { meshes[key].bark.count = 0; meshes[key].leaf.count = 0; }
    for (const p of P) {
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      const bush = p.kind === 'bush';
      if (bush && d > 170) continue;
      const l = d < (bush ? 30 : 48) ? 0 : d < (bush ? 90 : 150) ? 1 : 2;
      const M = meshes[p.kind + p.v + l];
      const m = compose(p.x, p.y, p.z, p.yaw, p.s);
      const i = M.bark.count++; M.leaf.count++;
      M.bark.setMatrixAt(i, m); M.leaf.setMatrixAt(i, m);
      const tn = p.tone;
      if (p.kind === 'beech') cB.setRGB(0.86 + tn * 0.12, 0.87 + tn * 0.12, 0.9 + tn * 0.1); else cB.setRGB(0.8 + tn * 0.2, 0.78 + tn * 0.2, 0.74 + tn * 0.2);
      cL.setRGB(0.85 + tn * 0.25, 0.9 + ((tn * 7.3) % 1) * 0.18, 0.72 + ((tn * 3.1) % 1) * 0.3);
      M.bark.setColorAt(i, cB); M.leaf.setColorAt(i, cL);
    }
    for (const key in meshes) {
      const M = meshes[key];
      for (const im of [M.bark, M.leaf]) {
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.visible = im.count > 0; if (im.count) im.computeBoundingSphere();
      }
    }
  };

  // ---------------- Logs ----------------
  progress('Placing fallen logs and rocks');
  await yieldUI();
  const logSpots = [
    { z: -33, along: 'river', len: 15, rad: 0.42 },
    { z: -12, dx: -2.2, yaw: 0.35, len: 9, rad: 0.38 },
    { z: -46, dx: -5, yaw: -0.9, len: 11, rad: 0.5 },
    { z: 6, dx: -7, yaw: 1.2, len: 7, rad: 0.3 },
    { z: -70, dx: -9, yaw: 0.2, len: 13, rad: 0.55 },
    { z: -25, dx: 13, yaw: 0.6, len: 10, rad: 0.45 },
  ];
  logSpots.forEach((L, i) => {
    const g = makeLog(70 + i, L.len, L.rad);
    const m = new THREE.Mesh(g, logMat);
    m.customDepthMaterial = logMat.userData.depth;
    let x, z = L.z, yaw;
    if (L.along === 'river') { x = riverX(z); yaw = Math.PI / 2 + 0.5; }
    else { x = pathX(z) + L.dx; yaw = L.yaw; }
    // ends rest on ground
    const ex = Math.cos(yaw) * L.len / 2, ez = -Math.sin(yaw) * L.len / 2;
    const h1 = height(x - ex, z - ez), h2 = height(x + ex, z + ez), hm = height(x, z);
    const y = L.along === 'river' ? (h1 + h2) / 2 - 0.25 : Math.min(hm, (h1 + h2) / 2) - L.rad * 0.35;
    m.position.set(x, y, z);
    m.rotation.set(0, yaw, Math.atan2(h2 - h1, L.len) * 0.9, 'YZX');
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    world.logs.push({ x, z, yaw, len: L.len, rad: L.rad, y });
  });

  // ---------------- Rocks ----------------
  const rockGeos = [0, 1, 2, 3, 4, 5].map((i) => rockGeo(300 + i, density < 0.6 ? 12 : 22));
  const pebbleGeo = rockGeo(999, 5);
  const rockLists = rockGeos.map(() => []); const pebbles = [];
  const RR = rng(777);
  for (let z = -320; z < 110; z += RR.range(1.5, 5)) {
    const n = Math.floor(RR.range(1, 4));
    for (let k = 0; k < n; k++) {
      const w = riverW(z), off = RR.range(-1.25, 1.25) * w;
      const x = riverX(z) + off, s = RR.range(0.25, 1.1) * (Math.abs(off) > w * 0.8 ? 1.4 : 1);
      const y = height(x, z) - s * 0.25;
      rockLists[Math.floor(RR() * 6)].push(compose(x, y, z, RR() * 6.28, s, s * RR.range(0.8, 1.2)));
    }
  }
  for (let k = 0; k < 220; k++) {
    const x = RR.range(-200, 200), z = RR.range(-300, 100), ri = riverInfo(x, z);
    if (ri.d < ri.w + 1) continue;
    const s = RR.range(0.4, 2.4), y = height(x, z) - s * 0.35;
    rockLists[Math.floor(RR() * 6)].push(compose(x, y, z, RR() * 6.28, s, s, normalAt(x, z), 0.6));
  }
  for (let k = 0; k < 900; k++) {
    const a = RR() * 6.28, d = Math.sqrt(RR()) * 70, x = pathX(-15) + Math.cos(a) * d, z = -15 + Math.sin(a) * d;
    const s = RR.range(0.05, 0.22), y = height(x, z) - s * 0.2;
    pebbles.push(compose(x, y, z, RR() * 6.28, s, s * 0.7, normalAt(x, z), 0.8));
  }
  const addInst = (geo, mat, list, layer1, cast = true) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere();
    if (layer1) im.layers.set(1);
    scene.add(im); return im;
  };
  rockGeos.forEach((g, i) => addInst(g, rockMat, rockLists[i], false));
  addInst(pebbleGeo, rockMat, pebbles, true, false);

  // ---------------- Ground cover scatter (re-scattered around the camera) ----------------
  const tufts = [0, 1, 2, 3].map((i) => grassTuft(50 + i, 7, i === 3 ? 0.6 : 0.12));
  const ferns = [0, 1, 2].map((i) => fernPlant(80 + i));
  const flowers = [flowerGeo(0, 1), flowerGeo(1, 2), flowerGeo(2, 3)];
  const mush = [mushroom(0, 5), mushroom(1, 6), mushroom(2, 7)];
  const sticks = [0, 1, 2, 3, 4, 5].map((i) => makeStick(200 + i));
  const litterG = litterLeafGeo();

  const mkSet = (geos, mat, cap, opts = {}) => geos.map((g) => {
    const im = new THREE.InstancedMesh(g, mat, cap);
    im.count = 0; im.layers.set(1);
    im.castShadow = !!opts.cast; im.receiveShadow = true;
    if (opts.depth) im.customDepthMaterial = opts.depth;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (opts.tile) { im.geometry = g.clone(); im.geometry.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(cap), 1)); }
    scene.add(im); return im;
  });
  const D = density;
  const grassIM = mkSet(tufts, grassMat, Math.ceil(60000 * D));
  const fernIM = mkSet(ferns, fernMat, Math.ceil(2600 * D), { cast: true, depth: fernDepth });
  const flowerIM = mkSet(flowers, flowerMat, Math.ceil(5000 * D));
  const mushIM = mkSet(mush, mushMat, 900);
  const stickIM = mkSet(sticks, stickMat, Math.ceil(700 * D), { cast: true, depth: stickMat.userData.depth });
  const litterIM = mkSet([litterG], litterMat, Math.ceil(16000 * D), { tile: true });
  const allSets = [grassIM, fernIM, flowerIM, mushIM, stickIM, litterIM];

  const push = (ims, vi, m, tile) => {
    const im = ims[vi]; if (im.count >= im.instanceMatrix.count) return;
    if (tile !== undefined) im.geometry.attributes.aTile.array[im.count] = tile;
    im.setMatrixAt(im.count++, m);
  };

  world.scatter = (c) => {
    for (const set of allSets) for (const im of set) im.count = 0;
    const c0x = Math.floor(c.x), c0z = Math.floor(c.z);
    // grass, flowers, litter: 1m cells
    for (let gz = c0z - 44; gz <= c0z + 44; gz++) for (let gx = c0x - 44; gx <= c0x + 44; gx++) {
      const dist = Math.hypot(gx - c.x, gz - c.z); if (dist > 44) continue;
      const r = rng(hash(gx, gz, 1));
      const ri = riverInfo(gx + 0.5, gz + 0.5);
      const rel = ri.d - ri.w;
      if (rel < -0.4) continue;
      let dens = 0.5 + 3.5 * Math.max(0, simplex(gx * 0.06, gz * 0.06) + 0.1);
      if (rel < 6) dens += 7 * (1 - Math.max(0, rel) / 6);
      dens *= (dist < 16 ? 1 : dist < 30 ? 0.55 : 0.3) * D;
      const n = Math.floor(dens + r());
      for (let k = 0; k < n; k++) {
        const x = gx + r(), z = gz + r(), y = height(x, z);
        if (y < 0.03) continue;
        const nrm = normalAt(x, z, 0.3), s = r.range(0.28, 0.55) * (rel < 4 ? 1.25 : 0.85);
        push(grassIM, Math.floor(r() * 4), compose(x, y - 0.02, z, r() * 6.28, s * 1.6, s * r.range(0.8, 1.3), nrm, 0.4));
      }
      if (dist < 34) {
        const fl = simplex(gx * 0.08 + 40, gz * 0.08);
        if (fl > 0.3) {
          const type = rel < 5 ? 2 : simplex(gx * 0.03, gz * 0.03 + 9) > 0 ? 0 : 1;
          const nf = Math.floor((fl - 0.3) * 10 * D + r());
          for (let k = 0; k < nf; k++) {
            const x = gx + r(), z = gz + r(), y = height(x, z); if (y < 0.05) continue;
            push(flowerIM, type, compose(x, y - 0.01, z, r() * 6.28, r.range(0.8, 1.3), r.range(0.8, 1.3), normalAt(x, z, 0.3), 0.3));
          }
        }
      }
      if (dist < 26 && rel > 0.4) {
        const nl = Math.floor(7 * D + r());
        for (let k = 0; k < nl; k++) {
          const x = gx + r(), z = gz + r(), y = height(x, z), s = r.range(0.07, 0.12);
          push(litterIM, 0, compose(x, y + 0.006, z, r() * 6.28, s, s, normalAt(x, z, 0.2), 1), Math.floor(r() * 4));
        }
      }
    }
    // ferns & sticks: 2m cells
    for (let gz = c0z - 76; gz <= c0z + 76; gz += 2) for (let gx = c0x - 76; gx <= c0x + 76; gx += 2) {
      const qx = gx & ~1, qz = gz & ~1;
      const dist = Math.hypot(qx - c.x, qz - c.z); if (dist > 76) continue;
      const r = rng(hash(qx, qz, 2));
      const ri = riverInfo(qx + 1, qz + 1); if (ri.d < ri.w + 0.6) continue;
      const p = (0.05 + 0.6 * smooth(-0.15, 0.45, simplex(qx * 0.04, qz * 0.04))) * D;
      if (r() < p) {
        const x = qx + r() * 2, z = qz + r() * 2, y = height(x, z);
        push(fernIM, Math.floor(r() * 3), compose(x, y - 0.03, z, r() * 6.28, r.range(0.7, 1.45), r.range(0.8, 1.2), normalAt(x, z, 0.4), 0.5));
      }
      if (dist < 55 && r() < 0.32 * D) {
        const x = qx + r() * 2, z = qz + r() * 2, y = height(x, z);
        push(stickIM, Math.floor(r() * 6), compose(x, y + 0.005, z, r() * 6.28, r.range(0.8, 1.4), 1, normalAt(x, z, 0.4), 1));
      }
    }
    // mushrooms around near trunks and on logs
    for (const p of P) {
      if (p.kind === 'bush') continue;
      const d = Math.hypot(p.x - c.x, p.z - c.z); if (d > 50) continue;
      const r = rng(hash(p.x * 10, p.z * 10, 3));
      if (r() < 0.45) continue;
      const n = Math.floor(r.range(1, 6));
      for (let k = 0; k < n; k++) {
        const a = r() * 6.28, rd = r.range(0.7, 1.6) * p.s * (p.kind === 'young' ? 0.5 : 1);
        const x = p.x + Math.cos(a) * rd, z = p.z + Math.sin(a) * rd, y = height(x, z);
        push(mushIM, Math.floor(r() * 3), compose(x, y - 0.01, z, r() * 6.28, r.range(0.7, 1.5), 1, normalAt(x, z, 0.2), 0.7));
      }
    }
    for (const L of world.logs) {
      const r = rng(hash(L.x * 10, L.z * 10, 4));
      for (let k = 0; k < 14; k++) {
        const t = r.range(-0.45, 0.45) * L.len, side = r() < 0.5 ? -1 : 1;
        const x = L.x + Math.cos(L.yaw) * t + Math.sin(L.yaw) * L.rad * 0.9 * side, z = L.z - Math.sin(L.yaw) * t + Math.cos(L.yaw) * L.rad * 0.9 * side;
        const y = height(x, z); if (y < 0.05) continue;
        push(mushIM, 1 + (k % 2), compose(x, y - 0.01, z, r() * 6.28, r.range(0.8, 1.6), 1));
      }
    }
    for (const set of allSets) for (const im of set) {
      im.instanceMatrix.needsUpdate = true; im.visible = im.count > 0;
      if (im.geometry.attributes.aTile) im.geometry.attributes.aTile.needsUpdate = true;
      if (im.count) im.computeBoundingSphere();
    }
  };
  world.scatterCenter = new THREE.Vector3(1e9, 0, 0);
  return world;
}
