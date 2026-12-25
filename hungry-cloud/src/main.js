import * as THREE from 'three';
import { TYPES } from './models.js';
import { World, MAPS, HALF, TILE, TILE_VAL, val } from './world.js';
import { U, cloudMat, waveJS } from './materials.js';
import * as snd from './audio.js';
const { sfx } = snd, $ = id => document.getElementById(id), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- saved progress ---------- */
const KEY = 'pedro-hungry-cloud-v1';
let save = { stars: {}, best: {}, look: 'classic', sound: true, run: null, eaten: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* first visit or private window */ }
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

/* ---------- the cloud ---------- */
const LOOKS = {
  classic: { n: 'Classic', s: 0, top: '#ffffff', bot: '#86b4ee' },
  santa: { n: 'Santa', s: 0, top: '#ffffff', bot: '#b9cdf0', hat: 'santa' },
  candy: { n: 'Cotton candy', s: 1, top: '#ffd3ea', bot: '#e58cc8', hat: 'bow' },
  storm: { n: 'Storm', s: 3, top: '#8f9bb8', bot: '#3d4566', brows: true },
  cool: { n: 'Cool', s: 5, top: '#d8fff0', bot: '#5cc7b0', hat: 'shades' },
  rainbow: { n: 'Rainbow', s: 7, top: '#ffffff', bot: '#b8a5ee', rain: 1 },
  king: { n: 'King', s: 9, top: '#fff0b0', bot: '#e8a93a', hat: 'crown' },
};
const cloud = new THREE.Group(), cMat = cloudMat(); scene.add(cloud);
{ // fluffy body from many overlapping puffs
  const P = [[0, 0, 0, 0.78], [0, 0.1, 0.3, 0.62]]; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + 0.2, front = Math.max(0, Math.sin(a)); P.push([Math.cos(a) * 0.86, -0.17 - r() * 0.08 - front * 0.15, Math.sin(a) * (0.72 - front * 0.18), 0.37 + r() * 0.1 - front * 0.07]); }
  for (let i = 0; i < 8; i++) { const a = PI + (i + 0.5) / 8 * PI; P.push([Math.cos(a) * 0.6, 0.42 + r() * 0.14, Math.sin(a) * 0.42, 0.36 + r() * 0.12]); }
  P.push([-0.3, 0.7, -0.06, 0.38], [0.3, 0.66, -0.1, 0.36], [0, 0.82, -0.2, 0.36], [0.72, 0.2, 0.18, 0.4], [-0.72, 0.22, 0.18, 0.4]);
  for (let i = 0; i < 20; i++) { const a = PI * 0.92 + r() * PI * 1.16; P.push([Math.cos(a) * 1.08, -0.25 + r() * 0.75, Math.sin(a) * 0.82, 0.14 + r() * 0.12]); }
  const pos = [], c = [], ph = [], ao = [], idx = []; for (const pf of P) { const [x, y, z, R] = pf; const g = new THREE.SphereGeometry(R, R > 0.3 ? 22 : 12, R > 0.3 ? 15 : 9), A = g.attributes.position, b = pos.length / 3, k = r(); for (let i = 0; i < A.count; i++) { pos.push(A.getX(i) + x, Math.max(A.getY(i) + y, -0.52 + (A.getY(i) + y) * 0.12), A.getZ(i) + z); c.push(x, y, z); ph.push(k); const n = pos.length; let m = 1; for (const o of P) if (o !== pf) m = Math.min(m, Math.hypot(pos[n - 3] - o[0], pos[n - 2] - o[1], pos[n - 1] - o[2]) - o[3]); ao.push(clamp(m / 0.2, 0, 1)); } for (const i of g.index.array) idx.push(i + b); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(ao, 1)); g.setAttribute('aP', new THREE.Float32BufferAttribute(ph, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, cMat); m.castShadow = true; m.frustumCulled = false; cloud.add(m);
}
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o }), add = (p, g, m, x, y, z, s) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (s) o.scale.set(...s); p.add(o); return o; };
const facePivot = new THREE.Group(), face = new THREE.Group(), eyes = [], hats = {}; facePivot.position.set(0, 0.1, 0.3); face.position.set(0, -0.1, -0.3); facePivot.scale.setScalar(1.055); facePivot.add(face); cloud.add(facePivot); let mouth, smile, brows;
{
  const ball = new THREE.SphereGeometry(1, 20, 14), dk = std('#1d2440', { roughness: 0.15 }), wh = new THREE.MeshBasicMaterial({ color: '#fff' }), pk = new THREE.MeshBasicMaterial({ color: '#ff9fb4', transparent: true, opacity: 0.75, depthWrite: false });
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.23, 0.12, 0.875); e.rotation.y = s * 0.3; add(e, ball, dk, 0, 0, 0, [0.085, 0.125, 0.05]); add(e, ball, wh, 0.025, 0.05, 0.043, [0.032, 0.04, 0.014]); add(e, ball, wh, -0.025, -0.045, 0.043, [0.015, 0.018, 0.01]); face.add(e); eyes.push(e); const ck = add(face, new THREE.CircleGeometry(0.085, 18), pk, s * 0.4, -0.05, 0.775, [1.1, 0.7, 1]); ck.rotation.y = s * 0.72; ck.rotation.x = 0.2; }
  mouth = new THREE.Group(); mouth.position.set(0, -0.1, 0.915); mouth.rotation.x = 0.25; add(mouth, ball, new THREE.MeshBasicMaterial({ color: '#7a1f3d' }), 0, 0, 0, [0.13, 0.13, 0.035]); add(mouth, ball, new THREE.MeshBasicMaterial({ color: '#ff7d93' }), 0, -0.055, 0.02, [0.08, 0.055, 0.026]); face.add(mouth);
  smile = add(face, new THREE.TorusGeometry(0.085, 0.017, 8, 18, PI), dk, 0, -0.05, 0.915); smile.rotation.z = PI;
  brows = new THREE.Group(); for (const s of [-1, 1]) add(brows, new THREE.BoxGeometry(0.2, 0.045, 0.04), dk, s * 0.235, 0.3, 0.865).rotation.z = s * 0.38; face.add(brows);
  const H = (n, f) => { const g = new THREE.Group(); f(g); hats[n] = g; cloud.add(g); };
  H('santa', g => { const red = std('#d92f36', { roughness: 0.8 }), w = std('#ffffff', { roughness: 0.95 }); let x = 0, y = 0, a = 0; for (let i = 0; i < 6; i++) { const r = 0.36 * (1 - i / 6.6); const c = add(g, new THREE.CylinderGeometry(r * 0.82, r, 0.17, 18), red, x, y + 0.08, 0); c.rotation.z = -a; a += 0.2; x += Math.sin(a) * 0.14; y += Math.cos(a) * 0.14; } add(g, ball, w, x + 0.05, y - 0.02, 0, [0.12, 0.12, 0.12]); const t = add(g, new THREE.TorusGeometry(0.36, 0.095, 10, 24), w, 0, 0, 0); t.rotation.x = PI / 2; g.position.set(0.08, 1.06, -0.08); g.rotation.set(0.1, 0, -0.16); });
  H('bow', g => { const m = std('#ff4f8b'); for (const s of [-1, 1]) { const c = add(g, new THREE.ConeGeometry(0.2, 0.34, 16), m, s * 0.18, 0, 0, [1, 1, 0.55]); c.rotation.z = s * PI / 2; } add(g, ball, m, 0, 0, 0, [0.1, 0.1, 0.1]); g.position.set(0.42, 1.0, 0.12); g.rotation.z = -0.4; });
  H('shades', g => { const m = std('#14161f', { roughness: 0.08, metalness: 0.3 }); for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.17, 0.15, 0.05, 24), m, s * 0.215, 0, 0, [1, 1, 0.8]).rotation.x = PI / 2; add(g, new THREE.BoxGeometry(0.72, 0.04, 0.04), m, 0, 0.075, 0); });
  H('crown', g => { const m = std('#ffc62e', { roughness: 0.22, metalness: 0.75 }), j = std('#e8395a', { roughness: 0.1 }); add(g, new THREE.CylinderGeometry(0.36, 0.32, 0.18, 24, 1, true), Object.assign(m, { side: THREE.DoubleSide }), 0, 0, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(g, new THREE.ConeGeometry(0.1, 0.24, 8), m, Math.sin(a) * 0.35, 0.2, Math.cos(a) * 0.35); add(g, ball, j, Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36, [0.045, 0.045, 0.045]); } g.position.set(0, 1.18, -0.1); g.rotation.set(0.12, 0, -0.08); });
}
function wear(k) { const L = LOOKS[k] || LOOKS.classic; cMat.uniforms.uTop.value.set(L.top); cMat.uniforms.uBot.value.set(L.bot); cMat.uniforms.uRain.value = L.rain || 0; for (const h in hats) hats[h].visible = h === L.hat; brows.visible = !!L.brows; if (hats.shades.parent !== face) face.add(hats.shades), hats.shades.position.set(0, 0.12, 0.96); }

/* suction swirl under the cloud, ring on the ground, helper arrow, lightning */
const swirl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1, 1, 40, 8, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uA: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; uniform float uTime,uA; void main(){ float a=vUv.x*6.2832; float s=sin(a*3.+vUv.y*7.-uTime*9.)*.5+.5; float s2=sin(a*5.+vUv.y*11.-uTime*13.)*.5+.5; float k=smoothstep(.55,1.,s)*.5+smoothstep(.75,1.,s2)*.35; k*=smoothstep(0.,.25,vUv.y)*smoothstep(1.,.6,vUv.y); gl_FragColor=vec4(1.,1.,1.,(k+.05)*.55*uA); }' })); scene.add(swirl); swirl.renderOrder = 3;
const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), ringO = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 64), ringM); ringO.rotation.x = -PI / 2; ringO.renderOrder = 2; scene.add(ringO);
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
const MAXL = 10, radius = L => 1.1 * Math.pow(1.36, L - 1), FRAC = [0, 0.035, 0.07, 0.11, 0.18, 0.28, 0.4, 0.52, 0.64, 0.74];
const STAR_T = { city: [270, 420], beach: [270, 420], ocean: [240, 390] };
let W = null, mapKey = MAPS[save.last] ? save.last : 'city', mode = 'menu', G = null, time = 0, orbit = 0.4;
const key = {}, stick = { on: false, x: 0, y: 0, id: -1, ox: 0, oy: 0 };
const C = { x: 0, y: 8, z: 0, vx: 0, vz: 0, R: 1.1, show: 1.1, sq: 0, sv: 0, chew: 0, blink: 2, tilt: 0 };

function load(k) {
  W?.dispose(); mapKey = k; W = new World(k); scene.add(W.group); setMood(W.map); snd.tune(k); save.last = k;
  for (const it of W.items) mat(it, it.x, it.y, it.z, 0, it.ry, 0, it.s);
  for (const t of W.tiles) placeTile(t, t.x, 0, t.z, 0, 0, 1);
  stepMovers(0);
}
function placeTile(t, x, y, z, rx, rz, s) { for (const p of t.parts) { const r = p.mesh.role, w = W.map.water ?? 0, oy = r === 'top' ? 0 : r === 'water' ? w : t.top === 'shore' ? -2.3 : t.body === 'sea' ? w : 0; mat(p, x, y + oy * s, z, rx, r === 'top' ? t.rot : 0, rz, s, r === 'body' ? s * t.deep : s); } }
function newRun(resume) {
  G = { L: 1, xp: 0, eaten: 0, n: 0, t: 0, combo: 0, comboT: 0, bestCombo: 0, charge: 0, gust: 0, dash: 0, idle: 0, hintT: 0, eat: [], shake: new Set(), tilesLeft: W.tiles.length, saveT: 0, need: [0], cum: 0, end: 0, foods: {} };
  let c = 0; for (let L = 1; L < MAXL; L++) { c += W.byTier[L]; G.need[L] = Math.max(G.need[L - 1] * 1.05 + 1, c * FRAC[L]); }
  const s = W.map.start; Object.assign(C, { x: s[0], z: s[1], vx: 0, vz: 0, R: radius(1), show: radius(1), sq: 0, sv: 0 });
  if (resume) { const r = save.run; G.t = r.t; G.xp = r.xp; G.L = r.L; G.n = r.n; G.bestCombo = r.c || 0; C.x = r.x; C.z = r.z; C.R = C.show = radius(G.L); const bits = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), a = bits(r.a), b = bits(r.b); for (const it of W.items) if (a[it.id >> 3] >> (it.id & 7) & 1) { it.state = 2; drop(it); G.eaten += it.val; } W.tiles.forEach((t, i) => { if (b[i >> 3] >> (i & 7) & 1) { t.state = 2; for (const p of t.parts) drop(p); G.eaten += TILE_VAL; G.tilesLeft--; } }); }
  hud(true);
}
function saveRun() { if (!G || mode === 'menu' || G.end) return; const a = new Uint8Array((W.items.length >> 3) + 1), b = new Uint8Array((W.tiles.length >> 3) + 1); for (const it of W.items) if (it.state) a[it.id >> 3] |= 1 << (it.id & 7); W.tiles.forEach((t, i) => { if (t.state) b[i >> 3] |= 1 << (i & 7); }); const s = u => btoa(String.fromCharCode(...u)); if (G.n > 5) save.run = { m: mapKey, t: G.t, xp: G.xp, L: G.L, n: G.n, c: G.bestCombo, x: C.x, z: C.z, a: s(a), b: s(b), v: W.items.length }; store(); }

/* ---------- things that move ---------- */
const light = () => { const p = time % 16; return p < 6.5 ? 'x' : p < 8 ? '' : p < 14.5 ? 'z' : ''; };
function stepMovers(dt) {
  const go = light();
  for (const lane of W.lanes) for (const c of lane) { if (c.state) continue; const m = c.mv, half = c.ax === 'x' ? c.hx : c.hz; let want = m.vm;
    const L = Math.max(c.hz, c.hx); if (!m.nolight) { const nx = (Math.floor((m.p + L + 4.6) / 36) + 0) * 36 - 0, line = Math.ceil((m.p + L) / 36) * 36 - 5.6, gap = line - (m.p + L); if (gap > -0.6 && gap < 4.5 && line < 200 && line > 10 && go !== m.ax) want = 0; void nx; void half; }
    for (const o of lane) if (o !== c && !o.state) { let d = o.mv.p - m.p; if (d < 0) d += 216; const g = d - L - Math.max(o.hz, o.hx); if (g < 5) want = Math.min(want, Math.max(0, (g - 1.6) * 2)); }
    m.v += clamp(want - m.v, -26 * dt, 9 * dt); m.p = (m.p + m.v * dt) % 216;
    const u = m.d > 0 ? m.p - HALF : HALF - m.p, e = clamp((HALF - Math.abs(u) - 0.5) / 5, 0.01, 1); c.x = m.ax === 'x' ? u : m.o; c.z = m.ax === 'x' ? m.o : u; c.cry = m.ax === 'x' ? m.d * PI / 2 : m.d > 0 ? 0 : PI; c.ry = c.cry; mat(c, c.x, c.y, c.z, 0, c.ry, 0, c.s * e); }
  for (const it of W.movers) { if (it.state) continue; const m = it.mv; if (m.k === 'car') continue; const t = time * m.v + m.ph;
    if (m.k === 'walk') { const T = m.a * 4, u = ((t % T) + T) % T, f = u < T / 2, p = f ? u - m.a : m.a * 3 - u; it.x = m.ax === 'x' ? m.c + p : m.o; it.z = m.ax === 'x' ? m.o : m.c + p; const d = (f ? 1 : -1) * Math.sign(m.v); it.ry = m.ax === 'x' ? d * PI / 2 : d > 0 ? 0 : PI; mat(it, it.x, it.y + Math.abs(Math.sin(time * 9 + m.ph)) * 0.1, it.z, 0, it.ry, Math.sin(time * 9 + m.ph) * 0.07, it.s); }
    else if (m.k === 'wander') { it.x = m.x + Math.sin(t) * m.a; it.z = m.z + Math.sin(t * 0.7 + 1) * m.a * 0.4; mat(it, it.x, it.y, it.z, 0, Math.sin(time * 14 + m.ph) * 0.12, 0, it.s); }
    else if (m.k === 'circle') { it.x = clamp(m.x + Math.cos(t) * m.a, -HALF + 3, HALF - 3); it.z = clamp(m.z + Math.sin(t) * m.a, -HALF + 3, HALF - 3); it.ry = -t; mat(it, it.x, it.y, it.z, 0, -t, m.v > 0.3 ? 0.18 : 0.05, it.s); }
    else if (m.k === 'jump') { const u = (t % 2) / 2, cyc = Math.floor(t / 2), dir = m.dir + cyc * 2.1, big = it.tier > 2, k = u * 2 - 1, up = (1 - k * k) * m.a - (big ? 1.6 : 0.5); it.x = clamp(m.x + Math.sin(dir) * k * m.a * 0.9, -HALF + 2, HALF - 2); it.z = clamp(m.z + Math.cos(dir) * k * m.a * 0.9, -HALF + 2, HALF - 2); if (up > -0.3 || u < 0.04) mat(it, it.x, it.y + Math.max(up, -1.2), it.z, k * 0.95, dir, 0, it.s); } }
}

/* ---------- eating ---------- */
function reach() { return C.R * 1.12; }
function startEat(it, delay = 0) { if (it.state) return; it.state = 1; it.t = -delay; it.d = 0.42 + it.tier * 0.055; it.ex = it.x; it.ez = it.z; it.ey = it.y; it.er = it.ry; it.spin = (Math.random() - 0.5) * 7; G.eat.push(it); G.shake.delete(it); if (it.cell !== undefined) { const a = W.grid.get(it.cell), i = a.indexOf(it); if (i >= 0) a.splice(i, 1); } if (it.tier > 4) puff(it.x, it.y + 0.5, it.z, 0.12 * it.r + 0.25, Math.min(12, it.tier + 2), it.r * 2.2, 2.5, MAPS[mapKey].water === 0 || it.y === W.map.water ? '#e9fbff' : '#e6d8c2', 3); }
function startTile(t) { if (t.state) return; t.state = 1; t.t = 0; t.d = 0.95; G.eat.push(t); for (const it of W.items) if (!it.state && Math.abs(it.x - t.x) <= TILE / 2 + 0.01 && Math.abs(it.z - t.z) <= TILE / 2 + 0.01) startEat(it, Math.random() * 0.15); puff(t.x, 1, t.z, 2.2, 8, 16, 7, t.body === 'sea' ? '#dff8ff' : '#dcc7a6', 6); shakeCam(0.5); }
function gulp(v, tier) {
  G.eaten += v; G.xp += v; G.combo++; G.comboT = 1.5; G.bestCombo = Math.max(G.bestCombo, G.combo); G.idle = 0; C.sv -= Math.min(2.4, 0.7 + tier * 0.12); C.chew = 0.28; if (G.charge < 1) { G.charge = Math.min(1, G.charge + 1 / 26); if (G.charge === 1) { sfx.ready(); $('zap').classList.add('ready'); } }
  sfx.pop(tier, G.combo);
  if (G.combo && G.combo % (G.combo < 100 ? 25 : 100) === 0) pop(G.combo + ' combo!', C.x, C.y + C.show * 1.5, C.z, 'combo');
  while (G.L < MAXL && G.xp >= G.need[G.L]) levelUp();
}
const names = L => [...new Set(W.items.filter(i => i.tier === L && !i.state).map(i => TYPES[i.type].n))];
function levelUp() { G.L++; C.R = radius(G.L); C.sv += 5; C.happy = 1.4; sfx.grow(); navigator.vibrate?.(30); puff(C.x, C.y, C.z, C.R * 0.28, 22, C.R * 4.5, C.R * 1.5, '#ffffff'); const n = names(G.L).slice(0, 3), last = G.L === MAXL; banner('Size ' + G.L + (last ? '!' : ''), last ? 'You are HUGE. Eat the ground!' : n.length ? 'Now you can eat ' + n.join(', ') : 'Keep eating!'); }
let camShake = 0; const shakeCam = v => { if (!calm) camShake = Math.max(camShake, v); };
function zap() { if (mode !== 'play' || G.charge < 1 || G.end) return; G.charge = 0; $('zap').classList.remove('ready'); sfx.zap(); cMat.uniforms.uFlash.value = 1; if (!calm) { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } shakeCam(0.9);
  const S = C.R * 3.2 + 2, hits = near(S).filter(i => !i.state && i.tier <= G.L + 1).sort((a, b) => b.tier - a.tier); hits.forEach((it, i) => startEat(it, Math.min(0.5, i * 0.012)));
  const P = boltG.attributes.position; let n = 0; const tg = hits.slice(0, 7); if (!tg.length) tg.push({ x: C.x, y: 0, z: C.z, h: 0 }); const w0 = C.R * 0.1 + 0.05; for (const t of tg) { let px = C.x, py = C.y - C.R * 0.4, pz = C.z; for (let k = 1; k <= 9; k++) { const f = k / 9, j = k < 9 ? C.R * 0.42 : 0, x = lerp(C.x, t.x, f) + (Math.random() - 0.5) * j, y = lerp(C.y - C.R * 0.4, t.y + Math.min(t.h, 2) * 0.5, f), z = lerp(C.z, t.z, f) + (Math.random() - 0.5) * j, w = w0 * (1.1 - f * 0.7); P.setXYZ(n++, px - w, py, pz); P.setXYZ(n++, px + w, py, pz); P.setXYZ(n++, x - w, y, z); P.setXYZ(n++, px + w, py, pz); P.setXYZ(n++, x + w, y, z); P.setXYZ(n++, x - w, y, z); px = x; py = y; pz = z; } } boltG.setDrawRange(0, n); P.needsUpdate = true; bolt.visible = true; bolt.userData.t = 0.28; }
function gust() { if (mode !== 'play' || G.gust > 0 || G.end) return; G.gust = 2.6; G.dash = 0.42; sfx.gust(); C.sv += 2.5; puff(C.x, C.y, C.z, C.R * 0.22, 9, C.R * 2.4, 0.5, '#ffffff'); }
function near(S) { const out = [], a0 = Math.floor((C.x - S - 12 + HALF) / 6) + 50, a1 = Math.floor((C.x + S + 12 + HALF) / 6) + 50, b0 = Math.floor((C.z - S - 12 + HALF) / 6) + 50, b1 = Math.floor((C.z + S + 12 + HALF) / 6) + 50; for (let i = Math.max(50, a0); i <= Math.min(86, a1); i++) for (let j = Math.max(50, b0); j <= Math.min(86, b1); j++) { const a = W.grid.get(i * 1000 + j); if (a) for (const it of a) if (Math.hypot(it.x - C.x, it.z - C.z) < S + it.r * 0.4) out.push(it); } for (const it of W.movers) if (!it.state && Math.hypot(it.x - C.x, it.z - C.z) < S + it.r * 0.4) out.push(it); return out; }

function step(dt) {
  time += dt; stepMovers(dt);
  if (mode === 'play' && !G.end) {
    G.t += dt; G.idle += dt; G.gust -= dt; G.dash -= dt; G.hintT -= dt; if ((G.comboT -= dt) < 0) G.combo = 0; if ((G.saveT += dt) > 6) { G.saveT = 0; saveRun(); }
    let ix = (key.ArrowRight || key.KeyD ? 1 : 0) - (key.ArrowLeft || key.KeyA ? 1 : 0), iz = (key.ArrowDown || key.KeyS ? 1 : 0) - (key.ArrowUp || key.KeyW ? 1 : 0); if (stick.on) { ix = stick.x; iz = stick.y; } const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
    const sp = (6.6 + C.R * 2.35) * (G.dash > 0 ? 2.7 : 1), k = 1 - Math.exp(-dt * (G.dash > 0 ? 14 : 7)); C.vx += (ix * sp - C.vx) * k; C.vz += (iz * sp - C.vz) * k; C.x = clamp(C.x + C.vx * dt, -HALF + 1, HALF - 1); C.z = clamp(C.z + C.vz * dt, -HALF + 1, HALF - 1);
    const S = reach(), lim = G.L, close = near(S);
    for (const it of close) { const dx = it.x - C.x, dz = it.z - C.z;
      if (it.tier <= lim) { startEat(it); continue; }
      if (!it.mv && it.h > C.R * 0.95 + 0.4 && it.tier > lim) { // solid: slide along things that are too big
        const hx = it.hx * 0.82, hz = it.hz * 0.82, px = clamp(C.x, it.x - hx, it.x + hx), pz = clamp(C.z, it.z - hz, it.z + hz), ex = C.x - px, ez = C.z - pz, d = Math.hypot(ex, ez), rr = C.R * 0.6;
        if (d < rr) { if (d > 1e-4) { C.x = px + ex / d * rr; C.z = pz + ez / d * rr; const push = Math.hypot(ix, iz) * sp * dt * 0.75; if (push && Math.abs(ez) > Math.abs(ex) && Math.abs(ix) < 0.35) C.x += Math.sign(C.x - it.x || 1) * push; else if (push && Math.abs(ex) >= Math.abs(ez) && Math.abs(iz) < 0.35) C.z += Math.sign(C.z - it.z || 1) * push; } else if (hx - Math.abs(dx) < hz - Math.abs(dz)) C.x = it.x - Math.sign(dx || 1) * (hx + rr); else C.z = it.z - Math.sign(dz || 1) * (hz + rr); if (G.hintT < 0) { G.hintT = 3.2; sfx.big(); pop('Too big! Reach size ' + it.tier, C.x, C.y + C.R * 1.3, C.z, 'big'); } } }
      it.shake = 0.25; G.shake.add(it); }
    if (G.L >= MAXL) { for (const t of W.tiles) if (!t.state && Math.hypot(t.x - C.x, t.z - C.z) < S * 0.72 + 4) startTile(t); if (G.tilesLeft < W.tiles.length) for (const it of W.movers) if (!it.state) { const t = W.getTile(it.x, it.z); if (!t || t.state) startEat(it); } }
    if (G.tilesLeft === 0 && !G.eat.length) finish();
  }
  if (G) {
    for (const it of G.shake) { it.shake -= dt; const o = it.shake > 0 && !it.state ? 1 : 0; if (!it.state && !it.mv) mat(it, it.x, it.y, it.z, o * Math.sin(time * 38 + it.id) * 0.035, it.ry, o * Math.cos(time * 41 + it.id) * 0.035, it.s); if (!o) G.shake.delete(it); }
    let n = 0; const ty = C.y - C.show * 0.25;
    for (const it of G.eat) { it.t += dt; if (it.t < 0) { G.eat[n++] = it; continue; }
      const k = Math.min(1, it.t / it.d), tile = !!it.parts;
      if (k >= 1) { it.state = 2; if (tile) { for (const p of it.parts) drop(p); G.tilesLeft--; gulp(TILE_VAL, 9); } else { drop(it); G.n++; gulp(it.val, it.tier); if (it.tier > 2) puff(C.x, ty, C.z, C.R * 0.1, 3, C.R * 2, C.R, '#ffffff'); } continue; }
      const ox = tile ? it.x : it.ex, oz = tile ? it.z : it.ez, oy = tile ? 0 : it.ey, e = k * k * (3 - 2 * k), ang = k * k * 4.2, rx = ox - C.x, rz = oz - C.z, r = 1 - e, ca = Math.cos(ang), sa = Math.sin(ang), x = C.x + (rx * ca - rz * sa) * r, z = C.z + (rx * sa + rz * ca) * r, y = lerp(oy, ty, Math.pow(k, 1.7)), sc = Math.max(0.02, 1 - Math.pow(k, 2.2) * 0.96);
      if (tile) placeTile(it, x, y, z, k * 0.9, k * 0.7, sc); else mat(it, x, y, z, k * it.spin * 0.35, it.er + k * it.spin, k * it.spin * 0.3, it.s * sc); G.eat[n++] = it; }
    G.eat.length = n;
  }
  stepParts(dt);
  for (const m of dirty) m.instanceMatrix.needsUpdate = true; dirty.clear();
}
function finish() { G.end = 0.01; const [a, b] = STAR_T[mapKey], st = G.t <= a ? 3 : G.t <= b ? 2 : 1, old = starSum(), best = save.best[mapKey]; save.stars[mapKey] = Math.max(save.stars[mapKey] || 0, st); const rec = !best || G.t < best; if (rec) save.best[mapKey] = Math.round(G.t * 10) / 10; save.run = null; save.eaten += G.n; store(); C.happy = 9; sfx.burp(); pop('BUUURP!', C.x, C.y + C.R * 1.3, C.z, 'combo'); puff(C.x, C.y, C.z, C.R * 0.4, 40, C.R * 4, C.R * 2, '#ffffff');
  const got = Object.values(LOOKS).filter(l => l.s > old && l.s <= starSum()); setTimeout(() => showEnd(st, rec, got), TESTING ? 50 : 1900); }

/* ---------- drawing a frame ---------- */
const camP = new THREE.Vector3(0, 60, 90), camT = new THREE.Vector3(); let shD = 0;
function visuals(dt, snap) {
  U.uTime.value = time; const menu = mode === 'menu';
  let tx, ty, tz, d, pitch, yaw = 0, R;
  if (menu) { orbit += dt * (calm ? 0 : 0.07); R = 15; C.R = R; C.show += (R - C.show) * (snap ? 1 : 0.1); C.x = C.z = 0; C.y = (mapKey === 'city' ? 52 : 40) + Math.sin(time * 1.1) * 1.4; tx = 0; ty = C.y * 0.42 - (vh > vw ? 6 : 0); tz = 0; d = vh > vw ? 235 : 178; pitch = 0.42; yaw = Math.sin(orbit) * 0.75; if (vh <= 520 && vw > vh) { tx += Math.cos(yaw) * d * 0.27; tz -= Math.sin(yaw) * d * 0.27; } }
  else { C.show += (C.R - C.show) * (snap ? 1 : 1 - Math.exp(-dt * 5)); R = C.show; const base = (W.map.water !== undefined && C.z > 40 && mapKey === 'beach' ? -0.6 : 0); C.y = base + R * 1.5 + 0.55 + Math.sin(time * 2.1) * R * 0.05; tx = C.x + C.vx * 0.12; ty = R * 0.75; tz = C.z + C.vz * 0.12; d = 13 + R * 7.4; d *= vh > vw ? 1 + (1 - vw / vh) * 0.5 : 1; pitch = 0.9; if (G.end) { G.end += dt; d *= 1 - 0.3 * Math.min(1, G.end); pitch = 0.62; if (vw > vh) tx += R * 2.1; else ty = C.y - R * 1.9; if (vw <= vh) d *= 1.15; } }
  // squash and stretch spring
  C.sv += (-C.sq * 190 - C.sv * 13) * dt; C.sq = clamp(C.sq + C.sv * dt, -0.32, 0.4); const sp = Math.hypot(C.vx, C.vz), st = menu ? 0 : Math.min(0.16, sp * 0.006 / Math.max(1, R * 0.4));
  cloud.position.set(C.x, C.y, C.z); cloud.scale.set(R * (1 - C.sq * 0.45), R * (1 + C.sq * 0.8), R * (1 - C.sq * 0.45)); C.tilt = lerp(C.tilt, menu ? 0 : -C.vx * 0.012 / Math.max(1, R * 0.28), 0.12); cloud.rotation.set(menu ? 0.02 : -0.32 + clamp(C.vz * 0.006, -0.1, 0.1), menu ? yaw : clamp(C.vx * 0.015 / Math.max(1, R * 0.3), -0.28, 0.28), C.tilt); cMat.uniforms.uWob.value = Math.min(1, Math.abs(C.sv) * 0.12 + st);
  cMat.uniforms.uFlash.value *= Math.exp(-dt * 7);
  // face
  C.chew -= dt; C.happy = (C.happy || 0) - dt; C.blink -= dt; if (C.blink < -0.13) C.blink = 1.6 + Math.random() * 3; const eating = !menu && (C.chew > 0 || G?.eat.length > 0), op = eating ? 0.75 + 0.45 * Math.abs(Math.sin(time * 15)) : C.happy > 0 || menu ? 0.9 : 0; mouth.visible = op > 0; smile.visible = !op; mouth.scale.set(1.0 + (eating ? 0.1 : 0.15), op, 1); for (const e of eyes) { e.scale.y = C.blink < 0 ? 0.12 : C.happy > 0 && !menu ? 1.12 : 1; } facePivot.rotation.y = lerp(facePivot.rotation.y, menu ? 0 : clamp(C.vx * 0.03 / Math.max(1, R * 0.4), -0.3, 0.3), 0.15); facePivot.rotation.x = menu ? 0 : -0.14;
  // swirl and ring
  const S = R * 1.12, gy = W.map.water === -1 && C.z > 46 ? -0.55 : 0.32; swirl.visible = ringO.visible = !menu && !(G?.end); const h = C.y - R * 0.35 - gy; swirl.position.set(C.x, gy + h / 2, C.z); swirl.scale.set(S, h, S); ringO.position.set(C.x, gy + 0.03 * R, C.z); ringO.scale.setScalar(S); ringM.opacity = 0.42 + 0.12 * Math.sin(time * 5);
  // helper arrow when nothing was eaten for a while
  let want = 0; if (mode === 'play' && G.idle > 3 && !G.end) { let b = null, bd = 1e9; for (const it of W.items) if (!it.state && it.tier <= G.L) { const q = Math.hypot(it.x - C.x, it.z - C.z); if (q < bd) { bd = q; b = it; } } if (G.L >= MAXL) for (const t of W.tiles) if (!t.state) { const q = Math.hypot(t.x - C.x, t.z - C.z); if (q < bd) { bd = q; b = t; } } if (b) { want = 0.95; const a = Math.atan2(b.x - C.x, b.z - C.z), k = R * (2.0 + Math.sin(time * 6) * 0.12); arrow.position.set(C.x + Math.sin(a) * k, gy + 0.4, C.z + Math.cos(a) * k); arrow.rotation.set(PI / 2, a, PI, 'YXZ'); arrow.rotation.set(-PI / 2, 0, 0); arrow.rotation.order = 'YXZ'; arrow.rotation.y = a + PI; arrow.scale.setScalar(R * 0.5); } } arrow.material.opacity = lerp(arrow.material.opacity, want, 0.15); arrow.visible = arrow.material.opacity > 0.02;
  if (bolt.visible && (bolt.userData.t -= dt) < 0) bolt.visible = false; else if (bolt.visible) bolt.material.opacity = bolt.userData.t > 0.12 ? 1 : bolt.userData.t / 0.12;
  // camera
  const cp = Math.cos(pitch) * d, k = snap ? 1 : 1 - Math.exp(-dt * (menu ? 3 : 6)); V1.set(tx + Math.sin(yaw) * cp, ty + Math.sin(pitch) * d, tz + Math.cos(yaw) * cp); camP.lerp(V1, k); camT.lerp(V2.set(tx, ty, tz), k); cam.position.copy(camP); if (camShake > 0.01) { camShake *= Math.exp(-dt * 6); const q = camShake * R * 0.12; cam.position.x += Math.sin(time * 71) * q; cam.position.y += Math.sin(time * 83) * q; } cam.lookAt(camT); const D = camP.distanceTo(camT); cam.near = Math.max(0.3, D * 0.06); cam.far = D * 3 + 1500; cam.updateProjectionMatrix(); sky.position.copy(cam.position); scene.fog.near = D * 1.35 + 20; scene.fog.far = D * 4 + 520;
  U.uCloud.value.set(C.x, C.y, C.z); U.uR.value = R; U.uCut.value = menu || G?.L >= 10 ? 0 : 1;
  // sunlight follows the action
  const half = menu ? 135 : clamp(D * 0.82, 14, 140); if (Math.abs(half - shD) > shD * 0.06) { shD = half; const c = sun.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = 520; c.updateProjectionMatrix(); sun.shadow.normalBias = 0.02 + half * 0.0022; } const tex = shD * 2 / sun.shadow.mapSize.x * 4, sx = Math.round((menu ? 0 : C.x) / tex) * tex, sz = Math.round((menu ? 0 : C.z - D * 0.12) / tex) * tex; sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(U.uSun.value, 240);
  drift.rotation.y = time * 0.004;
}

/* ---------- HUD ---------- */
const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
let hT = 0; function hud(force) { if (!G) return; if (!force && (hT = (hT + 1) % 4)) return; $('lv').textContent = G.L; const a = G.need[G.L - 1] || 0, b = G.need[G.L]; $('bar').style.transform = `scaleX(${G.L >= MAXL ? 1 : clamp((G.xp - a) / (b - a), 0, 1)})`; $('pct').textContent = Math.min(100, Math.floor(G.eaten / W.total * 100 + 1e-6)) + '%'; $('time').textContent = fmt(G.t); $('zap').style.setProperty('--f', G.charge); $('gust').style.setProperty('--f', clamp(1 - G.gust / 2.6, 0, 1)); $('gust').classList.toggle('ready', G.gust <= 0); }
let bT; function banner(a, b) { const e = $('banner'); $('b1').textContent = a; $('b2').textContent = b; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(bT); bT = setTimeout(() => e.classList.remove('on'), 2400); }
const pops = []; function pop(text, x, y, z, cls) { let e = pops.find(p => p.t > 0 && p.cls === cls) || pops.find(p => p.t <= 0); if (!e) { if (pops.length > 7) return; const el = document.createElement('div'); $('pops').append(el); pops.push(e = { el, t: 0 }); } e.el.textContent = text; e.el.className = 'pop ' + cls; Object.assign(e, { cls, t: 1.25, x, y, z }); }
function stepPops(dt) { for (const p of pops) { if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) { p.el.style.opacity = 0; continue; } V1.set(p.x, p.y, p.z).project(cam); const w = p.el.offsetWidth / 2 + 8, x = clamp((V1.x * 0.5 + 0.5) * vw, w, vw - w), y = clamp((-V1.y * 0.5 + 0.5) * vh - (1.25 - p.t) * 46, 90, vh - 60); p.el.style.opacity = Math.min(1, p.t * 3); p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${1 + Math.max(0, p.t - 1.1) * 2})`; } }

/* ---------- menus ---------- */
const show = (id, on) => { $(id).hidden = !on; };
const starRow = n => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'got' : ''}"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>`).join('');
function menuUI() { for (const k in MAPS) { const b = $('m-' + k); b.setAttribute('aria-pressed', k === mapKey); b.querySelector('.st').innerHTML = starRow(save.stars[k] || 0); b.querySelector('.bt').textContent = save.best[k] ? 'Best ' + fmt(save.best[k]) : 'Not eaten yet'; } const r = save.run && save.run.m === mapKey && save.run.v === W.items.length; $('cont').hidden = !r; $('play').textContent = r ? 'New game' : 'Eat the ' + MAPS[mapKey].verb; $('play').classList.toggle('second', !!r); if (r) $('cont').textContent = `Continue (size ${save.run.L})`; $('snd').setAttribute('aria-pressed', save.sound); $('snd').title = $('snd').ariaLabel = save.sound ? 'Turn sound off' : 'Turn sound on'; }
function toMenu() { mode = 'menu'; G = null; document.body.dataset.mode = 'menu'; for (const i of ['pause', 'end', 'looks', 'hud']) show(i, false); show('menu', true); load(mapKey); C.sq = C.sv = 0; C.vx = C.vz = 0; visuals(0.016, true); menuUI(); store(); }
function play(resume) { snd.wake(); sfx.click(); if (W.used) load(mapKey); W.used = true; time = Math.max(time, 1); mode = 'play'; document.body.dataset.mode = 'play'; newRun(resume); for (const i of ['menu', 'pause', 'end', 'looks']) show(i, false); show('hud', true); $('zap').classList.toggle('ready', false); C.show = C.R; visuals(0.016, true); if (!resume) banner('Yum!', matchMedia('(pointer:coarse)').matches ? 'Drag anywhere to fly. Eat small things first.' : 'Arrow keys or drag to fly. Eat small things first.'); }
function pause() { if (mode !== 'play' || G.end) return; mode = 'pause'; stick.on = false; $('stick').hidden = true; saveRun(); $('p-info').textContent = `Size ${G.L}, ${Math.floor(G.eaten / W.total * 100)}% of the ${MAPS[mapKey].verb} eaten`; show('pause', true); $('resume').focus({ preventScroll: true }); }
function resume() { mode = 'play'; show('pause', false); snd.wake(); last = performance.now(); }
function showEnd(st, rec, got) { mode = 'end'; show('hud', false); show('end', true); $('e-title').textContent = `You ate the whole ${MAPS[mapKey].verb}!`; $('e-stars').innerHTML = starRow(0); [...$('e-stars').children].forEach((s, i) => { if (i < st) setTimeout(() => { s.classList.add('got', 'bump'); sfx.star(i); }, 350 + i * 380); }); $('e-time').textContent = fmt(G.t); $('e-rec').hidden = !rec; $('e-n').textContent = G.n.toLocaleString('en'); $('e-c').textContent = G.bestCombo; $('e-tip').textContent = got.length ? `New look unlocked: ${got.map(l => l.n).join(', ')}` : st < 3 ? `Finish in ${fmt(STAR_T[mapKey][st === 2 ? 0 : 1])} for ${st + 1} stars` : 'Perfect! All 3 stars.'; const ks = Object.keys(MAPS), nx = ks[(ks.indexOf(mapKey) + 1) % 3]; $('next').textContent = 'Eat the ' + MAPS[nx].verb; $('next').onclick = () => { load(nx); play(false); }; }
function looksUI() { const s = starSum(); $('l-stars').textContent = `You have ${s} of 9 stars`; $('l-list').innerHTML = Object.entries(LOOKS).map(([k, l]) => `<button data-k="${k}" aria-pressed="${save.look === k}" ${s < l.s ? 'disabled' : ''}><i style="--a:${l.top};--b:${l.bot}" class="${l.rain ? 'rb' : ''}"></i><b>${l.n}</b><small>${s < l.s ? l.s + (l.s > 1 ? ' stars' : ' star') : save.look === k ? 'Wearing' : 'Wear'}</small></button>`).join(''); }
$('l-list').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; save.look = b.dataset.k; wear(save.look); C.sv += 4; sfx.click(); store(); looksUI(); });
for (const k in MAPS) $('m-' + k).onclick = () => { snd.wake(); sfx.click(); if (k !== mapKey) { load(k); visuals(0.016, true); } menuUI(); };
$('play').onclick = () => { save.run = null; play(false); }; $('cont').onclick = () => play(true); $('again').onclick = () => play(false); $('e-menu').onclick = $('p-menu').onclick = () => { snd.wake(); sfx.click(); toMenu(); }; $('resume').onclick = resume; $('pz').onclick = pause; $('p-again').onclick = () => { save.run = null; play(false); };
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
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.sleep(); } else { last = performance.now(); } });
addEventListener('pagehide', () => saveRun());

/* ---------- loop ---------- */
let last = 0, fT = 0, fN = 0;
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0.001, 0.05);
  if (mode !== 'pause') { step(dt); visuals(dt); stepPops(dt); if (mode === 'play') hud(); snd.musicTick(); renderer.render(scene, cam); }
  if (mode === 'play' && raw < 0.4) { fT += raw; if (++fN === 100) { const fps = fN / fT; fT = fN = 0; if (fps < 36 && qual < 3 && !TESTING) setQual(qual + 1); } }
}
load(mapKey); wear(LOOKS[save.look] && starSum() >= LOOKS[save.look].s ? save.look : 'classic'); snd.setSound(save.sound); sndT(); setQual(0); toMenu(); $('loading').remove(); last = performance.now(); requestAnimationFrame(frame);
if (TESTING) window.bot = (max = 900) => { const log = [], dt = 1 / 30; let tgt = null, tt = 0, L = G.L; const seen = new Set(); while (!G.end && G.t < max) { tt -= dt; if (G.idle > 1.5 && G.idle % 3 < 1) { const a = Math.floor(G.t / 3) * 2.4; stick.on = true; stick.x = Math.cos(a); stick.y = Math.sin(a); C.y = C.R * 1.5; tgt = null; step(dt); continue; } if (!tgt || tgt.state || tt < 0) { let b = null, bs = -1; const S = C.R * 1.1; for (const it of W.items) if (!it.state && it.tier <= G.L) { const d = Math.hypot(it.x - C.x, it.z - C.z), s = it.val / (d + S * 2.5) ** 1.5 * (tt < 0 && it === tgt ? 0.01 : 1); if (s > bs) { bs = s; b = it; } } if (G.L >= 10) for (const t of W.tiles) if (!t.state) { const d = Math.hypot(t.x - C.x, t.z - C.z), s = 200 / (d + S) ** 1.5; if (s > bs) { bs = s; b = t; } } tgt = b; tt = 4; } if (tgt) { const dx = tgt.x - C.x, dz = tgt.z - C.z, d = Math.hypot(dx, dz) || 1; stick.on = true; stick.x = dx / d; stick.y = dz / d; } C.y = C.R * 1.5; step(dt); if (G.L !== L) { L = G.L; log.push(L + '@' + Math.round(G.t)); } } stick.on = false; return { log: log.join(' '), t: Math.round(G.t), left: W.items.filter(i => !i.state).length, tiles: G.tilesLeft, combo: G.bestCombo }; };
if (TESTING) window.T = { get G() { return G; }, get W() { return W; }, C, key, stick, step, visuals, hud, play, load, toMenu, pause, zap, gust, near, wear, scene, cam, renderer, sun, save, set mode(v) { mode = v; }, get mode() { return mode; }, radius, startEat, render: () => { visuals(0.016, true); stepPops(0.001); hud(true); renderer.render(scene, cam); } };
