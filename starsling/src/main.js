// Starsling: orbit a planet, tap to let go, catch the next one before the rift catches you.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ZONES, SKINS, mission, WALL, ZONE_LEN, PERFECT, REVIVE_COST } from './data.js';
import * as S from './shaders.js';
import { sfx, audioInit, audioSetOn, audioPause, audioRoot, audioRumble } from './audio.js';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- save
const KEY = 'pedro-starsling-v1';
const save = { best: 0, shards: 0, owned: ['comet'], skin: 'comet', sound: true, mission: 0, tutorial: false, runs: 0 };
function loadSave(extra) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') Object.assign(save, s); } catch (e) { /* no storage here */ }
  if (extra && typeof extra === 'object') Object.assign(save, extra);
  if (!Array.isArray(save.owned) || !save.owned.includes('comet')) save.owned = ['comet'];
  if (!SKINS.some((k) => k.id === save.skin)) save.skin = 'comet';
  save.best = +save.best || 0; save.shards = Math.max(0, +save.shards || 0); save.mission = Math.max(0, save.mission | 0);
}
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* no storage here */ } }

// ---------------------------------------------------------------- small page helpers
let toastT = 0, quiet = false;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3400); }
window.addEventListener('error', () => { if (!quiet) toast('Something glitched. Tap Play again to keep going.'); });
window.addEventListener('unhandledrejection', () => { if (!quiet) toast('Something glitched. Tap Play again to keep going.'); });
function buzz(ms) { try { if (save.sound && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no buzz on this device */ } }
function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function flashEl(el) { el.hidden = true; void el.offsetWidth; el.hidden = false; }

// ---------------------------------------------------------------- renderer
const canvas = $('game');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (!renderer) { quiet = true; $('nogl').hidden = false; $('ui').hidden = true; throw new Error('no webgl'); }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 1, 600);
const TILT = 0.3;
const uTime = { value: 0 };
const LIGHT = new THREE.Vector3(-0.55, 0.5, 0.67).normalize();
let pr = Math.min(window.devicePixelRatio || 1, 2), vw = 1, vh = 1;

// the glow pass needs float pictures; phones that cannot do that draw straight to the screen instead
let usePost = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: renderer.capabilities.maxSamples >= 4 ? 4 : 0 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.7, 0.55, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.AmbientLight(0x7888c0, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.copy(LIGHT).multiplyScalar(20); scene.add(sun);

// ---------------------------------------------------------------- textures
function radialTex(stops, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowTex = radialTex([[0, 1], [0.18, 0.6], [0.45, 0.18], [1, 0]], 128);
const haloTex = radialTex([[0, 1], [0.6, 1], [0.635, 0.7], [0.71, 0.3], [0.83, 0.08], [1, 0]], 256);

// ---------------------------------------------------------------- backdrop
const zc = ZONES.map((z) => ({ neb: z.neb.map((h) => new THREE.Color(h)), accent: new THREE.Color(z.accent) }));
const bgMat = new THREE.ShaderMaterial({
  uniforms: { off: { value: new THREE.Vector2() }, c1: { value: zc[0].neb[0].clone() }, c2: { value: zc[0].neb[1].clone() }, c3: { value: zc[0].neb[2].clone() }, time: uTime, aspect: { value: 1 } },
  vertexShader: S.BG_V, fragmentShader: S.BG_F, depthTest: false, depthWrite: false,
});
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.frustumCulled = false; bg.renderOrder = -100; scene.add(bg);
const accent = zc[0].accent.clone();

const SN = 760;
const starGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(SN * 3), sz = new Float32Array(SN), ph = new Float32Array(SN);
  for (let i = 0; i < SN; i++) { p[i * 3] = rand(-80, 80); p[i * 3 + 1] = rand(0, 220); p[i * 3 + 2] = rand(-110, -6); const r = Math.random(); sz[i] = r > 0.94 ? rand(3.2, 4.6) : rand(1, 2.4); ph[i] = rand(0.6, 3); }
  starGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); starGeo.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); starGeo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
}
const starMat = new THREE.ShaderMaterial({ uniforms: { camY: { value: 0 }, time: uTime, pr: { value: 1 } }, vertexShader: S.STAR_V, fragmentShader: S.STAR_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; scene.add(stars);

// ---------------------------------------------------------------- shared shapes
const SPHERE = new THREE.SphereGeometry(1, 56, 36);
const RING_CAP = new THREE.RingGeometry(0.972, 1.0, 128, 1);
const RING_THIN = new THREE.RingGeometry(0.985, 1.0, 128, 1);
const BAND_GEO = new THREE.RingGeometry(1.26, 1.56, 96, 1);
function ringMat() {
  return new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(0x5ee6ff) }, alpha: { value: 0 }, dashes: { value: 0 }, spin: { value: 0 }, time: uTime }, vertexShader: S.RING_V, fragmentShader: S.RING_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
}

// ---------------------------------------------------------------- rift (the wave that chases you)
const waveMat = new THREE.ShaderMaterial({ uniforms: { waveY: { value: -30 }, time: uTime }, vertexShader: S.WAVE_V, fragmentShader: S.WAVE_F, transparent: true, depthTest: false, depthWrite: false });
const wave = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), waveMat); wave.renderOrder = 40; wave.frustumCulled = false; scene.add(wave);

// ---------------------------------------------------------------- side walls
const wallMat = [0, 1].map(() => new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color() }, flash: { value: 0 }, time: uTime }, vertexShader: S.WALL_V, fragmentShader: S.WALL_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
const walls = wallMat.map((m, i) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 130), m); w.position.x = i ? WALL : -WALL; w.frustumCulled = false; scene.add(w); return w; });

// ---------------------------------------------------------------- ship
const skinCol = new THREE.Color(0x5ee6ff);
const shipG = new THREE.Group(); scene.add(shipG);
const shipRoll = new THREE.Group(); shipG.add(shipRoll);
const hullMat = new THREE.MeshStandardMaterial({ color: 0xeaf1ff, metalness: 0.35, roughness: 0.3, emissive: 0x1c2c55, emissiveIntensity: 1 });
const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const hull = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.0, 6), hullMat); hull.rotation.z = -Math.PI / 2; hull.position.x = 0.12; shipRoll.add(hull);
const wingGeo = new THREE.BufferGeometry();
wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0.1, 0, 0.02, -0.42, 0.5, 0, -0.3, 0, 0.02, 0.1, 0, 0.02, -0.3, 0, 0.02, -0.42, -0.5, 0]), 3));
const wing = new THREE.Mesh(wingGeo, wingMat); wingMat.side = THREE.DoubleSide; shipRoll.add(wing);
const engine = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); engine.position.x = -0.38; shipRoll.add(engine);
const shipGlowMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const shipGlow = new THREE.Sprite(shipGlowMat); shipGlow.scale.setScalar(2.0); shipG.add(shipGlow);
shipG.scale.setScalar(1.45);

// trail ribbon
const TN = 46;
const tx = new Float32Array(TN), ty = new Float32Array(TN);
const trailPos = new Float32Array(TN * 2 * 3), trailA = new Float32Array(TN * 2);
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
trailGeo.setAttribute('a', new THREE.BufferAttribute(trailA, 1));
{ const idx = []; for (let i = 0; i < TN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(idx); }
const trailMat = new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color() }, power: { value: 1 } }, vertexShader: S.TRAIL_V, fragmentShader: S.TRAIL_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const trail = new THREE.Mesh(trailGeo, trailMat); trail.frustumCulled = false; scene.add(trail);

// aim line: two straight pieces (the second one is the bounce off a wall)
const aimGeo = new THREE.PlaneGeometry(1, 1); aimGeo.translate(0.5, 0, 0);
const aim = [0, 1].map(() => {
  const m = new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color() }, alpha: { value: 0 }, len: { value: 1 }, fade: { value: 1 }, time: uTime }, vertexShader: S.AIM_V, fragmentShader: S.AIM_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(aimGeo, m); mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh); return mesh;
});
const orbitGuide = new THREE.Mesh(RING_THIN, ringMat()); scene.add(orbitGuide);

// ---------------------------------------------------------------- sparks
const MAXP = 560;
const pPos = new Float32Array(MAXP * 3), pColA = new Float32Array(MAXP * 3), pSizeA = new Float32Array(MAXP);
const pVel = new Float32Array(MAXP * 3), pLife = new Float32Array(MAXP), pMax = new Float32Array(MAXP), pSz = new Float32Array(MAXP), pCol = new Float32Array(MAXP * 3), pDrag = new Float32Array(MAXP);
let pNext = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('pc', new THREE.BufferAttribute(pColA, 3)); pGeo.setAttribute('size', new THREE.BufferAttribute(pSizeA, 1));
const pMat = new THREE.ShaderMaterial({ uniforms: { scale: { value: 500 } }, vertexShader: S.PART_V, fragmentShader: S.PART_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const sparks = new THREE.Points(pGeo, pMat); sparks.frustumCulled = false; scene.add(sparks);
function spark(x, y, z, vx, vy, vz, life, size, r, g, b, drag) {
  const i = pNext; pNext = (pNext + 1) % MAXP; const j = i * 3;
  pPos[j] = x; pPos[j + 1] = y; pPos[j + 2] = z; pVel[j] = vx; pVel[j + 1] = vy; pVel[j + 2] = vz;
  pLife[i] = pMax[i] = life; pSz[i] = size; pCol[j] = r; pCol[j + 1] = g; pCol[j + 2] = b; pDrag[i] = drag;
}
function burst(x, y, n, speed, life, size, col, k = 1, drag = 1.6) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = speed * rand(0.2, 1); spark(x, y, rand(-0.2, 0.3), Math.cos(a) * s, Math.sin(a) * s, rand(-0.4, 0.8) * s * 0.4, life * rand(0.5, 1), size * rand(0.5, 1.25), col.r * k, col.g * k, col.b * k, drag); }
}
function updateSparks(dt) {
  for (let i = 0; i < MAXP; i++) {
    if (pLife[i] <= 0) { if (pSizeA[i] !== 0) pSizeA[i] = 0; continue; }
    pLife[i] -= dt; const j = i * 3, d = Math.exp(-pDrag[i] * dt);
    pVel[j] *= d; pVel[j + 1] *= d; pVel[j + 2] *= d;
    pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
    const a = Math.max(0, pLife[i] / pMax[i]);
    pColA[j] = pCol[j] * a; pColA[j + 1] = pCol[j + 1] * a; pColA[j + 2] = pCol[j + 2] * a; pSizeA[i] = pSz[i] * (0.35 + 0.65 * a);
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.pc.needsUpdate = true; pGeo.attributes.size.needsUpdate = true;
}

// expanding rings when a planet catches you
const pulses = [];
for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(RING_THIN, ringMat()); m.visible = false; scene.add(m); pulses.push({ m, t: 1, r: 1 }); }
function pulse(x, y, r, col, k) {
  const p = pulses.find((q) => q.t >= 1) || pulses[0]; p.t = 0; p.r = r; p.k = k; p.m.position.set(x, y, 0.02); p.m.material.uniforms.color.value.copy(col); p.m.visible = true;
}

// ---------------------------------------------------------------- game state
const G = { state: 'menu', time: 0, ts: 1, waveY: -40, waveOn: false, nextIndex: 0, maxIndex: 0, attract: true, bot: false, shake: 0, camX: 0, camY: 0, camD: 40, visH: 30, look: 0, tut: false, revived: false, deadT: 0, why: 'lost', zone: 0, wallFlash: [0, 0], lockQuality: false, fovKick: 0 };
const R = { score: 0, planets: 0, perfects: 0, shards: 0, zone: 0, streak: 0, streakMax: 0, banks: 0 };
const ship = { mode: 'orbit', p: null, from: null, x: 0, y: 0, vx: 0, vy: 0, ang: 0, r: 2, dir: 1, flightT: 0, orbitT: 0, left: false, bounced: 0, head: 0 };
const planets = [], spare = [], shards = [], mines = [];
const zoneOf = (i) => Math.floor(i / ZONE_LEN);
const tOf = (n) => clamp(n / 52, 0, 1);
const flightSpeed = () => lerp(9.2, 13.4, tOf(R.planets)) * (G.tut ? 0.92 : 1);
const orbitOmega = () => lerp(3.0, 4.5, tOf(R.planets)) * (G.tut ? 0.8 : 1);
const waveSpeed = () => lerp(1.5, 4.4, clamp(R.planets / 70, 0, 1)) + clamp((R.planets - 70) * 0.012, 0, 1.6);

function makePlanetVisual() {
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt);
  const mat = new THREE.ShaderMaterial({ uniforms: { cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cC: { value: new THREE.Color() }, atmo: { value: new THREE.Color() }, lightDir: { value: LIGHT }, seed: { value: 0 }, kind: { value: 0 }, time: uTime }, vertexShader: S.PLANET_V, fragmentShader: S.PLANET_F });
  const ball = new THREE.Mesh(SPHERE, mat); tilt.add(ball);
  const bandMat = new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color() }, seed: { value: 0 } }, vertexShader: S.RING_V, fragmentShader: S.BAND_F, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const band = new THREE.Mesh(BAND_GEO, bandMat); band.rotation.x = Math.PI / 2; tilt.add(band);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); g.add(halo);
  const cap = new THREE.Mesh(RING_CAP, ringMat()); cap.material.uniforms.dashes.value = 36; cap.position.z = 0.01; g.add(cap);
  scene.add(g);
  return { g, tilt, ball, mat, band, bandMat, halo, cap };
}

function genPlanet() {
  const i = G.nextIndex++;
  const prev = planets.length ? planets[planets.length - 1] : null;
  const t = tOf(i), zi = zoneOf(i), zone = ZONES[zi % ZONES.length];
  const R0 = !prev ? 1.6 : lerp(1.62, 1.14, t) + rand(-0.12, 0.2);
  const orbitR = R0 + 1.05, capR = orbitR + 0.85;
  const moving = i >= ZONE_LEN * 2 + 1 && Math.random() < lerp(0.2, 0.42, t);
  const amp = moving ? rand(1.0, 1.8) : 0;
  const maxX = Math.max(0, WALL - capR - 0.25 - amp);
  let x = !prev ? 0 : rand(-maxX, maxX), y = 0;
  if (prev) {
    for (let k = 0; k < 8 && Math.abs(x - prev.baseX) < 1.3; k++) x = rand(-maxX, maxX);
    const need = prev.capR + capR + 0.6;
    let dy = rand(lerp(7.4, 8.6, t), lerp(9.2, 11.2, t));
    if (moving || prev.amp > 0) dy = Math.max(dy, need);
    else { const dx = x - prev.baseX; if (Math.hypot(dx, dy) < need) dy = Math.sqrt(Math.max(need * need - dx * dx, 9)); }
    y = prev.y + dy;
  }
  const v = spare.pop() || makePlanetVisual();
  const def = zone.planets[Math.floor(Math.random() * zone.planets.length)];
  const u = v.mat.uniforms;
  u.kind.value = def[0]; u.cA.value.set(def[1]); u.cB.value.set(def[2]); u.cC.value.set(def[3]); u.atmo.value.set(def[4]); u.seed.value = rand(1, 90);
  const banded = def[0] === 1 && Math.random() < 0.55;
  v.band.visible = banded; v.bandMat.uniforms.color.value.set(def[3]); v.bandMat.uniforms.seed.value = rand(0, 9);
  v.tilt.rotation.set(banded ? rand(0.3, 0.55) : rand(0.05, 0.4), 0, rand(-0.45, 0.45));
  v.ball.scale.setScalar(R0); v.band.scale.setScalar(R0); v.halo.scale.setScalar(R0 * 3.33);
  v.halo.material.color.set(def[4]).multiplyScalar(0.4);
  v.cap.scale.setScalar(capR); v.cap.material.uniforms.alpha.value = 0; v.cap.material.uniforms.spin.value = (Math.random() < 0.5 ? -1 : 1) * 0.12;
  v.g.visible = true; v.g.position.set(x, y, 0);
  const p = { ...v, index: i, x, y, baseX: x, R: R0, orbitR, capR, amp, mw: rand(0.7, 1.1), mph: rand(0, TAU), spin: rand(0.12, 0.3) * (Math.random() < 0.5 ? -1 : 1), visited: false, trail: false, pulse: 0, zi, atmoCol: u.atmo.value };
  planets.push(p);
  if (prev) {
    if (Math.random() < 0.26) { const a0 = rand(0, TAU); for (let k = 0; k < 4; k++) addShard(0, 0, p, a0 + k * 0.4, orbitR); }
    if (zi >= 1 && Math.random() < Math.min(0.5, 0.2 + zi * 0.06)) addMine(0, 0, p, rand(0, TAU), capR + 0.5, rand(0.45, 0.85) * (Math.random() < 0.5 ? -1 : 1));
    if (zi >= 2 && !moving && prev.amp === 0 && Math.random() < 0.28) {
      const dx = p.x - prev.x, dy = p.y - prev.y, d = Math.hypot(dx, dy), k = rand(0.42, 0.58), o = rand(0.7, 2.1) * (Math.random() < 0.5 ? -1 : 1);
      addMine(prev.x + dx * k - dy / d * o, prev.y + dy * k + dx / d * o, null, 0, 0, 0);
    }
  }
  return p;
}
function retirePlanet(p) {
  p.g.visible = false; spare.push({ g: p.g, tilt: p.tilt, ball: p.ball, mat: p.mat, band: p.band, bandMat: p.bandMat, halo: p.halo, cap: p.cap });
  for (const s of shards) if (s.alive && s.p === p) killItem(s);
  for (const m of mines) if (m.alive && m.p === p) killItem(m);
}

// star shards (the money) and mines
const shardGeo = new THREE.OctahedronGeometry(0.27, 0);
const shardMat = new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffa51e, emissiveIntensity: 1.25, metalness: 0.6, roughness: 0.25, flatShading: true });
const shardGlow = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0.8, 0.5, 0.14), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const mineGeo = new THREE.IcosahedronGeometry(0.36, 0), spikeGeo = new THREE.OctahedronGeometry(0.62, 0);
const mineMat = new THREE.MeshStandardMaterial({ color: 0x2a0714, emissive: 0xff2d6f, emissiveIntensity: 0.9, roughness: 0.5, flatShading: true });
const spikeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.9), wireframe: true });
const mineGlow = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1.6, 0.15, 0.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const GOLD = new THREE.Color(1.0, 0.72, 0.2), PINK = new THREE.Color(1.0, 0.2, 0.5), WHITE = new THREE.Color(1, 1, 1), ION = new THREE.Color(0x5ee6ff);
function makeItem(kind) {
  const g = new THREE.Group();
  if (kind === 0) { g.add(new THREE.Mesh(shardGeo, shardMat)); const s = new THREE.Sprite(shardGlow); s.scale.setScalar(1.15); g.add(s); }
  else { g.add(new THREE.Mesh(mineGeo, mineMat)); g.add(new THREE.Mesh(spikeGeo, spikeMat)); const s = new THREE.Sprite(mineGlow); s.scale.setScalar(2.3); g.add(s); }
  scene.add(g); return { g, alive: false, x: 0, y: 0, p: null, ang: 0, rad: 0, w: 0, born: 0 };
}
function takeItem(list, kind, max) { let s = list.find((q) => !q.alive); if (!s) { if (list.length >= max) return null; s = makeItem(kind); list.push(s); } return s; }
function setItem(s, x, y, p, ang, rad, w) { s.alive = true; s.x = x; s.y = y; s.p = p; s.ang = ang; s.rad = rad; s.w = w; s.born = G.time; s.g.visible = true; s.g.scale.setScalar(0.01); placeItem(s); }
function placeItem(s) { if (s.p) { s.x = s.p.x + Math.cos(s.ang) * s.rad; s.y = s.p.y + Math.sin(s.ang) * s.rad; } s.g.position.set(s.x, s.y, 0); }
function addShard(x, y, p, ang, rad) { const s = takeItem(shards, 0, 56); if (s) setItem(s, x, y, p || null, ang || 0, rad || 0, 0); }
function addMine(x, y, p, ang, rad, w) { const s = takeItem(mines, 1, 20); if (s) setItem(s, x, y, p || null, ang || 0, rad || 0, w || 0); }
function killItem(s) { s.alive = false; s.g.visible = false; }

// the gold line of shards that shows the perfect shot from this planet to the next one
function spawnTrailShards(p) {
  if (p.trail) return; p.trail = true;
  const b = planets.find((q) => q.index === p.index + 1);
  if (!b || b.amp > 0 || p.amp > 0) return;
  if (!G.tut && Math.random() > 0.72) return;
  const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), phi = Math.atan2(dy, dx), al = Math.acos(clamp(p.orbitR / d, -1, 1));
  const th = phi - ship.dir * al, sx = p.x + Math.cos(th) * p.orbitR, sy = p.y + Math.sin(th) * p.orbitR;
  const len = d * Math.sin(al), ux = (b.x - sx) / len, uy = (b.y - sy) / len;
  const s0 = 1.7, s1 = len - b.capR - 0.45; if (s1 - s0 < 1) return;
  for (let k = 0; k < 3; k++) { const s = lerp(s0, s1, k / 2); addShard(sx + ux * s, sy + uy * s); }
}

// ---------------------------------------------------------------- where would the ship go? (aim line, lock light, autopilot)
function trace(x, y, dx, dy, L, cur, sp) {
  const out = { n: 0, x1: x, y1: y, x2: x, y2: y, hit: null, q: 1, blocked: false, bounced: false };
  let px = x, py = y, ddx = dx, rem = L, ex = cur, used = 0;
  for (let seg = 0; seg < 2; seg++) {
    let tb = rem, kind = 0, hp = null, hq = 1;
    if (ddx > 1e-4) { const t = (WALL - 0.25 - px) / ddx; if (t > 0 && t < tb) { tb = t; kind = 1; } }
    else if (ddx < -1e-4) { const t = (-WALL + 0.25 - px) / ddx; if (t > 0 && t < tb) { tb = t; kind = 1; } }
    for (const p of planets) {
      if (p === ex) continue;
      const ox = px - p.x, oy = py - p.y, b = ox * ddx + oy * dy, c = ox * ox + oy * oy - p.capR * p.capR;
      if (c < 0) continue; const disc = b * b - c; if (disc < 0) continue;
      const t = -b - Math.sqrt(disc); if (t > 0 && t < tb) { tb = t; kind = 2; hp = p; hq = Math.sqrt(Math.max(0, ox * ox + oy * oy - b * b)) / p.capR; }
    }
    for (const m of mines) {
      if (!m.alive) continue;
      let mx = m.x, my = m.y;
      if (m.p && m.w) {   // a circling mine will have moved by the time the ship gets there
        for (let it = 0; it < 2; it++) { const tc = clamp(-((px - mx) * ddx + (py - my) * dy), 0, tb), a = m.ang + m.w * (used + tc) / sp; mx = m.p.x + Math.cos(a) * m.rad; my = m.p.y + Math.sin(a) * m.rad; }
      }
      const ox = px - mx, oy = py - my, b = ox * ddx + oy * dy, c = ox * ox + oy * oy - 0.5;
      const disc = b * b - c; if (disc < 0) continue;
      const t = Math.max(0, -b - Math.sqrt(disc)); if (-b + Math.sqrt(disc) > 0 && t < tb) { tb = t; kind = 3; }
    }
    const qx = px + ddx * tb, qy = py + dy * tb;
    if (seg === 0) { out.x1 = qx; out.y1 = qy; out.n = 1; } else { out.x2 = qx; out.y2 = qy; out.n = 2; }
    if (kind === 2) { out.hit = hp; out.q = hq; break; }
    if (kind === 3) { out.blocked = true; break; }
    if (kind !== 1) break;
    rem -= tb; used += tb; px = qx; py = qy; ddx = -ddx; out.bounced = true; ex = null;
  }
  return out;
}

// ---------------------------------------------------------------- run flow
function resetRun(attract) {
  for (const p of planets) retirePlanet(p); planets.length = 0;
  shards.forEach(killItem); mines.forEach(killItem);
  for (let i = 0; i < MAXP; i++) pLife[i] = 0;
  const i0 = attract ? 0 : (G.debugStart | 0);   // debugStart is only for testing later zones
  G.nextIndex = i0; G.maxIndex = i0; G.attract = attract; G.revived = false; G.beat = false; G.zone = zoneOf(i0); G.ts = 1; G.shake = 0;
  R.score = 0; R.planets = i0; R.perfects = 0; R.shards = 0; R.zone = G.zone; R.streak = 0; R.streakMax = 0; R.banks = 0;
  G.tut = !attract && !save.tutorial; G.waveOn = !attract && !G.tut; G.waveY = -26;
  while (planets.length < 7) genPlanet();
  const p0 = planets[0]; p0.visited = true;
  ship.mode = 'orbit'; ship.p = p0; ship.from = null; ship.r = p0.orbitR; ship.dir = 1; ship.ang = -2.4; ship.orbitT = 0;
  ship.x = p0.x + Math.cos(ship.ang) * ship.r; ship.y = p0.y + Math.sin(ship.ang) * ship.r; shipG.visible = true;
  tx.fill(ship.x); ty.fill(ship.y); trailMat.uniforms.power.value = 1;
  spawnTrailShards(p0);
  G.camX = 0; G.camY = p0.y + G.look;
  audioRoot(ZONES[G.zone % ZONES.length].root);
  $('score').textContent = '0'; $('shardsN').textContent = save.shards; $('combo').className = ''; zoneBar();
  $('hint').hidden = !G.tut; if (G.tut) $('hint').textContent = 'Tap when the line touches the next planet';
}

function release() {
  const p = ship.p, sp = flightSpeed();
  const hx = -Math.sin(ship.ang) * ship.dir, hy = Math.cos(ship.ang) * ship.dir;
  ship.vx = hx * sp; ship.vy = hy * sp; ship.mode = 'fly'; ship.from = p; ship.left = false; ship.flightT = 0; ship.bounced = 0;
  G.fovKick = 1;
  for (let i = 0; i < 10; i++) spark(ship.x, ship.y, 0, -hx * rand(1, 5) + rand(-1.5, 1.5), -hy * rand(1, 5) + rand(-1.5, 1.5), rand(-1, 1), rand(0.25, 0.5), rand(0.25, 0.5), skinCol.r * 1.6, skinCol.g * 1.6, skinCol.b * 1.6, 2);
  if (!G.attract) sfx.release();
}

function pop(text, x, y, color) {
  const v = new THREE.Vector3(x, y, 0).project(camera);
  const el = document.createElement('div'); el.className = 'pop'; el.textContent = text; el.style.color = color;
  el.style.left = ((v.x * 0.5 + 0.5) * vw) + 'px'; el.style.top = ((-v.y * 0.5 + 0.5) * vh) + 'px';
  const box = $('pops'); while (box.childElementCount > 6) box.firstElementChild.remove();
  box.appendChild(el); setTimeout(() => el.remove(), 950);
}
function zoneBar() { $('zoneN').textContent = 'Zone ' + (G.zone + 1); $('zoneFill').style.width = ((G.maxIndex % ZONE_LEN) / ZONE_LEN * 100) + '%'; }
function say(text) { const c = $('combo'); c.textContent = text; replay(c, 'go'); }
function notice(text) { $('notice').textContent = text; flashEl($('notice')); clearTimeout(notice.t); notice.t = setTimeout(() => { $('notice').hidden = true; }, 3000); }
function banner(small, big, color) { $('bannerS').textContent = small; $('bannerB').textContent = big; $('bannerB').style.color = color; flashEl($('banner')); clearTimeout(banner.t); banner.t = setTimeout(() => { $('banner').hidden = true; }, 2600); }

function missionVal(k) { return k === 'planets' ? R.planets : k === 'perfects' ? R.perfects : k === 'shards' ? R.shards : k === 'zone' ? R.zone + 1 : k === 'score' ? R.score : k === 'streak' ? R.streakMax : k === 'banks' ? R.banks : 0; }
function checkMission() {
  if (G.attract) return;
  const m = mission(save.mission);
  if (missionVal(m.k) < m.n) return;
  save.shards += m.r; save.mission++; store();
  notice(`Mission done!  +${m.r} shards`); sfx.mission(); $('shardsN').textContent = save.shards;
}

function capture(p) {
  const rx = ship.x - p.x, ry = ship.y - p.y, sp = Math.hypot(ship.vx, ship.vy) || 1;
  const cross = rx * ship.vy - ry * ship.vx, q = Math.abs(cross) / sp / p.capR;
  ship.mode = 'orbit'; ship.p = p; ship.r = Math.hypot(rx, ry); ship.ang = Math.atan2(ry, rx); ship.dir = cross >= 0 ? 1 : -1; ship.orbitT = 0;
  p.pulse = 1;
  const fresh = p.index > G.maxIndex, perfect = fresh && q < PERFECT;
  const col = p.atmoCol;
  burst(ship.x, ship.y, perfect ? 46 : 20, perfect ? 9 : 6, 0.7, perfect ? 0.6 : 0.45, perfect ? GOLD : col, perfect ? 2.4 : 1.8);
  pulse(p.x, p.y, p.capR, perfect ? GOLD : col, perfect ? 2.2 : 1.2);
  G.shake = Math.max(G.shake, perfect ? 0.34 : 0.16);
  if (fresh) {
    const skipped = p.index - G.maxIndex - 1; G.maxIndex = p.index; R.planets += skipped + 1;
    let pts = 1, label = '';
    if (perfect) { R.streak++; R.perfects++; R.streakMax = Math.max(R.streakMax, R.streak); pts += R.streak >= 3 ? 2 : 1; label = R.streak > 1 ? `PERFECT x${R.streak}` : 'PERFECT'; G.waveY -= 2.5; if (!calm) G.ts = 0.32; }
    else R.streak = 0;
    if (skipped > 0) { pts += 2 * skipped; if (!label) label = 'LONG SHOT'; }
    if (ship.bounced > 0) { pts += 2; R.banks++; if (!perfect) label = 'BANK SHOT'; }
    R.score += pts;
    if (!G.attract) {
      $('score').textContent = R.score; replay($('score'), 'bump');
      if (label) say(label);
      pop('+' + pts, ship.x, ship.y + 1.2, perfect ? '#ffd36b' : '#eef4ff');
      sfx.catch(perfect ? Math.min(R.streak + 1, 11) : R.planets % 3, perfect); buzz(perfect ? 18 : 8); zoneBar();
      if (!G.beat && save.best > 0 && R.score > save.best) { G.beat = true; notice('New best score! Keep going'); sfx.mission(); }
    }
    const z = zoneOf(G.maxIndex);
    if (z !== G.zone) {
      G.zone = z; R.zone = z; const zn = ZONES[z % ZONES.length]; audioRoot(zn.root);
      if (!G.attract) { banner('ZONE ' + (z + 1), zn.name.toUpperCase(), zn.accent); sfx.zone(); zoneBar(); }
    }
    while (planets[planets.length - 1].index < G.maxIndex + 5) genPlanet();
    if (G.tut) {
      if (R.planets === 1) $('hint').textContent = 'Nice! Gold shards show the perfect shot';
      if (R.planets >= 3) { G.tut = false; save.tutorial = true; store(); G.waveOn = true; G.waveY = ship.y - 24; $('hint').textContent = 'Now keep ahead of the pink rift'; setTimeout(() => { $('hint').hidden = true; }, 2600); }
    }
    checkMission();
  } else { R.streak = 0; if (!G.attract) sfx.catch(0, false); }
  p.visited = true;
  spawnTrailShards(p);
}

function die(why) {
  if (ship.mode === 'dead') return;
  ship.mode = 'dead'; shipG.visible = false;
  burst(ship.x, ship.y, 70, 11, 1.1, 0.7, skinCol, 2.4, 1.2); burst(ship.x, ship.y, 40, 6, 0.9, 0.5, why === 'lost' ? WHITE : PINK, 2.2, 1.4);
  G.shake = 0.7;
  if (G.attract) { G.deadT = 0; return; }
  G.state = 'dying'; G.deadT = 0; G.why = why; if (!calm) G.ts = 0.3;
  sfx.die(); buzz(70); $('hint').hidden = true;
}

function nextSkin() { return SKINS.find((k) => !save.owned.includes(k.id)) || null; }
function fillMission(tId, rId) { const m = mission(save.mission); $(tId).textContent = m.t; $(rId).textContent = '+' + m.r; }
function showOver() {
  G.state = 'over';
  const newBest = R.score > save.best; if (newBest) save.best = R.score;
  save.runs++; store();
  $('overWhy').textContent = G.why === 'rift' ? 'The rift caught you' : G.why === 'mine' ? 'You hit a mine' : 'Lost in space';
  $('overScore').textContent = R.score;
  $('overBest').textContent = 'Best ' + save.best + '  \u00b7  ' + R.shards + ' shards collected';
  $('overNew').hidden = !(newBest && R.score > 0);
  fillMission('oText', 'oReward');
  const nx = nextSkin(); $('oNext').hidden = !nx;
  if (nx) { $('oNextName').textContent = 'Next ship: ' + nx.name; $('oNextNum').textContent = Math.min(save.shards, nx.cost) + ' / ' + nx.cost; $('oNextBar').style.width = '0%'; setTimeout(() => { $('oNextBar').style.width = clamp(save.shards / nx.cost * 100, 0, 100) + '%'; }, 60); }
  const can = !G.revived && save.shards >= REVIVE_COST && R.planets >= 2;
  $('btnRevive').hidden = !can; $('btnRevive').textContent = `Keep going  -${REVIVE_COST} shards`;
  show('over');
  if (newBest && R.score > 0) sfx.mission();
}
function revive() {
  if (G.revived || save.shards < REVIVE_COST) return;
  save.shards -= REVIVE_COST; G.revived = true; store();
  const p = planets.find((q) => q.index === G.maxIndex) || planets[planets.length - 1];
  ship.mode = 'orbit'; ship.p = p; ship.from = null; ship.r = p.orbitR; ship.dir = 1; ship.ang = -Math.PI / 2; ship.orbitT = 0;
  ship.x = p.x; ship.y = p.y - p.orbitR; tx.fill(ship.x); ty.fill(ship.y); shipG.visible = true; trailMat.uniforms.power.value = 1;
  G.waveY = Math.min(G.waveY, p.y - 22); G.ts = 1; R.streak = 0;
  for (const m of mines) if (m.alive && Math.hypot(m.x - p.x, m.y - p.y) < p.capR + 1.5) killItem(m);
  $('shardsN').textContent = save.shards; burst(ship.x, ship.y, 40, 7, 0.8, 0.5, ION, 2);
  sfx.buy(); G.state = 'play'; show('play');
}

// ---------------------------------------------------------------- screens
let shopBack = 'menu';
function show(name) {
  $('menu').hidden = name !== 'menu'; $('over').hidden = name !== 'over'; $('pause').hidden = name !== 'pause'; $('shop').hidden = name !== 'shop';
  $('hud').hidden = !(name === 'play' || name === 'pause');
  if (name === 'menu') { $('mBest').textContent = save.best; $('mShards').textContent = save.shards; fillMission('mText', 'mReward'); }
  if (name !== 'play') $('hint').hidden = true;
  const s = save.sound ? 'Sound on' : 'Sound off'; $('btnSound').textContent = s; $('btnSound2').textContent = s;
}
function startRun() { audioInit(); audioSetOn(save.sound); audioPause(false); sfx.click(); resetRun(false); G.state = 'play'; show('play'); canvas.focus({ preventScroll: true }); }
function toMenu() { sfx.click(); resetRun(true); G.state = 'menu'; show('menu'); }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; show('pause'); audioPause(true); }
function resume() { if (G.state !== 'pause') return; G.state = 'play'; show('play'); audioPause(false); $('hint').hidden = !G.tut; last = performance.now(); }
function toggleSound() { save.sound = !save.sound; store(); audioInit(); audioSetOn(save.sound); show(G.state === 'pause' ? 'pause' : 'menu'); sfx.click(); }
function applySkin() {
  const k = SKINS.find((q) => q.id === save.skin) || SKINS[0];
  if (k.col !== 'rainbow') skinCol.set(k.col);
}
function openShop(from) {
  shopBack = from; sfx.click(); $('sShards').textContent = save.shards;
  const list = $('shipList'); list.textContent = '';
  for (const k of SKINS) {
    const own = save.owned.includes(k.id), on = save.skin === k.id;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ship' + (on ? ' on' : '') + (own ? '' : ' locked'); b.id = 'ship-' + k.id;
    const sw = document.createElement('i'); sw.className = 'sw' + (k.col === 'rainbow' ? ' rb' : ''); if (k.col !== 'rainbow') sw.style.setProperty('--c', k.col);
    const nm = document.createElement('b'); nm.textContent = k.name;
    const st = document.createElement('small');
    if (on) st.textContent = 'Flying now'; else if (own) st.textContent = 'Tap to fly'; else { const g = document.createElement('i'); g.className = 'gem'; st.append(g, String(k.cost)); }
    b.append(sw, nm, st);
    b.addEventListener('click', () => {
      if (!save.owned.includes(k.id)) {
        if (save.shards < k.cost) { replay(b, 'no'); toast(`You need ${k.cost - save.shards} more shards for ${k.name}.`); return; }
        save.shards -= k.cost; save.owned.push(k.id); sfx.buy();
      } else sfx.click();
      save.skin = k.id; store(); applySkin(); openShop(shopBack);
    });
    list.appendChild(b);
  }
  show('shop');
}
function closeShop() { sfx.click(); if (shopBack === 'over') { $('btnRevive').hidden = $('btnRevive').hidden || save.shards < REVIVE_COST; show('over'); } else show('menu'); }

function tap() { if (G.state === 'play' && ship.mode === 'orbit' && ship.orbitT > 0.08) release(); }
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); audioInit(); tap(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter') {
    if (document.activeElement && document.activeElement.tagName === 'BUTTON' && G.state !== 'play') return;
    e.preventDefault();
    if (G.state === 'play') tap(); else if (G.state === 'menu' && !$('menu').hidden) startRun(); else if (G.state === 'over' && !$('over').hidden) startRun(); else if (G.state === 'pause') resume();
  } else if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'play') pause(); else if (G.state === 'pause') resume(); }
});
$('btnPlay').addEventListener('click', startRun);
$('btnAgain').addEventListener('click', startRun);
$('btnRestart').addEventListener('click', startRun);
$('btnRevive').addEventListener('click', revive);
$('btnPause').addEventListener('click', () => { sfx.click(); pause(); });
$('btnResume').addEventListener('click', () => { sfx.click(); resume(); });
$('btnQuit').addEventListener('click', toMenu);
$('btnOverMenu').addEventListener('click', toMenu);
$('btnShips').addEventListener('click', () => openShop('menu'));
$('btnOverShips').addEventListener('click', () => openShop('over'));
$('btnShopClose').addEventListener('click', closeShop);
$('btnSound').addEventListener('click', toggleSound);
$('btnSound2').addEventListener('click', toggleSound);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play') pause(); else audioPause(true); } else if (G.state !== 'pause') audioPause(false); });

// ---------------------------------------------------------------- frame update
function setAim(mesh, x0, y0, x1, y1, col, alpha, fade) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  if (len < 0.05) { mesh.visible = false; return; }
  mesh.visible = true; mesh.position.set(x0, y0, 0.04); mesh.rotation.z = Math.atan2(dy, dx); mesh.scale.set(len, 0.13, 1);
  const u = mesh.material.uniforms; u.color.value.copy(col); u.alpha.value = alpha; u.len.value = len; u.fade.value = fade;
}
const tmpCol = new THREE.Color();
let lockP = null;

function update(dt, rdt) {
  G.time += dt; uTime.value = G.time;
  const sk = SKINS.find((q) => q.id === save.skin);
  if (sk && sk.col === 'rainbow') skinCol.setHSL((G.time * 0.22) % 1, 1, 0.62);

  // planets
  for (const p of planets) {
    if (p.amp > 0) p.x = p.baseX + Math.sin(G.time * p.mw + p.mph) * p.amp;
    p.g.position.set(p.x, p.y, 0); p.ball.rotation.y += p.spin * dt;
    if (p.pulse > 0) { p.pulse = Math.max(0, p.pulse - dt * 3.2); p.ball.scale.setScalar(p.R * (1 + Math.sin(p.pulse * Math.PI) * 0.07)); }
    const u = p.cap.material.uniforms;
    const want = p.index > G.maxIndex ? (p === lockP ? 1.25 : 0.42) : (p === ship.p ? 0.16 : 0.05);
    u.alpha.value += (want - u.alpha.value) * Math.min(1, dt * 12);
    u.color.value.lerp(p === lockP ? WHITE : ION, Math.min(1, dt * 12));
  }

  // items
  for (const s of shards) {
    if (!s.alive) continue; placeItem(s);
    const a = Math.min(1, (G.time - s.born) * 5); s.g.scale.setScalar(a * (1 + Math.sin(G.time * 5 + s.x) * 0.08)); s.g.children[0].rotation.set(G.time * 1.7, G.time * 2.3, 0);
    if (ship.mode !== 'dead') {
      const dx = s.x - ship.x, dy = s.y - ship.y;
      if (dx * dx + dy * dy < 0.8) {
        killItem(s); burst(s.x, s.y, 9, 4, 0.45, 0.4, GOLD, 2.2);
        if (!G.attract) { R.shards++; save.shards++; $('shardsN').textContent = save.shards; sfx.shard(R.shards); checkMission(); }
      }
    }
    if (s.y < G.waveY - 6) killItem(s);
  }
  for (const m of mines) {
    if (!m.alive) continue; if (m.p) m.ang += m.w * dt; placeItem(m);
    const a = Math.min(1, (G.time - m.born) * 4), b = 1 + Math.sin(G.time * 6 + m.x * 3) * 0.1; m.g.scale.setScalar(a); m.g.children[1].rotation.set(G.time * 0.9, G.time * 1.3, 0); m.g.children[2].scale.setScalar(2.3 * b);
    if (m.y < G.waveY - 6) killItem(m);
  }

  // ship
  if (ship.mode === 'orbit') {
    const p = ship.p; ship.orbitT += dt;
    ship.r += (p.orbitR - ship.r) * (1 - Math.exp(-9 * dt));
    ship.ang += ship.dir * orbitOmega() * dt;
    ship.x = p.x + Math.cos(ship.ang) * ship.r; ship.y = p.y + Math.sin(ship.ang) * ship.r;
    ship.head = Math.atan2(Math.cos(ship.ang) * ship.dir, -Math.sin(ship.ang) * ship.dir);
  } else if (ship.mode === 'fly') {
    const n = 3, h = dt / n;
    for (let k = 0; k < n && ship.mode === 'fly'; k++) {
      ship.x += ship.vx * h; ship.y += ship.vy * h;
      if ((ship.x > WALL - 0.25 && ship.vx > 0) || (ship.x < -WALL + 0.25 && ship.vx < 0)) {
        ship.vx = -ship.vx; ship.bounced++; G.wallFlash[ship.x > 0 ? 1 : 0] = 1; G.shake = Math.max(G.shake, 0.22);
        burst(ship.x, ship.y, 16, 5, 0.5, 0.45, accent, 2); if (!G.attract) sfx.bounce();
      }
      for (const m of mines) { if (!m.alive) continue; const dx = m.x - ship.x, dy = m.y - ship.y; if (dx * dx + dy * dy < 0.36) { burst(m.x, m.y, 30, 8, 0.8, 0.6, PINK, 2.4); killItem(m); die('mine'); break; } }
      if (ship.mode !== 'fly') break;
      for (const p of planets) {
        const d = Math.hypot(ship.x - p.x, ship.y - p.y);
        if (p === ship.from && !ship.left) { if (d > p.capR + 0.05) ship.left = true; continue; }
        if (d < p.capR) { capture(p); break; }
      }
    }
    if (ship.mode === 'fly') { ship.head = Math.atan2(ship.vy, ship.vx); ship.flightT += dt; if (ship.flightT > 2.4) die('lost'); }
  }
  if (ship.mode !== 'dead') {
    shipG.position.set(ship.x, ship.y, 0); shipG.rotation.z = ship.head;
    shipRoll.rotation.x += ((ship.mode === 'orbit' ? -ship.dir * 0.55 : 0) - shipRoll.rotation.x) * Math.min(1, dt * 8);
    wingMat.color.copy(skinCol).multiplyScalar(2.0); shipGlowMat.color.copy(skinCol).multiplyScalar(0.7);
    if (Math.random() < dt * 40) spark(ship.x - Math.cos(ship.head) * 0.5, ship.y - Math.sin(ship.head) * 0.5, 0, rand(-0.8, 0.8), rand(-0.8, 0.8), rand(-0.5, 0.5), rand(0.3, 0.7), rand(0.18, 0.34), skinCol.r * 1.4, skinCol.g * 1.4, skinCol.b * 1.4, 1);
  }

  // trail
  { const dx = ship.x - tx[1], dy = ship.y - ty[1];
    if (ship.mode !== 'dead') { if (dx * dx + dy * dy > 0.05) { tx.copyWithin(1, 0, TN - 1); ty.copyWithin(1, 0, TN - 1); } tx[0] = ship.x; ty[0] = ship.y; }
    else trailMat.uniforms.power.value = Math.max(0, trailMat.uniforms.power.value - rdt * 1.6);
    const W0 = 0.13 + (R.streak >= 3 ? 0.05 : 0);
    for (let i = 0; i < TN; i++) {
      const a = Math.max(0, i - 1), b = Math.min(TN - 1, i + 1); let ex = tx[a] - tx[b], ey = ty[a] - ty[b]; const l = Math.hypot(ex, ey) || 1; ex /= l; ey /= l;
      const f = 1 - i / (TN - 1), w = W0 * (0.25 + 0.75 * f), j = i * 6;
      trailPos[j] = tx[i] - ey * w; trailPos[j + 1] = ty[i] + ex * w; trailPos[j + 2] = -0.02; trailPos[j + 3] = tx[i] + ey * w; trailPos[j + 4] = ty[i] - ex * w; trailPos[j + 5] = -0.02;
      trailA[i * 2] = trailA[i * 2 + 1] = f;
    }
    trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.a.needsUpdate = true;
    tmpCol.copy(skinCol); if (R.streak >= 3 && !G.attract) tmpCol.lerp(GOLD, 0.6); trailMat.uniforms.color.value.copy(tmpCol).multiplyScalar(1.15);
  }

  // aim line + lock light + autopilot
  lockP = null;
  if (ship.mode === 'orbit' && (G.state === 'play' || G.state === 'menu')) {
    const hx = Math.cos(ship.head), hy = Math.sin(ship.head);
    const tr = trace(ship.x, ship.y, hx, hy, lerp(19, 14, tOf(R.planets)), ship.p, flightSpeed());
    const good = tr.hit && !tr.blocked && tr.hit.index > ship.p.index;
    const col = tr.blocked ? PINK : good ? (tr.q < PERFECT ? GOLD : WHITE) : skinCol;
    const al = tr.blocked ? 1.6 : good ? (tr.q < PERFECT ? 2.2 : 1.5) : 0.45;
    if (good) lockP = tr.hit;
    const ox = ship.x + hx * 0.7, oy = ship.y + hy * 0.7;
    setAim(aim[0], ox, oy, tr.x1, tr.y1, col, al, tr.n === 1 && !tr.hit && !tr.blocked ? 1 : 0);
    if (tr.n === 2) setAim(aim[1], tr.x1, tr.y1, tr.x2, tr.y2, col, al * 0.8, !tr.hit && !tr.blocked ? 1 : 0); else aim[1].visible = false;
    orbitGuide.visible = true; orbitGuide.position.set(ship.p.x, ship.p.y, 0.01); orbitGuide.scale.setScalar(ship.p.orbitR); orbitGuide.material.uniforms.alpha.value = 0.22; orbitGuide.material.uniforms.color.value.copy(skinCol);
    if ((G.attract || G.bot) && good && ship.orbitT > 0.35 && tr.q < (G.bot ? G.botQ || 0.3 : 0.26) && !tr.bounced) release();
  } else { aim[0].visible = aim[1].visible = false; orbitGuide.visible = false; }

  // rift
  if (G.waveOn && G.state === 'play') {
    G.waveY += waveSpeed() * dt; G.waveY = Math.max(G.waveY, ship.y - 24);
    if (ship.mode !== 'dead' && ship.y < G.waveY + 0.2) die('rift');
  }
  const gap = ship.y - G.waveY, near = G.waveOn && G.state !== 'menu' ? clamp(1 - (gap - 2) / 9, 0, 1) : 0;
  $('danger').style.opacity = (near * 0.9).toFixed(2); audioRumble(G.state === 'play' ? near : 0);
  wave.visible = G.waveOn; wave.position.set(G.camX, G.waveY + 3 - 30, 0.3); waveMat.uniforms.waveY.value = G.waveY;
  while (planets.length > 8 && planets[0] !== ship.p && planets[0] !== ship.from && planets[0].y + planets[0].capR < Math.min(G.waveY, G.camY - G.visH) - 6) retirePlanet(planets.shift());
  if (G.attract && planets.length > 10 && planets[0] !== ship.p && planets[0] !== ship.from && planets[0].y < G.camY - G.visH) retirePlanet(planets.shift());

  // pulses, walls, backdrop
  for (const q of pulses) { if (q.t >= 1) { q.m.visible = false; continue; } q.t += rdt * 1.9; const e = 1 - (1 - q.t) * (1 - q.t); q.m.scale.setScalar(q.r * (0.75 + e * 0.75)); q.m.material.uniforms.alpha.value = (1 - q.t) * q.k; }
  const zt = zc[G.zone % zc.length], k = Math.min(1, rdt * 1.4);
  bgMat.uniforms.c1.value.lerp(zt.neb[0], k); bgMat.uniforms.c2.value.lerp(zt.neb[1], k); bgMat.uniforms.c3.value.lerp(zt.neb[2], k); accent.lerp(zt.accent, k);
  for (let i = 0; i < 2; i++) { G.wallFlash[i] = Math.max(0, G.wallFlash[i] - rdt * 2.5); wallMat[i].uniforms.color.value.copy(accent); wallMat[i].uniforms.flash.value = G.wallFlash[i]; walls[i].position.y = G.camY; }

  // camera
  const fy = ship.mode === 'orbit' ? ship.p.y : ship.y, fx = ship.mode === 'orbit' ? ship.p.x : ship.x;
  const wantLook = G.state === 'menu' ? -G.visH * 0.1 : G.visH * 0.16;
  G.look += (wantLook - G.look) * Math.min(1, rdt * 2.5);
  G.camY += (fy + G.look - G.camY) * (1 - Math.exp(-3.6 * rdt)); G.camX += (fx * 0.22 - G.camX) * (1 - Math.exp(-3 * rdt));
  G.shake = Math.max(0, G.shake - rdt * 1.8); const sh = calm ? 0 : G.shake * G.shake * 1.4;
  const cx = G.camX + rand(-sh, sh), cy = G.camY + rand(-sh, sh);
  G.fovKick = Math.max(0, G.fovKick - rdt * 3); const fov = 50 + (calm ? 0 : Math.sin(G.fovKick * Math.PI) * 2.2);
  if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.position.set(cx, cy - G.camD * Math.sin(TILT), G.camD * Math.cos(TILT)); camera.lookAt(cx, cy, 0);
  bgMat.uniforms.off.value.set(G.camX * 0.012, G.camY * 0.014); starMat.uniforms.camY.value = G.camY;
  updateSparks(dt);
  G.ts += (1 - G.ts) * Math.min(1, rdt * (G.state === 'dying' ? 1.2 : 7));

  if (G.state === 'dying') { G.deadT += rdt; if (G.deadT > 1.15) showOver(); }
  else if (G.attract && ship.mode === 'dead') { G.deadT += rdt; if (G.deadT > 1.1) resetRun(true); }
}

// ---------------------------------------------------------------- size + frame loop
function applySize() {
  const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight); vw = w; vh = h;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  composer.setPixelRatio(pr); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const half = Math.tan(25 * Math.PI / 180);
  G.visH = Math.max(17.2 / camera.aspect, 24); G.camD = G.visH / (2 * half);
  bgMat.uniforms.aspect.value = camera.aspect; pMat.uniforms.scale.value = h * pr * 0.5 / half; starMat.uniforms.pr.value = pr * clamp(Math.min(w, h) / 420, 1, 1.6);
}
function draw() { if (usePost) composer.render(); else renderer.render(scene, camera); }
let last = performance.now(), fAcc = 0, fN = 0, warm = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let sized = false;
  if (canvas.clientWidth !== vw || canvas.clientHeight !== vh) { applySize(); sized = true; }
  const raw = now - last; last = now;
  if (document.hidden) return;
  if (G.state === 'pause') { if (sized) draw(); return; }
  const rdt = Math.min(0.05, Math.max(0.001, raw / 1000));
  update(rdt * G.ts, rdt);
  draw();
  // keep it smooth on slower phones: drop sharpness first, glow second
  if (!G.lockQuality && raw < 400 && ++warm > 120) {
    fAcc += raw; if (++fN >= 100) {
      const avg = fAcc / fN; fAcc = 0; fN = 0;
      if (avg > 25) { if (pr > 1) { pr = Math.max(1, pr - 0.5); applySize(); } else usePost = false; }
    }
  }
}

function start(data) {
  loadSave(data && data.save);
  applySkin(); applySize(); resetRun(true); show('menu');
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ save })); } catch (e) { /* not inside a viewer */ }
  window.__starsling = { G, R, ship, planets, shards, mines, spare, save, tap, startRun, trace, bloom, post(on) { usePost = on; }, sim(n, dt = 1 / 60) { for (let i = 0; i < n && G.state === 'play'; i++) update(dt, dt); } };
  requestAnimationFrame((t) => { last = t; frame(t); });
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
