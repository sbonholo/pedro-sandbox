// Racing ships, built from code (no model files). Nose points to -Z, right is +X, up is +Y.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';
import { HULLS } from './hulls.js';

// engines: [across, up, back, radius] of every nozzle. nx: where the trails start. decal: [up, back, tilt, size] of the number.
// What each one is good at is in SHIPS in game/sim.js, in the same order.
export const DESIGNS = [
  { name: 'Falcon', pro: 'Good at everything', con: 'No big strength', nx: 2.42, span: 2.4,
    engines: [[0.47, 0.08, 2.35, 0.4], [-0.47, 0.08, 2.35, 0.4]], decal: null, pilot: ['falcon', 0, 0.52, -1.2, 0.92] },
  { name: 'Manta', pro: 'The best in curves', con: 'Lowest top speed', nx: 2.95, span: 3.05,
    engines: [[0.63, 0.12, 1.78, 0.17], [-0.63, 0.12, 1.78, 0.17], [1.05, 0.12, 1.78, 0.17], [-1.05, 0.12, 1.78, 0.17]], decal: null, pilot: ['manta', 0, 0.64, -0.7, 0.9] },
  { name: 'Dart', pro: 'Top speed and big turbo', con: 'Hard to turn, crashes hurt', nx: 2.1, span: 2.2,
    engines: [[0, 0.16, 2.42, 0.62], [1.12, -0.2, 2.1, 0.17], [-1.12, -0.2, 2.1, 0.17]], decal: null, pilot: ['dart', 0, 0.56, -1.4, 0.82] },
  { name: 'UFO', pro: 'Quickest start, turbo lasts longest', con: 'Crashes hurt the most', nx: 0.8, span: 2.4,
    engines: [[0, 0.0, 2.36, 0.22], [0.8, 0.0, 2.2, 0.22], [-0.8, 0.0, 2.2, 0.22]], decal: null, pilot: ['alien', 0, 0.92, -0.02, 1.25] },
  { name: 'Rhino', pro: 'Crashes slow it down the least', con: 'Slowest to get going', nx: 2.55, span: 2.6,
    engines: [[0.74, 0.76, 1.85, 0.4], [-0.74, 0.76, 1.85, 0.4]], decal: null, pilot: ['rhino', 0, 0.8, -1.2, 1.0] },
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
const NOZ_R = 0.5; // the size the flame was drawn for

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
// Panel lines, rivets and a little wear for the painted parts. One picture covers 4 metres.
function hullTex() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#f1f2f5'; g.fillRect(0, 0, n, n);
  const cut = (lo, hi) => { const o = [0]; while (o[o.length - 1] < n - hi) o.push(o[o.length - 1] + lo + Math.floor(rnd() * (hi - lo))); return [...o, n]; };
  const rows = cut(70, 130);
  for (let i = 0; i < rows.length - 1; i++) { const cols = cut(60, 150), y = rows[i], h = rows[i + 1] - y;
    for (let k = 0; k < cols.length - 1; k++) { const x = cols[k], w = cols[k + 1] - x;
      g.fillStyle = `rgba(24,30,44,${rnd() * 0.1})`; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(12,16,26,.55)'; g.fillRect(x, y, w, 1.6); g.fillRect(x, y, 1.6, h);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 1.6, y + 1.6, w - 2, 1); g.fillStyle = 'rgba(12,16,26,.28)';
      for (let q = x + 8; q < x + w - 4; q += 12) g.fillRect(q, y + 5, 1.6, 1.6); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
    trimMat: new THREE.MeshStandardMaterial({ color: 0x232932, metalness: 0.6, roughness: 0.42 }),
    plateMat: new THREE.MeshStandardMaterial({ color: 0xb4bbc6, metalness: 0.35, roughness: 0.42 }),
    // Clear enough to see the pilot, with a strong reflection.
    glassMat: new THREE.MeshStandardMaterial({ color: 0x0c2a44, metalness: 0, roughness: 0.22, envMapIntensity: 1.8, transparent: true, opacity: 0.36, depthWrite: false }),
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
    this.paintMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: S.hullTex, metalness: 0.3, roughness: 0.36, envMapIntensity: 1.1 });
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
    if (!geoCache.has(D.name)) geoCache.set(D.name, HULLS[D.name](D));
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
    const e = this.engine, k = 0.11 * p; // low, so the glow does not wash out the colour of the hull
    this.engines.forEach((n, i) => { const s = this.sprites[i], q = n[3] / NOZ_R, j = k * Math.min(1, 0.4 + 0.6 * q); s.material.color.setRGB(e.r * e.r * j, e.g * e.g * j * 1.1, e.b * j * 1.5); s.scale.setScalar((2.1 + 0.7 * power + 1.0 * boost) * (0.3 + 0.7 * q)); });
    this.shadow.position.set(0, -hover + 0.03, 0.2);
    this.pool.position.set(0, -hover + 0.05, 3.2 + 2 * boost);
    this.pool.scale.set(6 + 5 * boost, 1, 8 + 9 * boost);
    this.pool.material.color.setRGB(e.r * 0.2 * p, e.g * 0.2 * p, e.b * 0.2 * p);
  }
}
