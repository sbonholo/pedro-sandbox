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
// Eleven universes. A run starts in the first and tears into the next each time the speed target is reached.
// obs = the track obstacles that can appear there; mus = [root note, scale, beats per minute, lead sound].
const UNIVERSES = [
  { id: 'city', name: 'NEON CITY', short: 'NEON CITY', hazard: 'drone', mode: 0, obs: ['laser', 'trap', 'bar'], mus: [0, 'min', 124, 'square'],
    sky: { top: '#03020f', mid: '#150a3a', hor: '#7a1f6e', bot: '#07030f', nebA: '#8a3cff', nebB: '#2c7dff', neb: 1.3, side: 1.0, stars: 1.0 },
    fog: ['#1c0b3c', 150, 640], hemi: ['#a48cff', '#2a0a44', 1.2], key: ['#ff9ae0', 1.6], rim: ['#5ad0ff', 1.1],
    tube: { glass: '#0a2f7a', grid: '#38e9ff', grid2: '#2e6dff', ring: '#ff8a14' },
    streak: '#a8e4ff', dust: ['#ff6ad5', '#7ad7ff'], gem: '#3dffc8', gemBig: '#6ab8ff', vortex: ['#3a5cff', '#9ae6ff'],
    planet: { c1: '#3a2a8a', c2: '#35b8ff', rim: '#9ad8ff', dir: [0.78, 0.26, -0.56], size: 0.085, ring: false } },
  { id: 'space', name: 'DEEP SPACE', short: 'DEEP SPACE', hazard: 'asteroid', mode: 1, obs: ['rock', 'ring', 'giant'], mus: [3, 'dor', 126, 'triangle'],
    sky: { top: '#010208', mid: '#050a26', hor: '#1c2478', bot: '#02030a', nebA: '#6a35e6', nebB: '#1f7cff', neb: 0.85, side: 0.0, stars: 1.7 },
    fog: ['#070a24', 170, 720], hemi: ['#7f9cff', '#0a0a2a', 1.0], key: ['#cfe0ff', 1.7], rim: ['#8a5cff', 1.2],
    tube: { glass: '#082a72', grid: '#4cf0ff', grid2: '#3a6dff', ring: '#ff8f1a' },
    streak: '#cfe6ff', dust: ['#8a7cff', '#9ae6ff'], gem: '#5af0ff', gemBig: '#b08aff', vortex: ['#ff7a1a', '#ffd24a'],
    planet: { c1: '#c8793a', c2: '#f2c48a', rim: '#ffd9a8', dir: [-0.66, 0.46, -0.6], size: 0.11, ring: true } },
  { id: 'meteor', name: 'METEOR STORM', short: 'METEOR STORM', hazard: 'meteor', mode: 2, obs: ['giant', 'rock', 'gap'], mus: [-2, 'phr', 132, 'sawtooth'],
    sky: { top: '#0d0202', mid: '#3a0c06', hor: '#ff6a1a', bot: '#140302', nebA: '#ff3b1a', nebB: '#ffb02a', neb: 1.0, side: 0.0, stars: 0.5 },
    fog: ['#2c0a05', 150, 640], hemi: ['#ffb07a', '#3a0a04', 1.1], key: ['#ffd0a0', 1.7], rim: ['#ff5a2a', 1.3],
    tube: { glass: '#0c2a66', grid: '#7af2ff', grid2: '#4a8dff', ring: '#ffb020' },
    streak: '#ffd9a8', dust: ['#ff8a3a', '#ffd27a'], gem: '#8affff', gemBig: '#ffffff', vortex: ['#18e0b0', '#7a5cff'],
    planet: { c1: '#2a0804', c2: '#ff5a12', rim: '#ffb06a', dir: [0.56, 0.34, -0.75], size: 0.16, ring: false } },
  { id: 'frozen', name: 'FROZEN DIMENSION', short: 'FROZEN', hazard: 'icicle', mode: 3, obs: ['gap', 'spin', 'rock'], mus: [5, 'lyd', 118, 'triangle'],
    sky: { top: '#010612', mid: '#06203f', hor: '#2a78b0', bot: '#030c1c', nebA: '#3fb8d8', nebB: '#7a6cd0', neb: 0.34, side: 0.0, stars: 1.3 },
    fog: ['#08223c', 150, 660], hemi: ['#bfe4ff', '#0a2040', 1.1], key: ['#eaf6ff', 1.5], rim: ['#7ad7ff', 1.3],
    tube: { glass: '#0c3a7a', grid: '#bff6ff', grid2: '#5ab8ff', ring: '#ffd27a' },
    streak: '#e6fbff', dust: ['#ffffff', '#9ae6ff'], gem: '#9af6ff', gemBig: '#ffffff', vortex: ['#ff7a1a', '#ffd24a'],
    planet: { c1: '#7fb8e8', c2: '#f4fbff', rim: '#d8f4ff', dir: [0.62, 0.36, -0.7], size: 0.13, ring: true } },
  { id: 'crystal', name: 'CRYSTAL REALM', short: 'CRYSTAL REALM', hazard: 'shard', mode: 3, obs: ['spin', 'laser', 'ring'], mus: [7, 'maj', 128, 'triangle'],
    sky: { top: '#01101a', mid: '#03262e', hor: '#0f8a70', bot: '#010a10', nebA: '#14c49a', nebB: '#6a4ce0', neb: 0.75, side: 0.0, stars: 1.0 },
    fog: ['#04222a', 160, 680], hemi: ['#8affe0', '#062030', 1.15], key: ['#d0fff0', 1.6], rim: ['#9a7cff', 1.2],
    tube: { glass: '#0a3a6a', grid: '#5affea', grid2: '#3a9dff', ring: '#ff9a1a' },
    streak: '#bfffee', dust: ['#5affc8', '#b09aff'], gem: '#4dff9a', gemBig: '#4ab8ff', vortex: ['#ff3fb4', '#35e8ff'],
    planet: { c1: '#0a5a4a', c2: '#7affd8', rim: '#c8fff0', dir: [-0.6, 0.44, -0.66], size: 0.09, ring: false } },
  { id: 'inferno', name: 'INFERNO DIMENSION', short: 'INFERNO', hazard: 'fireball', mode: 9, obs: ['giant', 'gap', 'bar', 'ring'], mus: [-4, 'phr', 138, 'sawtooth'],
    sky: { top: '#070101', mid: '#1c0402', hor: '#9a2a08', bot: '#240600', nebA: '#c0200a', nebB: '#d8700a', neb: 0.4, side: 0.0, stars: 0.25 },
    fog: ['#260803', 140, 600], hemi: ['#ff9a5a', '#4a0a00', 1.15], key: ['#ffc080', 1.7], rim: ['#ff3a1a', 1.5],
    tube: { glass: '#3a0c1a', grid: '#ffb04a', grid2: '#ff4a1a', ring: '#fff0a0' },
    streak: '#ffc27a', dust: ['#ff5a1a', '#ffd24a'], gem: '#ffd24a', gemBig: '#ffffff', vortex: ['#35e8ff', '#7a5cff'],
    planet: { c1: '#1a0402', c2: '#ff3a0a', rim: '#ff9a4a', dir: [-0.5, 0.3, -0.8], size: 0.2, ring: false } },
  { id: 'glitch', name: 'GLITCH DIMENSION', short: 'GLITCH', hazard: 'cube', mode: 4, obs: ['laser', 'trap', 'spin', 'bar'], mus: [2, 'min', 140, 'square'],
    sky: { top: '#040012', mid: '#16033a', hor: '#a8227a', bot: '#02000a', nebA: '#ff3fb4', nebB: '#35e8ff', neb: 0.3, side: 0.0, stars: 0.9 },
    fog: ['#14042c', 160, 700], hemi: ['#ff9ae8', '#0a0430', 1.1], key: ['#ffd0f0', 1.5], rim: ['#35e8ff', 1.4],
    tube: { glass: '#1a1466', grid: '#35f0ff', grid2: '#ff4fc3', ring: '#ffe45a' },
    streak: '#ff9ae8', dust: ['#ff4fc3', '#35e8ff'], gem: '#d4ff3a', gemBig: '#ffffff', vortex: ['#ffe9b0', '#ffffff'],
    planet: null },
  { id: 'ancient', name: 'ANCIENT DIMENSION', short: 'ANCIENT', hazard: 'block', mode: 1, obs: ['spin', 'gap', 'rock', 'bar'], mus: [-5, 'dor', 112, 'triangle'],
    sky: { top: '#0c0a1e', mid: '#3a2440', hor: '#d8904a', bot: '#1a1006', nebA: '#d08a3a', nebB: '#7a4cc0', neb: 0.5, side: 0.0, stars: 1.3 },
    fog: ['#3a2a2a', 150, 660], hemi: ['#ffe2b0', '#3a2414', 1.2], key: ['#fff0d0', 1.8], rim: ['#c08aff', 1.0],
    tube: { glass: '#2a2a5a', grid: '#ffe08a', grid2: '#c8964a', ring: '#5af0ff' },
    streak: '#ffe6b0', dust: ['#ffd27a', '#e0b070'], gem: '#5af0ff', gemBig: '#ffd24a', vortex: ['#3a5cff', '#9ae6ff'],
    planet: { c1: '#b8a880', c2: '#fff6e0', rim: '#fff0c8', dir: [0.3, 0.5, -0.8], size: 0.24, ring: false } },
  { id: 'dark', name: 'DARK MATTER DIMENSION', short: 'DARK MATTER', hazard: 'voidorb', mode: 7, obs: ['ring', 'rock', 'gap', 'laser'], mus: [-7, 'phr', 120, 'sawtooth'],
    sky: { top: '#000004', mid: '#06021a', hor: '#3a0f6e', bot: '#000002', nebA: '#5a1fd0', nebB: '#0a6a8a', neb: 0.35, side: 0.0, stars: 0.6 },
    fog: ['#07031a', 150, 640], hemi: ['#8a6aff', '#04020e', 0.95], key: ['#c8b0ff', 1.4], rim: ['#b03cff', 1.6],
    tube: { glass: '#14083a', grid: '#b07aff', grid2: '#3ad0ff', ring: '#ff4fc3' },
    streak: '#c8a8ff', dust: ['#8a4cff', '#35e8ff'], gem: '#d08aff', gemBig: '#ffffff', vortex: ['#ffe9b0', '#ffffff'],
    planet: null },
  { id: 'divine', name: 'DIVINE DIMENSION', short: 'DIVINE', hazard: 'spear', mode: 6, obs: ['laser', 'bar', 'ring', 'spin'], mus: [4, 'lyd', 130, 'triangle'],
    sky: { top: '#081640', mid: '#1c3a7a', hor: '#b88a44', bot: '#4a3418', nebA: '#8aa8e0', nebB: '#c89a50', neb: 0.3, side: 0.0, stars: 0.5 },
    fog: ['#3a3a58', 170, 760], hemi: ['#ffeed0', '#5a4428', 1.1], key: ['#fff0c8', 1.6], rim: ['#ffd27a', 1.2],
    tube: { glass: '#2a4a8a', grid: '#fff6c8', grid2: '#ffd27a', ring: '#ffffff' },
    streak: '#fffbe6', dust: ['#ffe9a0', '#ffffff'], gem: '#ffe45a', gemBig: '#ffffff', vortex: ['#b03cff', '#35e8ff'],
    planet: null },
  { id: 'core', name: 'VORTEX CORE', short: 'VORTEX CORE', hazard: 'plasma', mode: 5, obs: ['rock', 'laser', 'bar', 'ring', 'spin', 'trap', 'gap', 'giant'], mus: [0, 'min', 148, 'sawtooth'],
    sky: { top: '#120a2a', mid: '#34184a', hor: '#a85f2c', bot: '#0c0618', nebA: '#ffb347', nebB: '#b06aff', neb: 0.45, side: 0.0, stars: 0.7 },
    fog: ['#33203a', 170, 720], hemi: ['#ffe6c0', '#3a1a4a', 1.15], key: ['#fff0d8', 1.6], rim: ['#ffb347', 1.2],
    tube: { glass: '#122a72', grid: '#9af6ff', grid2: '#ffd27a', ring: '#ffffff' },
    streak: '#fff3d0', dust: ['#ffd27a', '#ffffff'], gem: '#7ad7ff', gemBig: '#ff8ae0', vortex: ['#b03cff', '#35e8ff'],
    planet: null },
];
const NU = UNIVERSES.length;
// Secret dimensions, reached only through mystery portals. Same look data as a universe, plus the bonus challenge.
const SECRETS = [
  { id: 'vault', name: 'GEM VAULT', kind: 'vault', dur: 13, goalText: 'GRAB EVERYTHING!', hazard: 'cube', mode: 1, obs: [], mus: [7, 'maj', 150, 'square'],
    sky: { top: '#080501', mid: '#221503', hor: '#8a5c14', bot: '#0c0600', nebA: '#b8861a', nebB: '#a8500a', neb: 0.4, side: 0.0, stars: 1.6 },
    fog: ['#1c1204', 170, 700], hemi: ['#ffe8b0', '#2a1a00', 1.1], key: ['#fff0c8', 1.6], rim: ['#ffd24a', 1.3],
    tube: { glass: '#4a3206', grid: '#ffe98a', grid2: '#ffb52e', ring: '#ffffff' },
    streak: '#fff3c0', dust: ['#ffd24a', '#ffffff'], gem: '#ffe45a', gemBig: '#ffffff', vortex: ['#ffd24a', '#ffffff'], planet: null },
  { id: 'starlight', name: 'STARLIGHT RIFT', kind: 'star', dur: 16, goal: 10, goalText: 'CATCH 10 STAR SHARDS', hazard: 'plasma', mode: 3, obs: [], mus: [9, 'lyd', 132, 'triangle'],
    sky: { top: '#010112', mid: '#0a0e3a', hor: '#2a3c9a', bot: '#010108', nebA: '#3a68c8', nebB: '#a04ab8', neb: 0.5, side: 0.0, stars: 2.6 },
    fog: ['#080a2c', 170, 720], hemi: ['#c8d8ff', '#0a0a3a', 1.2], key: ['#ffffff', 1.7], rim: ['#ff9ae8', 1.3],
    tube: { glass: '#101a6a', grid: '#c8e6ff', grid2: '#ff9ae8', ring: '#ffffff' },
    streak: '#ffffff', dust: ['#ffffff', '#9ac8ff'], gem: '#c8e6ff', gemBig: '#ffffff', vortex: ['#ff9ae8', '#ffffff'], planet: null },
  { id: 'gauntlet', name: 'VOID GAUNTLET', kind: 'gauntlet', dur: 14, goalText: 'DO NOT GET HIT!', hazard: 'voidorb', mode: 7, obs: ['rock', 'bar', 'laser', 'ring'], mus: [-7, 'phr', 156, 'sawtooth'],
    sky: { top: '#000000', mid: '#0a0010', hor: '#6a0a2a', bot: '#000000', nebA: '#c0143a', nebB: '#5a1fd0', neb: 0.4, side: 0.0, stars: 0.4 },
    fog: ['#10020a', 150, 640], hemi: ['#ff6a8a', '#0a0004', 1.0], key: ['#ffc0d0', 1.5], rim: ['#ff2a5a', 1.7],
    tube: { glass: '#2a0414', grid: '#ff5a7a', grid2: '#b03cff', ring: '#ffffff' },
    streak: '#ff9ab0', dust: ['#ff2a5a', '#b03cff'], gem: '#ff8aa8', gemBig: '#ffffff', vortex: ['#ff2a5a', '#ffffff'], planet: null },
];
// Dimensional guardians. One blocks the barrier at the end of every third universe.
const BOSSES = [
  { id: 'warden', name: 'THE WARDEN', sub: 'GUARDIAN OF THE STORM GATE', color: '#ff3b4a', proj: 'drone', hp: 6, attacks: ['strike', 'wall', 'strike', 'sweep'], reward: 'aura:halo' },
  { id: 'golem', name: 'MAGMA GOLEM', sub: 'GUARDIAN OF THE FIRE GATE', color: '#ff7a1a', proj: 'fireball', hp: 8, attacks: ['slam', 'ring', 'strike', 'holes'], reward: 'skin:ember' },
  { id: 'leviathan', name: 'VOID LEVIATHAN', sub: 'GUARDIAN OF THE DARK GATE', color: '#b03cff', proj: 'voidorb', hp: 10, attacks: ['sweep', 'holes', 'ring', 'strike', 'wall'], reward: 'move:hero' },
  { id: 'seraph', name: 'SOLAR SERAPH', sub: 'GUARDIAN OF THE CORE', color: '#ffe45a', proj: 'spear', hp: 12, attacks: ['bar', 'sweep', 'wall', 'ring', 'slam'], reward: 'skin:seraph' },
];
const BOSS_GATES = { 2: 0, 5: 1, 8: 2, 10: 3 };            // universe index -> boss index
const bossAt = (stage) => { const b = BOSS_GATES[stage % NU]; return b === undefined ? -1 : b; };
// Speed (MPH) needed to tear out of stage s. After the listed ones it keeps growing 2.5x per stage.
const THR = [100, 250, 600, 1500, 4000];
const thrOf = (s) => (s < THR.length ? THR[s] : 4000 * Math.pow(2.5, s - 4));
const GEMV = [1, 2, 3, 5, 8, 12];
const gemValueOf = (s) => (s < GEMV.length ? GEMV[s] : Math.round(12 * Math.pow(1.5, s - 5)));
const uniOf = (s) => UNIVERSES[s % NU];
const lapOf = (s) => Math.floor(s / NU);
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
const uniName = (s) => uniOf(s).name + ROMAN[Math.min(lapOf(s), ROMAN.length - 1)];
const uniShort = (s) => uniOf(s).short + ROMAN[Math.min(lapOf(s), ROMAN.length - 1)];

// Original speedster suits. Each one is faster than the last. head = helmet style; lock = how a special suit is earned.
const SKINS = [
  { id: 'comet', name: 'COMET', cost: 0, bonus: 1.0, head: 'fin', suit: '#e3eaf6', suit2: '#12b5c9', accent: '#ff8a2a', visor: '#35f0ff', aura: '#49e6ff', trail: '#7af0ff', emblem: 'comet' },
  { id: 'nova', name: 'NOVA', cost: 400, bonus: 1.15, head: 'fin', suit: '#6a35ff', suit2: '#ff4fc3', accent: '#dfe6ff', visor: '#ff8ae0', aura: '#ff5ad0', trail: '#ff8ae0', emblem: 'star' },
  { id: 'pulsar', name: 'PULSAR', cost: 2500, bonus: 1.3, head: 'antenna', suit: '#9be22d', suit2: '#1e2430', accent: '#f4fff0', visor: '#c8ff5a', aura: '#a6ff3d', trail: '#d0ff7a', emblem: 'rings' },
  { id: 'quasar', name: 'QUASAR', cost: 12000, bonus: 1.5, head: 'crest', suit: '#14265e', suit2: '#ff7a1a', accent: '#ffc46b', visor: '#ffb347', aura: '#ff9a3d', trail: '#ffc27a', emblem: 'diamond' },
  { id: 'nebula', name: 'NEBULA', cost: 60000, bonus: 1.75, head: 'fin', suit: '#ff3f9a', suit2: '#17c8c0', accent: '#fff3fb', visor: '#7afff2', aura: '#ff6ac8', trail: '#8afff0', emblem: 'spiral' },
  { id: 'prism', name: 'PRISM', cost: 250000, bonus: 2.2, head: 'crown', suit: '#ffffff', suit2: '#b9a6ff', accent: '#ffffff', visor: '#ffffff', aura: '#ffffff', trail: '#ffffff', emblem: 'tri', rainbow: true },
  { id: 'glacier', name: 'GLACIER', cost: 900000, bonus: 2.6, head: 'crest', suit: '#bfeaff', suit2: '#2a6adf', accent: '#ffffff', visor: '#e6fbff', aura: '#9ae6ff', trail: '#d8f6ff', emblem: 'flake' },
  { id: 'ember', name: 'EMBER', cost: 0, lock: 'Defeat the Magma Golem', bonus: 2.5, head: 'horns', suit: '#2a1210', suit2: '#ff5a12', accent: '#ffc24a', visor: '#ffb02a', aura: '#ff6a1a', trail: '#ffb04a', emblem: 'flame' },
  { id: 'relic', name: 'RELIC', cost: 0, lock: 'Reach 100,000 MPH', bonus: 2.9, head: 'crown', suit: '#c8a86a', suit2: '#3a2a5a', accent: '#5af0ff', visor: '#5af0ff', aura: '#ffe08a', trail: '#ffe6b0', emblem: 'eye' },
  { id: 'phantom', name: 'PHANTOM', cost: 0, lock: 'Survive the Void Gauntlet', bonus: 3.2, head: 'antenna', suit: '#16101e', suit2: '#b03cff', accent: '#ff4fc3', visor: '#d08aff', aura: '#b07aff', trail: '#d0a8ff', emblem: 'moon' },
  { id: 'seraph', name: 'SERAPH', cost: 0, lock: 'Defeat the Solar Seraph', bonus: 3.6, head: 'halo', suit: '#fff6dc', suit2: '#ffc93a', accent: '#ffffff', visor: '#fff0a0', aura: '#ffe98a', trail: '#fff3c0', emblem: 'sun' },
  { id: 'singularity', name: 'SINGULARITY', cost: 0, lock: 'Rebirth once', bonus: 4.2, head: 'crown', suit: '#0a0a14', suit2: '#35e8ff', accent: '#ff4fc3', visor: '#ffffff', aura: '#8a5cff', trail: '#35e8ff', emblem: 'hole' },
];
const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];
// Locker items. cost = gems; lock = earned another way (see grant()).
const BOLTS = [
  { id: 'gold', name: 'GOLD', color: '#ffc93a', cost: 0 }, { id: 'cyan', name: 'CYAN', color: '#35e8ff', cost: 300 },
  { id: 'violet', name: 'VIOLET', color: '#b07aff', cost: 1200 }, { id: 'crimson', name: 'CRIMSON', color: '#ff3b4a', cost: 5000 },
  { id: 'emerald', name: 'EMERALD', color: '#3dffa0', cost: 20000 }, { id: 'white', name: 'STARLIGHT', color: '#ffffff', lock: 'Find 100 star shards' },
  { id: 'rainbow', name: 'RAINBOW', color: '#ffffff', rainbow: true, lock: 'Rebirth twice' },
];
const TRAILS = [
  { id: 'ribbon', name: 'RIBBON', cost: 0, desc: 'One clean streak of light' }, { id: 'twin', name: 'TWIN', cost: 800, desc: 'Two wide streaks from your hands' },
  { id: 'comet', name: 'COMET TAIL', cost: 6000, desc: 'A long, fat tail' }, { id: 'sparks', name: 'SPARK STORM', lock: 'Tear into 100 universes', desc: 'A shower of sparks' },
  { id: 'stardust', name: 'STARDUST', lock: 'Complete the Starlight Rift', desc: 'Twinkling stars' }, { id: 'prism', name: 'PRISM', lock: 'Rebirth three times', desc: 'Every colour at once' },
];
const AURAS = [
  { id: 'glow', name: 'GLOW', cost: 0, desc: 'A soft glow' }, { id: 'flame', name: 'FLAME', cost: 2500, desc: 'Fire licks upward' },
  { id: 'halo', name: 'HALO', lock: 'Defeat The Warden', desc: 'A ring of light at your feet' }, { id: 'storm', name: 'STORM', lock: 'Get 500 near misses', desc: 'Twice the lightning' },
  { id: 'nova', name: 'SUPERNOVA', lock: 'Rebirth once', desc: 'Pulsing rings of energy' },
];
const MOVES = [
  { id: 'classic', name: 'SPRINTER', cost: 0, desc: 'Arms pump, then sweep back' }, { id: 'ninja', name: 'NINJA', cost: 1500, desc: 'Arms straight back, head down' },
  { id: 'skater', name: 'SKATER', lock: 'Jump 1,000 times', desc: 'Long gliding strides' }, { id: 'hero', name: 'HERO', lock: 'Defeat the Void Leviathan', desc: 'One fist forward' },
  { id: 'flip', name: 'FLIP JUMP', lock: 'Reach 10,000 MPH', desc: 'Every jump is a front flip' },
];
const LOCKER = { bolt: BOLTS, trail: TRAILS, aura: AURAS, move: MOVES };
const cosById = (kind, id) => LOCKER[kind].find((c) => c.id === id) || LOCKER[kind][0];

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
  { id: 'gemv', name: 'GEM VALUE', max: 25, cost: (lv) => Math.round(150 * Math.pow(1.6, lv)),
    desc: (lv) => `Gems are worth ${100 + lv * 10}%`, next: (lv) => `${110 + lv * 10}%` },
  { id: 'blitz', name: 'BLITZ CHARGE', max: 10, cost: (lv) => Math.round(200 * Math.pow(1.7, lv)),
    desc: (lv) => `Blitz charges ${100 + lv * 12}% as fast`, next: (lv) => `${112 + lv * 12}%` },
  { id: 'luck', name: 'FORTUNE', max: 6, cost: (lv) => Math.round(600 * Math.pow(2.2, lv)),
    desc: (lv) => (lv ? `Portals and pickups come ${lv * 10}% sooner` : 'Portals and pickups come sooner'), next: (lv) => `${lv * 10 + 10}% sooner` },
];
// Skill tree: three branches, four steps each. A step needs the one before it. Paid for with skill points (one per level).
const SKILLS = [
  { id: 'start', br: 0, name: 'QUICK START', max: 3, desc: (l) => `Start each run at ${15 + 15 * Math.max(l, 1)}% of your top speed` },
  { id: 'slip', br: 0, name: 'SLIPSTREAM', max: 3, desc: (l) => `Speed builds ${10 * Math.max(l, 1)}% faster` },
  { id: 'boom', br: 0, name: 'SONIC BOOM', max: 1, desc: () => 'Speed milestones blast away nearby dangers' },
  { id: 'over', br: 0, name: 'OVERCLOCK', max: 3, desc: (l) => `+${8 * Math.max(l, 1)}% top speed` },
  { id: 'sense', br: 1, name: 'GEM SENSE', max: 3, desc: (l) => `+${10 * Math.max(l, 1)}% gem value` },
  { id: 'combo', br: 1, name: 'COMBO KEEPER', max: 2, desc: (l) => `A hit only costs ${l >= 2 ? 15 : 30}% of your multiplier` },
  { id: 'hunter', br: 1, name: 'TREASURE HUNTER', max: 2, desc: (l) => `Rare portals are ${Math.max(l, 1) * 50}% more likely` },
  { id: 'jackpot', br: 1, name: 'JACKPOT', max: 2, desc: (l) => `Big gems appear ${Math.max(l, 1) + 1}x as often` },
  { id: 'iron', br: 2, name: 'IRON WILL', max: 2, desc: (l) => `Stay safe ${(0.4 * Math.max(l, 1)).toFixed(1)}s longer after a hit` },
  { id: 'double', br: 2, name: 'DOUBLE JUMP', max: 1, desc: () => 'Jump again in mid-air' },
  { id: 'aegis', br: 2, name: 'AEGIS', max: 1, desc: () => 'Blitz also gives back one shield' },
  { id: 'wind', br: 2, name: 'SECOND WIND', max: 1, desc: () => 'Once per run, survive the last hit with one shield' },
];
const BRANCHES = ['SPEED', 'FORTUNE', 'SURVIVAL'];
const skillLv = (id) => (S.skills && S.skills[id]) || 0;

const RANKS = [[1, 'ROOKIE'], [3, 'JOGGER'], [5, 'SPRINTER'], [8, 'DASHER'], [12, 'RACER'], [16, 'ROCKET'], [20, 'METEOR'], [25, 'COMET'], [30, 'LIGHTSPEED'], [40, 'WARP MASTER'],
  [50, 'MULTIVERSE LEGEND'], [60, 'DIMENSION BREAKER'], [75, 'TIME BENDER'], [90, 'REALITY RACER'], [110, 'INFINITY']];
const rankOf = (lv) => { let r = RANKS[0][1]; for (const [l, n] of RANKS) if (lv >= l) r = n; return r; };
const xpNeed = (lv) => Math.round(60 * Math.pow(lv, 1.5));
function levelFromXp(xp) {
  let lv = 1, rest = xp;
  while (rest >= xpNeed(lv) && lv < 999) { rest -= xpNeed(lv); lv++; }
  return { lv, rest, need: xpNeed(lv) };
}

// Speed milestones: [MPH, gem reward, extra reward]. Each pays once.
const MILES = [[250, 100], [500, 250], [1000, 600], [2500, 1500], [5000, 4000], [10000, 10000, 'move:flip'], [25000, 25000], [50000, 60000], [100000, 150000, 'skin:relic'],
  [250000, 400000], [500000, 800000], [1e6, 2e6, 'sp'], [1e7, 2e7], [1e8, 2e8, 'sp']];
// Achievements. stat = the counter in S.stats that is checked against goal. Rewards: gems, sp (skill points) or a locker item.
const ACHS = [
  { id: 'gem1', name: 'POCKET CHANGE', desc: 'Collect 500 gems in total', stat: 'gems', goal: 500, gems: 100 },
  { id: 'gem2', name: 'TREASURE CHEST', desc: 'Collect 25,000 gems in total', stat: 'gems', goal: 25000, gems: 2500 },
  { id: 'gem3', name: 'DRAGON HOARD', desc: 'Collect 1,000,000 gems in total', stat: 'gems', goal: 1e6, sp: 1 },
  { id: 'ring1', name: 'WARM UP', desc: 'Cross 300 gold rings', stat: 'rings', goal: 300, gems: 150 },
  { id: 'ring2', name: 'ROAD RUNNER', desc: 'Cross 3,000 gold rings', stat: 'rings', goal: 3000, gems: 3000 },
  { id: 'ring3', name: 'MARATHON OF WORLDS', desc: 'Cross 20,000 gold rings', stat: 'rings', goal: 20000, sp: 1 },
  { id: 'jump1', name: 'HOP TO IT', desc: 'Jump 50 times', stat: 'jumps', goal: 50, gems: 200 },
  { id: 'jump2', name: 'AIR TIME', desc: 'Jump 1,000 times', stat: 'jumps', goal: 1000, item: 'move:skater' },
  { id: 'near1', name: 'CLOSE CALL', desc: 'Get 25 near misses', stat: 'near', goal: 25, gems: 300 },
  { id: 'near2', name: 'DAREDEVIL', desc: 'Get 500 near misses', stat: 'near', goal: 500, item: 'aura:storm' },
  { id: 'tear1', name: 'BARRIER BREAKER', desc: 'Tear into 5 universes', stat: 'tears', goal: 5, gems: 250 },
  { id: 'tear2', name: 'MULTIVERSE TOURIST', desc: 'Tear into 100 universes', stat: 'tears', goal: 100, item: 'trail:sparks' },
  { id: 'boss1', name: 'GUARDIAN DOWN', desc: 'Defeat a boss', stat: 'bosses', goal: 1, gems: 500 },
  { id: 'boss2', name: 'BOSS HUNTER', desc: 'Defeat 10 bosses', stat: 'bosses', goal: 10, sp: 1 },
  { id: 'port1', name: 'WHAT IS IN THERE?', desc: 'Enter a mystery portal', stat: 'portals', goal: 1, gems: 300 },
  { id: 'port2', name: 'EXPLORER', desc: 'Enter 15 mystery portals', stat: 'portals', goal: 15, sp: 1 },
  { id: 'shard1', name: 'STARGAZER', desc: 'Find 10 star shards', stat: 'shards', goal: 10, gems: 400 },
  { id: 'shard2', name: 'CONSTELLATION', desc: 'Find 100 star shards', stat: 'shards', goal: 100, item: 'bolt:white' },
  { id: 'smash1', name: 'WRECKING BALL', desc: 'Smash 30 obstacles', stat: 'smashed', goal: 30, gems: 400 },
  { id: 'multi1', name: 'ON A ROLL', desc: 'Reach a x5 multiplier', stat: 'maxMulti', goal: 5, gems: 500 },
  { id: 'multi2', name: 'UNSTOPPABLE', desc: 'Reach a x10 multiplier', stat: 'maxMulti', goal: 10, sp: 1 },
  { id: 'stage1', name: 'FAR FROM HOME', desc: 'Reach the Glitch Dimension', stat: 'topStage', goal: 6, gems: 2000 },
  { id: 'stage2', name: 'FULL CIRCLE', desc: 'Go all the way round to Neon City II', stat: 'topStage', goal: 11, sp: 2 },
  { id: 'nohit', name: 'UNTOUCHABLE', desc: 'Run for 2 minutes without a hit', stat: 'noHit', goal: 120, gems: 1500 },
  { id: 'race1', name: 'ON YOUR MARKS', desc: 'Finish a race', stat: 'races', goal: 1, gems: 200 },
  { id: 'race2', name: 'PODIUM', desc: 'Win 5 races', stat: 'raceWins', goal: 5, sp: 1 },
  { id: 'reb1', name: 'BORN AGAIN', desc: 'Rebirth once', stat: 'rebirths', goal: 1, sp: 1 },
];
// Daily challenge templates. goals = easy / medium / hard amount.
const DAILY = [
  { id: 'gems', text: (n) => `Collect ${fmt(n)} gems`, stat: 'gems', goals: [150, 300, 600], scale: true },
  { id: 'rings', text: (n) => `Cross ${n} gold rings`, stat: 'rings', goals: [150, 300, 500] },
  { id: 'jumps', text: (n) => `Jump ${n} times`, stat: 'jumps', goals: [20, 35, 60] },
  { id: 'near', text: (n) => `Get ${n} near misses`, stat: 'near', goals: [5, 9, 14] },
  { id: 'tears', text: (n) => `Tear into ${n} universes`, stat: 'tears', goals: [3, 5, 8] },
  { id: 'smash', text: (n) => `Smash ${n} obstacles with Blitz or Overdrive`, stat: 'smashed', goals: [3, 6, 10] },
  { id: 'blitz', text: (n) => `Use Blitz ${n} times`, stat: 'blitz', goals: [2, 4, 6] },
  { id: 'portal', text: (n) => (n > 1 ? `Enter ${n} mystery portals` : 'Enter a mystery portal'), stat: 'portals', goals: [1, 1, 2] },
  { id: 'boss', text: (n) => (n > 1 ? `Defeat ${n} bosses` : 'Defeat a boss'), stat: 'bosses', goals: [1, 1, 2] },
  { id: 'race', text: (n) => (n > 1 ? `Finish ${n} races` : 'Finish a race'), stat: 'races', goals: [1, 2, 3] },
];
const STAT_KEYS = ['gems', 'rings', 'jumps', 'hits', 'near', 'tears', 'bosses', 'portals', 'shards', 'smashed', 'blitz', 'races', 'raceWins', 'maxMulti', 'topStage', 'noHit', 'rebirths', 'secrets'];
// Names for the leaderboard are picked from these lists, never typed.
const CALL_A = ['TURBO', 'COSMIC', 'NEON', 'ROCKET', 'SOLAR', 'LUNAR', 'ATOMIC', 'SONIC', 'HYPER', 'QUANTUM', 'GALACTIC', 'ELECTRIC', 'CRYSTAL', 'SHADOW', 'GOLDEN', 'MIGHTY'];
const CALL_B = ['FALCON', 'COMET', 'TIGER', 'DRAGON', 'PANDA', 'WOLF', 'PHOENIX', 'SHARK', 'OTTER', 'RHINO', 'EAGLE', 'FOX', 'COBRA', 'LYNX', 'BISON', 'GECKO'];
const callsign = (c) => `${CALL_A[c[0] % 16]} ${CALL_B[c[1] % 16]} ${String(c[2] % 100).padStart(2, '0')}`;

/* ---------- save (kept on this device) ---------- */
const SAVE_KEY = 'pedro.multiverse-speed-run.v1';
const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dayNum = (t = Date.now()) => { const d = new Date(t); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const weekKey = (t = Date.now()) => 'W' + Math.floor((dayNum(t) + 3) / 7);       // weeks start on Monday
function defaultSave() {
  const stats = {}; for (const k of STAT_KEYS) stats[k] = 0;
  return { v: 2, gems: 0, xp: 0, up: { top: 0, acc: 0, mag: 0, shield: 0, gemv: 0, blitz: 0, luck: 0 }, owned: ['comet'], skin: 'comet',
    cos: ['bolt:gold', 'trail:ribbon', 'aura:glow', 'move:classic'], eq: { bolt: 'gold', trail: 'ribbon', aura: 'glow', move: 'classic' },
    best: { mph: 0, dist: 0, stage: 0 }, life: 0, runs: 0, tut: false, tutJump: false, tutBlitz: false,
    skills: {}, sp: 0, rebirths: 0, ach: [], mile: 0, stats, mastery: {}, bossWon: [], secretSeen: [], shardClaim: 0,
    daily: { day: '', list: [], streak: 0, bonus: false }, weekly: { key: '', base: 0, goal: 0, done: false },
    race: { best: 0, ghost: [], wins: 0 }, wk: { key: '', mph: 0 }, call: [Math.floor(Math.random() * 16), Math.floor(Math.random() * 16), Math.floor(Math.random() * 100)], lb: false,
    set: { quality: 'auto', autoLevel: '', sound: true, music: true, cam: 'action' } };
}
function loadSave() {
  const d = defaultSave();
  let s = null;
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) s = JSON.parse(raw); } catch (e) { s = null; }
  if (!s || typeof s !== 'object') return d;
  const num = (v, def) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : def);
  const strs = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 200) : []);
  d.gems = num(s.gems, 0); d.xp = num(s.xp, 0); d.runs = num(s.runs, 0); d.tut = !!s.tut; d.tutJump = !!s.tutJump; d.tutBlitz = !!s.tutBlitz;
  if (s.up) for (const u of UPG) d.up[u.id] = Math.min(u.max, Math.floor(num(s.up[u.id], 0)));
  if (Array.isArray(s.owned)) d.owned = SKINS.filter((k) => k.id === 'comet' || s.owned.includes(k.id)).map((k) => k.id);
  if (d.owned.includes(s.skin)) d.skin = s.skin;
  for (const key of strs(s.cos)) { const [kind, id] = key.split(':'); if (LOCKER[kind] && LOCKER[kind].some((c) => c.id === id) && !d.cos.includes(key)) d.cos.push(key); }
  if (s.eq) for (const kind in LOCKER) if (d.cos.includes(kind + ':' + s.eq[kind])) d.eq[kind] = s.eq[kind];
  if (s.best) { d.best.mph = num(s.best.mph, 0); d.best.dist = num(s.best.dist, 0); d.best.stage = Math.floor(num(s.best.stage, 0)); }
  d.life = num(s.life, d.best.mph);
  if (s.skills && typeof s.skills === 'object') for (const k of SKILLS) d.skills[k.id] = Math.min(k.max, Math.floor(num(s.skills[k.id], 0)));
  d.sp = Math.floor(num(s.sp, 0)); d.rebirths = Math.min(99, Math.floor(num(s.rebirths, 0))); d.mile = Math.min(MILES.length, Math.floor(num(s.mile, 0))); d.shardClaim = Math.floor(num(s.shardClaim, 0));
  d.ach = strs(s.ach).filter((id) => ACHS.some((a) => a.id === id));
  d.bossWon = strs(s.bossWon).filter((id) => BOSSES.some((b) => b.id === id)); d.secretSeen = strs(s.secretSeen).filter((id) => SECRETS.some((b) => b.id === id));
  if (s.stats && typeof s.stats === 'object') for (const k of STAT_KEYS) d.stats[k] = num(s.stats[k], 0);
  if (s.v === 2 && s.mastery && typeof s.mastery === 'object') for (const k of SKINS) if (s.mastery[k.id]) d.mastery[k.id] = num(s.mastery[k.id], 0);
  if (s.daily && typeof s.daily === 'object' && typeof s.daily.day === 'string' && Array.isArray(s.daily.list)) {
    d.daily.day = s.daily.day.slice(0, 10); d.daily.streak = Math.floor(num(s.daily.streak, 0)); d.daily.bonus = !!s.daily.bonus;
    d.daily.list = s.daily.list.filter((c) => c && DAILY.some((t) => t.id === c.id)).slice(0, 3).map((c) => ({ id: c.id, goal: num(c.goal, 1), base: num(c.base, 0), done: !!c.done }));
  }
  if (s.weekly && typeof s.weekly === 'object' && typeof s.weekly.key === 'string') d.weekly = { key: s.weekly.key.slice(0, 12), base: num(s.weekly.base, 0), goal: num(s.weekly.goal, 0), done: !!s.weekly.done };
  if (s.race && typeof s.race === 'object') {
    d.race.best = num(s.race.best, 0); d.race.wins = Math.floor(num(s.race.wins, 0));
    if (Array.isArray(s.race.ghost)) d.race.ghost = s.race.ghost.filter((v) => typeof v === 'number' && isFinite(v)).slice(0, 1200);
  }
  if (s.wk && typeof s.wk === 'object' && typeof s.wk.key === 'string') d.wk = { key: s.wk.key.slice(0, 12), mph: num(s.wk.mph, 0) };
  if (Array.isArray(s.call) && s.call.length === 3) d.call = s.call.map((v) => Math.floor(num(v, 0)) % 100);
  d.lb = !!s.lb;
  if (s.set) {
    if (['auto', 'high', 'medium', 'fast'].includes(s.set.quality)) d.set.quality = s.set.quality;
    if (['high', 'medium', 'fast'].includes(s.set.autoLevel)) d.set.autoLevel = s.set.autoLevel;
    d.set.sound = s.set.sound !== false; d.set.music = s.set.music !== false;
    if (s.set.cam === 'chase') d.set.cam = 'chase';
  }
  return d;
}
const HAD_SAVE = (() => { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } })();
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
  y: 0, vy: 0, air: false, jumps: 0, jumpBuf: 0, landT: 9, squash: 0,          // jumping
  blitz: 0, blitzT: 0, accelN: 0, lastMph: 40,                                   // Blitz ability, acceleration feel
  mode: 'run', theme: UNIVERSES[0], themeHue: 0, themeSeed: 0,                   // run | race; the look in use right now
  boss: null, secret: null, portalT: 50, shardT: 30, noHitT: 0, revived: false, recordShown: false, mileRun: 0,
  cine: 0, boost: 0, shock: 0, shockR: 0,
};
