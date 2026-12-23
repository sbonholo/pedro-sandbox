// Every track in the game: its shape (control points of a closed loop, in metres: x, height, z),
// the special sections on it, and the look of the space around it.
// Positions on the track are fractions of a lap (0..1). Tracks with `auto: true` get their pads,
// recharge strips, rocks, debris and energy curtains placed by autoFeatures() in data.js.

const ring = (count, fn) => Array.from({ length: count }, (_, i) => fn((i / count) * Math.PI * 2, i));

export const TRACKS = [
  {
    id: 'highway', name: 'Asteroid Highway', blurb: 'Blue space, giant rocks, a corkscrew and a split road.',
    ctrl: [
      [0, 0, 0], [360, 0, 0], [720, 14, -30], [1010, 70, -190], [1120, 120, -470],
      [1010, 100, -740], [760, 40, -850], [520, -30, -760], [420, -70, -540], [200, -60, -420],
      [-20, -30, -560], [-250, 20, -540], [-450, 70, -680], [-700, 100, -760], [-900, 80, -560],
      [-880, 40, -300], [-720, 10, -90], [-440, 0, 0],
    ],
    feat: {
      twists: [{ a: 0.04, b: 0.1, turns: 1 }],
      narrow: [{ a: 0.655, b: 0.715, hw: 9.5 }],
      split: { a: 0.262, b: 0.348, hw: 22, island: 2.6 },
      bridge: { a: 0.43, b: 0.47 },
      pads: [
        { f: 0.018, d: 0 }, { f: 0.118, d: -6 }, { f: 0.198, d: -5 }, { f: 0.288, d: -12 }, { f: 0.318, d: -12 },
        { f: 0.79, d: -4 }, { f: 0.865, d: 6 }, { f: 0.955, d: -5 },
      ],
      recharge: [
        { a: 0.15, b: 0.168, d0: -11, d1: -3 }, { a: 0.28, b: 0.33, d0: 7, d1: 17 },
        { a: 0.9, b: 0.918, d0: 2, d1: 11 },
      ],
      rocks: [
        { f: 0.135, d: 8, r: 3 }, { f: 0.185, d: 9, r: 3.2 }, { f: 0.24, d: 7, r: 2.6 },
        { f: 0.62, d: 6, r: 3.2 }, { f: 0.775, d: 7, r: 3 }, { f: 0.8, d: 9.5, r: 2.6 },
        { f: 0.845, d: 6, r: 3.4 }, { f: 0.893, d: -8, r: 3 }, { f: 0.975, d: 8, r: 2.8 },
      ],
      movers: [
        { f: 0.218, c: 0, amp: 8.5, w: 0.6, ph: 0.4, r: 2.3 }, { f: 0.636, c: 0, amp: 8, w: 0.7, ph: 2.1, r: 2.2 },
        { f: 0.822, c: 0, amp: 9, w: 0.55, ph: 4.0, r: 2.4 },
      ],
      barriers: [{ f: 0.372, side: -1 }, { f: 0.398, side: 1 }, { f: 0.745, side: 1 }, { f: 0.938, side: 1 }],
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
];

// Tracks players made in the builder (see builder.js). They are added here while the game runs,
// so every part of the game finds them the same way as the built-in ones.
const CUSTOM = new Map();
export function registerTrack(def) { CUSTOM.set(def.id, def); return def; }
export function unregisterTrack(id) { CUSTOM.delete(id); }
export function findTrack(id) { return TRACKS.find((t) => t.id === id) || CUSTOM.get(id) || null; }
export function customTracks() { return [...CUSTOM.values()].filter((d) => d.saved); }
