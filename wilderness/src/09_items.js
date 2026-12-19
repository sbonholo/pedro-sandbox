// ===================== ITEMS =====================
const IC = (body) => `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const ICONS = {
  wood: IC('<rect x="4" y="12" width="24" height="7" rx="3.5" fill="#8a5a33" transform="rotate(-20 16 16)"/><rect x="4" y="14" width="24" height="7" rx="3.5" fill="#a46c3e" transform="rotate(15 16 18)"/><circle cx="6.5" cy="21" r="3" fill="#d9b27a" stroke="#7a4f2c"/>'),
  stick: IC('<path d="M6 26 L26 6" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/><path d="M16 16 L22 18" stroke="#8a5a33" stroke-width="2" stroke-linecap="round"/>'),
  stone: IC('<path d="M7 20 L10 11 L18 8 L26 13 L25 22 L15 25 Z" fill="#8f8a83" stroke="#5e5a55"/><path d="M10 12 L17 10" stroke="#b5b0a8"/>'),
  flint: IC('<path d="M9 22 L13 8 L22 11 L24 20 L16 26 Z" fill="#3a3a40" stroke="#16161a"/><path d="M13 9 L17 18 L22 11" stroke="#6a6a78" fill="none"/>'),
  fiber: IC('<path d="M10 28 C10 18 7 12 5 6 M14 28 C14 18 13 10 14 4 M18 28 C18 18 20 11 23 5 M22 28 C21 20 24 15 28 11" stroke="#9fb84a" stroke-width="2" fill="none"/><rect x="9" y="19" width="14" height="3" rx="1" fill="#c9a35a"/>'),
  resin: IC('<path d="M16 5 C21 13 24 17 24 21 A8 8 0 0 1 8 21 C8 17 11 13 16 5Z" fill="#e0a03c" stroke="#9a6a1c"/><circle cx="13" cy="19" r="2" fill="#f7d48a"/>'),
  berries: IC('<circle cx="12" cy="19" r="5" fill="#c21d3a"/><circle cx="20" cy="20" r="5" fill="#a8142e"/><circle cx="16" cy="13" r="5" fill="#d02a44"/><path d="M16 8 C18 4 23 4 25 6 C22 8 19 8 16 8Z" fill="#4c8a2c"/><circle cx="14" cy="11" r="1.3" fill="#fff" opacity=".6"/>'),
  mushroom: IC('<path d="M5 16 A11 9 0 0 1 27 16 Z" fill="#8c5a36"/><rect x="13" y="16" width="6" height="10" rx="2" fill="#ece2cf"/>'),
  mushred: IC('<path d="M5 16 A11 9 0 0 1 27 16 Z" fill="#d22a1e"/><circle cx="11" cy="12" r="1.6" fill="#fff"/><circle cx="18" cy="10" r="1.6" fill="#fff"/><circle cx="22" cy="14" r="1.4" fill="#fff"/><rect x="13" y="16" width="6" height="10" rx="2" fill="#ece2cf"/>'),
  glowcap: IC('<circle cx="16" cy="14" r="11" fill="#5fe0ff" opacity=".25"/><path d="M6 16 A10 8 0 0 1 26 16 Z" fill="#6fe8ff"/><rect x="13" y="16" width="6" height="10" rx="2" fill="#cdf6ff"/>'),
  herb: IC('<path d="M16 28 L16 12" stroke="#3f7a2a" stroke-width="2"/><path d="M16 20 C9 19 7 14 8 11 C12 12 15 15 16 20Z M16 17 C23 16 25 11 24 8 C20 9 17 12 16 17Z" fill="#5aa13a"/><circle cx="16" cy="9" r="2.5" fill="#a46ae0"/><circle cx="12" cy="7" r="2" fill="#a46ae0"/><circle cx="20" cy="6" r="2" fill="#a46ae0"/>'),
  meat: IC('<path d="M8 20 C4 14 9 6 17 7 C25 8 27 17 21 21 C17 24 12 24 8 20Z" fill="#c9505a"/><path d="M11 15 C13 12 17 11 20 13" stroke="#f3b0b4" stroke-width="2" fill="none"/><rect x="20" y="20" width="9" height="3" rx="1.5" fill="#efe6d6" transform="rotate(35 24 22)"/>'),
  cooked_meat: IC('<path d="M8 20 C4 14 9 6 17 7 C25 8 27 17 21 21 C17 24 12 24 8 20Z" fill="#8a4a24"/><path d="M11 15 C13 12 17 11 20 13" stroke="#c8824a" stroke-width="2" fill="none"/><rect x="20" y="20" width="9" height="3" rx="1.5" fill="#efe6d6" transform="rotate(35 24 22)"/>'),
  fish: IC('<path d="M4 16 C9 9 18 9 23 16 C18 23 9 23 4 16Z" fill="#7a9aa6"/><path d="M23 16 L29 10 L29 22Z" fill="#5e7e8a"/><circle cx="9" cy="15" r="1.4" fill="#111"/>'),
  cooked_fish: IC('<path d="M4 16 C9 9 18 9 23 16 C18 23 9 23 4 16Z" fill="#a0643a"/><path d="M23 16 L29 10 L29 22Z" fill="#7a4a2a"/><path d="M10 13 L18 19 M14 12 L21 17" stroke="#6a3a1a"/>'),
  hide: IC('<path d="M6 9 L12 6 L20 6 L26 9 L27 18 L23 26 L16 24 L9 26 L5 18 Z" fill="#c09a6a" stroke="#8a6a44"/>'),
  fur: IC('<path d="M6 9 L12 6 L20 6 L26 9 L27 18 L23 26 L16 24 L9 26 L5 18 Z" fill="#8e8678" stroke="#5a544a"/><path d="M10 11 L13 20 M16 9 L16 21 M22 11 L19 20" stroke="#6a645a"/>'),
  iron_ore: IC('<path d="M7 20 L10 11 L18 8 L26 13 L25 22 L15 25 Z" fill="#6e6a66" stroke="#45423f"/><circle cx="13" cy="15" r="2" fill="#c8722e"/><circle cx="20" cy="18" r="1.6" fill="#c8722e"/><circle cx="18" cy="12" r="1.2" fill="#c8722e"/>'),
  iron_ingot: IC('<path d="M5 22 L9 13 L27 13 L23 22 Z" fill="#a8a8b0" stroke="#6a6a72"/><path d="M9 13 L27 13 L25 11 L11 11Z" fill="#d0d0d8"/>'),
  crystal: IC('<path d="M16 3 L24 13 L16 29 L8 13 Z" fill="#7fe0ff" stroke="#2a9ad0"/><path d="M8 13 L24 13 M16 3 L16 29" stroke="#c8f4ff" opacity=".7"/>'),
  elder_sap: IC('<path d="M12 5 H20 V9 L24 14 V26 A2 2 0 0 1 22 28 H10 A2 2 0 0 1 8 26 V14 L12 9Z" fill="#cfe9a0" stroke="#6a8a3a"/><path d="M9 17 H23 V26 H9Z" fill="#9adf5a" opacity=".8"/>'),
  stew: IC('<ellipse cx="16" cy="18" rx="11" ry="7" fill="#5a3a24"/><ellipse cx="16" cy="16" rx="10" ry="5" fill="#b8742e"/><circle cx="13" cy="15" r="1.5" fill="#8c5a36"/><circle cx="19" cy="16" r="1.5" fill="#5aa13a"/>'),
  elixir: IC('<path d="M13 4 H19 V10 L25 20 A6 6 0 0 1 20 28 H12 A6 6 0 0 1 7 20 L13 10Z" fill="#5fe0ff" opacity=".85" stroke="#2a9ad0"/>'),
  axe: IC('<path d="M8 27 L22 7" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/><path d="M17 8 C21 3 28 6 27 12 L22 13 Z" fill="#8f8a83" stroke="#5e5a55"/>'),
  iron_axe: IC('<path d="M8 27 L22 7" stroke="#6a4a2a" stroke-width="3" stroke-linecap="round"/><path d="M17 8 C21 3 28 6 27 12 L22 13 Z" fill="#c8ccd4" stroke="#7a7e86"/>'),
  pickaxe: IC('<path d="M9 27 L21 9" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/><path d="M6 10 C12 4 24 4 28 12 C22 9 14 8 6 10Z" fill="#8f8a83" stroke="#5e5a55"/>'),
  iron_pick: IC('<path d="M9 27 L21 9" stroke="#6a4a2a" stroke-width="3" stroke-linecap="round"/><path d="M6 10 C12 4 24 4 28 12 C22 9 14 8 6 10Z" fill="#c8ccd4" stroke="#7a7e86"/>'),
  spear: IC('<path d="M5 28 L24 9" stroke="#8a5a33" stroke-width="2.5" stroke-linecap="round"/><path d="M22 6 L29 3 L26 10 Z" fill="#3a3a40"/>'),
  torch: IC('<path d="M10 28 L18 14" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/><path d="M19 4 C25 9 24 15 19 16 C15 15 14 10 19 4Z" fill="#ffb84a"/><path d="M19 9 C21 12 20 14 19 14 C18 13 18 11 19 9Z" fill="#fff1c4"/>'),
  lantern: IC('<rect x="10" y="9" width="12" height="16" rx="2" fill="#ffd28a" stroke="#6a6a72" stroke-width="2"/><path d="M12 9 C12 4 20 4 20 9" stroke="#6a6a72" stroke-width="2" fill="none"/><circle cx="16" cy="17" r="3" fill="#fff4d0"/>'),
  rod: IC('<path d="M5 28 C12 18 18 10 27 4" stroke="#8a5a33" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M27 4 L27 20" stroke="#ddd" stroke-width="1"/><circle cx="27" cy="21" r="2" fill="#d33"/>'),
  waterskin: IC('<path d="M12 6 H20 V9 C26 12 27 18 25 23 C23 28 9 28 7 23 C5 18 6 12 12 9Z" fill="#8a6a44"/><path d="M9 17 C12 19 20 19 23 17 V23 C20 25 12 25 9 23Z" fill="#4aa3e0" opacity=".8"/>'),
  bandage: IC('<rect x="6" y="10" width="20" height="12" rx="6" fill="#efe9de" stroke="#b5ad9e"/><path d="M16 12 V20 M12 16 H20" stroke="#d04040" stroke-width="2.5"/>'),
  backpack: IC('<path d="M9 11 C9 5 23 5 23 11 V26 H9Z" fill="#8a5a33" stroke="#5a3a1f"/><rect x="11" y="16" width="10" height="7" rx="1" fill="#a46c3e"/><path d="M12 10 C12 7 20 7 20 10" stroke="#5a3a1f" fill="none" stroke-width="2"/>'),
  fur_coat: IC('<path d="M10 6 L16 9 L22 6 L28 12 L25 15 L23 13 V27 H9 V13 L7 15 L4 12 Z" fill="#8e8678" stroke="#5a544a"/><path d="M10 6 L16 13 L22 6" stroke="#c9c0b0" stroke-width="3" fill="none"/>'),
};
const ITEMS = {
  wood: { name: 'Wood', stack: 60, desc: 'Sturdy timber for building and fuel.' },
  stick: { name: 'Stick', stack: 60, desc: 'A straight branch. Useful for handles and kindling.' },
  stone: { name: 'Stone', stack: 60, desc: 'Fist-sized stone.' },
  flint: { name: 'Flint', stack: 40, desc: 'Sharp, glassy stone. Makes excellent blades.' },
  fiber: { name: 'Plant Fiber', stack: 60, desc: 'Tough grass fibres for cord and cloth.' },
  resin: { name: 'Pine Resin', stack: 40, desc: 'Sticky sap from pine trees. Burns bright.' },
  berries: { name: 'Wild Berries', stack: 40, food: { food: 7, water: 4 }, desc: 'Sweet and juicy. Deer love them.' },
  mushroom: { name: 'Field Mushroom', stack: 30, food: { food: 8 }, desc: 'Earthy and safe to eat.' },
  mushred: { name: 'Red Cap', stack: 30, food: { food: 4, hp: -10 }, desc: 'Pretty, but your stomach will regret it. Better in a stew… or not at all.' },
  glowcap: { name: 'Glowcap', stack: 20, food: { food: 5, stam: 40, warm: 15 }, desc: 'Faintly luminous cave fungus. Warms you from inside.' },
  herb: { name: 'Healing Herb', stack: 30, food: { hp: 6 }, desc: 'Fragrant leaves with mild healing properties.' },
  meat: { name: 'Raw Meat', stack: 20, food: { food: 10, hp: -6 }, desc: 'Cook it on a campfire first.' },
  cooked_meat: { name: 'Roast Meat', stack: 20, food: { food: 38, hp: 6, warm: 5 }, desc: 'Hot, filling and delicious.' },
  fish: { name: 'Raw Fish', stack: 20, food: { food: 8, hp: -4 }, desc: 'Cook it on a campfire.' },
  cooked_fish: { name: 'Grilled Fish', stack: 20, food: { food: 30, water: 5, hp: 4 }, desc: 'Flaky and fresh from Mirror Lake.' },
  stew: { name: 'Forest Stew', stack: 10, food: { food: 50, water: 20, hp: 15, warm: 25 }, desc: 'Mushrooms, herbs and berries. Warms body and soul.' },
  elixir: { name: 'Glow Elixir', stack: 10, food: { stam: 100, hp: 25, warm: 30, water: 10 }, desc: 'A luminous draught. Restores strength.' },
  elder_sap: { name: 'Elder Sap', stack: 10, food: { hp: 35, stam: 60, food: 10 }, desc: 'Golden sap from the Elder Tree.' },
  hide: { name: 'Hide', stack: 30, desc: 'Leather for gear and clothing.' },
  fur: { name: 'Fur', stack: 30, desc: 'Thick, warm pelt.' },
  iron_ore: { name: 'Iron Ore', stack: 40, desc: 'Smelt in a furnace to get iron.' },
  iron_ingot: { name: 'Iron Ingot', stack: 30, desc: 'Refined iron for better tools.' },
  crystal: { name: 'Hollow Crystal', stack: 20, desc: 'Glows with stored light. Prized by the Wardens.' },
  axe: { name: 'Stone Axe', tool: 'axe', power: 1, dur: 80, held: 'axe', weapon: 12, desc: 'Fells trees. Doubles as a weapon.' },
  iron_axe: { name: 'Iron Axe', tool: 'axe', power: 2.2, dur: 240, held: 'iron_axe', weapon: 18, desc: 'Bites deep. Fells trees in half the time.' },
  pickaxe: { name: 'Stone Pickaxe', tool: 'pick', power: 1, dur: 80, held: 'pickaxe', weapon: 10, desc: 'Breaks rocks for stone, flint and ore.' },
  iron_pick: { name: 'Iron Pickaxe', tool: 'pick', power: 2.2, dur: 240, held: 'iron_pick', weapon: 15, desc: 'Strong enough to mine crystal.' },
  spear: { name: 'Flint Spear', dur: 70, held: 'spear', weapon: 24, reach: 2.8, desc: 'Long reach. The hunter\'s choice.' },
  torch: { name: 'Torch', dur: 240, held: 'torch', burn: true, weapon: 6, desc: 'Light and warmth. Wolves keep their distance. Burns out.' },
  lantern: { name: 'Crystal Lantern', held: 'lantern', desc: 'Everlasting crystal light.' },
  rod: { name: 'Fishing Rod', dur: 40, held: 'rod', desc: 'Use while facing open water. Click again when the float dips.' },
  waterskin: { name: 'Waterskin', charges: 4, desc: 'Holds four drinks. Refills when you drink from water.', use: () => useWaterskin() },
  bandage: { name: 'Bandage', stack: 10, desc: 'Restores health.', use: () => useBandage() },
  backpack: { name: 'Backpack', wear: 'backpack', desc: 'Adds 8 inventory slots.' },
  fur_coat: { name: 'Fur Coat', wear: 'coat', desc: 'Keeps you warm through cold nights and snow.' },
};
for (const k in ITEMS) { ITEMS[k].id = k; if (!ITEMS[k].stack) ITEMS[k].stack = ITEMS[k].dur || ITEMS[k].charges || ITEMS[k].wear || ITEMS[k].held ? 1 : 30; }

// ===================== INVENTORY =====================
const INV = { slots: [], size: 16, sel: 0, equip: { backpack: false, coat: false } };
function resetInventory() { INV.size = 16; INV.slots = Array.from({ length: 24 }, () => null); INV.sel = 0; INV.equip = { backpack: false, coat: false }; }
function count(id) { let n = 0; for (let i = 0; i < INV.size; i++) { const s = INV.slots[i]; if (s && s.id === id) n += s.n; } return n; }
function hasItem(id, n = 1) { return count(id) >= n; }
function hasTool(t) { for (let i = 0; i < INV.size; i++) { const s = INV.slots[i]; if (s && ITEMS[s.id].tool === t) return true; } return false; }
function selItem() { return INV.slots[INV.sel] || null; }
const feedAgg = {};
function addItem(id, n = 1, silent = false) {
  const def = ITEMS[id]; if (!def) return false; let left = n;
  for (let i = 0; i < INV.size && left > 0; i++) { const s = INV.slots[i]; if (s && s.id === id && s.n < def.stack) { const k = Math.min(left, def.stack - s.n); s.n += k; left -= k; } }
  for (let i = 0; i < INV.size && left > 0; i++) { if (!INV.slots[i]) { const k = Math.min(left, def.stack); INV.slots[i] = { id, n: k, dur: def.dur || 0, ch: def.charges || 0 }; left -= k; } }
  const got = n - left;
  if (got > 0 && !silent) { feedItem(id, got); G.world.got[id] = true; }
  if (left > 0) { feed('Inventory full'); }
  invDirty(); return left === 0;
}
function removeItem(id, n = 1) {
  if (count(id) < n) return false; let left = n;
  for (let i = INV.size - 1; i >= 0 && left > 0; i--) { const s = INV.slots[i]; if (s && s.id === id) { const k = Math.min(left, s.n); s.n -= k; left -= k; if (s.n <= 0) INV.slots[i] = null; } }
  invDirty(); return true;
}
function useDurability(slot) { if (!slot || !slot.dur) return; slot.dur -= 1; if (slot.dur <= 0) { const i = INV.slots.indexOf(slot); if (i >= 0) INV.slots[i] = null; feed(ITEMS[slot.id].name + ' broke!'); sfx('break'); } invDirty(); }
function feedItem(id, n) { const a = feedAgg[id]; const now = performance.now(); if (a && now - a.t < 1400 && a.el.isConnected) { a.n += n; a.t = now; a.el.textContent = '+' + a.n + ' ' + ITEMS[id].name; if (G.mode === 'play') pop3('+' + n, PL.pos.x, PL.pos.y + 2.2, PL.pos.z); return; } const el = feed('+' + n + ' ' + ITEMS[id].name); feedAgg[id] = { n, t: now, el }; if (G.mode === 'play') pop3('+' + n + ' ' + ITEMS[id].name, PL.pos.x, PL.pos.y + 2.2, PL.pos.z); }
function consume(def) {
  const f = def.food, s = PL.stats; if (f.food) s.food = clamp(s.food + f.food, 0, 100); if (f.water) s.water = clamp(s.water + f.water, 0, 100);
  if (f.hp) { if (f.hp < 0) { damagePlayer(-f.hp, 'food'); feed('That didn\'t agree with you…'); } else s.hp = clamp(s.hp + f.hp, 0, 100); }
  if (f.stam) s.stam = clamp(s.stam + f.stam, 0, PL.maxStam); if (f.warm) s.warm = clamp(s.warm + f.warm, 0, 100); sfx('eat');
}
function useWaterskin() { const s = selItem(); if (!s) return; if (s.ch <= 0) { feed('Waterskin is empty — drink from water to refill'); return; } startAction('eat', null, () => { s.ch--; PL.stats.water = Math.min(100, PL.stats.water + 25); sfx('drink'); invDirty(); }); setHeldTemp('waterskin', 1.6); }
function refillSkins() { for (const s of INV.slots) if (s && s.id === 'waterskin') s.ch = ITEMS.waterskin.charges; invDirty(); }
function useBandage() { startAction('craft', null, () => { if (!removeItem('bandage', 1)) return; PL.stats.hp = Math.min(100, PL.stats.hp + 30); feed('+30 Health'); sfx('craft'); }); }
function equipWear(id) {
  const def = ITEMS[id]; if (def.wear === 'backpack') { if (INV.equip.backpack) return; INV.equip.backpack = true; INV.size = 24; RIG.pack.visible = true; RIG.satchel.visible = false; feed('Backpack equipped: +8 slots'); quest('pack'); }
  if (def.wear === 'coat') { INV.equip.coat = true; RIG.mantle.visible = true; feed('Fur Coat equipped: much warmer'); }
  removeItem(id, 1);
}
function applyEquipVisuals() { RIG.pack.visible = INV.equip.backpack; RIG.satchel.visible = !INV.equip.backpack; RIG.mantle.visible = INV.equip.coat; INV.size = INV.equip.backpack ? 24 : 16; }

// ===================== CRAFTING =====================
const RECIPES = [
  { out: 'axe', req: { stick: 2, stone: 2, fiber: 2 }, cat: 'Tools' },
  { out: 'pickaxe', req: { stick: 2, stone: 3, fiber: 2 }, cat: 'Tools' },
  { out: 'spear', req: { stick: 3, flint: 1, fiber: 2 }, cat: 'Tools' },
  { out: 'torch', req: { stick: 1, fiber: 2 }, cat: 'Tools' },
  { out: 'bandage', req: { fiber: 3, herb: 1 }, cat: 'Survival' },
  { out: 'rod', req: { stick: 3, fiber: 4 }, station: 'workbench', cat: 'Tools' },
  { out: 'waterskin', req: { hide: 2, fiber: 2 }, station: 'workbench', cat: 'Survival' },
  { out: 'backpack', req: { hide: 3, fiber: 6, stick: 2 }, station: 'workbench', cat: 'Gear' },
  { out: 'fur_coat', req: { fur: 4, hide: 2, fiber: 4 }, station: 'workbench', cat: 'Gear' },
  { out: 'iron_ingot', req: { iron_ore: 2, wood: 2 }, station: 'furnace', cat: 'Materials' },
  { out: 'iron_axe', req: { iron_ingot: 3, wood: 2, hide: 1 }, station: 'workbench', cat: 'Tools' },
  { out: 'iron_pick', req: { iron_ingot: 3, wood: 2, hide: 1 }, station: 'workbench', cat: 'Tools' },
  { out: 'lantern', req: { iron_ingot: 1, resin: 2, crystal: 1 }, station: 'workbench', cat: 'Tools' },
  { out: 'cooked_meat', req: { meat: 1 }, station: 'campfire', cat: 'Cooking' },
  { out: 'cooked_fish', req: { fish: 1 }, station: 'campfire', cat: 'Cooking' },
  { out: 'stew', req: { mushroom: 2, herb: 1, berries: 2 }, station: 'campfire', cat: 'Cooking' },
  { out: 'elixir', req: { glowcap: 1, herb: 2, berries: 2 }, station: 'campfire', cat: 'Cooking' },
];
const STATION_NAMES = { workbench: 'Workbench', campfire: 'Lit Campfire', furnace: 'Furnace' };
function nearStations() { const st = {}; for (const o of STRUCTS) { if (!o.station) continue; if (o.type === 'campfire' && !o.lit) continue; if ((o.x - PL.pos.x) ** 2 + (o.z - PL.pos.z) ** 2 < 4.5 * 4.5) st[o.station] = true; } return st; }
function canCraft(r, st) { if (r.station && !st[r.station]) return false; for (const k in r.req) if (count(k) < r.req[k]) return false; return true; }
function craft(r) {
  const st = nearStations(); if (!canCraft(r, st)) return;
  if (PL.action) return;
  for (const k in r.req) removeItem(k, r.req[k]);
  startAction('craft', null, () => { addItem(r.out, 1); stat('crafted'); sfx('craftdone'); const def = ITEMS[r.out]; if (r.out === 'iron_ingot') quest('smelt'); if (def.wear) equipWear(r.out); quest('craft_' + r.out); });
}

// ===================== SURVIVAL =====================
function sheltered(x, y, z) { if (indoorFactor(x, y, z) > .3) return true; return roofAbove(x, y, z); }
function updateSurvival(dt) {
  const s = PL.stats; if (PL.dead) return;
  const sprint = PL.hspeed > 6 ? 1 : 0;
  s.food = Math.max(0, s.food - dt * (.07 + sprint * .05 + (s.warm < 25 ? .03 : 0)));
  s.water = Math.max(0, s.water - dt * (.1 + sprint * .07 + (ENV.sunEl > .5 && !PL.swimming ? .02 : 0)));
  // warmth
  const day = smoothstep(-.1, .4, ENV.sunEl);
  let feel = lerp(6, 21, day) - ENV.rain * 5 - ENV.storm * 3 - ENV.snow * 12 - Math.max(0, PL.pos.y - 30) * .22 - ENV.wind * 3;
  const shelter = sheltered(PL.pos.x, PL.pos.y + 1, PL.pos.z); PL.sheltered = shelter;
  if (INV.equip.coat) feel += 9; if (RIG.torchLight.intensity > 0) feel += 3; if (shelter) feel += 5 + ENV.wind * 3 + ENV.rain * 5;
  let fire = 0; for (const o of STRUCTS) if (o.type === 'campfire' && o.lit) { const d = Math.hypot(o.x - PL.pos.x, o.z - PL.pos.z); if (d < 7) fire = Math.max(fire, 1 - d / 7); }
  feel += fire * 22; PL.nearFire = fire;
  if (PL.inWater > .4 || (ENV.rain > .2 && !shelter)) PL.wet = Math.min(1, PL.wet + dt * (PL.inWater > .4 ? .5 : ENV.rain * .03)); else PL.wet = Math.max(0, PL.wet - dt * (.01 + fire * .1 + day * .006));
  feel -= PL.wet * 7;
  const target = clamp(feel / 22 * 100, 0, 100); s.warm += (target - s.warm) * dt * (target < s.warm ? .02 : .05);
  // health
  let regen = 0; if (s.food > 40 && s.water > 40 && s.warm > 30) regen = .14 + (PL.sheltered ? .1 : 0);
  if (s.food <= 0) regen -= .25; if (s.water <= 0) regen -= .4; if (s.warm < 12) regen -= .3;
  if (regen > 0) s.hp = Math.min(100, s.hp + regen * dt); else if (regen < 0) damagePlayer(-regen * dt, 'exposure');
  PL.hurt = Math.max(0, PL.hurt - dt * .8);
  // torch burn
  const sel = selItem(); if (sel && ITEMS[sel.id].burn) { sel.dur -= dt; if (sel.dur <= 0) { INV.slots[INV.sel] = null; feed('Your torch burned out'); invDirty(); } }
}

// ===================== WORLD PROGRESS: QUESTS, DISCOVERY, ACHIEVEMENTS =====================
function worldTime() { return G.world.day + G.world.tod / 24; }
function newWorldState() { return { day: 1, tod: 7.6, flags: {}, discovered: {}, bestiary: {}, ach: {}, quest: 0, stats: { kills: 0, crafted: 0, built: 0, dist: 0, nights: 0 }, explored: new Uint8Array(64 * 64), got: {}, weather: null }; }
const QUESTS = [
  { title: 'Gather Supplies', text: 'Collect sticks, stones and plant fibre near camp.', done: () => count('stick') >= 2 && count('stone') >= 2 && count('fiber') >= 2, reward: [['berries', 3]] },
  { title: 'First Tool', text: 'Open your bag (Tab or I) and craft a Stone Axe.', done: () => hasTool('axe') },
  { title: 'Timber!', text: 'Select the axe and chop down a tree (left click).', done: () => G.world.flags.fell },
  { title: 'Warmth', text: 'Add wood to the fire ring at Wayfarer\'s Rest.', done: () => G.world.flags.fire, reward: [['torch', 1]] },
  { title: 'Fresh Water', text: 'Drink from Mirror Lake to the north.', done: () => G.world.flags.drink },
  { title: 'Workshop', text: 'Press B and build a Workbench.', done: () => G.world.flags.build_workbench },
  { title: 'A Roof Overhead', text: 'Build a shelter: foundation, walls and a roof.', done: () => G.world.flags.shelter, reward: [['bandage', 2]] },
  { title: 'Echoes in Stone', text: 'Follow the trail east to the Sunken Colonnade.', done: () => G.world.discovered.ruins },
  { title: 'Hunter', text: 'Hunt an animal and harvest its hide.', done: () => G.world.got.hide },
  { title: 'Pack Up', text: 'Craft a Backpack at your workbench.', done: () => INV.equip.backpack },
  { title: 'Light Under the Hill', text: 'Find the Crystal Hollow in the eastern hills.', done: () => G.world.discovered.cave },
  { title: 'Iron Age', text: 'Build a Furnace and smelt Iron Ore into an ingot.', done: () => G.world.flags.smelt, reward: [['iron_ingot', 1]] },
  { title: 'The Old Promise', text: 'On a clear night, meet the Glimmerstag beneath the Elder Tree. Approach crouched.', done: () => G.world.flags.glimmer },
  { title: 'Skyreach', text: 'Climb to Skyreach Summit in the far north-west.', done: () => G.world.discovered.summit },
  { title: 'Warden of the Wild', text: 'Discover every landmark of the Ancient Wilderness.', done: () => LANDMARKS.every(l => l.hidden || G.world.discovered[l.id]) },
];
function quest(flag) { G.world.flags[flag] = true; }
function checkQuests() {
  let q = QUESTS[G.world.quest];
  while (q && q.done()) {
    for (const [id, n] of q.reward || []) addItem(id, n);
    banner('QUEST COMPLETE', q.title, (QUESTS[G.world.quest + 1] || {}).title ? 'Next: ' + QUESTS[G.world.quest + 1].title : 'The wilderness is yours.'); sfx('quest');
    G.world.quest++; q = QUESTS[G.world.quest];
  }
  updateObjective();
}
function checkDiscovery() {
  for (const L of LANDMARKS) {
    if (G.world.discovered[L.id]) continue; const d = Math.hypot(PL.pos.x - L.x, PL.pos.z - L.z);
    if (d < (L.r || 10) + (L.id === 'lake' ? 0 : 4)) { G.world.discovered[L.id] = worldTime(); if (!L.hidden) { banner('DISCOVERED', L.name, L.desc); sfx('discover'); } scheduleSave(); }
  }
  // explored map (fog of war)
  const ex = G.world.explored; const ci = Math.floor((PL.pos.x + HALF) / WORLD * 64), cj = Math.floor((PL.pos.z + HALF) / WORLD * 64);
  for (let j = cj - 3; j <= cj + 3; j++) for (let i = ci - 3; i <= ci + 3; i++) { if (i < 0 || j < 0 || i > 63 || j > 63) continue; if ((i - ci) ** 2 + (j - cj) ** 2 <= 10) ex[j * 64 + i] = 1; }
}
function bestiary(type) { if (G.world.bestiary[type]) return; G.world.bestiary[type] = true; feed('New creature: ' + SPECIES[type].name + ' (Journal)'); if (SPECIES[type].legendary) banner('LEGENDARY', SPECIES[type].name, 'Crouch. Move slowly. Do not run.'); }
function achieve(id, title, desc) { if (G.world.ach[id]) return; G.world.ach[id] = { title, desc, t: worldTime() }; feed('Achievement: ' + title); sfx('quest'); }
function stat(k) { G.world.stats[k] = (G.world.stats[k] || 0) + 1; }
