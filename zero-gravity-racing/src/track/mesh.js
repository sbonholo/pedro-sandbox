// Turns the track maths into things you can see: metal deck, red and blue edge lights, walls,
// gantries, boost pads, recharge strips, rocks, drifting debris and energy barriers.
import * as THREE from '../three.js';
import { mergeGeometries as mergeAll } from '../../vendor/addons/utils/BufferGeometryUtils.js';
// A track may have none of some kind of object (no energy curtains, say): merging nothing gives an empty shape.
const mergeGeometries = (list) => (list.length ? mergeAll(list) : new THREE.BufferGeometry());
import { rockGeometry, rockMaterial } from '../world/rocks.js';
import { rng } from '../core/util.js';

const RED = [3.4, 0.2, 0.26], BLUE = [0.2, 0.8, 3.6], CYAN = [0.45, 1.9, 2.7], AMBER = [3.0, 1.45, 0.14], WHITE = [2.1, 2.4, 2.9];
const _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _P = new THREE.Vector3(), _R = new THREE.Vector3(), _N = new THREE.Vector3();

function canvasTex(w, h, draw, data) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  return t;
}

// A ribbon that follows the track from sample i0 to i1. prof() gives the two edges as (d, height) pairs.
function strip(td, i0, i1, prof, vLen, relV) {
  const n = td.n, cnt = i1 - i0 + 1;
  const pos = new Float32Array(cnt * 6), uv = new Float32Array(cnt * 4), idx = [];
  const o = [0, 0, 0, 0];
  for (let j = 0; j < cnt; j++) {
    const i = (((i0 + j) % n) + n) % n;
    prof(i, o);
    const P = td.pos[i], R = td.R[i], N = td.N[i];
    pos[j * 6] = P.x + R.x * o[0] + N.x * o[1]; pos[j * 6 + 1] = P.y + R.y * o[0] + N.y * o[1]; pos[j * 6 + 2] = P.z + R.z * o[0] + N.z * o[1];
    pos[j * 6 + 3] = P.x + R.x * o[2] + N.x * o[3]; pos[j * 6 + 4] = P.y + R.y * o[2] + N.y * o[3]; pos[j * 6 + 5] = P.z + R.z * o[2] + N.z * o[3];
    const v = relV ? (j / (cnt - 1)) * relV : ((i0 + j) * td.ds) / vLen;
    uv[j * 4] = 0; uv[j * 4 + 1] = v; uv[j * 4 + 2] = 1; uv[j * 4 + 3] = v;
    if (j < cnt - 1) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function frameM(td, i, m) {
  i = ((i % td.n) + td.n) % td.n;
  m.makeBasis(td.R[i], td.N[i], _t.copy(td.T[i]).negate());
  m.setPosition(td.pos[i]);
  return m;
}
function paint(g, c) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
// Local axes at a track sample: x = right, y = up from the road, z = backward.
function box(list, m, w, h, d, x, y, z, color) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z); g.applyMatrix4(m);
  if (color) paint(g, color);
  list.push(g);
}

function drawDeck(g, w, h) {
  const rnd = rng(11);
  g.fillStyle = '#414a5b'; g.fillRect(0, 0, w, h);
  const cols = 8, rows = 4, pw = w / cols, ph = h / rows;
  for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < rows; ry++) {
    const v = Math.floor(rnd() * 26) - 13;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 255})` : `rgba(0,0,0,${-v / 160})`;
    g.fillRect(cx * pw, ry * ph, pw, ph);
  }
  g.fillStyle = 'rgba(8,12,22,0.42)'; g.fillRect(w * 0.375, 0, w * 0.25, h);
  for (let i = 0; i < 14000; i++) {
    const a = rnd() * 0.09;
    g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.8})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 6);
  }
  g.lineWidth = 1;
  for (let i = 0; i < 220; i++) {
    g.strokeStyle = `rgba(200,215,240,${0.03 + rnd() * 0.08})`;
    const x = rnd() * w, y = rnd() * h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 8, y + 40 + rnd() * 260); g.stroke();
  }
  for (let cx = 0; cx <= cols; cx++) {
    const x = Math.round(cx * pw);
    g.fillStyle = 'rgba(5,8,14,0.9)'; g.fillRect(x - 1, 0, 3, h);
    g.fillStyle = 'rgba(160,180,210,0.25)'; g.fillRect(x + 2, 0, 1, h);
  }
  for (let ry = 0; ry <= rows; ry++) {
    const y = Math.round(ry * ph);
    g.fillStyle = 'rgba(5,8,14,0.9)'; g.fillRect(0, y - 1, w, 3);
    g.fillStyle = 'rgba(160,180,210,0.22)'; g.fillRect(0, y + 2, w, 1);
  }
  g.strokeStyle = 'rgba(120,200,255,0.55)'; g.lineWidth = 7; g.lineJoin = 'miter';
  for (let ry = 0; ry < rows; ry++) {
    const y = ry * ph + ph * 0.62, s = w * 0.07;
    g.beginPath(); g.moveTo(w / 2 - s, y); g.lineTo(w / 2, y - s * 0.9); g.lineTo(w / 2 + s, y); g.stroke();
  }
  g.fillStyle = 'rgba(215,230,255,0.55)';
  for (const u of [0.25, 0.75]) for (let ry = 0; ry < rows * 2; ry++) g.fillRect(w * u - 2, (ry * ph) / 2 + 12, 4, (ph / 2) * 0.55);
  for (const side of [0, 1]) {
    const x0 = side ? w * 0.955 : w * 0.012, kw = w * 0.033;
    g.fillStyle = 'rgba(230,235,245,0.5)';
    for (let y = -64; y < h; y += 64) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + kw, y + 32); g.lineTo(x0 + kw, y + 64); g.lineTo(x0, y + 32); g.fill(); }
  }
}
function drawDeckBump(g, w, h) {
  const rnd = rng(12);
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2500; i++) { const v = 110 + Math.floor(rnd() * 40); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rnd() * w, rnd() * h, 2, 2 + rnd() * 5); }
  g.fillStyle = '#161616';
  for (let cx = 0; cx <= 8; cx++) g.fillRect(Math.round((cx * w) / 8) - 1, 0, 3, h);
  for (let ry = 0; ry <= 4; ry++) g.fillRect(0, Math.round((ry * h) / 4) - 1, w, 3);
}

export function buildTrackMesh(td, opts) {
  const group = new THREE.Group();
  const n = td.n, aniso = opts.aniso || 4;
  const idxOf = (s) => Math.round(s / td.ds);

  // ---------- materials ----------
  const deckTex = canvasTex(512, 1024, drawDeck); deckTex.anisotropy = aniso;
  const bumpTex = canvasTex(256, 512, drawDeckBump, true); bumpTex.anisotropy = Math.min(aniso, 4);
  const emisTex = canvasTex(256, 4, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    let gr = g.createLinearGradient(0, 0, w * 0.2, 0); gr.addColorStop(0, 'rgba(255,36,48,1)'); gr.addColorStop(0.35, 'rgba(255,36,48,0.3)'); gr.addColorStop(1, 'rgba(255,36,48,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w * 0.2, h);
    gr = g.createLinearGradient(w, 0, w * 0.8, 0); gr.addColorStop(0, 'rgba(30,120,255,1)'); gr.addColorStop(0.35, 'rgba(30,120,255,0.3)'); gr.addColorStop(1, 'rgba(30,120,255,0)');
    g.fillStyle = gr; g.fillRect(w * 0.8, 0, w * 0.2, h);
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex, bumpMap: bumpTex, bumpScale: 1.0, metalness: 0.6, roughness: 0.5,
    emissive: 0xffffff, emissiveMap: emisTex, emissiveIntensity: 1.15, envMapIntensity: 1.5,
  });
  const wallTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#2a3142'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#141925'; g.fillRect(0, 0, w, 3); g.fillRect(0, 30, w, 2);
    g.fillStyle = '#4a556c'; g.fillRect(0, 3, w, 1); g.fillRect(8, 12, 20, 6); g.fillRect(40, 42, 14, 10);
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, metalness: 0.85, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.9 });
  const dashTex = canvasTex(8, 64, (g, w, h) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, 0, h * 0.68);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.12, '#fff'); gr.addColorStop(0.88, '#fff'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.68);
  });
  const basic = (c, map) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(c[0], c[1], c[2]), map: map || null, side: THREE.DoubleSide });
  const redMat = basic(RED, dashTex), blueMat = basic(BLUE, dashTex), amberMat = basic(AMBER, dashTex);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const add = (geo, mat, order) => { const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; if (order) mesh.renderOrder = order; group.add(mesh); return mesh; };
  const additive = (c, map, opacity) => new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(c[0], c[1], c[2]), map, transparent: true, opacity: opacity == null ? 1 : opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });

  // ---------- deck, walls, edge lights ----------
  // Without a bridge, b0..b1 is an empty stretch just past the end, so the deck runs all the way round.
  const br = td.feat.bridge, b0 = br ? idxOf(br.s0) : n + 2, b1 = br ? idxOf(br.s1) : n + 1;
  const hw = td.hw;
  const deckLen = td.L / Math.round(td.L / 32);
  add(strip(td, b1, b0 + n, (i, o) => { o[0] = -hw[i]; o[1] = 0; o[2] = hw[i]; o[3] = 0; }, deckLen), deckMat);
  const wallLen = td.L / Math.round(td.L / 6);
  const walls = [
    strip(td, 0, n, (i, o) => { o[0] = -hw[i] - 0.5; o[1] = 1.1; o[2] = -hw[i]; o[3] = 0; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = -hw[i] - 1.2; o[1] = 1.1; o[2] = -hw[i] - 0.5; o[3] = 1.1; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = -hw[i] - 1.2; o[1] = -1.7; o[2] = -hw[i] - 1.2; o[3] = 1.1; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = hw[i]; o[1] = 0; o[2] = hw[i] + 0.5; o[3] = 1.1; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = hw[i] + 0.5; o[1] = 1.1; o[2] = hw[i] + 1.2; o[3] = 1.1; }, wallLen),
    strip(td, 0, n, (i, o) => { o[0] = hw[i] + 1.2; o[1] = 1.1; o[2] = hw[i] + 1.2; o[3] = -1.7; }, wallLen),
    strip(td, b1, b0 + n, (i, o) => { o[0] = hw[i] + 1.2; o[1] = -1.7; o[2] = -hw[i] - 1.2; o[3] = -1.7; }, wallLen),
  ];
  const dashLen = td.L / Math.round(td.L / 9);
  add(strip(td, 0, n, (i, o) => { o[0] = -hw[i] + 0.3; o[1] = 0.04; o[2] = -hw[i] + 1.05; o[3] = 0.04; }, dashLen), redMat);
  add(strip(td, 0, n, (i, o) => { o[0] = hw[i] - 1.05; o[1] = 0.04; o[2] = hw[i] - 0.3; o[3] = 0.04; }, dashLen), blueMat);
  const rails = [
    paint(strip(td, 0, n, (i, o) => { o[0] = -hw[i] - 0.98; o[1] = 1.13; o[2] = -hw[i] - 0.74; o[3] = 1.13; }, 1), [1.5, 0.22, 0.24]),
    paint(strip(td, 0, n, (i, o) => { o[0] = hw[i] + 0.74; o[1] = 1.13; o[2] = hw[i] + 0.98; o[3] = 1.13; }, 1), [0.2, 0.5, 1.7]),
  ];

  // Bridge: open grating you can see space through.
  const grateTex = canvasTex(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#5a6272'; g.fillRect(0, 0, w, 11); g.fillRect(0, 0, 11, h);
    g.fillStyle = '#8f9bb0'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    g.fillStyle = '#c9952a'; g.fillRect(24, 4, 16, 3);
  });
  grateTex.anisotropy = aniso; grateTex.repeat.set(18, 1);
  const grateMat = new THREE.MeshStandardMaterial({ map: grateTex, alphaTest: 0.5, metalness: 0.9, roughness: 0.42, side: THREE.DoubleSide });
  if (br) {
    add(strip(td, b0, b1, (i, o) => { o[0] = -hw[i]; o[1] = 0; o[2] = hw[i]; o[3] = 0; }, 1.6), grateMat);
    add(strip(td, b0, b1, (i, o) => { o[0] = -hw[i] + 1.3; o[1] = 0.045; o[2] = -hw[i] + 1.8; o[3] = 0.045; }, dashLen / 3), amberMat);
    add(strip(td, b0, b1, (i, o) => { o[0] = hw[i] - 1.8; o[1] = 0.045; o[2] = hw[i] - 1.3; o[3] = 0.045; }, dashLen / 3), amberMat);
  }

  // ---------- structure: supports, gantries, signs ----------
  const metal = [], glow = [];
  const inTwist = (i) => td.feat.twists.some((t) => i * td.ds > t.s0 - 20 && i * td.ds < t.s1 + 20);
  for (let i = 8; i < n; i += 15) {
    frameM(td, i, _m);
    if (i > b0 - 2 && i < b1 + 2) {
      box(metal, _m, hw[i] * 2 + 2.4, 0.28, 0.28, 0, -0.5, 0); box(metal, _m, 0.28, 0.28, 44, -hw[i] * 0.5, -0.5, 0); box(metal, _m, 0.28, 0.28, 44, hw[i] * 0.5, -0.5, 0);
      continue;
    }
    box(metal, _m, hw[i] * 2 + 2.4, 0.9, 1.7, 0, -2.15, 0);
    box(metal, _m, 3, 2.2, 3, 0, -3.6, 0);
    const cone = new THREE.ConeGeometry(1.5, 4, 8); cone.rotateX(Math.PI); cone.translate(0, -6.7, 0); cone.applyMatrix4(_m); metal.push(cone);
    box(glow, _m, 3.4, 0.22, 3.4, 0, -4.75, 0, CYAN);
    box(glow, _m, 0.5, 0.5, 0.5, 0, -8.8, 0, CYAN);
  }
  const arch = (i, H, full) => {
    frameM(td, i, _m);
    const w = hw[i] + 0.85;
    box(metal, _m, 0.75, H + 1.7, 0.75, -w, (H - 1.7) / 2, 0); box(metal, _m, 0.75, H + 1.7, 0.75, w, (H - 1.7) / 2, 0);
    box(metal, _m, w * 2 + 0.75, 0.75, 0.95, 0, H, 0);
    if (full) box(metal, _m, w * 2 + 0.75, 0.6, 0.95, 0, -2.4, 0);
    box(glow, _m, w * 2 - 2.4, 0.16, 0.3, 0, H - 0.48, 0, WHITE);
    box(glow, _m, 0.2, H - 2.4, 0.22, -w + 0.45, H / 2, 0, RED); box(glow, _m, 0.2, H - 2.4, 0.22, w - 0.45, H / 2, 0, BLUE);
  };
  for (let i = 30; i < n - 12; i += inTwist(i) ? 14 : 60) arch(i, 9.5, inTwist(i));
  // Start and finish gantry with a banner.
  frameM(td, 0, _m);
  { const w = hw[0] + 1.6;
    box(metal, _m, 1.3, 15, 1.3, -w, 5.8, 0); box(metal, _m, 1.3, 15, 1.3, w, 5.8, 0); box(metal, _m, w * 2 + 1.3, 1.2, 1.5, 0, 13.4, 0);
    box(glow, _m, 0.3, 11, 0.3, -w + 0.8, 6.5, 0, RED); box(glow, _m, 0.3, 11, 0.3, w - 0.8, 6.5, 0, BLUE); }
  const bannerTex = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#04070f'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < 6; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2 === 0) { g.fillStyle = '#e8f1ff'; g.fillRect(x * 32, y * 32, 32, 32); g.fillRect(w - 192 + x * 32, y * 32, 32, 32); }
    g.fillStyle = '#9fe6ff'; g.font = '800 64px Oxanium, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ZERO GRAVITY RACING', w / 2, h / 2 + 4, w - 440);
    g.fillStyle = '#ff4a5a'; g.fillRect(200, 6, w - 400, 5); g.fillStyle = '#3a8cff'; g.fillRect(200, h - 11, w - 400, 5);
  });
  bannerTex.anisotropy = aniso;
  { const g = new THREE.PlaneGeometry(hw[0] * 2 + 1.6, 3.4); g.translate(0, 11, 0.1); g.applyMatrix4(_m);
    add(g, new THREE.MeshBasicMaterial({ map: bannerTex, color: new THREE.Color().setRGB(1.7, 1.7, 1.7), side: THREE.DoubleSide })); }
  const checker = canvasTex(64, 64, (g) => { g.fillStyle = '#0a0d14'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f2f6ff'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); });
  checker.repeat.set(14, 1); checker.anisotropy = aniso;
  add(strip(td, -1, 1, (i, o) => { o[0] = -hw[i] + 1.2; o[1] = 0.035; o[2] = hw[i] - 1.2; o[3] = 0.035; }, 0, 1.5),
    new THREE.MeshBasicMaterial({ map: checker, color: new THREE.Color().setRGB(1.1, 1.1, 1.1), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));

  // Checkpoint gates with a see-through light curtain.
  const scanTex = canvasTex(8, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#777' : '#fff'; g.fillRect(0, y, w, 3); } });
  scanTex.repeat.set(1, 3);
  const holoMat = additive(CYAN, scanTex, 0.16);
  const holo = [];
  for (const s of td.feat.checkpoints) {
    const i = idxOf(s);
    arch(i, 10.5, false);
    frameM(td, i, _m);
    const g = new THREE.PlaneGeometry(hw[i] * 2, 9.4); g.translate(0, 5, 0); g.applyMatrix4(_m); holo.push(g);
  }
  add(mergeGeometries(holo), holoMat, 3);

  // Arrow boards on the outside of sharp turns.
  const arrowTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffc13a'; g.lineWidth = 20; g.lineJoin = 'miter';
    for (let k = 0; k < 3; k++) { const x = 40 + k * 70; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 44, h / 2); g.lineTo(x, h - 18); g.stroke(); }
  });
  const signs = [];
  let sharp = false;
  for (let i = 0; i < n; i++) {
    const k = td.kappa[i], now = Math.abs(k) > 1 / 172;
    if (now && !sharp) {
      for (const off of [-24, -10, 4, 16]) {
        const j = (i + off + n) % n, right = k > 0;
        frameM(td, j, _m);
        const g = new THREE.PlaneGeometry(5.6, 2.8);
        if (!right) g.scale(-1, 1, 1);
        g.translate((right ? -1 : 1) * (hw[j] + 2.4), 3.4, 0); g.applyMatrix4(_m); signs.push(g);
        box(metal, _m, 0.3, 3.4, 0.3, (right ? -1 : 1) * (hw[j] + 2.4), 0.6, 0.1);
      }
    }
    sharp = now;
  }
  if (signs.length) add(mergeGeometries(signs), new THREE.MeshBasicMaterial({ map: arrowTex, color: new THREE.Color().setRGB(2.2, 2.2, 2.2), side: THREE.DoubleSide }));

  // ---------- island in the split section ----------
  let i0 = -1, i1 = -1;
  for (let i = 0; i < n; i++) if (td.isl[i] > 0) { if (i0 < 0) i0 = i; i1 = i; }
  if (i0 >= 0) {
    const isl = td.isl, top = (i) => Math.max(isl[i] - 0.45, 0);
    walls.push(
      strip(td, i0, i1, (i, o) => { o[0] = -isl[i]; o[1] = 0; o[2] = -top(i); o[3] = 1.4; }, wallLen),
      strip(td, i0, i1, (i, o) => { o[0] = -top(i); o[1] = 1.4; o[2] = top(i); o[3] = 1.4; }, wallLen),
      strip(td, i0, i1, (i, o) => { o[0] = top(i); o[1] = 1.4; o[2] = isl[i]; o[3] = 0; }, wallLen),
    );
    add(strip(td, i0, i1, (i, o) => { o[0] = -isl[i] - 0.8; o[1] = 0.04; o[2] = -isl[i] - 0.2; o[3] = 0.04; }, dashLen / 2), amberMat);
    add(strip(td, i0, i1, (i, o) => { o[0] = isl[i] + 0.2; o[1] = 0.04; o[2] = isl[i] + 0.8; o[3] = 0.04; }, dashLen / 2), amberMat);
    rails.push(paint(strip(td, i0, i1, (i, o) => { o[0] = -0.14; o[1] = 1.44; o[2] = 0.14; o[3] = 1.44; }, 1), [1.6, 0.8, 0.1]));
    const splitTex = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffc13a'; g.lineWidth = 18; g.lineJoin = 'miter';
      for (const dir of [-1, 1]) for (let k = 0; k < 2; k++) { const x = w / 2 + dir * (30 + k * 46); g.beginPath(); g.moveTo(x, 20); g.lineTo(x + dir * 40, h / 2); g.lineTo(x, h - 20); g.stroke(); }
    });
    for (const [i, face] of [[i0 - 2, 1], [i1 + 2, -1]]) {
      frameM(td, i, _m);
      box(metal, _m, 0.6, 7, 0.6, 0, 3.5, 0); box(glow, _m, 0.8, 0.5, 0.8, 0, 7.2, 0, AMBER);
      if (face > 0) { const g = new THREE.PlaneGeometry(6, 3); g.translate(0, 5, 0.4); g.applyMatrix4(_m); add(g, new THREE.MeshBasicMaterial({ map: splitTex, color: new THREE.Color().setRGB(2.2, 2.2, 2.2), side: THREE.DoubleSide })); }
    }
  }

  // ---------- boost pads and recharge strips ----------
  const chevTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineJoin = 'miter';
    for (const y of [50, 82]) { g.beginPath(); g.moveTo(4, y); g.lineTo(w / 2, y - 34); g.lineTo(w - 4, y); g.stroke(); }
  });
  const padMat = additive([2.2, 1.05, 0.08], chevTex, 0.95);
  const pads = td.feat.pads.map((p) => strip(td, Math.floor(p.s0 / td.ds), Math.ceil(p.s1 / td.ds), (i, o) => { o[0] = p.d0; o[1] = 0.05; o[2] = p.d1; o[3] = 0.05; }, 0, 3));
  add(mergeGeometries(pads), padMat, 2);
  const rechTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#060606'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.fillRect(27, 12, 10, 40); g.fillRect(12, 27, 40, 10);
    g.fillStyle = '#000'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h);
  });
  rechTex.repeat.set(2, 1);
  const rechMat = additive([0.2, 1.1, 2.4], rechTex, 0.7);
  const rech = td.feat.recharge.map((z) => strip(td, Math.floor(z.s0 / td.ds), Math.ceil(z.s1 / td.ds), (i, o) => { o[0] = z.d0; o[1] = 0.05; o[2] = z.d1; o[3] = 0.05; }, 0, Math.round((z.s1 - z.s0) / 4.5)));
  add(mergeGeometries(rech), rechMat, 2);

  // ---------- rocks on the road, with red warning beacons ----------
  const rockMat = rockMaterial();
  const rocks = new THREE.InstancedMesh(rockGeometry(7, 77), rockMat, td.feat.rocks.length);
  const beacons = [];
  const rnd = rng(5);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), mm = new THREE.Matrix4();
  td.feat.rocks.forEach((rk, k) => {
    td.frame(rk.s, _P, null, _R, _N);
    _P.addScaledVector(_R, rk.d).addScaledVector(_N, rk.r * 0.42);
    q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6));
    mm.compose(_P, q, sc.set(rk.r * 0.92, rk.r * 0.8, rk.r * 0.92));
    rocks.setMatrixAt(k, mm);
    frameM(td, td.index(rk.s), _m);
    box(metal, _m, 0.14, rk.r * 1.5 + 2, 0.14, rk.d, rk.r * 0.75 + 1, 0);
    const b = new THREE.SphereGeometry(0.42, 10, 8); b.translate(rk.d, rk.r * 1.5 + 2.2, 0); b.applyMatrix4(_m); beacons.push(b);
  });
  rocks.instanceMatrix.needsUpdate = true; rocks.frustumCulled = false;
  group.add(rocks);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  add(mergeGeometries(beacons), beaconMat);

  // Drifting debris (moves across the road).
  const moverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1, emissive: new THREE.Color().setRGB(0.55, 0.16, 0.02) });
  const haloTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const movers = td.feat.movers.map((mv, k) => {
    const mesh = new THREE.Mesh(rockGeometry(5, 91 + k), moverMat);
    mesh.scale.setScalar(mv.r * 0.9);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: new THREE.Color().setRGB(3, 1.1, 0.15), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    halo.scale.setScalar(4.4); mesh.add(halo);
    group.add(mesh);
    return { mv, mesh, spin: 0.6 + k * 0.25 };
  });

  // Energy barriers hanging from a low gantry.
  const barTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#222'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { g.fillStyle = '#fff'; g.fillRect(0, y, w, 5); g.fillStyle = '#888'; g.fillRect(0, y + 8, w, 2); }
    g.fillStyle = '#bbb'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);
  });
  barTex.repeat.set(3, 1.5);
  const barMat = additive([3.2, 0.25, 0.75], barTex, 0.62);
  const bars = [];
  for (const b of td.feat.barriers) {
    const i = td.index(b.s);
    arch(i, 7, false);
    frameM(td, i, _m);
    const g = new THREE.PlaneGeometry(b.d1 - b.d0, 6.2); g.translate((b.d0 + b.d1) / 2, 3.3, 0); g.applyMatrix4(_m); bars.push(g);
    box(glow, _m, b.d1 - b.d0, 0.3, 0.4, (b.d0 + b.d1) / 2, 6.5, 0, [3.2, 0.3, 0.8]);
    box(glow, _m, 0.3, 6.4, 0.3, b.side < 0 ? b.d1 : b.d0, 3.3, 0, [3.2, 0.3, 0.8]);
  }
  add(mergeGeometries(bars), barMat, 3);

  add(mergeGeometries(walls), wallMat);
  add(mergeGeometries(metal), new THREE.MeshStandardMaterial({ color: 0x232a39, metalness: 0.85, roughness: 0.46, envMapIntensity: 0.9 }));
  add(mergeGeometries(glow), glowMat);
  add(mergeGeometries(rails), glowMat);

  // ---------- per-frame animation ----------
  function tick(time, simTime) {
    chevTex.offset.y = -((time * 1.7) % 1);
    barTex.offset.y = (time * 0.7) % 1;
    const pulse = 0.75 + 0.25 * Math.sin(time * 5);
    rechMat.opacity = 0.5 + 0.25 * pulse;
    holoMat.opacity = 0.11 + 0.06 * pulse;
    const blink = (time * 1.6) % 1 < 0.55 ? 3.6 : 0.5;
    beaconMat.color.setRGB(blink, blink * 0.08, blink * 0.06);
    for (const o of movers) {
      const d = td.moverD(o.mv, simTime);
      td.frame(o.mv.s, _P, null, _R, _N);
      o.mesh.position.copy(_P).addScaledVector(_R, d).addScaledVector(_N, o.mv.r * 0.75);
      o.mesh.rotation.set(time * o.spin, time * o.spin * 0.7, 0);
    }
  }
  tick(0, 0);
  return { group, tick };
}
