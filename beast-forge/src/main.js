import './tutorial-kit.js';
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SUN_DIR, ARENA_R } from './world.js';
import { patchGlobalChunks, U } from './mat.js';
import { makeBaker, SURF_FLOOR, SURF_MOSS, SURF_BARK, SURF_ROCK, SURF_PEBBLE, RAW_MACRO, SURF_WRINKLE, SURF_SCALES, RAW_FUR, SURF_SAND } from './bake.js';
import { leafAtlas, fernTexture, flowerAtlas } from './canvasTex.js';
import { buildArena } from './arena.js';
import { makePost } from './post.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { makeFX } from './fx.js';
import { makeAudio } from './audio.js';
import { Beast, geoBody, geoHead, geoLeg, makeMaterials } from './creature.js';
import { PARTS, SLOTS, part, stats, bars, randomName, randomBuild, opponentBuild } from './parts.js';
import { makeCombat, PERS, HEAVY, SPECIAL, TRAIT_TEXT, pickPers } from './combat.js';
import { rng } from './noise.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (msg, ms = 3000) => { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), ms); };
addEventListener('error', (e) => toast('Something went wrong: ' + (e.message || 'error')));
addEventListener('unhandledrejection', (e) => toast('Something went wrong: ' + (e.reason?.message || e.reason)));

// ---------------- save ----------------
const KEY = 'beastforge.v1';
const FREE = SLOTS.flatMap((s) => PARTS[s].filter((p) => p.price === 0).map((p) => s + ':' + p.id));
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
const played = !!S && !S.fresh; // fresh: this beast has not been back from its first fight yet
if (!S) {
  const r = rng((Math.random() * 1e9) | 0);
  S = { gems: 100, owned: FREE.slice(), build: randomBuild(r, FREE), name: randomName(r), wins: 0, losses: 0, quality: null, lastLoss: false, sound: true, fresh: true };
}
S = window.claude?.hot?.data?.S || S;
window.claude?.hot?.snapshot?.(() => ({ S }));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const params = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
if (S.qv !== 3) { S.quality = null; S.qv = 3; }
if (params.get('q')) S.quality = params.get('q');
if (!S.quality) { S.quality = coarse ? 'balanced' : 'high'; S.autoQ = true; }
const DENSITY = +(params.get('density') || ({ ultra: 1, high: 0.8, balanced: 0.5 })[S.quality || (coarse ? 'balanced' : 'high')] || 0.8);
const TEX = +(params.get('tex') || (coarse ? 1024 : 2048));
// pixel budget (render pixels), not device pixel ratio, so a Retina laptop doesn't render 4.5M pixels
const QUALITY = {
  ultra: { px: 2.6e6, msaa: 4, shadow: 2048, vol: 24, shells: 12, ao: true, dof: true },
  high: { px: 1.6e6, msaa: 0, shadow: 2048, vol: 16, shells: 8, ao: true, dof: true },
  balanced: { px: 1.1e6, msaa: 0, shadow: 1024, vol: 10, shells: 4, ao: false, dof: false },
};
const prFor = (q, k = 1) => Math.max(0.5, Math.min(devicePixelRatio, Math.sqrt((q.px * k) / (innerWidth * innerHeight))));
const RANKS = [[0, 'Rookie'], [3, 'Brawler'], [8, 'Champion'], [15, 'Legend'], [25, 'Mythic']];
const rankOf = (w) => RANKS.filter((r) => w >= r[0]).at(-1)[1];

async function start() {
  const canvas = $('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  if (!renderer.capabilities.isWebGL2) throw new Error('This game needs WebGL2.');
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(prFor(QUALITY[S.quality])); renderer.setSize(innerWidth, innerHeight, false);
  patchGlobalChunks();
  let step = 0; const steps = 14;
  const tick = (s) => { $('status').textContent = s; $('bar').style.width = Math.round((++step / steps) * 100) + '%'; console.log('[progress]', s); };

  // ---------- textures ----------
  const baker = makeBaker(renderer), half = TEX / 2;
  tick('Baking sand, soil and stone');
  const T = {};
  T.sand = await baker.bake({ size: TEX, surf: SURF_SAND, nstr: 0.02 });
  T.floor = await baker.bake({ size: half, surf: SURF_FLOOR, nstr: 0.012 });
  T.rock = await baker.bake({ size: TEX, surf: SURF_ROCK, nstr: 0.03 });
  tick('Baking bark and moss');
  T.bark = await baker.bake({ size: half, surf: SURF_BARK, nstr: 0.05 });
  T.moss = await baker.bake({ size: half, surf: SURF_MOSS, nstr: 0.03 });
  T.peb = await baker.bake({ size: 256, surf: SURF_PEBBLE, nstr: 0.04 });
  T.macro = await baker.bakeRaw({ size: 512, glsl: RAW_MACRO });
  tick('Baking skin, scales and fur');
  const skinTex = {
    wrinkle: (await baker.bake({ size: 1024, surf: SURF_WRINKLE, nstr: 0.02 })).ormMap,
    scales: (await baker.bake({ size: 1024, surf: SURF_SCALES, nstr: 0.02 })).ormMap,
    fur: await baker.bakeRaw({ size: 1024, glsl: RAW_FUR }),
  };
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const atlases = { leaf: leafAtlas(aniso), fern: fernTexture(aniso), flower: flowerAtlas(aniso) };

  // ---------- scene ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.08, 1400);
  camera.layers.enable(1);
  const sky = new Sky(); sky.scale.setScalar(1300);
  const su = sky.material.uniforms; su.turbidity.value = 7; su.rayleigh.value = 1.8; su.mieCoefficient.value = 0.007; su.mieDirectionalG.value = 0.88; su.sunPosition.value.copy(SUN_DIR);
  scene.add(sky);
  const env = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(900); Object.assign(sky2.material.uniforms, THREE.UniformsUtils.clone(su)); sky2.material.uniforms.sunPosition.value.copy(SUN_DIR); env.add(sky2);
  env.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16, 0, Math.PI * 2, Math.PI / 2 - 0.05, Math.PI / 2 + 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.07, 0.07, 0.04), side: THREE.BackSide })));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(env, 0, 0.1, 2000).texture; // used only by the beasts (glossy eyes, horns, gold, obsidian)
  scene.fog = new THREE.FogExp2(new THREE.Color(0.2, 0.17, 0.15), 0.0075);
  const sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.78, 0.52), 5.4);
  sun.castShadow = true; const q0 = QUALITY[S.quality];
  sun.shadow.mapSize.setScalar(q0.shadow);
  const SB = 8; Object.assign(sun.shadow.camera, { left: -SB, right: SB, top: SB, bottom: -SB, near: 1, far: 80 });
  sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.06;
  sun.position.copy(SUN_DIR).multiplyScalar(150); sun.target.position.set(0, 0, 0);
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(new THREE.Color(0.62, 0.66, 0.74), new THREE.Color(0.3, 0.22, 0.13), 0.85));

  const arena = await buildArena({ scene, T, atlases, density: DENSITY, progress: tick });
  const fx = makeFX(scene, arena.fires);
  const audio = makeAudio(); audio.set(S.sound);

  // far canopy shadow (static)
  tick('Casting long shadows');
  const FAR = +(params.get('shadow') || 4096), farRT = new THREE.WebGLRenderTarget(FAR, FAR, { depthTexture: new THREE.DepthTexture(FAR, FAR, THREE.FloatType) });
  const farCam = new THREE.OrthographicCamera(-260, 260, 260, -260, 1, 1200);
  farCam.position.copy(SUN_DIR).multiplyScalar(600); farCam.lookAt(0, 0, 0); farCam.updateMatrixWorld(); farCam.updateProjectionMatrix();
  const far = { texture: farRT.depthTexture, matrix: new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(farCam.projectionMatrix).multiply(farCam.matrixWorldInverse) };
  const white = new THREE.DataTexture(new Float32Array([1, 1, 1, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); white.needsUpdate = true;
  U.tFar.value = white; sky.visible = false;
  renderer.setRenderTarget(farRT); renderer.render(scene, farCam); renderer.setRenderTarget(null);
  // high-res static shadow for the arena and nearby forest (baked once: no per-frame tree shadow cost)
  const MID = FAR, midRT = new THREE.WebGLRenderTarget(MID, MID, { depthTexture: new THREE.DepthTexture(MID, MID, THREE.FloatType) });
  const midCam = new THREE.OrthographicCamera(-48, 48, 48, -48, 150, 450);
  midCam.position.copy(SUN_DIR).multiplyScalar(300); midCam.lookAt(0, 0, 0); midCam.updateMatrixWorld(); midCam.updateProjectionMatrix();
  far.mid = { texture: midRT.depthTexture, matrix: new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(midCam.projectionMatrix).multiply(midCam.matrixWorldInverse) };
  U.tMid.value = white;
  renderer.setRenderTarget(midRT); renderer.render(scene, midCam); renderer.setRenderTarget(null);
  U.tFar.value = farRT.depthTexture; U.uFarMat.value.copy(far.matrix);
  { // bake the sky once into a cube map: the per-pixel sky shader is costly on laptop GPUs
    const cubeRT = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType });
    const cs = new THREE.Scene(); const sky3 = new Sky(); sky3.scale.setScalar(500); Object.assign(sky3.material.uniforms, THREE.UniformsUtils.clone(su)); sky3.material.uniforms.sunPosition.value.copy(SUN_DIR); cs.add(sky3);
    new THREE.CubeCamera(1, 1000, cubeRT).update(renderer, cs);
    scene.remove(sky); scene.background = cubeRT.texture;
  }
  U.tMid.value = midRT.depthTexture; U.uMidMat.value.copy(far.mid.matrix);
  scene.traverse((o) => { if (!o.isLight) o.castShadow = false; });

  // ---------- post ----------
  const post = makePost(renderer, camera, sun);
  post.u.comp.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * 0.65);
  post.u.vol.uSun.value.copy(SUN_DIR); post.u.vol.uDensity.value = 0.014; post.u.vol.uMaxDist.value = 90;
  post.u.final.uExp.value = 1.2; post.u.final.uCA.value = 0.003;
  let dyn = 1; // dynamic resolution factor
  let offMode = 'garage';
  function setOffset() {
    const W = innerWidth, H = innerHeight;
    if (offMode === 'garage') {
      if (W > 760) camera.setViewOffset(W, H, Math.min(400, W) / 2, 0, W, H);
      else camera.setViewOffset(W, H, 0, H * 0.27, W, H);
    } else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function resize() {
    const pr = prFor(QUALITY[S.quality], dyn);
    renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; setOffset();
    post.setSize(Math.round(innerWidth * pr), Math.round(innerHeight * pr));
    fx.setPR(pr * innerHeight / 1080);
    $('res').textContent = Math.round(innerWidth * pr) + 'x' + Math.round(innerHeight * pr);
    post.u.final.uSharp.value = 0.25 + Math.max(0, Math.min(0.5, (devicePixelRatio / pr - 1) * 0.35));
  }
  let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(resize, 120); });
  function applyQuality(name) {
    S.quality = name; const q = QUALITY[name];
    if (sun.shadow.mapSize.x !== q.shadow) { sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.mapSize.setScalar(q.shadow); }
    post.u.vol.uSteps.value = q.vol; post.cfg.ao = q.ao; post.cfg.dof = q.dof; post.cfg.msaa = q.msaa; dyn = 1; resize();
    document.querySelectorAll('[data-q]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === name));
  }
  applyQuality(S.quality);

  // ---------- beasts ----------
  let player = null, enemy = null;
  const makeBeast = (b) => { const x = new Beast(b, skinTex, { shells: QUALITY[S.quality].shells, env: envTex }); scene.add(x.root); return x; };
  const setPlayerBeast = () => { if (player) { scene.remove(player.root); player.dispose(); } player = makeBeast(S.build); player.root.position.set(0, 0, 0); };
  tick('Bringing your beast to life');
  setPlayerBeast();
  tick('Compiling shaders');
  camera.position.set(4, 2, 5); camera.lookAt(0, 1, 0);
  // precompile every skin (and fur) so swapping parts or starting a fight never hitches
  const pre = new THREE.Group();
  { const g = new THREE.SphereGeometry(0.2, 8, 6); g.setAttribute('aRest', g.attributes.position.clone()); g.setAttribute('aBend', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    for (const sk of PARTS.skin) { const m = makeMaterials(sk.id, skinTex, envTex); const a = new THREE.Mesh(g, m.skin); a.castShadow = true; pre.add(a); if (m.furMat) pre.add(new THREE.InstancedMesh(g, m.furMat, 2)); pre.add(new THREE.Mesh(g, m.ivory), new THREE.Mesh(g, m.eye)); } }
  pre.position.set(0, 0.5, 0); scene.add(pre);
  try { await renderer.compileAsync(scene, camera); } catch {}
  post.render(scene, 0, 0.016, far);
  scene.remove(pre);
  // warm every part's geometry in the background so swaps are instant
  const warm = [...PARTS.body.map((p) => () => geoBody(p.id)), ...PARTS.head.map((p) => () => geoHead(p.id)), ...PARTS.legs.map((p) => () => geoLeg(p.id))];
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 800 }) : setTimeout(fn, 60));
  const warmNext = () => { const f = warm.shift(); if (f) { f(); idle(warmNext); } };
  idle(warmNext);
  tick('Ready');

  // ---------- UI: garage ----------
  let tab = 'body', mode = 'garage', confirmBuy = null;
  const gemSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="#4fd6c6"/><path d="M2 9h20M8.5 3 6 9l6 12 6-12-2.5-6" stroke="#0e5d55" stroke-width="1.2" fill="none"/></svg>';
  const owned = (slot, id) => S.owned.includes(slot + ':' + id);
  function renderTop() {
    $('gems').innerHTML = gemSvg + `<b>${S.gems.toLocaleString()}</b>`;
    $('rank').textContent = `${rankOf(S.wins)} · ${S.wins} wins · ${S.losses} losses`;
    if (document.activeElement !== $('bname')) $('bname').value = S.name;
  }
  function partLine(slot, p) {
    if (slot === 'body') return `Health ${p.hp} · Weight ${p.w} · Power ${p.pow}${p.armor ? ` · Armor ${Math.round(p.armor * 100)}%` : ''} · ${TRAIT_TEXT[p.id]}`;
    if (slot === 'legs') return `Top speed ${p.speed} · Weight +${p.w} · ${TRAIT_TEXT[p.id]}`;
    if (slot === 'head') return `Heavy: ${HEAVY[p.id].name} · Bite ${p.pow} · Knockback x${p.kb}`;
    if (slot === 'tail') return `Special: ${SPECIAL[p.id].name}${p.dmg ? ` · Damage ${p.dmg}` : ''}`;
    return 'Skin';
  }
  function renderParts() {
    document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    $('cards').innerHTML = PARTS[tab].map((p) => {
      const own = owned(tab, p.id), eq = S.build[tab] === p.id;
      const badge = eq ? '<span class="eq">Equipped</span>' : own ? '<span class="own">Owned</span>' : `<span class="price">${gemSvg}${p.price}</span>`;
      const conf = confirmBuy === tab + ':' + p.id;
      return `<button class="card${eq ? ' on' : ''}${own ? '' : ' locked'}${conf ? ' confirm' : ''}" data-part="${esc(p.id)}" type="button">
        <span class="cn">${esc(p.name)}</span>${badge}
        <span class="cd">${conf ? `Tap again to buy for ${p.price} gems` : esc(p.desc || partLine(tab, p))}</span>
        <span class="cs">${esc(tab === 'skin' ? (own ? 'Looks only' : 'Unlock with gems') : partLine(tab, p))}</span></button>`;
    }).join('');
    renderStats();
  }
  function renderStats() {
    const st = stats(S.build), b = bars(st);
    $('stats').innerHTML = Object.entries(b).map(([k, v]) => `<div class="st"><span>${k}</span><i><em style="width:${v.toFixed(0)}%"></em></i><b>${k === 'Speed' ? st.speed.toFixed(1) : k === 'Strength' ? Math.round(st.power) : k === 'Weight' ? Math.round(st.weight) + ' kg' : st.health}</b></div>`).join('');
  }
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; confirmBuy = null; audio.click(); renderParts(); });
  $('cards').addEventListener('click', (e) => {
    const c = e.target.closest('[data-part]'); if (!c) return;
    audio.unlock();
    const id = c.dataset.part, p = part(tab, id);
    if (!owned(tab, id)) {
      if (S.gems < p.price) { toast(`You need ${p.price - S.gems} more gems. Win fights to earn 100 each!`); c.classList.add('shake'); setTimeout(() => c.classList.remove('shake'), 400); return; }
      if (confirmBuy !== tab + ':' + id) { confirmBuy = tab + ':' + id; renderParts(); return; }
      S.gems -= p.price; S.owned.push(tab + ':' + id); confirmBuy = null; audio.coin(); toast(`Unlocked ${p.name}!`);
    }
    if (S.build[tab] !== id) { S.build[tab] = id; setPlayerBeast(); player.bite(); audio.roar(1.4 - Math.min(0.6, stats(S.build).weight / 1200)); }
    save(); renderTop(); renderParts();
  });
  $('random').addEventListener('click', () => { audio.unlock(); S.build = randomBuild(Math.random, S.owned); setPlayerBeast(); player.bite(); save(); renderParts(); });
  $('bname').addEventListener('input', (e) => { S.name = e.target.value.slice(0, 18) || 'Beast'; save(); });
  document.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { applyQuality(b.dataset.q); setPlayerBeast(); save(); toast('Quality: ' + b.textContent); }));
  $('snd').addEventListener('click', () => { S.sound = !S.sound; audio.unlock(); audio.set(S.sound); $('snd').textContent = S.sound ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', S.sound); save(); });
  $('snd').textContent = S.sound ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', S.sound);
  renderTop(); renderParts();
  if (S.fresh) save(); // keep the same first beast after a reload

  // ---------- fight ----------
  const F = { on: false, slowT: 0, hitstop: 0, shake: 0, slow: 1 };
  const R = rng(Date.now() % 1e9);
  const pops = [];
  const popAt = (f, text, cls, dy) => {
    const el = document.createElement('div'); el.className = 'pop ' + cls; el.textContent = text;
    $('pops').appendChild(el); el._p = new THREE.Vector3(f.x + (Math.random() - 0.5) * 0.4, f.y + f.beast.ride + f.beast.size * dy, f.z); el._t = 0; el._life = cls.startsWith('tag') ? 1.5 : 1.1; pops.push(el);
    while (pops.length > 16) pops.shift().remove();
    return el;
  };
  const CB = makeCombat({
    R, F, fx, audio,
    num: (f, v, big, quiet) => { if (v >= 0.5) popAt(f, Math.round(v), (big ? 'big' : '') + (quiet ? ' q' : ''), 0.8); },
    tag: (f, text, kind) => { if (f._tag && f._tag._t < 0.7 && f._tag.isConnected) { f._tag.remove(); pops.splice(pops.indexOf(f._tag), 1); } f._tag = popAt(f, text, 'tag ' + kind, 1.3); },
    onKO: (f) => { F.state = 'ko'; F.t = 0; F.slow = 0.25; F.koF = f; F.koA = Math.atan2(camPos.x - f.x, camPos.z - f.z); audio.roar(f === F.p ? 0.7 : 1.3); },
  });
  function startFight() {
    if (F.on) return;
    audio.unlock();
    setPlayerBeast();
    const budget = 120 + S.wins * 160 - (S.lastLoss ? 200 : 0);
    const ob = opponentBuild(R, Math.max(0, budget));
    const oname = randomName(R);
    if (enemy) { scene.remove(enemy.root); enemy.dispose(); }
    enemy = makeBeast(ob);
    F.p = CB.mkFighter(player, S.build, S.name, false, 0, -6, 0, stats(S.build));
    F.e = CB.mkFighter(enemy, ob, oname, true, 0, 6, Math.PI, stats(ob));
    F.e.pers = PERS[pickPers(ob, R)];
    F.diff = Math.min(1, 0.25 + S.wins * 0.06 - (S.lastLoss ? 0.12 : 0));
    F.time = 90; F.state = 'vs'; F.t = 0; F.slow = 1; F.slowT = 0; F.hitstop = 0; F.shake = 0; F.on = true; F.koF = null;
    mode = 'fight'; offMode = 'fight'; setOffset();
    $('garage').hidden = true; $('hud').hidden = false; $('result').hidden = true;
    const sp = (f) => { const b = bars(f.st); return Object.entries(b).map(([k, v]) => `<div class="st"><span>${k}</span><i><em style="width:${v.toFixed(0)}%"></em></i></div>`).join(''); };
    const mv = (f) => `<p class="mv">Heavy: <b>${esc(HEAVY[f.build.head].name)}</b> · Special: <b>${esc(SPECIAL[f.build.tail].name)}</b></p>`;
    $('vs').innerHTML = `<div class="vsl"><h2>${esc(F.p.name)}</h2>${mv(F.p)}${sp(F.p)}</div><div class="vsx">VS</div><div class="vsr"><h2>${esc(F.e.name)}</h2><p>${rankOf(Math.max(0, S.wins + Math.round(R() * 4 - 2)))} · ${F.e.pers.name} fighter</p>${mv(F.e)}${sp(F.e)}</div>`;
    $('vs').hidden = false;
    $('pn').textContent = F.p.name; $('en').textContent = F.e.name; $('epers').textContent = F.e.pers.name;
    $('b2').textContent = HEAVY[F.p.build.head].name; $('b6').textContent = SPECIAL[F.p.build.tail].name;
    syncFighters(0); audio.roar(0.9);
    setTimeout(() => audio.roar(1.15), 900);
  }
  $('fight').addEventListener('click', startFight);
  function toGarage() {
    F.on = false; mode = 'garage'; offMode = 'garage'; setOffset();
    if (enemy) { scene.remove(enemy.root); enemy.dispose(); enemy = null; }
    player.root.position.set(0, 0, 0); player.root.rotation.y = 0; player.reset();
    setPlayerBeast();
    $('hud').hidden = true; $('result').hidden = true; $('vs').hidden = true; $('garage').hidden = false; renderTop(); renderParts();
    if (S.fresh) { S.fresh = false; save(); toast('Spend gems on new parts for your beast.', 5000); }
  }
  const lookP = new THREE.Vector3(), lookE = new THREE.Vector3();
  const syncFighters = (dt) => {
    for (const [f, o, lv] of [[F.p, F.e, lookP], [F.e, F.p, lookE]]) {
      const b = f.beast;
      b.root.position.set(f.x, f.y, f.z); b.root.rotation.y = f.yaw;
      lv.set(o.x, o.y + o.beast.ride * 1.05, o.z);
      b.update(dt, { vx: f.vx + f.kx * 0.4, vz: f.vz + f.kz * 0.4, yawRate: f.yawRate, y: f.y, pose: CB.poseOf(f), look: lv, tired: f.sta < 30 ? 1 - f.sta / 30 : 0, hurt: 1 - f.hp / f.st.health, land: f.land });
      if (b.foot !== f.lastFoot) {
        const n = b.foot - f.lastFoot; f.lastFoot = b.foot;
        if (n > 0 && b.foot % 2 === 0 && b.speed > 0.8) { audio.step(f.st.weight); if (f.st.weight > 350) F.shake += 0.05; if (b.speed > 3) fx.puff(f.x, f.z, f.st.weight > 300 ? 2 : 1, 1, 0.3); }
      }
    }
  };
  function endFight(win) {
    F.on = false; mode = 'result';
    if (win) { S.wins++; S.gems += 100; S.lastLoss = false; audio.coin(); } else { S.losses++; S.lastLoss = true; }
    save();
    $('hud').hidden = true;
    $('result').innerHTML = `<h2>${win ? 'Victory!' : 'Defeated'}</h2>
      <p class="rg">${win ? `${gemSvg}<b>+100 gems</b>` : 'No gems this time'}</p>
      <p>${win ? `${esc(F.p.name)} beat ${esc(F.e.name)}.` : `${esc(F.e.name)} won this one. Try blocking their heavy attacks, or dodge at the last moment.`} You have ${S.gems.toLocaleString()} gems. Rank: ${rankOf(S.wins)}.</p>
      <div class="rb"><button id="again2" class="big" type="button">Fight again</button><button id="back2" type="button">Garage</button></div>`;
    $('result').hidden = false;
    $('again2').onclick = startFight; $('back2').onclick = toGarage;
  }

  // ---------- first-play tutorial: fight, walk up, bite ----------
  // The rival stands still and the clock waits until it is over, so nobody loses while learning.
  const Kit = window.TutorialKit, learning = () => Kit.active();
  Kit.init({ key: 'beastforge.tutorial', lang: 'en', sfx: (k) => (k === 'done' ? audio.coin() : audio.click()),
    theme: { font: '"Avenir Next","Segoe UI",system-ui,-apple-system,sans-serif', bg: 'rgba(16,24,19,.95)', ink: '#f1e8d6', accent: '#d6582f', on: '#fff', line: '1px solid rgba(241,232,214,.28)', radius: '14px' } });
  function tutorial(replay) {
    const inFight = () => mode === 'fight' && F.state === 'fight', stick = coarse, low = () => ({ side: 'top', gap: 96 });
    Kit.run([
      { text: 'This is your beast. Press Fight to meet a rival!', at: '#fight', wait: 30, ready: () => mode === 'garage', done: () => mode === 'fight' },
      { text: stick ? 'Drag the stick to walk up to your rival.' : 'Press W A S D to walk up to your rival.', at: stick ? '#stick' : null, gesture: 'dragy', ...low(), ready: inFight, wait: 20,
        done: () => inFight() && Math.hypot(F.e.x - F.p.x, F.e.z - F.p.z) < CB.reachOf(F.p, F.e, -0.1) },
      { text: stick ? 'Now tap Light to bite!' : 'Now click or press J to bite!', at: '#b1', ...low(), ready: inFight, done: () => F.on && F.e.hp < F.e.st.health },
    ], { replay });
  }
  $('help').addEventListener('click', () => { audio.unlock(); tutorial(true); });

  // ---------- input: keyboard, mouse, touch, controller ----------
  const keys = new Set();
  const joy = { x: 0, y: 0, id: null };
  const gp = { x: 0, y: 0, block: false, prev: [], seen: false };
  let touchBlock = false, mouseBlock = false;
  function moveVec() {
    let ix = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + joy.x + gp.x;
    let iy = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - joy.y - gp.y;
    const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    const cx = camLook.x - camPos.x, cz = camLook.z - camPos.z, cl = Math.hypot(cx, cz) || 1, fx_ = cx / cl, fz = cz / cl;
    return { mx: fx_ * iy - fz * ix, mz: fz * iy + fx_ * ix, go: Math.min(1, l) };
  }
  const dirOf = () => { const v = moveVec(), f = F.p, s = Math.sin(f.yaw), c = Math.cos(f.yaw); return { fwd: s * v.mx + c * v.mz, side: c * v.mx - s * v.mz, wx: v.mx, wz: v.mz }; };
  const pressP = (k) => { if (mode === 'fight' && F.on && F.state === 'fight') CB.press(F.p, F.e, k, dirOf()); };
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return; keys.add(e.code);
    if (mode === 'fight' && !e.repeat) {
      const k = ({ KeyJ: 'light', KeyK: 'heavy', Space: 'dodge', ShiftLeft: 'charge', ShiftRight: 'charge', KeyE: 'special' })[e.code];
      if (k) { pressP(k); e.preventDefault(); }
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); touchBlock = mouseBlock = false; });
  // perf debug toggles (digits in garage): 1 leaves 2 bark 3 ground cover 4 post 5 volumetric 6 bloom 7 terrain 8 AO
  const dbg = { leaf: true, bark: true, cover: true, post: true, vol: true, bloom: true, terrain: true };
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || mode !== 'garage') return;
    const k = ({ Backslash: 'tex', Minus: 'midsh', Equal: 'dynsh', BracketLeft: 'floor', BracketRight: 'fmaps', Digit1: 'leaf', Digit2: 'bark', Digit3: 'cover', Digit4: 'post', Digit5: 'vol', Digit6: 'bloom', Digit7: 'terrain', Digit8: 'ao', Digit9: 'msaa', Digit0: 'dof' })[e.code];
    if (!k) return;
    dbg.on = true;
    if (k === 'ao') { post.cfg.ao = !post.cfg.ao; }
    else if (k === 'dynsh') { dbg.dynsh = !dbg.dynsh; sun.shadow.camera.far = dbg.dynsh ? 1.01 : 80; sun.shadow.camera.updateProjectionMatrix(); }
    else if (k === 'floor') { arena.floor.visible = !arena.floor.visible; }
    else if (k === 'fmaps') { dbg.fr = !dbg.fr; for (const t of [T.sand.map, T.sand.ormMap]) t.repeat.setScalar(dbg.fr ? 1 : 9); $('dbg').textContent = 'floor repeat ' + (dbg.fr ? 1 : 9); }
    else if (k === 'tex') { dbg.tex = ((dbg.tex || 0) + 1) % 4; }
    else if (k === 'midsh') { dbg.midsh = !dbg.midsh; U.tMid.value = dbg.midsh ? white : far.mid.texture; }
    else if (k === 'msaa') { post.cfg.msaa = post.cfg.msaa ? 0 : 4; resize(); }
    else if (k === 'dof') { dbg.nodof = !dbg.nodof; }
    else dbg[k] = !dbg[k];
    scene.traverse((o) => { if (o.userData.cat && dbg[o.userData.cat] !== undefined) o.visible = dbg[o.userData.cat]; });
    post.cfg.vol = dbg.vol; post.cfg.bloom = dbg.bloom;
    $('dbg').textContent = Object.entries(dbg).filter(([a, v]) => v === false).map(([a]) => 'no ' + a).join(', ') + (post.cfg.ao ? '' : ' no ao') + ' msaa' + post.cfg.msaa + (post.cfg.dof ? ' dof' : '');
  });
  const stick = $('stick'), knob = $('knob');
  stick.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; stick.setPointerCapture(e.pointerId); moveJoy(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) moveJoy(e); });
  const endJoy = () => { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  stick.addEventListener('pointerup', endJoy); stick.addEventListener('pointercancel', endJoy);
  function moveJoy(e) {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    joy.x = x; joy.y = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`;
  }
  for (const [id, k] of [['b1', 'light'], ['b2', 'heavy'], ['b4', 'dodge'], ['b5', 'charge'], ['b6', 'special']]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); audio.unlock(); pressP(k); });
  { const b3 = $('b3'), on = (e) => { e.preventDefault(); touchBlock = true; try { b3.setPointerCapture(e.pointerId); } catch {} }, off = () => { touchBlock = false; };
    b3.addEventListener('pointerdown', on); b3.addEventListener('pointerup', off); b3.addEventListener('pointercancel', off); b3.addEventListener('lostpointercapture', off); }
  $('acts').addEventListener('contextmenu', (e) => e.preventDefault());
  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null; for (const q of pads) if (q && q.connected) { p = q; break; }
    if (!p) { gp.x = gp.y = 0; gp.block = false; return; }
    if (!gp.seen) { gp.seen = true; toast('Controller connected. X light, Y heavy, A dodge, B charge, RT special, LB or RB block.', 5000); }
    const b = (i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5), down = (i) => b(i) && !gp.prev[i];
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
    gp.x = dz(p.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); gp.y = dz(p.axes[1] || 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
    gp.block = b(4) || b(5) || b(6);
    if (mode === 'fight') { if (down(2)) pressP('light'); if (down(3)) pressP('heavy'); if (down(0)) pressP('dodge'); if (down(1)) pressP('charge'); if (down(7)) pressP('special'); }
    else if (mode === 'garage') { if (down(9)) startFight(); }
    else if (mode === 'result') { if (down(0) || down(9)) startFight(); else if (down(1)) toGarage(); }
    gp.prev = p.buttons.map((_, i) => b(i));
  }
  // garage orbit drag
  let orbit = { yaw: 0.6, pitch: 0.18, drag: null, auto: true };
  canvas.addEventListener('pointerdown', (e) => { if (mode === 'garage') { orbit.drag = { x: e.clientX, y: e.clientY }; orbit.auto = false; canvas.setPointerCapture(e.pointerId); } else if (mode === 'fight' && e.pointerType === 'mouse') { if (e.button === 0) pressP('light'); else if (e.button === 2) pressP('heavy'); } });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointermove', (e) => { if (orbit.drag) { orbit.yaw -= (e.clientX - orbit.drag.x) * 0.006; orbit.pitch = Math.max(-0.05, Math.min(0.9, orbit.pitch + (e.clientY - orbit.drag.y) * 0.004)); orbit.drag = { x: e.clientX, y: e.clientY }; } });
  canvas.addEventListener('pointerup', () => { orbit.drag = null; setTimeout(() => (orbit.auto = true), 4000); });
  $('stick').hidden = !coarse;

  // ---------- loop ----------
  const hud = {};
  const hudSet = (id, prop, v) => { const k = id + prop; if (hud[k] !== v) { hud[k] = v; $(id).style[prop] = v; } };
  const hudVar = (id, v) => { const k = id + 'cd'; if (hud[k] !== v) { hud[k] = v; $(id).style.setProperty('--cd', v); } };
  const hudCls = (id, c, on) => { const k = id + c; if (hud[k] !== on) { hud[k] = on; $(id).classList.toggle(c, on); } };
  const hudText = (id, v) => { if (hud[id] !== v) { hud[id] = v; $(id).textContent = v; } };
  const camPos = new THREE.Vector3(5, 2.5, 6), camLook = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  let last = performance.now(), running = true, raf = 0, ftAcc = 0, ftN = 0, idleT = 0, perfT = 0; const fpsHist = [];
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; cancelAnimationFrame(raf); audio.pause(); }
    else if (!running) { running = true; last = performance.now(); audio.resume(); raf = requestAnimationFrame(frame); }
  });
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const rawDt = Math.min(0.05, (now - last) / 1000); last = now;
    stepGame(rawDt, now, true);
  }
  function stepGame(rawDt, now, draw) {
    let dt = rawDt;
    if (F.on) { if (F.hitstop > 0) { F.hitstop -= rawDt; dt *= 0.05; } dt *= F.slow; if (F.slowT > 0) { F.slowT -= rawDt; dt *= 0.35; } }
    U.uTime.value += rawDt;
    pollPad();
    if (mode === 'result') {
      player.update(rawDt, { look: camera.position }); if (enemy) enemy.update(rawDt, { look: camera.position });
    } else if (mode === 'garage') {
      idleT += rawDt;
      player.update(rawDt, { look: orbit.auto ? null : camera.position }); if (idleT > 6 + Math.random() * 4) { idleT = 0; player.bite(); }
      if (orbit.auto) orbit.yaw += rawDt * 0.12;
      const sz = player.size, dist = (3.0 + sz * 2.2) * (innerWidth < innerHeight ? 1.75 : 1);
      tmp.set(Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * dist, player.ride * 0.9 + Math.sin(orbit.pitch) * dist + 0.4, Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * dist);
      camPos.lerp(tmp, Math.min(1, rawDt * 3)); camLook.lerp(tmp2.set(0, player.ride * 0.85, 0.2), Math.min(1, rawDt * 3));
      post.u.dof.uAp.value = 1.1; post.cfg.dof = QUALITY[S.quality].dof && !dbg.nodof;
      tmp.copy(camLook).project(camera); post.u.focus.uFocusUV.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
    } else if (F.on) {
      F.t += dt;
      const p = F.p, e = F.e;
      if (F.state === 'vs' && F.t > 2.4) { $('vs').hidden = true; F.state = 'count'; F.t = 0; }
      if (F.state === 'count') { const n = 3 - Math.floor(F.t); $('count').textContent = n > 0 ? n : 'FIGHT!'; $('count').hidden = false; if (F.t > 3.6) { F.state = 'fight'; $('count').hidden = true; } }
      if (F.state === 'fight') {
        if (!learning()) F.time -= dt;
        if (!p.ai) { const mv = moveVec(); p.intent.mx = mv.mx; p.intent.mz = mv.mz; p.intent.go = mv.go; p.wantBlock = keys.has('KeyL') || touchBlock || mouseBlock || gp.block; }
        if (F.time <= 0) { const L = p.hp / p.st.health >= e.hp / e.st.health ? e : p; L.dead = true; L.act = null; L.beast.ko = 0.01; F.state = 'ko'; F.t = 0; F.koF = L; F.koA = Math.atan2(camPos.x - L.x, camPos.z - L.z); }
      } else if (!p.ai) { p.intent.go = 0; p.wantBlock = false; }
      e.ai = !learning(); if (!e.ai) { e.intent.go = 0; e.wantBlock = false; }
      CB.step(p, e, dt); CB.step(e, p, dt); CB.separate(p, e);
      syncFighters(dt);
      if (F.state === 'ko') { F.slow = Math.min(1, F.slow + rawDt * 0.4); if (F.t > 3.2) endFight(!p.dead); }
      // camera: behind player, locked on opponent; slow orbit around the loser after a KO
      const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1;
      const sz = p.beast.size, pf = innerWidth < innerHeight ? 1.55 : 1, back = (3.4 + sz * 1.9 + d * 0.22) * pf, up = (1.8 + sz * 1.3 + d * 0.1) * pf, side = (1.2 + sz * 0.9) / pf;
      let lerpK = 4;
      tmp.set(p.x - (dx / d) * back + (-dz / d) * side, up, p.z - (dz / d) * back + (dx / d) * side);
      if (F.state === 'vs') { tmp.set(e.x + 2.2 + e.beast.size, 1.3 + e.beast.size * 0.7, e.z - 3.2 - e.beast.size * 1.6); lerpK = 2; }
      if (F.state === 'ko' && F.koF) { const L = F.koF, a = F.koA + F.t * 0.35, r = 3.2 + L.beast.size * 2.2; tmp.set(L.x + Math.sin(a) * r, 1.1 + L.beast.size * 0.9, L.z + Math.cos(a) * r); lerpK = 1.6; }
      if (F.slowT > 0) lerpK *= 0.5;
      const rr = Math.hypot(tmp.x, tmp.z); if (rr > ARENA_R - 0.8) { const k = (ARENA_R - 0.8) / rr; tmp.x *= k; tmp.z *= k; tmp.y += (rr - ARENA_R + 0.8) * 0.5; }
      camPos.lerp(tmp, Math.min(1, rawDt * lerpK));
      if (F.state === 'vs') camLook.lerp(tmp2.set(e.x, e.beast.ride, e.z), Math.min(1, rawDt * 3));
      else if (F.state === 'ko' && F.koF) camLook.lerp(tmp2.set(F.koF.x, F.koF.beast.ride * 0.6, F.koF.z), Math.min(1, rawDt * 2));
      else camLook.lerp(tmp2.set(p.x + dx * 0.55, 0.9 + (p.beast.ride + e.beast.ride) * 0.35 + (p.y + e.y) * 0.3, p.z + dz * 0.55), Math.min(1, rawDt * 5));
      post.u.dof.uAp.value = 0.45; post.cfg.dof = false;
      tmp.set(p.x + dx * 0.5, 1, p.z + dz * 0.5).project(camera); post.u.focus.uFocusUV.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
      // HUD (only touch the DOM when something changed)
      hudSet('php', 'width', (p.hp / p.st.health * 100).toFixed(1) + '%'); hudSet('ehp', 'width', (e.hp / e.st.health * 100).toFixed(1) + '%');
      hudSet('psta', 'width', p.sta.toFixed(0) + '%'); hudSet('esta', 'width', e.sta.toFixed(0) + '%');
      hudCls('pst', 'low', p.sta < 22); hudCls('est', 'low', e.sta < 22);
      hudText('timer', Math.max(0, Math.ceil(F.time)));
      hudVar('b5', ((p.cd.charge / 3.2) * 360).toFixed(0) + 'deg'); hudVar('b6', ((p.cd.special / SPECIAL[p.build.tail].cd) * 360).toFixed(0) + 'deg');
      hudCls('b2', 'low', p.sta < 22); hudCls('b4', 'low', p.sta < 22); hudCls('b5', 'low', p.sta < 30); hudCls('b6', 'low', p.sta < 35);
      if (hud.b3p !== p.block) { hud.b3p = p.block; $('b3').setAttribute('aria-pressed', p.block); }
      F.shake *= Math.exp(-rawDt * 6);
    }
    // tight dynamic shadow around the beasts only
    {
      let cx = 0, cz = 0, ext = 3 + (player ? player.size * 2 : 3);
      if (F.on || mode === 'result') { cx = (F.p.x + F.e.x) / 2; cz = (F.p.z + F.e.z) / 2; ext = Math.hypot(F.p.x - F.e.x, F.p.z - F.e.z) / 2 + Math.max(F.p.beast.size, F.e.beast.size) * 2 + 1.5; }
      ext = Math.ceil(ext);
      const sc = sun.shadow.camera;
      if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.updateProjectionMatrix(); }
      sun.target.position.set(cx, 0, cz); sun.position.set(cx, 0, cz).addScaledVector(SUN_DIR, 40); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    }
    // camera shake
    camera.position.copy(camPos);
    if (F.shake > 0.01) camera.position.add(tmp.set(Math.sin(now * 0.07) * F.shake * 0.12, Math.sin(now * 0.09 + 1) * F.shake * 0.12, Math.cos(now * 0.08) * F.shake * 0.12));
    camera.lookAt(camLook);
    // damage pops
    for (let i = pops.length - 1; i >= 0; i--) {
      const el = pops[i]; el._t += rawDt; el._p.y += rawDt * 0.8;
      tmp.copy(el._p).project(camera);
      el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${(-tmp.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%) scale(${1 + Math.max(0, 0.25 - el._t) * 2})`;
      el.style.opacity = String(Math.max(0, 1 - Math.max(0, el._t - el._life * 0.6) / (el._life * 0.4)));
      if (el._t > el._life) { el.remove(); pops.splice(i, 1); }
    }
    fx.update(dt, U.uTime.value);
    if (!draw) return;
    if (dbg.tex) {
      const tq = stepGame.tq || (stepGame.tq = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, m: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.0; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform int m; void main(){ vec4 c=texture(t,vUv); gl_FragColor = m==1 ? vec4(pow(c.rgb,vec3(1.0/2.2)),1.0) : m==2 ? vec4(vec3(c.a),1.0) : vec4(c.rgb,1.0); }' })));
      tq.material.uniforms.t.value = dbg.tex === 3 ? T.sand.normalMap : T.sand.map; tq.material.uniforms.m.value = dbg.tex;
      renderer.setRenderTarget(null); tq.render(renderer); return;
    }
    if (dbg.post) post.render(scene, U.uTime.value, rawDt, far);
    else { renderer.setRenderTarget(null); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.render(scene, camera); renderer.toneMapping = THREE.NoToneMapping; }
    // dynamic resolution keeps it smooth
    ftAcc += rawDt; ftN++; perfT += rawDt;
    if (ftAcc > 1) {
      const fps = ftN / ftAcc; $('fps').textContent = Math.round(fps) + ' fps';
      fpsHist.push(fps); if (fpsHist.length > 2) fpsHist.shift();
      ftAcc = 0; ftN = 0;
      const avg = fpsHist.reduce((a, b) => a + b, 0) / fpsHist.length;
      if (perfT > 3 && fpsHist.length === 2 && !dbg.on) {
        if (S.autoQ && avg < 42 && S.quality !== 'balanced') { applyQuality(S.quality === 'ultra' ? 'high' : 'balanced'); setPlayerBeast(); fpsHist.length = 0; perfT = 0; toast('Picked ' + S.quality + ' quality for smooth play'); }
        else if (avg < 55 && dyn > 0.5) { dyn = Math.max(0.5, dyn * (avg < 40 ? 0.75 : 0.88)); resize(); fpsHist.length = 0; perfT = 1; }
        else if (avg > 59 && dyn < 1 && Math.min(...fpsHist) > 58) { dyn = Math.min(1, dyn * 1.1); resize(); fpsHist.length = 0; perfT = 0; }
      }
    }
  }
  $('loader').classList.add('done'); setTimeout(() => ($('loader').hidden = true), 900);
  $('garage').hidden = false;
  if (Kit.isNew(played)) setTimeout(() => tutorial(false), 900);
  raf = requestAnimationFrame(frame);
  window.__game = { T, S, F, get player() { return player; }, rebuild(b) { S.build = b; setPlayerBeast(); }, startFight, camera, post, scene, CB, PERS, press: (k) => pressP(k), keys,
    shot(px, py, pz, lx, ly, lz) { camera.position.set(px, py, pz); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(); post.render(scene, U.uTime.value, 1 / 30, far); },
    advance(sec, fn) { cancelAnimationFrame(raf); running = false; let t = performance.now(); for (let i = 0; i < sec * 30; i++) { if (fn) fn(i); t += 33; stepGame(1 / 30, t, false); } post.render(scene, U.uTime.value, 1 / 30, far); } };
}
start().catch((e) => { console.error(e); $('status').textContent = 'Could not start: ' + e.message; toast('Could not start: ' + e.message, 9000); });
