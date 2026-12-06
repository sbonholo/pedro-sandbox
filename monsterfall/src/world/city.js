// The Fallen City: Mission 1's streets from the drop pod to the foot of the fortress stair.
// Builds the scenery (merged per zone), the collision world, and the lists the mission script uses.
import * as THREE from '../three.js';
import * as G from '../gfx/geo.js';
import * as P from './props.js';
import { World } from './collide.js';
import { rng, fbm3, noise2 } from '../core/util.js';
import { Z } from '../core/config.js';
import { buildFortress } from './fortress.js';

const D2R = Math.PI / 180;
export const zoneOf = (z) => (z < 110 ? 0 : z < 190 ? 1 : z < 290 ? 2 : z < 367 ? 3 : 4);

// A tessellated ground rectangle with world-space UVs and a noise tint, so big surfaces never look tiled.
export function groundRect(x0, x1, z0, z1, y, uvS, colFn, cell = 2.5) {
  const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell));
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv, col = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); uv.setXY(i, x * uvS, z * uvS); const c = colFn ? colFn(x, z) : 1; if (Array.isArray(c)) col.setXYZ(i, c[0], c[1], c[2]); else col.setXYZ(i, c, c, c); }
  g.setAttribute('color', col);
  return G.fin(g);
}

export function buildCity(gfx, mats, fx) {
  const r = rng(20261205), W = new World(), root = new THREE.Group(); root.name = 'city'; gfx.scene.add(root);
  W.heightFn = (x, z) => (z < 296 ? 0 : z < 340 ? ((z - 296) / 44) * 6 : 6);
  const M = Object.assign({}, mats.m);
  M.glowBlue = mats.glow(0x2f9cff, 2.6); M.glowWarm = mats.glow(0xffc27a, 2.2); M.glowCool = mats.glow(0xbfd8ff, 2.4);
  // Corruption crystals: dark glass that burns at the tip. The glow follows the vertex colour (see tipGlow).
  M.crystal = new THREE.MeshStandardMaterial({ color: 0x3a0a10, emissive: new THREE.Color(1.0, 0.06, 0.10), emissiveIntensity: 2.4, roughness: 0.12, metalness: 0.35, flatShading: true, vertexColors: true });
  M.crystal.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb * vColor.rgb;'); };
  const tipGlow = (g, h) => { const f = G.fin(g), p = f.attributes.position, c = f.attributes.color; for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) / h)), v = 0.16 + 0.84 * k * k; c.setXYZ(i, v, v, v); } return f; };
  M.corrupt = mats.std('rock', { vertexColors: true, emissive: new THREE.Color(1.0, 0.16, 0.22), emissiveIntensity: 1.5 });
  M.paint = new THREE.MeshStandardMaterial({ map: P.paintAtlas(), transparent: true, depthWrite: false, roughness: 0.55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const signTex = P.signAtlas();

  const zb = [0, 1, 2, 3, 4, 5].map(() => new G.Batch()); const gb = [0, 1, 2, 3, 4].map(() => new G.Batch());   // scenery / ground per zone
  const B = (z) => zb[zoneOf(z)], GB = (z) => gb[zoneOf(z)];
  const L = { W, root, fires: [], signs: [], caches: [], gates: {}, lamps: [], anim: [], spawn: {}, M };

  // ------------------------------------------------------------ ground
  const asp = (x, z) => { const n = fbm3(x * 0.07, 0, z * 0.07, 3), lane = 1 + 0.10 * Math.cos(x * 0.57) * (Math.abs(x) < 11 ? 1 : 0); return (0.72 + 0.5 * n) * lane * (Math.abs(Math.abs(x) - 10.4) < 0.7 ? 0.7 : 1); };
  const conc = (k) => (x, z) => { const n = fbm3(x * 0.09 + 9, 0, z * 0.09, 3); return [k * (0.75 + 0.5 * n), k * (0.75 + 0.5 * n), k * (0.78 + 0.5 * n)]; };
  GB(0).add('asphalt', groundRect(-11, 11, -26, 110, 0, 1 / 6, asp));
  GB(120).add('asphalt', groundRect(-11, 11, 110, 190, 0, 1 / 6, asp));
  GB(200).add('asphalt', groundRect(-11, 11, 190, 296, 0, 1 / 6, asp));
  for (const s of [-1, 1]) {
    const a = s < 0 ? -30 : 11, b = s < 0 ? -11 : 30;
    GB(250).add('asphalt', groundRect(a, b, 216, 288, 0, 1 / 6, asp));
    // pavements with kerbs
    for (const [z0, z1] of [[-26, 110], [190, 216], [288, 296]]) {
      const x0 = s < 0 ? -15.6 : 11, x1 = s < 0 ? -11 : 15.6;
      GB(z0 + 1).add('concrete', groundRect(x0, x1, z0, z1, 0.18, 1 / 4, conc(0.85)));
      B(z0 + 1).add('concrete', G.boxUV(G.box(0.3, 0.2, z1 - z0).translate(s * 11.05, 0.09, (z0 + z1) / 2), 0.25), 0.62);
      W.raise(x0, x1, z0, z1, 0.18);
    }
    GB(150).add('concrete', groundRect(s < 0 ? -34.5 : 11, s < 0 ? -11 : 34.5, 110, 190, 0.02, 1 / 4, conc(0.72)));
  }
  // road paint
  const dec = (rect, w, l, x, z, ry = 0) => GB(z).add('paint', G.xf(P.decalQuad(rect, w, l), [x, 0.012, z], [0, ry, 0]));
  for (let z = -16; z < 292; z += 9) { if (z > 110 && z < 190 && Math.abs(z - 150) < 14) continue; dec(P.PAINT.dash, 0.28, 3.4, 0, z); }
  for (const z of [22, 104, 196, 212]) dec(P.PAINT.cross, 5.2, 21, 0, z, 90);
  dec(P.PAINT.arrow, 1.9, 3.4, -5.4, 30, 180); dec(P.PAINT.arrow, 1.9, 3.4, 5.4, 78, 0); dec(P.PAINT.sector, 7, 2.2, -5.3, 12, 180); dec(P.PAINT.evac, 5.4, 2.0, -5.3, 60, 180);
  for (let i = 0; i < 46; i++) { const z = -20 + r() * 310, x = (r() - 0.5) * (z > 216 && z < 288 ? 54 : 20); const s = 2 + r() * 5.5; dec(P.PAINT.scorch, s, s, x, z, r() * 360); }

  // ------------------------------------------------------------ walls of the playable corridor
  const wl = (xa, za, xb, zb) => W.wall(xa, za, xb, zb, 1.0);
  for (const s of [-1, 1]) {
    wl(s * 15.9, -27, s * 15.9, 110); wl(s * 15.9, 110, s * 34.8, 110); wl(s * 34.8, 110, s * 34.8, 190); wl(s * 34.8, 190, s * 15.9, 190);
    wl(s * 15.9, 190, s * 15.9, 216); wl(s * 15.9, 216, s * 30.4, 216); wl(s * 30.4, 216, s * 30.4, 288); wl(s * 30.4, 288, s * 15.4, 288); wl(s * 15.4, 288, s * 15.4, 340);
  }
  wl(-16, -24.5, 16, -24.5);

  // ------------------------------------------------------------ towers lining the corridor
  let seed = 100;
  const lot = (x, z, w, d, h, front, ruin, style) => {
    P.put(B(z), P.tower({ w, d, h, front, ruin, style: style || (r() < 0.5 ? 'A' : 'B'), seed: seed++ }), x, 0, z);
    W.box(x, z, w / 2 + 0.4, d / 2 + 0.4);
  };
  const bays = (a, b) => (a + Math.floor(r() * (b - a + 1))) * 3.4;
  // side = +1 (x > 0) or -1; a row of lots along z with fronts on the line x = side * x0
  const rowZ = (side, x0, z0, z1, hMin, hMax, ruinP) => { let z = z0; while (z < z1 - 8) { const w = Math.min(bays(5, 8), z1 - z), d = bays(5, 8), h = hMin + r() * (hMax - hMin); lot(side * (x0 + d / 2 + 0.6), z + w / 2, d, w, h, side > 0 ? 1 : 0, r() < ruinP ? 0.35 + r() * 0.65 : 0); z += w + (r() < 0.3 ? 2.2 : 0.6); } };
  // a row of lots along x with fronts on the line z = z0, extending towards dir (+1 north, -1 south)
  const rowX = (dir, z0, x0, x1, hMin, hMax, ruinP) => { let x = x0; while (x < x1 - 8) { const w = Math.min(bays(5, 8), x1 - x), d = bays(5, 7), h = hMin + r() * (hMax - hMin); lot(x + w / 2, z0 + dir * (d / 2 + 0.6), w, d, h, dir > 0 ? 3 : 2, r() < ruinP ? 0.35 + r() * 0.65 : 0); x += w + 0.6; } };
  for (const s of [-1, 1]) {
    rowZ(s, 16, -46, 110, 46, 118, 0.6); rowZ(s, 35, 110, 190, 40, 96, 0.55); rowZ(s, 16, 190, 216, 50, 100, 0.7); rowZ(s, 30.6, 216, 288, 34, 84, 0.9);
    const a = s < 0 ? -34 : 17, b = s < 0 ? -17 : 34;
    rowX(-1, 110, a, b, 30, 70, 0.5); rowX(1, 190, a, b, 44, 90, 0.6);
    rowX(-1, 216, s < 0 ? -30 : 17, s < 0 ? -17 : 30, 30, 60, 0.9); rowX(1, 288, s < 0 ? -52 : 16.5, s < 0 ? -16.5 : 52, 26, 50, 1);
  }
  rowX(-1, -26, -30, 30, 60, 120, 0.5);
  // skyline: towers far beyond the playable streets, for depth and parallax
  for (let i = 0; i < 120; i++) {
    const side = r() < 0.5 ? -1 : 1, x = side * (64 + r() * 300), z = -190 + r() * 560; if (z > 330 && Math.abs(x) < 190) continue;
    P.put(zb[5], P.tower({ w: bays(6, 11), d: bays(6, 11), h: 60 + r() * r() * 210, far: true, ruin: r() < 0.6 ? 0.3 + r() * 0.7 : 0, style: r() < 0.5 ? 'A' : 'B', seed: seed++ }), x, -1, z);
  }
  for (let i = 0; i < 22; i++) P.put(zb[5], P.tower({ w: bays(7, 12), d: bays(6, 9), h: 70 + r() * 150, far: true, ruin: r() < 0.5 ? 0.5 : 0, style: 'A', seed: seed++ }), -280 + i * 26 + r() * 8, -1, -110 - r() * 120);

  // ------------------------------------------------------------ instanced rubble
  const rocks = [0, 1, 2].map((i) => new G.Inst(G.boxUV(G.rock(1, 1, 7 + i * 3, 0.42, 1.6, false), 0.35), M.concrete, { colors: true }));
  const slabG = new G.Inst(G.boxUV(G.rbox(1, 0.16, 0.7, 0.02, 1), 0.5), M.concrete, { colors: true });
  const bits = new G.Inst(G.fin(G.box(1, 0.04, 0.6)), M.concrete, { colors: true, cast: false });
  const rubble = (x, z, rad, n, big, solid = true) => {
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * rad, s = big * (0.25 + r() * 0.75) * (1 - (d / rad) * 0.5), v = 0.35 + r() * 0.45;
      rocks[i % 3].add([x + Math.cos(a) * d, s * 0.28 + (1 - d / rad) * rad * 0.22, z + Math.sin(a) * d], [r() * 360, r() * 360, r() * 360], [s, s * (0.5 + r() * 0.4), s * (0.7 + r() * 0.5)], [v, v, v * 1.02]);
      if (i % 3 === 0) slabG.add([x + Math.cos(a) * d * 1.1, 0.2 + r() * rad * 0.3, z + Math.sin(a) * d * 1.1], [(r() - 0.5) * 80, r() * 360, (r() - 0.5) * 80], [1.2 + r() * 3 * big, 1 + r(), 1 + r() * 2.5], [v * 0.9, v * 0.9, v * 0.9]);
    }
    if (solid && rad > 1.6) W.circle(x, z, rad * 0.7, rad * 0.5);
  };
  for (let i = 0; i < 520; i++) { const z = -22 + r() * 316, hw = z > 216 && z < 288 ? 29 : z > 110 && z < 190 ? 33 : 15; const v = 0.3 + r() * 0.5; bits.add([(r() - 0.5) * 2 * hw, 0.03 + (Math.abs(z) > 0 ? 0 : 0), z], [0, r() * 360, 0], [0.15 + r() * 0.55, 1 + r() * 2, 0.2 + r() * 0.7], [v, v, v]); }

  // ------------------------------------------------------------ helpers for props
  const veh = (kind, x, z, ry, c, rz = 0, fire = 0) => {
    const parts = kind === 'bus' ? P.bus(c || P.paint(r)) : kind === 'apc' ? P.apc() : P.car(c || P.paint(r));
    P.put(B(z), parts, x, rz ? (kind === 'bus' ? 1.3 : 0.9) : 0, z, ry, 1, rz);
    if (kind === 'bus') W.box(x, z, 5.6, rz ? 1.6 : 1.4, ry * D2R, rz ? 2.7 : 3.4); else if (kind === 'apc') W.box(x, z, 3.3, 1.45, ry * D2R, 2.1); else W.box(x, z, 2.25, 1.0, ry * D2R, rz ? 1.9 : 1.42);
    if (fire) L.fires.push(fx.fire(new THREE.Vector3(x, kind === 'car' ? 1.0 : 1.6, z), fire));
  };
  const lampAt = (x, z, ry, lit = 0, bent = 0) => {
    P.put(B(z), P.lamp(bent), x, 0.18, z, ry); W.circle(x, z, 0.2);
    if (lit && !bent) {
      const hx = x + Math.cos(ry * D2R) * 1.9, hz = z - Math.sin(ry * D2R) * 1.9;
      B(z).add('glowCool', G.xf(G.box(0.86, 0.04, 0.24), [hx, 7.5, hz], [0, ry, 0]));
      const gl = fx.glow(0x9fc4ff, 13, 0.32); gl.position.set(hx, 0.05, hz); root.add(gl);
      L.lamps.push({ src: fx.source(new THREE.Vector3(hx, 6.6, hz), 0xa9c8ff, 85, 17, lit > 1 ? 0.7 : 0.08), gl });
    }
  };
  const treeAt = (x, z, h = 6) => { P.put(B(z), P.planter(3.2), x, 0.18, z, 90); P.put(B(z), P.tree(Math.floor(r() * 1e5), h), x, 0.8, z, r() * 360); W.box(x, z, 0.75, 1.7, 0, 0.9); W.circle(x, z, 0.3); };
  // A lit sign panel. i = index into P.SIGNS; w,h in metres; the panel faces +Z before ry is applied.
  const sign = (i, x, y, z, ry, w = 4.6, flicker = 0) => {
    const g = new THREE.PlaneGeometry(w, w / 2), uv = g.attributes.uv, u0 = (i % 2) * 0.5, v1 = 1 - Math.floor(i / 2) * 0.25;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * 0.5, v1 - 0.25 + uv.getY(k) * 0.25);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: signTex, color: new THREE.Color(2.2, 2.2, 2.2), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry * D2R; root.add(m);
    B(z).add('tech', G.xf(G.boxUV(G.rbox(w + 0.3, w / 2 + 0.3, 0.22, 0.04, 1), 1.2), [x, y, z], [0, ry, 0]).translate(-Math.sin(ry * D2R) * 0.13, 0, -Math.cos(ry * D2R) * 0.13), 0.55);
    L.signs.push({ m, flicker, seed: r() * 10 });
    return m;
  };
  const crystals = (x, z, n, s, y = 0) => {
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = r() * s * 1.3, h = s * (0.6 + r() * 1.8), w = s * (0.12 + r() * 0.16);
      B(z).add('crystal', G.xf(tipGlow(G.cyl(0, w, h, 5, false).translate(0, h / 2, 0), h), [x + Math.cos(a) * d, y - 0.1, z + Math.sin(a) * d], [(r() - 0.5) * 55, r() * 360, (r() - 0.5) * 55]));
    }
  };
  const gate = (name, z, width = 31.6, x = 0, y = 0) => {
    const m = fx.wall(width, 9); m.position.set(x, y, z); root.add(m);
    const c = W.wall(x - width / 2, z, x + width / 2, z, 0.8); c.on = false; c.soft = true;
    L.gates[name] = { m, c, on: false };
  };
  const cacheAt = (id, x, z, ry, y = 0) => {
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry * D2R; root.add(grp);
    const b = new G.Batch(); P.put(b, P.cache(), 0, 0, 0); for (const m of b.meshes(M)) grp.add(m);
    const gl = fx.glow(0x2f9cff, 5, 0.5); gl.position.set(x, y + 0.05, z); root.add(gl);
    W.box(x, z, 0.8, 0.5, ry * D2R, y + 1.0);
    L.caches.push({ id, pos: new THREE.Vector3(x, y, z), grp, gl, open: false, src: fx.source(new THREE.Vector3(x, y + 1.3, z), 0x2f9cff, 26, 8, 0.1) });
  };
  const fireAt = (x, y, z, s, o) => { const f = fx.fire(new THREE.Vector3(x, y, z), s, o); L.fires.push(f); return f; };

  // ------------------------------------------------------------ zone 0: drop site and the Avenue of Dawn
  P.put(B(-9), P.dropPod(), 2.6, -0.5, -9, 30, 1, 14, -8); W.circle(2.6, -9, 1.5);
  rubble(2.6, -9, 3.4, 16, 0.9, false); dec(P.PAINT.scorch, 11, 11, 2.6, -9);
  fireAt(5.2, 0.1, -10.5, 0.7); fireAt(-0.5, 0.1, -7.2, 0.5, { smoke: false });
  rubble(0, -21.5, 9, 60, 2.4, false); rubble(-9, -20, 5, 26, 2.0, false); rubble(9, -21, 5, 26, 2.0, false);
  veh('bus', -3, -17.5, 8, [0.42, 0.40, 0.36], 78);
  veh('car', -6.2, 13, 14); veh('car', 5.4, 25, -76, [0.045, 0.04, 0.038], 0, 1.3); veh('car', -3.6, 37, 168); veh('car', 7.6, 46, 22);
  veh('car', -7.9, 31, 92, null, 0); veh('car', 2.2, 4.5, -18, [0.045, 0.04, 0.038]); veh('bus', -1.5, 59, 63); veh('car', 6.5, 70, -8); veh('car', -5.2, 76, 184, null, 172);
  veh('apc', 5.6, 88, 12); veh('car', -8.2, 97, 82);
  for (let i = 0; i < 6; i++) { const x = -9.5 + i * 2.9 + (i > 2 ? 2.4 : 0); P.put(B(86), P.barrier(), x, 0, 86 + (r() - 0.5) * 0.6, (r() - 0.5) * 14); W.box(x, 86, 1.5, 0.32, 0, 0.86); }
  for (const [x, z] of [[-9.2, 88.4], [-8.5, 89.2], [9.6, 90.2]]) { P.put(B(z), P.barrel(), x, 0, z); W.circle(x, z, 0.32, 0.92); }
  fireAt(-9.2, 0.95, 88.4, 0.55, { smoke: false }); fireAt(9.6, 0.95, 90.2, 0.55, { smoke: false });
  for (const [x, z, s] of [[-7.5, 84, 1.1], [8.4, 84.6, 0.9], [-6.6, 84.3, 0.8]]) { P.put(B(z), P.crate(s), x, 0, z, r() * 40); W.box(x, z, s / 2, s / 2, 0, s); }
  rubble(-10.5, 55, 5.2, 34, 2.2); rubble(10.8, 34, 2.4, 10, 1.0); rubble(-11, 16, 2, 8, 0.9); rubble(9.5, 101, 3, 14, 1.3);
  fireAt(-11.5, 0.9, 53, 1.6);
  for (let z = -2, i = 0; z < 108; z += 22, i++) lampAt(i % 2 ? 12.4 : -12.4, z, i % 2 ? 180 : 0, i === 0 ? 1 : i === 2 ? 2 : i === 4 ? 1 : 0, i === 3 ? 0.11 : 0);
  for (const z of [9, 31, 53, 75, 97]) { if (z !== 53) treeAt(-13.6, z + 2, 5 + r() * 2.5); treeAt(13.6, z - 4, 5 + r() * 2.5); }
  P.put(B(41), P.shelter(), 13.2, 0.18, 41, -90); W.box(13.8, 41, 0.5, 2.2, 0, 2.6);
  sign(3, 12.4, 8.6, 18, 180, 5.4); sign(4, -12.6, 7.4, 36, 180, 5.0, 1); sign(1, 12.3, 9.4, 64, 180, 5.6, 0.3); sign(2, -12.6, 8.0, 92, 180, 5.0, 0.5); sign(7, 13.5, 5.2, 4, 180, 3.2);
  // overhead gantry
  for (const s of [-1, 1]) { B(44).add('titanium', G.fin(G.cyl(0.16, 0.2, 8.2, 8).translate(s * 11.6, 4.3, 44)), 0.25); W.circle(s * 11.6, 44, 0.3); }
  B(44).add('titanium', G.xf(G.fin(G.box(23.6, 0.3, 0.3)), [0, 8.3, 44], [0, 0, -1.5]), 0.25);
  sign(0, -4.2, 7.3, 43.8, 180, 6.2); sign(1, 5.0, 7.1, 43.8, 180, 5.4, 0.25);
  gate('g1a', 50); gate('g1b', 108.6);

  // ------------------------------------------------------------ zone 1: Transit Plaza
  P.put(B(150), P.statue(), 0, 0.4, 150, 180); W.circle(0, 150, 3.4, 2.9);
  B(150).add('concrete', G.uvScale(G.fin(G.cyl(7.2, 7.4, 0.42, 28).translate(0, 0.21, 150)), 6, 0.2), 0.7); W.circle(0, 150, 7.3, 0.42);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.5; P.put(B(150), P.tree(900 + i, 4.5), Math.cos(a) * 5.6, 0.4, 150 + Math.sin(a) * 5.6, i * 50); }
  // monorail viaduct across the north of the plaza, with a fallen car
  for (const x of [-23, 23]) { B(172).add('concrete', G.uvScale(G.fin(G.cyl(1.5, 1.9, 13.4, 14).translate(x, 6.7, 172)), 3, 3), 0.8); B(172).add('concrete', G.boxUV(G.rbox(5.4, 1.2, 3.4, 0.1).translate(x, 13.8, 172), 0.25), 0.8); W.circle(x, 172, 1.9); }
  B(172).add('concrete', G.boxUV(G.box(28, 1.5, 2.4).translate(-21, 15.1, 172), 0.25), 0.7); B(172).add('concrete', G.xf(G.boxUV(G.box(26, 1.5, 2.4), 0.25), [20, 13.2, 172.6], [0, 4, -9]), 0.7);
  P.put(B(168), P.bus([0.62, 0.64, 0.66]), 7.5, 2.2, 167.5, 12, 1.25, 0, 24); W.box(7.5, 167.5, 6.4, 1.9, 12 * D2R, 4.5);
  rubble(13, 170, 4, 26, 1.8); fireAt(3.2, 0.6, 169.4, 1.2);
  veh('car', -19, 128, 40); veh('car', -24, 139, 95, [0.55, 0.40, 0.07]); veh('car', 21, 124, -30, [0.55, 0.40, 0.07]); veh('car', 26, 158, 80, [0.045, 0.04, 0.038], 0, 1.1); veh('apc', -22, 162, -64);
  for (const [x, z] of [[-30, 118], [30, 118], [-30, 182], [30, 182], [-30, 150], [30, 146]]) treeAt(x, z, 5.5);
  for (const [x, z, ry, lit] of [[-12.6, 114, 0, 1], [12.6, 132, 180, 0], [-31, 134, 0, 2], [31, 166, 180, 1], [-12.6, 186, 0, 0], [12.6, 186, 180, 1]]) lampAt(x, z, ry, lit);
  P.put(B(128), P.shelter(), 31.5, 0.02, 128, -90); P.put(B(176), P.shelter(), -31.5, 0.02, 176, 90);
  sign(0, 0, 11.6, 171.2, 180, 8); sign(5, 34.2, 6.5, 150, -90, 6, 0.4); sign(4, -34.2, 7.5, 126, 90, 5.4, 0.8); sign(6, -34.2, 9, 160, 90, 6.4);
  rubble(-27, 176, 3.2, 16, 1.4); rubble(24, 114, 2.6, 12, 1.2); rubble(-16, 150, 1.8, 7, 0.8, false);
  cacheAt('blaster', -5.5, 119.5, 20);
  gate('g2a', 110.6); gate('g2b', 189.4);

  // ------------------------------------------------------------ zone 2: the corrupted approach and Portal Square
  for (let i = 0; i < 9; i++) crystals((r() - 0.5) * 24, 192 + r() * 24, 3 + Math.floor(r() * 3), 0.5 + r() * 0.5);
  veh('apc', -6.5, 201, 96); veh('car', 6.8, 206, 30, [0.045, 0.04, 0.038], 0, 1.0); veh('car', 8.2, 196, -12);
  lampAt(-12.4, 198, 0, 2); lampAt(12.4, 210, 180, 0, 0.12);
  const PZ = Z.portal + 17;      // portal stands at the north end of the square
  L.portalPos = new THREE.Vector3(0, 0, PZ);
  // corrupted ground: slabs of glowing rock spreading from the portal
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.283, d = 3 + r() * r() * 26, x = Math.cos(a) * d, z = PZ - 6 + Math.sin(a) * d * 0.9; if (Math.abs(x) > 28 || z < 218 || z > 286) continue;
    const s = 1.2 + r() * 3.2 * (1 - d / 36);
    B(z).add('corrupt', G.xf(G.boxUV(G.rock(1, 2, 40 + i, 0.25, 1.4), 0.45), [x, -0.02, z], [0, r() * 360, 0], [s, 0.10 + r() * 0.1, s * (0.6 + r() * 0.5)]), 0.9);
    if (r() < 0.5) crystals(x, z, 2 + Math.floor(r() * 4), 0.5 + r() * 0.9 * (1 - d / 40));
  }
  // the gate itself: two horned pylons of fused rock that meet over a tear in the air
  const horn = (s) => G.fin(G.tube([[s * 6.6, -0.6, 0.4], [s * 7.0, 3.2, 0], [s * 6.2, 7.4, -0.2], [s * 4.0, 10.6, 0], [s * 1.2, 12.0, 0.3], [s * -0.5, 11.2, 0.6]], [1.25, 1.1, 0.9, 0.62, 0.34, 0.05], 9, 20));
  const pg = new G.Batch();
  for (const s of [-1, 1]) {
    pg.add('corrupt', G.boxUV(G.lumpy(horn(s), 0.22, 0.9, s * 3), 0.4), 1);
    pg.add('corrupt', G.boxUV(G.lumpy(G.fin(G.tube([[s * 8.6, -0.5, -1.2], [s * 8.2, 2.6, -0.6], [s * 7.0, 5.2, -0.2]], [0.8, 0.55, 0.06], 7, 10)), 0.14, 1.2, s), 0.4), 1);
    for (let k = 0; k < 5; k++) { const h = 1.4 + r() * 2.2; pg.add('crystal', G.xf(tipGlow(G.cyl(0, 0.22 + r() * 0.2, h, 5).translate(0, h / 2, 0), h), [s * (6.8 - k * 0.5), 2 + k * 1.9, (r() - 0.5) * 0.6], [(r() - 0.5) * 60, r() * 360, s * (50 + r() * 40)])); }
  }
  const portal = new THREE.Group(); portal.position.copy(L.portalPos); for (const m of pg.meshes(M)) portal.add(m);
  const disc = fx.portalDisc(5.9); disc.position.set(0, 5.6, 0); portal.add(disc); root.add(portal);
  const pglow = fx.glow(0xff1830, 34, 0.8); pglow.position.set(0, 0.06, PZ - 2); root.add(pglow);
  L.portal = { group: portal, disc, glow: pglow, open: 1, src: fx.source(new THREE.Vector3(0, 5.5, PZ - 2.5), 0xff1a35, 520, 42, 0.25) };
  W.circle(-6.8, PZ, 1.5); W.circle(6.8, PZ, 1.5); L.portalCol = W.wall(-5.4, PZ, 5.4, PZ, 1.0); L.portalCol.soft = true;
  rubble(-9.5, PZ + 1, 3, 18, 1.5, false); rubble(9.5, PZ + 1, 3, 18, 1.5, false);
  for (let i = 0; i < 16; i++) { const a = -0.2 + (i / 15) * (Math.PI + 0.4); crystals(Math.cos(a) * (8.5 + r() * 2), PZ + 1 - Math.sin(a) * (7 + r() * 2.5) * 0.4, 3, 0.7 + r() * 0.8); }
  // the last stand: barricades and wrecks facing the portal
  for (let i = 0; i < 7; i++) { const x = -10 + i * 3.25; if (i === 3) continue; P.put(B(236), P.barrier(), x, 0, 236 + Math.sin(i * 1.7) * 0.8, (r() - 0.5) * 24); W.box(x, 236, 1.5, 0.34, 0, 0.86); }
  veh('apc', -19, 240, 30); veh('apc', 17, 232, 150); veh('car', 23, 252, 70, [0.045, 0.04, 0.038], 0, 1.2); veh('car', -24, 262, 110); veh('bus', -21, 276, 100, null, 80);
  for (const [x, z, s] of [[-13, 233, 1.2], [-14.2, 233.6, 0.9], [13.4, 239, 1.1], [20, 262, 1], [-9, 268, 1]]) { P.put(B(z), P.crate(s), x, 0, z, r() * 60); W.box(x, z, s / 2, s / 2, 0, s); }
  fireAt(-19.6, 2.2, 240.5, 1.3); fireAt(11, 0.3, 248, 0.8); fireAt(-25, 0.5, 281, 1.5); fireAt(26, 0.4, 224, 1.1);
  rubble(25, 278, 4.5, 30, 2); rubble(-26, 224, 4, 26, 1.8); rubble(0, 291.5, 2.2, 10, 1.0, false);
  for (const [x, z, ry, lit] of [[-28, 222, 0, 0], [28, 244, 180, 2], [-28, 270, 0, 0]]) lampAt(x, z, ry, lit, lit ? 0 : 0.1);
  sign(5, -30, 7, 246, 90, 6.4, 0.6); sign(2, 30, 8, 268, -90, 5.6, 0.9);
  cacheAt('launcher', 8.5, 221.5, -25);
  gate('g3a', 216.6); gate('g3b', 287.4, 30);

  // ------------------------------------------------------------ zones 3 and 4: stair, bridge, arena, fortress
  buildFortress({ gfx, mats, fx, L, W, M, B, GB, r, rubble, crystals, cacheAt, fireAt, gate, lampAt });

  // ------------------------------------------------------------ distant mountains (a dark ring behind the skyline)
  { const N = 96, pos = [], idx = []; for (let i = 0; i <= N; i++) { const a = (i / N) * 6.2832, R = 1250, h = 70 + 250 * Math.pow(noise2(Math.cos(a) * 2.3 + 5, Math.sin(a) * 2.3), 1.6) + 60 * noise2(a * 9, 3); pos.push(Math.cos(a) * R, -20, 260 + Math.sin(a) * R, Math.cos(a) * R, h, 260 + Math.sin(a) * R); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x030308, side: THREE.DoubleSide })); m.frustumCulled = false; root.add(m); }

  // ------------------------------------------------------------ assemble
  for (const b of gb) for (const m of b.meshes(M, { cast: false, layer: 1 })) root.add(m);
  zb.forEach((b, i) => { for (const m of b.meshes(M, { cast: i < 5 })) { if (m.name === 'paint') { m.castShadow = false; m.layers.set(1); m.renderOrder = 2; } root.add(m); } });
  for (const inst of [...rocks, slabG, bits]) { const m = inst.build(); if (m) root.add(m); }

  // encounter spawn rings (filled in by the mission script) and checkpoints
  L.checkpoints = [new THREE.Vector3(0, 0, 2), new THREE.Vector3(0, 0, 46), new THREE.Vector3(0, 0, 104), new THREE.Vector3(0, 0, 194), new THREE.Vector3(0, 0, 290), new THREE.Vector3(0, 6, 356), new THREE.Vector3(0, 6, 440)];

  L.update = (dt, t) => {
    for (const s of L.signs) { const f = s.flicker ? (Math.sin(t * 13 + s.seed) * Math.sin(t * 5.1 + s.seed * 3) > 0.55 - s.flicker * 0.5 ? 0.25 : 1) : 1; const k = 2.0 * f + 0.25 * Math.sin(t * 2 + s.seed); s.m.material.color.setRGB(k, k, k); }
    for (const l of L.lamps) l.gl.material.uniforms.uA.value = 0.3 * (l.src.flicker > 0.5 ? (Math.sin(t * 11 + l.src.seed) * Math.sin(t * 7.3 + l.src.seed * 2) > 0.2 ? 0.25 : 1) : 1);
    for (const k in L.gates) { const g = L.gates[k], u = g.m.material.uniforms.uOn; u.value += ((g.on ? 1 : 0) - u.value) * Math.min(1, dt * 5); g.m.visible = u.value > 0.01; }
    for (const c of L.caches) { c.gl.material.uniforms.uA.value = c.open ? 0 : 0.4 + 0.15 * Math.sin(t * 3); c.src.on = !c.open; }
    for (const a of L.anim) a(dt, t);
  };
  L.setGate = (name, on) => { const g = L.gates[name]; if (g) { g.on = on; g.c.on = on; } };
  return L;
}
