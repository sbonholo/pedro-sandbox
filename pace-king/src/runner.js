// The runner: a jointed athlete built from shapes, and the running motion.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bendMat} from './bend.js';

export const SKINS = [0xf1c7a1, 0xdfa677, 0xc48550, 0x9a6238, 0x6e4426, 0x48301e];
export const KITS = [0x1e6bff, 0xe5382c, 0x12a868, 0xf5b921, 0x8b3ff0, 0xff6f1f, 0x10b3c7, 0xeef2f6, 0x2a3446, 0xe83e8c];
export const HAIRS = [0x17120f, 0x4b2f1c, 0x8c5c2e, 0xd8b46c, 0xad3a2b, 0xa9aeb5];
export const STYLES = ['Short', 'Ponytail', 'Buzz', 'Curly'];

const TH = 0.44, SH = 0.43, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wrap = x => { x %= TAU; return x < 0 ? x + TAU : x; };
const bump = (ph, c, w) => { let d = wrap(ph - c); if (d > PI) d -= TAU; return Math.exp(-(d / w) * (d / w)); };

const col = new THREE.Color();
const M = (x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// One coloured piece, ready to be merged with others.
function part(geo, hex, m) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv'); if (m) g.applyMatrix4(m);
  const n = g.attributes.position.count, a = new Float32Array(n * 3); col.setHex(hex);
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
// A limb hanging down from its joint, thicker in the middle like a muscle.
const limb = (len, r0, r1, r2, mid, seg = 10) => lathe([[0.0005, -len - r2 * 0.95], [r2 * 0.6, -len - r2 * 0.7], [r2 * 0.95, -len - r2 * 0.2], [r2, -len + 0.02], [r1, -len * mid], [r0, -len * 0.1], [r0 * 0.93, 0.02], [r0 * 0.6, r0 * 0.62], [0.0005, r0 * 0.8]], seg);
const shade = (hex, k) => { const c = new THREE.Color(hex); return c.multiplyScalar(k).getHex(); };
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

let G = null;
function base() {
  if (G) return G;
  const sph = new THREE.SphereGeometry(1, 14, 10);
  const up = new THREE.Shape();
  up.moveTo(-0.066, -0.052); up.lineTo(0.158, -0.052); up.quadraticCurveTo(0.194, -0.05, 0.188, -0.03);
  up.quadraticCurveTo(0.168, -0.004, 0.1, 0.012); up.quadraticCurveTo(0.05, 0.03, 0.035, 0.048);
  up.lineTo(-0.045, 0.05); up.quadraticCurveTo(-0.074, 0.04, -0.075, 0); up.quadraticCurveTo(-0.079, -0.04, -0.066, -0.052);
  const upper = new THREE.ExtrudeGeometry(up, {depth: 0.062, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 5});
  upper.translate(0, 0, -0.031); upper.rotateY(-PI / 2);
  const so = new THREE.Shape();
  so.moveTo(-0.07, -0.066); so.lineTo(0.16, -0.066); so.quadraticCurveTo(0.192, -0.062, 0.194, -0.042); so.lineTo(0.16, -0.047); so.lineTo(-0.07, -0.047); so.quadraticCurveTo(-0.08, -0.056, -0.07, -0.066);
  const sole = new THREE.ExtrudeGeometry(so, {depth: 0.076, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 1, curveSegments: 4});
  sole.translate(0, 0, -0.038); sole.rotateY(-PI / 2);
  return G = {
    sph, upper, sole,
    pelvis: lathe([[0.001, -0.135], [0.07, -0.13], [0.128, -0.085], [0.142, -0.02], [0.136, 0.06], [0.122, 0.125], [0.117, 0.14]], 16).applyMatrix4(M(0, 0, 0, 1, 1, 0.74)),
    torso: lathe([[0.116, -0.045], [0.121, 0.01], [0.117, 0.075], [0.133, 0.17], [0.162, 0.262], [0.176, 0.325], [0.168, 0.372], [0.112, 0.414], [0.056, 0.44], [0.048, 0.452]], 18).applyMatrix4(M(0, 0, 0, 1, 1, 0.66)),
    neck: new THREE.CylinderGeometry(0.047, 0.054, 0.11, 10),
    thigh: limb(TH, 0.09, 0.08, 0.055, 0.42), shin: limb(SH, 0.054, 0.064, 0.036, 0.27),
    short: lathe([[0.096, -0.205], [0.1, -0.185], [0.1, -0.08], [0.098, 0], [0.09, 0.055], [0.062, 0.092], [0.001, 0.104]], 12),
    sock: lathe([[0.037, -SH - 0.005], [0.041, -SH + 0.03], [0.042, -SH + 0.085], [0.039, -SH + 0.09]], 10),
    arm: limb(0.29, 0.057, 0.052, 0.041, 0.38), fore: limb(0.25, 0.043, 0.047, 0.03, 0.26),
    cap: new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, 1.8), capS: new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, 1.62),
    visor: new THREE.CylinderGeometry(0.097, 0.094, 0.034, 14, 1, true, -1.25, 2.5), band: new THREE.CylinderGeometry(0.0955, 0.0965, 0.022, 18, 1, true),
    box: new THREE.BoxGeometry(1, 1, 1),
  };
}

export const bodyMat = bendMat(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.62, metalness: 0}));

function bibTex(n, hex) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 112; const x = c.getContext('2d');
  x.fillStyle = '#f7f8fa'; x.fillRect(0, 0, 160, 112);
  x.fillStyle = '#' + new THREE.Color(hex).getHexString(); x.fillRect(0, 0, 160, 20); x.fillRect(0, 100, 160, 12);
  x.fillStyle = '#10161f'; x.font = 'italic 800 76px "Barlow Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 80, 62);
  x.fillStyle = '#9aa3ad'; for (const p of [[8, 28], [152, 28], [8, 92], [152, 92]]) { x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function legPose(ph, A, b, u, crouch) {
  const s = Math.sin(ph), m = wrap(ph);
  const hip = (0.15 + 0.08 * u) * b + A * s + crouch * 0.45;
  const knee = 0.05 + b * (0.22 + 0.3 * bump(ph, 3, 0.85) + (0.95 + 1.1 * u) * bump(ph, 0.15, 1.2)) + crouch;
  const w = b > 0.02 ? smooth(1.55, 1.95, m) * (1 - smooth(3.75, 4.45, m)) : 1;
  const ankle = lerp(b * (0.6 * bump(ph, 4.75, 0.5) - 0.12), hip - knee, w);
  const a = -hip, bb = a + knee, p = bb + ankle, ay = -TH * Math.cos(a) - SH * Math.cos(bb), sp = Math.sin(p), cp = Math.cos(p);
  return {hip, knee, ankle, low: ay + Math.min(-0.075 * cp + 0.085 * sp, -0.07 * cp - 0.2 * sp)};
}

export class Runner {
  constructor(look, opt = {}) {
    const g = () => new THREE.Group();
    this.root = g(); this.hips = g(); this.spine = g(); this.head = g();
    this.armL = g(); this.armR = g(); this.foreL = g(); this.foreR = g();
    this.legL = g(); this.legR = g(); this.shinL = g(); this.shinR = g(); this.footL = g(); this.footR = g();
    this.root.add(this.hips); this.hips.add(this.spine, this.legL, this.legR);
    this.spine.position.y = 0.1; this.spine.add(this.head, this.armL, this.armR); this.head.position.y = 0.5;
    this.armL.position.set(-0.208, 0.378, 0); this.armR.position.set(0.208, 0.378, 0);
    this.armL.add(this.foreL); this.armR.add(this.foreR); this.foreL.position.y = this.foreR.position.y = -0.29;
    this.legL.position.x = -0.086; this.legR.position.x = 0.086;
    this.legL.add(this.shinL); this.legR.add(this.shinR); this.shinL.position.y = this.shinR.position.y = -TH;
    this.shinL.add(this.footL); this.shinR.add(this.footR); this.footL.position.y = this.footR.position.y = -SH;
    this.ph = Math.random() * TAU; this.meshes = []; this.shoeMat = opt.shoeMat || bodyMat; this.cast = true;
    this.bibMat = bendMat(new THREE.MeshStandardMaterial({roughness: 0.8})); this.shoe = {col: 0x8b95a3, sole: 0xd9dde3};
    if (look) this.build(look);
  }
  mesh(parent, geos, mat = bodyMat) {
    const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = true; m.frustumCulled = false; parent.add(m); this.meshes.push(m); return m;
  }
  setShoes(s) { this.shoe = s; if (this.look) this.build(this.look); }
  build(look) {
    this.look = look; const B = base(), S = B.sph;
    for (const m of this.meshes) { m.parent.remove(m); m.geometry.dispose(); } this.meshes.length = 0;
    const skin = SKINS[look.skin % SKINS.length], kit = KITS[look.kit % KITS.length], hair = HAIRS[look.hair % HAIRS.length];
    const shorts = look.kit === 8 ? 0x55607a : 0x1b2231, lip = shade(skin, 0.6), sock = 0xf2f4f7;
    this.mesh(this.hips, [part(B.pelvis, shorts)]);
    this.mesh(this.spine, [part(B.torso, kit), part(B.neck, skin, M(0, 0.47, 0))]);
    // head
    const hp = [part(S, skin, M(0, 0.145, 0, 0.09, 0.115, 0.102)), part(S, skin, M(0, 0.07, 0.02, 0.063, 0.068, 0.069)), part(S, skin, M(-0.089, 0.135, -0.005, 0.01, 0.022, 0.0165)), part(S, skin, M(0.089, 0.135, -0.005, 0.01, 0.022, 0.0165)), part(S, skin, M(0, 0.122, 0.1, 0.0136, 0.0195, 0.017)),
      part(B.box, lip, M(0, 0.084, 0.086, 0.04, 0.006, 0.006))];
    const st = look.style % 4, hc = st === 2 ? mix(hair, skin, 0.3) : hair;
    if (st === 3) { hp.push(part(B.capS, hc, M(0, 0.15, -0.006, 0.108, 0.132, 0.12, -0.4))); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; hp.push(part(S, hc, M(Math.sin(a) * 0.07, 0.215 + (i % 2) * 0.012, -0.012 + Math.cos(a) * 0.075, 0.052, 0.05, 0.052))); } hp.push(part(S, hc, M(0, 0.255, -0.01, 0.06, 0.045, 0.06))); }
    else hp.push(part(st === 2 ? B.capS : B.cap, hc, M(0, 0.148, -0.004, st === 2 ? 0.0925 : 0.0965, st === 2 ? 0.1185 : 0.1235, st === 2 ? 0.105 : 0.1095, -0.42)));
    if (st === 1) hp.push(part(S, hc, M(0, 0.17, -0.112, 0.036, 0.042, 0.04)), part(S, hc, M(0, 0.085, -0.15, 0.026, 0.085, 0.03, 0.32)));
    if (look.shades) hp.push(part(B.visor, 0x0b0f17, M(0, 0.153, 0, 0.92, 1, 1.03)));
    else hp.push(part(S, 0x1a1410, M(-0.035, 0.152, 0.088, 0.011, 0.009, 0.006)), part(S, 0x1a1410, M(0.035, 0.152, 0.088, 0.011, 0.009, 0.006)), part(B.box, shade(hair, 0.7), M(-0.036, 0.176, 0.09, 0.036, 0.007, 0.01, 0, 0, 0.08)), part(B.box, shade(hair, 0.7), M(0.036, 0.176, 0.09, 0.036, 0.007, 0.01, 0, 0, -0.08)));
    if (look.band) hp.push(part(B.band, look.kit === 7 ? 0xe5382c : 0xf4f6f9, M(0, 0.195, 0, 0.93, 1, 1.05, -0.12)));
    this.mesh(this.head, hp);
    for (const [arm, fore] of [[this.armL, this.foreL], [this.armR, this.foreR]]) {
      this.mesh(arm, [part(S, skin, M(0, 0, 0, 0.064, 0.066, 0.064)), part(B.arm, skin)]);
      this.mesh(fore, [part(B.fore, skin), part(S, skin, M(0, -0.295, 0.006, 0.034, 0.05, 0.04))]);
    }
    for (const [leg, shin, foot] of [[this.legL, this.shinL, this.footL], [this.legR, this.shinR, this.footR]]) {
      this.mesh(leg, [part(B.thigh, skin), part(B.short, shorts)]);
      this.mesh(shin, [part(B.shin, skin), part(B.sock, sock)]);
      this.mesh(foot, [part(B.upper, this.shoe.col), part(B.sole, this.shoe.sole)], this.shoeMat);
    }
    // race number, front and back
    if (this.bibMat.map) this.bibMat.map.dispose(); this.bibMat.map = bibTex(look.bib || 1, kit); this.bibMat.needsUpdate = true;
    const f = new THREE.PlaneGeometry(0.19, 0.13), bk = f.clone(); f.applyMatrix4(M(0, 0.2, 0.109, 1, 1, 1, 0.2)); bk.applyMatrix4(M(0, 0.2, -0.109, 1, 1, 1, -0.2, PI));
    const bm = new THREE.Mesh(mergeGeometries([f, bk]), this.bibMat); bm.frustumCulled = false; this.spine.add(bm); this.meshes.push(bm);
    this.shadows(this.cast);
  }
  shadows(on) { if (on === this._c && this._n === this.meshes.length) return; this._c = on; this._n = this.meshes.length; this.cast = on; for (const m of this.meshes) m.castShadow = on; }

  // o = {cad, v, fat, t, cheer, tired, air, stun}. air: 0 to 1 through a jump, or -1 on the ground. Returns 1 or 2 when the left or right foot lands.
  update(dt, o) {
    const cad = o.cad || 0, b = smooth(0.15, 1.2, cad), prev = this.ph; this.ph += cad * PI * dt;
    let strike = 0; if (b > 0.3 && Math.floor((this.ph - 2.6) / PI) > Math.floor((prev - 2.6) / PI)) strike = (Math.floor((this.ph - 2.6) / PI) & 1) ? 1 : 2;
    if (this.ph > TAU * 8) this.ph -= TAU * 8;
    const ph = this.ph, s = Math.sin(ph), t = o.t || 0, fat = o.fat || 0, tw = o.tired || 0, cw = o.cheer || 0;
    const se = cad > 0.2 ? clamp(o.v / cad, 0.3, 2.1) : 0.5, u = clamp((se - 0.7) / 1.25, 0, 1), A = clamp(se / 2.35, 0.12, 0.85) * b, cr = tw * 0.3;
    const R = legPose(ph, A, b, u, cr), L = legPose(ph + PI, A, b, u, cr), mid = -legPose(PI, A, b, u, cr).low;
    const air = o.air >= 0 ? o.air : -1, j = air >= 0 ? smooth(0, 0.2, air) * (1 - smooth(0.74, 1, air)) : 0, sn = o.stun || 0;
    if (j > 0) { R.hip = lerp(R.hip, 1.32, j); R.knee = lerp(R.knee, 0.42, j); R.ankle = lerp(R.ankle, 0.25, j); L.hip = lerp(L.hip, -0.62, j); L.knee = lerp(L.knee, 1.8, j); L.ankle = lerp(L.ankle, 0.6, j); }
    const ground = -Math.min(R.low, L.low), nom = mid - 0.012 + (0.03 + 0.05 * u) * b * (0.5 + 0.5 * Math.cos(2 * (ph - 4.77))), d = ground - nom;
    this.hips.position.y = lerp(0.5 * (ground + nom + Math.sqrt(d * d + 0.0004)), mid + 0.04, j) + 0.07 * Math.abs(Math.sin(t * 7)) * cw;
    this.hips.position.x = 0.025 * s * fat * b;
    this.hips.rotation.set(0, 0.07 * s * b, 0.035 * Math.cos(ph) * b);
    this.legR.rotation.x = -R.hip; this.shinR.rotation.x = R.knee; this.footR.rotation.x = R.ankle;
    this.legL.rotation.x = -L.hip; this.shinL.rotation.x = L.knee; this.footL.rotation.x = L.ankle;
    const lean = 0.03 + (0.09 + 0.12 * u) * b + 0.14 * fat * b + 0.5 * tw + 0.3 * j + 0.5 * sn + 0.012 * Math.sin(t * 1.7) * (1 - b);
    this.spine.rotation.set(lean, -(0.2 * (0.5 + 0.5 * u) + 0.07) * s * b, -0.035 * Math.cos(ph) * b + 0.03 * s * fat * b);
    this.head.rotation.set(-lean * 0.75 + 0.22 * fat * b + 0.35 * tw - 0.22 * cw, 0.14 * s * b * (0.5 + 0.5 * u) + 0.22 * Math.sin(t * 0.45) * (1 - b) * (1 - cw) * (1 - tw), 0);
    const Bs = (0.28 + 0.6 * u) * b * (1 - 0.35 * fat), k = Math.max(cw, tw), eb = lerp(0.2, 1.52 - 0.4 * fat, b), z = 0.1 + 0.07 * b + 0.3 * cw, y = 0.38 * b * (1 - cw);
    const ax = (f, q) => lerp(lerp(-f, -0.5, tw), -2.75 + 0.14 * Math.sin(t * 9 + q), cw);
    const k2 = Math.max(j, sn), zz = z + 0.55 * sn;
    this.armR.rotation.set(lerp(ax(-Bs * s + 0.12 * b, 0), sn > j ? -1.5 : 0.75, k2), -y, zz); this.armL.rotation.set(lerp(ax(Bs * s + 0.12 * b, 1.3), sn > j ? -1.7 : -1.35, k2), y, -zz);
    this.foreR.rotation.x = -lerp(eb - 0.22 * b * s, 0.32, k); this.foreL.rotation.x = -lerp(eb + 0.22 * b * s, 0.32, k);
    return strike;
  }
}
