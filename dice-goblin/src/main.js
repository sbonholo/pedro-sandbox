import { THREE, $, el, stage, loop, tween, wait, ease, damp, clamp, lerp, rand, pick, fmt, store, boot, toast, floatText, toScreen, modal, I, beep, noise, sfx, chord, soundBtn, G, bake, vmat, mesh, gradTex, dotTex, lights, Burst, CONFETTI } from './kit.js';

const save = store('pedro-dice-goblin', { gems: 0, best: 0, run: null, tip: 0 });
const DICE = {
  basic: { n: 'Bone Die', c: '#f4ecd8', p: '#2a2540', d: 'Hits for the number it rolls.' },
  fire: { n: 'Fire Die', c: '#ff5a36', p: '#fff3c4', d: 'Hits, then burns the monster for half as much.' },
  shield: { n: 'Shield Die', c: '#3d8bff', p: '#ffffff', d: "Blocks the monster's next hit." },
  heal: { n: 'Heart Die', c: '#35c46f', p: '#ffffff', d: 'Hits for half and heals you for half.' },
  copy: { n: 'Copy Die', c: '#a45cff', p: '#ffffff', d: 'Turns into a copy of your best die.' },
  boom: { n: 'Boom Die', c: '#ff9f1c', p: '#2a2540', d: 'Rolls a 6? It explodes and rolls again on top.' },
  lucky: { n: 'Lucky Die', c: '#ffd23f', p: '#7a4a00', f: [3, 4, 4, 5, 5, 6], d: 'Never rolls lower than 3.' },
  poison: { n: 'Slime Die', c: '#8fd92f', p: '#1f3d00', d: 'Adds poison that hurts the monster every turn.' },
  big: { n: 'Giant Die', c: '#3a2f55', p: '#ffd23f', f: [2, 4, 6, 8, 10, 12], d: 'Rolls 2 to 12.' },
};
const UNLOCK = [['copy', 8], ['boom', 16], ['lucky', 28], ['poison', 40], ['big', 60]];
const RELICS = { hand: ['Extra Hand', '+1 reroll every turn.'], skin: ['Iron Skin', 'Start every turn with 3 block.'], seven: ['Lucky Seven', 'Every 1 you roll counts as a 7.'], combo: ['Combo Charm', 'Combos multiply even more.'], tooth: ['Vampire Tooth', 'Heal 5 extra after each fight.'], edge: ['Sharp Edge', 'Every hitting die hits 1 harder.'] };
const FOES = [
  { k: 'slime', n: 'Jelly Slime', hp: 20, atk: 5, pat: ['atk', 'atk', 'big'] }, { k: 'bat', n: 'Cave Bat', hp: 30, atk: 6, pat: ['atk', 'def', 'atk'] },
  { k: 'shroom', n: 'Grumpy Shroom', hp: 38, atk: 7, pat: ['atk', 'curse', 'atk', 'big'] }, { k: 'ogre', n: 'Ogre Boss', hp: 70, atk: 9, pat: ['atk', 'def', 'big'], boss: 1 },
  { k: 'skel', n: 'Rattle Bones', hp: 60, atk: 11, pat: ['atk', 'atk', 'def', 'big'] }, { k: 'ghost', n: 'Spooky Ghost', hp: 68, atk: 12, pat: ['curse', 'atk', 'atk'] },
  { k: 'golem', n: 'Rock Golem', hp: 92, atk: 13, pat: ['def', 'atk', 'big'] }, { k: 'dragon', n: 'Dragon Boss', hp: 170, atk: 14, pat: ['atk', 'big', 'def', 'atk', 'curse', 'big'], boss: 1 },
];
const faceVal = (d, k) => (DICE[d.t].f || [1, 2, 3, 4, 5, 6])[k] + (d.plus || 0);
const pool = () => ['basic', 'fire', 'shield', 'heal', ...UNLOCK.filter((u) => save.gems >= u[1]).map((u) => u[0])];

// ---------- dice faces ----------
const cvs = new Map(), texs = new Map(), mats = new Map();
function faceCanvas(t, v) {
  const key = t + v; if (cvs.has(key)) return cvs.get(key);
  const D = DICE[t], c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = D.c; x.fillRect(0, 0, 128, 128); const g = x.createRadialGradient(46, 40, 4, 64, 64, 100); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.fillStyle = D.p; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (t === 'copy') { x.font = '900 92px system-ui,sans-serif'; x.fillText('=', 64, 66); }
  else if (v > 6) { x.font = '900 76px system-ui,sans-serif'; x.fillText(String(v), 64, 70); }
  else { const a = 36, b = 64, e = 92, P = { 1: [[b, b]], 2: [[a, a], [e, e]], 3: [[a, a], [b, b], [e, e]], 4: [[a, a], [e, a], [a, e], [e, e]], 5: [[a, a], [e, a], [b, b], [a, e], [e, e]], 6: [[a, a], [e, a], [a, b], [e, b], [a, e], [e, e]] }[v]; for (const [px, py] of P) { x.beginPath(); x.arc(px, py, 12.5, 0, 6.3); x.fill(); } }
  cvs.set(key, c); return c;
}
const urls = new Map(); const faceURL = (t, v) => { const k = t + v; if (!urls.has(k)) urls.set(k, faceCanvas(t, v).toDataURL()); return urls.get(k); };
function faceMat(t, v) { const k = t + v; if (!mats.has(k)) { const tx = new THREE.CanvasTexture(faceCanvas(t, v)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; mats.set(k, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.32 })); } return mats.get(k); }
const dieGeo = G.rbox(0.66, 0.66, 0.66, 0.11, 4);
const FQ = [[0, 0, Math.PI / 2], [0, 0, -Math.PI / 2], [0, 0, 0], [Math.PI, 0, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0]].map((e) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)));
const UPV = new THREE.Vector3(0, 1, 0);

// ---------- scene ----------
const S = stage({ fov: 50, far: 120 }), { scene, camera } = S;
scene.background = new THREE.Color(0x140c18); scene.fog = new THREE.Fog(0x140c18, 16, 34);
const L = lights(scene, { sun: [-5, 11, 6], sky: 0xffe2b8, ground: 0x2a1830, hemi: 0.55, power: 2.3, size: 8, color: 0xffd9a0 });
function woodTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8a5a34'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) { x.fillStyle = ['#94623a', '#7f5230', '#8d5d36', '#855632'][i]; x.fillRect(i * 64, 0, 64, 256); x.fillStyle = '#5e3a20'; x.fillRect(i * 64, 0, 3, 256); } x.globalAlpha = 0.18; for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? '#5e3a20' : '#b07a4a'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 30 + Math.random() * 80); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); return t; }
function brickTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1c1320'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let i = -1; i < 4; i++) { const s = 40 + Math.random() * 22; x.fillStyle = `rgb(${s + 14},${s - 4},${s + 16})`; x.fillRect(i * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); return t; }
mesh(G.rbox(8.6, 0.6, 12.5, 0.2), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.7 }), [0, -0.3, -0.6], scene);
mesh(G.rbox(4.7, 0.16, 2.9, 0.07), 0x6b4226, [0, 0.02, 1.7], scene); mesh(G.rbox(4.4, 0.1, 2.6, 0.05), new THREE.MeshStandardMaterial({ color: 0x1f7a4d, roughness: 1 }), [0, 0.07, 1.7], scene);
mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ map: brickTex(), roughness: 1 }), [0, 6, -9.5], scene).castShadow = false;
mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x120a14, roughness: 1 }), [0, -4, 0], scene).rotation.x = -Math.PI / 2;
const flameMat = new THREE.SpriteMaterial({ map: dotTex(64), color: 0xffb347, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const candles = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 3.1, 0, -3.9); mesh(G.cyl(0.16, 0.2, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0xf5e6c8, emissive: 0xff9a3c, emissiveIntensity: 0.35 }), [0, 0.45, 0], g); mesh(G.cyl(0.36, 0.42, 0.1, 14), 0x9a7b2f, [0, 0.05, 0], g); const f = new THREE.Sprite(flameMat); f.position.y = 1.12; f.scale.set(0.55, 0.8, 1); g.add(f); const p = new THREE.PointLight(0xff9a3c, 14, 11, 1.5); p.position.y = 1.3; g.add(p); scene.add(g); return { f, p }; });
const dustGeo = new THREE.BufferGeometry(); { const a = new Float32Array(70 * 3); for (let i = 0; i < 70; i++) { a[i * 3] = rand(-5, 5); a[i * 3 + 1] = rand(0.5, 7); a[i * 3 + 2] = rand(-7, 5); } dustGeo.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: dotTex(32), size: 0.09, transparent: true, opacity: 0.5, color: 0xffd9a0, depthWrite: false })); scene.add(dust);
const fx = new Burst(scene, 260, G.ico(0.5, 0));

// goblin (you)
const gob = new THREE.Group(); scene.add(gob);
const GS = 0x6fbf4a, gobMesh = new THREE.Mesh(bake([
  [G.sph(1, 18, 14), 0x8a5a3a, [0, 0.55, 0], [0, 0, 0], [0.44, 0.52, 0.4]], [G.sph(0.44, 20, 16), GS, [0, 1.22, 0]],
  [G.cone(1, 1, 8), GS, [0.62, 1.3, 0], [0, 0, -1.25], [0.13, 0.55, 0.07]], [G.cone(1, 1, 8), GS, [-0.62, 1.3, 0], [0, 0, 1.25], [0.13, 0.55, 0.07]],
  [G.sph(0.13, 12, 10), 0xfff3a0, [0.17, 1.3, 0.37]], [G.sph(0.13, 12, 10), 0xfff3a0, [-0.17, 1.3, 0.37]], [G.sph(0.06, 8, 8), 0x15152a, [0.17, 1.3, 0.48]], [G.sph(0.06, 8, 8), 0x15152a, [-0.17, 1.3, 0.48]],
  [G.cone(0.08, 0.26, 8), 0x5aa83a, [0, 1.17, 0.48], [1.5, 0, 0]], [G.rbox(0.3, 0.07, 0.05, 0.02), 0xffffff, [0, 1.02, 0.39]],
  [G.cone(0.42, 0.55, 14), 0xc0392b, [0, 1.74, -0.04], [-0.2, 0, 0]], [G.sph(0.09, 8, 8), 0xffe9a8, [0, 2.0, -0.12]],
  [G.sph(0.15, 10, 8), GS, [0.5, 0.62, 0.12]], [G.sph(0.15, 10, 8), GS, [-0.5, 0.62, 0.12]], [G.sph(0.16, 10, 8), 0x4a3324, [0.2, 0.1, 0.05], [0, 0, 0], [1, 0.7, 1.3]], [G.sph(0.16, 10, 8), 0x4a3324, [-0.2, 0.1, 0.05], [0, 0, 0], [1, 0.7, 1.3]],
]), vmat()); gobMesh.castShadow = true; gob.add(gobMesh);
const showDie = new THREE.Mesh(dieGeo, [1, 6, 2, 5, 3, 4].map((v) => faceMat('basic', v))); showDie.castShadow = true; scene.add(showDie);

// monsters
const half = (r) => new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const eyes = (x, y, z, s, w = 0xffffff, p = 0x15152a) => [[G.sph(s, 12, 10), w, [x, y, z]], [G.sph(s, 12, 10), w, [-x, y, z]], [G.sph(s * 0.5, 8, 8), p, [x, y, z + s * 0.62]], [G.sph(s * 0.5, 8, 8), p, [-x, y, z + s * 0.62]]];
const MON = {
  slime: () => [[G.sph(1, 26, 18), 0x5fd35f, [0, 0.75, 0], [0, 0, 0], [1.1, 0.8, 1.0]], [G.sph(0.14, 8, 8), 0xd9ffd0, [-0.45, 1.2, 0.55]], ...eyes(0.32, 0.95, 0.84, 0.2), [G.sph(1, 10, 8), 0x1f5a2a, [0, 0.58, 0.97], [0, 0, 0], [0.22, 0.09, 0.06]]],
  bat: () => [[G.sph(0.62, 20, 16), 0x7a4fd0, [0, 1.6, 0]], [G.cone(0.16, 0.4, 8), 0x7a4fd0, [0.32, 2.2, 0]], [G.cone(0.16, 0.4, 8), 0x7a4fd0, [-0.32, 2.2, 0]], [G.cone(1, 1, 3), 0x4a2a90, [1.15, 1.75, -0.05], [0, 0, -1.9], [0.75, 1.3, 0.06]], [G.cone(1, 1, 3), 0x4a2a90, [-1.15, 1.75, -0.05], [0, 0, 1.9], [0.75, 1.3, 0.06]], ...eyes(0.22, 1.7, 0.5, 0.15, 0xffe066), [G.cone(0.05, 0.16, 6), 0xffffff, [0.1, 1.38, 0.52], [Math.PI, 0, 0]], [G.cone(0.05, 0.16, 6), 0xffffff, [-0.1, 1.38, 0.52], [Math.PI, 0, 0]]],
  shroom: () => [[G.cyl(0.42, 0.55, 1.0, 18), 0xf3e6c8, [0, 0.5, 0]], [half(1.05), 0xe23b3b, [0, 0.9, 0], [0, 0, 0], [1, 0.85, 1]], [G.cyl(1.05, 1.0, 0.1, 20), 0xf7d9c0, [0, 0.9, 0]], ...[[0, 1.72, 0.1], [0.55, 1.4, 0.5], [-0.6, 1.35, 0.35], [0.2, 1.3, 0.8], [-0.2, 1.55, -0.5], [0.7, 1.3, -0.3]].map((p) => [G.sph(0.17, 10, 8), 0xffffff, p, [0, 0, 0], [1, 0.5, 1]]), ...eyes(0.19, 0.6, 0.42, 0.11, 0x15152a, 0x15152a), [G.rbox(0.3, 0.06, 0.05, 0.02), 0x5a2a2a, [0, 0.36, 0.5]], [G.rbox(0.2, 0.05, 0.05, 0.02), 0x5a2a2a, [0.2, 0.78, 0.44], [0, 0, 0.5]], [G.rbox(0.2, 0.05, 0.05, 0.02), 0x5a2a2a, [-0.2, 0.78, 0.44], [0, 0, -0.5]]],
  ogre: () => [[G.sph(1, 22, 16), 0x86a83e, [0, 1.05, 0], [0, 0, 0], [1.0, 1.05, 0.85]], [G.sph(1, 18, 14), 0xb5cf6a, [0, 0.95, 0.3], [0, 0, 0], [0.7, 0.75, 0.62]], [G.sph(0.58, 20, 16), 0x86a83e, [0, 2.3, 0.1]], [G.sph(0.2, 10, 8), 0x86a83e, [0.6, 2.4, 0]], [G.sph(0.2, 10, 8), 0x86a83e, [-0.6, 2.4, 0]], ...eyes(0.22, 2.42, 0.55, 0.12, 0xffe066), [G.rbox(0.7, 0.1, 0.12, 0.04), 0x4a5a1e, [0, 2.6, 0.55]], [G.cone(0.08, 0.26, 8), 0xffffff, [0.22, 2.12, 0.58]], [G.cone(0.08, 0.26, 8), 0xffffff, [-0.22, 2.12, 0.58]], [G.sph(0.4, 14, 10), 0x86a83e, [1.12, 1.35, 0.1]], [G.sph(0.4, 14, 10), 0x86a83e, [-1.12, 1.35, 0.1]], [G.sph(0.3, 12, 10), 0x86a83e, [1.3, 0.85, 0.3]], [G.sph(0.3, 12, 10), 0x86a83e, [-1.3, 0.85, 0.3]], [G.cyl(0.28, 0.13, 1.7, 10), 0x6b4226, [1.5, 1.6, 0.35], [0.2, 0, -0.35]], [G.cyl(1.0, 1.0, 0.3, 18), 0x6b4226, [0, 0.42, 0], [0, 0, 0], [1, 1, 0.86]], [G.sph(0.34, 12, 10), 0x86a83e, [0.45, 0.14, 0.2], [0, 0, 0], [1, 0.6, 1.3]], [G.sph(0.34, 12, 10), 0x86a83e, [-0.45, 0.14, 0.2], [0, 0, 0], [1, 0.6, 1.3]]],
  skel: () => [[G.sph(0.52, 20, 16), 0xf2ead8, [0, 2.2, 0]], [G.rbox(0.56, 0.26, 0.5, 0.08), 0xf2ead8, [0, 1.8, 0.08]], ...eyes(0.19, 2.25, 0.4, 0.14, 0x1a1020, 0xff4a3a), [G.cone(0.06, 0.12, 4), 0x1a1020, [0, 2.07, 0.5]], ...[-0.18, -0.06, 0.06, 0.18].map((x) => [G.box(0.03, 0.16, 0.03), 0x1a1020, [x, 1.78, 0.34]]), [G.cyl(0.08, 0.08, 1.1, 8), 0xf2ead8, [0, 1.1, 0]], ...[[1.45, 0.42], [1.2, 0.38], [0.95, 0.32]].map(([y, r]) => [G.tor(r, 0.06, 8, 20), 0xf2ead8, [0, y, 0], [Math.PI / 2, 0, 0]]), [G.rbox(0.6, 0.22, 0.3, 0.08), 0xf2ead8, [0, 0.55, 0]], ...[1, -1].flatMap((k) => [[G.cyl(0.06, 0.06, 0.9, 6), 0xf2ead8, [k * 0.62, 1.15, 0.1], [0, 0, k * 0.35]], [G.cyl(0.07, 0.07, 0.55, 6), 0xf2ead8, [k * 0.22, 0.27, 0]], [G.sph(0.13, 8, 8), 0xf2ead8, [k * 0.5, 1.55, 0]]]), [G.cyl(0.05, 0.05, 1.5, 6), 0x9aa0b0, [0.95, 1.25, 0.3], [0.3, 0, -0.1]], [G.cone(0.14, 0.4, 4), 0xc8d0e0, [1.03, 2.15, 0.56], [0.3, 0, -0.1]]],
  ghost: () => [[G.cap(0.7, 0.8, 8, 20), 0xe9f2ff, [0, 1.55, 0]], ...[0, 1, 2, 3, 4, 5].map((i) => [G.cone(0.26, 0.5, 8), 0xe9f2ff, [Math.cos(i * 1.047) * 0.44, 0.62, Math.sin(i * 1.047) * 0.44], [Math.PI, 0, 0]]), ...eyes(0.24, 1.85, 0.56, 0.15, 0x1a1a3a, 0x1a1a3a), [G.sph(1, 12, 10), 0x1a1a3a, [0, 1.42, 0.66], [0, 0, 0], [0.16, 0.22, 0.08]], [G.sph(0.2, 10, 8), 0xe9f2ff, [0.85, 1.5, 0.2]], [G.sph(0.2, 10, 8), 0xe9f2ff, [-0.85, 1.5, 0.2]]],
  golem: () => [[G.rbox(1.7, 1.3, 1.15, 0.2), 0x8a8f9c, [0, 1.15, 0]], [G.rbox(0.9, 0.75, 0.8, 0.16), 0x9aa0ad, [0, 2.2, 0.05]], [G.rbox(0.2, 0.12, 0.06, 0.02), 0x5ff4ff, [0.2, 2.25, 0.44]], [G.rbox(0.2, 0.12, 0.06, 0.02), 0x5ff4ff, [-0.2, 2.25, 0.44]], [G.rbox(0.4, 0.07, 0.06, 0.02), 0x3a3f4a, [0, 1.98, 0.42]], [G.rbox(0.55, 1.4, 0.6, 0.14), 0x7a7f8c, [1.2, 1.05, 0.05]], [G.rbox(0.55, 1.4, 0.6, 0.14), 0x7a7f8c, [-1.2, 1.05, 0.05]], [G.rbox(0.6, 0.55, 0.7, 0.12), 0x7a7f8c, [0.45, 0.27, 0]], [G.rbox(0.6, 0.55, 0.7, 0.12), 0x7a7f8c, [-0.45, 0.27, 0]], [G.sph(1, 10, 8), 0x5fae4a, [0.5, 1.82, 0.2], [0, 0, 0], [0.45, 0.1, 0.4]], [G.sph(1, 10, 8), 0x5fae4a, [-0.3, 2.58, 0], [0, 0, 0], [0.4, 0.08, 0.35]], [G.ico(0.3, 0), 0x5ff4ff, [-0.95, 1.95, 0]], [G.ico(0.18, 0), 0x5ff4ff, [-0.65, 1.9, 0.3]]],
  dragon: () => [[G.sph(1, 24, 18), 0xd13a2a, [0, 1.05, -0.1], [0, 0, 0], [1.05, 1.0, 1.15]], [G.sph(1, 20, 14), 0xffd166, [0, 0.95, 0.3], [0, 0, 0], [0.75, 0.82, 0.9]], [G.sph(0.52, 16, 12), 0xd13a2a, [0, 2.0, 0.35]], [G.rbox(0.9, 0.7, 0.9, 0.22), 0xd13a2a, [0, 2.6, 0.6]], [G.rbox(0.66, 0.42, 0.6, 0.16), 0xe0533f, [0, 2.45, 1.2]], [G.sph(0.05, 6, 6), 0x2a0a0a, [0.15, 2.58, 1.5]], [G.sph(0.05, 6, 6), 0x2a0a0a, [-0.15, 2.58, 1.5]], ...eyes(0.27, 2.78, 0.98, 0.13, 0xffe066), [G.cone(0.12, 0.6, 8), 0xfff3d0, [0.3, 3.15, 0.35], [-0.5, 0, -0.2]], [G.cone(0.12, 0.6, 8), 0xfff3d0, [-0.3, 3.15, 0.35], [-0.5, 0, 0.2]], [G.cone(1, 1, 3), 0x9a1f1f, [1.6, 2.1, -0.5], [0, 0.3, -0.75], [1.1, 1.9, 0.06]], [G.cone(1, 1, 3), 0x9a1f1f, [-1.6, 2.1, -0.5], [0, -0.3, 0.75], [1.1, 1.9, 0.06]], ...[0, 1, 2].map((i) => [G.cone(0.14, 0.34, 4), 0xffd166, [0, 2.2 - i * 0.45, -0.25 - i * 0.4], [-0.6, 0, 0]]), [G.cone(0.05, 0.14, 6), 0xffffff, [0.22, 2.22, 1.38], [Math.PI, 0, 0]], [G.cone(0.05, 0.14, 6), 0xffffff, [-0.22, 2.22, 1.38], [Math.PI, 0, 0]], [G.sph(0.36, 12, 10), 0xd13a2a, [0.62, 0.2, 0.55], [0, 0, 0], [1, 0.6, 1.3]], [G.sph(0.36, 12, 10), 0xd13a2a, [-0.62, 0.2, 0.55], [0, 0, 0], [1, 0.6, 1.3]], [G.sph(0.3, 12, 10), 0xd13a2a, [0.85, 1.35, 0.6]], [G.sph(0.3, 12, 10), 0xd13a2a, [-0.85, 1.35, 0.6]]],
};
const monGeo = {};
function makeMon(k) { const g = new THREE.Group(), m = new THREE.Mesh(monGeo[k] || (monGeo[k] = bake(MON[k]())), vmat({ roughness: k === 'slime' ? 0.2 : 0.6, emissive: 0xffffff, emissiveIntensity: 0 })); m.castShadow = true; g.add(m); g.position.set(0, 0, -2.5); const s = { slime: 1.1, bat: 1, shroom: 1.1, ogre: 0.95, skel: 0.95, ghost: 1, golem: 0.95, dragon: 0.85 }[k]; g.scale.setScalar(s); g.userData = { m, s, fly: k === 'bat' || k === 'ghost' }; scene.add(g); return g; }

// ---------- state ----------
let run = null, foe = null, dice = [], state = 'home', rerolls = 0, block = 0, busy = false, shake = 0, gobHop = 0;
const ui = { floor: $('#floor'), gems: $('#gems'), foe: $('#foe'), fname: $('#foe-name'), intent: $('#intent'), fhp: $('#foe-hp'), fhpt: $('#foe-hpt'), fb: $('#foe-b'), fight: $('#fight'), home: $('#home'), hometop: $('#home-top'), mehp: $('#me-hp'), mehpt: $('#me-hpt'), meb: $('#me-b'), reroll: $('#btn-reroll'), attack: $('#btn-attack'), preview: $('#preview'), unlock: $('#unlock'), best: $('#best'), bag: $('#btn-bag'), tags: $('#tags') };
ui.bag.innerHTML = I.book; soundBtn($('#snd'));
const has = (r) => run && run.relics.includes(r);
const INT = { atk: (v) => `Attack ${v}`, big: (v) => `BIG HIT ${v}`, def: (v) => `Shield ${v}`, curse: (v) => `Curse + ${v}` };
function hud() {
  ui.gems.innerHTML = `<i class="gem"></i>${fmt(save.gems)}`;
  const home = state === 'home'; ui.home.hidden = ui.hometop.hidden = !home; ui.fight.hidden = ui.floor.hidden = ui.bag.hidden = home; ui.foe.hidden = home || !foe;
  if (home) {
    const nx = UNLOCK.find((u) => save.gems < u[1]);
    ui.unlock.innerHTML = nx ? `Next new die: <b>${DICE[nx[0]].n}</b> at ${nx[1]} gems<div class="bar"><i style="width:${(save.gems / nx[1]) * 100}%"></i></div>` : 'All dice unlocked!';
    ui.best.textContent = save.best ? `Best: floor ${save.best}` : 'Tap dice to keep them. Reroll the rest. Match numbers for combos!';
    $('#btn-play').textContent = save.run ? 'Continue' : 'Play'; return;
  }
  ui.floor.textContent = `Floor ${run.floor}`;
  ui.mehp.style.width = clamp((run.hp / run.max) * 100, 0, 100) + '%'; ui.mehpt.textContent = `${Math.max(0, run.hp)} / ${run.max}`;
  ui.meb.innerHTML = (block ? `<span class="tag block">Block ${block}</span>` : '') + run.relics.map((r) => `<span class="tag relic">${RELICS[r][0]}</span>`).join('');
  if (foe) {
    ui.fname.textContent = foe.n; ui.fhp.style.width = clamp((foe.hp / foe.max) * 100, 0, 100) + '%'; ui.fhpt.textContent = `${Math.max(0, foe.hp)} / ${foe.max}`;
    ui.intent.className = 'tag intent ' + foe.it.k; ui.intent.textContent = 'Next: ' + INT[foe.it.k](foe.it.v);
    ui.fb.innerHTML = (foe.block ? `<span class="tag block">Shield ${foe.block}</span>` : '') + (foe.burn ? `<span class="tag burn">Burn ${foe.burn}</span>` : '') + (foe.poison ? `<span class="tag poison">Poison ${foe.poison}</span>` : '');
  }
  const free = dice.some((d) => !d.held && !d.locked); ui.reroll.textContent = `Reroll (${rerolls})`; ui.reroll.disabled = busy || state !== 'pick' || rerolls <= 0 || !free; ui.attack.disabled = busy || state !== 'pick';
  if (state === 'pick' && !busy) { const s = score(); ui.preview.innerHTML = [s.dmg ? `Hit ${s.dmg}` : '', s.block ? `Block ${s.block}` : '', s.heal ? `Heal ${s.heal}` : '', s.poison ? `Poison ${s.poison}` : ''].filter(Boolean).join(' · ') + (s.name ? ` · <em>${s.name} x${s.mult}</em>` : ''); } else ui.preview.textContent = '';
}
function score() {
  const vals = dice.map((d) => ({ t: d.t, v: has('seven') && d.val === 1 ? 7 : d.val, d }));
  const best = vals.filter((x) => x.t !== 'copy').sort((a, b) => b.v - a.v)[0];
  vals.forEach((x) => { if (x.t === 'copy') { x.v = best ? best.v : 3; x.t = best ? best.t : 'basic'; } });
  const cnt = {}; vals.forEach((x) => { cnt[x.v] = (cnt[x.v] || 0) + 1; }); const n = Math.max(0, ...Object.values(cnt));
  const u = Object.keys(cnt).map(Number).sort((a, b) => a - b); let r = 1, br = 1; for (let i = 1; i < u.length; i++) { r = u[i] === u[i - 1] + 1 ? r + 1 : 1; br = Math.max(br, r); }
  let mult = 1, name = ''; if (n >= 5) { mult = 3; name = 'FIVE OF A KIND'; } else if (n === 4) { mult = 2; name = 'FOUR OF A KIND'; } else if (br >= 5) { mult = 2; name = 'BIG STRAIGHT'; } else if (n === 3) { mult = 1.5; name = 'TRIPLE'; } else if (br >= 4) { mult = 1.5; name = 'STRAIGHT'; } else if (n === 2) { mult = 1.2; name = 'PAIR'; }
  if (mult > 1 && has('combo')) mult += 0.3;
  const out = { mult, name, dmg: 0, block: 0, heal: 0, poison: 0, items: [], best };
  for (const x of vals) {
    const v = Math.round(x.v * mult), e = has('edge') ? 1 : 0, it = { d: x.d, t: x.t, dmg: 0, block: 0, heal: 0, burn: 0, poison: 0 };
    if (x.t === 'shield') it.block = v; else if (x.t === 'heal') { it.dmg = Math.ceil(v / 2) + e; it.heal = Math.floor(v / 2); } else if (x.t === 'poison') it.poison = Math.max(1, Math.round(v / 2)); else { it.dmg = v + e; if (x.t === 'fire') it.burn = Math.ceil(v / 2); }
    out.dmg += it.dmg; out.block += it.block; out.heal += it.heal; out.poison += it.poison; out.items.push(it);
  }
  return out;
}
function slots(n) { const per = n <= 4 ? n : Math.ceil(n / 2), out = []; for (let i = 0; i < n; i++) { const r = i < per ? 0 : 1, c = r ? i - per : i, m = r ? n - per : per; out.push(new THREE.Vector3((c - (m - 1) / 2) * 0.98, 0.45, 1.2 + r * 0.98)); } return out; }
function tags() {
  const best = dice.filter((d) => d.t !== 'copy').sort((a, b) => b.val - a.val)[0];
  for (const d of dice) { let s = ''; if (d.mesh.visible && state === 'pick') { if (d.t === 'copy') s = '=' + (best ? best.val : 3); else if (has('seven') && d.val === 1) s = '7'; else if (d.val !== faceVal(d, d.k)) s = String(d.val); if (d.locked) s = (s ? s + ' ' : '') + 'stuck'; } if (s !== d.tagS) { d.tagS = s; d.tag.textContent = s; d.tag.hidden = !s; d.tag.className = d.locked ? 'lock' : ''; } }
}
function buildDice() {
  for (const d of dice) { scene.remove(d.mesh); scene.remove(d.ring); d.tag.remove(); } const sl = slots(run.bag.length);
  dice = run.bag.map((b, i) => { const mesh3 = new THREE.Mesh(dieGeo, [0, 1, 2, 3, 4, 5].map((k) => faceMat(b.t, faceVal(b, k)))); mesh3.castShadow = true; mesh3.visible = false; scene.add(mesh3); const ring = mesh(G.tor(0.52, 0.06, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd23f }), [sl[i].x, 0.14, sl[i].z], scene); ring.rotation.x = Math.PI / 2; ring.visible = false; ring.castShadow = false; return { t: b.t, plus: b.plus || 0, mesh: mesh3, ring, slot: sl[i], val: 1, k: 0, held: false, locked: false, lift: 0, tag: el('b', '', '', ui.tags), tagS: '' }; });
  dice.forEach((d) => { d.tag.hidden = true; });
}
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ax = new THREE.Vector3();
function rollOne(d, i, from) {
  d.k = (Math.random() * 6) | 0; d.val = faceVal(d, d.k); d.mesh.visible = true; d.mesh.scale.setScalar(1);
  const tq = new THREE.Quaternion().setFromAxisAngle(UPV, rand(-0.5, 0.5)).multiply(FQ[d.k]), axis = new THREE.Vector3(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)).normalize(), p0 = from || new THREE.Vector3(-1.7, 1.5, 0.3), spin = rand(16, 24), h = from ? 0.9 : 1.5; let b = 0;
  return tween(0.78 + i * 0.05, (_, k) => {
    const e = ease.out(k); d.mesh.position.set(lerp(p0.x, d.slot.x, e), d.slot.y + Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) ** 1.4 * h + (1 - e) * (p0.y - d.slot.y) * 0.3, lerp(p0.z, d.slot.z, e));
    d.mesh.quaternion.copy(tq).multiply(q1.setFromAxisAngle(axis, (1 - k) ** 2 * spin));
    const nb = k > 0.6 ? 2 : k > 0.2 ? 1 : 0; if (nb > b) { b = nb; noise(0.05, 0.12, 2600); beep(900 + Math.random() * 400, 0.03, 'square', 0.03); }
  }, { e: ease.lin, delay: i * 0.05 });
}
async function roll(list) {
  busy = true; hud(); tags(); gobHop = 1; sfx.whoosh();
  await Promise.all(list.map((d, i) => rollOne(d, i, d.mesh.visible ? d.mesh.position.clone() : null)));
  for (const d of list) { let chain = 0; while (d.t === 'boom' && faceVal(d, d.k) - d.plus === 6 && chain < 5) { chain++; const keep = d.val; fx.emit(d.mesh.position, 16, { colors: [0xff9f1c, 0xffd23f, 0xffffff], speed: 4, life: 0.5, size: 0.14 }); sfx.pop(); beep(200, 0.25, 'sawtooth', 0.1, 500); shake = 0.25; const sc = toScreen(d.mesh.position, camera); floatText(sc.x, sc.y - 20, 'BOOM!', '#ffb347', 24); await rollOne(d, 0, d.mesh.position.clone()); d.val += keep; } }
  busy = false; hud(); tags();
}
function spawnFoe() {
  const f = run.floor, def = FOES[(f - 1) % 8], lp = Math.floor((f - 1) / 8), sc = 1 + lp * 1.3 + ((f - 1) % 8) * 0.03;
  foe = { ...def, max: Math.round(def.hp * sc), hp: Math.round(def.hp * sc), atk: Math.round(def.atk * sc), block: 0, burn: 0, poison: 0, turn: 0, g: makeMon(def.k) }; nextIntent();
  const g = foe.g, s = g.userData.s; g.position.y = 9; tween(0.6, (k) => { g.position.y = lerp(9, 0, k); }, { e: ease.bounce }).then(() => { sfx.thud(); shake = def.boss ? 0.5 : 0.2; fx.emit({ x: 0, y: 0.2, z: -2.5 }, 14, { color: 0xb09070, speed: 3, up: 1, life: 0.5, size: 0.16 }); });
  tween(0.6, (k) => { g.scale.set(s * (1 + (1 - k) * 0.2), s * (1 - (1 - k) * 0.2), s); }, { delay: 0.6 });
  if (def.boss) { el('div', 'banner', def.n + '!', document.body).addEventListener('animationend', (e) => e.target.remove()); chord([196, 185, 175, 147], 0.4, 'sawtooth', 0.07, 0.14); }
}
function nextIntent() { if (foe.turn >= 2) foe.atk += 1 + Math.floor((run.floor - 1) / 8); const k = foe.pat[foe.turn % foe.pat.length]; foe.it = { k, v: k === 'big' ? foe.atk * 2 : k === 'def' ? Math.round(foe.atk * 1.6) : k === 'curse' ? Math.ceil(foe.atk / 2) : foe.atk }; foe.turn++; }
function hitFoe(n, col = 0xffffff, label = '') {
  const ab = Math.min(foe.block, n); foe.block -= ab; const dm = n - ab; foe.hp -= dm;
  const g = foe.g, s = g.userData.s, p = toScreen(new THREE.Vector3(rand(-0.6, 0.6), 1.9 + rand(-0.4, 0.4), -2.5), camera);
  floatText(p.x, p.y, dm ? label + '-' + dm : 'blocked', dm ? '#fff' : '#8ed0ff', 22 + Math.min(18, dm));
  fx.emit({ x: 0, y: 1.3, z: -2 }, 8 + Math.min(14, dm), { colors: [col, 0xffffff], speed: 5, life: 0.5, size: 0.15 }); noise(0.1, 0.2, 500 + dm * 60); beep(160 + dm * 12, 0.08, 'square', 0.06);
  g.userData.m.material.emissiveIntensity = 0.8; tween(0.25, (k) => { g.userData.m.material.emissiveIntensity = 0.8 * (1 - k); g.scale.set(s * (1 + (1 - k) * 0.16), s * (1 - (1 - k) * 0.16), s); g.position.z = -2.5 - (1 - k) * 0.25; });
  shake = Math.max(shake, Math.min(0.4, 0.08 + dm * 0.02)); hud();
}
function mePos() { const r = ui.mehp.parentElement.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top }; }
async function attack() {
  if (state !== 'pick' || busy) return; busy = true; state = 'anim'; const sc = score(); hud(); tags(); dice.forEach((d) => { d.ring.visible = false; });
  if (sc.name) { el('div', 'banner', `${sc.name}<br>x${sc.mult}`, document.body).addEventListener('animationend', (e) => e.target.remove()); chord([523, 659, 784, 1047].slice(0, 2 + Math.min(2, Math.floor(sc.mult))), 0.25); await wait(0.55); }
  gobHop = 1;
  for (const it of sc.items) {
    const d = it.d, p0 = d.mesh.position.clone(), toMe = it.block && !it.dmg, p1 = toMe ? new THREE.Vector3(gob.position.x, 1.2, gob.position.z) : new THREE.Vector3(rand(-0.3, 0.3), 1.3, -2.3); sfx.whoosh();
    await tween(0.2, (k) => { d.mesh.position.lerpVectors(p0, p1, k); d.mesh.position.y += Math.sin(k * Math.PI) * 1.2; d.mesh.rotation.x += 0.5; d.mesh.rotation.z += 0.4; }, { e: ease.in });
    d.mesh.visible = false; const col = new THREE.Color(DICE[it.t].c).getHex();
    if (it.dmg) hitFoe(it.dmg, col);
    if (it.burn) { foe.burn += it.burn; } if (it.poison) { foe.poison += it.poison; const p = toScreen(p1, camera); floatText(p.x, p.y, 'poison +' + it.poison, '#b6ff5c', 20); fx.emit(p1, 10, { color: 0x8fd92f, speed: 3, life: 0.5, size: 0.14 }); sfx.pop(); }
    if (it.block) { block += it.block; const p = mePos(); floatText(p.x, p.y, 'block +' + it.block, '#8ed0ff', 20); beep(700, 0.08, 'triangle', 0.1); fx.emit(p1, 8, { color: 0x3d8bff, speed: 2, life: 0.4, size: 0.13 }); }
    if (it.heal) { run.hp = Math.min(run.max, run.hp + it.heal); const p = mePos(); floatText(p.x + 60, p.y, '+' + it.heal, '#8effa5', 20); }
    hud(); await wait(0.06); if (foe.hp <= 0) break;
  }
  dice.forEach((d) => { d.mesh.visible = false; d.held = false; d.locked = false; }); tags();
  if (foe.hp <= 0) return win();
  await wait(0.35); await foeTurn();
}
async function foeTurn() {
  if (foe.burn) { hitFoe(foe.burn, 0xff5a36, 'burn '); foe.burn = 0; await wait(0.4); }
  if (foe.poison) { hitFoe(foe.poison, 0x8fd92f, 'poison '); foe.poison = Math.max(0, foe.poison - 1); await wait(0.4); }
  if (foe.hp <= 0) return win();
  foe.block = 0; const it = foe.it, g = foe.g;
  if (it.k === 'def') { foe.block = it.v; beep(500, 0.2, 'triangle', 0.1, 200); const p = toScreen(new THREE.Vector3(0, 2, -2.5), camera); floatText(p.x, p.y, 'shield +' + it.v, '#8ed0ff', 22); await tween(0.4, (k) => { g.position.y = Math.sin(k * Math.PI) * 0.5; }); }
  else {
    await tween(0.22, (k) => { g.position.z = -2.5 - k * 0.7; g.rotation.x = -k * 0.2; }); sfx.whoosh();
    await tween(0.16, (k) => { g.position.z = lerp(-3.2, 0.2, k); g.rotation.x = lerp(-0.2, 0.25, k); }, { e: ease.in });
    const tk = Math.max(0, it.v - block); block = Math.max(0, block - it.v); run.hp -= tk; shake = tk ? 0.6 : 0.2; const p = mePos();
    floatText(p.x, p.y - 10, tk ? '-' + tk : 'blocked!', tk ? '#ff7a7a' : '#8ed0ff', 30); if (tk) { sfx.bad(); noise(0.25, 0.3, 300); $('.vig').style.background = 'radial-gradient(ellipse at 50% 42%,transparent 30%,rgba(190,20,40,.75) 100%)'; setTimeout(() => { $('.vig').style.background = ''; }, 200); } else beep(800, 0.1, 'triangle', 0.12);
    if (it.k === 'curse') { const d = pick(dice); d.locked = true; toast('Cursed! One die is stuck next turn.', 1600); }
    hud(); await tween(0.35, (k) => { g.position.z = lerp(0.2, -2.5, k); g.rotation.x = lerp(0.25, 0, k); });
  }
  if (run.hp <= 0) return lose();
  nextIntent(); await wait(0.2); newTurn();
}
async function newTurn() {
  block = has('skin') ? 3 : 0; rerolls = 2 + (has('hand') ? 1 : 0); state = 'pick'; saveRun(); hud();
  await roll(dice);
  if (!save.tip) { save.tip = 1; save.save(); toast('Tap the dice you like to keep them. Then Reroll or Attack!', 4200); }
}
function saveRun() { save.run = { floor: run.floor, hp: run.hp, max: run.max, bag: run.bag, relics: run.relics, gems: run.gems }; save.save(); }
async function win() {
  const boss = foe.boss, g = foe.g; sfx.win(); fx.emit({ x: 0, y: 1.5, z: -2.5 }, 60, { colors: CONFETTI, speed: 7, up: 3, life: 1.2, size: 0.2 });
  await tween(0.6, (k) => { g.rotation.y = k * 9; const s = g.userData.s * (1 - k); g.scale.set(s, s, s); }, { e: ease.in }); scene.remove(g); foe = null;
  const earn = boss ? 4 : 1; run.gems += earn; save.gems += earn; save.best = Math.max(save.best, run.floor); const healed = Math.min(run.max - run.hp, 2 + (has('tooth') ? 5 : 0)); run.hp += healed; run.floor++; saveRun(); hud();
  const before = pool().length; void before;
  const opts = rewardOpts(boss);
  const m = modal(`<h2>${boss ? 'Boss down!' : 'Monster bonked!'}</h2><p><i class="gem"></i>+${earn} gem${earn > 1 ? 's' : ''}${healed ? ` · healed ${healed}` : ''}</p><p><b>Pick one prize</b></p><div class="picks">${opts.map((o, i) => `<button class="pick" data-i="${i}">${o.img ? `<img alt="" src="${o.img}">` : `<span class="ic">${o.ic}</span>`}<span><b>${o.n}</b><span>${o.d}</span></span></button>`).join('')}</div>`);
  m.querySelectorAll('.pick').forEach((b) => { b.onclick = () => { opts[+b.dataset.i].go(); sfx.coin(4); m.close(); saveRun(); startFight(); }; });
}
function rewardOpts(boss) {
  const o = [], ps = pool(), mk = (t) => ({ n: 'New ' + DICE[t].n, d: DICE[t].d, img: faceURL(t, t === 'big' ? 12 : 6), go: () => run.bag.push({ t, plus: 0 }) });
  const extra = [];
  if (run.bag.length < 8) { const t1 = pick(ps); o.push(mk(t1)); const rest = ps.filter((t) => t !== t1); if (rest.length) extra.push(mk(pick(rest))); }
  const i = (Math.random() * run.bag.length) | 0, b = run.bag[i]; if ((b.plus || 0) < 2 && b.t !== 'copy') extra.push({ n: 'Sharpen a die', d: `Your ${DICE[b.t].n} gets +1 on every side.`, img: faceURL(b.t, Math.min(faceVal(b, 5) + 1, 99)), go: () => { b.plus = (b.plus || 0) + 1; } });
  extra.push({ n: 'Big snack', d: 'Heal 12 and get +4 max health.', ic: I.heart, go: () => { run.max += 4; run.hp = Math.min(run.max, run.hp + 12); } });
  const left = Object.keys(RELICS).filter((r) => !run.relics.includes(r)); if (left.length && (boss || Math.random() < 0.45)) { const r = pick(left); extra.push({ n: RELICS[r][0], d: RELICS[r][1], ic: I.star, go: () => run.relics.push(r), relic: 1 }); }
  extra.sort(() => Math.random() - 0.5); if (boss) extra.sort((a, c) => (c.relic || 0) - (a.relic || 0));
  return o.concat(extra).slice(0, 3);
}
async function lose() {
  state = 'over'; sfx.lose(); const fl = run.floor, gm = run.gems, before = pool().length; save.run = null; save.best = Math.max(save.best, fl - 1); save.save();
  await tween(0.5, (k) => { gob.rotation.z = k * 1.5; gob.position.y = Math.sin(k * 3) * 0.3; });
  const newDie = UNLOCK.filter((u) => save.gems >= u[1] && save.gems - gm < u[1]).map((u) => DICE[u[0]].n);
  const m = modal(`<h2>Bonked!</h2><p>You reached floor ${fl} and earned <i class="gem"></i>${gm} gems.</p>${newDie.length ? `<p><b>New dice unlocked: ${newDie.join(', ')}!</b></p>` : ''}<div class="row"><button class="btn big green" id="again">Try again</button></div><div class="row"><button class="btn alt" id="home-b">Home</button></div>`); void before;
  $('#again', m).onclick = () => { m.close(); goHome(); newRun(); }; $('#home-b', m).onclick = () => { m.close(); goHome(); };
}
function goHome() { if (foe) { scene.remove(foe.g); foe = null; } for (const d of dice) { scene.remove(d.mesh); scene.remove(d.ring); d.tag.remove(); } dice = []; run = null; state = 'home'; busy = false; gob.rotation.z = 0; hud(); }
function startFight() { state = 'anim'; busy = true; buildDice(); spawnFoe(); hud(); if (run.floor === 9) toast('You beat the dragon! The monsters get tougher now.', 3500); wait(1.3).then(newTurn); }
function newRun() { run = save.run ? { ...save.run } : { floor: 1, hp: 40, max: 40, bag: [{ t: 'basic' }, { t: 'basic' }, { t: 'basic' }, { t: 'shield' }], relics: [], gems: 0 }; sfx.win(); startFight(); }
function openBag() {
  sfx.tap(); const m = modal(`<h2>Your dice</h2><div class="bagl">${run.bag.map((b) => `<div><img alt="" src="${faceURL(b.t, faceVal(b, 5))}"><span><b>${DICE[b.t].n}${b.plus ? ' +' + b.plus : ''}</b><br>${DICE[b.t].d}</span></div>`).join('')}</div><p>Combos: Pair x1.2 · Triple x1.5 · Straight of 4 x1.5 · Straight of 5 x2 · Four x2 · Five x3</p><div class="row"><button class="btn alt" id="close">Back</button><button class="btn red" id="quit">Quit run</button></div>`);
  $('#close', m).onclick = () => m.close(); $('#quit', m).onclick = () => { m.close(); if (busy) { toast('Wait for the dice to stop first.'); return; } save.run = null; save.save(); goHome(); };
}

// ---------- input ----------
S.canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'pick' || busy) return; let best = null, bd = 44;
  for (const d of dice) { if (!d.mesh.visible) continue; const p = toScreen(d.mesh.position, camera), dd = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (dd < bd) { bd = dd; best = d; } }
  if (!best) return; if (best.locked) { sfx.bad(); toast('That die is stuck this turn.', 1200); return; }
  best.held = !best.held; beep(best.held ? 660 : 440, 0.07, 'triangle', 0.1); hud();
});
ui.reroll.onclick = () => { if (state !== 'pick' || busy || rerolls <= 0) return; const l = dice.filter((d) => !d.held && !d.locked); if (!l.length) return; rerolls--; roll(l); };
ui.attack.onclick = attack; ui.bag.onclick = openBag; $('#btn-play').onclick = () => { if (state === 'home') newRun(); };

// ---------- frame ----------
const CP = new THREE.Vector3(0, 8.6, 9.4), CT = new THREE.Vector3(0, 0.9, -0.4), tv = new THREE.Vector3();
S.onResize = () => { const f = Math.max(1, 0.47 / camera.aspect); camera.position.copy(CT).add(tv.copy(CP).sub(CT).multiplyScalar(f)); camera.lookAt(CT); S.base = camera.position.clone(); };
S.onResize();
function frame(dt, t) {
  shake = Math.max(0, shake - dt * 1.5); camera.position.copy(S.base); camera.position.x += Math.sin(t * 61) * shake * 0.35; camera.position.y += Math.cos(t * 53) * shake * 0.35;
  candles.forEach((c, i) => { const f = 1 + Math.sin(t * 11 + i * 3) * 0.08 + Math.sin(t * 23 + i) * 0.05; c.p.intensity = 14 * f; c.f.scale.set(0.55 * f, 0.8 * f, 1); });
  dust.rotation.y = t * 0.02; dust.position.y = Math.sin(t * 0.3) * 0.2;
  const home = state === 'home'; gobHop = Math.max(0, gobHop - dt * 2.5);
  gob.position.x = damp(gob.position.x, home ? 0 : -1.95, 5, dt); gob.position.z = damp(gob.position.z, home ? 1.3 : 0.1, 5, dt); gob.rotation.y = damp(gob.rotation.y, home ? 0 : 2.5, 5, dt);
  const gs = home ? 1.35 : 1; gob.scale.set(gs, gs * (1 + Math.sin(t * 3) * 0.03), gs); if (state !== 'over') gob.position.y = Math.abs(Math.sin(gobHop * Math.PI * 2)) * gobHop * 0.6;
  showDie.visible = home; if (home) { showDie.position.set(0.95, 2.4 + Math.sin(t * 2) * 0.15, 1.5); showDie.rotation.set(t * 1.3, t * 1.7, 0); }
  if (foe) { const g = foe.g; if (g.userData.fly) g.userData.m.position.y = 0.25 + Math.sin(t * 2.2) * 0.14; else g.userData.m.scale.y = 1 + Math.sin(t * 2.4) * 0.025; }
  for (const d of dice) {
    if (state === 'pick' && !busy && d.mesh.visible) { d.lift = damp(d.lift, d.held ? 1 : 0, 14, dt); d.mesh.position.y = d.slot.y + d.lift * 0.3 + (d.held ? Math.sin(t * 4 + d.slot.x) * 0.03 : 0); }
    d.ring.visible = state === 'pick' && d.mesh.visible && (d.held || d.locked); if (d.ring.visible) { d.ring.material.color.set(d.locked ? 0xa45cff : 0xffd23f); d.ring.scale.setScalar(1 + Math.sin(t * 5) * 0.04); }
    if (!d.tag.hidden) { const p = toScreen(tv.copy(d.mesh.position).setY(d.mesh.position.y + 0.55), camera); d.tag.style.left = p.x + 'px'; d.tag.style.top = p.y + 'px'; }
  }
  fx.update(dt); S.renderer.render(scene, camera);
}
boot(() => { hud(); loop(frame); });
window.__g = { save, get run() { return run; }, get foe() { return foe; }, get dice() { return dice; }, get state() { return state; }, get busy() { return busy; }, attack };
