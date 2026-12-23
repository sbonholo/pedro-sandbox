// THE PERFECT HEIST: game controller. Owns the loop, the mission state, saving, menus and scoring.
import * as THREE from './three.js';
import { Renderer, PRESETS, TEX_SIZES } from './core/render.js';
import { audio } from './core/audio.js';
import { save } from './core/save.js';
import { setAnisotropy } from './core/textures.js';
import { buildMaterials } from './world/materials.js';
import { buildMuseum } from './world/museum.js';
import { buildCollection } from './world/collection.js';
import { makeArtifact } from './world/artifacts.js';
import { Player, Input, DEFAULT_KEYS, KEY_LABELS, keyName } from './player/player.js';
import { GuardSystem } from './systems/guards.js';
import { UI, el } from './ui/ui.js';
import { Tutorial } from './ui/tutorial.js';
import { DIFFS, ITEMS, DOCS, ACHIEVEMENTS, SIGILS, ROOM_THEMES } from './core/data.js';

const isTouch = matchMedia('(pointer: coarse)').matches;
const DEFAULTS = { preset: isTouch ? 'medium' : 'high', ...(isTouch ? PRESETS.medium : PRESETS.high), display: 'window', fov: 72, master: 0.8, music: 0.6, dialogue: 0.9, effects: 0.9, sens: 1, keys: { ...DEFAULT_KEYS }, tuned: false };
const fmtTime = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const HINTS = {
  medals: 'Stuck? The muses in the west hall should point their lamps at the lion. In the east gallery, read each queen\'s plaque for her year, then set her painted sign on the coffer.',
  place: 'The two posts beside the gate at the north end of the hall take the medallions.', crank: 'Read the letter on the Archivist\'s desk, then look closely at the big map on the west wall.',
  winch: 'The winch is on the wall just left of the heavy stone door, west side of the History Wing.', mirrors: 'Follow the beam from the lantern. Each mirror only has two positions, so work forward one mirror at a time.',
  chimes: 'Wind the gold songbird, watch which bells glow, then strike them in that order.', key: 'The Star Key is on the plinth in the middle of the Chamber of Chimes.', lux: 'The Star Key opens the double doors on the east side of the History Wing.',
  plate: 'The plate sits under glass in the far corner of the Luxury Collection. Lift the glass first.', seal: 'Put the Star Key in the right post and the plate in the left post, beside the vault door at the north end.',
  rings: 'Open your inventory and read the Constellation Plate clue. Turn each ring until that sign is under the arrow.', astro: 'It is under the dome, straight ahead.', escape: 'South, all the way. Through the History Wing gate and down the Grand Hall to the front doors.',
};

class Game {
  constructor() {
    this.canvas = document.getElementById('view'); this.settings = { ...DEFAULTS, ...save.settings(), keys: { ...DEFAULT_KEYS, ...(save.settings().keys || {}) } };
    this.ui = new UI((n) => audio.play(n)); this.R = new Renderer(this.canvas); this.input = new Input(this.canvas, this.settings.keys); this.input.onPause = () => { if (this.mode === 'play' && !this.ui.sheetOpen) this.pause(); };
    const old = save.profile(); this.tutorial = new Tutorial(this, !!(save.mission() || save.manual() || old.completed || Object.keys(old.achievements).length));
    this.mode = 'boot'; this.time = 0; this.world = null; this.guards = null; this.s = null; this.kind = null; this.hintT = 0; this.objKey = ''; this.frames = []; this.roomId = null;
    addEventListener('resize', () => this.R.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { audio.suspend(); if (this.mode === 'play' && !this.ui.sheetOpen) this.pause(); } else { audio.resume(); this.last = performance.now(); } });
    addEventListener('keydown', (e) => { if (!this.ui.sheetOpen || this.justOpened) return; if (this.input.rebind) return; if (e.code === 'Escape' || (this.sheetKind === 'doc' && (e.code === this.settings.keys.interact || e.code === 'Enter')) || (this.sheetKind === 'map' && e.code === this.settings.keys.map) || (this.sheetKind === 'inv' && e.code === this.settings.keys.inventory)) { if (this.ui.dismissable) { e.preventDefault(); this.ui.closeSheet(true); } } });
    for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { audio.init(); this.applyAudio(); }, { once: false, passive: true });
    const tb = (id, fn) => { const b = document.getElementById(id); b.addEventListener('touchstart', (e) => { e.preventDefault(); fn(b); }, { passive: false }); b.addEventListener('click', () => fn(b)); };
    tb('tUse', () => this.input.press('interact')); tb('tJump', () => this.input.press('jump')); tb('tCrouch', () => this.input.press('crouch')); tb('tCoin', () => this.input.press('coin')); tb('tRun', (b) => { this.input.touch.run = !this.input.touch.run; b.classList.toggle('on', this.input.touch.run); }); tb('tMenu', () => this.input.onPause());
  }
  applyAudio() { for (const k of ['master', 'music', 'dialogue', 'effects']) audio.setVolume(k, this.settings[k]); }
  saveSettings() { save.setSettings(this.settings); }

  async boot() {
    setAnisotropy(Math.min(8, this.R.maxAniso)); this.R.apply(this.settings);
    await this.loadWorld('museum', this.newState(1), true); this.toMenu(); this.last = performance.now(); requestAnimationFrame((t) => this.frame(t));
  }
  newState(diff) { return { seed: (Math.random() * 1e9) | 0, diff, flags: {}, pz: {}, inv: [], clues: [], sigils: [], treasures: [], coins: 6, stats: { spotted: 0, caught: 0, coins: 0, lightTrips: 0 }, time: 0, visited: ['hall'], mapAll: false, reachedHistory: false, escapeT: null, pos: null, checkpoint: null }; }

  // ---------- world loading ----------
  async loadWorld(kind, s, backdrop = false) {
    this.mode = 'loading'; this.ui.hud(false); this.ui.loading(0.02, 'Painting marble, wood and canvas…'); await new Promise((r) => setTimeout(r, 30));
    this.guards?.dispose(); this.guards = null; if (this.world) { this.world.kit.dispose(); }
    const mats = this.mats = await buildMaterials(TEX_SIZES[this.settings.texture], (p) => this.ui.loading(0.02 + p * 0.6, 'Painting marble, wood and canvas…'));
    if (!this.player) this.player = new Player(this.R.camera, this.input, mats);
    this.s = s; this.kind = kind; this.backdrop = backdrop; const G = this.G = this.makeG(s, backdrop);
    this.ui.loading(0.66, 'Building the galleries…'); await new Promise((r) => setTimeout(r, 0));
    const w = this.world = kind === 'museum' ? buildMuseum(mats, G) : buildCollection(mats, G); w.dynLights = []; const rooms = Object.values(w.rooms); let lastRoom = rooms[0];
    w.roomAt = (x, z) => { if (x >= lastRoom.x0 && x <= lastRoom.x1 && z >= lastRoom.z0 && z <= lastRoom.z1) return lastRoom; for (const r of rooms) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return (lastRoom = r); return lastRoom; };
    this.R.scene.add(w.kit.root); this.player.attach(w, G);
    const p = s.pos || w.start; this.player.place(p.x, p.z, p.yaw); this.player.hand.visible = false;
    await this.R.bakeProbes(w, (pr) => this.ui.loading(0.7 + pr * 0.25, 'Lighting the galleries…'));
    if (kind === 'museum' && !backdrop) { this.guards = new GuardSystem(w, mats, G, DIFFS[s.diff], this.player); if (s.escapeT !== null) this.guards.alarm = true, this.guards.reset(); }
    this.roomId = null; this.enterRoom(w.roomAt(p.x, p.z), true); this.R.updateLights(1, w, w.rooms[this.roomId], true);
    try { this.R.r.compile(this.R.scene, this.R.camera); } catch { /* optional warm-up */ }
    this.ui.loading(1, 'Ready'); await new Promise((r) => setTimeout(r, 60)); this.ui.hideLoading();
  }
  enterRoom(room, silent) {
    if (!room || room.id === this.roomId) return; this.roomId = room.id; this.R.setRoom(this.world, room); audio.setRoom(room.reverb, room.tone);
    if (this.backdrop) return; const s = this.s; if (this.kind === 'museum') { if (!s.visited.includes(room.id)) s.visited.push(room.id); if (room.id === 'history' && !s.reachedHistory) { s.reachedHistory = true; this.refreshObjective(); } }
    if (!silent) this.ui.roomName(room.name);
  }

  // ---------- the interface the world talks to ----------
  makeG(s, backdrop) {
    const g = this, ui = this.ui, quiet = backdrop;
    return {
      s, has: (id) => s.inv.includes(id), owned: (id) => s.treasures.includes(id), eye: () => g.R.camera.position, profile: () => save.profile(),
      give(id) { s.inv.push(id); if (quiet) return; ui.toast(`Taken: ${ITEMS[id].name}`); audio.play('pickup'); g.refreshObjective(); },
      use(id) { const i = s.inv.indexOf(id); if (i >= 0) s.inv.splice(i, 1); },
      treasure(id) { s.treasures.push(id); ui.toast(`Treasure: ${ITEMS[id].name}`, 'secret'); audio.play('discover'); g.autosave(); },
      secret(id) { if (!s.sigils.includes(id)) s.sigils.push(id); ui.toast(`Cartographer's Sigil ${s.sigils.length} of ${SIGILS.length}`, 'secret'); audio.play('discover'); g.autosave(); },
      done(flag, msg, secret) { if (flag) s.flags[flag] = true; if (msg) ui.toast(msg, secret ? 'secret' : ''); g.refreshObjective(); g.autosave(true); },
      notify: (t) => ui.toast(t), stat: (n) => { s.stats[n] = (s.stats[n] || 0) + 1; },
      say(who, text) { ui.subtitle(who, text, 5200); audio.play('voiceRadio', null, { n: Math.min(9, 3 + (text.length / 14) | 0) }); },
      subtitle(who, text, pos) { if (pos && Math.hypot(pos.x - g.player.pos.x, pos.z - g.player.pos.z) > 20) return; ui.subtitle(who, text); audio.play('voice', pos, { n: Math.min(8, 2 + (text.length / 12) | 0), pitch: 95 + (who.length * 7) % 40 }); },
      doc: (id) => g.openDoc(id), clue(text, title) { this.clueAdd(text, title); g.openText(title, text); }, clueAdd(text, title) { if (!s.clues.some((c) => c.title === title)) { s.clues.push({ title, text }); ui.toast(`Clue noted: ${title}`); } },
      sfx: (n, pos, arg) => audio.play(n, pos, arg), noise: (x, z, r, q) => { if (!g.tutorial.active()) g.guards?.noise(x, z, r, q); }, hand: () => g.player.doReach(),
      achieve: (id) => g.achieve(id), alarm: () => g.startEscape(), complete: () => g.complete(), caught: (gd) => g.caught(gd), spotted: () => { if (!g.guards.guards.some((o) => o.state === 'alert' && o.timer > 0.1)) s.stats.spotted++; },
      coinMesh: () => makeArtifact('coin', g.mats), hud: () => ui.coins(s.coins), inspect: (kind, opt, name, desc) => g.openInspect(kind, opt, name, desc), customise: () => g.openCustomise(),
    };
  }
  achieve(id) { const p = save.profile(); if (p.achievements[id]) return; p.achievements[id] = Date.now(); save.saveProfile(); this.ui.toast(`Achievement: ${ACHIEVEMENTS[id].name}`, 'secret'); }
  autosave(checkpoint) { if (this.kind !== 'museum' || this.backdrop || this.mode === 'over') return; const s = this.s, p = this.player; s.pos = { x: p.pos.x, z: p.pos.z, yaw: p.yaw }; if (checkpoint && this.guards?.status.state !== 'alert') s.checkpoint = { ...s.pos }; if (!save.autosave(JSON.parse(JSON.stringify(s)))) this.ui.error('Could not save. Your browser is blocking storage, so progress will be lost when you close this page.'); }

  // ---------- objectives ----------
  objective() {
    const s = this.s, F = s.flags, has = (i) => s.inv.includes(i);
    if (F.astrolabe) return { key: 'escape', text: 'Get out. Reach the front doors of the Grand Entrance Hall.' };
    if (!F.gate && !s.reachedHistory) { const sun = F.sunPlaced || has('sun'), moon = F.moonPlaced || has('moon'); if (sun && moon) return { key: 'place', text: 'Set both medallions in the posts beside the gate at the north end of the hall.' }; return { key: 'medals', text: 'Open the History Wing gate. It needs two medallions.', list: [{ text: 'Sun Medallion: Hall of Ancient Sculpture (west)', done: sun }, { text: 'Moon Medallion: Royal Art Gallery (east)', done: moon }] }; }
    if (!F.winch) return F.crankTaken ? { key: 'winch', text: 'Fit the crank to the winch by the west door of the History Wing.' } : { key: 'crank', text: 'History Wing: find the Archivist\'s crank. His letter is on the desk.' };
    if (!F.mirrors) return { key: 'mirrors', text: 'Chamber of Light: guide the beam into the crystal eye.' };
    if (!F.chimes) return { key: 'chimes', text: 'Chamber of Chimes: play back the songbird\'s three songs.' };
    if (!F.starKeyTaken) return { key: 'key', text: 'Take the Star Key.' };
    if (!F.plateTaken) return F.luxDoor || F.passageLux ? { key: 'plate', text: 'Luxury Collection: take the Constellation Plate.' } : { key: 'lux', text: 'Use the Star Key on the east door of the History Wing.' };
    if (!F.vault) return F.vaultKey && F.vaultPlate ? { key: 'rings', text: 'Turn the three rings of the seal to match the Constellation Plate.' } : { key: 'seal', text: 'Wake the vault seal: set the Star Key and the Constellation Plate in the posts beside it.' };
    return { key: 'astro', text: 'Take the Meridian Astrolabe.' };
  }
  refreshObjective() { if (this.kind !== 'museum' || this.backdrop) return; const o = this.objective(); if (o.key !== this.objKey) { this.objKey = o.key; this.hintT = 0; this.hinted = false; } this.ui.objective(o.text, o.list); this.ui.coins(this.s.coins); }

  // ---------- flow ----------
  toMenu() {
    this.mode = 'menu'; this.input.enabled = false; this.input.unlock(); this.ui.hud(false); this.ui.closeSheet(); const has = !!save.mission(); const p = save.profile();
    this.ui.showMenu([{ label: 'New Game', fn: () => this.openNewGame() }, { label: 'Continue', disabled: !has, fn: () => this.continueGame() }, { label: 'Mission Selection', fn: () => this.openMissions() }, { label: 'Collection Room', fn: () => this.startCollection() }, { label: 'Settings', fn: () => this.openSettings() }, { label: 'Credits', fn: () => this.openCredits() }, { label: 'Exit', fn: () => this.exit() }],
      `${Object.keys(p.achievements).length} of ${Object.keys(ACHIEVEMENTS).length} achievements · ${Object.keys(p.collection).length} of 9 artifacts${save.working ? '' : ' · saving is blocked in this browser'}`);
  }
  async backToMenu() { this.ui.closeSheet(); await this.ui.fade(true); if (!this.backdrop) await this.loadWorld('museum', this.newState(1), true); this.toMenu(); this.ui.fade(false); }
  async startMission(diff, saved) {
    this.ui.closeSheet(); this.ui.hideMenu(); await this.ui.fade(true); const s = saved ? JSON.parse(JSON.stringify(saved)) : this.newState(diff); if (!saved) save.clearMission();
    await this.loadWorld('museum', s); this.beginPlay(); this.ui.fade(false);
    if (!saved) { this.autosave(true); if (this.tutorial.start(false, () => this.brief())) this.ui.hint(null); else this.brief(); if (!s.clues.length) { s.clues.push({ title: 'Juno\'s briefing', text: DOCS.brief.body }); } }
    else this.G.say('Juno', 'Back with me? Good. Pick up where you left off.');
  }
  // Juno's opening words. After the tutorial for a new player, straight away for everyone else.
  brief() {
    const G = this.G, say = (ms, text) => setTimeout(() => { if (this.G === G) G.say('Juno', text); }, ms);
    say(900, 'Wren, you\'re in. The museum closed three hours ago.'); say(6200, 'Two medallions open the gate ahead. Sun is in the west hall, Moon in the east gallery.'); say(12000, 'Guards carry torches. Stay out of the cones on the floor, and crouch behind the cases.');
  }
  beginPlay() {
    if (isTouch) { this.input.isTouch = true; document.body.classList.add('touch'); } // phones: show the buttons from the first moment
    this.mode = 'play'; this.input.enabled = true; this.ui.hud(true); this.player.hand.visible = true; this.objKey = ''; const museum = this.kind === 'museum'; document.getElementById('objective').hidden = !museum; document.getElementById('stealth').hidden = !museum; document.getElementById('marks').hidden = !museum; document.getElementById('marks').replaceChildren(); this.R.danger = 0; this.ui.coins(this.s.coins, museum); this.ui.timer(this.s.escapeT);
    if (museum) this.refreshObjective(); const k = this.settings.keys; this.hintShown = 0;
    this.ui.hint(museum ? [[`${keyName(k.forward)}${keyName(k.left)}${keyName(k.back)}${keyName(k.right)}`, 'Move'], [keyName(k.run), 'Run (loud)'], [keyName(k.crouch), 'Crouch (quiet, hides behind cases)'], [keyName(k.interact), 'Interact'], [keyName(k.coin), 'Throw a coin'], [keyName(k.map) + ' / ' + keyName(k.inventory), 'Map / Inventory'], ['Esc', 'Pause']] : [[`${keyName(k.forward)}${keyName(k.left)}${keyName(k.back)}${keyName(k.right)}`, 'Walk'], [keyName(k.interact), 'Inspect'], ['Esc', 'Menu']]);
    if (!this.input.isTouch) this.input.lock();
  }
  continueGame() { const m = save.mission(); if (m) this.startMission(m.diff, m); }
  async startCollection() { this.ui.closeSheet(); this.ui.hideMenu(); await this.ui.fade(true); await this.loadWorld('collection', this.newState(0)); this.beginPlay(); this.ui.fade(false); this.ui.roomName('Your Collection Room'); }
  pause() { if (this.kind === 'museum') this.autosave(); this.openPause(); }
  resume() { this.ui.closeSheet(); }
  onSheetClosed() { this.sheetKind = null; if (this.mode === 'play') { this.input.enabled = true; this.input.down.clear(); if (!this.input.isTouch) this.input.lock(); this.last = performance.now(); } }
  show(kind, opts) { this.sheetKind = kind; this.justOpened = true; setTimeout(() => { this.justOpened = false; }, 0); this.input.enabled = false; this.input.unlock(); const user = opts.onClose; this.ui.sheet({ ...opts, onClose: (u) => { const next = user?.(u); if (next !== 'keep') this.onSheetClosed(); } }); }

  startEscape() {
    const s = this.s, d = DIFFS[s.diff]; s.escapeT = d.timer || null; this.guards.startAlarm(); audio.play('alarm'); this.refreshObjective(); this.ui.toast('The vault alarm is ringing.', 'bad'); this.G.say('Juno', d.timer ? 'You have it! The next shift is at the door. Get to the front entrance, now!' : 'You have it! Take your time, but mind the guards on the way out.'); if (!s.flags.gate) this.G.say('Juno', 'The gate is still shut. There\'s a lever on the History side, right of the bars.'); this.autosave(true); if (d.timer) this.ui.timer(s.escapeT);
  }
  async caught(guard) {
    if (this.mode !== 'play') return; const s = this.s, d = DIFFS[s.diff]; this.mode = 'cut'; this.input.enabled = false; this.guards.frozen = true; s.stats.caught++; audio.play('caught'); this.ui.closeSheet();
    if (d.failOnCaught) { await this.ui.fade(true, 'Caught.'); save.clearMission(); this.mode = 'over'; this.show('over', { title: 'Mission Failed', narrow: true, dismissable: false, body: el('p', { class: 'note', text: `${guard.def.name} caught you. On Mastermind, one mistake ends the night.` }), buttons: [{ label: 'Main Menu', fn: () => this.backToMenu() }, { label: 'Try Again', primary: true, fn: () => this.startMission(s.diff) }] }); this.ui.fade(false); return; }
    await this.ui.fade(true, 'Caught. You slip the guard\'s grip and vanish back into the shadows.'); await new Promise((r) => setTimeout(r, 1500));
    const c = s.checkpoint || this.world.start; this.player.place(c.x, c.z, c.yaw); this.guards.reset(); this.guards.frozen = false; this.enterRoom(this.world.roomAt(c.x, c.z)); this.mode = 'play'; this.input.enabled = true; this.ui.fade(false); this.ui.toast('Caught once more. It costs you points.', 'bad'); this.autosave();
  }
  score() {
    const s = this.s, d = DIFFS[s.diff], st = s.stats; const secrets = (s.flags.cabinet ? 1 : 0) + (s.flags.passageRoyal ? 1 : 0); const timePen = Math.min(3000, Math.max(0, s.time - 600) * 4);
    const norm = Math.max(0, Math.round(10000 - timePen - st.spotted * 600 - st.caught * 1500 - (st.lightTrips || 0) * 400 + s.sigils.length * 300 + secrets * 500 + (s.treasures.includes('emerald') ? 800 : 0) + (s.treasures.includes('ring') ? 600 : 0)));
    const rank = norm >= 12000 && st.caught === 0 ? 'S' : norm >= 10000 ? 'A' : norm >= 8000 ? 'B' : 'C'; return { norm, total: Math.round(norm * d.mult), rank, secrets };
  }
  async complete() {
    if (this.mode !== 'play') return; this.mode = 'over'; this.input.enabled = false; this.input.unlock(); if (this.guards) this.guards.frozen = true; const s = this.s, sc = this.score(), p = save.profile(), d = DIFFS[s.diff]; audio.play('door'); audio.play('finale');
    await this.ui.fade(true, 'The doors close behind you. The night air is cold.');
    const got = ['astrolabe', 'sun', 'moon', 'plate']; if (s.treasures.includes('emerald')) got.push('emerald'); if (s.treasures.includes('ring')) got.push('ring'); if (s.sigils.length >= SIGILS.length) got.push('sigils'); if (sc.rank === 'S') got.push('painting'); if (s.stats.spotted === 0) got.push('bust');
    const fresh = got.filter((id) => !p.collection[id]); for (const id of got) p.collection[id] = true; p.completed++;
    const ach = ['first']; if (s.stats.spotted === 0) ach.push('ghost'); if (s.time < 900) ach.push('swift'); if (s.sigils.length >= SIGILS.length) ach.push('collector'); if (!s.stats.coins) ach.push('nocoin'); if (s.diff === 2) ach.push('mastermind'); if (sc.rank === 'S') ach.push('srank');
    const newAch = ach.filter((a) => !p.achievements[a]); for (const a of ach) p.achievements[a] ??= Date.now();
    const best = p.best[d.id]; if (!best || sc.total > best.score) p.best[d.id] = { score: sc.total, rank: sc.rank, time: Math.round(s.time) }; save.saveProfile(); save.clearMission();
    await new Promise((r) => setTimeout(r, 1400));
    const results = () => this.show('over', { title: 'Mission Complete', dismissable: false, body: [
      el('div', { class: 'rank' }, el('div', { class: 'big', text: sc.rank }), el('div', {}, el('h3', { text: 'The Meridian Museum' }), el('p', { class: 'note', text: `${d.name} · score ${sc.total.toLocaleString()}${best && sc.total > best.score ? ' · new best' : ''}` }))),
      el('div', { class: 'stats' }, ...[['Time', fmtTime(s.time)], ['Spotted', s.stats.spotted], ['Caught', s.stats.caught], ['Sigils', `${s.sigils.length}/${SIGILS.length}`], ['Secrets', `${sc.secrets}/2`], ['Coins thrown', s.stats.coins]].map(([a, b]) => el('div', { class: 'stat' }, el('span', { text: a }), el('b', { text: String(b) })))),
      el('h3', { class: 'sec', text: 'Challenges' }), el('ul', { class: 'list' }, ...['ghost', 'swift', 'collector', 'nocoin', 'srank'].map((a) => el('li', {}, el('i', { class: 'dot' + (ach.includes(a) ? ' on' : '') }), el('div', {}, el('b', { text: ACHIEVEMENTS[a].name + (newAch.includes(a) ? ' (new)' : '') }), el('p', { text: ACHIEVEMENTS[a].desc }))))),
      fresh.length ? el('p', { class: 'note', text: `New in your Collection Room: ${fresh.length} ${fresh.length === 1 ? 'piece' : 'pieces'}. ${sc.rank !== 'S' ? 'An S rank and a Ghost run each unlock one more.' : ''}` }) : el('p', { class: 'note', text: 'Puzzles are shuffled every run. Try a harder difficulty, a cleaner route, or the secrets you missed.' }),
    ], buttons: [{ label: 'Main Menu', fn: () => this.backToMenu() }, { label: 'Play Again', fn: () => this.openNewGame(true) }, { label: 'Collection Room', primary: true, fn: () => this.startCollection() }] });
    this.show('doc', { title: DOCS.ending.title, narrow: false, dismissable: false, body: el('div', { class: 'doc', text: DOCS.ending.body }), buttons: [{ label: 'Continue', primary: true, fn: () => results() }] }); this.ui.fade(false);
  }
  exit() { this.ui.hideMenu(); this.show('exit', { title: 'Good night, Wren', narrow: true, dismissable: false, body: el('p', { class: 'note', text: 'Your progress is saved in this browser. You can close this tab now, or go back to the title screen.' }), buttons: [{ label: 'Back to Title', primary: true, fn: () => { this.ui.closeSheet(); this.toMenu(); } }], onClose: () => 'keep' }); try { window.close(); } catch { /* tabs opened by the user cannot be closed by script */ } }

  // ---------- sheets ----------
  openNewGame(direct) {
    const has = !!save.mission(); this.show('new', { title: 'New Game', body: [el('p', { class: 'note', text: has ? 'Starting a new game replaces your saved mission. Choose a difficulty.' : 'Choose a difficulty. You can replay on any of them.' }), el('div', { class: 'cards' }, ...DIFFS.map((d, i) => { const b = save.profile().best[d.id]; return el('button', { type: 'button', class: 'card', onclick: () => this.startMission(i) }, el('h3', { text: d.name }), el('p', { text: d.blurb }), el('p', { text: b ? `Best: ${b.rank} · ${b.score.toLocaleString()} · ${fmtTime(b.time)}` : 'Not yet completed' })); }))], onClose: () => (this.mode === 'menu' || this.mode === 'over' ? (this.mode === 'over' ? (this.backToMenu(), 'keep') : 'keep') : undefined) });
  }
  openMissions() {
    const p = save.profile(), b = Object.values(p.best).sort((x, y) => y.score - x.score)[0];
    this.show('missions', { title: 'Mission Selection', onClose: () => 'keep', body: el('div', { class: 'cards' },
      el('button', { type: 'button', class: 'card', onclick: () => this.openNewGame() }, el('h3', { text: '1 · The Meridian Museum' }), el('p', { text: 'Recover the Meridian Astrolabe from a sleeping museum. Eight rooms, six puzzles, two secret areas.' }), el('p', { text: b ? `Best rank ${b.rank} · ${b.score.toLocaleString()} points · completed ${p.completed}×` : 'Not yet completed' })),
      el('button', { type: 'button', class: 'card locked', onclick: () => this.ui.toast(p.completed ? 'The Glass Observatory is not built yet. It is the next mission to make.' : 'Finish The Meridian Museum to learn where the trail leads.') }, el('h3', { text: '2 · The Glass Observatory' }), el('p', { text: p.completed ? 'The Astrolabe points north. This mission has not been built yet.' : 'Locked.' }))) });
  }
  openCredits() { this.show('credits', { title: 'Credits', narrow: true, onClose: () => 'keep', body: [el('p', { class: 'doc', text: 'THE PERFECT HEIST\nUltimate Edition\n\nGame idea and direction\nPedro\n\nBuilt with Claude\n\nEngine: Three.js r170 (MIT)\nFonts: Marcellus and Figtree (SIL Open Font License)\n\nEvery texture, model, animation and sound in this game is generated by code when it loads. The museum, its artifacts, its queens and its staff are all fictional.' })] }); }
  openPause() {
    const museum = this.kind === 'museum'; const btn = (label, fn, cls = '') => el('button', { type: 'button', class: 'btn ' + cls, onclick: fn, text: label });
    this.show('pause', { title: museum ? 'Paused' : 'Collection Room', narrow: true, body: el('div', { class: 'rows' }, btn('Resume', () => this.resume(), 'primary'), museum && btn('Save Game', () => { if (this.guards.status.state === 'alert') { this.ui.toast('You cannot save while a guard is chasing you.', 'bad'); return; } this.autosave(true); save.manualSave(JSON.parse(JSON.stringify(this.s))); this.ui.toast(save.working ? 'Game saved.' : 'Saving is blocked in this browser.'); }), museum && btn('Inventory and Clues', () => this.openInventory()), museum && btn('Map', () => this.openMap()), museum && btn('Tutorial', () => { this.resume(); this.tutorial.start(true); }), btn('Settings', () => this.openSettings(true)), museum && btn('Restart Mission', () => this.startMission(this.s.diff), 'danger'), btn('Main Menu', () => { if (museum) this.autosave(); this.backToMenu(); })) });
  }
  openText(title, text) { this.show('doc', { title, narrow: true, body: el('div', { class: 'doc', text }), buttons: [{ label: 'Close', primary: true, fn: () => this.ui.closeSheet(true) }] }); audio.play('paper'); }
  openDoc(id) { const d = DOCS[id], s = this.s; if (id === 'directory' && !s.mapAll) { s.mapAll = true; this.ui.toast('Map filled in.'); } if (!s.clues.some((c) => c.title === d.title) && this.kind === 'museum') s.clues.push({ title: d.title, text: d.body }); this.openText(d.title, d.body); }
  openInventory() {
    const s = this.s; const items = s.inv.map((id) => el('li', {}, el('i', { class: 'dot on' }), el('div', {}, el('b', { text: ITEMS[id].name }), el('p', { text: ITEMS[id].desc })), el('button', { type: 'button', class: 'btn', text: 'Inspect', onclick: () => this.openInspect(ITEMS[id].kind, { sym: ITEMS[id].sym, color: ITEMS[id].color, syms: ['sun', 'crown', 'wave'] }, ITEMS[id].name, ITEMS[id].desc, () => this.openInventory()) })));
    const tre = s.treasures.map((id) => el('li', {}, el('i', { class: 'dot on' }), el('div', {}, el('b', { text: ITEMS[id].name }), el('p', { text: ITEMS[id].desc }))));
    const o = this.objective(), F = s.flags;
    this.show('inv', { title: 'Inventory and Clues', body: [
      el('h3', { class: 'sec', text: 'Carrying' }), el('ul', { class: 'list' }, ...(items.length || tre.length ? [...items, ...tre] : [el('li', {}, el('div', {}, el('p', { text: 'Nothing yet.' })))]), el('li', {}, el('i', { class: 'dot' + (s.coins ? ' on' : '') }), el('div', {}, el('b', { text: `Distraction Coins × ${s.coins}` }), el('p', { text: ITEMS.coins.desc })))),
      el('h3', { class: 'sec', text: 'Mission progress' }), el('ul', { class: 'list' }, el('li', {}, el('i', { class: 'dot on' }), el('div', {}, el('b', { text: 'Now' }), el('p', { text: o.text }))), ...[['Find all six Cartographer\'s Sigils', `${s.sigils.length} of ${SIGILS.length} found`, s.sigils.length >= SIGILS.length], ['Find the Founder\'s hidden cabinet', 'Optional secret', F.cabinet], ['Find The Passage North', 'Optional secret route', F.passageRoyal], ['Take the Lark Emerald', 'Optional treasure, Luxury Collection', s.treasures.includes('emerald')]].map(([a, b, done]) => el('li', {}, el('i', { class: 'dot' + (done ? ' on' : '') }), el('div', {}, el('b', { text: a }), el('p', { text: b }))))),
      el('h3', { class: 'sec', text: 'Clues and documents' }), el('ul', { class: 'list' }, ...(s.clues.length ? s.clues.map((c) => el('li', {}, el('div', {}, el('b', { text: c.title }), el('p', { text: c.text.length > 150 ? c.text.slice(0, 150) + '…' : c.text })), c.text.length > 150 && el('button', { type: 'button', class: 'btn', text: 'Read', onclick: () => this.openText(c.title, c.text) }))) : [el('li', {}, el('div', {}, el('p', { text: 'Read plaques, letters and signs. What you learn is kept here.' })))])),
      el('div', { class: 'stats' }, ...[['Time', fmtTime(s.time)], ['Spotted', s.stats.spotted], ['Caught', s.stats.caught]].map(([a, b]) => el('div', { class: 'stat' }, el('span', { text: a }), el('b', { text: String(b) })))),
    ] });
  }
  openMap() {
    const s = this.s, w = this.world, NS = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-36 -37 64 59.5'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Museum map');
    const add = (tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text) e.textContent = text; svg.append(e); return e; };
    for (const r of Object.values(w.rooms)) { const secret = r.id === 'cabinet' || r.id === 'passage'; const seen = s.visited.includes(r.id); if (!seen && (secret || !s.mapAll)) continue; add('rect', { x: r.x0, y: r.z0, width: r.x1 - r.x0, height: r.z1 - r.z0, fill: seen ? (r.id === this.roomId ? 'rgba(217,178,90,.3)' : 'rgba(157,182,255,.13)') : 'none', stroke: seen ? '#d9b25a' : '#5c6072', 'stroke-width': 0.18, 'stroke-dasharray': seen ? '' : '0.6 0.5' }); const words = ({ final: 'The Meridian', vestibule: 'Vault', sculpt: 'Sculpture Hall', royal: 'Royal Gallery', hall: 'Grand Hall', chamberA: 'Light', chamberB: 'Chimes', cabinet: 'Cabinet', passage: 'Passage', luxury: 'Luxury Collection', history: 'History Wing' }[r.id] || r.name).split(' '); const small = r.x1 - r.x0 < 6; words.forEach((wd, i) => add('text', { x: r.cx, y: r.cz + (i - (words.length - 1) / 2) * (small ? 1.0 : 1.7) + 0.4, 'text-anchor': 'middle', 'font-size': small ? 0.85 : 1.45, fill: seen ? '#ece6d6' : '#7a8296', 'font-family': 'Figtree, sans-serif' }, wd)); }
    const p = this.player; add('path', { d: 'M0 -1 L0.7 0.8 L0 0.4 L-0.7 0.8 Z', fill: '#7fe0a8', transform: `translate(${p.pos.x} ${p.pos.z}) rotate(${-p.yaw * 180 / Math.PI})` });
    if (DIFFS[s.diff].id === 'explorer' && this.guards) for (const g of this.guards.guards) add('circle', { cx: g.x, cy: g.z, r: 0.5, fill: '#ff5a44' });
    add('text', { x: -36, y: 20.5, 'font-size': 1, fill: '#9c9684', 'font-family': 'Figtree, sans-serif' }, 'North is up. You are the green arrow.' + (DIFFS[s.diff].id === 'explorer' ? ' Red dots are guards (Explorer only).' : ''));
    this.show('map', { title: 'Map', body: [el('div', { id: 'map' }, svg), !s.mapAll && el('p', { class: 'note', text: 'Rooms appear as you enter them. The directory by the front doors fills in the rest.' })] });
  }
  openInspect(kind, opt, name, desc, back) { const obj = makeArtifact(kind, this.mats, opt || {}); this.show('inspect', { title: name, narrow: true, body: [this.ui.inspect(obj), el('p', { class: 'note', text: desc }), el('p', { class: 'note', text: 'Drag to turn it. Scroll to zoom.' })], buttons: back ? [{ label: 'Back', fn: back }] : [{ label: 'Close', primary: true, fn: () => this.ui.closeSheet(true) }] }); }
  openCustomise() {
    const th = save.profile().room; const seg = (key) => el('div', { class: 'row' }, el('div', { class: 'lab', text: { wall: 'Walls', floor: 'Floor', mood: 'Lighting mood' }[key] }), el('div', { class: 'seg' }, ...ROOM_THEMES[key].map((n, i) => el('button', { type: 'button', 'aria-pressed': String(th[key] === i), text: n, onclick: async () => { th[key] = i; save.saveProfile(); this.ui.closeSheet(); await this.ui.fade(true); const p = this.player; const pos = { x: p.pos.x, z: p.pos.z, yaw: p.yaw }; const s = this.newState(0); s.pos = pos; await this.loadWorld('collection', s); this.beginPlay(); this.ui.fade(false); this.openCustomise(); } }))));
    this.show('custom', { title: 'Curate Your Room', narrow: true, body: [el('div', { class: 'rows' }, seg('wall'), seg('floor'), seg('mood')), el('p', { class: 'note', text: 'Your choices are saved. Empty cases fill as you recover more artifacts.' })], buttons: [{ label: 'Done', primary: true, fn: () => this.ui.closeSheet(true) }] });
  }
  openSettings(inGame, tab = 'graphics') {
    const S = this.settings, ui = this.ui; const again = (t) => this.openSettings(inGame, t);
    const setG = async (patch, custom = true) => { Object.assign(S, patch); if (custom) S.preset = 'custom'; S.tuned = true; const rebuild = this.R.apply(S); this.saveSettings(); if (rebuild || patch.reflections !== undefined) { ui.closeSheet(); await ui.fade(true); const p = this.player, s = this.s; s.pos = { x: p.pos.x, z: p.pos.z, yaw: p.yaw }; const mode = this.mode; await this.loadWorld(this.kind, s, this.backdrop); if (mode === 'play') this.beginPlay(); else this.mode = mode; ui.fade(false); } else if (this.world) this.R.updateLights(1, this.world, this.world.rooms[this.roomId], true); again('graphics'); };
    const sel = (id, label, opts, val, fn, small) => el('div', { class: 'row' }, el('label', { for: id }, label, small && el('small', { text: small })), el('div', { class: 'ctl' }, el('select', { id, onchange: (e) => fn(e.target.value) }, ...opts.map(([v, t]) => { const o = el('option', { value: v, text: t }); if (String(v) === String(val)) o.selected = true; return o; }))));
    const rng = (id, label, min, max, step, val, fmt, fn, small) => { const out = el('output', { for: id, text: fmt(val) }); return el('div', { class: 'row' }, el('label', { for: id }, label, small && el('small', { text: small })), el('div', { class: 'ctl' }, el('input', { id, type: 'range', min, max, step, value: val, oninput: (e) => { out.textContent = fmt(+e.target.value); fn(+e.target.value, false); }, onchange: (e) => fn(+e.target.value, true) }), out)); };
    let body;
    if (tab === 'graphics') body = el('div', { class: 'rows' },
      sel('sPreset', 'Graphics quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra'], ['cinematic', 'Cinematic'], ...(S.preset === 'custom' ? [['custom', 'Custom']] : [])], S.preset, (v) => { if (PRESETS[v]) setG({ ...PRESETS[v], preset: v }, false); }, 'Sets everything below in one go.'),
      rng('sRes', 'Resolution', 50, 100, 5, Math.round(S.resolution * 100), (v) => v + '%', (v, done) => { if (done) setG({ resolution: v / 100 }); }, 'Render scale. Lower is faster.'),
      sel('sDisp', 'Display mode', [['window', 'Windowed'], ['full', 'Fullscreen']], document.fullscreenElement ? 'full' : 'window', async (v) => { try { if (v === 'full') await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen(); S.display = v; } catch { ui.toast('Fullscreen is not available in this view. Try opening the game in its own tab.', 'bad'); again('graphics'); } }),
      sel('sTex', 'Texture quality', [[0, 'Low (256)'], [1, 'High (512)'], [2, 'Ultra (1024, slow to load)']], S.texture, (v) => setG({ texture: +v }), 'Repaints every surface when changed.'),
      sel('sShadow', 'Shadow quality', [[0, 'Off'], [1, 'Low'], [2, 'High'], [3, 'Ultra']], S.shadows, (v) => setG({ shadows: +v })),
      sel('sLight', 'Lighting quality', [[0, 'Low'], [1, 'Medium (adds bloom)'], [2, 'High (adds ambient occlusion)'], [3, 'Ultra (more lights, SMAA)'], [4, 'Cinematic (film grade)']], S.lighting, (v) => setG({ lighting: +v })),
      sel('sRefl', 'Reflections', [[0, 'Off'], [1, 'Simple'], [2, 'Per-room probes']], S.reflections, (v) => setG({ reflections: +v }), 'Probes also give each room its own bounce light.'),
      sel('sBlur', 'Motion blur', [['0', 'Off'], ['1', 'On']], S.motionBlur ? '1' : '0', (v) => setG({ motionBlur: v === '1' }), 'Needs Lighting quality Medium or higher. Looks best at 60 fps.'),
      rng('sFov', 'Field of view', 60, 100, 1, S.fov, (v) => v + '°', (v, done) => { S.fov = v; this.R.camera.fov = v; this.R.camera.updateProjectionMatrix(); if (done) this.saveSettings(); }));
    else if (tab === 'audio') body = el('div', { class: 'rows' }, ...[['master', 'Master volume'], ['music', 'Music'], ['dialogue', 'Dialogue'], ['effects', 'Effects']].map(([k, label]) => rng('sV' + k, label, 0, 100, 1, Math.round(S[k] * 100), (v) => v + '%', (v, done) => { S[k] = v / 100; audio.setVolume(k, S[k]); if (done) { this.saveSettings(); audio.play(k === 'dialogue' ? 'voiceRadio' : k === 'music' ? 'discover' : 'pickup'); } })), el('p', { class: 'note', text: 'Speech is synthesised murmur with subtitles. There is no recorded voice acting.' }));
    else body = el('div', { class: 'rows' }, rng('sSens', 'Mouse sensitivity', 20, 300, 5, Math.round(S.sens * 100), (v) => v + '%', (v, done) => { S.sens = v / 100; this.player.sens = S.sens; if (done) this.saveSettings(); }),
      ...Object.keys(KEY_LABELS).map((a) => el('div', { class: 'row' }, el('div', { class: 'lab', text: KEY_LABELS[a] }), el('div', { class: 'ctl' }, el('button', { type: 'button', class: 'btn', text: keyName(S.keys[a]), onclick: (e) => { e.target.textContent = 'Press a key…'; this.input.rebind = (code) => { if (code !== 'Escape') { for (const o in S.keys) if (S.keys[o] === code && o !== a) S.keys[o] = S.keys[a]; S.keys[a] = code; this.saveSettings(); } again('controls'); }; } })))),
      el('div', { class: 'row' }, el('div', { class: 'lab', text: 'Key bindings' }), el('div', { class: 'ctl' }, el('button', { type: 'button', class: 'btn', text: 'Reset to defaults', onclick: () => { Object.assign(S.keys, DEFAULT_KEYS); this.saveSettings(); again('controls'); } }))), el('p', { class: 'note', text: 'Esc always pauses. On a touch screen, drag the left side to move and the right side to look.' }));
    this.show('settings', { title: 'Settings', body: [el('div', { class: 'tabs', role: 'tablist' }, ...[['graphics', 'Graphics'], ['audio', 'Audio'], ['controls', 'Controls']].map(([t, n]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(t === tab), text: n, onclick: () => again(t) }))), body], buttons: [{ label: inGame ? 'Back' : 'Done', primary: true, fn: () => (inGame ? this.openPause() : this.ui.closeSheet(true)) }], onClose: () => { this.input.rebind = null; return this.mode === 'menu' ? 'keep' : undefined; } });
  }

  // ---------- the loop ----------
  frame(now) {
    requestAnimationFrame((t) => this.frame(t)); if (document.hidden) return; let dt = (now - this.last) / 1000; this.last = now; if (!(dt > 0)) return; this.autoTune(dt); dt = Math.min(dt, 0.05);
    try { this.step(dt); } catch (e) { if (!this.crashed) { this.crashed = true; console.error(e); this.ui.error('Something went wrong in the game loop. Your last checkpoint is saved. Reload the page to carry on.'); } }
  }
  step(dt) {
    const w = this.world; if (!w || this.mode === 'loading' || this.mode === 'boot') return; this.time += dt; const pl = this.player, ui = this.ui; const running = this.mode === 'play' && !ui.sheetOpen;
    if (this.mode === 'menu' || this.backdrop) { const t = this.time * 0.06; const c = this.R.camera; c.position.set(Math.sin(t) * 4.2, 2.3 + Math.sin(t * 1.7) * 0.25, 15.5 + Math.cos(t) * 2.2); c.lookAt(Math.sin(t * 0.6) * 1.5, 3.1, 4); w.kit.update(dt, this.time); }
    else if (running || this.mode === 'cut') {
      pl.sens = this.settings.sens; pl.update(dt, running); w.kit.update(dt, this.time); this.enterRoom(w.roomAt(pl.pos.x, pl.pos.z));
      if (running) {
        const s = this.s; if (this.kind === 'museum') { s.time += dt; this.guards.frozen = this.tutorial.active(); this.guards.update(dt); const st = this.guards.status; ui.stealth(st); audio.setTension(st.state === 'alert' ? 1 : Math.max(st.level * 0.8, s.escapeT !== null || s.flags.astrolabe ? 0.55 : 0)); this.R.danger = st.state === 'alert' ? 1 : st.level * 0.5;
          if (s.escapeT !== null) { const before = s.escapeT; s.escapeT -= dt; ui.timer(s.escapeT); if (before > 0 && s.escapeT <= 0) { ui.toast('The next shift has arrived. They know where you are.', 'bad'); if (DIFFS[s.diff].failOnCaught) { this.caught({ def: { name: 'The next shift' } }); return; } } if (s.escapeT <= 0 && Math.floor(before / 4) !== Math.floor(s.escapeT / 4)) for (const g of this.guards.guards) if (!g.curator && g.state !== 'alert') { g.lastKnown = [pl.pos.x, pl.pos.z]; if (g.goTo(pl.pos.x, pl.pos.z)) g.set('investigate'); } }
          this.hintT += dt; if (!this.hinted && this.hintT > 150 && st.state === 'hidden' && HINTS[this.objKey]) { this.hinted = true; this.G.say('Juno', HINTS[this.objKey]); }
          this.saveT = (this.saveT || 0) + dt; if (this.saveT > 30 && st.state !== 'alert') { this.saveT = 0; this.autosave(); } }
        this.pickT = (this.pickT || 0) - dt; if (this.pickT <= 0) { this.pickT = 0.07; const t = pl.findTarget(); ui.prompt(t?.label, this.input.isTouch ? 'USE' : keyName(this.settings.keys.interact)); }
        if (this.input.hit('map') && this.kind === 'museum') this.openMap(); else if (this.input.hit('inventory') && this.kind === 'museum') this.openInventory();
        this.hintShown += dt; if (this.hintShown > 40) ui.hint(null);
      }
    }
    this.visT = (this.visT || 0) - dt; if (this.visT <= 0 && w.rooms[this.roomId]) { this.visT = 0.4; this.R.visibility(w, w.rooms[this.roomId]); if (this.guards) for (const g of this.guards.guards) { let rid = null; for (const r of Object.values(w.rooms)) if (g.x >= r.x0 && g.x <= r.x1 && g.z >= r.z0 && g.z <= r.z1) { rid = r.id; break; } g.root.visible = !rid || this.R.visible.has(rid); } }
    const c = this.R.camera; c.updateMatrixWorld(); audio.setListener(c.position, c.getWorldDirection(new THREE.Vector3()));
    this.R.updateLights(dt, w, w.rooms[this.roomId]); this.R.render(dt, this.time); this.input.endFrame();
  }
  // First run only: if the menu scene runs slowly, step the preset down until it is smooth.
  autoTune(dt) {
    if (this.settings.tuned || this.mode !== 'menu' || this.ui.sheetOpen) return; this.frames.push(dt); if (this.frames.length < 50) return; const avg = this.frames.slice(10).reduce((a, b) => a + b, 0) / (this.frames.length - 10); this.frames = [];
    const order = ['low', 'medium', 'high', 'ultra', 'cinematic'], i = order.indexOf(this.settings.preset);
    if (avg > 1 / 34 && i > 0) { const p = order[i - 1]; const keepTex = this.settings.texture; Object.assign(this.settings, PRESETS[p], { preset: p, texture: Math.min(keepTex, PRESETS[p].texture) }); this.settings.texture = keepTex; this.R.apply(this.settings); this.R.updateLights(1, this.world, this.world.rooms[this.roomId], true); this.ui.toast(`Graphics set to ${p[0].toUpperCase() + p.slice(1)} for a smooth frame rate. Change it any time in Settings.`); if (p === 'low') { this.settings.tuned = true; this.saveSettings(); } }
    else { this.settings.tuned = true; this.saveSettings(); }
  }
}

const game = new Game(); window.__game = game;
addEventListener('error', (e) => { game.ui.error('The game hit a problem: ' + (e.message || 'unknown error')); });
addEventListener('unhandledrejection', (e) => { game.ui.error('The game hit a problem: ' + (e.reason?.message || 'unknown error')); });
game.boot().catch((e) => { console.error(e); game.ui.hideLoading(); game.ui.error('The game could not start: ' + e.message + '. Your device may not support WebGL 2.'); });
