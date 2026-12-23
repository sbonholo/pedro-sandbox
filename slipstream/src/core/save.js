// Settings, garage set-up and records, kept in this browser's storage. Every read and write is
// guarded: private windows and blocked storage just mean nothing is remembered.

const KEY = 'slipstream-apex-drift-v1';

export const DEFAULTS = {
  settings: { quality: 'auto', camera: 'standard', master: 0.8, engine: 0.8, fx: 0.8, music: 0.4, muted: false, units: 'kmh', assist: true, touch: 'auto' },
  car: { paint: 'red', rim: 'five', rimColor: 'silver', wheelSize: 18, hp: 380, grip: 0.5, steer: 0.5, susp: 0.5, gearing: 1, diff: 'lsd' },
  track: 'tokyo',
  mode: 'free',
  records: {}, // `${track}:${mode}` -> { best, bestChain, lap, stars, runs }
  stats: { totalScore: 0, longest: 0, runs: 0 },
  seenHelp: false,
};

/** True when this browser already holds a save. */
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }

export function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
  const s = structuredClone(DEFAULTS);
  if (raw && typeof raw === 'object') {
    Object.assign(s.settings, raw.settings || {});
    Object.assign(s.car, raw.car || {});
    if (raw.track) s.track = raw.track;
    if (raw.mode) s.mode = raw.mode;
    if (raw.records && typeof raw.records === 'object') s.records = raw.records;
    Object.assign(s.stats, raw.stats || {});
    s.seenHelp = !!raw.seenHelp;
  }
  return s;
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
}

export function record(s, track, mode) {
  const k = `${track}:${mode}`;
  if (!s.records[k]) s.records[k] = { best: 0, bestChain: 0, lap: 0, stars: 0, runs: 0 };
  return s.records[k];
}
