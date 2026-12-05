// Procedural PBR textures. Every surface gets its own colour, normal and roughness map,
// drawn into canvases at load time (no image files, no network). Sizes follow Texture quality.
import * as THREE from '../three.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Tileable value noise. Sample with x in [0, p).
export function makeNoise(seed) {
  const r = rng(seed); const perm = new Uint8Array(512); const val = new Float32Array(256);
  for (let i = 0; i < 256; i++) { perm[i] = i; val[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  function n2(x, y, p) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const a = val[perm[perm[x0] + y0]], b = val[perm[perm[x1] + y0]], c = val[perm[perm[x0] + y1]], d = val[perm[perm[x1] + y1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct, p) { let s = 0, amp = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += amp * n2(x * f, y * f, p * f); n += amp; amp *= 0.5; f *= 2; } return s / n; }
  return { n2, fbm, r };
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

let ANISO = 4;
export function setAnisotropy(a) { ANISO = a; }

function tex(c, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISO;
  return t;
}

// fn(u, v, out) writes out.r/g/b (0-1), out.h (height 0-1), out.ro (roughness 0-1), optional out.me (metal)
export function surface(size, fn, normalStrength = 2) {
  const n = size * size;
  const cc = canvas(size), cn = canvas(size), cr = canvas(size);
  const ic = cc.getContext('2d').createImageData(size, size), inm = cn.getContext('2d').createImageData(size, size), ir = cr.getContext('2d').createImageData(size, size);
  const H = new Float32Array(n); const out = { r: 0, g: 0, b: 0, h: 0, ro: 0.5, me: 0 };
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      out.h = 0.5; out.ro = 0.5; out.me = 0;
      fn(x / size, v, out);
      const i = y * size + x, k = i * 4;
      ic.data[k] = clamp(out.r, 0, 1) * 255; ic.data[k + 1] = clamp(out.g, 0, 1) * 255; ic.data[k + 2] = clamp(out.b, 0, 1) * 255; ic.data[k + 3] = 255;
      ir.data[k] = 0; ir.data[k + 1] = clamp(out.ro, 0, 1) * 255; ir.data[k + 2] = clamp(out.me, 0, 1) * 255; ir.data[k + 3] = 255;
      H[i] = out.h;
    }
  }
  const s = normalStrength * size / 256;
  for (let y = 0; y < size; y++) {
    const ym = ((y - 1 + size) % size) * size, yp = ((y + 1) % size) * size, yc = y * size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size, xp = (x + 1) % size;
      let nx = (H[yc + xm] - H[yc + xp]) * s, ny = (H[yp + x] - H[ym + x]) * s, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const k = (yc + x) * 4;
      inm.data[k] = (nx * 0.5 + 0.5) * 255; inm.data[k + 1] = (ny * 0.5 + 0.5) * 255; inm.data[k + 2] = (nz * 0.5 + 0.5) * 255; inm.data[k + 3] = 255;
    }
  }
  cc.getContext('2d').putImageData(ic, 0, 0); cn.getContext('2d').putImageData(inm, 0, 0); cr.getContext('2d').putImageData(ir, 0, 0);
  // Roughness lives in G, metalness in B (glTF convention), so one map serves both.
  return { map: tex(cc), normalMap: tex(cn, false), roughnessMap: tex(cr, false), canvas: cc };
}

// Normal map from any drawn canvas, using brightness as height.
export function normalFromCanvas(src, strength = 2, invert = false) {
  const w = src.width, h = src.height; const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const v = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; H[i] = invert ? 1 - v : v; }
  const c = canvas(w, h); const ctx = c.getContext('2d'); const o = ctx.createImageData(w, h); const s = strength * w / 256;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xm = (x - 1 + w) % w, xp = (x + 1) % w, ym = (y - 1 + h) % h, yp = (y + 1) % h;
    let nx = (H[y * w + xm] - H[y * w + xp]) * s, ny = (H[yp * w + x] - H[ym * w + x]) * s, nz = 1; const l = Math.hypot(nx, ny, nz);
    const k = (y * w + x) * 4; o.data[k] = (nx / l * 0.5 + 0.5) * 255; o.data[k + 1] = (ny / l * 0.5 + 0.5) * 255; o.data[k + 2] = (nz / l * 0.5 + 0.5) * 255; o.data[k + 3] = 255;
  }
  ctx.putImageData(o, 0, 0); return tex(c, false);
}

// ---------- Marble ----------
function marbleVein(N, u, v, freq, turb, angle) {
  const t = N.fbm(u * 4, v * 4, 5, 4);
  const a = (u * Math.cos(angle) + v * Math.sin(angle)) * freq + t * turb;
  const s = Math.abs(Math.sin(a * Math.PI));
  return Math.pow(1 - s, 7);
}

// Diagonal checker of white Carrara and black Marquina tiles with grout (Grand Entrance Hall).
export function marbleChecker(size) {
  const N = makeNoise(11), N2 = makeNoise(29); const tiles = 4;
  return surface(size, (u, v, o) => {
    const tu = u * tiles, tv = v * tiles; const ix = Math.floor(tu), iy = Math.floor(tv); const fx = tu - ix, fy = tv - iy;
    const dark = (ix + iy) % 2 === 1;
    const grout = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.008;
    const vein = marbleVein(dark ? N2 : N, u + ix * 0.137, v + iy * 0.291, 3, 5.5, 0.6 + ix * 0.3);
    const cloud = N.fbm(u * 8, v * 8, 4, 8);
    if (dark) { const c = 0.05 + cloud * 0.05; o.r = c + vein * 0.55; o.g = c + vein * 0.52; o.b = c + vein * 0.5; }
    else { const c = 0.86 + cloud * 0.1 - vein * 0.42; o.r = c; o.g = c * 0.985; o.b = c * 0.965; }
    o.ro = 0.08 + cloud * 0.08 + vein * 0.05; o.h = 0.6 - vein * 0.02;
    if (grout) { o.r = o.g = o.b = 0.32; o.ro = 0.85; o.h = 0.35; }
  }, 3);
}

export function marbleSlab(size, kind = 'white', seed = 7) {
  const N = makeNoise(seed); const tiles = 2;
  return surface(size, (u, v, o) => {
    const tu = u * tiles, tv = v * tiles; const ix = Math.floor(tu), iy = Math.floor(tv); const fx = tu - ix, fy = tv - iy;
    const grout = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.005;
    const vein = marbleVein(N, u + ix * 0.31, v + iy * 0.17, 2.2, 6.5, 0.9);
    const vein2 = marbleVein(N, v * 1.3 + 0.2, u * 1.1, 5, 3, 0.2) * 0.5;
    const cloud = N.fbm(u * 6 + 3, v * 6, 4, 6);
    if (kind === 'white') { const c = 0.9 + cloud * 0.08 - vein * 0.38 - vein2 * 0.15; o.r = c; o.g = c * 0.99; o.b = c * 0.98; }
    else if (kind === 'black') { const c = 0.03 + cloud * 0.04; o.r = c + vein * 0.62 + vein2 * 0.2; o.g = c + vein * 0.47 + vein2 * 0.15; o.b = c + vein * 0.2 + vein2 * 0.06; }
    else { const c = 0.09 + cloud * 0.09; o.r = c * 0.45 + vein * 0.2 + vein2 * 0.05; o.g = c + vein * 0.3 + vein2 * 0.08; o.b = c * 0.75 + vein * 0.22; } // green
    o.ro = 0.07 + cloud * 0.07; o.h = 0.6;
    if (grout) { o.r *= 0.5; o.g *= 0.5; o.b *= 0.5; o.ro = 0.8; o.h = 0.35; }
  }, 3);
}

// ---------- Wood ----------
export function woodPlanks(size, tone = [0.42, 0.25, 0.13], seed = 3) {
  const N = makeNoise(seed); const rows = 8; const R = rng(seed + 1);
  const offs = Array.from({ length: rows }, () => R()); const lens = Array.from({ length: rows }, () => 0.33 + R() * 0.3);
  const tint = Array.from({ length: 64 }, () => 0.82 + R() * 0.3);
  return surface(size, (u, v, o) => {
    const row = Math.floor(v * rows); const fy = v * rows - row;
    const L = lens[row]; const pu = (u + offs[row]) / L; const pi = Math.floor(pu); const fx = pu - pi;
    const seam = fy < 0.02 || fy > 0.98 || fx < 0.004 / L || fx > 1 - 0.004 / L;
    const t = tint[(row * 7 + pi * 3) & 63];
    const g = N.fbm(u * 2 + row * 0.37, v * 64, 3, 2);
    const rings = Math.sin((v * rows * 6 + g * 9 + pi * 1.7) * Math.PI) * 0.5 + 0.5;
    const fine = N.n2(u * 160, v * 8 * rows, 160) * 0.12;
    const k = (0.75 + rings * 0.2 + fine) * t;
    o.r = tone[0] * k; o.g = tone[1] * k; o.b = tone[2] * k;
    o.ro = 0.38 + rings * 0.12; o.h = 0.55 + rings * 0.03 + fine * 0.2;
    if (seam) { o.r *= 0.35; o.g *= 0.35; o.b *= 0.35; o.h = 0.3; o.ro = 0.9; }
  }, 2.5);
}

export function woodGrain(size, tone = [0.3, 0.16, 0.08], seed = 5) {
  const N = makeNoise(seed);
  return surface(size, (u, v, o) => {
    const g = N.fbm(u * 3, v * 1.5, 4, 3);
    const rings = Math.sin((u * 18 + g * 7) * Math.PI) * 0.5 + 0.5;
    const pore = N.n2(u * 200, v * 20, 200);
    const k = 0.7 + rings * 0.28 - pore * 0.1;
    o.r = tone[0] * k; o.g = tone[1] * k; o.b = tone[2] * k; o.ro = 0.3 + rings * 0.15; o.h = 0.5 + rings * 0.05 - pore * 0.04;
  }, 2);
}

// ---------- Walls ----------
export function plaster(size, col = [0.78, 0.72, 0.62], seed = 9) {
  const N = makeNoise(seed);
  return surface(size, (u, v, o) => {
    const a = N.fbm(u * 8, v * 8, 5, 8), b = N.n2(u * 64, v * 64, 64);
    const k = 0.9 + a * 0.14 + b * 0.03;
    o.r = col[0] * k; o.g = col[1] * k; o.b = col[2] * k; o.ro = 0.88; o.h = a * 0.4 + b * 0.1;
  }, 1.2);
}

export function stoneBlocks(size, col = [0.55, 0.51, 0.45], seed = 13) {
  const N = makeNoise(seed); const R = rng(seed); const rows = 6;
  const offs = Array.from({ length: rows }, () => R()); const tint = Array.from({ length: 64 }, () => 0.85 + R() * 0.25);
  return surface(size, (u, v, o) => {
    const row = Math.floor(v * rows), fy = v * rows - row; const pu = u * 3 + offs[row] * 3 + (row % 2) * 0.5; const pi = Math.floor(pu), fx = pu - pi;
    const edge = Math.min(fy, 1 - fy, fx * 0.5, (1 - fx) * 0.5);
    const mortar = edge < 0.03; const bevel = clamp(edge / 0.07, 0, 1);
    const pit = N.fbm(u * 24, v * 24, 4, 24); const big = N.fbm(u * 4, v * 4, 3, 4);
    const t = tint[(row * 5 + pi) & 63] * (0.8 + big * 0.35);
    o.r = col[0] * t; o.g = col[1] * t; o.b = col[2] * t; o.ro = 0.8 + pit * 0.15; o.h = 0.5 + bevel * 0.4 - (pit > 0.62 ? 0.15 : 0);
    if (mortar) { o.r = col[0] * 0.55; o.g = col[1] * 0.55; o.b = col[2] * 0.52; o.h = 0.1; o.ro = 0.95; }
  }, 3);
}

export function stoneTiles(size, col = [0.46, 0.44, 0.4], seed = 17) {
  const N = makeNoise(seed); const R = rng(seed); const tint = Array.from({ length: 64 }, () => 0.8 + R() * 0.3);
  return surface(size, (u, v, o) => {
    const t = 3, ix = Math.floor(u * t), iy = Math.floor(v * t), fx = u * t - ix, fy = v * t - iy; const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
    const pit = N.fbm(u * 20, v * 20, 4, 20); const k = tint[(ix * 7 + iy * 3) & 63] * (0.85 + pit * 0.3);
    o.r = col[0] * k; o.g = col[1] * k; o.b = col[2] * k; o.ro = 0.65 + pit * 0.2; o.h = 0.5 + clamp(edge / 0.04, 0, 1) * 0.3 - pit * 0.1;
    if (edge < 0.012) { o.r *= 0.4; o.g *= 0.4; o.b *= 0.4; o.h = 0.1; o.ro = 0.95; }
  }, 2.5);
}

// Red silk damask: an ornament pattern drawn with paths, silk is smoother than the ground.
export function damask(size, base = '#5a0f14', motif = '#7a1c22') {
  const c = canvas(size); const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const cell = size / 2;
  const drawMotif = (cx, cy, s) => {
    g.save(); g.translate(cx, cy); g.scale(s, s);
    g.beginPath(); g.moveTo(0, -60);
    g.bezierCurveTo(30, -40, 40, -10, 0, 0); g.bezierCurveTo(-40, -10, -30, -40, 0, -60);
    g.moveTo(0, 60); g.bezierCurveTo(30, 40, 40, 10, 0, 0); g.bezierCurveTo(-40, 10, -30, 40, 0, 60);
    g.moveTo(-55, 0); g.bezierCurveTo(-35, -25, -10, -20, 0, 0); g.bezierCurveTo(-10, 20, -35, 25, -55, 0);
    g.moveTo(55, 0); g.bezierCurveTo(35, -25, 10, -20, 0, 0); g.bezierCurveTo(10, 20, 35, 25, 55, 0);
    g.fill();
    g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -80, 6, 14, 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
  };
  g.fillStyle = motif;
  const s = size / 512;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { drawMotif(x * cell, y * cell, s * 1.6); drawMotif(x * cell + cell / 2, y * cell + cell / 2, s * 0.9); }
  // fine silk threads
  const id = g.getImageData(0, 0, size, size); const N = makeNoise(41);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = (y * size + x) * 4; const n = 0.92 + N.n2(x / size * 256, y / size * 8, 256) * 0.12; id.data[k] *= n; id.data[k + 1] *= n; id.data[k + 2] *= n; }
  g.putImageData(id, 0, 0);
  const r = canvas(size); const rg = r.getContext('2d'); rg.drawImage(c, 0, 0);
  const rd = rg.getImageData(0, 0, size, size); for (let i = 0; i < rd.data.length; i += 4) { const lum = rd.data[i]; const silk = lum > 100 ? 0.35 : 0.75; rd.data[i] = 0; rd.data[i + 1] = silk * 255; rd.data[i + 2] = 0; } rg.putImageData(rd, 0, 0);
  return { map: tex(c), normalMap: normalFromCanvas(c, 1.2), roughnessMap: tex(r, false) };
}

export function fabric(size, col = [0.1, 0.22, 0.14], seed = 21) {
  const N = makeNoise(seed);
  return surface(size, (u, v, o) => {
    const weave = (Math.sin(u * size * 0.9) * Math.sin(v * size * 0.9)) * 0.5 + 0.5; const n = N.fbm(u * 16, v * 16, 4, 16);
    const k = 0.8 + n * 0.35 + weave * 0.06; o.r = col[0] * k; o.g = col[1] * k; o.b = col[2] * k; o.ro = 0.95; o.h = weave * 0.3 + n * 0.3;
  }, 1.5);
}

// Carpet runner with gold border.
export function carpetRunner(size) {
  const w = size / 2, h = size * 2; const c = canvas(w, h); const g = c.getContext('2d');
  g.fillStyle = '#5c1016'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#b48a3c'; g.lineWidth = w * 0.03; g.strokeRect(w * 0.06, -10, w * 0.88, h + 20);
  g.lineWidth = w * 0.012; g.strokeRect(w * 0.11, -10, w * 0.78, h + 20);
  g.fillStyle = '#7d2027';
  for (let y = 0; y < 4; y++) { const cy = (y + 0.5) * h / 4; g.save(); g.translate(w / 2, cy); g.rotate(Math.PI / 4); g.fillRect(-w * 0.16, -w * 0.16, w * 0.32, w * 0.32); g.restore(); g.fillStyle = '#b48a3c'; g.beginPath(); g.arc(w / 2, cy, w * 0.04, 0, 7); g.fill(); g.fillStyle = '#7d2027'; }
  const id = g.getImageData(0, 0, w, h); const N = makeNoise(5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; const n = 0.82 + N.n2(x / w * 128, y / h * 512, 128) * 0.25; id.data[k] *= n; id.data[k + 1] *= n; id.data[k + 2] *= n; }
  g.putImageData(id, 0, 0);
  const t = tex(c, true, false); t.wrapT = THREE.RepeatWrapping;
  return { map: t, normalMap: normalFromCanvas(c, 2) };
}

export function leather(size, col = [0.22, 0.09, 0.05]) {
  const N = makeNoise(77);
  return surface(size, (u, v, o) => {
    const c = Math.abs(N.fbm(u * 40, v * 40, 3, 40) - 0.5) * 2; const big = N.fbm(u * 6, v * 6, 3, 6);
    const k = 0.75 + big * 0.4 - (c < 0.08 ? 0.2 : 0); o.r = col[0] * k; o.g = col[1] * k; o.b = col[2] * k; o.ro = 0.55 + c * 0.2; o.h = c * 0.6;
  }, 2);
}

export function brushedMetal(size, col = [0.83, 0.64, 0.33], rough = 0.3, seed = 31) {
  const N = makeNoise(seed); const R = rng(seed);
  const scratches = canvas(size); const sg = scratches.getContext('2d'); sg.fillStyle = '#000'; sg.fillRect(0, 0, size, size);
  sg.strokeStyle = 'rgba(255,255,255,0.5)'; sg.lineWidth = 1;
  for (let i = 0; i < 160; i++) { sg.beginPath(); const x = R() * size, y = R() * size, a = R() * 6.28, l = 10 + R() * 60; sg.moveTo(x, y); sg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); sg.stroke(); }
  const sd = sg.getImageData(0, 0, size, size).data;
  return surface(size, (u, v, o) => {
    const x = (u * size) | 0, y = (v * size) | 0; const s = sd[(y * size + x) * 4] / 255;
    const brush = N.n2(u * 4, v * 256, 4) * 0.08; const tarnish = N.fbm(u * 5, v * 5, 3, 5);
    const k = 0.9 + brush - tarnish * 0.18;
    o.r = col[0] * k; o.g = col[1] * k; o.b = col[2] * k; o.me = 1; o.ro = rough + tarnish * 0.2 + s * 0.15; o.h = 0.5 - s * 0.2 + brush;
  }, 1);
}

export function coffer(size) {
  const N = makeNoise(51);
  return surface(size, (u, v, o) => {
    const fx = Math.min(u, 1 - u), fy = Math.min(v, 1 - v), e = Math.min(fx, fy);
    const step = e < 0.08 ? 0.9 : e < 0.12 ? 0.7 : e < 0.16 ? 0.5 : 0.25; const n = N.fbm(u * 8, v * 8, 3, 8);
    const gold = e > 0.075 && e < 0.085; const k = 0.75 + n * 0.1;
    o.r = gold ? 0.7 : 0.8 * k; o.g = gold ? 0.55 : 0.76 * k; o.b = gold ? 0.3 : 0.68 * k; o.ro = gold ? 0.35 : 0.9; o.me = gold ? 1 : 0; o.h = step;
  }, 4);
}

// ---------- Paintings ----------
function strokes(g, w, h, R, count, alpha, len) {
  const src = g.getImageData(0, 0, w, h).data;
  for (let i = 0; i < count; i++) {
    const x = R() * w, y = R() * h; const k = ((y | 0) * w + (x | 0)) * 4;
    const j = (R() - 0.5) * 22;
    g.strokeStyle = `rgba(${clamp(src[k] + j, 0, 255) | 0},${clamp(src[k + 1] + j, 0, 255) | 0},${clamp(src[k + 2] + j, 0, 255) | 0},${alpha})`;
    g.lineWidth = 1 + R() * len * 0.25; g.lineCap = 'round';
    const a = R() * 6.28; const l = len * (0.4 + R()); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}
function varnish(g, w, h) {
  const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75);
  gr.addColorStop(0, 'rgba(255,230,170,0.05)'); gr.addColorStop(1, 'rgba(40,20,0,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

export function paintLandscape(w, h, seed) {
  const c = canvas(w, h); const g = c.getContext('2d'); const R = rng(seed);
  const hue = 20 + R() * 30; const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, `hsl(${200 + R() * 20},35%,${30 + R() * 15}%)`); sky.addColorStop(1, `hsl(${hue},55%,${65 + R() * 10}%)`); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,${235 - R() * 40},${200 - R() * 50},${0.15 + R() * 0.2})`; g.beginPath(); g.ellipse(R() * w, R() * h * 0.4, w * (0.08 + R() * 0.15), h * (0.02 + R() * 0.04), 0, 0, 7); g.fill(); }
  const sunX = w * (0.2 + R() * 0.6), sunY = h * (0.35 + R() * 0.15); const sg = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, w * 0.25); sg.addColorStop(0, 'rgba(255,240,200,0.9)'); sg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h);
  const layers = 4;
  for (let L = 0; L < layers; L++) {
    const base = h * (0.45 + L * 0.1); const t = L / layers;
    g.fillStyle = `hsl(${100 + R() * 60 - L * 15},${20 + L * 8}%,${45 - L * 9}%)`;
    g.beginPath(); g.moveTo(0, h); let y = base;
    for (let x = 0; x <= w; x += w / 40) { y += (R() - 0.5) * h * 0.05 * (1.3 - t); y = clamp(y, h * 0.3, h * 0.9); g.lineTo(x, y); }
    g.lineTo(w, h); g.fill();
  }
  // lake
  g.fillStyle = 'rgba(120,150,170,0.55)'; g.beginPath(); g.ellipse(w * (0.3 + R() * 0.4), h * 0.82, w * 0.3, h * 0.05, 0, 0, 7); g.fill();
  // trees
  for (let i = 0; i < 9; i++) { const x = R() * w, y = h * (0.65 + R() * 0.25), s = h * (0.06 + R() * 0.1); g.fillStyle = `hsl(${90 + R() * 40},30%,${14 + R() * 10}%)`; g.beginPath(); g.ellipse(x, y - s, s * 0.45, s, 0, 0, 7); g.fill(); g.fillRect(x - s * 0.05, y - s * 0.2, s * 0.1, s * 0.4); }
  strokes(g, w, h, R, w * 6, 0.5, w * 0.02); varnish(g, w, h); return c;
}

export function paintStillLife(w, h, seed) {
  const c = canvas(w, h); const g = c.getContext('2d'); const R = rng(seed);
  const bg = g.createRadialGradient(w * 0.3, h * 0.3, 0, w * 0.5, h * 0.5, w); bg.addColorStop(0, '#5a4630'); bg.addColorStop(1, '#120c07'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#3a2614'; g.fillRect(0, h * 0.68, w, h * 0.32); g.fillStyle = '#e8dcc4'; g.beginPath(); g.moveTo(w * 0.1, h * 0.68); g.lineTo(w * 0.7, h * 0.68); g.lineTo(w * 0.78, h); g.lineTo(w * 0.02, h); g.fill();
  const ball = (x, y, r, col) => { const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, '#fff8e0'); gr.addColorStop(0.2, col); gr.addColorStop(1, '#100804'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // vase
  const vx = w * 0.45; const vg = g.createLinearGradient(vx - w * 0.1, 0, vx + w * 0.1, 0); vg.addColorStop(0, '#1d2b3a'); vg.addColorStop(0.35, '#6f8fae'); vg.addColorStop(1, '#0c1218'); g.fillStyle = vg;
  g.beginPath(); g.moveTo(vx - w * 0.05, h * 0.3); g.bezierCurveTo(vx - w * 0.16, h * 0.45, vx - w * 0.12, h * 0.66, vx - w * 0.06, h * 0.7); g.lineTo(vx + w * 0.06, h * 0.7); g.bezierCurveTo(vx + w * 0.12, h * 0.66, vx + w * 0.16, h * 0.45, vx + w * 0.05, h * 0.3); g.fill();
  for (let i = 0; i < 7; i++) { g.fillStyle = `hsl(${R() * 50},70%,${40 + R() * 25}%)`; g.beginPath(); g.arc(vx + (R() - 0.5) * w * 0.3, h * (0.12 + R() * 0.15), w * 0.04, 0, 7); g.fill(); g.strokeStyle = '#2d4a1d'; g.lineWidth = 2; g.beginPath(); g.moveTo(vx, h * 0.3); g.lineTo(vx + (R() - 0.5) * w * 0.3, h * 0.2); g.stroke(); }
  ball(w * 0.2, h * 0.72, w * 0.06, '#b8401c'); ball(w * 0.28, h * 0.75, w * 0.05, '#c8a030'); ball(w * 0.66, h * 0.74, w * 0.055, '#6a8a2a'); ball(w * 0.72, h * 0.78, w * 0.045, '#8a1c3c');
  strokes(g, w, h, R, w * 6, 0.45, w * 0.018); varnish(g, w, h); return c;
}

export function paintSeascape(w, h, seed) {
  const c = canvas(w, h); const g = c.getContext('2d'); const R = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, h * 0.55); sky.addColorStop(0, '#2b3447'); sky.addColorStop(1, '#c9a77a'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(${60 + R() * 60},${60 + R() * 50},${70 + R() * 40},0.35)`; g.beginPath(); g.ellipse(R() * w, R() * h * 0.45, w * 0.15, h * 0.04, R() - 0.5, 0, 7); g.fill(); }
  const sea = g.createLinearGradient(0, h * 0.55, 0, h); sea.addColorStop(0, '#3e5560'); sea.addColorStop(1, '#0e1b22'); g.fillStyle = sea; g.fillRect(0, h * 0.55, w, h * 0.45);
  for (let i = 0; i < 160; i++) { const y = h * (0.56 + R() * 0.44); g.strokeStyle = `rgba(220,230,230,${0.1 + R() * 0.3})`; g.lineWidth = 1 + R() * 2; g.beginPath(); const x = R() * w; g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 4, x + 24 + R() * 30, y); g.stroke(); }
  const sx = w * (0.3 + R() * 0.4), sy = h * 0.6; g.fillStyle = '#1a120c'; g.beginPath(); g.moveTo(sx - w * 0.12, sy); g.lineTo(sx + w * 0.12, sy); g.lineTo(sx + w * 0.09, sy + h * 0.05); g.lineTo(sx - w * 0.1, sy + h * 0.05); g.fill();
  g.fillStyle = '#d8ccb0'; for (let m = -1; m <= 1; m++) { g.beginPath(); g.moveTo(sx + m * w * 0.06, sy - h * 0.3); g.lineTo(sx + m * w * 0.06 + w * 0.05, sy - h * 0.04); g.lineTo(sx + m * w * 0.06 - w * 0.04, sy - h * 0.05); g.fill(); }
  strokes(g, w, h, R, w * 6, 0.5, w * 0.02); varnish(g, w, h); return c;
}

export const SYMBOLS = ['sun', 'moon', 'star', 'key', 'wave', 'crown'];
export function drawSymbol(g, sym, x, y, r, col = '#d9b25a') {
  g.save(); g.translate(x, y); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = r * 0.16; g.lineCap = 'round';
  if (sym === 'sun') { g.beginPath(); g.arc(0, 0, r * 0.42, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); g.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); g.stroke(); } }
  else if (sym === 'moon') { g.beginPath(); g.arc(0, 0, r * 0.8, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(r * 0.38, -r * 0.2, r * 0.72, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  else if (sym === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, rr = i % 2 ? r * 0.38 : r * 0.92; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); }
  else if (sym === 'key') { g.beginPath(); g.arc(-r * 0.45, 0, r * 0.35, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-r * 0.1, 0); g.lineTo(r * 0.9, 0); g.moveTo(r * 0.55, 0); g.lineTo(r * 0.55, r * 0.35); g.moveTo(r * 0.8, 0); g.lineTo(r * 0.8, r * 0.3); g.stroke(); }
  else if (sym === 'wave') { for (let k = -1; k <= 1; k++) { g.beginPath(); for (let i = 0; i <= 20; i++) { const xx = -r + i / 20 * 2 * r; g.lineTo(xx, k * r * 0.45 + Math.sin(i / 20 * 6.283 * 1.5) * r * 0.18); } g.stroke(); } }
  else if (sym === 'crown') { g.beginPath(); g.moveTo(-r * 0.85, r * 0.5); g.lineTo(-r * 0.85, -r * 0.35); g.lineTo(-r * 0.42, r * 0.05); g.lineTo(0, -r * 0.6); g.lineTo(r * 0.42, r * 0.05); g.lineTo(r * 0.85, -r * 0.35); g.lineTo(r * 0.85, r * 0.5); g.closePath(); g.fill(); }
  g.restore();
}

// A queen's portrait: dark ground, gown, face, crown, and her heraldic symbol painted in the lower-right corner.
export function paintPortrait(w, h, seed, gown, symbol) {
  const c = canvas(w, h); const g = c.getContext('2d'); const R = rng(seed);
  const bg = g.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.5, h * 0.8); bg.addColorStop(0, '#3d3326'); bg.addColorStop(1, '#0b0805'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // drape
  g.fillStyle = 'rgba(90,20,24,0.6)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.3, 0); g.bezierCurveTo(w * 0.2, h * 0.3, w * 0.25, h * 0.6, w * 0.05, h); g.lineTo(0, h); g.fill();
  // gown
  const gg = g.createLinearGradient(w * 0.2, 0, w * 0.8, 0); gg.addColorStop(0, '#080606'); gg.addColorStop(0.45, gown); gg.addColorStop(1, '#050404'); g.fillStyle = gg;
  g.beginPath(); g.moveTo(w * 0.5, h * 0.42); g.bezierCurveTo(w * 0.2, h * 0.44, w * 0.12, h * 0.55, w * 0.08, h); g.lineTo(w * 0.92, h); g.bezierCurveTo(w * 0.88, h * 0.55, w * 0.8, h * 0.44, w * 0.5, h * 0.42); g.fill();
  // lace collar and pearls
  g.fillStyle = 'rgba(240,232,215,0.85)'; g.beginPath(); g.ellipse(w * 0.5, h * 0.44, w * 0.16, h * 0.03, 0, 0, 7); g.fill();
  for (let i = 0; i < 18; i++) { const a = Math.PI * (0.15 + i / 17 * 0.7); g.fillStyle = '#f4eee0'; g.beginPath(); g.arc(w * 0.5 + Math.cos(a) * w * 0.12, h * 0.46 + Math.sin(a) * h * 0.05, w * 0.008, 0, 7); g.fill(); }
  // neck and face
  const skin = `hsl(${22 + R() * 8},${35 + R() * 15}%,${62 + R() * 12}%)`;
  g.fillStyle = skin; g.fillRect(w * 0.46, h * 0.33, w * 0.08, h * 0.1);
  const fg = g.createRadialGradient(w * 0.47, h * 0.25, w * 0.01, w * 0.5, h * 0.28, w * 0.13); fg.addColorStop(0, '#fbe6d0'); fg.addColorStop(0.5, skin); fg.addColorStop(1, '#5c3a26'); g.fillStyle = fg;
  g.beginPath(); g.ellipse(w * 0.5, h * 0.27, w * 0.1, h * 0.085, 0, 0, 7); g.fill();
  // hair
  g.fillStyle = `hsl(${20 + R() * 20},${30 + R() * 30}%,${12 + R() * 25}%)`; g.beginPath(); g.ellipse(w * 0.5, h * 0.21, w * 0.12, h * 0.05, 0, Math.PI, 0); g.fill();
  g.beginPath(); g.ellipse(w * 0.4, h * 0.28, w * 0.03, h * 0.07, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * 0.6, h * 0.28, w * 0.03, h * 0.07, -0.2, 0, 7); g.fill();
  // features
  g.fillStyle = '#2a160e'; g.beginPath(); g.ellipse(w * 0.465, h * 0.265, w * 0.012, h * 0.005, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * 0.535, h * 0.265, w * 0.012, h * 0.005, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(80,40,30,0.6)'; g.lineWidth = w * 0.004; g.beginPath(); g.moveTo(w * 0.5, h * 0.27); g.lineTo(w * 0.495, h * 0.295); g.stroke();
  g.fillStyle = '#8c3a32'; g.beginPath(); g.ellipse(w * 0.5, h * 0.315, w * 0.022, h * 0.006, 0, 0, 7); g.fill();
  // crown
  g.fillStyle = '#d4a845'; g.beginPath(); g.moveTo(w * 0.42, h * 0.19); for (let i = 0; i <= 6; i++) { g.lineTo(w * (0.42 + i * 0.0267), h * (i % 2 ? 0.15 : 0.13)); } g.lineTo(w * 0.58, h * 0.19); g.closePath(); g.fill();
  for (let i = 0; i < 3; i++) { g.fillStyle = ['#b0141c', '#1e5bb0', '#0f8a4a'][i]; g.beginPath(); g.arc(w * (0.46 + i * 0.04), h * 0.175, w * 0.007, 0, 7); g.fill(); }
  strokes(g, w, h, R, w * 7, 0.42, w * 0.014);
  // heraldic symbol, painted after the strokes so it stays crisp
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(w * 0.84, h * 0.88, w * 0.085, 0, 7); g.fill();
  drawSymbol(g, symbol, w * 0.84, h * 0.88, w * 0.065);
  varnish(g, w, h); return c;
}

export function canvasWeave(size) {
  return surface(size, (u, v, o) => { const a = Math.sin(u * size * 1.4) * 0.5 + 0.5, b = Math.sin(v * size * 1.4) * 0.5 + 0.5; o.r = o.g = o.b = 1; o.h = a * 0.5 + b * 0.5; o.ro = 0.7; }, 0.8).normalMap;
}

// Antique map for the Archivist's cabinet clue. The river mouth is marked with the right drawer numeral.
export function antiqueMap(size, answer, decoys) {
  const w = size, h = Math.round(size * 0.7); const c = canvas(w, h); const g = c.getContext('2d'); const R = rng(91); const N = makeNoise(92);
  const id = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = N.fbm(x / w * 6, y / h * 6, 4, 6); const k = (y * w + x) * 4; const e = Math.min(x, w - x, y, h - y) / (w * 0.08); const burn = clamp(1 - e, 0, 1); id.data[k] = (222 - n * 40 - burn * 90); id.data[k + 1] = (200 - n * 45 - burn * 100); id.data[k + 2] = (150 - n * 50 - burn * 90); id.data[k + 3] = 255; }
  g.putImageData(id, 0, 0);
  // sea on the right
  const coast = []; for (let i = 0; i <= 30; i++) { const y = i / 30 * h; coast.push([w * (0.72 + Math.sin(i * 0.7) * 0.03 + (R() - 0.5) * 0.03), y]); }
  g.fillStyle = 'rgba(90,110,120,0.35)'; g.beginPath(); g.moveTo(w, 0); coast.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(w, h); g.fill();
  g.strokeStyle = '#4a3220'; g.lineWidth = w * 0.004; g.beginPath(); coast.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  g.strokeStyle = 'rgba(74,50,32,0.35)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); coast.forEach(([x, y], k) => k ? g.lineTo(x + (i + 1) * w * 0.012, y) : g.moveTo(x + (i + 1) * w * 0.012, y)); g.stroke(); }
  // river from the mountains to the sea
  const mouthY = h * 0.55; const mouthX = coast[Math.round(mouthY / h * 30)][0];
  const river = []; for (let i = 0; i <= 40; i++) { const t = i / 40; river.push([w * 0.1 + t * (mouthX - w * 0.1), h * 0.2 + t * (mouthY - h * 0.2) + Math.sin(t * 12) * h * 0.06]); }
  g.strokeStyle = '#3d5a68'; g.lineWidth = w * 0.007; g.beginPath(); river.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  // mountains, forests, town
  g.fillStyle = '#5a3e26'; for (let i = 0; i < 7; i++) { const x = w * (0.05 + R() * 0.25), y = h * (0.08 + R() * 0.18); g.beginPath(); g.moveTo(x - w * 0.025, y + h * 0.03); g.lineTo(x, y - h * 0.03); g.lineTo(x + w * 0.025, y + h * 0.03); g.fill(); }
  for (let i = 0; i < 30; i++) { const x = w * (0.1 + R() * 0.5), y = h * (0.6 + R() * 0.32); g.beginPath(); g.arc(x, y, w * 0.006, 0, 7); g.fill(); }
  g.font = `italic ${w * 0.04}px Georgia, serif`; g.fillStyle = '#3c2614'; g.textAlign = 'center'; g.fillText('Carta Meridiana', w * 0.36, h * 0.09);
  // compass rose
  g.save(); g.translate(w * 0.88, h * 0.15); g.strokeStyle = '#3c2614'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, w * 0.05, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -w * (i % 2 ? 0.035 : 0.06)); g.stroke(); } g.font = `${w * 0.025}px Georgia`; g.fillStyle = '#3c2614'; g.fillText('N', 0, -w * 0.065); g.restore();
  // numerals: decoys along the river, the answer at its mouth
  const mark = (x, y, txt) => { g.fillStyle = '#7a1c14'; g.beginPath(); g.arc(x, y, w * 0.009, 0, 7); g.fill(); g.font = `bold ${w * 0.03}px Georgia, serif`; g.fillStyle = '#2a1408'; g.fillText(txt, x, y - w * 0.018); };
  const spots = [river[8], river[20], river[30]]; decoys.forEach((d, i) => mark(spots[i][0], spots[i][1], d));
  mark(mouthX - w * 0.01, mouthY, answer);
  mark(w * 0.2, h * 0.75, decoys[0] === 'II' ? 'IV' : 'II');
  return tex(c, true, false);
}

export function nightSky(w, h) {
  const c = canvas(w, h); const g = c.getContext('2d'); const R = rng(4);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#02040c'); gr.addColorStop(0.7, '#0b1830'); gr.addColorStop(1, '#22324a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + R() * 0.8})`; g.fillRect(R() * w, R() * h * 0.8, R() < 0.1 ? 2 : 1, 1); }
  const mx = w * 0.7, my = h * 0.25; const mg = g.createRadialGradient(mx, my, 0, mx, my, w * 0.25); mg.addColorStop(0, 'rgba(200,215,255,0.5)'); mg.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = mg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e6ecff'; g.beginPath(); g.arc(mx, my, w * 0.045, 0, 7); g.fill();
  for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(60,70,95,0.35)'; g.beginPath(); g.ellipse(R() * w, h * (0.3 + R() * 0.4), w * 0.3, h * 0.03, 0, 0, 7); g.fill(); }
  // skyline of trees
  g.fillStyle = '#03060a'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, h * 0.86 - R() * h * 0.08); g.lineTo(w, h); g.fill();
  return tex(c, true, false);
}

export function softGradient(size = 128) {
  const c = canvas(size); const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, size); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  // fade the sides too
  const id = g.getImageData(0, 0, size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = (y * size + x) * 4 + 3; const s = Math.sin(x / (size - 1) * Math.PI); id.data[k] *= s * s; } g.putImageData(id, 0, 0);
  return tex(c, false, false);
}

export function glow(size = 64) {
  const c = canvas(size); const g = c.getContext('2d'); const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return tex(c, false, false);
}

// Engraved brass plaque / carved sign text.
export function textPlate(lines, { w = 512, h = 256, bg = '#8a6a32', ink = '#2a1a08', font = 'Marcellus, Georgia, serif', title = true } = {}) {
  const c = canvas(w, h); const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, bg); gr.addColorStop(0.5, '#c9a45c'); gr.addColorStop(1, bg); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(40,25,5,0.6)'; g.lineWidth = w * 0.012; g.strokeRect(w * 0.03, h * 0.06, w * 0.94, h * 0.88);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = lines.length; lines.forEach((l, i) => { const big = title && i === 0; g.font = `${big ? h * 0.2 : h * 0.12}px ${font}`; g.fillText(l, w / 2, h * (0.5 + (i - (n - 1) / 2) * (n > 3 ? 0.17 : 0.22)), w * 0.9); });
  return { map: tex(c, true, false), normalMap: normalFromCanvas(c, 1.5, true) };
}

export function screenStatic(w = 128, h = 96) {
  const c = canvas(w, h); const g = c.getContext('2d'); const R = rng(8);
  g.fillStyle = '#0a1a14'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(120,255,190,0.5)'; g.strokeRect(4 + (i % 3) * 41, 4 + Math.floor(i / 3) * 45, 38, 42); g.fillStyle = 'rgba(120,255,190,0.12)'; g.fillRect(6 + (i % 3) * 41, 6 + Math.floor(i / 3) * 45, 34, 38); }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(150,255,200,${R() * 0.25})`; g.fillRect(R() * w, R() * h, 1, 1); }
  return tex(c, true, false);
}
