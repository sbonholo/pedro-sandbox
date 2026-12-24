// The Levels game: win a level to open the next one. Every level is its own circuit, built from its number,
// so level 7 is the same track for everyone. They never run out; each one is harder than the last.
import { circuit, SHAPES } from './circuit.js';
import { TRACKS, registerTrack, findTrack } from './tracks.js';
import { clamp, lerp } from '../core/util.js';

const NAMES = ['Rookie Ring', 'First Flight', 'Neon Arrow', 'Corkscrew Chicane', 'The Big Dipper', 'Double Jump', 'Comet Hairpins', 'Twin Falls', 'Razor Esses', 'Meteor Mile',
  'Skyfall', 'Triple Leap', 'Gravity Trap', 'Solar Speedway', 'The Widow', 'Dark Matter', 'Rocket Alley', 'Starbreaker', 'Freefall', 'Devil\'s Towers',
  'Warp Straight', 'Nova Knots', 'Hammerhead', 'Zero Mercy', 'Event Horizon', 'Titan Drop', 'Ghost Circuit', 'Supernova', 'The Gauntlet', 'Final Orbit'];
// A sky only levels have. Sunset: warm light low over the track, deep violet above.
const SUNSET = {
  // Sunset: warm light low over the track, deep violet above.
  sky: { base0: [0.03, 0.03, 0.13], base1: [0.2, 0.08, 0.24], nebA: [0.42, 0.13, 0.2], nebB: [0.75, 0.33, 0.14],
    fil: [1.0, 0.6, 0.35], vio: [0.1, 0.12, 0.42], band: [0.5, 0.22, 0.14], bandK: 1.3, sunCol: [1.0, 0.72, 0.4], seed: 203, mist: 0.35 },
  edge: [1, 0.03, 0.03], fog: 0x5a3350, fogDensity: 0.0004, sun: [0.55, 0.52, 0.5], sunColor: 0xffd9ac, sunPower: 3.8, hemi: [0xa88cff, 0x24121c],
  rockTint: 0xf2dccf, stars: 0.6,
  planets: [
    { r: 3200, at: [13000, 1800, 5000], kind: 'gas', seed: 61, tw: 1024, atmo: [1.5, 0.7, 0.35], ring: true, tilt: 0.25, pal: 'gold' },
    { r: 900, at: [-7000, 2600, -5000], kind: 'ice', seed: 67, atmo: [0.6, 0.9, 1.5], tilt: 0.1 },
  ],
};
const SKIES = ['sunset', 'highway', 'nebula', 'ring', 'storm', 'blackhole'];
const EDGES = [[1, 0.13, 0.025], [0.02, 0.45, 1], [0.95, 0.1, 0.5], [0.05, 0.75, 0.3], [1, 0.42, 0.02], [0.45, 0.12, 1]];

export const levelId = (n) => 'L' + n;
export const levelName = (n) => NAMES[(n - 1) % NAMES.length] + (n > NAMES.length ? ' ' + (Math.floor((n - 1) / NAMES.length) + 1) : '');
export const levelLaps = () => 2;

export function levelDef(n) {
  const seed = n * 7717 + 13, k = n - 1, round = Math.floor(k / SHAPES.length);
  const c = circuit({
    poly: SHAPES[[0, 2, 6, 4, 3, 5, 1][k % SHAPES.length]], seed,
    mirror: (round % 2 === 1) !== (k % SHAPES.length === 6), reverse: Math.floor(round / 2) % 2 === 1, scale: 1.02 + (n % 4) * 0.05,
    tight: Math.max(0.78, 1.25 - n * 0.022), hills: 10 + Math.min(14, n),
    drops: n >= 8 ? 2 : 1, drop: Math.min(430, 110 + n * 30),
    jumps: n >= 12 ? 3 : n >= 6 ? 2 : n >= 2 ? 1 : 0, gap: Math.min(150, 66 + n * 5),
    twists: n >= 10 ? 2 : n >= 4 ? 1 : 0,
  });
  const sky = SKIES[k % SKIES.length] === 'sunset' ? { theme: SUNSET } : TRACKS.find((t) => t.id === SKIES[k % SKIES.length]) || TRACKS[0];
  const cx = c.ctrl.reduce((a, p) => a + p[0], 0) / c.ctrl.length, cz = c.ctrl.reduce((a, p) => a + p[2], 0) / c.ctrl.length, minY = Math.min(...c.ctrl.map((p) => p[1]));
  const theme = { ...sky.theme, sunPower: Math.min(sky.theme.sunPower || 2.6, 3), edge: EDGES[(k + Math.floor(k / 6)) % EDGES.length], sky: { ...sky.theme.sky, seed: (sky.theme.sky.seed || 0) + n * 3.7 },
    planets: sky.theme.planets.map((p) => (p.near ? { ...p, at: [cx, minY - 1650, cz] } : p)) };
  return {
    id: levelId(n), name: levelName(n), level: n, auto: true, seed, blurb: '',
    rocks: Math.min(9, Math.floor(n * 0.6)), movers: Math.min(4, Math.floor(n / 4)), barriers: Math.min(4, Math.floor(n / 5)),
    ctrl: c.ctrl, feat: { ...c.feat, hw: Math.max(11.5, 16 - n * 0.2) }, theme, info: c.info,
  };
}

// How good the other ships are. losses = races lost in a row on this level: each one makes them a touch slower,
// up to 5%, so nobody stays stuck for ever.
export function levelAI(n, losses = 0) {
  const t = clamp((n - 1) / 29, 0, 1), ease = 1 - Math.min(5, Math.max(0, losses - 1)) * 0.01;
  return {
    v: [lerp(0.78, 1.05, t) * ease, lerp(0.89, 1.13, t) * ease], skill: [lerp(0.7, 0.95, t), lerp(0.82, 1, t)],
    grid: n < 3 ? 5 : n < 8 ? 7 : 9, band: lerp(1, 0, t), grip: lerp(1, 1.13, t), boostAt: n < 10 ? null : [lerp(45, 20, t), lerp(80, 40, t)],
  };
}

export function openLevel(n) {
  const id = levelId(n);
  return findTrack(id) || registerTrack(levelDef(n));
}
