import * as THREE from 'three';
import { TYPES } from './models.js';
import { World, MAPS, HALF, TILE, TILE_VAL } from './world.js';
import { U } from './materials.js';
import { Tornado, LOOKS, LOOK_KEYS, prof } from './tornado.js';
import { Net, num, int, pack, unpack } from './net.js';
import * as snd from './audio.js';
const { sfx } = snd, $ = id => document.getElementById(id), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- saved progress ---------- */
const KEY = 'pedro-hungry-cloud-v1';
let save = { stars: {}, hi: {}, look: 'classic', sound: true, name: -1 };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* first visit or private window */ }
delete save.run; delete save.best;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage blocked */ } };
const starSum = () => Object.values(save.stars).reduce((a, b) => a + b, 0);

/* ---------- error toast ---------- */
let toastT; function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
addEventListener('error', () => toast('Oops, something broke. Reload the page and your progress will still be here.', 7000));
addEventListener('unhandledrejection', () => toast('Oops, something broke. Reload the page and your progress will still be here.', 7000));

/* ---------- renderer ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('nogl').hidden = false; $('menu').hidden = true; throw e; }
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('c').addEventListener('webglcontextlost', e => { e.preventDefault(); toast('The graphics stopped. Reload the page to keep playing.', 9000); });
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.5, 1600);
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#888', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06; scene.add(sun, sun.target, hemi);
scene.fog = new THREE.Fog('#cfe', 60, 900);
let qual = 0; const QUAL = [[2, 2048], [1.5, 2048], [1.15, 1024], [0.85, 0]];
function setQual(q) { qual = q; const [pr, sh] = QUAL[q]; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pr)); if (!sh) sun.castShadow = false; else if (sun.shadow.mapSize.x !== sh) { sun.shadow.mapSize.set(sh, sh); sun.shadow.map?.dispose(); sun.shadow.map = null; } resize(); }
let vw = 1, vh = 1;
function resize() { vw = innerWidth; vh = innerHeight; renderer.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);

/* ---------- sky ---------- */
const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, d: { value: new THREE.Color() }, uSun: U.uSun },
  vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 v; uniform vec3 a,b,c,d,uSun; void main(){ vec3 n=normalize(v); float y=n.y; vec3 k=mix(c,b,smoothstep(0.,.18,y)); k=mix(k,a,smoothstep(.12,.75,y)); k=mix(k,d,smoothstep(0.,-.55,y)); float s=max(dot(n,normalize(uSun)),0.); k+=vec3(1.,.9,.7)*(pow(s,6.)*.18+smoothstep(.9975,.9985,s)*1.4); gl_FragColor=vec4(k,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), skyM); sky.frustumCulled = false; scene.add(sky);
const puffG = new THREE.SphereGeometry(1, 14, 10), drift = new THREE.InstancedMesh(puffG, new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#9fb7d6', emissiveIntensity: 0.55 }), 300); drift.frustumCulled = false; scene.add(drift);
{ const m = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0; for (let i = 0; i < 50; i++) { const a = i * 2.4, r = 150 + (i * 37) % 420, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -75 - (i * 23) % 80, s = 12 + (i * 7) % 16; for (let k = 0; k < 6; k++) m.compose(new THREE.Vector3(x + (k - 2.5) * s * 0.75, y + ((k * 5) % 3) * s * 0.16, z + ((k * 7) % 4 - 1.5) * s * 0.35), q, new THREE.Vector3(s * (1.1 - Math.abs(k - 2.5) * 0.18), s * (0.62 - Math.abs(k - 2.5) * 0.1), s * 0.8)), drift.setMatrixAt(n++, m); } }
let envT; const pm = new THREE.PMREMGenerator(renderer);
function setMood(M) { renderer.toneMappingExposure = 0.95;
  const s = M.sky; skyM.uniforms.a.value.set(s[0]); skyM.uniforms.b.value.set(s[1]); skyM.uniforms.c.value.set(s[2]); skyM.uniforms.d.value.set(s[3]);
  U.uSun.value.set(...M.sun).normalize(); U.uSunC.value.set(M.sunC); sun.color.set(M.sunC); sun.intensity = M.sunI; hemi.color.set(M.hemi[0]); hemi.groundColor.set(M.hemi[1]); hemi.intensity = M.hemi[2]; scene.fog.color.set(M.fog);
  const es = new THREE.Scene(), sk = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyM); es.add(sk); envT?.dispose(); envT = pm.fromScene(es, 0.02, 0.1, 100); scene.environment = envT.texture; scene.environmentIntensity = 0.7; sk.geometry.dispose();
}

/* helper arrow and lightning */
const arrow = new THREE.Mesh((() => { const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(0.75, -0.1); s.lineTo(0.3, -0.1); s.lineTo(0.3, -0.9); s.lineTo(-0.3, -0.9); s.lineTo(-0.3, -0.1); s.lineTo(-0.75, -0.1); return new THREE.ShapeGeometry(s); })(), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0, depthTest: false, side: THREE.DoubleSide })); arrow.rotation.order = 'YXZ'; arrow.renderOrder = 9; scene.add(arrow);
const boltG = new THREE.BufferGeometry(); boltG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 6 * 10 * 8), 3)); const bolt = new THREE.Mesh(boltG, new THREE.MeshBasicMaterial({ color: '#fff6b8', transparent: true, side: THREE.DoubleSide, depthTest: false, fog: false, toneMapped: false })); bolt.visible = false; bolt.frustumCulled = false; bolt.renderOrder = 8; scene.add(bolt);

/* particles */
const NP = 220, parts = [], pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: 0.18 }), NP); pMesh.frustumCulled = false; pMesh.count = 0; scene.add(pMesh); { const w = new THREE.Color('#fff'); for (let i = 0; i < NP; i++) pMesh.setColorAt(i, w); }
const _col = new THREE.Color();
function puff(x, y, z, s, n, spread, up, color, grav = 0) { for (let i = 0; i < n && parts.length < NP; i++) { const a = Math.random() * 6.283, v = spread * (0.4 + Math.random() * 0.8); parts.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.5 + Math.random()), s: s * (0.6 + Math.random() * 0.7), t: 0, d: 0.45 + Math.random() * 0.4, c: color, g: grav }); } }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
function stepParts(dt) { let n = 0; for (let i = 0; i < parts.length; i++) { const p = parts[i]; p.t += dt; if (p.t > p.d) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.95; p.vz *= 0.95; const k = p.t / p.d, s = p.s * Math.sin(Math.min(1, k * 1.6 + 0.25) * PI * 0.5) * (1 - k * k); M4.makeScale(s, s, s).setPosition(p.x, p.y, p.z); pMesh.setMatrixAt(n, M4); pMesh.setColorAt(n, _col.set(p.c)); parts[n++] = p; } parts.length = n; pMesh.count = n; pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true; }

/* ---------- instances ---------- */
const dirty = new Set();
function mat(p, x, y, z, rx, ry, rz, s, sy = s) { Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')); M4.compose(V1.set(x, y, z), Q, V2.set(s, sy, s)); M4.toArray(p.mesh.instanceMatrix.array, p.idx * 16); dirty.add(p.mesh); }
function drop(p) { const m = p.mesh, L = m.list, last = m.count - 1, o = L[last], a = m.instanceMatrix.array; if (p.idx !== last) { a.copyWithin(p.idx * 16, last * 16, last * 16 + 16); if (m.instanceColor) { m.instanceColor.array.copyWithin(p.idx * 3, last * 3, last * 3 + 3); m.instanceColor.needsUpdate = true; } o.idx = p.idx; L[p.idx] = o; } m.count = last; if (!last) m.visible = false; dirty.add(m); }

/* ---------- game state ---------- */
const MAXL = 10, PLAYERS = 6, LIMIT = 300, YOU = '#ffd23f', FRAC = [0, 0.004, 0.012, 0.026, 0.046, 0.073, 0.107, 0.148, 0.195, 0.245];
const NAMES = ['Twisty', 'Gusty', 'Whirlo', 'Zephyr', 'Dusty', 'Spinny', 'Breezy', 'Swoosh', 'Vortex', 'Howler', 'Squall', 'Funnel', 'Rumble', 'Tumble', 'Whoosh', 'Cyclo', 'Dizzy', 'Stormy', 'Puffin', 'Rocket', 'Mango', 'Comet', 'Pepper', 'Biscuit'];
const RIVAL_LOOKS = ['lava', 'lime', 'grape', 'ice', 'sand', 'candy', 'storm'];
let W = null, mapKey = MAPS[save.last] ? save.last : 'city', mode = 'menu', G = null, vt = 0, orbit = 0.4;
const key = {}, stick = { on: false, x: 0, y: 0, id: -1, ox: 0, oy: 0 }, net = new Net();
if (!(save.name >= 0 && save.name < NAMES.length)) save.name = Math.floor(Math.random() * NAMES.length);
const clock = () => (G && mode !== 'menu' ? 50 + G.t : vt);

function load(k) {
  W?.dispose(); mapKey = k; W = new World(k); scene.add(W.group); setMood(W.map); snd.tune(k); save.last = k;
  for (const it of W.items) mat(it, it.x, it.y, it.z, 0, it.ry, 0, it.s);
  for (const t of W.tiles) placeTile(t, t.x, 0, t.z, 0, 0, 1);
  stepMovers(0);
}
function placeTile(t, x, y, z, rx, rz, s) { for (const p of t.parts) { const r = p.mesh.role, w = W.map.water ?? 0, oy = r === 'top' ? 0 : r === 'water' ? w : t.top === 'shore' ? -2.3 : t.body === 'sea' ? w : 0; mat(p, x, y + oy * s, z, rx, r === 'top' ? t.rot : 0, rz, s, r === 'body' ? s * t.deep : s); } }

/* ---------- tornadoes ---------- */
// growth is smooth: every single thing you eat makes the circle a little bigger
function size(e) { let L = 1; while (L < MAXL && e.xp >= G.need[L]) L++; const a = G.need[L - 1], f = L < MAXL ? (e.xp - a) / (G.need[L] - a) : 0; e.L = L; e.p = L < MAXL ? f : 1; e.R = L < MAXL ? 1.1 * Math.pow(1.36, L - 1 + f) : 1.1 * Math.pow(1.36, 9) * (1 + 0.4 * (1 - Math.exp(-(e.xp - a) / (a * 1.6)))); }
const reach = e => e.R * 1.12, beats = (a, b) => a.R > b.R * 1.1;
function spawn(kind, id, o = {}) { const e = { kind, id, x: 0, z: 0, vx: 0, vz: 0, xp: 0, name: 0, look: 'classic', dead: 0, safe: 2.5, kills: 0, n: 0, dc: 0, by: '', lt: 0, eatT: 0, think: 0, ax: 0, az: 0, idle: 0, sp: 1, ...o }; size(e); e.show = e.R; e.view = new Tornado(scene); e.view.look(e.look, kind === 'me' ? YOU : LOOKS[e.look].bot); G.ents.push(e); return e; }
function unspawn(e, poof = true) { const i = G.ents.indexOf(e); if (i < 0) return; G.ents.splice(i, 1); if (poof && !e.dead) puff(e.x, e.R, e.z, e.R * 0.3, 14, e.R * 2.5, e.R, '#ffffff'); e.view.dispose(); e.tag?.remove(); }
const byId = id => G.ents.find(e => e.id === id), isSim = e => e.kind === 'me' || e.kind === 'bot';
function place(e, first) { // a spot with food, far from anyone who could eat you
  let best = null, bs = -1e9; const food = []; for (let i = 0; i < 40; i++) { const it = W.items[Math.floor(Math.random() * W.items.length)]; if (!it.state && it.tier <= Math.max(2, e.L) && !it.mv) food.push(it); } if (!food.length) for (const t of W.tiles) if (!t.state) food.push(t); if (!food.length) food.push({ x: 0, z: 0 });
  for (const f of food) { let d = 60; for (const o of G.ents) if (o !== e && !o.dead) d = Math.min(d, Math.hypot(o.x - f.x, o.z - f.z) - (beats(o, e) ? o.R * 2 : 0)); for (const it of near(f.x, f.z, 3)) if (!it.mv && it.tier > e.L + 1) d -= 25; if (d > bs) { bs = d; best = f; } }
  e.x = clamp(best.x, -HALF + 2, HALF - 2); e.z = clamp(best.z, -HALF + 2, HALF - 2); e.vx = e.vz = 0; e.safe = first ? 2 : 3; e.idle = 0;
}
function addBot(i, xp = 0) { const used = G.ents.map(e => e.name), nm = NAMES.map((_, k) => k).filter(k => !used.includes(k)), e = spawn('bot', 'b' + i, { xp, name: nm[Math.floor(Math.random() * nm.length)], look: RIVAL_LOOKS.filter(l => !G.ents.some(o => o.look === l))[0] || 'sand', sp: 0.64 + i * 0.035 }); place(e, true); return e; }
function newRun() {
  G?.ents.slice().forEach(e => unspawn(e, false)); $('pops').textContent = ''; pops.length = 0;
  G = { r: Date.now(), j: Date.now(), t: 0, combo: 0, comboT: 0, bestCombo: 0, charge: 0, gust: 0, dash: 0, idle: 0, hintT: 0, eat: [], shake: new Set(), ents: [], need: [0], tilesLeft: W.tiles.length, bits: new Uint8Array((W.items.length + W.tiles.length >> 3) + 1), end: 0, gone: 0, rank: 1, alone: true };
  let c = 0; for (const v of W.byTier) c += v; G.total = c + W.tiles.length * TILE_VAL; for (let L = 1; L < MAXL; L++) G.need[L] = c * FRAC[L];
  const s = W.map.start, me = G.me = spawn('me', net.me || 'me', { x: s[0], z: s[1], look: save.look, name: save.name, safe: 3 });
  if (net.playing(mapKey).some(p => pcOf(p) < 55)) place(me, true); else for (let i = 0; i < PLAYERS - 1; i++) addBot(i);
  hud(true);
}
function kill(v, k) { // v gets swallowed by k
  v.dead = v.kind === 'me' ? 3 : 2.4; v.dt = 0; v.by = k?.id || ''; v.dx = v.x; v.dz = v.z; v.eatR = v.show; G.shake.clear();
  if (!k) return; k.kills++; k.view.sv += 5; k.eatT = 0.6; k.view.kick = 1;
  const kn = k.kind === 'me' ? 'You' : NAMES[k.name], vn = v.kind === 'me' ? 'you' : NAMES[v.name];
  if (v.kind === 'me') { banner('Swallowed!', `${kn} was bigger. Coming back smaller...`); sfx.lose(); shakeCam(0.9); G.combo = 0; } else if (k.kind === 'me') { pop('You ate ' + vn + '!', k.x, k.R * 3, k.z, 'combo'); sfx.gulp(); navigator.vibrate?.(40); shakeCam(0.4); } else feed(`${kn} ate ${vn}`);
}
const comeback = v => { const L = Math.max(...G.ents.map(e => e === v ? 1 : e.L)) - 3; return L > 1 ? G.need[L - 1] * 1.02 : 0; };
function gain(e, v) { const L = e.L; e.xp += v; size(e); e.view.kick = Math.min(1, e.view.kick + 0.35); if (e.L > L) { e.view.sv += 5; if (e.kind === 'me') levelUp(); } }

/* ---------- things that move ---------- */
const light = () => { const p = clock() % 16; return p < 6.5 ? 'x' : p < 8 ? '' : p < 14.5 ? 'z' : ''; };
function stepMovers(dt) {
  const go = light();
  for (const lane of W.lanes) for (const c of lane) { if (c.state) continue; const m = c.mv, half = c.ax === 'x' ? c.hx : c.hz; let want = m.vm;
    const L = Math.max(c.hz, c.hx); if (!m.nolight) { const nx = (Math.floor((m.p + L + 4.6) / 36) + 0) * 36 - 0, line = Math.ceil((m.p + L) / 36) * 36 - 5.6, gap = line - (m.p + L); if (gap > -0.6 && gap < 4.5 && line < 200 && line > 10 && go !== m.ax) want = 0; void nx; void half; }
    for (const o of lane) if (o !== c && !o.state) { let d = o.mv.p - m.p; if (d < 0) d += 216; const g = d - L - Math.max(o.hz, o.hx); if (g < 5) want = Math.min(want, Math.max(0, (g - 1.6) * 2)); }
    m.v += clamp(want - m.v, -26 * dt, 9 * dt); m.p = (m.p + m.v * dt) % 216;
    const u = m.d > 0 ? m.p - HALF : HALF - m.p, e = clamp((HALF - Math.abs(u) - 0.5) / 5, 0.01, 1); c.x = m.ax === 'x' ? u : m.o; c.z = m.ax === 'x' ? m.o : u; c.cry = m.ax === 'x' ? m.d * PI / 2 : m.d > 0 ? 0 : PI; c.ry = c.cry; mat(c, c.x, c.y, c.z, 0, c.ry, 0, c.s * e); }
  for (const it of W.movers) { if (it.state) continue; const m = it.mv; if (m.k === 'car') continue; const t = clock() * m.v + m.ph;
    if (m.k === 'walk') { const T = m.a * 4, u = ((t % T) + T) % T, f = u < T / 2, p = f ? u - m.a : m.a * 3 - u; it.x = m.ax === 'x' ? m.c + p : m.o; it.z = m.ax === 'x' ? m.o : m.c + p; const d = (f ? 1 : -1) * Math.sign(m.v); it.ry = m.ax === 'x' ? d * PI / 2 : d > 0 ? 0 : PI; mat(it, it.x, it.y + Math.abs(Math.sin(clock() * 9 + m.ph)) * 0.1, it.z, 0, it.ry, Math.sin(clock() * 9 + m.ph) * 0.07, it.s); }
    else if (m.k === 'wander') { it.x = m.x + Math.sin(t) * m.a; it.z = m.z + Math.sin(t * 0.7 + 1) * m.a * 0.4; mat(it, it.x, it.y, it.z, 0, Math.sin(clock() * 14 + m.ph) * 0.12, 0, it.s); }
    else if (m.k === 'circle') { it.x = clamp(m.x + Math.cos(t) * m.a, -HALF + 3, HALF - 3); it.z = clamp(m.z + Math.sin(t) * m.a, -HALF + 3, HALF - 3); it.ry = -t; mat(it, it.x, it.y, it.z, 0, -t, m.v > 0.3 ? 0.18 : 0.05, it.s); }
    else if (m.k === 'jump') { const u = (t % 2) / 2, cyc = Math.floor(t / 2), dir = m.dir + cyc * 2.1, big = it.tier > 2, k = u * 2 - 1, up = (1 - k * k) * m.a - (big ? 1.6 : 0.5); it.x = clamp(m.x + Math.sin(dir) * k * m.a * 0.9, -HALF + 2, HALF - 2); it.z = clamp(m.z + Math.cos(dir) * k * m.a * 0.9, -HALF + 2, HALF - 2); if (up > -0.3 || u < 0.04) mat(it, it.x, it.y + Math.max(up, -1.2), it.z, k * 0.95, dir, 0, it.s); } }
}


/* ---------- eating ---------- */
const setBit = i => { G.bits[i >> 3] |= 1 << (i & 7); };
function startEat(it, e, delay = 0) { if (it.state) return; it.state = 1; it.e = e; it.t = -delay; it.d = 0.55 + it.tier * 0.06; it.ex = it.x; it.ez = it.z; it.ey = it.y; it.er = it.ry; it.spin = (Math.random() - 0.5) * 8; it.dirn = 5.5 + Math.random() * 2; G.eat.push(it); G.shake.delete(it); setBit(it.id); G.gone += it.val; if (it.cell !== undefined) { const a = W.grid.get(it.cell), i = a.indexOf(it); if (i >= 0) a.splice(i, 1); } if (it.tier > 4 && (e === G.me || Math.hypot(it.x - G.me.x, it.z - G.me.z) < 60)) puff(it.x, it.y + 0.5, it.z, 0.12 * it.r + 0.25, Math.min(12, it.tier + 2), it.r * 2.2, 2.5, W.map.water === 0 || it.y === W.map.water ? '#e9fbff' : '#e6d8c2', 3); }
function startTile(t, e) { if (t.state) return; t.state = 1; t.e = e; t.t = 0; t.d = 1.05; G.eat.push(t); setBit(W.items.length + t.i * 12 + t.j); G.gone += TILE_VAL; for (const it of W.items) if (!it.state && Math.abs(it.x - t.x) <= TILE / 2 + 0.01 && Math.abs(it.z - t.z) <= TILE / 2 + 0.01) startEat(it, e, Math.random() * 0.15); puff(t.x, 1, t.z, 2.2, 6, 16, 7, t.body === 'sea' ? '#dff8ff' : '#dcc7a6', 6); if (e === G.me) shakeCam(0.45); }
function gulp(e, v, tier, tile) {
  e.eatT = 0.28; e.idle = 0; if (!tile) e.n++; e.view.sv -= Math.min(2.2, 0.6 + tier * 0.12); if (isSim(e)) gain(e, v); if (e.kind !== 'me') return;
  G.combo++; G.comboT = 1.5; G.bestCombo = Math.max(G.bestCombo, G.combo); if (G.charge < 1) { G.charge = Math.min(1, G.charge + 1 / 26); if (G.charge === 1) { sfx.ready(); $('zap').classList.add('ready'); } }
  sfx.pop(tier, G.combo); if (G.combo % (G.combo < 100 ? 25 : 100) === 0) pop(G.combo + ' combo!', e.x, e.R * 3, e.z, 'combo');
}
const names = L => [...new Set(W.items.filter(i => i.tier === L && !i.state).map(i => TYPES[i.type].n))];
function levelUp() { const e = G.me; e.happy = 1.4; sfx.grow(); navigator.vibrate?.(30); puff(e.x, e.R, e.z, e.R * 0.25, 20, e.R * 4, e.R * 1.5, '#ffffff'); const n = names(e.L).slice(0, 3), last = e.L === MAXL; banner('Size ' + e.L + (last ? '!' : ''), last ? 'You are HUGE. Eat the ground!' : n.length ? 'Now you can eat ' + n.join(', ') : 'Keep eating!'); }
let camShake = 0; const shakeCam = v => { if (!calm) camShake = Math.max(camShake, v); };
function zap() { const e = G?.me; if (mode !== 'play' || G.charge < 1 || G.end || e.dead) return; G.charge = 0; $('zap').classList.remove('ready'); sfx.zap(); e.view.mat.uniforms.uFlash.value = 1; if (!calm) { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } shakeCam(0.9);
  const S = e.R * 3.2 + 2, hits = near(e.x, e.z, S).filter(i => !i.state && i.tier <= e.L + 1).sort((a, b) => b.tier - a.tier); hits.forEach((it, i) => startEat(it, e, Math.min(0.5, i * 0.012)));
  const P = boltG.attributes.position, y0 = e.R * 2; let n = 0; const tg = hits.slice(0, 7); if (!tg.length) tg.push({ x: e.x + e.R, y: 0, z: e.z + e.R, h: 0 }); const w0 = e.R * 0.09 + 0.05; for (const t of tg) { let px = e.x, py = y0, pz = e.z; for (let k = 1; k <= 9; k++) { const f = k / 9, j = k < 9 ? e.R * 0.42 : 0, x = lerp(e.x, t.x, f) + (Math.random() - 0.5) * j, y = lerp(y0, t.y + Math.min(t.h, 2) * 0.5, f), z = lerp(e.z, t.z, f) + (Math.random() - 0.5) * j, w = w0 * (1.1 - f * 0.7); P.setXYZ(n++, px - w, py, pz); P.setXYZ(n++, px + w, py, pz); P.setXYZ(n++, x - w, y, z); P.setXYZ(n++, px + w, py, pz); P.setXYZ(n++, x + w, y, z); P.setXYZ(n++, x - w, y, z); px = x; py = y; pz = z; } } boltG.setDrawRange(0, n); P.needsUpdate = true; bolt.visible = true; bolt.userData.t = 0.28; }
function gust() { if (mode !== 'play' || G.gust > 0 || G.end || G.me.dead) return; const e = G.me; G.gust = 2.6; G.dash = 0.42; sfx.gust(); e.view.sv += 2.5; puff(e.x, e.R * 0.5, e.z, e.R * 0.2, 9, e.R * 2.4, 0.5, '#ffffff'); }
function near(x, z, S) { const out = [], c = v => Math.floor((v + HALF) / 6) + 50, a0 = c(x - S - 12), a1 = c(x + S + 12), b0 = c(z - S - 12), b1 = c(z + S + 12); for (let i = Math.max(50, a0); i <= Math.min(86, a1); i++) for (let j = Math.max(50, b0); j <= Math.min(86, b1); j++) { const a = W.grid.get(i * 1000 + j); if (a) for (const it of a) if (Math.hypot(it.x - x, it.z - z) < S + it.r * 0.4) out.push(it); } for (const it of W.movers) if (!it.state && Math.hypot(it.x - x, it.z - z) < S + it.r * 0.4) out.push(it); return out; }

/* ---------- one tornado, one moment ---------- */
function drive(e, dt) { // move towards (ax, az), slide along things that are too big, suck up the rest
  const me = e.kind === 'me', sp = (6.6 + e.R * 2.35) * (me ? (G.dash > 0 ? 2.7 : 1) : e.sp), k = 1 - Math.exp(-dt * (me && G.dash > 0 ? 14 : 7)); e.vx += (e.ax * sp - e.vx) * k; e.vz += (e.az * sp - e.vz) * k; e.x = clamp(e.x + e.vx * dt, -HALF + 1, HALF - 1); e.z = clamp(e.z + e.vz * dt, -HALF + 1, HALF - 1);
  const S = reach(e), lim = e.L; let any = false;
  for (const it of near(e.x, e.z, S)) { if (it.tier <= lim) { startEat(it, e); any = true; continue; } const dx = it.x - e.x, dz = it.z - e.z;
    if (!it.mv && it.h > e.R * 0.6 + 0.4) { const hx = it.hx * 0.82, hz = it.hz * 0.82, px = clamp(e.x, it.x - hx, it.x + hx), pz = clamp(e.z, it.z - hz, it.z + hz), ex = e.x - px, ez = e.z - pz, d = Math.hypot(ex, ez), rr = e.R * 0.55;
      if (d < rr) { if (d > 1e-4) { e.x = px + ex / d * rr; e.z = pz + ez / d * rr; const push = Math.hypot(e.ax, e.az) * sp * dt * 0.75; if (push && Math.abs(ez) > Math.abs(ex) && Math.abs(e.ax) < 0.35) e.x += Math.sign(e.x - it.x || 1) * push; else if (push && Math.abs(ex) >= Math.abs(ez) && Math.abs(e.az) < 0.35) e.z += Math.sign(e.z - it.z || 1) * push; } else if (hx - Math.abs(dx) < hz - Math.abs(dz)) e.x = it.x - Math.sign(dx || 1) * (hx + rr); else e.z = it.z - Math.sign(dz || 1) * (hz + rr); if (me && G.hintT < 0) { G.hintT = 3.2; sfx.big(); pop('Too big! Reach size ' + it.tier, e.x, e.R * 2.4, e.z, 'big'); } } }
    if (me) { it.shake = 0.25; G.shake.add(it); } }
  if (lim >= MAXL) for (const t of W.tiles) if (!t.state && Math.hypot(t.x - e.x, t.z - e.z) < S * 0.72 + 4) { startTile(t, e); any = true; }
  e.idle = any ? 0 : e.idle + dt;
}
function brain(e, dt) { // bots: run from bigger ones, chase smaller ones, otherwise go for the best food
  if ((e.think -= dt) > 0) return; e.think = 0.35 + Math.random() * 0.5; let fx = 0, fz = 0, run = false, prey = null, pd = e.R * 6 + 6;
  for (const o of G.ents) { if (o === e || o.dead) continue; const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz) || 1; if (beats(o, e)) { if (d < o.R * 2.1 + e.R * 2 + 3 && e.safe <= 0) { fx += dx / d / d; fz += dz / d / d; run = true; } } else if (beats(e, o) && o.safe <= 0 && d < pd && e.R > 2 && o.L > e.L - 4) { pd = d; prey = o; } }
  const go = (x, z) => { const d = Math.hypot(x, z) || 1; e.ax = x / d; e.az = z / d; };
  if (run) { if (Math.abs(e.x) > HALF - 8) fx -= Math.sign(e.x) * 0.2; if (Math.abs(e.z) > HALF - 8) fz -= Math.sign(e.z) * 0.2; return go(fx, fz); }
  if (e.idle > 2.2 && Math.random() < 0.55) { const a = Math.random() * 6.283; e.think = 0.9; return go(Math.cos(a), Math.sin(a)); }
  if (prey && G.t > 20 && (e.hunt = Math.max(0, (e.hunt ?? 3) - 1)) > 0) return go(prey.x + prey.vx * 0.3 - e.x, prey.z + prey.vz * 0.3 - e.z);
  if (!prey || Math.random() < 0.12) e.hunt = 4 + Math.random() * 3; let b = null, bs = -1; const S = e.R * 1.1; for (const it of W.items) if (!it.state && it.tier <= e.L) { const d = Math.hypot(it.x - e.x, it.z - e.z), s = it.val / (d + S * 2.5) ** 1.5 * (0.6 + Math.random() * 0.8); if (s > bs) { bs = s; b = it; } } if (e.L >= MAXL) for (const t of W.tiles) if (!t.state) { const d = Math.hypot(t.x - e.x, t.z - e.z), s = 200 / (d + S) ** 1.5 * (0.6 + Math.random() * 0.8); if (s > bs) { bs = s; b = t; } }
  if (b) go(b.x - e.x, b.z - e.z); else if (e.L < MAXL) gain(e, G.need[e.L] - e.xp + 0.1); // nothing left at this size: grow
}

function step(dt) {
  vt += dt;
  if (mode === 'play' && !G.end) {
    G.t += dt; G.idle = G.me.idle; G.gust -= dt; G.dash -= dt; G.hintT -= dt; if ((G.comboT -= dt) < 0) G.combo = 0;
    let ix = (key.ArrowRight || key.KeyD ? 1 : 0) - (key.ArrowLeft || key.KeyA ? 1 : 0), iz = (key.ArrowDown || key.KeyS ? 1 : 0) - (key.ArrowUp || key.KeyW ? 1 : 0); if (stick.on) { ix = stick.x; iz = stick.y; } const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } G.me.ax = ix; G.me.az = iz;
    netIn(dt);
    for (const e of G.ents) { e.safe -= dt; e.eatT -= dt; if (e.happy) e.happy = Math.max(0, e.happy - dt);
      if (e.dead) { e.dt += dt; if (isSim(e) && (e.dead -= dt) <= 0) { e.dead = 0; place(e); e.show = 0.3; e.view.sv += 5; if (e.kind === 'me') banner('Go!', 'Eat small things to grow back'); } continue; }
      if (isSim(e)) { if (e.kind === 'bot') brain(e, dt); drive(e, dt); if (e.kind === 'me' && e.L < MAXL && e.idle > 6 && !W.items.some(i => !i.state && i.tier <= e.L)) gain(e, G.need[e.L] - e.xp + 0.1); }
      else { e.tx += e.vx * dt; e.tz += e.vz * dt; const k = 1 - Math.exp(-dt * 10); e.x += (e.tx - e.x) * k; e.z += (e.tz - e.z) * k; } }
    for (const v of G.ents) { if (!isSim(v) || v.dead || v.safe > 0) continue; let k = null; for (const o of G.ents) if (o !== v && !o.dead && o.safe <= 0.5 && beats(o, v) && Math.hypot(o.x - v.x, o.z - v.z) < reach(o) * 0.6 && (!k || o.R > k.R)) k = o; if (k) { v.lt = Math.round(Math.max(8, v.xp * 0.35)); v.dc++; kill(v, k); v.xp = Math.max(v.xp * 0.65, comeback(v)); size(v); if (isSim(k)) gain(k, v.lt); } }
    if (G.tilesLeft < W.tiles.length) for (const it of W.movers) if (!it.state) { const t = W.getTile(it.x, it.z); if (!t || t.state) startEat(it, t?.e || closest(it)); }
    if (G.t >= LIMIT || (G.tilesLeft === 0 && !G.eat.length)) finish();
  }
  stepMovers(dt);
  if (G) {
    for (const it of G.shake) { it.shake -= dt; const o = it.shake > 0 && !it.state ? 1 : 0; if (!it.state && !it.mv) mat(it, it.x, it.y, it.z, o * Math.sin(vt * 38 + it.id) * 0.035, it.ry, o * Math.cos(vt * 41 + it.id) * 0.035, it.s); if (!o) G.shake.delete(it); }
    let n = 0;
    for (const it of G.eat) { it.t += dt; if (it.t < 0) { G.eat[n++] = it; continue; }
      const k = Math.min(1, it.t / it.d), tile = !!it.parts, e = it.e, hid = e.dead || !G.ents.includes(e);
      if (k >= 1) { it.state = 2; if (tile) { for (const p of it.parts) drop(p); G.tilesLeft--; } else drop(it); if (!hid || isSim(e)) gulp(e, tile ? TILE_VAL : it.val, tile ? 9 : it.tier, tile); if (!tile && it.tier > 2 && e.kind === 'me') puff(e.x, e.R * 1.9, e.z, e.R * 0.1, 3, e.R * 2, e.R, '#ffffff'); continue; }
      // ride the funnel: circle in, then spin up and out of sight at the top
      const ox = tile ? it.x : it.ex, oz = tile ? it.z : it.ez, oy = tile ? 0 : it.ey, rx = ox - e.x, rz = oz - e.z, d0 = Math.hypot(rx, rz), up = Math.pow(k, 1.6), h = up * 0.8, rr = lerp(d0, (prof(h) * 0.95 + 0.1) * e.show * (1 - Math.pow(k, 5)), Math.min(1, k * 1.9) ** 1.4), ang = Math.atan2(rx, rz) - Math.pow(k, 1.5) * (it.dirn || 5.5), x = e.x + Math.sin(ang) * rr, z = e.z + Math.cos(ang) * rr, y = oy + up * e.show * 2.05, sc = Math.max(0.02, 1 - Math.pow(k, 1.9) * 0.93);
      if (tile) placeTile(it, x, y, z, k * 0.9, k * 0.7, sc); else mat(it, x, y, z, k * it.spin * 0.35, it.er + k * it.spin, k * it.spin * 0.3, it.s * sc); G.eat[n++] = it; }
    G.eat.length = n;
  }
  stepParts(dt);
  for (const m of dirty) m.instanceMatrix.needsUpdate = true; dirty.clear();
}
const closest = it => { let b = G.me, bd = 1e9; for (const e of G.ents) if (!e.dead) { const d = Math.hypot(e.x - it.x, e.z - it.z) - e.R; if (d < bd) { bd = d; b = e; } } return b; };
const board = () => [...G.ents].sort((a, b) => b.xp - a.xp);
function finish() { G.end = 0.01; const e = G.me, all = board(), rank = all.indexOf(e) + 1, st = rank === 1 ? 3 : rank <= 3 ? 2 : 1, old = starSum(), hi = save.hi[mapKey] || 0, pts = Math.round(e.xp); save.stars[mapKey] = Math.max(save.stars[mapKey] || 0, st); const rec = pts > hi; if (rec) save.hi[mapKey] = pts; store(); if (rank === 1) { e.happy = 9; sfx.burp(); pop('BUUURP!', e.x, e.R * 3, e.z, 'combo'); } else sfx.ready(); puff(all[0].x, all[0].R, all[0].z, all[0].R * 0.4, 40, all[0].R * 4, all[0].R * 2, '#ffffff'); G.focus = all[0];
  const got = Object.values(LOOKS).filter(l => l.s > old && l.s <= starSum()); setTimeout(() => showEnd(st, rank, all, rec, got), TESTING ? 50 : 1900); }

/* ---------- real people ---------- */
const pcOf = p => int(p.presence.pc, 0, 100, 100), r1 = v => Math.round(v * 10) / 10;
let netT = 0, botSent = null;
function hostIsMe(reals) { return reals.every(p => { const j = num(p.presence.j, 0, 1e15, 1e15); return G.j < j || (G.j === j && net.me < p.peer); }); }
function netOut(dt) { if (!net.ns || (netT -= dt) > 0) return; netT = 0.1;
  if (!G || mode === 'menu') return net.send({ m: mapKey, ph: 'menu', b: null, bo: null });
  if (mode === 'pause') return net.send({ m: mapKey, ph: 'away', bo: null });
  const e = G.me; if (net.me) e.id = net.me; net.send({ m: mapKey, ph: 'play', r: G.r, j: G.j, t: Math.round(G.t), pc: Math.floor(G.gone / G.total * 100), x: r1(e.x), z: r1(e.z), vx: r1(e.vx), vz: r1(e.vz), xp: r1(e.xp), n: save.name, k: LOOK_KEYS.indexOf(e.look), dc: e.dc, by: e.by, lt: e.lt, dd: e.dead ? 1 : 0, sf: e.safe > 0 ? 1 : 0, ki: e.kills, ...(G.alone ? {} : { b: pack(G.bits), bo: G.host ? G.ents.filter(b => b.kind === 'bot').map(b => [int(+b.id.slice(1), 0, 9), r1(b.x), r1(b.z), r1(b.vx), r1(b.vz), Math.round(b.xp), b.dc, b.by, b.lt, b.name, LOOK_KEYS.indexOf(b.look), b.dead ? 1 : 0, b.safe > 0 ? 1 : 0, b.kills]) : null }) }); }
function setFar(e, x, z, vx, vz, xp, dc, by, lt, dd, sf, ki) { // news about a tornado that someone else controls
  e.tx = num(x, -HALF, HALF); e.tz = num(z, -HALF, HALF); e.vx = num(vx, -150, 150); e.vz = num(vz, -150, 150); e.kills = int(ki, 0, 999); const L = e.L; e.xp = num(xp, 0, 1e6); size(e); if (e.L > L) e.view.sv += 4; dc = int(dc, 0, 999);
  if (e.first) { e.first = false; e.dc = dc; e.x = e.tx; e.z = e.tz; e.show = e.R; e.dead = dd ? 1 : 0; e.dt = 9; } else if (dc > e.dc) { e.dc = dc; const k = typeof by === 'string' ? byId(by) : null; if (!e.dead) { kill(e, k); if (k && isSim(k)) gain(k, num(lt, 0, 5000)); } } else if (e.dead && !dd && e.dt > 0.8) { e.dead = 0; e.x = e.tx; e.z = e.tz; e.show = 0.3; } if (sf) e.safe = 0.3; }
function takeBits(u, quiet) { const nI = W.items.length; for (let b = 0; b < u.length; b++) { const d = u[b] & ~G.bits[b]; if (d) for (let k = 0; k < 8; k++) if (d >> k & 1) { const i = b * 8 + k; if (i < nI) { const it = W.items[i]; if (it.state) continue; if (quiet) { it.state = 2; drop(it); setBit(i); G.gone += it.val; if (it.cell !== undefined) { const a = W.grid.get(it.cell), q = a.indexOf(it); if (q >= 0) a.splice(q, 1); } } else startEat(it, closest(it)); } else { const n = i - nI, t = W.tiles.find(t => t.i * 12 + t.j === n); if (!t || t.state) continue; if (quiet) { t.state = 2; for (const p of t.parts) drop(p); setBit(i); G.gone += TILE_VAL; G.tilesLeft--; } else startTile(t, closest(t)); } } } }
function adopt(p) { // someone is already playing this map: jump into their round
  const s = p.presence, me = G.me, xp = me.xp, j = G.j; load(mapKey); W.used = true; newRun(); G.r = num(s.r, 0, 1e15); G.j = j; G.t = num(s.t, 0, LIMIT - 5); G.alone = false; for (const e of G.ents.slice()) if (e.kind === 'bot') unspawn(e, false); G.me.xp = Math.max(xp, bySafe(p)); size(G.me); G.me.show = G.me.R; const u = unpack(s.b, G.bits.length); if (u) takeBits(u, true); place(G.me, true); G.adopted = true; banner('Real player here!', NAMES[int(s.n, 0, NAMES.length - 1)] + ' is playing too'); }
const bySafe = p => num(p.presence.xp, 0, 1e6) * 0.35; // late joiners start with a bit of size
function netIn() {
  if (!net.ns) return; const here = net.playing(mapKey);
  if (G.t < 12 && !G.adopted) { const c = here.filter(p => num(p.presence.r, 0, 1e15, 1e15) < G.r && pcOf(p) < 55 && num(p.presence.t, 0, 999) < LIMIT - 60).sort((a, b) => a.presence.r - b.presence.r)[0]; if (c) return adopt(c); }
  const reals = here.filter(p => p.presence.r === G.r).slice(0, 9); G.alone = !reals.length; for (const p of reals) { const t = num(p.presence.t, 0, LIMIT); if (t > G.t + 1.5) G.t = t; } const was = G.host; G.host = hostIsMe(reals);
  for (const p of reals) { const s = p.presence; let e = byId(p.peer); if (!e) { const k = LOOK_KEYS[int(s.k, 0, LOOK_KEYS.length - 1)]; e = spawn('real', p.peer, { name: int(s.n, 0, NAMES.length - 1), look: k, first: true }); feed(NAMES[e.name] + ' joined. Real player!'); } if (e.seen !== s) { e.seen = s; setFar(e, s.x, s.z, s.vx, s.vz, s.xp, s.dc, s.by, s.lt, s.dd, s.sf, s.ki); if (s.b && s.b !== e.b) { e.b = s.b; const u = unpack(s.b, G.bits.length); if (u) takeBits(u); } } }
  for (const e of G.ents.slice()) if (e.kind === 'real' && !reals.some(p => p.peer === e.id)) { feed(NAMES[e.name] + ' left'); unspawn(e); }
  if (G.host) { if (!was) for (const e of G.ents) if (e.kind === 'far') { e.kind = 'bot'; e.sp = 0.8; if (e.dead) e.dead = 1; }
    const want = Math.max(0, PLAYERS - 1 - reals.length), bots = G.ents.filter(e => e.kind === 'bot'); if (bots.length > want) unspawn(bots.sort((a, b) => a.xp - b.xp)[0]); else if (bots.length < want && G.t < LIMIT - 40) { const xs = G.ents.map(e => e.xp).sort((a, b) => a - b); let i = 0; while (byId('b' + i)) i++; addBot(i, xs[xs.length >> 1] * 0.8); } }
  else { const h = reals.slice().sort((a, b) => num(a.presence.j, 0, 1e15) - num(b.presence.j, 0, 1e15) || (a.peer < b.peer ? -1 : 1))[0], bo = Array.isArray(h?.presence.bo) ? h.presence.bo.slice(0, 6).filter(Array.isArray) : null; if (bo && bo !== botSent) { botSent = bo; const ids = new Set(); for (const b of bo) { const id = 'b' + int(b[0], 0, 9); ids.add(id); let e = byId(id); if (e && e.kind === 'bot') { unspawn(e, false); e = null; } if (!e) e = spawn('far', id, { name: int(b[9], 0, NAMES.length - 1), look: LOOK_KEYS[int(b[10], 0, LOOK_KEYS.length - 1)], first: true }); setFar(e, b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[11], b[12], b[13]); } for (const e of G.ents.slice()) if ((e.kind === 'far' || e.kind === 'bot') && !ids.has(e.id)) unspawn(e, false); } }
}
net.onChange = () => { if (mode === 'menu') menuUI(); };

/* ---------- drawing a frame ---------- */
const camP = new THREE.Vector3(0, 60, 90), camT = new THREE.Vector3(); let shD = 0;
const HOME = { city: [-14, 26], beach: [0, 6], ocean: [0, 12] }, show1 = { x: 0, z: 0 }; let menuT = null;
function ground(x, z) { return mapKey === 'beach' && z > 46 ? -0.5 : mapKey === 'ocean' ? 0.4 : 0.3; }
function visuals(dt, snap) {
  U.uTime.value = vt; const menu = mode === 'menu'; let tx, ty, tz, d, pitch, yaw = 0, R, fx, fz, look = null;
  if (menu) { orbit += dt * (calm ? 0 : 0.07); if (!menuT) menuT = new Tornado(scene); if (menuT.k !== save.look) menuT.look(menuT.k = save.look, YOU); const [mx, mz] = HOME[mapKey]; R = 23; fx = mx; fz = mz; yaw = Math.sin(orbit) * 0.7; menuT.update(dt, { x: mx, y: 0.2, z: mz, R, vx: 0, vz: 0, p: 1, menu: true, yaw, S: R, gy: 0.3 }); tx = mx; ty = vh > vw ? 18 : 25; tz = mz; d = vh > vw ? 215 : 165; pitch = 0.42; if (vh <= 520 && vw > vh) { tx += Math.cos(yaw) * d * 0.27; tz -= Math.sin(yaw) * d * 0.27; } }
  else {
    if (menuT) { menuT.dispose(); menuT = null; } const me = G.me, w = G.end && G.focus ? G.focus : me.dead ? byId(me.by) || me : me; look = w;
    for (const e of G.ents) { e.show += (e.R - e.show) * (1 - Math.exp(-dt * 6)); let k = 1, x = e.x, z = e.z, y = 0, hide = false; if (e.dead) { const q = clamp(e.dt / 0.9, 0, 1), o = byId(e.by); if (o) { const a = q * 9, r = (1 - q) * Math.hypot(e.dx - o.x, e.dz - o.z), b = Math.atan2(e.dx - o.x, e.dz - o.z) + a; x = o.x + Math.sin(b) * r; z = o.z + Math.cos(b) * r; y = q * q * o.show * 1.6; } k = (1 - q * q) + 0.02; hide = q >= 1; }
      const scared = !e.dead && e.kind !== 'me' && beats(me, e) && Math.hypot(e.x - me.x, e.z - me.z) < me.R * 3.5; e.view.update(dt, { x, y: y + ground(x, z) - 0.25, z, k, R: e.show, vx: e.vx, vz: e.vz, p: e.p, S: reach(e) * e.show / e.R * (e.dead ? 0.001 : 1), eating: e.eatT > 0, happy: e.happy > 0, scared, ghost: !e.dead && e.safe > 0, hide, gy: ground(x, z) }); }
    R = w.show; fx = w.x; fz = w.z; tx = w.x + w.vx * 0.12; ty = R * 0.8; tz = w.z + w.vz * 0.12; d = 15 + R * 8.2; d *= vh > vw ? 1 + (1 - vw / vh) * 0.5 : 1; pitch = 0.9; if (G.end) { G.end += dt; d *= 1 - 0.25 * Math.min(1, G.end); pitch = 0.6; if (vw > vh) tx += R * 2; else { ty = -R * 0.9; d *= 1.15; } } }
  // helper arrow when nothing was eaten for a while
  let want = 0; if (mode === 'play' && G.me.idle > 3 && !G.end && !G.me.dead) { const C = G.me; let b = null, bd = 1e9; for (const it of W.items) if (!it.state && it.tier <= C.L) { const q = Math.hypot(it.x - C.x, it.z - C.z); if (q < bd) { bd = q; b = it; } } if (C.L >= MAXL) for (const t of W.tiles) if (!t.state) { const q = Math.hypot(t.x - C.x, t.z - C.z); if (q < bd) { bd = q; b = t; } } if (b) { want = 0.95; const a = Math.atan2(b.x - C.x, b.z - C.z), k = R * (2.0 + Math.sin(vt * 6) * 0.12); arrow.position.set(C.x + Math.sin(a) * k, 0.7, C.z + Math.cos(a) * k); arrow.rotation.set(-PI / 2, a + PI, 0, 'YXZ'); arrow.scale.setScalar(R * 0.5); } } arrow.material.opacity = lerp(arrow.material.opacity, want, 0.15); arrow.visible = arrow.material.opacity > 0.02;
  if (bolt.visible && (bolt.userData.t -= dt) < 0) bolt.visible = false; else if (bolt.visible) bolt.material.opacity = bolt.userData.t > 0.12 ? 1 : bolt.userData.t / 0.12;
  // camera
  const cp = Math.cos(pitch) * d, k = snap ? 1 : 1 - Math.exp(-dt * (menu ? 3 : G.me.dead ? 3 : 6)); V1.set(tx + Math.sin(yaw) * cp, ty + Math.sin(pitch) * d, tz + Math.cos(yaw) * cp); camP.lerp(V1, k); camT.lerp(V2.set(tx, ty, tz), k); cam.position.copy(camP); if (camShake > 0.01) { camShake *= Math.exp(-dt * 6); const q = camShake * R * 0.12; cam.position.x += Math.sin(vt * 71) * q; cam.position.y += Math.sin(vt * 83) * q; } cam.lookAt(camT); const D = camP.distanceTo(camT); cam.near = Math.max(0.3, D * 0.06); cam.far = D * 3 + 1500; cam.updateProjectionMatrix(); sky.position.copy(cam.position); scene.fog.near = D * 1.35 + 20; scene.fog.far = D * 4 + 520;
  U.uCloud.value.set(fx, R * 1.1, fz); U.uR.value = R; U.uCut.value = menu || look.L >= 10 ? 0 : 1;
  // sunlight follows the action
  const half = menu ? 135 : clamp(D * 0.82, 14, 140); if (Math.abs(half - shD) > shD * 0.06) { shD = half; const c = sun.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = 520; c.updateProjectionMatrix(); sun.shadow.normalBias = 0.02 + half * 0.0022; } const tex = shD * 2 / sun.shadow.mapSize.x * 4, sx = Math.round((menu ? 0 : fx) / tex) * tex, sz = Math.round((menu ? 0 : fz - D * 0.12) / tex) * tex; sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(U.uSun.value, 240);
  drift.rotation.y = vt * 0.004;
}

/* ---------- HUD ---------- */
const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const PERSON = '<svg viewBox="0 0 16 16" aria-label="real player"><circle cx="8" cy="4.5" r="3.4"/><path d="M1.500 15.500a6.500 6.500 0 0113 0z"/></svg>';
const rowHTML = (e, i) => `<li class="${e.kind === 'me' ? 'me' : ''}"><i style="--c:${e.kind === 'me' ? YOU : LOOKS[e.look].bot}">${i + 1}</i><b>${e.kind === 'me' ? 'You' : NAMES[e.name]}</b>${e.kind === 'real' ? PERSON : e.kind === 'me' ? '' : '<small>bot</small>'}<span>${Math.round(e.xp)}</span></li>`;
let hT = 0, bdS = ''; function hud(force) { if (!G) return; if (!force && (hT = (hT + 1) % 6)) return; const e = G.me; $('lv').textContent = e.L; $('bar').style.transform = `scaleX(${clamp(e.p, 0, 1)})`; $('pct').textContent = Math.min(100, Math.floor(G.gone / G.total * 100 + 1e-6)) + '%'; const left = Math.max(0, LIMIT - G.t); $('time').textContent = fmt(left); $('time').parentElement.classList.toggle('hot', left < 30); $('zap').style.setProperty('--f', G.charge); $('gust').style.setProperty('--f', clamp(1 - G.gust / 2.6, 0, 1)); $('gust').classList.toggle('ready', G.gust <= 0);
  const all = board(), mine = all.indexOf(e), top = vh < 480 ? 2 : 3; let h = all.slice(0, top).map(rowHTML).join(''); if (mine >= top) h += rowHTML(e, mine); if (h !== bdS) { bdS = h; $('board').innerHTML = h; } }
let bT; function banner(a, b) { const e = $('banner'); $('b1').textContent = a; $('b2').textContent = b; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(bT); bT = setTimeout(() => e.classList.remove('on'), 2400); }
let fdT; function feed(t) { const e = $('feed'); e.textContent = t; e.classList.add('on'); clearTimeout(fdT); fdT = setTimeout(() => e.classList.remove('on'), 2600); }
const pops = []; function pop(text, x, y, z, cls) { let e = pops.find(p => p.t > 0 && p.cls === cls) || pops.find(p => p.t <= 0); if (!e) { if (pops.length > 7) return; const el = document.createElement('div'); $('pops').append(el); pops.push(e = { el, t: 0 }); } e.el.textContent = text; e.el.className = 'pop ' + cls; Object.assign(e, { cls, t: 1.25, x, y, z }); }
function stepPops(dt) {
  for (const p of pops) { if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) { p.el.style.opacity = 0; continue; } V1.set(p.x, p.y, p.z).project(cam); const w = p.el.offsetWidth / 2 + 8, x = clamp((V1.x * 0.5 + 0.5) * vw, w, vw - w), y = clamp((-V1.y * 0.5 + 0.5) * vh - (1.25 - p.t) * 46, 90, vh - 60); p.el.style.opacity = Math.min(1, p.t * 3); p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${1 + Math.max(0, p.t - 1.1) * 2})`; }
  // name tags: green means you can eat it, red means run
  if (G && mode !== 'menu') for (const e of G.ents) { if (e.kind === 'me') continue; if (!e.tag) { e.tag = document.createElement('div'); e.tag.className = 'tag'; $('pops').append(e.tag); } V1.set(e.x, e.show * 2.75 + 0.3, e.z).project(cam); const x = (V1.x * 0.5 + 0.5) * vw, y = (-V1.y * 0.5 + 0.5) * vh, on = !e.dead && !G.end && V1.z < 1 && x > -40 && x < vw + 40 && y > 70 && y < vh + 20, c = beats(e, G.me) ? 'run' : beats(G.me, e) ? 'yum' : 'same', s = NAMES[e.name] + (c === 'run' ? ' - run!' : ''); if (e.tagS !== s + c) { e.tagS = s + c; e.tag.textContent = s; e.tag.className = 'tag ' + c; } e.tag.style.opacity = on ? 1 : 0; if (on) e.tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
}

/* ---------- menus ---------- */
const show = (id, on) => { $(id).hidden = !on; };
const starRow = n => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'got' : ''}"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>`).join('');
function menuUI() { for (const k in MAPS) { const b = $('m-' + k), n = net.playing(k).length; b.setAttribute('aria-pressed', k === mapKey); b.querySelector('.st').innerHTML = starRow(save.stars[k] || 0); const t = b.querySelector('.bt'); t.textContent = n ? n + ' playing now' : save.hi[k] ? 'Best ' + save.hi[k] : 'Not played yet'; t.classList.toggle('live', !!n); } $('play').textContent = 'Eat the ' + MAPS[mapKey].verb; $('snd').setAttribute('aria-pressed', save.sound); $('snd').title = $('snd').ariaLabel = save.sound ? 'Turn sound off' : 'Turn sound on'; }
function toMenu() { G?.ents.slice().forEach(e => unspawn(e, false)); mode = 'menu'; G = null; document.body.dataset.mode = 'menu'; $('banner').classList.remove('on'); $('feed').classList.remove('on'); for (const i of ['pause', 'end', 'looks', 'hud']) show(i, false); show('menu', true); load(mapKey); W.used = false; visuals(0.016, true); menuUI(); store(); }
function play() { snd.wake(); sfx.click(); if (W.used) load(mapKey); W.used = true; mode = 'play'; document.body.dataset.mode = 'play'; newRun(); for (const i of ['menu', 'pause', 'end', 'looks']) show(i, false); show('hud', true); $('zap').classList.toggle('ready', false); visuals(0.016, true); banner('Spin!', (matchMedia('(pointer:coarse)').matches ? 'Drag to move.' : 'Arrow keys or drag to move.') + ' Eat small things. Run from bigger tornadoes!'); }
function pause() { if (mode !== 'play' || G.end) return; mode = 'pause'; stick.on = false; $('stick').hidden = true; $('p-info').textContent = `Size ${G.me.L}, ${ORD[board().indexOf(G.me)]} place`; show('pause', true); $('resume').focus({ preventScroll: true }); netT = 0; netOut(1); }
function resume() { mode = 'play'; G.me.safe = Math.max(G.me.safe, 2); show('pause', false); snd.wake(); last = performance.now(); }
function showEnd(st, rank, all, rec, got) { if (!G) return; mode = 'end'; show('hud', false); show('end', true); const gone = G.tilesLeft === 0; $('e-title').textContent = rank === 1 ? 'You win!' : `${ORD[rank - 1]} place`; $('e-sub').textContent = gone ? `The whole ${MAPS[mapKey].verb} is gone.` : `${Math.floor(G.gone / G.total * 100)}% of the ${MAPS[mapKey].verb} is gone.`; $('e-stars').innerHTML = starRow(0); [...$('e-stars').children].forEach((s, i) => { if (i < st) setTimeout(() => { s.classList.add('got', 'bump'); sfx.star(i); }, 350 + i * 380); }); $('e-board').innerHTML = all.slice(0, 6).map(rowHTML).join('') + (rank > 6 ? rowHTML(G.me, rank - 1) : ''); $('e-n').textContent = G.me.n.toLocaleString('en'); $('e-k').textContent = G.me.kills; $('e-c').textContent = G.bestCombo; $('e-tip').textContent = got.length ? `New look unlocked: ${got.map(l => l.n).join(', ')}` : rec ? 'New best score!' : rank > 1 ? 'Win for 3 stars' : 'Champion!'; const ks = Object.keys(MAPS), nx = ks[(ks.indexOf(mapKey) + 1) % 3]; $('next').textContent = 'Eat the ' + MAPS[nx].verb; $('next').onclick = () => { load(nx); play(); }; }
function looksUI() { const s = starSum(); $('l-stars').textContent = `You have ${s} of 9 stars`; $('l-name').textContent = 'Name: ' + NAMES[save.name]; $('l-list').innerHTML = Object.entries(LOOKS).filter(([, l]) => l.s < 99).map(([k, l]) => `<button data-k="${k}" aria-pressed="${save.look === k}" ${s < l.s ? 'disabled' : ''}><i style="--a:${l.top};--b:${l.bot}" class="${l.rain ? 'rb' : ''}"></i><b>${l.n}</b><small>${s < l.s ? l.s + (l.s > 1 ? ' stars' : ' star') : save.look === k ? 'Wearing' : 'Wear'}</small></button>`).join(''); }
$('l-list').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; save.look = b.dataset.k; if (menuT) menuT.sv += 4; sfx.click(); store(); looksUI(); });
$('l-name').onclick = () => { save.name = (save.name + 1) % NAMES.length; sfx.click(); store(); looksUI(); };
for (const k in MAPS) $('m-' + k).onclick = () => { snd.wake(); sfx.click(); if (k !== mapKey) { load(k); visuals(0.016, true); } menuUI(); };
$('play').onclick = play; $('again').onclick = play; $('p-again').onclick = play; $('e-menu').onclick = $('p-menu').onclick = () => { snd.wake(); sfx.click(); toMenu(); }; $('resume').onclick = resume; $('pz').onclick = pause;
$('open-looks').onclick = () => { snd.wake(); sfx.click(); looksUI(); show('looks', true); document.body.dataset.mode = 'looks'; }; $('l-close').onclick = () => { sfx.click(); show('looks', false); document.body.dataset.mode = 'menu'; };
$('snd').onclick = $('p-snd').onclick = () => { save.sound = !save.sound; snd.wake(); snd.setSound(save.sound); store(); menuUI(); sndT(); }; const sndT = () => { $('p-snd').textContent = save.sound ? 'Sound: on' : 'Sound: off'; };
$('zap').addEventListener('pointerdown', e => { e.preventDefault(); zap(); }); $('gust').addEventListener('pointerdown', e => { e.preventDefault(); gust(); });
$('zap').addEventListener('click', e => { if (!e.detail) zap(); }); $('gust').addEventListener('click', e => { if (!e.detail) gust(); });

/* ---------- controls ---------- */
const cv = $('c');
cv.addEventListener('pointerdown', e => { snd.wake(); if (mode !== 'play') return; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } Object.assign(stick, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); const s = $('stick'); s.hidden = false; s.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; s.firstElementChild.style.transform = ''; });
cv.addEventListener('pointermove', e => { if (!stick.on || e.pointerId !== stick.id) return; let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy), m = 52; if (l > m * 1.7) { stick.ox += dx * (1 - m * 1.7 / l); stick.oy += dy * (1 - m * 1.7 / l); $('stick').style.transform = `translate(${stick.ox}px,${stick.oy}px)`; } if (l > m) { dx *= m / l; dy *= m / l; } stick.x = Math.abs(l) < 6 ? 0 : dx / m; stick.y = Math.abs(l) < 6 ? 0 : dy / m; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; });
const up = e => { if (e.pointerId === stick.id) { stick.on = false; stick.id = -1; $('stick').hidden = true; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; } if (mode !== 'play') return; key[e.code] = true; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) zap(); } if (e.code.startsWith('Shift') && !e.repeat) gust(); if (e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => { key[e.code] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.sleep(); net.send({ ph: 'away', bo: null }); } else { last = performance.now(); } });


/* ---------- loop ---------- */
let last = 0, fT = 0, fN = 0;
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0.001, 0.05);
  if (mode !== 'pause') { step(dt); visuals(dt); stepPops(dt); if (mode === 'play') hud(); snd.musicTick(); renderer.render(scene, cam); }
  netOut(raw); if (mode === 'play' && raw < 0.4) { fT += raw; if (++fN === 100) { const fps = fN / fT; fT = fN = 0; if (fps < 36 && qual < 3 && !TESTING) setQual(qual + 1); } }
}
if (!LOOKS[save.look] || starSum() < LOOKS[save.look].s) save.look = 'classic';
load(mapKey); snd.setSound(save.sound); sndT(); setQual(0); toMenu(); $('loading').remove(); last = performance.now(); requestAnimationFrame(frame); net.init();
if (TESTING) window.T = { get G() { return G; }, get W() { return W; }, get cam() { return cam; }, net, key, stick, step, visuals, play, load, toMenu, pause, resume, zap, gust, save, size, NAMES, board, menuUI, brain, set mode(v) { mode = v; }, get mode() { return mode; }, set vt(v) { vt = v; },
  render() { visuals(0.016, true); stepPops(0.001); hud(true); renderer.render(scene, cam); },
  setL(L, f = 0.3) { const e = G.me; e.xp = L < 10 ? G.need[L - 1] + (G.need[L] - G.need[L - 1]) * f : G.need[9] * 1.5; size(e); e.show = e.R; },
  auto(max, skill = 1, slow = 1) { const me = G.me, dt = 1 / 30, log = [], fake = { ...me }; let L = 1; while (!G.end && G.t < max) { if (!me.dead) { me.think = me.think || 0; const sx = me.kind; const th = me.think - dt; brain(me, dt); if (th <= 0) me.think *= slow; stick.on = true; stick.x = me.ax * skill; stick.y = me.az * skill; void sx; } step(dt); if (me.L > L) { L = me.L; log.push(L + '@' + Math.round(G.t)); } } stick.on = false; void fake; return { log: log.join(' '), t: Math.round(G.t), gone: Math.round(G.gone / G.total * 100), tiles: G.tilesLeft, rank: board().indexOf(me) + 1, me: Math.round(me.xp), dc: me.dc, all: board().map(e => (e.kind === 'me' ? '*' : '') + 'L' + e.L + ':' + Math.round(e.xp) + '/k' + e.kills + '/d' + e.dc).join(' ') }; } };
