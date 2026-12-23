// Every surface texture in the game, painted by code when the game starts.
import * as THREE from 'three';
import { fbm, vnoise, h2, rng, clamp, lerp, smooth } from './util.js';

let aniso = 4;
export const setAniso = a => { aniso = a; };
const cache = {};
const once = (k, f) => () => cache[k] || (cache[k] = f());
function finish(t, srgb) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
function px(n, f, srgb) { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = f(x / n, y / n, x, y), i = (y * n + x) * 4; d[i] = clamp(c[0], 0, 255); d[i + 1] = clamp(c[1], 0, 255); d[i + 2] = clamp(c[2], 0, 255); d[i + 3] = c[3] === undefined ? 255 : clamp(c[3], 0, 255); } return finish(new THREE.DataTexture(d, n, n), srgb); }
// Builds a colour map and a matching normal map from one function returning {h, c}
function pair(n, f, str) {
  const H = new Float32Array(n * n), d = new Uint8Array(n * n * 4), m = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = f(x / n, y / n), i = y * n + x; H[i] = r[0]; for (let k = 0; k < 3; k++) d[i * 4 + k] = clamp(r[1 + k], 0, 255); d[i * 4 + 3] = 255; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], b = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x], nx = -a * str, ny = -b * str, l = Math.hypot(nx, ny, 1), i = (y * n + x) * 4; m[i] = (nx / l * .5 + .5) * 255; m[i + 1] = (ny / l * .5 + .5) * 255; m[i + 2] = (1 / l * .5 + .5) * 255; m[i + 3] = 255; }
  return { map: finish(new THREE.DataTexture(d, n, n), true), normalMap: finish(new THREE.DataTexture(m, n, n)) };
}
function canvas(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = finish(new THREE.CanvasTexture(c), o.srgb !== false); if (o.clamp) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }

export const furTexture = once('fur', () => px(256, (u, v) => {
  const w = fbm(u * 5, v * 5, 2, 5) * .16;
  const fur = .5 + (vnoise((u + w) * 64, v * 9, 64) - .5) * .6 + (vnoise((u + w) * 128, v * 16 + 5, 128) - .5) * .5;
  const row = v * 12, r = Math.floor(row), cx = u * 8 + (r % 2) * .5, k = cx - Math.floor(cx) - .5, y = row - r;
  const edge = y - (1 - k * k * 2.6); const feather = .62 + (edge > 0 ? -.35 : 0) + (y - .5) * .25 - Math.abs(k) * .12 + (vnoise(u * 160, v * 40, 160) - .5) * .12;
  const cloth = .5 + (Math.sin(u * 256 * Math.PI) * .5 + Math.sin(v * 256 * Math.PI) * .5) * .12 + (fbm(u * 9, v * 9, 3, 9) - .5) * .7;
  return [fur * 255, feather * 255, cloth * 255];
}));
export const grassTex = once('grass', () => canvas(512, 512, (g, n) => {
  g.fillStyle = '#56682c'; g.fillRect(0, 0, n, n); const r = rng(5);
  for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, s = 20 + r() * 60; for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) { if (x + a < -s || x + a > n + s || y + b < -s || y + b > n + s) continue; const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, s), c = r() < .5 ? '60,86,26' : '104,128,46'; q.addColorStop(0, `rgba(${c},.35)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + a - s, y + b - s, s * 2, s * 2); } }
  g.lineCap = 'round';
  for (let i = 0; i < 11000; i++) { const x = r() * n, y = r() * n, a = r() * 6.28, l = 6 + r() * 13, t = i / 11000, lum = 26 + t * 26 + r() * 9; g.strokeStyle = `hsla(${72 + r() * 22},${32 + r() * 18}%,${lum}%,.85)`; g.lineWidth = 1 + r() * 1.3;
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l; for (const p of [-n, 0, n]) for (const q of [-n, 0, n]) { if (x + p < -20 || x + p > n + 20 || y + q < -20 || y + q > n + 20) continue; g.beginPath(); g.moveTo(x + p, y + q); g.quadraticCurveTo(x + p + dx * .6 - dy * .2, y + q + dy * .6 + dx * .2, x + p + dx, y + q + dy); g.stroke(); } }
}));
export const dirtTex = once('dirt', () => pair(512, (u, v) => {
  const a = fbm(u * 6, v * 6, 6, 6), b = fbm(u * 28 + 3, v * 28, 3, 28); let peb = 0, ps = 0;
  const X = u * 34, Y = v * 34, cx = Math.floor(X), cy = Math.floor(Y);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const p = (cx + i + 34) % 34, q = (cy + j + 34) % 34; if (h2(p + 7, q) < .5 + fbm(p / 34 * 4, q / 34 * 4, 2, 4) * .6) continue; const rr = .1 + h2(p, q + 9) ** 3 * .4, d = Math.hypot(cx + i + h2(p, q) - X, (cy + j + h2(p + 3, q + 5) - Y) * 1.25) / rr; if (d < 1) { peb = Math.max(peb, Math.sqrt(1 - d * d)); ps = h2(p + 1, q + 1); } }
  const l = .72 + a * .42 + (b - .5) * .3; return [a * .5 + b * .16 + peb * .22, lerp(142 * l, 152 * (.8 + ps * .4), smooth(0, .3, peb) * .7), lerp(114 * l, 140 * (.8 + ps * .4), smooth(0, .3, peb) * .7), lerp(84 * l, 122 * (.8 + ps * .4), smooth(0, .3, peb) * .7)];
}, 5));
export const rockTex = once('rock', () => pair(256, (u, v) => { const a = fbm(u * 5, v * 9, 6, 5), c = Math.abs(fbm(u * 4 + 9, v * 4, 4, 4) - .5) * 2, l = .66 + a * .5 + Math.min(.2, c); return [a + Math.min(.12, c) * 1.5, 134 * l, 126 * l, 114 * l]; }, 4));
export const soilTex = once('soil', () => pair(256, (u, v) => { const a = fbm(u * 14, v * 14, 4, 14), b = fbm(u * 5, v * 5, 3, 5), l = .55 + a * .7 + (b - .5) * .3; return [a, 104 * l, 70 * l, 45 * l]; }, 4));
export const plankTex = once('plank', () => pair(512, (u, v) => { // grey boards, tinted by paint
  const nB = 6, x = u * nB, b = Math.floor(x), k = x - b, s = h2(b, 3), gr = fbm(u * 60 + s * 40, v * 3 + s * 9, 3), fine = vnoise(u * 230, v * 6 + s * 30);
  const gap = smooth(.0, .035, k) * smooth(1, .965, k), knotY = h2(b, 8), kd = Math.hypot((k - .3 - s * .4) * 1.2, (v - knotY) * 7), knot = smooth(.16, .02, kd), ring = Math.sin(kd * 46) * smooth(.5, .1, kd) * .06;
  const wear = smooth(.62, .8, fbm(u * 9 + 4, v * 5, 4)), l = (.72 + s * .16 + (gr - .5) * .42 + (fine - .5) * .16 + ring) * (.38 + .62 * gap) * (1 - knot * .45) * (1 - wear * .14);
  return [gap * .55 + gr * .28 + fine * .08 - knot * .1, 255 * l, 252 * l, 246 * l];
}, 4));
export const shingleTex = once('shingle', () => pair(512, (u, v) => {
  const rows = 8, y = v * rows, r = Math.floor(y), k = y - r, X = u * 8 + (r % 2) * .5, c = Math.floor(X), q = X - c, s = h2(((c % 8) + 8) % 8, r + 3), low = .02 + h2(c & 7, r + 11) * .1;
  const gap = smooth(0, .05, q) * smooth(1, .95, q), lip = smooth(low, low + .05, k), g = fbm(u * 50, v * 12, 3, 50), l = (.6 + s * .42 + (g - .5) * .4) * (.45 + .55 * gap) * (.5 + .5 * lip) * (1.08 - k * .3);
  return [(1 - k) * .7 * lip + gap * .2 + g * .12 + s * .1, 250 * l, 246 * l, 240 * l];
}, 5));
export const stoneTex = once('stone', () => pair(512, (u, v) => {
  const n = 7, X = u * n, Y = v * n * 1.5, cx = Math.floor(X), cy = Math.floor(Y), ny = Math.round(n * 1.5 / 1) | 1; let a = 9, b = 9, id = 0; const P = 7, Q = 10.5;
  const V = v * 10, vy = Math.floor(V);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const p = ((cx + i) % P + P) % P, q = ((vy + j) % 10 + 10) % 10, d = Math.hypot(cx + i + .15 + .7 * h2(p, q) - X, (vy + j + .15 + .7 * h2(p + 40, q) - V) * .8); if (d < a) { b = a; a = d; id = h2(p + 9, q + 3); } else if (d < b) b = d; }
  const m = smooth(.03, .16, b - a), g = fbm(u * 24, v * 24, 4, 24), l = (.62 + id * .36 + (g - .5) * .45) * (.55 + .45 * m), t = h2(id * 999, 4) * 20; return [m * .7 + g * .25, 206 * l + t * .3, 198 * l, 184 * l - t * .3];
}, 5));
export const brickTex = once('brick', () => pair(512, (u, v) => {
  const rows = 16, y = v * rows, r = Math.floor(y), k = y - r, X = u * 8 + (r % 2) * .5, c = Math.floor(X), q = X - c, s = h2(((c % 8) + 8) % 8, r + 5), g = fbm(u * 40, v * 40, 3, 40), m = smooth(.03, .07, q) * smooth(1, .96, q) * smooth(.06, .15, k) * smooth(1, .9, k), l = .68 + s * .34 + (g - .5) * .4;
  return [m * .6 + g * .2, lerp(206 * (.85 + g * .3), 250 * l, m), lerp(200 * (.85 + g * .3), 246 * l * (.94 + s * .1), m), lerp(188 * (.85 + g * .3), 240 * l * (.9 + s * .14), m)];
}, 4));
export const metalTex = once('metal', () => pair(256, (u, v) => { const s = Math.sin(u * 16 * Math.PI * 2), d = fbm(u * 6, v * 3, 4, 6), rust = smooth(.6, .78, fbm(u * 5 + 3, v * 4, 5, 5)), l = .84 + d * .22 + s * .05; return [s * .5 + .5, lerp(236 * l, 176, rust * .45), lerp(240 * l, 128, rust * .5), lerp(242 * l, 96, rust * .55)]; }, 3));
export const hayTex = once('hay', () => canvas(256, 256, (g, n) => { g.fillStyle = '#a8812f'; g.fillRect(0, 0, n, n); const r = rng(8); for (let i = 0; i < 4200; i++) { const x = r() * n, y = r() * n, a = (r() - .5) * 1.1 + (r() < .2 ? 1.5 : 0), l = 10 + r() * 26; g.strokeStyle = `hsl(${40 + r() * 10},${55 + r() * 20}%,${38 + r() * 34}%)`; g.lineWidth = .8 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }));
export const barkTex = kind => once('bark' + kind, () => pair(256, (u, v) => {
  if (kind === 'birch') { const l = .9 + (fbm(u * 8, v * 30, 3, 8) - .5) * .3, k = smooth(.66, .72, fbm(u * 3, v * 26, 3, 3)); return [1 - k, lerp(236 * l, 52, k), lerp(230 * l, 48, k), lerp(218 * l, 44, k)]; }
  const w = fbm(u * 4, v * 4, 3, 4) * .5, r = Math.abs(fbm(u * 14 + w, v * 3, 3, 14) - .5) * 2, g = fbm(u * 40, v * 20, 3, 40), l = .5 + r * 1.1 + (g - .5) * .4, c = kind === 'pine' ? [124, 84, 58] : [112, 92, 72]; return [r * 1.3 + g * .2, c[0] * l, c[1] * l, c[2] * l];
}, 6))();
function leaf(g, x, y, a, l, w, fill, vein) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -w, l * .75, -w * .8, l, 0); g.bezierCurveTo(l * .75, w * .8, l * .25, w, 0, 0); g.fillStyle = fill; g.fill(); if (vein) { g.strokeStyle = vein; g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .92, 0); g.stroke(); } g.restore(); }
export const leafTex = kind => once('leaf' + kind, () => canvas(256, 256, (g, n) => {
  const r = rng(kind.length * 7 + kind.charCodeAt(0)), c = n / 2;
  if (kind === 'pine') { for (let b = 0; b < 5; b++) { const a = -1.57 + (b - 2) * .5, L = 118 - Math.abs(b - 2) * 16, bx = c, by = n - 8; for (let i = 0; i < 170; i++) { const t = i / 170, px = bx + Math.cos(a) * L * t * 1.95, py = by + Math.sin(a) * L * t * 1.95; for (const s of [-1, 1]) { const q = a + s * (.75 + r() * .35), l = (1 - t * .55) * (20 + r() * 9); g.strokeStyle = `hsl(${96 + r() * 26},${30 + r() * 14}%,${22 + t * 16 + r() * 10}%)`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(q) * l, py + Math.sin(q) * l); g.stroke(); } } } return; }
  const N = { oak: 190, birch: 210, apple: 170, poplar: 200, bush: 200 }[kind] || 180, hue = { oak: 86, birch: 78, apple: 90, poplar: 82, bush: 96 }[kind] || 88;
  g.strokeStyle = '#4b3a26'; for (let i = 0; i < 7; i++) { const a = r() * 6.28; g.lineWidth = 2; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * 80, c + Math.sin(a) * 80); g.stroke(); }
  for (let i = 0; i < N; i++) { const t = i / N, a = r() * 6.28, d = Math.sqrt(r()) * 96 * (1 - t * .12), x = c + Math.cos(a) * d, y = c + Math.sin(a) * d, L = 15 + r() * 13, lum = 17 + t * 21 + r() * 7; leaf(g, x, y, a + (r() - .5) * 2.2, L, L * .34, `hsl(${hue + (r() - .5) * 18},${44 + r() * 14}%,${lum}%)`, `hsla(${hue},40%,${lum + 12}%,.6)`); }
}, { clamp: true }))();
export const flowerTex = once('flower', () => canvas(512, 128, (g) => { // four meadow flowers
  const st = (x, h) => { g.strokeStyle = '#5d7d2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 5, 100, x, h); g.stroke(); leaf(g, x + 2, 112, -.7, 26, 6, '#5f8230'); leaf(g, x, 100, -2.5, 24, 6, '#6b8f38'); };
  const pet = (x, y, n, l, w, c, m, mr) => { for (let i = 0; i < n; i++) leaf(g, x, y, i / n * 6.283, l, w, i % 2 ? c[0] : c[1]); g.fillStyle = m; g.beginPath(); g.arc(x, y, mr, 0, 7); g.fill(); };
  st(64, 40); pet(64, 38, 13, 27, 5, ['#fff', '#ebe8e0'], '#f0b429', 8); st(192, 44); pet(192, 42, 5, 26, 14, ['#e2412f', '#c92f24'], '#2a1614', 8);
  st(320, 36); for (let i = 0; i < 34; i++) { const t = i / 34; leaf(g, 320 + Math.sin(i * 2.4) * 8 * (1 - t), 76 - t * 62, i * 2.4, 11, 5, i % 2 ? '#7a63c9' : '#9b83e0'); }
  st(448, 46); pet(448, 44, 6, 23, 12, ['#f7c933', '#eab021'], '#b9791a', 7);
}, { clamp: true }));
export const waterNormal = once('water', () => { const n = 256, H = (u, v) => fbm(u * 6, v * 6, 4, 6) + .5 * fbm(u * 12 + 3, v * 12, 3, 12); return pair(n, (u, v) => [H(u, v), 0, 0, 0], 9).normalMap; });
export const glowTex = once('glow', () => canvas(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, { clamp: true }));
