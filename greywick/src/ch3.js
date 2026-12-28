// Chapter 3: Greywick School. Read three numbers off the blackboards, open the office, take the key, get out.
// The caretaker hunts by sight. Lockers hide you, unless he watched you climb in.
import * as THREE from 'three';
import { A } from './audio.js';
import { M, canvasTex } from './tex.js';
import { Grid, wallGeo, planeGeo, mergeT, inst } from './grid.js';
import { rand } from './core.js';
import { signTex, poster } from './ch1.js';

const MAP = [
  '###w#####w#####w#####w#####w#############',
  '#.....#.....#.....#.....#.....#.....#####',
  '#.....#.....#.....#.....#.....#.....#####',
  'w.....#.....d.....#.....#.....#.....#####',
  '#.....#.....#.....#.....#.....#.....#####',
  '#.....#.....#.....#.....#.....#.....#####',
  '###d#####d#####d#####d#####d#####L#######',
  'E.......................................#',
  '#.......................................#',
  '#.......................................#',
  '###d#####d#####d#####d#####d#####d#######',
  '#.....#.....#.....#.....#.....#.....#####',
  '#.....#.....#.....#.....#.....#.....#####',
  'w.....#.....#.....d.....#.....#.....#####',
  '#.....#.....#.....#.....#.....#.....#####',
  '#.....#.....#.....#.....#.....#.....#####',
  '#########w#####w#####w#####w#####w#######',
];
const CHALK = '"Comic Sans MS","Chalkboard SE","Segoe Print","Bradley Hand",cursive';
export const boardTex = (lines) => canvasTex(768, 288, (x, w, h) => {
  x.fillStyle = '#15231c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(205,215,205,${rand(0.012, 0.05)})`; x.beginPath(); x.ellipse(rand(0, w), rand(0, h), rand(30, 150), rand(8, 30), rand(-0.3, 0.3), 0, 6.3); x.fill(); }
  x.textAlign = 'center'; lines.forEach(([t, s], i) => { x.font = `${s}px ${CHALK}`; x.fillStyle = 'rgba(236,236,224,.92)'; x.save(); x.translate(w / 2 + rand(-8, 8), h * ((i + 0.72) / lines.length) + s * 0.14); x.rotate(rand(-0.025, 0.025)); x.fillText(t, 0, 0); x.restore(); });
});
export const nightTex = () => canvasTex(128, 128, (x) => { const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#1d2f48'); gr.addColorStop(1, '#090f19'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#03060a'; for (let i = 0; i < 7; i++) { let px = rand(0, 128), py = 128; x.lineWidth = rand(1.5, 4); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rand(-16, 16); py -= rand(8, 24); x.lineTo(px, py); } x.stroke(); } });

export default {
  title: 'Greywick School', amb: 'school', surf: 'tile', power: 44,
  build(G) {
    const sc = G.scene, P = G.P, H = 3.1, g = new Grid(MAP, 2.4, 0.25, '#wLE'); G.grid = g;
    const mk = (geo, mat, x = 0, y = 0, z = 0, ry = 0, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = sh; m.receiveShadow = true; sc.add(m); return m; };
    sc.background = new THREE.Color(0x020308); sc.fog = new THREE.FogExp2(0x03050a, 0.045); sc.add(new THREE.HemisphereLight(0x3a4a68, 0x0b0a08, 0.5));
    const wood = M('planks', { roughness: 0.75 }), dwood = M('planks', { roughness: 0.6, color: 0x7a5a40 }), lockM = M('metal', { roughness: 0.5, metalness: 0.3 }), rust = M('rust', { roughness: 0.7, metalness: 0.4 }), darkM = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.7 }), paperM = new THREE.MeshStandardMaterial({ color: 0x9d9889, roughness: 1 });
    const wg = wallGeo(g, H, { uS: 3.2, vS: 0 }); mk(wg, M('schoolwall', { roughness: 0.85 }));
    mk(planeGeo(0, 0, g.W, g.D, 0, 2.4, true), M('tile', { roughness: 0.42 }), 0, 0, 0, 0, false); mk(planeGeo(0, 0, g.W, g.D, H, 2.4, false), M('ceiling'), 0, 0, 0, 0, false);
    const wd = [], dk = [], UB = new THREE.BoxGeometry(1, 1, 1);           // unit boxes: wood, dark wood
    // windows
    const glass = new THREE.MeshBasicMaterial({ map: nightTex(), side: THREE.DoubleSide });
    for (const p of wg.userData.panes) { mk(new THREE.PlaneGeometry(p.w, p.h), glass, p.x, p.y, p.z, p.rot, false); wd.push([[p.x, p.y, p.z], [0, p.rot, 0], [p.w, 0.05, 0.09]], [[p.x, p.y, p.z], [0, p.rot, 0], [0.05, p.h, 0.09]], [[p.x, p.y - p.h / 2, p.z], [0, p.rot, 0], [p.w, 0.06, p.t + 0.14]]); }
    // rooms
    const RW = 7.7, CZ = (g.zs[7] + g.zs[10]) / 2, doorX = (k) => g.cx(3 + 6 * k);
    const room = (k, top) => { const x0 = g.xs[1 + 6 * k], z0 = top ? g.zs[1] : g.zs[11]; return { k, top, x0, x1: x0 + RW, z0, z1: z0 + RW, xc: x0 + RW / 2, zc: z0 + RW / 2 }; };
    const inR = (R) => P.x > R.x0 && P.x < R.x1 && P.z > R.z0 && P.z < R.z1;
    const deskL = [], chairL = [], tdeskL = [], papers = [];
    const classroom = (R, side, lines, { mess = 0, desks = true } = {}) => {
      const sg = side === 'W' ? 1 : -1, bx = side === 'W' ? R.x0 : R.x1, bm = new THREE.MeshStandardMaterial({ map: boardTex(lines), roughness: 0.9 });
      mk(new THREE.PlaneGeometry(3.3, 1.25), bm, bx + sg * 0.05, 1.6, R.zc, sg * Math.PI / 2, false); wd.push([[bx + sg * 0.02, 1.6, R.zc], [0, 0, 0], [0.05, 1.4, 3.45]], [[bx + sg * 0.08, 0.96, R.zc], [0, 0, 0], [0.12, 0.03, 3.3]]);
      const tz = R.zc + (R.top ? -2.3 : 2.3); tdeskL.push([[bx + sg * 1.3, 0, tz], [0, side === 'W' ? 0 : Math.PI, 0], 1]); g.addCircle(bx + sg * 1.3, tz - 0.35, 0.45); g.addCircle(bx + sg * 1.3, tz + 0.35, 0.45);
      if (desks) for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) {
        const x = bx + sg * [2.55, 4.75, 6.3][a] + rand(-0.07, 0.07), z = R.zc + (c - 1) * 2.15 + rand(-0.1, 0.1), ry = (side === 'W' ? 0 : Math.PI) + rand(-0.1, 0.1);
        if (Math.random() < mess * 0.45) { deskL.push([[x, 0.25, z], [Math.PI / 2, rand(6), 0], 1]); chairL.push([[x + sg * 0.7, 0.19, z + 0.3], [0, rand(6), Math.PI / 2], 1]); g.addCircle(x, z, 0.4); continue; }
        deskL.push([[x, 0, z], [0, ry, 0], 1]); chairL.push([[x + sg * 0.5, 0, z + rand(-0.06, 0.06)], [0, ry + rand(-0.25, 0.25), 0], 1]); g.addCircle(x + sg * 0.22, z, 0.4);
      }
      for (let i = 0; i < 4 + mess * 6; i++) papers.push([[rand(R.x0 + 0.5, R.x1 - 0.5), 0.012 + i * 0.001, rand(R.z0 + 0.5, R.z1 - 0.5)], [-Math.PI / 2, 0, rand(6)], 1]);
      return { R, bm, sg, bx, ux: bx + sg * 1.0, uz: R.zc };
    };
    const code = [1, 2, 3].map(() => 1 + ((Math.random() * 9) | 0)), numB = [];
    const CFG = [[0, 1, 'E', [['DO NOT RUN', 84], ['IN THE HALLS', 84]], { mess: 1 }], [1, 1, 'W', 0], [2, 1, 'E', [['WHO IS PLAYING', 76], ['THE PIANO?', 76]], { desks: false }], [3, 1, 'W', [['CLASS PHOTO DAY', 70], ['SMILE', 110]]], [4, 1, 'W', 2],
      [1, 0, 'W', [['HE CAN SEE', 84], ['YOUR LIGHT', 84]]], [2, 0, 'W', [['STAY IN', 88], ['YOUR SEATS', 88]], { mess: 0.6 }], [3, 0, 'E', 1], [4, 0, 'W', [['THE LOCKERS', 80], ['ARE SAFE', 80]]], [5, 0, 'W', [['BISCUIT', 96], ['WAS HERE', 96]]]];
    const rooms = {}; for (const [k, top, side, what, o] of CFG) { const isN = typeof what === 'number', c = classroom(room(k, top), side, isN ? [[['First', 'Second', 'Third'][what] + ' number', 60], [String(code[what]), 170]] : what, o); rooms[(top ? 'T' : 'B') + k] = c; if (isN) { c.i = what; numB.push(c); } }
    // furniture meshes
    const leg = (x, z, h) => [new THREE.BoxGeometry(0.035, h, 0.035), [x, h / 2, z]];
    sc.add(inst(mergeT([[new THREE.BoxGeometry(0.5, 0.04, 0.7), [0, 0.72, 0]], [new THREE.BoxGeometry(0.44, 0.09, 0.62), [0.01, 0.65, 0]], leg(-0.21, -0.31, 0.7), leg(0.21, -0.31, 0.7), leg(-0.21, 0.31, 0.7), leg(0.21, 0.31, 0.7)]), wood, deskL));
    sc.add(inst(mergeT([[new THREE.BoxGeometry(0.38, 0.035, 0.38), [0, 0.44, 0]], [new THREE.BoxGeometry(0.035, 0.36, 0.36), [0.18, 0.7, 0]], leg(-0.16, -0.16, 0.44), leg(0.16, -0.16, 0.86), leg(-0.16, 0.16, 0.44), leg(0.16, 0.16, 0.86)]), dwood, chairL));
    sc.add(inst(mergeT([[new THREE.BoxGeometry(0.75, 0.05, 1.5), [0, 0.77, 0]], [new THREE.BoxGeometry(0.7, 0.74, 0.4), [0, 0.37, -0.5]], [new THREE.BoxGeometry(0.7, 0.74, 0.4), [0, 0.37, 0.5]], [new THREE.BoxGeometry(0.03, 0.6, 0.66), [-0.33, 0.44, 0]]]), dwood, tdeskL));
    // classroom door leaves (open) and trims
    for (const j of [6, 10]) for (let k = 0; k < 6; k++) { const c = 3 + 6 * k, x0 = g.xs[c], x1 = g.xs[c + 1], z = g.cz(j), into = j === 6 ? -1 : 1; wd.push([[x0 - 0.04, 1.08, z], [0, 0, 0], [0.09, 2.16, 0.32]], [[x1 + 0.04, 1.08, z], [0, 0, 0], [0.09, 2.16, 0.32]], [[(x0 + x1) / 2, 2.19, z], [0, 0, 0], [2.58, 0.09, 0.32]]); if (g.ch(c, j) !== 'd') continue; const a = rand(0.02, 0.35), b = rand(0.02, 0.5); dk.push([[x0 + 0.03 + Math.sin(a) * 0.58, 1.06, z + into * (0.12 + Math.cos(a) * 0.58)], [0, into * a, 0], [0.05, 2.1, 1.16]], [[x1 - 0.03 - Math.sin(b) * 0.58, 1.06, z + into * (0.12 + Math.cos(b) * 0.58)], [0, -into * b, 0], [0.05, 2.1, 1.16]]); }
    for (const [c, j] of [[12, 3], [18, 13]]) { const x = g.cx(c), z0 = g.zs[j], z1 = g.zs[j + 1]; wd.push([[x, 1.08, z0 - 0.04], [0, 0, 0], [0.32, 2.16, 0.09]], [[x, 1.08, z1 + 0.04], [0, 0, 0], [0.32, 2.16, 0.09]], [[x, 2.19, (z0 + z1) / 2], [0, 0, 0], [0.32, 0.09, 2.58]]); }
    // lockers along the hall; a few stand open to hide in
    const lockers = [], hides = [];
    const bank = (xj, top, hideAt) => { const z = top ? g.zs[7] + 0.225 : g.zs[10] - 0.225; for (let i = 0; i < 7; i++) { const x = xj + (i - 3) * 0.42; if (i === hideAt) { hides.push({ x, z, top, yaw: top ? Math.PI : 0, fx: x, fz: z + (top ? 1 : -1) }); continue; } lockers.push([[x, 0.95, z], [0, top ? 0 : Math.PI, 0], 1]); } g.addBox(xj - 1.47, top ? g.zs[7] : g.zs[10] - 0.45, xj + 1.47, top ? g.zs[7] + 0.45 : g.zs[10]); };
    for (let k = 0; k < 5; k++) { const xj = g.xs[6 + 6 * k] + 0.125; bank(xj, true, k % 2 === 0 ? 3 : -1); bank(xj, false, k % 2 === 1 ? 3 : -1); }
    sc.add(inst(new THREE.BoxGeometry(0.42, 1.9, 0.45), lockM, lockers));
    const shell = mergeT([[new THREE.BoxGeometry(0.42, 1.9, 0.02), [0, 0, -0.215]], [new THREE.BoxGeometry(0.02, 1.9, 0.45), [-0.2, 0, 0]], [new THREE.BoxGeometry(0.02, 1.9, 0.45), [0.2, 0, 0]], [new THREE.BoxGeometry(0.42, 0.02, 0.45), [0, 0.94, 0]], [new THREE.BoxGeometry(0.42, 0.06, 0.45), [0, -0.92, 0]]]);
    sc.add(inst(shell, lockM, hides.map((h) => [[h.x, 0.95, h.z], [0, h.top ? 0 : Math.PI, 0], 1])));
    sc.add(inst(new THREE.BoxGeometry(0.4, 1.86, 0.02), lockM, hides.map((h) => { const a = 1.8, s = h.top ? 1 : -1; return [[h.x - s * 0.2 + s * Math.cos(a) * 0.2, 0.95, h.z + s * 0.225 + s * Math.sin(a) * 0.2], [0, -a + (h.top ? 0 : Math.PI), 0], 1]; })));
    // hall bits: lamps, papers, banner, posters, exit, office door
    const lampX = [6.5, 19.5, 32.5, 45.5], bulbs = lampX.map((x, i) => { const b = new THREE.MeshStandardMaterial({ color: 0x222428, emissive: 0xbfd6ff, emissiveIntensity: 2 }); mk(new THREE.BoxGeometry(1.3, 0.05, 0.22), b, x, H - 0.03, CZ, 0, false); return G.lamp({ x, y: H - 0.3, z: CZ, color: 0xbcd2ff, power: i % 2 ? 2.2 : 4.2, dist: 12, flick: i % 2 ? 0.75 : 0.25, bulb: b }); }); void bulbs;
    for (let i = 0; i < 50; i++) papers.push([[rand(1, g.W - 1.5), 0.012 + i * 0.0006, rand(g.zs[7] + 0.6, g.zs[10] - 0.6)], [-Math.PI / 2, 0, rand(6)], 1]); sc.add(inst(new THREE.PlaneGeometry(0.21, 0.3), paperM, papers, false));
    mk(new THREE.BoxGeometry(0.02, 0.55, 3.8), new THREE.MeshStandardMaterial({ map: signTex([['WELCOME BACK STUDENTS', 33]], '#b9b29a', '#5a1410', 512, 72), roughness: 1 }), 14, 2.62, CZ, 0, false);
    const pm = new THREE.MeshStandardMaterial({ map: poster(), roughness: 0.9 }); mk(new THREE.PlaneGeometry(0.5, 0.65), pm, 1.6, 1.55, g.zs[10] - 0.012, Math.PI, false); mk(new THREE.PlaneGeometry(0.5, 0.65), pm, 49.4, 1.5, g.zs[7] + 0.045, 0, false); mk(new THREE.PlaneGeometry(0.5, 0.65), pm, 50.1, 1.62, g.zs[7] + 0.045, -0.0, false);
    wd.push([[49.7, 1.55, g.zs[7] + 0.02], [0, 0, 0], [2.2, 1.3, 0.03]]); dk.push([[50.6, 0.9, g.zs[10] - 0.32], [0, 0, 0], [2.2, 1.8, 0.6]]); g.addBox(49.5, g.zs[10] - 0.62, 51.7, g.zs[10]);
    const doorM = M('rust', { roughness: 0.6, metalness: 0.3, color: 0x7d8a8a }); for (const i of [0, 1]) { mk(new THREE.BoxGeometry(0.09, 2.13, 1.18), doorM, 0.125, 1.065, g.zs[7] + 0.6 + i * 1.2); dk.push([[0.2, 1.05, g.zs[7] + 0.6 + i * 1.2], [0, 0, 0], [0.05, 0.06, 0.9]]); }
    mk(new THREE.BoxGeometry(0.05, 0.3, 0.8), new THREE.MeshBasicMaterial({ map: signTex([['EXIT', 92]], '#190403', '#ff4a36', 256, 128) }), 0.3, 2.62, g.cz(7), 0, false); G.lamp({ x: 0.9, y: 2.5, z: g.cz(7), color: 0xff3a24, power: 1.5, dist: 7, flick: 0.2 });
    const oR = room(5, 1), odx = g.xs[33], odz = g.cz(6), odoor = new THREE.Group(); odoor.position.set(odx, 0, odz); const ol = new THREE.Mesh(mergeT([[new THREE.BoxGeometry(2.4, 2.13, 0.07), [1.2, 1.065, 0]], [new THREE.SphereGeometry(0.04, 8, 6), [2.2, 1.05, 0.07]]]), dwood); ol.castShadow = ol.receiveShadow = true; odoor.add(ol); sc.add(odoor);
    mk(new THREE.BoxGeometry(1.5, 0.26, 0.03), new THREE.MeshStandardMaterial({ map: signTex([['PRINCIPAL', 60]], '#1c1408', '#c9a84a', 512, 96), roughness: 0.5 }), g.cx(33), 2.5, g.zs[7] + 0.02, 0, false);
    const led = new THREE.MeshBasicMaterial({ color: 0xff2010 }), kp = { x: g.xs[34] + 0.4, z: g.zs[7] + 0.03 }; mk(new THREE.BoxGeometry(0.2, 0.28, 0.05), darkM, kp.x, 1.35, kp.z, 0, false); mk(new THREE.SphereGeometry(0.014, 6, 5), led, kp.x + 0.06, 1.46, kp.z + 0.03, 0, false);
    // the office
    dk.push([[oR.xc, 0.4, oR.zc - 0.8], [0, 0, 0], [1.9, 0.8, 0.95]], [[oR.xc, 0.6, oR.zc - 1.9], [0, 0, 0], [0.6, 1.2, 0.12]], [[oR.xc, 0.25, oR.zc - 1.6], [0, 0, 0], [0.55, 0.5, 0.55]], [[oR.x0 + 0.25, 1.05, oR.zc - 1], [0, 0, 0], [0.42, 2.1, 3.2]], [[oR.x1 - 0.25, 1.05, oR.zc + 0.5], [0, 0, 0], [0.42, 2.1, 2.6]]);
    g.addBox(oR.xc - 0.95, oR.zc - 1.28, oR.xc + 0.95, oR.zc - 0.32); g.addBox(oR.x0, oR.zc - 2.6, oR.x0 + 0.46, oR.zc + 0.6); g.addBox(oR.x1 - 0.46, oR.zc - 0.8, oR.x1, oR.zc + 1.8);
    mk(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshStandardMaterial({ map: canvasTex(200, 260, (x) => { x.fillStyle = '#1a140e'; x.fillRect(0, 0, 200, 260); x.fillStyle = '#0a0a0c'; x.beginPath(); x.ellipse(100, 250, 80, 90, 0, 0, 6.3); x.fill(); x.fillStyle = '#b8b2a4'; x.beginPath(); x.ellipse(100, 110, 38, 50, 0, 0, 6.3); x.fill(); x.fillStyle = '#08080a'; x.fillRect(48, 62, 104, 12); x.fillRect(66, 22, 68, 44); x.fillStyle = '#c9a84a'; x.font = '900 15px Georgia,serif'; x.textAlign = 'center'; x.fillText('PRINCIPAL GRAVES', 100, 250); }), roughness: 0.8 }), oR.xc, 1.95, oR.z0 + 0.04, 0, false); wd.push([[oR.xc, 1.95, oR.z0 + 0.01], [0, 0, 0], [1.14, 1.44, 0.03]]);
    const dl = new THREE.MeshStandardMaterial({ color: 0x2a2210, emissive: 0xffc070, emissiveIntensity: 2 }); mk(mergeT([[new THREE.ConeGeometry(0.13, 0.16, 10, 1, true), [0, 0.32, 0]], [new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), [0, 0.15, 0]], [new THREE.CylinderGeometry(0.08, 0.09, 0.02, 10), [0, 0.01, 0]]]), dl, oR.xc + 0.65, 0.8, oR.zc - 0.9, 0, false); G.lamp({ x: oR.xc + 0.65, y: 1.05, z: oR.zc - 0.9, color: 0xffb860, power: 1.8, dist: 6, flick: 0.2, bulb: dl });
    // the store room you arrive in
    const sR = room(0, 0), bars = [[new THREE.BoxGeometry(2.2, 0.08, 2.2), [0, 0.04, 0]], [new THREE.BoxGeometry(2.2, 0.08, 2.2), [0, 2.5, 0]]]; for (const [x, z] of [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05], [-0.35, 1.05], [0.35, 1.05], [1.05, -0.35], [1.05, 0.35], [-1.05, 0.35]]) bars.push([new THREE.BoxGeometry(0.06, 2.5, 0.06), [x, 1.27, z]]); mk(mergeT(bars), rust, sR.x1 - 1.3, 0, sR.z1 - 1.3); g.addBox(sR.x1 - 2.45, sR.z1 - 2.45, sR.x1, sR.z1 - 2.3); g.addBox(sR.x1 - 2.45, sR.z1 - 2.45, sR.x1 - 2.3, sR.z1 - 1.4);
    mk(mergeT([[new THREE.CylinderGeometry(0.55, 0.55, 2.0, 16), [0, 1.1, 0]], [new THREE.SphereGeometry(0.55, 16, 8), [0, 2.1, 0], [0, 0, 0], [1, 0.45, 1]], [new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), [0.3, 2.6, 0]], [new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), [0.9, 2.2, 0], [0, 0, Math.PI / 2]]]), rust, sR.x0 + 1.0, 0, sR.z1 - 1.0); g.addCircle(sR.x0 + 1.0, sR.z1 - 1.0, 0.62);
    dk.push([[sR.x1 - 0.28, 1.0, sR.z0 + 1.6], [0, 0, 0], [0.5, 2.0, 2.6]]); g.addBox(sR.x1 - 0.56, sR.z0 + 0.3, sR.x1, sR.z0 + 2.9); for (const [x, z, s, r] of [[1.0, 1.0, 0.8, 0.2], [1.1, 1.9, 0.6, -0.3], [1.0, 1.05, 0.5, 0.6]]) wd.push([[sR.x0 + x, s / 2 + (s === 0.5 ? 0.8 : 0), sR.z0 + z], [0, r, 0], s]); g.addCircle(sR.x0 + 1.0, sR.z0 + 1.0, 0.6); g.addCircle(sR.x0 + 1.1, sR.z0 + 1.9, 0.45);
    // music room: a piano that plays by itself, and a ball
    const mR = rooms.T2.R, pp = { x: mR.xc - 1.6, z: mR.z0 + 0.45, ref: 12 }; dk.push([[pp.x, 0.62, pp.z], [0, 0, 0], [1.55, 1.24, 0.6]], [[pp.x, 0.72, pp.z + 0.4], [0, 0, 0], [1.5, 0.08, 0.3]], [[pp.x, 0.24, pp.z + 0.95], [0, 0, 0], [0.7, 0.48, 0.36]]); mk(new THREE.BoxGeometry(1.36, 0.02, 0.16), new THREE.MeshStandardMaterial({ color: 0xcfc9b6, roughness: 0.4 }), pp.x, 0.77, pp.z + 0.44, 0, false); g.addBox(pp.x - 0.8, mR.z0, pp.x + 0.8, pp.z + 0.6);
    for (let i = 0; i < 7; i++) { const a = -0.3 + i * 0.6, x = mR.xc + 0.6 + Math.sin(a) * 2.4, z = mR.zc + 0.6 - Math.cos(a) * 1.6; chairL.length; mk(new THREE.BoxGeometry(0.38, 0.035, 0.38), dwood, x, 0.44, z, a); mk(new THREE.BoxGeometry(0.36, 0.36, 0.035), dwood, x + Math.sin(a) * 0.18, 0.7, z + Math.cos(a) * -0.18 * -1, a); }
    const ball = mk(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xa3261c, roughness: 0.45 }), doorX(2), 0.16, g.zs[11] + 1.2);
    sc.add(inst(UB, wood, wd)); sc.add(inst(UB, dwood, dk));
    // ---------- state ----------
    const st = { n: 0, got: [0, 0, 0], open: false, key: false, hunt: false }, exitP = { x: 0.9, z: g.cz(7) }, keyP = { x: oR.xc, z: oR.zc - 0.45 };
    const codeStr = () => code.map((d, i) => (st.got[i] ? d : '_')).join(' ');
    const mark = () => { if (st.key) return G.mark(exitP); if (st.open) return G.mark(keyP); if (st.n >= 3) return G.mark({ x: g.cx(33), z: g.zs[7] + 0.8 }); let b = null, bd = 1e9; for (const c of numB) if (!st.got[c.i]) { const d = Math.hypot(c.ux - P.x, c.uz - P.z); if (d < bd) { bd = d; b = c; } } G.mark({ x: b.ux, z: b.uz }); };
    // ---------- the caretaker ----------
    const ct = { st: 'off', q: [], key: 1, seenT: 9, lx: 0, lz: 0, wait: 0, pw: 0, br: 0, knows: false, sniffed: false, away: false };
    const plan = () => { const pk = Math.round((P.x - 4.1) / 7.95); let k = Math.random() < 0.65 ? pk + ((Math.random() * 5) | 0) - 2 : (Math.random() * 6) | 0; k = Math.max(0, Math.min(5, k)); ct.q = [{ x: doorX(k) + rand(-0.8, 0.8), z: CZ + rand(-1.2, 1.2) }]; if (Math.random() < 0.45) { const top = Math.random() < 0.5; if (!(top && k === 5 && !st.open)) ct.q.push({ x: doorX(k), z: top ? g.zs[6] - 1.7 : g.zs[11] + 1.7, wait: 2.2 }, { x: doorX(k), z: CZ }); } };
    const cm = G.spawn('man', 50, CZ, (m, dt, t) => {
      const s = m.rig.s; if (ct.st === 'off' || ct.st === 'ready') return; const d = m.dist(), pos = { x: m.x, z: m.z, ref: 11 }, hot = ct.st === 'chase' || ct.st === 'hunt';
      const los = !P.hidden && g.los(m.x, m.z, P.x, P.z), sees = hot ? los && d < 24 : m.sees(P.lit ? 17 : 7, 0.2); m.o.noLook = !hot;
      ct.key -= dt * (m.vel > 0.4 ? 1 : 0.25); if (ct.key < 0) { ct.key = hot ? 0.45 : 1.15; A.keys(pos); }
      if (sees) { ct.seenT = 0; ct.lx = P.x; ct.lz = P.z; if (!hot) { ct.st = 'chase'; A.scream('man', pos); P.shake = Math.max(P.shake, 0.45); if (!st.sawTip) { st.sawTip = 1; G.say('He saw you! Run, get out of his sight, then hide!', 5); } } } else ct.seenT += dt;
      if (ct.st === 'patrol' && !sees && P.running && d < 11) { ct.st = 'look'; ct.lx = P.x; ct.lz = P.z; }
      s.reach = 0; s.jaw = 0;
      if (ct.st === 'chase' || ct.st === 'hunt') {
        s.mode = 'chase'; s.reach = d < 4.5 ? 1 : 0; s.jaw = d < 6 ? 0.7 : 0.2;
        if (P.hidden) { const h = P.hideSpot; if (ct.knows || ct.st === 'hunt') { if (m.goto(h.fx, h.fz, 4, dt) || Math.hypot(h.fx - m.x, h.fz - m.z) < 0.9) return G.catchBy(m); } else ct.st = 'look'; return; }
        if (d < 1.15 && los) return G.catchBy(m);
        if (ct.st === 'hunt') { m.goto(P.x, P.z, 3.6, dt); return; }
        const at = m.goto(ct.lx, ct.lz, 4.25, dt); if (!sees && (at || ct.seenT > 6)) { ct.st = 'search'; ct.wait = 3.2; }
      } else if (ct.st === 'look') { s.mode = 'walk'; if (m.goto(ct.lx, ct.lz, 2.4, dt)) { ct.st = 'search'; ct.wait = 3; } }
      else if (ct.st === 'search') { s.mode = 'idle'; m.yaw += Math.sin(t * 1.6) * 1.5 * dt; ct.wait -= dt; if (ct.wait <= 0) { if (P.hidden && d < 12 && !ct.sniffed) { ct.st = 'sniff'; ct.sniffed = true; ct.wait = 2.6; } else { ct.st = 'patrol'; ct.q = []; ct.away = true; } } }
      else if (ct.st === 'sniff') { const h = P.hideSpot; if (!P.hidden || !h) { ct.st = 'search'; ct.wait = 1.5; return; } s.mode = 'walk'; if (Math.hypot(h.fx - m.x, h.fz - m.z) < 0.6 || m.goto(h.fx, h.fz, 1.2, dt)) { m.vel = 0; s.mode = 'idle'; m.face(h.x, h.z, dt, 5); s.jaw = 0.3; ct.wait -= dt; ct.br -= dt; if (ct.br < 0) { ct.br = 1.3; A.breath(pos, 0.35); } if (ct.wait <= 0) { ct.st = 'patrol'; ct.q = []; ct.away = true; } } }
      else { s.mode = 'walk'; if (!ct.q.length) { if (ct.away) { ct.away = false; ct.q = [{ x: P.x < 26 ? 49 : 4, z: CZ }]; } else plan(); } const w = ct.q[0]; if (ct.pw > 0) { ct.pw -= dt; m.yaw += Math.sin(t * 1.4) * 1.2 * dt; s.mode = 'idle'; if (ct.pw <= 0) ct.q.shift(); } else if (m.goto(w.x, w.z, 1.3, dt)) { if (w.wait) ct.pw = w.wait; else ct.q.shift(); } }
    }, {});
    cm.show(false); cm.reset = () => { if (ct.st === 'off') return; cm.path = null; ct.q = []; ct.pw = 0; ct.seenT = 9; ct.knows = false; if (st.hunt) { ct.st = 'ready'; cm.show(false); return; } cm.x = G.cp.x < 26 ? 50 : 3.5; cm.z = CZ; ct.st = 'patrol'; };
    const lanB = new THREE.MeshStandardMaterial({ color: 0x33240f, emissive: 0xffa040, emissiveIntensity: 2.5 }); cm.rig.handL.add(new THREE.Mesh(mergeT([[new THREE.CylinderGeometry(0.05, 0.06, 0.16, 8), [0, -0.32, 0.04]], [new THREE.TorusGeometry(0.05, 0.006, 4, 10), [0, -0.2, 0.04]]]), lanB));
    const lanL = new THREE.PointLight(0xffa850, 0, 11, 1.5); sc.add(lanL); const v = new THREE.Vector3();
    // lockers to hide in
    for (const h of hides) G.use({ x: h.fx, z: h.z + (h.top ? 0.75 : -0.75), r: 1.5, label: 'Hide in the locker', fn: () => { ct.knows = (ct.st === 'chase' || ct.st === 'hunt') && ct.seenT < 0.8; ct.sniffed = false; G.hide(h); if (ct.knows) G.say('He saw you get in!', 3); else if (!st.hidTip) { st.hidTip = 1; G.say('Stay still. He only checks lockers he saw you get into.', 5); } } });
    // ---------- the mannequin class ----------
    const dBrain = (m, dt) => {
      const d = m.dist(); if (!m.on || d > 17) { if (m.vis) m.show(false); if (m.room && d > 17) { m.x = m.hx; m.z = m.hz; m.yaw = m.hy; } return; } if (!m.vis) m.show(true);
      const seen = P.lit && P.sees(m.x, m.z, 0.5, 30) && g.los(P.x, P.z, m.x, m.z);
      if (seen) { if (!m.hold && m.moved > 0.5 && d < 3.5 && G.t - (m.jt || -9) > 7) { m.jt = G.t; G.jolt(0.5); } m.hold = true; m.moved = 0; return; }
      m.hold = false; m.rig.s.mode = 'walk'; const act = m.creep && (!m.room || inR(m.room));
      if (act && d > 1.3 && d < m.creep && g.los(m.x, m.z, P.x, P.z)) { const ox = m.x, oz = m.z; m.step(P.x, P.z, 1.4, dt); m.moved += Math.hypot(m.x - ox, m.z - oz); } else if (act && d < m.creep) m.face(P.x, P.z, dt, 6);
    };
    const dummy = (x, z, yaw, R, creep = 7) => { const m = G.spawn('dummy', x, z, dBrain, { calm: true, noLook: true }); m.yaw = m.hy = yaw; m.hx = x; m.hz = z; m.room = R; m.creep = creep; m.on = true; m.moved = 0; m.rig.s.mode = 'frozen'; m.rig.s.pose = rand(-1, 1); m.rig.root.position.set(x, 0, z); m.rig.update(0.5, rand(9)); m.hold = true; m.show(false); return m; };
    const cR = rooms.B3.R, pR = rooms.T3.R, kids = [[cR.xc - 0.4, cR.zc - 1.1], [cR.xc - 2.0, cR.zc + 1.0], [cR.xc + 1.2, cR.zc + 1.1], [cR.xc - 1.9, cR.zc - 1.1]].map(([x, z]) => dummy(x, z, Math.PI / 2, cR)).concat([[pR.xc + 2.4, pR.zc + 0.3], [pR.xc + 2.9, pR.zc + 1.1], [pR.xc + 3.2, pR.zc - 0.5]].map(([x, z]) => dummy(x, z, -Math.PI / 2 + rand(-0.3, 0.3), pR, 6)));
    const boss = dummy(oR.xc, oR.zc - 2.35, 0, oR, 0);
    const bh = G.spawn('dummy', 0, 0, (m) => { if (!m.on) return; const seen = P.sees(m.x, m.z, 0.55, 8); if (seen && !m.sn) { m.sn = G.t; G.jolt(1); P.flicker(0.7); } if (m.sn && !seen && G.t - m.sn > 1.2) { m.on = false; m.show(false); } }, { calm: true, noLook: true }); bh.rig.s.mode = 'frozen'; bh.rig.s.pose = 1; bh.rig.update(0.5, 1); bh.hold = true; bh.show(false);
    // ---------- reading the boards ----------
    for (const c of numB) G.use({ x: c.ux, z: c.uz, r: 2.3, label: 'Read the board', fn() { this.on = false; st.got[c.i] = 1; st.n++; A.chime(); G.cp = { x: P.x, z: P.z, yaw: P.yaw }; G.obj('Door code: ' + codeStr(), st.n < 3 ? 'Find the numbers' : 'Go to the office'); mark();
      if (st.n === 1) { G.say(`The ${['first', 'second', 'third'][c.i]} number is ${code[c.i]}. Two more.`, 4); G.after(4.5, () => { cm.x = P.x < 26 ? 50 : 3.5; cm.z = CZ; cm.show(true); ct.st = 'patrol'; ct.q = [{ x: P.x + (P.x < 26 ? 6 : -6), z: CZ }]; A.keys({ x: cm.x, z: cm.z, ref: 30 }); G.say('Keys… Someone is in the hall. Hide in a locker, or turn your light off (F) and stay out of sight.', 8); }); }
      else if (st.n === 2) { G.say(`Number ${code[c.i]}. One more.`, 3); G.after(1.2, () => { c.bm.map = boardTex([['BEHIND YOU', 120]]); c.bm.needsUpdate = true; A.scrape({ x: c.bx, z: c.uz, ref: 6 }, 0.7); const f = P.fwd(); bh.x = P.x - f.x * 1.3; bh.z = P.z - f.z * 1.3; g.collide(bh, 0.25); bh.yaw = Math.atan2(P.x - bh.x, P.z - bh.z); bh.sn = 0; bh.on = true; bh.show(true); }); }
      else { G.say(`Number ${code[c.i]}. That is all three. The office is at the far end of the hall.`, 6); G.after(1.5, () => { G.lampsOut(8); A.bell({ x: 26, z: CZ, ref: 30 }); P.flicker(0.8); }); } } });
    const kU = G.use({ x: kp.x - 0.6, z: g.zs[7] + 0.9, r: 2, label: 'Use the keypad', fn: () => { if (st.n < 3) { A.ui(); return G.say(`The office keypad needs 3 numbers. You have ${st.n}. Look at the blackboards.`, 5); } kU.on = false; st.open = true; led.color.set(0x20ff40); A.gear(); g.set(33, 6, 'd'); A.creak({ x: odx, z: odz, ref: 8 }, 0.3); G.tween(1.4, (k) => { odoor.rotation.y = k * k * (3 - 2 * k) * 1.45; }); G.obj('Take the key', 'In the office'); mark(); G.cp = { x: g.cx(33), z: g.zs[7] + 1, yaw: 0 }; } });
    const keyM = new THREE.Mesh(mergeT([[new THREE.TorusGeometry(0.035, 0.009, 6, 14), [0, 0, 0], [Math.PI / 2, 0, 0]], [new THREE.BoxGeometry(0.1, 0.012, 0.014), [0.085, 0, 0]], [new THREE.BoxGeometry(0.014, 0.012, 0.035), [0.12, 0, 0.02]]]), new THREE.MeshStandardMaterial({ color: 0xd8b040, roughness: 0.35, metalness: 0.3, emissive: 0x3a2a08 }));
    G.item({ x: keyP.x, y: 0.83, z: keyP.z - 0.1, mesh: keyM, label: 'Take the key', r: 1.7, fn: () => { st.key = true; st.hunt = true; ct.st = 'ready'; cm.show(false); boss.creep = 7; G.cp = { x: oR.xc, z: oR.zc + 1.6, yaw: Math.PI }; G.obj('Get to the exit', 'RUN'); mark(); A.keys(); G.after(0.8, () => { A.laugh({ x: oR.xc, z: oR.zc, ref: 6 }); G.say('The speaker crackles: "No one leaves my school."', 5); P.flicker(1); }); } });
    G.zone({ x: g.cx(33), z: g.zs[7] + 1.1, r: 1.5, once: false, if: () => st.hunt && ct.st === 'ready', fn: () => { ct.st = 'hunt'; cm.x = 51.3; cm.z = CZ; cm.yaw = -Math.PI / 2; cm.path = null; cm.show(true); A.scream('man', { x: cm.x, z: cm.z, ref: 14 }); G.jolt(0.8); G.lampsOut(2.5); G.say('RUN! Get to the exit!', 4); if (!st.lined) { st.lined = 1; [37, 31, 25.5, 19, 13.5, 9, 5.5].forEach((x, i) => { const m = kids[i]; m.room = null; m.x = x; m.z = CZ + (i % 2 ? 1.5 : -1.5); m.yaw = Math.PI / 2; m.creep = 9; m.hold = true; m.on = true; m.moved = 0; }); } } });
    G.use({ x: exitP.x, z: exitP.z, r: 1.9, label: 'Open the door', fn: () => { if (st.key) return G.finish(); A.bang({ x: 0.2, z: exitP.z }, 0.35); G.say('Locked. A note says: "The key is in my office. Principal Graves."', 5); } });
    G.zone({ x: 1.2, z: g.cz(7), r: 1.3, if: () => st.key, fn: () => { A.slam(); G.finish(); } });
    // ---------- scares ----------
    G.zone({ x: doorX(0), z: CZ, r: 2.3, fn: () => { A.bell({ x: 26, z: CZ, ref: 30 }); G.after(1.8, () => G.say('The bell… but nobody is here.', 4)); G.after(3.2, () => { for (let i = 0; i < 7; i++) G.after(i * 0.24, () => { A.bang({ x: 44 - i * 5.5, z: i % 2 ? g.zs[7] : g.zs[10], ref: 12 }, 0.5 + i * 0.06); if (i === 6) { G.jolt(0.6); P.flicker(0.7); } }); }); } });
    G.zone({ x: doorX(2), z: CZ, r: 4.6, fn: () => { const z0 = ball.position.z, z1 = mR.z0 + 1.9; G.tween(3.2, (k) => { const e = 1 - (1 - k) * (1 - k); ball.position.z = z0 + (z1 - z0) * e; ball.position.x = doorX(2) - e * 1.2; ball.position.y = 0.16 + Math.abs(Math.sin(e * Math.PI * 4)) * 0.55 * (1 - e); ball.rotation.x = -e * 30; }); for (const d of [0.02, 0.5, 1.05, 1.75]) G.after(d, () => A.thump({ x: ball.position.x, z: ball.position.z, ref: 9 })); G.after(4.6, () => { if (!st.piano) A.piano(pp, [329.6, 311.1, 329.6, 311.1, 329.6, 246.9, 293.7, 261.6, 220, 0, 0, 130.8, 164.8, 220, 246.9], 0.4); }); } });
    G.zone({ x: mR.xc, z: mR.zc, r: 2.6, fn: () => { st.piano = 1; G.after(0.4, () => { A.slam(pp); G.jolt(0.5); P.flicker(0.5); }); } });
    return {
      spawn: { x: sR.xc, z: sR.zc + 1.1, yaw: 0 },
      start() { G.obj('Door code: _ _ _', 'Find the numbers'); mark(); G.say('The lift came up inside the old school. The way out is locked.', 6); G.after(6.5, () => G.say('The key is in the office. Its door needs 3 numbers. Look at the blackboards.', 7)); },
      update(dt, t) { if (cm.vis) { cm.rig.handL.getWorldPosition(v); lanL.position.set(v.x, v.y - 0.3, v.z); lanL.intensity = 7 * (0.9 + 0.1 * Math.sin(t * 17)); } else lanL.intensity = 0; },
      onCaught() { mark(); },
    };
  },
};
