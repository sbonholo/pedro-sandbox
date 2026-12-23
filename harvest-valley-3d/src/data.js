// Prices, recipes, goals, daily missions, achievements and reputation.
import { CROPS } from './flora.js';
const crop = k => [CROPS[k].name, CROPS[k].sell];
export const ITEMS = { // name, normal price
  egg: ['Eggs', 14], duckegg: ['Duck eggs', 22], fluff: ['Rabbit fluff', 40], turkeyegg: ['Turkey eggs', 44], goatmilk: ['Goat milk', 78], truffle: ['Truffles', 120], wool: ['Wool', 128], milk: ['Milk', 150], ribbon: ['Show ribbons', 560],
  wheat: crop('wheat'), carrot: crop('carrot'), potato: crop('potato'), corn: crop('corn'), sunflower: crop('sunflower'), tomato: crop('tomato'), strawberry: crop('strawberry'), pumpkin: crop('pumpkin'), watermelon: crop('watermelon'), apple: ['Apples', 12], berry: ['Wild berries', 15],
  flour: ['Flour', 58], oil: ['Sunflower oil', 230], bread: ['Bread', 215], pie: ['Pumpkin pie', 520], cake: ['Strawberry cake', 620], cheese: ['Cheese', 480], goatcheese: ['Goat cheese', 260], icecream: ['Ice cream', 410], cloth: ['Cloth', 420], yarn: ['Yarn', 200], sauce: ['Tomato sauce', 210], jam: ['Strawberry jam', 250], juice: ['Melon juice', 320], chips: ['Potato chips', 105]
};
export const RECIPES = { // where, what goes in, how many come out, days to make
  flour: { at: 'mill', in: { wheat: 3 }, n: 1, days: .04 }, feedmix: { at: 'mill', in: { corn: 2 }, n: 14, days: .05, feed: 1, name: 'Animal feed' }, oil: { at: 'mill', in: { sunflower: 3 }, n: 1, days: .08 },
  bread: { at: 'bakery', in: { flour: 2, egg: 1 }, n: 1, days: .07 }, pie: { at: 'bakery', in: { pumpkin: 2, flour: 1 }, n: 1, days: .12 }, cake: { at: 'bakery', in: { strawberry: 4, flour: 1, milk: 1 }, n: 1, days: .15 },
  goatcheese: { at: 'dairy', in: { goatmilk: 2 }, n: 1, days: .08 }, cheese: { at: 'dairy', in: { milk: 2 }, n: 1, days: .1 }, icecream: { at: 'dairy', in: { milk: 1, strawberry: 2 }, n: 1, days: .1 },
  yarn: { at: 'weaver', in: { fluff: 3 }, n: 1, days: .08 }, cloth: { at: 'weaver', in: { wool: 2 }, n: 1, days: .12 },
  chips: { at: 'cannery', in: { potato: 3 }, n: 1, days: .05 }, sauce: { at: 'cannery', in: { tomato: 3 }, n: 1, days: .08 }, jam: { at: 'cannery', in: { strawberry: 3 }, n: 1, days: .08 }, juice: { at: 'cannery', in: { watermelon: 1 }, n: 1, days: .1 }
};
export const GOALS = [
  ['Harvest 4 squares of ripe wheat', 'harvest', 4, 100], ['Plant 4 seeds in the empty soil', 'plant', 4, 100], ['Water 4 squares', 'water', 4, 100], ['Pick up 2 eggs near the coop', 'egg', 2, 120], ['Sell something at your farm stand', 'sold', 1, 150], ['Use fertilizer on a growing crop', 'fert', 1, 150], ['Buy a field tractor from Machines', 'v_tractor', 1, 400], ['Drive the tractor', 'drive', 1, 200], ['Buy a plough and dig 12 squares', 'till', 12, 300], ['Buy an animal in the shop', 'animal', 1, 200],
  ['Finish an order', 'order', 1, 250], ['Finish a daily mission', 'mission', 1, 300], ['Build a cow barn', 'b_barn', 1, 500], ['Milk a cow', 'i_milk', 1, 300], ['Build a grain mill', 'b_mill', 1, 600], ['Make 3 bags of flour', 'i_flour', 3, 400], ['Buy a farm truck', 'v_truck', 1, 800], ['Take a delivery to town', 'delivery', 1, 1000], ['Buy new land', 'land', 1, 1500], ['Reach level 6', 'level', 6, 1500],
  ['Buy a combine harvester', 'v_harvester', 1, 2500], ['Build two factories', 'factory', 2, 2500], ['Ride a horse', 'ride', 1, 1500], ['Own 20 animals', 'animals', 20, 4000], ['Finish 10 deliveries', 'delivery', 10, 6000], ['Own all the land', 'land', 7, 25000]
];
// title, what to do, counter, amount, money, reputation
export const FEATS = [
  ['First harvest', 'Harvest 10 squares', 'harvest', 10, 200, 3], ['Green thumb', 'Harvest 250 squares', 'harvest', 250, 1500, 10], ['King of crops', 'Harvest 2,000 squares', 'harvest', 2000, 12000, 30], ['Straight rows', 'Dig 150 squares', 'till', 150, 1000, 6], ['Rain maker', 'Water 300 squares', 'water', 300, 1200, 6], ['Rich soil', 'Fertilize 100 squares', 'fert', 100, 1200, 8],
  ['Egg basket', 'Collect 100 eggs', 'egg', 100, 1000, 6], ['Milk round', 'Collect 60 milk', 'i_milk', 60, 3000, 10], ['Warm and woolly', 'Collect 40 wool', 'i_wool', 40, 3000, 10], ['Best friend', 'Pet animals 50 times', 'pet', 50, 1000, 8], ['Full barn', 'Own 30 animals', 'animals', 30, 5000, 15], ['Noah would be proud', 'Own 7 kinds of animal', 'kinds', 7, 6000, 15],
  ['Good neighbour', 'Finish 20 orders', 'order', 20, 3000, 15], ['On the road', 'Finish 5 deliveries', 'delivery', 5, 3000, 15], ['Trucker', 'Finish 40 deliveries', 'delivery', 40, 20000, 40], ['Every day counts', 'Finish 15 daily missions', 'mission', 15, 4000, 20],
  ['Maker', 'Make 25 goods in factories', 'crafted', 25, 2500, 10], ['Industrial farm', 'Make 300 goods in factories', 'crafted', 300, 15000, 30], ['Builder', 'Build 15 buildings', 'built', 15, 3000, 12], ['Machine park', 'Own 4 vehicles', 'vehicles', 4, 6000, 15], ['Landowner', 'Buy 3 pieces of land', 'land', 3, 5000, 15],
  ['First $25,000', 'Earn $25,000 in total', 'earned', 25000, 2000, 10], ['Big business', 'Earn $250,000 in total', 'earned', 250000, 15000, 25], ['Millionaire', 'Earn $1,000,000 in total', 'earned', 1000000, 50000, 60], ['Explorer', 'Visit all 3 far houses', 'visits', 3, 3000, 15]
];
export const STARS = [0, 25, 80, 180, 350, 650], STARN = ['New in the valley', 'Friendly face', 'Trusted farmer', 'Valley favourite', 'Famous farm', 'Legend of the valley'];
export const starsOf = r => { let i = 0; while (i < 5 && r >= STARS[i + 1]) i++; return i; };
// daily missions: text, counter, amount by level, first level it can appear
export const DAILY = [
  [n => `Harvest ${n} squares`, 'harvest', l => 10 + l * 4, 1], [n => `Plant ${n} squares`, 'plant', l => 10 + l * 3, 1], [n => `Water ${n} squares`, 'water', l => 10 + l * 2, 1], [n => `Collect ${n} eggs`, 'egg', l => 4 + l, 1], [n => `Pet ${n} animals`, 'pet', () => 3, 1], [n => `Earn $${n.toLocaleString('en-US')}`, 'earned', l => 400 + l * 350, 1], [n => `Finish ${n} order${n > 1 ? 's' : ''}`, 'order', l => l > 5 ? 2 : 1, 1], [n => `Fertilize ${n} squares`, 'fert', l => 5 + l, 2], [n => `Collect ${n} milk`, 'i_milk', l => 2 + (l >> 1), 3], [n => `Make ${n} goods in a factory`, 'crafted', l => 2 + (l >> 1), 4], [n => `Finish ${n} delivery`, 'delivery', () => 1, 4]
];
export const PEOPLE = ['Baker Tom', 'Mrs. Alvarez', 'The school', 'Captain Reed', 'Cafe Lina', 'Grandpa Joe', 'The inn', 'Nurse Kim', 'Chef Aldo', 'The fire station'];
