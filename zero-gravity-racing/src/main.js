// Zero Gravity Racing: boot, game loop, states (menu / countdown / race / finished / paused), camera and effects wiring.
import * as THREE from './three.js';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js';
import { buildTrackData, TRACKS } from './track/data.js';
import { buildTrackMesh } from './track/mesh.js';
import { buildSpace, SUN_DIR } from './world/space.js';
import { Ship, ENGINES, PAINTS } from './ships/ship.js';
import { Trails, Particles, Streaks } from './fx/fx.js';
import { Sim, TUNE, DIFFICULTY, DIFF_ORDER } from './game/sim.js';
import { GameAudio } from './core/audio.js';
import { Input } from './core/input.js';
import { load, store, addTime } from './core/save.js';
import { Hud, LAP_CHOICES } from './ui/hud.js';
import { Board, boardKey } from './core/board.js';
import { clamp, damp, fmtTime } from './core/util.js';

const VERSION = '0.3.0';
const QUALITY = {
  low: { pr: 1, post: false, blur: false, msaa: 0, sky: 1024, stars: 3500, giants: 10, giantDetail: 14, mediumDetail: 4, medium: 90, small: 200, far: 120 },
  medium: { pr: 1.5, post: true, blur: false, msaa: 0, sky: 2048, stars: 5000, giants: 13, giantDetail: 18, mediumDetail: 4, medium: 130, small: 280, far: 180 },
  high: { pr: 2, post: true, blur: true, msaa: 4, sky: 2048, stars: 8000, giants: 18, giantDetail: 30, mediumDetail: 7, medium: 190, small: 420, far: 260 },
};
const RadialBlur = {
  uniforms: { tDiffuse: { value: null }, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.4) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmount; uniform vec2 uCenter; varying vec2 vUv;
    void main(){ vec2 dir = vUv - uCenter; float edge = smoothstep(0.1, 0.75, length(dir)); vec4 c = vec4(0.0); float tot = 0.0;
      for (int i = 0; i < 12; i++){ float t = float(i) / 11.0; float w = 1.0 - t * 0.6; c += texture2D(tDiffuse, vUv - dir * uAmount * t * edge) * w; tot += w; }
      gl_FragColor = c / tot; }`,
};

const canvas = document.getElementById('view');
const params = new URLSearchParams(location.search);
const touchDevice = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // less shake and no speed blur for players who ask for it
const G = { state: 'boot', prev: 'menu', mode: 'race', time: 0, countT: 0, countN: 0, finT: 0, resultsShown: false, wrongT: 0, topSpeed: 0, shipView: false, fireT: 0, laps: 3, level: 'normal' };
// Automatic resolution: the picture gets a little sharper or softer to keep the game smooth (see frame()).
const perf = { t: 0, frames: 0, scale: touchDevice ? 0.85 : 1, min: 0.55, lock: false, lastFps: 0, good: 0 };
let save, renderer, scene, camera, composer = null, bloom, blurPass, td, sim, trackMesh, space, hud, quality, Q, sun, hemi;
const board = new Board();
const audio = new GameAudio(), input = new Input();
const ships = [];
let trails, particles, streaks, engineLight;

// Scratch vectors
const P = new THREE.Vector3(), T = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3();
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), back = new THREE.Vector3(), pos = new THREE.Vector3();
const nozL = new THREE.Vector3(), nozR = new THREE.Vector3(), tmp = new THREE.Vector3(), look = new THREE.Vector3();
const shipPos = new THREE.Vector3(), shipN = new THREE.Vector3(0, 1, 0), shipFwd = new THREE.Vector3(1, 0, 0), shipRight = new THREE.Vector3(0, 0, 1);
const cam = { mode: 'orbit', blend: 1, from: new THREE.Vector3(), fromQ: new THREE.Quaternion(), toQ: new THREE.Quaternion(), d: 0, ang: 0, bv: 0, roll: 0, orbit: 2.55, shake: 0, prev: new THREE.Vector3(), vel: new THREE.Vector3(), drag: null };

function fail(text) {
  const t = document.getElementById('loadTxt'), bar = document.querySelector('#loading .bar');
  if (t) t.textContent = text;
  if (bar) bar.hidden = true;
}

async function boot() {
  save = load();
  const touch = touchDevice;
  if (!QUALITY[save.settings.quality]) save.settings.quality = touch ? 'medium' : 'high';
  if (save.settings.autoGas == null) save.settings.autoGas = touch;
  if (QUALITY[params.get('q')]) save.settings.quality = params.get('q');
  if (!TRACKS.some((t) => t.id === save.settings.track)) save.settings.track = 'highway';
  if (!DIFFICULTY[save.settings.difficulty]) save.settings.difficulty = 'normal';
  if (!LAP_CHOICES.includes(save.settings.laps)) save.settings.laps = 3;
  quality = save.settings.quality; Q = QUALITY[quality];
  try { await Promise.race([document.fonts.load('800 40px Oxanium'), new Promise((r) => setTimeout(r, 1200))]); } catch (e) { /* fall back to system font */ }

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { fail('This device cannot show 3D graphics, so the game cannot run here.'); return; }
  const canFloat = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  if (!canFloat && Q.post) { quality = save.settings.quality = 'low'; Q = QUALITY.low; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, false);

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1c46, 0.00017);
  camera = new THREE.PerspectiveCamera(68, 1, 0.6, 60000);

  sun = new THREE.DirectionalLight(0xfff0dc, 1.3);
  hemi = new THREE.HemisphereLight(0x6f90ff, 0x0b0d1c, 0.95);
  scene.add(sun, hemi);
  loadTrack(save.settings.track);
  engineLight = new THREE.PointLight(0x4aa0ff, 0, 60, 1.7);
  scene.add(engineLight);

  for (let i = 0; i < 10; i++) {
    const ship = new Ship(i === 0 ? save.look : { design: i % 3, paint: (i * 3 + 1) % PAINTS.length, engine: i % ENGINES.length });
    ship.pw = 0.2; ship.bs = 0; ship.lean = 0; ship.fresh = true;
    ships.push(ship); scene.add(ship.group);
  }
  trails = new Trails(10); particles = new Particles(700); streaks = new Streaks(150);
  scene.add(trails.mesh, particles.points, streaks.lines);

  hud = new Hud({
    click: () => { audio.unlock(); audio.sfx('click'); },
    startRace, pause, resume, restart: () => startRace(G.mode), quit: toMenu,
    setSetting, setLook, sheetChanged,
  }, input, td, board, save);
  input.onMenuKey = (k) => {
    if (k === 'pause') { if (G.state === 'paused') resume(); else if (G.state === 'race' || G.state === 'countdown') pause(); else if (hud.sheet && hud.sheet !== 'results') hud.close(); }
    if (k === 'confirm' && G.state === 'menu' && !hud.sheet) { audio.unlock(); startRace('race'); }
  };
  applySettings();
  buildComposer();
  resize();
  toMenu();
  bindCanvas();
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (G.state === 'race' || G.state === 'countdown') pause(); else audio.setPaused(true); } else if (G.state !== 'paused') audio.setPaused(false);
  });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hud.toast('Graphics paused. Reload the page if the picture does not come back.', 6000); });
  let lastErr = 0;
  const onErr = () => { const n = performance.now(); if (n - lastErr > 10000) { lastErr = n; hud.toast('Something went wrong. If the game stops, reload the page.'); } };
  addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);

  update(0);
  try { renderer.compile(scene, camera); } catch (e) { /* compiles on first draw instead */ }
  render();
  window.__zgBooted = true;
  board.start();
  hud.loaded();
  last = performance.now();
  requestAnimationFrame(frame);
  window.__zg = { G, get camera() { return camera; }, get sim() { return sim; }, get td() { return td; }, board, perf, loadTrack, cam, save, ships, startRace, toMenu, pause, resume, step: (sec, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) update(dt); }, render, version: VERSION,
    stats: () => { renderer.info.autoReset = false; renderer.info.reset(); render(); const r = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; renderer.info.autoReset = true; return r; }, noAuto: params.has('q') };
}

// ---------- settings ----------
function applySettings() {
  const s = save.settings;
  audio.sound = s.sound; audio.music = s.music; audio.apply();
  input.autoGas = !!s.autoGas;
  hud.sync(save);
}
function setSetting(key, val) {
  save.settings[key] = val;
  if (key === 'quality' && val !== quality) {
    quality = val; Q = QUALITY[val]; perf.scale = 1; perf.lock = false; buildComposer(); resize();
    if (G.state === 'menu' || G.state === 'paused') switchTrack(td.id, true); // asteroid counts and detail depend on it
  }
  applySettings(); store(save);
  if (key === 'track') switchTrack(val);
  if (G.state === 'menu') {
    if (key === 'difficulty') { sim.reset({ mode: 'race', difficulty: val, laps: save.settings.laps }); freshShips(); }
    hud.showMenu(save);
  }
}

// ---------- tracks ----------
// Frees everything a track built (shapes, materials, pictures), so switching tracks does not eat memory.
function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) v.dispose(); }
      m.dispose();
    }
  });
}
function loadTrack(id, force) {
  if (td && td.id === id && trackMesh && !force) return;
  if (trackMesh) { scene.remove(trackMesh.group); disposeTree(trackMesh.group); }
  if (space) { scene.remove(space.group); disposeTree(space.group); space.dispose(); }
  td = buildTrackData(id);
  sim = new Sim(td);
  sim.reset({ mode: 'race', difficulty: save.settings.difficulty, laps: save.settings.laps });
  const th = td.def.theme;
  space = buildSpace(renderer, td, Q, th);
  scene.add(space.group);
  scene.background = space.background;
  scene.environment = space.env;
  scene.environmentIntensity = 0.95;
  scene.fog.color.set(th.fog); scene.fog.density = th.fogDensity;
  sun.position.copy(SUN_DIR).multiplyScalar(100); sun.color.set(th.sunColor);
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]);
  trackMesh = buildTrackMesh(td, { aniso: Math.min(renderer.capabilities.getMaxAnisotropy(), quality === 'low' ? 4 : 12) });
  scene.add(trackMesh.group);
  if (hud) hud.setTrack(td);
  if (ships.length) freshShips();
}
// Track picked on the menu: show the loading screen, then build it a moment later so the screen can paint first.
let switchT = 0;
function switchTrack(id, force) {
  clearTimeout(switchT);
  if (!force && td && td.id === id) return;
  const name = (TRACKS.find((t) => t.id === id) || TRACKS[0]).name;
  hud.loading('Building ' + name);
  switchT = setTimeout(() => {
    try { loadTrack(id, force); } catch (e) { console.error(e); hud.toast('That track could not be built. Try another one.'); }
    if (G.state === 'menu') setCam('orbit');
    try { renderer.compile(scene, camera); } catch (e) { /* compiles on first draw instead */ }
    hud.loaded();
  }, 380);
}
function setLook(key, idx) {
  save.look[key] = idx;
  ships[0].setLook(save.look);
  store(save); hud.sync(save);
}
function sheetChanged(name) {
  G.shipView = name === 'ship';
  if (name === 'ship') { cam.from.copy(camera.position); cam.fromQ.copy(camera.quaternion); cam.blend = 0; }
}

function pixelRatio() { return Math.max(0.5, Math.min(devicePixelRatio || 1, Q.pr) * perf.scale); }

function buildComposer() {
  if (composer) { composer.dispose(); composer = null; }
  renderer.setPixelRatio(pixelRatio());
  if (space) space.setPixelRatio(renderer.getPixelRatio());
  if (!Q.post) return;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // Smooth edges only where the graphics chip really supports it for this kind of picture buffer.
  let samples = 0;
  try { const gl = renderer.getContext(), list = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES); samples = list && list.length ? Math.min(Q.msaa, Math.max.apply(null, list)) : 0; } catch (e) { samples = 0; }
  if (params.has('msaa')) samples = +params.get('msaa');
  G.samples = samples;
  const rt = new THREE.WebGLRenderTarget(Math.max(size.x, 2), Math.max(size.y, 2), { type: THREE.HalfFloatType, samples });
  composer = new EffectComposer(renderer, rt);
  // The sizes passed in are already real pixels. Without this the composer multiplies them by the pixel ratio
  // again, and the post effects were drawn at up to 2.25 times the screen's pixels.
  composer.setPixelRatio(1);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.5, 0.5, 1.0);
  if (touchDevice) {
    // On phones the glow is worked out at half the usual size: it looks almost the same and costs a quarter.
    const setSize = bloom.setSize.bind(bloom);
    bloom.setSize = (w, h) => setSize(Math.max(2, w / 2), Math.max(2, h / 2));
  }
  composer.addPass(bloom);
  blurPass = new ShaderPass(RadialBlur);
  blurPass.enabled = false;
  composer.addPass(blurPass);
  composer.addPass(new OutputPass());
}

let vw = 0, vh = 0;
function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  if (!renderer || !w || !h) return;
  vw = w; vh = h;
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(w, h, false);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (composer) composer.setSize(size.x, size.y);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (hud) hud.fit();
}

// ---------- game states ----------
function freshShips() {
  if (!sim) return;
  for (let i = 0; i < ships.length; i++) { ships[i].fresh = true; ships[i].group.visible = i < sim.racers.length; if (i >= sim.racers.length) trails.hide(i); }
}
function toMenu() {
  G.state = 'menu';
  sim.reset({ mode: 'race', difficulty: save.settings.difficulty, laps: save.settings.laps });
  freshShips();
  hud.sheet = null; document.getElementById('sheet').hidden = true;
  hud.showMenu(save); hud.sync(save);
  input.enabled = false; input.clear();
  audio.intense = false; audio.setPaused(false); audio.quiet();
  cam.orbit = 2.55;
  setCam('orbit');
}
function startRace(mode) {
  audio.unlock();
  if (td.id !== save.settings.track) { clearTimeout(switchT); loadTrack(save.settings.track); hud.loaded(); }
  G.laps = save.settings.laps; G.level = save.settings.difficulty;
  G.mode = mode; G.state = 'countdown'; G.countT = 3.7; G.countN = 4; G.finT = 0; G.resultsShown = false; G.wrongT = 0; G.topSpeed = 0; G.newLap = false; G.newRace = false;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  sim.reset({ mode, difficulty: G.level, laps: G.laps, autopilot: params.has('autopilot') });
  freshShips();
  hud.sheet = null; hud.returnTo = null; document.getElementById('sheet').hidden = true;
  hud.showHud(mode); hud.sync(save);
  const tip = save.stats.races > 0 ? '' : hud.touch ? '<small>ARROWS STEER. ROLL HOPS SIDEWAYS. BOOST IS ON THE RIGHT.</small>' : '<small>A D STEER. SPACE = BOOST. SHIFT = DRIFT. Q E = ROLL.</small>';
  hud.message(mode === 'trial' ? `TIME TRIAL<small>${G.laps} ${G.laps === 1 ? 'LAP' : 'LAPS'}, NO OTHER SHIPS</small>` : (G.level === 'impossible' ? 'GOOD LUCK' : 'GET READY') + tip, G.level === 'impossible' && mode !== 'trial' ? 'bad' : '', 2600);
  input.enabled = true; input.clear();
  audio.intense = true; audio.setPaused(false);
  cam.d = sim.player.d; cam.ang = 0;
  setCam('chase');
  perf.t = 0; perf.frames = 0;
}
function pause() {
  if (G.state !== 'race' && G.state !== 'countdown') return;
  G.prev = G.state; G.state = 'paused';
  input.enabled = false; input.clear();
  audio.setPaused(true);
  hud.open('pause');
}
function resume() {
  if (G.state !== 'paused') return;
  G.state = G.prev;
  hud.returnTo = null; hud.sheet = null; document.getElementById('sheet').hidden = true;
  input.enabled = true;
  audio.setPaused(false);
  last = performance.now();
}
function setCam(mode) {
  cam.mode = mode;
  if (camera) { cam.from.copy(camera.position); cam.fromQ.copy(camera.quaternion); }
  cam.blend = 0;
}

function finishRace() {
  const p = sim.player;
  G.state = 'finished'; G.finT = 0; G.fireT = 0;
  input.enabled = false; input.clear();
  setCam('orbit'); cam.orbit = 2.2;
  audio.sfx('finish');
  hud.message(G.mode === 'trial' ? 'FINISH' : p.place === 1 ? 'YOU WIN' : 'FINISH', '', 2200);
  // Records
  const st = save.stats;
  G.key = boardKey(td.id, G.mode === 'trial' ? 'trial' : 'race', G.level, G.laps);
  G.newRace = addTime(save, G.key, p.finishTime);
  if (G.mode !== 'trial') { st.races++; if (p.place === 1) st.wins++; if (p.place <= 3) st.podiums++; }
  store(save);
  // Shared leaderboard: the race time, and the best lap of this race. Test runs with the autopilot never count.
  if (!params.has('autopilot')) board.submit({ [G.key]: p.finishTime, ...(isFinite(p.bestLap) ? { [boardKey(td.id, 'lap')]: p.bestLap } : {}) });
}
function showResults() {
  const p = sim.player, order = sim.standings();
  hud.results({
    mode: G.mode, laps: G.laps, levelLabel: DIFFICULTY[G.level].label, rank: () => (board.shared ? board.rankOf(G.key) : null), place: p.place, total: sim.racers.length, time: p.finishTime, bestLap: p.bestLap,
    newLap: !!G.newLap, newRace: !!G.newRace, topSpeed: G.topSpeed * 3.6, lapTimes: p.lapTimes,
    table: order.map((r) => ({ place: r.place, name: r.name, you: r.isPlayer, time: sim.estimate(r), est: !r.finished })),
  });
  if (G.newLap || G.newRace) audio.sfx('record');
}

function handleEvents() {
  const ev = sim.events, p = sim.player;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i], r = e.r, mine = r === p && (!p.finished || e.type === 'lap');
    if (e.type === 'crash' || e.type === 'wall' || e.type === 'zap') sparkAt(r, e.type);
    if (!mine) { if (e.type === 'finish' && r === p) finishRace(); continue; }
    switch (e.type) {
      case 'pad': audio.sfx('pad'); cam.shake = Math.max(cam.shake, 0.25); break;
      case 'crash': audio.sfx('crash', 0.5 + e.v * 0.5); cam.shake = 1; hud.flash(); break;
      case 'wall': audio.sfx('wall', e.v / 30); cam.shake = Math.max(cam.shake, clamp(e.v / 40, 0.15, 0.6)); break;
      case 'zap': audio.sfx('zap'); cam.shake = 0.6; hud.flash(); hud.message('ENERGY BARRIER', 'bad', 900); break;
      case 'bump': audio.sfx('bump', e.v / 20); cam.shake = Math.max(cam.shake, 0.25); break;
      case 'reset': audio.sfx('reset'); break;
      case 'dash': audio.sfx('roll'); break;
      case 'driftboost': audio.sfx('driftboost'); cam.shake = Math.max(cam.shake, 0.2); hud.message(e.v > 1 ? 'SUPER DRIFT BOOST' : 'DRIFT BOOST', '', 800); break;
      case 'checkpoint': {
        audio.sfx('checkpoint');
        const best = save.records.splits[td.id], d = best && best[e.v.idx] != null ? e.v.time - best[e.v.idx] : null;
        hud.message(`CHECKPOINT ${e.v.idx + 1}/3<small>${fmtTime(e.v.time)}${d == null ? '' : '  ' + (d <= 0 ? '' : '+') + d.toFixed(2)}</small>`, d != null && d > 0 ? 'warn' : '', 1400);
        break;
      }
      case 'lap': {
        audio.sfx('lap');
        const rec = save.records;
        if (!rec.lap[td.id] || e.v.time < rec.lap[td.id]) { rec.lap[td.id] = e.v.time; rec.splits[td.id] = e.v.splits; G.newLap = true; store(save); }
        if (!p.finished) {
          const lapNo = p.lapDone + 1;
          hud.message(`${lapNo === G.laps ? 'FINAL LAP' : 'LAP ' + lapNo}<small>LAST LAP ${fmtTime(e.v.time)}</small>`, lapNo === G.laps ? 'warn' : '', 1900);
        }
        break;
      }
    }
  }
  ev.length = 0;
}
// Vapour off the wingtips in a hard turn, and sparks under the ship in a drift.
// The sparks go white, then blue, then orange as the drift boost charges up.
function steerFx(p) {
  const ship = ships[0];
  tmp.copy(shipFwd).multiplyScalar(p.v * 0.86);
  if (p.drifting && p.v > 50) {
    const col = p.driftT >= 1.4 ? [3.2, 1.3, 0.2] : p.driftT >= 0.6 ? [0.5, 1.2, 3.4] : [1.3, 1.3, 1.6];
    for (const side of [-1, 1]) {
      pos.copy(shipPos).addScaledVector(shipRight, side * ship.nx).addScaledVector(shipFwd, -1.6).addScaledVector(shipN, -0.75);
      particles.spawn(pos, tmp, 7, 2, col, 0.17, 0.32);
    }
  } else if (Math.abs(p.steer) > 0.6 && p.v > 70) {
    for (const side of [-1, 1]) {
      pos.copy(shipPos).addScaledVector(shipRight, side * ship.span).addScaledVector(shipFwd, -1.5);
      particles.spawn(pos, tmp, 0.8, 1, [0.5, 0.75, 1.1], 0.13, 0.24);
    }
  }
  if (p.dashT > 0) {
    pos.copy(shipPos).addScaledVector(shipFwd, -1);
    particles.spawn(pos, tmp, 9, 3, [0.6, 0.9, 1.6], 0.16, 0.3);
  }
}
const SPARK = { crash: [3, 1.5, 0.4], wall: [3, 1.7, 0.5], zap: [3, 0.4, 1.2] };
function sparkAt(r, type) {
  td.frame(r.s, P, T, R, N);
  pos.copy(P).addScaledVector(R, r.d + (type === 'wall' ? Math.sign(r.d) * 1.6 : 0)).addScaledVector(N, 0.7);
  if (pos.distanceToSquared(camera.position) > 220 * 220) return;
  tmp.copy(T).multiplyScalar(r.v * 0.7);
  particles.spawn(pos, tmp, type === 'wall' ? 12 : 26, type === 'wall' ? 10 : 26, SPARK[type], type === 'wall' ? 0.2 : 0.3, type === 'wall' ? 0.45 : 0.8);
}

// ---------- per-frame update ----------
function placeShip(i, r, dt, gasOn) {
  const ship = ships[i];
  td.frame(r.s, P, T, R, N);
  const hover = 0.95 + 0.06 * Math.sin(G.time * 3.1 + i * 1.7);
  pos.copy(P).addScaledVector(R, r.d).addScaledVector(N, hover);
  // The nose is drawn turned a bit further than the physics says, so a turn reads clearly on screen.
  const yawShown = r.phi * 1.6 + (r.drifting ? r.slip * 0.7 : 0);
  const c = Math.cos(yawShown), s = Math.sin(yawShown);
  fwd.copy(T).multiplyScalar(c).addScaledVector(R, s);
  right.copy(R).multiplyScalar(c).addScaledVector(T, -s);
  back.copy(fwd).negate();
  ship.group.matrix.makeBasis(right, N, back).setPosition(pos);
  ship.group.matrixWorldNeedsUpdate = true;
  const boosting = r.boosting || r.padT > 0;
  ship.pw = damp(ship.pw, gasOn || boosting ? 1 : 0.12, 7, dt);
  ship.bs = damp(ship.bs, boosting ? 1 : 0, 7, dt);
  ship.lean = damp(ship.lean, clamp(r.steer * (r.isPlayer ? 0.56 : 0.42) + r.slip * 1.5, -1, 1), 9, dt);
  // Barrel roll: one full spin and a small hop while the ship slides sideways.
  let spin = 0, hop = 0;
  if (r.dashT > 0) { const u = 1 - r.dashT / TUNE.dashTime, e = u * u * (3 - 2 * u); spin = r.dashDir * Math.PI * 2 * e; hop = Math.sin(Math.PI * u) * 0.55; }
  ship.body.position.y = hop;
  ship.body.rotation.set(0.03 * ship.bs + (r.hitT > 0.3 ? 0.08 : 0), 0, -ship.lean - spin);
  ship.setFx(ship.pw, ship.bs, G.time + i, hover);
  nozL.copy(pos).addScaledVector(right, -ship.nx).addScaledVector(back, 2.2);
  nozR.copy(pos).addScaledVector(right, ship.nx).addScaledVector(back, 2.2);
  trails.update(i, dt, nozL, nozR, right, ship.engine, r.v > 20 ? 0.06 * ship.pw + 0.42 * ship.bs : 0, ship.fresh);
  ship.fresh = false;
  if (i === 0) { shipPos.copy(pos); shipN.copy(N); shipFwd.copy(fwd); shipRight.copy(right); }
}

function updateCamera(dt) {
  const p = sim.player;
  td.frame(p.s, P, T, R, N);
  const sf = clamp(p.v / TUNE.vmax, 0, 1.45), portrait = camera.aspect < 1;
  let fov;
  if (cam.mode === 'chase') {
    cam.d = damp(cam.d, p.d, 5.5, dt);
    cam.roll = damp(cam.roll, calm ? 0 : clamp(p.steer * 0.05 + p.slip * 0.22, -0.11, 0.11), 5, dt);
    cam.ang = damp(cam.ang, p.phi * 0.45 + p.vphi * 0.35, 4.5, dt);
    cam.bv = damp(cam.bv, p.boosting || p.padT > 0 ? 1 : 0, 4, dt);
    const dist = 9.6 + 1.4 * sf + 2.8 * cam.bv + (portrait ? 3 : 0), height = 3.3 + 0.4 * sf + (portrait ? 0.8 : 0);
    const c = Math.cos(cam.ang), s = Math.sin(cam.ang);
    fwd.copy(T).multiplyScalar(c).addScaledVector(R, s);
    pos.copy(P).addScaledVector(R, cam.d).addScaledVector(N, height).addScaledVector(fwd, -dist);
    look.copy(P).addScaledVector(R, p.d).addScaledVector(N, 1.4).addScaledVector(fwd, 17);
    fov = (portrait ? 84 : 66) + 12 * Math.min(sf, 1) + 11 * cam.bv;
  } else {
    if (!cam.drag) cam.orbit += dt * (G.state === 'finished' ? 0.5 : G.shipView ? 0.12 : 0.05);
    const rad = (G.shipView ? 8.4 : G.state === 'finished' ? 11 : 12) * (portrait ? 1.35 : 1), h = G.shipView ? 2.5 : 3.2;
    pos.copy(shipPos).addScaledVector(T, Math.cos(cam.orbit) * rad).addScaledVector(R, Math.sin(cam.orbit) * rad).addScaledVector(N, h);
    look.copy(shipPos).addScaledVector(N, 0.5);
    fov = portrait ? 62 : 46;
    cam.roll = damp(cam.roll, 0, 5, dt);
  }
  camera.up.copy(N).multiplyScalar(Math.cos(cam.roll)).addScaledVector(R, Math.sin(cam.roll));
  camera.position.copy(pos);
  camera.lookAt(look);
  if (cam.mode === 'orbit' && !portrait && G.state !== 'finished') {
    // Slide the view sideways so the ship sits clear of the menu.
    camera.updateMatrixWorld();
    tmp.setFromMatrixColumn(camera.matrixWorld, 0);
    const shift = G.shipView ? 2.2 : -3.4;
    camera.position.addScaledVector(tmp, shift);
  }
  if (cam.shake > 0.01) {
    if (calm) cam.shake *= 0.3;
    camera.position.x += (Math.random() - 0.5) * cam.shake * 0.5; camera.position.y += (Math.random() - 0.5) * cam.shake * 0.5; camera.position.z += (Math.random() - 0.5) * cam.shake * 0.5;
    cam.shake *= Math.exp(-5 * dt);
  }
  if (cam.mode === 'chase' && cam.bv > 0.05) camera.position.addScaledVector(N, (Math.random() - 0.5) * 0.05 * cam.bv);
  if (cam.blend < 1) {
    cam.blend = Math.min(1, cam.blend + dt / 1.3);
    const e = cam.blend * cam.blend * (3 - 2 * cam.blend);
    cam.toQ.copy(camera.quaternion);
    camera.position.lerpVectors(cam.from, camera.position, e);
    camera.quaternion.slerpQuaternions(cam.fromQ, cam.toQ, e);
  }
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 5, dt || 1); camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  if (dt > 0) cam.vel.copy(camera.position).sub(cam.prev).multiplyScalar(1 / dt);
  cam.prev.copy(camera.position);
}

let boostWas = false, mapTick = 0;
function update(dt) {
  G.time += dt;
  const inp = input.read();
  const p = sim.player;
  if (G.state === 'countdown') {
    G.countT -= dt;
    const n = Math.ceil(G.countT);
    if (n !== G.countN && n <= 3) {
      G.countN = n;
      if (n > 0) { hud.count(String(n)); audio.sfx('count'); }
      else { hud.count('GO', true); audio.sfx('go'); sim.running = true; G.state = 'race'; }
    }
  }
  const live = G.state === 'countdown' || G.state === 'race' || G.state === 'finished';
  if (live) { sim.step(dt, inp); handleEvents(); }
  if (G.state === 'race') {
    if (p.v > G.topSpeed) G.topSpeed = p.v;
    G.wrongT = Math.cos(p.phi) < -0.2 && p.v > 8 ? G.wrongT + dt : 0;
    if (p.boosting && !boostWas) audio.sfx('boost');
    else if (inp.boost && !p.boosting && p.energy < 6 && !boostWas && !G.emptyWas) audio.sfx('empty');
    G.emptyWas = inp.boost; boostWas = p.boosting;
  }
  if (G.state === 'finished') {
    G.finT += dt; G.fireT -= dt;
    if (G.finT < 5 && G.fireT <= 0) {
      G.fireT = 0.32;
      const e = ENGINES[Math.floor(Math.random() * ENGINES.length)].rgb;
      // Fireworks burst over the road ahead, so the ship flies through them.
      td.frame(p.s + 50 + Math.random() * 120, P, null, R, N);
      pos.copy(P).addScaledVector(N, 6 + Math.random() * 11).addScaledVector(R, (Math.random() - 0.5) * 30);
      particles.spawn(pos, tmp.set(0, 0, 0), 44, 52, [e[0] * 3, e[1] * 3, e[2] * 3], 0.6, 1.5);
    }
    if (G.finT > 2.4 && !G.resultsShown) { G.resultsShown = true; showResults(); }
  }

  const R_ = sim.racers;
  for (let k = 0; k < R_.length; k++) {
    const r = R_[k];
    const gasOn = sim.running ? r.ctl.gas : (r.isPlayer && G.state === 'countdown' ? inp.gas : false);
    placeShip(r.id, r, dt, gasOn);
  }
  trails.commit();
  if (G.state === 'race' && dt > 0) steerFx(p);
  updateCamera(dt);
  // The player's engines light up the road.
  const e = ships[0].engine, pw = ships[0].pw, bs = ships[0].bs;
  engineLight.color.setRGB(e.r, e.g, e.b);
  engineLight.intensity = 45 * pw + 80 * bs;
  engineLight.position.copy(shipPos).addScaledVector(shipFwd, -3.6).addScaledVector(shipN, 0.5);

  trackMesh.tick(G.time, sim.time);
  space.tick(G.time, dt, camera);
  hemi.intensity = 0.95 + 2.2 * space.flash();
  const sf = clamp(p.v / TUNE.vmax, 0, 1.45);
  streaks.update(camera, cam.vel, cam.mode === 'chase' ? clamp((sf - 0.3) * 1.3, 0, 1.4) : 0);
  particles.update(dt, vh * renderer.getPixelRatio() / (2 * Math.tan((camera.fov * Math.PI) / 360)));
  if (blurPass) {
    const amt = cam.mode === 'chase' && Q.blur && !calm ? clamp((sf - 0.5) * 0.09, 0, 0.055) + 0.04 * cam.bv : 0;
    blurPass.enabled = amt > 0.004; blurPass.uniforms.uAmount.value = amt;
  }

  if (live) {
    audio.engine(sf, (sim.running ? p.ctl.gas : inp.gas) ? 1 : 0.2, ships[0].bs, p.wallT > 0 && p.v > 20 ? 1 : p.drifting && Math.abs(p.slip) > 0.08 ? 0.3 : 0);
    hud.race({
      place: p.place, total: R_.length, lap: clamp(p.lapDone + 1, 1, G.laps), laps: G.laps,
      time: p.finished ? p.finishTime : sim.raceTime, best: isFinite(p.bestLap) ? p.bestLap : save.records.lap[td.id],
      speed: p.v * 3.6, energy: p.energy, boosting: p.boosting, recharge: p.inRecharge, wrong: G.wrongT > 0.7,
    });
    if (mapTick++ % (touchDevice ? 3 : 2) === 0) hud.drawMap(R_);
  }

  // Keep it smooth: once a second, check the frame rate. Below 50 frames a second the picture gets a little
  // softer, and when it runs well again it gets sharper. A phone in battery saver is held at 30 whatever
  // we do, so if a step down did not help, it is undone and left alone. If the picture is already as soft
  // as it goes (or a softer picture does not help) and it is still slow, the graphics level steps down.
  if ((G.state === 'race' || G.state === 'countdown') && dt > 0 && !(window.__zg && window.__zg.noAuto)) {
    perf.t += dt; perf.frames++;
    if (perf.t >= 1) {
      const fps = perf.frames / perf.t;
      perf.t = 0; perf.frames = 0;
      if (fps < 50 && !perf.lock && perf.scale > perf.min + 0.01) {
        if (perf.dropped && fps < perf.lastFps + 2) { perf.lock = true; perf.scale = Math.min(1, perf.scale + 0.1); perf.dropped = false; }
        else { perf.scale = Math.max(perf.min, perf.scale - 0.1); perf.dropped = true; }
        resize(); perf.good = 0;
      } else if (fps >= 57) {
        perf.dropped = false;
        if (++perf.good >= 4 && perf.scale < 1) { perf.scale = Math.min(1, perf.scale + 0.05); perf.good = 0; resize(); }
      } else { perf.dropped = false; perf.good = 0; }
      perf.lastFps = fps;
      if (fps < 26 && (perf.scale <= perf.min + 0.01 || perf.lock) && quality !== 'low') {
        setSetting('quality', quality === 'high' ? 'medium' : 'low');
        hud.toast('Graphics set to ' + (quality === 'medium' ? 'Balanced' : 'Fast') + ' to keep the race smooth.');
      }
    }
  }
}

function render() {
  if (composer) composer.render(); else renderer.render(scene, camera);
}

let last = 0, pausedFrames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (document.hidden) return;
  if (canvas.clientWidth !== vw || canvas.clientHeight !== vh) resize();
  if (G.state === 'paused') { if (pausedFrames++ % 15 === 0) render(); return; }
  update(dt);
  render();
}

// Drag to spin the camera around the ship (menu and ship screen).
function bindCanvas() {
  canvas.addEventListener('pointerdown', (e) => { audio.unlock(); if (cam.mode === 'orbit' && G.state === 'menu') { cam.drag = { x: e.clientX, a: cam.orbit }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } } });
  canvas.addEventListener('pointermove', (e) => { if (cam.drag) cam.orbit = cam.drag.a - (e.clientX - cam.drag.x) * 0.008; });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { cam.drag = null; });
  addEventListener('keydown', () => audio.unlock(), { once: true });
}

boot().catch((e) => { console.error(e); fail('The game could not start. Reload the page to try again.'); });
