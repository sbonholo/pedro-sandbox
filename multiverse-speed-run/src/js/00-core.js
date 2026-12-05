/* Multiverse Speed Run. Three.js 0.170 (vendored in ./vendor). All game code lives in this one module. */
import * as THREE from './vendor/three.module.min.js';
import { EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass } from './vendor/three.postfx.min.js';

/* ---------- helpers ---------- */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const TAU = Math.PI * 2;
const QS = new URLSearchParams(location.search);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const toast = (msg, kind, ms) => { if (window.__toast) window.__toast(msg, kind, ms); };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('en-US');
  if (n < 1e6) return (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'K';
  if (n < 1e9) return (n / 1e6).toFixed(n < 1e7 ? 2 : 1) + 'M';
  if (n < 1e12) return (n / 1e9).toFixed(2) + 'B';
  return (n / 1e12).toFixed(2) + 'T';
}
const fmtMph = (n) => { n = Math.floor(n); return n < 1e6 ? n.toLocaleString('en-US') : fmt(n); };

/* ---------- game data ---------- */
// Six universes. A run starts in the first and tears into the next each time the speed target is reached.
const UNIVERSES = [
  { id: 'city', name: 'NEON CITY', hazard: 'drone', mode: 0,
    sky: { top: '#03020f', mid: '#150a3a', hor: '#7a1f6e', bot: '#07030f', nebA: '#8a3cff', nebB: '#2c7dff', neb: 1.3, side: 1.0, stars: 1.0 },
    fog: ['#1c0b3c', 150, 640], hemi: ['#a48cff', '#2a0a44', 1.2], key: ['#ff9ae0', 1.6], rim: ['#5ad0ff', 1.1],
    tube: { glass: '#0a2f7a', grid: '#38e9ff', grid2: '#2e6dff', ring: '#ff8a14' },
    streak: '#a8e4ff', dust: ['#ff6ad5', '#7ad7ff'], gem: '#3dffc8', gemBig: '#6ab8ff', vortex: ['#3a5cff', '#9ae6ff'],
    planet: { c1: '#3a2a8a', c2: '#35b8ff', rim: '#9ad8ff', dir: [0.78, 0.26, -0.56], size: 0.085, ring: false } },
  { id: 'space', name: 'DEEP SPACE', hazard: 'asteroid', mode: 1,
    sky: { top: '#010208', mid: '#050a26', hor: '#1c2478', bot: '#02030a', nebA: '#6a35e6', nebB: '#1f7cff', neb: 0.85, side: 0.0, stars: 1.7 },
    fog: ['#070a24', 170, 720], hemi: ['#7f9cff', '#0a0a2a', 1.0], key: ['#cfe0ff', 1.7], rim: ['#8a5cff', 1.2],
    tube: { glass: '#082a72', grid: '#4cf0ff', grid2: '#3a6dff', ring: '#ff8f1a' },
    streak: '#cfe6ff', dust: ['#8a7cff', '#9ae6ff'], gem: '#5af0ff', gemBig: '#b08aff', vortex: ['#ff7a1a', '#ffd24a'],
    planet: { c1: '#c8793a', c2: '#f2c48a', rim: '#ffd9a8', dir: [-0.66, 0.46, -0.6], size: 0.11, ring: true } },
  { id: 'meteor', name: 'METEOR STORM', hazard: 'meteor', mode: 2,
    sky: { top: '#0d0202', mid: '#3a0c06', hor: '#ff6a1a', bot: '#140302', nebA: '#ff3b1a', nebB: '#ffb02a', neb: 1.0, side: 0.0, stars: 0.5 },
    fog: ['#2c0a05', 150, 640], hemi: ['#ffb07a', '#3a0a04', 1.1], key: ['#ffd0a0', 1.7], rim: ['#ff5a2a', 1.3],
    tube: { glass: '#0c2a66', grid: '#7af2ff', grid2: '#4a8dff', ring: '#ffb020' },
    streak: '#ffd9a8', dust: ['#ff8a3a', '#ffd27a'], gem: '#8affff', gemBig: '#ffffff', vortex: ['#18e0b0', '#7a5cff'],
    planet: { c1: '#2a0804', c2: '#ff5a12', rim: '#ffb06a', dir: [0.56, 0.34, -0.75], size: 0.16, ring: false } },
  { id: 'crystal', name: 'CRYSTAL REALM', hazard: 'shard', mode: 3,
    sky: { top: '#01101a', mid: '#03262e', hor: '#0f8a70', bot: '#010a10', nebA: '#14c49a', nebB: '#6a4ce0', neb: 0.75, side: 0.0, stars: 1.0 },
    fog: ['#04222a', 160, 680], hemi: ['#8affe0', '#062030', 1.15], key: ['#d0fff0', 1.6], rim: ['#9a7cff', 1.2],
    tube: { glass: '#0a3a6a', grid: '#5affea', grid2: '#3a9dff', ring: '#ff9a1a' },
    streak: '#bfffee', dust: ['#5affc8', '#b09aff'], gem: '#4dff9a', gemBig: '#4ab8ff', vortex: ['#ff3fb4', '#35e8ff'],
    planet: { c1: '#0a5a4a', c2: '#7affd8', rim: '#c8fff0', dir: [-0.6, 0.44, -0.66], size: 0.09, ring: false } },
  { id: 'glitch', name: 'GLITCH GRID', hazard: 'cube', mode: 4,
    sky: { top: '#040012', mid: '#16033a', hor: '#a8227a', bot: '#02000a', nebA: '#ff3fb4', nebB: '#35e8ff', neb: 0.3, side: 0.0, stars: 0.9 },
    fog: ['#14042c', 160, 700], hemi: ['#ff9ae8', '#0a0430', 1.1], key: ['#ffd0f0', 1.5], rim: ['#35e8ff', 1.4],
    tube: { glass: '#1a1466', grid: '#35f0ff', grid2: '#ff4fc3', ring: '#ffe45a' },
    streak: '#ff9ae8', dust: ['#ff4fc3', '#35e8ff'], gem: '#d4ff3a', gemBig: '#ffffff', vortex: ['#ffe9b0', '#ffffff'],
    planet: null },
  { id: 'core', name: 'VORTEX CORE', hazard: 'plasma', mode: 5,
    sky: { top: '#120a2a', mid: '#34184a', hor: '#a85f2c', bot: '#0c0618', nebA: '#ffb347', nebB: '#b06aff', neb: 0.45, side: 0.0, stars: 0.7 },
    fog: ['#33203a', 170, 720], hemi: ['#ffe6c0', '#3a1a4a', 1.15], key: ['#fff0d8', 1.6], rim: ['#ffb347', 1.2],
    tube: { glass: '#122a72', grid: '#9af6ff', grid2: '#ffd27a', ring: '#ffffff' },
    streak: '#fff3d0', dust: ['#ffd27a', '#ffffff'], gem: '#7ad7ff', gemBig: '#ff8ae0', vortex: ['#b03cff', '#35e8ff'],
    planet: null },
];
// Speed (MPH) needed to tear out of stage s. After the listed ones it keeps growing 2.5x per stage.
const THR = [100, 250, 600, 1500, 4000];
const thrOf = (s) => (s < THR.length ? THR[s] : 4000 * Math.pow(2.5, s - 4));
const GEMV = [1, 2, 3, 5, 8, 12];
const gemValueOf = (s) => (s < GEMV.length ? GEMV[s] : Math.round(12 * Math.pow(1.5, s - 5)));
const uniOf = (s) => UNIVERSES[s % UNIVERSES.length];
const lapOf = (s) => Math.floor(s / UNIVERSES.length);
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
const uniName = (s) => uniOf(s).name + ROMAN[Math.min(lapOf(s), ROMAN.length - 1)];

// Original speedster skins. Each one is faster than the last.
const SKINS = [
  { id: 'comet', name: 'COMET', cost: 0, bonus: 1.0, suit: '#e3eaf6', suit2: '#12b5c9', accent: '#ff8a2a', visor: '#35f0ff', aura: '#49e6ff', trail: '#7af0ff', emblem: 'comet' },
  { id: 'nova', name: 'NOVA', cost: 400, bonus: 1.15, suit: '#6a35ff', suit2: '#ff4fc3', accent: '#dfe6ff', visor: '#ff8ae0', aura: '#ff5ad0', trail: '#ff8ae0', emblem: 'star' },
  { id: 'pulsar', name: 'PULSAR', cost: 2500, bonus: 1.3, suit: '#9be22d', suit2: '#1e2430', accent: '#f4fff0', visor: '#c8ff5a', aura: '#a6ff3d', trail: '#d0ff7a', emblem: 'rings' },
  { id: 'quasar', name: 'QUASAR', cost: 12000, bonus: 1.5, suit: '#14265e', suit2: '#ff7a1a', accent: '#ffc46b', visor: '#ffb347', aura: '#ff9a3d', trail: '#ffc27a', emblem: 'diamond' },
  { id: 'nebula', name: 'NEBULA', cost: 60000, bonus: 1.75, suit: '#ff3f9a', suit2: '#17c8c0', accent: '#fff3fb', visor: '#7afff2', aura: '#ff6ac8', trail: '#8afff0', emblem: 'spiral' },
  { id: 'prism', name: 'PRISM', cost: 250000, bonus: 2.2, suit: '#ffffff', suit2: '#b9a6ff', accent: '#ffffff', visor: '#ffffff', aura: '#ffffff', trail: '#ffffff', emblem: 'tri', rainbow: true },
];
const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

const baseCap = (lv) => 130 * Math.pow(1.22, lv);          // top speed in MPH from the Top Speed upgrade
const accelOf = (lv) => 0.11 * Math.pow(1.08, lv);         // how fast speed builds
const magnetOf = (lv) => 1.6 + 0.35 * lv;                  // gem reach across the tube, in tube units
const UPG = [
  { id: 'top', name: 'TOP SPEED', max: 80, cost: (lv) => Math.round(60 * Math.pow(1.42, lv)),
    desc: (lv) => `Max ${fmtMph(baseCap(lv))} MPH`, next: (lv) => `${fmtMph(baseCap(lv + 1))} MPH` },
  { id: 'acc', name: 'ACCELERATION', max: 12, cost: (lv) => Math.round(45 * Math.pow(1.55, lv)),
    desc: (lv) => `Speed builds ${Math.round(Math.pow(1.08, lv) * 100)}% as fast`, next: (lv) => `${Math.round(Math.pow(1.08, lv + 1) * 100)}%` },
  { id: 'mag', name: 'GEM MAGNET', max: 8, cost: (lv) => Math.round(80 * Math.pow(1.7, lv)),
    desc: (lv) => (lv ? `Pulls gems from ${magnetOf(lv).toFixed(1)} steps away` : 'Pulls nearby gems to you'), next: (lv) => `${magnetOf(lv + 1).toFixed(1)} steps` },
  { id: 'shield', name: 'EXTRA SHIELD', max: 3, cost: (lv) => [400, 3000, 20000][lv] || 0,
    desc: (lv) => `${3 + lv} shields each run`, next: (lv) => `${4 + lv} shields` },
];

const RANKS = [[1, 'ROOKIE'], [3, 'JOGGER'], [5, 'SPRINTER'], [8, 'DASHER'], [12, 'RACER'], [16, 'ROCKET'], [20, 'METEOR'], [25, 'COMET'], [30, 'LIGHTSPEED'], [40, 'WARP MASTER'], [50, 'MULTIVERSE LEGEND']];
const rankOf = (lv) => { let r = RANKS[0][1]; for (const [l, n] of RANKS) if (lv >= l) r = n; return r; };
const xpNeed = (lv) => Math.round(60 * Math.pow(lv, 1.5));
function levelFromXp(xp) {
  let lv = 1, rest = xp;
  while (rest >= xpNeed(lv) && lv < 999) { rest -= xpNeed(lv); lv++; }
  return { lv, rest, need: xpNeed(lv) };
}

/* ---------- save (kept on this device) ---------- */
const SAVE_KEY = 'pedro.multiverse-speed-run.v1';
function defaultSave() {
  return { v: 1, gems: 0, xp: 0, up: { top: 0, acc: 0, mag: 0, shield: 0 }, owned: ['comet'], skin: 'comet',
    best: { mph: 0, dist: 0, stage: 0 }, runs: 0, tut: false,
    set: { quality: 'auto', autoLevel: '', sound: true, music: true, cam: 'action' } };
}
function loadSave() {
  const d = defaultSave();
  let s = null;
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) s = JSON.parse(raw); } catch (e) { s = null; }
  if (!s || typeof s !== 'object') return d;
  const num = (v, def) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : def);
  d.gems = num(s.gems, 0); d.xp = num(s.xp, 0); d.runs = num(s.runs, 0); d.tut = !!s.tut;
  if (s.up) for (const u of UPG) d.up[u.id] = Math.min(u.max, Math.floor(num(s.up[u.id], 0)));
  if (Array.isArray(s.owned)) d.owned = SKINS.filter((k) => k.id === 'comet' || s.owned.includes(k.id)).map((k) => k.id);
  if (d.owned.includes(s.skin)) d.skin = s.skin;
  if (s.best) { d.best.mph = num(s.best.mph, 0); d.best.dist = num(s.best.dist, 0); d.best.stage = Math.floor(num(s.best.stage, 0)); }
  if (s.set) {
    if (['auto', 'high', 'medium', 'fast'].includes(s.set.quality)) d.set.quality = s.set.quality;
    if (['high', 'medium', 'fast'].includes(s.set.autoLevel)) d.set.autoLevel = s.set.autoLevel;
    d.set.sound = s.set.sound !== false; d.set.music = s.set.music !== false;
    if (s.set.cam === 'chase') d.set.cam = 'chase';
  }
  return d;
}
let S = loadSave();
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage is blocked: progress lasts until the page closes */ } }
let saveTimer = 0;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 500); }

/* ---------- the track: a winding path shared by JavaScript and the shaders ---------- */
const R = 6;                 // tube radius
const THETA_MAX = 0.86;      // how far around the tube the runner can go (radians from the top)
const LANES = [-0.66, 0, 0.66]; // three lanes across the top of the tube
const L = 2400;              // the path repeats every L units, so shader maths stays precise
const P = { ax1: 42, kx1: TAU * 3 / L, px1: 0.3, ax2: 13, kx2: TAU * 5 / L, px2: 1.7,
            ay1: 15, ky1: TAU * 2 / L, py1: 0.6, ay2: 6, ky2: TAU * 7 / L, py2: 2.1, bank: 62, bankMax: 0.34 };
const pathX = (d) => P.ax1 * Math.sin(P.kx1 * d + P.px1) + P.ax2 * Math.sin(P.kx2 * d + P.px2);
const pathY = (d) => P.ay1 * Math.sin(P.ky1 * d + P.py1) + P.ay2 * Math.sin(P.ky2 * d + P.py2);
const pathDX = (d) => P.ax1 * P.kx1 * Math.cos(P.kx1 * d + P.px1) + P.ax2 * P.kx2 * Math.cos(P.kx2 * d + P.px2);
const pathDY = (d) => P.ay1 * P.ky1 * Math.cos(P.ky1 * d + P.py1) + P.ay2 * P.ky2 * Math.cos(P.ky2 * d + P.py2);
const pathDDX = (d) => -P.ax1 * P.kx1 * P.kx1 * Math.sin(P.kx1 * d + P.px1) - P.ax2 * P.kx2 * P.kx2 * Math.sin(P.kx2 * d + P.px2);

// Frame at distance d: p = centre (z left at 0), t = forward, n = banked up, b = banked right.
const FR = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() };
function frameAt(d, o = FR) {
  const dx = pathDX(d), dy = pathDY(d);
  const il = 1 / Math.sqrt(dx * dx + dy * dy + 1);
  const tx = dx * il, ty = dy * il, tz = -il;
  let bx = -tz, bz = tx;
  const bl = 1 / Math.sqrt(bx * bx + bz * bz); bx *= bl; bz *= bl;
  const nx = -bz * ty, ny = bz * tx - bx * tz, nz = bx * ty;
  const bk = clamp(P.bank * pathDDX(d), -P.bankMax, P.bankMax), c = Math.cos(bk), s = Math.sin(bk);
  o.p.set(pathX(d), pathY(d), 0);
  o.t.set(tx, ty, tz);
  o.n.set(nx * c + bx * s, ny * c, nz * c + bz * s);
  o.b.set(bx * c - nx * s, -ny * s, bz * c - nz * s);
  return o;
}

// Shader copy of the same path. Numbers are printed from the JavaScript values so both always agree.
const gf = (n) => { const s = String(n); return /[.e]/.test(s) ? s : s + '.0'; };
const GLSL_PATH = `
float pX(float d){ return ${gf(P.ax1)}*sin(${gf(P.kx1)}*d+${gf(P.px1)}) + ${gf(P.ax2)}*sin(${gf(P.kx2)}*d+${gf(P.px2)}); }
float pY(float d){ return ${gf(P.ay1)}*sin(${gf(P.ky1)}*d+${gf(P.py1)}) + ${gf(P.ay2)}*sin(${gf(P.ky2)}*d+${gf(P.py2)}); }
float pDX(float d){ return ${gf(P.ax1 * P.kx1)}*cos(${gf(P.kx1)}*d+${gf(P.px1)}) + ${gf(P.ax2 * P.kx2)}*cos(${gf(P.kx2)}*d+${gf(P.px2)}); }
float pDY(float d){ return ${gf(P.ay1 * P.ky1)}*cos(${gf(P.ky1)}*d+${gf(P.py1)}) + ${gf(P.ay2 * P.ky2)}*cos(${gf(P.ky2)}*d+${gf(P.py2)}); }
float pDDX(float d){ return -(${gf(P.ax1 * P.kx1 * P.kx1)})*sin(${gf(P.kx1)}*d+${gf(P.px1)}) - (${gf(P.ax2 * P.kx2 * P.kx2)})*sin(${gf(P.kx2)}*d+${gf(P.px2)}); }
void pathFrame(float d, out vec3 Pc, out vec3 T, out vec3 N, out vec3 B){
  Pc = vec3(pX(d), pY(d), 0.0);
  T = normalize(vec3(pDX(d), pDY(d), -1.0));
  vec3 b0 = normalize(vec3(-T.z, 0.0, T.x));
  vec3 n0 = cross(b0, T);
  float bk = clamp(${gf(P.bank)}*pDDX(d), -${gf(P.bankMax)}, ${gf(P.bankMax)});
  float c = cos(bk), s = sin(bk);
  N = n0*c + b0*s;
  B = b0*c - n0*s;
}
`;
const GLSL_FOG_PARS = `uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;`;
const GLSL_OUT = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

/* ---------- live game state ---------- */
const G = {
  state: 'menu',            // menu | running | paused | over
  d: 0,                     // distance travelled along the track (absolute)
  theta: 0, thetaT: 0, thetaV: 0,
  mph: 40, wspeed: 30, multi: 1, shields: 3, maxShields: 3,
  stage: 0, tear: 0, tearT: 0, tearDur: 2.2, tearSwapped: false, flash: 0,
  runTime: 0, runGems: 0, runXp: 0, runDist: 0, runMiles: 0, topMph: 0, gemStreak: 0, xpRest: 0, xpNeed: 60, resultFlags: null,
  inv: 0, overdrive: 0, grace: 0, timeScale: 1, slowmo: 0, shake: 0, hitFx: 0,
  spawnT: 0, gemT: 0, pickupT: 18, safeLane: 2, lastRing: 0, vortexDist: 420, vortexPow: 0.3,
  level: 1, time: 0, nearMiss: 0, overT: 0, menuSpin: 0,
};
