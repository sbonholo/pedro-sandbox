// Racing ships, built from code (no model files). Nose points to -Z, right is +X, up is +Y.
import * as THREE from '../three.js';
import { mergeGeometries } from '../../vendor/addons/utils/BufferGeometryUtils.js';

// The one ship everybody flies. engines: [across, up, back, radius] of every nozzle. nx: where the trails start.
// decal: [up, back, tilt, size] of the number. pilot: where the head goes [x, y, z].
const SHIP = { bodyW: 1.0, span: 2.15, sweep: 0.25, nx: 1.42, finH: 0.9, cant: 0.32, len: 1.0,
  engines: [[1.42, 0.06, 2.2, 0.5], [-1.42, 0.06, 2.2, 0.5]], decal: [0.5, 0.78, 0.17, 1], pilot: [0, 0.58, -0.5] };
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

// The pilot: a head and shoulders under the glass, in one mesh with painted corners. The middle of the head is at 0,0,0
// and the face looks to -Z, so the head can turn with the steering.
function pilotGeometry() {
  const list = [], c = new THREE.Color(), WHITE = 0xf4f6fa, ORANGE = 0xff7a1a, SUIT = 0x24407a;
  const add = (g, hex) => { g = ni(g); c.setHex(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); };
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 18, 12).scale(sx, sy, sz).translate(x, y, z);
  add(ball(0.17, 0, 0, 0, 1, 1.02, 1.1), WHITE);
  add(new THREE.SphereGeometry(0.176, 18, 10, Math.PI * 1.17, Math.PI * 0.66, Math.PI * 0.32, Math.PI * 0.3).scale(1, 1.02, 1.1), 0x0b2238); // visor
  add(new THREE.TorusGeometry(0.178, 0.022, 6, 24, Math.PI).rotateY(Math.PI / 2).scale(1, 1.02, 1.1), ORANGE); // stripe over the top
  for (const g of [1, -1]) { add(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14).rotateZ(Math.PI / 2).translate(0.17 * g, -0.01, 0.02), ORANGE); add(ball(0.11, 0.17 * g, -0.25, 0.03, 1, 0.75, 1), SUIT); }
  add(new THREE.CylinderGeometry(0.1, 0.2, 0.22, 14).translate(0, -0.25, 0.02), SUIT);
  return mergeGeometries(list);
}

function shipGeometry(D) {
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
    // Wing blade, front winglet and tail fin.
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

let shapes = null; // every ship shares these
const allShapes = () => { if (!shapes) { shapes = shipGeometry(SHIP); shapes.far = farGeometry(shapes); shapes.pilot = pilotGeometry(); } return shapes; };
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
    this.pilot = new THREE.Mesh(undefined, S.pilotMat); this.body.add(this.pilot); this.head = 0;
    this.decal = new THREE.Mesh(S.plane, new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.body.add(this.decal);
    this.flames = SHIP.engines.map(() => new THREE.Mesh(S.flame, this.flameMat));
    this.sprites = SHIP.engines.map(() => new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })));
    for (const f of this.flames) { f.renderOrder = 5; this.body.add(f); }
    for (const s of this.sprites) { s.renderOrder = 6; this.body.add(s); }
    // Soft shadow and engine light on the road under the ship (not tilted with the body).
    this.shadow = new THREE.Mesh(S.plane, new THREE.MeshBasicMaterial({ map: S.shadowTex, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    this.shadow.scale.set(5.2, 1, 6.4); this.shadow.renderOrder = 1;
    this.pool = new THREE.Mesh(S.plane, new THREE.MeshBasicMaterial({ map: S.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.pool.renderOrder = 2;
    this.group.add(this.shadow, this.pool);
    this.engine = new THREE.Color();
    const G = allShapes(), [y, z, tilt, size] = SHIP.decal;
    for (const k in this.meshes) this.meshes[k].geometry = G[k];
    this.farMesh.geometry = G.far; this.pilot.geometry = G.pilot; this.pilot.position.set(...SHIP.pilot);
    this.nx = SHIP.nx; this.span = SHIP.span; this.engines = SHIP.engines;
    SHIP.engines.forEach((e, i) => { this.flames[i].position.set(e[0], e[1], e[2] - 0.06); this.sprites[i].position.set(e[0], e[1], e[2] + 0.5); });
    this.decal.position.set(0, y, z); this.decal.rotation.x = tilt; this.decal.scale.set(0.74 * size, 1, 0.66 * size);
    this.shadow.scale.set(SHIP.span * 2.4, 1, 6.4);
    this.setLook(look);
  }

  setLook(look) {
    this.look = { ...look };
    this.farMat.color.setHex(PAINTS[look.paint % PAINTS.length].hex);
    this.paintMat.color.setHex(PAINTS[look.paint % PAINTS.length].hex);
    const e = ENGINES[look.engine % ENGINES.length].rgb;
    this.engine.setRGB(e[0], e[1], e[2]);
    this.glowMat.color.setRGB(e[0] * 1.6 + 0.12, e[1] * 1.6 + 0.12, e[2] * 1.6 + 0.12);
    this.coreMat.color.setRGB(e[0] * 0.4, e[1] * 0.62, e[2] * 1.0);
    this.flameMat.uniforms.uColor.value.copy(this.engine);
    this.decal.material.map = numberTex(1 + ((look.paint * 17 + 6) % 98)); this.decal.material.needsUpdate = true;
    this.setFar(this.far);
  }
  setFar(far) {
    this.far = far; this.farMesh.visible = far;
    for (const k in this.meshes) if (k !== 'glow') this.meshes[k].visible = !far;
    this.pilot.visible = !far; this.decal.visible = !far;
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
