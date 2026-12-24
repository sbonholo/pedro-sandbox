import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LOOP, QUICK } from './sim.js';

export const LOOKS = [
  { top: '#2f9a97', bot: '#0c4350', gear: '#1b6a72', floor: ['#e6efcf', '#bfdcc6'], wall: '#1d6d78', cap: '#2f98a0', base: '#0f4b58', sun: '#fff1d6' },
  { top: '#b4557f', bot: '#411d4f', gear: '#77386f', floor: ['#fbdcc8', '#eebcb4'], wall: '#6b3269', cap: '#a04f8d', base: '#4a2050', sun: '#ffe3cf' },
  { top: '#4775c9', bot: '#17245f', gear: '#2f4f9d', floor: ['#dde7f8', '#b3c6ec'], wall: '#30479a', cap: '#5474cf', base: '#1d2d6d', sun: '#f3f1ff' },
  { top: '#d9763a', bot: '#5a1a2a', gear: '#9c4230', floor: ['#fbe5b2', '#efc985'], wall: '#8a2f31', cap: '#c2503f', base: '#5c1c28', sun: '#ffedc9' },
];
export const CHANNEL = { a: '#ffb80f', b: '#12bfa8', c: '#5fc23a', h: '#9a55ff', s: '#ff4f9a' };
export const ECHO = ['#35cfff', '#ad86ff', '#5cf08c', '#ff8fdc', '#ffe066'];
const RED = '#f2432b', CREAM = '#fff3dc', INK = '#1c2b33', BRASS = '#e2a53a';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const glowTex = () => canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(0.6, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
// Every channel has a shape as well as a colour, so it also works for colour-blind players.
function symbolTex(ch) {
  return canvasTex(128, 128, (g) => {
    g.translate(64, 64); g.fillStyle = g.strokeStyle = ch === 'h' || ch === 's' ? '#fff' : '#163640'; g.lineWidth = 14; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();
    if (ch === 'a') { g.arc(0, 0, 27, 0, 7); g.stroke(); }
    if (ch === 'b') { g.moveTo(0, -32); g.lineTo(31, 24); g.lineTo(-31, 24); g.closePath(); g.stroke(); }
    if (ch === 'c') { g.rect(-24, -24, 48, 48); g.stroke(); }
    if (ch === 'h') { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 21, 0, 16, 0, 7); g.fill(); } }
    if (ch === 's') { g.moveTo(10, -36); g.lineTo(-18, 6); g.lineTo(2, 6); g.lineTo(-10, 36); g.lineTo(20, -8); g.lineTo(0, -8); g.closePath(); g.lineWidth = 6; g.stroke(); g.fill(); }
  });
}
function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => { g.scale(...s); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };

// ---------- Tick, the wind-up robot ----------
let parts;
const head = list => list.map(g => { g.rotateX(-0.36); g.translate(0, 0.77, 0.01); return g; }); // face tips up towards the camera
function tickParts() {
  if (parts) return parts;
  const S = THREE.SphereGeometry, C = THREE.CylinderGeometry, T = THREE.TorusGeometry;
  const bodyPts = [[0, 0], [0.2, 0], [0.265, 0.04], [0.275, 0.12], [0.255, 0.24], [0.2, 0.36], [0.13, 0.42], [0, 0.43]].map(p => new THREE.Vector2(...p));
  const body = mergeGeometries([
    paint(at(new THREE.LatheGeometry(bodyPts, 28), 0, 0.16, 0), RED),
    paint(at(new T(0.268, 0.026, 10, 32), 0, 0.3, 0, Math.PI / 2), CREAM),
    paint(at(new S(0.045, 12, 10), 0, 0.42, 0.215), CREAM),
    ...head([paint(at(new S(0.31, 32, 24), 0, 0, 0, 0, 0, 0, [1, 0.94, 0.9]), RED), paint(at(new C(0.245, 0.26, 0.07, 36), 0, 0, 0.235, Math.PI / 2), CREAM)]),
  ]);
  const metal = mergeGeometries(head([
    paint(at(new T(0.256, 0.034, 10, 40), 0, 0, 0.262), BRASS),
    paint(at(new C(0.1, 0.13, 0.05, 24), 0, 0.29, -0.03), BRASS),
    paint(at(new C(0.016, 0.016, 0.12, 8), 0, 0.36, -0.03), BRASS),
    paint(at(new S(0.05, 14, 10), 0, 0.44, -0.03), BRASS),
  ]));
  const face = mergeGeometries(head([-1, 1].map(q => paint(at(new S(0.048, 16, 12), q * 0.092, 0.025, 0.272, 0, 0, 0, [1, 1.4, 0.5]), INK))));
  const smile = mergeGeometries(head([paint(at(new T(0.055, 0.014, 6, 16, Math.PI), 0, -0.075, 0.275, 0, 0, Math.PI), INK), ...[-1, 1].map(q => paint(at(new S(0.034, 12, 8), q * 0.155, -0.06, 0.268, 0, 0, 0, [1.2, 0.8, 0.3]), '#ff9a80'))]));
  const leg = mergeGeometries([paint(at(new C(0.055, 0.055, 0.18, 12), 0, -0.07, 0), INK), paint(at(new S(0.095, 14, 10), 0, -0.155, 0.03, 0, 0, 0, [0.95, 0.6, 1.3]), INK)]);
  const arm = mergeGeometries([paint(at(new C(0.04, 0.04, 0.2, 10), 0, -0.1, 0), RED), paint(at(new S(0.068, 12, 10), 0, -0.21, 0), CREAM)]);
  const key = mergeGeometries([
    paint(at(new C(0.032, 0.032, 0.26, 10), 0, 0, -0.11, Math.PI / 2), BRASS),
    paint(at(new T(0.115, 0.04, 10, 24), -0.14, 0, -0.27), BRASS),
    paint(at(new T(0.115, 0.04, 10, 24), 0.14, 0, -0.27), BRASS),
  ]);
  return parts = { body, metal, face, smile, leg, arm, key };
}
const ghostVS = `varying vec3 n; varying vec3 v; varying float h; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-p.xyz); h = (modelMatrix*vec4(position,1.)).y; gl_Position = projectionMatrix*p; }`;
const ghostFS = `uniform vec3 color; uniform float time, fade; varying vec3 n; varying vec3 v; varying float h;
void main(){ float f = pow(1.-abs(dot(normalize(n),normalize(v))),1.7); float band = .5+.5*sin(h*46.-time*5.); float top = clamp(dot(normalize(n), vec3(-.2,.85,.45)),0.,1.);
 vec3 c = mix(color*.62, mix(color,vec3(1.),.65), clamp(f*.95+top*.3,0.,1.)); gl_FragColor = vec4(c+band*.05, (.5+f*.5)*fade);
 #include <colorspace_fragment>
}`;
class Tick {
  constructor(color, mats) {
    const p = tickParts(); this.g = new THREE.Group(); this.color = color; this.phase = 0; this.lean = 0; this.squash = 0; this.rot = Math.PI; this.keyA = 0; this.blink = 2;
    const solid = color === null;
    this.mat = solid ? null : new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(color) }, time: { value: 0 }, fade: { value: 1 } }, vertexShader: ghostVS, fragmentShader: ghostFS, transparent: true });
    const m = (geo, mat) => { const o = new THREE.Mesh(geo, solid ? mat : this.mat); o.castShadow = solid; o.renderOrder = solid ? 0 : 3; return o; };
    this.in = new THREE.Group(); this.g.add(this.in);
    this.top = new THREE.Group(); this.in.add(this.top);
    this.top.add(m(p.body, mats.tin), m(p.metal, mats.brass));
    this.eyes = m(p.face, mats.ink); this.mouth = m(p.smile, mats.ink); this.top.add(this.eyes, this.mouth);
    this.key = m(p.key, mats.brass); this.key.position.set(0, 0.42, -0.24); this.top.add(this.key);
    this.legs = [-1, 1].map(s => { const l = m(p.leg, mats.ink); l.position.set(s * 0.115, 0.2, 0); this.in.add(l); return l; });
    this.arms = [-1, 1].map(s => { const l = m(p.arm, mats.tin); l.position.set(s * 0.27, 0.46, 0); l.rotation.z = s * 0.35; this.top.add(l); return l; });
    if (!solid) {
      this.ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
      this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.018; this.g.add(this.ring);
      this.shade = new THREE.Mesh(new THREE.CircleGeometry(0.34, 28), new THREE.MeshBasicMaterial({ color: '#0a1a24', transparent: true, opacity: 0.2, depthWrite: false }));
      this.shade.rotation.x = -Math.PI / 2; this.shade.position.y = 0.012; this.g.add(this.shade);
    }
  }
  tag(n) {
    const t = canvasTex(96, 96, g => { g.fillStyle = this.color; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill(); g.fillStyle = '#12252e'; g.font = '800 58px Grandstander, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 48, 53); });
    this.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); this.label.scale.setScalar(0.36); this.label.position.y = 1.62; this.label.renderOrder = 9; this.g.add(this.label);
  }
  // speed in tiles per second, wind 0..1 = spring left
  update(x, z, rot, speed, wind, dt, time) {
    this.g.position.x = x; this.g.position.z = z;
    let d = rot - this.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); this.rot += d * (1 - Math.exp(-16 * dt)); this.in.rotation.y = this.rot;
    const w = Math.min(1, speed / 3.5); this.phase += speed * dt * 4.1; this.lean = damp(this.lean, w * 0.16, 12, dt);
    const s = Math.sin(this.phase);
    this.legs[0].rotation.x = s * 0.85 * w; this.legs[1].rotation.x = -s * 0.85 * w;
    this.arms[0].rotation.x = -s * 0.8 * w; this.arms[1].rotation.x = s * 0.8 * w;
    const breathe = Math.sin(time * 2.6 + x) * 0.012 * (1 - w);
    this.squash = damp(this.squash, 0, 9, dt);
    this.top.position.y = Math.abs(s) * 0.055 * w + breathe; this.top.rotation.x = this.lean; this.top.rotation.z = s * 0.06 * w;
    this.in.scale.set(1.14 + this.squash * 0.35, 1.14 - this.squash * 0.4, 1.14 + this.squash * 0.35);
    this.keyA += dt * (1 + wind * 5 + w * 3); this.key.rotation.z = this.keyA;
    this.blink -= dt; if (this.blink < 0) this.blink = 2 + Math.random() * 3; { const c = this.blink < 0.11; this.eyes.scale.y = c ? 0.2 : 1; this.eyes.position.y = c ? 0.71 : 0; }
    if (this.mat) this.mat.uniforms.time.value = time;
  }
  dispose() { if (this.mat) this.mat.dispose(); if (this.label) { this.label.material.map.dispose(); this.label.material.dispose(); } this.g.removeFromParent(); }
}

function gearGeo(r, teeth, depth) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = i % 4, q = (k === 1 || k === 2) ? r : r * 0.86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.19, 0, Math.PI * 2, true); s.holes.push(h); }
  const h = new THREE.Path(); h.absarc(0, 0, r * 0.12, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * 0.02, bevelThickness: r * 0.02, bevelSegments: 2, curveSegments: 18 });
  g.center(); g.rotateX(-Math.PI / 2); return g;
}

export class View {
  constructor(canvas, reduced) {
    this.canvas = canvas; this.reduced = reduced;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 1, 90);
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.32; pm.dispose();
    this.sun = new THREE.DirectionalLight('#fff', 2.15); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.025; this.sun.shadow.radius = 5;
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -9; sc.right = sc.top = 9; sc.near = 1; sc.far = 34;
    this.scene.add(this.sun, this.sun.target, this.hemi = new THREE.HemisphereLight('#fff', '#456', 0.7));
    this.mats = {
      tin: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
      brass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75 }),
      ink: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }),
      brassPlain: new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.3, metalness: 0.75 }),
      floor: new THREE.MeshStandardMaterial({ roughness: 0.62 }), wall: new THREE.MeshStandardMaterial({ roughness: 0.5 }), base: new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      gear: new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.15 }),
    };
    this.glow = glowTex(); this.sym = {}; for (const c in CHANNEL) this.sym[c] = symbolTex(c);
    this.time = 0; this.trauma = 0; this.spin = 1; this.zoom = 1; this.zoomTo = 1; this.look = V(0, 0, 0); this.follow = { x: 0, z: 0 };
    this.insets = { t: 110, b: 130, l: 8, r: 8 };
    this.echoes = []; this.hero = new Tick(null, this.mats); this.scene.add(this.hero.g);
    // gears turning far below the room
    this.gears = [[-6, -9, -5, 6.2, 16, 1], [6.4, -10.5, 1, 6.6, 18, -0.93], [-5, -12, 9, 6, 16, 0.95], [5, -14, -12, 7.5, 20, 0.7], [-13, -13, 2, 5, 14, -1.2], [14, -12, -7, 6, 16, 1.1], [13, -13, 10, 5.4, 14, 1.15]].map(([x, y, z, rad, t, sp]) => {
      const m = new THREE.Mesh(gearGeo(rad, t, 1.1), this.mats.gear); m.position.set(x, y, z); m.userData.sp = sp; this.scene.add(m); return m; });
    this.initParticles(); this.initTitle();
    this.scale = Math.min(2, window.devicePixelRatio || 1); this.slow = 0; this.frames = 0;
  }
  setLook(i) {
    if (this.lookId === i) return; this.lookId = i; const L = this.L = LOOKS[i];
    if (this.scene.background) this.scene.background.dispose();
    this.scene.background = canvasTex(64, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, L.top); q.addColorStop(1, L.bot); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    this.scene.fog = new THREE.Fog(new THREE.Color(L.top).lerp(new THREE.Color(L.bot), 0.55), 26, 62);
    this.mats.gear.color.set(L.gear); this.mats.base.color.set(L.base); this.sun.color.set(L.sun); this.hemi.color.set(L.sun); this.hemi.groundColor.set(L.wall);
  }
  // ---------- title scene: Tick and four echoes marching round a clock ----------
  initTitle() {
    const g = this.title = new THREE.Group(); const face = new THREE.MeshStandardMaterial({ color: '#fff0d2', roughness: 0.5 });
    const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    add(new THREE.CylinderGeometry(3.3, 3.1, 0.7, 72), this.mats.brassPlain, 0, -0.38); add(new THREE.CylinderGeometry(3.02, 3.02, 0.1, 72), face, 0, -0.03);
    const ring = add(new THREE.TorusGeometry(3.16, 0.15, 14, 96), this.mats.brassPlain, 0, 0, 0); ring.rotation.x = Math.PI / 2;
    const ink = new THREE.MeshStandardMaterial({ color: '#17424d', roughness: 0.5 }), red = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.4 });
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, big = i % 5 === 0; add(new THREE.BoxGeometry(big ? 0.12 : 0.045, 0.03, big ? 0.42 : 0.16), ink, Math.sin(a) * (big ? 2.68 : 2.8), 0.03, Math.cos(a) * (big ? 2.68 : 2.8), a); }
    this.hand = new THREE.Group(); const h = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.07, 2.5, 3, 0.03), red); h.position.set(0, 0.09, 1.0); h.castShadow = true; this.hand.add(h); g.add(this.hand);
    add(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 28), this.mats.brassPlain, 0, 0.1);
    this.troupe = [new Tick(null, this.mats), ...ECHO.slice(0, 4).map(c => new Tick(c, this.mats))]; this.troupe.forEach(t => g.add(t.g));
    g.visible = false; this.scene.add(g);
  }
  showTitle() { this.clearRoom(); this.setLook(0); this.title.visible = true; this.hero.g.visible = false; this.b = { x0: -3.3, x1: 3.3, z0: -3.1, z1: 3.3, y: 1.4 }; this.center = V(0, 0, 0); this.zoom = 1.12; this.fit(); }

  clearRoom() {
    if (this.room3) { this.room3.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.room3.removeFromParent(); this.room3 = null; }
    this.setEchoes(0); this.title.visible = false; for (const p of this.parts) p.life = 0;
  }
  setRoom(level, room) {
    this.clearRoom(); this.setLook(level.look); this.level = room; this.hero.g.visible = true; this.hero.rot = 0;
    const G = this.room3 = new THREE.Group(), L = this.L, M = this.mats, tmp = new THREE.Object3D(), col = new THREE.Color();
    const inst = (geo, mat, list, fn) => { const m = new THREE.InstancedMesh(geo, mat, list.length || 1); m.count = list.length; list.forEach((c, i) => { tmp.position.set(0, 0, 0); tmp.scale.set(1, 1, 1); tmp.rotation.set(0, 0, 0); const k = fn(c, tmp); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); if (k) m.setColorAt(i, col.set(k)); }); m.receiveShadow = true; G.add(m); return m; };
    const solidCells = room.cells.filter(c => c.type !== 'gap' && c.type !== 'bridge');
    const floors = room.cells.filter(c => c.type === 'floor'), walls = room.cells.filter(c => c.type === 'wall');
    const low = c => (c.z === room.h - 1 ? 0.42 : 0); // front wall is lower so it never hides a plate
    const jit = c => ((c.x * 7 + c.z * 13) % 5) * 0.006;
    inst(new RoundedBoxGeometry(0.97, 0.3, 0.97, 3, 0.05), M.floor, floors, (c, o) => { o.position.set(c.x, -0.15 - jit(c) * 0.4, c.z); return L.floor[(c.x + c.z) % 2]; });
    const w1 = inst(new RoundedBoxGeometry(1, 0.72, 1, 3, 0.07), M.wall, walls, (c, o) => { o.position.set(c.x, 0.2 - low(c), c.z); return L.wall; }); w1.castShadow = true;
    const w2 = inst(new RoundedBoxGeometry(1.0, 0.16, 1.0, 3, 0.06), M.wall, walls, (c, o) => { o.position.set(c.x, 0.58 + jit(c) - low(c), c.z); return L.cap; }); w2.castShadow = true;
    inst(new THREE.BoxGeometry(1, 1, 1), M.base, solidCells, (c, o) => { const d = c.type === 'wall' ? 1.5 : 1.1; o.position.set(c.x, -0.3 - d / 2, c.z); o.scale.set(c.type === 'door' ? 0.9 : 1, d, c.type === 'door' ? 0.9 : 1); });
    // brass studs on the outer corners
    const cor = [[0, 0], [room.w - 1, 0], [0, room.h - 1], [room.w - 1, room.h - 1]].map(([x, z]) => ({ x, z }));
    inst(new THREE.SphereGeometry(0.17, 18, 12), M.brassPlain, cor, (c, o) => { o.position.set(c.x, 0.7 - low(c), c.z); }).castShadow = true;

    this.plates = room.plates.map(p => {
      const c = CHANNEL[p.ch], g = new THREE.Group(); g.position.set(p.x, 0, p.z); G.add(g);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 0.06, 44), M.brassPlain); rim.position.y = 0.015; rim.receiveShadow = true; g.add(rim);
      const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, emissive: c, emissiveIntensity: 0.1 });
      const top = new THREE.Mesh(new THREE.CylinderGeometry(p.quick ? 0.27 : 0.38, p.quick ? 0.31 : 0.4, p.quick ? 0.16 : 0.1, 40), mat); top.castShadow = top.receiveShadow = true; g.add(top);
      const d = this.decal(p.ch, p.quick ? 0.4 : 0.56); d.position.y = p.quick ? 0.083 : 0.053; top.add(d);
      const halo = this.halo(c, 1.9); halo.position.y = 0.06; g.add(halo);
      let arc = null; if (p.quick) { arc = new THREE.Mesh(new THREE.RingGeometry(0.33, 0.43, 48), new THREE.MeshBasicMaterial({ color: '#fff' })); arc.rotation.x = -Math.PI / 2; arc.position.y = 0.05; arc.geometry.setDrawRange(0, 0); g.add(arc); }
      return { p, top, mat, halo, arc, v: 0, base: p.quick ? 0.1 : 0.08 };
    });
    this.doors = room.doors.map(d => {
      const c = CHANNEL[d.ch], g = new THREE.Group(); g.position.set(d.x, 0, d.z); G.add(g);
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.98, 0.95, 4, 0.09), new THREE.MeshStandardMaterial({ color: c, roughness: 0.38 })); m.castShadow = m.receiveShadow = true; g.add(m);
      const t = this.decal(d.ch, 0.66); t.position.y = 0.494; m.add(t);
      const f = this.decal(d.ch, 0.44); f.rotation.x = 0; f.position.set(0, 0.2, 0.479); m.add(f);
      return { d, m, v: 0 };
    });
    this.bridges = room.bridges.map(b => {
      const c = CHANNEL[b.ch], g = new THREE.Group(); g.position.set(b.x, 0, b.z); G.add(g);
      const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 0.05, 0.96)), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.75 })); fr.position.y = -0.06; g.add(fr);
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.1, 0.98, 2, 0.04), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, transparent: true, opacity: 0.8, roughness: 0.2 })); m.position.y = -0.05; m.receiveShadow = true; g.add(m);
      const s = this.decal(b.ch, 0.46); s.position.y = 0.056; m.add(s);
      const halo = this.halo(c, 1.8); halo.position.y = 0.02; g.add(halo);
      return { b, m, halo, v: 0 };
    });
    this.lasers = room.lasers.map(l => {
      const g = new THREE.Group(); g.position.set(l.x, 0.4, l.z); g.rotation.y = Math.atan2(l.dx, l.dz); G.add(g);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.3, 24), M.brassPlain); body.rotation.x = Math.PI / 2; body.position.z = 0.54; body.castShadow = true; g.add(body);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), new THREE.MeshBasicMaterial({ color: '#ffd0d8' })); lens.position.z = 0.68; g.add(lens);
      const add = (o, op) => new THREE.MeshBasicMaterial({ color: o, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
      const cyl = (r, mat) => { const q = new THREE.CylinderGeometry(r, r, 1, 14, 1, true); q.rotateX(Math.PI / 2); q.translate(0, 0, 0.5); const m = new THREE.Mesh(q, mat); m.renderOrder = 4; g.add(m); return m; };
      const core = cyl(0.035, new THREE.MeshBasicMaterial({ color: '#ffffff' })), mid = cyl(0.075, new THREE.MeshBasicMaterial({ color: '#ff2b52', transparent: true, opacity: 0.75, depthWrite: false })), out = cyl(0.17, add('#ff2b52', 0.35));
      const end = this.sprite('#ff5470', 1.1); g.add(end); const src = this.sprite('#ff5470', 1); src.position.z = 0.7; g.add(src);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1), new THREE.MeshBasicMaterial({ map: this.glow, color: '#ff2b52', transparent: true, opacity: 0.55, depthWrite: false })); strip.rotation.x = -Math.PI / 2; strip.position.y = -0.385; g.add(strip);
      return { l, g, beams: [core, mid, out], out, end, strip, len: 1 };
    });
    // the way out: a standing clock you walk into
    const e = room.exit, X = this.exit = new THREE.Group(); X.position.set(e.x, 0, e.z); G.add(X);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.085, 16, 56), M.brassPlain); ring.position.y = 0.66; ring.castShadow = true; X.add(ring);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.14, 0.34, 3, 0.05), M.brassPlain); foot.position.y = 0.07; foot.castShadow = true; X.add(foot);
    this.portal = new THREE.Mesh(new THREE.CircleGeometry(0.54, 48), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u; uniform float t; void main(){ float r=length(u), a=atan(u.y,u.x); float s=.5+.5*sin(a*3.+r*9.-t*3.); vec3 c=mix(vec3(1.,.72,.22),vec3(1.,.97,.8),s*.6+.4*(1.-r)); float m=smoothstep(.055,.03,abs(fract(a/6.2832*12.+.5)-.5)*r)*step(.74,r)*step(r,.9); c=mix(c,vec3(.55,.2,.08),m); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
    this.portal.position.y = 0.66; X.add(this.portal);
    this.exitHands = [[0.3, 0.055, 1], [0.42, 0.04, 6]].map(([len, w, sp]) => { const q = new THREE.PlaneGeometry(w, len); q.translate(0, len / 2 - 0.04, 0); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: '#7a2a12', side: THREE.DoubleSide })); m.position.set(0, 0.66, 0.02); m.userData.sp = sp; X.add(m); return m; });
    const eh = this.sprite('#ffcf6a', 3); eh.position.set(0, 0.66, -0.1); X.add(eh); const ef = this.halo('#ffd98a', 2.6); ef.position.y = 0.03; X.add(ef); ef.material.opacity = 0.55;

    this.cog = null;
    if (room.cog) {
      const g = this.cog = new THREE.Group(); g.position.set(room.cog.x, 0, room.cog.z); G.add(g);
      const q = gearGeo(0.27, 8, 0.09); q.rotateX(Math.PI / 2); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#ffc53d', metalness: 0.7, roughness: 0.22, emissive: '#ff9d00', emissiveIntensity: 0.25 })); m.castShadow = true; m.position.y = 0.52; g.add(m); g.userData.m = m;
      const s = this.sprite('#ffd257', 1.5); s.position.y = 0.52; g.add(s); this.cogV = 1;
    }
    this.scene.add(G);
    this.b = { x0: -0.5, x1: room.w - 0.5, z0: -0.5, z1: room.h - 0.5, y: 0.7 };
    this.center = V((room.w - 1) / 2, 0, (room.h - 1) / 2);
    this.sun.position.set(this.center.x - 5.5, 13, this.center.z + 5); this.sun.target.position.copy(this.center);
    this.zoom = 1.25; this.zoomTo = 1; this.fit();
  }
  decal(ch, s) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: this.sym[ch], transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m; }
  halo(c, s) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: this.glow, color: c, transparent: true, depthWrite: false, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m; }
  sprite(c, s) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 })); m.scale.setScalar(s); m.renderOrder = 5; return m; }

  setEchoes(n) {
    while (this.echoes.length > n) this.echoes.pop().dispose();
    while (this.echoes.length < n) { const i = this.echoes.length, t = new Tick(ECHO[i % ECHO.length], this.mats); t.tag(i + 1); this.scene.add(t.g); this.echoes.push(t); }
  }
  // Puts everybody where they were at a (fractional) moment of the loop.
  pose(tracks, heroTrack, t, dt, opt = {}) {
    const wind = 1 - t / LOOP;
    const put = (tick, tr, i) => {
      const n = tr.x.length - 1, a = Math.min(n, Math.floor(t)), b = Math.min(n, a + 1), f = Math.min(1, t - Math.floor(t));
      const x = tr.x[a] + (tr.x[b] - tr.x[a]) * f, z = tr.z[a] + (tr.z[b] - tr.z[a]) * f;
      const sp = Math.min(12, Math.hypot(x - (tick.lx ?? x), z - (tick.lz ?? z)) / Math.max(dt, 1e-3)); tick.lx = x; tick.lz = z; tick.sp = damp(tick.sp || 0, sp, 25, dt);
      tick.update(x, z, tr.rot[a], tick.sp, t >= n && i >= 0 ? 0 : wind, dt, this.time); return [x, z];
    };
    tracks.forEach((tr, i) => { if (this.echoes[i]) put(this.echoes[i], tr, i); });
    const [hx, hz] = put(this.hero, heroTrack, -1);
    this.hero.g.scale.setScalar(damp(this.hero.g.scale.x, opt.leave ? 0.001 : 1, opt.leave ? 9 : 14, dt));
    this.follow.x = damp(this.follow.x, (hx - this.center.x) * 0.07, 3, dt); this.follow.z = damp(this.follow.z, (hz - this.center.z) * 0.07, 3, dt);
    // dotted preview of where each echo goes next
    let k = 0; const o = this.tmp;
    if (opt.trail) tracks.forEach((tr, i) => { for (let j = 1; j <= 11; j++) { const q = (Math.floor(t / 9) + j) * 9; if (q >= tr.x.length) break; o.position.set(tr.x[q], 0.03, tr.z[q]); o.rotation.set(0, 0, 0); o.scale.setScalar(1 - j / 14); o.updateMatrix(); this.dots.setMatrixAt(k, o.matrix); this.dots.setColorAt(k, this.col.set(ECHO[i % 5])); k++; } });
    this.dots.count = k; this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
  }
  machines(w, dt) {
    for (const q of this.plates) {
      const on = q.p.quick ? w.on.s : w.on[q.p.ch], n = w.count[q.p.x + ',' + q.p.z] || 0, down = q.p.quick ? (on || n ? 1 : 0) : Math.min(1, n / q.p.need);
      q.v = damp(q.v, down, 18, dt); q.top.position.y = q.base - q.v * (q.p.quick ? 0.09 : 0.055); q.mat.emissiveIntensity = damp(q.mat.emissiveIntensity, on ? 0.75 : 0.08, 12, dt); q.halo.material.opacity = damp(q.halo.material.opacity, on ? 0.9 : 0, 10, dt);
      if (q.arc) { const left = on ? (w.quickUntil - w.tick) / QUICK : 0; q.arc.geometry.setDrawRange(0, Math.floor(48 * left) * 6); }
    }
    this.doors.forEach((d, i) => { d.v = damp(d.v, w.doorOpen[i] ? 1 : 0, 13, dt); d.m.position.y = 0.21 - d.v * 0.7; });
    this.bridges.forEach(b => { b.v = damp(b.v, w.on[b.b.ch] ? 1 : 0, 14, dt); b.m.scale.set(Math.max(0.001, b.v), 1, Math.max(0.001, b.v)); b.m.visible = b.v > 0.02; b.halo.material.opacity = b.v * 0.6; });
    this.lasers.forEach((l, i) => {
      l.len = w.beams[i]; const z = Math.max(0.05, l.len - 0.66), f = 1 + Math.sin(this.time * 40) * 0.12;
      l.beams.forEach(b => { b.position.z = 0.66; b.scale.set(f, f, z); }); l.end.position.z = l.len; l.end.scale.setScalar(1 + Math.random() * 0.35); l.strip.scale.y = z * 1.15; l.strip.position.z = 0.66 + z / 2;
      if (Math.random() < dt * 26) this.burst(l.l.x + l.l.dx * l.len, 0.4, l.l.z + l.l.dz * l.len, '#ff8aa0', 1, 1.6, 0.05);
    });
    if (this.cog) { const got = w.cogBy >= 0; this.cogV = damp(this.cogV, got ? 0 : 1, 10, dt); this.cog.visible = this.cogV > 0.02; this.cog.scale.setScalar(this.cogV); this.cog.userData.m.rotation.y = this.time * 2; this.cog.position.y = Math.sin(this.time * 2.4) * 0.06 + (got ? (1 - this.cogV) * 1.2 : 0); }
    this.portal.material.uniforms.t.value = this.time; this.exitHands.forEach(h => { h.rotation.z = -this.time * h.userData.sp * 0.5; });
  }
  // ---------- particles ----------
  initParticles() {
    const N = 220; this.tmp = new THREE.Object3D(); this.col = new THREE.Color();
    this.pm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), N); this.pm.frustumCulled = false; this.pm.renderOrder = 6;
    for (let i = 0; i < N; i++) this.pm.setColorAt(i, this.col.set('#fff'));
    this.parts = Array.from({ length: N }, () => ({ life: 0, max: 1, p: V(0, 0, 0), v: V(0, 0, 0), s: 0.05, g: 6 })); this.pi = 0; this.scene.add(this.pm);
    this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), 60); this.dots.setColorAt(0, this.col); this.dots.count = 0; this.dots.frustumCulled = false; this.dots.renderOrder = 2; this.scene.add(this.dots);
    const n = 90, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(Math.random() - 0.5) * 22 + 4, Math.random() * 7 - 3, (Math.random() - 0.5) * 24 + 5], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: this.glow, color: '#fff2cf', size: 0.17, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); this.scene.add(this.dust);
  }
  burst(x, y, z, color, n = 14, power = 3, size = 0.07, grav = 6) {
    const cols = Array.isArray(color) ? color : [color];
    for (let i = 0; i < n; i++) { this.pi = (this.pi + 1) % this.parts.length; const p = this.parts[this.pi], a = Math.random() * 6.28, u = Math.random();
      p.p.set(x, y, z); p.v.set(Math.cos(a) * power * (0.3 + u * 0.7), power * (0.4 + Math.random() * 0.9), Math.sin(a) * power * (0.3 + u * 0.7)); p.max = p.life = 0.45 + Math.random() * 0.5; p.s = size * (0.6 + Math.random() * 0.8); p.g = grav; this.pm.setColorAt(this.pi, this.col.set(cols[i % cols.length])); }
    this.pm.instanceColor.needsUpdate = true;
  }
  shake(v) { if (!this.reduced) this.trauma = Math.min(1, this.trauma + v); }

  // ---------- camera ----------
  resize(insets) {
    if (insets) this.insets = insets;
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.w = w; this.h = h;
    this.r.setPixelRatio(this.scale); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fit();
  }
  aim(dist) { const tilt = this.title.visible ? 0.68 : 0.96; this.cam.position.set(this.center.x, Math.sin(tilt) * dist, this.center.z + Math.cos(tilt) * dist); this.cam.lookAt(this.center); }
  fit() {
    if (!this.b || !this.w) return; const { w, h, insets: I, b, cam } = this; cam.clearViewOffset(); cam.fov = w / h < 0.8 ? 27 : 24; cam.updateProjectionMatrix();
    const aw = Math.max(80, w - I.l - I.r), ah = Math.max(80, h - I.t - I.b), pts = []; for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) for (const y of [0, b.y]) pts.push(V(x, y, z));
    let lo = 4, hi = 80, box; const v = V(0, 0, 0);
    const measure = d => { this.aim(d); cam.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; box = measure(m); const ok = (box.x1 - box.x0) * w / 2 <= aw && (box.y1 - box.y0) * h / 2 <= ah; if (ok) hi = m; else lo = m; }
    this.dist = hi; box = measure(hi);
    const px = ((box.x0 + box.x1) / 2 + 1) * w / 2, py = (1 - (box.y0 + box.y1) / 2) * h / 2;
    this.off = { x: px - (I.l + aw / 2), y: py - (I.t + ah / 2) };
    this.scene.fog.near = hi + 6; this.scene.fog.far = hi + 32;
  }
  frame(dt) {
    this.time += dt; this.trauma = Math.max(0, this.trauma - dt * 1.9); this.zoom = damp(this.zoom, this.zoomTo, 3.2, dt);
    for (const g of this.gears) g.rotation.y += dt * 0.12 * g.userData.sp * this.spin; this.spin = damp(this.spin, this.spinTo ?? 1, 6, dt);
    this.dust.rotation.y = Math.sin(this.time * 0.05) * 0.2; this.dust.position.y = Math.sin(this.time * 0.2) * 0.5;
    if (this.title.visible) { const a = -this.time * 0.62; this.hand.rotation.y = a - 0.42; this.troupe.forEach((t, i) => { const q = a + (i === 0 ? 0 : i * 0.62), R = 1.95; t.g.scale.setScalar(1.25); t.update(Math.sin(q) * R, Math.cos(q) * R, q - Math.PI / 2, 2.6, 1, dt, this.time); }); this.sun.position.set(-5.5, 13, 5); this.sun.target.position.set(0, 0, 0); this.dots.count = 0; }
    const o = this.tmp; this.parts.forEach((p, i) => { if (p.life > 0) { p.life -= dt; p.v.y -= p.g * dt; p.p.addScaledVector(p.v, dt); if (p.p.y < 0.04 && p.p.y > -0.4) { p.p.y = 0.04; p.v.y *= -0.35; p.v.x *= 0.7; p.v.z *= 0.7; } o.position.copy(p.p); o.rotation.set(p.life * 7, p.life * 5, 0); o.scale.setScalar(Math.max(0.0001, p.s * Math.min(1, p.life / p.max * 1.6))); } else { o.position.set(0, -60, 0); o.scale.setScalar(0.0001); } o.updateMatrix(); this.pm.setMatrixAt(i, o.matrix); }); this.pm.instanceMatrix.needsUpdate = true;
    this.aim(this.dist * this.zoom); const f = this.title.visible ? { x: 0, z: 0 } : this.follow; this.cam.position.x += f.x; this.cam.position.z += f.z;
    const s = this.trauma * this.trauma * 16; this.cam.setViewOffset(this.w, this.h, this.off.x + (Math.random() - 0.5) * s, this.off.y + (Math.random() - 0.5) * s, this.w, this.h);
    this.r.render(this.scene, this.cam);
  }
  // Drops picture detail step by step only if the phone cannot keep up.
  govern(ms) {
    this.frames++; if (this.frames < 40 || ms > 200) return; this.slow = this.slow * 0.97 + ms * 0.03;
    if (this.slow > 23 && this.frames > 120) { this.frames = 0; this.slow = 16; if (this.scale > 1.25) this.scale = Math.max(1.25, this.scale - 0.4); else if (this.sun.shadow.mapSize.x > 1024) { this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } else if (this.scale > 0.85) this.scale = 0.85; else return; this.resize(); }
  }
}
