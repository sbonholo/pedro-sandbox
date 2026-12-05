// Saving and loading. Progress is kept in this browser only (localStorage).
// There is no account or cloud save in Phase 1.
import { SAVE_KEY } from './config.js';

let ok = true;
(function probe() {
  try { localStorage.setItem(SAVE_KEY + '.probe', '1'); localStorage.removeItem(SAVE_KEY + '.probe'); }
  catch { ok = false; }
})();

export const storageWorks = () => ok;

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d && d.v === 1 ? d : null;
  } catch { return null; }
}

export function writeSave(data) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); ok = true; return true; }
  catch { ok = false; return false; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing to clear */ }
}
