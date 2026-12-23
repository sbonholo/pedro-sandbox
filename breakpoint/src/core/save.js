// The player's profile is kept on this device only (browser storage). The game works without it.
import { defaults } from '../meta/progress.js';
const KEY = 'pedro.breakpoint.v1';

function merge(d, s) { for (const k of Object.keys(d)) { if (s[k] == null) continue; if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) { if (typeof s[k] === 'object' && !Array.isArray(s[k])) { const keep = Object.keys(d[k]).length === 0; if (keep) d[k] = s[k]; else merge(d[k], s[k]); } } else if (typeof s[k] === typeof d[k] || d[k] === null) d[k] = s[k]; } }

export function load() {
  const d = defaults();
  try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw); if (s && typeof s === 'object') { merge(d, s); for (const k of ['ach']) if (s[k] && typeof s[k] === 'object') d[k] = s[k]; if (s.stats) for (const k of ['modes', 'arenas', 'top5', 'speedBest']) if (s.stats[k] && typeof s.stats[k] === 'object') d.stats[k] = s.stats[k]; if (Array.isArray(s.history)) d.history = s.history.slice(0, 14); if (s.ch && Array.isArray(s.ch.daily)) { d.ch.daily = s.ch.daily; d.ch.weekly = s.ch.weekly || []; } } } } catch (e) { /* private window or blocked storage: play without saving */ }
  d.name = String(d.name || 'Rookie').slice(0, 12);
  return d;
}
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
export function store(P) { try { localStorage.setItem(KEY, JSON.stringify(P)); return true; } catch (e) { return false; } }
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing to remove */ } }
