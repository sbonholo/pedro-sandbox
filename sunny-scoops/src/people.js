// The little people: you, the beach visitors and the stall keepers. One body shape, many looks and poses.
import * as THREE from 'three';
import {Batch, G, M, MAT, lerp, pick, TAU} from './util.js';

export const SKINS = ['#f6cfa8', '#eab98a', '#d39a6a', '#b0764a', '#8a5a3a', '#6b4329'];
export const HAIRS = ['#2a1d16', '#4a2f1e', '#7a4a26', '#c98a3a', '#e8c66a', '#b5462e', '#1b1b22', '#d9d5cf'];
export const BRIGHTS = ['#ff5c8a', '#2ec4a6', '#ffc93c', '#4aa3ff', '#ff8a3d', '#a06bff', '#ffffff', '#e2483d', '#31c46b', '#1f6fd6', '#ff7bd8', '#19b3c9'];

const limbs = new Map();
function limb(r, len, top, bot, split) {
  const k = [r, len, top, bot, split].join();
  if (limbs.has(k)) return limbs.get(k);
  const g = new THREE.CapsuleGeometry(r, len, 4, 8).toNonIndexed(); g.translate(0, -(len / 2 + r * 0.45), 0);
  const p = g.attributes.position, a = new Float32Array(p.count * 3), ct = new THREE.Color(top), cb = new THREE.Color(bot);
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, c = y > split ? ct : cb; for (let j = 0; j < 3; j++) { a[(i + j) * 3] = c.r; a[(i + j) * 3 + 1] = c.g; a[(i + j) * 3 + 2] = c.b; } }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); limbs.set(k, g); return g;
}
const torso = new THREE.CapsuleGeometry(0.235, 0.3, 5, 12);

function bodyGeo(o) {
  const b = new Batch(), top = o.top || o.skin;
  b.add(torso, top, M(0, 1.12, 0, 0, 0, 0, 1, 1, 0.8));
  b.add(G.cyl, o.shorts, M(0, 0.87, 0, 0, 0, 0, 0.5, 0.27, 0.41));
  b.add(G.sph, o.skin, M(0, 1.66, 0, 0, 0, 0, 0.5));
  b.add(G.cyl8, o.skin, M(0, 1.42, 0, 0, 0, 0, 0.17, 0.12, 0.17));
  if (o.glasses) b.add(G.box, '#1d2530', M(0, 1.69, 0.215, 0, 0, 0, 0.36, 0.085, 0.07));
  else for (const s of [-1, 1]) b.add(G.sph8, '#23180f', M(s * 0.095, 1.69, 0.222, 0, 0, 0, 0.062, 0.075, 0.04));
  b.add(G.sph8, '#b4553f', M(0, 1.585, 0.232, 0, 0, 0, 0.09, 0.03, 0.03));
  for (const s of [-1, 1]) b.add(G.sph8, '#f08f86', M(s * 0.16, 1.62, 0.185, 0, 0, 0, 0.07, 0.045, 0.03));
  const h = o.hair, hs = o.style;
  if (hs !== 'bald') {
    b.add(G.half, h, M(0, 1.675, -0.012, -0.28, 0, 0, 0.545));
    if (hs === 'long') b.add(G.sph, h, M(0, 1.5, -0.13, 0, 0, 0, 0.5, 0.62, 0.3));
    if (hs === 'bun') b.add(G.sph8, h, M(0, 1.96, -0.06, 0, 0, 0, 0.2));
    if (hs === 'pony') { b.add(G.sph8, h, M(0, 1.72, -0.3, 0, 0, 0, 0.16)); b.add(G.sph8, h, M(0, 1.52, -0.34, 0.3, 0, 0, 0.12, 0.3, 0.12)); }
    if (hs === 'curly') for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.add(G.sph8, h, M(Math.sin(a) * 0.2, 1.84 + Math.cos(a * 2) * 0.02, Math.cos(a) * 0.2 - 0.03, 0, 0, 0, 0.2)); }
  }
  if (o.hat === 'sun') { b.add(G.cyl, o.hatCol, M(0, 1.83, 0, 0.06, 0, 0, 0.92, 0.03, 0.92)); b.add(G.cyl, o.hatCol, M(0, 1.9, 0, 0.06, 0, 0, 0.47, 0.16, 0.47)); b.add(G.cyl, '#ffffff', M(0, 1.86, 0, 0.06, 0, 0, 0.485, 0.05, 0.485)); }
  if (o.hat === 'cap') { b.add(G.half, o.hatCol, M(0, 1.7, 0, -0.1, 0, 0, 0.57)); b.add(G.box, o.hatCol, M(0, 1.78, 0.3, 0.15, 0, 0, 0.32, 0.03, 0.24)); }
  if (o.hat === 'vendor') { b.add(G.box, '#ffffff', M(0, 1.96, 0, 0, 0, 0, 0.34, 0.17, 0.48)); b.add(G.box, o.hatCol, M(0, 1.895, 0, 0, 0, 0, 0.36, 0.06, 0.5)); }
  if (o.apron) { b.add(G.box, o.apron, M(0, 1.0, 0.185, 0, 0, 0, 0.36, 0.5, 0.05)); b.add(G.box, '#ffffff', M(0, 0.93, 0.215, 0, 0, 0, 0.16, 0.12, 0.02)); }
  return b.geo();
}

export function randomLook(r, kid) {
  const girl = r() < 0.5, skin = pick(SKINS, r), suit = pick(BRIGHTS, r);
  return {
    skin, hair: pick(HAIRS, r), style: girl ? pick(['long', 'bun', 'pony', 'curly', 'long'], r) : pick(['short', 'short', 'curly', 'bald', 'short'], r),
    top: girl ? suit : (r() < 0.45 ? pick(BRIGHTS, r) : null), shorts: girl ? suit : pick(BRIGHTS, r), sleeve: 0,
    hat: r() < 0.3 ? pick(['sun', 'cap'], r) : null, hatCol: pick(['#fff3d6', '#ff5c8a', '#4aa3ff', '#ffc93c', '#f4f1ea'], r), glasses: r() < 0.22,
    scale: kid ? 0.6 + r() * 0.14 : 0.93 + r() * 0.14, kid,
  };
}

export function makePerson(o) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const body = new THREE.Mesh(bodyGeo(o), MAT.vc); body.castShadow = true; rig.add(body);
  const sleeve = o.sleeve && o.top ? o.top : o.skin;
  const mk = (x, y, geo) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(geo, MAT.vc); m.castShadow = !o.lite; p.add(m); rig.add(p); return p; };
  const armG = limb(0.082, 0.5, sleeve, o.skin, -0.2), legG = limb(0.105, 0.6, o.shorts, o.skin, -0.24);
  const armA = mk(0.31, 1.36, armG), armB = mk(-0.31, 1.36, armG), legA = mk(0.12, 0.8, legG), legB = mk(-0.12, 0.8, legG);
  const hand = new THREE.Object3D(); hand.position.set(0, -0.6, 0.02); armA.add(hand);
  const hand2 = new THREE.Object3D(); hand2.position.set(0, -0.6, 0.02); armB.add(hand2);
  g.scale.setScalar(o.scale || 1);
  return {g, rig, body, armA, armB, legA, legB, hand, hand2, o, ph: Math.random() * TAU, seed: Math.random() * 10, sw: 0, c: {aA: 0, aB: 0, lA: 0, lB: 0, zA: 0.08, zB: -0.08, y: 0, rx: 0}};
}
export function disposePerson(P) { P.body.geometry.dispose(); P.g.removeFromParent(); }

// set the pose for this frame. Poses blend smoothly from one to the next.
export function pose(P, mode, t, dt) {
  const s = Math.sin(P.ph), c = Math.cos(P.ph), sd = P.seed;
  let aA = 0, aB = 0, lA = 0, lB = 0, zA = 0.08, zB = -0.08, y = 0, rx = 0, snap = 14;
  switch (mode) {
    case 'walk': lA = -s * 0.7; lB = s * 0.7; aA = s * 0.55; aB = -s * 0.55; y = Math.abs(c) * 0.05; snap = 30; break;
    case 'run': lA = -s * 0.95; lB = s * 0.95; aA = s * 0.9; aB = -s * 0.9; y = Math.abs(c) * 0.09; rx = 0.13; snap = 30; break;
    case 'walkhold': lA = -s * 0.7; lB = s * 0.7; aA = -1.15; aB = -s * 0.5; y = Math.abs(c) * 0.05; snap = 30; break;
    case 'push': lA = -s * 0.7; lB = s * 0.7; aA = aB = -1.22; rx = 0.1; y = Math.abs(c) * 0.04; snap = 30; break;
    case 'pushidle': aA = aB = -1.22; rx = 0.04; break;
    case 'sit': y = -0.5; lA = -1.42; lB = -1.5; aA = 0.5; aB = 0.5; zA = 0.3; zB = -0.3; rx = -0.12; break;
    case 'lie': y = 0.3; rx = -Math.PI / 2 + 0.02; aA = -2.9; zA = 0.5; aB = 0.1; lA = -0.05; lB = 0.1; break;
    case 'wave': zA = 2.5 + Math.sin(t * 9 + sd) * 0.35; aB = 0.05; y = Math.abs(Math.sin(t * 4 + sd)) * 0.05; break;
    case 'hold': aA = -1.15; aB = Math.sin(t * 1.6 + sd) * 0.05; break;
    case 'eat': aA = -1.8 + Math.sin(t * 3.2 + sd) * 0.28; zA = -0.25; aB = 0.04; break;
    case 'siteat': y = -0.5; lA = -1.42; lB = -1.5; aB = 0.5; zB = -0.3; aA = -1.8 + Math.sin(t * 3.2 + sd) * 0.28; zA = -0.25; rx = -0.08; break;
    case 'cheer': zA = 2.7; zB = -2.7; y = Math.abs(Math.sin(t * 8 + sd)) * 0.28; break;
    case 'chop': aA = aB = lerp(-2.7, -0.55, P.sw); zA = -0.25; zB = 0.25; rx = lerp(-0.12, 0.3, P.sw); snap = 40; break;
    case 'hammer': aA = -1.5 + Math.sin(t * 15) * 0.55; aB = -0.9; rx = 0.2; snap = 40; break;
    case 'fish': aA = -1.05 + Math.sin(t * 1.3) * 0.04; aB = -0.95; zA = -0.2; zB = 0.2; break;
    case 'reel': aA = -1.3 + Math.sin(t * 16) * 0.1; aB = -1.1 + Math.cos(t * 16) * 0.2; zA = -0.2; zB = 0.2; rx = -0.15; break;
    case 'scoop': aA = -1.25 + Math.sin(t * 10) * 0.25; aB = -1.0; rx = 0.12; break;
    case 'swim': y = 0; aA = -1.6 + s * 0.9; aB = -1.6 - s * 0.9; lA = s * 0.3; lB = -s * 0.3; rx = 0.15; snap = 30; break;
    default: aA = Math.sin(t * 1.6 + sd) * 0.05; aB = -aA; y = Math.sin(t * 2 + sd) * 0.008;
  }
  const k = 1 - Math.exp(-dt * snap), q = P.c;
  q.aA = lerp(q.aA, aA, k); q.aB = lerp(q.aB, aB, k); q.lA = lerp(q.lA, lA, k); q.lB = lerp(q.lB, lB, k);
  q.zA = lerp(q.zA, zA, k); q.zB = lerp(q.zB, zB, k); q.y = lerp(q.y, y, k); q.rx = lerp(q.rx, rx, k);
  P.armA.rotation.set(q.aA, 0, q.zA); P.armB.rotation.set(q.aB, 0, q.zB); P.legA.rotation.x = q.lA; P.legB.rotation.x = q.lB;
  P.rig.position.y = q.y; P.rig.rotation.x = q.rx;
}
