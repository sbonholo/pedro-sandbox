// The sheets that slide up: stalls, workbench, shop, house, bag, goals and pause. And what each button on them does.
import {g, save, wipe, stockTotal, capacity, canBuildCart, fame, TUT, GOALS, MIS_TEXT} from './state.js';
import {FLAVORS, FL, TUB, CONE_PACK, CONE_PRICE, TOPPINGS, TP, WAFFLE, PARTS, CART_WOOD, UPG, PAINTS, AXES, RODS, SHOP, HOUSE, FISH, FI, FOOD, SELL, fameNext} from './data.js';
import {SKINS, HAIRS, BRIGHTS} from './people.js';
import {fmt} from './util.js';
import * as ui from './ui.js';
import {sfx, setAudio} from './audio.js';

let cur = null, confirmNew = false;
const IC = ui.IC;
const btn = (label, a, v, ok = true, cls = '', small = '') => `<button class="btn ${cls} ${ok ? '' : 'no'}" data-a="${a}" data-v="${v ?? ''}">${label}${small ? `<small>${small}</small>` : ''}</button>`;
const row = (icon, name, desc, right) => `<div class="row"><div class="ic">${icon}</div><div class="tx"><b>${name}</b><small>${desc}</small></div>${right}</div>`;
const sw = col => `<span class="sw" style="--c:${col}"></span>`;
const flIcon = id => FL[id].rainbow ? sw('conic-gradient(#ff5c6c,#ffb02e,#ffe14d,#5fd16a,#4aa3ff,#a06bff,#ff5c6c)') : sw(FL[id].col);

// how many scoops fit, and what filling the cooler evenly would cost
const room = s => capacity(s) - stockTotal(s);
function fillPlan(s) { let left = room(s), money = s.money, cost = 0; const add = {}, st = {...s.stock}; while (left > 0) { const id = [...s.flav].sort((a, b) => (st[a] || 0) - (st[b] || 0))[0], c = FL[id].tub / TUB; if (cost + c > money + 1e-9) break; st[id] = (st[id] || 0) + 1; add[id] = (add[id] || 0) + 1; cost += c; left--; } return {add, cost: Math.ceil(cost - 1e-9), n: Object.values(add).reduce((a, b) => a + b, 0)}; }
function restockRows(s) {
  const tot = stockTotal(s), cap = capacity(s), n = Math.min(TUB, cap - tot), fp = fillPlan(s);
  let h = `<p>Your cooler holds <b>${tot} of ${cap}</b> scoops. A tub is ${TUB} scoops.</p>`;
  if (cap - tot > 0) h += row(IC.box, 'Fill up the cooler', fp.n ? `${fp.n} scoops, shared between your flavors.` : 'You need a little more money.', btn(fmt(fp.cost || 1), 'fill', '', fp.n > 0, 'pk', 'fill up'));
  for (const id of s.flav) { const f = FL[id], cost = Math.ceil(f.tub * n / TUB); h += row(flIcon(id), f.name, `${s.stock[id] || 0} scoops in the cart. Sells for ${fmt(f.price)} a scoop.`, n > 0 ? btn(fmt(cost), 'tubbuy', id, s.money >= cost, '', n === TUB ? 'a tub' : n + ' scoops') : `<span class="tag">Cooler full</span>`); }
  h += row(IC.cone, 'Cones', `${s.cones} in the cart. A pack has ${CONE_PACK}.`, s.cones < 96 ? btn(fmt(CONE_PRICE), 'cones', '', s.money >= CONE_PRICE, '', 'a pack') : `<span class="tag">Plenty</span>`);
  return h;
}
const R = {
  ice(s) {
    let h = '';
    if (!s.cart.built) h += `<p>Build your cart first. Then come back here for ice cream and cones.</p>`; else h += `<h3>Restock</h3>` + restockRows(s);
    const locked = FLAVORS.filter(f => !s.flav.includes(f.id));
    if (locked.length) { h += `<h3>New flavors</h3>`; locked.slice(0, 3).forEach((f, i) => { h += row(flIcon(f.id), f.name, `Sells for ${fmt(f.price)} a scoop. Comes with a free tub.`, s.cart.built ? btn(fmt(f.unlock), 'unlock', f.id, s.money >= f.unlock, 'pk') : `<span class="tag">Needs a cart</span>`); }); if (locked.length > 3) h += `<p>${locked.length - 3} more flavors come after these.</p>`; }
    h += `<h3>Extras</h3>`;
    for (const t of TOPPINGS) h += row(ui.coneTag(['van'], t.id, 0, 54, 54), t.name, `Some people ask for it. ${fmt(t.price)} more on each of those cones.`, s.tops.includes(t.id) ? `<span class="tag">On the menu</span>` : btn(fmt(t.unlock), 'topbuy', t.id, s.money >= t.unlock, 'pk'));
    const w = WAFFLE[s.waffle]; h += row(ui.coneTag(['str'], null, Math.min(2, s.waffle + 1), 54, 54), w ? w.name : 'Chocolate-dipped cones', w ? `Every cone you sell earns ${fmt(w.bonus)} more.` : 'The best cones on the coast.', w ? btn(fmt(w.cost), 'waffle', '', s.money >= w.cost, 'pk') : `<span class="tag">Done</span>`);
    return ['Scoop Supply', h, 'var(--pink)'];
  },
  tool(s) {
    let h = '';
    if (!s.cart.built && s.cart.prog === 0) { h += `<h3>Cart parts</h3>` + row(IC.wheel, 'Cart wheel', `You have ${s.parts.wheel} of ${PARTS.wheel.need}.`, s.parts.wheel < PARTS.wheel.need ? btn(fmt(PARTS.wheel.cost), 'part', 'wheel', s.money >= PARTS.wheel.cost) : `<span class="tag">Got them</span>`) + row(IC.box, 'Cooler box', `Keeps the ice cream cold. You have ${s.parts.cooler} of 1.`, s.parts.cooler < 1 ? btn(fmt(PARTS.cooler.cost), 'part', 'cooler', s.money >= PARTS.cooler.cost) : `<span class="tag">Got it</span>`) + `<p>You also need ${CART_WOOD} wood. Chop it from the palms west of your camp.</p>`; }
    h += `<h3>Axes</h3>`; AXES.forEach((a, i) => { if (i === 0) return; h += row(IC.axek, a.name, `${a.hits} chops for a palm, ${a.wood} wood each time.`, s.axe >= i ? `<span class="tag">Yours</span>` : s.axe === i - 1 ? btn(fmt(a.cost), 'axe', i, s.money >= a.cost) : `<span class="tag">Later</span>`); });
    h += `<h3>Fishing rods</h3>`; RODS.forEach((r, i) => { if (!r) return; h += row(IC.rod, r.name, i === 1 ? 'Fish from the end of the pier.' : i === 2 ? 'Fish bite sooner and are easier to pull in.' : 'Rare fish love it.', s.rod >= i ? `<span class="tag">Yours</span>` : s.rod === i - 1 ? btn(fmt(r.cost), 'rod', i, s.money >= r.cost) : `<span class="tag">Later</span>`); });
    return ['Tool Shed', h, '#4aa3ff'];
  },
  trade(s) {
    let h = `<h3>Sell</h3>`, any = false;
    for (const f of FISH) { const n = s.fish[f.id] || 0; if (n) { any = true; h += row(IC.fish, `${f.name} x${n}`, `${fmt(f.price)} each.`, btn(fmt(f.price * n), 'sell', 'fish:' + f.id, true, 'su', 'sell all')); } }
    if (s.shells) { any = true; h += row(IC.shell, `Shells x${s.shells}`, `${fmt(SELL.shell)} each. Find them on the wet sand.`, btn(fmt(SELL.shell * s.shells), 'sell', 'shells', true, 'su', 'sell all')); }
    if (s.wood) { any = true; h += row(IC.log, `Wood x${s.wood}`, `${fmt(SELL.wood)} each. Keep some for building.`, btn(fmt(SELL.wood * Math.min(5, s.wood)), 'sell', 'wood', true, 'su', `sell ${Math.min(5, s.wood)}`)); }
    if (!any) h += `<p>Nothing to sell yet. Bring fish, shells or wood.</p>`;
    h += `<h3>Food</h3>`; for (const f of FOOD) h += row(IC.food, f.name, f.what + '.', btn(fmt(f.cost), 'food', f.id, s.money >= f.cost));
    return ['Trading Post', h, '#ffb02e'];
  },
  bench(s, just) {
    const c = s.cart; let h = '';
    if (!c.built) {
      const ok = (a, b) => a >= b ? 'ok' : '';
      h += `<p>Make your own ice cream cart. You need:</p><div class="need"><span class="${ok(s.wood, CART_WOOD)}">${IC.log}${Math.min(s.wood, CART_WOOD)} of ${CART_WOOD} wood</span><span class="${ok(s.parts.wheel, 2)}">${IC.wheel}${s.parts.wheel} of 2 wheels</span><span class="${ok(s.parts.cooler, 1)}">${IC.box}${s.parts.cooler} of 1 cooler</span></div>`;
      h += canBuildCart(s) ? `<p>You have everything. Close this and <b>hold the Build button</b>.</p>` : `<p>Chop palms for wood (west of here). Buy wheels and the cooler at the Tool Shed in the market.</p>`;
      return ['Workbench', h, 'var(--mint)'];
    }
    if (just) h += `<p><b>You built it yourself!</b> Pick a color, then buy ice cream and cones at Scoop Supply.</p>`;
    h += `<h3>Paint</h3><div class="sws">${PAINTS.map((p, i) => `<button class="${c.color === i ? 'on' : ''}" style="--c:${p}" data-a="paint" data-v="${i}" aria-label="Color ${i + 1}"></button>`).join('')}</div><h3>Upgrades</h3>`;
    const icons = {wheels: IC.wheel, cooler: IC.box, bell: IC.bellk, umb: IC.umb, scoop: IC.scoop};
    for (const k of Object.keys(UPG)) { const u = UPG[k], l = c.up[k], nx = u.cost[l]; h += row(icons[k], u.name + ui.lvlDots(l, 3), `${u.what}. ${u.show(u.val[l])}${nx ? ' now, ' + u.show(u.val[l + 1]) + ' next' : ''}.`, nx ? btn(fmt(nx[0]), 'upg', k, s.money >= nx[0] && s.wood >= nx[1], '', `+ ${nx[1]} wood`) : `<span class="tag">Max</span>`); }
    return [just ? 'Your cart is ready!' : 'Cart workshop', h, 'var(--mint)'];
  },
  shop(s) {
    const lv = s.shop.lvl, T = SHOP[lv], N = SHOP[lv + 1]; let h = '';
    if (!lv) { h += `<p><b>${N.name}.</b> ${N.what}</p><div class="need"><span class="${s.money >= N.cost ? 'ok' : ''}">${IC.coin}${fmt(N.cost)} for the plot</span><span>${IC.log}then ${N.wood} wood to build</span></div>` + btn('Buy the plot', 'plotbuy', 'shop', s.money >= N.cost, 'pk wide', fmt(N.cost)); return ['Shop plot', h, 'var(--pink)']; }
    const rate = Math.round(T.rate * (1 + 0.06 * (s.flav.length - 3)));
    h += `<div class="stat"><div><b>${fmt(rate)}</b><small>each minute by day</small></div><div><b>${fmt(s.shop.till)}</b><small>in the till, holds ${fmt(T.cap)}</small></div></div><p>More flavors make the shop earn more. Walk by the counter to collect.</p>`;
    if (N) h += `<h3>Make it bigger</h3>` + row(IC.shop.replace(/#fff/g, '#43281a'), N.name, `${N.what} Pay first, then bring ${N.wood} wood.`, btn(fmt(N.cost), 'plotbuy', 'shop', s.money >= N.cost, 'pk'));
    h += `<h3>Restock here</h3>` + restockRows(s);
    return [T.name, h, 'var(--pink)'];
  },
  house(s) {
    const lv = s.house.lvl, T = HOUSE[lv], N = HOUSE[lv + 1]; let h = '';
    if (!lv) { h += `<p><b>${N.name}.</b> ${N.what}</p><div class="need"><span class="${s.money >= N.cost ? 'ok' : ''}">${IC.coin}${fmt(N.cost)} for the plot</span><span>${IC.log}then ${N.wood} wood to build</span></div>` + btn('Buy the plot', 'plotbuy', 'house', s.money >= N.cost, 'pk wide', fmt(N.cost)); return ['House plot', h, 'var(--sea)']; }
    h += row(IC.bed.replace(/#fff/g, '#43281a'), 'Sleep until morning', `You wake up rested and walk ${Math.round(T.rest * 100)}% faster all day.`, btn('Sleep', 'sleep', 'house', true, 'pk'));
    h += `<h3>Kitchen</h3>`; let any = false;
    for (const f of FISH) { const n = s.fish[f.id] || 0; if (n && !f.junk) { any = true; h += row(IC.pot, `Cook ${f.name.toLowerCase()} (you have ${n})`, f.rare ? 'A feast: faster and bigger tips for 5 minutes.' : 'Grilled fish: bigger tips for 3 minutes.', btn('Cook', 'cook', f.id)); } }
    if (!any) h += `<p>Catch fish at the pier and cook them here for a boost.</p>`;
    h += `<h3>Your look</h3>`;
    const sws = (key, list, bg) => `<div class="sws">${list.map((c, i) => `<button class="${s.look[key] === i ? 'on' : ''}" style="--c:${bg ? bg(c, i) : c}" data-a="look" data-v="${key}:${i}" aria-label="${key} ${i + 1}">${bg ? '' : ''}</button>`).join('')}</div>`;
    h += `<small>Skin</small>` + sws('skin', SKINS) + `<small>Hair</small>` + sws('hair', HAIRS) + `<small>Hair style</small><div class="sws">${['Short', 'Long', 'Curly', 'Pony', 'Bun', 'None'].map((n, i) => `<button class="${s.look.style === i ? 'on' : ''}" style="--c:var(--cream);width:auto;padding:0 14px;border-radius:23px;font:800 14px/1 var(--disp)" data-a="look" data-v="style:${i}">${n}</button>`).join('')}</div>` + `<small>Shirt</small>` + sws('shirt', BRIGHTS) + `<small>Hat stripe</small>` + sws('hat', PAINTS);
    if (N) h += `<h3>Make it bigger</h3>` + row(IC.house.replace(/#fff/g, '#43281a'), N.name, `${N.what} Pay first, then bring ${N.wood} wood.`, btn(fmt(N.cost), 'plotbuy', 'house', s.money >= N.cost, 'pk'));
    return [T.name, h, 'var(--sea)'];
  },
  rest(s) { return ['Hammock', `<p>Rest here until the morning. A house would let you wake up rested and walk faster.</p>` + btn('Sleep until morning', 'sleep', 'camp', true, 'pk wide'), 'var(--mint)']; },
  bag(s) {
    const [a, b] = fameNext(s.served), fishN = Object.values(s.fish).reduce((x, y) => x + y, 0);
    let h = `<div class="stat"><div><b>${s.wood}</b><small>wood</small></div><div><b>${s.shells}</b><small>shells</small></div><div><b>${fishN}</b><small>fish</small></div><div><b>${s.cones}</b><small>cones</small></div></div>`;
    h += `<h3>Fame level ${fame(s)}</h3><div class="bar" style="--p:${Math.round((s.served - a) / (b - a) * 100)}"><i></i></div><p>${s.served} ice creams sold. ${b - s.served} more for the next level. Famous carts get more customers and bigger orders.</p>`;
    h += `<div class="stat"><div><b>${fmt(s.earned)}</b><small>earned in all</small></div><div><b>${s.perfect}</b><small>perfect cones</small></div><div><b>x${s.best}</b><small>best streak</small></div><div><b>${s.flav.length} of 12</b><small>flavors</small></div></div>`;
    h += `<h3>Tools</h3><p>${AXES[s.axe].name}${s.rod ? ', ' + RODS[s.rod].name.toLowerCase() : ''}.</p>`;
    const f = FISH.filter(x => s.fish[x.id]); if (f.length) h += `<h3>Fish</h3><p>${f.map(x => `${x.name} x${s.fish[x.id]}`).join(', ')}. Sell them at the Trading Post or cook them at home.</p>`;
    return ['Your bag', h, '#ffb02e'];
  },
  goals(s) {
    let h = '';
    if (s.tut < TUT.length) { h += `<h3>First steps</h3>`; TUT.forEach((t, i) => { h += `<div class="goal ${i < s.tut ? 'done' : ''}"><span class="ck">${i < s.tut ? IC.check : ''}</span><span class="tx"><b>${t.text(s)}</b>${i === s.tut ? `<small>${t.sub(s)}</small>` : ''}</span></div>`; }); }
    if (s.mis.length) { h += `<h3>Jobs for today</h3>`; for (const m of s.mis) h += `<div class="goal ${m.done ? 'done' : ''}"><span class="ck">${m.done ? IC.check : ''}</span><span class="tx"><b>${MIS_TEXT[m.k](m.need)}</b><small>${m.done ? 'Done' : Math.floor(Math.min(m.have, m.need)) + ' of ' + m.need}. Reward ${fmt(m.pay)}</small></span></div>`; }
    if (s.tut >= TUT.length) { h += `<h3>Big goals</h3>`; const open = GOALS.filter(x => !s.done[x.id]), done = GOALS.filter(x => s.done[x.id]); for (const x of [...open.slice(0, 6), ...done]) { const n = x.n ? x.n(s) : null, d = !!s.done[x.id]; h += `<div class="goal ${d ? 'done' : ''}"><span class="ck">${d ? IC.check : ''}</span><span class="tx"><b>${x.text}</b><small>${n && !d ? Math.min(n[0], n[1]) + ' of ' + n[1] + '. ' : ''}Reward ${fmt(x.pay)}</small></span>${!d && x.at ? btn(s.way === x.id ? 'Showing' : 'Show me', 'way', x.id, true, s.way === x.id ? 'su' : '') : ''}</div>`; } }
    h += `<h3>Find a place</h3><p>Tap one and follow the yellow arrow.</p><div class="sws">${[['tree', 'Palm grove'], ['bench', 'Workbench'], ['tool', 'Tool Shed'], ['ice', 'Scoop Supply'], ['trade', 'Trading Post'], ['shop', 'Shop plot'], ['house', 'House plot'], ['pier', 'Pier']].map(([k, n]) => `<button class="${s.way === 'place:' + k ? 'on' : ''}" style="--c:var(--cream);width:auto;padding:0 14px;border-radius:23px;font:800 14px/1 var(--disp)" data-a="way" data-v="place:${k}">${n}</button>`).join('')}</div>`;
    return ['Goals', h, 'var(--sun)'];
  },
  pause(s) {
    let h = btn('Keep playing', 'close', '', true, 'pk wide');
    h += row(IC.sound, 'Sounds', 'Chops, bells, coins and waves.', btn(s.set.sfx ? 'On' : 'Off', 'set', 'sfx', s.set.sfx)) + row(IC.note, 'Music', 'A small ukulele tune.', btn(s.set.music ? 'On' : 'Off', 'set', 'music', s.set.music));
    h += row(IC.eye, 'Picture', 'Auto picks the best for this device.', `<span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:200px">${['auto', 'best', 'fast'].map(q => `<button class="btn ${s.set.q === q ? 'su' : 'no'}" style="min-width:58px;padding:4px 10px" data-a="set" data-v="q:${q}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</span>`);
    h += `<h3>How to play</h3><p>Move with the left side of the screen (or WASD). Drag the right side to look around. The big button does what is near you: chop, build, shop, serve, fish.</p><p>Push the cart near people and ring the bell. Tap the scoops they ask for, from the bottom up, then give the cone. Perfect and fast cones get the best tips. You never lose money.</p><p>Keys: E or Space is the big button, B is the bell, Q parks the cart, 1 to 9 pick scoops, Enter gives the cone.</p>`;
    h += `<h3>Start over</h3>` + (confirmNew ? `<p>This erases your cart, shop, house and money for good.</p>` + btn('Yes, erase everything', 'newgame2', '', true, 'pk wide') : btn('New game', 'newgame', '', true, 'no wide'));
    return ['Paused', h, 'var(--mint)'];
  },
};
function open(name, arg) { if (g.serving) g.closeServe(); if (g.fishing) g.fishCmd('fishx'); cur = {name, arg}; render(); g.modal = true; ui.$('acts').classList.add('off'); ui.openSheet('sheet', () => { cur = null; confirmNew = false; g.modal = false; g.paused = false; ui.$('acts').classList.remove('off'); save(); }); }
function render() { if (!cur) return; const [title, html, awn] = R[cur.name](g.sv, cur.arg); ui.sheet(title, html, awn, cur.name === 'pause' || cur.name === 'goals' ? null : Math.floor(g.sv.money).toLocaleString('en-US')); }

export function initPanels() {
  g.openStall = k => open(k); g.openBench = just => open('bench', just); g.openPlot = k => open(k); g.openRest = () => open('rest'); g.openBag = () => open('bag'); g.openGoals = () => open('goals');
  g.openPause = () => { open('pause'); g.paused = true; };
  g.cmd = (a, v) => {
    const s = g.sv, pl = g.pl;
    if (['tub', 'top', 'undo', 'give', 'servex'].includes(a)) return g.serveCmd(a, v);
    if (a === 'hook' || a === 'fishx') return g.fishCmd(a);
    if (a === 'card') return g.closeCard();
    if (a === 'close') { sfx('tap'); return ui.closeSheet(); }
    if (a === 'tubbuy') { const f = FL[v], n = Math.min(TUB, room(s)); if (n <= 0) return sfx('no'); if (g.spend(Math.ceil(f.tub * n / TUB))) { s.stock[v] = (s.stock[v] || 0) + n; g.cart.setStock(s.stock, s.flav); } }
    else if (a === 'fill') { const fp = fillPlan(s); if (fp.n && g.spend(fp.cost)) { for (const id in fp.add) s.stock[id] = (s.stock[id] || 0) + fp.add[id]; g.cart.setStock(s.stock, s.flav); if (s.cones < 12 && s.money >= CONE_PRICE) { s.money -= CONE_PRICE; s.cones += CONE_PACK; ui.toast('Cooler filled, and a pack of cones too.', true); } } }
    else if (a === 'cones') { if (g.spend(CONE_PRICE)) s.cones += CONE_PACK; }
    else if (a === 'unlock') { const f = FL[v]; if (!s.flav.includes(v) && g.spend(f.unlock)) { s.flav.push(v); s.stock[v] = (s.stock[v] || 0) + TUB; g.cart.setStock(s.stock, s.flav); sfx('win'); ui.toast(`${f.name} is on the menu, with a free tub.`, true); } }
    else if (a === 'topbuy') { const t = TP[v]; if (!s.tops.includes(v) && g.spend(t.unlock)) { s.tops.push(v); sfx('yay'); ui.toast(`${t.name} added. Some people will ask for it.`, true); } }
    else if (a === 'waffle') { const w = WAFFLE[s.waffle]; if (w && g.spend(w.cost)) { s.waffle++; sfx('yay'); } }
    else if (a === 'part') { const p = PARTS[v]; if (s.parts[v] < p.need && g.spend(p.cost)) s.parts[v]++; }
    else if (a === 'axe') { const x = AXES[+v]; if (s.axe === +v - 1 && g.spend(x.cost)) { s.axe = +v; g.setLook(); for (const t of g.trees) t.hp = Math.min(t.hp, x.hits); sfx('yay'); } }
    else if (a === 'rod') { const x = RODS[+v]; if (s.rod === +v - 1 && g.spend(x.cost)) { s.rod = +v; g.setLook(); sfx('yay'); if (+v === 1) ui.toast('Go to the end of the pier to fish.', true); } }
    else if (a === 'sell') {
      let n = 0; if (v === 'shells') { n = s.shells * SELL.shell; s.shells = 0; } else if (v === 'wood') { const k = Math.min(5, s.wood); n = k * SELL.wood; s.wood -= k; } else if (v.startsWith('fish:')) { const id = v.slice(5); n = (s.fish[id] || 0) * FI[id].price; s.fish[id] = 0; }
      if (n) { g.addMoney(n); sfx('cash'); }
    }
    else if (a === 'food') { const f = FOOD.find(x => x.id === v); if (g.spend(f.cost)) { if (f.speed) s.buffs.speed = Math.max(s.buffs.speed, f.secs); if (f.tips) s.buffs.tips = Math.max(s.buffs.tips, f.secs); sfx('yay'); ui.toast(`Yum! ${f.what}.`, true); } }
    else if (a === 'upg') { const u = UPG[v], l = s.cart.up[v], c = u.cost[l]; if (!c) return; if (s.wood < c[1]) { sfx('no'); return ui.toast(`You need ${c[1] - s.wood} more wood.`); } if (g.spend(c[0])) { s.wood -= c[1]; s.cart.up[v]++; g.refreshCart(); sfx('yay'); g.confetti(g.cartPos.x, g.cartPos.y + 2, g.cartPos.z, 30); } }
    else if (a === 'paint') { s.cart.color = +v; g.refreshCart(); if (s.shop.lvl || s.shop.paid) g.refreshBuilding('shop'); sfx('pop'); }
    else if (a === 'plotbuy') { const st = s[v], T = (v === 'shop' ? SHOP : HOUSE)[st.lvl + 1]; if (T && !st.paid && g.spend(T.cost)) { st.paid = true; st.prog = 0; g.refreshBuilding(v); ui.closeSheet(); sfx('yay'); ui.toast(`Now bring ${T.wood} wood here and hold Build.`, true, 4200); save(); return; } }
    else if (a === 'sleep') { ui.closeSheet(); g.sleep(v); return; }
    else if (a === 'cook') { const f = FI[v]; if (s.fish[v] > 0) { s.fish[v]--; const secs = f.rare ? 300 : 180; s.buffs.tips = Math.max(s.buffs.tips, secs); if (f.rare) s.buffs.speed = Math.max(s.buffs.speed, secs); sfx('yay'); ui.toast(f.rare ? 'What a feast! Faster and bigger tips for 5 minutes.' : 'Tasty! Bigger tips for 3 minutes.', true); } }
    else if (a === 'look') { const [k, i] = v.split(':'); s.look[k] = +i; g.setLook(); sfx('pop'); }
    else if (a === 'way') { s.way = s.way === v ? null : v; sfx('tap'); if (s.way) { ui.closeSheet(); return; } }
    else if (a === 'set') { if (v === 'sfx' || v === 'music') { s.set[v] = !s.set[v]; setAudio(s.set); } else { s.set.q = v.slice(2); g.applyQuality(); } sfx('tap'); }
    else if (a === 'newgame') { confirmNew = true; }
    else if (a === 'newgame2') { g.started = false; wipe(); location.reload(); return; }
    render();
  };
}
