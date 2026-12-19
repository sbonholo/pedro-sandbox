// ===================== SAVE / LOAD =====================
let saveTimer = 0;
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(() => saveGame(true), 4000); }
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
function unb64(s, n) { const out = new Uint8Array(n); try { const t = atob(s); for (let i = 0; i < Math.min(n, t.length); i++) out[i] = t.charCodeAt(i); } catch (e) { } return out; }
function serialize() {
  const w = G.world;
  return {
    v: 1, t: Date.now(),
    pl: { x: +PL.pos.x.toFixed(2), y: +PL.pos.y.toFixed(2), z: +PL.pos.z.toFixed(2), yaw: +PL.yaw.toFixed(3), st: PL.stats, maxStam: PL.maxStam, blessing: PL.blessing, spawn: PL.spawn, wet: PL.wet, cam: CAM.yaw },
    inv: { slots: INV.slots, sel: INV.sel, equip: INV.equip },
    w: { day: w.day, tod: w.tod, flags: w.flags, discovered: w.discovered, bestiary: w.bestiary, ach: w.ach, quest: w.quest, stats: w.stats, got: w.got, explored: b64(w.explored), weather: WX.cur, wh: WX.hours, snow: G.uniforms.uSnow.value },
    res: {
      t: RES.trees.filter(o => !o.alive).map(o => [o.rid, +(o.respawn || 0).toFixed(3)]),
      r: RES.rocks.filter(o => !o.alive || o.hp < o.maxHp).map(o => [o.rid, o.alive ? 1 : 0, o.hp, +(o.respawn || 0).toFixed(3)]),
      b: RES.bushes.filter(o => o.picked).map(o => [o.rid, +(o.respawn || 0).toFixed(3)]),
      p: RES.pickups.filter(o => !o.alive).map(o => [o.rid, +(o.respawn || 0).toFixed(3)]),
    },
    chests: PROPS.chests.filter(c => c.opened).map(c => c.id),
    logs: LOGS.filter(l => !l.carried).map(l => [+l.x.toFixed(2), +l.z.toFixed(2), +l.dx.toFixed(3), +l.dz.toFixed(3), +l.len.toFixed(2), +l.r.toFixed(2)]),
    st: STRUCTS.map(o => { const r = Object.assign({}, o.rec); if (o.type === 'campfire') { r.lit = o.lit; r.fuel = Math.round(o.fuel); } if (o.storage) r.inv = o.storage; if (o.type === 'planter') r.grow = o.grow; return r; }),
  };
}
function saveGame(silent) {
  if (G.mode !== 'play' && G.mode !== 'menu') return false; if (!G.started) return false;
  try {
    const data = JSON.stringify(serialize());
    const prev = localStorage.getItem(SAVE_KEY); if (prev) localStorage.setItem(SAVE_BAK, prev);
    localStorage.setItem(SAVE_KEY, data); if (!silent) feed('Game saved'); G.lastSave = G.realTime; return true;
  } catch (e) { console.warn(e); toast('Could not save — your browser storage may be full or disabled.'); return false; }
}
function readSave() {
  for (const key of [SAVE_KEY, SAVE_BAK]) {
    try { const raw = localStorage.getItem(key); if (!raw) continue; const d = JSON.parse(raw); if (d && d.v === 1 && d.pl && d.w && d.inv && Array.isArray(d.st)) return { d, backup: key === SAVE_BAK }; else toast('A save file was damaged and was skipped.'); }
    catch (e) { toast('A save file was damaged and was skipped.'); }
  }
  return null;
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY) || !!localStorage.getItem(SAVE_BAK); } catch (e) { return false; } }
function resetWorld() {
  for (const list of [RES.trees, RES.rocks, RES.pickups]) for (const it of list) { if (it.kind === 'tree') removeStump(it); if (!it.alive || it.k !== 1) { it.alive = true; it.k = 1; it.respawn = 0; if (it.maxHp) it.hp = it.maxHp; it.sc.refresh(it); } }
  for (const b of RES.bushes) if (b.picked) { setBerries(b, true); b.respawn = 0; }
  for (const c of PROPS.chests) { c.opened = false; c.open = 0; c.mesh.userData.lid.rotation.x = 0; }
  for (const l of [...LOGS]) removeLog(l); PL.carry = null;
  for (const f of FALLING) G.scene.remove(f.g); FALLING.length = 0;
  for (const o of [...STRUCTS]) removeStruct(o, false);
  placeStarterCamp();
  PL.dead = false; PL.action = null; PL.fishing = null; PL.swimming = PL.climbing = false; PL.ladder = null; PL.vel.set(0, 0, 0);
}
function applySave(d) {
  resetWorld();
  const w = G.world = Object.assign(newWorldState(), { day: d.w.day | 0 || 1, tod: +d.w.tod || 8, flags: d.w.flags || {}, discovered: d.w.discovered || {}, bestiary: d.w.bestiary || {}, ach: d.w.ach || {}, quest: d.w.quest | 0, stats: Object.assign(newWorldState().stats, d.w.stats || {}), got: d.w.got || {} });
  w.explored = unb64(d.w.explored || '', 64 * 64);
  setWeather(WEATHERS[d.w.weather] ? d.w.weather : 'clear', true); WX.hours = d.w.wh || 4; G.uniforms.uSnow.value = d.w.snow || 0;
  // inventory
  resetInventory(); (d.inv.slots || []).forEach((s, i) => { if (i < 24 && s && ITEMS[s.id]) INV.slots[i] = { id: s.id, n: Math.max(1, s.n | 0), dur: s.dur || ITEMS[s.id].dur || 0, ch: s.ch || 0 }; });
  INV.sel = clamp(d.inv.sel | 0, 0, 7); INV.equip = Object.assign({ backpack: false, coat: false }, d.inv.equip || {}); applyEquipVisuals();
  // player
  const p = d.pl; PL.pos.set(clamp(+p.x || SPAWN.x, -BOUND, BOUND), +p.y || 0, clamp(+p.z || SPAWN.z, -BOUND, BOUND)); PL.yaw = +p.yaw || 0; CAM.yaw = p.cam ?? PL.yaw;
  Object.assign(PL.stats, { hp: 100, food: 80, water: 80, stam: 100, warm: 70, oxy: 100 }, p.st || {}); for (const k in PL.stats) PL.stats[k] = clamp(+PL.stats[k] || 0, 0, 125);
  if (PL.stats.hp <= 0) PL.stats.hp = 40;
  PL.maxStam = p.maxStam || 100; PL.blessing = !!p.blessing; PL.spawn = p.spawn || { x: SPAWN.x, z: SPAWN.z }; PL.wet = p.wet || 0;
  const gq = groundAt(PL.pos.x, PL.pos.z, PL.pos.y + 1); if (PL.pos.y < gq.h - .5 || PL.pos.y > gq.h + 30) PL.pos.y = gq.h;
  // resources
  const R = d.res || {}; const now = worldTime();
  for (const [i, rs] of R.t || []) { const o = RES.trees[i]; if (o) { o.alive = false; o.respawn = rs || now + 2; o.sc.refresh(o); addStump(o); } }
  for (const [i, alive, hp, rs] of R.r || []) { const o = RES.rocks[i]; if (!o) continue; if (!alive) { o.alive = false; o.respawn = rs || now + 2; } else { o.hp = hp; o.k = Math.max(.25, hp / o.maxHp); } o.sc.refresh(o); }
  for (const [i, rs] of R.b || []) { const o = RES.bushes[i]; if (o) { setBerries(o, false); o.respawn = rs || now + 1; } }
  for (const [i, rs] of R.p || []) { const o = RES.pickups[i]; if (o) { o.alive = false; o.respawn = rs || now + 1; o.sc.refresh(o); } }
  for (const id of d.chests || []) { const c = PROPS.chests.find(x => x.id === id); if (c) { c.opened = true; c.open = 1; c.mesh.userData.lid.rotation.x = -1.9; } }
  for (const l of d.logs || []) if (l.length === 6) spawnLog(l[0], l[1], l[2], l[3], l[4], l[5]);
  // structures (skip the fixed starter campfire; restore its state instead)
  for (const r of d.st) { if (!BP[r.t]) continue; if (r.fixed) { const f = STRUCTS.find(o => o.rec.fixed); if (f) { f.lit = !!r.lit; f.fuel = r.fuel || 0; } continue; } const o = placeStruct(r, true); if (r.t === 'campfire') { o.lit = !!r.lit; o.fuel = r.fuel || 0; } }
  updateGrass(PL.pos.x, PL.pos.z, true); invDirty(); updateObjective();
}
function loadGame() {
  const s = readSave(); if (!s) { toast('No saved game found.'); return false; }
  try { applySave(s.d); if (s.backup) toast('Main save was damaged — restored the backup.'); feed('Game loaded'); return true; }
  catch (e) { console.error(e); toast('That save could not be loaded. Starting a fresh world.'); newGame(); return false; }
}
