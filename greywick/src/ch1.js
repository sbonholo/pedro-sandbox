// Chapter 1: Greywick Woods. Find four of Biscuit's things while something with antlers follows you.
import * as THREE from 'three';
import { A } from './audio.js';
import { M, canvasTex, grassTex } from './tex.js';
import { Grid, planeGeo, mergeT, inst } from './grid.js';
import { makeCrow } from './rig.js';
import { rand, clamp } from './core.js';

const S = 96, LM = { start: [48, 89], camp: [20, 64], car: [76, 60], well: [40, 36], cabin: [74, 24], mine: [46, 7] };
const TRAILS = [['start', 'camp'], ['start', 'car'], ['camp', 'well'], ['car', 'cabin'], ['well', 'mine'], ['cabin', 'mine'], ['car', 'well'], ['start', 'well']];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const segDist = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
const trailD = (x, z) => Math.min(...TRAILS.map(([a, b]) => segDist(x, z, LM[a], LM[b])));
export const poster = () => canvasTex(256, 330, (x) => { x.fillStyle = '#d9d2bf'; x.fillRect(0, 0, 256, 330); x.fillStyle = '#1a1612'; x.font = '900 46px Georgia,serif'; x.textAlign = 'center'; x.fillText('LOST DOG', 128, 54); x.fillStyle = '#b9742f'; x.beginPath(); x.ellipse(128, 160, 62, 56, 0, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(70, 130); x.lineTo(62, 76); x.lineTo(104, 112); x.fill(); x.beginPath(); x.moveTo(186, 130); x.lineTo(194, 76); x.lineTo(152, 112); x.fill(); x.fillStyle = '#e9d5b0'; x.beginPath(); x.ellipse(128, 180, 30, 26, 0, 0, 6.3); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(104, 148, 7, 0, 6.3); x.arc(152, 148, 7, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(128, 172, 9, 6, 0, 0, 6.3); x.fill(); x.font = '900 40px Georgia,serif'; x.fillStyle = '#1a1612'; x.fillText('BISCUIT', 128, 268); x.font = '400 20px Georgia,serif'; x.fillText('Please help me find him', 128, 304); x.globalAlpha = 0.25; x.fillStyle = '#5a4a30'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * 256, Math.random() * 330, Math.random() * 30, 2); });
export const signTex = (lines, bg = '#3a2a18', fg = '#e0d4b8', w = 512, h = 256) => canvasTex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.globalAlpha = 0.3; for (let i = 0; i < 60; i++) { x.fillStyle = i % 2 ? '#000' : '#6a5030'; x.fillRect(0, Math.random() * h, w, 1 + Math.random() * 2); } x.globalAlpha = 1; x.fillStyle = fg; x.textAlign = 'center'; lines.forEach(([t, s], i) => { x.font = `900 ${s}px Georgia,serif`; x.fillText(t, w / 2, h * ((i + 0.72) / lines.length) + s * 0.1); }); });

export default {
  title: 'Greywick Woods', amb: 'forest', surf: 'dirt', power: 46,
  build(G) {
    const sc = G.scene, P = G.P, R = rng(77), mk = (geo, mat, x = 0, y = 0, z = 0, ry = 0, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = sh; m.receiveShadow = true; sc.add(m); return m; };
    sc.background = new THREE.Color(0x060a11); sc.fog = new THREE.FogExp2(0x060a11, 0.047);
    sc.add(new THREE.HemisphereLight(0x46608c, 0x0c1012, 1.25)); const moon = new THREE.DirectionalLight(0x7f9cc8, 0.75); moon.position.set(-30, 60, -20); sc.add(moon);
    const g = new Grid(Array(32).fill('.'.repeat(32)), 3); G.grid = g;
    mk(planeGeo(-40, -40, S + 40, S + 40, 0, 5, true, 2.6, 0.2), M('ground', { roughness: 1 }), 0, -0.05, 0, 0, false);
    const bark = M('bark', { roughness: 1 }, 2, 5), barkS = M('bark', { roughness: 1 }), leaf = M('leaves', { roughness: 1 }), rock = M('rock', { roughness: 0.95 }), plank = M('planks', { roughness: 0.9 }), rust = M('rust', { roughness: 0.8, metalness: 0.3 }), blackM = new THREE.MeshBasicMaterial({ color: 0x000000 });
    // ----- trees -----
    const trees = [], near = (x, z, d) => trees.some((t) => Math.abs(t.x - x) < d && Math.abs(t.z - z) < d && Math.hypot(t.x - x, t.z - z) < d);
    const clearR = { start: 5.5, camp: 6.5, car: 6, well: 5, cabin: 7.5, mine: 8 };
    const okSpot = (x, z, tr = 2.3) => trailD(x, z) > tr && !Object.keys(LM).some((k) => Math.hypot(LM[k][0] - x, LM[k][1] - z) < clearR[k]);
    for (let i = 0; i < 1500 && trees.length < 470; i++) { const edge = i % 4 === 0, x = edge ? (R() < 0.5 ? R() * 5 : S - R() * 5) : R() * S, z = edge && R() < 0.5 ? R() * S : edge ? (R() < 0.5 ? R() * 5 : S - R() * 5) : R() * S; const xx = edge && R() < 0.5 ? R() * S : x; if (!okSpot(xx, z) || near(xx, z, edge ? 1.6 : 2.5)) continue; if (z < 4.5 && Math.abs(xx - 46) < 30) continue; trees.push({ x: xx, z, s: 0.7 + R() * 0.9, ry: R() * 6, lean: (R() - 0.5) * 0.09 }); }
    sc.add(inst(new THREE.CylinderGeometry(0.2, 0.33, 11, 9, 1), bark, trees.map((t) => [[t.x, 5.3, t.z], [t.lean, t.ry, t.lean * 0.7], [t.s, 1, t.s]])));
    sc.add(inst(new THREE.CylinderGeometry(0.31, 0.62, 0.7, 9, 1), barkS, trees.map((t) => [[t.x, 0.25, t.z], [0, t.ry, 0], [t.s, 1, t.s]])));
    sc.add(inst(new THREE.IcosahedronGeometry(1, 1), leaf, trees.flatMap((t) => [[[t.x, 9.5 + t.s, t.z], [0, t.ry, 0], [3.2 * t.s, 2.2, 3.2 * t.s]], [[t.x + Math.sin(t.ry) * 2, 8 + t.s * 2, t.z + Math.cos(t.ry) * 2], [0, 0, 0], [2.2, 1.6, 2.2]]]), false));
    sc.add(inst(new THREE.CylinderGeometry(0.015, 0.05, 1.7, 5), barkS, trees.flatMap((t, i) => [0, 1].map((k) => { const a = t.ry + k * 2.4 + i, h = 1.9 + ((i * 7 + k * 13) % 30) / 10; return [[t.x + Math.sin(a) * 0.85 * t.s, h, t.z + Math.cos(a) * 0.85 * t.s], [Math.cos(a) * 1.25, 0, -Math.sin(a) * 1.25], 1]; }))));
    trees.forEach((t) => g.addCircle(t.x, t.z, 0.33 * t.s));
    // ----- undergrowth, rocks, logs -----
    const tuft = mergeT([[new THREE.PlaneGeometry(1, 0.7), [0, 0.33, 0]], [new THREE.PlaneGeometry(1, 0.7), [0, 0.33, 0], [0, Math.PI / 2, 0]]]), tl = [];
    for (let i = 0; i < 2600 && tl.length < 1700; i++) { const x = R() * S, z = R() * S; if (trailD(x, z) < 1.3) continue; tl.push([[x, -0.03, z], [0, R() * 3, 0], [0.7 + R() * 0.8, 0.6 + R() * 0.9, 0.7 + R() * 0.8]]); }
    sc.add(inst(tuft, new THREE.MeshStandardMaterial({ map: grassTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, color: 0xb9c4a6 }), tl, false));
    const bl = [], rl = []; for (let i = 0; i < 400; i++) { const x = R() * S, z = R() * S; if (!okSpot(x, z, 1.8)) continue; if (bl.length < 120 && i % 2) bl.push([[x, 0.3, z], [0, R() * 6, 0], [0.6 + R() * 0.7, 0.4 + R() * 0.4, 0.6 + R() * 0.7]]); else if (rl.length < 80) { const s = 0.3 + R() * R() * 1.3; rl.push([[x, s * 0.25, z], [R() * 6, R() * 6, R() * 6], [s, s * 0.7, s]]); if (s > 0.8) g.addCircle(x, z, s * 0.75); } }
    sc.add(inst(new THREE.IcosahedronGeometry(1, 1), leaf, bl, false)); sc.add(inst(new THREE.DodecahedronGeometry(1, 1), rock, rl));
    const logs = []; for (let i = 0; i < 60 && logs.length < 12; i++) { const x = 8 + R() * (S - 16), z = 8 + R() * (S - 16), a = R() * 3; if (!okSpot(x, z, 3.5) || near(x, z, 2.8)) continue; logs.push([[x, 0.2, z], [Math.PI / 2, 0, a], 1]); for (const k of [-1.6, -0.8, 0, 0.8, 1.6]) g.addCircle(x - Math.sin(a) * k, z + Math.cos(a) * k * 0 + Math.cos(a + Math.PI / 2) * 0 + (Math.cos(a) * k), 0.3); }
    sc.add(inst(new THREE.CylinderGeometry(0.24, 0.29, 4.4, 9), bark, logs));
    // moon glow
    const moonS = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(220,232,255,1)'); gr.addColorStop(0.12, 'rgba(200,218,255,.9)'); gr.addColorStop(0.2, 'rgba(120,150,210,.25)'); gr.addColorStop(1, 'rgba(120,150,210,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }), fog: false, transparent: true, depthWrite: false })); moonS.scale.setScalar(40); sc.add(moonS);
    // ----- start: sign, lamp post, bike, posters -----
    const [sx, sz] = LM.start; mk(mergeT([[new THREE.BoxGeometry(0.12, 2.3, 0.12), [0, 1.15, 0]], [new THREE.BoxGeometry(0.12, 2.3, 0.12), [1.7, 1.15, 0]]]), plank, sx - 3.4, 0, sz - 4.2, 0.25);
    mk(new THREE.BoxGeometry(2, 1, 0.06), new THREE.MeshStandardMaterial({ map: signTex([['GREYWICK WOODS', 54], ['KEEP OUT AFTER DARK', 36]]), roughness: 0.9 }), sx - 2.6, 1.75, sz - 4.0, 0.25);
    const bulb = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffc070, emissiveIntensity: 2 }); mk(mergeT([[new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8), [0, 2.3, 0]], [new THREE.BoxGeometry(0.9, 0.08, 0.1), [0.4, 4.55, 0]]]), rust, sx + 3.2, 0, sz - 1.5); mk(new THREE.BoxGeometry(0.34, 0.12, 0.22), bulb, sx + 3.95, 4.47, sz - 1.5, 0, false); G.lamp({ x: sx + 3.9, y: 4.2, z: sz - 1.5, color: 0xffb060, power: 26, dist: 15, flick: 0.2, bulb });
    g.addCircle(sx + 3.2, sz - 1.5, 0.15);
    const bike = mk(mergeT([[new THREE.TorusGeometry(0.33, 0.025, 6, 18), [-0.5, 0, 0]], [new THREE.TorusGeometry(0.33, 0.025, 6, 18), [0.5, 0, 0]], [new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6), [0, 0.2, 0], [0, 0, Math.PI / 2]], [new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), [0.3, 0.2, 0], [0, 0, 0.5]], [new THREE.CylinderGeometry(0.018, 0.018, 0.45, 6), [-0.15, 0.4, 0]], [new THREE.BoxGeometry(0.2, 0.04, 0.1), [-0.15, 0.63, 0]], [new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6), [0.42, 0.5, 0], [Math.PI / 2, 0, 0]]]), new THREE.MeshStandardMaterial({ color: 0x8a1f1f, roughness: 0.5, metalness: 0.4 }), sx + 1.6, 0.1, sz + 0.2, 0.6); bike.rotation.x = Math.PI / 2 - 0.12;
    const pt = poster(), pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9 });
    for (const [x, z, ry] of [[sx - 1.6, sz - 7, 0.3], [44, 60, -0.4], [58, 70, 0.9], [34, 48, 0.2]]) { mk(new THREE.BoxGeometry(0.1, 1.9, 0.1), plank, x, 0.95, z, ry); mk(new THREE.PlaneGeometry(0.46, 0.6), pm, x + Math.sin(ry) * 0.06, 1.5, z + Math.cos(ry) * 0.06, ry, false); g.addCircle(x, z, 0.12); }
    // ----- campsite -----
    const [cx, cz] = LM.camp, tentG = new THREE.CylinderGeometry(1.25, 1.25, 2.8, 3, 1); tentG.rotateZ(Math.PI / 2); tentG.rotateX(Math.PI / 2);
    mk(tentG, new THREE.MeshStandardMaterial({ color: 0x4a3a22, roughness: 1, normalMap: M('cloth').normalMap, side: THREE.DoubleSide }), cx - 2, 0.6, cz - 1.2, 0.5); g.addCircle(cx - 2, cz - 1.2, 1.3);
    sc.add(inst(new THREE.DodecahedronGeometry(0.16, 0), rock, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [[cx + 1 + Math.cos(i * 0.785) * 0.55, 0.06, cz + 0.6 + Math.sin(i * 0.785) * 0.55], [i, i * 2, 0], 1])));
    mk(mergeT([[new THREE.CylinderGeometry(0.06, 0.07, 0.8, 6), [0, 0.1, 0], [Math.PI / 2, 0, 0.5]], [new THREE.CylinderGeometry(0.06, 0.07, 0.8, 6), [0.05, 0.14, 0], [Math.PI / 2, 0, -0.7]], [new THREE.CylinderGeometry(0.05, 0.06, 0.7, 6), [0, 0.2, 0.05], [1.2, 0, 2]]]), new THREE.MeshStandardMaterial({ color: 0x0c0a08, roughness: 1, emissive: 0xff4a10, emissiveIntensity: 0.25 }), cx + 1, 0, cz + 0.6);
    G.lamp({ x: cx + 1, y: 0.45, z: cz + 0.6, color: 0xff5a20, power: 2.2, dist: 6, flick: 0.5 });
    const lant = (x, y, z, p = 9) => { const b = new THREE.MeshStandardMaterial({ color: 0x332a18, emissive: 0xffb050, emissiveIntensity: 2 }); mk(mergeT([[new THREE.CylinderGeometry(0.07, 0.07, 0.16, 8)], [new THREE.CylinderGeometry(0.09, 0.09, 0.03, 8), [0, 0.1, 0]], [new THREE.CylinderGeometry(0.09, 0.1, 0.04, 8), [0, -0.1, 0]]]), b, x, y, z, 0, false); return G.lamp({ x, y: y + 0.1, z, color: 0xffa040, power: p, dist: 10, flick: 0.22, bulb: b }); };
    lant(cx - 0.3, 0.14, cz - 0.4, 7);
    // ----- broken car -----
    const [kx, kz] = LM.car, head = new THREE.MeshStandardMaterial({ color: 0x555555, emissive: 0xfff2c0, emissiveIntensity: 0 });
    const car = new THREE.Group(); car.position.set(kx, 0, kz); car.rotation.y = 0.5; sc.add(car);
    const cm = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; car.add(m); return m; };
    cm(mergeT([[new THREE.BoxGeometry(4.2, 0.62, 1.75), [0, 0.68, 0]], [new THREE.BoxGeometry(2.1, 0.6, 1.6), [-0.25, 1.28, 0]], [new THREE.BoxGeometry(0.1, 0.2, 1.8), [2.12, 0.5, 0]], [new THREE.BoxGeometry(0.1, 0.2, 1.8), [-2.12, 0.5, 0]]]), rust);
    cm(mergeT([[new THREE.BoxGeometry(1.9, 0.44, 1.62), [-0.25, 1.3, 0]], [new THREE.BoxGeometry(2.12, 0.44, 1.4), [-0.25, 1.3, 0]]]), new THREE.MeshStandardMaterial({ color: 0x05080a, roughness: 0.15, metalness: 0.6 }));
    cm(mergeT([[1.35, 0.85], [1.35, -0.85], [-1.4, 0.85], [-1.4, -0.85]].map(([x, z], i) => [new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), [x, i === 2 ? 0.2 : 0.36, z], [Math.PI / 2, 0, i === 2 ? 0.3 : 0]])), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 }));
    cm(mergeT([[new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12), [2.11, 0.75, 0.58], [0, 0, Math.PI / 2]], [new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12), [2.11, 0.75, -0.58], [0, 0, Math.PI / 2]]]), head).castShadow = false;
    const carL = new THREE.SpotLight(0xfff2c0, 0, 30, 0.6, 0.6, 0.9); carL.position.set(2.2, 0.75, 0); carL.target.position.set(8, 0.4, 0); car.add(carL, carL.target);
    for (const [a, b] of [[-1.4, -0.5], [0, -0.5], [1.4, -0.5], [-1.4, 0.5], [0, 0.5], [1.4, 0.5]]) g.addCircle(kx + a * Math.cos(0.5) + b * Math.sin(0.5), kz - a * Math.sin(0.5) + b * Math.cos(0.5), 0.95);
    // ----- old well -----
    const [wx, wz] = LM.well; mk(new THREE.CylinderGeometry(1.05, 1.15, 0.95, 16, 1, true), M('rock', { roughness: 1, side: THREE.DoubleSide }, 2, 0.5), wx, 0.47, wz); mk(new THREE.RingGeometry(0.85, 1.1, 16), rock, wx, 0.95, wz, 0, false).rotation.x = -Math.PI / 2; mk(new THREE.CircleGeometry(0.9, 16), blackM, wx, 0.2, wz, 0, false).rotation.x = -Math.PI / 2;
    mk(mergeT([[new THREE.BoxGeometry(0.14, 2.4, 0.14), [-1.0, 1.2, 0]], [new THREE.BoxGeometry(0.14, 2.4, 0.14), [1.0, 1.2, 0]], [new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6), [0, 1.9, 0], [0, 0, Math.PI / 2]], [new THREE.BoxGeometry(2.6, 0.06, 1.0), [0, 2.55, 0.42], [0.55, 0, 0]], [new THREE.BoxGeometry(2.6, 0.06, 1.0), [0, 2.55, -0.42], [-0.55, 0, 0]], [new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), [0.2, 1.5, 0]], [new THREE.CylinderGeometry(0.13, 0.1, 0.22, 8), [0.2, 1.05, 0]]]), plank, wx, 0, wz, 0.3); g.addCircle(wx, wz, 1.2);
    // ----- cabin -----
    const [bx, bz] = LM.cabin, CW = 5, CD = 4.2, CH = 2.5, wallM = M('planks', { roughness: 0.95 }, 1.6, 0.8);
    const wall = (x0, z0, x1, z1) => { const w = Math.abs(x1 - x0) || 0.16, d = Math.abs(z1 - z0) || 0.16; mk(new THREE.BoxGeometry(w, CH, d), wallM, bx + (x0 + x1) / 2, CH / 2, bz + (z0 + z1) / 2); g.addBox(bx + Math.min(x0, x1) - (w === 0.16 ? 0.08 : 0), bz + Math.min(z0, z1) - (d === 0.16 ? 0.08 : 0), bx + Math.max(x0, x1) + (w === 0.16 ? 0.08 : 0), bz + Math.max(z0, z1) + (d === 0.16 ? 0.08 : 0)); };
    wall(-CW / 2, -CD / 2, CW / 2, -CD / 2); wall(-CW / 2, -CD / 2, -CW / 2, CD / 2); wall(CW / 2, -CD / 2, CW / 2, CD / 2); wall(-CW / 2, CD / 2, -0.65, CD / 2); wall(0.65, CD / 2, CW / 2, CD / 2);
    mk(new THREE.BoxGeometry(1.3, 0.4, 0.16), wallM, bx, CH - 0.2, bz + CD / 2); mk(mergeT([[new THREE.BoxGeometry(CW + 0.6, 0.08, 2.7), [0, CH + 0.5, -1.15], [-0.42, 0, 0]], [new THREE.BoxGeometry(CW + 0.6, 0.08, 2.7), [0, CH + 0.5, 1.15], [0.42, 0, 0]], [new THREE.BoxGeometry(CW, 0.05, CD), [0, CH, 0]]]), plank, bx, 0, bz);
    mk(planeGeo(bx - CW / 2, bz - CD / 2, bx + CW / 2, bz + CD / 2, 0.03, 1.6), M('floorwood', { roughness: 0.9 }), 0, 0, 0, 0, false);
    mk(mergeT([[new THREE.BoxGeometry(1.3, 0.06, 0.7), [0, 0.8, 0]], ...[[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]].map(([x, z]) => [new THREE.BoxGeometry(0.06, 0.8, 0.06), [x, 0.4, z]])]), plank, bx - 1.2, 0, bz - 1.4); g.addBox(bx - 1.9, bz - 1.8, bx - 0.5, bz - 1.0);
    mk(mergeT([[new THREE.BoxGeometry(1.9, 0.3, 0.9), [0, 0.35, 0]], [new THREE.BoxGeometry(1.9, 0.5, 0.08), [0, 0.6, -0.42]], [new THREE.BoxGeometry(0.5, 0.12, 0.6), [-0.6, 0.55, 0]]]), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 1, normalMap: M('cloth').normalMap }), bx + 1.4, 0, bz - 1.5); g.addBox(bx + 0.4, bz - 2, bx + 2.4, bz - 1.0);
    const cabLamp = lant(bx - 1.6, 0.93, bz - 1.4, 8);
    // ----- mine entrance -----
    const [mx, mz] = LM.mine, cl = []; for (let i = 0; i < 46; i++) { const x = 14 + i * 1.5 + R(); if (Math.abs(x - mx) < 1.9) continue; const s = 2.2 + R() * 1.8; cl.push([[x, s * 0.5, 2.4 - R() * 1.5], [R() * 6, R() * 6, R() * 6], [s, s * 1.3, s]]); cl.push([[x + 0.7, s * 1.6, 0.5], [R() * 6, R() * 6, R() * 6], [s, s, s]]); }
    cl.push([[mx - 2.6, 2.2, 3.4], [0.3, 0.4, 0], [1.5, 2.4, 1.6]], [[mx + 2.6, 2.2, 3.4], [0.2, 1, 0], [1.5, 2.4, 1.6]], [[mx, 4.6, 2.6], [0.4, 0, 0.2], [3.4, 1.5, 2.4]]); sc.add(inst(new THREE.DodecahedronGeometry(1, 1), rock, cl));
    mk(mergeT([[new THREE.BoxGeometry(0.3, 3.1, 0.3), [-1.35, 1.55, 0]], [new THREE.BoxGeometry(0.3, 3.1, 0.3), [1.35, 1.55, 0]], [new THREE.BoxGeometry(3.4, 0.32, 0.36), [0, 3.2, 0]], [new THREE.BoxGeometry(0.1, 0.08, 7), [-0.5, 0.05, 2.5]], [new THREE.BoxGeometry(0.1, 0.08, 7), [0.5, 0.05, 2.5]], ...[0, 1, 2, 3, 4, 5].map((i) => [new THREE.BoxGeometry(1.5, 0.06, 0.2), [0, 0.02, i * 1.1]])]), plank, mx, 0, mz - 1.6);
    mk(new THREE.PlaneGeometry(2.5, 3), blackM, mx, 1.5, mz - 2.3, 0, false); mk(new THREE.BoxGeometry(2.2, 0.6, 0.05), new THREE.MeshStandardMaterial({ map: signTex([['GREYWICK MINE', 60], ['DANGER', 50]], '#2a1a12', '#c9b48a'), roughness: 0.9 }), mx, 3.75, mz - 1.45); lant(mx + 1.1, 2.7, mz - 1.3, 12);
    g.addBox(10, -5, mx - 1.3, 4.4); g.addBox(mx + 1.3, -5, 90, 4.4); g.addBox(mx - 2, -5, mx + 2, mz - 2.6);

    // ----- the things to find -----
    const st = { n: 0, mode: 'away', t: 22, seenT: 0, taught: false, aggr: 0, hunt: false, snapT: 0, quiet: 0, first: true };
    const things = { camp: 0, car: 0, well: 0, cabin: 0 }, redM = new THREE.MeshStandardMaterial({ color: 0xc02020, roughness: 0.6 });
    const nearest = () => { let b = null, bd = 1e9; for (const k in things) if (!things[k]) { const d = Math.hypot(LM[k][0] - P.x, LM[k][1] - P.z); if (d < bd) { bd = d; b = k; } } G.mark(b ? { x: LM[b][0], z: LM[b][1] } : { x: mx, z: mz }); };
    const got = (k, line) => { things[k] = 1; st.n++; st.aggr = st.n; G.cp = { x: P.x, z: P.z, yaw: P.yaw }; G.say(line, 5); st.quiet = 6; if (st.n < 4) { G.obj(`Biscuit's things: ${st.n} of 4`, 'Search the woods'); nearest(); } else { G.obj('Get to the old mine', 'Barking!'); G.mark({ x: mx, z: mz }); G.after(2.5, () => { A.bark({ x: mx, z: mz, ref: 30 }, 3); G.say('Barking! It is coming from the old mine.', 5); }); } };
    G.item({ x: cx + 2.2, y: 0.14, z: cz - 0.6, mesh: new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), redM), label: "Take Biscuit's ball", fn: () => got('camp', 'His ball. He was here.') });
    const hood = { x: kx + 1.5 * Math.cos(0.5), z: kz - 1.5 * Math.sin(0.5) };
    G.item({ x: hood.x, y: 1.05, z: hood.z, r: 2.6, mesh: (() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16), redM); m.rotation.x = Math.PI / 2; return m; })(), label: "Take Biscuit's collar", fn: () => { got('car', 'His collar. The buckle is broken.'); G.after(0.9, () => { A.horn(hood); head.emissiveIntensity = 6; carL.intensity = 90; G.jolt(0.7); G.after(1.1, () => { head.emissiveIntensity = 0; carL.intensity = 0; A.flick(); }); }); } });
    G.item({ x: wx + 0.95, y: 1.02, z: wz + 0.35, r: 2.4, mesh: (() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 16), new THREE.MeshStandardMaterial({ color: 0x3a6ac0, roughness: 0.8 })); m.rotation.x = Math.PI / 2; return m; })(), label: "Take Biscuit's leash", fn: () => { got('well', 'His leash. It is wet.'); for (let i = 0; i < 3; i++) G.after(1 + i * 0.5, () => A.bang({ x: wx, z: wz }, 0.7)); G.after(2.8, () => A.whisper({ x: wx, z: wz })); } });
    G.item({ x: bx - 1.0, y: 0.88, z: bz - 1.4, mesh: new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0x2a7a4a, roughness: 1 })), label: "Take Biscuit's bandana", fn: () => { got('cabin', 'His bandana. Still warm.'); G.after(1.2, () => { cabLamp.off = 999; A.slam({ x: bx, z: bz + 2 }); P.flicker(0.6); G.flags.cabin = 1; }); } });
    G.zone({ x: bx, z: bz + CD / 2 + 0.9, r: 1.3, if: () => G.flags.cabin, fn: () => { const f = P.fwd(); stag.x = P.x + f.x * 3.4; stag.z = P.z + f.z * 3.4; g.collide(stag, 0.3); stag.yaw = Math.atan2(P.x - stag.x, P.z - stag.z); stag.show(true); st.mode = 'stalk'; st.seenT = 1.2; G.jolt(1); G.flash(0.3); } });
    // ----- the thing with antlers -----
    const place = (behind, d0, d1) => { for (let i = 0; i < 12; i++) { const a = P.yaw + (behind ? rand(-1.1, 1.1) : Math.PI + rand(-0.3, 0.3)), d = rand(d0, d1), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (x < 3 || z < 6 || x > S - 3 || z > S - 3) continue; stag.x = x; stag.z = z; g.collide(stag, 0.4); stag.yaw = Math.atan2(P.x - x, P.z - z); return true; } return false; };
    const stag = G.spawn('stag', 48, 60, (m, dt) => {
      const s = m.rig.s; st.quiet -= dt;
      if (st.mode === 'away') { st.t -= dt; if (st.t <= 0 && st.quiet <= 0 && (st.n > 0 || !st.first) && place(true, st.hunt ? 15 : 19, st.hunt ? 17 : 26)) { m.show(true); st.mode = 'stalk'; st.seenT = 0; A.snap(m); } else return; }
      const d = m.dist(), seen = P.sees(m.x, m.z, 0.52, 36) && (P.lit || d < 4.5);
      if (st.hunt) { s.mode = 'chase'; s.reach = d < 6 ? 1 : 0.2; s.jaw = 0.6; m.step(P.x, P.z, 4.3, dt); st.snapT -= dt; if (st.snapT < 0) { st.snapT = 0.4; A.snap(m); } if (d < 1.2) G.catchBy(m); return; }
      if (seen) { if (s.mode !== 'frozen') { s.pose = rand(-1, 1); if (!st.taught && d < 20) { st.taught = true; G.say('It stops when you look at it. Keep your light on it!', 6); } } s.mode = 'frozen'; s.reach = d < 3.2 ? 0.7 : 0; s.jaw = d < 3.2 ? 0.5 : 0; st.seenT += dt; if (st.seenT > 3.4) { P.flicker(0.5); G.after(0.25, () => { m.show(false); A.whisper(m); }); st.mode = 'away'; st.t = Math.max(7, rand(16, 26) - st.aggr * 3); } }
      else { s.mode = 'walk'; s.reach = d < 5 ? 0.8 : 0; s.jaw = 0; m.step(P.x, P.z, P.lit ? 3.7 + st.aggr * 0.22 : 2.5, dt); st.snapT -= dt; if (st.snapT < 0) { st.snapT = rand(0.35, 0.7); A.snap(m); } if (d < 1.2) G.catchBy(m); }
    }, {});
    stag.show(false); stag.reset = () => { stag.show(false); st.mode = 'away'; st.t = st.hunt ? 4 : 16; st.seenT = 0; };
    // ----- scares on the way -----
    G.zone({ x: 48, z: 77, r: 3.5, fn: () => { A.flap({ x: P.x, z: P.z - 4 }); P.shake = 0.5; const cs = []; for (let i = 0; i < 7; i++) { const c = makeCrow(); c.position.set(P.x + rand(-3, 3), 0.3, P.z - rand(4, 8)); c.userData.v = new THREE.Vector3(rand(-1.5, 1.5), rand(3.5, 5.5), rand(4, 8)); sc.add(c); cs.push(c); } let tt = 0; G.ticks.push((dt, t) => { if (tt > 4) return; tt += dt; for (const c of cs) { c.position.addScaledVector(c.userData.v, dt); c.rotation.y = Math.atan2(c.userData.v.x, c.userData.v.z); const f = Math.sin(t * 26 + c.position.x) * 0.9; c.userData.l.rotation.z = f; c.userData.r.rotation.z = -f; if (tt > 4) sc.remove(c); } }); } });
    G.zone({ x: 47, z: 66, r: 4, fn: () => { st.first = false; stag.x = P.x + rand(-2, 2); stag.z = P.z - 19; g.collide(stag, 0.4); stag.yaw = Math.atan2(P.x - stag.x, P.z - stag.z); stag.rig.s.mode = 'frozen'; stag.rig.s.pose = 0.8; stag.show(true); stag.busy = true; A.whisper(stag); G.after(2.2, () => { P.flicker(0.5); G.after(0.25, () => { stag.show(false); stag.busy = false; st.mode = 'away'; st.t = 18; }); }); } });
    G.zone({ x: mx, z: 30, r: 16, if: () => st.n >= 4, fn: () => { st.hunt = true; st.mode = 'away'; st.t = 0; st.quiet = 0; stag.show(false); G.cp = { x: P.x, z: P.z, yaw: P.yaw }; G.say('It is not stopping any more. RUN!', 5); A.scream('stag', { x: P.x, z: P.z + 14, ref: 20 }); } });
    G.zone({ x: mx, z: mz - 0.6, r: 1.7, if: () => st.n >= 4, fn: () => G.finish() });
    G.zone({ x: mx, z: mz, r: 3, once: false, if: () => st.n < 4 && !G.flags.mineMsg, fn: () => { G.flags.mineMsg = 1; G.say('The old mine. Too dark to go in without a reason.', 4); G.after(20, () => { G.flags.mineMsg = 0; }); } });
    return {
      spawn: { x: sx, z: sz, yaw: 0 },
      start() { G.obj("Biscuit's things: 0 of 4", 'Search the woods'); nearest(); G.say('Biscuit! Here, boy! … Where did you go?', 5); G.after(1.5, () => A.bark({ x: 40, z: 40, ref: 40 }, 2)); if (!G.I.touch) G.after(6, () => G.say('W A S D to walk. Shift to run. E to pick things up. F for the light.', 7)); else G.after(6, () => G.say('Left side: walk. Right side: look around.', 6)); },
      update(dt, t) { moonS.position.set(P.x - 70, 85, P.z - 120); void t; void dt; },
      onCaught() { st.quiet = 8; },
    };
  },
};
