// Progress is kept on this device only (browser storage). Everything works without it.
const KEY = 'pedro.zero-gravity-racing.v1';

export function defaults() {
  return {
    settings: { quality: null, sound: true, music: true, autoGas: null, difficulty: 'normal', track: 'highway', laps: 3, scale: 1, rev: 2 },
    look: { design: 0, paint: 0, engine: 0 },
    // boards: this device's 5 best times per board (keys from boardKey() in board.js).
    // lap: best lap per track. splits: checkpoint times of that best lap, per track.
    records: { boards: {}, lap: {}, splits: {} },
    // coins: 100 for every win. parts: upgrade levels, in the order of PARTS in sim.js.
    garage: { coins: 0, parts: [0, 0, 0, 0, 0] },
    stats: { races: 0, wins: 0, podiums: 0 },
    // The Levels game was taken out in version 0.12.0. Its progress is kept here in case it comes back.
    // open = the level to beat now, tries = losses in a row on it, best = best time per level won.
    levels: { open: 1, tries: 0, best: {}, rev: 3 },
    // Tracks this player built: [{ id, name, loop, opts }] (see track/builder.js). At most 12.
    custom: [],
  };
}

export function load() {
  const d = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    for (const k of Object.keys(d)) if (s[k] && typeof s[k] === 'object') Object.assign(d[k], s[k]);
    // Version 0.1 kept one track's records in another shape: move them over.
    const r = d.records;
    if (!r.boards || typeof r.boards !== 'object') r.boards = {};
    if (!r.lap || typeof r.lap !== 'object') r.lap = {};
    if (!r.splits || Array.isArray(r.splits) || typeof r.splits !== 'object') r.splits = Array.isArray(s.records && s.records.splits) ? { highway: s.records.splits } : {};
    if (typeof r.bestLap === 'number') { r.lap.highway = r.lap.highway || r.bestLap; delete r.bestLap; }
    if (r.race && typeof r.race === 'object') {
      for (const lv in r.race) if (typeof r.race[lv] === 'number') r.boards[`highway_race_${lv}_3`] = [{ t: r.race[lv], at: '' }];
      delete r.race;
    }
    const lv = d.levels;
    lv.open = Number.isInteger(lv.open) && lv.open > 0 && lv.open < 10000 ? lv.open : 1; lv.tries = lv.tries > 0 ? lv.tries | 0 : 0;
    if (!lv.best || typeof lv.best !== 'object') lv.best = {};
    // The level tracks changed in versions 0.10.0 and 0.11.0: keep the levels won, start their times fresh.
    if (!s.levels || s.levels.rev !== 3) { lv.best = {}; lv.rev = 3; }
    const ga = d.garage;
    ga.coins = ga.coins > 0 ? Math.floor(ga.coins) || 0 : 0;
    const five = (u) => [0, 1, 2, 3, 4].map((k) => (Array.isArray(u) && u[k] > 0 ? Math.min(3, u[k] | 0) : 0));
    if (Array.isArray(ga.up)) { // version 0.16.0 had upgrades for four kinds of ship: keep the first one's, give the coins of the others back
      ga.parts = five(ga.up[0]);
      for (const u of ga.up.slice(1, 4)) for (const n of five(u)) ga.coins += 50 * n * (n + 1);
    }
    delete ga.up; d.look.design = d.look.design > 0 && d.look.design < 5 ? d.look.design | 0 : 0; ga.parts = five(ga.parts);
    // Version 0.16.0: everyone starts again on Balanced graphics, because Best was too heavy for many devices.
    if (!(s.settings && s.settings.rev)) { if (d.settings.quality === 'high') d.settings.quality = 'medium'; }
    // Version 0.23.0: the game itself had turned many devices down to a blocky picture and kept it. Start again on Balanced.
    if (!(s.settings && s.settings.rev >= 2)) { if (d.settings.quality === 'low') d.settings.quality = 'medium'; d.settings.scale = 1; d.settings.rev = 2; }
    if (!Array.isArray(d.custom)) d.custom = [];
    d.custom = d.custom.filter((c) => c && Array.isArray(c.loop) && c.opts && typeof c.opts === 'object').slice(0, 12);
    if (typeof r.trial === 'number') { r.boards.highway_trial_3 = [{ t: r.trial, at: '' }]; delete r.trial; }
  } catch (e) { /* private window or blocked storage: play without saving */ }
  return d;
}

export function store(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
}

// Adds a time to this device's list for a board. Returns true when it is the best on that list.
export function addTime(data, key, t) {
  const list = (data.records.boards[key] = data.records.boards[key] || []);
  const best = !list.length || t < list[0].t;
  list.push({ t, at: new Date().toISOString().slice(0, 10) });
  list.sort((a, b) => a.t - b.t);
  list.length = Math.min(list.length, 5);
  return best;
}
