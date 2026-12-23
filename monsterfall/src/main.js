// Monsterfall: start-up, the game loop, and the glue between every system.
import * as THREE from './three.js';
import { Gfx } from './gfx/renderer.js';
import { Mats } from './gfx/materials.js';
import { Atmosphere, installFog } from './gfx/sky.js';
import { Fx } from './gfx/fx.js';
import { buildCity } from './world/city.js';
import { ORDER, PRESETS, resolve, detect } from './core/quality.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { load as loadSave, store, wipe, defaults } from './core/save.js';
import { nextFrame, angDamp } from './core/util.js';
import { SKINS } from './actors/kael.js';
import { GUNS, GUN_ORDER } from './actors/weapons.js';
import { Hero } from './actors/hero.js';
import { Monsters } from './actors/monsters.js';
import { Colossus } from './actors/colossus.js';
import { Player } from './game/player.js';
import { Cam } from './game/camera.js';
import { Combat } from './game/combat.js';
import { Progress } from './game/progress.js';
import { Mission } from './game/mission.js';
import { Hud } from './ui/hud.js';
import { Menu, SHOTS } from './ui/menu.js';
import { initTutorial } from './ui/tutorial.js';

installFog();
const qs = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DIFF = { story: { hp: 0.75, dmg: 0.55 }, normal: { hp: 1, dmg: 1 }, hard: { hp: 1.3, dmg: 1.45 } };
const freshStats = () => ({ dealt: 0, taken: 0, shots: 0, perfect: 0, finishers: 0, dodges: 0, kills: 0, deaths: 0, time: 0, bossDone: false });
const _d = V();

class Game {
  constructor() {
    this.state = 'loading'; this.t = 0; this.stopT = 0; this.slowT = 0; this.slowK = 1; this.flashK = 0; this.overT = 0; this.lowT = 0; this.errs = 0; this.busy = false;
    this.stats = freshStats(); this.diff = DIFF.normal; this.focus = V(); this.menuYaw = 0; this.menuFirst = true; this.last = performance.now();
    this.manual = qs.get('manual') === '1'; this.noSave = qs.get('nosave') === '1'; this.forcedQ = PRESETS[qs.get('q')] ? qs.get('q') : null;
    this.loop = this.loop.bind(this);
  }

  // ------------------------------------------------------------ start-up
  progress(k, text) { $('loadBar').firstElementChild.style.transform = `scaleX(${k.toFixed(3)})`; if (text) $('loadTxt').textContent = text; }
  resolveQ() {
    const s = this.settings.gfx, preset = this.forcedQ || s.preset || s.autoPick || detect(), q = resolve({ preset, over: this.forcedQ ? {} : s.over });
    if (qs.get('tex')) { q.tex = +qs.get('tex'); q.heroTex = +qs.get('hero') || q.tex * 2; }
    if (qs.get('scale')) q.scale = +qs.get('scale');
    return q;
  }
  async boot() {
    this.data = this.noSave ? defaults() : loadSave(); this.settings = this.data.settings;
    try { await Promise.all([document.fonts.load('700 40px "Chakra Petch"'), document.fonts.load('700 40px "Cinzel"')]); } catch (e) { /* fallback fonts are fine */ }
    const canvas = $('view'); this.q = this.resolveQ();
    let gfx; try { gfx = this.gfx = new Gfx(canvas); } catch (e) { const er = new Error('This browser could not start 3D graphics (WebGL 2). Try another browser or device.'); er.friendly = true; throw er; }
    gfx.dynOn = !this.manual; gfx.apply(this.q);
    this.progress(0.03, 'Painting the city'); await nextFrame();
    const mats = this.mats = new Mats(gfx);
    await mats.bakeAll(this.q, (k) => this.progress(0.03 + k * 0.5), qs.get('flat') === '1');
    mats.build(); this.progress(0.55, 'Raising the towers'); await nextFrame();
    this.atmo = new Atmosphere(gfx, mats.noise); this.fx = new Fx(gfx, mats, this.q); this.menuLight = this.fx.hold(0xcfe0ff, 0, 11);
    this.level = buildCity(gfx, mats, this.fx);
    this.progress(0.72, 'Forging the armour'); await nextFrame();
    this.input = new Input(canvas); this.audio = new Audio(); initTutorial(this); this.prog = new Progress(this.data, this);
    this.hero = new Hero(gfx, mats, this.fx, this.prog.p.skin);
    this.hud = new Hud(this); this.input.bindButtons($('touch'));
    this.player = new Player(this); this.cam = new Cam(this); this.combat = new Combat(this);
    this.progress(0.8, 'Waking the monsters'); await nextFrame();
    this.monsters = new Monsters(this); this.monsters.warm({ shadow: 7, brute: 2, reaper: 5, alpha: 1 });
    this.boss = new Colossus(this); this.mission = new Mission(this); this.menu = new Menu(this);
    this.applySettings(); this.bind();
    this.progress(0.9, 'Lighting the beam'); await nextFrame();
    this.toMenu(); this.frame(1 / 60);
    if (!this.manual) { gfx.warm(); await nextFrame(); }
    this.progress(1, ''); window.__mfBooted = true;
    const start = qs.get('start');
    if (start !== null) this.startMission(+start);
    const c = qs.get('cam'); if (c) this.setCam(...c.split(',').map(Number));
    window.MF = { game: this, gfx, mats, atmo: this.atmo, fx: this.fx, L: this.level, THREE, focus: this.focus, frame: (dt = 1 / 60) => this.frame(dt), setCam: (...a) => this.setCam(...a) };
    try { window.claude?.hot?.snapshot?.(() => { this.save(); return {}; }); } catch (e) { /* not inside a viewer */ }   // a page update keeps the checkpoint
    $('loading').classList.add('out'); setTimeout(() => { if (!this.busy) $('loading').hidden = true; }, 700);
    if (this.manual) { for (let i = 0; i < 3; i++) this.frame(0.05); window.__ready = true; return; }
    this.last = performance.now(); requestAnimationFrame(this.loop); window.__ready = true;
  }

  bind() {
    const canvas = $('view'), inp = this.input, audio = this.audio;
    inp.touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches; inp.onFirstTouch = () => this.hud.layout();
    addEventListener('pointerdown', () => audio.start(), true); addEventListener('keydown', (e) => { audio.start(); if (e.code === 'Enter' && this.state === 'play' && this.mission.cine && !$('bSkip').hidden) this.mission.skip(); }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state === 'play') this.pause(true); audio.suspend(true); this.save(); } else { audio.suspend(false); this.last = performance.now(); } });
    addEventListener('pagehide', () => this.save());
    document.addEventListener('pointerlockchange', () => { const on = !!document.pointerLockElement; if (!on && this.hadLock && this.state === 'play') this.pause(true); this.hadLock = on; });
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { this.gfx.resize(); if (this.manual) this.frame(0); }, 120); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.state === 'play') this.pause(true); this.alert('The graphics device was reset. Reload the page to carry on. Your progress is saved.'); });
    addEventListener('error', (e) => this.fail(e.error || e.message)); addEventListener('unhandledrejection', (e) => this.fail(e.reason));
    $('overGo').addEventListener('click', () => { audio.play('uiGo'); this.respawn(); }); $('overMenu').addEventListener('click', () => { audio.play('uiBack'); this.toMenu(); });
    this.atmo.onThunder = () => audio.play('thunder', null, 0.5);
  }

  // ------------------------------------------------------------ settings and saving
  applySettings() {
    const s = this.settings, a = this.audio; a.vol.master = s.master; a.vol.music = s.music; a.vol.sfx = s.sfx; a.applyVol();
    this.input.sens = s.sens; this.input.invertY = !!s.invertY; this.cam.shakeOn = s.shake !== false; this.diff = DIFF[s.diff] || DIFF.normal;
  }
  async applyGraphics(keepTextures) {
    const old = this.q, q = (this.q = this.resolveQ());
    this.gfx.dyn = 1; this.gfx._since = 0; this.gfx.apply(q); this.atmo.applyQuality(q); this.fx.applyQuality(q);
    if (!keepTextures && !this.mats.flat && (q.tex !== old.tex || q.heroTex !== old.heroTex)) {
      const L = $('loading'); this.busy = true; L.hidden = false; L.classList.remove('out'); this.progress(0, 'Repainting every surface');
      await nextFrame(); await nextFrame();
      try { this.gfx.maxAniso = Math.min(q.aniso, this.gfx.renderer.capabilities.getMaxAnisotropy()); await this.mats.bakeAll(q, (k) => this.progress(k)); } finally { this.busy = false; L.classList.add('out'); setTimeout(() => { if (!this.busy) L.hidden = true; }, 700); this.menu.refresh(); }
    }
    if (this.manual) this.frame(0);
  }
  save() { if (this.noSave || !this.data) return; if (this.state === 'play' || this.state === 'pause' || this.state === 'over') this.data.mission.stats = Object.assign({}, this.stats, { maxCombo: this.combat.maxCombo }); store(this.data); }
  resetProgress() { const d = defaults(); this.data.prog = d.prog; this.data.mission = d.mission; if (!this.noSave) wipe(); this.selGun = null; this.menu.selGun = null; this.onProgress(); this.previewWeapon(null); }
  alert(text) { const t = $('toast'); t.textContent = text; t.hidden = false; this.hud.toastT = 9; this.hud.toastAge = 9; }
  fail(e) { const now = performance.now(); console.error(e); if (this.failT && now - this.failT < 15000) return; this.failT = now; if (this.hud) this.alert('Something went wrong. If the game stops responding, reload the page. Your progress is saved.'); }

  // ------------------------------------------------------------ moving between screens
  fadeIn() { const f = $('fade'); f.style.transition = 'none'; f.classList.add('on'); void f.offsetWidth; f.style.transition = ''; f.classList.remove('on'); }
  toMenu() {
    const pl = this.player; this.save(); this.mission.reset(); this.mission.step = 'none'; this.menu.hideSheets(); this.hud.cine(false); this.hud.show(false); this.hud.waypoint(null);
    this.state = 'menu'; this.input.enabled = false; this.input.clear(); this.input.unlock(); this.stopT = this.slowT = this.overT = 0;
    pl.control = false; pl.refresh(true); pl.ult = 0; pl.ultT = 0; pl.shieldT = 0; pl.aim = 0; pl.lock = null; pl.place(V(0, 0, 2), SHOTS.main.yaw); this.previewWeapon(null);
    this.menuFirst = true; this.menu.open('main'); this.audio.setIntensity(0); this.fadeIn();
  }
  menuShot(page) { const s = SHOTS[page] || SHOTS.main; this.cam.goto(s, this.menuFirst ? 0 : 1.0); this.menuFirst = false; this.menuYaw = s.yaw; }
  previewWeapon(id) { const pl = this.player, gun = !!id && this.prog.unlocked(id); if (gun) pl.gunId = id; pl.stance = gun ? 'gun' : 'sword'; pl.reloadT = 0; this.hero.setGun(pl.gunId); this.hero.setStance(pl.stance); }
  startMission(cp) {
    const pl = this.player; this.audio.start(); this.menu.close(); this.menu.hideSheets(); this.previewWeapon(null);
    this.state = 'play'; this.input.enabled = true; this.input.clear(); this.stopT = this.slowT = this.overT = 0;
    if (cp < 0) { this.stats = freshStats(); this.combat.maxCombo = 0; this.data.mission.cp = -1; delete this.data.mission.stats; this.mission.seenBoss = false; } else { const s = this.data.mission.stats || {}; this.stats = Object.assign(freshStats(), s); this.combat.maxCombo = s.maxCombo || 0; delete this.stats.maxCombo; }
    this.combat.combo = 0; pl.refresh(true); pl.ult = 0; pl.ultT = 0; pl.shieldT = 0; for (const k in pl.cd) pl.cd[k] = 0;
    this.hud.show(true); this.mission.begin(cp); this.grab(); this.fadeIn(); this.last = performance.now();
  }
  // Keyboard focus goes to the view (so Space never presses a leftover button) and the mouse is captured.
  grab() { try { $('view').focus({ preventScroll: true }); } catch (e) { /* fine */ } if (!this.input.touch) this.input.lock(); }
  respawn() {
    const pl = this.player; this.menu.hideSheets(); this.state = 'play'; this.input.enabled = true; this.input.clear(); this.stopT = this.slowT = this.overT = 0;
    pl.refresh(false); pl.hp = pl.maxHp; pl.energy = pl.maxEnergy; pl.shieldT = 0; pl.ultT = 0; pl.iframes = 0; for (const k in pl.cd) pl.cd[k] = 0;
    for (const id of GUN_ORDER) { const am = pl.ammo[id]; am.mag = pl.gunMag(id); am.res = Math.max(am.res, Math.ceil(GUNS[id].reserve * 0.6)); }
    this.combat.combo = 0; this.hud.show(true); this.mission.begin(Math.max(0, this.mission.cp)); this.grab(); this.fadeIn(); this.last = performance.now();
  }
  pause(on) {
    if (on) { if (this.state !== 'play') return; this.state = 'pause'; this.input.enabled = false; this.input.clear(); this.input.unlock(); this.menu.showPause(true); this.save(); this.audio.play('uiBack'); } else {
      if (this.state !== 'pause') return; this.state = 'play'; this.menu.showPause(false); this.input.enabled = true; this.input.clear(); this.grab(); this.last = performance.now();
    }
  }
  onResults(d) { this.state = 'results'; this.input.enabled = false; this.input.clear(); this.input.unlock(); this.hud.show(false); this.menu.showResults(d); this.audio.play('levelup'); }

  // ------------------------------------------------------------ what the other systems ask of the game
  hitstop(t) { this.stopT = Math.max(this.stopT, t); }
  slowmo(dur, scale) { this.slowT = dur; this.slowK = scale; }
  shake(a, pos) { if (pos) { const d = pos.distanceTo(this.gfx.camera.position); a *= 1 / (1 + (d / 26) ** 2); } this.cam.shake(a); }
  flash(a) { this.flashK = Math.max(this.flashK, a); }
  onKill(e, info) { this.mission.onKill(e, info); }
  onPlayerDown() {
    this.stats.deaths++; this.audio.setIntensity(0); this.overT = 2.1; this.slowmo(1.2, 0.35);
    // falling again and again at the same place: point out the easier setting, once
    const cp = this.mission.cp; this.fallCp = cp === this.fallAt ? (this.fallCp || 0) + 1 : 1; this.fallAt = cp;
    $('overS').textContent = this.fallCp >= 3 && this.settings.diff !== 'story' ? 'Tip: Settings has a Story difficulty with weaker monsters.' : 'The city is not lost yet.';
  }
  onUltimate() { this.prog.count('ult'); this.hud.callout('ULTIMATE FORM'); this.audio.sting('ult'); }
  onBossDown() { this.mission.bossDown(); }
  onBossPhase(ph) { const pl = this.player, A = this.level.arena; this.audio.setIntensity(ph >= 3 ? 4 : 3.5); this.audio.sting('phase');   // each phase of the Colossus pushes the score harder
    for (let i = 0; i < 2; i++) this.mission.drop(new THREE.Vector3((i ? 1 : -1) * 7, A.y, A.z - 4), i ? 'ammo' : 'hp', true);   // a breather between phases
    this.hud.callout(ph === 2 ? 'THE CORE IS OPEN' : 'THE COLOSSUS RAGES'); this.hud.toast(ph === 2 ? 'Its molten core is exposed. Shoot the core, and cut the fists while they are stuck in the floor.' : 'Last third. Its head drops when it is staggered: finish it there.', 6500); this.flash(0.4); }
  onBossSummon(ph) { this.mission.bossSummon(ph); }
  onProgress() { this.player.refresh(false); this.hero.setSkin(this.prog.p.skin); this.save(); if (this.menu) this.menu.refresh(); }
  onLevelUp(l) { const pl = this.player; pl.refresh(false); pl.hp = pl.maxHp; this.hud.callout('LEVEL ' + l); this.hud.toast('Level ' + l + ' reached. Health restored, stronger attacks, +25 shards.', 4200); this.audio.play('levelup'); }
  onAchievement(a) { this.hud.unlock(a.name, a.text + (a.skin ? ' New armour: ' + SKINS[a.skin].name + '.' : ' +40 shards.'), a.skin ? 'helm' : 'ult', 'Achievement'); this.audio.play('objective'); }

  // ------------------------------------------------------------ benchmark
  runBenchmark() {
    if (this.state !== 'menu' || this.busy) return;
    this.state = 'bench'; this.menu.bench = { running: true }; $('menu').hidden = true; this.benchF = [];
    this.gfx.dynOn = false; if (this.gfx.dyn !== 1) { this.gfx.dyn = 1; this.gfx.build(); }
    this.hud.title('BENCHMARK', this.q.label + ' graphics', 3);
    this.cam.play([{ t: 0, p: [0, 2.2, -8], l: [0, 3, 40], fov: 55 }, { t: 2.7, p: [2, 3, 70], l: [0, 4, 130], fov: 55 }, { t: 5.4, p: [-6, 4.2, 150], l: [0, 6, 240], fov: 55 }, { t: 8, p: [0, 3.6, 232], l: [0, 6, 262], fov: 50 }], () => this.benchEnd());
  }
  benchEnd() {
    const f = this.benchF.slice(Math.min(10, this.benchF.length >> 2)), n = Math.max(1, f.length), sum = f.reduce((a, b) => a + b, 0) || 1, avg = n / sum;
    const worst = f.slice().sort((a, b) => b - a).slice(0, Math.max(1, Math.ceil(n * 0.01))), low = 1 / (worst.reduce((a, b) => a + b, 0) / worst.length);
    const i = ORDER.indexOf(this.q.name); let tip = 'This level suits the device.';
    if (avg < 40 && i > 0) tip = 'Try ' + PRESETS[ORDER[i - 1]].label + ' for a smoother game.'; else if (avg < 40) tip = 'Lower the resolution for a smoother game.'; else if (avg > 57 && low > 45 && i < ORDER.length - 1) tip = 'There is room to try ' + PRESETS[ORDER[i + 1]].label + '.';
    this.menu.bench = { running: false, text: `${this.q.label}: average ${avg.toFixed(0)} frames per second, slowest moments ${low.toFixed(0)}, drawing ${this.gfx.w} x ${this.gfx.h} pixels. ${tip} Browsers cap the count at the screen's refresh rate.` };
    console.log('bench', this.menu.bench.text);
    this.gfx.dynOn = !this.manual; this.state = 'menu'; this.menuFirst = true; this.menu.open('settings'); this.fadeIn();
  }

  // ------------------------------------------------------------ the frame
  loop(now) {
    requestAnimationFrame(this.loop); if (this.dead) return;
    const raw = (now - this.last) / 1000; this.last = now; if (document.hidden || raw <= 0) return;
    if (this.state === 'bench') this.benchF.push(raw);
    try { this.frame(Math.min(0.05, raw)); this.errs = 0; } catch (e) { this.fail(e); if (++this.errs > 60) { this.dead = true; this.alert('The game hit a problem it could not recover from. Reload the page. Your progress is saved.'); } }
  }
  frame(rdt) {
    if (this.busy) return;
    const { input, hud, player: pl, gfx } = this, st0 = this.state;
    input.frame(rdt);
    if (input.hit('pause')) { if (st0 === 'play') this.pause(true); else if (st0 === 'pause') { if (!this.menu.back()) this.pause(false); } else if (st0 === 'menu') this.menu.back(); }
    const st = this.state; let dt = 0;
    if (st === 'play' || st === 'menu' || st === 'bench') {
      let k = 1; if (this.stopT > 0) { this.stopT -= rdt; k = 0.03; } else if (this.slowT > 0) { this.slowT -= rdt; k = this.slowK + (1 - this.slowK) * (1 - Math.min(1, this.slowT / 0.3)); }
      dt = rdt * k; this.t += dt;
      if (st === 'play') { if (pl.control && !pl.dead) this.stats.time += rdt; this.mission.update(dt, rdt); } else pl.yaw = angDamp(pl.yaw, this.menuYaw, 5, rdt);
      pl.update(dt); this.monsters.update(dt); this.boss.update(dt); this.combat.update(dt); this.cam.update(dt, rdt);
      this.hero.setVisible(!(this.cam.mode === 'follow' && this.cam.near));   // squeezed against a wall: do not fill the screen with the back of a helmet
      if (st === 'play' && this.overT > 0) { this.overT -= rdt; if (this.overT <= 0) { this.state = 'over'; this.input.enabled = false; this.input.clear(); this.input.unlock(); this.menu.showOver(true); } }
      if (st === 'play') this.autoTune(rdt);
    }
    hud.update(rdt);
    // the world keeps breathing; when paused it holds still
    const cam = gfx.camera; _d.copy(this.cam.look).sub(cam.position);
    if (cam.position.distanceTo(pl.pos) < 60) this.focus.copy(pl.pos); else this.focus.copy(cam.position).addScaledVector(_d.normalize(), 26);
    gfx.reflPlaneY = cam.position.y > 6.3 && cam.position.z > 336 ? 6 : 0;
    this.mats.tick(dt); this.level.update(dt, this.t); this.atmo.update(dt, cam, this.focus); this.fx.update(dt, cam, this.focus);
    const u = gfx.grade.uniforms, play = st === 'play' || st === 'over' || st === 'pause';
    this.flashK = Math.max(0, this.flashK - rdt * 2.6); u.uFlash.value = this.flashK * 0.55;
    const low = play && !pl.dead && pl.hp < pl.maxHp * 0.3 ? 0.16 + 0.07 * Math.sin(this.t * 5) : 0;
    u.uHurt.value = play ? Math.min(1, hud.hurtK + low + (pl.dead ? 0.5 : 0)) : 0;
    const pulse = play ? (pl.ultT > 0 ? 0.2 : pl.shieldT > 0 ? 0.12 : 0) : 0; u.uPulse.value += (pulse - u.uPulse.value) * Math.min(1, rdt * 5);
    const ab = play && (this.slowT > 0 || pl.dead) ? 0.3 : 0; u.uAb.value += (ab - u.uAb.value) * Math.min(1, rdt * 8);
    const sat = play && pl.dead ? 0.35 : 1.06; u.uSat.value += (sat - u.uSat.value) * Math.min(1, rdt * 3);
    // a soft key light on Kael while he is on show in the character, weapon and upgrade pages
    const ml = this.menuLight, show = st === 'menu' && ['character', 'weapons', 'upgrades'].includes(this.menu.page); ml.i += ((show ? 42 : 0) - ml.i) * Math.min(1, rdt * 4); ml.on = ml.i > 0.5; if (ml.on) { ml.pos.copy(cam.position); ml.pos.y += 0.7; }
    // the score follows the danger: a crowd of monsters, low health, a long combo and the Ultimate Form all push it up while a fight is on
    let heat = 0; if (st === 'play' && !pl.dead) { let n = 0; for (const e of this.combat.enemies) if (e.alive && !e.isBoss) n += e.kind === 'brute' || e.kind === 'alpha' ? 2 : 1; heat = Math.min(1, Math.min(0.6, n * 0.13) + (pl.hp < pl.maxHp * 0.35 ? 0.35 : 0) + (this.combat.combo >= 12 ? 0.25 : this.combat.combo >= 6 ? 0.12 : 0) + (pl.ultT > 0 ? 0.5 : 0)); }
    this.audio.setHeat(heat); this.audio.update(rdt, cam); gfx.perf(rdt); gfx.render(dt);
  }
  // In Auto, step the graphics level down if even the lowest resolution cannot hold a playable frame rate.
  autoTune(rdt) {
    const s = this.settings.gfx; if (s.preset || this.forcedQ || this.manual) return;
    if (this.gfx.dyn <= 0.62 && this.gfx.fps < 40) this.lowT += rdt; else this.lowT = Math.max(0, this.lowT - rdt * 2);
    if (this.lowT < 6) return; this.lowT = 0; const i = ORDER.indexOf(this.q.name); if (i <= 0) return;
    s.autoPick = ORDER[i - 1]; this.applyGraphics(true); this.save(); this.hud.toast('Graphics lowered to ' + PRESETS[s.autoPick].label + ' to keep the game smooth.', 4200);
  }
  setCam(px, py, pz, tx, ty, tz, fov) { this.cam.goto({ p: [px, py, pz], l: [tx, ty, tz], fov: fov || 55 }, 0); }
}

const game = new Game();
game.boot().catch((e) => {
  console.error(e); window.__err = (e && e.message) + '\n' + (e && e.stack);
  $('loadTxt').textContent = e && e.friendly ? e.message : 'The game could not start. Reload the page to try again.'; window.__mfBooted = true;
});
