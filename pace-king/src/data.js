// Pace King: numbers and lists. No drawing here.

// One real second is TS race seconds, and TS race metres is one metre of scenery.
export const TS = 10;
// Distance between the three lanes, in metres of scenery.
export const LANE = 2.1;

// top = average speed (m/s) of the fastest rival. Set with test/bots.mjs. cv = what one road coin is worth. diff = how many obstacles.
// ts = how many race seconds pass in one real second. Long races run faster, so a marathon takes about five minutes.
export const RACES = [
  {id: 'park3k', no: 101, name: 'Park Fun Run', short: '3K', km: 3, field: 6, top: 3.45, prize: [60, 35, 20], theme: 'park', cv: 1, diff: 0.25, ts: 10},
  {id: 'city5k', no: 205, name: 'City 5K', short: '5K', km: 5, field: 8, top: 3.78, prize: [110, 65, 40], theme: 'city', cv: 1, diff: 0.35, ts: 10},
  {id: 'river10k', no: 310, name: 'Riverside 10K', short: '10K', km: 10, field: 8, top: 4.15, prize: [240, 140, 85], theme: 'river', cv: 1, diff: 0.48, ts: 14},
  {id: 'coast21k', no: 421, name: 'Coast Half Marathon', short: '21K', km: 21.1, field: 10, top: 4.56, prize: [550, 320, 190], theme: 'coast', cv: 2, diff: 0.6, ts: 20},
  {id: 'capital42k', no: 542, name: 'Capital Marathon', short: '42K', km: 42.195, field: 10, top: 5.12, prize: [1300, 760, 450], theme: 'capital', cv: 2, diff: 0.75, ts: 28},
  {id: 'world42k', no: 1, name: 'World Final Marathon', short: '42K', km: 42.195, field: 12, top: 5.8, prize: [3200, 1900, 1100], theme: 'night', cv: 3, diff: 0.9, ts: 28},
];

export const SHOES = [
  {id: 'old', name: 'Old Sneakers', price: 0, stride: 0, eff: 0, col: 0x8b95a3, sole: 0xd9dde3, text: 'They have seen better days.'},
  {id: 'road', name: 'Road Runner', price: 150, stride: 0.045, eff: 0.02, col: 0x2b7fff, sole: 0xffffff, text: 'Light and bouncy.'},
  {id: 'tempo', name: 'Tempo Pro', price: 450, stride: 0.09, eff: 0.04, col: 0xff5a36, sole: 0xffffff, text: 'Made for fast days.'},
  {id: 'carbon', name: 'Carbon Flash', price: 1200, stride: 0.14, eff: 0.06, col: 0x19c79a, sole: 0x18202c, text: 'A carbon plate in every step.'},
  {id: 'aero', name: 'Aero Elite', price: 2600, stride: 0.2, eff: 0.08, col: 0xa64dff, sole: 0xf4f4f8, text: 'What the champions wear.'},
  {id: 'gold', name: 'Golden Legend', price: 6500, stride: 0.26, eff: 0.1, col: 0xf5b921, sole: 0xffffff, glow: 1, text: 'They glow. Nobody knows why.'},
];

// pool = bigger energy tank, heavy = slower, regen = faster recovery, green = cheaper green zone
export const MEALS = [
  {id: 'toast', name: 'Plain toast', price: 0, leaf: 2, pool: 0, text: 'Basic fuel. Always in the kitchen.'},
  {id: 'burger', name: 'Burger and fries', price: 12, leaf: 1, pool: 0.08, heavy: 0.04, text: '+8% energy, but heavy: 4% slower.'},
  {id: 'oats', name: 'Oatmeal with banana', price: 25, leaf: 3, pool: 0.15, text: '+15% energy.'},
  {id: 'chicken', name: 'Chicken, rice and veggies', price: 60, leaf: 4, pool: 0.22, regen: 0.3, text: '+22% energy. You recover 30% faster.'},
  {id: 'pasta', name: 'Whole-wheat pasta', price: 110, leaf: 4, pool: 0.32, text: '+32% energy. The classic marathon meal.'},
  {id: 'salmon', name: 'Salmon, quinoa and greens', price: 220, leaf: 5, pool: 0.38, green: 0.15, text: '+38% energy. Green zone costs 15% less.'},
];

// Amounts are parts of the energy tank.
export const SNACKS = [
  {id: 'candy', name: 'Candy bar', price: 6, leaf: 1, now: 0.1, crash: 0.06, text: '+10% energy now, then a sugar crash takes 6% back.'},
  {id: 'banana', name: 'Banana', price: 15, leaf: 4, now: 0.16, text: '+16% energy.'},
  {id: 'orange', name: 'Orange slices', price: 24, leaf: 5, now: 0.13, unwall: 1, text: '+13% energy. Breaks the wall at once.'},
  {id: 'dates', name: 'Dates and nuts', price: 38, leaf: 5, now: 0.07, slow: 0.25, dur: 20, text: '+32% energy, released slowly.'},
  {id: 'coco', name: 'Coconut water', price: 48, leaf: 4, now: 0.15, effAmt: 0.2, effT: 30, text: '+15% energy. Use 20% less energy for 30 s.'},
  {id: 'gel', name: 'Energy gel', price: 65, leaf: 3, now: 0.26, boost: 0.04, boostT: 20, text: '+26% energy and 4% faster for 20 s.'},
];

export const DRILLS = [
  {id: 'end', stat: 'end', name: 'Steady Run', dur: 45, text: 'Follow the moving green band.', gain: 'Bigger energy tank and a faster green zone'},
  {id: 'spd', stat: 'spd', name: 'Sprint Intervals', dur: 40, text: 'Sprint and jog when the coach calls.', gain: 'Longer stride: more speed from every step'},
  {id: 'rhy', stat: 'rhy', name: 'Metronome', dur: 40, text: 'Tap each foot exactly on the beat.', gain: 'Hold your pace longer without tapping'},
];

export const STATS = {end: 'Endurance', spd: 'Speed', rhy: 'Rhythm'};

export const NAMES = ['Kip', 'Ana', 'Mo', 'Yuki', 'Tariq', 'Lena', 'Diego', 'Sven', 'Amara', 'Jo', 'Luca', 'Nia', 'Hugo', 'Ines', 'Ravi', 'Tess', 'Omar', 'Maya', 'Felix', 'Zuri'];

// Goals: three are active at a time. n(level) is the target, and each one gets harder after you beat it.
export const GOALS = [
  {id: 'coins', n: l => 25 + 15 * l, text: n => `Grab ${n} coins in one run`},
  {id: 'clears', n: l => 4 + 3 * l, text: n => `Jump ${n} hurdles in one run`},
  {id: 'passes', n: l => 3 + 2 * l, text: n => `Pass ${n} runners in one race`},
  {id: 'turbos', n: l => 2 + l, text: n => `Use TURBO ${n} times in one run`},
  {id: 'clean', n: l => 1 + l, text: n => `Run ${n} km without hitting anything`},
  {id: 'zone', n: l => Math.min(95, 50 + 10 * l), text: n => `Score ${n} or more in a sprint zone`},
  {id: 'medal', n: () => 1, text: () => 'Win a medal'},
  {id: 'km', n: l => 3 + 3 * l, text: n => `Run ${n} km in one go`},
];
export const goalPay = l => 30 + 20 * l;
