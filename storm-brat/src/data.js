// Numbers that shape the whole game. Change these to rebalance it.
export const sizeOf = L => 1 + (L - 1) * 0.19;
export const needXp = L => 31 * Math.pow(1.155, L - 1);
export const valueOf = n => Math.pow(1.155, n - 1);

export const REGIONS = [
  { name: 'Chicken Farm', lo: 1, hi: 11, R: 70, x: 0, z: 0, goal: 850, boss: 'moover', fog: '#bfe6f2', dust: '#b98d57' },
  { name: 'Sunny Pier', lo: 9, hi: 20, R: 95, x: 181, z: 0, goal: 3300, boss: 'claw', fog: '#bdeef5', dust: '#e9cf94' },
  { name: 'Dusty Gulch', lo: 17, hi: 29, R: 125, x: 243, z: -230, goal: 11800, boss: 'drill', fog: '#ffd9ae', dust: '#d98a4e' },
  { name: 'Frosty Peaks', lo: 26, hi: 39, R: 150, x: -42, z: -306, goal: 44000, boss: 'fridge', fog: '#dcebfb', dust: '#ffffff' },
  { name: 'Big Loud City', lo: 36, hi: 52, R: 180, x: -386, z: -238, goal: 165000, boss: 'calm', fog: '#ffcfc2', dust: '#a9a4a0' },
];
// need = size you must be to eat it, r = footprint, h = height
const T = (many, need, r, h, o = {}) => ({ many, need, r, h, ...o });
export const TYPES = {
  // farm
  corn: T('corn', 1, 0.4, 1.3), pumpkin: T('pumpkins', 1, 0.45, 0.7), chicken: T('chickens', 1, 0.4, 0.8, { run: 3.6 }), fence: T('fences', 2, 0.9, 0.8), hay: T('hay bales', 2, 0.8, 1.1), bush: T('bushes', 3, 0.8, 1.1),
  sheep: T('sheep', 3, 0.7, 1.2, { run: 3.2 }), scarecrow: T('scarecrows', 4, 0.5, 2.1), cow: T('cows', 5, 1, 1.7, { run: 3 }), tree: T('trees', 6, 1.2, 3.8), pickup: T('pickups', 7, 1.6, 1.9), tractor: T('tractors', 8, 1.6, 2.5), silo: T('silos', 9, 1.6, 6.5), house: T('farmhouses', 10, 3, 5), windmill: T('windmills', 10, 1.8, 7.5), barn: T('barns', 11, 4, 6),
  // pier
  ball: T('beach balls', 8, 0.7, 1.3), chair: T('deck chairs', 8, 0.9, 1.1), crab: T('crabs', 9, 0.8, 1, { run: 5 }), umbrella: T('umbrellas', 9, 1.4, 2.8), surf: T('surfboards', 10, 0.7, 3), palm: T('palm trees', 12, 1.5, 5.4), guard: T('lifeguard towers', 13, 1.7, 4), kiosk: T('snack stands', 14, 2, 3.6), icecream: T('ice cream trucks', 15, 2.4, 3.6), hut: T('beach houses', 16, 2.8, 5), boat: T('sailboats', 17, 2.6, 7), light: T('lighthouses', 19, 3, 12), wheel: T('Ferris wheels', 20, 5, 13),
  // gulch
  tumble: T('tumbleweeds', 16, 1.1, 2, { run: 9 }), barrel: T('barrels', 16, 1, 1.9), cactus: T('cactuses', 17, 1.3, 4), rock: T('boulders', 18, 2, 2.6), tent: T('tents', 19, 2.4, 3.2), wagon: T('wagons', 20, 2.6, 4), jeep: T('jeeps', 21, 2.8, 3.4), tower: T('water towers', 23, 2.6, 8.5), shop: T('shops', 24, 4, 6.5), train: T('train cars', 25, 4.4, 5), derrick: T('oil rigs', 26, 3, 11), saloon: T('saloons', 27, 5, 8.5), mesa: T('mesas', 29, 7, 12),
  // peaks
  penguin: T('penguins', 25, 1.4, 3, { run: 8 }), snowman: T('snowmen', 25, 1.7, 4.6), sled: T('sleds', 26, 2, 1.8), pine: T('pines', 27, 2.4, 8), igloo: T('igloos', 29, 3.6, 3.8), plow: T('snowplows', 30, 3.6, 5), spire: T('ice spires', 32, 3, 10), cabin: T('cabins', 33, 5, 7.5), lift: T('ski lifts', 34, 2.4, 13), chalet: T('chalets', 36, 6.5, 10), lodge: T('ski lodges', 39, 11, 15),
  // city
  lamp: T('street lamps', 34, 1.2, 9), car: T('cars', 35, 3.6, 3.6, { drive: 13 }), taxi: T('taxis', 35, 3.6, 3.8, { drive: 15 }), ctree: T('city trees', 36, 3, 8), hydrant: T('hydrants', 34, 1.2, 2.6), bus: T('buses', 38, 5.6, 5.6, { drive: 11 }), board: T('billboards', 39, 4.6, 12), town: T('townhouses', 41, 6, 13), store: T('stores', 42, 7.5, 9), office: T('offices', 45, 8, 24), crane: T('cranes', 46, 5, 32), tall: T('towers', 48, 8.5, 38), sky: T('skyscrapers', 51, 9.5, 54),
};
export const MISSIONS = [
  [['eat', 'chicken', 15], ['eat', 'cow', 8], ['zap', 4]],
  [['eat', 'crab', 10], ['combo', 25], ['eat', 'icecream', 4]],
  [['eat', 'cactus', 20], ['crack', 6], ['eat', 'train', 6]],
  [['eat', 'penguin', 15], ['zap', 14], ['eat', 'snowman', 12]],
  [['eat', 'taxi', 12], ['combo', 45], ['eat', 'sky', 3]],
];
export const missionText = m => m[0] === 'eat' ? `Eat ${m[2]} ${TYPES[m[1]].many}` : m[0] === 'zap' ? `Wreck ${m[1]} Calm Corp machines` : m[0] === 'crack' ? `Crack ${m[1]} things that are too big` : `Get a ${m[1]}x combo`;
export const missionGoal = m => m[0] === 'eat' ? m[2] : m[1];

export const BOSSES = {
  moover: { name: 'Moover 3000', line: 'Holy cow. It vacuums.', hp: 170, acts: ['inhale', 'charge', 'spray'] },
  claw: { name: 'Captain Clamp', line: 'He does not like your weather.', hp: 330, acts: ['slam', 'spray', 'charge', 'mines'] },
  drill: { name: 'Drillbert', line: 'Watch the ground.', hp: 560, acts: ['dig', 'ring', 'dig', 'summon'] },
  fridge: { name: 'Fridgezilla', line: 'Keep cool. He sure does.', hp: 850, acts: ['ring', 'slam', 'spray', 'summon', 'charge'] },
  calm: { name: 'Mister Calm', line: 'Boss of Calm Corp. He wants quiet skies forever.', hp: 1500, acts: ['spray', 'slam', 'ring', 'inhale', 'mines', 'charge', 'summon'] },
};
export const SKINS = [
  { id: 'dust', name: 'Dusty', cost: 0, perk: 'The original brat', a: '#e9d6b0', b: '#a87d4c', cloud: '#f4f1ea', },
  { id: 'rain', name: 'Drizzle', cost: 350, perk: 'Heals a heart every 15 seconds', a: '#8fe0ff', b: '#2b83c9', cloud: '#c9dcec' },
  { id: 'fire', name: 'Scorch', cost: 900, perk: 'Throws explode', a: '#ffcf3d', b: '#f0451d', cloud: '#5d4148' },
  { id: 'ice', name: 'Frosty', cost: 1600, perk: 'Enemies near you slow down', a: '#ffffff', b: '#6fc7ee', cloud: '#e8f7ff' },
  { id: 'zap', name: 'Sparky', cost: 2600, perk: 'Lightning hits enemies by itself', a: '#fff27a', b: '#6a4fd8', cloud: '#5a5474' },
  { id: 'candy', name: 'Sprinkle', cost: 3800, perk: 'Half again as many coins', a: '#ffffff', b: '#ff6fae', cloud: '#ffd3e8' },
  { id: 'night', name: 'Shadow', cost: 5500, perk: 'Dash twice as often', a: '#9a7bff', b: '#241a4d', cloud: '#372d63' },
  { id: 'boss', name: 'Big Mood', cost: -1, perk: 'Pulls from far away. Beat Mister Calm to get it', a: '#ffd23d', b: '#22c1a4', cloud: '#fff3c4' },
];
export const UPS = [
  { id: 'pull', name: 'Pull', text: 'Grab things from farther away' },
  { id: 'speed', name: 'Speed', text: 'Move faster' },
  { id: 'power', name: 'Power', text: 'Throw harder and carry more' },
  { id: 'heart', name: 'Hearts', text: 'One more heart' },
];
export const UPMAX = 6;
export const upCost = n => Math.round(90 * Math.pow(2, n) / 10) * 10;
export const newSave = () => ({ v: 1, coins: 0, level: 1, xp: 0, beaten: 0, mess: [0, 0, 0, 0, 0], prog: MISSIONS.map(m => m.map(() => 0)), ups: { pull: 0, speed: 0, power: 0, heart: 0 }, skins: ['dust'], skin: 'dust', best: [0, 0, 0, 0, 0], name: '', music: true, sfx: true, eaten: 0, region: 0, tips: {} });
