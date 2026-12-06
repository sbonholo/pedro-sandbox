// Tokyo Midnight Expressway: an elevated highway on pillars through a city of lit towers, neon
// signs, overhead gantries, sodium and white lamp posts, two covered tunnel sections, and a
// distant skyline glowing on the horizon.

import * as THREE from '../three.js';
import { ribbon, along, WALL } from './world.js';
import { skyDome, buildingMaterial, instanced, envScene, roadDistance } from './env-common.js';
import { concreteTexture, neonTexture, skyTexture, glowTexture } from './textures.js';
import { rng } from '../core/util.js';

const NEON = [
  ['ネオン', '#ff2bd6'], ['高速', '#21e6ff'], ['ドリフト', '#ff3b3b'], ['APEX', '#ffd21f'], ['24H', '#3cff8f'],
  ['東京', '#ff7a1a'], ['SLIPSTREAM', '#21e6ff'], ['夜', '#b04bff'], ['RAMEN', '#ff4d6d'], ['GARAGE 7', '#3cff8f'],
  ['カフェ', '#ffd21f'], ['NIGHT RUN', '#ff2bd6'], ['ゲーム', '#21e6ff'], ['TUNE SHOP', '#ff7a1a'],
];

export function buildTokyo(world, track, q) {
  const r = rng(track.def.seed);
  const concrete = new THREE.MeshStandardMaterial({ map: concreteTexture(130), roughness: 0.85, metalness: 0.05, color: 0x9aa0aa });
  concrete.map.repeat.set(1, 1);
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.9, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.45, metalness: 0.8 });

  // ---- barriers and deck ----
  const jersey = [[WALL, 0], [WALL, 0.25], [WALL + 0.16, 0.45], [WALL + 0.24, 1.05], [WALL + 0.5, 1.1], [WALL + 0.62, 0.0], [WALL + 0.66, -1.5]];
  const tunnelWall = [[WALL, 0], [WALL, 0.3], [WALL + 0.1, 0.5], [WALL + 0.1, 5.6], [WALL - 0.6, 6.4]];
  const T = track.tunnels;
  const ranges = [];
  // open stretches between tunnels
  let s0 = 0;
  for (const [a, b] of T) { ranges.push([s0, a, false]); ranges.push([a, b, true]); s0 = b; }
  ranges.push([s0, track.length, false]);
  for (const [a, b, tun] of ranges) {
    if (b - a < 1) continue;
    for (const side of [1, -1]) {
      world.mesh(ribbon(track, tun ? tunnelWall : jersey, { side, from: a, to: b, vScale: 3 }), concrete, { receive: true });
      // glowing reflective band on the barrier
      const band = tun ? [[WALL + 0.08, 1.2], [WALL + 0.08, 1.3]] : [[WALL + 0.2, 0.78], [WALL + 0.21, 0.84]];
      world.mesh(ribbon(track, band, { side, from: a, to: b }), new THREE.MeshBasicMaterial({ color: tun ? new THREE.Color(1.6, 0.9, 0.35) : new THREE.Color(0.35, 0.8, 1.6), side: THREE.DoubleSide }));
    }
    if (tun) {
      // ceiling and its two strip lights
      world.mesh(ribbon(track, [[9.3, 6.4], [-9.3, 6.4]], { side: 0, from: a, to: b }), dark);
      for (const side of [1, -1]) {
        world.mesh(ribbon(track, [[-1.2, 6.3], [-1.5, 6.3]], { side, from: a, to: b }), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.7), side: THREE.DoubleSide }));
      }
      along(track, 16, (s, p) => {
        if (s < a || s > b) return;
        world.lamps.push({ x: p.x, y: p.y + 5.8, z: p.z, color: new THREE.Color(1, 0.7, 0.4), power: 55, range: 26 });
        for (const side of [1, -1]) world.streaks.push({ x: p.x + p.fz * side * (p.hw - 1.3), z: p.z - p.fx * side * (p.hw - 1.3), groundY: p.y, color: new THREE.Color(1, 0.62, 0.3), size: 0.9 });
      }, a + 4);
      // tunnel mouths
      for (const s of [a, b]) {
        const p = track.at(s);
        const w = (p.hw + WALL + 1.2) * 2;
        const g = new THREE.BoxGeometry(w, 1.6, 1.2);
        const m = new THREE.Mesh(g, concrete);
        m.position.set(p.x, p.y + 7.1, p.z); m.rotation.y = p.heading;
        world.group.add(m);
      }
    }
  }
  // deck underside
  world.mesh(ribbon(track, [[10, -1.5], [-10, -1.5]], { side: 0, vScale: 6 }), dark);

  // ---- pillars ----
  const pillars = [];
  along(track, 38, (s, p) => {
    pillars.push({ x: p.x, y: 0, z: p.z, sx: 3.2, sy: p.y - 1.4, sz: 2.4, ry: p.heading });
  }, 10);
  const pg = new THREE.BoxGeometry(1, 1, 1); pg.translate(0, 0.5, 0);
  instanced(world, pg, concrete, pillars);
  const caps = pillars.map((p) => ({ ...p, y: p.sy - 1.2, sy: 1.2, sx: 17 }));
  instanced(world, pg, concrete, caps);

  // ---- lamp posts (alternate sides, white on straights and sodium in bends) ----
  const posts = [], arms = [], heads = [];
  let n = 0;
  along(track, 34, (s, p) => {
    if (track.inTunnel(s)) return;
    const side = n++ % 2 ? 1 : -1;
    const lx = p.fz * side, lz = -p.fx * side;
    const off = p.hw + WALL + 0.35;
    const bx = p.x + lx * off, bz = p.z + lz * off;
    posts.push({ x: bx, y: p.y, z: bz, sy: 10 });
    const ax = p.x + lx * (off - 2), az = p.z + lz * (off - 2);
    arms.push({ x: ax, y: p.y + 10, z: az, ry: Math.atan2(lx, lz), sz: 4.2 });
    const hx = p.x + lx * (off - 3.8), hz = p.z + lz * (off - 3.8);
    const sod = Math.abs(track.curvSmooth[p.i]) > 1 / 160;
    const c = sod ? new THREE.Color(1, 0.62, 0.28) : new THREE.Color(0.8, 0.9, 1);
    heads.push({ x: hx, y: p.y + 9.85, z: hz, ry: Math.atan2(lx, lz), color: c });
    world.lamps.push({ x: hx, y: p.y + 9.2, z: hz, color: c, power: 90, range: 36 });
    world.streaks.push({ x: hx, z: hz, groundY: p.y, color: c.clone().multiplyScalar(0.9), size: 1.1, width: 1.6 });
  }, 6);
  const postG = new THREE.CylinderGeometry(0.09, 0.14, 1, 8); postG.translate(0, 0.5, 0);
  instanced(world, postG, metal, posts);
  const armG = new THREE.BoxGeometry(0.1, 0.1, 1);
  instanced(world, armG, metal, arms);
  const headG = new THREE.BoxGeometry(0.5, 0.12, 1.0);
  const headM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hm = instanced(world, headG, headM, heads, { color: true });
  if (hm) { heads.forEach((h, i) => hm.setColorAt(i, h.color.clone().multiplyScalar(3))); hm.instanceColor.needsUpdate = true; }
  // soft glow sprites on the heads
  const glowM = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, fog: false });
  for (const h of heads) {
    const sp = new THREE.Sprite(glowM.clone()); sp.material.color.copy(h.color);
    sp.position.set(h.x, h.y - 0.2, h.z); sp.scale.setScalar(2.2);
    world.group.add(sp);
  }

  // ---- overhead gantry signs ----
  const signTexts = ['C1 LOOP  →', 'SHIBUYA 3 km', 'WANGAN 12 km', 'EXIT  ↗  GINZA'];
  let gi = 0;
  along(track, 520, (s, p) => {
    if (track.inTunnel(s) || track.inTunnel(s + 20)) return;
    const w = (p.hw + WALL + 0.6) * 2;
    const grp = new THREE.Group();
    grp.position.set(p.x, p.y, p.z); grp.rotation.y = p.heading;
    for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 7.6, 0.35), metal); leg.position.set(sx * w / 2, 3.8, 0); grp.add(leg); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, 0.4), metal); beam.position.y = 7.4; grp.add(beam);
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#0d5a34'; g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#e8f2ea'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 144);
    g.fillStyle = '#f4f8f4'; g.font = '700 64px "Saira Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(signTexts[gi++ % signTexts.length], 256, 84);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.2), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6 }));
    board.position.set(-p.hw * 0.35, 8.6, -0.25); board.rotation.y = Math.PI;
    grp.add(board);
    world.group.add(grp);
  }, 240);

  // ---- city: towers placed on a jittered grid, kept clear of the road ----
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.N; i++) { minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]); minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]); }
  const pad = q >= 2 ? 650 : 420, cell = q >= 2 ? 34 : 44;
  const towers = [];
  const nearTowers = [];
  for (let x = minx - pad; x < maxx + pad; x += cell) for (let z = minz - pad; z < maxz + pad; z += cell) {
    if (r() < 0.18) continue;
    const cx = x + (r() - 0.5) * cell * 0.4, cz = z + (r() - 0.5) * cell * 0.4;
    const { d, i } = roadDistance(track, cx, cz, 4);
    if (d < 30) continue;
    const near = d < 140;
    const hgt = (near ? 18 + r() * 55 : 25 + Math.pow(r(), 1.6) * 170) * (d > 400 ? 1.3 : 1);
    const sx = 14 + r() * 22, sz = 14 + r() * 22;
    if (d < 30 + Math.max(sx, sz) * 0.75) continue;
    const t = { x: cx, y: 0, z: cz, sx, sy: hgt, sz, ry: Math.round(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.1, d, i };
    towers.push(t);
    if (near) nearTowers.push(t);
  }
  const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
  const bmat = buildingMaterial({ facade: 0x0b0f1c, warm: 0.6, lit: 0.3, glow: 0.85 });
  instanced(world, bg, bmat, towers);
  world.disposables.push(bmat);

  // rooftop aviation lights on the tall ones (blink)
  const tall = towers.filter((t) => t.sy > 90);
  const redM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.2, 0.2) });
  instanced(world, new THREE.SphereGeometry(0.7, 8, 6), redM, tall.map((t) => ({ x: t.x, y: t.sy + 1.2, z: t.z })));
  world.updaters.push((dt, time) => { redM.color.setRGB(Math.sin(time * 2.4) > 0.3 ? 3 : 0.15, 0.1, 0.1); });

  // ---- neon signs on the towers closest to the road, facing it ----
  const signsN = q >= 2 ? 36 : 20;
  nearTowers.sort((a, b) => a.d - b.d);
  for (let k = 0; k < Math.min(signsN, nearTowers.length); k++) {
    const t = nearTowers[k];
    const [text, col] = NEON[k % NEON.length];
    const vertical = r() < 0.4 && text.length <= 4;
    const tex = vertical ? verticalNeon(text, col) : neonTexture(text, col, k);
    const w = vertical ? 3.5 : 12 + r() * 6, h = vertical ? 12 : w / 4;
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(2.2, 2.2, 2.2), side: THREE.DoubleSide, fog: true });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    // face toward the nearest road point
    const rx = track.x[t.i], rz = track.z[t.i];
    const ang = Math.atan2(rx - t.x, rz - t.z);
    const off = Math.max(t.sx, t.sz) * 0.5 + 0.4;
    const ry = track.y[t.i];
    sign.position.set(t.x + Math.sin(ang) * off, Math.min(t.sy - h / 2 - 1, ry + 6 + r() * 18), t.z + Math.cos(ang) * off);
    sign.rotation.y = ang;
    world.group.add(sign);
    const c = new THREE.Color(col);
    if (t.d < 75) world.lamps.push({ x: sign.position.x, y: sign.position.y, z: sign.position.z, color: c, power: 160, range: 60 });
  }

  // ---- ground: dark streets with a faint grid of glow ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ color: 0x07080c, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set((minx + maxx) / 2, -0.05, (minz + maxz) / 2);
  world.group.add(ground);
  // moving traffic light streams on the streets below
  streetTraffic(world, minx - 300, maxx + 300, minz - 300, maxz + 300, r, q);

  skyDome(world, '#04040d', '#14102a', '#3a1d3d', 0.25, 3);
  skylineRing(world);

  const sky = skyTexture('#04040d', '#14102a', '#3a1d3d', 0.25, 3);
  return {
    fog: new THREE.FogExp2(0x0a0a18, 0.0021),
    hemi: [0x39426e, 0x120a10, 0.55],
    moon: { color: 0x9aa8d8, intensity: 0.45, dir: [0.4, 1, 0.25] },
    exposure: 1.0,
    smokeTint: 0x9aa0c0,
    envScene: () => envScene(sky, [
      { w: 30, h: 6, color: 0xff2bd6, az: 40, el: 8, power: 3 }, { w: 22, h: 5, color: 0x21e6ff, az: -60, el: 10, power: 3 },
      { w: 40, h: 8, color: 0xffa040, az: 160, el: 5, power: 2 }, { w: 60, h: 2, color: 0xdfe8ff, az: 0, el: 35, power: 1.1 },
      { w: 18, h: 10, color: 0xffd21f, az: -140, el: 15, power: 2 },
    ]),
  };
}

function verticalNeon(text, color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 448;
  const g = c.getContext('2d');
  g.fillStyle = '#06060b'; g.fillRect(0, 0, 128, 448);
  g.strokeStyle = color; g.lineWidth = 5; g.shadowColor = color; g.shadowBlur = 14; g.strokeRect(8, 8, 112, 432);
  g.fillStyle = '#fff'; g.font = '800 84px "Hiragino Sans", "Noto Sans JP", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const chars = [...text];
  chars.forEach((ch, i) => g.fillText(ch, 64, 224 + (i - (chars.length - 1) / 2) * 96));
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.5; g.fillStyle = color; g.fillRect(0, 0, 128, 448);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The far city: a ring of tower silhouettes with lit windows on the horizon. */
function skylineRing(world) {
  const w = 2048, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const r = rng(77);
  const glow = g.createLinearGradient(0, 0, 0, h);
  glow.addColorStop(0, 'rgba(0,0,0,0)'); glow.addColorStop(0.6, 'rgba(120,60,140,.18)'); glow.addColorStop(1, 'rgba(255,140,120,.32)');
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  let x = 0;
  while (x < w) {
    const bw = 10 + r() * 40, bh = 30 + Math.pow(r(), 2) * 200;
    g.fillStyle = '#0a0b14'; g.fillRect(x, h - bh, bw, bh);
    for (let wy = h - bh + 4; wy < h - 4; wy += 6) for (let wx = x + 2; wx < x + bw - 2; wx += 4) {
      if (r() < 0.22) { g.fillStyle = r() < 0.6 ? 'rgba(255,200,140,.8)' : 'rgba(160,210,255,.8)'; g.fillRect(wx, wy, 2, 2); }
    }
    x += bw + r() * 4;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  const geo = new THREE.CylinderGeometry(2200, 2200, 420, 64, 1, true); geo.translate(0, 190, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, color: new THREE.Color(1.3, 1.3, 1.3) }));
  m.renderOrder = -9; m.frustumCulled = false;
  world.group.add(m);
  world.updaters.push((dt, time, cam) => { m.position.x = cam.position.x; m.position.z = cam.position.z; });
}

/** Lines of white and red lights sliding along the streets far below the expressway. */
function streetTraffic(world, x0, x1, z0, z1, r, q) {
  const count = q >= 2 ? 600 : 260;
  const geo = new THREE.PlaneGeometry(0.9, 2.6); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.frustumCulled = false;
  const cars = [];
  const streets = [];
  for (let x = x0; x < x1; x += 160 + r() * 80) streets.push({ axis: 'z', at: x });
  for (let z = z0; z < z1; z += 160 + r() * 80) streets.push({ axis: 'x', at: z });
  for (let i = 0; i < count; i++) {
    const st = streets[Math.floor(r() * streets.length)];
    const dir = r() < 0.5 ? 1 : -1;
    cars.push({ st, dir, p: r(), v: (12 + r() * 10) / (st.axis === 'z' ? z1 - z0 : x1 - x0) });
    m.setColorAt(i, dir > 0 ? new THREE.Color(3, 2.7, 2.2) : new THREE.Color(2.6, 0.15, 0.1));
  }
  m.instanceColor.needsUpdate = true;
  const o = new THREE.Object3D();
  world.group.add(m);
  world.updaters.push((dt) => {
    for (let i = 0; i < count; i++) {
      const c = cars[i];
      c.p = (c.p + c.v * dt * c.dir + 1) % 1;
      const lane = c.dir * 3;
      if (c.st.axis === 'z') { o.position.set(c.st.at + lane, 0.1, z0 + (z1 - z0) * c.p); o.rotation.y = 0; }
      else { o.position.set(x0 + (x1 - x0) * c.p, 0.1, c.st.at + lane); o.rotation.y = Math.PI / 2; }
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
}
