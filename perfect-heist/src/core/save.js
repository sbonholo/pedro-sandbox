// Saving and loading. Everything is kept in this browser only (localStorage), wrapped so the
// game still runs when storage is blocked.
const KEY = 'pedro.perfect-heist.v1';
let mem = null, ok = true;

function load() {
  if (mem) return mem;
  try { mem = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { ok = false; }
  if (!mem || typeof mem !== 'object') mem = {};
  mem.settings ??= {}; mem.profile ??= { collection: {}, achievements: {}, best: {}, completed: 0, room: { wall: 0, mood: 0, floor: 0 } }; mem.mission ??= null; mem.manual ??= null;
  return mem;
}
function flush() { try { localStorage.setItem(KEY, JSON.stringify(mem)); ok = true; } catch { ok = false; } return ok; }

export const save = {
  get data() { return load(); },
  get working() { return ok; },
  settings() { return load().settings; },
  setSettings(s) { load().settings = s; return flush(); },
  profile() { return load().profile; },
  saveProfile() { return flush(); },
  mission() { return load().mission; },
  manual() { return load().manual; },
  autosave(m) { load().mission = m; return flush(); },
  manualSave(m) { load().manual = m; load().mission = m; return flush(); },
  clearMission() { load().mission = null; load().manual = null; return flush(); },
};
