// Chapter 4: the Graves house. Find matches, light three candles to open the cellar, free Biscuit and get out.
// The pale lady: do not look at her. She will not come near a lit candle.
import * as THREE from 'three';
import { A } from './audio.js';
import { M, canvasTex } from './tex.js';
import { Grid, wallGeo, planeGeo, mergeT, inst } from './grid.js';
import { rand } from './core.js';
import { makeDog } from './rig.js';
import { nightTex } from './ch3.js';
import { sparkTex } from './engine.js';

const MAP = [
  '###########w#####w#####w###',
  '#########.....#.....#.....#',
  '#########.....#.....#.....#',
  '#########.....d.....d.....w',
  'XXXXXXX##.....#.....#.....#',
  'X.....X##.....#.....#.....#',
  'X.....XX###d#####d#####d###',
  'X.....L.d.................#',
  'X.....XX###d#####d#####d###',
  'X.....X##.....#.....#.....#',
  'XXXXXXX##.....#.....#.....#',
  '#########.....d.....d.....w',
  '#########.....#.....#.....#',
  '#########.....#.....#.....#',
  '###########w#####E#####w###',
];
const portrait = (k) => canvasTex(200, 260, (x) => {
  x.fillStyle = '#17110c'; x.fillRect(0, 0, 200, 260); const gr = x.createRadialGradient(100, 110, 10, 100, 120, 150); gr.addColorStop(0, '#3a2c20'); gr.addColorStop(1, '#0c0907'); x.fillStyle = gr; x.fillRect(8, 8, 184, 244);
  if (k === 9) { x.fillStyle = '#c9c6c0'; x.beginPath(); x.moveTo(60, 260); x.lineTo(78, 150); x.lineTo(122, 150); x.lineTo(140, 260); x.fill(); x.fillStyle = '#d6d2ca'; x.beginPath(); x.ellipse(100, 108, 30, 42, 0, 0, 6.3); x.fill(); x.fillStyle = '#060505'; x.beginPath(); x.ellipse(100, 84, 38, 34, 0, Math.PI, 0); x.fill(); x.fillRect(62, 82, 76, 60); x.beginPath(); x.moveTo(62, 140); x.lineTo(70, 210); x.lineTo(92, 150); x.lineTo(100, 200); x.lineTo(110, 150); x.lineTo(130, 215); x.lineTo(138, 140); x.fill(); return; }
  x.fillStyle = ['#15151a', '#1e1410', '#101814', '#1a1018'][k % 4]; x.beginPath(); x.ellipse(100, 262, 78, 96, 0, 0, 6.3); x.fill(); x.fillStyle = '#b5aa98'; x.beginPath(); x.ellipse(100, 105, 34, 46, 0, 0, 6.3); x.fill(); x.fillStyle = '#0a0808';
  if (k % 2) { x.beginPath(); x.ellipse(100, 80, 40, 32, 0, Math.PI, 0); x.fill(); x.fillRect(60, 78, 12, 72); x.fillRect(128, 78, 12, 72); } else { x.fillRect(58, 60, 84, 10); x.fillRect(72, 24, 56, 40); }
  x.fillStyle = '#0c0a09'; x.beginPath(); x.ellipse(86, 100, 8, 6, 0, 0, 6.3); x.ellipse(114, 100, 8, 6, 0, 0, 6.3); x.fill(); x.fillRect(88, 130, 24, 3);
});
export default {
  title: 'The Graves House', amb: 'house', surf: 'wood', power: 42,
  build(G) {
    const sc = G.scene, P = G.P, V = G.V, H = 3.0, g = new Grid(MAP, 2.0, 0.25, '#wXLE'); G.grid = g;
    const mk = (geo, mat, x = 0, y = 0, z = 0, ry = 0, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = sh; m.receiveShadow = true; sc.add(m); return m; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s), sph = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
    sc.background = new THREE.Color(0x020203); sc.fog = new THREE.FogExp2(0x040304, 0.05); sc.add(new THREE.HemisphereLight(0x3b3f58, 0x0b0806, 0.42));
    const wood = M('planks', { roughness: 0.75 }), dkM = M('planks', { roughness: 0.55, color: 0x4a3222 }), clM = M('cloth', { roughness: 1, color: 0x8a3a3a }), snM = M('concrete', { roughness: 0.95 }), rust = M('rust', { roughness: 0.7, metalness: 0.4 }), brass = new THREE.MeshStandardMaterial({ color: 0x8a6a2a, roughness: 0.4, metalness: 0.45 }), waxM = new THREE.MeshStandardMaterial({ color: 0xb8ad94, roughness: 0.6 }), blackM = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const wg = wallGeo(g, H, { uS: 2.6, vS: 0 }); mk(wg, M('wallpaper', { roughness: 0.9 })); mk(wallGeo(g, H, { uS: 2.8, vS: 2.8, wall: 'X', plain: true }), M('rock', { roughness: 0.95 }));
    mk(planeGeo(0, 0, g.W, g.D, 0, 2.4, true), M('floorwood', { roughness: 0.5 }), 0, 0, 0, 0, false); mk(planeGeo(0, 0, g.W, g.D, H, 3, false), M('plaster'), 0, 0, 0, 0, false);
    mk(planeGeo(0, 4.5, 9.12, 11.5, 0.012, 2.6, true), M('dirt', { roughness: 1 }), 0, 0, 0, 0, false); mk(planeGeo(0, 4.5, 9.12, 11.5, H - 0.012, 3, false), M('rock'), 0, 0, 0, 0, false);
    const wd = [], dk = [], cl = [], sn = [], UB = box(1, 1, 1);
    const room = (c, r) => { const x0 = g.xs[c], z0 = g.zs[r]; return { x0, z0, x1: x0 + 6.5, z1: z0 + 6.5, xc: x0 + 3.25, zc: z0 + 3.25 }; }, K = room(9, 1), Dn = room(15, 1), Lb = room(21, 1), N = room(9, 9), F = room(15, 9), Pr = room(21, 9), CZ = 8.0, C = { x0: 0.25, x1: 6.75, z0: 4.75, z1: 11.25, xc: 3.5, zc: 8 };
    // windows with curtains
    const glass = new THREE.MeshBasicMaterial({ map: nightTex(), side: THREE.DoubleSide });
    for (const p of wg.userData.panes) { mk(new THREE.PlaneGeometry(p.w, p.h), glass, p.x, p.y, p.z, p.rot, false); dk.push([[p.x, p.y, p.z], [0, p.rot, 0], [p.w, 0.05, 0.09]], [[p.x, p.y, p.z], [0, p.rot, 0], [0.05, p.h, 0.09]], [[p.x, p.y - p.h / 2, p.z], [0, p.rot, 0], [p.w + 0.2, 0.06, p.t + 0.16]]); const ax = p.rot ? 0 : 1, az = p.rot ? 1 : 0, inx = p.x < 1 ? 1 : p.x > g.W - 1 ? -1 : 0, inz = p.z < 1 ? 1 : p.z > g.D - 1 ? -1 : 0; for (const s of [-1, 1]) cl.push([[p.x + ax * s * (p.w / 2 + 0.05) + inx * 0.2, 1.45, p.z + az * s * (p.w / 2 + 0.05) + inz * 0.2], [0, p.rot, 0], [0.5, 2.5, 0.08]]); }
    // door trims
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const c = g.ch(i, j); if (!'dLE'.includes(c)) continue; const x0 = g.xs[i], x1 = g.xs[i + 1], z0 = g.zs[j], z1 = g.zs[j + 1]; if (x1 - x0 > z1 - z0) dk.push([[x0 - 0.04, 1.08, (z0 + z1) / 2], [0, 0, 0], [0.1, 2.16, 0.34]], [[x1 + 0.04, 1.08, (z0 + z1) / 2], [0, 0, 0], [0.1, 2.16, 0.34]], [[(x0 + x1) / 2, 2.2, (z0 + z1) / 2], [0, 0, 0], [2.2, 0.1, 0.34]]); else dk.push([[(x0 + x1) / 2, 1.08, z0 - 0.04], [0, 0, 0], [0.34, 2.16, 0.1]], [[(x0 + x1) / 2, 1.08, z1 + 0.04], [0, 0, 0], [0.34, 2.16, 0.1]], [[(x0 + x1) / 2, 2.2, (z0 + z1) / 2], [0, 0, 0], [0.34, 0.1, 2.2]]); }
    // pictures on the walls; their eyes can light up
    const eyes = [], pic = (x, z, ry, k, w = 0.8) => { const h = w * 1.3; mk(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: portrait(k), roughness: 0.8 }), x + Math.sin(ry) * 0.035, 1.75, z + Math.cos(ry) * 0.035, ry, false); dk.push([[x, 1.75, z], [0, ry, 0], [w + 0.14, h + 0.14, 0.05]]); if (k !== 9) for (const s of [-1, 1]) eyes.push([[x + Math.sin(ry) * 0.05 + Math.cos(ry) * s * 0.056 * (w / 0.8), 1.75 + 0.12 * (w / 0.8), z + Math.cos(ry) * 0.05 - Math.sin(ry) * s * 0.056 * (w / 0.8)], [0, 0, 0], 1]); };
    [10.3, 15.9, 22.6, 28.2].forEach((x, i) => { pic(x, 7.03, 0, i); pic(x, 8.97, Math.PI, i + 1); }); pic(F.x1 - 0.03, F.z0 + 1.3, -Math.PI / 2, 2, 1.0); pic(F.x1 - 0.03, F.z1 - 1.3, -Math.PI / 2, 3, 1.0); pic(F.x0 + 0.03, F.z1 - 1.3, Math.PI / 2, 1, 1.0); pic(Dn.x0 + 0.03, Dn.z0 + 1.2, Math.PI / 2, 0);
    const eyeM = inst(sph(0.012, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false }), eyes, false); eyeM.visible = false; sc.add(eyeM);
    // rugs
    const rugT = canvasTex(128, 256, (x) => { x.fillStyle = '#2c0d0f'; x.fillRect(0, 0, 128, 256); x.strokeStyle = '#6b5326'; x.lineWidth = 4; x.strokeRect(8, 8, 112, 240); x.strokeRect(18, 18, 92, 220); x.fillStyle = '#4a1a14'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(64, 48 + i * 40, 22, 14, 0, 0, 6.3); x.fill(); } }), rugM = new THREE.MeshStandardMaterial({ map: rugT, roughness: 1 });
    const rug = (x, z, w, d, ry = 0) => { const m = mk(new THREE.PlaneGeometry(w, d), rugM, x, 0.008, z, 0, false); m.rotation.set(-Math.PI / 2, 0, ry); };
    rug(F.xc, F.zc, 2.6, 4.6); rug(19.2, CZ, 1.1, 19, Math.PI / 2); rug(Pr.xc - 0.3, Pr.zc, 2.6, 3.6); rug(N.xc, N.zc, 2.2, 3);
    // ----- foyer -----
    dk.push([[F.x0 + 0.35, 0.4, F.z0 + 1.2], [0, 0, 0], [0.55, 0.8, 1.3]], [[F.x1 - 0.4, 0.9, F.z0 + 0.4], [0, 0, 0], [0.06, 1.8, 0.06]], [[F.x1 - 0.4, 1.75, F.z0 + 0.4], [0, 0.6, 0], [0.5, 0.04, 0.04]], [[F.x1 - 0.4, 1.7, F.z0 + 0.4], [0, -0.9, 0], [0.5, 0.04, 0.04]]); g.addBox(F.x0, F.z0 + 0.5, F.x0 + 0.66, F.z0 + 1.9); g.addCircle(F.x1 - 0.4, F.z0 + 0.4, 0.2);
    const noteP = { x: F.x0 + 0.38, z: F.z0 + 1.2 }; mk(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshStandardMaterial({ color: 0xc9c2ae, roughness: 1 }), noteP.x, 0.806, noteP.z, 0, false).rotation.set(-Math.PI / 2, 0, 0.3);
    const chand = (x, z) => { const m = mk(mergeT([[new THREE.TorusGeometry(0.5, 0.022, 6, 22), [0, 0, 0], [Math.PI / 2, 0, 0]], [new THREE.TorusGeometry(0.28, 0.018, 6, 16), [0, 0.18, 0], [Math.PI / 2, 0, 0]], [cyl(0.015, 0.015, 0.75, 5), [0, 0.38, 0]], ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = i * 1.047; return [[cyl(0.02, 0.02, 0.13, 6), [Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5]], [cyl(0.008, 0.008, 0.5, 4), [Math.cos(a) * 0.25, 0.09, Math.sin(a) * 0.25], [0, -a, Math.PI / 2]]]; })]), brass, x, H - 0.76, z); m.userData.ph = rand(6); return m; };
    const chands = [chand(F.xc, F.zc), chand(Dn.xc, Dn.z0 + 2.0)];
    const exL = [0, 1].map((i) => { const p = new THREE.Group(); p.position.set(g.xs[17] + i * 2, 0, g.cz(14)); const m = new THREE.Mesh(mergeT([[box(0.98, 2.12, 0.08), [(i ? -1 : 1) * 0.5, 1.06, 0]], [sph(0.035), [(i ? -1 : 1) * 0.9, 1.0, -0.07]]]), dkM); m.castShadow = m.receiveShadow = true; p.add(m); sc.add(p); return p; });
    // ----- kitchen -----
    dk.push([[K.x0 + 2.35, 0.45, K.z0 + 0.35], [0, 0, 0], [4.6, 0.9, 0.66]], [[K.x0 + 0.3, 1.0, K.z1 - 1.1], [0, 0, 0], [0.56, 2.0, 1.6]], [[K.x0 + 2.35, 1.95, K.z0 + 0.2], [0, 0, 0], [1.4, 0.7, 0.34]]); sn.push([[K.x1 - 0.7, 0.5, K.z0 + 0.42], [0, 0, 0], [1.0, 1.0, 0.76]], [[K.x1 - 0.7, 2.0, K.z0 + 0.3], [0, 0, 0], [0.22, 2.0, 0.22]]); g.addBox(K.x0, K.z0, K.x0 + 4.7, K.z0 + 0.72); g.addBox(K.x1 - 1.25, K.z0, K.x1, K.z0 + 0.84); g.addBox(K.x0, K.z1 - 1.95, K.x0 + 0.62, K.z1 - 0.25);
    const kt = { x: K.x1 - 1.4, z: K.z1 - 1.5 }; wd.push([[kt.x, 0.74, kt.z], [0, 0, 0], [1.2, 0.06, 0.9]], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [[kt.x + a * 0.52, 0.36, kt.z + b * 0.38], [0, 0, 0], [0.07, 0.72, 0.07]])); g.addCircle(kt.x, kt.z, 0.62);
    // ----- dining room -----
    const tb = { x: Dn.xc, z: Dn.z0 + 2.0 }; dk.push([[tb.x, 0.76, tb.z], [0, 0, 0], [3.4, 0.07, 1.1]], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [[tb.x + a * 1.55, 0.36, tb.z + b * 0.42], [0, 0, 0], [0.1, 0.72, 0.1]]), [[Dn.x0 + 1.0, 0.5, Dn.z1 - 0.32], [0, 0, 0], [1.6, 1.0, 0.5]]); g.addBox(tb.x - 2.2, tb.z - 1.05, tb.x + 2.2, tb.z + 1.05); g.addBox(Dn.x0 + 0.2, Dn.z1 - 0.6, Dn.x0 + 1.8, Dn.z1);
    const chair = (x, z, ry) => { dk.push([[x, 0.42, z], [0, ry, 0], [0.42, 0.06, 0.42]], [[x - Math.sin(ry) * 0.2, 0.85, z - Math.cos(ry) * 0.2], [0, ry, 0], [0.42, 0.85, 0.05]], [[x, 0.2, z], [0, ry, 0], [0.36, 0.4, 0.36]]); };
    for (const dx of [-1.1, 0, 1.1]) { chair(tb.x + dx, tb.z - 0.8, Math.PI + rand(-0.1, 0.1)); chair(tb.x + dx + rand(-0.1, 0.1), tb.z + 0.85, rand(-0.25, 0.25)); } chair(tb.x - 2.0, tb.z, -Math.PI / 2); chair(tb.x + 2.0, tb.z, Math.PI / 2);
    sc.add(inst(cyl(0.13, 0.09, 0.02, 14), new THREE.MeshStandardMaterial({ color: 0xa9a496, roughness: 0.35 }), [-1.1, 0, 1.1].flatMap((dx) => [[[tb.x + dx, 0.81, tb.z - 0.33], [0, 0, 0], 1], [[tb.x + dx, 0.81, tb.z + 0.33], [0, 0, 0], 1]]), false));
    // ----- library -----
    const bookT = canvasTex(256, 256, (x) => { x.fillStyle = '#0c0806'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 5; r++) { let px = 4; while (px < 250) { const w = rand(8, 20), h = rand(34, 46); x.fillStyle = `hsl(${rand(0, 50) | 0},${rand(20, 45) | 0}%,${rand(10, 24) | 0}%)`; x.fillRect(px, r * 51 + 49 - h, w - 1.5, h); px += w; } x.fillStyle = '#1c120a'; x.fillRect(0, r * 51 + 49, 256, 3); } }), bookM = new THREE.MeshStandardMaterial({ map: bookT, roughness: 0.8 });
    const shelf = (x, z, ry) => { dk.push([[x, 1.2, z], [0, ry, 0], [1.9, 2.4, 0.42]]); mk(new THREE.PlaneGeometry(1.78, 2.26), bookM, x + Math.sin(ry) * 0.215, 1.2, z + Math.cos(ry) * 0.215, ry, false); const hx = Math.abs(Math.cos(ry)) * 0.95 + Math.abs(Math.sin(ry)) * 0.23, hz = Math.abs(Math.sin(ry)) * 0.95 + Math.abs(Math.cos(ry)) * 0.23; g.addBox(x - hx, z - hz, x + hx, z + hz); };
    shelf(Lb.x0 + 1.05, Lb.z0 + 0.22, 0); shelf(Lb.x1 - 1.05, Lb.z0 + 0.22, 0); shelf(Lb.x0 + 1.05, Lb.z1 - 0.22, Math.PI); shelf(Lb.x1 - 1.05, Lb.z1 - 0.22, Math.PI); shelf(Lb.x0 + 0.22, Lb.z1 - 1.35, Math.PI / 2);
    const rd = { x: Lb.x1 - 1.3, z: Lb.z0 + 1.8 }; wd.push([[rd.x, 0.38, rd.z], [0, 0.2, 0], [1.0, 0.76, 0.7]]); g.addCircle(rd.x, rd.z, 0.62); cl.push([[Lb.x0 + 1.3, 0.25, Lb.z0 + 1.9], [0, 0.5, 0], [0.8, 0.5, 0.8]], [[Lb.x0 + 1.12, 0.72, Lb.z0 + 1.58], [0, 0.5, 0], [0.8, 0.95, 0.18]]); g.addCircle(Lb.x0 + 1.3, Lb.z0 + 1.9, 0.55);
    const fbook = mk(box(0.2, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: 0x4a1c14, roughness: 0.7 }), Lb.x0 + 1.05, 1.9, Lb.z1 - 0.5);
    // ----- nursery -----
    const crib = [[box(1.3, 0.1, 0.75), [0, 0.42, 0]], [box(0.05, 0.95, 0.75), [-0.65, 0.48, 0]], [box(0.05, 0.95, 0.75), [0.65, 0.48, 0]], [box(1.3, 0.05, 0.04), [0, 0.93, 0.36]], [box(1.3, 0.05, 0.04), [0, 0.93, -0.36]]]; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) crib.push([box(0.025, 0.5, 0.025), [-0.56 + i * 0.14, 0.68, s * 0.36]]); mk(mergeT(crib), wood, N.x0 + 1.1, 0, N.z0 + 0.8); g.addBox(N.x0 + 0.4, N.z0 + 0.38, N.x0 + 1.8, N.z0 + 1.22);
    dk.push([[N.x0 + 1.2, 0.5, N.z1 - 0.32], [0, 0, 0], [1.4, 1.0, 0.56]]); g.addBox(N.x0 + 0.48, N.z1 - 0.62, N.x0 + 1.92, N.z1);
    const rk = new THREE.Group(), rkI = new THREE.Group(); rk.position.set(N.x1 - 1.5, 0, N.z1 - 1.5); rk.rotation.y = -2.3; rk.add(rkI); const rkm = new THREE.Mesh(mergeT([[box(0.5, 0.05, 0.5), [0, 0.42, 0]], [box(0.5, 0.75, 0.05), [0, 0.82, -0.26], [-0.16, 0, 0]], [box(0.05, 0.05, 0.5), [-0.27, 0.62, 0]], [box(0.05, 0.05, 0.5), [0.27, 0.62, 0]], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [box(0.04, 0.42, 0.04), [a * 0.23, 0.21, b * 0.22]]), [box(0.04, 0.04, 0.95), [-0.23, 0.02, 0]], [box(0.04, 0.04, 0.95), [0.23, 0.02, 0]]]), dkM); rkm.castShadow = rkm.receiveShadow = true; rkI.add(rkm); sc.add(rk); g.addCircle(rk.position.x, rk.position.z, 0.45);
    const toyC = [0xa83232, 0x2f5fa8, 0xb89a2c, 0x3a8a4a]; for (let i = 0; i < 7; i++) mk(box(0.12, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: toyC[i % 4], roughness: 0.7 }), N.xc - 1.4 + rand(-0.7, 0.7), 0.06, N.zc + 1.2 + rand(-0.7, 0.7), rand(3));
    const fur = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 1 }), teddy = mk(mergeT([[sph(0.13, 12, 10), [0, 0.14, 0], [0, 0, 0], [1, 1.1, 0.9]], [sph(0.1, 12, 10), [0, 0.36, 0]], [sph(0.04), [0.08, 0.45, 0]], [sph(0.04), [-0.08, 0.45, 0]], [sph(0.045), [0, 0.34, 0.085]], [sph(0.05), [0.13, 0.2, 0.05], [0, 0, 0], [1, 1.5, 1]], [sph(0.05), [-0.13, 0.2, 0.05], [0, 0, 0], [1, 1.5, 1]], [sph(0.055), [0.08, 0.04, 0.12], [0, 0, 0], [1, 1, 1.5]], [sph(0.055), [-0.08, 0.04, 0.12], [0, 0, 0], [1, 1, 1.5]]]), fur, N.x0 + 2.4, 0, N.z0 + 1.6, 0.6); const tEyes = new THREE.Mesh(mergeT([[sph(0.012, 6, 5), [0.035, 0.385, 0.09]], [sph(0.012, 6, 5), [-0.035, 0.385, 0.09]]]), blackM); teddy.add(tEyes);
    // ----- parlor -----
    sn.push([[Pr.x1 - 0.32, 0.8, Pr.z0 + 1.15], [0, 0, 0], [0.64, 1.6, 2.0]]); dk.push([[Pr.x1 - 0.38, 1.64, Pr.z0 + 1.15], [0, 0, 0], [0.8, 0.08, 2.3]]); mk(box(0.04, 0.95, 1.1), blackM, Pr.x1 - 0.64, 0.5, Pr.z0 + 1.15, 0, false); g.addBox(Pr.x1 - 0.7, Pr.z0 + 0.1, Pr.x1, Pr.z0 + 2.2); G.lamp({ x: Pr.x1 - 0.95, y: 0.3, z: Pr.z0 + 1.15, color: 0xff4a18, power: 0.9, dist: 4.5, flick: 0.5 });
    mk(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshStandardMaterial({ map: portrait(9), roughness: 0.8 }), Pr.x1 - 0.655, 2.38, Pr.z0 + 1.15, -Math.PI / 2, false);
    cl.push([[Pr.x0 + 1.6, 0.25, Pr.z1 - 1.0], [0, 0, 0], [2.0, 0.5, 0.8]], [[Pr.x0 + 1.6, 0.68, Pr.z1 - 0.58], [0, 0, 0], [2.0, 0.9, 0.2]], [[Pr.x0 + 1.0, 0.25, Pr.z0 + 1.1], [0, 0.7, 0], [0.8, 0.5, 0.8]], [[Pr.x0 + 0.78, 0.72, Pr.z0 + 0.84], [0, 0.7, 0], [0.8, 0.95, 0.18]]); g.addBox(Pr.x0 + 0.6, Pr.z1 - 1.42, Pr.x0 + 2.6, Pr.z1 - 0.45); g.addCircle(Pr.x0 + 1.0, Pr.z0 + 1.1, 0.55);
    const ck = { x: Pr.x1 - 0.5, z: Pr.z1 - 0.42, ref: 9 }; dk.push([[ck.x, 1.1, ck.z], [0, 0, 0], [0.56, 2.2, 0.46]]); g.addBox(ck.x - 0.3, ck.z - 0.26, Pr.x1, Pr.z1); mk(new THREE.CircleGeometry(0.2, 20), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (x) => { x.fillStyle = '#c9c0a4'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#1a1208'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * 0.5236; x.beginPath(); x.moveTo(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46); x.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56); x.stroke(); } x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 20); x.moveTo(64, 64); x.lineTo(40, 78); x.stroke(); }), roughness: 0.5 }), ck.x, 1.82, ck.z - 0.235, Math.PI, false); const pend = mk(mergeT([[box(0.015, 0.6, 0.015), [0, -0.3, 0]], [cyl(0.07, 0.07, 0.015, 14), [0, -0.62, 0], [Math.PI / 2, 0, 0]]]), brass, ck.x, 1.5, ck.z - 0.24, 0, false);
    // ----- cellar -----
    const barrels = [[C.x0 + 0.7, C.z0 + 0.7], [C.x0 + 1.5, C.z0 + 0.6], [C.x1 - 0.8, C.z1 - 0.7], [C.x0 + 0.7, C.z1 - 0.7], [C.x1 - 0.8, C.z0 + 0.8]]; sc.add(inst(mergeT([[cyl(0.36, 0.33, 1.0, 14), [0, 0.5, 0]], [cyl(0.375, 0.375, 0.05, 14), [0, 0.25, 0]], [cyl(0.375, 0.375, 0.05, 14), [0, 0.78, 0]]]), wood, barrels.map(([x, z]) => [[x, 0, z], [0, rand(6), 0], 1]))); for (const [x, z] of barrels) g.addCircle(x, z, 0.4);
    const cg = { x: C.x0 + 1.1, z: C.zc }, cgb = [[box(1.5, 0.05, 1.3), [0, 0.03, 0]], [box(1.5, 0.04, 0.04), [0, 1.0, -0.63]], [box(1.5, 0.04, 0.04), [0, 1.0, 0.63]], [box(0.04, 0.04, 1.3), [-0.73, 1.0, 0]], [box(0.04, 0.04, 1.3), [0.73, 1.0, 0]], ...[-0.44, -0.15, 0.15, 0.44].map((x) => [box(0.03, 0.03, 1.3), [x, 1.0, 0]])]; for (let i = 0; i < 8; i++) { cgb.push([box(0.03, 1.0, 0.03), [-0.73 + i * 0.208, 0.5, -0.63]], [box(0.03, 1.0, 0.03), [-0.73 + i * 0.208, 0.5, 0.63]]); if (i < 7) cgb.push([box(0.03, 1.0, 0.03), [-0.73, 0.5, -0.63 + i * 0.21]]); } mk(mergeT(cgb), rust, cg.x, 0, cg.z); const cdoor = new THREE.Group(); cdoor.position.set(cg.x + 0.74, 0, cg.z - 0.63); const cdb = []; for (let i = 0; i < 7; i++) cdb.push([box(0.03, 1.0, 0.03), [0, 0.5, i * 0.21]]); cdb.push([box(0.03, 0.03, 1.26), [0, 0.98, 0.63]], [box(0.03, 0.03, 1.26), [0, 0.06, 0.63]]); cdoor.add(new THREE.Mesh(mergeT(cdb), rust)); sc.add(cdoor); g.addBox(cg.x - 0.8, cg.z - 0.7, cg.x + 0.8, cg.z + 0.7);
    const lanB = new THREE.MeshStandardMaterial({ color: 0x33240f, emissive: 0xffa040, emissiveIntensity: 2 }); mk(mergeT([[cyl(0.07, 0.07, 0.18, 8)], [cyl(0.1, 0.1, 0.03, 8), [0, 0.11, 0]], [cyl(0.006, 0.006, 0.5, 4), [0, 0.36, 0]]]), lanB, C.xc - 0.6, 2.4, C.zc + 0.9, 0, false); G.lamp({ x: C.xc - 0.6, y: 2.3, z: C.zc + 0.9, color: 0xff9838, power: 4, dist: 9, flick: 0.3, bulb: lanB });
    const cdP = new THREE.Group(); cdP.position.set(g.cx(6), 0, 7.02); const cdL = new THREE.Mesh(mergeT([[box(0.1, 2.12, 1.96), [0, 1.06, 0.98]], [box(0.13, 0.08, 1.96), [0, 0.5, 0.98]], [box(0.13, 0.08, 1.96), [0, 1.6, 0.98]]]), dkM); cdL.castShadow = cdL.receiveShadow = true; cdP.add(cdL); sc.add(cdP);
    const marks = [7.5, 8.0, 8.5].map((z) => { const m = new THREE.MeshBasicMaterial({ color: 0x1c140c }); mk(sph(0.06, 10, 8), m, 7.03, 2.5, z, 0, false); return m; });
    sc.add(inst(UB, wood, wd)); sc.add(inst(UB, dkM, dk)); sc.add(inst(UB, clM, cl)); sc.add(inst(UB, snM, sn));
    // ----- candles -----
    const candleGeo = mergeT([[cyl(0.11, 0.13, 0.03, 12), [0, 0.015, 0]], [cyl(0.018, 0.018, 0.2, 6), [0, 0.12, 0]], [cyl(0.06, 0.06, 0.02, 10), [0, 0.22, 0]], [cyl(0.032, 0.036, 0.26, 8), [0, 0.36, 0]]]), lit = [];
    const candle = (x, y, z, ux, uz) => { mk(candleGeo, waxM, x, y, z); const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xffc060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fl.position.set(x, y + 0.56, z); fl.scale.set(0.2, 0.32, 1); fl.visible = false; sc.add(fl); const L = G.lamp({ x, y: y + 0.65, z, color: 0xffb060, power: 8, dist: 11, flick: 0.2 }); L.base = 0; return { x, z, ux, uz, fl, L, lit: false }; };
    const cands = [candle(tb.x, 0.8, tb.z, tb.x, tb.z + 1.5), candle(rd.x, 0.76, rd.z, rd.x - 0.9, rd.z + 0.6), candle(N.x0 + 1.2, 1.0, N.z1 - 0.34, N.x0 + 1.3, N.z1 - 1.3)];
    // ---------- state ----------
    const st = { matches: false, n: 0, open: false, free: false, rockA: 1 }, exitP = { x: g.cx(17), z: F.z1 - 0.9 }, cellP = { x: 8.0, z: CZ }, LIM = 1.5;
    const nearLight = (x, z, r) => lit.some((c) => Math.hypot(c.x - x, c.z - z) < r), inView = (x, z, cos) => P.sees(x, z, cos, 40) && g.los(P.x, P.z, x, z);
    const mark = () => { if (st.free) return G.mark(exitP); if (st.open) return G.mark({ x: cg.x + 1.2, z: cg.z }); if (!st.matches) return G.mark(st.note ? kt : noteP); let b = null, bd = 1e9; for (const c of cands) if (!c.lit) { const d = Math.hypot(c.ux - P.x, c.uz - P.z); if (d < bd) { bd = d; b = c; } } G.mark(b ? { x: b.ux, z: b.uz } : cellP); };
    // ---------- the pale lady ----------
    const SPOTS = [[10.4, 3.5], [14.6, 2.2], [16.9, 4.7], [21.6, 4.7], [19.25, 5.3], [24.0, 4.6], [28.0, 4.6], [26.0, 1.7], [12.5, 10.3], [14.6, 10.7], [10.5, 12.8], [17.0, 14.6], [21.5, 10.4], [21.5, 14.6], [26.0, 14.4], [23.8, 12.0], [27.8, 12.8], [9.9, 8], [28.6, 8], [15.0, 8], [23.0, 8], [8.1, 8]].map(([x, z]) => ({ x, z }));
    const Ld = { st: 'away', t: 9, gaze: 0, unseen: 0, life: 0, on: false, glimpsed: false, wh: 0, lost: 0, ramp: 0 };
    const place = (x, z) => { lady.x = x; lady.z = z; lady.yaw = Math.atan2(P.x - x, P.z - z); lady.path = null; lady.show(true); Ld.st = 'stand'; Ld.gaze = 0; Ld.unseen = 0; Ld.glimpsed = false; Ld.life = 28; lady.rig.s.mode = 'idle'; lady.rig.s.reach = 0; lady.rig.s.jaw = 0; };
    const vanish = (t) => { lady.show(false); Ld.st = 'away'; Ld.gaze = 0; Ld.t = t === undefined ? rand(20, 30) - st.n * 5 : t; };
    const lady = G.spawn('lady', 0, 0, (m, dt) => {
      const s = m.rig.s, d = m.dist(), pos = { x: m.x, z: m.z, ref: 9 };
      if (Ld.st === 'away') { if (!Ld.on) return; Ld.t -= dt; if (Ld.t > 0) return; const c = SPOTS.filter((p) => { const dd = Math.hypot(p.x - P.x, p.z - P.z); return dd > 4.5 && dd < 11 && !nearLight(p.x, p.z, 5.5) && !inView(p.x, p.z, 0.15); }), near = c.filter((p) => g.los(p.x, p.z, P.x, P.z)), pick = near.length && Math.random() < 0.7 ? near : c; if (pick.length) { const p = pick[(Math.random() * pick.length) | 0]; place(p.x, p.z); } else Ld.t = 2; return; }
      if (Ld.st === 'stand') {
        const seen = (P.lit || d < 5) && P.sees(m.x, m.z, 0.8, 18) && g.los(P.x, P.z, m.x, m.z);
        if (seen) { if (!Ld.glimpsed) { Ld.glimpsed = true; A.sting(0.45); if (!st.tip) { st.tip = 1; G.say('Do NOT look at her! Turn away and she will go.', 5); } } Ld.gaze += dt; Ld.unseen = 0; Ld.wh -= dt; if (Ld.wh < 0) { Ld.wh = 0.6; A.whisper(pos); } } else { Ld.gaze = Math.max(0, Ld.gaze - dt * 0.6); Ld.unseen += dt; }
        Ld.life -= dt; s.mode = 'idle'; s.reach = Math.min(1, Ld.gaze / LIM); s.jaw = s.reach * 0.6;
        if (nearLight(m.x, m.z, 4.5)) { A.whisper(pos); return vanish(); }
        if (Ld.gaze > LIM || d < 1.5) { Ld.st = 'rush'; Ld.lost = 0; A.scream('lady', pos); G.jolt(0.7); P.flicker(0.6); return; }
        if (!seen && ((Ld.glimpsed && Ld.unseen > 2.5) || Ld.life < 0) && !inView(m.x, m.z, 0.1)) vanish();
      } else if (Ld.st === 'rush') {
        s.mode = 'chase'; s.reach = 1; s.jaw = 1; Ld.lost = g.los(m.x, m.z, P.x, P.z) ? 0 : Ld.lost + dt; if (d < 1.1) return G.catchBy(m);
        if (Ld.lost > 1.3 || nearLight(m.x, m.z, 3.4)) { A.whisper(pos); return vanish(rand(10, 15)); } m.goto(P.x, P.z, 6, dt);
      } else if (Ld.st === 'hunt') { Ld.ramp += dt; s.mode = 'chase'; s.reach = d < 5 ? 1 : 0.35; s.jaw = 0.7; if (d < 1.1) return G.catchBy(m); const look = d < 9 && inView(m.x, m.z, 0.8); m.goto(P.x, P.z, Ld.ramp < 2.5 ? 1.1 : look ? 5.2 : 3.3, dt); }
    }, { noLook: true }); lady.ghost = true; lady.show(false);
    const hunt = () => { lady.x = C.x0 + 1.0; lady.z = C.z0 + 1.1; lady.yaw = Math.atan2(P.x - lady.x, P.z - lady.z); lady.path = null; lady.show(true); Ld.st = 'hunt'; Ld.ramp = 0; };
    lady.reset = () => { if (st.free) hunt(); else vanish(14); };
    // ---------- Biscuit ----------
    const dog = makeDog(), dg = { x: cg.x, z: cg.z, yaw: Math.PI / 2, path: null, rp: 0, pi: 0, bark: 4 }; sc.add(dog.root);
    G.ticks.push((dt, t) => {
      let sp = 0; const dp = Math.hypot(P.x - dg.x, P.z - dg.z);
      if (st.free) { const tg = dp < 6 ? { x: exitP.x, z: exitP.z + 0.2 } : P; if (Math.hypot(tg.x - dg.x, tg.z - dg.z) > 1.1) { dg.rp -= dt; if (dg.rp <= 0 || !dg.path) { dg.path = g.path(dg.x, dg.z, tg.x, tg.z); dg.rp = 0.4; dg.pi = 0; } if (dg.path) { let wp = dg.path[dg.pi]; while (wp && dg.pi < dg.path.length - 1 && Math.hypot(wp.x - dg.x, wp.z - dg.z) < 0.4) wp = dg.path[++dg.pi]; const dx = wp.x - dg.x, dz = wp.z - dg.z, d = Math.hypot(dx, dz); if (d > 0.05) { sp = 5.7; dg.yaw = Math.atan2(dx, dz); dg.x += (dx / d) * Math.min(d, sp * dt); dg.z += (dz / d) * Math.min(d, sp * dt); } } } else dg.yaw = Math.atan2(P.x - dg.x, P.z - dg.z); } else dg.yaw = Math.atan2(P.x - dg.x, P.z - dg.z);
      dog.root.position.set(dg.x, st.free ? 0 : 0.05, dg.z); dog.root.rotation.y = dg.yaw; dog.update(dt, t, sp, st.free || dp < 5 ? 1 : 0.25);
      dg.bark -= dt; if (dg.bark < 0) { dg.bark = st.free ? rand(1.2, 2.6) : rand(6, 11); if (st.free || st.open || Math.random() < 0.7) A.bark({ x: dg.x, z: dg.z, ref: st.free ? 9 : 24 }, 2); else A.whine({ x: dg.x, z: dg.z, ref: 24 }); }
    });
    // ---------- things to use ----------
    G.use({ x: noteP.x + 0.5, z: noteP.z, r: 1.8, label: 'Read the note', fn() { this.on = false; st.note = 1; A.ui(); G.say('"She took the little dog down to the cellar. Three candles open her door. She hates their light."', 8); G.after(8.2, () => G.say('"If you see her, do NOT look at her."', 5)); if (!st.matches) { G.obj('Find matches', 'To light the candles'); mark(); } } });
    G.item({ x: kt.x, y: 0.82, z: kt.z, mesh: new THREE.Mesh(mergeT([[box(0.1, 0.035, 0.06)]]), new THREE.MeshStandardMaterial({ color: 0xa83a22, roughness: 0.7 })), label: 'Take the matches', r: 1.7, fn: () => { st.matches = true; G.obj('Light the candles: 0 of 3', 'Find'); mark(); G.say('A box of matches. Three candles to find.', 4); G.after(2.2, () => { A.slam({ x: K.xc, z: K.z1, ref: 7 }); G.jolt(0.55); P.flicker(0.5); }); } });
    const light = (c) => { c.lit = true; c.L.base = 8; c.fl.visible = true; lit.push(c); st.n++; A.match(); marks[st.n - 1].color.set(0xffb040); G.cp = { x: P.x, z: P.z, yaw: P.yaw }; G.obj(st.n < 3 ? `Light the candles: ${st.n} of 3` : 'Go down to the cellar', st.n < 3 ? 'Find' : 'Biscuit is there'); 
      if (st.n === 1) { G.say('The dark pulls back. She will not come near a lit candle.', 5); G.after(1.5, () => A.gong(ck)); Ld.on = true; Ld.t = Math.max(Ld.t, 9); }
      else if (st.n === 2) { G.say('Two candles.', 3); G.after(2, () => { eyeM.visible = true; A.whisper(); P.flicker(0.9); G.jolt(0.45); G.say('The pictures… their eyes are open.', 4); for (const ch of chands) ch.userData.amp = 1; }); }
      else { st.open = true; st.rockA = 0; cU.on = false; g.set(6, 7, 'd'); G.say('All three. Something heavy moved below. The cellar door is open.', 6); A.rumble(2.6, 0.6); P.shake = 0.7; A.creak({ x: 7, z: 8, ref: 14 }, 0.4); G.tween(2.2, (k) => { cdP.rotation.y = -k * k * (3 - 2 * k) * 1.45; }); G.after(2.8, () => A.scream('lady', { x: 19, z: 3, ref: 26 })); }
      mark(); };
    for (const c of cands) c.u = G.use({ x: c.ux, z: c.uz, r: 1.8, label: 'Light the candle', fn: () => { if (!st.matches) { A.ui(); return G.say('You need something to light it with. Try the kitchen.', 4); } c.u.on = false; light(c); } });
    const cU = G.use({ x: cellP.x + 0.6, z: cellP.z, r: 1.6, label: 'Open the cellar door', fn() { if (st.open) { this.on = false; return; } A.bang({ x: 7, z: 8 }, 0.35); G.say(`It will not move. Three marks above it. ${st.n} of 3 are glowing.`, 5); } });
    G.use({ x: cg.x + 1.3, z: cg.z, r: 1.9, label: 'Open the cage', fn() { this.on = false; st.free = true; G.cp = { x: cg.x + 1.6, z: cg.z, yaw: -Math.PI / 2 }; A.gear(); A.bark({ x: dg.x, z: dg.z }, 3); G.tween(0.6, (k) => { cdoor.rotation.y = k * 1.9; }); G.obj('Get out with Biscuit!', 'RUN'); mark(); G.say('Biscuit! There is a key on his collar. The front door!', 5); eyeM.visible = true;
      G.after(2.2, () => { for (const c of cands) { c.L.base = 0; c.fl.visible = false; } lit.length = 0; A.flick(); hunt(); A.scream('lady', { x: lady.x, z: lady.z, ref: 8 }); G.jolt(0.9); G.say('She is here. RUN! Do not look back!', 5); }); } });
    G.use({ x: exitP.x, z: F.z1 - 0.5, r: 1.6, label: 'Open the front door', fn: () => { if (st.free) return; A.bang({ x: exitP.x, z: F.z1 }, 0.35); G.say('It is locked tight.', 3); } });
    G.zone({ x: exitP.x, z: F.z1 - 0.7, r: 1.2, if: () => st.free, fn: () => { P.lock = true; A.keys(); A.creak(null, 0.3); A.bark(null, 3); lady.busy = true; G.flash(0.9); G.tween(0.7, (k) => { exL[0].rotation.y = -k * 1.4; exL[1].rotation.y = k * 1.4; }).then(() => { A.chime(); G.finish(); }); } });
    // ---------- scares ----------
    G.zone({ x: F.xc, z: CZ, r: 1.1, fn: () => { place(28.6, CZ); Ld.life = 40; G.say('Something is standing at the end of the hall. Do NOT look at it.', 6); A.whisper({ x: 28.6, z: CZ, ref: 12 }); } });
    G.zone({ x: N.xc, z: N.zc, r: 2.4, fn: () => { A.piano({ x: N.x0 + 1.2, z: N.z1 - 0.4, ref: 7 }, [1318.5, 1174.7, 1046.5, 1174.7, 1318.5, 1318.5, 1318.5, 0, 1174.7, 1174.7, 1174.7, 0, 1318.5, 1568, 1568], 0.42); G.say('A music box… and the chair is rocking.', 4); } });
    G.zone({ x: Lb.xc, z: Lb.zc, r: 2.2, fn: () => { G.after(1.2, () => { G.tween(0.45, (k) => { fbook.position.y = 1.9 - 1.87 * k * k; fbook.position.z = Lb.z1 - 0.5 - k * 0.5; fbook.rotation.x = k * 5; }).then(() => { A.thump({ x: fbook.position.x, z: fbook.position.z, ref: 6 }); G.jolt(0.45); }); }); } });
    G.zone({ x: Pr.xc, z: Pr.zc, r: 2.4, fn: () => { G.after(0.8, () => { A.gong(ck); P.flicker(0.5); }); } });
    let tick = 0, drip = 2, creak = 0, tdT = 6;
    return {
      spawn: { x: F.xc, z: F.z1 - 1.3, yaw: 0 },
      start() { A.slam(); P.shake = 0.6; G.obj('Find Biscuit', 'He is somewhere in the house'); mark(); G.say('The door slammed shut behind you. Biscuit is barking somewhere below.', 6); G.after(6.5, () => { if (!st.note && !st.matches) G.say('There is a note on the little table.', 4); }); },
      update(dt, t) {
        const k = Ld.st === 'stand' ? Math.min(1, Ld.gaze / LIM) : Ld.st === 'rush' ? 1 : 0; V.u.uAb.value = 0.012 + k * 0.11; if (k > 0.2) P.shake = Math.max(P.shake, k * 0.3);
        for (const c of cands) if (c.lit) { c.fl.scale.set(0.2 + Math.sin(t * 17 + c.x) * 0.02, 0.32 + Math.sin(t * 23 + c.z) * 0.04, 1); }
        for (const ch of chands) { ch.userData.amp = Math.max(0.12, (ch.userData.amp || 0.12) - dt * 0.05); ch.rotation.z = Math.sin(t * 1.1 + ch.userData.ph) * 0.14 * ch.userData.amp; ch.rotation.x = Math.cos(t * 0.9 + ch.userData.ph) * 0.1 * ch.userData.amp; }
        rkI.rotation.x = Math.sin(t * 2.1) * 0.17 * st.rockA; creak -= dt; if (creak < 0 && st.rockA && Math.hypot(P.x - rk.position.x, P.z - rk.position.z) < 9) { creak = 1.5; A.creak({ x: rk.position.x, z: rk.position.z, ref: 5 }, 0.1); }
        pend.rotation.z = Math.sin(t * 3.14) * 0.22; tick -= dt; if (tick < 0) { tick = 1; if (Math.hypot(P.x - ck.x, P.z - ck.z) < 10) A.tick(ck); }
        drip -= dt; if (drip < 0) { drip = rand(1.6, 3.4); if (Math.hypot(P.x - K.xc, P.z - K.zc) < 8) A.drip({ x: K.x0 + 2.3, z: K.z0 + 0.4, ref: 5 }); }
        // the teddy bear turns up behind you
        tdT -= dt; if (tdT < 0 && st.n >= 1 && !st.free) { tdT = rand(9, 16); const f = P.fwd(), x = P.x - f.x * 2.6, z = P.z - f.z * 2.6; if (!g.blocked(x, z) && !inView(teddy.position.x, teddy.position.z, 0.2)) { teddy.position.set(x, 0, z); teddy.rotation.y = Math.atan2(P.x - x, P.z - z); } }
      },
      onCaught() { mark(); if (st.free) G.say('RUN! Do not look back!', 4); },
    };
  },
};
