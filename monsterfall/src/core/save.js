// Progress and settings live in this browser's storage. Everything works without it (private windows, blocked storage).
const KEY = 'pedro.monsterfall.v1';

export function defaults() {
  return {
    v: 1,
    settings: { gfx: { preset: null, auto: true, over: {} }, master: 0.8, music: 0.6, sfx: 0.9, sens: 1, invertY: false, shake: true, fps: false, assist: false, diff: 'normal' },
    prog: { level: 1, xp: 0, shards: 0, up: {}, guns: ['rifle'], skins: ['vanguard'], skin: 'vanguard', ach: {}, counts: {} },
    mission: { cp: -1, done: false, runs: 0, best: null, seenIntro: false },
  };
}
function merge(d, s) { for (const k in d) { if (s[k] === undefined || s[k] === null) continue; if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && typeof s[k] === 'object' && !Array.isArray(s[k])) merge(d[k], s[k]); else d[k] = s[k]; } for (const k in s) if (!(k in d)) d[k] = s[k]; return d; }
export function load() {
  const d = defaults();
  try { const raw = localStorage.getItem(KEY); if (raw) merge(d, JSON.parse(raw)); } catch (e) { /* play without saving */ }
  if (!Array.isArray(d.prog.guns) || !d.prog.guns.includes('rifle')) d.prog.guns = ['rifle'];
  if (!Array.isArray(d.prog.skins) || !d.prog.skins.includes('vanguard')) d.prog.skins = ['vanguard'];
  return d;
}
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
export function store(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; } }
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing to clear */ } }
