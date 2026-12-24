// Racing ships, built from code (no model files). Nose points to -Z, right is +X, up is +Y.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';

// engines: [across, up, back, radius] of every nozzle. nx: where the trails start. decal: [up, back, tilt, size] of the number.
// What each one is good at is in SHIPS in game/sim.js, in the same order.
export const DESIGNS = [
  { name: 'Falcon', pro: 'Good at everything', con: 'No big strength', bodyW: 1.0, span: 2.15, sweep: 0.25, nx: 1.42, finH: 0.9, cant: 0.32, len: 1.0,
    engines: [[1.42, 0.06, 2.2, 0.5], [-1.42, 0.06, 2.2, 0.5]], decal: [0.5, 0.78, 0.17, 1], pilot: ['falcon', 0, 0.58, -0.5, 1] },
  { name: 'Manta', pro: 'The best in curves', con: 'Lowest top speed', nx: 1.36, span: 2.7,
    engines: [[0.52, 0.06, 2.3, 0.36], [-0.52, 0.06, 2.3, 0.36], [1.36, 0.04, 2.05, 0.28], [-1.36, 0.04, 2.05, 0.28]], decal: [0.46, 0.55, 0.05, 1.15], pilot: ['manta', 0, 0.56, -0.68, 1.1] },
  { name: 'Dart', pro: 'Top speed and big turbo', con: 'Hard to turn, crashes hurt', nx: 1.12, span: 2.2,
    engines: [[0, 0.16, 2.5, 0.74], [1.12, -0.12, 1.95, 0.24], [-1.12, -0.12, 1.95, 0.24]], decal: null, pilot: ['dart', 0, 0.56, -0.72, 0.9] },
  { name: 'UFO', pro: 'Quickest start, turbo lasts longest', con: 'Crashes hurt the most', nx: 0.8, span: 2.3,
    engines: [[0, 0.02, 2.18, 0.27], [0.82, 0.02, 2.02, 0.27], [-0.82, 0.02, 2.02, 0.27]], decal: null, pilot: ['alien', 0, 0.86, -0.05, 1.25] },
  { name: 'Rhino', pro: 'Crashes slow it down the least', con: 'Slowest to get going', nx: 1.34, span: 2.35,
    engines: [[1.34, 0.12, 2.3, 0.6], [-1.34, 0.12, 2.3, 0.6]], decal: [0.78, 0.95, 0.04, 1.3], pilot: ['rhino', 0, 0.74, -0.35, 1.1] },
];
export const PAINTS = [
  { name: 'Ice white', hex: 0xdfe8f2 }, { name: 'Racing red', hex: 0xc8202c }, { name: 'Deep blue', hex: 0x1c46c8 },
  { name: 'Sunburst', hex: 0xf0a514 }, { name: 'Emerald', hex: 0x14a05e }, { name: 'Violet', hex: 0x7a35d6 },
  { name: 'Graphite', hex: 0x3a4250 }, { name: 'Sky', hex: 0x38b6e6 },
];
export const ENGINES = [
  { name: 'Blue', rgb: [0.12, 0.42, 1.0] }, { name: 'Purple', rgb: [0.68, 0.34, 1.0] }, { name: 'Red', rgb: [1.0, 0.24, 0.2] },
  { name: 'Green', rgb: [0.25, 1.0, 0.5] }, { name: 'White', rgb: [0.85, 0.92, 1.0] },
];

const ni = (g) => { const o = g.index ? g.toNonIndexed() : g; if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)); return o; };
// Flat parts carry sizes in metres as texture coordinates: scaled down so panel lines keep a sensible size.
const calm = (g, k = 0.3) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k + 0.02, u.getY(i) * k + 0.02); return g; };
const merge = (list) => mergeGeometries(list.map(ni));

function lathe(points, seg, smoothed) {
  let pts = points.map((p) => new THREE.Vector2(p[0], p[1]));
  if (smoothed) pts = new THREE.SplineCurve(pts).getPoints(26).map((p) => p.set(Math.max(0, p.x), p.y));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateX(-Math.PI / 2); // +Y of the profile becomes the nose (-Z)
  return g;
}
function extrude(pts, depth, bevel) {
  const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  return calm(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, steps: 1 }));
}

// A hard-edged hull: eight-sided cross sections joined along the ship. Each section is [z, half width, height, middle y].
function loft(sections, cut = 0.42) {
  const ring = ([z, w, h, y]) => [[-w, -h * (1 - cut)], [-w * (1 - cut), -h], [w * (1 - cut), -h], [w, -h * (1 - cut)], [w, h * (1 - cut)], [w * (1 - cut), h], [-w * (1 - cut), h], [-w, h * (1 - cut)]].map((p) => [p[0], p[1] + y, z]);
  const pos = [], uv = [], rings = sections.map(ring), z0 = sections[0][0];
  const quad = (a, b, c, d, u0, u1, v0, v1) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0); };
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 8; k++) {
    const m = (k + 1) % 8;
    quad(rings[i][k], rings[i + 1][k], rings[i + 1][m], rings[i][m], k / 8, (k + 1) / 8, (sections[i][0] - z0) / 2.4, (sections[i + 1][0] - z0) / 2.4);
  }
  for (const [r, flip] of [[rings[0], true], [rings[rings.length - 1], false]]) for (let k = 1; k < 7; k++) {
    const t = flip ? [r[0], r[k], r[k + 1]] : [r[0], r[k + 1], r[k]];
    pos.push(...t[0], ...t[1], ...t[2]); uv.push(0.5, 0.5, 0.52, 0.5, 0.5, 0.52);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.computeVertexNormals();
  return g;
}
const NOZ_Z = 2.2, NOZ_R = 0.5;

// A blade seen from above: sections [x, front z, back z, y, thickness] joined from the root to the tip. g = side (1 or -1).
function blade(sections, g) {
  const rows = sections.map(([x, a, b, y, t]) => [[a, 0], [a + (b - a) * 0.22, t / 2], [a + (b - a) * 0.72, t / 2], [b, 0], [a + (b - a) * 0.72, -t / 2], [a + (b - a) * 0.22, -t / 2]].map(([z, h]) => [x * g, y + h, z]));
  const pos = [], uv = [], tri = (...q) => { if (g < 0) q.reverse(); for (const v of q) { pos.push(...v); uv.push(v[0] * 0.3 + 0.02, v[2] * 0.3 + 0.02); } };
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 6; k++) { const m = (k + 1) % 6, a = rows[i][k], b = rows[i + 1][k], c = rows[i + 1][m], d = rows[i][m]; tri(a, c, b); tri(a, d, c); }
  const tip = rows[rows.length - 1]; for (let k = 1; k < 5; k++) tri(tip[0], tip[k + 1], tip[k]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); geo.computeVertexNormals();
  return geo;
}
// A thin strip of light between two points.
function strip(a, b, w = 0.05) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.BoxGeometry(w, w, d.length());
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g;
}
// One engine: bell, dark collar, glowing ring and the fire inside.
function nozzle(P, [x, y, z, r]) {
  const bell = lathe([[r * 0.88, -z + 0.25], [r * 0.94, -z + 0.2], [r * 1.1, -z - 0.04], [r * 0.96, -z - 0.04], [r * 0.8, -z + 0.25]], 28); bell.translate(x, y, 0); P.trim.push(bell);
  const collar = new THREE.CylinderGeometry(r * 0.96, r * 1.04, 0.4, 24, 1, true); collar.rotateX(Math.PI / 2); collar.translate(x, y, z - 0.38); P.trim.push(collar);
  const ring = new THREE.TorusGeometry(r * 1.04, 0.02 + r * 0.03, 8, 32); ring.translate(x, y, z + 0.03); P.glow.push(ring);
  const fire = new THREE.CircleGeometry(r * 0.92, 24); fire.translate(x, y, z - 0.16); P.core.push(fire);
}
const box = (w, h, d, x, y, z, rx, rz) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
const dome = (w, h, l, y, z) => { const g = new THREE.SphereGeometry(1, 20, 12); g.scale(w, h, l); g.translate(0, y, z); return g; };
const parts = () => ({ paint: [], trim: [], plate: [], glass: [], glow: [], core: [] });
const finish = (P) => { const o = {}; for (const k in P) o[k] = merge(P[k]); return o; };

// Manta: a wide flying wing like the fish. Low, round and armoured, with curved horns, turned-up tips, four small engines and a tail.
function mantaGeometry(D) {
  const P = parts();
  P.paint.push(loft([[-2.15, 0.3, 0.07, 0], [-1.75, 0.62, 0.15, 0.02], [-0.8, 0.86, 0.29, 0.07], [0.5, 0.92, 0.34, 0.1], [1.5, 0.84, 0.28, 0.08], [1.95, 0.76, 0.22, 0.07]], 0.5));
  P.plate.push(loft([[-0.1, 0.34, 0.05, 0.42], [0.7, 0.42, 0.07, 0.45], [1.7, 0.36, 0.05, 0.36]]));
  P.trim.push(loft([[-2.3, 0.2, 0.05, -0.02], [-2.05, 0.46, 0.09, 0]], 0.5)); // the mouth
  P.glass.push(dome(0.5, 0.5, 0.74, 0.32, -0.72));
  P.trim.push(loft([[1.7, 0.09, 0.09, 0.3], [2.4, 0.05, 0.05, 0.3], [3.5, 0.015, 0.015, 0.36]])); // the tail
  P.glow.push(box(0.05, 0.05, 0.3, 0, 0.36, 3.5));
  for (const g of [1, -1]) {
    P.paint.push(blade([[0.55, -1.85, 1.95, 0.05, 0.42], [1.05, -1.5, 1.95, 0.06, 0.36], [1.65, -0.85, 1.8, 0.04, 0.26], [2.2, 0.05, 1.7, 0.0, 0.16], [2.55, 0.8, 1.8, 0.1, 0.1], [2.7, 1.35, 2.1, 0.42, 0.05]], g));
    P.paint.push(blade([[0.42, -2.5, -1.5, 0.0, 0.2], [0.62, -2.95, -1.7, -0.03, 0.16], [0.78, -3.15, -2.2, -0.12, 0.1], [0.8, -3.2, -2.75, -0.2, 0.04]], g)); // horns, curling in and down
    P.plate.push(blade([[0.98, -0.95, 1.2, 0.26, 0.08], [1.5, -0.4, 1.25, 0.21, 0.07], [1.95, 0.25, 1.25, 0.13, 0.05]], g)); // armour on the wings
    for (let i = 0; i < 4; i++) P.trim.push(box(0.4, 0.04, 0.06, 1.35 * g, 0.29 - i * 0.004, 0.1 + i * 0.22, 0, -0.1 * g)); // gills
    P.trim.push(loft([[1.2, 0.3, 0.26, 0.06], [2.0, 0.37, 0.35, 0.06]], 0.4).translate(0.52 * g, 0, 0), loft([[1.0, 0.22, 0.18, 0.04], [1.75, 0.29, 0.27, 0.04]], 0.4).translate(1.36 * g, 0, 0));
    const e = [[0.95, -1.62, 0.09], [1.65, -0.87, 0.06], [2.2, 0.03, 0.02], [2.55, 0.78, 0.12], [2.7, 1.33, 0.43]];
    for (let i = 0; i < e.length - 1; i++) P.glow.push(strip([e[i][0] * g, e[i][2], e[i][1]], [e[i + 1][0] * g, e[i + 1][2], e[i + 1][1]], 0.045)); // light along the front edge
    const fin = extrude([[0.7, 0], [1.75, 0], [2.05, 0.42], [1.6, 0.42]], 0.05, 0.012); fin.rotateY(-Math.PI / 2); fin.translate(0.025, 0, 0);
    fin.applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.75 * g).setPosition(0.98 * g, 0.2, 0)); P.paint.push(fin);
    const disc = new THREE.CircleGeometry(0.3, 14); disc.rotateX(Math.PI / 2); disc.translate(1.2 * g, -0.2, 0.3); P.glow.push(disc);
  }
  for (const e of D.engines) nozzle(P, e);
  return finish(P);
}

// Dart: a spear built round one huge engine. Split needle nose, wings swept forward like claws, a shark fin and spikes.
function dartGeometry(D) {
  const P = parts();
  P.paint.push(loft([[-4.1, 0.03, 0.03, 0.0], [-3.1, 0.15, 0.09, 0.02], [-1.9, 0.3, 0.19, 0.06], [-0.6, 0.44, 0.32, 0.12], [0.5, 0.6, 0.52, 0.16], [1.3, 0.76, 0.72, 0.16], [1.95, 0.72, 0.68, 0.16]], 0.5));
  P.trim.push(loft([[1.75, 0.8, 0.78, 0.16], [2.1, 0.84, 0.82, 0.16], [2.35, 0.78, 0.76, 0.16]], 0.55));
  P.glass.push(dome(0.3, 0.46, 0.9, 0.36, -0.82));
  P.plate.push(loft([[-0.2, 0.1, 0.05, 0.46], [0.5, 0.16, 0.06, 0.68], [1.2, 0.14, 0.05, 0.86]]));
  const shark = extrude([[0.55, -0.1], [2.1, 0], [2.75, 1.05], [2.2, 1.0]], 0.07, 0.015); shark.rotateY(-Math.PI / 2); shark.translate(0.035, 0.78, 0); P.paint.push(shark);
  P.glow.push(strip([0, 0.85, 0.75], [0, 1.76, 2.2], 0.04));
  for (const g of [1, -1]) {
    // Prongs beside the needle, like an open beak.
    P.paint.push(loft([[-3.45, 0.02, 0.04, -0.08], [-2.4, 0.09, 0.1, -0.05], [-1.0, 0.17, 0.17, 0.0], [0.7, 0.22, 0.2, 0.04]], 0.5).translate(0.62 * g, 0, 0));
    P.glow.push(strip([0.62 * g, 0.03, -3.0], [0.72 * g, 0.16, -0.9], 0.04));
    // Big dark air intakes behind the cockpit.
    P.trim.push(loft([[-0.35, 0.2, 0.22, 0.2], [0.5, 0.26, 0.28, 0.22], [1.2, 0.12, 0.2, 0.22]], 0.35).translate(0.66 * g, 0, 0));
    P.glow.push(box(0.26, 0.05, 0.03, 0.66 * g, 0.2, -0.37));
    // Claws: long, thin, swept forward and down.
    P.paint.push(blade([[0.55, 0.0, 1.75, 0.02, 0.22], [1.2, -0.55, 0.95, -0.1, 0.15], [1.8, -1.35, -0.1, -0.22, 0.09], [2.2, -2.25, -1.5, -0.32, 0.03]], g));
    P.glow.push(strip([0.7 * g, 0.03, -0.12], [1.2 * g, -0.1, -0.56], 0.04), strip([1.2 * g, -0.1, -0.56], [1.8 * g, -0.22, -1.36], 0.04), strip([1.8 * g, -0.22, -1.36], [2.2 * g, -0.32, -2.26], 0.04));
    // Tail blades in a sharp V, and a spike under each.
    P.paint.push(blade([[0.0, 0.7, 1.95, 0, 0.12], [0.75, 1.35, 2.3, 0, 0.08], [1.35, 2.2, 2.75, 0, 0.03]], g).applyMatrix4(new THREE.Matrix4().makeRotationZ(0.62 * g).setPosition(0.55 * g, 0.42, 0)));
    P.trim.push(loft([[-0.9, 0.02, 0.02, -0.12], [0.2, 0.12, 0.11, -0.12], [1.3, 0.24, 0.22, -0.12], [1.75, 0.25, 0.23, -0.12]], 0.45).translate(1.12 * g, 0, 0));
    for (let i = 0; i < 3; i++) P.trim.push(box(0.05, 0.5, 0.07, 0.76 * g, 0.16, 0.95 + i * 0.2, 0, 0.1 * g));
  }
  for (const e of D.engines) nozzle(P, e);
  return finish(P);
}

// UFO: a flying saucer with a big glass dome, a ring of lights that spins and a glowing belly.
function ufoGeometry(D) {
  const P = parts(), spinner = [];
  const turn = (pts, seg = 48) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  P.paint.push(turn([[0.5, -0.34], [1.25, -0.3], [1.85, -0.14], [2.2, 0.0]]), turn([[2.24, 0.12], [1.9, 0.24], [1.35, 0.38], [0.95, 0.46], [0.86, 0.5]]));
  P.trim.push(turn([[2.2, 0.0], [2.3, 0.02], [2.32, 0.1], [2.24, 0.12]]), turn([[0.86, 0.5], [0.82, 0.52], [0, 0.5]]), turn([[0, -0.36], [0.5, -0.34]]));
  for (let i = 0; i < 8; i++) { // light panels on top, like slices
    const a = (i / 8) * Math.PI * 2 + 0.2, g = new THREE.LatheGeometry([new THREE.Vector2(1.85, 0.275), new THREE.Vector2(1.38, 0.395), new THREE.Vector2(1.12, 0.45)], 5, a, 0.42); P.plate.push(g);
  }
  P.glow.push(new THREE.TorusGeometry(0.88, 0.035, 8, 48).rotateX(Math.PI / 2).translate(0, 0.5, 0), new THREE.TorusGeometry(1.5, 0.05, 8, 48).rotateX(Math.PI / 2).translate(0, -0.25, 0), new THREE.CircleGeometry(0.48, 24).rotateX(Math.PI / 2).translate(0, -0.37, 0));
  P.glass.push(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.84, 0.92, 0.84).translate(0, 0.5, 0));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; spinner.push(new THREE.SphereGeometry(i % 2 ? 0.075 : 0.115, 10, 8).translate(Math.cos(a) * 2.08, 0.19, Math.sin(a) * 2.08)); }
  for (const [x, y, z, r] of D.engines) P.trim.push(loft([[z - 0.9, r * 0.7, r * 0.6, y], [z - 0.25, r * 1.1, r * 1.05, y]], 0.4).translate(x, 0, 0));
  for (const e of D.engines) nozzle(P, e);
  const G = finish(P); G.spin = merge(spinner); return G;
}

// Rhino: a flying battering ram. A thick plough and a horn in front, slabs of armour all over, two huge square engines.
function rhinoGeometry(D) {
  const P = parts();
  P.paint.push(loft([[-1.95, 0.72, 0.26, -0.02], [-1.3, 0.86, 0.42, 0.06], [-0.3, 0.9, 0.52, 0.12], [0.9, 0.86, 0.54, 0.14], [1.7, 0.7, 0.42, 0.12]], 0.3));
  // The plough: a blunt wedge with teeth, and the horn on top of it.
  P.trim.push(loft([[-2.75, 0.62, 0.1, -0.2], [-2.45, 0.92, 0.26, -0.12], [-1.9, 0.98, 0.36, -0.04]], 0.25));
  P.plate.push(loft([[-3.55, 0.02, 0.02, 0.72], [-3.05, 0.09, 0.1, 0.46], [-2.5, 0.17, 0.18, 0.26], [-1.9, 0.24, 0.2, 0.2]], 0.4), loft([[-2.0, 0.03, 0.03, 0.72], [-1.75, 0.08, 0.1, 0.56], [-1.4, 0.12, 0.12, 0.48]], 0.4));
  P.glass.push(dome(0.42, 0.46, 0.66, 0.5, -0.38));
  P.trim.push(box(0.98, 0.1, 0.16, 0, 0.6, 0.3), box(0.5, 0.16, 0.7, 0, 0.66, 1.5));
  P.plate.push(loft([[0.4, 0.5, 0.06, 0.69], [0.9, 0.56, 0.07, 0.7], [1.5, 0.46, 0.05, 0.64]], 0.3));
  for (let i = 0; i < 3; i++) P.trim.push(box(1.2, 0.05, 0.08, 0, -0.42, -0.6 + i * 0.7));
  P.glow.push(box(0.5, 0.06, 0.03, 0, 0.2, 1.72));
  for (const g of [1, -1]) {
    for (let i = 0; i < 2; i++) P.plate.push(loft([[-2.95, 0.02, 0.03, -0.2], [-2.6, 0.1, 0.1, -0.18]], 0.3).translate((0.24 + i * 0.4) * g, 0, 0)); // teeth
    P.glow.push(box(0.26, 0.09, 0.04, 0.55 * g, 0.16, -1.98, 0, -0.35 * g)); // angry eyes
    // Shoulder slabs, one over the other like armour.
    P.plate.push(blade([[0.7, -1.5, -0.2, 0.5, 0.12], [1.25, -1.35, -0.1, 0.36, 0.12], [1.6, -1.1, -0.1, 0.05, 0.1]], g), blade([[0.74, -0.35, 0.8, 0.56, 0.12], [1.35, -0.3, 0.75, 0.46, 0.12], [1.78, -0.2, 0.7, 0.16, 0.1]], g));
    // Engines: square armoured boxes with round nozzles.
    P.paint.push(loft([[-0.9, 0.3, 0.3, 0.06], [-0.4, 0.58, 0.56, 0.1], [1.3, 0.66, 0.64, 0.12], [1.8, 0.62, 0.6, 0.12]], 0.2).translate(1.34 * g, 0, 0));
    P.trim.push(loft([[-1.0, 0.22, 0.22, 0.06], [-0.7, 0.36, 0.36, 0.08]], 0.2).translate(1.34 * g, 0, 0));
    for (let i = 0; i < 3; i++) P.trim.push(box(1.42, 0.08, 0.12, 1.34 * g, 0.74, 0.2 + i * 0.5), box(0.08, 1.2, 0.12, 2.02 * g, 0.12, 0.2 + i * 0.5)); // bands
    P.glow.push(box(0.04, 0.06, 1.3, 2.03 * g, 0.4, 0.75), box(0.05, 0.05, 1.1, 0.98 * g, 0.72, 0.6));
    P.paint.push(blade([[1.95, 0.5, 1.9, -0.25, 0.2], [2.35, 0.95, 2.0, -0.42, 0.12]], g)); // stubby fins
    const fin = extrude([[0.9, 0], [1.85, 0], [2.0, 0.5], [1.35, 0.5]], 0.09, 0.02); fin.rotateY(-Math.PI / 2); fin.translate(0.045 + 1.5 * g, 0.72, 0); P.paint.push(fin);
    const disc = new THREE.CircleGeometry(0.34, 14); disc.rotateX(Math.PI / 2); disc.translate(1.34 * g, -0.56, 0.5); P.glow.push(disc);
  }
  for (const e of D.engines) nozzle(P, e);
  return finish(P);
}

// The pilots: a head and shoulders under the glass, in one mesh with painted corners. The middle of the head is at 0,0,0
// and the face looks to -Z, so the head can turn with the steering.
function pilotGeometry(kind) {
  const list = [], c = new THREE.Color();
  const add = (g, hex) => { g = ni(g); c.setHex(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); };
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 18, 12).scale(sx, sy, sz).translate(x, y, z);
  if (kind === 'alien') {
    const skin = 0x59d13a, dark = 0x3a9a28;
    add(ball(0.24, 0, 0.03, 0, 1.12, 1.0, 1.0), skin); add(ball(0.15, 0, -0.13, -0.05, 1, 0.8, 0.9), skin); // wide head, small chin
    for (const g of [1, -1]) {
      add(ball(0.095, 0.115 * g, 0.03, -0.185, 0.85, 1.25, 0.5).rotateZ(-0.22 * g), 0x07090d); // big black eyes
      add(ball(0.024, 0.09 * g, 0.075, -0.235), 0xffffff);
      add(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 6).rotateZ(-0.35 * g).translate(0.13 * g, 0.33, 0), dark); add(ball(0.045, 0.165 * g, 0.44, 0), 0xffe14a);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8).rotateX(-1.0).translate(0.17 * g, -0.33, -0.14), skin); add(ball(0.045, 0.17 * g, -0.27, -0.26), skin); // little arms on the controls
    }
    add(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, -0.13, -0.19), 0x14401a); // smile
    add(new THREE.CylinderGeometry(0.1, 0.17, 0.24, 14).translate(0, -0.33, 0.02), 0xb9c4d6); add(ball(0.04, 0, -0.3, -0.13), 0xff4a6a); // silver suit with a badge
  } else {
    const K = { falcon: [0xf4f6fa, 0xff7a1a, 0x24407a], manta: [0xffc21a, 0x14181f, 0x14606a], dart: [0x15181f, 0xff2a3a, 0x3a1016], rhino: [0x7d8794, 0xf0a514, 0x3b2a1c] }[kind];
    add(ball(0.17, 0, 0, 0, 1, 1.02, 1.1), K[0]);
    add(new THREE.SphereGeometry(0.176, 18, 10, Math.PI * 1.17, Math.PI * 0.66, Math.PI * 0.32, Math.PI * 0.3).scale(1, 1.02, 1.1), 0x0b2238); // visor
    add(new THREE.TorusGeometry(0.178, 0.022, 6, 24, Math.PI).rotateY(Math.PI / 2).scale(1, 1.02, 1.1), K[1]); // stripe over the top
    for (const g of [1, -1]) { add(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14).rotateZ(Math.PI / 2).translate(0.17 * g, -0.01, 0.02), K[1]); add(ball(0.11, 0.17 * g, -0.25, 0.03, 1, 0.75, 1), K[2]); }
    if (kind === 'rhino') add(new THREE.ConeGeometry(0.05, 0.2, 8).rotateX(-0.7).translate(0, 0.15, -0.19), 0xe8e2d0); // a horn on the helmet
    if (kind === 'dart') for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.03, 0.12, 6).rotateX(0.35 + i * 0.4).translate(0, 0.2 - i * i * 0.012, -0.05 + i * 0.075), K[1]); // spikes
    add(new THREE.CylinderGeometry(0.1, 0.2, 0.22, 14).translate(0, -0.25, 0.02), K[2]);
  }
  return mergeGeometries(list);
}

function shipGeometry(D) {
  if (D.name === 'UFO') return ufoGeometry(D);
  if (D.name === 'Manta') return mantaGeometry(D);
  if (D.name === 'Dart') return dartGeometry(D);
  if (D.name === 'Rhino') return rhinoGeometry(D);
  const paint = [], trim = [], plate = [], glass = [], glow = [], core = [];
  const B = D.bodyW, L = D.len;
  const block = (list, w, h, d, x, y, z, rx, rz) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); list.push(g); };
  // Main hull: a long wedge that rises to the cockpit and drops to the engine deck.
  paint.push(loft([[-3.0 * L, 0.1, 0.05, -0.05], [-2.5 * L, 0.3 * B, 0.12, -0.03], [-1.5 * L, 0.52 * B, 0.22, 0.02], [-0.5, 0.66 * B, 0.33, 0.08], [0.5, 0.62 * B, 0.36, 0.1], [1.25, 0.5 * B, 0.28, 0.08]]));
  // Dark machinery block between the engines, with cooling ribs.
  trim.push(loft([[0.9, 0.46 * B, 0.3, 0.04], [1.5, 0.5 * B, 0.33, 0.04], [2.25, 0.36 * B, 0.24, 0.02]]));
  for (let i = 0; i < 6; i++) block(trim, 0.42 * B, 0.07, 0.07, 0, 0.4 - i * 0.012, 1.18 + i * 0.17);
  block(trim, 0.16, 0.22, 0.9, 0, 0.4, 1.7);
  block(glow, 0.3 * B, 0.05, 0.03, 0, 0.12, 2.27);
  const canopy = new THREE.SphereGeometry(1, 20, 12);
  canopy.scale(0.38 * B, 0.48, 0.92); canopy.translate(0, 0.33, -0.55 * L);
  glass.push(canopy);
  for (const g of [1, -1]) {
    const x = D.nx * g;
    // Cockpit frame and light plates beside the engine deck.
    block(plate, 0.07, 0.1, 1.5, 0.37 * B * g, 0.37, -0.35 * L, 0.05, -0.3 * g);
    plate.push(loft([[0.7, 0.13, 0.08, 0.36], [1.2, 0.16, 0.1, 0.36], [2.0, 0.1, 0.07, 0.28]]).translate(0.42 * B * g, 0, 0));
    for (let i = 0; i < 3; i++) block(trim, 0.2, 0.03, 0.07, 0.42 * B * g, 0.465, 1.05 + i * 0.17);
    // Shoulder: a thick swept arm that carries the engine.
    paint.push(loft([[-1.25 * L, 0.12, 0.07, 0.02], [-0.5, 0.44, 0.16, 0.05], [0.7, 0.5, 0.18, 0.06], [1.45, 0.36, 0.12, 0.04]]).translate((D.nx * 0.58) * g, 0, 0));
    // Engine housing: big and chunky, open at the back.
    paint.push(loft([[-0.75, 0.2, 0.16, 0.06], [-0.35, 0.44, 0.36, 0.06], [0.35, 0.56, 0.5, 0.06], [1.25, 0.58, 0.52, 0.06], [1.72, 0.53, 0.48, 0.06]], 0.46).translate(x, 0, 0));
    trim.push(loft([[-0.84, 0.13, 0.1, 0.06], [-0.6, 0.26, 0.2, 0.06]]).translate(x, 0, 0));
    const bell = lathe([[NOZ_R - 0.06, -1.95], [NOZ_R - 0.03, -2.0], [NOZ_R + 0.05, -2.24], [NOZ_R - 0.02, -2.24], [NOZ_R - 0.1, -1.95]], 24); bell.translate(x, 0.06, 0); trim.push(bell);
    const collar = new THREE.CylinderGeometry(NOZ_R - 0.02, NOZ_R + 0.02, 0.34, 24, 1, true); collar.rotateX(Math.PI / 2); collar.translate(x, 0.06, 1.86); trim.push(collar);
    const ring = new THREE.TorusGeometry(NOZ_R + 0.02, 0.035, 8, 28); ring.translate(x, 0.06, NOZ_Z + 0.03); glow.push(ring);
    const fire = new THREE.CircleGeometry(NOZ_R - 0.04, 24); fire.translate(x, 0.06, 2.04); core.push(fire);
    // Armour plates, vents and a long light on top of each engine.
    plate.push(loft([[-0.1, 0.2, 0.03, 0.56], [0.5, 0.26, 0.04, 0.6], [1.5, 0.22, 0.03, 0.58]]).translate(x + 0.05 * g, 0, 0));
    block(glow, 0.05, 0.05, 1.35, x - 0.27 * g, 0.55, 0.85);
    block(glow, 0.03, 0.08, 1.1, x + 0.6 * g, 0.12, 0.7);
    for (let i = 0; i < 4; i++) block(trim, 0.04, 0.24, 0.08, x + 0.585 * g, -0.12, 0.2 + i * 0.2);
    // Wing blade, front winglet and tail fin give each design its own outline.
    const pts = [[0.35, -0.35], [D.span - D.nx + 0.2, 0.75 + D.sweep], [D.span - D.nx + 0.2, 1.35 + D.sweep * 0.7], [0.35, 1.35]].map((q) => [q[0] * g, q[1]]);
    const w = extrude(g > 0 ? pts : pts.reverse(), 0.07, 0.03); w.rotateX(Math.PI / 2); w.translate(x, 0.02, 0); paint.push(w);
    block(glow, 0.05, 0.05, 0.55, x + (D.span - D.nx + 0.22) * g, -0.01, 1.08 + D.sweep * 0.85);
    const fin = extrude([[0.2, 0], [1.6, 0], [1.98, D.finH * 0.85], [1.45, D.finH * 0.85]], 0.06, 0.012);
    fin.rotateY(-Math.PI / 2); fin.translate(0.03, 0, 0);
    fin.applyMatrix4(new THREE.Matrix4().makeRotationZ(-(D.cant + 0.18) * g).setPosition(x + 0.3 * g, 0.42, 0)); paint.push(fin);
    const canard = extrude(g > 0 ? [[0, 0], [0.85, 0.55], [0.85, 0.8], [0, 0.62]] : [[0, 0.62], [-0.85, 0.8], [-0.85, 0.55], [0, 0]], 0.045, 0.012);
    canard.rotateX(Math.PI / 2); canard.translate(0.3 * B * g, 0.02, -2.25 * L); paint.push(canard);
    // Light lines along the nose.
    const line = new THREE.BoxGeometry(0.035, 0.035, 1.25 * L); line.rotateY(0.13 * g); line.translate(0.47 * B * g, 0.12, -1.72 * L); glow.push(line);
    for (const [hx, hz] of [[0.45 * B, -1.3], [D.nx, 0.7]]) { const disc = new THREE.CircleGeometry(0.2, 12); disc.rotateX(Math.PI / 2); disc.translate(hx * g, hz > 0 ? -0.48 : -0.22, hz); glow.push(disc); }
  }
  return { paint: merge(paint), trim: merge(trim), plate: merge(plate), glass: merge(glass), glow: merge(glow), core: merge(core) };
}

// Racing number decals, one picture per number.
const numCache = new Map();
function numberTex(n) {
  if (numCache.has(n)) return numCache.get(n);
  const c = document.createElement('canvas'); c.width = 128; c.height = 96;
  const g = c.getContext('2d');
  g.font = 'italic 800 84px Oxanium, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 12; g.strokeStyle = '#0a0d14'; g.strokeText(String(n), 62, 52); g.fillStyle = '#f4f7fb'; g.fillText(String(n), 62, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  numCache.set(n, t); return t;
}
// Panel lines, rivets and wear for the painted parts.
function hullTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#eceef2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(20,24,34,${0.05 + rnd() * 0.16})`; g.fillRect(Math.floor(rnd() * 8) * 32, Math.floor(rnd() * 8) * 32, 32, 32 * (1 + Math.floor(rnd() * 2))); }
  g.fillStyle = 'rgba(10,13,20,.8)';
  for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 1.6, 256); if (i % 2 === 0) g.fillRect(0, i * 32, 256, 1.6); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.3})`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 4 + rnd() * 18); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const geoCache = new Map();
let shared = null;
function sharedAssets() {
  if (shared) return shared;
  const radial = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [t, col] of stops) gr.addColorStop(t, col);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  // A wide jet, as broad as the nozzle where it leaves the engine and only a little narrower at the tip.
  const flame = new THREE.CylinderGeometry(NOZ_R * 0.72, NOZ_R * 0.98, 1, 24, 6, true);
  flame.rotateX(Math.PI / 2); flame.translate(0, 0, 0.5);
  shared = {
    glowTex: radial([[0, 'rgba(255,255,255,0.62)'], [0.3, 'rgba(255,255,255,0.5)'], [0.6, 'rgba(255,255,255,0.15)'], [1, 'rgba(255,255,255,0)']]),
    shadowTex: radial([[0, 'rgba(0,0,0,0.85)'], [0.55, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0)']]),
    flame,
    plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    hullTex: hullTex(),
    trimMat: new THREE.MeshStandardMaterial({ color: 0x1b2029, metalness: 0.75, roughness: 0.45 }),
    plateMat: new THREE.MeshStandardMaterial({ color: 0xb4bbc6, metalness: 0.35, roughness: 0.42 }),
    // Clear enough to see the pilot, with a strong reflection.
    glassMat: new THREE.MeshStandardMaterial({ color: 0x0c2a44, metalness: 0, roughness: 0.03, envMapIntensity: 1.6, transparent: true, opacity: 0.2, depthWrite: false }),
    pilotMat: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.42, emissive: 0xffffff, emissiveIntensity: 0.1 }),
  };
  return shared;
}

const FLAME_VERT = 'varying vec2 vUv; varying float vFace; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }';
const FLAME_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uPower; uniform float uTime; varying vec2 vUv; varying float vFace;
void main(){
  float t = clamp(vUv.y, 0.0, 1.0); // clamped: with smoothed edges the value can overshoot, and pow() of a negative breaks the picture
  float flick = 0.92 + 0.08 * sin(uTime * 53.0 + t * 21.0);
  // Fine streaks run along the jet; the middle is nearly white, the rim keeps the engine's own colour.
  float streak = 0.8 + 0.2 * sin(vUv.x * 125.6637) * sin(vUv.x * 43.9823 + uTime * 9.0);
  float a = pow(1.0 - t, 1.25) * flick * streak;
  vec3 pale = mix(uColor * vec3(0.8, 0.9, 1.6), vec3(0.12, 0.75, 1.4), 0.4);
  vec3 c = mix(uColor * vec3(0.7, 0.55, 1.5), pale, clamp(vFace * 1.3, 0.0, 1.0) * (1.0 - t * 0.75));
  // Partly covers what is behind it, so the jet keeps its colour over a bright road.
  float k = clamp(a * (0.45 + 0.4 * uPower), 0.0, 1.0);
  gl_FragColor = vec4(c * k, k * 0.85);
}`;

// The same ship as one simple piece, for ships far away: 1 drawing step instead of 7.
function farGeometry(G) {
  return mergeGeometries([[G.paint, 1, 1, 1], [G.trim, 0.09, 0.1, 0.13], [G.plate, 0.6, 0.62, 0.66], [G.glass, 0.05, 0.12, 0.2]].map(([src, r, g, b]) => {
    const o = new THREE.BufferGeometry(), n = src.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b; }
    o.setAttribute('position', src.attributes.position); o.setAttribute('normal', src.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return o;
  }));
}

export class Ship {
  constructor(look) {
    const S = sharedAssets();
    this.group = new THREE.Group();
    this.group.matrixAutoUpdate = false;
    this.paintMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: S.hullTex, metalness: 0.45, roughness: 0.34, envMapIntensity: 1.2 });
    this.glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.flameMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uPower: { value: 0.3 }, uTime: { value: 0 } },
      vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, transparent: true, side: THREE.DoubleSide, fog: false,
    });
    this.body = new THREE.Group();
    this.group.add(this.body);
    this.meshes = { paint: new THREE.Mesh(undefined, this.paintMat), trim: new THREE.Mesh(undefined, S.trimMat), plate: new THREE.Mesh(undefined, S.plateMat), glass: new THREE.Mesh(undefined, S.glassMat), glow: new THREE.Mesh(undefined, this.glowMat), core: new THREE.Mesh(undefined, this.coreMat) };
    for (const k in this.meshes) this.body.add(this.meshes[k]);
    this.meshes.glass.renderOrder = 4;
    this.farMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.4 });
    this.farMesh = new THREE.Mesh(undefined, this.farMat); this.farMesh.visible = false; this.body.add(this.farMesh); this.far = false;
    this.pilot = new THREE.Mesh(undefined, S.pilotMat); this.spin = new THREE.Mesh(undefined, this.glowMat); this.body.add(this.pilot, this.spin); this.head = 0;
    this.decal = new THREE.Mesh(S.plane, new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.body.add(this.decal);
    this.flames = [0, 1, 2, 3].map(() => new THREE.Mesh(S.flame, this.flameMat)); // as many as the design with the most engines
    this.sprites = [0, 1, 2, 3].map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })));
    for (const f of this.flames) { f.renderOrder = 5; this.body.add(f); }
    for (const s of this.sprites) { s.renderOrder = 6; this.body.add(s); }
    // Soft shadow and engine light on the road under the ship (not tilted with the body).
    this.shadow = new THREE.Mesh(S.plane, new THREE.MeshBasicMaterial({ map: S.shadowTex, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    this.shadow.scale.set(5.2, 1, 6.4); this.shadow.renderOrder = 1;
    this.pool = new THREE.Mesh(S.plane, new THREE.MeshBasicMaterial({ map: S.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.pool.renderOrder = 2;
    this.group.add(this.shadow, this.pool);
    this.engine = new THREE.Color();
    this.setLook(look);
  }

  setLook(look) {
    this.look = { ...look };
    const D = DESIGNS[look.design % DESIGNS.length];
    if (!geoCache.has(D.name)) geoCache.set(D.name, shipGeometry(D));
    const G = geoCache.get(D.name);
    for (const k in this.meshes) this.meshes[k].geometry = G[k];
    if (!geoCache.has('far-' + D.name)) geoCache.set('far-' + D.name, farGeometry(G));
    this.farMesh.geometry = geoCache.get('far-' + D.name); this.farMat.color.setHex(PAINTS[look.paint % PAINTS.length].hex); this.hasSpin = !!G.spin; this.hasDecal = !!D.decal;
    if (G.spin) this.spin.geometry = G.spin;
    const [kind, px, py, pz, size] = D.pilot;
    if (!geoCache.has('pilot-' + kind)) geoCache.set('pilot-' + kind, pilotGeometry(kind));
    this.pilot.geometry = geoCache.get('pilot-' + kind); this.pilot.position.set(px, py, pz); this.pilot.scale.setScalar(size);
    this.paintMat.color.setHex(PAINTS[look.paint % PAINTS.length].hex);
    const e = ENGINES[look.engine % ENGINES.length].rgb;
    this.engine.setRGB(e[0], e[1], e[2]);
    this.glowMat.color.setRGB(e[0] * 1.6 + 0.12, e[1] * 1.6 + 0.12, e[2] * 1.6 + 0.12);
    this.coreMat.color.setRGB(e[0] * 0.4, e[1] * 0.62, e[2] * 1.0);
    this.flameMat.uniforms.uColor.value.copy(this.engine);
    this.decal.material.map = numberTex(1 + ((look.design * 41 + look.paint * 17 + 6) % 98)); this.decal.material.needsUpdate = true;
    this.nx = D.nx; this.span = D.span;
    this.engines = D.engines;
    for (let i = 0; i < 4; i++) {
      const e = D.engines[i], f = this.flames[i], s = this.sprites[i];
      f.visible = s.visible = !!e;
      if (e) { f.position.set(e[0], e[1], e[2] - 0.06); s.position.set(e[0], e[1], e[2] + 0.5); }
    }
    if (D.decal) { const [y, z, tilt, size] = D.decal; this.decal.position.set(0, y, z); this.decal.rotation.x = tilt; this.decal.scale.set(0.74 * size, 1, 0.66 * size); }
    this.shadow.scale.set(D.span * 2.4, 1, 6.4);
    this.setFar(this.far);
  }
  setFar(far) {
    this.far = far; this.farMesh.visible = far;
    for (const k in this.meshes) if (k !== 'glow') this.meshes[k].visible = !far;
    this.pilot.visible = !far; this.spin.visible = this.hasSpin && !far; this.decal.visible = this.hasDecal && !far;
  }

  // The pilot looks where the ship is going. a: -1 (left) to 1 (right).
  turnHead(a) { this.head += (a - this.head) * 0.14; this.pilot.rotation.set(0, -this.head * 0.75, -this.head * 0.22); }

  // power 0..1 = throttle, boost 0..1 = turbo. hover = height above the road.
  setFx(power, boost, time, hover, road = true) {
    this.shadow.visible = road; this.pool.visible = road && !this.far;
    this.shadow.material.opacity = 0.6 / (1 + Math.max(0, hover - 1) * 0.25);
    const p = 0.25 + 0.6 * power + boost * 0.5;
    this.flameMat.uniforms.uPower.value = p;
    this.flameMat.uniforms.uTime.value = time;
    if (this.spin.visible) this.spin.rotation.y = time * (1.6 + 3 * power + 6 * boost);
    const len = 0.9 + 2.3 * power + 4.2 * boost, wide = 1 + 0.16 * boost;
    this.engines.forEach((e, i) => { const q = e[3] / NOZ_R; this.flames[i].scale.set(wide * q, wide * q, len * (0.45 + 0.55 * q)); });
    const e = this.engine, k = 0.26 * p;
    this.engines.forEach((n, i) => { const s = this.sprites[i], q = n[3] / NOZ_R, j = k * Math.min(1, 0.4 + 0.6 * q); s.material.color.setRGB(e.r * e.r * j, e.g * e.g * j * 1.1, e.b * j * 1.5); s.scale.setScalar((2.9 + 1.1 * power + 1.2 * boost) * (0.3 + 0.7 * q)); });
    this.shadow.position.set(0, -hover + 0.03, 0.2);
    this.pool.position.set(0, -hover + 0.05, 3.2 + 2 * boost);
    this.pool.scale.set(6 + 5 * boost, 1, 8 + 9 * boost);
    this.pool.material.color.setRGB(e.r * 0.2 * p, e.g * 0.2 * p, e.b * 0.2 * p);
  }
}
