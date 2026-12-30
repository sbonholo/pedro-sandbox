// What the game remembers: your money, cart, shop, house, and the goals. Saved in the browser.
import {PL} from './world.js';
import {UPG, CART_WOOD, PARTS, fameOf} from './data.js';

export const KEY = 'pedro-sunny-scoops-v1';
export const g = {sv: null, t: 0, modal: false, paused: false, started: false};

export const fresh = () => ({
  v: 1, money: 50, wood: 0, shells: 0, fish: {}, parts: {wheel: 0, cooler: 0},
  cart: {built: false, prog: 0, color: 0, up: {wheels: 0, cooler: 0, bell: 0, umb: 0, scoop: 0}, x: PL.cartSpot.x, z: PL.cartSpot.z, ry: 0.5, held: false},
  stock: {}, cones: 0, flav: ['van', 'cho', 'str'], tops: [], waffle: 0, axe: 0, rod: 0,
  shop: {lvl: 0, paid: false, prog: 0, till: 0}, house: {lvl: 0, paid: false, prog: 0},
  day: 1, tod: 0.07, served: 0, earned: 0, perfect: 0, best: 0, tut: 0, done: {}, mis: [], way: null,
  buffs: {speed: 0, tips: 0, rest: 0}, px: PL.camp.x + 5, pz: PL.camp.z + 5.5, pry: 2.4,
  look: {skin: 1, shirt: 6, hat: 0, hair: 1, style: 0},
  set: {sfx: true, music: true, q: 'auto'},
  st: {chop: 0, fish: 0, bell: 0, shells: 0, slept: 0, tips: 0},
  today: {earn: 0, served: 0, perfect: 0}, t: Date.now(),
});
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(d, s) { for (const k of Object.keys(s)) { if (isObj(d[k]) && isObj(s[k])) merge(d[k], s[k]); else if (k in d || true) d[k] = s[k]; } return d; }
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return merge(fresh(), s); } catch (e) { /* no saved game, or storage is blocked */ } return null; }
export function save() { if (!g.sv || !g.started) return; try { g.sv.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(g.sv)); } catch (e) { /* storage full or blocked: keep playing */ } }
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing to remove */ } }

export const stockTotal = s => Object.values(s.stock).reduce((a, b) => a + b, 0);
export const capacity = s => UPG.cooler.val[s.cart.up.cooler];
export const maxScoops = s => UPG.scoop.val[s.cart.up.scoop];
export const canBuildCart = s => s.wood >= CART_WOOD && s.parts.wheel >= PARTS.wheel.need && s.parts.cooler >= PARTS.cooler.need;
export const fame = s => fameOf(s.served);

// the first steps, one after the other
export const TUT = [
  {text: s => 'Chop palm trees for wood', sub: s => `${Math.min(s.wood, CART_WOOD)} of ${CART_WOOD} wood. Walk to a palm and hold the button.`, ok: s => s.wood >= CART_WOOD || s.cart.prog > 0 || s.cart.built, at: 'tree'},
  {text: s => 'Buy 2 wheels and a cooler', sub: s => 'At the Tool Shed in the market.', ok: s => (s.parts.wheel >= 2 && s.parts.cooler >= 1) || s.cart.prog > 0 || s.cart.built, at: 'tool'},
  {text: s => 'Build your cart', sub: s => canBuildCart(s) || s.cart.prog > 0 ? 'Go to your workbench and hold Build.' : 'You need 8 wood, 2 wheels and a cooler.', ok: s => s.cart.built, at: 'bench'},
  {text: s => 'Buy ice cream and cones', sub: s => 'At Scoop Supply in the market.', ok: s => stockTotal(s) > 0 && s.cones > 0, at: 'ice'},
  {text: s => 'Sell ice cream on the beach', sub: s => `${Math.min(s.served, 3)} of 3 sold. Push the cart near people and ring the bell.`, ok: s => s.served >= 3, at: 'beach'},
];
// big goals, in any order
export const GOALS = [
  {id: 'up1', text: 'Upgrade your cart at the workbench', ok: s => Object.values(s.cart.up).some(v => v > 0), pay: 20, at: 'bench'},
  {id: 'flav', text: 'Unlock a new flavor', ok: s => s.flav.length > 3, pay: 30, at: 'ice'},
  {id: 's25', text: 'Sell 25 ice creams', ok: s => s.served >= 25, pay: 40, n: s => [s.served, 25]},
  {id: 'top', text: 'Add a topping to your menu', ok: s => s.tops.length > 0, pay: 40, at: 'ice'},
  {id: 'shop1', text: 'Build your beach shop', ok: s => s.shop.lvl >= 1, pay: 100, at: 'shop'},
  {id: 'rod', text: 'Buy a fishing rod and catch 3 fish', ok: s => s.st.fish >= 3, pay: 60, at: 'fish', n: s => [s.st.fish, 3]},
  {id: 'house1', text: 'Build your house', ok: s => s.house.lvl >= 1, pay: 150, at: 'house'},
  {id: 'sleep', text: 'Sleep in your house', ok: s => s.st.slept > 0, pay: 50, at: 'house'},
  {id: 's100', text: 'Sell 100 ice creams', ok: s => s.served >= 100, pay: 150, n: s => [s.served, 100]},
  {id: 'flav8', text: 'Have 8 flavors on the cart', ok: s => s.flav.length >= 8, pay: 250, at: 'ice', n: s => [s.flav.length, 8]},
  {id: 'shop2', text: 'Turn the shop into a Scoop Parlor', ok: s => s.shop.lvl >= 2, pay: 300, at: 'shop'},
  {id: 'house2', text: 'Upgrade your house to a Cottage', ok: s => s.house.lvl >= 2, pay: 300, at: 'house'},
  {id: 'cartmax', text: 'Max out every cart upgrade', ok: s => Object.values(s.cart.up).every(v => v >= 3), pay: 500, at: 'bench'},
  {id: 's300', text: 'Sell 300 ice creams', ok: s => s.served >= 300, pay: 500, n: s => [s.served, 300]},
  {id: 'flavall', text: 'Unlock all 12 flavors', ok: s => s.flav.length >= 12, pay: 800, at: 'ice', n: s => [s.flav.length, 12]},
  {id: 'shop3', text: 'Build the Ice Cream Palace', ok: s => s.shop.lvl >= 3, pay: 1000, at: 'shop'},
  {id: 'house3', text: 'Build the Beach Villa', ok: s => s.house.lvl >= 3, pay: 1000, at: 'house'},
];
// three small jobs every day
export function newMissions(s) {
  const l = fame(s), pool = [
    {k: 'served', text: n => `Sell ${n} ice creams today`, n: 6 + l * 2, pay: 20 + l * 10},
    {k: 'perfect', text: n => `Make ${n} perfect cones`, n: 3 + l, pay: 25 + l * 10},
    {k: 'earn', text: n => `Earn $${n} today`, n: 40 + l * 40, pay: 20 + l * 12},
    {k: 'chop', text: n => `Chop ${n} wood`, n: 10, pay: 20 + l * 4},
    {k: 'shells', text: n => `Find ${n} shells`, n: 5, pay: 20 + l * 4},
    {k: 'bell', text: n => `Ring the bell ${n} times`, n: 5, pay: 15 + l * 3},
  ];
  if (s.rod) pool.push({k: 'fish', text: n => `Catch ${n} fish`, n: 3, pay: 30 + l * 6});
  if (!s.cart.built) return [];
  const out = []; let seed = s.day * 7 + 3;
  while (out.length < 3) { seed = (seed * 1103515245 + 12345) >>> 0; const m = pool[seed % pool.length]; if (!out.find(o => o.k === m.k)) out.push({k: m.k, need: m.n, have: 0, pay: m.pay, done: false}); }
  return out;
}
export const MIS_TEXT = {served: n => `Sell ${n} ice creams today`, perfect: n => `Make ${n} perfect cones`, earn: n => `Earn $${n} today`, chop: n => `Chop ${n} wood`, shells: n => `Find ${n} shells`, bell: n => `Ring the bell ${n} times`, fish: n => `Catch ${n} fish`};
