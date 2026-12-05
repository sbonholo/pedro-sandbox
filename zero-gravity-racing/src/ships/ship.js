// Racing ships, built from code (no model files). Nose points to -Z, right is +X, up is +Y.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';

export const DESIGNS = [
  { name: 'Falcon', bodyW: 1.0, span: 2.15, sweep: 0.25, nx: 1.42, finH: 0.9, cant: 0.32, len: 1.0 },
  { name: 'Manta', bodyW: 1.28, span: 2.6, sweep: 0.0, nx: 1.12, finH: 0.52, cant: 0.62, len: 0.9 },
  { name: 'Dart', bodyW: 0.84, span: 1.8, sweep: 0.62, nx: 1.22, finH: 1.22, cant: 0.12, len: 1.14 },
];
export const PAINTS = [
  { name: 'Ice white', hex: 0xdfe8f2 }, { name: 'Racing red', hex: 0xc8202c }, { name: 'Deep blue', hex: 0x1c46c8 },
  { name: 'Sunburst', hex: 0xf0a514 }, { name: 'Emerald', hex: 0x14a05e }, { name: 'Violet', hex: 0x7a35d6 },
  { name: 'Graphite', hex: 0x3a4250 }, { name: 'Sky', hex: 0x38b6e6 },
];
export const ENGINES = [
  { name: 'Blue', rgb: [0.25, 0.62, 1.0] }, { name: 'Purple', rgb: [0.68, 0.34, 1.0] }, { name: 'Red', rgb: [1.0, 0.24, 0.2] },
  { name: 'Green', rgb: [0.25, 1.0, 0.5] }, { name: 'White', rgb: [0.85, 0.92, 1.0] },
];

const ni = (g) => { const o = g.index ? g.toNonIndexed() : g; if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)); return o; };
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
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, steps: 1 });
}

function shipGeometry(D) {
  const paint = [], trim = [], glass = [], glow = [];
  // Fuselage: a flattened teardrop.
  const body = lathe([[0, -2.1], [0.3, -2.08], [0.52, -1.9], [0.66, -1.2], [0.74, -0.3], [0.7, 0.5], [0.56, 1.3], [0.36, 2.1], [0.16, 2.65], [0, 2.9]], 22, true);
  body.scale(1.2 * D.bodyW, 0.46, D.len);
  paint.push(body);
  const canopy = new THREE.SphereGeometry(1, 20, 12);
  canopy.scale(0.4 * D.bodyW, 0.3, 1.05); canopy.translate(0, 0.24, -0.6 * D.len);
  glass.push(canopy);
  // Wings.
  for (const sgn of [1, -1]) {
    const pts = [[0.45, -1.3], [D.span, 0.7 + D.sweep], [D.span, 1.5 + D.sweep * 0.6], [0.45, 1.5]].map((p) => [p[0] * sgn, p[1]]);
    const w = extrude(sgn > 0 ? pts : pts.reverse(), 0.1, 0.035);
    w.rotateX(Math.PI / 2); w.translate(0, 0.03, 0);
    paint.push(w);
    // Glow strip along the trailing edge of the wing.
    const x0 = 0.5, z0 = 1.56, x1 = D.span, z1 = 1.56 + D.sweep * 0.6, len = Math.hypot(x1 - x0, z1 - z0);
    const strip = new THREE.BoxGeometry(len, 0.05, 0.07);
    strip.rotateY(-Math.atan2(z1 - z0, x1 - x0) * sgn); strip.translate(((x0 + x1) / 2) * sgn, 0.0, (z0 + z1) / 2);
    glow.push(strip);
  }
  // Engine pods, nozzles and fins.
  for (const sgn of [1, -1]) {
    const x = D.nx * sgn;
    const pod = lathe([[0.3, -1.3], [0.43, -1.28], [0.47, -0.6], [0.47, 0.5], [0.4, 1.2], [0.3, 1.5], [0.22, 1.48], [0.2, 1.2]], 18);
    pod.translate(x, 0.04, 0.9);
    trim.push(pod);
    const ring = new THREE.TorusGeometry(0.4, 0.06, 8, 20); ring.translate(x, 0.04, 2.2); trim.push(ring);
    const band = new THREE.CylinderGeometry(0.485, 0.485, 0.5, 18, 1, true); band.rotateX(Math.PI / 2); band.translate(x, 0.04, 0.9); paint.push(band);
    const nozzle = new THREE.CircleGeometry(0.31, 18); nozzle.translate(x, 0.04, 2.1); glow.push(nozzle);
    const intake = new THREE.CircleGeometry(0.2, 14); intake.rotateY(Math.PI); intake.translate(x, 0.04, -0.3); trim.push(intake);
    const fin = extrude([[0.5, 0], [1.9, 0], [2.25, D.finH], [1.75, D.finH]], 0.07, 0);
    fin.rotateY(-Math.PI / 2); fin.translate(0.035, 0, 0);
    fin.applyMatrix4(new THREE.Matrix4().makeRotationZ(-D.cant * sgn).setPosition(x, 0.44, 0));
    paint.push(fin);
    const tip = new THREE.BoxGeometry(0.09, 0.06, 0.5);
    tip.applyMatrix4(new THREE.Matrix4().makeRotationZ(-D.cant * sgn).setPosition(x + Math.sin(D.cant) * D.finH * sgn, 0.44 + Math.cos(D.cant) * D.finH, 2.0));
    glow.push(tip);
    const canard = new THREE.BoxGeometry(0.95, 0.045, 0.34);
    canard.rotateY(0.42 * sgn); canard.translate(0.82 * D.bodyW * sgn, 0.0, -1.75 * D.len);
    paint.push(canard);
    const side = new THREE.BoxGeometry(0.05, 0.05, 2.5 * D.len); side.translate(0.83 * D.bodyW * sgn, 0.07, 0.15); glow.push(side);
    const scoop = new THREE.BoxGeometry(0.26, 0.13, 0.55); scoop.translate(0.42 * sgn, 0.3, 0.95); trim.push(scoop);
    for (const [hx, hz] of [[0.62, -1.15], [0.95, 1.1]]) {
      const pad = new THREE.CylinderGeometry(0.22, 0.27, 0.1, 12); pad.translate(hx * sgn, -0.26, hz); trim.push(pad);
      const disc = new THREE.CircleGeometry(0.16, 12); disc.rotateX(Math.PI / 2); disc.translate(hx * sgn, -0.315, hz); glow.push(disc);
    }
  }
  const deck = new THREE.BoxGeometry(0.52, 0.12, 0.9); deck.translate(0, 0.34, 1.25); trim.push(deck);
  const spine = new THREE.BoxGeometry(0.06, 0.36, 1.25); spine.translate(0, 0.5, 1.3); paint.push(spine);
  const tail = new THREE.BoxGeometry(0.9, 0.16, 0.24); tail.translate(0, 0.1, 2.02 * D.len); trim.push(tail);
  return { paint: merge(paint), trim: merge(trim), glass: merge(glass), glow: merge(glow) };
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
  const flame = new THREE.CylinderGeometry(0.03, 0.34, 1, 14, 6, true);
  flame.rotateX(Math.PI / 2); flame.translate(0, 0, 0.5);
  shared = {
    glowTex: radial([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,0.75)'], [0.5, 'rgba(255,255,255,0.16)'], [1, 'rgba(255,255,255,0)']]),
    shadowTex: radial([[0, 'rgba(0,0,0,0.85)'], [0.55, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0)']]),
    flame,
    plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    trimMat: new THREE.MeshStandardMaterial({ color: 0x161a22, metalness: 0.9, roughness: 0.42 }),
    glassMat: new THREE.MeshStandardMaterial({ color: 0x06090f, metalness: 1, roughness: 0.06, envMapIntensity: 1.8 }),
  };
  return shared;
}

const FLAME_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FLAME_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uPower; uniform float uTime; varying vec2 vUv;
void main(){
  float t = clamp(vUv.y, 0.0, 1.0); // clamped: with smoothed edges the value can overshoot, and pow() of a negative breaks the picture
  float flick = 0.86 + 0.14 * sin(uTime * 53.0 + vUv.x * 19.0) * sin(uTime * 31.0 + t * 21.0);
  float a = pow(1.0 - t, 1.5) * flick * (0.78 + 0.22 * sin(t * 24.0 - uTime * 42.0));
  vec3 c = mix(uColor, vec3(1.0), pow(1.0 - t, 5.0) * 0.55) * a * uPower * 1.15;
  gl_FragColor = vec4(c, 1.0);
}`;

export class Ship {
  constructor(look) {
    const S = sharedAssets();
    this.group = new THREE.Group();
    this.group.matrixAutoUpdate = false;
    this.paintMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.78, roughness: 0.26, envMapIntensity: 1.35 });
    this.glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.flameMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uPower: { value: 0.3 }, uTime: { value: 0 } },
      vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG,
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, fog: false,
    });
    this.body = new THREE.Group();
    this.group.add(this.body);
    this.meshes = { paint: new THREE.Mesh(undefined, this.paintMat), trim: new THREE.Mesh(undefined, S.trimMat), glass: new THREE.Mesh(undefined, S.glassMat), glow: new THREE.Mesh(undefined, this.glowMat) };
    for (const k in this.meshes) this.body.add(this.meshes[k]);
    this.flames = [new THREE.Mesh(S.flame, this.flameMat), new THREE.Mesh(S.flame, this.flameMat)];
    this.sprites = [0, 1].map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })));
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
    this.paintMat.color.setHex(PAINTS[look.paint % PAINTS.length].hex);
    const e = ENGINES[look.engine % ENGINES.length].rgb;
    this.engine.setRGB(e[0], e[1], e[2]);
    this.glowMat.color.setRGB(e[0] * 1.5, e[1] * 1.5, e[2] * 1.5);
    this.flameMat.uniforms.uColor.value.copy(this.engine);
    this.nx = D.nx; this.span = D.span;
    this.flames.forEach((f, i) => f.position.set(D.nx * (i ? -1 : 1), 0.04, 2.15));
    this.sprites.forEach((s, i) => s.position.set(D.nx * (i ? -1 : 1), 0.04, 2.3));
  }

  // power 0..1 = throttle, boost 0..1 = turbo. hover = height above the road.
  setFx(power, boost, time, hover) {
    const p = 0.25 + 0.6 * power + boost * 0.5;
    this.flameMat.uniforms.uPower.value = p;
    this.flameMat.uniforms.uTime.value = time;
    const len = 1.2 + 2.6 * power + 5.2 * boost, wide = 1 + 0.45 * boost;
    for (const f of this.flames) f.scale.set(wide, wide, len);
    const e = this.engine, k = 0.22 * p;
    for (const s of this.sprites) { s.material.color.setRGB(e.r * k, e.g * k, e.b * k); s.scale.setScalar(1.0 + 0.8 * power + 1.3 * boost); }
    this.shadow.position.set(0, -hover + 0.03, 0.2);
    this.pool.position.set(0, -hover + 0.05, 3.2 + 2 * boost);
    this.pool.scale.set(6 + 5 * boost, 1, 8 + 9 * boost);
    this.pool.material.color.setRGB(e.r * 0.2 * p, e.g * 0.2 * p, e.b * 0.2 * p);
  }
}
