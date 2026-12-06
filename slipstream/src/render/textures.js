// Every texture in the game is painted here with a 2D canvas: asphalt, concrete, windows,
// neon signs, smoke, glow, sky. Nothing is downloaded.

import * as THREE from '../three.js';
import { rng, makeNoise } from '../core/util.js';

const cache = new Map();

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function tex(c, { repeat = 1, srgb = true, aniso = 8, mip = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  return t;
}

function once(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

/**
 * Road surface: colour (with lane paint baked in the right places by UVs from the mesh),
 * roughness (puddles are smooth), and a bump normal map. The road mesh maps u across the road
 * (0..1) and v along it (metres / 8).
 */
export function roadTextures(kind, size = 512) {
  return once('road-' + kind + size, () => {
    const n = makeNoise(kind.length * 31 + 5);
    const r = rng(99);
    const col = canvas(size, size), rough = canvas(size, size), nrm = canvas(size, size);
    const cc = col.getContext('2d'), rc = rough.getContext('2d'), nc = nrm.getContext('2d');
    const ci = cc.createImageData(size, size), ri = rc.createImageData(size, size), ni = nc.createImageData(size, size);
    const H = new Float32Array(size * size);
    const base = kind === 'concrete' ? 74 : kind === 'touge' ? 46 : 38;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      // tileable noise: sample on a torus-ish wrap by mixing shifted copies
      const f = (a, b, s) => {
        const w0 = n.fbm(a * s, b * s, 4), w1 = n.fbm((a - 1) * s, b * s, 4), w2 = n.fbm(a * s, (b - 1) * s, 4), w3 = n.fbm((a - 1) * s, (b - 1) * s, 4);
        return w0 * (1 - a) * (1 - b) + w1 * a * (1 - b) + w2 * (1 - a) * b + w3 * a * b;
      };
      const big = f(u, v, 3);
      const fine = r();
      const grain = fine > 0.93 ? 1 : 0;
      const g = base + big * 26 + fine * 14 + grain * 18;
      // puddles: low spots of a smooth field
      const pud = Math.max(0, (0.46 - f(u, v, 2.2)) * 6);
      const i = (y * size + x) * 4;
      const tone = g * (1 - Math.min(pud, 1) * 0.35);
      ci.data[i] = tone; ci.data[i + 1] = tone * 1.0; ci.data[i + 2] = tone * 1.04; ci.data[i + 3] = 255;
      // roughness map: green channel is used by three for roughness
      const ro = Math.min(255, Math.max(18, 225 - big * 50 - Math.min(pud, 1) * 205));
      ri.data[i] = ro; ri.data[i + 1] = ro; ri.data[i + 2] = ro; ri.data[i + 3] = 255;
      H[y * size + x] = fine * 0.6 + big * 0.8 + grain * 0.6 - Math.min(pud, 1) * 0.3;
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const hx = H[y * size + ((x + 1) % size)] - H[y * size + ((x - 1 + size) % size)];
      const hy = H[((y + 1) % size) * size + x] - H[((y - 1 + size) % size) * size + x];
      ni.data[i] = 128 - hx * 70; ni.data[i + 1] = 128 - hy * 70; ni.data[i + 2] = 255; ni.data[i + 3] = 255;
    }
    cc.putImageData(ci, 0, 0); rc.putImageData(ri, 0, 0); nc.putImageData(ni, 0, 0);
    return { map: tex(col), roughnessMap: tex(rough, { srgb: false }), normalMap: tex(nrm, { srgb: false }) };
  });
}

/** Lane markings as a separate transparent strip texture (dashes along v). */
export function laneTexture() {
  return once('lane', () => {
    const c = canvas(64, 256), g = c.getContext('2d');
    g.clearRect(0, 0, 64, 256);
    g.fillStyle = '#fff';
    g.fillRect(8, 0, 48, 150);
    // worn edges
    const r = rng(3);
    for (let i = 0; i < 500; i++) { g.clearRect(8 + r() * 48, r() * 150, 2, 2); }
    return tex(c);
  });
}

export function concreteTexture(tint = 120) {
  return once('concrete' + tint, () => {
    const s = 256, c = canvas(s, s), g = c.getContext('2d');
    const r = rng(tint), n = makeNoise(tint);
    const im = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const v = tint + (n.fbm(x / 40, y / 40, 4) - 0.5) * 40 + (r() - 0.5) * 16 - (y > s - 12 ? 22 : 0);
      const i = (y * s + x) * 4; im.data[i] = v; im.data[i + 1] = v; im.data[i + 2] = v * 1.02; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // panel seams
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(0, 0, 2, s); g.fillRect(0, s / 2, s, 1);
    return tex(c);
  });
}

/** Building facade: grid of windows, some lit. Emissive map, so dark where unlit. */
export function windowTexture(seed, warm = 0.5) {
  return once('win' + seed + warm, () => {
    const s = 256, c = canvas(s, s), g = c.getContext('2d');
    const r = rng(seed);
    g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
    const cols = 8, rows = 16;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (r() > 0.42) continue;
      const w = r();
      const hue = w < warm ? `rgba(255,${190 + r() * 40 | 0},${120 + r() * 60 | 0},` : `rgba(${150 + r() * 60 | 0},${200 + r() * 40 | 0},255,`;
      g.fillStyle = hue + (0.45 + r() * 0.55) + ')';
      g.fillRect(x * (s / cols) + 4, y * (s / rows) + 3, s / cols - 8, s / rows - 6);
    }
    return tex(c);
  });
}

/** Neon sign: glowing text or shapes. Returned texture is used as an emissive map. */
export function neonTexture(text, color, seed = 1, w = 512, h = 128) {
  return once('neon' + text + color + w, () => {
    const c = canvas(w, h), g = c.getContext('2d');
    g.fillStyle = '#05050a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = color; g.lineWidth = 5;
    g.shadowColor = color; g.shadowBlur = 18;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.font = `800 ${h * 0.56}px "Saira Condensed", "Hiragino Sans", "Noto Sans JP", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText(text, w / 2, h / 2 + 4);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = color; g.globalAlpha = 0.55; g.fillRect(0, 0, w, h);
    return tex(c, { repeat: 1 });
  });
}

/** Soft round puff for smoke and glows. */
export function puffTexture() {
  return once('puff', () => {
    const s = 128, c = canvas(s, s), g = c.getContext('2d');
    const n = makeNoise(5);
    const im = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = x / s - 0.5, dy = y / s - 0.5;
      const d = Math.hypot(dx, dy) * 2;
      const fall = Math.max(0, 1 - d);
      const a = Math.pow(fall, 1.6) * (0.55 + 0.45 * n.fbm(x / 14, y / 14, 4));
      const i = (y * s + x) * 4; im.data[i] = 255; im.data[i + 1] = 255; im.data[i + 2] = 255; im.data[i + 3] = a * 255;
    }
    g.putImageData(im, 0, 0);
    return tex(c, { srgb: false });
  });
}

export function glowTexture() {
  return once('glow', () => {
    const s = 128, c = canvas(s, s), g = c.getContext('2d');
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return tex(c, { srgb: false });
  });
}

/** Long soft streak for wet-road reflections under lights. */
export function streakTexture() {
  return once('streak', () => {
    const w = 64, h = 256, c = canvas(w, h), g = c.getContext('2d');
    const im = g.createImageData(w, h);
    const n = makeNoise(11);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = Math.abs(x / w - 0.5) * 2, v = y / h;
      const a = Math.pow(Math.max(0, 1 - dx), 2.2) * Math.pow(Math.sin(v * Math.PI), 1.2) * (0.6 + 0.4 * n(x / 6, y / 3));
      const i = (y * w + x) * 4; im.data[i] = 255; im.data[i + 1] = 255; im.data[i + 2] = 255; im.data[i + 3] = a * 255;
    }
    g.putImageData(im, 0, 0);
    return tex(c, { srgb: false });
  });
}

/** Contact shadow under the car. */
export function shadowTexture() {
  return once('shadow', () => {
    const s = 128, c = canvas(s, s), g = c.getContext('2d');
    const gr = g.createRadialGradient(s / 2, s / 2, s * 0.1, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return tex(c, { srgb: false });
  });
}

/** Honeycomb grille. */
export function grilleTexture() {
  return once('grille', () => {
    const s = 128, c = canvas(s, s), g = c.getContext('2d');
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#2a2d33'; g.lineWidth = 2;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const cx = x * 16 + (y % 2) * 8, cy = y * 14;
      g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7); }
      g.closePath(); g.stroke();
    }
    return tex(c);
  });
}

/** Tyre sidewall + tread (dark rubber with subtle lettering band). */
export function tyreTexture() {
  return once('tyre', () => {
    const w = 256, h = 64, c = canvas(w, h), g = c.getContext('2d');
    g.fillStyle = '#121214'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1b1e';
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
    return tex(c);
  });
}

/** Sky dome gradient with stars and an optional glow on the horizon (city light pollution). */
export function skyTexture(top, mid, horizon, stars = 0.4, seed = 1) {
  return once('sky' + top + mid + horizon + stars, () => {
    const w = 1024, h = 512, c = canvas(w, h), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top); gr.addColorStop(0.62, mid); gr.addColorStop(0.86, horizon); gr.addColorStop(1, horizon);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 900 * stars; i++) {
      const y = r() * h * 0.6;
      const a = (1 - y / (h * 0.6)) * (0.3 + r() * 0.7);
      g.fillStyle = `rgba(255,255,255,${a})`;
      const s = r() < 0.05 ? 1.6 : 0.9;
      g.fillRect(r() * w, y, s, s);
    }
    const t = tex(c, { aniso: 1 });
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.mapping = THREE.EquirectangularReflectionMapping;
    return t;
  });
}

/** Distant mountain ridges as a transparent strip (repeats around the horizon). */
export function ridgeTexture(color, seed, rough = 1) {
  return once('ridge' + color + seed, () => {
    const w = 2048, h = 256, c = canvas(w, h), g = c.getContext('2d');
    const n = makeNoise(seed);
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) {
      const u = x / w;
      // tileable: blend the noise with its wrapped copy
      const a = n.fbm(u * 6, 0.5, 5), b = n.fbm((u - 1) * 6, 0.5, 5);
      const v = a * (1 - u) + b * u;
      g.lineTo(x, h - (0.25 + v * 0.7 * rough) * h);
    }
    g.lineTo(w, h); g.closePath(); g.fill();
    return tex(c, { aniso: 1 });
  });
}
