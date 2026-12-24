// Everything that defines the game's content: items, recipes, buildings, research, goals.
export const CH = 12;            // tiles per land plot side
export const NP = 5;             // plots per world side
export const W = CH * NP;        // world size in tiles
export const PACK = 64;          // item index + PACK = boxed version

const I = [
  // id, name, value, raw?, colour
  ['iron_ore', 'Iron ore', 1, 1, 0x9a5b41], ['copper_ore', 'Copper ore', 1, 1, 0x3f9d8a], ['coal', 'Coal', 1, 1, 0x2a2c31],
  ['sand', 'Silica sand', 1, 1, 0xe2c48a], ['oil', 'Crude oil', 2, 1, 0x34506b], ['lithium', 'Lithium', 3, 1, 0xd9b8f0],
  ['iron', 'Iron ingot', 4, 0, 0xaab4bd], ['copper', 'Copper ingot', 4, 0, 0xd9804a], ['steel', 'Steel beam', 20, 0, 0x6f8396],
  ['glass', 'Glass', 7, 0, 0x9fdcea], ['gear', 'Gear', 14, 0, 0xc3cbd2], ['wire', 'Copper wire', 8, 0, 0xe58b47],
  ['plastic', 'Plastic', 10, 0, 0xf2f2ee], ['toy', 'Toy truck', 80, 0, 0xe8412c], ['circuit', 'Circuit board', 55, 0, 0x1f8f57],
  ['engine', 'Engine', 150, 0, 0x8a939c], ['battery', 'Battery', 62, 0, 0x2fb36a], ['display', 'Display', 155, 0, 0x2f7fe0],
  ['phone', 'Smartphone', 620, 0, 0x20242b], ['laptop', 'Laptop', 980, 0, 0xb9c0c8], ['robot', 'Service robot', 1650, 0, 0xf4f6f8],
  ['car', 'Electric car', 3400, 0, 0xd4202a], ['satellite', 'Satellite', 11000, 0, 0xe0b040], ['rocket', 'Rocket', 48000, 0, 0xf2f4f6],
];
export const ITEMS = I.map(([id, n, v, raw, c], k) => ({ id, n, v, raw: !!raw, c, k }));
export const K = Object.fromEntries(ITEMS.map(i => [i.id, i.k]));

// recipe: id, building, inputs, output, seconds, research needed
const R = [
  ['s_iron', 'silo', {}, 'iron_ore', 1, 0], ['s_copper', 'silo', {}, 'copper_ore', 1, 'copper'], ['s_coal', 'silo', {}, 'coal', 1.2, 'steel'],
  ['s_sand', 'silo', {}, 'sand', .8, 'glass'], ['s_oil', 'silo', {}, 'oil', 1, 'chem'], ['s_lithium', 'silo', {}, 'lithium', 1.4, 'battery'],
  ['iron', 'smelter', { iron_ore: 1 }, 'iron', 2, 0], ['copper', 'smelter', { copper_ore: 1 }, 'copper', 2, 'copper'],
  ['steel', 'smelter', { iron: 2, coal: 1 }, 'steel', 3, 'steel'], ['glass', 'smelter', { sand: 2 }, 'glass', 2, 'glass'],
  ['gear', 'press', { iron: 2 }, 'gear', 2, 0], ['wire', 'press', { copper: 1 }, 'wire', 1.4, 'copper'],
  ['plastic', 'refinery', { oil: 2 }, 'plastic', 1.8, 'chem'], ['battery', 'refinery', { lithium: 2, copper: 1, plastic: 1 }, 'battery', 4, 'battery'],
  ['toy', 'assembler', { gear: 2, plastic: 1 }, 'toy', 4, 'assembly'], ['circuit', 'assembler', { wire: 2, plastic: 1 }, 'circuit', 3, 'circuits'],
  ['engine', 'assembler', { gear: 2, steel: 2 }, 'engine', 5, 'engines'], ['display', 'assembler', { glass: 2, circuit: 1 }, 'display', 5, 'display'],
  ['phone', 'electro', { display: 1, circuit: 1, battery: 1 }, 'phone', 7, 'phones'],
  ['laptop', 'electro', { display: 1, circuit: 2, battery: 1, plastic: 2 }, 'laptop', 9, 'laptops'],
  ['robot', 'roboworks', { engine: 2, circuit: 3, battery: 1, steel: 1 }, 'robot', 12, 'robots'],
  ['car', 'autoplant', { engine: 2, battery: 3, steel: 4, glass: 2 }, 'car', 16, 'cars'],
  ['satellite', 'aero', { robot: 1, display: 2, circuit: 4, battery: 4 }, 'satellite', 24, 'satellites'],
  ['rocket', 'aero', { satellite: 1, engine: 4, steel: 6, battery: 2 }, 'rocket', 45, 'rockets'],
];
export const RECIPES = {};
for (const [id, m, inp, out, t, tech] of R) RECIPES[id] = { id, m, in: Object.entries(inp).map(([i, n]) => [K[i], n]), out: K[out], t, tech };
export const recipesFor = m => Object.values(RECIPES).filter(r => r.m === m);

// kind: belt | node (splitter, sorter, junction) | arm | machine | packer | dock | lab | store | power
const B = {
  belt: { n: 'Conveyor belt', cat: 'move', w: 1, h: 1, cost: 3, kind: 'belt', d: 'Drag to draw a line. Carries items in the arrow direction.' },
  arm: { n: 'Robotic arm', cat: 'move', w: 1, h: 1, cost: 90, pw: 1, kind: 'arm', tech: 'arms', up: 1, d: 'Lifts items from the tile behind it to the tile in front. Only takes what the target can use.' },
  splitter: { n: 'Splitter', cat: 'move', w: 1, h: 1, cost: 40, kind: 'node', lvl: 2, d: 'Shares items evenly between every belt or machine it touches.' },
  junction: { n: 'Crossing', cat: 'move', w: 1, h: 1, cost: 40, kind: 'node', lvl: 2, d: 'Lets two belts cross. Items go straight through.' },
  sorter: { n: 'Sorter', cat: 'move', w: 1, h: 1, cost: 120, kind: 'node', tech: 'logic', d: 'The item you pick goes forward. Everything else goes to the sides.' },
  store: { n: 'Warehouse', cat: 'move', w: 2, h: 2, cost: 650, pw: 1, kind: 'store', tech: 'store', up: 1, d: 'Holds items and lets them out in order. Smooths out gaps.' },
  silo: { n: 'Supply silo', cat: 'make', w: 2, h: 2, cost: 100, pw: 2, kind: 'machine', up: 1, d: 'Brings raw material into your factory. Pick which one.' },
  smelter: { n: 'Smelter', cat: 'make', w: 2, h: 2, cost: 140, pw: 4, kind: 'machine', up: 1, d: 'Melts raw material into ingots, steel and glass.' },
  press: { n: 'Hydraulic press', cat: 'make', w: 2, h: 2, cost: 380, pw: 5, kind: 'machine', lvl: 2, up: 1, d: 'Stamps metal into gears and wire.' },
  refinery: { n: 'Refinery', cat: 'make', w: 2, h: 2, cost: 1600, pw: 8, kind: 'machine', tech: 'chem', up: 1, d: 'Turns oil into plastic, and lithium into batteries.' },
  assembler: { n: 'Assembler', cat: 'make', w: 3, h: 3, cost: 3200, pw: 10, kind: 'machine', tech: 'assembly', up: 1, d: 'Two robot arms build parts into products.' },
  electro: { n: 'Electronics plant', cat: 'plant', w: 3, h: 3, cost: 26000, pw: 20, kind: 'machine', tech: 'phones', up: 1, d: 'Clean room for smartphones and laptops.' },
  roboworks: { n: 'Robot works', cat: 'plant', w: 3, h: 3, cost: 75000, pw: 28, kind: 'machine', tech: 'robots', up: 1, d: 'Robots that build robots.' },
  autoplant: { n: 'Auto plant', cat: 'plant', w: 4, h: 4, cost: 260000, pw: 45, kind: 'machine', tech: 'cars', up: 1, d: 'Welds and finishes electric cars.' },
  aero: { n: 'Aerospace centre', cat: 'plant', w: 4, h: 4, cost: 1400000, pw: 80, kind: 'machine', tech: 'satellites', up: 1, d: 'Builds satellites, then rockets.' },
  packer: { n: 'Packaging station', cat: 'sell', w: 2, h: 2, cost: 450, pw: 3, kind: 'packer', lvl: 2, up: 1, t: 1, d: 'Boxes a product so it sells for much more.' },
  dock: { n: 'Sky dock', cat: 'sell', w: 2, h: 2, cost: 120, pw: 1, kind: 'dock', d: 'Sells everything that arrives. Drones fly it to customers.' },
  lab: { n: 'Research lab', cat: 'sell', w: 2, h: 2, cost: 700, pw: 5, kind: 'lab', lvl: 3, up: 1, t: 2, d: 'Makes research points. Feed it products to go much faster.' },
  gen: { n: 'Generator', cat: 'power', w: 2, h: 2, cost: 500, gives: 30, kind: 'power', lvl: 2, up: 1, d: 'Adds 30 kW of power.' },
  turbine: { n: 'Wind turbine', cat: 'power', w: 2, h: 2, cost: 6500, gives: 130, kind: 'power', tech: 'turbine', up: 1, d: 'Adds 130 kW of clean power.' },
  fusion: { n: 'Fusion reactor', cat: 'power', w: 3, h: 3, cost: 320000, gives: 1200, kind: 'power', tech: 'fusion', up: 1, d: 'Adds 1,200 kW. Enough for a mega factory.' },
};
export const BUILD = B;
for (const k in B) { B[k].k = k; B[k].pw = B[k].pw || 0; }
export const CATS = [['make', 'Production'], ['move', 'Belts and arms'], ['sell', 'Sell and research'], ['plant', 'Mega plants'], ['power', 'Power']];

// research: id, name, col, row, points, level, needs, text
const T = [
  ['belt2', 'Fast belts', 0, 0, 30, 3, [], 'All belts move 60% faster.'],
  ['logic', 'Smart sorting', 1, 0, 60, 4, ['belt2'], 'Unlocks the Sorter.'],
  ['belt3', 'Express belts', 2, 0, 900, 9, ['logic'], 'Belts move 60% faster again.'],
  ['arms', 'Robotic arms', 0, 1, 25, 3, [], 'Unlocks the Robotic arm.'],
  ['store', 'Warehousing', 1, 1, 70, 4, ['arms'], 'Unlocks the Warehouse.'],
  ['arms2', 'Servo arms', 2, 1, 600, 8, ['store'], 'Robotic arms swing twice as fast.'],
  ['copper', 'Copper works', 0, 2, 15, 3, [], 'Unlocks copper ore, copper ingots and wire.'],
  ['glass', 'Glassmaking', 1, 2, 90, 5, ['copper'], 'Unlocks sand and glass.'],
  ['circuits', 'Circuit boards', 3, 2, 260, 7, ['copper', 'assembly'], 'Unlocks circuit boards.'],
  ['display', 'Displays', 4, 2, 900, 9, ['circuits', 'glass'], 'Unlocks display panels.'],
  ['phones', 'Smartphones', 5, 2, 2600, 11, ['display', 'battery'], 'Unlocks the Electronics plant and smartphones.'],
  ['laptops', 'Laptops', 6, 2, 7000, 13, ['phones'], 'Unlocks laptops.'],
  ['steel', 'Steelmaking', 0, 3, 45, 4, [], 'Unlocks coal and steel beams.'],
  ['assembly', 'Assembly line', 2, 3, 200, 6, ['chem'], 'Unlocks the Assembler and toy trucks.'],
  ['engines', 'Engines', 3, 3, 700, 8, ['steel', 'assembly'], 'Unlocks engines.'],
  ['robots', 'Robotics', 5, 3, 5000, 12, ['engines', 'circuits', 'battery'], 'Unlocks the Robot works and service robots.'],
  ['cars', 'Electric cars', 6, 3, 15000, 14, ['robots', 'glass'], 'Unlocks the Auto plant and electric cars.'],
  ['satellites', 'Satellites', 7, 3, 50000, 16, ['cars', 'laptops'], 'Unlocks the Aerospace centre and satellites.'],
  ['rockets', 'Rockets', 8, 3, 150000, 18, ['satellites'], 'Unlocks rockets, the top product.'],
  ['chem', 'Petrochemistry', 1, 4, 100, 5, ['steel'], 'Unlocks the Refinery, oil and plastic.'],
  ['battery', 'Batteries', 4, 4, 800, 9, ['chem', 'copper'], 'Unlocks lithium and batteries.'],
  ['turbine', 'Wind power', 1, 5, 150, 6, [], 'Unlocks the Wind turbine.'],
  ['eco', 'Efficient motors', 2, 5, 600, 8, ['turbine'], 'Every machine uses 25% less power.'],
  ['fusion', 'Fusion power', 5, 5, 12000, 13, ['eco'], 'Unlocks the Fusion reactor.'],
  ['pack2', 'Gift-grade boxes', 0, 6, 60, 4, [], 'Boxed products sell for 1.9 times the price.'],
  ['market1', 'Marketing', 1, 6, 250, 6, ['pack2'], 'All sales pay 15% more.'],
  ['pack3', 'Luxury packaging', 3, 6, 4000, 12, ['market1'], 'Boxed products sell for 2.4 times the price.'],
  ['market2', 'World brand', 6, 6, 20000, 15, ['pack3'], 'All sales pay 30% more.'],
  ['lean1', 'Lean production', 0, 7, 90, 5, [], 'Every machine works 15% faster.'],
  ['night', 'Night shift', 1, 7, 300, 7, ['lean1'], 'Earn twice as much while you are away.'],
  ['prec', 'Precision tools', 2, 7, 1200, 10, ['lean1'], 'Machines can be upgraded to level 5.'],
  ['lean2', 'AI foreman', 5, 7, 9000, 13, ['prec'], 'Every machine works 25% faster.'],
];
export const TECH = Object.fromEntries(T.map(([id, n, col, row, rp, lvl, req, d]) => [id, { id, n, col, row, rp, lvl, req, d }]));

export const LEVEL_COLORS = [0xf5a81c, 0x2f8fe8, 0x2fb568, 0x9a5be0, 0xf04a3c];

// goals: text, hint, test(sim) -> [have, want], cash, points, ui highlight
const made = (s, i) => s.c.made[K[i]] || 0, sold = (s, i) => s.c.soldBy[K[i]] || 0, has = (s, t) => s.count(t);
export const GOALS = [
  ['Place a Supply silo', 'Open Build, pick the silo, then tap your land.', s => [has(s, 'silo'), 1], 50, 0, 'silo'],
  ['Place a Smelter', 'Leave a few tiles between it and the silo.', s => [has(s, 'smelter'), 1], 50, 0, 'smelter'],
  ['Join them with a belt', 'Pick Belt. Drag from the silo\'s orange arrow to the smelter.', s => [made(s, 'iron'), 1], 60, 0, 'belt'],
  ['Place a Sky dock', 'This is where your products are sold.', s => [has(s, 'dock'), 1], 50, 0, 'dock'],
  ['Sell 5 iron ingots', 'Drag a belt from the smelter\'s arrow to the dock.', s => [sold(s, 'iron'), 5], 150, 0, 'belt'],
  ['Add a second Smelter', 'One silo can feed two smelters. Try a Splitter at level 2.', s => [has(s, 'smelter'), 2], 200, 0, 'smelter'],
  ['Make 5 gears', 'Send iron ingots into a Hydraulic press. Gears pay more.', s => [made(s, 'gear'), 5], 250, 0, 'press'],
  ['Upgrade any machine', 'Tap a machine, then Upgrade.', s => [s.c.upg, 1], 200, 0, 0],
  ['Sell 10 boxed products', 'Put a Packaging station between the press and the dock.', s => [s.c.boxed, 10], 400, 15, 'packer'],
  ['Finish your first research', 'Open Research and pick something you can afford.', s => [s.tech.size, 1], 300, 10, 'research'],
  ['Build a Research lab', 'Send it gears to earn points faster.', s => [has(s, 'lab'), 1], 400, 25, 'lab'],
  ['Buy new land', 'Open Land and tap a plot next to yours.', s => [s.land.size, 2], 500, 15, 'land'],
  ['Finish a contract', 'Open Orders. Customers pay extra for what they need.', s => [s.c.orders, 1], 600, 20, 'orders'],
  ['Make 20 copper wire', 'Research Copper works, then smelt and press copper.', s => [made(s, 'wire'), 20], 800, 25, 0],
  ['Make 10 steel beams', 'A smelter needs iron ingots and coal together.', s => [made(s, 'steel'), 10], 1200, 30, 0],
  ['Use a Robotic arm', 'Place one between two machines.', s => [s.c.armMoves, 10], 1000, 30, 'arm'],
  ['Make 20 plastic', 'Research Petrochemistry and build a Refinery.', s => [made(s, 'plastic'), 20], 2500, 40, 0],
  ['Sell 10 toy trucks', 'An Assembler needs gears and plastic.', s => [sold(s, 'toy'), 10], 5000, 60, 0],
  ['Earn $50,000 in total', 'Bigger products, boxed, sold on hot prices.', s => [Math.floor(s.c.earned), 50000], 6000, 80, 0],
  ['Make 20 circuit boards', 'Wire plus plastic, in an Assembler.', s => [made(s, 'circuit'), 20], 9000, 120, 0],
  ['Make 10 engines', 'Gears plus steel, in an Assembler.', s => [made(s, 'engine'), 10], 14000, 200, 0],
  ['Own 6 plots of land', 'Mega plants need space.', s => [s.land.size, 6], 20000, 250, 'land'],
  ['Sell 10 smartphones', 'The Electronics plant needs displays, circuits and batteries.', s => [sold(s, 'phone'), 10], 60000, 800, 0],
  ['Sell 5 service robots', 'Build the Robot works.', s => [sold(s, 'robot'), 5], 120000, 2000, 0],
  ['Sell 5 electric cars', 'Build the Auto plant.', s => [sold(s, 'car'), 5], 300000, 5000, 0],
  ['Launch a satellite', 'Build the Aerospace centre.', s => [sold(s, 'satellite'), 1], 1000000, 12000, 0],
  ['Sell 3 rockets', 'The biggest product in the game.', s => [sold(s, 'rocket'), 3], 5000000, 50000, 0],
].map(([t, h, f, cash, rp, ui]) => ({ t, h, f, cash, rp, ui }));
