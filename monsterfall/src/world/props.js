// Model builders for the city: towers, wrecks, street furniture, rubble, trees, signs.
// Each builder returns a list of [material key, geometry, tint] in its own local space; put() places it.
import * as THREE from '../three.js';
import * as G from '../gfx/geo.js';
import { drawRune } from '../gfx/texgen.js';
import { rng } from '../core/util.js';

const BAY = 3.4, FLOOR = 3.6, TILE_U = 1 / (8 * BAY), TILE_V = 1 / (8 * FLOOR);

export function put(B, parts, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) {
  for (const [key, g, c] of parts) B.add(key, G.xf(g, [x, y, z], [rx, ry, rz], s), c);
}
const clone = (parts) => parts.map(([k, g, c]) => [k, g.clone(), c]);

// Window-grid UVs: 8 bays and 8 floors per texture tile, measured from the given origin.
function facadeUV(g, uOff = 0, vBase = 0, ox = 0, oz = 0) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, n = p.count, uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2);
  for (let i = 0; i < n; i += 3) {
    const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i);
    const ux = p.getX(i + 1) - ax, uy = p.getY(i + 1) - ay, uz = p.getZ(i + 1) - az, vx = p.getX(i + 2) - ax, vy = p.getY(i + 2) - ay, vz = p.getZ(i + 2) - az;
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      if (ny > nx && ny > nz) uv.setXY(i + k, 0.03, 0.03); else if (nx >= nz) uv.setXY(i + k, (z - oz) * TILE_U + uOff, (y + vBase) * TILE_V); else uv.setXY(i + k, (x - ox) * TILE_U + uOff, (y + vBase) * TILE_V);
    }
  }
  g.setAttribute('uv', uv); return g;
}

// A broken wall: flat at the bottom, stepped and torn along the top. Runs from x = 0 to w, heights ha -> hb at the ends.
function jagged(w, ha, hb, r, thick = 0.5) {
  const n = Math.max(3, Math.round(w / 1.7)), pts = [[0, 0], [w, 0]]; let y = hb;
  pts.push([w, Math.max(0.6, y)]);
  for (let i = n - 1; i >= 1; i--) {
    const x = (i / n) * w, base = ha + (hb - ha) * (i / n);
    const ny = Math.max(0.5, base + (r() - 0.5) * FLOOR * 2.2);
    if (r() < 0.6) { pts.push([x + r() * 0.3, Math.max(0.5, y)]); pts.push([x, ny]); } else pts.push([x + (r() - 0.5) * 0.5, ny]);
    y = ny;
  }
  pts.push([0, Math.max(0.6, ha)]);
  return G.plate(pts, thick, 0);
}

// One tower. o = { w, d, h, style 'A'|'B', ruin 0..1, far, front: 0 +x | 1 -x | 2 +z | 3 -z, seed }.  Origin: centre of the footprint at ground level.
export function tower(o) {
  const r = rng(o.seed || 1), out = [], key = o.style === 'B' ? 'facadeB' : 'facadeA';
  const w = o.w, d = o.d, podium = o.far ? 0 : 4.6;
  const v = 0.74 + r() * 0.36, tintF = o.style === 'B' ? [v * 0.86, v * 0.98, v * 1.08] : [v * 1.04, v, v * 0.95];
  const tintC = [0.42 * v + 0.2, 0.42 * v + 0.2, 0.42 * v + 0.21];
  const ruined = o.ruin > 0.01, hBody = ruined ? o.h * (1 - 0.42 * o.ruin) : o.h, crownH = o.h - hBody;
  const uOff = Math.floor(r() * 8) / 8, vOff = Math.floor(r() * 8) * FLOOR;
  // body
  const body = facadeUV(G.box(w, hBody - podium, d).translate(0, podium + (hBody - podium) / 2, 0), uOff, vOff - podium, -w / 2, -d / 2);
  out.push([key, body, tintF]);
  if (!o.far) {
    out.push(['concrete', G.boxUV(G.box(w + 0.7, podium, d + 0.7).translate(0, podium / 2, 0), 0.25), [tintC[0] * 0.8, tintC[1] * 0.8, tintC[2] * 0.82]]);
    out.push(['concrete', G.boxUV(G.box(w + 1.1, 0.45, d + 1.1).translate(0, podium + 0.22, 0), 0.25), tintC]);
    // shop fronts on the street side
    const alongX = o.front >= 2, len = alongX ? w : d, n = Math.max(1, Math.floor(len / 6.8)), sgn = o.front % 2 === 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n * len - len / 2, gw = len / n - 1.3;
      const g = G.box(alongX ? gw : 0.12, 3.1, alongX ? 0.12 : gw);
      if (alongX) g.translate(t, 1.9, sgn * (d / 2 + 0.36)); else g.translate(sgn * (w / 2 + 0.36), 1.9, t);
      out.push([r() < 0.25 ? 'black' : 'glass', G.fin(g), null]);
    }
    // pilasters and ledges give the flat front some relief and shadow
    const fin = (x, z, hh) => out.push(['concrete', G.boxUV(G.box(0.62, hh, 0.62).translate(x, podium + hh / 2, z), 0.25), tintC]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) fin(sx * (w / 2), sz * (d / 2), hBody - podium + (ruined ? r() * crownH * 0.5 : 0.6));
    const every = 2 + Math.floor(r() * 3), nb = Math.round(w / BAY), nd = Math.round(d / BAY);
    for (let i = every; i < nb; i += every) for (const sz of [-1, 1]) fin(-w / 2 + i * BAY, sz * (d / 2 + 0.08), hBody - podium - r() * (ruined ? 6 : 0));
    for (let i = every; i < nd; i += every) for (const sx of [-1, 1]) fin(sx * (w / 2 + 0.08), -d / 2 + i * BAY, hBody - podium - r() * (ruined ? 6 : 0));
    for (let y = podium + 8 * FLOOR; y < hBody - 4; y += 8 * FLOOR) out.push(['concrete', G.boxUV(G.box(w + 0.9, 0.5, d + 0.9).translate(0, y, 0), 0.25), tintC]);
  }
  if (!ruined) {
    out.push(['concrete', G.boxUV(G.box(w + 0.5, 0.9, d + 0.5).translate(0, o.h + 0.2, 0), 0.25), tintC]);
    if (!o.far) {
      for (let i = 0; i < 3; i++) out.push(['rust', G.boxUV(G.rbox(2 + r() * 2.5, 1.2 + r() * 1.4, 2 + r() * 2, 0.08).translate((r() - 0.5) * (w - 5), o.h + 1.2, (r() - 0.5) * (d - 5)), 0.5), [0.3, 0.3, 0.32]]);
      out.push(['titanium', G.fin(G.cyl(0.05, 0.09, 9 + r() * 8, 6).translate((r() - 0.5) * (w - 4), o.h + 5, (r() - 0.5) * (d - 4))), 0.25]);
    }
  } else {
    // torn crown: four broken walls, loose floor slabs and columns
    const c = [0, 1, 2, 3].map(() => crownH * (0.15 + r() * 0.95)); const low = Math.floor(r() * 4); c[low] = crownH * 0.08;
    const sides = [[w, -w / 2, d / 2, 0], [d, w / 2, d / 2, 90], [w, w / 2, -d / 2, 180], [d, -w / 2, -d / 2, 270]];
    sides.forEach(([len, x, z, ry], k) => {
      const g = facadeUV(jagged(len, c[k], c[(k + 1) % 4], r, 0.5), uOff + k * 0.125, vOff + hBody - podium, 0, 0);
      out.push([key, G.xf(g, [x, hBody, z], [0, ry, 0]), tintF]);
    });
    if (!o.far) {
      for (let f = 0; f < Math.min(6, Math.floor(crownH / FLOOR)); f++) {
        const sw = w * (0.35 + r() * 0.55), sd = d * (0.35 + r() * 0.55);
        out.push(['concrete', G.boxUV(G.box(sw, 0.35, sd).translate((r() - 0.5) * (w - sw), hBody + f * FLOOR + 0.1, (r() - 0.5) * (d - sd)), 0.25), [tintC[0] * 0.7, tintC[1] * 0.7, tintC[2] * 0.7]]);
        for (let k = 0; k < 4; k++) if (r() < 0.6) out.push(['concrete', G.boxUV(G.box(0.55, FLOOR, 0.55).translate((r() - 0.5) * (w - 3), hBody + f * FLOOR + FLOOR / 2, (r() - 0.5) * (d - 3)), 0.25), tintC]);
      }
      for (let k = 0; k < 5; k++) out.push(['rust', G.xf(G.boxUV(G.box(0.22, 5 + r() * 7, 0.22), 0.5), [(r() - 0.5) * w, hBody + 1 + r() * crownH * 0.6, (r() - 0.5) * d], [(r() - 0.5) * 110, r() * 180, (r() - 0.5) * 110]), [0.2, 0.14, 0.11]]);
    }
  }
  return out;
}

// ---------------------------------------------------------------- vehicles
const PAINTS = [[0.50, 0.50, 0.52], [0.10, 0.12, 0.19], [0.36, 0.07, 0.05], [0.55, 0.40, 0.07], [0.72, 0.72, 0.70], [0.055, 0.055, 0.06], [0.16, 0.26, 0.22], [0.045, 0.04, 0.038]];
export const paint = (r) => PAINTS[Math.floor(r() * PAINTS.length)];
let _car = null, _bus = null, _apc = null;
export function car(c) {
  if (!_car) {
    const body = G.boxUV(G.crease(G.plate([[-2.2, 0.32], [-2.25, 0.72], [-1.55, 0.86], [-0.85, 1.36], [0.55, 1.40], [1.25, 0.96], [2.1, 0.84], [2.25, 0.6], [2.2, 0.32]], 1.86, 0.07, 2)), 0.5);
    const glass = G.fin(G.plate([[-1.42, 0.92], [-0.84, 1.30], [0.5, 1.33], [1.08, 0.99]], 1.9, 0));
    const skirt = G.fin(G.box(4.0, 0.26, 1.6).translate(0, 0.28, 0));
    const wheels = []; for (const x of [-1.38, 1.38]) for (const z of [-0.86, 0.86]) wheels.push(G.fin(G.cyl(0.36, 0.36, 0.3, 12).rotateX(Math.PI / 2).translate(x, 0.36, z)));
    _car = [['rust', G.fin(body), null], ['glass', glass, null], ['black', G.merge([skirt, ...wheels]), null]];
  }
  const p = clone(_car); p[0][2] = c; return p;
}
export function bus(c) {
  if (!_bus) {
    const body = G.boxUV(G.rbox(11, 2.9, 2.6, 0.28, 3).translate(0, 1.85, 0), 0.5);
    const band = G.fin(G.box(10.3, 0.95, 2.66).translate(0, 2.35, 0));
    const front = G.fin(G.box(0.2, 1.3, 2.2).translate(5.45, 2.2, 0));
    const under = G.fin(G.box(10.4, 0.5, 2.3).translate(0, 0.5, 0));
    const wheels = []; for (const x of [-3.6, 3.4]) for (const z of [-1.2, 1.2]) wheels.push(G.fin(G.cyl(0.5, 0.5, 0.35, 12).rotateX(Math.PI / 2).translate(x, 0.5, z)));
    const roof = G.boxUV(G.rbox(4, 0.35, 1.6, 0.1).translate(-1, 3.4, 0), 0.5);
    _bus = [['rust', G.merge([G.fin(body), G.fin(roof)]), null], ['glass', G.merge([band, front]), null], ['black', G.merge([under, ...wheels]), null]];
  }
  const p = clone(_bus); p[0][2] = c; return p;
}
export function apc() {
  if (!_apc) {
    const hull = G.boxUV(G.crease(G.plate([[-3.1, 0.55], [-3.3, 1.3], [-2.6, 2.05], [1.6, 2.05], [3.1, 1.35], [3.2, 0.8], [2.6, 0.55]], 2.7, 0.1, 1)), 0.5);
    const turret = G.boxUV(G.crease(G.cyl(0.85, 1.05, 0.7, 8)).translate(-0.3, 2.4, 0), 0.5);
    const gun = G.fin(G.cyl(0.09, 0.11, 2.6, 8).rotateZ(Math.PI / 2 + 0.12).translate(1.2, 2.55, 0));
    const wheels = []; for (const x of [-2.2, -0.7, 0.8, 2.2]) for (const z of [-1.3, 1.3]) wheels.push(G.fin(G.cyl(0.56, 0.56, 0.42, 12).rotateX(Math.PI / 2).translate(x, 0.56, z)));
    _apc = [['rust', G.merge([G.fin(hull), G.fin(turret)]), [0.10, 0.12, 0.09]], ['black', G.merge([gun, ...wheels]), null]];
  }
  return clone(_apc);
}

// ---------------------------------------------------------------- street furniture
export function lamp(bent = 0) {
  const pole = G.fin(G.cyl(0.07, 0.12, 7.6, 8).translate(0, 3.8, 0));
  const arm = G.fin(G.box(2.2, 0.09, 0.09).translate(1.05, 7.5, 0));
  const head = G.fin(G.rbox(1.0, 0.13, 0.34, 0.04).translate(1.9, 7.42, 0));
  const g = G.merge([pole, arm, head]); if (bent) G.warpFn(g, (v) => { const k = Math.max(0, v[1] - 1.5) * bent; const c = Math.cos(k), s = Math.sin(k), y = v[1] - 1.5; if (y > 0) { v[1] = 1.5 + y * c - v[2] * s; v[2] = y * s + v[2] * c; } });
  return [['titanium', g, 0.22]];
}
export function barrier() { return [['concrete', G.boxUV(G.crease(G.plate([[-0.31, 0], [-0.31, 0.2], [-0.12, 0.45], [-0.085, 0.86], [0.085, 0.86], [0.12, 0.45], [0.31, 0.2], [0.31, 0]], 3.0, 0.02)).rotateY(Math.PI / 2), 0.5), [0.8, 0.8, 0.8]]]; }
export function barrel(c = [0.25, 0.09, 0.05]) { return [['rust', G.uvScale(G.fin(G.lathe([[0, 0], [0.29, 0], [0.30, 0.04], [0.29, 0.30], [0.31, 0.32], [0.29, 0.34], [0.29, 0.60], [0.31, 0.62], [0.29, 0.64], [0.30, 0.90], [0.26, 0.92], [0, 0.92]], 14)), 1, 0.5), c]]; }
export function crate(s = 1) { return [['wood', G.boxUV(G.rbox(s, s, s, 0.02, 1).translate(0, s / 2, 0), 0.5), [0.8, 0.8, 0.8]]]; }
export function planter(len = 4) { return [['concrete', G.boxUV(G.rbox(len, 0.7, 1.3, 0.06).translate(0, 0.35, 0), 0.25), [0.7, 0.7, 0.7]], ['black', G.fin(G.box(len - 0.3, 0.1, 1.0).translate(0, 0.68, 0)), null]]; }
export function shelter() {
  const posts = []; for (const x of [-2, 2]) for (const z of [-0.7, 0.7]) posts.push(G.fin(G.box(0.1, 2.5, 0.1).translate(x, 1.25, z)));
  return [['titanium', G.merge([...posts, G.fin(G.box(4.4, 0.1, 1.8).translate(0, 2.55, 0)), G.fin(G.box(3.6, 0.08, 0.4).translate(0, 0.5, -0.5))]), 0.3], ['glass', G.fin(G.box(4.0, 1.9, 0.05).translate(0, 1.45, -0.72)), null]];
}
export function tree(seed = 1, h = 6) {
  const r = rng(seed), parts = [];
  const branch = (p, dir, len, rad, depth) => {
    const pts = [p]; let q = p.slice(), d = dir.slice();
    for (let i = 0; i < 4; i++) { d = [d[0] + (r() - 0.5) * 0.5, d[1] + (r() - 0.35) * 0.3, d[2] + (r() - 0.5) * 0.5]; const l = Math.hypot(d[0], d[1], d[2]); d = d.map((x) => x / l); q = [q[0] + d[0] * len / 4, q[1] + d[1] * len / 4, q[2] + d[2] * len / 4]; pts.push(q.slice()); }
    parts.push(G.fin(G.tube(pts, [rad, rad * 0.8, rad * 0.55, rad * 0.3, rad * 0.08], depth > 1 ? 5 : 7)));
    if (depth < 3) for (let k = 0; k < (depth === 0 ? 4 : 3); k++) { const i = 1 + Math.floor(r() * 3), a = r() * 6.283; branch(pts[i], [Math.cos(a) * 0.9, 0.5 + r() * 0.5, Math.sin(a) * 0.9], len * (0.55 + r() * 0.2), rad * 0.45, depth + 1); }
  };
  branch([0, 0, 0], [0, 1, 0], h, 0.22, 0);
  return [['wood', G.uvScale(G.merge(parts), 2, 0.5), [0.30, 0.26, 0.25]]];
}
export function dropPod() {
  const shell = G.uvScale(G.fin(G.lathe([[0, 0], [0.5, 0.05], [1.15, 0.7], [1.3, 1.9], [1.1, 3.1], [0.6, 3.7], [0, 3.8]], 10, 0.9, Math.PI * 2 - 1.8)), 4, 2);
  const inner = G.fin(G.lathe([[0.2, 0.2], [1.0, 0.8], [1.15, 1.9], [0.95, 3.0]], 10, 0.9, Math.PI * 2 - 1.8)); inner.scale(-0.96, 1, 0.96);
  const fins = []; for (let i = 0; i < 4; i++) fins.push(G.fin(G.xf(G.plate([[0, 0], [0.9, -0.5], [1.0, 0.9], [0, 1.6]], 0.08, 0.02), [0, 2.2, 0], [0, i * 90 + 45, 0]).translate(Math.cos((i * 90 + 45) * Math.PI / 180) * 1.1, 0, -Math.sin((i * 90 + 45) * Math.PI / 180) * 1.1)));
  return [['tech', G.boxUV(G.merge([shell, ...fins]), 1.2), [0.9, 0.95, 1.05]], ['glowBlue', inner, null]];
}
export function cache() {
  const base = G.boxUV(G.rbox(1.5, 0.75, 0.9, 0.06).translate(0, 0.38, 0), 1.6);
  const lid = G.boxUV(G.rbox(1.56, 0.2, 0.96, 0.05).translate(0, 0.86, 0), 1.6);
  const seam = G.fin(G.box(1.52, 0.035, 0.92).translate(0, 0.76, 0));
  const pads = []; for (const x of [-0.6, 0.6]) pads.push(G.fin(G.box(0.12, 0.5, 0.94).translate(x, 0.4, 0)));
  return [['tech', G.merge([G.fin(base), G.fin(lid)]), null], ['titanium', G.merge(pads), 0.5], ['glowBlue', seam, null]];
}
export function statue() {
  const plinth = G.boxUV(G.rbox(4.2, 2.4, 4.2, 0.1).translate(0, 1.2, 0), 0.3);
  const step = G.boxUV(G.rbox(6, 0.5, 6, 0.06).translate(0, 0.25, 0), 0.3);
  const robe = G.uvScale(G.fin(G.lathe([[0, 0], [1.25, 0], [1.05, 1.2], [0.8, 2.8], [0.95, 4.1], [1.1, 4.5], [0.55, 5.0], [0.38, 5.3], [0, 5.3]], 12)), 2, 2); robe.translate(0, 2.4, 0);
  const head = G.fin(G.sph(0.52, 12, 10).translate(0, 8.15, 0));
  const armA = G.fin(G.tube([[0.9, 6.9, 0], [1.6, 7.6, 0.3], [1.9, 8.9, 0.5], [1.95, 10.2, 0.55]], [0.3, 0.26, 0.2, 0.16], 8));
  const broken = G.fin(G.rock(0.5, 1, 4, 0.4, 1.5, false).translate(-1.0, 6.9, 0));
  const blade = G.fin(G.xf(G.plate([[-0.14, 0], [0.14, 0], [0.1, 3.6], [0, 4.1], [-0.1, 3.6]], 0.08, 0.02), [1.95, 10.1, 0.55]));
  return [['concrete', G.boxUV(G.merge([G.fin(plinth), G.fin(step), robe, head, armA, broken, blade]), 0.22), [1.0, 1.0, 1.05]]];
}

// ---------------------------------------------------------------- canvas art: road paint and signs
function worn(g, w, h, seed, amount = 900) { const r = rng(seed); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < amount; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 9, 1 + r() * 3, r() * 3, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
export function paintAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#d9d6cc'; g.fillRect(8, 8, 48, 240);                                   // 0 lane dash
  for (let i = 0; i < 6; i++) g.fillRect(80 + i * 30, 8, 18, 240);                       // 1 crosswalk
  g.fillStyle = '#d8a520'; g.fillRect(8, 268, 240, 14); g.fillRect(8, 292, 240, 14);     // 2 double yellow
  g.fillStyle = '#d9d6cc'; g.beginPath(); g.moveTo(330, 8); g.lineTo(400, 110); g.lineTo(352, 110); g.lineTo(352, 248); g.lineTo(308, 248); g.lineTo(308, 110); g.lineTo(260, 110); g.closePath(); g.fill(); // 3 arrow
  g.font = '700 74px "Chakra Petch", sans-serif'; g.textAlign = 'center'; g.fillText('SECTOR 7', 384, 330); g.fillText('EVAC', 384, 420);  // 4 words
  worn(g, 512, 512, 5);
  // 5 scorch blot (bottom-left): dark, soft
  const gr = g.createRadialGradient(128, 420, 4, 128, 420, 84); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(0.5, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(40, 332, 176, 176);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// uv rectangles in the paint atlas: [u0, v0, u1, v1]
export const PAINT = { dash: [8 / 512, 1 - 248 / 512, 56 / 512, 1 - 8 / 512], cross: [76 / 512, 1 - 248 / 512, 252 / 512, 1 - 8 / 512], yellow: [8 / 512, 1 - 310 / 512, 248 / 512, 1 - 264 / 512], arrow: [256 / 512, 1 - 252 / 512, 404 / 512, 1 - 4 / 512], sector: [230 / 512, 1 - 348 / 512, 512 / 512, 1 - 262 / 512], evac: [270 / 512, 1 - 436 / 512, 500 / 512, 1 - 352 / 512], scorch: [40 / 512, 1 - 508 / 512, 216 / 512, 1 - 332 / 512] };

export const SIGNS = [
  { t: 'VAEL CENTRAL', s: 'TRANSIT LINE 4   ▶', bg: '#061426', fg: '#9fdcff', ac: '#35b6ff' },
  { t: 'EVACUATION ROUTE', s: '▲  SECTOR 7  ▲', bg: '#1c0f02', fg: '#ffc46b', ac: '#ff8a1e' },
  { t: 'SHELTER 12', s: 'FULL • NO ENTRY', bg: '#1d0408', fg: '#ff8d95', ac: '#ff3048' },
  { t: 'HELIX ENERGY', s: 'power for tomorrow', bg: '#03191a', fg: '#a8fff2', ac: '#22e0c8' },
  { t: 'ORBIT NOODLE BAR', s: 'OPEN 25 HOURS', bg: '#1b0418', fg: '#ffb0f2', ac: '#ff3fd0' },
  { t: 'QUARANTINE', s: 'DO NOT ENTER', bg: '#1a1500', fg: '#ffe45e', ac: '#ffd000' },
  { t: 'WARDEN COMMAND', s: 'CURFEW IN EFFECT', bg: '#040c1e', fg: '#e3ecff', ac: '#6f9dff' },
  { t: 'AVENUE OF DAWN', s: '400 – 900', bg: '#06100b', fg: '#c8ffd9', ac: '#3be083' },
];
export function signAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); const r = rng(12);
  SIGNS.forEach((s, i) => {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 256;
    g.fillStyle = s.bg; g.fillRect(x, y, 512, 256);
    g.fillStyle = s.ac; g.fillRect(x + 18, y + 20, 10, 216); g.fillRect(x + 36, y + 204, 458, 4);
    if (i === 5) { g.save(); g.beginPath(); g.rect(x + 36, y + 20, 458, 34); g.clip(); for (let k = -2; k < 20; k++) { g.beginPath(); g.moveTo(x + 36 + k * 44, y + 54); g.lineTo(x + 58 + k * 44, y + 54); g.lineTo(x + 92 + k * 44, y + 20); g.lineTo(x + 70 + k * 44, y + 20); g.fill(); } g.restore(); }
    if (i === 3) { g.strokeStyle = s.ac; g.lineWidth = 5; for (let k = 0; k < 2; k++) { g.beginPath(); for (let t = 0; t <= 40; t++) { const px = x + 420 + Math.sin(t * 0.32 + k * Math.PI) * 26, py = y + 40 + t * 3.4; if (t) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } }
    if (i === 6) { g.strokeStyle = s.ac; g.lineWidth = 5; g.beginPath(); g.arc(x + 440, y + 100, 40, 0, 7); g.stroke(); g.fillRect(x + 434, y + 60, 12, 84); g.fillRect(x + 412, y + 84, 56, 9); }
    g.fillStyle = s.fg; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    let fs = 60; g.font = `700 ${fs}px "Chakra Petch", sans-serif`; while (g.measureText(s.t).width > (i === 3 || i === 6 ? 340 : 440) && fs > 30) { fs -= 2; g.font = `700 ${fs}px "Chakra Petch", sans-serif`; }
    g.fillText(s.t, x + 44, y + 118);
    g.font = '500 32px "Chakra Petch", sans-serif'; g.fillStyle = s.ac; g.fillText(s.s, x + 46, y + 172);
    // dead pixels and scan damage
    g.fillStyle = 'rgba(0,0,0,.55)'; for (let k = 0; k < 9; k++) g.fillRect(x + r() * 480, y + r() * 240, 8 + r() * 60, 3 + r() * 7);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// A rune band for the fortress (glows through an emissive map).
export function runeBand() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); const r = rng(31);
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 6;
  for (let i = 0; i < 16; i++) drawRune(g, 32 + i * 64, 64, 64, r);
  g.lineWidth = 3; g.beginPath(); g.moveTo(0, 12); g.lineTo(1024, 12); g.moveTo(0, 116); g.lineTo(1024, 116); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// A flat quad on the ground showing one rectangle of an atlas.
export function decalQuad(rect, w, l) { const g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + uv.getX(i) * (rect[2] - rect[0]), rect[1] + uv.getY(i) * (rect[3] - rect[1])); return G.fin(g); }
