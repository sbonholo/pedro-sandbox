// Every track in the game: its shape (control points of a closed loop, in metres: x, height, z),
// the special sections on it, and the look of the space around it.
// Positions on the track are fractions of a lap (0..1). Tracks with `auto: true` get their pads,
// recharge strips, rocks, debris and energy curtains placed by autoFeatures() in data.js.

import { circuit, SHAPES } from './circuit.js';

const ring = (count, fn) => Array.from({ length: count }, (_, i) => fn((i / count) * Math.PI * 2, i));

export const TRACKS = [
  {
    id: 'highway', name: 'Asteroid Highway', blurb: 'Jump the broken road, then dive 470 metres into a giant curve.',
    rev: 2, // the shape changed in version 0.7.0, so times start fresh (see trackKey in board.js)
    ctrl: [
      [0, 0, 0], [360, 0, 0], [720, 14, -30], [1010, 70, -190], [1120, 120, -470],
      [1010, 115, -740], [760, 75, -850], [520, 30, -760], [420, 15, -540], [200, 45, -420],
      // The long climb, the crest, and the drop.
      [-20, 110, -560], [-250, 195, -560], [-450, 275, -680], [-640, 335, -750], [-800, 350, -760],
      [-895, 312, -760], [-985, 170, -760], [-1070, 25, -760], [-1165, -90, -760], [-1310, -126, -755],
      // The giant curve at the bottom, and the straight home.
      [-1540, -112, -695], [-1700, -88, -545], [-1740, -58, -370], [-1680, -28, -200], [-1540, -6, -60], [-1340, 0, 0], [-1000, 0, 0], [-500, 0, 0],
    ],
    feat: {
      twists: [{ a: 0.03, b: 0.0753, turns: 1 }],
      narrow: [{ a: 0.475, b: 0.505, hw: 10.5 }],
      split: { a: 0.1967, b: 0.261, hw: 22, island: 2.6 },
      bridge: { a: 0.3215, b: 0.3515 },
      // Broken road: f = where the ramp ends, len = metres of missing road, up = launch speed, g = pull back down.
      jumps: [{ f: 0.095, len: 90, up: 20, g: 26 }, { f: 0.885, len: 130, up: 26, g: 25 }],
      plunge: { a: 0.537, b: 0.625 },
      pads: [
        { f: 0.0135, d: 0 }, { f: 0.082, d: -6 }, { f: 0.082, d: 6 }, { f: 0.1489, d: -5 }, { f: 0.2162, d: -12 }, { f: 0.239, d: -12 },
        { f: 0.547, d: 0 }, { f: 0.571, d: 0 }, { f: 0.595, d: 0 }, { f: 0.86, d: -6 }, { f: 0.86, d: 6 }, { f: 0.942, d: -4 },
      ],
      recharge: [
        { a: 0.135, b: 0.148, d0: -11, d1: -3 }, { a: 0.2102, b: 0.2475, d0: 7, d1: 17 },
        { a: 0.514, b: 0.53, d0: -5, d1: 5 }, { a: 0.838, b: 0.852, d0: 2, d1: 11 },
      ],
      rocks: [
        { f: 0.155, d: 9, r: 3.2 }, { f: 0.1802, d: 7, r: 2.6 }, { f: 0.4649, d: 6, r: 3.2 },
        { f: 0.74, d: 7, r: 3 }, { f: 0.765, d: -8, r: 2.8 }, { f: 0.82, d: 8, r: 3 },
        { f: 0.95, d: -8, r: 3 }, { f: 0.978, d: 8, r: 2.8 },
      ],
      movers: [
        { f: 0.1637, c: 0, amp: 8.5, w: 0.6, ph: 0.4, r: 2.3 }, { f: 0.508, c: 0, amp: 8, w: 0.7, ph: 2.1, r: 2.2 },
        { f: 0.785, c: 0, amp: 9, w: 0.55, ph: 4.0, r: 2.4 },
      ],
      barriers: [{ f: 0.2788, side: -1 }, { f: 0.2978, side: 1 }, { f: 0.803, side: 1 }, { f: 0.963, side: 1 }],
    },
    theme: {
      // Sunny blue space: hard white sunlight from above, blue haze that swallows the far rocks.
      sky: { base0: [0.012, 0.055, 0.19], base1: [0.03, 0.15, 0.46], nebA: [0.03, 0.17, 0.5], nebB: [0.08, 0.34, 0.75],
        fil: [0.35, 0.6, 0.95], vio: [0.02, 0.06, 0.2], band: [0.08, 0.16, 0.34], sunCol: [1.0, 0.95, 0.86], seed: 0, mist: 1 },
      fog: 0x2c5c9e, fogDensity: 0.00062, sun: [-0.42, 0.8, 0.3], sunColor: 0xfff6e8, sunPower: 3.6, hemi: [0x5f8cff, 0x101a34],
      rockTint: 0xe6ecff, stars: 0.35, giants: 1.7,
      planets: [
        { r: 4600, at: [15500, 2600, -7200], kind: 'gas', seed: 3, tw: 1024, atmo: [0.25, 0.6, 1.5], ring: true, tilt: 0.3 },
        { r: 950, at: [-3900, 1300, 3300], kind: 'rust', seed: 8, atmo: [0.9, 0.35, 0.15], tilt: 0.1 },
        { r: 1700, at: [-9500, -2600, -9800], kind: 'ice', seed: 14, atmo: [0.4, 0.9, 1.3], tilt: -0.2 },
      ],
    },
  },
  {
    id: 'nebula', name: 'Nebula Rush', blurb: 'A long, fast run through pink and purple clouds.', auto: true, seed: 21, rocks: 8,
    // A long, wide loop with big climbs: the fastest track.
    ctrl: [
      [0, 0, 0], [650, 0, 0], [1250, 30, -90], [1750, 110, -380], [1950, 170, -820], [1820, 150, -1270],
      [1420, 70, -1560], [880, -10, -1620], [420, -80, -1420], [40, -110, -1520], [-420, -70, -1780],
      [-980, 10, -1720], [-1400, 80, -1360], [-1520, 110, -860], [-1280, 70, -400], [-720, 20, -90],
    ],
    feat: {
      twists: [{ a: 0.045, b: 0.1, turns: 1 }],
      bridge: { a: 0.56, b: 0.6 },
      split: { a: 0.3, b: 0.37, hw: 22, island: 2.6 },
    },
    theme: {
      sky: { base0: [0.012, 0.003, 0.03], base1: [0.06, 0.015, 0.11], nebA: [0.5, 0.06, 0.4], nebB: [0.3, 0.12, 0.75],
        fil: [1.0, 0.45, 0.85], vio: [0.1, 0.35, 0.7], band: [0.3, 0.12, 0.35], sunCol: [1.0, 0.7, 0.9], seed: 37 },
      edge: [0.95, 0.1, 0.5], sunPower: 3.0,
      fog: 0x2a0d3d, fogDensity: 0.00016, sun: [0.6, 0.35, -0.72], sunColor: 0xffd6f2, hemi: [0xc070ff, 0x140818],
      rockTint: 0xd8c4e8, stars: 0.9,
      planets: [
        { r: 3800, at: [-14000, 3000, -9000], kind: 'gas', seed: 11, tw: 1024, atmo: [1.4, 0.4, 1.3], tilt: -0.25, pal: 'pink' },
        { r: 1300, at: [9000, 1800, 4000], kind: 'ice', seed: 5, atmo: [0.5, 1.4, 1.3], tilt: 0.2, pal: 'teal' },
        { r: 700, at: [4000, -1600, -9000], kind: 'rust', seed: 19, atmo: [1.3, 0.5, 0.9], tilt: 0 },
      ],
    },
  },
  {
    id: 'blackhole', name: 'Black Hole Circuit', blurb: 'Dark, tight and twisty, next to a giant black hole.', auto: true, seed: 33, rocks: 7, barriers: 3,
    // Short and technical: lots of turns, two corkscrews.
    ctrl: [
      [0, 0, 0], [320, 0, 0], [560, 20, -110], [640, 50, -380], [500, 80, -600], [250, 60, -620],
      [80, 20, -760], [120, -20, -1020], [380, -40, -1130], [620, -10, -1300], [520, 30, -1560],
      [180, 60, -1600], [-150, 70, -1440], [-260, 40, -1150], [-480, 10, -950], [-560, -10, -620],
      [-440, -10, -300], [-220, 0, -40],
    ],
    feat: {
      twists: [{ a: 0.035, b: 0.085, turns: 1 }, { a: 0.585, b: 0.63, turns: -1 }],
      narrow: [{ a: 0.84, b: 0.89, hw: 10 }],
    },
    theme: {
      sky: { base0: [0.004, 0.002, 0.006], base1: [0.02, 0.008, 0.03], nebA: [0.22, 0.05, 0.25], nebB: [0.45, 0.16, 0.05],
        fil: [1.0, 0.5, 0.2], vio: [0.35, 0.08, 0.45], band: [0.12, 0.06, 0.1], sunCol: [1.0, 0.6, 0.35], seed: 71 },
      edge: [1.0, 0.34, 0.03], sunPower: 3.2,
      fog: 0x120608, fogDensity: 0.00019, sun: [0.3, 0.5, 0.8], sunColor: 0xffb070, hemi: [0x9a5cff, 0x1a0804],
      rockTint: 0xb8a8a0, stars: 0.7,
      blackHole: { at: [-5200, 1900, -7200], r: 1300 },
      planets: [{ r: 600, at: [7000, -1200, 3000], kind: 'rust', seed: 23, atmo: [1.2, 0.4, 0.2], tilt: 0 }],
    },
  },
  {
    id: 'ring', name: 'Planetary Ring', blurb: 'Fly a giant circle high above a ringed planet.', auto: true, seed: 47, rocks: 8,
    // A big wavy circle around a planet below; the road climbs and dives as it goes round.
    ctrl: ring(16, (a) => {
      const r = 1150 + 250 * Math.sin(3 * a);
      return [r * Math.sin(a), 140 * Math.sin(2 * a + 0.6) + 40, -1150 + r * Math.cos(a)];
    }),
    feat: {
      twists: [{ a: 0.43, b: 0.48, turns: 1 }],
      split: { a: 0.68, b: 0.75, hw: 22, island: 2.6 },
      bridge: { a: 0.2, b: 0.24 },
    },
    theme: {
      sky: { base0: [0.003, 0.012, 0.025], base1: [0.01, 0.06, 0.1], nebA: [0.02, 0.22, 0.32], nebB: [0.1, 0.45, 0.55],
        fil: [0.5, 0.9, 1.0], vio: [0.15, 0.25, 0.55], band: [0.12, 0.2, 0.28], sunCol: [1.0, 0.92, 0.75], seed: 113 },
      edge: [1.0, 0.3, 0.04], sunPower: 3.4,
      fog: 0x0b2630, fogDensity: 0.00012, sun: [-0.6, 0.5, 0.6], sunColor: 0xfff2d8, hemi: [0x7fd0ff, 0x0b1216],
      rockTint: 0xe8dcc8, stars: 1,
      planets: [
        { r: 1300, at: [0, -1500, -1150], kind: 'gas', seed: 29, tw: 1024, atmo: [1.2, 0.9, 0.5], ring: true, tilt: 0.12, pal: 'gold', near: true },
        { r: 500, at: [6000, 900, -8000], kind: 'ice', seed: 31, atmo: [0.5, 1.0, 1.4], tilt: 0 },
      ],
    },
  },
  {
    id: 'storm', name: 'Galaxy Storm', blurb: 'A figure eight under a blazing galaxy. The road crosses itself.', auto: true, seed: 59, rocks: 9, movers: 5,
    // A figure eight: the two lanes cross at the start, one 140 metres above the other.
    ctrl: ring(18, (a) => [1250 * Math.sin(a), 75 * Math.cos(a) + 55 * Math.sin(3 * a), -760 * Math.sin(2 * a)]),
    feat: {
      twists: [{ a: 0.14, b: 0.19, turns: 1 }, { a: 0.64, b: 0.69, turns: -1 }],
      narrow: [{ a: 0.4, b: 0.45, hw: 10 }],
    },
    theme: {
      sky: { base0: [0.006, 0.006, 0.02], base1: [0.03, 0.03, 0.09], nebA: [0.05, 0.25, 0.5], nebB: [0.45, 0.15, 0.55],
        fil: [0.4, 0.8, 1.0], vio: [0.6, 0.2, 0.7], band: [0.55, 0.45, 0.75], bandK: 2.2, sunCol: [0.85, 0.9, 1.0], seed: 151 },
      edge: [0.25, 0.3, 1.0], sunPower: 3.0,
      fog: 0x101436, fogDensity: 0.00014, sun: [0.2, 0.7, -0.68], sunColor: 0xdfe8ff, hemi: [0x8aa0ff, 0x0c0c1e],
      rockTint: 0xc8d0e8, stars: 1.6, storm: true,
      planets: [
        { r: 2600, at: [12000, -2500, 6000], kind: 'ice', seed: 41, atmo: [0.5, 0.8, 1.6], tilt: 0.3 },
        { r: 900, at: [-8000, 2500, -6000], kind: 'gas', seed: 43, atmo: [1.0, 0.4, 1.4], tilt: -0.2, pal: 'pink' },
      ],
    },
  },
  (() => {
    // A Formula 1 style circuit: long straights, hairpins, esses, a jump, and a drop into a giant corner. No rocks.
    const c = circuit({ poly: SHAPES[1], seed: 5, scale: 1.0, tight: 1.05, hills: 16, drops: 1, drop: 330, jumps: 1, gap: 95, twists: 0 });
    return {
      id: 'grandprix', name: 'Grand Prix', blurb: 'Lights out! Grandstands, long straights, hairpins and one huge drop.', auto: true, gp: true, seed: 5, rocks: 0, movers: 0, barriers: 0,
      ctrl: c.ctrl, feat: { ...c.feat, hw: 16 },
      theme: {
        // Sunset: warm light low over the track, deep violet above.
        sky: { base0: [0.03, 0.03, 0.13], base1: [0.2, 0.08, 0.24], nebA: [0.42, 0.13, 0.2], nebB: [0.75, 0.33, 0.14],
          fil: [1.0, 0.6, 0.35], vio: [0.1, 0.12, 0.42], band: [0.5, 0.22, 0.14], bandK: 1.3, sunCol: [1.0, 0.72, 0.4], seed: 203, mist: 0.35 },
        edge: [1, 0.03, 0.03], fog: 0x5a3350, fogDensity: 0.0004, sun: [0.55, 0.52, 0.5], sunColor: 0xffd9ac, sunPower: 3.8, hemi: [0xa88cff, 0x24121c],
        rockTint: 0xf2dccf, stars: 0.6,
        planets: [
          { r: 3200, at: [13000, 1800, 5000], kind: 'gas', seed: 61, tw: 1024, atmo: [1.5, 0.7, 0.35], ring: true, tilt: 0.25, pal: 'gold' },
          { r: 900, at: [-7000, 2600, -5000], kind: 'ice', seed: 67, atmo: [0.6, 0.9, 1.5], tilt: 0.1 },
        ],
      },
    };
  })(),
];

// Tracks players made in the builder (see builder.js). They are added here while the game runs,
// so every part of the game finds them the same way as the built-in ones.
const CUSTOM = new Map();
export function registerTrack(def) { CUSTOM.set(def.id, def); return def; }
export function unregisterTrack(id) { CUSTOM.delete(id); }
export function findTrack(id) { return TRACKS.find((t) => t.id === id) || CUSTOM.get(id) || null; }
export function customTracks() { return [...CUSTOM.values()].filter((d) => d.saved); }
