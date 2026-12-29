// The picture: road, scenery, crowd, weather, camera. Reads the game state, never changes it.
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {bend, bendMat} from './bend.js';
import {Runner, KITS} from './runner.js';
import {LANE, SHOES} from './data.js';
import {ZV, JT, KV, hillAt} from './game.js';

const PI = Math.PI, clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lcg = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const hash = (i, gen, salt) => lcg((i * 7919 + gen * 104729 + salt * 31337 + 17) >>> 0);

export const THEMES = {
  park: {top: 0x3d93f0, hor: 0xc4e4fb, sun: 0xfff0d2, sunI: 2.7, dir: [-0.6, 0.72, -0.34], hemi: [0xc9e2ff, 0x7c9a55, 1.05], ground: 0x62a046, walk: 0xbcae93, road: 'asphalt', trees: 1, kind: 'round', leaf: [0x3f8f3a, 0x4fa044, 0x2f7a34, 0x6aa84a], bld: 0, crowd: 0.22, lamps: 0.5, back: 'hills', backCol: 0x7fae76, lit: 0, cloud: 0xffffff},
  track: {top: 0x4a9cf2, hor: 0xcfe7fa, sun: 0xfff3dc, sunI: 2.6, dir: [0.42, 0.78, -0.46], hemi: [0xcfe5ff, 0x80a060, 1.05], ground: 0x4f9b40, walk: 0x4f9b40, road: 'tartan', trees: 0.5, kind: 'pine', leaf: [0x2f7a44, 0x3a8a50, 0x276a3c], bld: 0.25, crowd: 0.1, lamps: 1, back: 'hills', backCol: 0x86b07c, lit: 0, cloud: 0xffffff},
  city: {top: 0x3a84dd, hor: 0xd6e6f3, sun: 0xfff4e0, sunI: 2.6, dir: [0.27, 0.78, -0.56], hemi: [0xd4e4f7, 0x8a8f96, 1.1], ground: 0x8b9199, walk: 0xc6cbd2, road: 'asphalt', trees: 0.55, kind: 'round', street: 1, leaf: [0x3f8f3a, 0x4a9a42, 0x5fa84a], bld: 1, crowd: 0.45, lamps: 1, back: 'skyline', backCol: 0x93a7bd, lit: 0, cloud: 0xffffff},
  river: {top: 0x38508f, hor: 0xffb98a, sun: 0xffa666, sunI: 2.9, dir: [-0.78, 0.3, -0.5], hemi: [0xffd2b0, 0x7a7060, 1.05], ground: 0x7d9a4c, walk: 0xb9a78c, road: 'asphalt', trees: 0.9, kind: 'round', leaf: [0xd98a2b, 0xc8532a, 0xe0b23a, 0x8a9a3a], bld: 0.4, crowd: 0.35, lamps: 1, back: 'skyline', backCol: 0x8d6f86, lit: 0.35, cloud: 0xffc9a0, water: 0x4a6d9a},
  coast: {top: 0x1b8ae6, hor: 0xcdf0ff, sun: 0xfffbea, sunI: 3, dir: [-0.5, 0.82, -0.28], hemi: [0xd7f2ff, 0xd9c79a, 1.15], ground: 0xe3cf9c, walk: 0xe9e2d2, road: 'asphalt', trees: 0.8, kind: 'palm', leaf: [0x2f8f4a, 0x3b9a52, 0x4aa85a], bld: 0.4, coastWhite: 1, crowd: 0.4, lamps: 0.5, back: 'hills', backCol: 0x8fb7c9, lit: 0, cloud: 0xffffff, water: 0x1f9fc4},
  capital: {top: 0x5a78c8, hor: 0xffdcae, sun: 0xffc98a, sunI: 2.9, dir: [0.2, 0.44, -0.87], hemi: [0xffe2c4, 0x8a8478, 0.95], ground: 0x8e9096, walk: 0xcfc7ba, road: 'asphalt', trees: 0.7, kind: 'round', street: 1, leaf: [0x4a9a42, 0x6aa84a, 0xc9a23a], bld: 1, crowd: 0.8, lamps: 1, back: 'skyline', backCol: 0xa58f9c, lit: 0.3, cloud: 0xffd7b0},
  night: {top: 0x060a1c, hor: 0x1f2d5e, sun: 0xd6e2ff, sunI: 2.3, dir: [-0.42, 0.8, -0.42], hemi: [0x7f97da, 0x2c3446, 1.7], ground: 0x3a404c, walk: 0x666d7a, road: 'asphalt', trees: 0.5, kind: 'round', street: 1, leaf: [0x1f4a2f, 0x25553a], bld: 1, crowd: 1, lamps: 1, back: 'skyline', backCol: 0x0e1530, lit: 1.25, cloud: 0x2a3560, night: 1},
};

const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
const FONT = '"Barlow Condensed","Arial Narrow",sans-serif';

function roadCanvas(style) {
  return cvs(512, 512, (x, w, h) => {
    const r = lcg(7), tt = style === 'tartan';
    x.fillStyle = tt ? '#b8482f' : '#393d44'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 11000; i++) { const g = r() > 0.5; x.fillStyle = tt ? `rgba(${g ? '255,190,160' : '70,15,5'},${0.04 + r() * 0.08})` : `rgba(${g ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.07})`; x.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 2.4); }
    if (tt) { x.fillStyle = 'rgba(245,243,236,.92)'; for (let i = 0; i <= 6; i++) x.fillRect(clamp(Math.round(i * w / 6) - 3, 0, w - 6), 0, 6, h); }
    else {
      // three lanes: worn strips down the middle of each, dashed lines between them
      const lw = LANE * 64; x.fillStyle = 'rgba(20,22,26,.15)'; for (const c of [-1, 0, 1]) x.fillRect(w / 2 + c * lw - 34, 0, 68, h);
      x.fillStyle = 'rgba(238,238,232,.92)'; x.fillRect(12, 0, 8, h); x.fillRect(w - 20, 0, 8, h);
      for (const c of [-0.5, 0.5]) { x.fillRect(w / 2 + c * lw - 4, 0, 8, h * 0.25); x.fillRect(w / 2 + c * lw - 4, h * 0.5, 8, h * 0.25); }
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(57,61,68,${0.25 + r() * 0.4})`; x.fillRect(w / 2 + (r() < 0.5 ? -0.5 : 0.5) * lw - 5 + r() * 6, r() * h, 3 + r() * 5, 5 + r() * 14); }
    }
  });
}
const noiseCanvas = (seed, kind) => cvs(256, 256, (x, w, h) => {
  const r = lcg(seed); x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const g = r() > 0.5 ? 255 : 0; x.fillStyle = `rgba(${g},${g},${g},${0.03 + r() * 0.06})`; const s = kind === 'grass' ? 1 + r() * 2 : 2 + r() * 7; x.fillRect(r() * w, r() * h, s, kind === 'grass' ? 3 + r() * 6 : s); }
  if (kind === 'pave') { x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); } }
});
function facade(emis) {
  return cvs(256, 256, (x, w, h) => {
    const r = lcg(emis ? 99 : 41);
    x.fillStyle = emis ? '#000' : '#d9dade'; x.fillRect(0, 0, w, h);
    for (let fl = 0; fl < 4; fl++) for (let c = 0; c < 6; c++) {
      const px = 10 + c * 41, py = 12 + fl * 64, lit = r() < 0.42;
      if (emis) { if (lit) { x.fillStyle = r() < 0.75 ? '#ffd28a' : '#cfe4ff'; x.globalAlpha = 0.55 + r() * 0.45; x.fillRect(px, py, 30, 40); x.globalAlpha = 1; } }
      else { const gr = x.createLinearGradient(0, py, 0, py + 40); gr.addColorStop(0, '#5c7896'); gr.addColorStop(1, '#2b3d55'); x.fillStyle = gr; x.fillRect(px, py, 30, 40); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(px, py, 30, 5); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(px - 3, py + 42, 36, 4); }
    }
  });
}
function backCanvas(kind) {
  return cvs(2048, 256, (x, w, h) => {
    const r = lcg(kind === 'hills' ? 5 : 23); x.clearRect(0, 0, w, h);
    const fade = () => { const g = x.createLinearGradient(0, h * 0.55, 0, h); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); return g; };
    if (kind === 'hills') {
      for (let L = 0; L < 2; L++) { x.fillStyle = L ? fade() : 'rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(0, h);
        for (let i = 0; i <= w; i += 8) { const a = i / w * PI * 2; x.lineTo(i, h * (L ? 0.5 : 0.34) - (Math.sin(a * 3 + L * 2) * 26 + Math.sin(a * 7 + L) * 14 + Math.sin(a * 13 + 1 + L * 3) * 7) * (L ? 0.9 : 1.3)); }
        x.lineTo(w, h); x.fill(); }
    } else {
      x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 70; i++) { const bw = 14 + r() * 26, bh = 30 + r() * 110 * (r() < 0.2 ? 1.5 : 0.8); x.fillRect(r() * w, h * 0.62 - bh, bw, bh + 20); }
      x.fillStyle = fade(); for (let i = 0; i < 90; i++) { const bw = 16 + r() * 30, bh = 16 + r() * 70; x.fillRect(r() * w, h * 0.62 - bh, bw, bh + 4); } x.fillRect(0, h * 0.6, w, h * 0.4);
    }
  });
}
const glow = () => cvs(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const ringC = () => cvs(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 20, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(255,255,255,.0)'); g.addColorStop(0.8, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const cloudC = () => cvs(256, 128, (x) => { const r = lcg(3); for (let i = 0; i < 16; i++) { const cx = 40 + r() * 176, cy = 58 + r() * 26, rad = 22 + r() * 30, g = x.createRadialGradient(cx, cy, 2, cx, cy, rad); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); } });
function label(text, w, h, bg, fg, size, sub) {
  return cvs(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 800 ${size}px ${FONT}`; x.fillText(text, w / 2, sub ? h * 0.42 : h / 2 + size * 0.04); if (sub) { x.font = `700 ${size * 0.32}px ${FONT}`; x.fillText(sub, w / 2, h * 0.82); } });
}
const D = new THREE.Object3D(), C = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const put = (mesh, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0) => { D.position.set(x, y, z); D.rotation.set(0, ry, 0); D.scale.set(sx, sy, sz); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix); };
const paint = (geo, v) => { const n = geo.attributes.position.count, a = new Float32Array(n * 3).fill(v); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };

export function createWorld(canvas) {
  const mobile = matchMedia('(pointer:coarse)').matches;
  const ren = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02;
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.3, 1400);
  scene.fog = new THREE.Fog(0xffffff, 60, 300);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1), sun = new THREE.DirectionalLight(0xffffff, 2.5), sunDir = new THREE.Vector3(0, 1, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  const sc = sun.shadow.camera, SB = mobile ? 20 : 26; sc.left = -SB; sc.right = SB; sc.top = SB; sc.bottom = -SB; sc.near = 1; sc.far = 190; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035;
  scene.add(hemi, sun, sun.target);
  const std = o => bendMat(new THREE.MeshStandardMaterial(o)), basic = o => bendMat(new THREE.MeshBasicMaterial(o));
  const add = (m, cast, recv) => { m.castShadow = !!cast; m.receiveShadow = !!recv; m.frustumCulled = false; scene.add(m); return m; };
  const inst = (geo, mat, n, cast, recv) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { m.setMatrixAt(i, ZERO); m.setColorAt(i, C.setHex(0xffffff)); } return add(m, cast, recv); };

  // ---- sky
  const skyU = {top: {value: new THREE.Color()}, hor: {value: new THREE.Color()}, sunCol: {value: new THREE.Color()}, sunDir: {value: sunDir}};
  const skyMat = new THREE.ShaderMaterial({uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunCol; uniform vec3 sunDir; varying vec3 vD; void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.5)); float s = max(dot(d, sunDir), 0.0); c += sunCol * (smoothstep(0.9993, 0.9996, s) * 4.0 + pow(s, 90.0) * 0.5 + pow(s, 8.0) * 0.14) * step(-0.02, d.y); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const backTex = {hills: tex(backCanvas('hills'), 2, 1), skyline: tex(backCanvas('skyline'), 2, 1)};
  const backMat = new THREE.MeshBasicMaterial({map: backTex.hills, transparent: true, fog: false, depthWrite: false, side: THREE.BackSide});
  const back = new THREE.Mesh(new THREE.CylinderGeometry(560, 560, 150, 40, 1, true), backMat); back.frustumCulled = false; back.renderOrder = -9; scene.add(back);
  const cloudMat = new THREE.MeshBasicMaterial({map: tex(cloudC()), transparent: true, fog: false, depthWrite: false, opacity: 0.9});
  const clouds = new THREE.Group(); scene.add(clouds);
  { const r = lcg(12); for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cloudMat), a = r() * PI * 2, rad = 380 + r() * 160; m.position.set(Math.sin(a) * rad, 90 + r() * 150, Math.cos(a) * rad); m.scale.set(180 + r() * 170, 60 + r() * 50, 1); m.lookAt(0, 20, 0); m.frustumCulled = false; m.renderOrder = -8; clouds.add(m); } }
  const stars = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false, depthWrite: false, transparent: true, opacity: 0.85}));
  { const r = lcg(77), p = []; for (let i = 0; i < 420; i++) { const a = r() * PI * 2, e = 0.12 + r() * 1.3; p.push(Math.sin(a) * Math.cos(e) * 800, Math.sin(e) * 800, Math.cos(a) * Math.cos(e) * 800); } stars.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); stars.frustumCulled = false; stars.renderOrder = -9; scene.add(stars); }
  const pmrem = new THREE.PMREMGenerator(ren), envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, skyMat)); let envRT = null;

  // ---- ground and road (they follow the runner in whole tiles)
  const roadTex = {asphalt: tex(roadCanvas('asphalt'), 1, 60), tartan: tex(roadCanvas('tartan'), 1, 60)};
  const roadMat = std({map: roadTex.asphalt, roughness: 0.92});
  const road = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 480, 1, 96).rotateX(-PI / 2), roadMat), 0, 1);
  const grassTex = tex(noiseCanvas(3, 'grass'), 110, 60), paveTex = tex(noiseCanvas(9, 'pave'), 2, 240);
  const groundMat = std({map: grassTex, roughness: 1}), ground = add(new THREE.Mesh(new THREE.PlaneGeometry(900, 480, 8, 60).rotateX(-PI / 2), groundMat), 0, 1); ground.position.y = -0.06;
  const walkMat = std({map: paveTex, roughness: 0.95}), walkG = new THREE.BoxGeometry(2.7, 0.14, 480, 1, 1, 60);
  const walks = [add(new THREE.Mesh(walkG, walkMat), 0, 1), add(new THREE.Mesh(walkG, walkMat), 0, 1)]; walks[0].position.set(-5.36, 0.03, 0); walks[1].position.set(5.36, 0.03, 0);
  const waterMat = std({color: 0x2a6f9f, roughness: 0.08, metalness: 0.35}), water = add(new THREE.Mesh(new THREE.PlaneGeometry(600, 480, 4, 60).rotateX(-PI / 2), waterMat), 0, 0); water.position.set(-309, -0.03, 0);
  const wall = add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 480, 1, 1, 60), std({color: 0xd8d2c4, roughness: 0.9})), 1, 1); wall.position.set(-8.6, 0.25, 0);
  const follow = [road, ground, walks[0], walks[1], water, wall];

  // ---- scenery that is reused as the runner moves forward
  const belts = [];
  const belt = (n, span, place, after, zf) => { const b = {n, span, zf, items: Array.from({length: n}, (_, i) => ({i, z: 0, gen: 0})), place, after}; belts.push(b); return b; };
  let T = THEMES.park, keys = [], ref = 0;
  const nearKey = z => { for (const k of keys) if (Math.abs(z - k) < 46) return true; return false; };

  const trunkMat = std({color: 0x6b4a32, roughness: 1}), leafMat = std({roughness: 0.95, vertexColors: false});
  const blob = (r, x, y, z, s) => { const g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes.position, q = lcg(s); for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 3.1 + s) + Math.cos(p.getZ(i) * 2.7 + s * 2) + Math.sin(p.getY(i) * 3.7)) * 0.05; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.88, p.getZ(i) * k); } q(); g.translate(x, y, z); return g; };
  const sm = g => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 0.01); m.computeVertexNormals(); return m; };
  const leafGeo = {
    round: sm(mergeGeometries([blob(1.7, 0, 1.4, 0, 1), blob(1.25, 1.05, 0.9, 0.3, 2), blob(1.2, -0.95, 1.05, -0.4, 3), blob(1.05, 0.1, 2.5, 0.2, 4)])),
    pine: sm(mergeGeometries([new THREE.ConeGeometry(1.5, 2.5, 8).translate(0, 1.1, 0), new THREE.ConeGeometry(1.15, 2.1, 8).translate(0, 2.4, 0), new THREE.ConeGeometry(0.8, 1.8, 8).translate(0, 3.6, 0)].map(g => g.toNonIndexed()))),
    palm: sm(mergeGeometries(Array.from({length: 8}, (_, k) => new THREE.SphereGeometry(1, 6, 4).scale(0.36, 0.07, 1.55).translate(0, 0, 1.5).rotateX(0.42 + (k % 2) * 0.2).rotateY(k / 8 * PI * 2).toNonIndexed()).concat([new THREE.SphereGeometry(0.34, 6, 5).toNonIndexed()]))),
  };
  const trunks = inst(new THREE.CylinderGeometry(0.14, 0.23, 1, 6).translate(0, 0.5, 0), trunkMat, 76, 1, 0), leaves = inst(leafGeo.round, leafMat, 76, 1, 0);
  belt(76, 380, it => {
    const r = hash(it.i, it.gen, 1), side = it.i & 1 ? 1 : -1; let show = r() < T.trees, x = side * (7.8 + Math.pow(r(), 1.6) * 42);
    if (T.street) x = side * (6 + r() * 0.3); else if (T.bld > 0.3 && Math.abs(x) > 12) x = side * (7.8 + r() * 4);
    if (T.water && side < 0) { x = -(7.1 + r() * 0.8); show = show && r() < 0.45; }
    if (T.street && nearKey(it.z)) show = false;
    const palm = T.kind === 'palm', s = show ? 0.85 + r() * 0.65 : 0, th = palm ? 5.2 + r() * 2.4 : T.kind === 'pine' ? 1.1 : 2.3 + r(), z = it.z + (r() - 0.5) * 3, l = T.leaf;
    put(trunks, it.i, x, 0, z, s * (palm ? 0.75 : 1), s * th, s * (palm ? 0.75 : 1)); put(leaves, it.i, x, s * th * (T.kind === 'round' ? 0.85 : 1), z, s * (T.street ? 0.8 : 1), s * (T.street ? 0.8 : 1), s * (T.street ? 0.8 : 1), r() * 6.28);
    leaves.setColorAt(it.i, C.setHex(l[r() * l.length | 0]).multiplyScalar(0.85 + r() * 0.3));
  }, () => { trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = leaves.instanceColor.needsUpdate = true; });

  const facTex = tex(facade(false)), facEm = tex(facade(true)), roofMat = std({color: 0x6f747c, roughness: 0.9});
  const bldMats = [4, 8, 14].map(f => { const m = std({map: facTex, emissiveMap: facEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.75}); return [m, m, roofMat, roofMat, m, m]; });
  const blds = [[13, 4], [26, 8], [45, 14]].map(([h, f], k) => { const g = new THREE.BoxGeometry(1, h, 1).translate(0, h / 2, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * f / 4); return inst(g, bldMats[k], 46, 1, 1); });
  const tints = [0xf1ead9, 0xd9dde3, 0xc9a58a, 0xb8c4d2, 0xf4f4f1, 0xd3b89a, 0xa9b4c0];
  belt(46, 368, it => {
    const r = hash(it.i, it.gen, 2), far = it.i >= 32, side = it.i & 1 ? 1 : -1, w = 13 + r() * 8, dp = 12 + r() * 8;
    let show = r() < T.bld && !(T.water && side < 0); const cls = far ? 2 : r() < 0.45 ? 0 : r() < 0.8 ? 1 : 2;
    const x = side * (far ? 46 + r() * 30 : 12.5 + dp / 2 + r() * 5);
    for (let k = 0; k < 3; k++) { if (show && k === cls) { put(blds[k], it.i, x, 0, it.z + (r() - 0.5) * 4, w, 0.85 + r() * 0.35, dp); blds[k].setColorAt(it.i, C.setHex(T.coastWhite ? 0xf6f4ee : tints[r() * tints.length | 0])); } else blds[k].setMatrixAt(it.i, ZERO); }
  }, () => { for (const b of blds) { b.instanceMatrix.needsUpdate = true; b.instanceColor.needsUpdate = true; } }, i => i < 32 ? (i + 0.5) / 32 : (i - 31.5) / 14);

  const lampGeo = mergeGeometries([new THREE.CylinderGeometry(0.06, 0.09, 6.2, 6).translate(0, 3.1, 0), new THREE.BoxGeometry(1.7, 0.07, 0.07).translate(-0.82, 6.16, 0), new THREE.BoxGeometry(0.55, 0.1, 0.24).translate(-1.55, 6.12, 0)]);
  const lamps = inst(lampGeo, std({color: 0x4a5058, roughness: 0.6, metalness: 0.4}), 26, 1, 0), bulbMat = basic({color: 0xfff1cf}), bulbs = inst(new THREE.BoxGeometry(0.46, 0.05, 0.18), bulbMat, 26, 0, 0);
  const poolMat = basic({map: new THREE.CanvasTexture(glow()), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffd9a0, opacity: 0.5}), pools = inst(new THREE.PlaneGeometry(13, 13).rotateX(-PI / 2), poolMat, 26, 0, 0);
  belt(26, 390, it => {
    const r = hash(it.i, it.gen, 3), side = it.i & 1 ? 1 : -1, show = r() < T.lamps && !(T.water && side < 0 && 0), x = side * 5.2, z = it.z;
    if (show) { put(lamps, it.i, x, 0, z, 1, 1, 1, side > 0 ? 0 : PI); put(bulbs, it.i, x - side * 1.55, 6.05, z); put(pools, it.i, x - side * 2.6, 0.035, z); } else { lamps.setMatrixAt(it.i, ZERO); bulbs.setMatrixAt(it.i, ZERO); pools.setMatrixAt(it.i, ZERO); }
  }, () => { lamps.instanceMatrix.needsUpdate = bulbs.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true; });

  const bushes = inst(leafGeo.round, leafMat, 64, 1, 0);
  belt(64, 320, it => {
    const r = hash(it.i, it.gen, 6), side = it.i & 1 ? 1 : -1, show = r() < (T.street ? 0.4 : 0.72) && !(T.water && side < 0) && T.road !== 'tartan', s = show ? 0.26 + r() * 0.22 : 0;
    put(bushes, it.i, side * (7.05 + r() * 0.6), 0.02, it.z + (r() - 0.5) * 2, s * 1.35, s, s * 1.35, r() * 6.28); bushes.setColorAt(it.i, C.setHex(T.leaf[r() * T.leaf.length | 0]).multiplyScalar(0.7 + r() * 0.3));
  }, () => { bushes.instanceMatrix.needsUpdate = bushes.instanceColor.needsUpdate = true; });

  // crowd: bodies take the shirt colour, heads and arms a skin colour
  const cyl = (r0, r1, h, x, y, z, rz = 0) => new THREE.CylinderGeometry(r0, r1, h, 7).rotateZ(rz).translate(x, y, z);
  const fanBody = mergeGeometries([paint(cyl(0.17, 0.2, 0.62, 0, 1.06, 0), 1), paint(cyl(0.085, 0.07, 0.8, -0.09, 0.4, 0), 0.3), paint(cyl(0.085, 0.07, 0.8, 0.09, 0.4, 0), 0.3)]);
  const fanSkin = mergeGeometries([new THREE.SphereGeometry(0.125, 9, 7).translate(0, 1.56, 0), cyl(0.045, 0.05, 0.56, -0.33, 1.5, 0, 0.62), cyl(0.045, 0.05, 0.56, 0.33, 1.5, 0, -0.62)]);
  const NF = mobile ? 120 : 170, fanB = inst(fanBody, std({vertexColors: true, roughness: 0.9}), NF, 1, 0), fanS = inst(fanSkin, std({roughness: 0.8}), NF, 1, 0);
  const shirts = [0xe5382c, 0x1e6bff, 0xf5b921, 0x12a868, 0xffffff, 0xff6f1f, 0x8b3ff0, 0x10b3c7, 0xe83e8c, 0x2a3446], skins = [0xf1c7a1, 0xdfa677, 0xc48550, 0x9a6238, 0x6e4426];
  const fans = belt(NF, 300, it => {
    const r = hash(it.i, it.gen, 4), side = it.i & 1 ? 1 : -1, key = nearKey(it.z);
    it.show = r() < (key ? 1 : T.crowd * 0.55) && !(T.water && side < 0 && !key); it.x = side * (4.75 + r() * (key ? 1.7 : 1.3)); it.zz = it.z + (r() - 0.5) * 1.9; it.s = 0.86 + r() * 0.22; it.f = 4.5 + r() * 4; it.p = r() * 6.28; it.ry = side > 0 ? -PI / 2 + (r() - 0.5) : PI / 2 + (r() - 0.5);
    fanB.setColorAt(it.i, C.setHex(shirts[r() * shirts.length | 0])); fanS.setColorAt(it.i, C.setHex(skins[r() * skins.length | 0]));
  }, () => { fanB.instanceColor.needsUpdate = fanS.instanceColor.needsUpdate = true; });

  // ---- start and finish arch with barriers
  const arch = new THREE.Group(); scene.add(arch);
  const archMat = std({color: 0xe2502f, roughness: 0.55}), signMat = basic({map: null});
  for (const x of [-4.55, 4.55]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 5.4, 12).translate(x, 2.7, 0), archMat); p.castShadow = true; p.frustumCulled = false; arch.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.9, 1.25, 0.84).translate(0, 5.6, 0), archMat); beam.castShadow = true; beam.frustumCulled = false; arch.add(beam);
  const signTex = {}; const sign = (t) => signTex[t] || (signTex[t] = tex(label(t, 1024, 128, '#101820', '#ffffff', 104)));
  for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 1), signMat); m.position.set(0, 5.6, -0.43 * s); m.rotation.y = s > 0 ? PI : 0; m.frustumCulled = false; arch.add(m); }
  const fence = cvs(256, 128, (x, w, h) => { x.fillStyle = '#1e6bff'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = `italic 800 64px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PACE KING', w / 2, h / 2 + 4); x.fillStyle = '#f5b921'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10); });
  const fenceMat = std({map: tex(fence), roughness: 0.7, side: THREE.DoubleSide}), fences = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.46, 0.98).translate(0, 0.55, 0), fenceMat, 72);
  for (let i = 0; i < 72; i++) put(fences, i, i & 1 ? 4.5 : -4.5, 0, ((i >> 1) - 17.5) * 2.5, 1, 1, 1, i & 1 ? -PI / 2 : PI / 2);
  fences.castShadow = true; fences.frustumCulled = false; arch.add(fences);
  const flagG = mergeGeometries([new THREE.CylinderGeometry(0.03, 0.03, 4.4, 5).translate(0, 2.2, 0), new THREE.PlaneGeometry(0.75, 3.1).translate(0.4, 2.8, 0)]), flags = new THREE.InstancedMesh(flagG, std({roughness: 0.8, side: THREE.DoubleSide}), 12);
  for (let i = 0; i < 12; i++) { put(flags, i, i & 1 ? 5.9 : -5.9, 0, ((i >> 1) - 2.5) * 6, 1, 1, 1, PI / 2); flags.setColorAt(i, C.setHex(KITS[i % 6])); } flags.frustumCulled = false; flags.castShadow = true; arch.add(flags);
  const balG = mergeGeometries([new THREE.SphereGeometry(0.26, 10, 8).scale(1, 1.2, 1).translate(0, 2.55, 0), new THREE.CylinderGeometry(0.008, 0.008, 1.5, 4).translate(0, 1.5, 0)]), bals = new THREE.InstancedMesh(balG, std({roughness: 0.3}), 30);
  { const r = lcg(41); for (let i = 0; i < 30; i++) { put(bals, i, (i & 1 ? 4.62 : -4.62) + (r() - 0.5) * 0.3, r() * 0.5, ((i >> 1) - 7) * 2.6 + r(), 1, 1, 1, 0); bals.setColorAt(i, C.setHex(KITS[i % 7])); } } bals.frustumCulled = false; bals.castShadow = true; arch.add(bals);
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.13), basic({map: tex(cvs(256, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i & 1 ? '#fff' : '#e2502f'; x.fillRect(i * 16, 0, 16, 16); } })), side: THREE.DoubleSide})); tape.position.set(0, 1.02, 0.5); tape.frustumCulled = false; arch.add(tape);

  // ---- water station
  const station = new THREE.Group(); scene.add(station); station.visible = false;
  { const cloth = std({color: 0xf4f6f9, roughness: 0.9}), blue = std({color: 0x1e6bff, roughness: 0.7}), cupM = std({color: 0xffffff, roughness: 0.5});
    const tabs = [], cups = [], r = lcg(5);
    for (let k = 0; k < 3; k++) { tabs.push(new THREE.BoxGeometry(0.9, 0.78, 2.3).translate(4.75, 0.39, k * 3 - 3)); for (let c = 0; c < 12; c++) cups.push(new THREE.CylinderGeometry(0.04, 0.03, 0.1, 6).translate(4.45 + (c % 3) * 0.26, 0.83, k * 3 - 3.9 + (c / 3 | 0) * 0.55 + r() * 0.05)); }
    const posts = []; for (const [x, z] of [[4.2, -4.6], [6.6, -4.6], [4.2, 4.6], [6.6, 4.6]]) posts.push(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 5).translate(x, 1.35, z));
    const roof = new THREE.BoxGeometry(3, 0.12, 9.9).translate(5.4, 2.75, 0);
    const mk = (g, m, c) => { const x = new THREE.Mesh(g, m); x.castShadow = c; x.frustumCulled = false; station.add(x); return x; };
    mk(mergeGeometries(tabs), cloth, true); mk(mergeGeometries(cups), cupM, false); mk(mergeGeometries(posts), std({color: 0xaab2bd, metalness: 0.5, roughness: 0.5}), true); mk(roof, blue, true);
    const s = mk(new THREE.PlaneGeometry(2.6, 0.85), basic({map: tex(label('WATER', 512, 168, '#1e6bff', '#ffffff', 140))}), false); s.position.set(5.4, 3.3, -4.95); s.rotation.y = PI;
    const vb = mergeGeometries([0, 1, 2].map(k => fanBody.clone().rotateY(-PI / 2).translate(5.55, 0, k * 3 - 3))), vs = mergeGeometries([0, 1, 2].map(k => fanSkin.clone().rotateY(-PI / 2).translate(5.55, 0, k * 3 - 3)));
    mk(vb, std({vertexColors: true, color: 0x1e6bff, roughness: 0.9}), true); mk(vs, std({color: 0xc48550, roughness: 0.8}), true); }
  // ---- km sign
  const kmMat = basic({map: null}), kmSign = new THREE.Group(); scene.add(kmSign);
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6).translate(0, 1.3, 0), std({color: 0xd7dbe0, metalness: 0.4, roughness: 0.5})); p.castShadow = true; p.frustumCulled = false; const b = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.8), kmMat); b.position.set(0, 2.5, -0.03); b.rotation.y = PI; b.frustumCulled = false; const bb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.86, 0.04).translate(0, 2.5, 0), std({color: 0x101820})); bb.frustumCulled = false; kmSign.add(p, bb, b); kmSign.position.x = -4.45; }
  const kmC = document.createElement('canvas'); kmC.width = 256; kmC.height = 180; const kmX = kmC.getContext('2d'), kmT = tex(kmC); kmMat.map = kmT; let kmShown = -1;
  const drawKm = n => { kmX.fillStyle = '#f7f8fa'; kmX.fillRect(0, 0, 256, 180); kmX.fillStyle = '#101820'; kmX.textAlign = 'center'; kmX.textBaseline = 'middle'; kmX.font = `italic 800 118px ${FONT}`; kmX.fillText(String(n), 128, 74); kmX.font = `700 40px ${FONT}`; kmX.fillText('KM', 128, 148); kmT.needsUpdate = true; };

  // ---- confetti and the glow under the runner
  const NCF = 170, conf = inst(new THREE.PlaneGeometry(0.1, 0.16), basic({side: THREE.DoubleSide}), NCF, 0, 0), cf = []; let cfOn = 0;
  const glowTex = new THREE.CanvasTexture(glow());
  const ring = add(new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-PI / 2), basic({map: new THREE.CanvasTexture(ringC()), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0x6fb4ff, opacity: 0})), 0, 0); ring.position.y = 0.04;

  // ---- things on the road: coins, hurdles, barriers, bottles, bolts, magnets, speed pads
  const tint = (g, hex) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); C.setHex(hex); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const bar = (w, y, n, c0, c1, h = 0.14, d = 0.05) => Array.from({length: n}, (_, i) => tint(new THREE.BoxGeometry(w / n, h, d).translate(-w / 2 + (i + 0.5) * w / n, y, 0), i & 1 ? c1 : c0));
  const post = (x, h, c = 0xe9edf2) => [tint(new THREE.BoxGeometry(0.07, h, 0.07).translate(x, h / 2, 0), c), tint(new THREE.BoxGeometry(0.08, 0.05, 0.55).translate(x, 0.025, 0.14), c)];
  const itemMat = std({vertexColors: true, roughness: 0.6});
  const hurdles = inst(mergeGeometries([...bar(1.78, 0.74, 7, 0xffffff, 0xe5382c), ...post(-0.86, 0.74), ...post(0.86, 0.74)]), itemMat, 14, 1, 0);
  const wides = inst(mergeGeometries([...bar(7.5, 0.74, 25, 0xffffff, 0x1e6bff), ...post(-3.72, 0.74), ...post(-1.24, 0.74), ...post(1.24, 0.74), ...post(3.72, 0.74)]), itemMat, 5, 1, 0);
  const barrs = inst(mergeGeometries([...bar(1.86, 1.6, 6, 0xff7a1a, 0xffffff, 0.3, 0.08), ...bar(1.86, 1.15, 6, 0xffffff, 0xff7a1a, 0.3, 0.08), ...bar(1.86, 0.7, 6, 0xff7a1a, 0xffffff, 0.3, 0.08), ...post(-0.88, 1.85, 0x2a3446), ...post(0.88, 1.85, 0x2a3446)]), itemMat, 14, 1, 0);
  const beaconMat = basic({color: 0xffa21e}), beacons = inst(new THREE.SphereGeometry(0.11, 8, 6), beaconMat, 28, 0, 0);
  const coinMat = std({color: 0xffc21a, metalness: 0.85, roughness: 0.28, emissive: 0xa86a00, emissiveIntensity: 0.65});
  const NC = 96, coins = inst(mergeGeometries([new THREE.CylinderGeometry(0.3, 0.3, 0.06, 18).rotateX(PI / 2), new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14).rotateX(PI / 2)]), coinMat, NC, 0, 0);
  const powMat = std({vertexColors: true, roughness: 0.35});
  const cylc = (r0, r1, h, x, y, hex, seg = 12) => tint(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y, 0), hex);
  const bottles = inst(mergeGeometries([cylc(0.15, 0.15, 0.42, 0, 0, 0x39a8ff), cylc(0.07, 0.15, 0.1, 0, 0.26, 0x39a8ff), cylc(0.075, 0.075, 0.08, 0, 0.35, 0xffffff, 10), cylc(0.154, 0.154, 0.14, 0, 0.02, 0xffffff)]), powMat, 10, 0, 0);
  const mags = inst(mergeGeometries([tint(new THREE.TorusGeometry(0.24, 0.085, 8, 14, PI), 0xe5382c), cylc(0.085, 0.085, 0.2, -0.24, -0.1, 0xe5382c, 8), cylc(0.085, 0.085, 0.2, 0.24, -0.1, 0xe5382c, 8), cylc(0.09, 0.09, 0.12, -0.24, -0.26, 0xf2f4f7, 8), cylc(0.09, 0.09, 0.12, 0.24, -0.26, 0xf2f4f7, 8)]), powMat, 4, 0, 0);
  const zsh = new THREE.Shape(); [[0.1, 0.5], [-0.28, -0.06], [-0.04, -0.06], [-0.14, -0.5], [0.28, 0.1], [0.03, 0.1], [0.22, 0.5]].forEach((q, i) => i ? zsh.lineTo(q[0], q[1]) : zsh.moveTo(q[0], q[1]));
  const bolts = inst(new THREE.ExtrudeGeometry(zsh, {depth: 0.1, bevelEnabled: false}).translate(0, 0, -0.05), std({color: 0xffe14a, emissive: 0xffa800, emissiveIntensity: 0.9, roughness: 0.4}), 5, 0, 0);
  const halos = inst(new THREE.PlaneGeometry(1.9, 1.9), basic({map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.7}), 20, 0, 0);
  const padTex = tex(cvs(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineWidth = 14; for (let k = 0; k < 3; k++) { x.globalAlpha = 0.45 + 0.27 * k; x.beginPath(); x.moveTo(22, 12 + k * 40); x.lineTo(64, 40 + k * 40); x.lineTo(106, 12 + k * 40); x.stroke(); } }));
  const pads = inst(new THREE.PlaneGeometry(1.8, 2.4, 1, 4).rotateX(-PI / 2), basic({map: padTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0x35f0c0}), 10, 0, 0);
  const itemMeshes = [hurdles, wides, barrs, beacons, coins, bottles, mags, bolts, halos, pads];
  // sprint zone: a glowing strip of road between two gates
  const zoneLen = ZV, zoneTex = tex(cvs(256, 128, (x) => { x.clearRect(0, 0, 256, 128); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 16; x.globalAlpha = 0.8; x.beginPath(); x.moveTo(-10, 20); x.lineTo(128, 100); x.lineTo(266, 20); x.stroke(); }), 1, zoneLen / 4);
  const zoneMat = basic({map: zoneTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xff7a1a, opacity: 0.4});
  const zone = add(new THREE.Mesh(new THREE.PlaneGeometry(7.7, zoneLen, 1, 40).rotateX(-PI / 2), zoneMat), 0, 0); zone.position.y = 0.025; zone.visible = false;
  const gate = (text, bg) => { const g = new THREE.Group(), m = std({color: 0x2a3446, roughness: 0.6}); for (const x of [-4.25, 4.25]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.1, 0.24).translate(x, 2.55, 0), m); q.castShadow = true; q.frustumCulled = false; g.add(q); } const b = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 1.15), basic({map: tex(label(text, 1024, 136, bg, '#ffffff', 112)), side: THREE.DoubleSide})); b.position.set(0, 4.55, 0); b.rotation.y = PI; b.frustumCulled = false; g.add(b); scene.add(g); g.visible = false; return g; };
  const gateA = gate('SPRINT ZONE', '#ff6a00'), gateB = gate('ZONE END', '#101820');
  // sparks, speed lines and the turbo glow
  const NP = 160, parts = inst(new THREE.PlaneGeometry(1, 1), basic({map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}), NP, 0, 0), pp = Array.from({length: NP}, () => ({life: 0})); let pi = 0;
  const spark = (x, y, z, n, hex, sp = 2, size = 0.3, grav = 3, life = 0.5, vz = 0) => { for (let k = 0; k < n; k++) { const q = pp[pi], a = Math.random() * 6.283, e = Math.random(); q.x = x; q.y = y; q.z = z; q.vx = Math.cos(a) * sp * (0.4 + e); q.vy = (0.3 + Math.random()) * sp * 0.8; q.vz = vz + Math.sin(a) * sp * 0.5; q.life = q.max = life * (0.6 + 0.6 * Math.random()); q.size = size * (0.7 + 0.6 * Math.random()); q.g = grav; parts.setColorAt(pi, C.setHex(hex)); pi = (pi + 1) % NP; } parts.instanceColor.needsUpdate = true; };
  const NSL = 40, slMat = basic({color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, side: THREE.DoubleSide});
  const lines = inst(mergeGeometries([new THREE.PlaneGeometry(0.035, 1).rotateX(-PI / 2), new THREE.PlaneGeometry(0.035, 1).rotateX(-PI / 2).rotateZ(PI / 2)]), slMat, NSL, 0, 0);
  const sl = Array.from({length: NSL}, (_, i) => { const r = lcg(i * 31 + 5); let x = (r() - 0.5) * 13; const y = 0.25 + r() * 4.8; if (Math.abs(x) < 1.5 && y < 2.6) x += x < 0 ? -1.6 : 1.6; return {x, y, z: r() * 46, len: 2 + r() * 4, sp: 0.8 + r() * 0.5}; });
  const aura = add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), basic({map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: 0xff9a1e, opacity: 0})), 0, 0);

  // ---- runners
  const shoeMat = bendMat(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.45, emissive: 0xf5b921, emissiveIntensity: 0}));
  const player = new Runner(null, {shoeMat}); scene.add(player.root);
  const rv = [], tags = [];
  const tagTex = name => { const t = new THREE.CanvasTexture(cvs(256, 64, (x) => { x.fillStyle = 'rgba(13,21,34,.78)'; if (x.roundRect) { x.beginPath(); x.roundRect(8, 8, 240, 48, 12); x.fill(); } else x.fillRect(8, 8, 240, 48); x.fillStyle = '#fff'; x.font = `700 36px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.toUpperCase(), 128, 34); })); t.colorSpace = THREE.SRGBColorSpace; return t; };

  // ---- the podium, a medal for the player, and a light for the photo
  const pod = new THREE.Group(); scene.add(pod); pod.visible = false;
  { const white = std({color: 0xf4f6f9, roughness: 0.6});
    [[0, 0.9, 1, '#e0a400'], [-1.5, 0.62, 2, '#8794a6'], [1.5, 0.42, 3, '#b96a2a']].forEach(([x, h, n, bg]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.46, h, 1.3).translate(x, h / 2, 0), white); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; const f = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), basic({map: tex(label(String(n), 176, 128, bg, '#ffffff', 112))})); f.position.set(x, h / 2, 0.66); f.frustumCulled = false; pod.add(b, f); });
    const w2 = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 3.3), std({map: tex(fence, 4, 3), roughness: 0.8})); w2.position.set(0, 1.65, -1.5); w2.frustumCulled = false; w2.receiveShadow = true; pod.add(w2); }
  const medalMat = std({color: 0xf5b921, metalness: 0.9, roughness: 0.25, emissive: 0x6b4a00, emissiveIntensity: 0.5}), medal = new THREE.Group();
  { const rib = std({color: 0x1e6bff, roughness: 0.8}); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.3, 0.012), rib); r.position.set(s * 0.055, 0.31, 0.122); r.rotation.set(0.2, 0, s * 0.36); r.frustumCulled = false; medal.add(r); } const d = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.018, 18).rotateX(PI / 2), medalMat); d.position.set(0, 0.15, 0.14); d.frustumCulled = false; medal.add(d); }
  player.spine.add(medal); medal.visible = false;
  const podLight = new THREE.DirectionalLight(0xfff4e2, 0); scene.add(podLight, podLight.target);

  let W, theme = '', pz = 0, vw = 1, vh = 1, shift = [0, 0], pr = 1, camA = PI - 0.45, camR = 5, camH = 1.6, camLook = new THREE.Vector3(), camL = 0, fov = 58, cheer = 0, tired = 0, lastSt = '', doneT = 0, tNow = 0, kick = 0;
  let camX = 0, lookX = 0, shake = 0, roll = 0, lastPx = 0, lpx = 0, lpy = 0, bendY = -0.0001, slI = 0, podOn = false, podZ = 0, podRows = null, turboK = 0, vvis = 5;
  const camPos = new THREE.Vector3(0, 2, -6), seen = new Set(), fall = new Map();
  const PXS = [0, -1.5, 1.5], PHS = [0.9, 0.62, 0.42], HALO = {w: 0x4fb4ff, z: 0xffd23a, m: 0xff5ad1};

  function setTheme(id) {
    if (id === theme) return; theme = id; T = THEMES[id];
    skyU.top.value.setHex(T.top); skyU.hor.value.setHex(T.hor); skyU.sunCol.value.setHex(T.sun).multiplyScalar(T.night ? 0.5 : 1); sunDir.set(...T.dir).normalize();
    scene.fog.color.setHex(T.hor); hemi.color.setHex(T.hemi[0]); hemi.groundColor.setHex(T.hemi[1]); hemi.intensity = T.hemi[2]; sun.color.setHex(T.sun); sun.intensity = T.sunI;
    roadMat.map = roadTex[T.road]; roadMat.needsUpdate = true; groundMat.color.setHex(T.ground); walkMat.color.setHex(T.walk); walkMat.map = T.road === 'tartan' ? grassTex : paveTex; walkMat.needsUpdate = true;
    for (const w of walks) w.visible = T.road !== 'tartan';
    water.visible = wall.visible = !!T.water; if (T.water) waterMat.color.setHex(T.water);
    leaves.geometry = leafGeo[T.kind]; trunkMat.color.setHex(T.kind === 'palm' ? 0x8a7355 : 0x6b4a32);
    for (const m of bldMats) m[0].emissiveIntensity = T.lit; bulbMat.color.setHex(T.lit > 0.2 ? 0xfff1cf : 0xdfe3e8).multiplyScalar(T.night ? 2.2 : 1); pools.visible = !!T.night;
    backMat.map = backTex[T.back]; backMat.color.setHex(T.backCol); backMat.needsUpdate = true; cloudMat.color.setHex(T.cloud); cloudMat.opacity = T.night ? 0.35 : 0.9; stars.visible = !!T.night;
    ren.toneMappingExposure = T.night ? 1.25 : 1.04;
    if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene, 0, 1, 2000); scene.environment = envRT.texture; scene.environmentIntensity = T.night ? 1.6 : 0.55;
  }
  function resetBelts(z) { ref = z; for (const b of belts) { for (const it of b.items) { it.z = z - 44 + (b.zf ? b.zf(it.i) : (it.i + 0.5) / b.n) * b.span; it.gen = 0; b.place(it); } b.after(); } }
  function placeArch(z, text) { arch.position.z = z; signMat.map = sign(text); signMat.needsUpdate = true; tape.visible = text === 'FINISH'; }
  function clearFx() {
    for (const m of itemMeshes) m.count = 0; zone.visible = gateA.visible = gateB.visible = false; for (const q of pp) q.life = 0; parts.count = 0; lines.count = 0; aura.material.opacity = 0; slI = 0;
    podOn = false; pod.visible = false; medal.visible = false; podLight.intensity = 0; seen.clear(); fall.clear(); camX = lookX = shake = roll = turboK = 0; player.root.rotation.set(0, 0, 0); player.root.visible = true;
    cfOn = 0; for (let i = 0; i < NCF; i++) conf.setMatrixAt(i, ZERO); conf.instanceMatrix.needsUpdate = true;
  }
  const setI = (mesh, i, x, y, z, rx, ry, s = 1, sx = s) => { D.position.set(x, y, z); D.rotation.set(rx, ry, 0); D.scale.set(sx, s, s); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix); };

  W = {
    ren, scene, cam, player, THEMES, mobile,
    setTheme, setShift(x, y) { shift = [x, y]; W.resize(); },
    setLook(look, shoe) { const s = SHOES[shoe] || SHOES[0]; player.shoe = {col: s.col, sole: s.sole}; shoeMat.emissiveIntensity = s.glow ? 0.55 : 0; player.build(look); },
    hub(themeId) { setTheme(themeId); pz = 0; camA = PI - 0.42; camR = vw / vh < 0.85 ? 5.4 : 4.5; camH = 1.5; keys = [0]; resetBelts(-150); placeArch(-7, 'START'); station.visible = false; kmSign.visible = false; for (const r of rv) r.root.visible = false; for (const t of tags) t.visible = false; cheer = tired = 0; clearFx(); player.root.position.set(0, 0, 0); lastSt = ''; ring.material.opacity = 0; },
    start(g, themeId) {
      setTheme(themeId); const VS = g.vs; pz = g.dist / VS; const fin = g.goal < 1e9 ? g.goal / VS : -1e9; keys = [0, fin];
      resetBelts(pz); placeArch(pz < 70 ? -1.2 : fin, pz < 70 ? 'START' : 'FINISH'); cheer = tired = 0; doneT = 0; lastSt = ''; kmShown = -1; kick = 0; clearFx(); station.visible = false;
      for (const it of g.items) if (it.s) { seen.add(it.id); fall.set(it.id, {t: -9, fly: false}); }
      lastPx = -g.x; camX = lookX = -g.x * 0.8; bendY = -0.0001;
      g.rivals.forEach((r, i) => {
        if (!rv[i]) { rv[i] = new Runner(null); scene.add(rv[i].root); const t = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), basic({transparent: true, depthWrite: false})); t.frustumCulled = false; scene.add(t); tags[i] = t; }
        rv[i].shoe = {col: KITS[(r.kit + 3) % KITS.length], sole: 0xf2f4f7}; rv[i].build({skin: r.skin, kit: r.kit, hair: r.hair, style: r.style, shades: r.shades, bib: r.bib, band: i % 3 === 0});
        if (tags[i].material.map) tags[i].material.map.dispose(); tags[i].material.map = tagTex(r.name); tags[i].material.needsUpdate = true; rv[i].root.visible = true; rv[i].root.rotation.set(0, 0, 0);
      });
      for (let i = g.rivals.length; i < rv.length; i++) { rv[i].root.visible = false; tags[i].visible = false; }
    },
    burst(z = pz) { cfOn = 7; const r = lcg(Date.now() & 65535); cf.length = 0; for (let i = 0; i < NCF; i++) { cf.push({x: (r() - 0.5) * 9, y: 3 + r() * 4, z: z + (r() - 0.4) * 9, vx: (r() - 0.5) * 2, vy: 1 + r() * 2.5, vz: (r() - 0.5) * 2, a: r() * 6, w: 3 + r() * 6}); conf.setColorAt(i, C.setHex(KITS[i % 7])); } conf.instanceColor.needsUpdate = true; },
    // small effects asked for by the game screen
    fx(kind, a) {
      const x = lpx, y = lpy, z = pz;
      if (kind === 'hit') { shake = 1; spark(x, 1 + y, z + 0.5, 16, 0xffffff, 4.5, 0.4, 7, 0.55, vvis * 0.6); spark(x, 1.1 + y, z + 0.6, (a || 0) * 2, 0xffc21a, 6, 0.26, 9, 0.7, vvis * 0.9); }
      else if (kind === 'smash') { shake = 0.55; spark(x, 1.1, z + 1, 16, 0xff7a1a, 6, 0.5, 6, 0.6, vvis); }
      else if (kind === 'land') spark(x, 0.12, z, 6, 0xd9d2c0, 1.4, 0.34, 0, 0.3, vvis * 0.5);
      else if (kind === 'turbo') { shake = 0.4; spark(x, 1, z, 26, 0xffb21e, 6, 0.6, 2, 0.6, vvis); }
      else if (kind === 'pick') spark(x, 1 + y, z + 0.4, 12, HALO[a] || 0xffffff, 3.5, 0.5, 3, 0.6, vvis * 0.8);
      else if (kind === 'clear') spark(x, 0.75, z, 7, 0x9fd0ff, 2.2, 0.3, 2, 0.4, vvis * 0.7);
      else if (kind === 'pad') spark(x, 0.2, z, 8, 0x35f0c0, 2.5, 0.4, -2, 0.4, vvis);
    },
    // rows: the first three of the results table. The runners step onto the podium.
    podium(g, rows) {
      podOn = true; podRows = rows; podZ = g.goal / g.vs + 15; pod.position.set(0, 0, podZ); pod.visible = true; const me = rows.findIndex(r => r.you);
      medal.visible = me >= 0; medalMat.color.setHex([0xf5b921, 0xc9d1dc, 0xcd7f3c][Math.max(0, me)]); medalMat.emissive.setHex([0x6b4a00, 0x3a4250, 0x4a2a0c][Math.max(0, me)]);
      for (const m of itemMeshes) m.count = 0; zone.visible = gateA.visible = gateB.visible = false; station.visible = false; aura.material.opacity = 0; ring.material.opacity = 0; lines.count = 0;
      podLight.intensity = T.night ? 2.2 : 1.5; podLight.target.position.set(0, 1, podZ); podLight.position.set(1.5, 4, podZ + 8); W.burst(podZ + 0.5); bendY = -0.00004;
    },
    resize() {
      vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight; ren.setPixelRatio(pr); ren.setSize(vw, vh, false);
      cam.aspect = vw / vh; if (shift[0] || shift[1]) cam.setViewOffset(vw, vh, shift[0] * vw, shift[1] * vh, vw, vh); else cam.clearViewOffset(); cam.updateProjectionMatrix();
    },
    setQuality(q) { pr = Math.min(devicePixelRatio || 1, q); W.resize(); }, get quality() { return pr; },
    shadowsOff() { ren.shadowMap.enabled = false; sun.castShadow = false; for (const m of [roadMat, groundMat, walkMat]) m.needsUpdate = true; },

    // view: 'home' | 'shoes' | 'run'. Returns the foot that just landed (1 left, 2 right) or 0.
    update(dt, g, view) {
      tNow += dt; const t = tNow, portrait = vw / vh < 0.85; let strike = 0, px = 0, py = 0;
      if (view === 'run' && g) {
        const VS = g.vs; pz = g.dist / VS; px = -g.x; py = g.y; lpx = px; lpy = py; vvis = g.speed * KV;
        if (g.st !== lastSt) { if (g.st === 'done') { doneT = 0; } lastSt = g.st; }
        const done = g.st === 'done', finZ = g.goal / VS; if (done) doneT += dt;
        const good = g.mode === 'race' ? g.pos <= 3 : g.mode === 'free' ? true : g.drill.score >= 0.6;
        cheer += ((done && doneT > 1.2 && good ? 1 : 0) - cheer) * Math.min(1, dt * 4); tired += ((done && doneT > 1.2 && !good ? 1 : 0) - tired) * Math.min(1, dt * 3);
        const fat = g.wall ? 1 : clamp(1 - g.energy / g.P.pool * 2.4, 0, 0.8), turbo = g.turboT > 0 && !done, mag = g.magT > 0 && !done;
        turboK += ((turbo ? 1 : 0) - turboK) * Math.min(1, dt * 6);
        const lv = dt > 0 ? (px - lastPx) / dt : 0; lastPx = px; roll += (clamp(-lv * 0.045, -0.3, 0.3) - roll) * Math.min(1, dt * 12);
        if (!podOn) {
          player.root.position.set(px, py, pz); player.root.rotation.z = roll; player.root.visible = !(g.inv > 0 && g.stun <= 0 && !turbo && !done && Math.sin(t * 38) < -0.2);
          strike = player.update(dt, {cad: turbo ? Math.max(g.cad, 3.3) : g.cad, v: g.speed, fat: done || turbo ? 0 : fat, t, cheer, tired, air: g.jt >= 0 ? g.jt / JT : -1, stun: clamp(g.stun / 0.5, 0, 1)});
          ring.position.set(px, 0.04, pz); ring.material.color.setHex(mag ? 0xff5ad1 : 0x6fb4ff);
          ring.material.opacity = g.st === 'run' ? Math.max(g.flow * 0.55, mag ? 0.85 : 0) * (0.8 + 0.2 * Math.sin(t * 6)) : 0; ring.scale.setScalar((mag ? 1.9 : 1) + 0.08 * Math.sin(t * 6));
          aura.position.set(px, 1 + py, pz - 0.35); aura.material.opacity = turboK * (0.5 + 0.15 * Math.sin(t * 30));
          if (turbo && dt > 0) spark(px + (Math.random() - 0.5) * 0.5, 0.3 + py + Math.random() * 1.2, pz - 0.3, 2, Math.random() < 0.5 ? 0xffb21e : 0xff5a1e, 0.6, 0.55, -0.5, 0.45, vvis * 0.35);
          const fade = clamp(1 - g.rt / 9, 0, 1);
          g.rivals.forEach((r, i) => {
            const R = rv[i], z = r.dist / VS + r.zoff * fade, dz = z - pz, rx = -r.x, same = Math.abs(rx - px) < 0.95, vis = (done ? dz > -16 : dz > (same ? -0.9 : -1.7)) && dz < 130; R.root.visible = vis; tags[i].visible = vis && dz > 0.8 && dz < 34 && !done;
            if (!vis) return; R.root.position.set(rx, r.y, z); R.shadows(Math.abs(dz) < 34);
            R.update(dt, {cad: clamp(r.v / (r.base / 2.95), 0, 3.7), v: r.v, fat: 0, t, cheer: r.fin && r.v < 1 && i < 2 ? 1 : 0, tired: 0, air: r.jt >= 0 ? r.jt / JT : -1});
            if (tags[i].visible) { tags[i].position.set(rx, 2.08 + r.y, z); tags[i].quaternion.copy(cam.quaternion); }
          });
          // the things on the road
          let nc = 0, nh = 0, nw = 0, nb = 0, nbe = 0, nbo = 0, nm = 0, nz = 0, nha = 0, np = 0; const blink = Math.sin(t * 9) > 0;
          for (const it of g.items) {
            const z = it.z / VS, dz = z - pz; if (dz < -9 || dz > 175) continue; const k = it.t; let x = -it.l * LANE;
            if (k === 'c') {
              if (it.s === 1) { if (!seen.has(it.id)) { seen.add(it.id); spark(px, (it.h > 1.2 ? it.h : 0.9) + 0.1, pz + 0.5, 3, 0xffd23a, 1.6, 0.34, 1, 0.35, vvis * 0.8); } continue; }
              if (nc >= NC) continue; let y = it.h > 1.2 ? it.h : 0.82;
              if (mag && dz < 9 && dz > -1) { const q = 1 - clamp(dz / 9, 0, 1), e = q * q; x = lerp(x, px, e); y = lerp(y, 1 + py, e); }
              setI(coins, nc++, x, y + 0.05 * Math.sin(t * 3 + it.id), z, 0, t * 3.4 + it.id * 0.7);
            } else if (k === 'h' || k === 'H' || k === 'b') {
              let rx = 0, yy = 0, zz = z;
              if (it.s === 3) { let f = fall.get(it.id); if (!f) { f = {t, fly: turbo || k === 'b'}; fall.set(it.id, f); } const q = (t - f.t) / (f.fly ? 0.7 : 0.28); if (f.fly) { if (q > 1) continue; yy = 3.4 * q - 2.6 * q * q; zz += 9 * q; rx = 6 * q; } else rx = Math.min(1, q) * 1.47; }
              if (k === 'h') { if (nh < 14) setI(hurdles, nh++, x, yy, zz, rx, 0); }
              else if (k === 'H') { if (nw < 5) setI(wides, nw++, 0, yy, zz, rx, 0); }
              else if (nb < 14) { setI(barrs, nb++, x, yy, zz, rx, 0); if (it.s !== 3 && blink) { setI(beacons, nbe++, x - 0.88, 1.94, z, 0, 0); setI(beacons, nbe++, x + 0.88, 1.94, z, 0, 0); } }
            } else if (it.s !== 1) {
              if (k === 'p') { if (np < 10) setI(pads, np++, x, 0.03, z, 0, 0); continue; }
              const y = 0.95 + 0.1 * Math.sin(t * 2.6 + it.id), ry = t * 2.2 + it.id;
              if (k === 'w') { if (nbo < 10) setI(bottles, nbo++, x, y - 0.12, z, 0.25, ry, 1.5); } else if (k === 'z') { if (nz < 5) setI(bolts, nz++, x, y, z, 0, ry, 1.15); } else if (nm < 4) setI(mags, nm++, x, y, z, 0, ry, 1.5);
              if (nha < 20) { setI(halos, nha, x, y, z + 0.25, 0, 0, 1 + 0.12 * Math.sin(t * 5 + it.id)); halos.setColorAt(nha++, C.setHex(HALO[k])); }
            }
          }
          const cnt = [[hurdles, nh], [wides, nw], [barrs, nb], [beacons, nbe], [coins, nc], [bottles, nbo], [mags, nm], [bolts, nz], [halos, nha], [pads, np]];
          for (const [m, n] of cnt) { m.count = n; m.instanceMatrix.needsUpdate = true; } if (nha) halos.instanceColor.needsUpdate = true; padTex.offset.y = t * 1.6;
          if (g.sz && g.sz / VS - pz < 190 && !done) { const z0 = g.sz / VS; zone.visible = gateA.visible = gateB.visible = true; zone.position.z = z0 + zoneLen / 2; gateA.position.z = z0; gateB.position.z = z0 + zoneLen; zoneTex.offset.y = t * 2.4; zoneMat.opacity = 0.5 + 0.15 * Math.sin(t * 5); } else zone.visible = gateA.visible = gateB.visible = false;
        }
        // arch, station and km sign
        if (g.goal < 1e9 && arch.position.z < 10 && pz > 70) placeArch(finZ, 'FINISH');
        if (g.station && !podOn) { station.visible = true; station.position.z = g.station / VS + 5; } else if (station.position.z < pz - 30) station.visible = false;
        const nk = Math.floor(g.dist / 1000) + 1; kmSign.visible = (nk * 1000 < g.goal - 50 || g.mode === 'free') && !g.drill;
        if (nk !== kmShown && kmSign.visible) { kmShown = nk; kmSign.position.z = nk * 1000 / VS; drawKm(nk); }
        if (done && tape.visible && g.mode === 'race') tape.visible = false;
        // camera
        camX += (px * 0.82 - camX) * Math.min(1, dt * 10); lookX += (px * 0.88 - lookX) * Math.min(1, dt * 11);
        if (g.st === 'count') { const k = smooth(0, 1, 1 - clamp(g.countT / 3.7, 0, 1)); camA = lerp(2.75, 0, k); camR = lerp(6.4, portrait ? 5.5 : 5, k) - 2.5 * Math.sin(PI * k); camH = lerp(2.7, portrait ? 2.75 : 2.4, k) + 0.9 * Math.sin(PI * k); camL = lerp(-0.5, 9, k); fov = portrait ? 68 : 57; }
        else if (!done) {
          const sp = g.speed; kick += ((g.zone === 'red' || g.szOn ? 1 : 0) - kick) * Math.min(1, dt * 3);
          camA += (0.04 * Math.sin(t * 0.23) - camA) * Math.min(1, dt * 2.5); camR += ((portrait ? 5.5 : 5) - sp * 0.06 - turboK * 0.5 - camR) * Math.min(1, dt * 2); camH += ((portrait ? 2.75 : 2.4) + py * 0.3 - camH) * Math.min(1, dt * 3); camL += (9 - camL) * Math.min(1, dt * 2);
          fov += ((portrait ? 68 : 57) + sp * 0.9 + kick * 4 + turboK * 11 + (g.padT > 0 ? 4 : 0) - fov) * Math.min(1, dt * 4);
        } else { camA += (PI - 0.55 + 0.35 * Math.sin(t * 0.3) - camA) * Math.min(1, dt * 1.1); camR += ((portrait ? 5.6 : 4.6) - camR) * Math.min(1, dt * 1.5); camH += (1.55 - camH) * Math.min(1, dt * 1.5); camL += (0 - camL) * Math.min(1, dt * 2); fov += ((portrait ? 60 : 50) - fov) * Math.min(1, dt * 2); }
        const bsx = smooth(8, 70, pz) * (g.goal < 1e9 ? 1 - smooth(finZ - 60, finZ - 6, pz) * 0.85 : 1), hl = g.drill ? 0 : hillAt(pz);
        bendY += ((podOn ? -0.00004 : lerp(-0.00006, -0.00022 + 0.00045 * hl, bsx)) - bendY) * Math.min(1, dt * 1.6);
        bend.value.set(podOn ? 0 : (0.00105 * Math.sin(pz * 0.0105) + 0.00045 * Math.sin(pz * 0.0231 + 1.3)) * bsx, bendY);
        // speed lines
        slI += ((done ? 0 : Math.max(turboK, g.padT > 0 ? 0.6 : 0, g.szOn ? 0.4 : 0, smooth(5.2, 7, g.speed) * 0.3)) - slI) * Math.min(1, dt * 5);
        if (podOn) {
          podRows.forEach((row, k) => { const R = row.you ? player : rv[row.i]; if (!R) return; R.root.visible = true; R.root.position.set(PXS[k], PHS[k], podZ); R.root.rotation.set(0, 0, 0); R.shadows(true); R.update(dt, {cad: 0, v: 0, fat: 0, t: t + k * 1.7, cheer: 1, tired: 0}); });
          rv.forEach((R, i) => { if (!podRows.some(r => !r.you && r.i === i)) R.root.visible = false; }); for (const tg of tags) tg.visible = false;
        }
      } else {
        pz = 0; player.root.position.set(0, 0, 0); player.update(dt, {cad: 0, v: 0, t, fat: 0}); camX = lookX = 0; slI = 0;
        const sh = view === 'shoes'; camA += ((sh ? PI - 0.75 : PI - 0.42 + 0.22 * Math.sin(t * 0.22)) - camA) * Math.min(1, dt * 3); camR += ((sh ? 1.85 : portrait ? 5.4 : 4.5) - camR) * Math.min(1, dt * 3); camH += ((sh ? 0.42 : 1.5) - camH) * Math.min(1, dt * 3); camL = 0; fov += ((sh ? 40 : portrait ? 56 : 46) - fov) * Math.min(1, dt * 3);
        bend.value.set(0.00016, -0.0001); ring.material.opacity = 0;
      }
      if (podOn && g) {
        const me = Math.max(0, podRows.findIndex(r => r.you)), d = portrait ? 8.2 : 5.4; fov += ((portrait ? 60 : 42) - fov) * Math.min(1, dt * 6);
        cam.position.set(Math.sin(t * 0.35) * 1.1, 1.9, podZ + d); camLook.set(PXS[me] * 0.3, 1.45, podZ); cam.lookAt(camLook);
      } else {
        const ly = view === 'shoes' ? 0.15 : g && g.st !== 'done' && view === 'run' ? 1.15 + py * 0.4 : 1.02; shake = Math.max(0, shake - dt * 3);
        camPos.set(Math.sin(camA) * camR + camX + (Math.random() - 0.5) * shake * 0.5, camH + (Math.random() - 0.5) * shake * 0.4, pz - Math.cos(camA) * camR); cam.position.copy(camPos); camLook.set(lookX, ly, pz + camL); cam.lookAt(camLook);
      }
      if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
      // follow
      const snap = Math.floor(pz / 8) * 8 + 144; for (const o of follow) o.position.z = snap;
      sky.position.copy(cam.position); back.position.set(cam.position.x, 38, cam.position.z); clouds.position.set(cam.position.x, 0, cam.position.z); clouds.rotation.y = t * 0.003; stars.position.copy(cam.position);
      sun.target.position.set(0, 0, podOn ? podZ : Math.round(pz * 2) / 2 + 7); sun.position.copy(sun.target.position).addScaledVector(sunDir, 80);
      // reuse scenery
      const want = view === 'run' ? pz : pz - 150; if (want > ref) ref = want;
      for (const b of belts) { let ch = false; for (const it of b.items) if (it.z < ref - 44) { it.z += b.span; it.gen++; b.place(it); ch = true; } if (ch) b.after(); }
      for (const it of fans.items) { if (!it.show) { fanB.setMatrixAt(it.i, ZERO); fanS.setMatrixAt(it.i, ZERO); continue; } const near = Math.abs(it.zz - (podOn ? podZ : pz)) < 30 ? 1 : 0.25, y = Math.abs(Math.sin(t * it.f + it.p)) * 0.13 * near; put(fanB, it.i, it.x, y, it.zz, it.s, it.s, it.s, it.ry); fanS.setMatrixAt(it.i, D.matrix); }
      fanB.instanceMatrix.needsUpdate = fanS.instanceMatrix.needsUpdate = true;
      if (cfOn > 0) { cfOn -= dt; for (let i = 0; i < cf.length; i++) { const p = cf[i]; p.vy -= 2.6 * dt; p.vy = Math.max(p.vy, -1.6); p.x += (p.vx + Math.sin(t * 3 + p.a) * 0.6) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; if (p.y < 0.03 || cfOn <= 0) { conf.setMatrixAt(i, ZERO); continue; } D.position.set(p.x, p.y, p.z); D.rotation.set(p.a, p.a * 0.7, p.a * 1.3); D.scale.setScalar(1); D.updateMatrix(); conf.setMatrixAt(i, D.matrix); } conf.instanceMatrix.needsUpdate = true; }
      // sparks
      let live = 0; for (let i = 0; i < NP; i++) { const q = pp[i]; if (q.life <= 0) { parts.setMatrixAt(i, ZERO); continue; } q.life -= dt; if (!podOn && q.z < cam.position.z + 1.6) q.life = 0; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.03 && q.g > 0) { q.y = 0.03; q.vy *= -0.4; } const s = q.size * Math.max(0, q.life / q.max); D.position.set(q.x, q.y, q.z); D.rotation.set(0, 0, 0); D.scale.setScalar(s); D.updateMatrix(); parts.setMatrixAt(i, D.matrix); live = i + 1; }
      parts.count = live; parts.instanceMatrix.needsUpdate = true;
      if (slI > 0.02 && view === 'run') { const cz = cam.position.z, cx = cam.position.x; for (let i = 0; i < NSL; i++) { const q = sl[i]; q.z -= dt * 70 * q.sp * (0.4 + slI); if (q.z < 1) q.z += 46; D.position.set(cx + q.x, q.y, cz + q.z); D.rotation.set(0, 0, 0); D.scale.set(1, 1, q.len * (0.5 + slI)); D.updateMatrix(); lines.setMatrixAt(i, D.matrix); } lines.count = NSL; lines.instanceMatrix.needsUpdate = true; slMat.opacity = slI * 0.5; } else lines.count = 0;
      return strike;
    },
    render() { ren.render(scene, cam); },
  };
  W.setQuality(2); return W;
}
