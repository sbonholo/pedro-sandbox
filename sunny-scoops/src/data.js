// Everything with a price or a number: flavors, toppings, upgrades, buildings, fish, food and goals.
export const FLAVORS = [
  {id: 'van', name: 'Vanilla', col: '#fff1c4', price: 3, tub: 6, unlock: 0},
  {id: 'cho', name: 'Chocolate', col: '#7a4526', price: 3, tub: 6, unlock: 0},
  {id: 'str', name: 'Strawberry', col: '#ff8fb3', price: 3, tub: 6, unlock: 0},
  {id: 'min', name: 'Mint', col: '#8fe6bf', price: 4, tub: 8, unlock: 90},
  {id: 'blu', name: 'Blueberry', col: '#7f8df2', price: 4, tub: 8, unlock: 160},
  {id: 'man', name: 'Mango', col: '#ffb62e', price: 5, tub: 10, unlock: 260},
  {id: 'car', name: 'Caramel', col: '#d98a2b', price: 5, tub: 10, unlock: 400},
  {id: 'coo', name: 'Cookies', col: '#efe6d6', price: 6, tub: 12, unlock: 600, speck: '#4a352b'},
  {id: 'bub', name: 'Bubblegum', col: '#ff7bd8', price: 7, tub: 14, unlock: 850, speck: '#7fd6ff'},
  {id: 'coc', name: 'Coconut', col: '#fbfbf4', price: 8, tub: 16, unlock: 1200, speck: '#d9c7a3'},
  {id: 'pis', name: 'Pistachio', col: '#b7d98a', price: 9, tub: 18, unlock: 1700, speck: '#6f9440'},
  {id: 'rai', name: 'Rainbow', col: '#ff6b6b', price: 11, tub: 22, unlock: 2500, rainbow: 1},
];
export const FL = Object.fromEntries(FLAVORS.map(f => [f.id, f]));
export const TUB = 12, CONE_PACK = 12, CONE_PRICE = 4;

export const TOPPINGS = [
  {id: 'spr', name: 'Sprinkles', price: 2, unlock: 120},
  {id: 'sau', name: 'Choc sauce', price: 3, unlock: 320},
  {id: 'che', name: 'Cherry', price: 4, unlock: 700},
];
export const TP = Object.fromEntries(TOPPINGS.map(t => [t.id, t]));
export const WAFFLE = [{name: 'Waffle cones', cost: 200, bonus: 1}, {name: 'Chocolate-dipped cones', cost: 650, bonus: 2}];

// cart parts you need before the first build
export const PARTS = {wheel: {name: 'Cart wheel', cost: 6, need: 2}, cooler: {name: 'Cooler box', cost: 14, need: 1}};
export const CART_WOOD = 8;

// cart upgrades: level 0 is what you build, levels 1 to 3 cost money and wood
export const UPG = {
  wheels: {name: 'Wheels', what: 'Push the cart faster', val: [4.7, 5.4, 6.1, 6.9], cost: [[40, 4], [120, 8], [300, 12]], show: v => v.toFixed(1) + ' speed'},
  cooler: {name: 'Cooler', what: 'Carry more scoops', val: [36, 60, 96, 150], cost: [[50, 4], [150, 8], [380, 14]], show: v => v + ' scoops'},
  bell: {name: 'Bell', what: 'People hear you from farther', val: [16, 23, 31, 40], cost: [[35, 2], [110, 4], [280, 8]], show: v => v + ' m'},
  umb: {name: 'Umbrella', what: 'People wait longer and tip more', val: [1, 1.3, 1.65, 2], cost: [[45, 4], [140, 8], [340, 12]], show: v => 'x' + v + ' patience'},
  scoop: {name: 'Scooper', what: 'Taller cones, bigger sales', val: [2, 3, 4, 5], cost: [[80, 2], [240, 4], [600, 6]], show: v => v + ' scoops tall'},
};
export const PAINTS = ['#ff5c8a', '#2ec4a6', '#ffc93c', '#4aa3ff', '#ff8a3d', '#a06bff', '#f4f1ea', '#e2483d'];

export const AXES = [{name: 'Old axe', hits: 4, wood: 2}, {name: 'Steel axe', hits: 3, wood: 3, cost: 70}, {name: 'Golden axe', hits: 2, wood: 5, cost: 350}];
export const RODS = [null, {name: 'Bamboo rod', cost: 60, bite: 1, zone: 0.34, rare: 1}, {name: 'Pro rod', cost: 280, bite: 0.65, zone: 0.42, rare: 1.5}, {name: 'Golden rod', cost: 900, bite: 0.45, zone: 0.5, rare: 2.5}];

export const SHOP = [
  null,
  {name: 'Beach Stand', cost: 400, wood: 24, rate: 20, cap: 150, what: 'A helper sells for you. Walk by to collect the money. You can restock here.'},
  {name: 'Scoop Parlor', cost: 1500, wood: 50, rate: 60, cap: 450, what: 'Bigger shop, more customers, a giant cone on the roof.'},
  {name: 'Ice Cream Palace', cost: 5000, wood: 100, rate: 160, cap: 1300, what: 'The most famous ice cream place on the coast.'},
];
export const HOUSE = [
  null,
  {name: 'Beach Hut', cost: 600, wood: 36, rest: 0.1, what: 'Sleep here to wake up rested, and cook the fish you catch.'},
  {name: 'Cottage', cost: 2000, wood: 70, rest: 0.15, what: 'Two floors, a porch and a garden.'},
  {name: 'Beach Villa', cost: 6000, wood: 120, rest: 0.2, what: 'The best house on the hill, with a sea view.'},
];

export const FISH = [
  {id: 'sardine', name: 'Sardine', col: '#9fc4d6', price: 5, w: 40, hard: 0.7},
  {id: 'mackerel', name: 'Mackerel', col: '#5d8fb8', price: 9, w: 25, hard: 0.9},
  {id: 'snapper', name: 'Red snapper', col: '#e8695a', price: 16, w: 15, hard: 1.1},
  {id: 'tuna', name: 'Tuna', col: '#3d5a80', price: 30, w: 8, hard: 1.35, rare: 1},
  {id: 'moon', name: 'Moonfish', col: '#c9b8ff', price: 45, w: 0, hard: 1.3, night: 14, rare: 1},
  {id: 'gold', name: 'Golden fish', col: '#ffc933', price: 120, w: 2, hard: 1.6, rare: 1},
  {id: 'boot', name: 'Old boot', col: '#7a6a58', price: 1, w: 6, hard: 0.5, junk: 1},
  {id: 'chest', name: 'Treasure chest', col: '#c98a2b', price: 80, w: 3, hard: 1.2, rare: 1, junk: 1},
];
export const FI = Object.fromEntries(FISH.map(f => [f.id, f]));

// food gives a happy boost for a while. Nothing bad happens without it.
export const FOOD = [
  {id: 'coco', name: 'Coconut water', cost: 6, speed: 0.25, tips: 0, secs: 120, what: 'Walk 25% faster for 2 minutes'},
  {id: 'taco', name: 'Fish taco', cost: 14, speed: 0, tips: 0.3, secs: 180, what: '30% bigger tips for 3 minutes'},
  {id: 'bowl', name: 'Fruit bowl', cost: 25, speed: 0.25, tips: 0.3, secs: 240, what: 'Faster and bigger tips for 4 minutes'},
];
export const SELL = {wood: 2, shell: 3};

export const NAMES = ['Mia', 'Leo', 'Zoe', 'Max', 'Ava', 'Noah', 'Lily', 'Sam', 'Ruby', 'Finn', 'Nina', 'Theo', 'Ella', 'Kai', 'Luna', 'Hugo', 'Ivy', 'Enzo', 'Maya', 'Tom', 'Lia', 'Ben', 'Bia', 'Gabi', 'Caio', 'Duda', 'Rafa', 'Lola', 'Otto', 'Jade'];
export const THANKS = ['Yum!', 'So good!', 'Thank you!', 'Delicious!', 'Best ever!', 'Mmm!', 'Love it!', 'Wow!'];
export const DAY_SECS = 420;

// fame level from how many ice creams you have sold
export const fameOf = served => { let l = 1, need = 5; while (served >= need) { l++; need += 5 + l * 5; } return l; };
export const fameNext = served => { let l = 1, need = 5, prev = 0; while (served >= need) { l++; prev = need; need += 5 + l * 5; } return [prev, need]; };
