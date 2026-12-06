// Mount Akina Touge: a mountain pass at night. Carved terrain (rock faces above, drops below),
// steel guardrails on posts, reflector posts, pine forest, sodium lamps at the hairpins,
// drifting fog banks, a moon, stars and three layers of distant ridges.

import * as THREE from '../three.js';
import { ribbon, along, WALL } from './world.js';
import { skyDome, ridgeRing, instanced, envScene } from './env-common.js';
import { skyTexture, glowTexture, puffTexture } from './textures.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';
import { rng, makeNoise, clamp, smooth, lerp } from '../core/util.js';

export function buildTouge(world, track, q) {
  const r = rng(track.def.seed);
  const noise = makeNoise(track.def.seed);
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.N; i++) { minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]); minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]); }
  const pad = 380;
  const x0 = minx - pad, x1 = maxx + pad, z0 = minz - pad, z1 = maxz + pad;
  const cell = q >= 2 ? 5 : 8;
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);

  // nearest road sample for any point (coarse grid search, then refine)
  const near = (x, z) => {
    let bd = Infinity, bi = 0;
    for (let i = 0; i < track.N; i += 3) { const dx = x - track.x[i], dz = z - track.z[i]; const d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } }
    for (let k = -3; k <= 3; k++) { const i = (bi + k + track.N) % track.N; const dx = x - track.x[i], dz = z - track.z[i]; const d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } }
    return { d: Math.sqrt(bd), i: bi };
  };
  const mountain = (x, z) => 30 + noise.fbm(x / 420 + 3, z / 420, 4) * 170 - 40;
  const heightAt = (x, z, nr = near(x, z)) => {
    const { d, i } = nr;
    const yt = track.y[i] - 0.3;
    const hw = track.hw[i] + WALL + 1.5 + cell * 0.8;
    const e = Math.max(0, d - hw);
    // close to the road: a cut face rising or an embankment falling, chosen by noise
    const lean = (noise(x / 90, z / 90) - 0.42) * 2.2;
    let h = yt + e * lean * 0.9 - (e > 0 ? 0.6 : 0);
    const rough = noise.fbm(x / 26, z / 26, 3) * 10 * clamp(e / 25, 0, 1);
    h += rough;
    // far away: the mountain itself
    return lerp(h, mountain(x, z) + rough, smooth((e - 25) / 120));
  };

  const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
  const col = new Float32Array((nx + 1) * (nz + 1) * 3);
  const H = new Float32Array((nx + 1) * (nz + 1));
  const ROCK = new THREE.Color(0x3a3a3c), GRASS = new THREE.Color(0x1b2a17), DIRT = new THREE.Color(0x2e271e);
  const c = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * cell, z = z0 + j * cell;
    const nr = near(x, z);
    const h = heightAt(x, z, nr);
    const k = j * (nx + 1) + i;
    H[k] = h;
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
  }
  const idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1;
    idx.push(a, cc, b, b, cc, d);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tg.setIndex(idx);
  tg.computeVertexNormals();
  const nrm = tg.attributes.normal;
  for (let k = 0; k < H.length; k++) {
    const steep = 1 - nrm.getY(k);
    const v = noise(pos[k * 3] / 12, pos[k * 3 + 2] / 12);
    c.copy(GRASS).lerp(DIRT, v * 0.6).lerp(ROCK, smooth((steep - 0.25) / 0.3));
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const terrain = world.mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }), { receive: true });
  terrain.material.polygonOffset = true; terrain.material.polygonOffsetFactor = 2; terrain.material.polygonOffsetUnits = 2;
  const terrainAt = (x, z) => {
    const fi = (x - x0) / cell, fj = (z - z0) / cell;
    const i = clamp(Math.floor(fi), 0, nx - 1), j = clamp(Math.floor(fj), 0, nz - 1);
    const u = fi - i, v = fj - j;
    const a = H[j * (nx + 1) + i], b = H[j * (nx + 1) + i + 1], cc = H[(j + 1) * (nx + 1) + i], d = H[(j + 1) * (nx + 1) + i + 1];
    return lerp(lerp(a, b, u), lerp(cc, d, u), v);
  };

  // ---- road shoulder (gravel) and guardrails ----
  const gravel = new THREE.MeshStandardMaterial({ color: 0x24221f, roughness: 1 });
  for (const side of [1, -1]) world.mesh(ribbon(track, [[WALL + 0.2, 0.0], [WALL + 1.3, -0.25]], { side }), gravel, { receive: true });
  const steel = new THREE.MeshStandardMaterial({ color: 0xa8adb2, metalness: 0.85, roughness: 0.35, side: THREE.DoubleSide });
  const wbeam = [[WALL, 0.5], [WALL + 0.04, 0.56], [WALL + 0.0, 0.62], [WALL + 0.04, 0.68], [WALL + 0.0, 0.76]];
  for (const side of [1, -1]) world.mesh(ribbon(track, wbeam, { side, vScale: 4 }), steel);
  const posts = [], delin = [];
  for (const side of [1, -1]) {
    along(track, 4, (s, p) => {
      const off = side * (p.hw + WALL + 0.12);
      posts.push({ x: p.x + p.fz * off, y: p.y, z: p.z - p.fx * off, ry: p.heading });
    }, side > 0 ? 0 : 2);
    along(track, 16, (s, p) => {
      const off = side * (p.hw + WALL + 0.45);
      delin.push({ x: p.x + p.fz * off, y: p.y, z: p.z - p.fx * off, ry: p.heading });
    }, side > 0 ? 3 : 11);
  }
  const postG = new THREE.BoxGeometry(0.1, 0.78, 0.12); postG.translate(0, 0.39, 0);
  instanced(world, postG, new THREE.MeshStandardMaterial({ color: 0x6f747a, metalness: 0.7, roughness: 0.5 }), posts);
  const dG = new THREE.BoxGeometry(0.1, 1.1, 0.1); dG.translate(0, 0.55, 0);
  instanced(world, dG, new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.6 }), delin);
  const rG = new THREE.BoxGeometry(0.11, 0.16, 0.11); rG.translate(0, 0.95, 0);
  instanced(world, rG, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.9, 0.15) }), delin);
  // cat's eyes on the centre line
  const eyes = [];
  along(track, 12, (s, p) => eyes.push({ x: p.x, y: p.y + 0.06, z: p.z, ry: p.heading }), 6);
  instanced(world, new THREE.BoxGeometry(0.14, 0.04, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 0.8) }), eyes);

  // ---- sodium lamps at the tight bends, and a few on the climb ----
  const metal = new THREE.MeshStandardMaterial({ color: 0x3c4046, metalness: 0.8, roughness: 0.5 });
  const lampSpots = [];
  for (const cn of track.corners) if (cn.radius < 45) lampSpots.push({ s: ((cn.a + cn.len / 2) % track.N) * track.step, side: -cn.dir });
  along(track, 260, (s) => lampSpots.push({ s, side: 1 }), 120);
  const glowM = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffa04a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 });
  for (const L of lampSpots) {
    const p = track.at(L.s);
    const off = L.side * (p.hw + WALL + 0.9);
    const bx = p.x + p.fz * off, bz = p.z - p.fx * off;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 8, 8), metal); pole.position.set(bx, p.y + 4, bz);
    world.group.add(pole);
    const hx = p.x + p.fz * (off - L.side * 2.4), hz = p.z - p.fx * (off - L.side * 2.4);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.6), metal);
    arm.position.set((bx + hx) / 2, p.y + 8, (bz + hz) / 2); arm.rotation.y = Math.atan2(hx - bx, hz - bz);
    world.group.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.6) }));
    head.position.set(hx, p.y + 7.9, hz); head.rotation.y = arm.rotation.y;
    world.group.add(head);
    const sp = new THREE.Sprite(glowM); sp.position.set(hx, p.y + 7.6, hz); sp.scale.setScalar(5);
    world.group.add(sp);
    world.lamps.push({ x: hx, y: p.y + 7.4, z: hz, color: new THREE.Color(1, 0.62, 0.3), power: 80, range: 34 });
    world.streaks.push({ x: hx, z: hz, groundY: p.y, color: new THREE.Color(1, 0.55, 0.22), size: 1, width: 1.6 });
  }

  // ---- pine forest ----
  const pine = pineGeometry();
  const trees = [];
  const want = q >= 3 ? 3200 : q >= 2 ? 2200 : q >= 1 ? 1200 : 700;
  let tries = 0;
  while (trees.length < want && tries < want * 8) {
    tries++;
    const i = Math.floor(r() * track.N);
    const side = r() < 0.5 ? 1 : -1;
    const off = track.hw[i] + WALL + 4 + Math.pow(r(), 1.4) * 230;
    const along2 = (r() - 0.5) * 10;
    const x = track.x[i] + track.fz[i] * off * side + track.fx[i] * along2;
    const z = track.z[i] - track.fx[i] * off * side + track.fz[i] * along2;
    if (near(x, z).d < track.hw[i] + WALL + 3.5) continue;
    const h = terrainAt(x, z);
    const s = 0.7 + r() * 0.8;
    trees.push({ x, y: h - 0.3, z, sx: s, sy: s * (0.9 + r() * 0.5), sz: s, ry: r() * 6.28 });
  }
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  instanced(world, pine, treeMat, trees, { shadow: q >= 3 });

  // ---- fog banks drifting over the road ----
  const fogMat = new THREE.SpriteMaterial({ map: puffTexture(), color: 0x8090a8, transparent: true, opacity: 0.07, depthWrite: false, fog: true });
  const banks = [];
  const nb = q >= 2 ? 70 : 36;
  for (let k = 0; k < nb; k++) {
    const i = Math.floor(r() * track.N);
    const sp = new THREE.Sprite(fogMat);
    const off = (r() - 0.5) * 40;
    sp.position.set(track.x[i] + track.fz[i] * off, track.y[i] + 2 + r() * 6, track.z[i] - track.fx[i] * off);
    sp.scale.set(40 + r() * 40, 10 + r() * 8, 1);
    world.group.add(sp); banks.push({ sp, v: (r() - 0.5) * 1.2, base: sp.position.clone() });
  }
  world.updaters.push((dt, time) => { for (const b of banks) b.sp.position.x = b.base.x + Math.sin(time * 0.05 + b.v * 10) * 12; });

  // ---- sky, moon, ridges ----
  skyDome(world, '#02040b', '#0b1630', '#1b2a40', 1, 9);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(1.4, 1.5, 1.7), fog: false, depthWrite: false, transparent: true }));
  moon.scale.setScalar(260); moon.renderOrder = -8;
  world.group.add(moon);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(36, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.0), fog: false, depthWrite: false }));
  disc.renderOrder = -8; world.group.add(disc);
  world.updaters.push((dt, t, cam) => {
    const dir = new THREE.Vector3(-0.5, 0.42, -0.75).normalize().multiplyScalar(2400);
    moon.position.copy(cam.position).add(dir); disc.position.copy(moon.position); disc.lookAt(cam.position);
  });
  ridgeRing(world, '#0a1322', 2300, 420, 5, 1, -60, 1);
  ridgeRing(world, '#0d1a2c', 2000, 330, 8, 1, -40, 1);
  ridgeRing(world, '#101e33', 1700, 250, 13, 0.9, -20, 1);

  const sky = skyTexture('#02040b', '#0b1630', '#1b2a40', 1, 9);
  return {
    fog: new THREE.FogExp2(0x0c1320, 0.0042),
    hemi: [0x4a5a80, 0x0c0a08, 0.5],
    moon: { color: 0xa8bce8, intensity: 0.85, dir: [-0.5, 0.8, -0.75] },
    exposure: 1.05,
    smokeTint: 0xb8c0cc,
    terrainAt,
    envScene: () => envScene(sky, [
      { w: 40, h: 40, color: 0xbfd0ff, az: -150, el: 30, power: 1.4 }, { w: 30, h: 6, color: 0xffa050, az: 30, el: 10, power: 1.2 },
      { w: 80, h: 10, color: 0x223048, az: 90, el: 0, power: 1 },
    ]),
  };
}

/** Pine tree: trunk plus four stacked cones, coloured per vertex. Base at y = 0, about 11 m. */
function pineGeometry() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.14, 0.24, 3, 6); trunk.translate(0, 1.5, 0);
  paint(trunk, 0x2a1d14); parts.push(trunk);
  const layers = [[2.6, 4.2, 2.6], [2.1, 3.6, 4.6], [1.6, 3.0, 6.4], [1.0, 2.6, 8.2]];
  layers.forEach(([rad, h, y], k) => {
    const c = new THREE.ConeGeometry(rad, h, 7, 1); c.translate(0, y + h / 2 - 0.4, 0);
    paint(c, k % 2 ? 0x15301c : 0x183622); parts.push(c);
  });
  return mergeGeometries(parts.map((g) => g.toNonIndexed()));
}

function paint(g, hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = g.attributes.position.getY(i);
    const k = 0.75 + Math.min(y / 10, 1) * 0.4;
    a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
