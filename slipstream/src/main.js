// Slipstream: Apex Drift. Game-state manager: boot, menu (the car drifts around the chosen
// track under a cinematic camera), garage, engine start and countdown, racing, pause, results.
// Physics runs at a fixed 120 Hz with interpolated drawing; everything else runs per frame.

import * as THREE from './three.js';
import { Car, DT } from './sim/car.js';
import { Track } from './sim/track.js';
import { trackById } from './sim/tracks.js';
import { Bot } from './sim/bot.js';
import { Rival } from './sim/rival.js';
import { Session, modeById } from './sim/session.js';
import { World } from './render/world.js';
import { CarModel } from './render/car-model.js';
import { TyreMarks, Smoke, Sparks, SpeedLines, ExhaustFlames } from './render/fx.js';
import { ChaseCam, CAMERAS } from './render/camera.js';
import { Post } from './render/post.js';
import { Garage } from './render/garage.js';
import { Audio } from './core/audio.js';
import { Input } from './core/input.js';
import { load, save, record } from './core/save.js';
import { UI, $ } from './ui/ui.js';
import { initTutorial, startTutorial } from './ui/tutorial.js';
import { clamp, lerp, wrapAngle, damp } from './core/util.js';

const QN = ['low', 'medium', 'high', 'ultra'];
const SMOKE = [140, 280, 480, 760];
const MARKS = [2500, 5000, 8000, 11000];
const GHOST_KEY = 'slipstream-apex-drift-ghost-';
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

class Game {
  constructor() {
    this.save = load();
    this.audio = new Audio();
    this.input = new Input();
    this.ui = new UI(this);
    this.slideT = 0; // seconds spent sliding this run (the tutorial reads it)
    initTutorial(this.audio);
    this.state = 'boot';
    this.time = 0;
    this.acc = 0;
    this.touchMode = false;
    this.ghosts = {};
    this.paused = false;
    this.hitT = 0;
    this.fpsT = 0; this.fpsN = 0; this.slowT = 0; this.resScale = 1; this.resT = 0;
  }

  // ------------------------------------------------------------------ boot
  async boot() {
    const step = async (p, msg) => { $('bootFill').style.width = `${p}%`; $('bootMsg').textContent = msg; await nextFrame(); };
    await step(5, 'Starting the engine');
    const canvas = $('view');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    } catch (e) {
      $('bootMsg').textContent = 'This device cannot draw 3D (WebGL is off or unavailable). Try another browser.';
      throw e;
    }
    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.q = this.pickQuality();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 5000);
    this.chase = new ChaseCam(this.camera);
    this.chase.setPreset(this.save.settings.camera);
    this.buildLights();
    this.post = new Post(renderer, this.scene, this.camera, this.q);
    this.resize();
    addEventListener('resize', () => this.resize());
    await step(20, 'Painting the coupe');
    this.car = new Car(this.save.car);
    this.car.assist = this.save.settings.assist ? 1 : 0;
    this.model = new CarModel(this.save.car, this.q);
    this.scene.add(this.model.group);
    this.flames = new ExhaustFlames(this.model);
    this.marks = new TyreMarks(MARKS[this.q]);
    this.smoke = new Smoke(SMOKE[this.q]);
    this.sparks = new Sparks(260); this.sparks.floor = 0;
    this.lines = new SpeedLines(this.q >= 2 ? 80 : 40);
    this.scene.add(this.marks.mesh, this.smoke.mesh, this.sparks.mesh, this.lines.mesh);
    await step(35, 'Opening the garage');
    this.garage = new Garage(renderer, this.q);
    await step(50, 'Building the track');
    await this.loadTrack(this.save.track, (p, m) => step(50 + p * 45, m));
    await step(100, 'Ready');
    this.updateTouch();
    this.applyVolumes();
    // audio and full screen need a first tap or key
    const unlock = () => { this.audio.init(); this.audio.setMusic(true); this.audio.setAmbient(this.track.def.id); this.applyVolumes(); };
    addEventListener('pointerdown', unlock, { once: true });
    addEventListener('keydown', unlock, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (this.state === 'race' || this.state === 'count' || this.state === 'intro') this.pause(); this.audio.suspend(); }
      else this.audio.resume();
    });
    this.bindGarageInput();
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.addEventListener('click', () => { this.ui.garageTab(b.dataset.tab); this.garage.view(b.dataset.tab); this.audio.ui('tap'); }));
    this.input.bindTouch($('touch'));
    this.toMenu(true);
    $('boot').classList.add('out');
    setTimeout(() => $('boot').remove(), 700);
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  pickQuality() {
    const s = this.save.settings.quality;
    if (s !== 'auto') return Math.max(0, QN.indexOf(s));
    const coarse = matchMedia('(pointer: coarse)').matches;
    const small = Math.min(screen.width, screen.height) < 820;
    return coarse || small ? 1 : 2;
  }

  buildLights() {
    const s = this.scene;
    this.hemi = new THREE.HemisphereLight(0x39426e, 0x120a10, 0.5);
    s.add(this.hemi);
    this.moon = new THREE.DirectionalLight(0x9aa8d8, 0.5);
    this.moon.castShadow = true;
    const sc = this.moon.shadow.camera;
    sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 160;
    this.moon.shadow.bias = -0.0005; this.moon.shadow.normalBias = 0.02;
    s.add(this.moon); s.add(this.moon.target);
    // headlights: one wide spot between the two lamps
    this.head = new THREE.SpotLight(0xe6f0ff, 140, 95, 0.52, 0.55, 1.25);
    s.add(this.head); s.add(this.head.target);
    // red glow behind the car (tail and brake lights on the road)
    this.tail = new THREE.PointLight(0xff1a2a, 2, 9, 2);
    s.add(this.tail);
    this.applyShadows();
  }

  applyShadows() {
    const q = this.q;
    this.renderer.shadowMap.enabled = q >= 1;
    const size = q >= 3 ? 2048 : q >= 2 ? 2048 : 1024;
    if (this.moon.shadow.mapSize.x !== size) {
      this.moon.shadow.mapSize.set(size, size);
      if (this.moon.shadow.map) { this.moon.shadow.map.dispose(); this.moon.shadow.map = null; }
    }
  }

  async loadTrack(id, progress) {
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); this.world = null; }
    const def = trackById(id);
    progress && await progress(0.1, `Building ${def.short}`);
    this.track = new Track(def);
    progress && await progress(0.3, 'Raising the scenery');
    this.world = new World(this.track, this.renderer, this.q);
    this.scene.add(this.world.group);
    progress && await progress(0.9, 'Lighting the night');
    const th = this.world.theme;
    this.scene.fog = th.fog;
    this.scene.background = th.background ? new THREE.Color(th.background) : null;
    this.scene.environment = this.world.envTex;
    this.hemi.color.setHex(th.hemi[0]); this.hemi.groundColor.setHex(th.hemi[1]); this.hemi.intensity = th.hemi[2];
    this.moon.color.setHex(th.moon.color); this.moon.intensity = th.moon.intensity;
    this.moon.visible = th.moon.intensity > 0;
    this.moonDir = new THREE.Vector3(...th.moon.dir).normalize();
    this.exposure = th.exposure;
    this.renderer.toneMappingExposure = th.exposure;
    this.smoke.setTint(th.smokeTint);
    this.marks.clear(); this.smoke.clear();
    if (this.audio.ready) this.audio.setAmbient(def.id); else this.audio.pendingAmb = def.id;
    this.placeCar(4);
    // first frame compiles shaders; do it now rather than mid-drive
    try { this.renderer.compile(this.scene, this.camera); } catch (e) { /* compile is a hint */ }
  }

  placeCar(s, speed = 0) {
    const p = this.track.at(s, 0);
    this.car.reset(p.x, p.z, p.heading, p.y, speed);
    this.car.hint = -1;
    this.car.post(this.track);
    this.car.savePrev();
    this.marks.last = [null, null, null, null];
  }

  // ------------------------------------------------------------------ settings
  setSetting(k, v) {
    const st = this.save.settings;
    st[k] = v;
    save(this.save);
    if (k === 'quality') this.applyQuality();
    else if (k === 'camera') { this.chase.setPreset(v); $('pauseCam').textContent = CAMERAS.find((c) => c.id === v).name; }
    else if (['master', 'engine', 'fx', 'music', 'muted'].includes(k)) this.applyVolumes();
    else if (k === 'units') this.ui.units = v;
    else if (k === 'assist') this.car.assist = v ? 1 : 0;
    else if (k === 'touch') this.updateTouch();
  }

  applyQuality() {
    const nq = this.pickQuality();
    if (nq === this.q) return;
    this.q = nq;
    this.post.setQuality(nq);
    this.applyShadows();
    this.resScale = 1;
    this.resize();
    const note = document.getElementById('qNote');
    if (note) note.textContent = `Now drawing at ${['Low', 'Medium', 'High', 'Ultra'][nq]}. Scenery detail updates on the next track load.`;
  }

  applyVolumes() {
    const s = this.save.settings;
    this.audio.setVolumes({ master: s.master, engine: s.engine, fx: s.fx, music: s.music, muted: s.muted });
  }

  updateTouch() {
    const t = this.save.settings.touch;
    this.touchMode = t === 'on' || (t === 'auto' && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window));
    document.body.classList.toggle('touch', this.touchMode);
    $('touch').hidden = !this.touchMode;
    this.ui.menuInfo();
  }

  setCar(k, v) {
    this.save.car[k] = v;
    save(this.save);
    this.model.setLook(this.save.car);
    this.car.setTune(this.save.car);
    this.ui.garageStats();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const dpr = devicePixelRatio || 1;
    const base = [Math.min(dpr, 1), Math.min(dpr, 1.5), Math.min(dpr, 2), Math.min(dpr, 2.5)][this.q];
    this.renderer.setPixelRatio(Math.max(0.5, base * this.resScale));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.post.resize();
  }

  // ------------------------------------------------------------------ screens
  hideAll() { for (const id of ['menu', 'sheet', 'garage', 'hud', 'pause', 'results', 'intro']) this.ui.show(id, false); }

  fade(on) { $('fade').classList.toggle('on', on); }

  toMenu(first = false) {
    this.hideAll();
    this.state = 'menu';
    this.session = null;
    this.rival = null;
    this.removeExtraModels();
    this.ui.menuInfo();
    this.ui.show('menu');
    if (!this.scene.children.includes(this.model.group)) this.scene.add(this.model.group);
    this.bot = new Bot(this.track, { drift: true, pace: 0.82 });
    if (!first) this.placeCar(4, 14);
    else this.placeCar(4, 14);
    this.car.setTune(this.save.car);
    this.shot = 0; this.shotT = 0; this.camPos = null;
    this.model.headOn = 1;
    this.audio.setMusic(true);
  }

  action(a, el) {
    switch (a) {
      case 'start': this.startRace(); break;
      case 'garage': this.enterGarage(); break;
      case 'tracks': case 'modes': case 'settings': this.ui.openSheet(a); break;
      case 'close': this.ui.show('sheet', false); this.ui.menuInfo(); break;
      case 'pick-track': this.pickTrack(el.dataset.id); break;
      case 'pick-mode':
        this.save.mode = el.dataset.id; save(this.save);
        document.querySelectorAll('[data-act=pick-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
        this.ui.menuInfo();
        break;
      case 'garage-back': this.exitGarage(); break;
      case 'garage-drive': this.exitGarage(); this.startRace(); break;
      case 'pause': this.pause(); break;
      case 'resume': this.resume(); break;
      case 'restart': this.startRace(); break;
      case 'learn': if (this.state === 'paused') this.finishRun(false); this.startRace(true); break;
      case 'camera': this.cycleCamera(); break;
      case 'to-garage': this.finishRun(false); this.enterGarage(); break;
      case 'quit': this.finishRun(false); this.toMenu(); break;
      default: break;
    }
  }

  async pickTrack(id) {
    document.querySelectorAll('[data-act=pick-track]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    if (id === this.save.track) return;
    this.save.track = id; save(this.save);
    this.ui.menuInfo();
    this.fade(true);
    await new Promise((r) => setTimeout(r, 450));
    await this.loadTrack(id);
    if (this.state === 'menu') { this.bot = new Bot(this.track, { drift: true, pace: 0.82 }); this.placeCar(4, 14); this.camPos = null; }
    this.fade(false);
  }

  cycleCamera() {
    const i = CAMERAS.findIndex((c) => c.id === this.save.settings.camera);
    this.setSetting('camera', CAMERAS[(i + 1) % CAMERAS.length].id);
    if (this.state === 'race') this.ui.big(CAMERAS.find((c) => c.id === this.save.settings.camera).name.toUpperCase());
  }

  enterGarage() {
    this.hideAll();
    this.state = 'garage';
    this.removeExtraModels();
    this.garage.scene.add(this.model.group);
    this.model.group.position.set(0, 0, 0);
    this.model.headOn = 1;
    this.ui.show('garage');
    this.ui.garageTab('paint');
    this.garage.view('paint');
    this.model.headOn = 0.45;
    if (this.post.bloom) this.post.bloom.strength = 0.32;
    this.audio.silenceCar();
  }

  exitGarage() {
    this.scene.add(this.model.group);
    if (this.post.bloom) this.post.bloom.strength = 0.62;
    this.car.setTune(this.save.car);
    this.toMenu();
  }

  bindGarageInput() {
    const cv = $('view');
    let drag = null;
    cv.addEventListener('pointerdown', (e) => { if (this.state === 'garage') { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener('pointermove', (e) => { if (drag && this.state === 'garage') { this.garage.drag(e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; } });
    const end = () => { drag = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => { if (this.state === 'garage') { e.preventDefault(); this.garage.zoom(e.deltaY > 0 ? 1.08 : 0.93); } }, { passive: false });
  }

  removeExtraModels() {
    if (this.rivalModel) { this.scene.remove(this.rivalModel.group); }
    if (this.ghostModel) { this.scene.remove(this.ghostModel.group); }
  }

  // ------------------------------------------------------------------ race flow
  async startRace(learn = false) {
    this.audio.init();
    this.hideAll();
    if (this.track.def.id !== this.save.track) { this.fade(true); await this.loadTrack(this.save.track); }
    this.fade(true);
    await new Promise((r) => setTimeout(r, 380));
    const mode = modeById(this.save.mode);
    const rec = record(this.save, this.save.track, mode.id);
    this.session = new Session(this.track, mode.id, rec);
    this.car.setTune(this.save.car);
    this.car.assist = this.save.settings.assist ? 1 : 0;
    this.placeCar(mode.laps ? this.track.length - 70 : 6);
    this.removeExtraModels();
    this.rival = null;
    if (mode.rival) {
      this.rival = new Rival();
      this.rival.start(this.track, mode.laps ? this.track.length - 70 : 6, 12);
      if (!this.rivalModel) this.rivalModel = new CarModel({ paint: this.save.car.paint === 'white' ? 'black' : 'white', rim: 'dish', rimColor: 'bronze', wheelSize: 18 }, this.q);
      this.scene.add(this.rivalModel.group);
    }
    this.ghost = null;
    if (mode.laps) {
      this.ghost = this.loadGhost(this.track.def.id);
      this.ghostRec = [];
      if (!this.ghostModel) this.ghostModel = makeGhost(this.q);
      this.scene.add(this.ghostModel.group);
      this.ghostModel.group.visible = false;
    }
    this.marks.clear(); this.smoke.clear();
    this.chase.snap(this.car);
    this.ui.hudStart(this.session, this.track.def, this.save.settings.units);
    this.ui.show('hud');
    this.state = 'intro';
    this.introT = 0;
    this.countN = 4;
    this.model.headOn = 0;
    this.endT = 0;
    this.acc = 0;
    this.fade(false);
    this.audio.event('start');
    this.slideT = 0;
    startTutorial(this, learn);
  }

  pause() {
    if (!['race', 'count', 'intro'].includes(this.state)) return;
    this.prevState = this.state;
    this.state = 'paused';
    this.ui.show('pause');
    $('pauseCam').textContent = CAMERAS.find((c) => c.id === this.save.settings.camera).name;
    this.audio.silenceCar();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.ui.show('pause', false); this.ui.show('sheet', false);
    this.state = this.prevState || 'race';
    this.last = performance.now();
  }

  /** Save records for the run. complete: the session reached its end. Returns whether a record fell. */
  finishRun(complete) {
    const s = this.session;
    if (!s) return false;
    if (!s.done && s.mode.score) s.score.bank();
    const rec = record(this.save, this.track.def.id, s.mode.id);
    let pb = false;
    if (s.mode.score && (complete || !s.mode.time)) {
      if (s.score.total > rec.best) { rec.best = Math.round(s.score.total); pb = true; }
      rec.bestChain = Math.max(rec.bestChain || 0, Math.round(s.score.best));
    }
    if (s.mode.laps && s.bestLap && (!rec.lap || s.bestLap < rec.lap - 1e-6)) { rec.lap = s.bestLap; rec.sectors = s.bestSectors; pb = true; }
    if (complete && s.mode.time) rec.stars = Math.max(rec.stars || 0, s.medal());
    rec.runs = (rec.runs || 0) + 1;
    this.save.stats.totalScore += Math.round(s.score.total);
    this.save.stats.longest = Math.max(this.save.stats.longest, s.longest);
    this.save.stats.runs++;
    save(this.save);
    this.session = null;
    return pb;
  }

  loadGhost(id) {
    if (this.ghosts[id]) return this.ghosts[id];
    try { const g = JSON.parse(localStorage.getItem(GHOST_KEY + id) || 'null'); if (Array.isArray(g) && g.length > 10) { this.ghosts[id] = g; return g; } } catch (e) { /* none */ }
    return null;
  }

  saveGhost(id, g) {
    this.ghosts[id] = g;
    try { localStorage.setItem(GHOST_KEY + id, JSON.stringify(g)); } catch (e) { /* too big or blocked: keep in memory */ }
  }

  // ------------------------------------------------------------------ frame
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (!(dt > 0)) dt = 1 / 60;
    dt = Math.min(dt, 0.1);
    try {
      this.tick(dt);
    } catch (e) {
      console.error(e);
      if (!this.errShown) { this.errShown = true; this.ui.toast(`Something went wrong: ${e.message}. Your progress is saved; reload to keep driving.`); }
    }
  }

  tick(dt) {
    this.time += dt;
    this.monitor(dt);
    const inp = this.input.update(dt);
    for (const e of this.input.takeEdges()) {
      if (e === 'pause') { if (this.state === 'paused') this.resume(); else if (this.state === 'race' || this.state === 'count') this.pause(); else if (!$('sheet').hidden) this.ui.show('sheet', false); }
      else if (e === 'reset' && this.state === 'race') this.resetCar();
      else if (e === 'mute') { this.setSetting('muted', !this.save.settings.muted); this.ui.toast(this.save.settings.muted ? 'Sound off (M)' : 'Sound on (M)', true, 1500); }
      else if (e === 'camera' && (this.state === 'race' || this.state === 'count')) this.cycleCamera();
      else if (e === 'enter' && this.state === 'menu' && $('sheet').hidden) this.startRace();
    }

    if (this.state === 'garage') {
      this.garage.update(dt, this.model, this.camera.aspect);
      this.renderer.toneMappingExposure = 1.0;
      this.post.renderPassScene(this.garage.scene, this.garage.camera);
      this.post.render(dt, this.time, 0);
      return;
    }
    this.post.renderPassScene(this.scene, this.camera);
    this.renderer.toneMappingExposure = this.exposure;

    // physics
    if (this.state !== 'paused' && this.state !== 'results') {
      this.acc += dt;
      let n = 0;
      while (this.acc >= DT && n < 12) { this.physics(inp); this.acc -= DT; n++; }
      if (n >= 12) this.acc = 0;
    }
    const alpha = this.state === 'paused' || this.state === 'results' ? 1 : this.acc / DT;
    const rs = this.renderState(this.car, alpha);
    this.model.update(rs, dt);
    if (this.rival && this.rivalModel) {
      const R = this.rival, S = R.state, P = R.prev;
      this.rivalModel.update({ ...S, x: lerp(P.x, S.x, alpha), z: lerp(P.z, S.z, alpha), y: lerp(P.y, S.y, alpha), heading: P.heading + wrapAngle(S.heading - P.heading) * alpha }, dt);
    }
    this.updateGhost();

    // states
    if (this.state === 'menu') this.menuCamera(dt, rs);
    else {
      if (this.state === 'intro') this.intro(dt, rs);
      else this.chase.update(rs, this.state === 'paused' || this.state === 'results' ? 0 : dt);
    }
    if (this.state === 'count') {
      this.countT += dt;
      if (this.countT >= 1) {
        this.countT -= 1; this.countN--;
        if (this.countN > 0) { this.ui.countdown(String(this.countN), this.session.mode.name.toUpperCase()); this.audio.ui('beep'); }
        else { this.state = 'race'; this.ui.countdown('GO', ''); this.audio.ui('go'); setTimeout(() => this.ui.show('intro', false), 800); }
      }
    }
    if (this.state === 'race' || this.state === 'count') {
      this.ui.hud(this.car, this.session, this.rival ? this.rival.gap : null);
    }
    if (this.state === 'race' && this.session && this.session.done) {
      this.endT += dt;
      if (this.endT > 1.2) this.showResults();
    }
    this.effects(dt, rs);
    this.lightsFollow(rs);
    this.world.update(dt, this.time, this.camera, rs);
    // sound
    if (this.state === 'paused' || this.state === 'results') this.audio.silenceCar();
    else {
      const c = this.car;
      this.audio.update({
        rpm: c.rpm, throttle: c.throttle, boost: c.boost, speed: c.speed, slip: c.slipR, slipF: c.slipF,
        scrape: c.wall ? Math.abs(c.wall.vt || 0) : 0, tunnel: this.track.def.id === 'underground' || this.track.inTunnel(c.s || 0),
        limiter: c.limiter, engineOn: this.state !== 'intro' || this.introT > 0.9,
      }, dt);
      if (this.audio.popped) this.flames.pop(this.car.rpm > 6000);
    }
    const speedK = this.state === 'race' ? clamp((this.car.speed - 25) / 45, 0, 1) : 0;
    this.post.render(dt, this.time, speedK * 0.8, this.flash || 0);
    if (this.rival && (this.state === 'race' || this.state === 'count')) this.renderMirror(rs);
    this.flash = Math.max(0, (this.flash || 0) - dt * 2);
  }

  /** Tandem: a rear-view mirror drawn straight into the box at the top of the screen. */
  renderMirror(rs) {
    const el = $('mirror');
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    if (!this.mirrorCam) this.mirrorCam = new THREE.PerspectiveCamera(42, 3.2, 0.3, 600);
    const m = this.mirrorCam;
    const fx = Math.sin(rs.heading), fz = Math.cos(rs.heading);
    m.position.set(rs.x + fx * 0.3, rs.y + 1.35, rs.z + fz * 0.3);
    m.lookAt(rs.x - fx * 20, rs.y + 0.6, rs.z - fz * 20);
    m.aspect = r.width / r.height; m.updateProjectionMatrix();
    const R = this.renderer, H = innerHeight;
    this.model.group.visible = false;
    R.setRenderTarget(null);
    R.setScissorTest(true);
    R.setViewport(r.left, H - r.bottom, r.width, r.height);
    R.setScissor(r.left, H - r.bottom, r.width, r.height);
    R.render(this.scene, m);
    R.setScissorTest(false);
    R.setViewport(0, 0, innerWidth, innerHeight);
    this.model.group.visible = true;
  }

  renderState(c, a) {
    const p = c.prev, o = this._rs || (this._rs = {});
    o.x = lerp(p.x, c.x, a); o.z = lerp(p.z, c.z, a); o.y = lerp(p.y, c.y, a);
    o.heading = p.heading + wrapAngle(c.heading - p.heading) * a;
    o.vx = c.vx; o.vz = c.vz; o.u = c.u; o.beta = c.beta;
    o.pitch = c.pitch; o.roll = c.roll; o.heave = c.heave; o.delta = c.delta;
    o.spinF = c.spinF; o.spinR = c.spinR; o.brake = Math.max(c.brake, c.hand > 0.5 ? 0 : 0); o.reversing = c.reversing;
    o.slope = Math.atan(c.trackSlopeF || 0);
    return o;
  }

  physics(inp) {
    const c = this.car;
    let ctl;
    if (this.state === 'menu') {
      ctl = this.bot.control(c, this._botIn || (this._botIn = {}));
      // un-stick the robot if it ever stalls against a wall
      if (c.speed < 2) { this.stuckT = (this.stuckT || 0) + DT; if (this.stuckT > 3) { this.placeCar((c.s || 0) + 10, 12); this.stuckT = 0; } } else this.stuckT = 0;
    } else if (this.state === 'intro') ctl = { throttle: 0, brake: 1, hand: 1, steer: 0 };
    else if (this.state === 'count') ctl = { throttle: inp.throttle, brake: 1, hand: 1, steer: inp.steer };
    else if (this.state === 'race') {
      ctl = this.session && this.session.done ? { throttle: 0, brake: 0.4, steer: 0 } : inp;
    } else return;
    c.step(ctl, this.track);
    if (this.state === 'race' && c.u > 0 && c.kmh > 25 && Math.abs(c.beta) > 0.21) this.slideT += DT;
    // car events -> sound
    for (const e of c.events) {
      if (e === 'shift') { this.audio.event('shift'); if (c.throttle > 0.7 && Math.random() < 0.5) this.flames.pop(false); }
      else if (e === 'clutch') this.audio.event('clutch');
      else if (e === 'kick') { this.audio.event('kick'); this.chase.fovKick = 2.5; }
    }
    if (ctl.hand > 0.5 && !this.handWas && c.speed > 3) this.audio.event('handbrake');
    this.handWas = ctl.hand > 0.5;
    // walls
    this.hitT -= DT;
    if (c.wall) {
      const w = c.wall;
      if (w.impact > 1.2 && this.hitT <= 0) {
        this.hitT = 0.18;
        this.audio.event('impact', w.impact);
        this.chase.shake(clamp(w.impact / 8, 0.15, 1));
        this.sparks.burst(w.x, c.y + 0.35, w.z, w.nx, w.nz, c.vx, c.vz, w.impact);
        if (w.impact > 6) this.flash = 0.12;
        if (navigator.vibrate && this.touchMode) navigator.vibrate(Math.min(60, w.impact * 6));
      } else if (Math.abs(w.vt || 0) > 3 && Math.random() < 0.5) {
        this.sparks.burst(w.x, c.y + 0.3, w.z, w.nx, w.nz, c.vx, c.vz, 1);
        this.chase.shake(0.03);
      }
    }
    if (this.rival && (this.state === 'race' || this.state === 'count')) {
      if (this.state === 'race') this.rival.record(c, DT);
      this.rival.step(c, DT, this.time);
      // contact: the rival is a ghost for physics, but touching breaks the tandem chain
      const dx = this.rival.state.x - c.x, dz = this.rival.state.z - c.z;
      if (dx * dx + dz * dz < 3.2 * 3.2 && this.state === 'race' && c.speed > 5) { if (!this.touchedRival) { this.session.score.lose('CONTACT'); this.touchedRival = true; } } else this.touchedRival = false;
    }
    if (this.state === 'race' && this.session && !this.session.done) {
      const S = this.session;
      S.update(c, DT, this.rival ? this.rival.gap : null, this.rival ? Math.abs(this.rival.state.beta) > 0.2 : false);
      for (const e of S.events) this.onEvent(e);
      S.events.length = 0;
      if (S.mode.laps) this.recordGhost();
    }
  }

  onEvent(e) {
    this.ui.feed(e);
    let lapRec = null;
    if (e.type === 'lap' || e.type === 'lapstart') { lapRec = this.ghostRec; this.ghostRec = []; this.ghostT = 0; }
    if (e.type === 'bonus') this.audio.ui('bonus');
    else if (e.type === 'bank') this.audio.ui('bank');
    else if (e.type === 'lose') { this.audio.ui('lose'); }
    else if (e.type === 'lap') { this.audio.ui('lap'); if (e.pb) { this.ui.big('NEW BEST LAP'); if (lapRec && lapRec.length > 10) { this.saveGhost(this.track.def.id, lapRec); this.ghost = lapRec; } } }
    else if (e.type === 'lapstart') { this.ui.big('GO'); this.audio.ui('go'); }
    else if (e.type === 'tandem') this.audio.ui('bonus');
    if (e.type === 'bonus' && e.text === 'PERFECT CORNER') this.ui.big('PERFECT CORNER');
  }

  recordGhost() {
    const S = this.session, c = this.car;
    if (!S.started) return;
    this.ghostT = (this.ghostT || 0) + DT;
    if (this.ghostT >= 0.05 || !this.ghostRec.length) {
      this.ghostT = 0;
      this.ghostRec.push([+S.lapTime.toFixed(3), +c.x.toFixed(2), +c.z.toFixed(2), +c.y.toFixed(2), +c.heading.toFixed(3)]);
    }
  }

  updateGhost() {
    const gm = this.ghostModel, g = this.ghost, S = this.session;
    if (!gm || !g || g.length < 2 || !S || !S.mode.laps || !S.started) { if (gm) gm.group.visible = false; return; }
    const t = S.lapTime;
    let lo = 0, hi = g.length - 1;
    if (t > g[hi][0]) { gm.group.visible = false; return; }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g[m][0] <= t) lo = m; else hi = m; }
    const a = g[lo], b = g[hi], k = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1);
    gm.update({ x: lerp(a[1], b[1], k), z: lerp(a[2], b[2], k), y: lerp(a[3], b[3], k), heading: a[4] + wrapAngle(b[4] - a[4]) * k, spinF: t * 40, spinR: t * 40, delta: 0, slope: 0 }, 0.016);
    const dx = gm.group.position.x - this.car.x, dz = gm.group.position.z - this.car.z;
    gm.group.visible = dx * dx + dz * dz > 4;
  }

  resetCar() {
    const c = this.car;
    const back = c.speed < 3 ? 0 : 0;
    this.placeCar((c.s || 0) - back);
    if (this.session) this.session.onReset();
    this.chase.snap(this.car);
    this.ui.big('RESET');
  }

  intro(dt, rs) {
    this.introT += dt;
    const t = this.introT;
    // engine start: lights flicker on, then a camera sweep from the front to the chase view
    this.model.headOn = t < 0.35 ? 0 : t < 0.5 ? (Math.sin(t * 90) > 0 ? 1 : 0.2) : 1;
    const k = clamp((t - 0.2) / 1.8, 0, 1);
    const e = k * k * (3 - 2 * k);
    const fx = Math.sin(rs.heading), fz = Math.cos(rs.heading);
    const lx = fz, lz = -fx;
    const ang = lerp(0.9, 0, e);
    const from = new THREE.Vector3(rs.x + fx * 6.5 + lx * 3.2, rs.y + 1.1, rs.z + fz * 6.5 + lz * 3.2);
    this.chase.update(rs, dt, true);
    const to = this.camera.position.clone();
    this.camera.position.lerpVectors(from, to, e);
    this.camera.position.y += Math.sin(ang) * 0.4;
    this.camera.lookAt(rs.x, rs.y + 0.7, rs.z);
    if (t > 2.1) {
      if (this.session.mode.countdown) { this.state = 'count'; this.countT = 0; this.countN = 3; this.ui.countdown('3', this.session.mode.name.toUpperCase()); this.audio.ui('beep'); }
      else { this.state = 'race'; this.ui.countdown('GO', ''); this.audio.ui('go'); setTimeout(() => this.ui.show('intro', false), 800); }
    }
  }

  monitor(dt) {
    // adaptive resolution and automatic quality step-down
    this.fpsT += dt; this.fpsN++;
    if (this.fpsT >= 1) {
      const fps = this.fpsN / this.fpsT;
      this.fpsT = 0; this.fpsN = 0;
      this.fps = fps;
      const busy = this.state === 'race' || this.state === 'menu' || this.state === 'count';
      if (!busy || document.hidden) return;
      let changed = false;
      if (fps < 45 && this.resScale > 0.6) { this.resScale = Math.max(0.6, this.resScale - 0.1); changed = true; }
      else if (fps > 58 && this.resScale < 1) { this.resScale = Math.min(1, this.resScale + 0.05); changed = true; }
      if (changed) this.resize();
      this.slowT = fps < 32 && this.resScale <= 0.6 ? this.slowT + 1 : 0;
      if (this.slowT >= 3 && this.save.settings.quality === 'auto' && this.q > 0) {
        this.q--; this.slowT = 0; this.resScale = 0.85;
        this.post.setQuality(this.q); this.applyShadows(); this.resize();
        this.ui.toast(`Graphics lowered to ${['Low', 'Medium', 'High', 'Ultra'][this.q]} to keep it smooth.`, true, 2500);
      }
    }
  }

  menuCamera(dt, rs) {
    this.shotT += dt;
    const shots = [7, 6, 6, 7];
    if (this.shotT > shots[this.shot]) { this.shotT = 0; this.shot = (this.shot + 1) % shots.length; this.camPos = null; }
    const fx = Math.sin(rs.heading), fz = Math.cos(rs.heading), lx = fz, lz = -fx;
    const t = this.shotT;
    let px, py, pz, look = [rs.x, rs.y + 0.7, rs.z];
    const sp = Math.hypot(rs.vx, rs.vz) || 1;
    const vx = rs.vx / sp, vz = rs.vz / sp;
    if (this.shot === 0) { const a = rs.heading + 2.4 + t * 0.22; px = rs.x + Math.sin(a) * 7.5; pz = rs.z + Math.cos(a) * 7.5; py = rs.y + 1.4; }
    else if (this.shot === 1) { px = rs.x + vx * 10 + lx * 3; pz = rs.z + vz * 10 + lz * 3; py = rs.y + 0.7; }
    else if (this.shot === 2) { px = rs.x + lx * 6.5 - vx * 1.5; pz = rs.z + lz * 6.5 - vz * 1.5; py = rs.y + 1.0; look = [rs.x + vx * 2, rs.y + 0.6, rs.z + vz * 2]; }
    else { px = rs.x - vx * 12 + lx * 2; pz = rs.z - vz * 12 + lz * 2; py = rs.y + 4.2; look = [rs.x + vx * 6, rs.y + 0.5, rs.z + vz * 6]; }
    if (!this.camPos) this.camPos = new THREE.Vector3(px, py, pz);
    this.camPos.x = damp(this.camPos.x, px, 5, dt); this.camPos.y = damp(this.camPos.y, py, 5, dt); this.camPos.z = damp(this.camPos.z, pz, 5, dt);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(look[0], look[1], look[2]);
    if (this.camera.fov !== 48) { this.camera.fov = 48; this.camera.updateProjectionMatrix(); }
    // keep the chase camera ready for the start
    this.chase.snap(this.car);
  }

  showResults() {
    const S = this.session;
    const def = this.track.def;
    const pb = this.finishRun(true);
    const rec = record(this.save, def.id, S.mode.id);
    this.state = 'results';
    this.ui.results(S, def, rec, pb);
    this.audio.ui(S.medal() >= 1 || pb ? 'win' : 'lap');
  }

  effects(dt, rs) {
    const c = this.car;
    const live = this.state !== 'paused' && this.state !== 'results';
    this.marks.update(this.time);
    if (live) {
      const fx = Math.sin(c.heading), fz = Math.cos(c.heading), lx = fz, lz = -fx;
      const y = c.y + 0.06;
      const sl = c.slipR, sf = c.slipF;
      const rearA = c.speed > 2 ? clamp((sl - 1.1) / 3.2, 0, 1) : 0;
      const lockA = c.hand > 0.5 && c.speed > 3 ? 0.7 : 0;
      const frontA = c.speed > 4 ? clamp((sf - 1.8) / 4, 0, 0.6) : 0;
      const ra = Math.max(rearA, lockA);
      for (let k = 0; k < 4; k++) {
        const front = k < 2, side = k % 2 ? -1 : 1;
        const along = front ? 1.22 : -1.33;
        const px = c.x + fx * along + lx * side * 0.79, pz = c.z + fz * along + lz * side * 0.79;
        this.marks.point(k, px, y, pz, front ? frontA : ra, this.time);
      }
      // smoke from the rear tyres
      const smokeK = c.speed > 3 ? clamp((sl - 1.6) / 5, 0, 1) : 0;
      const rate = smokeK * [18, 30, 48, 64][this.q];
      this.smokeAcc = (this.smokeAcc || 0) + rate * dt;
      while (this.smokeAcc >= 1) {
        this.smokeAcc -= 1;
        for (const side of [1, -1]) {
          const px = c.x - fx * 1.5 + lx * side * 0.82, pz = c.z - fz * 1.5 + lz * side * 0.82;
          const big = Math.random() < 0.3;
          // the spinning tyre throws smoke backward relative to the road
          const kick = (c.omega * c.R - c.u) * 0.12;
          this.smoke.emit(px + (Math.random() - 0.5) * 0.4, c.y + 0.3, pz + (Math.random() - 0.5) * 0.4,
            c.vx * 0.25 - fx * kick + (Math.random() - 0.5) * 1.5, 0.4 + Math.random() * 0.6, c.vz * 0.25 - fz * kick + (Math.random() - 0.5) * 1.5,
            big ? 1.6 : 0.9, big ? 3.6 + Math.random() * 1.5 : 1.6 + Math.random(), big ? 0.22 * smokeK + 0.05 : 0.5 * smokeK + 0.12, big ? 3.2 : 2.2, 0.9 + Math.random() * 0.25);
        }
      }
      // rival smoke and marks
      if (this.rival) {
        const S = this.rival.state;
        if (S.slip > 1.4 && S.speed > 4) {
          const hx = Math.sin(S.heading), hz = Math.cos(S.heading);
          for (const side of [1, -1]) {
            if (Math.random() < dt * 22 * (this.q + 1) / 3) this.smoke.emit(S.x - hx * 1.5 + hz * side * 0.82, S.y + 0.3, S.z - hz * 1.5 - hx * side * 0.82, S.vx * 0.2, 0.5, S.vz * 0.2, 1.0, 2.2, 0.35, 2.4);
          }
        }
      }
    }
    this.smoke.update(live ? dt : 0);
    this.sparks.floor = c.y + 0.05;
    this.sparks.update(live ? dt : 0);
    this.lines.update(dt, this.camera, c.vx, 0, c.vz, this.state === 'race' ? c.speed : 0, this.q >= 1 ? 1 : 0);
    this.flames.update(dt);
  }

  lightsFollow(rs) {
    const fx = Math.sin(rs.heading), fz = Math.cos(rs.heading);
    this.head.position.set(rs.x + fx * 2.1, rs.y + 0.68, rs.z + fz * 2.1);
    this.head.target.position.set(rs.x + fx * 30, rs.y - 0.5, rs.z + fz * 30);
    this.head.intensity = 140 * this.model.headOn;
    this.tail.position.set(rs.x - fx * 3.6, rs.y + 0.35, rs.z - fz * 3.6);
    this.tail.intensity = 0.6 + this.model.brakeGlow * 2.6;
    if (this.moonDir) {
      this.moon.position.set(rs.x + this.moonDir.x * 60, rs.y + this.moonDir.y * 60, rs.z + this.moonDir.z * 60);
      this.moon.target.position.set(rs.x, rs.y, rs.z);
    }
  }
}

/** Translucent cyan ghost car for time attack. */
function makeGhost(q) {
  const m = new CarModel({ paint: 'white', rim: 'five', rimColor: 'white', wheelSize: 18 }, q);
  const mat = new THREE.MeshBasicMaterial({ color: 0x3df2ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending });
  m.group.traverse((o) => { if (o.isMesh || o.isSprite) { o.material = mat; o.castShadow = false; } });
  m.update = ((orig) => (s, dt) => { orig.call(m, s, dt); for (const b of m.beams) b.visible = false; })(m.update);
  return m;
}

// Post needs to switch between the track scene and the garage scene.
Post.prototype.renderPassScene = function (scene, camera) {
  if (this.composer) { const rp = this.composer.passes[0]; rp.scene = scene; rp.camera = camera; }
  this.scene = scene; this.camera = camera;
};

const game = new Game();
window.__slipstream = game;
addEventListener('error', (e) => game.ui && game.ui.toast(`Something went wrong: ${e.message || 'unknown error'}`));
addEventListener('unhandledrejection', (e) => game.ui && game.ui.toast(`Something went wrong: ${(e.reason && e.reason.message) || e.reason}`));
game.boot().catch((e) => { console.error(e); const m = document.getElementById('bootMsg'); if (m) m.textContent = `Could not start: ${e.message}`; });
