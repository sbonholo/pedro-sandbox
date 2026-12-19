// All beast parts, prices and stats
export const PARTS = {
  body: [
    { id: 'scrapper', name: 'Scrapper', desc: 'Wolf-sized all-rounder', price: 0, hp: 110, w: 120, pow: 10, armor: 0, headScale: 1.0, legScale: 1.0, half: 1.3 },
    { id: 'lean', name: 'Streak', desc: 'Light cheetah frame', price: 0, hp: 85, w: 70, pow: 8, armor: 0, headScale: 0.85, legScale: 0.95, half: 1.3 },
    { id: 'barrel', name: 'Hippo Barrel', desc: 'Huge, heavy, hard to knock over', price: 300, hp: 190, w: 380, pow: 17, armor: 0.05, headScale: 1.55, legScale: 1.3, half: 2.1 },
    { id: 'bison', name: 'Bison Hump', desc: 'Massive shoulders, brutal power', price: 500, hp: 160, w: 300, pow: 22, armor: 0.05, headScale: 1.35, legScale: 1.15, half: 1.9 },
    { id: 'armored', name: 'Ironback', desc: 'Plated like a tank', price: 800, hp: 215, w: 420, pow: 16, armor: 0.25, headScale: 1.45, legScale: 1.22, half: 2.0 },
  ],
  legs: [
    { id: 'paws', name: 'Hunter Paws', desc: 'Balanced runner', price: 0, speed: 7.5, w: 25, agi: 1.0, len: 0.75 },
    { id: 'stompers', name: 'Stompers', desc: 'Short, thick, rock solid', price: 0, speed: 5.4, w: 80, agi: 0.85, len: 0.55, grip: 0.3 },
    { id: 'sprinter', name: 'Sprinter Legs', desc: 'Long and fast like a cheetah', price: 250, speed: 11.5, w: 15, agi: 1.25, len: 0.95 },
    { id: 'raptor', name: 'Raptor Claws', desc: 'Fast with slashing claws', price: 400, speed: 9.5, w: 35, agi: 1.15, len: 0.85, claw: 6 },
    { id: 'titan', name: 'Titan Pillars', desc: 'Elephant legs that never budge', price: 700, speed: 4.6, w: 170, agi: 0.75, len: 0.78, grip: 0.55 },
  ],
  head: [
    { id: 'jaws', name: 'Wolf Jaws', desc: 'Quick bites', price: 0, pow: 13, w: 12, rate: 1.15, charge: 1.0, kb: 1.0 },
    { id: 'tusks', name: 'Boar Tusks', desc: 'Toss enemies away', price: 0, pow: 12, w: 18, rate: 1.0, charge: 1.2, kb: 1.6 },
    { id: 'hippo', name: 'Hippo Maw', desc: 'Giant crushing mouth', price: 300, pow: 22, w: 60, rate: 0.8, charge: 1.1, kb: 1.2 },
    { id: 'horn', name: 'Rhino Horn', desc: 'Devastating charges', price: 350, pow: 15, w: 40, rate: 0.95, charge: 1.8, kb: 1.5 },
    { id: 'antlers', name: 'Elk Antlers', desc: 'Huge knockback', price: 450, pow: 13, w: 30, rate: 1.0, charge: 1.3, kb: 2.2 },
    { id: 'croc', name: 'Croc Snout', desc: 'The hardest bite', price: 600, pow: 27, w: 35, rate: 0.75, charge: 1.0, kb: 1.0 },
  ],
  tail: [
    { id: 'stub', name: 'Stub', desc: 'Special: ground stomp', price: 0, dmg: 0, w: 2, agi: 0 },
    { id: 'whip', name: 'Whip Tail', desc: 'Fast spinning lash', price: 0, dmg: 9, w: 6, agi: 0.1 },
    { id: 'club', name: 'Club Tail', desc: 'Heavy bone club', price: 300, dmg: 20, w: 30, agi: -0.05 },
    { id: 'spikes', name: 'Spike Tail', desc: 'Stegosaurus spikes', price: 450, dmg: 16, w: 22, agi: 0 },
  ],
  skin: [
    { id: 'hide', name: 'River Hide', price: 0 },
    { id: 'wolf', name: 'Grey Wolf Fur', price: 0 },
    { id: 'tiger', name: 'Tiger Fur', price: 150 },
    { id: 'leopard', name: 'Leopard Fur', price: 200 },
    { id: 'zebra', name: 'Zebra Fur', price: 250 },
    { id: 'croc', name: 'Swamp Scales', price: 300 },
    { id: 'gold', name: 'Golden', price: 800 },
    { id: 'obsidian', name: 'Lava Obsidian', price: 1000 },
  ],
};
export const SLOTS = ['body', 'legs', 'head', 'tail', 'skin'];
export const part = (slot, id) => PARTS[slot].find((p) => p.id === id) || PARTS[slot][0];

export function stats(b) {
  const B = part('body', b.body), L = part('legs', b.legs), H = part('head', b.head), T = part('tail', b.tail);
  const weight = B.w + L.w * B.legScale + H.w * B.headScale + T.w;
  const speed = L.speed * Math.max(0.55, Math.min(1.15, 1.22 - weight / 650)) * (B.id === 'lean' ? 1.1 : 1);
  const power = B.pow + H.pow + (L.claw || 0);
  const health = B.hp;
  const agility = Math.max(0.6, L.agi + T.agi - weight / 1600);
  return { weight, speed, power, health, agility, armor: B.armor, grip: L.grip || 0, bite: H.rate, charge: H.charge, kb: H.kb, tail: T.dmg };
}
// 0..100 bars for UI
export function bars(s) {
  return {
    Speed: Math.min(100, (s.speed / 12.5) * 100),
    Strength: Math.min(100, (s.power / 52) * 100),
    Weight: Math.min(100, (s.weight / 700) * 100),
    Health: Math.min(100, (s.health / 220) * 100),
  };
}

const ADJ = ['Mega', 'Iron', 'Blaze', 'Shadow', 'Thunder', 'Savage', 'Turbo', 'Stone', 'Frost', 'Venom', 'Rage', 'Wild', 'Titan', 'Ghost', 'Rocket'];
const NOUN = ['Hippo', 'Fang', 'Rhino', 'Claw', 'Beast', 'Tusk', 'Stomp', 'Jaw', 'Horn', 'Brute', 'Hoof', 'Bite', 'Crusher', 'Tank', 'Mauler'];
export function randomName(r) {
  const a = ADJ[Math.floor(r() * ADJ.length)], n = NOUN[Math.floor(r() * NOUN.length)];
  const style = Math.floor(r() * 4);
  return style === 0 ? `${a}${n}${Math.floor(r() * 99)}` : style === 1 ? `${a}_${n}` : style === 2 ? `xX${n}${a}Xx` : `${a}${n}`;
}
export function randomBuild(r, owned) {
  const pick = (slot) => { const opts = PARTS[slot].filter((p) => !owned || owned.includes(slot + ':' + p.id)); return opts[Math.floor(r() * opts.length)].id; };
  return { body: pick('body'), legs: pick('legs'), head: pick('head'), tail: pick('tail'), skin: pick('skin') };
}
// opponent with a gem "budget" that grows with wins
export function opponentBuild(r, budget) {
  const b = {};
  for (const slot of ['body', 'legs', 'head', 'tail', 'skin']) {
    const opts = PARTS[slot].filter((p) => p.price <= budget * (slot === 'skin' ? 1.5 : 1));
    b[slot] = opts[Math.floor(Math.pow(r(), 0.6) * opts.length)].id;
  }
  return b;
}
