import * as THREE from 'three';

// ===================== CORE UTILITIES =====================
const VERSION = '1.0.0';
const SAVE_KEY = 'wee_save_v1', SAVE_BAK = 'wee_save_v1_bak', SET_KEY = 'wee_settings_v1';
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const TAU = Math.PI * 2;
function wrapAngle(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }
function dampAngle(a, b, l, dt) { return a + wrapAngle(b - a) * (1 - Math.exp(-l * dt)); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, z) { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

function makeSimplex(seed) {
  const rnd = mulberry32(seed); const p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = p[i]; p[i] = p[j]; p[j] = t; }
  const perm = new Uint8Array(512), pm = new Uint8Array(512); for (let i = 0; i < 512; i++) { perm[i] = p[i & 255]; pm[i] = perm[i] % 12; }
  const g = [1, 1, -1, 1, 1, -1, -1, -1, 1, 0, -1, 0, 1, 0, -1, 0, 0, 1, 0, -1, 0, 1, 0, -1];
  const F2 = .5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  return function (xin, yin) {
    const s = (xin + yin) * F2; const i = Math.floor(xin + s), j = Math.floor(yin + s); const t = (i + j) * G2;
    const x0 = xin - (i - t), y0 = yin - (j - t); let i1, j1; if (x0 > y0) { i1 = 1; j1 = 0; } else { i1 = 0; j1 = 1; }
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2; const ii = i & 255, jj = j & 255;
    let n = 0, tt;
    tt = .5 - x0 * x0 - y0 * y0; if (tt > 0) { const gi = pm[ii + perm[jj]] * 2; tt *= tt; n += tt * tt * (g[gi] * x0 + g[gi + 1] * y0); }
    tt = .5 - x1 * x1 - y1 * y1; if (tt > 0) { const gi = pm[ii + i1 + perm[jj + j1]] * 2; tt *= tt; n += tt * tt * (g[gi] * x1 + g[gi + 1] * y1); }
    tt = .5 - x2 * x2 - y2 * y2; if (tt > 0) { const gi = pm[ii + 1 + perm[jj + 1]] * 2; tt *= tt; n += tt * tt * (g[gi] * x2 + g[gi + 1] * y2); }
    return 70 * n;
  };
}
const N1 = makeSimplex(1337), N2 = makeSimplex(4242), N3 = makeSimplex(97);
function fbm(x, z, oct = 5) { let a = 1, f = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * N1(x * f, z * f); n += a; a *= .5; f *= 2.03; } return s / n; }
function ridged(x, z, oct = 4) { let a = 1, f = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { let v = 1 - Math.abs(N2(x * f, z * f)); v *= v; s += a * v; n += a; a *= .5; f *= 2.1; } return s / n; }

// Cel-shaded material used everywhere (bright arcade look)
const TOON_GRAD = (() => { const t = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
class ToonStd extends THREE.MeshToonMaterial { constructor(p = {}) { const { roughness, metalness, flatShading, ...rest } = p; super(rest); this.gradientMap = TOON_GRAD; } }
// Temp objects (avoid per-frame allocations)
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _e1 = new THREE.Euler(), _c1 = new THREE.Color(), _s1 = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

// ===================== GLOBAL STATE =====================
const G = {
  mode: 'loading', paused: false, time: 0, realTime: 0,
  isTouch: matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0),
  scene: null, camera: null, renderer: null,
  uniforms: { uTime: { value: 0 }, uWind: { value: .4 }, uWindDir: { value: new THREE.Vector2(1, .3).normalize() }, uWet: { value: 0 }, uSnow: { value: 0 }, uPlayer: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uNight: { value: 0 } },
  panelOpen: null, buildMode: false,
};

// ===================== SETTINGS =====================
const QUALITY = {
  low: { scale: .65, shadows: false, shadowSize: 1024, post: false, grass: .3, draw: 170, msaa: 0 },
  medium: { scale: .8, shadows: true, shadowSize: 1024, post: true, grass: .6, draw: 230, msaa: 0 },
  high: { scale: 1, shadows: true, shadowSize: 2048, post: true, grass: 1, draw: 300, msaa: 4 },
  ultra: { scale: 1.25, shadows: true, shadowSize: 4096, post: true, grass: 1.5, draw: 380, msaa: 4 },
};
const DEFAULT_SETTINGS = { quality: G.isTouch ? 'low' : 'high', adaptive: true, fov: 62, sens: 1, invertY: false, master: .8, music: .45, sfx: .9, showFps: false, autoCam: true, grassMul: 1, shadows: true, post: true };
let S = Object.assign({}, DEFAULT_SETTINGS);
try { const raw = localStorage.getItem(SET_KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) { }
if (!QUALITY[S.quality]) S.quality = 'high';
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(S)); } catch (e) { } }
function Q() { return QUALITY[S.quality]; }

// ===================== TOAST / ERRORS =====================
let toastT = 0;
function toast(msg, ms = 3500) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
window.addEventListener('error', (e) => { console.error(e.error || e.message); toast('Something went wrong, but the adventure continues. (' + (e.message || 'error').slice(0, 80) + ')'); });
window.addEventListener('unhandledrejection', (e) => { console.error(e.reason); toast('A background task failed. Your progress is safe.'); });

// ===================== GEOMETRY HELPERS =====================
// Merge indexed/non-indexed BufferGeometries (position, normal, uv, color). Each part may get a color.
function mergeGeos(parts) {
  let vCount = 0, iCount = 0;
  const geos = parts.map(p => { let g = p.geo || p; if (!g.index) g = indexify(g); return { g, color: p.color, nm: p.normalMode }; });
  for (const { g } of geos) { vCount += g.attributes.position.count; iCount += g.index.count; }
  const pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), col = new Float32Array(vCount * 3);
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  let vo = 0, io = 0;
  for (const { g, color } of geos) {
    const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    for (let i = 0; i < P.count; i++) {
      pos[(vo + i) * 3] = P.getX(i); pos[(vo + i) * 3 + 1] = P.getY(i); pos[(vo + i) * 3 + 2] = P.getZ(i);
      if (Nn) { nor[(vo + i) * 3] = Nn.getX(i); nor[(vo + i) * 3 + 1] = Nn.getY(i); nor[(vo + i) * 3 + 2] = Nn.getZ(i); }
      if (U) { uv[(vo + i) * 2] = U.getX(i); uv[(vo + i) * 2 + 1] = U.getY(i); }
      if (C) { col[(vo + i) * 3] = C.getX(i); col[(vo + i) * 3 + 1] = C.getY(i); col[(vo + i) * 3 + 2] = C.getZ(i); }
      else { const c = color || _c1.set(1, 1, 1); col[(vo + i) * 3] = c.r; col[(vo + i) * 3 + 1] = c.g; col[(vo + i) * 3 + 2] = c.b; }
    }
    for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    vo += P.count; io += g.index.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
function indexify(g) { const n = g.attributes.position.count; const a = []; for (let i = 0; i < n; i++) a.push(i); g.setIndex(a); return g; }
function xf(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _m1.compose(_v1.set(x, y, z), _q1.setFromEuler(_e1.set(rx, ry, rz)), _v2.set(sx, sy, sz)); geo.applyMatrix4(_m1); return geo;
}
// displace vertices by noise along normal-ish direction (radial from origin)
function noisify(geo, amt, freq, seed = 0, flatY = 1) {
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const n = N3(x * freq + seed, z * freq + y * freq * .7 - seed) * .6 + N1(y * freq * 1.9 + seed, x * freq * 1.9) * .4;
    const l = Math.hypot(x, y, z) || 1;
    P.setXYZ(i, x + x / l * n * amt, (y + y / l * n * amt) * flatY, z + z / l * n * amt);
  }
  geo.computeVertexNormals(); return geo;
}
// Vertex colour gradient by height (fake AO) — mutates/creates color attribute
function shadeByHeight(geo, cLow, cHigh, y0, y1, noiseAmt = .08) {
  const P = geo.attributes.position; const col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const t = smoothstep(y0, y1, P.getY(i)); const n = 1 + (N3(P.getX(i) * 2.1, P.getZ(i) * 2.1 + P.getY(i)) * noiseAmt);
    col[i * 3] = lerp(cLow.r, cHigh.r, t) * n; col[i * 3 + 1] = lerp(cLow.g, cHigh.g, t) * n; col[i * 3 + 2] = lerp(cLow.b, cHigh.b, t) * n;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
}

// Procedural canvas textures
function canvasTex(w, h, draw, repeat = true, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function heightToNormalTex(w, h, hf, strength = 2) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (hf((x + 1) % w, y) - hf((x - 1 + w) % w, y)) * strength, dy = (hf(x, (y + 1) % h) - hf(x, (y - 1 + h) % h)) * strength;
    const l = Math.hypot(dx, dy, 1); const i = (y * w + x) * 4;
    img.data[i] = (-dx / l * .5 + .5) * 255; img.data[i + 1] = (-dy / l * .5 + .5) * 255; img.data[i + 2] = (1 / l * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function weld(g, tol = 1e-3) {
  const P = g.attributes.position; const map = new Map(); const pos = [], idx = [];
  for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) / tol) + '_' + Math.round(P.getY(i) / tol) + '_' + Math.round(P.getZ(i) / tol); let j = map.get(k); if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(j); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
}
const yieldFrame = () => new Promise(r => setTimeout(r, 0));
