// The shapes of the five ships, built from code. Nose to -Z, right +X, up +Y, sizes in metres.
// Each one starts from a kind of aircraft people know, so its outline reads at once, with its own details:
//   Falcon = twin-tail fighter, Manta = stealth flying wing, Dart = delta interceptor, UFO = flying saucer, Rhino = armoured attack plane.
// Every solid goes through solid(): it turns faces that point inward the right way round (otherwise a hull looks see-through)
// and keeps edges sharper than 32 degrees crisp while the rest is smooth.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';

const flat = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(o.attributes)) if (n !== 'position') o.deleteAttribute(n); return o; };
// Smooth normals, except across edges sharper than the crease angle.
function creased(g, crease) {
  const p = g.attributes.position, n = p.count, face = [], at = new Map(), out = new Float32Array(n * 3), lim = Math.cos(crease);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), key = (i) => Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3);
  for (let i = 0; i < n; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A);
    const f = B.clone().cross(C), area = f.length(); f.divideScalar(area || 1); face.push([f, area]);
    for (let j = i; j < i + 3; j++) { const k = key(j); if (!at.has(k)) at.set(k, []); at.get(k).push(i / 3); }
  }
  for (let i = 0; i < n; i++) {
    const f = face[(i / 3) | 0][0]; A.set(0, 0, 0);
    for (const t of at.get(key(i))) if (face[t][0].dot(f) > lim) A.addScaledVector(face[t][0], face[t][1]);
    if (A.lengthSq() < 1e-20) A.copy(f); A.normalize(); out.set([A.x, A.y, A.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
function solid(geo, crease = 0.56) {
  const g = flat(geo), p = g.attributes.position, n = p.count, c = [0, 0, 0];
  for (let i = 0; i < n; i++) { c[0] += p.getX(i) / n; c[1] += p.getY(i) / n; c[2] += p.getZ(i) / n; }
  let vol = 0; const v = (i) => [p.getX(i) - c[0], p.getY(i) - c[1], p.getZ(i) - c[2]];
  for (let i = 0; i < n; i += 3) { const A = v(i), B = v(i + 1), C = v(i + 2); vol += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
  if (vol < 0) for (let i = 0; i < n; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); }
  const o = creased(g, crease), q = o.attributes.position, m = o.attributes.normal, uv = new Float32Array(q.count * 2);
  // Texture laid on from above, the side or the front, in metres and the same left and right: panel lines keep one size everywhere.
  for (let i = 0; i < q.count; i += 3) {
    const nx = Math.abs(m.getX(i) + m.getX(i + 1) + m.getX(i + 2)), ny = Math.abs(m.getY(i) + m.getY(i + 1) + m.getY(i + 2)), nz = Math.abs(m.getZ(i) + m.getZ(i + 1) + m.getZ(i + 2));
    for (let j = i; j < i + 3; j++) { const x = Math.abs(q.getX(j)), y = q.getY(j), z = q.getZ(j); uv[j * 2] = 0.25 * (nx > ny && nx > nz ? y + 1 : x); uv[j * 2 + 1] = 0.25 * (nz > nx && nz > ny ? y : z); }
  }
  o.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return o;
}
function mesh(rings) { // rings of the same number of points, joined and closed at both ends
  const pos = [], N = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < N; k++) { const m = (k + 1) % N, a = rings[i][k], b = rings[i + 1][k], c = rings[i + 1][m], d = rings[i][m]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  for (const [r, f] of [[rings[0], 1], [rings[rings.length - 1], 0]]) { const c = [0, 1, 2].map((j) => r.reduce((s, q) => s + q[j], 0) / N); for (let k = 0; k < N; k++) { const a = r[k], b = r[(k + 1) % N]; if (f) pos.push(...c, ...a, ...b); else pos.push(...c, ...b, ...a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); return g;
}
// A fuselage: sections [z, half width at the edge line, height of that edge, top, bottom, width of the top, width of the bottom].
// The edge line (chine) running along the side is what makes modern jets look the way they do.
function fuselage(sections, x0 = 0, y0 = 0) {
  return mesh(sections.map(([z, w, e, t, b, tw = w * 0.62, bw = w * 0.7]) => {
    const half = [[0, t], [tw * 0.55, t - (t - e) * 0.07], [tw * 0.92, t - (t - e) * 0.32], [(tw + w) / 2, t - (t - e) * 0.7], [w, e], [bw, e - (e - b) * 0.72], [bw * 0.6, b], [0, b]];
    return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x + x0, y + y0, z]);
  }));
}
// A round or square-ish pod: sections [z, half width, half height, middle y]. sq: 2 = round, higher = squarer.
function pod(sections, x0 = 0, sq = 2, n = 20) {
  return mesh(sections.map(([z, w, h, y = 0]) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + 0.0001, c = Math.cos(a), s = Math.sin(a); return [x0 + w * Math.sign(c) * Math.abs(c) ** (2 / sq), y + h * Math.sign(s) * Math.abs(s) ** (2 / sq), z]; })));
}
// A wing with a real wing section: stations [x, front z, back z, y, thickness] from the root to the tip. g = side.
const FOIL = [[0, 0], [0.05, 0.42], [0.2, 0.86], [0.4, 1], [0.7, 0.62], [1, 0.05]];
function wing(stations, g = 1) {
  return mesh(stations.map(([x, a, b, y, t]) => [...FOIL.map(([u, h]) => [x * g, y + (h * t) / 2, a + (b - a) * u]), ...FOIL.slice(1).reverse().map(([u, h]) => [x * g, y - (h * t) / 2, a + (b - a) * u])]));
}
// A tail fin: stations [height, front z, back z, thickness], standing at x, y and leaning out by lean (radians).
function fin(stations, x, y, lean) {
  return wing(stations.map(([h, a, b, t]) => [h, a, b, 0, t])).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2 - lean).setPosition(x, y, 0));
}
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
function strip(a, b, w = 0.04) { // a thin light between two points
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  return new THREE.BoxGeometry(w, w, d.length()).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
}
const parts = () => ({ paint: [], trim: [], plate: [], glass: [], glow: [], core: [] });
const finish = (P) => { const o = {}; for (const k in P) o[k] = mergeGeometries(P[k].map((g) => (k === 'glow' || k === 'core' ? plain(g) : solid(g)))); return o; };
const plain = (g) => { const o = g.index ? g.toNonIndexed() : g; if (!o.attributes.normal) o.computeVertexNormals(); for (const n of Object.keys(o.attributes)) if (n !== 'position' && n !== 'normal') o.deleteAttribute(n); return o; };

// One engine: petals round the nozzle, a dark throat, a glowing ring and the fire inside.
function nozzle(P, [x, y, z, r]) {
  const ring = (z0, z1, r0, r1, t) => mesh([[z0, r0], [z1, r1], [z1, r1 - t], [z0, r0 - t], [z0, r0]].map(([zz, rr]) => Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zz]; })));
  P.trim.push(ring(z - 0.42, z - 0.1, r * 1.12, r * 1.12, 0.07), ring(z - 0.12, z + 0.06, r * 1.1, r * 0.98, 0.06));
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; P.trim.push(new THREE.BoxGeometry(r * 0.34, 0.035, 0.26).applyMatrix4(new THREE.Matrix4().makeRotationZ(a - Math.PI / 2).setPosition(x + Math.cos(a) * r * 1.13, y + Math.sin(a) * r * 1.13, z - 0.1))); }
  P.glow.push(new THREE.TorusGeometry(r * 0.96, 0.016 + r * 0.03, 8, 32).translate(x, y, z + 0.05));
  P.core.push(new THREE.CircleGeometry(r * 0.94, 24).translate(x, y, z - 0.14));
}
// A cockpit: clear bubble, dark tub under the pilot, and the frame across the glass.
function cockpit(P, w, h, l, y, z, arches = [-0.42, 0.4]) {
  P.glass.push(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(w, h, l).translate(0, y, z));
  P.trim.push(pod([[z - l * 0.96, w * 0.1, 0.02, y], [z - l * 0.6, w * 0.84, 0.05, y], [z, w * 1.05, 0.06, y], [z + l * 0.6, w * 0.84, 0.05, y], [z + l * 0.96, w * 0.1, 0.02, y]]));
  for (const u of arches) { const s = Math.sqrt(1 - u * u) * 1.012; P.trim.push(new THREE.TorusGeometry(1, 0.045, 6, 24, Math.PI).scale(w * s, h * s, 0.8).translate(0, y, z + u * l)); }
}
// An air intake: a painted mouth with a dark hole, cut at a slant.
function intake(P, x, y, z, w, h, len, slant = 0.25) {
  const q = (zz, k, s) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * w * k, y + b * h * k, zz + (b > 0 ? -slant : slant) * s]);
  P.paint.push(mesh([q(z, 1, 1), q(z + len, 1.04, 0.4)])); P.trim.push(mesh([q(z - 0.012, 0.84, 1), q(z + 0.2, 0.84, 1)]));
}

// Falcon: the twin-tail fighter. Flat-sided nose with a sharp edge, wide shoulders with intakes, clipped wings, two leaning tails.
function falcon(D) {
  const P = parts();
  P.paint.push(fuselage([[-3.55, 0.02, 0, 0.02, -0.02], [-3.0, 0.17, 0, 0.12, -0.1], [-2.2, 0.34, 0.02, 0.27, -0.19], [-1.35, 0.5, 0.04, 0.38, -0.25], [-0.5, 0.86, 0.06, 0.42, -0.3, 0.5, 0.72], [0.5, 1.02, 0.06, 0.46, -0.32, 0.62, 0.84], [1.4, 0.96, 0.05, 0.42, -0.3, 0.7, 0.8], [2.0, 0.84, 0.04, 0.36, -0.26, 0.7, 0.72]]));
  cockpit(P, 0.31, 0.42, 0.95, 0.3, -1.25);
  P.paint.push(fuselage([[-0.55, 0.2, 0.36, 0.5, 0.3], [0.2, 0.24, 0.4, 0.6, 0.3], [1.2, 0.16, 0.4, 0.55, 0.3], [2.05, 0.05, 0.36, 0.42, 0.3]])); // spine behind the glass
  P.plate.push(box(0.05, 0.03, 1.3, 0, 0.605, 0.7, 0.03));
  P.trim.push(box(0.5, 0.2, 0.5, 0, 0.05, 1.95));
  for (const g of [1, -1]) {
    intake(P, 0.72 * g, 0.0, -0.95, 0.22, 0.25, 0.9);
    P.paint.push(wing([[0.75, -0.75, 1.75, 0.05, 0.2], [1.3, -0.15, 1.72, 0.03, 0.15], [2.25, 0.92, 1.5, -0.01, 0.07], [2.4, 1.2, 1.5, -0.02, 0.04]], g));
    P.paint.push(wing([[0.75, 1.55, 2.6, 0.02, 0.12], [1.55, 2.2, 2.85, 0.0, 0.06], [1.7, 2.45, 2.85, 0.0, 0.03]], g)); // tail planes
    P.paint.push(fin([[-0.1, 0.75, 2.15, 0.13], [0.8, 1.45, 2.3, 0.07], [0.98, 1.72, 2.32, 0.04]], 0.78 * g, 0.34, 0.46 * g));
    P.plate.push(fin([[0.62, 1.32, 2.26, 0.1], [0.74, 1.42, 2.29, 0.09]], 0.78 * g, 0.34, 0.46 * g)); // light band on the tail
    P.plate.push(wing([[1.62, 0.32, 1.66, 0.026, 0.145], [1.82, 0.54, 1.62, 0.016, 0.125]], g)); // and on the wing
    P.trim.push(wing([[1.0, 1.42, 1.78, 0.045, 0.1], [1.55, 1.36, 1.7, 0.03, 0.09]], g)); // flap
    P.trim.push(pod([[0.5, 0.02, 0.02, -0.03], [0.75, 0.055, 0.055, -0.03], [1.75, 0.055, 0.055, -0.03], [1.9, 0.02, 0.02, -0.03]], 2.42 * g)); // rail on the tip
    P.trim.push(pod([[0.9, 0.36, 0.3, 0.08], [1.6, 0.47, 0.42, 0.08], [2.05, 0.46, 0.44, 0.08]], 0.47 * g));
    P.glow.push(strip([0.36 * g, 0.03, -2.15], [0.52 * g, 0.05, -1.3], 0.03), strip([2.43 * g, 0.04, 0.8], [2.43 * g, 0.04, 1.7], 0.045));
    P.glow.push(new THREE.CircleGeometry(0.2, 14).rotateX(Math.PI / 2).translate(0.5 * g, -0.335, 0.5));
  }
  for (const e of D.engines) nozzle(P, e);
  return finish(P);
}

// Manta: the stealth jet. One wing and nothing else: no tail, a zigzag back edge, engines hidden in two humps on top.
function manta(D) {
  const P = parts(), zig = [[0, -2.2, 2.2, 0.06, 0.78], [0.32, -1.92, 1.92, 0.06, 0.74], [0.72, -1.55, 1.55, 0.05, 0.56], [1.15, -1.14, 1.93, 0.03, 0.38], [1.6, -0.71, 1.5, 0.02, 0.26], [2.05, -0.28, 1.1, 0.01, 0.17], [2.6, 0.25, 1.58, 0.0, 0.09], [3.05, 0.68, 1.16, 0.0, 0.03]];
  P.paint.push(mesh([...zig.slice(1).reverse().map(([x, a, b, y, t]) => [-x, a, b, y, t]), ...zig].map(([x, a, b, y, t]) => [...FOIL.map(([u, h]) => [x, y + h * t * 0.6, a + (b - a) * u]), ...FOIL.slice(1).reverse().map(([u, h]) => [x, y - h * t * 0.36, a + (b - a) * u])])));
  P.paint.push(fuselage([[-1.75, 0.12, 0.2, 0.26, 0.1], [-1.1, 0.42, 0.24, 0.5, 0.1], [-0.2, 0.5, 0.26, 0.64, 0.1], [0.8, 0.4, 0.22, 0.52, 0.1], [2.0, 0.1, 0.1, 0.16, 0.05]]));
  cockpit(P, 0.36, 0.4, 0.68, 0.46, -0.72, [-0.35, 0.45]);
  for (const g of [1, -1]) {
    P.paint.push(fuselage([[-0.72, 0.3, 0.14, 0.42, 0.0, 0.26], [0.1, 0.36, 0.14, 0.48, 0.0], [0.9, 0.36, 0.12, 0.4, -0.04], [1.5, 0.4, 0.1, 0.32, -0.06]], 0.84 * g)); // engine hump
    P.trim.push(mesh([[-0.8, 1], [-0.55, 1]].map(([z, k]) => [[-0.27, 0.13], [-0.14, 0.38], [0, 0.29], [0.14, 0.38], [0.27, 0.13]].map(([x, y]) => [0.84 * g + x * k, y, z + Math.abs(x) * 0.6])))); // zigzag intake
    P.plate.push(wing([[1.7, -0.36, -0.16, 0.1, 0.08], [2.75, 0.62, 0.72, 0.035, 0.03]], g));
    for (const [a, b] of [[zig[1], zig[2]], [zig[2], zig[4]], [zig[4], zig[6]], [zig[6], zig[7]]]) P.glow.push(strip([a[0] * g, a[3], a[1] - 0.015], [b[0] * g, b[3], b[1] - 0.015], 0.03)); // light along the front edge
    P.trim.push(wing([[1.28, 1.5, 1.83, 0.03, 0.1], [1.92, 0.92, 1.24, 0.012, 0.08]], g), wing([[2.14, 0.9, 1.2, 0.01, 0.07], [2.54, 1.24, 1.54, 0.0, 0.05]], g)); // moving flaps
    P.glow.push(new THREE.CircleGeometry(0.24, 14).rotateX(Math.PI / 2).translate(0.75 * g, -0.2, 0.5));
    P.trim.push(pod([[1.1, 0.36, 0.2, 0.12], [1.62, 0.44, 0.21, 0.12]], 0.84 * g, 5));
  }
  for (const e of D.engines) nozzle(P, e);
  return finish(P);
}

// Dart: the interceptor. A long needle, one huge engine, a clean delta wing, little wings by the nose and one tall tail.
function dart(D) {
  const P = parts();
  P.trim.push(pod([[-4.75, 0.012, 0.012, 0.02], [-4.0, 0.03, 0.03, 0.02], [-3.75, 0.075, 0.075, 0.02]])); // probe
  P.paint.push(pod([[-3.8, 0.07, 0.07, 0.02], [-3.1, 0.19, 0.19, 0.04], [-2.2, 0.31, 0.32, 0.06], [-1.2, 0.41, 0.42, 0.09], [-0.2, 0.52, 0.5, 0.11], [0.9, 0.64, 0.62, 0.14], [1.7, 0.71, 0.7, 0.16], [2.12, 0.7, 0.69, 0.16]], 0, 2.2, 28));
  cockpit(P, 0.27, 0.42, 0.85, 0.36, -1.45);
  P.paint.push(fuselage([[-0.75, 0.16, 0.5, 0.66, 0.4], [0.2, 0.17, 0.56, 0.78, 0.4], [1.2, 0.13, 0.7, 0.9, 0.5], [2.1, 0.07, 0.8, 0.9, 0.6]]));
  P.paint.push(fin([[-0.1, 0.35, 2.3, 0.15], [0.75, 1.3, 2.5, 0.09], [1.2, 1.85, 2.65, 0.04]], 0, 0.78, 0));
  P.plate.push(fin([[0.62, 1.14, 2.47, 0.115], [0.8, 1.35, 2.52, 0.1]], 0, 0.78, 0));
  P.glow.push(strip([0, 0.92, 0.42], [0, 1.97, 1.86], 0.03));
  for (const g of [1, -1]) {
    intake(P, 0.58 * g, 0.06, -0.62, 0.17, 0.3, 1.3, -0.22);
    P.paint.push(wing([[0.45, -0.85, 2.1, -0.06, 0.2], [1.1, 0.25, 2.05, -0.09, 0.14], [2.1, 1.72, 2.0, -0.13, 0.05], [2.2, 1.9, 2.0, -0.13, 0.03]], g));
    P.paint.push(wing([[0.25, -2.45, -1.75, 0.08, 0.09], [0.92, -1.82, -1.5, 0.12, 0.04], [1.0, -1.7, -1.5, 0.12, 0.02]], g)); // canards
    P.plate.push(wing([[1.18, 0.4, 0.62, -0.09, 0.13], [2.0, 1.6, 1.68, -0.128, 0.055]], g)); // light front edge
    P.trim.push(wing([[0.72, 1.72, 2.16, -0.07, 0.12], [1.72, 1.76, 2.08, -0.115, 0.07]], g)); // flap
    P.trim.push(pod([[0.75, 0.02, 0.02, -0.2], [1.0, 0.12, 0.12, -0.2], [1.8, 0.2, 0.2, -0.2]], 1.12 * g)); // small booster
    P.glow.push(strip([0.46 * g, 0.02, -0.92], [1.1 * g, -0.09, 0.19], 0.035), strip([1.1 * g, -0.09, 0.19], [2.18 * g, -0.13, 1.82], 0.035));
    P.glow.push(new THREE.CircleGeometry(0.18, 14).rotateX(Math.PI / 2).translate(0.9 * g, -0.22, 1.1));
  }
  for (const e of D.engines) nozzle(P, e);
  return finish(P);
}

// UFO: the flying saucer everybody knows. A solid disc in two rings, a glass dome, lights that run round the rim.
function ufo(D) {
  const P = parts(), spin = [], N = 56;
  const disc = (pts, squash = 1) => mesh(pts.map(([r, y]) => Array.from({ length: N }, (_, k) => { const a = (k / N) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r * squash]; })));
  P.paint.push(disc([[0.95, 0.5], [1.15, 0.46], [1.7, 0.32], [2.12, 0.17], [2.3, 0.07], [2.3, -0.02], [2.05, -0.12], [1.5, -0.24], [0.95, -0.3]]));
  P.trim.push(disc([[2.2, 0.1], [2.38, 0.07], [2.41, 0.03], [2.38, -0.02], [2.2, -0.05]]), disc([[1.0, 0.44], [1.0, 0.56], [0.9, 0.58], [0.86, 0.52]]), disc([[1.3, -0.2], [1.2, -0.36], [0.8, -0.46], [0.6, -0.46]]));
  for (let i = 0; i < 12; i++) { // ribs and light plates on the top
    const a = (i / 12) * Math.PI * 2 + 0.13, M = new THREE.Matrix4().makeRotationY(-a);
    P.trim.push(mesh([[1.1, 0.485, 0.03], [1.7, 0.335, 0.035], [2.16, 0.165, 0.03]].map(([r, y, w]) => [[r, y + 0.02, -w], [r, y + 0.02, w], [r, y - 0.06, w], [r, y - 0.06, -w]])).applyMatrix4(M));
    if (i % 3 === 1) P.plate.push(mesh([-0.2, -0.1, 0, 0.1, 0.2].map((b) => [[1.22, 0.455], [1.74, 0.322], [1.74, 0.28], [1.22, 0.41]].map(([r, y]) => [Math.cos(b) * r, y, Math.sin(b) * r]))).applyMatrix4(M.clone().multiply(new THREE.Matrix4().makeRotationY(-0.26))));
  }
  for (const [x, z] of [[0, -1.35], [1.17, 0.68], [-1.17, 0.68]]) P.trim.push(new THREE.SphereGeometry(0.26, 16, 10).scale(1, 0.8, 1).translate(x, -0.26, z)); // three pads underneath
  P.glow.push(new THREE.TorusGeometry(0.98, 0.028, 8, 56).rotateX(Math.PI / 2).translate(0, 0.57, 0), new THREE.TorusGeometry(1.42, 0.035, 8, 56).rotateX(Math.PI / 2).translate(0, -0.26, 0), new THREE.CircleGeometry(0.6, 28).rotateX(Math.PI / 2).translate(0, -0.47, 0));
  P.glass.push(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.88, 0.9, 0.88).translate(0, 0.54, 0));
  P.trim.push(new THREE.CylinderGeometry(0.86, 0.86, 0.06, 32).translate(0, 0.52, 0), box(0.62, 0.16, 0.18, 0, 0.6, -0.5, -0.5));
  P.glow.push(box(0.5, 0.012, 0.1, 0, 0.69, -0.47, -0.5)); // control desk
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; spin.push(new THREE.SphereGeometry(i % 2 ? 0.05 : 0.085, 10, 8).translate(Math.cos(a) * 2.2, 0.15, Math.sin(a) * 2.2)); }
  for (const [x, y, z, r] of D.engines) P.trim.push(pod([[z - 0.9, r * 0.8, r * 0.5, y], [z - 0.4, r * 1.2, r * 1.15, y], [z - 0.1, r * 1.15, r * 1.12, y]], x));
  for (const e of D.engines) nozzle(P, e);
  const G = finish(P); G.spin = mergeGeometries(spin.map(plain)); return G;
}

// Rhino: the armoured attack plane. Blunt nose with a big gun (its horn), thick straight wings, two engines up on its back, twin tail.
function rhino(D) {
  const P = parts();
  P.paint.push(pod([[-2.75, 0.22, 0.2, 0.0], [-2.5, 0.42, 0.38, 0.02], [-1.8, 0.58, 0.54, 0.06], [-0.8, 0.66, 0.62, 0.1], [0.6, 0.66, 0.6, 0.1], [1.6, 0.5, 0.42, 0.16], [2.5, 0.24, 0.2, 0.24], [2.75, 0.1, 0.1, 0.26]], 0, 3, 28));
  P.trim.push(pod([[-3.0, 0.15, 0.15, -0.08], [-2.4, 0.2, 0.2, -0.08]], 0)); // the horn: seven barrels
  for (let k = 0; k < 7; k++) { const a = (k / 6) * Math.PI * 2, r = k < 6 ? 0.09 : 0; P.trim.push(new THREE.CylinderGeometry(0.034, 0.034, 1.0, 10).rotateX(Math.PI / 2).translate(Math.cos(a) * r, -0.08 + Math.sin(a) * r, -3.35)); }
  P.trim.push(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 20).rotateX(Math.PI / 2).translate(0, -0.08, -3.6));
  cockpit(P, 0.38, 0.48, 0.82, 0.54, -1.25, [-0.5, 0.05, 0.55]);
  P.plate.push(pod([[-2.05, 0.6, 0.1, -0.16], [-1.0, 0.71, 0.16, -0.2], [0.5, 0.71, 0.16, -0.2], [1.0, 0.6, 0.1, -0.12]], 0, 4)); // the armoured tub
  P.paint.push(wing([[-1.2, 1.75, 2.75, 0.32, 0.12], [1.2, 1.75, 2.75, 0.32, 0.12]])); // tail plane from fin to fin
  for (const g of [1, -1]) {
    P.paint.push(wing([[0.45, -0.7, 0.95, -0.12, 0.3], [1.3, -0.62, 0.86, -0.1, 0.26], [2.4, -0.3, 0.72, 0.06, 0.16], [2.6, 0.0, 0.66, 0.1, 0.08]], g));
    P.trim.push(wing([[0.75, 0.62, 1.04, -0.11, 0.14], [2.2, 0.52, 0.84, 0.04, 0.09]], g));
    P.plate.push(wing([[1.92, -0.47, 0.8, -0.01, 0.215], [2.16, -0.4, 0.77, 0.026, 0.195]], g));
    P.paint.push(pod([[-1.15, 0.05, 0.05, -0.2], [-0.8, 0.17, 0.18, -0.2], [0.6, 0.2, 0.21, -0.2], [1.25, 0.06, 0.06, -0.18]], 1.22 * g)); // wheel pods
    for (const [x, y] of [[1.68, -0.22], [2.08, -0.16]]) P.trim.push(pod([[-0.72, 0.01, 0.01, y], [-0.52, 0.08, 0.08, y], [0.5, 0.08, 0.08, y], [0.62, 0.05, 0.05, y]], x * g), box(0.03, 0.16, 0.5, x * g, y + 0.1, 0)); // loads under the wing
    // Engines: short fat barrels on the shoulders.
    P.paint.push(pod([[-0.2, 0.44, 0.44, 0.76], [0.1, 0.54, 0.54, 0.76], [0.9, 0.54, 0.54, 0.76], [1.5, 0.47, 0.47, 0.76]], 0.74 * g, 2, 28));
    P.trim.push(pod([[-0.23, 0.38, 0.38, 0.76], [0.0, 0.38, 0.38, 0.76]], 0.74 * g, 2, 24), pod([[-0.42, 0.01, 0.01, 0.76], [-0.2, 0.13, 0.13, 0.76]], 0.74 * g));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; P.plate.push(box(0.03, 0.26, 0.02, 0.74 * g + Math.cos(a) * 0.24, 0.76 + Math.sin(a) * 0.24, -0.245, 0, 0, a - Math.PI / 2)); } // fan
    P.trim.push(pod([[0.42, 0.553, 0.553, 0.76], [0.52, 0.553, 0.553, 0.76]], 0.74 * g, 2, 28));
    P.paint.push(box(0.3, 0.34, 0.9, 0.44 * g, 0.55, 0.65, 0, 0, -0.5 * g)); // pylon
    P.paint.push(fin([[-0.35, 1.75, 2.72, 0.09], [0.2, 1.62, 2.82, 0.12], [0.95, 1.95, 2.84, 0.07], [1.05, 2.15, 2.8, 0.03]], 1.2 * g, 0.34, 0.06 * g));
    P.plate.push(fin([[0.6, 1.78, 2.835, 0.105], [0.76, 1.85, 2.842, 0.098]], 1.2 * g, 0.34, 0.06 * g));
    P.glow.push(strip([2.6 * g, 0.12, 0.0], [2.6 * g, 0.12, 0.64], 0.05), strip([0.68 * g, 0.12, -1.7], [0.7 * g, 0.12, -0.8], 0.03));
    P.glow.push(new THREE.CircleGeometry(0.2, 14).rotateX(Math.PI / 2).translate(1.22 * g, -0.42, 0.1));
  }
  for (const e of D.engines) nozzle(P, e);
  return finish(P);
}

export const HULLS = { Falcon: falcon, Manta: manta, Dart: dart, UFO: ufo, Rhino: rhino };
