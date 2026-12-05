// AFTERWORLD, Phase 1. Boots the world, runs the game loop and connects the systems.
import * as THREE from './three.js';
import { QUALITY, QUALITY_ORDER, HALF, WORLD, clamp } from './core/config.js';
import { loadSave, writeSave, clearSave, storageWorks } from './core/save.js';
import { Sound } from './core/audio.js';
import { Colliders } from './core/colliders.js';
import { Terrain } from './world/terrain.js';
import { Sky } from './world/sky.js';
import { Water } from './world/water.js';
import { Flora } from './world/flora.js';
import { Grass } from './world/grass.js';
import { Landmarks } from './world/landmarks.js';
import { Ambient } from './world/ambient.js';
import { SITES, heightAt } from './world/heightfield.js';
import { Input } from './player/input.js';
import { Player, DEFAULT_LOOK } from './player/player.js';
import { Cam } from './player/camera.js';
import { Inventory } from './systems/inventory.js';
import { Gather } from './systems/gather.js';
import { Build, PIECES } from './systems/build.js';
import { Tasks } from './systems/tasks.js';
import { Hud } from './ui/hud.js';

const _fwd = new THREE.Vector3();

class Game {
  constructor(saved) {
    const canvas = document.getElementById('view');
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, 2600);
    this.uTime = { value: 0 };

    const coarse = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
    this.settings = { quality: coarse ? 'medium' : 'high', manual: false, sfx: true, music: true, sens: 1 };
    this.state = 'title'; this.paused = false; this.hasWorld = false;
    this.EXP = 40; this.explored = new Uint8Array(this.EXP * this.EXP);
    this.saveTimer = 0; this.prevAction = false; this.fps = { t: 0, n: 0, acc: 0 };

    // World
    this.sky = new Sky(this.scene);
    this.terrain = new Terrain(this.scene);
    this.colliders = new Colliders(8);
    this.flora = new Flora(this.scene, this.colliders, this.uTime);
    this.grass = new Grass(this.scene, this.terrain, this.uTime);
    this.water = new Water(this.scene, this.terrain, this.sky);
    this.landmarks = new Landmarks(this.scene, this.colliders);
    this.ambient = new Ambient(this.scene);

    // Systems
    this.sound = new Sound();
    this.inventory = new Inventory();
    this.build = new Build(this.scene, this.terrain, this.colliders, this.inventory, this.sound, this.ambient);
    this.player = new Player(this.scene, { colliders: this.colliders, build: this.build });
    this.cam = new Cam(this.camera);
    this.input = new Input(canvas, document.getElementById('stick'));
    this.gather = new Gather(this.scene, this.flora, this.player, this.inventory, this.ambient, this.sound);
    this.tasks = new Tasks(this);
    this.hud = new Hud(this);

    this.player.onStep = (wet) => this.sound.play(wet ? 'splash' : 'step');
    this.player.onRescue = () => this.hud.toast('The water is too deep here. You are back on dry land.');
    this.input.onKey = (code) => this.key(code);
    this.input.onUnlock = () => { if (this.state === 'play' && !this.hud.panel) this.hud.open('menu'); };
    this.input.onMode = (touch) => this.hud.setTouch(touch);
    this.hud.setTouch(this.input.touchMode);

    this.apply(saved);
    this.setQuality(this.settings.quality, false);
    this.resize();
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.save(); this.sound.suspend(); this.input.release(); if (this.state === 'play' && !this.hud.panel) this.hud.open('menu'); }
      else { this.last = performance.now(); if (this.state === 'play') this.sound.resume(); }
    });
    addEventListener('pagehide', () => this.save());
    // Phones only let sound start from a finished tap, so wake the audio on every tap while playing.
    const wake = () => { if (this.state === 'play' && !document.hidden) this.sound.start(); };
    addEventListener('touchend', wake, { passive: true });
    addEventListener('click', wake);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.hud.toast('Graphics were interrupted. Reload the page if the picture does not come back.', true); });

    this.hud.showTitle(this.hasWorld);
    this.last = performance.now();
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  // ---------- saving ----------
  data() {
    const d = { v: 1, at: Date.now(), world: this.hasWorld, settings: this.settings, look: this.player.look };
    if (this.hasWorld) {
      const p = this.player;
      Object.assign(d, {
        player: { x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), yaw: +p.yaw.toFixed(3), energy: Math.round(p.energy) },
        cam: { yaw: +this.cam.yaw.toFixed(3), pitch: +this.cam.pitch.toFixed(3), dist: this.cam.dist },
        inv: this.inventory.serialize(), build: this.build.serialize(), flora: this.flora.serialize(), disc: this.landmarks.serialize(),
        tasks: this.tasks.serialize(), sky: { t: +this.sky.time.toFixed(4), day: this.sky.day }, exp: Array.from(this.explored).join(''),
      });
    }
    return d;
  }
  save() {
    if (!writeSave(this.data()) && !this._warned && this.state === 'play') { this._warned = true; this.hud.toast('This browser is blocking storage, so progress cannot be saved.', true); }
  }
  apply(d) {
    this.player.setLook(DEFAULT_LOOK);
    if (!d) return;
    Object.assign(this.settings, d.settings || {});
    if (!QUALITY[this.settings.quality]) this.settings.quality = 'medium';
    this.player.setLook(d.look || {});
    if (!d.world) return;
    this.hasWorld = true;
    this.inventory.load(d.inv);
    this.build.load(d.build);
    this.flora.load(d.flora);
    this.landmarks.load(d.disc);
    this.tasks.load(d.tasks);
    if (d.sky) { this.sky.time = clamp(d.sky.t || 0.33, 0, 0.9999); this.sky.day = d.sky.day || 1; }
    if (d.exp) for (let i = 0; i < this.explored.length; i++) this.explored[i] = d.exp[i] === '1' ? 1 : 0;
    if (d.player) { this.player.teleport(d.player.x, d.player.z, d.player.yaw, d.player.y); this.player.energy = d.player.energy ?? 100; }
    if (d.cam) { this.cam.yaw = d.cam.yaw; this.cam.pitch = d.cam.pitch; this.cam.dist = d.cam.dist || 7; }
  }

  // ---------- state changes ----------
  play() {
    this.sound.start(); this.applySound();
    if (!this.hasWorld) this.fresh();
    this.state = 'play'; this.paused = false;
    this.cam.mode = 'follow';
    this.input.enabled = true;
    this.hud.showGame();
    if (!this.tipped && this.tasks.index === 0) {
      this.tipped = true;
      this.hud.toast(this.input.touchMode ? 'Drag on the left to move. Drag on the right to look around.' : 'W A S D to move. Click the view, then move the mouse to look.');
    }
    this.fps = { t: 0, n: 0, acc: 0 };
  }
  fresh() {
    this.inventory.reset(); this.build.clear(); this.flora.reset(); this.landmarks.load(null); this.tasks.load(null);
    this.sky.time = 0.33; this.sky.day = 1; this.explored.fill(0);
    this.player.teleport(SITES.spawn.x, SITES.spawn.z + 13, Math.PI);
    this.player.energy = 100; this.player.fed = 0;
    this.cam.yaw = 0; this.cam.pitch = 0.3; this.cam.dist = 7;
    this.hasWorld = true; this.tipped = false;
  }
  newWorld() {
    this.build.setActive(false);
    this.fresh();
    this.save();
    this.hud.toast('A new world is ready.');
    this.play();
  }
  toTitle() {
    this.build.setActive(false);
    this.save();
    this.state = 'title'; this.paused = false; this.cam.mode = 'title'; this.cam.first = true;
    this.input.enabled = false; this.input.unlock(); this.input.release();
    this.hud.showTitle(this.hasWorld);
  }
  onPanel(open, name) {
    if (open) { this.input.unlock(); this.input.release(); this.input.enabled = false; this.paused = true; if (name === 'character') this.cam.mode = 'front'; }
    else {
      this.paused = false;
      this.cam.mode = this.state === 'play' ? 'follow' : 'title';
      this.input.enabled = this.state === 'play';
      this.save();
    }
  }
  toggleBuild() {
    if (this.state !== 'play' || this.paused) return;
    this.sound.play('click');
    this.build.setActive(!this.build.active);
    if (this.build.active && !this._buildTip) { this._buildTip = true; this.hud.toast(this.input.touchMode ? 'Look at the spot you want, then tap Place.' : 'Look at the spot you want, then click or press E.'); }
  }
  confirmBuild() { const why = this.build.confirm(); if (why) this.hud.toast(why, true); }
  eat() {
    if (!this.inventory.pay({ berries: 1 })) { this.hud.toast('No berries. Look for bushes with red berries.'); return false; }
    this.player.energy = 100; this.player.tired = false; this.player.fed = 45;
    this.sound.play('eat');
    this.hud.toast('Energy full. Sprinting is free for 45 seconds.');
    return true;
  }
  applySound() { this.sound.sfx = this.settings.sfx; this.sound.music = this.settings.music; this.sound.apply(); }
  heading() { const a = -this.cam.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); }

  setQuality(k, manual) {
    const q = QUALITY[k];
    this.settings.quality = k;
    if (manual) { this.settings.manual = true; this.save(); }
    this.q = q;
    this.sky.setShadows(q.shadow);
    this.grass.setCount(q.grass);
    this.scene.fog.density = q.fog;
    this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.q ? this.q.pixelRatio : 1.5));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 72 : 60;
    this.camera.updateProjectionMatrix();
  }

  key(code) {
    if (this.hud.panel) {
      if (code === 'Escape' || (code === 'KeyM' && this.hud.panel === 'map') || ((code === 'KeyI' || code === 'Tab') && this.hud.panel === 'bag')) this.hud.close();
      return;
    }
    if (this.state === 'title') { if (code === 'Enter') this.play(); return; }
    const b = this.build;
    switch (code) {
      case 'Escape': case 'KeyP': this.hud.open('menu'); break;
      case 'KeyM': this.hud.open('map'); break;
      case 'KeyI': case 'Tab': this.hud.open('bag'); break;
      case 'KeyB': this.toggleBuild(); break;
      case 'KeyR': if (b.active) b.rotate(); break;
      case 'KeyT': if (b.active) b.toggleMat(); break;
      case 'KeyX': if (b.active) b.changeLevel(1); break;
      case 'KeyZ': if (b.active) b.changeLevel(-1); break;
      case 'KeyG': if (b.active) b.toggleRemove(); break;
      default:
        if (/^Digit[1-9]$/.test(code)) { const p = PIECES[+code.slice(5) - 1]; if (p) { if (!b.active) this.toggleBuild(); b.select(p.id); } }
    }
  }

  // ---------- main loop ----------
  frame(now) {
    requestAnimationFrame(this.frame);
    if (document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    try { this.step(dt); } catch (err) { this.fail(err); }
  }

  step(dt) {
    const look = this.input.poll(), playing = this.state === 'play' && !this.paused, p = this.player;
    if (playing) {
      const edge = look.action && !this.prevAction;
      this.prevAction = look.action;
      if (this.build.active && edge) this.confirmBuild();
      p.update(dt, { mx: this.input.move.x, my: this.input.move.y, jump: look.jump, sprint: look.sprint }, this.cam.yaw);
      this.flora.update(dt, p.pos.x, p.pos.z);
      this.cam.forward(_fwd);
      this.gather.update(dt, !this.build.active, look.action && !this.build.active, _fwd);
      this.landmarks.update(dt, p.pos, this.sky.night, p.look.name, this.sky.day);
      // remember where the explorer has been
      const ei = Math.floor((p.pos.x + HALF) / WORLD * this.EXP), ej = Math.floor((p.pos.z + HALF) / WORLD * this.EXP);
      for (let j = ej - 2; j <= ej + 2; j++) for (let i = ei - 2; i <= ei + 2; i++) if (i >= 0 && j >= 0 && i < this.EXP && j < this.EXP && Math.hypot(i - ei, j - ej) < 2.6) this.explored[j * this.EXP + i] = 1;
      this.saveTimer += dt;
      if (this.saveTimer > 8) { this.saveTimer = 0; this.save(); }
      this.watchFps(dt);
    } else { this.prevAction = false; p.sync(0); }

    const focus = this.state === 'title' ? _fwd.set(SITES.spawn.x, heightAt(SITES.spawn.x, SITES.spawn.z), SITES.spawn.z) : p.pos;
    this.cam.building = this.build.active;
    this.cam.update(dt, look, p, this.build, this.colliders);
    this.sky.update(dt, focus, this.camera.position, playing);
    this.uTime.value = this.sky.clock;
    this.build.update(dt, this.camera, p, this.sky.night);
    this.water.update();
    this.grass.update(focus);
    this.ambient.update(dt, focus, this.sky.night);
    this.sound.update(Math.hypot(p.pos.x - SITES.falls.x - 8, p.pos.z - SITES.falls.z), this.sky.night);
    if (this.state === 'play') this.hud.update(this.heading());
    this.renderer.render(this.scene, this.camera);
  }

  // Drop the graphics setting once if the device is clearly struggling (unless the player chose it).
  watchFps(dt) {
    const f = this.fps;
    f.t += dt;
    if (f.t < 3 || this.settings.manual || f.done) return;
    f.n++; f.acc += dt;
    if (f.acc > 5) {
      f.done = true;
      const i = QUALITY_ORDER.indexOf(this.settings.quality);
      if (f.n / f.acc < 27 && i > 0) { this.setQuality(QUALITY_ORDER[i - 1], false); this.hud.toast('Switched to faster graphics to keep the game smooth.'); f.done = false; f.t = 0; f.n = 0; f.acc = 0; }
    }
  }

  fail(err) {
    console.error(err);
    const now = performance.now();
    if (now - (this._failAt || 0) < 8000) return;
    this._failAt = now;
    this.hud.toast('Something went wrong. Your world is saved. Reload the page if the game looks stuck.', true);
  }
}

function start(hot) {
  const loadText = document.getElementById('loadText');
  let game;
  try {
    const saved = hot && hot.v === 1 ? hot : loadSave();
    game = new Game(saved);
    window.afterworld = game;      // handy for testing in the console
    try { window.claude?.hot?.snapshot?.(() => game.data()); } catch { /* not inside a viewer */ }
  } catch (err) {
    console.error(err);
    const orb = document.querySelector('#loading .orb');
    if (orb) orb.hidden = true;
    loadText.textContent = /webgl|context/i.test(String(err && err.message)) ? 'This device could not start 3D graphics.' : 'The game could not start. Please reload the page.';
    return;
  }
  addEventListener('error', (e) => { if (e.error) game.fail(e.error); });
  addEventListener('unhandledrejection', (e) => game.fail(e.reason));
}

// Let the loading screen paint before the world is built.
requestAnimationFrame(() => setTimeout(() => {
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? null);
}, 30));
