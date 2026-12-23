// A small modelling kit: boxes, tubes, roofs and leaves collected into one mesh per material.
import * as THREE from 'three';
import { plankTex, shingleTex, stoneTex, brickTex, metalTex, hayTex, soilTex, barkTex } from './textures.js';
import { withWorld, U } from './world.js';
import { rng, clamp, smooth } from './util.js';

export const NIGHT = { value: 0 };
const _c = new THREE.Color(), lin = c => { if (Array.isArray(c)) return c; _c.set(c); return [_c.r, _c.g, _c.b]; };
export class Kit {
  constructor() { this.b = {}; this.st = [new THREE.Matrix4()]; }
  get M() { return this.st[this.st.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { this.st.push(this.M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)))); return this; }
  pop() { this.st.pop(); return this; }
  buf(m) { return this.b[m] || (this.b[m] = { p: [], n: [], u: [], c: [], i: [] }); }
  poly(m, pts, uvs, col, nrm) { // flat polygon, counter clockwise
    const B = this.buf(m), k = B.p.length / 3, v = pts.map(p => new THREE.Vector3(...p).applyMatrix4(this.M)), n = nrm ? new THREE.Vector3(...nrm).transformDirection(this.M) : new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).normalize(), c = lin(col || '#fff');
    v.forEach((q, i) => { B.p.push(q.x, q.y, q.z); B.n.push(n.x, n.y, n.z); B.u.push(...uvs[i]); B.c.push(...(Array.isArray(c[0]) ? c[i] : c)); });
    for (let i = 1; i < pts.length - 1; i++) B.i.push(k, k + i, k + i + 1); return this;
  }
  box(m, w, h, d, x, y, z, col, o = {}) { // y is the bottom
    this.push(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const a = w / 2, b = d / 2, s = o.uv || .42, r = o.off ?? (x * 1.7 + z * 2.3 + y), G = o.grain === 'x';
    const f = (p, u, v) => this.poly(m, p, u.map((q, i) => G ? [v[i] * s + r, q * s] : [q * s + r, v[i] * s]), o.shade ? null : col);
    f([[-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]], [-a, a, a, -a], [0, 0, h, h]); f([[a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b]], [-a, a, a, -a], [0, 0, h, h]);
    f([[a, 0, b], [a, 0, -b], [a, h, -b], [a, h, b]], [-b, b, b, -b], [0, 0, h, h]); f([[-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, h, -b]], [-b, b, b, -b], [0, 0, h, h]);
    const g2 = G || w > d; const t = (p, u, v) => this.poly(m, p, u.map((q, i) => g2 ? [v[i] * s + r, q * s] : [q * s + r, v[i] * s]), col); t([[-a, h, b], [a, h, b], [a, h, -b], [-a, h, -b]], [-a, a, a, -a], [b, b, -b, -b]); t([[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], [-a, a, a, -a], [b, b, -b, -b]);
    return this.pop();
  }
  cyl(m, r0, r1, h, x, y, z, col, o = {}) { // tapered cylinder standing on y
    this.push(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const B = this.buf(m), N = o.seg || 12, k = B.p.length / 3, c = lin(col || '#fff'), v = new THREE.Vector3(), s = o.uv || .42, sl = (r0 - r1) / h;
    for (let j = 0; j < 2; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = j ? r1 : r0; v.set(Math.cos(a) * r, j * h, Math.sin(a) * r).applyMatrix4(this.M); B.p.push(v.x, v.y, v.z); v.set(Math.cos(a), sl, Math.sin(a)).transformDirection(this.M); B.n.push(v.x, v.y, v.z); B.u.push(o.grain === 'x' ? j * h * s : i / N * Math.max(1, Math.round(6.28 * Math.max(r0, r1) * s)), o.grain === 'x' ? i / N : j * h * s); B.c.push(...c); }
    for (let i = 0; i < N; i++) { const a = k + i, b = a + N + 1; B.i.push(a, b, a + 1, a + 1, b, b + 1); }
    if (o.cap !== false) for (const [r, y, d] of [[r1, h, 1], [r0, 0, -1]]) if (r > .001) { const p = [], u = []; for (let i = 0; i < N; i++) { const a = -d * i / N * Math.PI * 2; p.push([Math.cos(a) * r, y, Math.sin(a) * r]); u.push([Math.cos(a) * r * s, Math.sin(a) * r * s]); } this.poly(m, p, u, col); }
    return this.pop();
  }
  ball(m, r, x, y, z, col, o = {}) { const g = new THREE.SphereGeometry(1, o.seg || 10, o.seg2 || 7); this.push(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0); const R = Array.isArray(r) ? r : [r, r, r]; g.scale(...R); this.geo(m, g, col); return this.pop(); }
  geo(m, g, col) { const B = this.buf(m), k = B.p.length / 3, v = new THREE.Vector3(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = lin(col || '#fff'); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(this.M); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).transformDirection(this.M); B.n.push(v.x, v.y, v.z); B.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); B.c.push(...c); } const I = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i); for (let i = 0; i < I.length; i++) B.i.push(k + I[i]); return this; }
  prof(m, pts, w, col, o = {}) { // side outline (z, y) pushed out to width w with rounded edges, for car and truck bodies
    const b = o.bevel ?? .05, s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, w - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: o.seg || 2, curveSegments: 6 }); g.translate(0, 0, -w / 2 + b); g.rotateY(-Math.PI / 2);
    this.push(o.x || 0, o.y || 0, o.z || 0); this.geo(m, g, col); return this.pop();
  }
  tube(m, pts, rad, col, N = 7, uvs = .5) { // bent tapered tube through points
    const B = this.buf(m), k = B.p.length / 3, c = lin(col || '#fff'), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(); let L = 0;
    pts.forEach((p, j) => { const q = pts[Math.min(j + 1, pts.length - 1)], w = pts[Math.max(j - 1, 0)]; t.set(q[0] - w[0], q[1] - w[1], q[2] - w[2]).normalize(); a.set(1, 0, 0); if (Math.abs(t.x) > .9) a.set(0, 0, 1); b.crossVectors(t, a).normalize(); a.crossVectors(b, t); if (j) L += Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1], p[2] - pts[j - 1][2]);
      for (let i = 0; i <= N; i++) { const g = i / N * 6.28318, cs = Math.cos(g), sn = Math.sin(g), nx = a.x * cs + b.x * sn, ny = a.y * cs + b.y * sn, nz = a.z * cs + b.z * sn; v.set(p[0] + nx * rad[j], p[1] + ny * rad[j], p[2] + nz * rad[j]).applyMatrix4(this.M); B.p.push(v.x, v.y, v.z); v.set(nx, ny, nz).transformDirection(this.M); B.n.push(v.x, v.y, v.z); B.u.push(i / N * 2, L * uvs); B.c.push(...c); } });
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < N; i++) { const q = k + j * (N + 1) + i, w = q + N + 1; B.i.push(q, q + 1, w, q + 1, w + 1, w); } return this;
  }
  blade(m, x, y, z, dir, len, wid, rise, droop, c0, c1, seg = 3) { // curved leaf strip, coloured from base to tip
    const B = this.buf(m), k = B.p.length / 3, a = lin(c0).slice(), b = lin(c1).slice(), dx = Math.cos(dir), dz = Math.sin(dir), v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) { const t = i / seg, h = len * t, w = wid * 1.55 * (i === seg ? .04 : Math.sin(Math.min(1, t * 1.15 + .28) * 3.0) * .5 + .12), px = x + dx * h * (1 - rise * (1 - t * .5)), py = y + len * (rise * t * 1.25 - droop * t * t), pz = z + dz * h * (1 - rise * (1 - t * .5)); n.set(-dx * .35, 1, -dz * .35).transformDirection(this.M);
      for (const s of [-1, 1]) { v.set(px - dz * w * s, py, pz + dx * w * s).applyMatrix4(this.M); B.p.push(v.x, v.y, v.z); B.n.push(n.x, n.y, n.z); B.u.push(s * .5 + .5, t); for (let q = 0; q < 3; q++) B.c.push(a[q] + (b[q] - a[q]) * t); } if (i < seg) { const q = k + i * 2; B.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } return this;
  }
  card(m, x, y, z, nrm, size, spin, col, light) { const n = new THREE.Vector3(...nrm).normalize(), t = new THREE.Vector3(Math.cos(spin), .3, Math.sin(spin)).cross(n).normalize(), b = new THREE.Vector3().crossVectors(n, t), h = size / 2, P = (u, v) => [x + (t.x * u + b.x * v) * h, y + (t.y * u + b.y * v) * h, z + (t.z * u + b.z * v) * h]; return this.poly(m, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], col, light); }
  geometry(m, ao = 0) { const B = this.b[m]; if (!B) return null; const g = new THREE.BufferGeometry(); if (ao) for (let i = 0; i < B.c.length; i += 3) { const k = .62 + .38 * smooth(-.1, ao, B.p[i + 1]); B.c[i] *= k; B.c[i + 1] *= k; B.c[i + 2] *= k; } g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i); g.computeBoundingSphere(); return g; }
  parts(ao = .9) { return Object.keys(this.b).map(m => ({ m, g: this.geometry(m, ao) })); }
  group(ao = .9) { const o = new THREE.Group(); for (const { m, g } of this.parts(ao)) { const e = new THREE.Mesh(g, mat(m)); e.castShadow = m !== 'glass'; e.receiveShadow = true; o.add(e); } return o; }
}

/* ---------- materials ---------- */
const mats = {};
export function mat(name) {
  if (mats[name]) return mats[name];
  const T = { wood: plankTex, shingle: shingleTex, stone: stoneTex, brick: brickTex, metal: metalTex, soil: soilTex, bark: () => barkTex('oak'), birch: () => barkTex('birch'), pinebark: () => barkTex('pine') }[name], o = { vertexColors: true, roughness: .85, metalness: 0 };
  if (T) { const t = T(); o.map = t.map; o.normalMap = t.normalMap; } if (name === 'hay') o.map = hayTex();
  if (name === 'metal') { o.roughness = .42; o.metalness = .55; } if (name === 'gloss') { o.roughness = .28; o.metalness = .1; } if (name === 'chrome') { o.roughness = .34; o.metalness = .3; } if (name === 'rubber') o.roughness = .7; if (name === 'glass') { o.roughness = .08; o.metalness = .25; } if (name === 'pane') { o.roughness = .06; o.transparent = true; o.opacity = .3; o.depthWrite = false; o.side = THREE.DoubleSide; }
  if (name === 'crop') { o.side = THREE.DoubleSide; o.roughness = .75; }
  const M = new THREE.MeshStandardMaterial(o); if (M.normalMap) M.normalScale.set(.8, .8);
  const see = { crop: 0, soil: 0 }[name] ?? 1.02;
  M.onBeforeCompile = s => {
    withWorld(s); s.uniforms.uNight = NIGHT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime, uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wq = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq;
      #endif
      wq = modelMatrix * wq; vW = wq.xyz;
      ${name === 'crop' ? 'float hh = max(position.y, 0.); float sw = sin(uTime * 2.1 + vW.x * .8 + vW.z * .5) * .6 + sin(uTime * 3.7 + vW.z * 1.7) * .4; transformed.xz += (vec2(.9, .5) * sw * .07 + vec2(.05, .02)) * uWind * hh * hh;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <clipping_planes_fragment>', `${see ? `seeThrough(vW, ${see.toFixed(2)});` : ''}`)
      .replace('#include <opaque_fragment>', `outgoingLight *= cloudShade(vW); ${name === 'glass' ? 'outgoingLight += vec3(1., .62, .25) * uNight * 1.5;' : ''} ${name === 'crop' ? 'outgoingLight += diffuseColor.rgb * uSunCol * .1 * pow(max(dot(normalize(vW - uCam), uSunDir), 0.), 2.);' : ''}\n#include <opaque_fragment>`);
    if (name === 'crop') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  M.customProgramCacheKey = () => 'kit-' + name;
  return mats[name] = M;
}
