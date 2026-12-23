import './tutorial-kit.js';
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SUN_DIR, height, riverInfo } from './world.js';
import { patchGlobalChunks, U, patch } from './mat.js';
import { makeBaker, SURF_FLOOR, SURF_MOSS, SURF_BARK, SURF_ROCK, SURF_PEBBLE, SURF_WATER, RAW_MACRO } from './bake.js';
import { leafAtlas, fernTexture, flowerAtlas, litterAtlas } from './canvasTex.js';
import { buildWorld, pathX } from './forest.js';
import { makeWater } from './water.js';
import { makePost } from './post.js';
import { litterLeafGeo } from './veg.js';
import { rng } from './noise.js';

const $ = (id) => document.getElementById(id);
const toast = (msg, ms = 4200) => { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), ms); };
window.addEventListener('error', (e) => toast('Something went wrong: ' + (e.message || 'unknown error')));
window.addEventListener('unhandledrejection', (e) => toast('Something went wrong: ' + (e.reason?.message || e.reason)));

const KEY = 'oldgrowth.v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
const state = Object.assign({ mode: 'cine', quality: null, sound: false, t: 0, pos: null, yaw: 0.18, pitch: -0.03, ui: true }, load(), window.claude?.hot?.data || {});
window.claude?.hot?.snapshot?.(() => state);

// first visit: a two-step tutorial, look and walk. 'p0' (step one waits) keeps it for someone who leaves while the forest loads
const TK = window.TutorialKit, TKEY = 'oldgrowth.tutorial';
TK.init({ key: TKEY, lang: 'en', theme: { font: '"Avenir Next","Segoe UI",system-ui,-apple-system,sans-serif', bg: 'rgba(9,15,11,.9)', ink: '#eef3e6', accent: '#f2c46b', on: '#1a1408', line: '1px solid rgba(220,235,200,.22)', radius: '14px' } });
let tutNew = false;
try { tutNew = TK.isNew(!!localStorage.getItem(KEY)); if (tutNew && !localStorage.getItem(TKEY)) localStorage.setItem(TKEY, 'p0'); } catch {}

const params = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
if (params.get('q')) state.quality = params.get('q');
if (!state.quality) state.quality = coarse ? 'balanced' : 'ultra';
const DENSITY = +(params.get('density') || (coarse ? 0.45 : 1));
const TEX = +(params.get('tex') || (coarse ? 1024 : 2048));

const QUALITY = {
  ultra: { pr: Math.min(devicePixelRatio, 2), shadow: 8192, vol: 64, refl: 0.6, ao: true, dof: true },
  high: { pr: Math.min(devicePixelRatio, 1.5), shadow: 4096, vol: 40, refl: 0.5, ao: true, dof: true },
  balanced: { pr: +(params.get('pr') || Math.min(devicePixelRatio, 1)), shadow: 2048, vol: 22, refl: 0.35, ao: false, dof: true },
};

async function start() {
  const canvas = $('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  if (!renderer.capabilities.isWebGL2) throw new Error('This scene needs WebGL2.');
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(QUALITY[state.quality].pr);
  renderer.setSize(innerWidth, innerHeight, false);
  patchGlobalChunks();
  const progress = (s) => { $('status').textContent = s; console.log('[progress]', (performance.now() / 1000).toFixed(1), s); };
  const bar = (f) => { $('bar').style.width = Math.round(f * 100) + '%'; };
  const steps = 16; let step = 0; const tick = (s) => { progress(s); bar(++step / steps); };

  // ---------- textures ----------
  const baker = makeBaker(renderer);
  const small = TEX / 2;
  tick('Baking forest-floor material (leaf litter, soil, twigs)');
  const T = {};
  T.floor = await baker.bake({ size: TEX, surf: SURF_FLOOR, nstr: 0.012 });
  tick('Baking bark, moss and lichen');
  T.bark = await baker.bake({ size: TEX, surf: SURF_BARK, nstr: 0.05 });
  T.moss = await baker.bake({ size: small, surf: SURF_MOSS, nstr: 0.03 });
  tick('Baking rock and riverbed stone');
  T.rock = await baker.bake({ size: small, surf: SURF_ROCK, nstr: 0.03 });
  T.peb = await baker.bake({ size: small, surf: SURF_PEBBLE, nstr: 0.04 });
  T.water = await baker.bake({ size: 512, surf: SURF_WATER, nstr: 0.06 });
  T.macro = await baker.bakeRaw({ size: 512, glsl: RAW_MACRO });
  tick('Painting leaves, ferns and flowers');
  await new Promise((r) => setTimeout(r));
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const atlases = { leaf: leafAtlas(aniso), fern: fernTexture(aniso), flower: flowerAtlas(aniso), litter: litterAtlas(aniso) };

  // ---------- scene, sky, light ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.08, 1500);
  camera.rotation.order = 'YXZ';
  camera.layers.enable(1);
  const sky = new Sky(); sky.scale.setScalar(1600);
  const su = sky.material.uniforms;
  su.turbidity.value = 5.5; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.86;
  su.sunPosition.value.copy(SUN_DIR);
  scene.add(sky);
  const env = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000); Object.assign(sky2.material.uniforms, THREE.UniformsUtils.clone(su)); sky2.material.uniforms.sunPosition.value.copy(SUN_DIR);
  env.add(sky2);
  const ground = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16, 0, Math.PI * 2, Math.PI / 2 - 0.05, Math.PI / 2 + 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.065, 0.03), side: THREE.BackSide }));
  env.add(ground);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0, 0.1, 2000).texture;
  scene.environmentIntensity = 0.32;
  scene.fog = new THREE.FogExp2(new THREE.Color(0.13, 0.17, 0.18), 0.0062);

  const sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.86, 0.66), 5.2);
  sun.castShadow = true;
  const q0 = QUALITY[state.quality];
  const maxTex = renderer.capabilities.maxTextureSize;
  sun.shadow.mapSize.setScalar(Math.min(q0.shadow, maxTex));
  const SB = 68;
  Object.assign(sun.shadow.camera, { left: -SB, right: SB, top: SB, bottom: -SB, near: 1, far: 520 });
  sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(new THREE.Color(0.55, 0.66, 0.72), new THREE.Color(0.22, 0.2, 0.11), 0.45);
  scene.add(hemi);

  // ---------- world ----------
  const world = await buildWorld({ scene, T, atlases, density: DENSITY, progress: (s) => tick(s) });
  tick('Filling the river');
  const water = makeWater({ normalMap: T.water.normalMap, sunColor: sun.color.clone().multiplyScalar(sun.intensity), resScale: q0.refl, shadowLight: sun });
  scene.add(water);

  // ---------- dust motes lit only inside light shafts ----------
  const MOTES = 1600, mp = new Float32Array(MOTES * 3), mr = rng(3);
  for (let i = 0; i < MOTES; i++) { mp[i * 3] = mr.range(-16, 16); mp[i * 3 + 1] = mr.range(0, 8); mp[i * 3 + 2] = mr.range(-30, 4); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motesMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uCam: { value: new THREE.Vector3() }, uYaw: { value: 0 }, tShadow: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uCol: { value: sun.color.clone().multiplyScalar(sun.intensity) }, uPR: { value: 1 } },
    vertexShader: `#include <packing>
      uniform float uTime, uYaw, uPR; uniform vec3 uCam; uniform sampler2D tShadow; uniform mat4 uShadowMat; varying float vLit;
      void main(){
        vec3 p = position; float s = sin(uYaw), c = cos(uYaw);
        p.xz = vec2(c*p.x + s*p.z, -s*p.x + c*p.z);
        vec3 w = uCam + p + vec3(sin(uTime*0.13+position.z)*0.6, sin(uTime*0.09+position.x)*0.35, cos(uTime*0.11+position.y)*0.6);
        w.y = uCam.y - 1.5 + mod(position.y + uTime*0.05, 8.0);
        vec4 sc = uShadowMat*vec4(w,1.0); vec3 sp = sc.xyz/sc.w;
        vLit = (sp.x>0.0&&sp.x<1.0&&sp.y>0.0&&sp.y<1.0) ? step(sp.z-0.0008, unpackRGBAToDepth(texture2D(tShadow, sp.xy))) : 0.0;
        vec4 mv = viewMatrix*vec4(w,1.0); gl_Position = projectionMatrix*mv;
        gl_PointSize = uPR * 26.0 / -mv.z * (0.6 + fract(position.x*13.1));
      }`,
    fragmentShader: `uniform vec3 uCol; varying float vLit;
      void main(){ vec2 d = gl_PointCoord-0.5; float a = exp(-dot(d,d)*18.0); if(vLit*a<0.01) discard; gl_FragColor = vec4(uCol*0.35*vLit*a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(mg, motesMat); motes.frustumCulled = false; motes.layers.set(1); scene.add(motes);

  // ---------- drifting falling leaves ----------
  const FL = 36, flG = litterLeafGeo(); flG.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(FL).map((_, i) => i % 4), 1));
  const falling = new THREE.InstancedMesh(flG, world.mats.litterMat, FL); falling.layers.set(1); falling.frustumCulled = false; scene.add(falling);
  const fl = Array.from({ length: FL }, (_, i) => ({ seed: i * 7.31, t: mr() * 20 }));
  const fm = new THREE.Matrix4(), fq = new THREE.Quaternion(), fe = new THREE.Euler(), fv = new THREE.Vector3(), fs = new THREE.Vector3();

  // ---------- post ----------
  const post = makePost(renderer, camera, sun);
  const applyQuality = (name, first) => {
    const q = QUALITY[name]; state.quality = name;
    renderer.setPixelRatio(q.pr);
    if (!first && sun.shadow.mapSize.x !== Math.min(q.shadow, maxTex)) { sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.mapSize.setScalar(Math.min(q.shadow, maxTex)); }
    post.u.vol.uSteps.value = q.vol; post.cfg.ao = q.ao; post.cfg.dof = q.dof;
    resize();
    document.querySelectorAll('[data-q]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === name));
  };
  function resize() {
    const pr = renderer.getPixelRatio();
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    const w = Math.round(innerWidth * pr), h = Math.round(innerHeight * pr);
    post.setSize(w, h);
    water.setRes(Math.round(w * QUALITY[state.quality].refl), Math.round(h * QUALITY[state.quality].refl));
    motesMat.uniforms.uPR.value = pr * h / 1080 * 1.5;
  }
  addEventListener('resize', resize);
  post.u.comp.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity);
  post.u.vol.uSun.value.copy(SUN_DIR);
  post.u.dof.uAp.value = 1.0;
  post.u.final.uExp.value = 1.25;
  post.u.vol.uDensity.value = 0.016; post.u.comp.uSunCol.value.multiplyScalar(0.7);
  applyQuality(state.quality, true);

  // ---------- camera ----------
  const cam = { x: 0, y: 0, z: 0, yaw: state.yaw, pitch: state.pitch, vy: 0 };
  const placeCine = (t) => {
    const z = 12 - 52 * (0.5 - 0.5 * Math.cos(t * 2 * Math.PI / 240));
    const x = pathX(z) + 0.5 * Math.sin(t * 0.05);
    cam.x = x; cam.z = z; cam.y = height(x, z) + 1.32 + 0.03 * Math.sin(t * 0.7);
    cam.yaw = -0.2 + 0.09 * Math.sin(t * 0.031); cam.pitch = 0.0 + 0.025 * Math.sin(t * 0.043);
  };
  if (state.mode === 'explore' && state.pos) { cam.x = state.pos[0]; cam.z = state.pos[1]; cam.y = height(cam.x, cam.z) + 1.6; }
  else placeCine(state.t);

  // far shadow (static sun) covering the whole forest
  tick('Casting long-range canopy shadows');
  const FAR = 4096;
  const farRT = new THREE.WebGLRenderTarget(FAR, FAR, { depthTexture: new THREE.DepthTexture(FAR, FAR, THREE.FloatType), type: THREE.UnsignedByteType });
  const farCam = new THREE.OrthographicCamera(-430, 430, 430, -430, 1, 1600);
  const far = { texture: farRT.depthTexture, matrix: new THREE.Matrix4() };
  const white = new THREE.DataTexture(new Float32Array([1, 1, 1, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); white.needsUpdate = true;
  U.tFar.value = white;
  const bakeFar = () => {
    const c = new THREE.Vector3(pathX(-60), 0, -60);
    farCam.position.copy(c).addScaledVector(SUN_DIR, 700); farCam.lookAt(c); farCam.updateMatrixWorld(); farCam.updateProjectionMatrix();
    far.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(farCam.projectionMatrix).multiply(farCam.matrixWorldInverse);
    U.tFar.value = white; water.visible = false; sky.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(farRT); renderer.render(scene, farCam); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    water.visible = true; sky.visible = true;
    U.tFar.value = farRT.depthTexture; U.uFarMat.value.copy(far.matrix);
  };
  world.assignLOD(new THREE.Vector3(cam.x, 0, cam.z));
  // LOD2 everywhere for the far bake gives a consistent, cheap silhouette set
  bakeFar();
  world.scatter(new THREE.Vector3(cam.x, 0, cam.z));
  let lodAt = new THREE.Vector3(cam.x, 0, cam.z), scatAt = lodAt.clone();

  tick('Compiling shaders');
  const snapShadow = new THREE.Vector3();
  const lightF = SUN_DIR.clone().negate(), lightR = new THREE.Vector3().crossVectors(lightF, new THREE.Vector3(0, 1, 0)).normalize(), lightU = new THREE.Vector3().crossVectors(lightR, lightF);
  const updateShadowCam = () => {
    const fwd = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
    const c = new THREE.Vector3(cam.x, cam.y, cam.z).addScaledVector(fwd, 34);
    const texel = (2 * SB) / sun.shadow.mapSize.x;
    const a = Math.round(c.dot(lightR) / texel) * texel, b = Math.round(c.dot(lightU) / texel) * texel, d = c.dot(lightF);
    snapShadow.copy(lightR).multiplyScalar(a).addScaledVector(lightU, b).addScaledVector(lightF, d);
    sun.target.position.copy(snapShadow); sun.position.copy(snapShadow).addScaledVector(SUN_DIR, 260);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  };
  camera.position.set(cam.x, cam.y, cam.z); camera.rotation.set(cam.pitch, cam.yaw, 0);
  updateShadowCam();
  try { await renderer.compileAsync(scene, camera); } catch (e) { /* falls back to lazy compile */ }
  tick('First light');
  post.render(scene, 0, 0.016, far);
  $('loader').classList.add('done');
  setTimeout(() => ($('loader').hidden = true), 1200);
  $('hud').hidden = !state.ui; $('showui').hidden = state.ui;

  // ---------- input ----------
  const keys = new Set();
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    keys.add(e.code);
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && state.mode !== 'explore') setMode('explore');
    if (e.code === 'KeyH') toggleUI();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  let drag = null, looked = 0;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 6) {
      if (state.mode !== 'explore') setMode('explore');
      looked += Math.abs(dx) + Math.abs(dy); cam.yaw -= dx * 0.0035; cam.pitch = Math.max(-1.2, Math.min(1.2, cam.pitch - dy * 0.0035));
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag && drag.moved <= 6) { post.u.focus.uFocusUV.value.set(e.clientX / innerWidth, 1 - e.clientY / innerHeight); toast('Focus set', 1200); }
    drag = null;
  });
  canvas.addEventListener('dblclick', () => { post.u.focus.uFocusUV.value.set(0.5, 0.42); toast('Auto focus', 1200); });
  let walkHeld = false;
  const wb = $('walk');
  wb.addEventListener('pointerdown', (e) => { walkHeld = true; e.stopPropagation(); if (state.mode !== 'explore') setMode('explore'); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) wb.addEventListener(ev, () => (walkHeld = false));

  function setMode(m) {
    state.mode = m;
    $('mode').textContent = m === 'cine' ? 'Explore' : 'Cinematic';
    $('mode').setAttribute('aria-pressed', m === 'explore');
    wb.hidden = !(m === 'explore' && coarse);
    $('hint').textContent = m === 'cine' ? 'Cinematic camera. Drag to look around, double-click for auto focus.' : (coarse ? 'Drag to look. Hold Walk to move. Tap to focus.' : 'Drag to look. WASD to walk, Shift to run. Click to focus, H hides the interface.');
  }
  $('mode').addEventListener('click', () => {
    if (state.mode === 'cine') setMode('explore');
    else { setMode('cine'); cineT = findCineT(); }
  });
  const findCineT = () => state.t;
  let cineT = state.t;
  document.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { applyQuality(b.dataset.q); toast(`Quality: ${b.textContent}`); }));
  function toggleUI() { state.ui = !state.ui; $('hud').hidden = !state.ui; $('showui').hidden = state.ui; }
  $('hideui').addEventListener('click', toggleUI);
  $('showui').addEventListener('click', toggleUI);
  setMode(state.mode);
  function tutorial() {
    if (state.mode !== 'cine') setMode('cine');
    let from = null; $('hint').hidden = true;
    const walked = () => { if (state.mode !== 'explore') return 0; from = from || [cam.x, cam.z]; return Math.hypot(cam.x - from[0], cam.z - from[1]); };
    TK.run([
      { text: coarse ? 'Drag your finger to look around.' : 'Drag with the mouse to look around.', gesture: 'dragx', side: 'top', gap: 76, wait: 30, done: () => looked > 140, at: () => ({ x: innerWidth / 2, y: innerHeight * 0.52, w: 0, h: 0 }) },
      { text: coarse ? 'Hold Walk to go into the forest.' : 'Hold W to walk into the forest. Drag to steer.', gesture: 'hold', side: 'top', gap: 76, done: () => walked() > 2, at: () => (coarse ? wb : null), ready: () => { if (state.mode !== 'explore') setMode('explore'); return true; } },
    ], { onDone: () => { $('hint').hidden = false; } });
  }
  if (tutNew) setTimeout(tutorial, 1300);

  // ---------- ambient audio ----------
  const audio = makeAudio();
  $('sound').addEventListener('click', () => { state.sound = !state.sound; audio.set(state.sound); $('sound').setAttribute('aria-pressed', state.sound); $('sound').textContent = state.sound ? 'Sound on' : 'Sound off'; });

  // ---------- loop ----------
  let last = performance.now(), running = true, raf = 0, fpsAcc = 0, fpsN = 0, fpsT = 0, lowFor = 0, saveT = 0, warm = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; cancelAnimationFrame(raf); audio.pause(); }
    else if (!running) { running = true; last = performance.now(); audio.resume(state.sound); raf = requestAnimationFrame(frame); }
  });
  const fwd = new THREE.Vector3(), right = new THREE.Vector3();
  const start0 = new THREE.Vector3(pathX(-10), 0, -10);
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    U.uTime.value += dt;
    if (state.mode === 'cine') { cineT += dt; state.t = cineT; placeCine(cineT); }
    else {
      fwd.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)); right.set(-fwd.z, 0, fwd.x);
      const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.2 : 1.5) * dt;
      let mx = 0, mz = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp') || walkHeld) mz += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      let nx = cam.x + (fwd.x * mz + right.x * mx) * sp, nz = cam.z + (fwd.z * mz + right.z * mx) * sp;
      const dd = Math.hypot(nx - start0.x, nz - start0.z);
      if (dd > 140) { nx = start0.x + (nx - start0.x) * 140 / dd; nz = start0.z + (nz - start0.z) * 140 / dd; }
      const ri = riverInfo(nx, nz);
      if (ri.d > ri.w - 0.6 || height(nx, nz) > 0) { cam.x = nx; cam.z = nz; }
      const gy = Math.max(height(cam.x, cam.z), 0.0) + 1.6;
      cam.y += (gy - cam.y) * Math.min(1, dt * 6);
      if (mz || mx) cam.y += Math.sin(U.uTime.value * 9) * 0.012;
    }
    camera.position.set(cam.x, cam.y, cam.z); camera.rotation.set(cam.pitch, cam.yaw, 0);
    camera.updateMatrixWorld();
    const cp = new THREE.Vector3(cam.x, 0, cam.z);
    if (cp.distanceTo(lodAt) > 14) { world.assignLOD(cp); lodAt.copy(cp); }
    if (cp.distanceTo(scatAt) > 16) { world.scatter(cp); scatAt.copy(cp); }
    updateShadowCam();
    motesMat.uniforms.uCam.value.copy(camera.position); motesMat.uniforms.uYaw.value = cam.yaw;
    if (sun.shadow.map) { motesMat.uniforms.tShadow.value = sun.shadow.map.texture; motesMat.uniforms.uShadowMat.value.copy(sun.shadow.matrix); }
    // falling leaves
    for (let i = 0; i < FL; i++) {
      const L = fl[i]; L.t += dt;
      const life = 14, k = (L.t % life) / life, s = L.seed;
      const bx = cam.x + Math.sin(s * 3.1) * 9 + Math.sin(cam.yaw) * -12, bz = cam.z + Math.cos(s * 2.3) * 9 + Math.cos(cam.yaw) * -12;
      const y = height(bx, bz) + (1 - k) * 9;
      fv.set(bx + Math.sin(L.t * 1.3 + s) * 0.6 + k * 2.5, y, bz + Math.cos(L.t * 1.1 + s) * 0.6 + k * 0.9);
      fe.set(Math.sin(L.t * 2.1 + s) * 1.2, L.t * 0.8 + s, Math.cos(L.t * 1.7 + s) * 0.9); fq.setFromEuler(fe);
      fs.setScalar(k > 0.97 ? 0 : 0.09);
      falling.setMatrixAt(i, fm.compose(fv, fq, fs));
    }
    falling.instanceMatrix.needsUpdate = true;
    audio.update(cam);
    post.render(scene, U.uTime.value, dt, far);
    // perf watchdog
    fpsAcc += dt; fpsN++; warm += dt;
    if (fpsAcc > 1) {
      const fps = fpsN / fpsAcc; $('fps').textContent = Math.round(fps) + ' fps';
      if (warm > 6 && fps < 24) lowFor++; else lowFor = 0;
      if (lowFor >= 4 && state.quality !== 'balanced') {
        const nq = state.quality === 'ultra' ? 'high' : 'balanced';
        applyQuality(nq); toast(`Switched to ${nq === 'high' ? 'High' : 'Balanced'} quality for smoother motion.`); lowFor = 0;
      }
      fpsAcc = 0; fpsN = 0;
    }
    saveT += dt;
    if (saveT > 2) { saveT = 0; state.pos = [cam.x, cam.z]; state.yaw = cam.yaw; state.pitch = cam.pitch; save(state); }
  }
  raf = requestAnimationFrame(frame);
  window.__forest = { renderer, scene, camera, post, world, cam, state, setMode };
}

function makeAudio() {
  let ctx = null, nodes = null, on = false, birdT = 0;
  const build = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3; } }
    const src = (f) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = f; s.start(); return s; };
    const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const river = ctx.createBiquadFilter(); river.type = 'bandpass'; river.frequency.value = 900; river.Q.value = 0.6;
    const rg = ctx.createGain(); rg.gain.value = 0.25; src(1).connect(river).connect(rg).connect(master);
    const hiss = ctx.createBiquadFilter(); hiss.type = 'highpass'; hiss.frequency.value = 2500;
    const hg = ctx.createGain(); hg.gain.value = 0.04; src(1.3).connect(hiss).connect(hg).connect(master);
    const wind = ctx.createBiquadFilter(); wind.type = 'lowpass'; wind.frequency.value = 380;
    const wg = ctx.createGain(); wg.gain.value = 0.15; src(0.7).connect(wind).connect(wg).connect(master);
    nodes = { master, rg, wg, wind };
  };
  const chirp = () => {
    const t0 = ctx.currentTime, n = 3 + Math.floor(Math.random() * 5), base = 2400 + Math.random() * 1800;
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(nodes.master);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * (0.09 + Math.random() * 0.05);
      o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.4), t + 0.06);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g).connect(pan); o.start(t); o.stop(t + 0.1);
    }
  };
  return {
    set(v) { on = v; try { if (!ctx) build(); ctx.resume(); nodes.master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.4); } catch (e) { toast('Sound is not available here.'); } },
    pause() { ctx?.suspend(); }, resume(v) { if (ctx && v) ctx.resume(); },
    update(cam) {
      if (!ctx || !on) return;
      const ri = riverInfo(cam.x, cam.z), d = Math.max(0, ri.d - ri.w);
      nodes.rg.gain.setTargetAtTime(0.32 / (1 + d * 0.25), ctx.currentTime, 0.3);
      const g = 0.08 + 0.1 * (0.5 + 0.5 * Math.sin(ctx.currentTime * 0.23) * Math.sin(ctx.currentTime * 0.071));
      nodes.wg.gain.setTargetAtTime(g, ctx.currentTime, 0.5);
      if (ctx.currentTime > birdT) { chirp(); birdT = ctx.currentTime + 2 + Math.random() * 6; }
    },
  };
}

start().catch((e) => {
  console.error(e);
  $('status').textContent = e.message?.includes('WebGL2') ? 'This scene needs a browser with WebGL2 enabled.' : 'Could not start: ' + e.message;
  toast('Could not start the scene: ' + e.message, 9000);
});
