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
  const FAR = 4096, farRT = new THREE.WebGLRenderTarget(FAR, FAR, { depthTexture: new THREE.DepthTexture(FAR, FAR, THREE.FloatType) });
  const farCam = new THREE.OrthographicCamera(-260, 260, 260, -260, 1, 1200);
  farCam.position.copy(SUN_DIR).multiplyScalar(600); farCam.lookAt(0, 0, 0); farCam.updateMatrixWorld(); farCam.updateProjectionMatrix();
  const far = { texture: farRT.depthTexture, matrix: new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(farCam.projectionMatrix).multiply(farCam.matrixWorldInverse) };
  const white = new THREE.DataTexture(new Float32Array([1, 1, 1, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); white.needsUpdate = true;
  U.tFar.value = white; sky.visible = false;
  renderer.setRenderTarget(farRT); renderer.render(scene, farCam); renderer.setRenderTarget(null);
  // high-res static shadow for the arena and nearby forest (baked once: no per-frame tree shadow cost)
  const MID = 4096, midRT = new THREE.WebGLRenderTarget(MID, MID, { depthTexture: new THREE.DepthTexture(MID, MID, THREE.FloatType) });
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
  { const g = new THREE.SphereGeometry(0.2, 8, 6); g.setAttribute('aRest', g.attributes.position.clone());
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
    if (slot === 'body') return `Health ${p.hp} · Weight ${p.w} · Power ${p.pow}${p.armor ? ` · Armor ${Math.round(p.armor * 100)}%` : ''}`;
    if (slot === 'legs') return `Top speed ${p.speed} · Weight +${p.w}${p.claw ? ' · Claws' : ''}${p.grip ? ' · Grip' : ''}`;
    if (slot === 'head') return `Bite ${p.pow} · Charge x${p.charge} · Knockback x${p.kb}`;
    if (slot === 'tail') return p.id === 'stub' ? 'Special: ground stomp' : `Tail spin damage ${p.dmg}`;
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
  if (S.fresh) { S.fresh = false; save(); setTimeout(() => toast(`Meet ${S.name}, your random starting beast. You start with 100 gems. Win fights to earn 100 more each time!`, 7000), 1500); }

  // ---------- fight ----------
  const F = { on: false };
  const R = rng(Date.now() % 1e9);
  const mkFighter = (beast, build, name, isAI, x, z, yaw) => {
    const st = stats(build);
    return { beast, build, name, ai: isAI, st, hp: st.health, x, z, yaw, vx: 0, vz: 0, kx: 0, kz: 0, spd: 0, cd: { att: 0, charge: 0, special: 0 }, charge: 0, stun: 0, strike: 0, spin: 0, stomp: 0, rad: part('body', build.body).half * 0.55 + 0.25, think: 0, intent: { mx: 0, mz: 0 }, lastStep: 0, dead: false };
  };
  function startFight() {
    audio.unlock();
    setPlayerBeast();
    const budget = 120 + S.wins * 160 - (S.lastLoss ? 200 : 0);
    const ob = opponentBuild(R, Math.max(0, budget));
    const oname = randomName(R);
    if (enemy) { scene.remove(enemy.root); enemy.dispose(); }
    enemy = makeBeast(ob);
    F.p = mkFighter(player, S.build, S.name, false, 0, -6, 0);
    F.e = mkFighter(enemy, ob, oname, true, 0, 6, Math.PI);
    F.diff = Math.min(1, 0.25 + S.wins * 0.06 - (S.lastLoss ? 0.12 : 0));
    F.time = 90; F.state = 'vs'; F.t = 0; F.slow = 1; F.hitstop = 0; F.shake = 0; F.on = true;
    mode = 'fight'; offMode = 'fight'; setOffset();
    $('garage').hidden = true; $('hud').hidden = false; $('result').hidden = true;
    const sp = (f) => { const b = bars(f.st); return Object.entries(b).map(([k, v]) => `<div class="st"><span>${k}</span><i><em style="width:${v.toFixed(0)}%"></em></i></div>`).join(''); };
    $('vs').innerHTML = `<div class="vsl"><h2>${esc(F.p.name)}</h2>${sp(F.p)}</div><div class="vsx">VS</div><div class="vsr"><h2>${esc(F.e.name)}</h2><p>${rankOf(Math.max(0, S.wins + Math.round(R() * 4 - 2)))} player</p>${sp(F.e)}</div>`;
    $('vs').hidden = false;
    $('pn').textContent = F.p.name; $('en').textContent = F.e.name;
    $('b1').textContent = ({ jaws: 'Bite', hippo: 'Chomp', croc: 'Snap', horn: 'Gore', tusks: 'Gore', antlers: 'Ram' })[F.p.build.head] || 'Bite';
    $('b3').textContent = F.p.build.tail === 'stub' ? 'Stomp' : 'Tail spin';
    syncFighters(0); audio.roar(0.9);
    setTimeout(() => audio.roar(1.15), 900);
  }
  $('fight').addEventListener('click', startFight);
  function toGarage() {
    F.on = false; mode = 'garage'; offMode = 'garage'; setOffset();
    if (enemy) { scene.remove(enemy.root); enemy.dispose(); enemy = null; }
    player.root.position.set(0, 0, 0); player.root.rotation.y = 0; player.ko = 0; player.bodyP.rotation.set(0, 0, 0); player.mats.uni.uKO.value = 0;
    setPlayerBeast();
    $('hud').hidden = true; $('result').hidden = true; $('vs').hidden = true; $('garage').hidden = false; renderTop(); renderParts();
  }
  const syncFighters = (dt) => {
    for (const f of [F.p, F.e]) { f.beast.root.position.set(f.x, 0, f.z); f.beast.root.rotation.y = f.yaw; }
  };
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const dmgPop = (f, v, crit) => {
    const el = document.createElement('div'); el.className = 'pop' + (crit ? ' big' : ''); el.textContent = Math.round(v);
    $('pops').appendChild(el); el._p = new THREE.Vector3(f.x, f.beast.ride + f.beast.size * 0.8, f.z); el._t = 0; pops.push(el);
  };
  const pops = [];
  function damage(att, def, amount, kb, dirx, dirz, kind) {
    if (def.dead) return;
    const a = amount * (1 - def.st.armor) * (0.9 + R() * 0.2);
    def.hp = Math.max(0, def.hp - a); def.beast.hit();
    const k = Math.min(18, kb * Math.sqrt(att.st.weight / def.st.weight) / (1 + def.st.grip));
    def.kx += dirx * k; def.kz += dirz * k;
    def.stun = Math.max(def.stun, kind === 'charge' ? 0.45 : 0.18);
    dmgPop(def, a, a > 22);
    fx.sparks(def.x - dirx * def.rad, def.beast.ride, def.z - dirz * def.rad, a > 20 ? 26 : 12);
    fx.puff(def.x, def.z, 6, 2, 0.5);
    F.shake = Math.min(1.2, F.shake + a / 30); F.hitstop = a > 18 ? 0.09 : 0.04;
    audio.hit(Math.min(1.2, a / 25));
    if (def.hp <= 0) { def.dead = true; def.beast.ko = 0.01; F.state = 'ko'; F.t = 0; F.slow = 0.25; audio.roar(def === F.p ? 0.7 : 1.3); }
  }
  function act(f, o, kind) {
    if (f.stun > 0 || f.dead || F.state !== 'fight') return;
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    if (kind === 'att' && f.cd.att <= 0) {
      if (Math.abs(angDiff(f.yaw, ang)) < 1.6) f.yaw += angDiff(f.yaw, ang) * 0.85;
      f.cd.att = 0.8 / (f.st.bite * f.st.agility); f.strike = 0.17; f.beast.bite(); audio.bite();
    } else if (kind === 'charge' && f.cd.charge <= 0) {
      if (Math.abs(angDiff(f.yaw, ang)) < 0.9) f.yaw = ang;
      f.cd.charge = 4.2; f.charge = 0.75; f.beast.charge = 0.75; audio.whoosh(); fx.puff(f.x, f.z, 10, 3, 0.6);
    } else if (kind === 'special' && f.cd.special <= 0) {
      if (f.build.tail === 'stub') { f.cd.special = 4.5; f.stomp = 0.3; f.beast.bite(); }
      else { f.cd.special = 3.5; f.spin = 0.22; f.beast.spin = 1; audio.whoosh(); }
    }
  }
  function resolveStrikes(f, o, dt) {
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
    if (f.strike > 0) { f.strike -= dt; if (f.strike <= 0) {
      const reach = f.rad + o.rad + 0.55 * part('body', f.build.body).headScale + 0.35;
      const fwdx = Math.sin(f.yaw), fwdz = Math.cos(f.yaw);
      if (d < reach && fwdx * nx + fwdz * nz > 0.45) damage(f, o, f.st.power * 0.42, 3 * f.st.kb, nx, nz, 'bite');
    } }
    if (f.spin > 0) { f.spin -= dt; if (f.spin <= 0 && d < f.rad * 2.6 + o.rad + 0.8) damage(f, o, f.st.tail + f.st.weight * 0.008, 6, nx, nz, 'tail'); }
    if (f.stomp > 0) { f.stomp -= dt; if (f.stomp <= 0) {
      fx.ring(f.x, f.z, 1.2 + f.st.weight / 400, 40); F.shake += 0.5; audio.slam();
      if (d < 2.8 + f.st.weight / 220 + o.rad) damage(f, o, 5 + f.st.weight * 0.022, 5, nx, nz, 'stomp');
    } }
    if (f.charge > 0 && d < f.rad + o.rad + 0.35 && (Math.sin(f.yaw) * nx + Math.cos(f.yaw) * nz) > 0.3) {
      damage(f, o, (8 + f.st.weight * 0.034) * f.st.charge, 9 * f.st.charge, nx, nz, 'charge'); f.charge = 0; f.kx -= nx * 2; f.kz -= nz * 2;
    }
  }
  function aiThink(f, o, dt) {
    f.think -= dt; if (f.think > 0) return;
    f.think = 0.32 - F.diff * 0.2 + R() * 0.1;
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz), face = Math.abs(angDiff(f.yaw, ang));
    const reach = f.rad + o.rad + 0.7;
    let mx = dx / d, mz = dz / d;
    if (d < reach * 1.4) { const s = Math.sin(F.t * 0.7 + f.x) > 0 ? 1 : -1; mx = mx * 0.4 + (-dz / d) * s * 0.8; mz = mz * 0.4 + (dx / d) * s * 0.8; }
    if (o.charge > 0 && d < 8 && R() < F.diff * 0.6) { mx = -dz / d; mz = dx / d; }
    f.intent.mx = mx; f.intent.mz = mz; f.intent.go = d > reach * 0.85 ? 1 : 0.35;
    if (d < reach * 1.15 && face < 0.8 && R() < 0.45 + F.diff * 0.4) act(f, o, 'att');
    if (d > 4 && d < 11 && face < 0.3 && R() < 0.18 + F.diff * 0.25) act(f, o, 'charge');
    if (d < reach * 1.3 && R() < 0.15 + F.diff * 0.2) act(f, o, 'special');
  }
  function moveFighter(f, o, dt, mx, mz, go) {
    const st = f.st;
    if (f.stun > 0) { f.stun -= dt; go = 0; }
    let speed = 0;
    if (f.charge > 0) {
      f.charge -= dt; speed = Math.max(st.speed * 1.9, 8);
      const ang = Math.atan2(o.x - f.x, o.z - f.z); f.yaw += Math.max(-1, Math.min(1, angDiff(f.yaw, ang))) * dt * 1.2;
      if (R() < dt * 30) fx.puff(f.x, f.z, 1, 1.5, 0.45);
    } else if (!f.dead && go > 0.05 && (mx || mz)) {
      const ang = Math.atan2(mx, mz); f.yaw += Math.max(-1, Math.min(1, angDiff(f.yaw, ang))) * Math.min(1, dt * 3.2 * st.agility * 2);
      speed = st.speed * go * Math.max(0.3, Math.cos(Math.min(1.2, Math.abs(angDiff(f.yaw, ang)))));
    } else if (!f.dead) {
      const ang = Math.atan2(o.x - f.x, o.z - f.z); f.yaw += angDiff(f.yaw, ang) * Math.min(1, dt * 2.5 * st.agility);
    }
    f.spd += (speed - f.spd) * Math.min(1, dt * (f.charge > 0 ? 8 : 5 * st.agility));
    const fx_ = Math.sin(f.yaw), fz = Math.cos(f.yaw);
    f.x += (fx_ * f.spd + f.kx) * dt; f.z += (fz * f.spd + f.kz) * dt;
    const fr = Math.exp(-dt * (4 + st.grip * 6)); f.kx *= fr; f.kz *= fr;
    // arena wall
    const r = Math.hypot(f.x, f.z), lim = ARENA_R - f.rad - 0.3;
    if (r > lim) {
      const nx = f.x / r, nz = f.z / r, vn = (fx_ * f.spd + f.kx) * nx + (fz * f.spd + f.kz) * nz;
      f.x = nx * lim; f.z = nz * lim;
      if (vn > 6.5) {
        const dmg = (vn - 5) * 2.2; f.hp = Math.max(0, f.hp - dmg); f.beast.hit(); f.stun = 0.7; f.charge = 0; dmgPop(f, dmg, true);
        audio.slam(); F.shake += 0.9; fx.puff(f.x, f.z, 18, 4, 0.8); fx.sparks(f.x + nx * f.rad, 0.8, f.z + nz * f.rad, 16, [3, 2.6, 2]);
        if (f.hp <= 0 && !f.dead) { f.dead = true; f.beast.ko = 0.01; F.state = 'ko'; F.t = 0; F.slow = 0.25; }
      }
      f.kx -= nx * Math.max(0, f.kx * nx + f.kz * nz) * 1.6; f.kz -= nz * Math.max(0, f.kx * nx + f.kz * nz) * 1.6;
      if (f.charge > 0) { f.charge = 0; f.stun = 0.6; }
    }
    // footsteps
    const ph = f.beast.phase;
    if (Math.floor(ph / Math.PI) !== f.lastStep) { f.lastStep = Math.floor(ph / Math.PI); if (Math.abs(f.spd) > 1) { audio.step(st.weight); if (st.weight > 350) F.shake += 0.08; fx.puff(f.x, f.z, st.weight > 300 ? 3 : 1, 1, 0.35); } }
    for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - dt);
    f.beast.update(dt, f.dead ? 0 : f.spd, 0);
  }
  function separate(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.001, min = a.rad + b.rad;
    if (d < min) {
      const push = min - d, wa = b.st.weight / (a.st.weight + b.st.weight);
      a.x -= (dx / d) * push * wa; a.z -= (dz / d) * push * wa; b.x += (dx / d) * push * (1 - wa); b.z += (dz / d) * push * (1 - wa);
    }
  }
  function endFight(win) {
    F.on = false; mode = 'result';
    if (win) { S.wins++; S.gems += 100; S.lastLoss = false; audio.coin(); } else { S.losses++; S.lastLoss = true; }
    save();
    $('hud').hidden = true;
    $('result').innerHTML = `<h2>${win ? 'Victory!' : 'Defeated'}</h2>
      <p class="rg">${win ? `${gemSvg}<b>+100 gems</b>` : 'No gems this time'}</p>
      <p>${win ? `${esc(F.p.name)} beat ${esc(F.e.name)}.` : `${esc(F.e.name)} won this one. Try different parts, or fight again.`} You have ${S.gems.toLocaleString()} gems. Rank: ${rankOf(S.wins)}.</p>
      <div class="rb"><button id="again2" class="big" type="button">Fight again</button><button id="back2" type="button">Garage</button></div>`;
    $('result').hidden = false;
    $('again2').onclick = startFight; $('back2').onclick = toGarage;
  }

  // ---------- input ----------
  const keys = new Set();
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return; keys.add(e.code);
    if (mode === 'fight' && F.state === 'fight') {
      if (['KeyJ', 'Space'].includes(e.code)) { act(F.p, F.e, 'att'); e.preventDefault(); }
      if (['KeyK', 'ShiftLeft', 'ShiftRight'].includes(e.code)) act(F.p, F.e, 'charge');
      if (['KeyL', 'KeyE'].includes(e.code)) act(F.p, F.e, 'special');
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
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
  const joy = { x: 0, y: 0, id: null };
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
  for (const [id, k] of [['b1', 'att'], ['b2', 'charge'], ['b3', 'special']]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'fight') act(F.p, F.e, k); });
  // garage orbit drag
  let orbit = { yaw: 0.6, pitch: 0.18, drag: null, auto: true };
  canvas.addEventListener('pointerdown', (e) => { if (mode === 'garage') { orbit.drag = { x: e.clientX, y: e.clientY }; orbit.auto = false; canvas.setPointerCapture(e.pointerId); } else if (mode === 'fight' && !coarse) act(F.p, F.e, 'att'); });
  canvas.addEventListener('pointermove', (e) => { if (orbit.drag) { orbit.yaw -= (e.clientX - orbit.drag.x) * 0.006; orbit.pitch = Math.max(-0.05, Math.min(0.9, orbit.pitch + (e.clientY - orbit.drag.y) * 0.004)); orbit.drag = { x: e.clientX, y: e.clientY }; } });
  canvas.addEventListener('pointerup', () => { orbit.drag = null; setTimeout(() => (orbit.auto = true), 4000); });
  $('stick').hidden = !coarse;

  // ---------- loop ----------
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
    if (F.on) { if (F.hitstop > 0) { F.hitstop -= rawDt; dt *= 0.05; } dt *= F.slow; }
    U.uTime.value += rawDt;
    if (mode === 'result') {
      player.update(rawDt, 0); if (enemy) enemy.update(rawDt, 0);
    } else if (mode === 'garage') {
      idleT += rawDt;
      player.update(rawDt, 0); if (idleT > 6 + Math.random() * 4) { idleT = 0; player.bite(); }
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
      let mx = 0, mz = 0, go = 0;
      if (F.state === 'fight') {
        F.time -= dt;
        // camera-relative input (forward = toward opponent from camera)
        let ix = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + joy.x;
        let iy = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - joy.y;
        const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
        const cf = tmp.set(camLook.x - camPos.x, 0, camLook.z - camPos.z).normalize(), cr = tmp2.set(-cf.z, 0, cf.x);
        mx = cf.x * iy + cr.x * ix; mz = cf.z * iy + cr.z * ix; go = Math.min(1, l);
        aiThink(e, p, dt);
        if (F.time <= 0) { F.state = 'ko'; F.t = 0; const L = p.hp / p.st.health >= e.hp / e.st.health ? e : p; L.dead = true; L.beast.ko = 0.01; }
      }
      moveFighter(p, e, dt, mx, mz, go);
      moveFighter(e, p, dt, e.intent.mx, e.intent.mz, F.state === 'fight' ? e.intent.go || 0 : 0);
      if (F.state === 'fight') { resolveStrikes(p, e, dt); resolveStrikes(e, p, dt); }
      separate(p, e);
      syncFighters(dt);
      if (F.state === 'ko') { F.slow = Math.min(1, F.slow + rawDt * 0.4); if (F.t > 2.6) endFight(!p.dead); }
      // camera: behind player, locked on opponent
      const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1;
      const sz = p.beast.size, pf = innerWidth < innerHeight ? 1.55 : 1, back = (3.4 + sz * 1.9 + d * 0.22) * pf, up = (1.8 + sz * 1.3 + d * 0.1) * pf, side = (1.2 + sz * 0.9) / pf;
      tmp.set(p.x - (dx / d) * back + (-dz / d) * side, up, p.z - (dz / d) * back + (dx / d) * side);
      if (F.state === 'vs') tmp.set(e.x + 2.2 + e.beast.size, 1.3 + e.beast.size * 0.7, e.z - 3.2 - e.beast.size * 1.6);
      const rr = Math.hypot(tmp.x, tmp.z); if (rr > ARENA_R - 0.8) { const k = (ARENA_R - 0.8) / rr; tmp.x *= k; tmp.z *= k; tmp.y += (rr - ARENA_R + 0.8) * 0.5; }
      camPos.lerp(tmp, Math.min(1, rawDt * (F.state === 'vs' ? 2 : 4)));
      if (F.state === 'vs') camLook.lerp(tmp2.set(e.x, e.beast.ride, e.z), Math.min(1, rawDt * 3));
      else camLook.lerp(tmp2.set(p.x + dx * 0.55, 0.9 + (p.beast.ride + e.beast.ride) * 0.35, p.z + dz * 0.55), Math.min(1, rawDt * 5));
      post.u.dof.uAp.value = 0.45; post.cfg.dof = false;
      tmp.set(p.x + dx * 0.5, 1, p.z + dz * 0.5).project(camera); post.u.focus.uFocusUV.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
      // HUD
      $('php').style.width = (p.hp / p.st.health * 100).toFixed(1) + '%'; $('ehp').style.width = (e.hp / e.st.health * 100).toFixed(1) + '%';
      $('timer').textContent = Math.max(0, Math.ceil(F.time));
      [['b1', 'att', 0.8 / (p.st.bite * p.st.agility)], ['b2', 'charge', 4.2], ['b3', 'special', p.build.tail === 'stub' ? 4.5 : 3.5]].forEach(([id, k, mxv]) => $(id).style.setProperty('--cd', (p.cd[k] / mxv * 360).toFixed(0) + 'deg'));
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
      el.style.opacity = String(Math.max(0, 1 - el._t / 1.1));
      if (el._t > 1.1) { el.remove(); pops.splice(i, 1); }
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
  raf = requestAnimationFrame(frame);
  window.__game = { T, S, F, get player() { return player; }, rebuild(b) { S.build = b; setPlayerBeast(); }, startFight, camera, post, scene, act, keys,
    advance(sec, fn) { cancelAnimationFrame(raf); running = false; let t = performance.now(); for (let i = 0; i < sec * 30; i++) { if (fn) fn(i); t += 33; stepGame(1 / 30, t, false); } post.render(scene, U.uTime.value, 1 / 30, far); } };
}
start().catch((e) => { console.error(e); $('status').textContent = 'Could not start: ' + e.message; toast('Could not start: ' + e.message, 9000); });
