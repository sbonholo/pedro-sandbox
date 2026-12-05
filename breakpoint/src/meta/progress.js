// Everything that lasts between matches: experience and levels, ranked division, daily and weekly challenges,
// achievements, the cosmetics catalogue, and the cast of bots. Nothing here can be bought and nothing changes
// how a character moves: unlocks come from playing.
import { rng, hashStr, clamp } from '../core/util.js';
import { ABILITIES, ABILITY_ORDER } from '../sim/player.js';

export const MAX_LEVEL = 40;
export const xpFor = (level) => 250 + 150 * (level - 1); // experience needed to go from `level` to the next one
export const RANKS = [{ name: 'Bronze', at: 0, color: '#c98a55' }, { name: 'Silver', at: 300, color: '#c5d0de' }, { name: 'Gold', at: 700, color: '#ffc93c' }, { name: 'Platinum', at: 1200, color: '#7fe6e0' }, { name: 'Diamond', at: 1800, color: '#7fb6ff' }, { name: 'Champion', at: 2600, color: '#ff6f8f' }];
export function rankOf(rating) { let r = RANKS[0], i = 0; RANKS.forEach((x, k) => { if (rating >= x.at) { r = x; i = k; } }); const next = RANKS[i + 1]; return { ...r, index: i, next, into: rating - r.at, span: next ? next.at - r.at : 1 }; }

// ---- cosmetics. `level` unlocks by level; `ach` unlocks with an achievement.
export const OUTFITS = [
  { id: 'ember', name: 'Ember', primary: 0xf2651d, secondary: 0x23262e, accent: 0xf4f6fa, visor: 0x7fe8ff, level: 1 },
  { id: 'tide', name: 'Tide', primary: 0x1f6fe0, secondary: 0x122347, accent: 0x7ff0ff, visor: 0xfff2a8, level: 1 },
  { id: 'lime', name: 'Limelight', primary: 0x8fd31f, secondary: 0x1e2a1c, accent: 0xf4f6fa, visor: 0xff8ad8, level: 1 },
  { id: 'gum', name: 'Bubblegum', primary: 0xff5fa8, secondary: 0x3a1d4a, accent: 0xffe66b, visor: 0x8ffff0, level: 3 },
  { id: 'royal', name: 'Royal', primary: 0x6a3fe0, secondary: 0x1a1436, accent: 0xffc93c, visor: 0xffc93c, level: 5 },
  { id: 'arctic', name: 'Arctic', primary: 0xeef3fa, secondary: 0x7f93b0, accent: 0x2f8fff, visor: 0x2f8fff, level: 7 },
  { id: 'stealth', name: 'Stealth', primary: 0x20242c, secondary: 0x0d0f14, accent: 0xff3d4f, visor: 0xff3d4f, level: 9 },
  { id: 'sun', name: 'Sunflower', primary: 0xffc21a, secondary: 0x3b2a12, accent: 0x23262e, visor: 0x7fe8ff, level: 11 },
  { id: 'crimson', name: 'Crimson', primary: 0xc81e2c, secondary: 0x2a0d12, accent: 0xf4f6fa, visor: 0xffe08a, level: 13 },
  { id: 'mint', name: 'Mint', primary: 0x3ddc97, secondary: 0x12362c, accent: 0xf4f6fa, visor: 0xff9ad0, level: 15 },
  { id: 'cobalt', name: 'Deep Sea', primary: 0x0b4f6c, secondary: 0x062430, accent: 0x3ff0d0, visor: 0x3ff0d0, level: 18 },
  { id: 'gold', name: 'Gold Standard', primary: 0xd9a514, secondary: 0x2b2110, accent: 0xfff3c2, visor: 0xffffff, ach: 'wins5' },
];
export const HELMETS = [{ id: 'none', name: 'Standard', level: 1 }, { id: 'stripe', name: 'Racing Stripe', level: 2 }, { id: 'fin', name: 'Fin', level: 4 }, { id: 'antenna', name: 'Antenna', level: 6 }, { id: 'ears', name: 'Ears', level: 8 }, { id: 'horns', name: 'Horns', level: 12 }, { id: 'crown', name: 'Crown', ach: 'win1' }];
export const BACKS = [{ id: 'none', name: 'Nothing', level: 1 }, { id: 'pack', name: 'Jet Pack', level: 3 }, { id: 'tank', name: 'Air Tank', level: 6 }, { id: 'wings', name: 'Wings', level: 10 }, { id: 'flag', name: 'Flag', level: 14 }, { id: 'cape', name: 'Cape', ach: 'top3x10' }];
export const COLORS = [{ id: 'match', name: 'Match outfit', level: 1 }, { id: 'white', name: 'White', hex: 0xf4f6fa, level: 1 }, { id: 'black', name: 'Black', hex: 0x17191f, level: 1 }, { id: 'amber', name: 'Amber', hex: 0xffb422, level: 2 }, { id: 'cyan', name: 'Cyan', hex: 0x35d6f2, level: 4 }, { id: 'pink', name: 'Pink', hex: 0xff5fa8, level: 6 }, { id: 'lime', name: 'Lime', hex: 0x9be22a, level: 8 }, { id: 'red', name: 'Red', hex: 0xe5283a, level: 10 }];
export const TRAILS = [{ id: 'none', name: 'None', level: 1 }, { id: 'sparks', name: 'Sparks', level: 5 }, { id: 'bubbles', name: 'Bubbles', level: 9 }, { id: 'stardust', name: 'Stardust', level: 16 }, { id: 'flame', name: 'Flame', ach: 'sudden' }];
export const POSES = [{ id: 'cheer', name: 'Cheer', level: 1 }, { id: 'flex', name: 'Flex', level: 7 }, { id: 'spin', name: 'Spin', level: 12 }];
export const BODY_LIST = [{ id: 'runner', name: 'Runner', text: 'The all-rounder.', level: 1 }, { id: 'titan', name: 'Titan', text: 'Big shoulders. Same speed as everyone.', level: 5 }, { id: 'sprite', name: 'Sprite', text: 'Small with a big helmet. Same speed too.', level: 10 }];
export const SLOTS = [['outfit', 'Outfit', OUTFITS], ['helmet', 'Helmet', HELMETS], ['back', 'Back', BACKS], ['shoes', 'Shoes', COLORS], ['gloves', 'Gloves', COLORS], ['trail', 'Trail', TRAILS], ['pose', 'Victory pose', POSES]];
export const EMOTES = ['Wave', 'Dance', 'Flex', 'Salute'];

export const ACHIEVEMENTS = [
  { id: 'first', name: 'First steps', text: 'Finish your first match.', xp: 100 },
  { id: 'win1', name: 'Last one standing', text: 'Win a match.', xp: 300, reward: 'Crown helmet' },
  { id: 'wins5', name: 'Habit', text: 'Win 5 matches.', xp: 400, reward: 'Gold Standard outfit' },
  { id: 'wins25', name: 'Unstoppable', text: 'Win 25 matches.', xp: 800 },
  { id: 'top3x10', name: 'Podium regular', text: 'Finish in the top 3 ten times.', xp: 400, reward: 'Cape' },
  { id: 'sudden', name: 'Cool under pressure', text: 'Still be standing when sudden death starts.', xp: 250, reward: 'Flame trail' },
  { id: 'untouched', name: 'Untouchable', text: 'Finish in the top 3 without being hit once.', xp: 300 },
  { id: 'arenas', name: 'World tour', text: 'Finish in the top 5 in every arena.', xp: 400 },
  { id: 'modes', name: 'Try everything', text: 'Play all four game modes.', xp: 200 },
  { id: 'speed60', name: 'Quick feet', text: 'Finish a Speed Run in under 60 seconds.', xp: 250 },
  { id: 'speed40', name: 'Blur', text: 'Finish a Speed Run in under 40 seconds.', xp: 500 },
  { id: 'clean', name: 'Clean run', text: 'Finish a Speed Run without falling.', xp: 300 },
  { id: 'teamwin', name: 'Team player', text: 'Win Team Survival with your team.', xp: 250 },
  { id: 'chaos', name: 'Thrives in chaos', text: 'Finish in the top 3 in Chaos.', xp: 300 },
  { id: 'jumps1000', name: 'Frequent flyer', text: 'Jump 1,000 times.', xp: 200 },
  { id: 'climb100', name: 'Climber', text: 'Climb 100 ledges.', xp: 200 },
  { id: 'marathon', name: 'Marathon', text: 'Run 10 kilometres in total.', xp: 250 },
  { id: 'level10', name: 'Regular', text: 'Reach level 10.', xp: 300 },
  { id: 'streak3', name: 'Back again', text: 'Play three days in a row.', xp: 200 },
  { id: 'streak7', name: 'Dedicated', text: 'Play seven days in a row.', xp: 500 },
];

// Challenges. `m(r, s)`: how much progress one match result adds (r = result, s = challenge state to keep notes in).
const DAILY = [
  { id: 'play3', text: 'Play 3 matches', goal: 3, m: () => 1 },
  { id: 'top10', text: 'Finish in the top 10 twice', goal: 2, m: (r) => (r.place <= 10 && r.mode !== 'speed' ? 1 : 0) },
  { id: 'top5', text: 'Finish in the top 5', goal: 1, m: (r) => (r.place <= 5 && r.mode !== 'speed' ? 1 : 0) },
  { id: 'jumps', text: 'Jump 80 times', goal: 80, m: (r) => r.stats.jumps },
  { id: 'slides', text: 'Slide 15 times', goal: 15, m: (r) => r.stats.slides },
  { id: 'climbs', text: 'Climb 8 ledges', goal: 8, m: (r) => r.stats.mantles },
  { id: 'ability', text: 'Use your ability 10 times', goal: 10, m: (r) => r.stats.abilities },
  { id: 'survive', text: 'Survive 100 seconds in one match', goal: 1, m: (r) => (r.mode !== 'speed' && r.time >= 100 ? 1 : 0) },
  { id: 'speedrun', text: 'Finish a Speed Run', goal: 1, m: (r) => (r.mode === 'speed' && r.finished ? 1 : 0) },
  { id: 'dist', text: 'Run 1,500 metres', goal: 1500, m: (r) => Math.round(r.stats.dist) },
  { id: 'nohit', text: 'Finish top 10 without being hit', goal: 1, m: (r) => (r.mode !== 'speed' && r.place <= 10 && r.stats.hits === 0 ? 1 : 0) },
];
const WEEKLY = [
  { id: 'win', text: 'Win a match', goal: 1, m: (r) => (r.won ? 1 : 0) },
  { id: 'top3', text: 'Finish in the top 3 three times', goal: 3, m: (r) => (r.place <= 3 && r.mode !== 'speed' ? 1 : 0) },
  { id: 'play15', text: 'Play 15 matches', goal: 15, m: () => 1 },
  { id: 'arenas', text: 'Play in all four arenas', goal: 4, m: (r, s) => { s.seen = s.seen || {}; if (s.seen[r.arena]) return 0; s.seen[r.arena] = 1; return 1; } },
  { id: 'modes', text: 'Play all four game modes', goal: 4, m: (r, s) => { s.seen = s.seen || {}; if (s.seen[r.mode]) return 0; s.seen[r.mode] = 1; return 1; } },
  { id: 'speed', text: 'Finish 3 Speed Runs', goal: 3, m: (r) => (r.mode === 'speed' && r.finished ? 1 : 0) },
  { id: 'chaos5', text: 'Finish in the top 5 in Chaos', goal: 1, m: (r) => (r.mode === 'chaos' && r.place <= 5 ? 1 : 0) },
  { id: 'long', text: 'Survive 10 minutes in total', goal: 600, m: (r) => (r.mode !== 'speed' ? Math.round(r.time) : 0) },
];
export const DAILY_XP = 150, WEEKLY_XP = 500;

export function dayKey(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function weekKey(d = new Date()) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return 'w' + dayKey(t); }

export function defaults() {
  return {
    v: 1, name: 'Rookie', xp: 0, level: 1, rating: 0, ability: 'djump', body: 'runner',
    look: { outfit: 'ember', helmet: 'none', back: 'none', shoes: 'match', gloves: 'match', trail: 'none', pose: 'cheer' },
    ach: {}, stats: { matches: 0, wins: 0, top3: 0, jumps: 0, slides: 0, mantles: 0, hits: 0, dist: 0, time: 0, modes: {}, arenas: {}, top5: {}, speedBest: {}, bestPlace: 0, streak: 0, bestStreak: 0 },
    history: [], ch: { day: '', daily: [], week: '', weekly: [] }, days: { last: '', run: 0 }, seen: { help: false },
    pick: { mode: 'classic', arena: 'vertical' },
    settings: { preset: null, scale: 1, shadows: null, textures: null, effects: null, view: 'far', aa: null, blur: false, fps: 0, sound: true, music: true, vol: 0.8, mvol: 0.6, sens: 1, follow: true, tags: true, shake: true, alwaysSprint: false },
  };
}

// Brings the challenge lists up to date for today and this week (same picks for everyone on the same day).
export function refreshChallenges(P, now = new Date()) {
  const d = dayKey(now), w = weekKey(now);
  if (P.ch.day !== d) { const r = rng(hashStr('d' + d)); P.ch.day = d; P.ch.daily = r.shuffle(DAILY.map((c) => c.id)).slice(0, 3).map((id) => ({ id, n: 0, done: false })); }
  if (P.ch.week !== w) { const r = rng(hashStr(w)); P.ch.week = w; P.ch.weekly = r.shuffle(WEEKLY.map((c) => c.id)).slice(0, 3).map((id) => ({ id, n: 0, done: false })); }
  if (P.days.last !== d) { const y = new Date(now); y.setDate(y.getDate() - 1); P.days.run = P.days.last === dayKey(y) ? P.days.run + 1 : 1; P.days.last = d; }
}
export const challengeDef = (id, weekly) => (weekly ? WEEKLY : DAILY).find((c) => c.id === id);

export function unlocked(P, item) { return item.ach ? !!P.ach[item.ach] : P.level >= (item.level || 1); }
export function unlockText(item) { if (item.ach) { const a = ACHIEVEMENTS.find((x) => x.id === item.ach); return a ? a.text.replace(/\.$/, '') : 'Achievement'; } return 'Reach level ' + item.level; }
export function abilityUnlocked(P, id) { return P.level >= ABILITIES[id].level; }

// The look object the character builder wants, from a profile (or a bot).
export function lookOf(P, teamColor) {
  const o = OUTFITS.find((x) => x.id === P.look.outfit) || OUTFITS[0], col = (id) => { const c = COLORS.find((x) => x.id === id); return c && c.hex != null ? c.hex : o.accent; };
  return { body: P.body, primary: teamColor != null ? teamColor : o.primary, secondary: o.secondary, accent: o.accent, visor: o.visor, helmet: P.look.helmet, back: P.look.back, shoes: col(P.look.shoes), gloves: col(P.look.gloves), trail: P.look.trail, pose: P.look.pose };
}

// ---- the cast: 60 bots with a name, a look and a ladder rating that never change
const NAMES = 'Nova Pixel Turbo Mango Ziggy Comet Biscuit Rocket Waffle Blitz Echo Jinx Pogo Sprout Dash Kiwi Bolt Noodle Zap Orbit Pepper Mochi Flint Gizmo Rumble Sunny Tango Yeti Quill Lark Fizz Marble Pickle Rook Sable Tumble Vortex Wren Yo-Yo Zephyr Acorn Bongo Cricket Dynamo Fable Gusto Hopper Indigo Juno Koda Lumen Mimo Nacho Otis Piper Quartz Rascal Scout Taffy Umbra'.split(' ');
export const CAST = NAMES.map((name, i) => {
  const r = rng(hashStr(name) + 7), o = OUTFITS[r.int(OUTFITS.length - 1)];
  const rating = Math.round(clamp(900 + r.gauss() * 1500 + (i % 7) * 40, 20, 2950));
  return { name, rating, look: { body: r.pick(['runner', 'runner', 'titan', 'sprite']), primary: o.primary, secondary: o.secondary, accent: o.accent, visor: o.visor, helmet: r.pick(HELMETS.slice(0, 6)).id, back: r.pick(BACKS.slice(0, 5)).id, shoes: r.pick(COLORS.slice(1)).hex, gloves: r.pick(COLORS.slice(1)).hex, trail: 'none', pose: r.pick(POSES).id }, ability: r.pick(ABILITY_ORDER) };
});

// Who is in the next match. Bots are drawn near the player's level so beginners meet beginners.
export function makeRoster(P, mode, seed, ranked) {
  const r = rng(seed ^ 0x5bd1e995), base = ranked ? 0.24 + clamp(P.rating / 2600, 0, 1) * 0.56 : 0.24 + Math.min(0.3, (P.level - 1) * 0.013) + Math.min(0.12, P.stats.wins * 0.012);
  const pool = CAST.slice().sort((a, b) => Math.abs(a.rating - (ranked ? P.rating : 500 + P.level * 60)) - Math.abs(b.rating - (ranked ? P.rating : 500 + P.level * 60))).slice(0, 34);
  r.shuffle(pool);
  const list = [{ name: P.name, bot: false, ability: P.ability, team: 0, me: true }];
  for (let i = 0; i < 19; i++) { const c = pool[i]; list.push({ name: c.name, bot: true, skill: clamp(base + (c.rating / 2950 - 0.4) * 0.3 + r.range(-0.16, 0.16), 0.04, 0.97), ability: c.ability, team: (i + 1) % 4, cast: c }); }
  return list;
}

// ---- after a match: experience, rating, challenges, achievements. Returns what to show on the results screen.
export function applyResult(P, r) {
  const out = { xp: [], total: 0, levels: [], unlocks: [], ach: [], ch: [], rating: 0, rankUp: null, best: false };
  const add = (label, n) => { if (n > 0) { out.xp.push([label, n]); out.total += n; } };
  const S = P.stats, n = r.players;
  S.matches++; S.modes[r.mode] = (S.modes[r.mode] || 0) + 1; S.arenas[r.arena] = (S.arenas[r.arena] || 0) + 1;
  for (const k of ['jumps', 'slides', 'mantles', 'hits']) S[k] += r.stats[k];
  S.dist += r.stats.dist; S.time += r.time;
  add('Match played', 40);
  if (r.mode === 'speed') {
    if (r.finished) { add('Finished the course', 90); add('Beat ' + (n - r.place) + ' runners', (n - r.place) * 5); if (!S.speedBest[r.arena] || r.time < S.speedBest[r.arena]) { S.speedBest[r.arena] = r.time; out.best = true; add('New best time', 60); } if (r.stats.falls === 0) add('No falls', 50); }
  } else {
    add('Outlasted ' + (n - r.place) + ' players', (n - r.place) * 8);
    if (r.won) { add(r.mode === 'team' ? 'Winning team' : 'Winner', 150); S.wins++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); } else S.streak = 0;
    if (r.place <= 3) { S.top3++; if (!r.won) add('Top 3', 50); }
    if (r.place <= 5) S.top5[r.arena] = 1;
    if (!S.bestPlace || r.place < S.bestPlace) S.bestPlace = r.place;
    if (r.ranked) {
      const before = rankOf(P.rating); let d = Math.round((n / 2 + 0.5 - r.place) * 5); if (d < 0) d = Math.round(d * (before.index === 0 ? 0.25 : before.index < 2 ? 0.6 : 1));
      P.rating = Math.max(0, P.rating + d); out.rating = d; const after = rankOf(P.rating); if (after.index > before.index) out.rankUp = after;
    }
  }
  const got = (id) => { if (P.ach[id]) return; const a = ACHIEVEMENTS.find((x) => x.id === id); P.ach[id] = dayKey(); out.ach.push(a); add(a.name, a.xp); };
  got('first');
  if (S.wins >= 1) got('win1'); if (S.wins >= 5) got('wins5'); if (S.wins >= 25) got('wins25'); if (S.top3 >= 10) got('top3x10');
  if (r.sudden) got('sudden'); if (r.mode !== 'speed' && r.place <= 3 && r.stats.hits === 0) got('untouched');
  if (Object.keys(S.top5).length >= 4) got('arenas'); if (Object.keys(S.modes).length >= 4) got('modes');
  if (r.mode === 'speed' && r.finished) { if (r.time < 60) got('speed60'); if (r.time < 40) got('speed40'); if (r.stats.falls === 0) got('clean'); }
  if (r.mode === 'team' && r.teamPlace === 1) got('teamwin'); if (r.mode === 'chaos' && r.place <= 3) got('chaos');
  if (S.jumps >= 1000) got('jumps1000'); if (S.mantles >= 100) got('climb100'); if (S.dist >= 10000) got('marathon');
  if (P.days.run >= 3) got('streak3'); if (P.days.run >= 7) got('streak7');
  refreshChallenges(P);
  for (const [list, weekly] of [[P.ch.daily, false], [P.ch.weekly, true]]) for (const c of list) {
    const def = challengeDef(c.id, weekly); if (!def || c.done) continue;
    const before = c.n; c.n = Math.min(def.goal, c.n + def.m(r, c));
    if (c.n !== before) { const done = c.n >= def.goal; if (done) { c.done = true; add((weekly ? 'Weekly: ' : 'Daily: ') + def.text, weekly ? WEEKLY_XP : DAILY_XP); } out.ch.push({ text: def.text, n: c.n, goal: def.goal, done, weekly }); }
  }
  // level up
  const lv0 = P.level; P.xp += out.total;
  while (P.level < MAX_LEVEL && P.xp >= xpFor(P.level)) { P.xp -= xpFor(P.level); P.level++; out.levels.push(P.level); }
  if (P.level >= 10) { if (!P.ach.level10) { const a = ACHIEVEMENTS.find((x) => x.id === 'level10'); P.ach.level10 = dayKey(); out.ach.push(a); P.xp += a.xp; out.xp.push([a.name, a.xp]); out.total += a.xp; } }
  for (let l = lv0 + 1; l <= P.level; l++) {
    for (const id of ABILITY_ORDER) if (ABILITIES[id].level === l) out.unlocks.push('Ability: ' + ABILITIES[id].name);
    for (const b of BODY_LIST) if (b.level === l) out.unlocks.push('Character: ' + b.name);
    for (const [, label, list] of SLOTS) { if (list === COLORS && label === 'Gloves') continue; for (const it of list) if (it.level === l) out.unlocks.push((list === COLORS ? 'Colour' : label) + ': ' + it.name); }
  }
  for (const a of out.ach) if (a.reward) out.unlocks.push(a.reward);
  P.history.unshift({ mode: r.mode, arena: r.arena, place: r.place, n, time: Math.round(r.time * 10) / 10, won: !!r.won, day: dayKey(), ranked: !!r.ranked });
  P.history.length = Math.min(P.history.length, 14);
  return out;
}
