// The three tracks as data only: control points of a closed centre line, road width, and a look.
// Points are [x, z, height, halfWidth]. Units are metres. The race starts at the first point,
// driving toward the second. Shapes were checked with tools/plot-tracks.mjs (no self-crossing,
// tightest bends where they were meant to be).

export const TRACKS = [
  {
    id: 'tokyo',
    name: 'Tokyo Midnight Expressway',
    short: 'Tokyo Expressway',
    blurb: 'Elevated highway through a neon city. Long sweepers, two tunnels, wet asphalt.',
    seed: 7,
    wet: 1,
    challengeTarget: 60000,
    tandemTarget: 70000,
    points: [
      [0, 0, 12, 8], [0, 140, 12, 8], [8, 290, 14, 8], [60, 420, 17, 8.5], [170, 505, 19, 8.5],
      [320, 530, 19, 8.5], [460, 488, 17, 8], [548, 392, 14, 8], [572, 270, 12, 8],
      [538, 160, 10, 8], [470, 92, 9, 8], [440, 10, 9, 8], [478, -80, 10, 8], [530, -170, 12, 8],
      [520, -280, 14, 8.5], [430, -350, 16, 8.5], [300, -362, 17, 8.5], [190, -320, 16, 8],
      [130, -250, 15, 8], [52, -232, 14, 8], [-2, -180, 13, 8], [-12, -90, 12, 8],
    ],
    // Tunnels as [startFraction, endFraction] of the lap.
    tunnels: [[0.155, 0.235], [0.6, 0.665]],
  },
  {
    id: 'touge',
    name: 'Mount Akina Touge',
    short: 'Akina Touge',
    blurb: 'Narrow mountain pass. Hairpins, guardrails, pine forest and fog.',
    seed: 23,
    wet: 0.35,
    challengeTarget: 45000,
    tandemTarget: 52000,
    points: [
      [0, 0, 0, 5], [0, 110, 4, 5], [-20, 210, 10, 5], [-72, 262, 16, 5], [-126, 238, 20, 5.5],
      [-132, 182, 23, 5.5], [-92, 140, 27, 5], [-60, 100, 31, 5], [-86, 52, 35, 5.5],
      [-150, 40, 39, 5.5], [-212, 70, 44, 5], [-262, 128, 50, 5], [-268, 210, 56, 5],
      [-228, 290, 62, 5], [-160, 340, 67, 5], [-116, 382, 70, 5.5], [-140, 428, 72, 5.5],
      [-212, 430, 74, 5], [-300, 404, 75, 5], [-372, 360, 74, 5], [-398, 280, 70, 5],
      [-392, 170, 63, 5], [-378, 60, 55, 5], [-350, -40, 46, 5], [-300, -108, 38, 5.5],
      [-254, -88, 33, 5.5], [-236, -36, 29, 5], [-196, -8, 25, 5], [-150, -42, 20, 5.5],
      [-142, -100, 15, 5.5], [-100, -140, 10, 5], [-40, -120, 5, 5], [-6, -66, 1, 5],
    ],
    tunnels: [],
  },
  {
    id: 'underground',
    name: 'Neon Underground Circuit',
    short: 'Underground',
    blurb: 'A closed circuit under the city. Concrete, glowing kerbs, technical corners.',
    seed: 41,
    wet: 0.6,
    challengeTarget: 50000,
    tandemTarget: 58000,
    points: [
      [0, 0, 0, 7], [0, 120, 0, 7], [18, 200, 0, 7], [80, 236, 1, 7.5], [150, 220, 2, 7.5],
      [180, 160, 3, 7], [160, 100, 3, 7], [190, 40, 3, 7.5], [262, 28, 2, 7.5], [318, 70, 1, 7],
      [340, 150, 0, 7], [392, 190, 0, 7.5], [450, 150, 0, 7.5], [458, 40, 1, 7],
      [430, -70, 2, 7], [360, -130, 3, 7.5], [270, -128, 3, 7.5], [222, -80, 2, 7],
      [150, -96, 1, 7.5], [90, -150, 0, 7.5], [24, -128, 0, 7], [0, -64, 0, 7],
    ],
    tunnels: [[0, 1]],
  },
];

export const trackById = (id) => TRACKS.find((t) => t.id === id) || TRACKS[0];
