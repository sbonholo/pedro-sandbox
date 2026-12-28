// Shared helpers for Pedro's games: 3D stage, tweens, sound, save, particles, UI.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };

export const $ = (s, p = document) => p.querySelector(s);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(Math.floor(n)));
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const ease = {
  lin: (t) => t, out: (t) => 1 - (1 - t) ** 3, in: (t) => t ** 3,
  io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  elastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * 2.0944) + 1),
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};

// ---------- tweens ----------
const tweens = [];
export function tween(dur, fn, { e = ease.out, delay = 0 } = {}) {
  return new Promise((res) => tweens.push({ t: -delay, dur: Math.max(dur, 0.0001), fn, e, res }));
}
export const wait = (s) => tween(s, () => {});
export function stepTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; w.t += dt; if (w.t < 0) continue;
    const k = Math.min(1, w.t / w.dur);
    try { w.fn(w.e(k), k); } catch (err) { console.error(err); }
    if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.res(); }
  }
}
export const clearTweens = () => { tweens.length = 0; };

// ---------- save ----------
export function store(key, def) {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { d = {}; }
  const hot = (typeof window !== 'undefined' && window.claude && window.claude.hot && window.claude.hot.data) || null;
  const s = Object.assign({}, def, d, hot && hot[key] ? hot[key] : {});
  Object.defineProperty(s, 'save', { enumerable: false, value: () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* private mode */ } } });
  try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ [key]: JSON.parse(JSON.stringify(s)) })); } catch (e) { /* no hot reload */ }
  return s;
}
export function boot(start) {
  const go = () => { try { start(); } catch (e) { console.error(e); oops(); } };
  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(go); else go();
}

// ---------- UI ----------
export function el(tag, cls = '', html = '', parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
let toastEl, toastT;
export function toast(msg, ms = 2200) {
  if (!toastEl) toastEl = el('div', 'toast', '', document.body);
  toastEl.textContent = msg; toastEl.hidden = false; toastEl.style.animation = 'none'; void toastEl.offsetWidth; toastEl.style.animation = '';
  clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, ms);
}
let oopsShown = false;
export function oops() { if (oopsShown) return; oopsShown = true; toast('Oops, a little hiccup. If the game looks stuck, reload the page.', 5000); setTimeout(() => { oopsShown = false; }, 8000); }
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => { console.error('game error', e.message); oops(); });
  window.addEventListener('unhandledrejection', (e) => { console.error('game error', e.reason); oops(); });
}
export function floatText(x, y, text, color = '#fff', size = 22) {
  const f = el('div', 'float', '', document.body); f.textContent = text; f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.color = color; f.style.fontSize = size + 'px';
  setTimeout(() => f.remove(), 1000);
}
const v3 = new THREE.Vector3();
export function toScreen(p, camera) { v3.copy(p).project(camera); return { x: (v3.x * 0.5 + 0.5) * innerWidth, y: (-v3.y * 0.5 + 0.5) * innerHeight }; }
export function modal(html, cls = '') {
  const m = el('div', 'modal', `<div class="card ${cls}">${html}</div>`, document.body);
  m.close = () => m.remove();
  return m;
}
const svg = (d, o = '') => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ${o}>${d}</svg>`;
export const I = {
  sound: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'),
  mute: svg('<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  pause: svg('<path d="M8 5v14M16 5v14"/>'), play: svg('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'),
  undo: svg('<path d="M9 13L4 8l5-5"/><path d="M4 8h10a6 6 0 010 12h-3"/>'),
  redo: svg('<path d="M4 4v6h6"/><path d="M4.5 10a8 8 0 111.6 6.5"/>'),
  home: svg('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
  book: svg('<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>'),
  shop: svg('<path d="M4 8h16l-1.5 11h-13z"/><path d="M8 8a4 4 0 018 0"/>'),
  bulb: svg('<path d="M9 18h6M10 21h4M8 14a6 6 0 118 0c-.8.8-1 1.5-1 2H9c0-.5-.2-1.2-1-2z"/>'),
  left: svg('<path d="M15 5l-7 7 7 7"/>'), right: svg('<path d="M9 5l7 7-7 7"/>'), up: svg('<path d="M5 15l7-7 7 7"/>'),
  star: svg('<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z" fill="currentColor"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  heart: svg('<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z" fill="currentColor"/>'),
  map: svg('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),
};
export const coin = '<i class="coin"></i>';

// ---------- sound ----------
let ac, muted = false;
try { muted = localStorage.getItem('pedro-mute') === '1'; } catch (e) { /* ignore */ }
const unlock = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended' && !document.hidden) ac.resume(); } catch (e) { /* no audio */ } };
if (typeof window !== 'undefined') {
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  document.addEventListener('visibilitychange', () => { try { if (ac) document.hidden ? ac.suspend() : ac.resume(); } catch (e) { /* ignore */ } });
}
export function beep(f = 440, d = 0.12, type = 'sine', v = 0.12, slide = 0, delay = 0) {
  if (!ac || muted || document.hidden) return;
  try {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { /* ignore */ }
}
let noiseBuf;
export function noise(d = 0.2, v = 0.15, freq = 900, delay = 0) {
  if (!ac || muted || document.hidden) return;
  try {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * 0.5, d + 0.05);
  } catch (e) { /* ignore */ }
}
export const chord = (fs, d = 0.3, type = 'triangle', v = 0.09, gap = 0.07) => fs.forEach((f, i) => beep(f, d, type, v, 0, i * gap));
export const sfx = {
  tap: () => beep(520, 0.06, 'triangle', 0.08), coin: (i = 0) => beep(880 * 2 ** (Math.min(i, 14) / 12), 0.1, 'square', 0.05),
  win: () => chord([523, 659, 784, 1047], 0.35), lose: () => chord([392, 330, 262], 0.4, 'sawtooth', 0.06, 0.12),
  pop: () => beep(300, 0.09, 'sine', 0.14, 500), thud: () => noise(0.18, 0.25, 300), whoosh: () => noise(0.25, 0.1, 1800),
  bad: () => beep(160, 0.18, 'sawtooth', 0.09, -60), splash: () => noise(0.4, 0.2, 2500),
};
export function soundBtn(parent) {
  const b = el('button', 'btn ico alt', muted ? I.mute : I.sound, parent); b.id = 'btn-sound'; b.setAttribute('aria-label', 'Sound');
  b.onclick = () => { muted = !muted; try { localStorage.setItem('pedro-mute', muted ? '1' : '0'); } catch (e) { /* ignore */ } b.innerHTML = muted ? I.mute : I.sound; if (!muted) sfx.tap(); };
  return b;
}

// ---------- loop ----------
export function loop(fn) {
  let last = 0;
  const f = (t) => {
    requestAnimationFrame(f);
    if (document.hidden) { last = t; return; }
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    try { stepTweens(dt); fn(dt, t / 1000); } catch (e) { console.error(e); oops(); }
  };
  requestAnimationFrame(f);
}

// ---------- 3D ----------
export function stage({ fov = 45, near = 0.1, far = 600, shadows = true, exposure = 1.05 } = {}) {
  const canvas = document.createElement('canvas'); canvas.id = 'gl'; document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  const S = { renderer, scene, camera, canvas, w: 1, h: 1, onResize: null };
  S.fit = () => { S.w = innerWidth || 1; S.h = innerHeight || 1; renderer.setSize(S.w, S.h, false); camera.aspect = S.w / S.h; camera.updateProjectionMatrix(); if (S.onResize) S.onResize(S.w, S.h); };
  addEventListener('resize', S.fit); S.fit();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); toast('Graphics paused. Reload the page if it does not come back.', 5000); });
  return S;
}
export function gradTex(stops, h = 256) {
  const c = document.createElement('canvas'); c.width = 4; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h);
  stops.forEach(([p, col]) => g.addColorStop(p, col)); x.fillStyle = g; x.fillRect(0, 0, 4, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function dotTex(size = 64, soft = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, '#fff'); g.addColorStop(soft ? 0.4 : 0.85, soft ? 'rgba(255,255,255,.6)' : '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
export function lights(scene, { sun = [6, 12, 8], sky = 0xffffff, ground = 0x8899aa, hemi = 0.9, power = 2.2, size = 14, color = 0xfff2dd, map = 1024 } = {}) {
  const h = new THREE.HemisphereLight(sky, ground, hemi); scene.add(h);
  const d = new THREE.DirectionalLight(color, power); d.position.set(...sun); d.castShadow = true;
  d.shadow.mapSize.set(map, map); const c = d.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 0.5; c.far = 80; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03;
  scene.add(d); scene.add(d.target); return { hemi: h, sun: d };
}
export const G = {
  sph: (r = 1, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h), box: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d),
  rbox: (w = 1, h = 1, d = 1, r = 0.1, s = 3) => new RoundedBoxGeometry(w, h, d, s, r),
  cyl: (rt = 1, rb = 1, h = 1, s = 18) => new THREE.CylinderGeometry(rt, rb, h, s), cone: (r = 1, h = 1, s = 16) => new THREE.ConeGeometry(r, h, s),
  tor: (r = 1, t = 0.3, a = 10, b = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc), ico: (r = 1, d = 0) => new THREE.IcosahedronGeometry(r, d),
  cap: (r = 0.5, l = 1, a = 6, b = 14) => new THREE.CapsuleGeometry(r, l, a, b),
};
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3();
// parts: [geometry, color, position?, rotation?, scale?] -> one geometry with vertex colours (one draw call)
export function bake(parts) {
  const gs = parts.map(([g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    const sc = typeof s === 'number' ? [s, s, s] : s;
    g.applyMatrix4(m4.compose(p4.set(...p), q4.setFromEuler(e4.set(...r)), s4.set(...sc)));
    const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    return g;
  });
  return mergeGeometries(gs);
}
export const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, ...o });
const sharedMat = vmat();
export function model(parts, o) { const m = new THREE.Mesh(bake(parts), o ? vmat(o) : sharedMat); m.castShadow = true; m.receiveShadow = true; return m; }
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...o });
export function mesh(g, m, pos, parent) { const x = new THREE.Mesh(g, typeof m === 'number' ? mat(m) : m); x.castShadow = x.receiveShadow = true; if (pos) x.position.set(...pos); if (parent) parent.add(x); return x; }

// particles: instanced little shapes with gravity
export class Burst {
  constructor(scene, n = 260, geo = G.ico(0.5, 0), o = {}) {
    this.n = n; this.m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: !!o.transparent, opacity: o.opacity || 1, depthWrite: !o.transparent, fog: false }), n);
    this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.p = []; for (let i = 0; i < n; i++) { this.p.push({ life: 0 }); this.m.setMatrixAt(i, m4.makeScale(0, 0, 0)); this.m.setColorAt(i, new THREE.Color(1, 1, 1)); }
    this.i = 0; this.c = new THREE.Color(); scene.add(this.m);
  }
  emit(pos, n, { color = 0xffffff, colors, speed = 4, up = 2, life = 0.8, size = 0.16, g = 9, spread = 1, drag = 0 } = {}) {
    for (let k = 0; k < n; k++) {
      const p = this.p[this.i]; const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = speed * (0.4 + Math.random() * 0.6);
      p.x = pos.x + (Math.random() - 0.5) * spread * 0.3; p.y = pos.y + (Math.random() - 0.5) * spread * 0.3; p.z = (pos.z || 0) + (Math.random() - 0.5) * spread * 0.3;
      p.vx = Math.sin(b) * Math.cos(a) * s; p.vy = Math.cos(b) * s + up; p.vz = Math.sin(b) * Math.sin(a) * s;
      p.life = p.max = life * (0.6 + Math.random() * 0.6); p.size = size * (0.6 + Math.random() * 0.8); p.g = g; p.drag = drag; p.r = Math.random() * 6; p.vr = (Math.random() - 0.5) * 12;
      this.m.setColorAt(this.i, this.c.set(colors ? colors[(Math.random() * colors.length) | 0] : color));
      this.i = (this.i + 1) % this.n;
    }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i]; if (p.life <= 0) continue; any = true;
      p.life -= dt; p.vy -= p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt;
      const k = p.life <= 0 ? 0 : p.size * Math.min(1, (p.life / p.max) * 2.2);
      this.m.setMatrixAt(i, m4.compose(p4.set(p.x, p.y, p.z), q4.setFromEuler(e4.set(p.r, p.r * 0.7, 0)), s4.set(k, k, k)));
    }
    if (any || this.dirty) this.m.instanceMatrix.needsUpdate = true; this.dirty = any;
  }
}
export const CONFETTI = [0xff5a5f, 0xffc93c, 0x3ddc97, 0x4cc9f0, 0xb388ff, 0xff8fab];
