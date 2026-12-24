// Builds one merged geometry per machine, with colour, metal, roughness and glow stored per vertex.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();
// material: [colour, metal, roughness, glow, accent]  (accent 1 = takes the machine's level colour)
export const M = {
  white: [0xe6e9ea, .1, .42], shell: [0xcdd4d8, .25, .4], grey: [0x7d8992, .45, .45], dark: [0x2c3238, .5, .5], black: [0x15181c, .2, .6],
  steel: [0xb4bdc4, .95, .28], chrome: [0xdde3e8, 1, .12], iron: [0x5b646c, .85, .5], brass: [0xc79a4b, .95, .3], copper: [0xd1743c, .95, .3],
  acc: [0xffffff, .15, .38, 0, 1], accGlow: [0xffffff, 0, .5, 2.2, 1], red: [0xc9382b, .15, .42], blue: [0x24588c, .2, .4], navy: [0x1d3550, .3, .42], teal: [0x1d7a78, .2, .42],
  hot: [0xff4e0c, 0, .8, 4.2], warm: [0xffd9a0, 0, .6, 2.4], cyan: [0x58e0ff, 0, .5, 3], green: [0x46f08a, 0, .5, 3], redGlow: [0xff3a2a, 0, .5, 3], glass: [0x8fc4d8, .6, .06], glassD: [0x1b3442, .75, .08],
  rubber: [0x1d1f22, 0, .85], concrete: [0xa3a39c, 0, .85], hazard: [0xf2b21d, .05, .5], brick: [0x9a4c38, 0, .8], wood: [0xa0713f, 0, .75], card: [0xc4935a, 0, .85], leaf: [0x4b7a35, 0, .9], bark: [0x5d4531, 0, .9],
};
export class G {
  constructor() { this.P = []; this.N = []; this.C = []; this.A = []; this.I = []; this.U = []; this.n = 0; }
  add(g, mat, m4) {
    const [col, me = 0, ro = .6, em = 0, ac = 0] = mat, p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv; _c.set(col);
    if (m4) _n.getNormalMatrix(m4);
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i); if (m4) _v.applyMatrix4(m4); this.P.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(nn, i); if (m4) _v.applyMatrix3(_n).normalize(); this.N.push(_v.x, _v.y, _v.z);
      this.C.push(_c.r, _c.g, _c.b); this.A.push(me, ro, em, ac); this.U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    const flip = m4 && m4.determinant() < 0;
    if (g.index) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) flip ? this.I.push(x[i] + this.n, x[i + 2] + this.n, x[i + 1] + this.n) : this.I.push(x[i] + this.n, x[i + 1] + this.n, x[i + 2] + this.n); }
    else for (let i = 0; i < p.count; i++) this.I.push(i + this.n);
    this.n += p.count; g.dispose(); return this;
  }
  t(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { return _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s)); }
  // boxes sit on y, centred on x and z
  box(x, y, z, w, h, d, mat, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), mat, this.t(x, y + h / 2, z, rx, ry, rz)); }
  rb(x, y, z, w, h, d, mat, r = .04, ry = 0) { return this.add(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, this.t(x, y + h / 2, z, 0, ry, 0)); }
  cyl(x, y, z, r, h, mat, o = {}) {
    const g = new THREE.CylinderGeometry(o.rt ?? r, r, h, o.seg || 16, 1, !!o.open);
    return this.add(g, mat, o.ax === 'x' ? this.t(x, y, z, 0, 0, -Math.PI / 2) : o.ax === 'z' ? this.t(x, y, z, Math.PI / 2, 0, 0) : this.t(x, y + h / 2, z));
  }
  sph(x, y, z, r, mat, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 14, o.rows || 9, 0, 6.2832, 0, o.half ? Math.PI / 2 : Math.PI), mat, this.t(x, y, z)); }
  tor(x, y, z, r, t, mat, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.ts || 6, o.seg || 20, o.arc || 6.2832), mat, this.t(x, y, z, o.ax === 'y' ? Math.PI / 2 : 0, o.ax === 'x' ? Math.PI / 2 : 0, o.rz || 0)); }
  pipe(pts, r, mat, seg = 6) {
    const c = new THREE.CurvePath(), V = pts.map(p => new THREE.Vector3(...p)); let last = V[0];
    for (let i = 1; i < V.length; i++) {
      if (i < V.length - 1) { const a = V[i].clone().sub(V[i - 1]), b = V[i + 1].clone().sub(V[i]), k = Math.min(r * 2.5, a.length() / 2, b.length() / 2), p1 = V[i].clone().sub(a.setLength(k)), p2 = V[i].clone().add(b.setLength(k)); c.add(new THREE.LineCurve3(last, p1)); c.add(new THREE.QuadraticBezierCurve3(p1, V[i], p2)); last = p2; }
      else c.add(new THREE.LineCurve3(last, V[i]));
    }
    return this.add(new THREE.TubeGeometry(c, V.length * 7, r, seg), mat);
  }
  // flat outline pushed up into a solid
  ext(shape, h, mat, m4, bevel = 0) { return this.add(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 }), mat, m4); }
  // rectangle swept along a path; f(t) gives [x, z, nx, nz]
  sweep(f, a, b, y0, y1, seg, mat, uvLen = 1) {
    const P = [], N = [], U = [], I = []; let n = 0;
    const face = (oa, ya, ob, yb, nrm) => { for (let i = 0; i <= seg; i++) { const [x, z, nx, nz] = f(i / seg); for (const [o, y, u] of [[oa, ya, 0], [ob, yb, 1]]) { P.push(x + nx * o, y, z + nz * o); N.push(nx * nrm[0], nrm[1], nz * nrm[0]); U.push(u, i / seg * uvLen); } if (i < seg) I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 2; } };
    face(a, y1, b, y1, [0, 1]); face(b, y1, b, y0, [1, 0]); face(a, y0, a, y1, [-1, 0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    return this.add(g, mat);
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.A, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
