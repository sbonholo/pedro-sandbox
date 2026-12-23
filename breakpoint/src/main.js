// Breakpoint: boot, the frame loop, game states (menu / intro / countdown / play / watching / finale / results),
// the camera, and the wiring between the match simulation, the pictures, the sound and the menus.
import * as THREE from './three.js';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js';
import { GTAOPass } from '../vendor/addons/postprocessing/GTAOPass.js';
import { Match, DT, MODES, TEAMS } from './sim/match.js';
import { ARENAS, ARENA_ORDER } from './sim/arenas.js';
import { ABILITIES } from './sim/player.js';
import { Deck, Sweeper } from './sim/pieces.js';
import { Bot } from './sim/bots.js';
import { rng } from './core/util.js';
import { closest } from './sim/shapes.js';
import { makeTextures, disposeTextures } from './gfx/textures.js';
import { ArenaView } from './gfx/arenaView.js';
import { Character, resetCharacterMaterials } from './gfx/character.js';
import { Fx } from './gfx/fx.js';
import { GameAudio } from './core/audio.js';
import { Input } from './core/input.js';
import { load, store, wipe } from './core/save.js';
import { initTutorial, startTutorial, lesson } from './ui/tutorial.js';
import { Board, boardKey } from './core/board.js';
import { Hud } from './ui/hud.js';
import * as PR from './meta/progress.js';
import { clamp, damp, dampAngle, wrapPi, hashStr, fmtTime, ordinal, lerp, TAU } from './core/util.js';

const VERSION = '0.1.0';
const PRESETS = {
  low: { pr: 1, shadow: 0, tex: 256, fxq: 0, msaa: 0, post: false, ao: false, normals: false, lite: true, aniso: 1 },
  medium: { pr: 1.5, shadow: 1024, tex: 512, fxq: 1, msaa: 0, post: true, ao: false, normals: true, lite: false, aniso: 4 },
  high: { pr: 2, shadow: 2048, tex: 1024, fxq: 2, msaa: 4, post: true, ao: false, normals: true, lite: false, aniso: 8 },
  ultra: { pr: 2, shadow: 4096, tex: 1024, fxq: 2, msaa: 4, post: true, ao: true, normals: true, lite: false, aniso: 16 },
  cinematic: { pr: 3, shadow: 4096, tex: 1024, fxq: 2, msaa: 4, post: true, ao: true, normals: true, lite: false, aniso: 16 },
};
const PRESET_ORDER = ['low', 'medium', 'high', 'ultra', 'cinematic'];
const Final = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.32 }, uBlur: { value: 0 }, uSat: { value: 1.06 }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uBlur, uSat; uniform vec3 uTint; varying vec2 vUv;
    void main(){ vec2 d = vUv - vec2(0.5, 0.46); vec4 c;
      if (uBlur > 0.002) { c = vec4(0.0); float tot = 0.0, e = smoothstep(0.1, 0.8, length(d));
        for (int i = 0; i < 10; i++) { float t = float(i) / 9.0, w = 1.0 - t * 0.6; c += texture2D(tDiffuse, vUv - d * uBlur * t * e) * w; tot += w; } c /= tot; } else c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)); c.rgb = mix(vec3(l), c.rgb, uSat) * uTint;
      c.rgb *= 1.0 - uVig * smoothstep(0.38, 1.0, length(d) * 1.2);
      gl_FragColor = c; }`,
};

const canvas = document.getElementById('view');
const params = new URLSearchParams(location.search);
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.documentElement.classList.toggle('touch', touch);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const audio = new GameAudio(), input = new Input(canvas), board = new Board();
let P, hud, renderer, scene, camera, composer = null, bloom = null, finalPass = null, gtao = null, Q, T = null, texSize = 0;
let M = null, view = null, fx = null, chars = [], me = null, ring = null;
const G = { state: 'boot', paused: false, acc: 0, time: 0, introT: 0, countT: 0, countN: 0, finT: 0, ranked: false, shake: 0, spect: -1, skip: false, slow: 0, result: null, learn: false, looked: 9, sheet: null, busy: false, steps: 0, featured: [], cardI: 0, lastSeed: 0 };
const perf = { t: 0, n: 0, fps: 60, scale: 1, bad: 0, last: 0 };
const cam = { yaw: 0, pitch: 0.42, dist: touch ? 9.2 : 8.4, tx: 0, ty: 0, tz: 0, fov: 60, pos: new THREE.Vector3(), look: new THREE.Vector3(), blend: 0, from: new THREE.Vector3(), fromQ: new THREE.Quaternion(), orbit: 0 };
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Qt = new THREE.Quaternion();
const near = new Map();

function fail(text) { const t = document.getElementById('loadTxt'), b = document.querySelector('#loading .bar'); if (t) t.textContent = text; if (b) b.hidden = true; }

// ------------------------------------------------------------------------------------------------ quality
function resolveQ() {
  const s = P.settings, preset = PRESETS[s.preset] ? s.preset : touch ? 'medium' : 'high', q = Object.assign({}, PRESETS[preset], { preset });
  if (s.shadows) q.shadow = { off: 0, low: 1024, med: 2048, high: 4096 }[s.shadows];
  if (s.textures) q.tex = { low: 256, med: 512, high: 1024 }[s.textures];
  if (s.effects) q.fxq = { low: 0, med: 1, high: 2 }[s.effects];
  if (s.aa != null) q.msaa = s.aa;
  q.particles = [500, 1300, 2600][q.fxq]; q.bloom = q.post && q.fxq > 0; q.ao = q.ao && q.fxq === 2; q.blur = !!s.blur && q.post && !calm;
  q.shadowKey = q.shadow >= 4096 ? 'high' : q.shadow >= 2048 ? 'med' : q.shadow ? 'low' : 'off'; q.texKey = q.tex >= 1024 ? 'high' : q.tex >= 512 ? 'med' : 'low'; q.fxKey = ['low', 'med', 'high'][q.fxq];
  q.far = s.view === 'near' ? 380 : 2600;
  const max = renderer ? renderer.capabilities.maxTextureSize : 4096; q.shadow = Math.min(q.shadow, max);
  return q;
}
function pixelRatio() { return Math.min(devicePixelRatio || 1, Q.pr) * P.settings.scale * perf.scale; }
function buildComposer() {
  if (composer) { composer.dispose(); composer = null; bloom = null; finalPass = null; gtao = null; }
  renderer.shadowMap.enabled = Q.shadow > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(pixelRatio());
  if (!Q.post) return;
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(Math.max(2, w * pr), Math.max(2, h * pr), { type: THREE.HalfFloatType, samples: Q.msaa });
  composer = new EffectComposer(renderer, rt); composer.setPixelRatio(pr); composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  if (Q.ao) { try { gtao = new GTAOPass(scene, camera, w, h); gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12 }); gtao.blendIntensity = 0.85; composer.addPass(gtao); } catch (e) { gtao = null; } }
  if (Q.bloom) { bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.34, 0.55, 0.92); composer.addPass(bloom); }
  finalPass = new ShaderPass(Final); composer.addPass(finalPass);
  composer.addPass(new OutputPass());
}
function themeBloom() { if (bloom && view) { const b = view.th.bloom; bloom.strength = b[0]; bloom.radius = b[1]; bloom.threshold = b[2]; } }
function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  renderer.setPixelRatio(pixelRatio()); renderer.setSize(w, h, false);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (fx) fx.resize(h * renderer.getPixelRatio(), camera.fov);
}
async function ensureTextures(show) {
  if (T && texSize === Q.tex) return;
  if (T) { disposeTextures(T); resetCharacterMaterials(); }
  T = await makeTextures(Q.tex, Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy()), show ? (k) => hud.loading(0.1 + k * 0.75, 'Making materials…') : null);
  texSize = Q.tex;
}

// ------------------------------------------------------------------------------------------------ building a match
function teardown() {
  for (const c of chars) { scene.remove(c.mesh); if (c.tag) scene.remove(c.tag); c.dispose(); }
  chars = []; if (fx) { fx.dispose(); fx = null; } if (view) { view.dispose(); view = null; } if (ring) { scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); ring = null; }
  near.clear();
}
function pickNow() {
  const p = P.pick; let arena = p.arena, daily = null, seed;
  if (p.mode !== 'speed' && arena === 'daily') arena = 'vertical';
  if (arena === 'daily') { daily = PR.dayKey(); const d = new Date(); arena = ARENA_ORDER[(d.getDate() + d.getMonth()) % 4]; seed = hashStr('daily' + daily); } else if (p.mode === 'speed') seed = hashStr('course-' + arena);
  return { mode: p.mode, arena, daily, seed };
}
async function build(forMatch, ranked) {
  G.busy = true; hud.veil(true); await new Promise((r) => setTimeout(r, forMatch ? 260 : 30));
  teardown();
  Q = resolveQ(); await ensureTextures(false);
  let pk = pickNow();
  if (ranked) pk = { mode: 'classic', arena: ARENA_ORDER[Math.floor(Math.random() * 4)], daily: null };
  const seed = pk.seed != null ? pk.seed : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  G.pk = pk; G.ranked = !!ranked; G.lastSeed = seed;
  const roster = forMatch ? PR.makeRoster(P, pk.mode, seed + 17, ranked) : [{ name: P.name, bot: false, ability: P.ability, team: 0, me: true }];
  M = new Match({ arena: pk.arena, mode: forMatch ? pk.mode : pk.mode === 'speed' ? 'speed' : 'classic', seed, roster });
  me = M.players[0];
  view = new ArenaView(scene, M, T, Q, renderer);
  fx = new Fx(scene, Q, view.mats); fx.resize((canvas.clientHeight || innerHeight) * renderer.getPixelRatio(), camera.fov);
  camera.far = Q.far; camera.updateProjectionMatrix();
  const team = M.mode === 'team';
  M.players.forEach((pl, i) => {
    const r = roster[i], col = team ? new THREE.Color(TEAMS[pl.team].color).getHex() : null;
    const look = r.me ? PR.lookOf(P, col) : Object.assign({}, r.cast.look, team ? { primary: col } : {});
    pl.look = look;
    const c = new Character(look, T, Q, r.me ? null : pl.name, team ? TEAMS[pl.team].color : '#ffc21a');
    scene.add(c.mesh); if (c.tag) scene.add(c.tag); chars.push(c);
  });
  ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.2), transparent: true, opacity: 0.85, depthWrite: false })); ring.renderOrder = 8; scene.add(ring);
  themeBloom();
  audio.setBed(forMatch ? view.M.arena.theme : 'menu');
  try { renderer.compile(scene, camera); } catch (e) { /* older devices compile as they go */ }
  hud.veil(false); G.busy = false; G.acc = 0;
}
async function toMenu() {
  hud.matchEnd(); input.enabled = false; if (document.pointerLockElement) document.exitPointerLock();
  G.state = 'menu'; G.paused = false; G.result = null; G.skip = false;
  await build(false, false);
  me.shieldT = 1e9; cam.orbit = Math.random() * 6;
  PR.refreshChallenges(P); store(P);
  hud.menu(P.pick); audio.startMusic('menu'); audio.theme = 'menu'; audio.setIntensity(0.15);
  if (hud.sheet === 'results' || hud.sheet === 'pause') hud.close();
}
async function startMatch(ranked) {
  if (G.busy) return;
  audio.unlock(); hud.hideMenu(); if (hud.sheet) hud.close();
  await build(true, ranked);
  const A = ARENAS[G.pk.arena], mode = MODES[M.mode];
  G.state = 'intro'; G.introT = 0; G.paused = false; G.result = null; G.skip = false; G.spect = -1; G.shake = 0; G.cardI = 0; G.steps = 0; G.endShown = false;
  if (params.get('demo')) { me.skill = Number(params.get('demo')) || 0.8; G.demo = new Bot(me, rng(seedOf())); }
  G.featured = [0].concat(M.players.slice(1).sort((a, b) => b.skill - a.skill).slice(0, 5).map((p) => p.id));
  hud.matchStart(M, me, touch);
  hud.intro(ranked ? 'Ranked · ' + mode.name : mode.name, M.mode === 'speed' ? (G.pk.daily ? 'Daily course' : A.name + ' course') : A.name, M.mode === 'speed' ? mode.text : A.blurb, touch ? 'Tap to skip' : 'Click or press Enter to skip');
  audio.theme = M.arena.theme; audio.startMusic(M.arena.theme); audio.setIntensity(0.2);
  cam.yaw = me.yaw + Math.PI; cam.pitch = 0.4; cam.orbit = me.yaw + 2.2;
  P.stats.lastPlayed = PR.dayKey();
}
function seedOf() { return G.lastSeed + 99; }
function beginCount() { if (G.state !== 'intro') return; G.state = 'count'; G.countT = 0; G.countN = 4; hud.introEnd(); cam.blend = 1; cam.from.copy(camera.position); cam.fromQ.copy(camera.quaternion); }

// ------------------------------------------------------------------------------------------------ results
function makeResult() {
  const speed = M.mode === 'speed', team = M.mode === 'team';
  const teamPlace = team && M.teams ? M.teams.find((t) => t.team === 0).place : 0;
  return {
    mode: M.mode, arena: G.pk.daily ? 'daily' : G.pk.arena, players: M.players.length, place: me.place || M.alive, ranked: G.ranked,
    time: speed ? (me.done ? me.finishT : M.t) : me.alive ? M.t : me.outT, won: team ? teamPlace === 1 : !!me.win, finished: !!me.done, teamPlace,
    stats: Object.assign({}, me.stats), sudden: !speed && M.sd && (me.alive || me.outT >= M.sdT),
  };
}
function settle() {
  if (G.result) return;
  const r = makeResult(), level0 = P.level, bar0 = P.level >= PR.MAX_LEVEL ? 100 : Math.round(P.xp / PR.xpFor(P.level) * 100);
  if (r.mode === 'speed' && r.finished) {
    if (G.pk.daily) { const d = P.stats.daily; if (!d || d.day !== G.pk.daily || r.time < d.t) P.stats.daily = { day: G.pk.daily, t: r.time }; }
    board.submit({ [boardKey(G.pk.arena, G.pk.daily)]: r.time });
  }
  const out = PR.applyResult(P, r);
  store(P);
  G.result = { result: r, out, level0, bar0 };
}
function showResults() {
  if (G.endShown) return; G.endShown = true;
  settle();
  const speed = M.mode === 'speed', list = M.players.slice().sort((a, b) => a.place - b.place).map((p) => ({ place: p.place, name: p.name, me: p === me, val: speed ? (p.done ? fmtTime(p.finishT) : 'did not finish') : p.alive ? 'survived' : fmtTime(p.outT, false) }));
  const d = Object.assign({}, G.result, { winner: M.winner ? M.winner.name : 'Nobody', order: list, mine: list.find((x) => x.me), teams: M.teams || null });
  G.state = 'results'; input.enabled = false; if (document.pointerLockElement) document.exitPointerLock();
  hud.matchEnd(); hud.open('results', d);
  if (d.out.levels.length || d.out.rankUp) audio.play('level');
}
function finale() {
  if (G.state === 'finale' || G.state === 'results') return;
  G.state = 'finale'; G.finT = 0; G.skip = false; input.enabled = false; if (document.pointerLockElement) document.exitPointerLock();
  const w = M.winner; settle();
  if (w) { w.shieldT = 1e9; const c = chars[w.id]; c.override = (w.look && w.look.pose) || 'cheer'; c.setVisible(true); G.spect = w.id; cam.orbit = w.yaw + 2.6; }
  for (const p of M.players) if (p !== w && p.alive) chars[p.id].override = M.mode === 'speed' && p.done ? 'cheer' : 'idle';
  const mine = w === me || (M.mode === 'team' && w && w.team === 0);
  hud.banner(M.mode === 'speed' ? (me.done ? 'Finished ' + ordinal(me.place) : 'Time is up') : mine ? (M.mode === 'team' ? 'Your team wins' : 'You win') : (w ? w.name + ' wins' : 'No winner'), M.mode === 'team' && w ? 'Team ' + TEAMS[w.team].name : '', 'final');
  hud.bannerT = 6; audio.stopMusic(); audio.play(mine || (M.mode === 'speed' && me.done && me.place <= 3) ? 'win' : 'lose');
  document.getElementById('spect').hidden = true; document.getElementById('abil').hidden = true; document.getElementById('touch').hidden = true;
}

// ------------------------------------------------------------------------------------------------ events from the match
function sound(name, e, k = 1, mine = false) { audio.play(name, mine ? null : [e.x, e.y, e.z], k); }
function handle(e) {
  const mine = e.id === me.id, pl = e.id != null ? M.players[e.id] : null;
  switch (e.type) {
    case 'jump': sound('jump', e, 1, mine); if (!G.skip) fx.dust(e.x, e.y, e.z, 4, 0.7); break;
    case 'djump': sound('djump', e, 1, mine); fx.ring(e.x, e.y + 0.1, e.z, 0.3, 1.5, 0.3, 0x9fe0ff); fx.sparks(e.x, e.y, e.z, 8, 0.8, 1.8, 3, 3); break;
    case 'land': sound('land', e, clamp(e.impact / 14, 0.4, 1.4), mine); chars[e.id].landed(e.impact); fx.dust(e.x, e.y, e.z, e.impact > 14 ? 12 : 5, e.impact > 14 ? 1.4 : 0.8); if (mine && e.impact > 15 && P.settings.shake) G.shake = Math.max(G.shake, 0.25); break;
    case 'slide': sound('slide', e, 1, mine); fx.dust(e.x, e.y, e.z, 6, 1); break;
    case 'mantle': sound('mantle', e, 1, mine); break;
    case 'hit': sound('hit', e, 1, mine); fx.hit(e.x, e.y, e.z); if (mine && P.settings.shake) G.shake = Math.max(G.shake, e.hard ? 0.7 : 0.5); break;
    case 'warn': if (me.ground && me.ground.piece === e.piece && me.alive) audio.play('warn'); break;
    case 'drop': audio.play('drop', [e.x, e.y, e.z], e.perm ? 1 : 0.7); if (!G.skip) fx.crumble(e.piece); if (P.settings.shake && dist2(e) < 400) G.shake = Math.max(G.shake, 0.2); break;
    case 'rise': audio.play('rise', [e.x, e.y, e.z]); break;
    case 'crack': audio.play('crack', [e.x, e.y, e.z]); break;
    case 'impact': audio.play('impact', [e.x, e.y, e.z]); fx.sparks(e.x, e.y + 0.3, e.z, 22, 3, 1.4, 0.4, 9); fx.dust(e.x, e.y, e.z, 14, 1.6); fx.ring(e.x, e.y + 0.06, e.z, 0.5, e.r * 1.5, 0.45, 0xffb070); if (P.settings.shake) G.shake = Math.max(G.shake, clamp(1 - Math.sqrt(dist2(e)) / 26, 0, 0.6)); break;
    case 'slam': audio.play('slam', [e.x, e.y, e.z]); fx.dust(e.x, e.y, e.z, 12, 1.6); if (P.settings.shake) G.shake = Math.max(G.shake, clamp(1 - Math.sqrt(dist2(e)) / 22, 0, 0.5)); break;
    case 'jet': audio.play(e.kind === 'geyser' ? 'geyser' : 'steam', [e.x, e.y, e.z]); break;
    case 'arm': audio.play('arm', [e.piece.pos[0], e.piece.pos[1], e.piece.pos[2]]); break;
    case 'ability': if (e.ability !== 'djump') sound(e.ability, e, 1, mine); break;
    case 'blink': fx.blink(e.x, e.y, e.z, e.tx, e.ty, e.tz); break;
    case 'out': {
      const col = pl.look ? pl.look.primary : 0xffffff;
      if (e.drowned) { fx.splash(e.x, M.water, e.z); audio.play('splash', [e.x, e.y, e.z]); } else fx.out(e.x, e.y + 2, e.z, col);
      hud.feed(`<b>${esc(pl.name)}</b> is out · ${ordinal(e.place)}`);
      if (mine) { audio.play('outMe'); eliminated(); } else audio.play('out', [e.x, e.y + 6, e.z], 0.8);
      if (G.spect === e.id) G.spectT = 1.2;
      break;
    }
    case 'banner': hud.banner(e.title, e.text, e.kind); audio.play(e.kind === 'final' ? 'final' : 'alert'); break;
    case 'gust': audio.play('wind'); break;
    case 'surge': audio.play('surge'); break;
    case 'checkpoint': audio.play('checkpoint'); break;
    case 'fall': if (mine) audio.play('out', null, 1); break;
    case 'respawn': if (mine) { audio.play('rise'); cam.yaw = Math.PI; } fx.ring(e.x, e.y + 0.1, e.z, 0.3, 1.6, 0.4, 0x9fffd0); break;
    case 'finish': hud.feed(`<b style="color:var(--mint)">${esc(pl.name)}</b> finished · ${ordinal(e.place)} · ${fmtTime(e.time)}`); if (mine) { audio.play('win'); chars[0].override = (me.look && me.look.pose) || 'cheer'; fx.confetti(me.x, me.y, me.z, 120); input.enabled = false; } break;
    case 'launch': sound('whoosh', pl, 1.4, mine); break;
    case 'end': break;
  }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function dist2(e) { const dx = e.x - cam.tx, dz = e.z - cam.tz; return dx * dx + dz * dz; }
function eliminated() {
  input.enabled = false; if (document.pointerLockElement) document.exitPointerLock();
  if (M.mode !== 'team') settle(); // a team result is only known when the whole match is over
  G.state = 'spect'; nextSpect(true);
  hud.out(me.place, M.players.length, G.spect >= 0 ? M.players[G.spect].name : '');
}
function nextSpect(first) {
  const alive = M.players.filter((p) => p.alive && p !== me); if (!alive.length) { G.spect = -1; return; }
  if (first) { alive.sort((a, b) => (a.x - me.x) ** 2 + (a.z - me.z) ** 2 - ((b.x - me.x) ** 2 + (b.z - me.z) ** 2)); G.spect = alive[0].id; } else { const i = alive.findIndex((p) => p.id === G.spect); G.spect = alive[(i + 1) % alive.length].id; }
  hud.spectate(M.players[G.spect].name);
}

// ------------------------------------------------------------------------------------------------ one frame
function stepMatch(dt) {
  // the match clock: slow motion for the Focus ability and for the last elimination
  let scale = 1;
  if (me.focusT > 0 && me.alive) scale = 0.45;
  if (G.slow > 0) { G.slow -= dt; scale = Math.min(scale, 0.35); }
  let budget = 5;
  if (G.skip) { budget = 240; G.acc = budget * DT; } else G.acc += dt * scale;
  const o = input.out, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
  while (G.acc >= DT && budget-- > 0 && M.phase === 'live') {
    G.acc -= DT;
    const inp = me.inp;
    if (G.demo && me.alive && !me.done) G.demo.update(M, DT); else if (input.enabled && me.alive && !me.done) { inp.mx = c * o.mx - s * o.my; inp.mz = -s * o.mx - c * o.my; inp.jumpHeld = o.jumpHeld; inp.sprint = o.sprint; const em = input.take(inp); if (em) { me.emote = em; me.emoteT = 2.6; } } else { inp.mx = inp.mz = 0; inp.jumpPress = inp.slidePress = inp.abilityPress = false; inp.jumpHeld = false; }
    const alive0 = M.alive;
    lesson(M, me, () => M.step()); G.steps++;
    for (const e of M.events) handle(e);
    M.events.length = 0;
    if (M.alive <= 1 && alive0 > 1 && !G.skip) G.slow = 0.9;
  }
  if (G.acc > DT * 5) G.acc = 0;
  if (M.phase === 'done' && G.state !== 'finale' && G.state !== 'results') finale();
}

function updateChars(k, dt) {
  const tags = P.settings.tags, t = G.time; let shield = 0, steps = 0; fx.hideShields();
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i], pl = M.players[i];
    if (!pl.alive && !c.override) { if (pl.y < M.arena.killY - 3 || M.t - pl.outT > 1.6 || M.phase === 'done') { if (c.visible) c.setVisible(false); continue; } }
    if (pl.respawnT > 0) { c.mesh.visible = false; continue; } else if (c.visible && !c.mesh.visible) c.mesh.visible = true;
    const ph0 = c.ph;
    c.pose(pl, k, dt, t);
    if (c.tag) { const dx = c.pos.x - camera.position.x, dz = c.pos.z - camera.position.z, d2 = dx * dx + dz * dz; c.tag.visible = tags && pl.alive && d2 < 1700 && d2 > 6 && (G.state !== 'menu'); }
    if (G.state === 'menu' || G.skip) continue;
    // footsteps and trails
    if (pl.grounded && pl.speed > 1 && Math.floor(c.ph / Math.PI) !== Math.floor(ph0 / Math.PI)) { if (pl === me) audio.play('step', null, pl.ground && pl.ground.vis && pl.ground.vis.mat !== 'floor' ? 1.2 : 0.8); else if (steps < 4 && dist2(pl) < 300) { steps++; audio.play('step', [pl.x, pl.y, pl.z], 0.6); } }
    const tr = pl.look && pl.look.trail;
    if (tr && tr !== 'none' && pl.grounded && pl.speed > 3 && Math.random() < (pl === me ? 0.6 : 0.25)) fx.trail(tr, c.pos.x, c.pos.y, c.pos.z);
    if (pl.burstT > 0 && Math.random() < 0.8) fx.trail('burst', c.pos.x, c.pos.y, c.pos.z);
    if (pl.shieldT > 0 && pl.shieldT < 100) fx.shield(shield++, c.pos.x, c.pos.y, c.pos.z, true);
  }
  // the landing marker under your own feet
  if (ring) {
    const show = me.alive && (G.state === 'play' || G.state === 'count') && !me.done;
    if (show) { const y = M.groundAt(chars[0].pos.x, chars[0].pos.y + 0.6, chars[0].pos.z, 40); if (y === -Infinity) ring.visible = false; else { ring.visible = true; ring.position.set(chars[0].pos.x, y + 0.03, chars[0].pos.z); const h = chars[0].pos.y - y; ring.scale.setScalar(1 + clamp(h * 0.12, 0, 0.9)); ring.material.opacity = me.grounded ? 0.4 : 0.9; } } else ring.visible = false;
  }
}

function updateCamera(dt, k) {
  const o = input.out, A = M.arena;
  let px, py, pz, lx, ly, lz, fov = 60;
  if (G.state === 'menu' || G.state === 'intro' || G.state === 'results' && !M.winner) {
    const close = G.state === 'menu' && (G.sheet === 'character' || G.sheet === 'locker');
    if (close) { const c = chars[0], a = c.yaw + 0.5 + Math.sin(G.time * 0.3) * 0.12, wide = innerWidth > 860; px = c.pos.x + Math.sin(a) * 3.3; pz = c.pos.z + Math.cos(a) * 3.3; py = c.pos.y + 1.5; const sx = wide ? -Math.cos(a) * 0.9 : 0, sz = wide ? Math.sin(a) * 0.9 : 0; lx = c.pos.x + sx; ly = c.pos.y + (wide ? 1.05 : 0.55); lz = c.pos.z + sz; fov = 42; } else {
      cam.orbit += dt * (G.state === 'intro' ? 0.34 : 0.07);
      const course = M.mode === 'speed', R = course ? 17 : A.cam.r * (G.state === 'intro' ? 1 - G.introT * 0.035 : 1), cx = course ? 0 : A.cam.c[0], cy = A.cam.c[1], cz = course ? 6 : A.cam.c[2];
      px = cx + Math.cos(cam.orbit) * R; pz = cz + Math.sin(cam.orbit) * R * (course ? 0.6 : 1) - (course ? 8 : 0); py = cy + (course ? 9 : A.cam.h) + Math.sin(G.time * 0.21) * 2; lx = cx; ly = cy + (course ? 1 : 0); lz = cz + (course ? 16 : 0); fov = 55;
    }
    cam.tx = lx; cam.ty = ly; cam.tz = lz;
  } else if (G.state === 'finale' || G.state === 'results') {
    const w = chars[M.winner.id]; cam.orbit += dt * 0.5; const d = 5.2;
    px = w.pos.x + Math.cos(cam.orbit) * d; pz = w.pos.z + Math.sin(cam.orbit) * d; py = w.pos.y + 1.9; lx = w.pos.x; ly = w.pos.y + 1.15; lz = w.pos.z; fov = 48; cam.tx = lx; cam.ty = ly; cam.tz = lz;
  } else {
    const sp = G.state === 'spect' && G.spect >= 0, c = chars[sp ? G.spect : 0], pl = M.players[sp ? G.spect : 0];
    if (o.lookX || o.lookY) G.looked = 0; else G.looked += dt;
    if (!sp || true) { cam.yaw -= o.lookX; cam.pitch = clamp(cam.pitch + o.lookY, -0.3, 1.3); cam.dist = clamp(cam.dist + o.zoom * 0.8, 4.5, 13); }
    const moving = pl.speed > 3 && !pl.mantle;
    // with a mouse you steer the camera yourself, so it only drifts behind you after a few seconds without looking
    if ((P.settings.follow || sp) && moving && G.looked > (sp ? 0.2 : touch ? 1 : 3.5)) { const want = Math.atan2(pl.vx, pl.vz) + Math.PI, diff = Math.abs(wrapPi(want - cam.yaw)); if (diff < 2.5) cam.yaw = dampAngle(cam.yaw, want, sp ? 1.6 : touch ? 0.9 : 0.6, dt); }
    const snap = Math.abs(c.pos.y + 1.2 - cam.ty) > 12 || Math.hypot(c.pos.x - cam.tx, c.pos.z - cam.tz) > 14;
    cam.tx = c.pos.x; cam.tz = c.pos.z; cam.ty = snap ? c.pos.y + 1.2 : damp(cam.ty, c.pos.y + 1.2, pl.grounded ? 9 : 14, dt);
    let d = cam.dist;
    const cp = Math.cos(cam.pitch), spn = Math.sin(cam.pitch);
    for (let i = 0; i < 4; i++) { px = cam.tx + Math.sin(cam.yaw) * cp * d; py = cam.ty + spn * d + 0.4; pz = cam.tz + Math.cos(cam.yaw) * cp * d; let blocked = false; for (const s of M.solids) if (s.vis && s.vis.kind === 'tower' && closest(s, px, py, pz, 0.6)) { blocked = true; break; } if (!blocked) break; d *= 0.72; }
    lx = cam.tx; ly = cam.ty + 0.35; lz = cam.tz;
    fov = 60 + clamp((pl.speed - 7.6) * 1.6, 0, 9) + (pl.burstT > 0 ? 5 : 0);
  }
  cam.pos.set(px, py, pz); cam.look.set(lx, ly, lz);
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  if (cam.blend > 0) { cam.blend = Math.max(0, cam.blend - dt / 1.1); const e = cam.blend * cam.blend * (3 - 2 * cam.blend); camera.position.lerp(cam.from, e); Qt.copy(camera.quaternion); camera.quaternion.slerp(cam.fromQ, e); }
  if (G.shake > 0.001 && !calm) { const s = G.shake * 0.22; camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s; camera.position.z += (Math.random() - 0.5) * s; G.shake *= Math.max(0, 1 - dt * 7); }
  cam.fov = damp(cam.fov, fov, 5, dt);
  if (Math.abs(camera.fov - cam.fov) > 0.05) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  camera.getWorldDirection(V);
  audio.listener(camera.position.x, camera.position.y, camera.position.z, V.x, V.y, V.z);
}

function ambient(dt) {
  const th = M.arena.theme;
  if (Q.fxq > 0 && Math.random() < dt * 8) fx.ambient(th, cam.tx, cam.ty, cam.tz);
  if (M.wind.k > 0.05 && Q.fxq > 0) fx.wind(cam.tx, cam.ty, cam.tz, M.wind.x, M.wind.z, M.wind.k);
  // a bar swinging past close to you
  if (G.state === 'play' || G.state === 'spect') for (const p of M.pieces) { if (!(p instanceof Sweeper)) continue; for (const b of p.bars) { const hit = b.s.on && closest(b.s, cam.tx, cam.ty - 0.4, cam.tz, 2.7); if (hit && !near.get(b)) audio.play('whoosh', [b.s.p[0], b.s.p[1], b.s.p[2]], 1); near.set(b, hit); } }
}

function hudState(dt) {
  const st = hudState.s || (hudState.s = { dt: 0, danger: false, focus: false, racePos: 1, teams: [], teamKey: '' });
  st.dt = dt; st.focus = me.focusT > 0 && me.alive;
  const g = me.ground && me.ground.piece; st.danger = !!(me.alive && g instanceof Deck && g.state === 'warn' && g.timer < 2.4 && G.state === 'play') || (me.alive && G.state === 'play' && M.arena.water && M.floodIn(me.y) < 3 && me.grounded);
  if (M.mode === 'speed') { let pos = 1; for (const p of M.players) if (p !== me && (p.done && !me.done || (!p.done && !me.done && p.z > me.z))) pos++; st.racePos = me.done ? me.place : pos; }
  if (M.mode === 'team') { const al = [0, 0, 0, 0]; for (const p of M.players) if (p.alive) al[p.team]++; st.teamKey = al.join(','); st.teams = al.map((a, i) => ({ team: i, alive: a })); }
  return st;
}

let last = performance.now(), lastDraw = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (G.state === 'boot' || G.busy || !M) { last = now; return; }
  const lim = P.settings.fps; if (lim && now - lastDraw < 1000 / lim - 2) return;
  lastDraw = now;
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (G.paused) { render(); return; }
  G.time += dt;
  input.frame(dt);
  const st = G.state;
  if (st === 'menu') { M.idle(dt); M.events.length = 0; } else if (st === 'intro') {
    M.idle(dt); M.events.length = 0; G.introT += dt;
    if (G.introT > 1.1 + G.cardI * 0.42 && G.cardI < G.featured.length) { const p = M.players[G.featured[G.cardI++]]; hud.introCard(p === me ? p.name + ' (you)' : p.name, M.mode === 'team' ? TEAMS[p.team].color : p === me ? '#ffc21a' : '#4aa8ff'); audio.play('tab'); }
    if (G.introT > 5) beginCount();
  } else if (st === 'count') {
    M.idle(dt); M.events.length = 0; G.countT += dt;
    const n = 3 - Math.floor((G.countT - 0.9) / 0.85);
    if (G.countT > 0.9 && n !== G.countN) { G.countN = n; if (n > 0) { hud.count(n); audio.play('count'); } else { hud.count('Go'); audio.play('go'); M.start(); G.state = 'play'; input.enabled = true; input.clear(); G.acc = 0; setTimeout(() => hud.count(null), 700); startTutorial(lessonCtx, G.learn); G.learn = false; } }
  } else if (st === 'play' || st === 'spect') {
    stepMatch(dt);
    if (G.state === 'spect' && G.spectT > 0 && (G.spectT -= dt) <= 0) nextSpect(false);
    audio.setIntensity(clamp(0.25 + 0.5 * (M.t / 170) + (M.alive <= 5 ? 0.2 : 0) + (M.sd ? 0.2 : 0), 0, 1));
  } else if (st === 'finale') {
    G.finT += dt; M.idle(dt * 0.6); M.events.length = 0;
    if (M.winner && Math.random() < dt * 22) fx.confetti(M.winner.x, M.winner.y, M.winner.z, 6);
    if (G.finT > (M.mode === 'speed' ? 3 : 5.2)) showResults();
  } else if (st === 'results') { M.idle(dt * 0.6); M.events.length = 0; if (M.winner && Math.random() < dt * 8) fx.confetti(M.winner.x, M.winner.y, M.winner.z, 4); }
  const k = (st === 'play' || st === 'spect') && M.phase === 'live' ? clamp(G.acc / DT, 0, 1) : 1;
  updateChars(k, dt);
  updateCamera(dt, k);
  V2.set(cam.tx, cam.ty, cam.tz);
  view.update(k, dt, fx, V2);
  if (st !== 'menu') ambient(dt);
  fx.update(dt);
  if (hud.inMatch) hud.frame(M, me, hudState(dt));
  if (finalPass) { const u = finalPass.uniforms, sp = M.players[G.state === 'spect' && G.spect >= 0 ? G.spect : 0]; u.uBlur.value = Q.blur && (st === 'play' || st === 'spect') ? clamp((sp.speed - 8) * 0.006, 0, 0.05) + (sp.burstT > 0 ? 0.03 : 0) : 0; const f = me.focusT > 0 && me.alive && st === 'play'; u.uSat.value = damp(u.uSat.value, f ? 0.55 : 1.06, 8, dt); u.uVig.value = damp(u.uVig.value, f ? 0.6 : 0.32, 8, dt); }
  render();
  // keep it smooth: shrink the picture a little when slow, and step the quality down if that is not enough
  perf.n++; perf.t += dt;
  if (perf.t >= 1) {
    perf.fps = perf.n / perf.t; perf.n = 0; perf.t = 0;
    if (document.hasFocus() && !document.hidden && !G.skip) {
      const target = lim || 60;
      // (drawing again straight after a resize, so the cleared canvas is never shown)
      if (perf.fps < target * 0.72 && perf.scale > 0.56) { perf.scale = Math.max(0.55, perf.scale - 0.1); resize(); render(); } else if (perf.fps > target * 0.95 && perf.scale < 1) { perf.scale = Math.min(1, perf.scale + 0.05); resize(); render(); }
      if (perf.fps < 22 && perf.scale <= 0.56) { if (++perf.bad >= 4) { perf.bad = 0; const i = PRESET_ORDER.indexOf(Q.preset); if (i > 0 && G.state === 'menu' && !params.get('q')) { setSetting('preset', PRESET_ORDER[i - 1]); hud.toast('The picture was slow, so graphics are now on ' + PRESET_ORDER[i - 1] + '.', 5000); } } } else perf.bad = 0;
    }
    if (params.get('fps')) hud.fps(Math.round(perf.fps) + ' fps · ' + Math.round(renderer.getPixelRatio() * 100) / 100 + 'x · ' + renderer.info.render.calls + ' draws · ' + Math.round(renderer.info.render.triangles / 1000) + 'k tris');
  }
}
function render() { if (composer) composer.render(); else renderer.render(scene, camera); }

// ------------------------------------------------------------------------------------------------ settings and callbacks
function applyAudio() { const s = P.settings; audio.setOptions(s.sound, s.music, s.vol, s.mvol); input.sens = s.sens; input.alwaysSprint = s.alwaysSprint; }
function setSetting(key, v) {
  const s = P.settings;
  if (key === 'preset') { s.preset = v; s.shadows = s.textures = s.effects = s.aa = null; s.blur = v === 'cinematic'; } else s[key] = v;
  store(P); applyAudio();
  if (['preset', 'scale', 'shadows', 'textures', 'effects', 'view', 'aa', 'blur'].includes(key)) {
    const tex0 = Q.tex, sh0 = Q.shadow, lite0 = Q.lite, n0 = Q.normals, fx0 = Q.fxq;
    Q = resolveQ(); perf.scale = 1; buildComposer(); themeBloom(); resize(); camera.far = Q.far; camera.updateProjectionMatrix();
    if ((tex0 !== Q.tex || sh0 !== Q.shadow || lite0 !== Q.lite || n0 !== Q.normals || fx0 !== Q.fxq) && G.state === 'menu') { const sheet = hud.sheet; toMenu().then(() => { if (sheet) hud.open(sheet); }); }
  }
}
function pause() {
  if (G.paused || !['play', 'spect', 'intro', 'count'].includes(G.state)) return;
  G.paused = true; audio.setPaused(true); if (document.pointerLockElement) document.exitPointerLock();
  hud.open('pause', { line: M.mode === 'speed' ? 'The clock is stopped.' : G.state === 'spect' ? 'You are out. The match is on hold.' : 'The match is on hold. ' + M.alive + ' players left.' });
}
function resume() { if (!G.paused) return; G.paused = false; audio.setPaused(false); hud.close(); last = performance.now(); input.clear(); }

const lessonCtx = { touch, playing: () => G.state === 'play' && !G.paused && !hud.sheet, M: () => M, me: () => me };
async function boot() {
  initTutorial(audio);
  P = load(); PR.refreshChallenges(P);
  if (PRESETS[params.get('q')]) P.settings.preset = params.get('q');
  if (ARENAS[params.get('arena')] || params.get('arena') === 'daily') P.pick.arena = params.get('arena');
  if (MODES[params.get('mode')]) P.pick.mode = params.get('mode');
  try { await Promise.race([document.fonts.load('800 40px "Barlow Condensed"'), new Promise((r) => setTimeout(r, 1200))]); } catch (e) { /* system font */ }
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { fail('This device cannot show 3D graphics, so the game cannot run here.'); return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(60, 1, 0.3, 2600);
  Q = resolveQ();
  const canFloat = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  if (!canFloat && Q.post) { P.settings.preset = 'low'; Q = resolveQ(); }
  renderer.setPixelRatio(pixelRatio()); renderer.setSize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, false);
  hud = new Hud({
    version: VERSION,
    click: () => { audio.unlock(); audio.play('click'); },
    play: (ranked) => startMatch(ranked),
    learn: () => { hud.close(); G.learn = true; startMatch(false); },
    picked: () => P.pick,
    pick: (mode, arena) => { if (mode) { P.pick.mode = mode; if (mode !== 'speed' && P.pick.arena === 'daily') P.pick.arena = 'vertical'; } if (arena) P.pick.arena = arena; store(P); if (G.state === 'menu' && arena && arena !== 'daily') { const s = hud.sheet; toMenu().then(() => { if (s) hud.open(s); }); } else if (G.state === 'menu') hud.menu(P.pick); },
    setName: (v) => { P.name = v; store(P); if (G.state === 'menu') hud.menu(P.pick); },
    setBody: (id) => { P.body = id; store(P); relook(); },
    setAbility: (id) => { P.ability = id; store(P); audio.play('equip'); },
    equip: (slot, id) => { P.look[slot] = id; store(P); audio.play('equip'); relook(); if (slot === 'pose') { chars[0].override = id; clearTimeout(relook.t); relook.t = setTimeout(() => { if (chars[0]) chars[0].override = null; }, 2600); } },
    emote: (n) => { if (me) { me.emote = n; me.emoteT = 2.8; } },
    setSetting, quality: () => Q, perfLine: () => Math.round(perf.fps) + ' frames a second at ' + Math.round(perf.scale * P.settings.scale * 100) + '% size.',
    isTouch: () => touch, pause, resume,
    quit: () => { if (G.state === 'results') { hud.close(); toMenu(); return; } resume(); if (G.state === 'spect') { G.skip = true; return; } hud.close(); toMenu(); },
    again: () => { hud.close(); startMatch(G.ranked); },
    next: () => nextSpect(false), skip: () => { G.skip = true; },
    reset: () => { wipe(); P = load(); PR.refreshChallenges(P); hud.P = P; applyAudio(); hud.close(); toMenu(); hud.toast('Progress reset.'); },
    sheet: (name, was) => {
      G.sheet = name;
      if (G.state === 'menu') { document.getElementById('menu').hidden = !!name; if (!name) hud.menu(P.pick); }
      if (!name && was === 'pause') resume();
      if (!name && (was === 'settings' || was === 'help') && G.paused) hud.open('pause', { line: 'The match is on hold.' });
      if (!name && was === 'modes' && G.state === 'results') hud.open('results', hud.lastResults);
      if (name === 'results') hud.lastResults = hud.data;
    },
  }, P, board);
  input.stickUI = (on, x, y, dx, dy) => hud.stick(on, x, y, dx, dy);
  input.onKey = (k) => {
    if (k === 'pause') { if (G.paused) { if (hud.sheet === 'pause') resume(); else hud.close(); } else if (['play', 'spect', 'intro', 'count'].includes(G.state)) pause(); else if (hud.sheet && hud.sheet !== 'results') hud.close(); }
    if (k === 'next' && G.state === 'spect') nextSpect(false);
    if (k === 'confirm') { if (G.state === 'intro') beginCount(); else if (G.state === 'menu' && !hud.sheet) startMatch(false); else if (G.state === 'finale') showResults(); }
  };
  input.bindTap(document.getElementById('tJump'), 'jump'); input.bindTap(document.getElementById('tSlide'), 'slide'); input.bindTap(document.getElementById('tAbil'), 'ability'); input.bindTap(document.getElementById('tEmote'), 'emote');
  canvas.addEventListener('pointerdown', () => { audio.unlock(); if (G.state === 'intro' && G.introT > 0.4) beginCount(); else if (G.state === 'finale' && G.finT > 1.2) showResults(); });
  applyAudio();
  hud.loading(0.08, 'Making materials…');
  await ensureTextures(true);
  hud.loading(0.9, 'Building the arena…');
  buildComposer(); resize();
  board.onChange = () => { if (hud.sheet === 'boards') hud.render(); };
  board.start();
  addEventListener('resize', () => { resize(); if (M && view && !G.busy) render(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (['play', 'spect', 'intro', 'count'].includes(G.state)) pause(); else audio.setPaused(true); } else if (!G.paused) audio.setPaused(false); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hud.toast('Graphics paused. Reload the page if the picture does not come back.', 6000); });
  let lastErr = 0;
  const oops = () => { const n = performance.now(); if (n - lastErr > 8000) { lastErr = n; hud.toast('Something went wrong. If the game is stuck, reload the page.', 5000); } };
  addEventListener('error', oops); addEventListener('unhandledrejection', oops);
  await toMenu();
  hud.loading(1); hud.loaded();
  if (params.get('auto')) startMatch(false);
  window.__bp = { G, get M() { return M; }, get me() { return me; }, get Q() { return Q; }, cam, perf, input, hud, start: startMatch, get P() { return P; }, get renderer() { return renderer; }, get chars() { return chars; }, get view() { return view; }, get scene() { return scene; }, get camera() { return camera; } };
  requestAnimationFrame(frame);
}
// Rebuilds your own character after a change in the locker.
function relook() {
  if (!chars[0] || G.state !== 'menu') return;
  const old = chars[0]; scene.remove(old.mesh); old.dispose();
  const c = new Character(PR.lookOf(P, null), T, Q, null); scene.add(c.mesh); chars[0] = c; me.look = c.look;
}
boot().catch((e) => { console.error(e); fail('The game could not start. Reload the page to try again.'); });
