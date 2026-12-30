// Zero Gravity Racing: boot, game loop, states (menu / countdown / race / finished / paused), camera and effects wiring.
import * as THREE from './three.js';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js';
import { buildTrackData, TRACKS } from './track/data.js';
import { findTrack, registerTrack, unregisterTrack } from './track/tracks.js';
import { makeTrackDef, packDesign, unpackDesign } from './track/builder.js';
import { Builder } from './ui/builder.js';
import { buildTrackMesh } from './track/mesh.js';
import { rockGeometry } from './world/rocks.js';
import { buildSpace, SUN_DIR } from './world/space.js';
import { Garage } from './ships/garage.js';
import { Ship, DESIGNS, ENGINES, PAINTS } from './ships/ship.js';
import { Trails, Particles, Streaks, Tags } from './fx/fx.js';
import { Sim, TUNE, DIFFICULTY, DIFF_ORDER, PARTS, MAX_UP, WIN_COINS, upCost, kitOf } from './game/sim.js';
import { GameAudio } from './core/audio.js';
import { Input } from './core/input.js';
import { load, store, addTime } from './core/save.js';
import { Hud, LAP_CHOICES } from './ui/hud.js';
import { Board, boardKey, trackKey } from './core/board.js';
import { Friends, cleanCode } from './net/friends.js';
import './ui/tutorial-kit.js';
import { initTutorial } from './ui/tutorial.js';
import { clamp, damp, fmtTime } from './core/util.js';

const VERSION = '0.24.0';
// The picture is never drawn with fewer dots than this, however slow the device is: below it everything turns blocky.
// Only a race under 26 pictures a second on the Fast level goes to the second number.
const FLOOR = { pr: 1.5, last: 1.25, px: 2.1e6 };
const QUALITY = {
  // px: the most screen dots to draw, so big screens do not cost more than the device can give. farShip: from this many
  // metres away a rival is drawn as one simple piece.
  low: { pr: 1.5, px: 2.1e6, farShip: 45, post: true, blur: false, glow: 3, liteRocks: true, msaa: 0, sky: 1024, stars: 3500, giants: 10, giantDetail: 14, mediumDetail: 4, medium: 90, small: 200, far: 120 },
  medium: { pr: 2, px: 3e6, farShip: 60, post: true, blur: true, taps: 7, glow: 2, liteRocks: true, msaa: 0, sky: 2048, stars: 5000, giants: 13, giantDetail: 18, mediumDetail: 4, medium: 130, small: 280, far: 180 },
  high: { pr: 2, px: 5e6, farShip: 90, post: true, blur: true, taps: 12, msaa: 4, sky: 2048, stars: 8000, giants: 18, giantDetail: 30, mediumDetail: 7, medium: 190, small: 420, far: 260 },
};
// Edge smoothing (FXAA) for when the graphics chip cannot smooth edges itself (most phones): removes the
// jagged stair-steps on the track edges and ship outlines for very little cost.
const FXAA = {
  uniforms: { tDiffuse: { value: null }, resolution: { value: new THREE.Vector2(1 / 1024, 1 / 512) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 resolution; varying vec2 vUv;
    void main(){
      vec2 r = resolution; vec3 L = vec3(0.299, 0.587, 0.114);
      vec3 nw = texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * r).rgb, ne = texture2D(tDiffuse, vUv + vec2(1.0, -1.0) * r).rgb;
      vec3 sw = texture2D(tDiffuse, vUv + vec2(-1.0, 1.0) * r).rgb, se = texture2D(tDiffuse, vUv + vec2(1.0, 1.0) * r).rgb;
      vec4 m4 = texture2D(tDiffuse, vUv); vec3 m = m4.rgb;
      float lnw = dot(nw, L), lne = dot(ne, L), lsw = dot(sw, L), lse = dot(se, L), lm = dot(m, L);
      float lmin = min(lm, min(min(lnw, lne), min(lsw, lse))), lmax = max(lm, max(max(lnw, lne), max(lsw, lse)));
      vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), (lnw + lsw) - (lne + lse));
      float red = max((lnw + lne + lsw + lse) * 0.03125, 1.0 / 128.0);
      float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
      dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * r;
      vec3 a = 0.5 * (texture2D(tDiffuse, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tDiffuse, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
      vec3 b = a * 0.5 + 0.25 * (texture2D(tDiffuse, vUv - dir * 0.5).rgb + texture2D(tDiffuse, vUv + dir * 0.5).rgb);
      float lb = dot(b, L);
      vec3 c = (lb < lmin || lb > lmax) ? a : b;
      // A little sharpening on fine detail, not on hard edges, so the picture stays crisp when a phone stretches it.
      vec3 sharp = c + (m - 0.25 * (nw + ne + sw + se)) * 0.6 * (1.0 - smoothstep(0.08, 0.3, lmax - lmin));
      gl_FragColor = vec4(clamp(sharp, min(m, min(min(nw, ne), min(sw, se))), max(m, max(max(nw, ne), max(sw, se)))), m4.a);
    }`,
};
let fxaaPass = null;
const RadialBlur = {
  defines: { TAPS: 12 },
  uniforms: { tDiffuse: { value: null }, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.4) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmount; uniform vec2 uCenter; varying vec2 vUv;
    void main(){ vec2 dir = vUv - uCenter; float edge = smoothstep(0.1, 0.75, length(dir)); vec4 c = vec4(0.0); float tot = 0.0;
      for (int i = 0; i < TAPS; i++){ float t = (float(i) + fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 0.7) / float(TAPS); float w = 1.0 - t * 0.6; c += texture2D(tDiffuse, vUv - dir * uAmount * t * edge) * w; tot += w; }
      gl_FragColor = c / tot; }`,
};

const canvas = document.getElementById('view');
const params = new URLSearchParams(location.search);
const touchDevice = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // less shake and no speed blur for players who ask for it
const G = { state: 'boot', prev: 'menu', mode: 'race', time: 0, countT: 0, countN: 0, finT: 0, resultsShown: false, wrongT: 0, topSpeed: 0, shipView: false, fireT: 0, laps: 3, level: 'normal' };
// Automatic resolution: the picture gets a little sharper or softer to keep the game smooth (see frame()).
const perf = { t: 0, frames: 0, scale: 1, deep: false, lock: false, lastFps: 0, good: 0, skip: 0, from: null, bad: 9 };
let builder;
let save, renderer, scene, camera, composer = null, bloom, blurPass, td, sim, trackMesh, space, hud, tutorial, quality, Q, sun, hemi;
const board = new Board();
const friends = new Friends();
// Friend races: G.online is true during one; G.go is the host's start order; remotes are the other players' ships.
const remotes = new Map();
let names = {};
const audio = new GameAudio(), input = new Input();
const ships = [], shotMeshes = [];
let tags, trails, particles, streaks, engineLight;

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
  if (!QUALITY[save.settings.quality]) save.settings.quality = 'medium';
  if (save.settings.autoGas == null) save.settings.autoGas = touch;
  if (QUALITY[params.get('q')]) save.settings.quality = params.get('q');
  // Tracks this player built: rebuild each from its design (the same design always gives the same track).
  save.custom = save.custom.filter((c) => {
    const res = makeTrackDef(c);
    if (res.error) return false;
    res.def.saved = true; registerTrack(res.def); c.id = res.def.id;
    return true;
  });
  if (!findTrack(save.settings.track)) save.settings.track = 'highway';
  if (!DIFFICULTY[save.settings.difficulty]) save.settings.difficulty = 'normal';
  if (!LAP_CHOICES.includes(save.settings.laps)) save.settings.laps = 3;
  quality = save.settings.quality; Q = QUALITY[quality];
  perf.scale = clamp(+save.settings.scale || 1, 0.6, 1); if (params.has('q')) perf.scale = 1;
  try { await Promise.race([document.fonts.load('800 40px Oxanium'), new Promise((r) => setTimeout(r, 1200))]); } catch (e) { /* fall back to system font */ }

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !Q.post, powerPreference: 'high-performance' });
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
    const ship = new Ship(i === 0 ? save.look : aiLook(i));
    ship.pw = 0.2; ship.bs = 0; ship.lean = 0; ship.fresh = true;
    ships.push(ship); scene.add(ship.group);
  }
  tags = new Tags(scene, 10);
  trails = new Trails(10); particles = new Particles(700); streaks = new Streaks(150);
  scene.add(trails.mesh, particles.points, streaks.lines);
  // Asteroids that ships throw: a few shapes that are used again and again.
  const shotGeo = rockGeometry(4, 404), shotMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color().setRGB(0.9, 0.26, 0.03) });
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(shotGeo, shotMat); m.scale.setScalar(1.6); m.visible = false; shotMeshes.push(m); scene.add(m); }

  hud = new Hud({
    click: () => { audio.unlock(); audio.sfx('click'); },
    startRace, pause, resume, skipWait: () => { G.force = true; friends.send({ pf: G.pn }); }, restart: () => (G.mode === 'online' ? backToLobby() : startRace(G.mode)), quit: toMenu,
    friendsCreate, friendsJoin, friendsLeave, friendsStart, buildOpen,
    setSetting, setLook, sheetChanged,
    buyPart,
  }, input, td, board, save);
  builder = new Builder({ click: () => { audio.unlock(); audio.sfx('click'); }, save: saveDesign, race: raceDesign, remove: removeDesign, refit: () => hud.refit() });
  tutorial = initTutorial({ G, save, input, hud, startRace, click: () => audio.sfx('click'), sim: () => sim, td: () => td, camera: () => camera });
  input.onMenuKey = (k) => {
    if (k === 'pause') { if (G.state === 'paused' || (G.onlinePaused && !(G.resumeT > 0))) resume(); else if (G.state === 'race' || G.state === 'countdown') pause(); else if (hud.sheet && hud.sheet !== 'results') hud.close(); }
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
  warm();
  render();
  window.__zgBooted = true;
  board.start();
  friends.onChange = onFriends;
  friends.onError = () => { hud.toast('Lost the connection to the race. You can keep driving on your own.'); drawFriends(); };
  friends.init();
  hud.loaded();
  last = performance.now();
  requestAnimationFrame(frame);
  window.__zg = { G, get garage() { return garage; }, setSetting, buyPart, get builder() { return builder; }, buildOpen, friends, remotes, startOnline, get camera() { return camera; }, get sim() { return sim; }, get td() { return td; }, board, perf, loadTrack, cam, save, ships, get hud() { return hud; }, startRace, toMenu, pause, resume, step: (sec, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) update(dt); }, render, version: VERSION,
    stats: () => { renderer.info.autoReset = false; renderer.info.reset(); render(); const r = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; renderer.info.autoReset = true; return r; }, noAuto: params.has('q') };
}

// ---------- settings ----------
function applySettings() {
  const s = save.settings;
  audio.sound = s.sound; audio.music = s.music; audio.apply();
  input.autoGas = !!s.autoGas;
  hud.sync(save);
}
// Buys the next level of a part. Upgrades fit every ship.
function buyPart(i) {
  const ga = save.garage, level = ga.parts[i];
  if (level >= MAX_UP) { hud.toast(PARTS[i] + ' is already at the top.'); return; }
  const cost = upCost(level);
  if (ga.coins < cost) { hud.toast(`This costs ${cost} coins and you have ${ga.coins}. Win a race to get ${WIN_COINS}.`); audio.sfx('empty'); return; }
  ga.coins -= cost;
  ga.parts[i] = level + 1;
  store(save); hud.sync(save); audio.sfx('coin');
  const km = Math.round(TUNE.vmax * kitOf(save.look.design, ga.parts).speed * 3.6);
  hud.toast([`Top speed is now ${km} km/h.`, 'You reach top speed sooner.', 'You are faster in curves and steer quicker.', 'Turbo is faster and lasts longer.', 'Crashes slow you down less.'][i]);
}
const mine = () => ({ ship: save.look.design, up: save.garage.parts }); // the ship this player races with, and its upgrades
function setSetting(key, val, auto) {
  save.settings[key] = val;
  if (key === 'quality' && val !== quality) {
    quality = val; Q = QUALITY[val]; if (!auto) { perf.scale = 1; perf.deep = false; perf.lock = false; perf.from = null; perf.bad = 9; save.settings.scale = 1; } buildComposer(); resize(); warm();
    // Asteroid counts and detail depend on it, so the track is built again: now on the menu, or after the race that is on.
    if (G.state === 'menu') switchTrack(td.id, true); else G.stale = true;
  }
  applySettings(); store(save);
  if (key === 'track') switchTrack(val);
  if ((key === 'track' || key === 'laps') && friends.host) { friends.send({ cfg: cfg() }); drawFriends(); }
  if (G.state === 'menu') {
    if (key === 'difficulty') { sim.reset({ mode: 'race', difficulty: val, laps: save.settings.laps, ...mine() }); freshShips(); }
    hud.showMenu(save);
  }
}

// ---------- tracks ----------
// Frees everything a track built (shapes, materials, pictures), so switching tracks does not eat memory.
// The materials go last, after the first picture of the new track (see draw()): most of its shaders are the same ones,
// and they are only reused while something still holds them.
const oldMats = [];
function disposeTree(root) {
  for (const t of root.userData.free || []) t.dispose();
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) v.dispose(); }
      oldMats.push(m);
    }
  });
}
function loadTrack(id, force) {
  if (td && td.id === id && trackMesh && !force) return;
  if (trackMesh) { scene.remove(trackMesh.group); disposeTree(trackMesh.group); }
  if (space) { scene.remove(space.group); disposeTree(space.group); space.dispose(); }
  td = buildTrackData(id);
  sim = new Sim(td);
  sim.reset({ mode: 'race', difficulty: save.settings.difficulty, laps: save.settings.laps, ...mine() });
  const th = td.def.theme;
  space = buildSpace(renderer, td, Q, th);
  scene.add(space.group);
  scene.background = space.background;
  scene.environment = space.env;
  scene.environmentIntensity = 0.95;
  scene.fog.color.set(th.fog); scene.fog.density = th.fogDensity;
  sun.intensity = th.sunPower || 2.6;
  sun.position.copy(SUN_DIR).multiplyScalar(100); sun.color.set(th.sunColor);
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]);
  trackMesh = buildTrackMesh(td, { aniso: Math.min(renderer.capabilities.getMaxAnisotropy(), quality === 'low' ? 4 : 12), sunDir: SUN_DIR.clone(), casters: space.casters, lite: !!Q.liteRocks, simple: quality === 'low', edge: th.edge });
  scene.add(trackMesh.group);
  if (hud) hud.setTrack(td);
  if (ships.length) freshShips();
}
// Track picked on the menu: show the loading screen, then build it a moment later so the screen can paint first.
let switchT = 0;
function switchTrack(id, force) {
  clearTimeout(switchT);
  if (!force && td && td.id === id) return;
  const name = (findTrack(id) || TRACKS[0]).name;
  hud.loading('Building ' + name);
  switchT = setTimeout(() => {
    try { loadTrack(id, force); } catch (e) { console.error(e); hud.toast('That track could not be built. Try another one.'); }
    if (G.state === 'menu') setCam('orbit');
    warm();
    hud.loaded();
  }, 380);
}
function setLook(key, idx) {
  save.look[key] = idx;
  ships[0].setLook(save.look);
  if (garage) garage.setLook(save.look, key);
  store(save); hud.sync(save);
}
let garage = null; // the Ship screen's own room, made the first time it is opened
function sheetChanged(name) {
  G.shipView = name === 'ship';
  if (name === 'friends') { hud.friendNote(friends.ready && !friends.available ? notHere() : ''); drawFriends(); }
  if (name === 'ship') { if (!garage) garage = new Garage(save.look, document.getElementById('shipStage')); garage.open(save.look); }
}

function pixelRatio() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  const full = Math.min(devicePixelRatio || 1, Q.pr, Math.sqrt(Q.px / Math.max(1, w * h)));
  return Math.max(Math.min(full, minRatio(w, h)), full * perf.scale);
}
const minRatio = (w, h) => Math.min(devicePixelRatio || 1, perf.deep ? FLOOR.last : FLOOR.pr, Math.sqrt(FLOOR.px / Math.max(1, w * h)));
// Draws everything once behind the loading screen, seen or not, through the same steps as a race. The graphics chip then
// has every shader and picture ready, and nothing has to be prepared (a freeze) while racing.
function warm() {
  const cull = [], hid = [];
  scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; cull.push(o); } if (!o.visible) { o.visible = true; hid.push(o); } });
  const blur = blurPass && blurPass.enabled;
  try {
    for (const t of tags.tex) renderer.initTexture(t);
    if (blurPass) blurPass.enabled = true;
    draw();
  } catch (e) { /* gets ready on first draw instead */ }
  if (blurPass) blurPass.enabled = blur;
  for (const o of cull) o.frustumCulled = true;
  for (const o of hid) o.visible = false;
}

function buildComposer() {
  if (composer) { for (const p of composer.passes) if (p.dispose) p.dispose(); composer.dispose(); composer = null; }
  renderer.setPixelRatio(pixelRatio());
  if (space) space.setPixelRatio(renderer.getPixelRatio());
  if (!Q.post) return;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // Smooth edges only where the graphics chip really supports it for this kind of picture buffer.
  let samples = 0;
  try { const gl = renderer.getContext(), list = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES); samples = list && list.length ? Math.min(Q.msaa, Math.max.apply(null, list)) : 0; } catch (e) { samples = 0; }
  if (params.has('msaa')) samples = +params.get('msaa');
  G.samples = samples;
  const rt = new THREE.WebGLRenderTarget(Math.max(size.x, 2), Math.max(size.y, 2), { type: THREE.HalfFloatType, samples, resolveDepthBuffer: false });
  composer = new EffectComposer(renderer, rt);
  composer.renderTarget1.depthBuffer = false; composer.renderTarget1.samples = 0; // see draw()
  // The sizes passed in are already real pixels. Without this the composer multiplies them by the pixel ratio
  // again, and the post effects were drawn at up to 2.25 times the screen's pixels.
  composer.setPixelRatio(1);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.5, 0.5, 1.2);
  for (const b of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) b.depthBuffer = false; // flat pictures
  if (quality !== 'high') {
    // The glow is worked out at half the usual size or less: it looks almost the same and costs a quarter.
    const setSize = bloom.setSize.bind(bloom);
    bloom.setSize = (w, h) => setSize(Math.max(2, w / Q.glow), Math.max(2, h / Q.glow));
  }
  composer.addPass(bloom);
  blurPass = new ShaderPass(RadialBlur);
  blurPass.material.defines.TAPS = Q.taps || 12;
  blurPass.enabled = false;
  composer.addPass(blurPass);
  composer.addPass(new OutputPass());
  fxaaPass = null;
  if (!samples) {
    fxaaPass = new ShaderPass(FXAA);
    fxaaPass.uniforms.resolution.value.set(1 / Math.max(size.x, 2), 1 / Math.max(size.y, 2));
    composer.addPass(fxaaPass);
  }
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
  if (fxaaPass) fxaaPass.uniforms.resolution.value.set(1 / Math.max(size.x, 2), 1 / Math.max(size.y, 2));
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (hud) hud.fit();
}

// ---------- game states ----------
function freshShips() {
  if (!sim) return;
  for (let i = 0; i < ships.length; i++) { ships[i].fresh = true; ships[i].group.visible = i < sim.racers.length; if (i >= sim.racers.length) trails.hide(i); }
}
const aiLook = (i) => ({ design: i % DESIGNS.length, paint: (i * 3 + 1) % PAINTS.length, engine: i % ENGINES.length });
function toMenu() {
  if (G.online) { G.online = false; friends.send({ ph: 'lobby', fin: null }); for (let i = 1; i < ships.length; i++) ships[i].setLook(aiLook(i)); }
  G.onlinePaused = false;
  G.state = 'menu';
  if (perf.restore) { const f = perf.restore; perf.restore = null; perf.scale = f.scale; perf.deep = false; if (f.quality !== quality) setSetting('quality', f.quality, true); else resize(); }
  else if (perf.good > 25 && perf.scale < 1 && perf.scale + 0.1 < perf.bad) { perf.scale = Math.min(1, perf.scale + 0.1); resize(); }
  if (save.settings.scale !== perf.scale) { save.settings.scale = perf.scale; store(save); }
  sim.reset({ mode: 'race', difficulty: save.settings.difficulty, laps: save.settings.laps, ...mine() });
  freshShips();
  hud.sheet = null; document.getElementById('sheet').hidden = true;
  hud.showMenu(save); hud.sync(save);
  input.enabled = false; input.clear();
  audio.intense = false; audio.setPaused(false); audio.quiet();
  cam.orbit = 2.55;
  setCam('orbit');
  if (G.stale || td.id !== save.settings.track) { G.stale = false; switchTrack(save.settings.track, true); }
}
function startRace(mode, go) {
  audio.unlock();
  const trackId = go ? go.track : save.settings.track;
  if (td.id !== trackId) { clearTimeout(switchT); loadTrack(trackId); warm(); hud.loaded(); }
  G.laps = go ? go.laps : save.settings.laps; G.level = save.settings.difficulty;
  G.online = mode === 'online'; G.onlinePaused = false; G.pn = 0; G.resumeT = 0; G.ready = false; G.force = false;
  G.mode = mode; G.state = 'countdown'; G.countT = 3.7; G.countN = 4; G.finT = 0; G.resultsShown = false; G.wrongT = 0; G.topSpeed = 0; G.newLap = false; G.newRace = false; G.paid = false; G.th = null; G.hb = null;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  sim.reset({ mode, difficulty: G.level, laps: G.laps, ...mine(), autopilot: params.has('autopilot') });
  freshShips();
  hud.sheet = null; hud.returnTo = null; document.getElementById('sheet').hidden = true;
  hud.showHud(mode); hud.sync(save);
  if (G.online) setupOnline(go);
  else hud.message(mode === 'trial' ? `TIME TRIAL<small>${G.laps} ${G.laps === 1 ? 'LAP' : 'LAPS'}, NO OTHER SHIPS</small>` : G.level === 'impossible' ? 'GOOD LUCK' : 'GET READY', G.level === 'impossible' && mode !== 'trial' ? 'bad' : '', 2600);
  input.enabled = true; input.clear();
  audio.intense = true; audio.setPaused(false);
  cam.d = sim.player.d; cam.ang = 0; cam.fly = 0; cam.dive = 0; G.dived = false;
  setCam('chase');
  perf.t = 0; perf.frames = 0; perf.skip = 1; perf.good = 0;
  tutorial.start(mode);
}
function pause() {
  if (G.state !== 'race' && G.state !== 'countdown') return;
  if (G.online) { if (!G.onlinePaused || G.resumeT > 0) freezeOnline(G.pn + 1, ''); return; } // stops the race for everyone
  G.prev = G.state; G.state = 'paused';
  input.enabled = false; input.clear();
  audio.setPaused(true);
  hud.open('pause');
}
function resume() {
  if (G.onlinePaused) { if (!(G.resumeT > 0) && !G.ready) { G.ready = true; G.waitT = 0; friends.send({ pr: G.pn }); G.pauseKey = ''; } return; } // wait for the others: see pauseTogether()
  if (G.state !== 'paused') return;
  G.state = G.prev;
  hud.returnTo = null; hud.sheet = null; document.getElementById('sheet').hidden = true;
  input.enabled = true;
  audio.setPaused(false);
  last = performance.now(); perf.t = 0; perf.frames = 0; perf.skip = 1;
}
function setCam(mode) {
  cam.mode = mode;
  if (camera) { cam.from.copy(camera.position); cam.fromQ.copy(camera.quaternion); }
  cam.blend = 0;
}

// Coins for a win. Test runs with the autopilot get none.
function pay() {
  if (G.paid || params.has('autopilot')) return;
  G.paid = true; save.garage.coins += WIN_COINS; store(save);
}
function finishRace() {
  const p = sim.player;
  G.state = 'finished'; G.finT = 0; G.fireT = 0;
  input.enabled = false; input.clear();
  setCam('orbit'); cam.orbit = 2.2;
  audio.sfx('finish');
  if (G.mode === 'race' && p.place === 1) pay();
  hud.message(G.mode === 'trial' ? 'FINISH' : p.place === 1 ? `YOU WIN${G.paid ? `<small>+${WIN_COINS} COINS</small>` : ''}` : 'FINISH', '', 2200);
  // Records
  if (G.online) {
    // Friend races go on the best-lap board only: race times there are for races against the AI.
    friends.send({ ph: 'done', fin: Math.round(p.finishTime * 1000) / 1000 });
    if (!params.has('autopilot') && isFinite(p.bestLap)) board.submit({ [boardKey(td.id, 'lap')]: p.bestLap });
    hud.message(onlinePlace().place === 1 ? 'YOU WIN' : 'FINISH', '', 2200);
    return;
  }
  const st = save.stats;
  G.key = boardKey(td.id, G.mode === 'trial' ? 'trial' : 'race', G.level, G.laps);
  G.newRace = addTime(save, G.key, p.finishTime);
  if (G.mode !== 'trial') { st.races++; if (p.place === 1) st.wins++; if (p.place <= 3) st.podiums++; }
  store(save);
  // Shared leaderboard: the race time, and the best lap of this race. Test runs with the autopilot never count.
  if (!params.has('autopilot')) board.submit({ [G.key]: p.finishTime, ...(isFinite(p.bestLap) ? { [boardKey(td.id, 'lap')]: p.bestLap } : {}) });
}
function showResults() {
  if (G.online) { if (G.go.order.length > 1 && onlinePlace().place === 1) { pay(); if (G.paid) audio.sfx('coin'); } hud.results(onlineResults()); return; }
  const p = sim.player, order = sim.standings();
  if (G.paid) audio.sfx('coin');
  hud.results({
    coins: G.paid ? WIN_COINS : 0, mode: G.mode, laps: G.laps, levelLabel: DIFFICULTY[G.level].label, rank: () => (board.shared && G.key ? board.rankOf(G.key) : null), place: p.place, total: sim.racers.length, time: p.finishTime, bestLap: p.bestLap,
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
    if (e.type === 'smash') { smash(r, e.v, p); continue; }
    if (e.type === 'land' || e.type === 'jump') landFx(r, e.type === 'land');
    if (!mine) { if (e.type === 'finish' && r === p) finishRace(); continue; }
    switch (e.type) {
      case 'pad': audio.sfx('pad'); cam.shake = Math.max(cam.shake, 0.25); break;
      case 'crash': audio.sfx('crash', 0.5 + e.v * 0.5); cam.shake = 0.7; hud.flash(); break;
      case 'wall': audio.sfx('wall', e.v / 30); cam.shake = Math.max(cam.shake, clamp(e.v / 40, 0.15, 0.6)); break;
      case 'zap': audio.sfx('zap'); cam.shake = 0.6; hud.flash(); hud.message('ENERGY BARRIER', 'bad', 900); break;
      case 'bump': audio.sfx('bump', e.v / 20); cam.shake = Math.max(cam.shake, 0.25); break;
      case 'reset': audio.sfx('reset'); break;
      case 'throw':
        audio.sfx('throw'); cam.shake = Math.max(cam.shake, 0.2);
        if (G.online) G.th = [(G.th ? G.th[0] : 0) + 1, Math.round(e.v.dist), Math.round(e.v.d * 10) / 10, Math.round(e.v.v), (e.v.target && e.v.target.peer) || ''];
        break;
      case 'noammo': audio.sfx('empty'); hud.message('NO ASTEROIDS<small>A NEW ONE COMES EVERY 10 SECONDS</small>', 'warn', 1000); break;
      case 'ammo': audio.sfx('click'); break;
      case 'dash': audio.sfx('roll'); break;
      case 'jump': audio.sfx('jump'); cam.shake = Math.max(cam.shake, 0.3); hud.message(e.v ? 'CORKSCREW' : 'BACKFLIP', '', 1500); break;
      case 'land': audio.sfx('land'); cam.shake = 0.4; hud.message('NICE LANDING<small>BOOST +25</small>', '', 1100); break;
      case 'fall': audio.sfx('fall'); hud.flash(); hud.message('TOO SLOW<small>KEEP THE GAS ON FOR THE JUMP</small>', 'bad', 1500); break;
      case 'driftboost': audio.sfx('driftboost'); cam.shake = Math.max(cam.shake, 0.2); hud.message(e.v > 1 ? 'SUPER DRIFT BOOST' : 'DRIFT BOOST', '', 800); break;
      case 'checkpoint': {
        audio.sfx('checkpoint');
        const best = save.records.splits[trackKey(td.id)], d = best && best[e.v.idx] != null ? e.v.time - best[e.v.idx] : null;
        hud.message(`CHECKPOINT ${e.v.idx + 1}/3<small>${fmtTime(e.v.time)}${d == null ? '' : '  ' + (d <= 0 ? '' : '+') + d.toFixed(2)}</small>`, d != null && d > 0 ? 'warn' : '', 1400);
        break;
      }
      case 'lap': {
        audio.sfx('lap');
        const rec = save.records, tk = trackKey(td.id);
        if (!rec.lap[tk] || e.v.time < rec.lap[tk]) { rec.lap[tk] = e.v.time; rec.splits[tk] = e.v.splits; G.newLap = true; store(save); }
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
// An asteroid hit a ship: r is the ship, q the asteroid.
function smash(r, q, p) {
  sparkAt(r, 'crash'); sparkAt(r, 'crash');
  const gap = Math.abs(td.delta(r.s, p.s)), name = r.peer ? names[r.peer] || 'Player' : r.name;
  if (r === p) {
    audio.sfx('smash'); cam.shake = 0.8; hud.flash(); hud.message('ASTEROID HIT', 'bad', 1100);
    if (q.owner.peer) G.hb = [(G.hb ? G.hb[0] : 0) + 1, q.owner.peer];
  } else {
    if (gap < 260) audio.sfx('smash', 1 - gap / 320);
    if (q.owner === p && !r.peer) hitMsg(name); // a friend's ship tells us itself (see updateRemotes)
  }
}
function hitMsg(name) { hud.message(`DIRECT HIT<small>${String(name).slice(0, 18).replace(/[<>&"]/g, '')}</small>`, '', 1200); }
function drawShots(dt) {
  shotMeshes.forEach((m, i) => {
    const q = sim.shots[i];
    m.visible = !!q;
    if (!q) return;
    td.frame(q.s, P, T, R, N);
    m.position.copy(P).addScaledVector(R, q.d).addScaledVector(N, 1.3 + q.h);
    m.rotation.set(G.time * 7 + i, G.time * 5, 0);
    if (dt > 0) particles.spawn(m.position, tmp.copy(T).multiplyScalar(q.v * 0.75), 5, 2, [3, 1.2, 0.2], 0.4, 0.35);
  });
}
// Vapour off the wingtips in a hard turn, and sparks under the ship in a drift.
// The sparks go white, then blue, then orange as the drift boost charges up.
function steerFx(p) {
  const ship = ships[0];
  tmp.copy(shipFwd).multiplyScalar(p.v * 0.86);
  if (p.air && !(p.fall > 0)) { // ribbons of light off both wings all the way through the trick
    const e = ship.engine;
    ship.body.updateMatrixWorld(true);
    for (const side of [-1, 1]) {
      pos.set(side * ship.span, 0.05, 1.2).applyMatrix4(ship.body.matrixWorld);
      particles.spawn(pos, tmp.multiplyScalar(0.96), 0.6, 2, [e.r * 1.6 + 0.4, e.g * 1.6 + 0.4, e.b * 1.6 + 0.4], 0.2, 0.55);
    }
  } else if (p.drifting && p.v > 50) {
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
// A ring of sparks thrown out sideways where a ship hits the road, and a shower off the lip of the ramp.
function landFx(r, landed) {
  td.frame(r.s, P, T, R, N);
  if (tmp.copy(P).distanceToSquared(camera.position) > 260 * 260) return;
  const e = ships[r.id].engine, col = [e.r * 2.4 + 0.5, e.g * 2.4 + 0.5, e.b * 2.4 + 0.5], count = r.isPlayer ? 26 : 10;
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2, out = landed ? 24 : 9;
    pos.copy(P).addScaledVector(R, r.d + Math.sin(a) * 1.6).addScaledVector(T, Math.cos(a) * 1.6).addScaledVector(N, (landed ? 0.3 : r.h) + 0.1);
    tmp.copy(T).multiplyScalar(r.v * (landed ? 0.72 : 0.5) + Math.cos(a) * out).addScaledVector(R, Math.sin(a) * out).addScaledVector(N, landed ? 5 + Math.random() * 7 : 2);
    particles.spawn(pos, tmp, 4, landed ? 3 : 1, landed ? col : [3, 1.4, 0.3], 0.26, landed ? 0.75 : 0.5);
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
// Where to draw a racer: between its last two physics steps, so motion is smooth whatever the screen's refresh rate.
function viewOf(r, live) {
  const a = live && sim.alpha != null ? sim.alpha : 1;
  if (r.ps == null || a >= 1) { r.rs = r.s; r.rd = r.d; r.rphi = r.phi; r.rvphi = r.vphi; r.rh = r.h || 0; return; }
  r.rs = td.wrap(r.ps + td.delta(r.s, r.ps) * a);
  r.rd = r.pd + (r.d - r.pd) * a;
  r.rh = r.ph + (r.h - r.ph) * a;
  r.rphi = r.pphi + (r.phi - r.pphi) * a;
  r.rvphi = r.pvphi + (r.vphi - r.pvphi) * a;
}
function placeShip(i, r, dt, gasOn) {
  const ship = ships[i];
  td.frame(r.rs, P, T, R, N);
  const hover = 0.95 + 0.06 * Math.sin(G.time * 3.1 + i * 1.7);
  pos.copy(P).addScaledVector(R, r.rd).addScaledVector(N, hover + r.rh);
  // The nose is drawn turned a bit further than the physics says, so a turn reads clearly on screen.
  const yawShown = r.rphi * 1.6 + (r.drifting ? r.slip * 0.7 : 0);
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
  ship.turnHead(r.steer);
  // In the air: nose up on the way up, then a full backflip or a double corkscrew, then nose down for the landing.
  let pitch = 0;
  if (r.air) {
    const u = clamp(r.airT / r.airDur, 0, 1), k = clamp((u - 0.1) / 0.66, 0, 1), e = k * k * k * (k * (6 * k - 15) + 10);
    if (r.fall > 0) { pitch = -r.fall * 2.6; spin += r.fall * 3.4; }
    else { pitch = 0.34 * (1 - 2 * u); if (r.trick) spin += r.trick * Math.PI * 4 * e; else pitch += Math.PI * 2 * e; }
  } else if (r.landT > 0) { const u = r.landT / 0.5; hop -= 0.5 * Math.sin(u * Math.PI) * u; pitch = -0.08 * u; }
  else if (r.rh > 0.05) pitch = 0.13; // driving up the ramp
  const whirl = r.spinT > 0 ? (() => { const u = 1 - r.spinT / 0.9; return Math.PI * 4 * u * (2 - u); })() : 0; // hit by an asteroid
  ship.pitch = r.air ? pitch : damp(ship.pitch > 3 ? ship.pitch - Math.PI * 2 : ship.pitch || 0, pitch, 12, dt);
  ship.body.position.y = hop;
  ship.body.rotation.set(0.03 * ship.bs + (r.hitT > 0.3 ? 0.08 : 0) + ship.pitch, whirl, -ship.lean - spin);
  // The shadow stays on the road below and fades with height; over a gap there is no road to fall on.
  const lift = td.liftAt(r.rs);
  ship.setFx(ship.pw, Math.max(ship.bs, r.air && !(r.fall > 0) ? 0.55 : 0), G.time + i, hover + r.rh - lift, !td.gapAt(r.rs) && r.rh - lift < 14);
  nozL.copy(pos).addScaledVector(right, -ship.nx).addScaledVector(back, 2.3);
  nozR.copy(pos).addScaledVector(right, ship.nx).addScaledVector(back, 2.2);
  trails.update(i, dt, nozL, nozR, right, ship.engine, r.v > 20 ? 0.04 * ship.pw + 0.3 * ship.bs + (r.air ? 0.35 : 0) : 0, ship.fresh);
  ship.fresh = false;
  if (i === 0) { shipPos.copy(pos); shipN.copy(N); shipFwd.copy(fwd); shipRight.copy(right); }
}

function updateCamera(dt) {
  const p = sim.player;
  td.frame(p.rs, P, T, R, N);
  const sf = clamp(p.v / TUNE.vmax, 0, 1.45), portrait = camera.aspect < 1;
  let fov;
  if (cam.mode === 'chase') {
    // Flying: the camera swings out to one side and pulls back to show the trick, and is home again before the landing.
    const u = p.air && !(p.fall > 0) ? clamp(p.airT / p.airDur, 0, 1) : 0;
    cam.fly = damp(cam.fly || 0, calm ? 0 : u > 0.03 && u < 0.66 ? 1 : 0, u ? 4.2 : 6, dt);
    if (p.air && p.airT < 0.05) cam.side = p.trick || (p.rd > 0 ? -1 : 1);
    // Diving: a wider view that shakes a little more the steeper the road drops.
    const loop = td.loopAt(p.rs);
    cam.dive = damp(cam.dive || 0, p.air || loop ? 0 : clamp((-td.slopeAt(p.rs) - 0.25) / 0.4, 0, 1), 3, dt);
    cam.d = damp(cam.d, p.rd, 9, dt);
    cam.roll = damp(cam.roll, calm ? 0 : clamp(p.steer * 0.035 + p.slip * 0.15, -0.08, 0.08), 5, dt);
    cam.ang = damp(cam.ang, p.rphi * 0.3 + p.rvphi * 0.3, 5, dt);
    cam.bv = damp(cam.bv, p.boosting || p.padT > 0 ? 1 : 0, 4, dt);
    const dist = 6.9 + 0.7 * sf + 1.3 * cam.bv + (portrait ? 3.6 : 0), height = 3.6 + 0.2 * sf + (portrait ? 1.1 : 0);
    // The view follows the road averaged over 120 metres around the ship, so it glides through quick wiggles instead of
    // whipping left and right. Not in loops, twists and jumps, where the road turns over (glide fades out there).
    const s0 = p.rs, over = loop || p.air || td.feat.twists.some((w) => s0 > w.s0 - 60 && s0 < w.s1 + 60) || td.feat.loops.some((l) => s0 > l.s0 - 70 && s0 < l.s1 + 60);
    cam.glide = damp(cam.glide ?? 0, over ? 0 : 1, 3, dt);
    let lead = 0;
    if (cam.glide > 0.01) { for (let k = -2; k <= 4; k++) { td.frame(s0 + k * 17, null, tmp); lead += tmp.dot(R) / 7; } }
    cam.lead = Math.asin(clamp(lead, -0.5, 0.5)) * cam.glide;
    const swing = cam.lead + cam.ang + cam.fly * 0.42 * (cam.side || 1);
    const c = Math.cos(swing), s = Math.sin(swing);
    fwd.copy(T).multiplyScalar(c).addScaledVector(R, s);
    pos.copy(P).addScaledVector(R, cam.d).addScaledVector(N, height + p.rh * 0.86 - cam.fly * 1.7 + cam.dive * 2.6).addScaledVector(fwd, -dist - cam.fly * 4.6);
    look.copy(P).addScaledVector(R, p.rd).addScaledVector(N, 0.95 + p.rh * 0.92 - cam.dive * 0.6).addScaledVector(fwd, 11 - cam.fly * 7);
    // The camera is slow to tip over the crest, so for a moment you look out over the edge before the plunge.
    if (loop) cam.pitch = damp(cam.pitch ?? 0, 0, 6, dt);
    const tip = loop ? 0 : clamp(((cam.pitch = damp(cam.pitch ?? T.y, T.y, 2.6, dt)) - T.y) * 0.75, -0.3, 0.5);
    pos.addScaledVector(N, tip * 9); look.addScaledVector(N, tip * 5);
    fov = (portrait ? 84 : 70) + 11 * Math.min(sf, 1) + 11 * cam.bv * (1 - cam.dive) + 15 * cam.dive - 4 * cam.fly;
  } else {
    if (!cam.drag) cam.orbit += dt * (G.state === 'finished' ? 0.5 : 0.05);
    const rad = (G.state === 'finished' ? 11 : 12) * (portrait ? 1.35 : 1), h = 3.2;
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
    camera.position.addScaledVector(tmp, -3.4);
  }
  if (cam.shake > 0.01) {
    if (calm) cam.shake *= 0.3;
    camera.position.x += (Math.random() - 0.5) * cam.shake * 0.5; camera.position.y += (Math.random() - 0.5) * cam.shake * 0.5; camera.position.z += (Math.random() - 0.5) * cam.shake * 0.5;
    cam.shake *= Math.exp(-5 * dt);
  }
  if (cam.mode === 'chase' && cam.dive > 0.05 && !calm) camera.position.addScaledVector(N, (Math.random() - 0.5) * 0.07 * cam.dive).addScaledVector(R, (Math.random() - 0.5) * 0.05 * cam.dive);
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

// Small place numbers floating over the ships near the player.
function updateTags(live) {
  tags.hide();
  if (!live || cam.mode !== 'chase') return;
  const p = sim.player;
  let list = sim.racers, placeOf = (r) => r.place;
  if (G.online) { const order = onlineList(); list = [...remotes.values()].filter((r) => r.present); placeOf = (r) => order.findIndex((x) => x.peer === r.peer) + 1; }
  for (const r of list) {
    if (r === p) continue;
    const gap = r.dist - p.dist;
    if (gap < 6 || gap > 260) continue;
    td.frame(r.rs, P, null, R, N);
    tags.show(r.id, placeOf(r), pos.copy(P).addScaledVector(R, r.rd).addScaledVector(N, 2.6 + (r.rh || 0)), clamp((gap - 6) / 8, 0, 1) * clamp((260 - gap) / 60, 0, 1));
  }
}
let boostWas = false, mapTick = 0, hudTick = 0;
function update(dt) {
  G.time += dt;
  const inp = input.read();
  const p = sim.player;
  if (G.onlinePaused && G.resumeT > 0) { // everyone agreed: 3, 2, 1, go
    const was = Math.ceil(G.resumeT); G.resumeT -= dt;
    const n = Math.ceil(G.resumeT);
    if (G.resumeT <= 0) { G.resumeT = 0; G.onlinePaused = false; hud.count('GO', true); audio.sfx('go'); }
    else if (n !== was) { hud.count(String(n)); audio.sfx('count'); }
  }
  if (G.state === 'countdown' && !G.onlinePaused) {
    G.countT -= dt;
    const n = Math.ceil(G.countT);
    if (n !== G.countN && n <= 3) {
      G.countN = n;
      if (n > 0) { hud.count(String(n)); audio.sfx('count'); }
      else { hud.count('GO', true); audio.sfx('go'); sim.running = true; G.state = 'race'; }
    }
  }
  const live = G.state === 'countdown' || G.state === 'race' || G.state === 'finished';
  if (G.onlinePaused) { inp.steer = 0; inp.gas = false; inp.boost = false; inp.drift = false; inp.dash = 0; inp.throw = false; }
  if (live && !G.onlinePaused) { sim.step(dt, inp); handleEvents(); }
  if (G.state === 'race') {
    const at = td.feat.drops.some((d) => { const into = td.delta(p.s, d.s0); return into > 0 && into < 60; });
    if (at && !G.dived) audio.sfx('drop');
    G.dived = at;
    const lp = td.loopAt(p.s);
    if (lp && !G.looped) { audio.sfx('loop'); hud.message('LOOP THE LOOP', '', 1300); }
    G.looped = !!lp;
  }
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
    if (G.finT > 2.4 && !G.resultsShown) { G.resultsShown = true; G.onlinePaused = false; showResults(); }
    // Friends still racing: keep the results table up to date.
    if (G.online && G.resultsShown && hud.sheet === 'results' && (G.resT = (G.resT || 0) + dt) > 0.5) { G.resT = 0; hud.drawResults(onlineResults()); }
  }

  const R_ = sim.racers;
  if (G.online && live) updateRemotes(dt, p);
  for (let k = 0; k < R_.length; k++) {
    const r = R_[k];
    viewOf(r, live);
    const gasOn = sim.running ? r.ctl.gas : (r.isPlayer && G.state === 'countdown' ? inp.gas : false);
    placeShip(r.id, r, dt, gasOn);
  }
  trails.commit();
  drawShots(G.onlinePaused ? 0 : dt);
  if (G.state === 'race' && dt > 0 && !G.onlinePaused) steerFx(p);
  updateCamera(dt);
  // A rival right in front of the lens would hide the whole race: leave it out until it moves on.
  if (live && cam.mode === 'chase') for (let i = 1; i < ships.length; i++) {
    const g = ships[i].group, near = tmp.setFromMatrixPosition(g.matrix).distanceToSquared(camera.position) < 30;
    if (near) { g.visible = false; ships[i].hid = true; } else if (ships[i].hid) { g.visible = G.online ? g.visible : i < R_.length; ships[i].hid = false; }
  }
  for (let i = 1; i < ships.length; i++) {
    const s = ships[i], m = Q.farShip * (s.far ? 0.9 : 1), far = tmp.setFromMatrixPosition(s.group.matrix).distanceToSquared(camera.position) > m * m;
    if (far !== s.far) s.setFar(far);
  }
  updateTags(live);
  // The player's engines light up the road.
  const e = ships[0].engine, pw = ships[0].pw, bs = ships[0].bs;
  engineLight.color.setRGB(e.r, e.g, e.b);
  engineLight.intensity = 45 * pw + 80 * bs;
  engineLight.position.copy(shipPos).addScaledVector(shipFwd, -3.6).addScaledVector(shipN, 0.5);

  trackMesh.tick(G.time, sim.time, clamp(p.v / TUNE.vmax, 0, 1));
  space.tick(G.time, dt, camera);
  hemi.intensity = 0.95 + 2.2 * space.flash();
  const sf = clamp(p.v / TUNE.vmax, 0, 1.45);
  streaks.update(camera, cam.vel, cam.mode === 'chase' ? clamp((sf - 0.3) * 1.3, 0, 1.4) : 0);
  particles.update(dt, vh * renderer.getPixelRatio() / (2 * Math.tan((camera.fov * Math.PI) / 360)));
  if (blurPass) {
    const amt = cam.mode === 'chase' && Q.blur && !calm ? clamp((sf - 0.5) * 0.09, 0, 0.055) + 0.04 * cam.bv : 0;
    blurPass.enabled = amt > 0.004; blurPass.uniforms.uAmount.value = amt;
  }

  hudTick++;
  if (live) {
    if (G.onlinePaused) audio.quiet(); else audio.engine(sf, (sim.running ? p.ctl.gas : inp.gas) ? 1 : 0.2, ships[0].bs, p.wallT > 0 && p.v > 20 ? 1 : p.drifting && Math.abs(p.slip) > 0.08 ? 0.3 : 0);
    if (hudTick % 2 === 0) { // the numbers change 30 times a second, which is plenty
    const op = G.online ? onlinePlace() : null;
    hud.race({
      place: op ? op.place : p.place, total: op ? op.total : R_.length, lap: clamp(p.lapDone + 1, 1, G.laps), laps: G.laps,
      time: p.finished ? p.finishTime : sim.raceTime, best: isFinite(p.bestLap) ? p.bestLap : save.records.lap[trackKey(td.id)],
      speed: p.v * 3.6, energy: p.energy, boosting: p.boosting, recharge: p.inRecharge, wrong: G.wrongT > 0.7, ammo: p.ammo,
    });
    }
    if (mapTick++ % (touchDevice ? 3 : 2) === 0) hud.drawMap(G.online ? [...R_, ...[...remotes.values()].filter((r) => r.present)] : R_);
  }

  // Keep it smooth: every second of racing, check the frame rate. Below 50 the picture gets a little softer (never below
  // FLOOR), then the graphics level steps down. Each change costs a moment, so nothing goes back up during a race: that happens on the menu (toMenu).
  // A phone in battery saver is held at 30 whatever we do. If nothing helped, the picture gets its quality back after the race.
  if ((G.state === 'race' || G.state === 'countdown') && dt > 0 && !G.onlinePaused && !perf.lock && !(window.__zg && window.__zg.noAuto)) {
    perf.t += dt; perf.frames++;
    if (perf.t >= 1) {
      const fps = perf.frames / perf.t; perf.t = 0; perf.frames = 0;
      if (perf.skip > 0) perf.skip--;
      else tuneSpeed(fps);
      perf.lastFps = fps;
    }
  }
}
function tuneSpeed(fps) {
  if (fps >= 50) { if (fps >= 57) perf.good++; return; }
  perf.good = 0;
  if (!perf.from) perf.from = { fps, scale: perf.scale, quality };
  const now = pixelRatio(), min = minRatio(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  if (now > min + 0.02) { perf.bad = Math.min(perf.bad, perf.scale); perf.scale = Math.max(min / (now / perf.scale), perf.scale * 0.85); resize(); }
  else if (quality !== 'low') setSetting('quality', quality === 'high' ? 'medium' : 'low', true);
  else if (fps < 26 && !perf.deep) { perf.deep = true; perf.scale = Math.min(perf.scale, FLOOR.last / FLOOR.pr); resize(); }
  else { perf.lock = true; if (fps < perf.from.fps + 4) perf.restore = perf.from; return; }
  perf.skip = 1; // the second with the change in it does not count
}

// ---------- track builder ----------
function buildOpen() {
  const t = findTrack(save.settings.track);
  const saved = t && t.custom ? save.custom.find((c) => c.id === t.id) : null;
  hud.open('build');
  builder.open(saved || null);
}
// Saves a design (replacing `editing`, the saved one it was changed from) and picks it on the menu.
function saveDesign(design, editing) {
  const res = makeTrackDef(design);
  if (res.error) return editing;
  res.def.saved = true; registerTrack(res.def);
  const entry = { id: res.def.id, ...design };
  const i = editing ? save.custom.indexOf(editing) : -1;
  if (i >= 0) {
    if (editing.id !== entry.id && !save.custom.some((c, j) => j !== i && c.id === editing.id)) unregisterTrack(editing.id);
    save.custom[i] = entry;
  } else {
    const same = save.custom.findIndex((c) => c.id === entry.id);
    if (same >= 0) save.custom[same] = entry; else save.custom.unshift(entry);
    if (save.custom.length > 12) { const old = save.custom.pop(); unregisterTrack(old.id); hud.toast('You can keep 12 tracks. The oldest one was removed.'); }
  }
  store(save);
  setSetting('track', entry.id);
  return entry;
}
function raceDesign(design, mode) {
  builder.editing = saveDesign(design, builder.editing);
  startRace(mode);
}
function removeDesign(entry) {
  save.custom = save.custom.filter((c) => c !== entry);
  if (!save.custom.some((c) => c.id === entry.id)) unregisterTrack(entry.id);
  store(save);
  if (!findTrack(save.settings.track) || save.settings.track === entry.id) setSetting('track', 'highway');
  hud.sync(save);
}

// ---------- race friends ----------
function notHere() {
  return 'Race friends works when everyone opens the game from its Claude link. Ask the owner to share it.';
}
function lookArr() { return [save.look.design, save.look.paint, save.look.engine]; }
function cfg() { return { track: save.settings.track, laps: save.settings.laps, name: (findTrack(save.settings.track) || TRACKS[0]).name }; }
function base() { return { look: lookArr(), cfg: cfg() }; }
const FAIL = {
  short: 'A race code has 5 letters and numbers.',
  nohost: 'There is no race with that code right now. Check the code and try again.',
  full: 'That race is full. A race can have 10 players.',
  denied: 'You cannot join races in this game. Ask the owner to share it with you.',
  unreachable: 'Could not reach the race. Check your internet and try again.',
  unavailable: notHere(),
};
async function friendsCreate() {
  if (!friends.available) { hud.friendNote(notHere()); return; }
  hud.friendNote('Making a race...');
  try { await friends.create(base()); hud.friendNote(''); G.lastGo = null; } catch (e) { hud.friendNote(FAIL[e.message] || FAIL.unreachable); }
  drawFriends();
}
async function friendsJoin(code) {
  if (!friends.available) { hud.friendNote(notHere()); return; }
  code = cleanCode(code);
  hud.friendNote('Looking for race ' + code + '...');
  try {
    await friends.join(code, base());
    const g = friends.goOrder();
    G.lastGo = g ? g.n : null; // a race already running is not joined halfway: wait for the next one
    hud.friendNote('');
  } catch (e) { hud.friendNote(FAIL[e.message] || FAIL.unreachable); }
  drawFriends();
}
async function friendsLeave() {
  await friends.leave();
  remotes.clear(); G.lastGo = null;
  hud.friendNote('');
  drawFriends();
}
function friendsStart() {
  if (!friends.host) return;
  const t = findTrack(save.settings.track);
  const go = friends.start(save.settings.track, save.settings.laps, t && t.custom ? packDesign(t.design) : null);
  if (go) { G.lastGo = go.n; startOnline(go); }
}
function startOnline(go) {
  startRace('online', go);
}
function backToLobby() {
  toMenu();
  hud.open('friends');
}
// Everything a friend sends changes the lobby; a new start order from the host starts the race here.
function onFriends() {
  // Names are looked up only when someone joins or leaves, not on every position update.
  const ids = friends.peers.filter((p) => p.kind === 'viewer'), key = ids.map((p) => p.peer).join();
  if (key !== G.namesKey) { G.namesKey = key; friends.names(ids).then((m) => { names = m; drawFriends(); }); }
  if (friends.room && !friends.host) {
    const g = friends.goOrder(), me = friends.me();
    if (g && g.n !== G.lastGo && me && g.order.includes(me.peer) && (G.state === 'menu' || G.state === 'finished')) {
      G.lastGo = g.n;
      // A track the host built: make it here from the design the host sent.
      if (!findTrack(g.track)) {
        const design = unpackDesign(g.d), res = design && makeTrackDef(design);
        if (!res || res.error || res.def.id !== g.track) { hud.toast('Could not load the host\'s track.'); return; }
        registerTrack(res.def);
      }
      hud.toast('The race is starting!', 1500);
      startOnline(g);
    }
  }
  drawFriends();
}
function drawFriends() {
  if (!hud || hud.sheet !== 'friends') return;
  const players = friends.peers.filter((p) => p.kind === 'viewer').slice()
    .sort((a, b) => (b.presence && b.presence.h === 1) - (a.presence && a.presence.h === 1) || (a.peer < b.peer ? -1 : 1))
    .map((p) => {
      const st = friends.state(p);
      return { name: names[p.peer] || (p.sameTab ? 'You' : 'Player'), you: p.sameTab, host: !!(p.presence && p.presence.h === 1),
        status: st.ph === 'race' ? 'RACING' : st.ph === 'done' ? 'FINISHED' : 'READY' };
    });
  const g = friends.goOrder(), me = friends.me();
  const racing = friends.others().some((p) => friends.state(p).ph === 'race');
  hud.drawFriends({
    available: friends.available, inRoom: !!friends.room, code: friends.code, host: friends.host, players,
    config: friends.host ? { track: save.settings.track, laps: save.settings.laps } : friends.config(),
    canStart: friends.host && !racing,
    waiting: !friends.host && racing && g && me && !g.order.includes(me.peer),
  });
}
// Grid slots, other players' ships, and the start message for a friends race.
function setupOnline(go) {
  G.go = go;
  remotes.clear();
  const me = friends.me(), p = sim.player;
  const k = Math.max(0, me ? go.order.indexOf(me.peer) : 0);
  const g = td.grid(k);
  p.dist = g.dist; p.s = td.wrap(g.dist); p.d = g.d; p.ps = null; cam.d = p.d;
  let i = 1;
  for (const peer of go.order) {
    if (me && peer === me.peer) continue;
    if (i >= ships.length) break;
    const gg = td.grid(go.order.indexOf(peer));
    remotes.set(peer, { id: i, peer, isPlayer: false, present: false, grid: gg, dist: gg.dist, s: td.wrap(gg.dist), d: gg.d, phi: 0, v: 0, steer: 0, slip: 0, h: 0, air: false, airT: 0, airDur: 1, trick: 0, fall: 0, landT: 0,
      boosting: false, drifting: false, padT: 0, hitT: 0, dashT: 0, dashDir: 1, ddPrev: 0, fin: null, lapDone: 0, ctl: { gas: true }, th: 0, hb: 0, spinT: 0, upd: -1, recv: 0, tx: gg.dist, look: null });
    i++;
  }
  sim.others = [...remotes.values()];
  for (let j = 1; j < ships.length; j++) { ships[j].group.visible = false; trails.hide(j); }
  friends.send({ ph: 'race', r: go.n, fin: null, look: lookArr(), th: null, hb: null, pn: 0, pr: 0, pf: 0 });
  hud.message(`FRIENDS RACE<small>${go.order.length} PLAYERS, ${go.laps} ${go.laps === 1 ? 'LAP' : 'LAPS'}</small>`, '', 2600);
}
// Pausing a friends race. Nobody is in charge: every player publishes the number of the newest pause they know (pn) and
// the pause they agreed to end (pr). A higher pn from anyone stops the race here too. The race goes on, after 3, 2, 1,
// when every player who is still racing has agreed. Players who finished or left are not waited for.
function freezeOnline(n, by) {
  G.pn = n; G.onlinePaused = true; G.resumeT = 0; G.ready = false; G.force = false; G.waitT = 0; G.pausedBy = by; G.pauseKey = '';
  input.clear(); hud.count(null); audio.quiet();
  friends.send({ pn: n, pr: 0, pf: 0, sp: 0 });
  hud.returnTo = null; hud.open('pause');
}
function pauseTogether(dt) {
  const racing = [...remotes.values()].filter((r) => r.present && r.racing), who = (r) => names[r.peer] || 'Player';
  for (const r of racing) if (r.pn > G.pn) freezeOnline(r.pn, who(r));
  if (!G.onlinePaused || G.resumeT > 0) return;
  const ok = (r) => r.pn === G.pn && r.pr === G.pn, missing = racing.filter((r) => !ok(r));
  if (G.ready && (!missing.length || G.force || racing.some((r) => r.pn === G.pn && r.pf === G.pn))) {
    hud.returnTo = null; hud.sheet = null; document.getElementById('sheet').hidden = true; input.clear();
    if (G.state === 'countdown') { G.onlinePaused = false; G.countT = 3; G.countN = 4; } // paused before the start: just count again
    else { G.resumeT = 3; hud.count('3'); audio.sfx('count'); }
    return;
  }
  if (G.ready) G.waitT += dt;
  const o = { by: G.pausedBy, ready: G.ready, missing: missing.map(who), keen: racing.filter(ok).map(who), skip: G.ready && G.waitT > 20 }, key = JSON.stringify(o);
  if (key !== G.pauseKey && hud.sheet === 'pause') { G.pauseKey = key; hud.drawPause(o); }
}
let lastSend = 0;
function updateRemotes(dt, p) {
  const now = performance.now();
  const byPeer = new Map(friends.peers.map((q) => [q.peer, q]));
  for (const r of remotes.values()) {
    const q = byPeer.get(r.peer);
    const st = q ? friends.state(q) : null;
    const inRace = st && (st.ph === 'race' || st.ph === 'done') && st.r === G.go.n;
    r.present = !!q;
    r.racing = !!inRace && st.ph === 'race' && !st.fin; r.pn = inRace ? st.pn : 0; r.pr = inRace ? st.pr : 0; r.pf = inRace ? st.pf : 0;
    if (q && st && (!r.look || r.look.design !== st.look.design || r.look.paint !== st.look.paint || r.look.engine !== st.look.engine)) { r.look = st.look; ships[r.id].setLook(st.look); ships[r.id].fresh = true; }
    ships[r.id].group.visible = r.present;
    if (!r.present) { trails.hide(r.id); continue; }
    if (!inRace) { r.dist = r.grid.dist; r.s = td.wrap(r.dist); r.d = r.grid.d; r.v = 0; r.h = 0; r.air = false; continue; }
    if (q.updatedAt !== r.upd) { r.upd = q.updatedAt; r.recv = now; r.tx = st.x; }
    // Their last report, moved on by their speed for the time since it arrived (at most half a second).
    const target = r.tx + (st.fin ? 0 : st.sp * Math.min(0.5, (now - r.recv) / 1000));
    r.dist = Math.abs(target - r.dist) > 80 ? target : damp(r.dist, target, 9, dt);
    r.s = td.wrap(r.dist);
    r.d = damp(r.d, st.d, 10, dt);
    r.phi = st.a; r.slip = st.sl; r.steer = st.st; r.v = st.sp;
    r.boosting = !!(st.f & 1); r.drifting = !!(st.f & 2); r.padT = st.f & 4 ? 0.2 : 0; r.hitT = st.f & 8 ? 0.4 : 0;
    if (st.dd && !r.ddPrev) { r.dashT = TUNE.dashTime; r.dashDir = st.dd; }
    r.h = Math.abs(st.h - r.h) > 12 ? st.h : damp(r.h, st.h, 14, dt);
    r.air = st.au > 0; r.airT = r.air ? (r.airT > 0 ? damp(r.airT, st.au, 14, dt) : st.au) : 0; r.trick = st.tk; r.fall = st.h < -0.5 ? 0.4 : 0;
    r.ddPrev = st.dd; r.dashT = Math.max(0, r.dashT - dt);
    r.fin = st.fin; r.finished = !!st.fin; r.lapDone = st.lap; r.spinT = Math.max(0, r.spinT - dt);
    // They threw an asteroid, or were hit by one.
    const meP = friends.me(), my = meP ? meP.peer : '';
    if (st.th && st.th.n > r.th) {
      r.th = st.th.n;
      if (Math.abs(st.th.x - st.x) < 500 && sim.shots.length < 40) {
        const at = st.th.to === my && my;
        sim.addShot(r, st.th.x, st.th.d, st.th.v, at ? p : remotes.get(st.th.to) || null);
        if (at && !p.finished) { hud.message('ASTEROID BEHIND YOU<small>ROLL TO DODGE</small>', 'warn', 1100); audio.sfx('zap'); }
      }
    }
    if (st.hb && st.hb.n > r.hb) {
      r.hb = st.hb.n; r.spinT = 0.9;
      const from = st.hb.by === my ? p : remotes.get(st.hb.by), k = sim.shots.findIndex((q) => q.owner === from);
      if (k >= 0) sim.shots.splice(k, 1); // it broke on that ship, so it cannot hit anyone else
      if (st.hb.by === my && my) hitMsg(names[r.peer] || 'Player');
    }
  }
  for (const r of remotes.values()) if (r.present) { viewOf(r, false); placeShip(r.id, r, dt, true); }
  if (G.state === 'race' || G.state === 'countdown') pauseTogether(dt);
  // Send this player's state about 20 times a second.
  if (now - lastSend > 48) {
    lastSend = now;
    const f = (p.boosting ? 1 : 0) | (p.drifting ? 2 : 0) | (p.padT > 0 ? 4 : 0) | (p.hitT > 0.3 ? 8 : 0);
    friends.send({ ph: p.finished ? 'done' : 'race', r: G.go.n, x: Math.round(p.dist * 10) / 10, d: Math.round(p.d * 100) / 100,
      a: Math.round(p.phi * 1000) / 1000, sl: Math.round(p.slip * 100) / 100, st: Math.round(p.steer * 100) / 100, sp: G.onlinePaused ? 0 : Math.round(p.v * 10) / 10,
      y: Math.round(p.h * 100) / 100, au: p.air ? Math.max(0.01, Math.round(clamp(p.airT / p.airDur, 0, 1) * 1000) / 1000) : 0, tk: p.trick,
      pn: G.pn, pr: G.onlinePaused && !G.ready ? 0 : G.pn, pf: G.force ? G.pn : 0, // again every time, in case one got lost
      th: G.th, hb: G.hb, f, dd: p.dashT > 0 ? p.dashDir : 0, lap: Math.max(0, p.lapDone), fin: p.finished ? Math.round(p.finishTime * 1000) / 1000 : null });
  }
  // The host left: carry on alone.
  if (G.state === 'race' && friends.room && !friends.hostPeer()) {
    G.noHostT = (G.noHostT || 0) + dt;
    if (G.noHostT > 4 && !G.noHostSaid) { G.noHostSaid = true; hud.toast('The host left. You can still finish the race.'); }
  } else G.noHostT = 0;
}
// Everyone in this friends race, in race order: finished players by time, then by distance.
function onlineList() {
  const p = sim.player, me = friends.me();
  const list = [{ peer: me ? me.peer : 'me', you: true, dist: p.dist, fin: p.finished ? p.finishTime : null, v: p.v }];
  for (const r of remotes.values()) if (r.present || r.fin) list.push({ peer: r.peer, you: false, dist: r.dist, fin: r.fin, v: r.v });
  list.sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.dist - a.dist));
  return list;
}
function onlinePlace() {
  const list = onlineList();
  return { place: list.findIndex((x) => x.you) + 1, total: list.length };
}
function onlineResults() {
  const p = sim.player, list = onlineList();
  return {
    coins: G.paid ? WIN_COINS : 0, mode: 'online', laps: G.laps, levelLabel: '', rank: () => null, place: list.findIndex((x) => x.you) + 1, total: list.length,
    time: p.finishTime, bestLap: p.bestLap, newLap: !!G.newLap, newRace: false, topSpeed: G.topSpeed * 3.6, lapTimes: p.lapTimes,
    table: list.map((x, i) => ({ place: i + 1, name: x.you ? 'You' : names[x.peer] || 'Player', you: x.you, time: x.fin || 0, racing: !x.fin })),
  };
}

function render() {
  if (G.shipView && garage) { // the garage goes through the same glow and smoothing as the race
    if (composer) { const r = composer.passes[0]; r.scene = garage.scene; r.camera = garage.camera; if (blurPass) blurPass.enabled = false; draw(); r.scene = scene; r.camera = camera; }
    else renderer.render(garage.scene, garage.camera);
    return;
  }
  draw();
}
function draw() {
  if (composer) {
    // The scene is always drawn into the same one of the two buffers, so only that one needs depth and smooth edges.
    composer.readBuffer = composer.renderTarget2; composer.writeBuffer = composer.renderTarget1;
    composer.render();
  } else renderer.render(scene, camera);
  while (oldMats.length) oldMats.pop().dispose();
}

let last = 0, pausedFrames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (document.hidden) return;
  if (canvas.clientWidth !== vw || canvas.clientHeight !== vh) resize();
  if (G.shipView && garage && G.state === 'menu') { garage.update(dt, scene.environment, vw, vh); render(); return; }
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

// Two fingers on the screen at once (gas and steer, say) must never zoom the page. iPhones ignore the page's
// "no zoom" setting, so the zoom gesture itself is cancelled here.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

boot().catch((e) => { console.error(e); fail('The game could not start. Reload the page to try again.'); });
