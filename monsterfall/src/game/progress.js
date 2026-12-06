// Kael's growth: experience and levels, shards to spend, upgrades, unlockable weapons and armour, achievements.
import { GUNS, GUN_ORDER } from '../actors/weapons.js';

// cost(l) = shards for the next level when l are owned.
export const UPGRADES = [
  { id: 'armor', group: 'Armour', name: 'Reinforced Plating', max: 5, cost: (l) => 60 + l * 55, text: '+18 health and 3% less damage taken per level.' },
  { id: 'energy', group: 'Armour', name: 'Energy Core', max: 5, cost: (l) => 50 + l * 50, text: '+16 energy and faster recharge per level.' },
  { id: 'sword', group: 'Sword', name: 'Honed Edge', max: 5, cost: (l) => 60 + l * 55, text: '+12% sword damage per level.' },
  { id: 'dash', group: 'Abilities', name: 'Dash', max: 3, cost: (l) => 80 + l * 70, text: '+18% damage, 10% shorter cooldown per level.' },
  { id: 'blast', group: 'Abilities', name: 'Energy Blast', max: 3, cost: (l) => 90 + l * 80, text: '+18% damage, 10% shorter cooldown per level.' },
  { id: 'wave', group: 'Abilities', name: 'Energy Wave', max: 3, cost: (l) => 90 + l * 80, text: '+18% damage, 10% shorter cooldown per level.' },
  { id: 'shield', group: 'Abilities', name: 'Energy Shield', max: 3, cost: (l) => 90 + l * 80, text: '+1 second, 10% shorter cooldown per level.' },
  { id: 'ult', group: 'Abilities', name: 'Ultimate Form', max: 3, cost: (l) => 140 + l * 110, text: '+2 seconds of Ultimate Form per level.' },
  ...GUN_ORDER.map((id) => ({ id, group: 'Weapons', name: GUNS[id].name, max: 3, gun: true, cost: (l) => 70 + l * 65, text: '+14% damage and a bigger magazine per level.' })),
];
export const ACH = [
  { id: 'first', name: 'First Blood', text: 'Defeat a monster.', test: (c) => c.kills >= 1 },
  { id: 'hunter', name: 'Monster Hunter', text: 'Defeat 50 monsters.', test: (c) => c.kills >= 50 },
  { id: 'dancer', name: 'Blade Dancer', text: 'Land the five-hit combo 5 times.', test: (c) => c.combo5 >= 5 },
  { id: 'untouch', name: 'Untouchable', text: 'Perfect-dodge 5 attacks.', test: (c) => c.perfect >= 5, skin: 'wraith' },
  { id: 'mercy', name: 'No Mercy', text: 'Perform 5 finishers.', test: (c) => c.finisher >= 5 },
  { id: 'sharp', name: 'Sharpshooter', text: 'Hit 25 weak points.', test: (c) => c.weak >= 25 },
  { id: 'skies', name: 'Clear Skies', text: 'Bring down 8 Sky Reapers.', test: (c) => c.reaper >= 8 },
  { id: 'alpha', name: 'Brute Force', text: 'Defeat the Alpha Brute.', test: (c) => c.alpha >= 1, skin: 'ember' },
  { id: 'colossus', name: 'Colossus Slayer', text: 'Bring down the Colossus.', test: (c) => c.colossus >= 1, skin: 'aurum' },
  { id: 'armed', name: 'Fully Armed', text: 'Find all five firearms.', test: (c, p) => p.guns.length >= 5 },
  { id: 'ascend', name: 'Ascended', text: 'Enter the Ultimate Form.', test: (c) => c.ult >= 1 },
  { id: 'veteran', name: 'Veteran', text: 'Reach level 5.', test: (c, p) => p.level >= 5 },
  { id: 'legend', name: 'Legend of Vael', text: 'Finish The Fallen City with rank S.', test: (c) => c.rankS >= 1 },
];
export const SKIN_HINT = { vanguard: 'Standard issue.', ember: 'Defeat the Alpha Brute.', wraith: 'Perfect-dodge 5 attacks.', aurum: 'Bring down the Colossus.' };
export const xpNeed = (level) => 90 + (level - 1) * 65;
export const MAX_LEVEL = 20;

export class Progress {
  constructor(data, game) { this.d = data; this.g = game; }
  get p() { return this.d.prog; }
  lv(id) { return this.p.up[id] || 0; }
  abil(id) { return this.lv(id); }
  unlocked(gun) { return this.p.guns.includes(gun); }
  stats() {
    const p = this.p, L = p.level - 1, self = this;
    return {
      hp: 120 + L * 6 + this.lv('armor') * 18, armor: this.lv('armor') * 0.03, energy: 100 + this.lv('energy') * 16, regen: 6.5 * (1 + this.lv('energy') * 0.1),
      sword: 22 * (1 + this.lv('sword') * 0.12) * (1 + L * 0.025),
      mag: (id) => Math.round(GUNS[id].mag * (1 + self.lv(id) * 0.15)), gun: (id) => (1 + self.lv(id) * 0.14) * (1 + L * 0.015), abil: (id) => 1 + self.lv(id) * 0.18,
    };
  }
  canBuy(u) { const l = this.lv(u.id); return l < u.max && this.p.shards >= u.cost(l) && (!u.gun || this.unlocked(u.id)); }
  buy(u) { if (!this.canBuy(u)) return false; const l = this.lv(u.id); this.p.shards -= u.cost(l); this.p.up[u.id] = l + 1; this.g.onProgress(); return true; }
  addShards(n) { this.p.shards += Math.round(n); }
  addXp(n) {
    const p = this.p; let ups = 0; if (p.level >= MAX_LEVEL) return 0; p.xp += Math.round(n);
    while (p.level < MAX_LEVEL && p.xp >= xpNeed(p.level)) { p.xp -= xpNeed(p.level); p.level++; ups++; p.shards += 25; }
    if (ups) { this.check(); this.g.onLevelUp(p.level); }
    return ups;
  }
  unlockGun(id) { if (this.unlocked(id)) return false; this.p.guns.push(id); this.check(); return true; }
  setSkin(id) { if (!this.p.skins.includes(id)) return false; this.p.skin = id; this.g.onProgress(); return true; }
  count(key, n = 1) { const c = this.p.counts; c[key] = (c[key] || 0) + n; if (key !== 'weak' || c[key] % 5 === 0) this.check(); }
  check() {
    const p = this.p, c = new Proxy(p.counts, { get: (t, k) => t[k] || 0 });
    for (const a of ACH) {
      if (p.ach[a.id] || !a.test(c, p)) continue; p.ach[a.id] = 1; p.shards += 40;
      if (a.skin && !p.skins.includes(a.skin)) p.skins.push(a.skin);
      this.g.onAchievement(a);
    }
  }
}
