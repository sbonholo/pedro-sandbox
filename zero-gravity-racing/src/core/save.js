// Progress is kept on this device only (browser storage). Everything works without it.
const KEY = 'pedro.zero-gravity-racing.v1';

export function defaults() {
  return {
    settings: { quality: null, sound: true, music: true, autoGas: null, difficulty: 'normal' },
    look: { design: 0, paint: 0, engine: 0 },
    records: { bestLap: null, splits: null, race: { easy: null, normal: null, hard: null }, trial: null },
    stats: { races: 0, wins: 0, podiums: 0 },
  };
}

export function load() {
  const d = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    for (const k of Object.keys(d)) if (s[k] && typeof s[k] === 'object') Object.assign(d[k], s[k]);
    d.records.race = Object.assign({ easy: null, normal: null, hard: null }, d.records.race);
  } catch (e) { /* private window or blocked storage: play without saving */ }
  return d;
}

export function store(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
}
