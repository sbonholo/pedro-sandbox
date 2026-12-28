import { THREE, $, el, stage, loop, tween, wait, ease, damp, clamp, lerp, rand, rng, fmt, store, boot, toast, floatText, toScreen, modal, I, coin, beep, sfx, soundBtn, G, bake, vmat, model, mesh, gradTex, dotTex, Burst } from './kit.js';

const save = store('pedro-deep-catch', { coins: 0, up: [0, 0, 0, 0], caught: {}, best: 0, casts: 0, bottom: 0 });
const LINE = [18, 30, 45, 62, 80, 105, 130, 150, 180, 210, 240, 280, 320, 360], CAP = [3, 4, 5, 6, 8, 10, 12, 15], HEARTS = [2, 3, 4, 5, 6], GAP = 1.3;
const UP = [
  { n: 'Longer line', d: (l) => `Reach ${LINE[l]} m deep`, max: LINE.length - 1, cost: (l) => Math.round(30 * 1.72 ** l) },
  { n: 'Bigger hook', d: (l) => `Carry ${CAP[l]} fish`, max: CAP.length - 1, cost: (l) => Math.round(45 * 2.1 ** l) },
  { n: 'Stronger line', d: (l) => `${HEARTS[l]} hearts`, max: HEARTS.length - 1, cost: (l) => Math.round(90 * 2.6 ** l) },
  { n: 'Shiny lure', d: (l) => `+${l * 20}% coins, more rare fish`, max: 8, cost: (l) => Math.round(70 * 1.9 ** l) },
];
const TYPES = {
  guppy: { n: 'Guppy', v: 1, s: 1, L: 0.55, H: 0.36, W: 0.26, tail: 0.36, dor: 0.22 },
  clown: { n: 'Clownfish', v: 1.1, s: 1, L: 0.55, H: 0.4, W: 0.28, tail: 0.32, dor: 0.2, stripes: 3 },
  puffer: { n: 'Puffer', v: 1.3, s: 1.05, L: 0.45, H: 0.44, W: 0.44, tail: 0.22, spikes: 1 },
  angel: { n: 'Angelfish', v: 1.4, s: 1.1, L: 0.4, H: 0.52, W: 0.16, tail: 0.3, dor: 0.5, ven: 0.5 },
  turtle: { n: 'Turtle', v: 2, s: 1.35, L: 0.6, H: 0.3, W: 0.42 },
  ray: { n: 'Ray', v: 1.6, s: 1.3, L: 0.5, H: 0.12, W: 0.8, whip: 1 },
  eel: { n: 'Eel', v: 1.5, s: 1.1, L: 1.0, H: 0.16, W: 0.16, tail: 0.22, dor: 0.08 },
  squid: { n: 'Squid', v: 1.8, s: 1.2, L: 0.6, H: 0.25, W: 0.25 },
  shark: { n: 'Shark', v: 2.5, s: 1.6, L: 0.9, H: 0.3, W: 0.27, tail: 0.5, dor: 0.42, snout: 1, belly: 1 },
  lantern: { n: 'Lanternfish', v: 2, s: 1.2, L: 0.5, H: 0.44, W: 0.38, tail: 0.26, dor: 0.14, lure: 1, teeth: 1 },
  viper: { n: 'Viperfish', v: 2.2, s: 1.25, L: 1.0, H: 0.2, W: 0.2, tail: 0.24, dor: 0.12, teeth: 1, lure: 1 },
  whale: { n: 'Whale', v: 4, s: 1.85, L: 1.0, H: 0.5, W: 0.46, tail: 0.5, fluke: 1, belly: 1, dor: 0.1 },
};
const ZONES = [
  { name: 'Sunny Shallows', to: 30, base: 5, col: 0x2fb4e8, rock: 0x3c86b0, types: ['guppy', 'clown', 'puffer', 'angel', 'turtle'], pre: [['Sunny', 0xffcf3f, 0xff8a3d], ['Bubble', 0x7fdcff, 0x2f8fe0], ['Peach', 0xffab91, 0xff5f6d], ['Minty', 0x7be3b6, 0x27b08a]] },
  { name: 'Coral Garden', to: 80, base: 14, col: 0x1f86cc, rock: 0x2d6a96, types: ['guppy', 'angel', 'ray', 'eel', 'squid'], pre: [['Coral', 0xff6b6b, 0xffd166], ['Candy', 0xff8ad8, 0xb85cff], ['Tiger', 0xff9f1c, 0x3a2a20], ['Lemon', 0xf9f871, 0x56c596]] },
  { name: 'Twilight Deep', to: 150, base: 36, col: 0x1d4f9a, rock: 0x2b4a80, types: ['ray', 'shark', 'squid', 'eel', 'lantern'], pre: [['Dusk', 0xa594e8, 0x5a4fcf], ['Velvet', 0xe0366c, 0x8a1538], ['Storm', 0x9aa5bd, 0x4a5a80], ['Neon', 0x39ffb0, 0x00b4d8]] },
  { name: 'Midnight Trench', to: 240, base: 90, col: 0x141f5c, rock: 0x202c66, types: ['lantern', 'viper', 'shark', 'squid', 'puffer'], pre: [['Midnight', 0x5a78e0, 0x2a3f9c], ['Ghost', 0xe8f1ff, 0x9db4d6], ['Ember', 0xff8a1f, 0xd13a00], ['Frost', 0xa8e8ff, 0x4cc9f0]] },
  { name: 'The Abyss', to: 360, base: 220, col: 0x080a26, rock: 0x16163a, types: ['whale', 'viper', 'lantern', 'ray', 'turtle'], pre: [['Abyss', 0x8a5fd6, 0x40227a], ['Crystal', 0xb5f5ff, 0x6ee7c8], ['Lava', 0xff5a36, 0xffd000], ['Star', 0xffe66d, 0xfff5c2]] },
];
const RAR = ['Common', 'Uncommon', 'Rare', 'Epic'];
const SPECIES = [];
ZONES.forEach((z, zi) => z.types.forEach((t, ti) => z.pre.forEach((p, pi) => SPECIES.push({ id: zi * 20 + ti * 4 + pi, zone: zi, type: t, name: p[0] + ' ' + TYPES[t].n, c1: p[1], c2: p[2], rar: pi, value: Math.round(z.base * TYPES[t].v * [1, 1.8, 3.5, 8][pi]) }))));
const zoneAt = (d) => { for (let i = 0; i < ZONES.length; i++) if (d < ZONES[i].to) return i; return ZONES.length - 1; };
const WCOL = [[0, 0x58d0f5], [14, 0x2fb4e8], [55, 0x1f86cc], [115, 0x1d4f9a], [195, 0x141f5c], [300, 0x080a26], [380, 0x03040f]].map(([d, c]) => [d, new THREE.Color(c)]);
const waterAt = (d, out) => { for (let i = 1; i < WCOL.length; i++) if (d <= WCOL[i][0]) return out.copy(WCOL[i - 1][1]).lerp(WCOL[i][1], clamp((d - WCOL[i - 1][0]) / (WCOL[i][0] - WCOL[i - 1][0]), 0, 1)); return out.copy(WCOL[WCOL.length - 1][1]); };

// ---------- fish models ----------
function buildFish(sp) {
  const t = TYPES[sp.type], { L, H, W } = t, c1 = sp.c1, c2 = sp.c2, light = new THREE.Color(c1).lerp(new THREE.Color(0xffffff), 0.6).getHex();
  const b = [], tl = []; let tailX = -L * 0.85, lure = null;
  const eyes = (x, y, z, s) => { for (const k of [1, -1]) b.push([G.sph(s, 12, 10), 0xffffff, [x, y, z * k]], [G.sph(s * 0.55, 10, 8), 0x15152a, [x + s * 0.5, y, z * k + k * s * 0.45]]); };
  if (sp.type === 'turtle') {
    b.push([G.sph(1, 20, 14), c1, [0, 0.05, 0], [0, 0, 0], [0.5, 0.3, 0.42]], [G.sph(1, 16, 10), light, [0, -0.07, 0], [0, 0, 0], [0.46, 0.16, 0.38]], [G.sph(0.17, 14, 10), c2, [0.58, 0.02, 0]]);
    for (let i = 0; i < 5; i++) b.push([G.sph(0.1, 8, 6), c2, [Math.cos(i * 1.256) * 0.24, 0.27, Math.sin(i * 1.256) * 0.2], [0, 0, 0], [1, 0.45, 1]]);
    eyes(0.66, 0.07, 0.11, 0.05);
    for (const k of [1, -1]) b.push([G.sph(1, 10, 8), c2, [0.24, -0.05, k * 0.46], [0, -k * 0.6, 0], [0.26, 0.04, 0.12]], [G.sph(1, 10, 8), c2, [-0.36, -0.05, k * 0.33], [0, k * 0.5, 0], [0.15, 0.04, 0.09]]);
    tl.push([G.cone(0.06, 0.2, 6), c2, [-0.08, 0, 0], [0, 0, Math.PI / 2]]); tailX = -0.48;
  } else if (sp.type === 'squid') {
    b.push([G.sph(1, 18, 14), c1, [0.15, 0, 0], [0, 0, 0], [0.5, 0.24, 0.24]], [G.cone(1, 1, 4), c2, [0.42, 0, 0], [0, 0, -Math.PI / 2], [0.3, 0.3, 0.05]], [G.sph(0.2, 14, 10), c1, [-0.3, 0, 0]]);
    eyes(-0.3, 0.05, 0.16, 0.085);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; tl.push([G.cyl(0.04, 0.012, 1, 6), c2, [-0.3, Math.sin(a) * 0.08, Math.cos(a) * 0.08], [0, 0, Math.PI / 2 + Math.sin(a) * 0.12], [1, 0.62, 1]]); }
    tailX = -0.42;
  } else {
    b.push([G.sph(1, 22, 16), c1, [0, 0, 0], [0, 0, 0], [L, H, W]]);
    if (t.belly) b.push([G.sph(1, 18, 12), light, [L * 0.05, -H * 0.24, 0], [0, 0, 0], [L * 0.9, H * 0.82, W * 0.93]]);
    if (t.dor) b.push([G.cone(1, 1, 4), c2, [-L * 0.1, H * 0.8 + t.dor * 0.35, 0], [0, 0, -0.4], [L * 0.42, t.dor, 0.05]]);
    if (t.ven) b.push([G.cone(1, 1, 4), c2, [-L * 0.1, -H * 0.8 - t.ven * 0.35, 0], [0, 0, Math.PI + 0.4], [L * 0.42, t.ven, 0.05]]);
    if (!t.whip) for (const k of [1, -1]) b.push([G.cone(1, 1, 4), c2, [L * 0.12, -H * 0.3, k * W * 0.9], [k * 1.15, 0, -0.9], [H * 0.28, H * 0.6, 0.04]]);
    if (t.stripes) for (let i = 0; i < t.stripes; i++) { const x = lerp(-L * 0.5, L * 0.42, i / (t.stripes - 1)), k = Math.sqrt(1 - (x / L) ** 2) * 1.04; b.push([G.cyl(1, 1, 1, 20), 0xffffff, [x, 0, 0], [0, 0, Math.PI / 2], [H * k, L * 0.13, W * k]]); }
    if (t.spikes) { const q = new THREE.Quaternion(), e = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 11, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; d.set(Math.cos(a) * r, y, Math.sin(a) * r); if (d.x > 0.75) continue; e.setFromQuaternion(q.setFromUnitVectors(up, d)); b.push([G.cone(0.05, 0.16, 5), c2, [d.x * L * 1.02, d.y * H * 1.02, d.z * W * 1.02], [e.x, e.y, e.z]]); } }
    if (t.snout) b.push([G.cone(1, 1, 12), c1, [L * 0.95, 0, 0], [0, 0, -Math.PI / 2], [H * 0.6, L * 0.5, W * 0.6]]);
    if (t.teeth) { b.push([G.sph(1, 12, 8), 0x2a0a18, [L * 0.74, -H * 0.22, 0], [0, 0, 0], [L * 0.28, H * 0.26, W * 0.72]]); for (let i = -2; i <= 2; i++) b.push([G.cone(0.028, 0.1, 5), 0xffffff, [L * (0.9 - Math.abs(i) * 0.06), -H * 0.08, i * W * 0.2], [Math.PI, 0, 0]]); }
    if (t.lure) { b.push([G.cyl(0.018, 0.018, 1, 5), c2, [L * 0.62, H * 1.25, 0], [0, 0, -0.9], [1, H * 1.3, 1]]); lure = [L * 0.62 + H * 0.52, H * 1.66, 0]; }
    if (t.whip) { eyes(L * 0.55, H * 0.75, 0.15, 0.06); tl.push([G.cyl(0.035, 0.008, 1, 6), c2, [-0.5, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 1]]); tailX = -L * 0.9; }
    else { const s = clamp(H * 0.3, 0.05, 0.12), ex = L * 0.55; eyes(ex, H * 0.25, W * 0.74, s); tl.push([G.cone(1, 1, 4), c2, [-t.tail * 0.5, 0, 0], [0, 0, -Math.PI / 2], t.fluke ? [0.05, t.tail, t.tail * 0.75] : [t.tail * 0.62, t.tail, 0.05]]); }
  }
  return { b, tl, tailX, lure };
}
const geoCache = new Map(), lureGeo = G.sph(0.07, 10, 8), lureMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0, fog: false });
function fishGeo(sp) {
  let g = geoCache.get(sp.id);
  if (!g) { const f = buildFish(sp); g = { body: bake(f.b), tail: bake(f.tl), tailX: f.tailX, lure: f.lure, mat: vmat({ roughness: 0.45, emissive: sp.c1, emissiveIntensity: [0, 0.06, 0.22, 0.32, 0.38][sp.zone] + (sp.rar === 3 ? 0.35 : 0) }) }; geoCache.set(sp.id, g); }
  return g;
}
function makeFish(sp) {
  const g = fishGeo(sp), grp = new THREE.Group(), tail = new THREE.Mesh(g.tail, g.mat); tail.position.x = g.tailX;
  grp.add(new THREE.Mesh(g.body, g.mat), tail);
  if (g.lure) { const l = new THREE.Mesh(lureGeo, lureMat); l.position.set(...g.lure); grp.add(l); }
  const t = TYPES[sp.type], s = t.s * (1 + sp.zone * 0.05); grp.scale.setScalar(s);
  grp.userData = { tail, r: Math.max(t.L, t.H) * s * 0.75, sp };
  return grp;
}
let iconR; const icons = new Map();
function iconOf(sp) {
  if (icons.has(sp.id)) return icons.get(sp.id);
  try {
    if (!iconR) {
      iconR = { r: new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s: new THREE.Scene(), c: new THREE.PerspectiveCamera(28, 1, 0.1, 50) };
      iconR.r.setSize(144, 144, false); iconR.r.outputColorSpace = THREE.SRGBColorSpace; iconR.s.add(new THREE.HemisphereLight(0xffffff, 0x99aacc, 2.2));
      const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 5); iconR.s.add(d); iconR.c.position.set(0, 0, 6);
    }
    const f = makeFish(sp), t = TYPES[sp.type]; f.scale.setScalar(1.15 / Math.max(t.L * 1.35, t.H * 1.9, 0.6)); f.rotation.y = -0.55; f.rotation.x = 0.15; f.position.x = 0.12;
    iconR.s.add(f); iconR.r.render(iconR.s, iconR.c); const url = iconR.r.domElement.toDataURL(); iconR.s.remove(f); icons.set(sp.id, url); return url;
  } catch (e) { return ''; }
}

// ---------- world ----------
const S = stage({ fov: 50, shadows: false, far: 260 }), { scene, camera } = S;
scene.background = new THREE.Color(0x2fb4e8); scene.fog = new THREE.Fog(0x2fb4e8, 17, 54);
const hemi = new THREE.HemisphereLight(0xdff6ff, 0x1d4f7a, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4d6, 2.0); sun.position.set(5, 12, 9); scene.add(sun);
const nofog = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false, ...o });
mesh(new THREE.PlaneGeometry(300, 80), new THREE.MeshBasicMaterial({ map: gradTex([[0, '#1f6fe0'], [0.5, '#4fb4ff'], [0.84, '#a9e2ff'], [1, '#ffe9b8']]), fog: false, toneMapped: false }), [0, 40, -46], scene);
mesh(new THREE.CircleGeometry(2.6, 40), nofog(0xfff8d2), [9, 15, -45], scene);
mesh(new THREE.CircleGeometry(4.6, 40), nofog(0xfff3b0, { transparent: true, opacity: 0.28 }), [9, 15, -45.2], scene);
const clouds = [];
for (let i = 0; i < 6; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = mesh(G.sph(1, 14, 10), nofog(0xffffff), [k * 1.3 - 2, Math.sin(k * 2.1) * 0.25, 0], g); m.scale.set(1.2 + (k % 2) * 0.5, 0.7 + (k % 2) * 0.3, 0.6); } g.position.set(-26 + i * 10 + rand(-2, 2), 7 + rand(0, 9), -36 - rand(0, 6)); g.scale.setScalar(rand(0.9, 1.6)); scene.add(g); clouds.push(g); }
const surf = mesh(new THREE.PlaneGeometry(300, 54), nofog(0x86e0ff, { transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), [0, 0, -20.5], scene); surf.rotation.x = -Math.PI / 2;
const mkRibbon = (z, col, op) => { const g = new THREE.PlaneGeometry(70, 1, 70, 1), m = mesh(g, nofog(col, { transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }), [0, 0, z], scene); m.castShadow = false; return m; };
const rib = [mkRibbon(6.4, 0xd9f6ff, 0.9), mkRibbon(-3, 0xa5e6ff, 0.6)];
function waves(t) { rib.forEach((m, k) => { const p = m.geometry.attributes.position; for (let i = 0; i <= 70; i++) { const x = p.getX(i); p.setY(i, Math.sin(x * 0.9 + t * (1.6 + k * 0.5) + k * 2) * 0.13 + Math.sin(x * 0.37 - t * 1.1) * 0.1 + 0.12); p.setY(i + 71, -0.42); } p.needsUpdate = true; }); }

const boat = new THREE.Group(); scene.add(boat);
const boatMat = vmat({ roughness: 0.5, fog: false });
const boatMesh = new THREE.Mesh(bake([
  [G.rbox(3.4, 0.95, 1.55, 0.4, 4), 0xe8503a, [0, 0.12, 0]], [G.rbox(3.5, 0.2, 1.62, 0.09), 0xffffff, [0, 0.5, 0]], [G.box(3.0, 0.1, 1.3), 0xf3d9a4, [0, 0.62, 0]],
  [G.rbox(1.15, 0.95, 1.0, 0.16), 0xffffff, [-0.8, 1.12, 0]], [G.rbox(1.4, 0.14, 1.2, 0.06), 0x2e6fd0, [-0.8, 1.66, 0]], [G.rbox(0.5, 0.42, 1.03, 0.08), 0x4fb6ff, [-0.72, 1.22, 0]],
  [G.cyl(0.05, 0.05, 1.1, 8), 0x8a5a3a, [-1.5, 1.2, 0]], [G.cone(0.4, 0.5, 3), 0xffcf3f, [-1.25, 1.55, 0], [0, 0, -Math.PI / 2], [1, 1, 0.1]],
  [G.sph(0.34, 16, 12), 0xffd23f, [0.55, 1.0, 0], [0, 0, 0], [1, 1.2, 1]], [G.sph(0.25, 16, 12), 0xffd9b3, [0.58, 1.55, 0]], [G.cone(0.3, 0.28, 14), 0xffd23f, [0.58, 1.86, 0]], [G.cyl(0.38, 0.38, 0.05, 16), 0xffd23f, [0.58, 1.73, 0]],
  [G.sph(0.035, 8, 6), 0x1a1a2e, [0.8, 1.6, 0.1]], [G.sph(0.035, 8, 6), 0x1a1a2e, [0.8, 1.6, -0.1]], [G.sph(0.09, 8, 6), 0xffd9b3, [0.92, 1.18, 0.05]],
  [G.cyl(0.03, 0.045, 2.5, 8), 0x7a4a2a, [1.62, 2.02, 0], [0, 0, -0.76]],
]), boatMat); boat.add(boatMesh); boat.position.set(-2.45, 0, 0);
const rodTip = new THREE.Object3D(); rodTip.position.set(2.48, 2.93, 0); boat.add(rodTip);

const hookG = new THREE.Group(); scene.add(hookG);
hookG.add(new THREE.Mesh(bake([[G.sph(0.2, 16, 12), 0xff3d4a, [0, 0.05, 0]], [G.sph(0.205, 16, 8), 0xffffff, [0, -0.01, 0], [0, 0, 0], [1, 0.55, 1]], [G.cyl(0.02, 0.02, 0.3, 6), 0xd0d6e0, [0, -0.3, 0]], [G.tor(0.12, 0.028, 8, 16, Math.PI * 1.25), 0xd0d6e0, [0.12, -0.46, 0], [0, 0, Math.PI * 0.9]]]), vmat({ roughness: 0.3, metalness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.12, fog: false })));
const lamp = new THREE.PointLight(0xfff0c4, 0, 13, 1.4); lamp.position.set(0, 0.2, 1.4); hookG.add(lamp);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(64), color: 0xfff0b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.scale.setScalar(3.4); hookG.add(glow);
const lineGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false })); line.frustumCulled = false; scene.add(line);

// rock walls (one draw call per side)
const walls = [-1, 1].map((side) => {
  const n = 560, im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), n), r = rng(side + 7), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = -2.2 - (i / n) * 368, d = Math.max(0, -y), zi = zoneAt(d), s = 0.8 + r() * 1.9;
    q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
    M.compose(new THREE.Vector3(side * (1.5 + r() * 3.6 + (r() < 0.2 ? -0.9 : 0)), y, -7.5 + r() * 9), q, new THREE.Vector3(s, s * (0.7 + r() * 0.7), s)); im.setMatrixAt(i, M);
    c.set(ZONES[zi].rock).lerp(c2.set(0xffffff), r() * 0.12); const u = r();
    if (zi < 2 && u < 0.24) c.set([0xff7f9f, 0xffb347, 0x9be37b, 0xff6b6b, 0xc77dff][(r() * 5) | 0]); else if (zi > 2 && u < 0.1) c.set([0x7df9ff, 0xb388ff, 0x5effc0][(r() * 3) | 0]);
    im.setColorAt(i, c);
  }
  im.frustumCulled = false; scene.add(im); return im;
});
mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshStandardMaterial({ color: 0x4a4370, roughness: 1 }), [0, -363, -6], scene).rotation.x = -Math.PI / 2;
const chest = model([[G.rbox(1.4, 0.8, 0.9, 0.1), 0x8a5a2a, [0, 0.4, 0]], [G.cyl(0.45, 0.45, 1.4, 16, 1), 0xa06a30, [0, 0.8, 0], [0, 0, Math.PI / 2]], [G.box(0.16, 1.25, 0.95), 0xffd23f, [-0.45, 0.6, 0]], [G.box(0.16, 1.25, 0.95), 0xffd23f, [0.45, 0.6, 0]], [G.rbox(0.24, 0.3, 0.1, 0.04), 0xffd23f, [0, 0.72, 0.46]]], { emissive: 0xffc040, emissiveIntensity: 0.5 });
chest.position.set(0, -363, -1.5); chest.scale.setScalar(1.3); scene.add(chest);
// light rays + drifting specks
const rays = []; { const t = gradTex([[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]); for (let i = 0; i < 7; i++) { const m = mesh(new THREE.PlaneGeometry(rand(1, 2.4), 30), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), [-9 + i * 3 + rand(-1, 1), -14.6, rand(-5, 2)], scene); m.rotation.z = 0.22; rays.push(m); } }
const NB = 150, bub = new Float32Array(NB * 3), bseed = []; for (let i = 0; i < NB; i++) bseed.push([rand(-13, 13), rand(0, 28), rand(-8, 5), rand(0.4, 1.6)]);
const bubGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(bub, 3));
const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ map: dotTex(32), size: 0.24, transparent: true, opacity: 0.5, depthWrite: false, color: 0xdff6ff })); bubbles.frustumCulled = false; scene.add(bubbles);
const fx = new Burst(scene, 220, G.sph(0.5, 6, 5));
// jellyfish
const jellyGeo = bake([[new THREE.SphereGeometry(0.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xff8fd0, [0, 0, 0], [0, 0, 0], [1, 0.85, 1]], [G.cyl(0.5, 0.42, 0.08, 18), 0xffc2e8, [0, -0.02, 0]], ...[0, 1, 2, 3, 4].map((i) => [G.cyl(0.035, 0.01, 0.8, 5), 0xffc2e8, [Math.cos(i * 1.256) * 0.26, -0.42, Math.sin(i * 1.256) * 0.26]])]);
const jellyMat = vmat({ emissive: 0xff4fb0, emissiveIntensity: 0.75, transparent: true, opacity: 0.88, roughness: 0.3 });

// ---------- state ----------
let state = 'home', W = 4, B = 5.2, tx = 0, camY = 2.2, tilt = 1, shake = 0, time = 0, depthMax = 18, cap = 3, hearts = 2, inv = 0, castSeed = 1, hitless = true, lastZone = 0, trail = 0, full = false;
const hook = new THREE.Vector3(0, 1.3, 0), taken = new Set(), live = new Map(), caught = [], loose = [], tmp = new THREE.Vector3(), wc = new THREE.Color();
S.onResize = () => { const half = Math.tan((50 * Math.PI) / 360) * 22 * camera.aspect; W = clamp(half - 0.75, 2.4, 6.5); B = W + 1.3; walls[0].position.x = -W - 0.4; walls[1].position.x = W + 0.4; };
S.onResize();

function spec(i) {
  const r = rng(castSeed * 9973 + i * 31 + 5), d = 5 + i * GAP, zi = zoneAt(d), u = r(), jp = d < 9 ? 0 : 0.08 + 0.17 * (d / 360);
  const o = { d, ph: r() * 9, sp: 0.9 + r() * 1.7, kind: u < jp ? 'jelly' : u < jp + 0.74 ? 'fish' : null };
  if (o.kind === 'fish') { const l = save.up[3], w = [55 - 4 * l, 27 + 1.5 * l, 13 + 1.5 * l, 5 + l]; let x = r() * 100, p = 0; while (p < 3 && x > w[p]) x -= w[p++]; o.s = SPECIES[zi * 20 + ((r() * 5) | 0) * 4 + p]; }
  return o;
}
function syncRows() {
  if (state !== 'down' && state !== 'up') return;
  const a = Math.max(0, Math.floor((-camY - 13 - 5) / GAP)), b = Math.min(Math.floor((depthMax - 3.5) / GAP), Math.ceil((-camY + 13 - 5) / GAP));
  for (const [i, e] of live) if (i < a || i > b) { scene.remove(e.obj); live.delete(i); }
  for (let i = a; i <= b; i++) {
    if (live.has(i) || taken.has(i)) continue; const s = spec(i); if (!s.kind) { taken.add(i); continue; }
    const obj = s.kind === 'fish' ? makeFish(s.s) : new THREE.Mesh(jellyGeo, jellyMat); scene.add(obj); live.set(i, { ...s, obj, face: 0, i });
  }
}
function clearLive() { for (const e of live.values()) scene.remove(e.obj); live.clear(); for (const f of caught) scene.remove(f.obj); caught.length = 0; }

const ui = { coins: $('#coins'), depth: $('#depth'), hold: $('#hold'), hearts: $('#hearts'), dive: $('#dive'), home: $('#home'), reel: $('#reel'), zone: $('#zone'), flash: $('#flash'), up: $('#btn-up'), book: $('#btn-book') };
ui.book.innerHTML = I.book; soundBtn($('#snd'));
function hud() {
  ui.coins.innerHTML = coin + fmt(save.coins);
  ui.hold.textContent = `${caught.length}/${cap} fish`;
  ui.hearts.innerHTML = Array.from({ length: HEARTS[save.up[2]] }, (_, i) => `<span class="${i < hearts ? '' : 'off'}">${I.heart}</span>`).join('');
  const can = UP.some((u, i) => save.up[i] < u.max && save.coins >= u.cost(save.up[i])); let d = ui.up.querySelector('.dot'); if (can && !d) el('i', 'dot', '', ui.up); else if (!can && d) d.remove();
}
function setState(s) { state = s; ui.home.hidden = s !== 'home'; $('#home-top').hidden = s !== 'home'; ui.dive.hidden = s === 'home'; ui.reel.hidden = s !== 'down'; if (s === 'home') ui.zone.hidden = true; }
function showZone(zi) { ui.zone.textContent = ZONES[zi].name; ui.zone.hidden = false; ui.zone.style.animation = 'none'; void ui.zone.offsetWidth; ui.zone.style.animation = ''; beep(330 - zi * 40, 0.5, 'sine', 0.1, -80); clearTimeout(showZone.t); showZone.t = setTimeout(() => { ui.zone.hidden = true; }, 1800); }

function cast() {
  if (state !== 'home') return;
  clearLive(); taken.clear(); castSeed = ++save.casts; save.save();
  depthMax = LINE[save.up[0]]; cap = CAP[save.up[1]]; hearts = HEARTS[save.up[2]]; hitless = true; full = false; lastZone = 0; inv = 0;
  setState('down'); hud(); sfx.whoosh(); showZone(0);
  hook.set(0, 3, 0); tx = 0;
  tween(0.45, (k) => { hook.y = lerp(3, -0.3, k) + Math.sin(k * Math.PI) * 1.6; }, { e: ease.in }).then(() => { sfx.splash(); fx.emit({ x: hook.x, y: 0.1, z: 0 }, 26, { color: 0xffffff, speed: 4, up: 4, life: 0.7, size: 0.2 }); });
}
function reelUp() { if (state !== 'down' || hook.y > -1) return; setState('up'); sfx.tap(); beep(500, 0.25, 'triangle', 0.1, 400); }
function hit() {
  if (inv > 0) return; hearts--; inv = 1.3; hitless = false; shake = 0.5; hud(); sfx.bad(); beep(90, 0.3, 'square', 0.12, -40);
  ui.flash.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => ui.flash.classList.remove('on')));
  fx.emit(hook, 18, { colors: [0xff8fd0, 0xffffff, 0xff4fb0], speed: 4, life: 0.6, size: 0.16, g: 0, drag: 3 });
  if (hearts <= 0) snap();
}
function snap() {
  setState('snap'); el('div', 'banner', 'SNAP!', document.body).addEventListener('animationend', (e) => e.target.remove()); sfx.lose(); line.visible = false;
  for (const f of caught) { loose.push({ obj: f.obj, vx: rand(-5, 5), vy: rand(-1, 3), t: 1.6 }); } caught.length = 0;
  const y0 = hook.y;
  wait(0.7).then(() => tween(1.1 + Math.min(1.4, -y0 / 120), (k) => { hook.y = lerp(y0, 1.3, k); }, { e: ease.io })).then(() => { line.visible = true; clearLive(); setState('home'); hud(); toast('The line snapped and the fish got away. Try again!'); });
}
async function surface() {
  setState('surf'); sfx.splash(); fx.emit({ x: hook.x, y: 0.1, z: 0 }, 30, { color: 0xffffff, speed: 5, up: 5, life: 0.8, size: 0.2 });
  for (const e of live.values()) scene.remove(e.obj); live.clear();
  const hx = hook.x; tween(0.5, (k) => { hook.y = lerp(-0.2, 1.7, k); hook.x = lerp(hx, 0, k); }, { e: ease.back });
  const got = caught.splice(0), news = [], mult = (1 + save.up[3] * 0.2) * (hitless && got.length ? 1.25 : 1); let total = 0;
  const depthNow = Math.round(depthMax);
  await Promise.all(got.map((f, i) => {
    const o = f.obj, sx = o.scale.x; let p0;
    return tween(0.6, (k, raw) => {
      if (!p0) { p0 = o.position.clone(); const v = Math.round(f.sp.value * mult); total += v; const sc = toScreen(tmp.set(p0.x, Math.max(p0.y, 1) + 1, 0), camera); floatText(sc.x + rand(-30, 30), sc.y - i * 4, '+' + fmt(v), ['#fff', '#8effa5', '#8ed0ff', '#e0b3ff'][f.sp.rar], 20 + f.sp.rar * 4); sfx.coin(i); if (!save.caught[f.sp.id]) news.push(f.sp); save.caught[f.sp.id] = (save.caught[f.sp.id] || 0) + 1; }
      o.position.set(lerp(p0.x, boat.position.x - 0.1, k), lerp(p0.y, 1.0, k) + Math.sin(raw * Math.PI) * (3 + (i % 3) * 0.6), 0); o.rotation.z = raw * 9; o.scale.setScalar(sx * (1 - raw * 0.55));
    }, { e: ease.lin, delay: 0.35 + i * 0.13 }).then(() => { scene.remove(o); fx.emit(o.position, 5, { color: 0xffe066, speed: 2, life: 0.4, size: 0.12 }); });
  }));
  save.coins += total; save.best = Math.max(save.best, depthNow);
  let bonus = 0; if (depthNow >= 360 && !save.bottom) { save.bottom = 1; bonus = 5000; save.coins += bonus; }
  save.save(); hud(); if (total) sfx.win();
  await wait(0.25);
  const m = modal(`<h2>${got.length ? (news.length ? 'New fish!' : 'Nice catch!') : 'Empty hook!'}</h2>
    ${got.length ? `<p>${got.length} fish${hitless ? ' · no bumps bonus x1.25' : ''}</p><div class="big-num">${coin} +${fmt(total)}</div>` : '<p>Touch fish with the hook while it comes back up.</p>'}
    ${bonus ? `<p><b>You touched the bottom of the sea! Treasure: +${fmt(bonus)}</b></p>` : ''}
    ${news.length ? `<div class="newrow">${news.map((s) => `<div class="newf"><img alt="" src="${iconOf(s)}"><b>${s.name}</b><em class="r${s.rar}">${RAR[s.rar]}</em></div>`).join('')}</div>` : ''}
    <div class="row"><button class="btn big green" id="again">Cast again</button></div><div class="row"><button class="btn blue" id="m-up">Upgrades</button><button class="btn alt" id="m-book">Fish book</button></div>`);
  const back = () => { m.close(); setState('home'); hud(); };
  $('#again', m).onclick = () => { back(); cast(); }; $('#m-up', m).onclick = () => { back(); openUp(); }; $('#m-book', m).onclick = () => { back(); openBook(); };
}

function openUp() {
  sfx.tap(); const m = modal('');
  const draw = () => {
    m.firstChild.innerHTML = `<h2>Upgrades</h2><p>${coin} ${fmt(save.coins)}</p>` + UP.map((u, i) => { const l = save.up[i], mx = l >= u.max, c = mx ? 0 : u.cost(l); return `<div class="up"><div class="sp"><b>${u.n}</b><span>${mx ? u.d(l) + ' (max)' : u.d(l) + ' → ' + u.d(l + 1)}</span><div class="pips">${Array.from({ length: u.max }, (_, k) => `<i class="${k < l ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn green" data-i="${i}" ${mx || save.coins < c ? 'disabled' : ''}>${mx ? 'Max' : coin + fmt(c)}</button></div>`; }).join('') + '<div class="row"><button class="btn alt" id="close">Done</button></div>';
    m.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { const i = +b.dataset.i, c = UP[i].cost(save.up[i]); if (save.coins < c) return; save.coins -= c; save.up[i]++; save.save(); sfx.win(); hud(); draw(); }; });
    $('#close', m).onclick = () => { sfx.tap(); m.close(); };
  };
  draw();
}
function openBook() {
  sfx.tap(); const n = Object.keys(save.caught).length;
  const m = modal(`<h2>Fish book</h2><p>${n} of 100 found · deepest dive ${save.best} m</p><div class="detail" id="det"><span>Tap a fish to see it.</span></div>` + ZONES.map((z, zi) => `<div class="zh"><span>${z.name}</span><span>${SPECIES.filter((s) => s.zone === zi && save.caught[s.id]).length}/20</span></div><div class="grid">${SPECIES.filter((s) => s.zone === zi).map((s) => save.caught[s.id] ? `<button class="cell has e${s.rar}" data-id="${s.id}"><img alt="${s.name}" src="${iconOf(s)}"></button>` : `<button class="cell" data-id="${s.id}">?</button>`).join('')}</div>`).join('') + '<div class="row"><button class="btn alt" id="close">Done</button></div>');
  m.querySelectorAll('.cell').forEach((b) => { b.onclick = () => { const s = SPECIES[+b.dataset.id], c = save.caught[s.id]; m.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sfx.tap(); $('#det', m).innerHTML = c ? `<img alt="" src="${iconOf(s)}"><div><b>${s.name}</b><span class="r${s.rar}">${RAR[s.rar]}</span><span> · worth ${fmt(s.value)} · caught ${c}</span></div>` : `<div><b>Not found yet</b><span>A ${RAR[s.rar].toLowerCase()} fish from ${ZONES[s.zone].name} (${zi0(s.zone)} m and deeper).</span></div>`; }; });
  $('#close', m).onclick = () => { sfx.tap(); m.close(); };
}
const zi0 = (z) => (z ? ZONES[z - 1].to : 0);

// ---------- input ----------
const setTx = (e) => { const half = Math.tan((50 * Math.PI) / 360) * 22 * camera.aspect; tx = clamp(((e.clientX / innerWidth) * 2 - 1) * half, -W, W); };
S.canvas.addEventListener('pointerdown', setTx); S.canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons || e.pressure > 0) setTx(e); });
const keys = {}; addEventListener('keydown', (e) => { keys[e.key] = 1; if (e.key === ' ' || e.key === 'Enter') { if (state === 'home' && !$('.modal')) cast(); else reelUp(); } }); addEventListener('keyup', (e) => { keys[e.key] = 0; });
$('#btn-cast').onclick = cast; $('#btn-reel').onclick = reelUp; ui.up.onclick = openUp; ui.book.onclick = openBook;

// ---------- frame ----------
function frame(dt, t) {
  time += dt; const depth = Math.max(0, -hook.y);
  if (keys.ArrowLeft || keys.a) tx = Math.max(-W, tx - 9 * dt); if (keys.ArrowRight || keys.d) tx = Math.min(W, tx + 9 * dt);
  if (state === 'down' || state === 'up') {
    hook.x = damp(hook.x, tx, 9, dt); inv -= dt;
    if (state === 'down') { if (hook.y <= -0.25) hook.y -= (6.5 + depthMax * 0.022) * dt; if (-hook.y >= depthMax) { hook.y = -depthMax; setState('up'); beep(500, 0.25, 'triangle', 0.1, 400); toast('End of the line! Now grab fish.', 1500); } }
    else { hook.y += (5.5 + depthMax * 0.026) * (full ? 2.2 : 1) * dt; if (hook.y >= -0.2) { hook.y = -0.2; surface(); } }
    const zi = zoneAt(depth); if (zi > lastZone && state === 'down') { lastZone = zi; showZone(zi); }
    ui.depth.textContent = Math.round(depth) + ' m';
    trail -= dt; if (trail < 0) { trail = 0.07; fx.emit({ x: hook.x, y: hook.y + 0.2, z: 0 }, 1, { color: 0xdff6ff, speed: 0.5, up: 0, life: 0.9, size: 0.09, g: -3 }); }
  } else if (state === 'home') { rodTip.getWorldPosition(tmp); hook.set(damp(hook.x, tmp.x, 6, dt), tmp.y - 1.5 + Math.sin(t * 1.4) * 0.06, 0); }
  syncRows();
  for (const e of live.values()) {
    const o = e.obj;
    if (e.kind === 'fish') {
      const p = (e.ph + (time * e.sp) / (2 * B)) % 2, dir = p < 1 ? 1 : -1, x = p < 1 ? -B + 2 * B * p : B - 2 * B * (p - 1);
      o.position.set(x, -e.d + Math.sin(time * 1.4 + e.ph) * 0.28, 0); e.face = damp(e.face, dir > 0 ? 0 : Math.PI, 9, dt); o.rotation.y = e.face; o.rotation.z = Math.sin(time * 3 + e.ph) * 0.07;
      o.userData.tail.rotation.y = Math.sin(time * (7 + e.sp * 2) + e.ph) * 0.55;
      if (state === 'up' && !full && Math.hypot(x - hook.x, o.position.y - hook.y + 0.25) < o.userData.r + 0.42) {
        live.delete(e.i); taken.add(e.i); caught.push({ obj: o, sp: e.s, i: caught.length }); sfx.pop(); beep(600 + caught.length * 60, 0.09, 'triangle', 0.1);
        fx.emit(o.position, 8, { color: 0xffffff, speed: 2.5, life: 0.5, size: 0.11, g: -2 }); const sc = toScreen(o.position, camera); floatText(sc.x, sc.y, e.s.name, ['#fff', '#8effa5', '#8ed0ff', '#e0b3ff'][e.s.rar], 16);
        if (caught.length >= cap) { full = true; toast('Hook is full! Reeling in fast.', 1400); } hud();
      }
    } else {
      const x = Math.sin(time * 0.45 * e.sp + e.ph) * (W - 0.5), y = -e.d + Math.sin(time * 0.8 + e.ph) * 0.9, pu = Math.sin(time * 3 + e.ph);
      o.position.set(x, y, 0); o.scale.set(1.25 + pu * 0.12, 1.25 - pu * 0.14, 1.25 + pu * 0.12); o.rotation.z = Math.cos(time * 0.45 * e.sp + e.ph) * 0.25;
      if ((state === 'down' || state === 'up') && Math.hypot(x - hook.x, y - 0.1 - hook.y) < 0.78) hit();
    }
  }
  caught.forEach((f, i) => { const o = f.obj, ty = hook.y - 0.75 - i * 0.3 - o.userData.r * 0.4, txx = hook.x + (i % 2 ? 0.28 : -0.28) * Math.min(1, i); o.position.x = damp(o.position.x, txx, 14, dt); o.position.y = damp(o.position.y, ty, 14, dt); o.position.z = 0.1 + (i % 3) * 0.12; o.rotation.y = 0; o.rotation.z = Math.PI / 2 + Math.sin(time * 9 + i * 1.7) * 0.3; o.userData.tail.rotation.y = Math.sin(time * 16 + i) * 0.7; });
  for (let i = loose.length - 1; i >= 0; i--) { const f = loose[i]; f.t -= dt; f.obj.position.x += f.vx * dt; f.obj.position.y += f.vy * dt; f.obj.rotation.set(0, f.vx > 0 ? 0 : Math.PI, 0); f.obj.userData.tail.rotation.y = Math.sin(time * 20) * 0.7; if (f.t <= 0) { scene.remove(f.obj); loose.splice(i, 1); } }
  // camera
  const tgt = state === 'down' ? hook.y - 4.2 : state === 'up' ? hook.y + 3.6 : state === 'snap' ? hook.y + 2 : 2.2;
  camY = damp(camY, Math.min(2.2, tgt), state === 'home' || state === 'surf' ? 3 : 5, dt); tilt = damp(tilt, camY > 0 ? 1 : 0, 3, dt); shake = Math.max(0, shake - dt * 1.6);
  camera.position.set(Math.sin(t * 47) * shake * 0.5, camY + Math.cos(t * 53) * shake * 0.5, 22); camera.lookAt(0, camY - tilt * 1.1, 0);
  // water colour, light, fog
  const cd = Math.max(0, -camY + 2); waterAt(cd, wc); scene.background.copy(wc); scene.fog.color.copy(wc);
  const dark = clamp(cd / 190, 0, 1); hemi.intensity = lerp(1.5, 0.22, dark); sun.intensity = lerp(2.0, 0.05, dark); lamp.intensity = dark * 55; glow.material.opacity = dark * 0.5;
  rays.forEach((m, i) => { m.material.opacity = 0.11 * clamp(1 - cd / 60, 0, 1) * (0.6 + 0.4 * Math.sin(t * 0.7 + i)); m.position.x += Math.sin(t * 0.3 + i) * dt * 0.1; });
  for (let i = 0; i < NB; i++) { const s = bseed[i], y = camY - 14 + ((s[1] + time * s[3]) % 28); bub[i * 3] = s[0] + Math.sin(time + i) * 0.2; bub[i * 3 + 1] = y > -0.3 ? -999 : y; bub[i * 3 + 2] = s[2]; } bubGeo.attributes.position.needsUpdate = true;
  boat.position.y = Math.sin(t * 1.3) * 0.07 - 0.05; boat.rotation.z = Math.sin(t * 1.05) * 0.035; clouds.forEach((c, i) => { c.position.x += dt * (0.25 + i * 0.03); if (c.position.x > 34) c.position.x = -34; });
  waves(t); chest.rotation.y = Math.sin(t) * 0.15;
  hookG.position.copy(hook); hookG.visible = !(inv > 0 && Math.sin(t * 40) > 0 && state !== 'snap'); hookG.rotation.z = (tx - hook.x) * -0.12;
  rodTip.getWorldPosition(tmp); const lp = lineGeo.attributes.position; lp.setXYZ(0, tmp.x, tmp.y, tmp.z); lp.setXYZ(1, hook.x, hook.y + 0.2, 0); lp.needsUpdate = true;
  fx.update(dt); S.renderer.render(scene, camera);
}
boot(() => { setState('home'); hud(); loop(frame); });
if (typeof window !== 'undefined') window.__g = { save, cast, reelUp, get state() { return state; }, hook, setTx: (x) => { tx = x; }, live, get caught() { return caught; } };
