// Numbers and lists you can change to tune the game.
export const WALL = 7.2;          // half the width of the lane
export const ZONE_LEN = 8;        // planets per zone
export const PERFECT = 0.4;       // how close to the middle counts as a perfect catch (0 = dead centre, 1 = edge of the ring)
export const REVIVE_COST = 30;

// each planet: [kind, colour A, colour B, colour C, glow]  kind 0 = land and sea, 1 = gas bands, 2 = lava, 3 = ice
export const ZONES = [
  { name: 'Blue Drift', neb: ['#071a4d', '#1a6aa6', '#57e3ff'], accent: '#5ee6ff', root: 110,
    planets: [[0, '#16458f', '#3c9a58', '#cdb78c', '#6cc8ff'], [1, '#22559f', '#86cbf5', '#eef8ff', '#8fd3ff'], [3, '#7fb9dc', '#eef8ff', '#4f8fc4', '#bfe8ff']] },
  { name: 'Ember Reach', neb: ['#2c0714', '#a83a1a', '#ffb04a'], accent: '#ff9a4a', root: 98,
    planets: [[2, '#160b09', '#4a1c10', '#ff6a1a', '#ff7a3a'], [1, '#7e2a12', '#eb9a45', '#ffe2a6', '#ffa050'], [0, '#6a3018', '#c58246', '#f1d39c', '#ffb070']] },
  { name: 'Jade Hollow', neb: ['#042621', '#11876a', '#a3ffb5'], accent: '#7dffb8', root: 123.5,
    planets: [[0, '#0c5548', '#2fae6a', '#d4f28c', '#7dffb8'], [1, '#0d6253', '#69dcae', '#eaffda', '#9dffd0'], [3, '#59c9b4', '#e8fff6', '#1f8f86', '#aef5e4']] },
  { name: 'Violet Maw', neb: ['#180840', '#7129c4', '#ff7ae0'], accent: '#d08aff', root: 92.5,
    planets: [[1, '#35186f', '#a964e2', '#ffc4f2', '#d08aff'], [2, '#0e0818', '#2a1048', '#c050ff', '#b060ff'], [3, '#c79be8', '#fff0fb', '#8a4fc4', '#f0b8ff']] },
  { name: 'Solar Crown', neb: ['#2e1c03', '#c27f10', '#fff0a6'], accent: '#ffd36b', root: 110,
    planets: [[1, '#8f520a', '#eebb3d', '#fff5c4', '#ffd36b'], [2, '#1a1004', '#5a3408', '#ffc21a', '#ffb030'], [0, '#8a5a1a', '#d6a24a', '#fff0c0', '#ffe08a']] },
  { name: 'Deep Black', neb: ['#04040d', '#262b50', '#b9c8ff'], accent: '#b9c8ff', root: 82.4,
    planets: [[0, '#181c2e', '#46507c', '#c2d2ff', '#9ab0ff'], [3, '#aab8e0', '#ffffff', '#5a6aa8', '#dfe8ff'], [2, '#06080f', '#101a36', '#40a0ff', '#5ab0ff']] },
];

export const SKINS = [
  { id: 'comet', name: 'Comet', cost: 0, col: '#5ee6ff' },
  { id: 'ember', name: 'Ember', cost: 50, col: '#ff8a3c' },
  { id: 'jade', name: 'Jade', cost: 120, col: '#5dffa6' },
  { id: 'orchid', name: 'Orchid', cost: 220, col: '#ff6ad5' },
  { id: 'aurum', name: 'Aurum', cost: 360, col: '#ffd24a' },
  { id: 'frost', name: 'Frost', cost: 520, col: '#e6f4ff' },
  { id: 'phantom', name: 'Phantom', cost: 720, col: '#9b6bff' },
  { id: 'prism', name: 'Prism', cost: 1000, col: 'rainbow' },
];

const MISSIONS = [
  { t: 'Reach 5 planets in one run', k: 'planets', n: 5, r: 10 },
  { t: 'Land 3 perfect catches in one run', k: 'perfects', n: 3, r: 15 },
  { t: 'Collect 12 star shards in one run', k: 'shards', n: 12, r: 15 },
  { t: 'Reach Ember Reach (zone 2)', k: 'zone', n: 2, r: 20 },
  { t: 'Score 25 in one run', k: 'score', n: 25, r: 25 },
  { t: 'Land 4 perfect catches in a row', k: 'streak', n: 4, r: 30 },
  { t: 'Bounce off a wall, then catch a planet', k: 'banks', n: 1, r: 25 },
  { t: 'Reach Jade Hollow (zone 3)', k: 'zone', n: 3, r: 40 },
  { t: 'Score 60 in one run', k: 'score', n: 60, r: 50 },
  { t: 'Reach Violet Maw (zone 4)', k: 'zone', n: 4, r: 60 },
  { t: 'Land 7 perfect catches in a row', k: 'streak', n: 7, r: 60 },
  { t: 'Score 100 in one run', k: 'score', n: 100, r: 100 },
  { t: 'Reach Solar Crown (zone 5)', k: 'zone', n: 5, r: 100 },
  { t: 'Score 160 in one run', k: 'score', n: 160, r: 150 },
  { t: 'Reach Deep Black (zone 6)', k: 'zone', n: 6, r: 200 },
];
export function mission(i) {
  if (i < MISSIONS.length) return MISSIONS[i];
  const n = 200 + 40 * (i - MISSIONS.length);
  return { t: `Score ${n} in one run`, k: 'score', n, r: 120 };
}
