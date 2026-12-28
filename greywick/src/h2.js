// Floor 2: upstairs. Read three numbers hidden in the bedrooms, open the key box, take the attic key, run to the attic door.
// The butler hunts by sight. Wardrobes hide you, unless he watched you climb in.
import * as THREE from 'three';
import { A } from './audio.js';
import { M, canvasTex } from './tex.js';
import { Grid, wallGeo, planeGeo, mergeT } from './grid.js';
import { rand } from './core.js';
import { kit, crayonTex } from './props.js';
import { HOUSE, rooms } from './h1.js';
import { scaryWalls } from './walls.js';

const MAP = HOUSE.map((r, j) => (j === 7 ? r.slice(0, 6) + 'd' + r.slice(7, 26) + 'E' : j === 14 ? r.replace('E', 'w') : r));
const mirrorTex = (txt, num) => canvasTex(256, 320, (x) => { const gr = x.createLinearGradient(0, 0, 256, 320); gr.addColorStop(0, '#2a3238'); gr.addColorStop(1, '#0d1114'); x.fillStyle = gr; x.fillRect(0, 0, 256, 320); x.globalAlpha = 0.5; for (let i = 0; i < 26; i++) { x.fillStyle = '#3c474e'; x.beginPath(); x.ellipse(rand(0, 256), rand(0, 320), rand(20, 80), rand(6, 22), rand(-0.4, 0.4), 0, 6.3); x.fill(); } x.globalAlpha = 1; x.strokeStyle = 'rgba(210,225,230,.85)'; x.fillStyle = 'rgba(210,225,230,.85)'; x.textAlign = 'center'; x.font = '700 40px "Comic Sans MS","Segoe Print",cursive'; x.fillText(txt, 128, 70); if (num) { x.font = '700 170px "Comic Sans MS","Segoe Print",cursive'; x.fillText(num, 128, 250); x.lineWidth = 5; x.lineCap = 'round'; for (const px of [96, 150]) { x.beginPath(); x.moveTo(px, 262); x.lineTo(px + rand(-4, 4), 262 + rand(20, 50)); x.stroke(); } } });

export default {
  title: 'Upstairs', amb: 'house', surf: 'wood', power: 42,
  build(G) {
    const sc = G.scene, P = G.P, H = 3.0, g = new Grid(MAP, 2.0, 0.25, '#wLE'); G.grid = g;
    const K = kit(G, g), { mk, box, cyl, sph, wd, dk, cl, wh, sn, dkM, wood, brass, blackM, rust } = K;
    sc.background = new THREE.Color(0x020203); sc.fog = new THREE.FogExp2(0x040405, 0.05); sc.add(new THREE.HemisphereLight(0x3b4260, 0x0b0806, 0.42));
    const wg = wallGeo(g, H, { uS: 2.6, vS: 0 }); mk(wg, M('wallpaper', { roughness: 0.9, color: 0xb9c2c9 }));
    mk(planeGeo(0, 0, g.W, g.D, 0, 2.4, true), M('floorwood', { roughness: 0.5 }), 0, 0, 0, 0, false); mk(planeGeo(0, 0, g.W, g.D, H, 3, false), M('plaster'), 0, 0, 0, 0, false);
    const { NW, N, NE, SW, S, SE, C, CZ } = rooms(g), doorX = [NW.xc, N.xc, NE.xc];
    K.windows(wg); K.trims('dLE');
    [10.3, 15.9, 22.6].forEach((x, i) => { K.pic(x, 7.03, 0, i + 2); K.pic(x, 8.97, Math.PI, i + 1); }); K.rug(19.2, CZ, 1.1, 19, Math.PI / 2);
    // ----- landing: the stairwell you came up -----
    mk(box(3.9, 0.02, 2.0), blackM, 2.5, 0.012, C.zc, 0, false); for (const s of [-1, 1]) { dk.push([[2.5, 0.92, C.zc + s * 1.02], [0, 0, 0], [4.0, 0.07, 0.07]]); for (let i = 0; i <= 8; i++) dk.push([[0.55 + i * 0.49, 0.46, C.zc + s * 1.02], [0, 0, 0], [0.05, 0.92, 0.05]]); } dk.push([[0.52, 0.92, C.zc], [0, 0, 0], [0.07, 0.07, 2.1]]); g.addBox(0.3, C.zc - 1.1, 4.5, C.zc + 1.1);
    dk.push([[C.xc, 0.45, C.z0 + 0.35], [0, 0, 0], [1.4, 0.9, 0.5]]); g.addBox(C.xc - 0.75, C.z0, C.xc + 0.75, C.z0 + 0.65); K.pic(C.xc, C.z0 + 0.03, 0, 9, 1.0, 1.95);
    // ----- wardrobes to hide in -----
    const hides = [], wardrobe = (x, z, yaw) => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), ry = Math.atan2(fx, fz); dk.push([[x, 1.05, z], [0, ry, 0], [1.25, 2.1, 0.66]], [[x + fx * 0.36 + fz * 0.3, 1.05, z + fz * 0.36 - fx * 0.3], [0, ry + 0.5, 0], [0.6, 1.96, 0.04]], [[x, 2.14, z], [0, ry, 0], [1.35, 0.08, 0.74]]); const hx = Math.abs(fz) * 0.63 + Math.abs(fx) * 0.34, hz = Math.abs(fx) * 0.63 + Math.abs(fz) * 0.34; g.addBox(x - hx, z - hz, x + hx, z + hz); hides.push({ x, z, yaw, fx: x + fx * 1.15, fz: z + fz * 1.15 }); };
    // ----- master bedroom (north-west): the key box is here -----
    K.bed(NW.xc + 1.95, NW.z0 + 1.2, 0, 1.8, 2.1); wardrobe(NW.x0 + 0.36, NW.z0 + 1.4, -Math.PI / 2); dk.push([[NW.x0 + 1.3, 0.5, NW.z1 - 0.32], [0, 0, 0], [1.5, 1.0, 0.56]], [[NW.x1 - 0.3, 0.3, NW.z0 + 2.2], [0, 0, 0], [0.5, 0.6, 0.5]]); g.addBox(NW.x0 + 0.5, NW.z1 - 0.62, NW.x0 + 2.1, NW.z1); K.rug(NW.xc, NW.zc + 0.4, 2.2, 3.2); K.pic(NW.x0 + 1.3, NW.z1 - 0.03, Math.PI, 2, 0.7, 1.9);
    const kb = { x: NW.x0 + 0.12, z: NW.z1 - 1.9 }, led = new THREE.MeshBasicMaterial({ color: 0xff2010 }); mk(mergeT([[box(0.16, 0.5, 0.42)], [cyl(0.03, 0.03, 0.03, 8), [0.09, 0.06, 0], [0, 0, Math.PI / 2]]]), rust, kb.x, 1.4, kb.z); mk(sph(0.014, 6, 5), led, kb.x + 0.09, 1.56, kb.z + 0.14, 0, false); const kbU = { x: kb.x + 0.9, z: kb.z };
    // ----- children's room (north): number 1 -----
    K.bed(N.x0 + 0.8, N.z0 + 1.1, 0, 1.0, 1.8); K.bed(N.x1 - 0.8, N.z0 + 1.1, 0, 1.0, 1.8); wardrobe(N.x1 - 1.1, N.z1 - 0.36, 0); K.rug(N.xc, N.zc - 0.2, 2.0, 2.6);
    wd.push([[N.x0 + 0.9, 0.25, N.z1 - 0.9], [0, 0.3, 0], [0.9, 0.5, 0.55]]); g.addCircle(N.x0 + 0.9, N.z1 - 0.9, 0.55); const toyC = [0xa83232, 0x2f5fa8, 0xb89a2c, 0x3a8a4a]; for (let i = 0; i < 8; i++) mk(box(0.12, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: toyC[i % 4], roughness: 0.7 }), N.xc + rand(-1.6, -0.7), 0.06, N.zc + rand(0.9, 2.2), rand(3));
    const horse = new THREE.Group(), hI = new THREE.Group(); horse.position.set(N.xc + 1.5, 0, N.zc + 1.5); horse.rotation.y = 2.5; horse.add(hI); const hm = new THREE.Mesh(mergeT([[box(0.22, 0.26, 0.7), [0, 0.55, 0]], [box(0.14, 0.36, 0.16), [0, 0.82, 0.3], [0.5, 0, 0]], [box(0.13, 0.15, 0.3), [0, 0.98, 0.45], [0.2, 0, 0]], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [box(0.05, 0.45, 0.05), [a * 0.09, 0.25, b * 0.26]]), [box(0.05, 0.05, 1.1), [-0.16, 0.03, 0]], [box(0.05, 0.05, 1.1), [0.16, 0.03, 0]]]), wood); hm.castShadow = true; hI.add(hm); sc.add(horse); g.addCircle(horse.position.x, horse.position.z, 0.45);
    // ----- study (north-east): a typewriter that types by itself -----
    K.shelf(NE.x0 + 1.05, NE.z0 + 0.22, 0); K.shelf(NE.x1 - 1.05, NE.z0 + 0.22, 0); K.shelf(NE.x0 + 1.05, NE.z1 - 0.22, Math.PI); K.armchair(NE.x1 - 1.2, NE.z1 - 1.3, -2.3);
    const dsk = { x: NE.xc, z: NE.z0 + 1.75, ref: 8 }; K.table(dsk.x, dsk.z, 1.6, 0.8); g.addBox(dsk.x - 0.85, dsk.z - 0.45, dsk.x + 0.85, dsk.z + 0.45); K.chair(dsk.x, dsk.z - 0.75, 0); mk(mergeT([[box(0.36, 0.1, 0.3), [0, 0.05, 0]], [box(0.34, 0.1, 0.1), [0, 0.14, -0.1]], [cyl(0.03, 0.03, 0.4, 8), [0, 0.2, -0.1], [0, 0, Math.PI / 2]]]), K.blackM, dsk.x, 0.8, dsk.z, 0, false); mk(new THREE.PlaneGeometry(0.2, 0.26), new THREE.MeshStandardMaterial({ color: 0xc9c2ae, roughness: 1 }), dsk.x, 1.06, dsk.z - 0.1, Math.PI, false).rotation.x = 0.2; K.rug(NE.xc, NE.zc + 0.6, 2.2, 3.0);
    // ----- bathroom (south-west): number 2 on the mirror -----
    mk(planeGeo(SW.x0, SW.z0, SW.x1, SW.z1, 0.011, 2.0, true), M('tile', { roughness: 0.35 }), 0, 0, 0, 0, false);
    wh.push([[SW.x0 + 0.5, 0.3, SW.zc + 1.4], [0, 0, 0], [0.9, 0.6, 1.9]], [[SW.x1 - 1.3, 0.82, SW.z1 - 0.3], [0, 0, 0], [0.62, 0.16, 0.46]], [[SW.x1 - 1.3, 0.4, SW.z1 - 0.26], [0, 0, 0], [0.2, 0.8, 0.2]]); mk(box(0.7, 0.02, 1.7), blackM, SW.x0 + 0.5, 0.605, SW.zc + 1.4, 0, false); mk(mergeT([[cyl(0.015, 0.015, 0.25, 6), [0, 0.12, 0]], [cyl(0.015, 0.015, 0.14, 6), [0, 0.24, 0.06], [Math.PI / 2, 0, 0]]]), brass, SW.x0 + 0.5, 0.6, SW.zc + 0.55, 0, false); g.addBox(SW.x0, SW.zc + 0.4, SW.x0 + 1.0, SW.zc + 2.4); g.addBox(SW.x1 - 1.65, SW.z1 - 0.56, SW.x1 - 0.95, SW.z1);
    const tapP = { x: SW.x0 + 0.5, z: SW.zc + 0.6, ref: 6 }, bulb = new THREE.MeshStandardMaterial({ color: 0x222428, emissive: 0xcfe0ff, emissiveIntensity: 2 }); mk(sph(0.06, 10, 8), bulb, SW.xc, H - 0.35, SW.zc, 0, false); mk(cyl(0.006, 0.006, 0.3, 4), blackM, SW.xc, H - 0.15, SW.zc, 0, false); G.lamp({ x: SW.xc, y: H - 0.4, z: SW.zc, color: 0xcfe0ff, power: 2.6, dist: 8, flick: 0.8, bulb });
    // ----- guest room (south) -----
    K.bed(S.x1 - 1.15, S.zc + 2.0, -Math.PI / 2, 1.5, 2.1); wardrobe(S.x0 + 0.36, S.z0 + 1.35, -Math.PI / 2); K.rug(S.xc, S.zc, 2.0, 3.0); dk.push([[S.x0 + 1.1, 0.95, S.z1 - 0.2], [0, 0, 0], [0.9, 1.9, 0.1]]); wh.push([[S.x0 + 1.1, 1.0, S.z1 - 0.26], [0, 0, 0.03], [1.0, 2.0, 0.06]]); K.pic(S.x1 - 0.03, S.z0 + 1.2, -Math.PI / 2, 1, 0.8);
    // ----- sewing room (south-east): number 3, and two dress dolls -----
    wardrobe(SE.x1 - 0.36, SE.z0 + 1.4, Math.PI / 2); K.table(SE.x0 + 1.3, SE.z1 - 0.5, 1.6, 0.7, 0.76, wd); g.addBox(SE.x0 + 0.45, SE.z1 - 0.9, SE.x0 + 2.15, SE.z1); mk(mergeT([[box(0.3, 0.2, 0.16), [0, 0.1, 0]], [box(0.1, 0.22, 0.14), [0.12, 0.3, 0]], [box(0.34, 0.08, 0.14), [0, 0.42, 0]]]), K.blackM, SE.x0 + 1.3, 0.8, SE.z1 - 0.5, 0, false); for (let i = 0; i < 4; i++) cl.push([[SE.x0 + 0.35 + i * 0.18, 0.7, SE.z0 + 0.5 + i * 0.1], [0.12, 0, 0.1], [0.14, 1.4, 0.14]]); K.rug(SE.xc, SE.zc, 2.0, 2.8);
    // ----- hall lights, attic door -----
    for (const [x, i] of [[14.0, 0], [24.3, 1]]) { const b = new THREE.MeshStandardMaterial({ color: 0x2a2210, emissive: 0xffb060, emissiveIntensity: 2 }); mk(mergeT([[cyl(0.05, 0.035, 0.12, 8), [0, 0, 0.08]], [box(0.1, 0.2, 0.03), [0, -0.05, 0.015]]]), b, x, 2.1, 7.02, 0, false); G.lamp({ x, y: 2.15, z: 7.3, color: 0xffa858, power: i ? 1.3 : 2.2, dist: 8, flick: i ? 0.7 : 0.3, bulb: b }); }
    const adP = new THREE.Group(); adP.position.set(g.cx(26), 0, 7.02); const adL = new THREE.Mesh(mergeT([[box(0.1, 2.12, 1.96), [0, 1.06, 0.98]], [box(0.13, 0.08, 1.96), [-0.02, 0.5, 0.98]], [box(0.13, 0.08, 1.96), [-0.02, 1.6, 0.98]], [sph(0.04), [-0.08, 1.05, 1.75]]]), dkM); adL.castShadow = adL.receiveShadow = true; adP.add(adL); sc.add(adP); const atticP = { x: 28.6, z: CZ };
    // drawings with the numbers
    const code = [1, 2, 3].map(() => 1 + ((Math.random() * 9) | 0)), ORD = ['First', 'Second', 'Third'], numB = [];
    const d1 = new THREE.MeshStandardMaterial({ map: crayonTex([[ORD[0], 50], [String(code[0]), 150]], 0), roughness: 1 }); mk(new THREE.PlaneGeometry(0.62, 0.78), d1, N.x0 + 1.5, 1.45, N.z1 - 0.02, Math.PI, false); numB.push({ i: 0, bm: d1, ux: N.x0 + 1.5, uz: N.z1 - 1.1, kind: 'draw' });
    const d2 = new THREE.MeshStandardMaterial({ map: mirrorTex(ORD[1], String(code[1])), roughness: 0.55 }); mk(new THREE.PlaneGeometry(0.8, 1.0), d2, SW.x1 - 1.3, 1.6, SW.z1 - 0.04, Math.PI, false); dk.push([[SW.x1 - 1.3, 1.6, SW.z1 - 0.01], [0, 0, 0], [0.9, 1.1, 0.03]]); numB.push({ i: 1, bm: d2, ux: SW.x1 - 1.3, uz: SW.z1 - 1.25, kind: 'mirror' });
    const d3 = new THREE.MeshStandardMaterial({ map: crayonTex([[ORD[2], 50], [String(code[2]), 150]], 1), roughness: 1 }); mk(new THREE.PlaneGeometry(0.62, 0.78), d3, SE.x0 + 1.4, 1.45, SE.z0 + 0.02, 0, false); numB.push({ i: 2, bm: d3, ux: SE.x0 + 1.4, uz: SE.z0 + 1.1, kind: 'draw' });
    const ball = mk(sph(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xa3261c, roughness: 0.45 }), N.xc, 0.16, N.z1 - 1.0);
    K.flush();
    const WL = scaryWalls(G, g, H, { msgs: ['HE HAS THE KEYS', 'HIDE', 'DO NOT RUN', 'HE HEARS YOU', 'PLAY WITH US', 'STAY FOREVER', 'NO ONE LEAVES', 'SHHH', 'WE SEE YOU', 'BE QUIET', 'HE IS COMING', 'WRONG WAY', 'NOT IN THERE', 'TICK TOCK'], living: [['1 2 3', '4 5 6', '7 8 9', 'COMING'], ['HIDE', 'HE IS HERE', 'TOO LATE']], eyes: 54, arms: 24, faces: 10, prints: 64, claws: 40, drips: 56, cracks: 56, molds: 44, faceColor: 0x6f6a72 });
    // ---------- state ----------
    const st = { n: 0, got: [0, 0, 0], key: false, hunt: false };
    const codeStr = () => code.map((d, i) => (st.got[i] ? d : '_')).join(' ');
    const mark = () => { if (st.key) return G.mark(atticP); if (st.n >= 3) return G.mark(kbU); let b = null, bd = 1e9; for (const c of numB) if (!st.got[c.i]) { const d = Math.hypot(c.ux - P.x, c.uz - P.z); if (d < bd) { bd = d; b = c; } } G.mark({ x: b.ux, z: b.uz }); };
    // ---------- the butler ----------
    const ct = { st: 'off', q: [], key: 1, seenT: 9, lx: 0, lz: 0, wait: 0, pw: 0, br: 0, knows: false, sniffed: false, away: false };
    const plan = () => { const pk = Math.round((P.x - 12.5) / 6.75); let k = Math.random() < 0.65 ? pk + ((Math.random() * 3) | 0) - 1 : (Math.random() * 3) | 0; k = Math.max(0, Math.min(2, k)); ct.q = [{ x: doorX[k] + rand(-0.5, 0.5), z: CZ + rand(-0.4, 0.4) }]; if (Math.random() < 0.5) { const top = Math.random() < 0.5; ct.q.push({ x: doorX[k], z: top ? 6.75 - 1.9 : 9.25 + 1.9, wait: 2.2 }, { x: doorX[k], z: CZ }); } };
    const cm = G.spawn('man', 28, CZ, (m, dt, t) => {
      const s = m.rig.s; if (ct.st === 'off' || ct.st === 'ready') return; const d = m.dist(), pos = { x: m.x, z: m.z, ref: 10 }, hot = ct.st === 'chase' || ct.st === 'hunt';
      const los = !P.hidden && g.los(m.x, m.z, P.x, P.z), sees = hot ? los && d < 24 : m.sees(P.lit ? 16 : 6, 0.2); m.o.noLook = !hot;
      ct.key -= dt * (m.vel > 0.4 ? 1 : 0.25); if (ct.key < 0) { ct.key = hot ? 0.45 : 1.15; A.keys(pos); }
      if (sees) { ct.seenT = 0; ct.lx = P.x; ct.lz = P.z; if (!hot) { ct.st = 'chase'; A.scream('man', pos); P.shake = Math.max(P.shake, 0.45); if (!st.sawTip) { st.sawTip = 1; G.say('He saw you! Run, get out of his sight, then hide!', 5); } } } else ct.seenT += dt;
      if (ct.st === 'patrol' && !sees && P.running && d < 10) { ct.st = 'look'; ct.lx = P.x; ct.lz = P.z; }
      s.reach = 0; s.jaw = 0;
      if (ct.st === 'chase' || ct.st === 'hunt') {
        s.mode = 'chase'; s.reach = d < 4.5 ? 1 : 0; s.jaw = d < 6 ? 0.7 : 0.2;
        if (P.hidden) { const h = P.hideSpot; if (ct.knows || ct.st === 'hunt') { if (m.goto(h.fx, h.fz, 4, dt) || Math.hypot(h.fx - m.x, h.fz - m.z) < 0.9) return G.catchBy(m); } else ct.st = 'look'; return; }
        if (d < 1.15 && los) return G.catchBy(m);
        if (ct.st === 'hunt') { m.goto(P.x, P.z, 4.1, dt); return; }
        const at = m.goto(ct.lx, ct.lz, 4.2, dt); if (!sees && (at || ct.seenT > 6)) { ct.st = 'search'; ct.wait = 3.2; }
      } else if (ct.st === 'look') { s.mode = 'walk'; if (m.goto(ct.lx, ct.lz, 2.4, dt)) { ct.st = 'search'; ct.wait = 3; } }
      else if (ct.st === 'search') { s.mode = 'idle'; m.yaw += Math.sin(t * 1.6) * 1.5 * dt; ct.wait -= dt; if (ct.wait <= 0) { if (P.hidden && d < 12 && !ct.sniffed) { ct.st = 'sniff'; ct.sniffed = true; ct.wait = 2.6; } else { ct.st = 'patrol'; ct.q = []; ct.away = true; } } }
      else if (ct.st === 'sniff') { const h = P.hideSpot; if (!P.hidden || !h) { ct.st = 'search'; ct.wait = 1.5; return; } s.mode = 'walk'; if (Math.hypot(h.fx - m.x, h.fz - m.z) < 0.6 || m.goto(h.fx, h.fz, 1.2, dt)) { m.vel = 0; s.mode = 'idle'; m.face(h.x, h.z, dt, 5); s.jaw = 0.3; ct.wait -= dt; ct.br -= dt; if (ct.br < 0) { ct.br = 1.3; A.breath(pos, 0.35); } if (ct.wait <= 0) { ct.st = 'patrol'; ct.q = []; ct.away = true; } } }
      else { s.mode = 'walk'; if (!ct.q.length) { if (ct.away) { ct.away = false; ct.q = [{ x: P.x < 19 ? 28 : 10, z: CZ }]; } else plan(); } const w = ct.q[0]; if (ct.pw > 0) { ct.pw -= dt; m.yaw += Math.sin(t * 1.4) * 1.2 * dt; s.mode = 'idle'; if (ct.pw <= 0) ct.q.shift(); } else if (m.goto(w.x, w.z, 1.3, dt)) { if (w.wait) ct.pw = w.wait; else ct.q.shift(); } }
    }, {});
    cm.show(false); cm.reset = () => { if (ct.st === 'off') return; cm.path = null; ct.q = []; ct.pw = 0; ct.seenT = 9; ct.knows = false; if (st.hunt) { ct.st = 'ready'; cm.show(false); return; } cm.x = G.cp.x < 19 ? 28 : 5.5; cm.z = CZ; ct.st = 'patrol'; };
    const lanB = new THREE.MeshStandardMaterial({ color: 0x33240f, emissive: 0xffa040, emissiveIntensity: 2.5 }); cm.rig.handL.add(new THREE.Mesh(mergeT([[cyl(0.05, 0.06, 0.16, 8), [0, -0.32, 0.04]], [new THREE.TorusGeometry(0.05, 0.006, 4, 10), [0, -0.2, 0.04]]]), lanB));
    const lanL = new THREE.PointLight(0xffa850, 0, 11, 1.5); sc.add(lanL); const v = new THREE.Vector3();
    for (const h of hides) G.use({ x: h.fx, z: h.fz, r: 1.5, label: 'Hide in the wardrobe', fn: () => { ct.knows = (ct.st === 'chase' || ct.st === 'hunt') && ct.seenT < 0.8; ct.sniffed = false; G.hide(h); if (ct.knows) G.say('He saw you get in!', 3); else if (!st.hidTip) { st.hidTip = 1; G.say('Stay still. He only checks wardrobes he saw you get into.', 5); } } });
    // ---------- the dress dolls and the one behind you ----------
    const inR = (R) => P.x > R.x0 && P.x < R.x1 && P.z > R.z0 && P.z < R.z1;
    const dBrain = (m, dt) => {
      const d = m.dist(); if (d > 15) { if (m.vis) m.show(false); m.x = m.hx; m.z = m.hz; m.yaw = m.hy; return; } if (!m.vis) m.show(true);
      const seen = P.lit && P.sees(m.x, m.z, 0.5, 30) && g.los(P.x, P.z, m.x, m.z);
      if (seen) { if (!m.hold && m.moved > 0.5 && d < 3.5 && G.t - (m.jt || -9) > 7) { m.jt = G.t; G.jolt(0.5); } m.hold = true; m.moved = 0; return; }
      m.hold = false; m.rig.s.mode = 'walk'; const act = inR(m.room);
      if (act && d > 1.3 && d < 7 && g.los(m.x, m.z, P.x, P.z)) { const ox = m.x, oz = m.z; m.step(P.x, P.z, 1.4, dt); m.moved += Math.hypot(m.x - ox, m.z - oz); } else if (act) m.face(P.x, P.z, dt, 6);
    };
    for (const [x, z, yaw] of [[SE.x0 + 1.1, SE.z0 + 2.3, 1.2], [SE.x1 - 1.4, SE.z1 - 1.3, -2.2]]) { const m = G.spawn('dummy', x, z, dBrain, { calm: true, noLook: true }); m.yaw = m.hy = yaw; m.hx = x; m.hz = z; m.room = SE; m.moved = 0; m.rig.s.mode = 'frozen'; m.rig.s.pose = rand(-1, 1); m.rig.root.position.set(x, 0, z); m.rig.update(0.5, rand(9)); m.hold = true; m.show(false); }
    const bh = G.spawn('dummy', 0, 0, (m) => { if (!m.on) return; const seen = P.sees(m.x, m.z, 0.55, 8); if (seen && !m.sn) { m.sn = G.t; G.jolt(1); P.flicker(0.7); } if (m.sn && !seen && G.t - m.sn > 1.2) { m.on = false; m.show(false); } }, { calm: true, noLook: true }); bh.rig.s.mode = 'frozen'; bh.rig.s.pose = 1; bh.rig.update(0.5, 1); bh.hold = true; bh.show(false);
    // ---------- reading the numbers ----------
    for (const c of numB) G.use({ x: c.ux, z: c.uz, r: 2.0, label: c.kind === 'mirror' ? 'Look in the mirror' : 'Look at the drawing', fn() { this.on = false; st.got[c.i] = 1; st.n++; A.chime(); G.cp = { x: P.x, z: P.z, yaw: P.yaw }; G.obj('Key box code: ' + codeStr(), st.n < 3 ? 'Find the numbers' : 'Open the key box'); mark();
      if (st.n === 1) { G.say(`The ${ORD[c.i].toLowerCase()} number is ${code[c.i]}. Two more.`, 4); G.after(4.5, () => { cm.x = P.x < 19 ? 28 : 5.5; cm.z = CZ; cm.show(true); ct.st = 'patrol'; ct.q = [{ x: P.x + (P.x < 19 ? 5 : -5), z: CZ }]; A.keys({ x: cm.x, z: cm.z, ref: 30 }); G.say('Keys… The butler is on the landing. Hide in a wardrobe, or turn your light off (F) and stay out of sight.', 8); }); }
      else if (st.n === 2) { G.say(`Number ${code[c.i]}. One more.`, 3); G.after(1.2, () => { c.bm.map = c.kind === 'mirror' ? mirrorTex('BEHIND YOU', '') : crayonTex([['BEHIND', 78, '#111'], ['YOU', 78, '#111']], 2); c.bm.needsUpdate = true; A.scrape({ x: c.ux, z: c.uz, ref: 6 }, 0.7); const f = P.fwd(); bh.x = P.x - f.x * 1.3; bh.z = P.z - f.z * 1.3; g.collide(bh, 0.25); bh.yaw = Math.atan2(P.x - bh.x, P.z - bh.z); bh.sn = 0; bh.on = true; bh.show(true); }); }
      else { G.say(`Number ${code[c.i]}. That is all three. The key box is in the big bedroom.`, 6); G.after(1.5, () => { G.lampsOut(8); P.flicker(0.8); A.gong({ x: 3, z: 8, ref: 30 }); WL.rage(6); }); } } });
    const kU = G.use({ x: kbU.x, z: kbU.z, r: 1.9, label: 'Open the key box', fn: () => { if (st.n < 3) { A.ui(); return G.say(`The key box needs 3 numbers. You have ${st.n}. Look for a child's drawings… and a mirror.`, 6); } kU.on = false; st.key = true; st.hunt = true; ct.st = 'ready'; cm.show(false); led.color.set(0x20ff40); A.gear(); A.keys(); G.cp = { x: NW.xc, z: NW.zc, yaw: Math.PI }; G.obj('Get to the attic door', 'RUN'); mark(); G.say('The attic key! The attic door is at the far end of the landing.', 5); G.after(1.2, () => { A.laugh({ x: 5, z: 8, ref: 20 }); P.flicker(1); }); } });
    G.zone({ x: NW.xc, z: CZ - 0.2, r: 1.2, once: false, if: () => st.hunt && ct.st === 'ready', fn: () => { ct.st = 'hunt'; cm.x = 5.6; cm.z = CZ; cm.yaw = Math.PI / 2; cm.path = null; cm.show(true); A.scream('man', { x: cm.x, z: cm.z, ref: 14 }); G.jolt(0.8); G.lampsOut(2.5); WL.rage(20); G.say('He is coming. RUN to the attic door!', 4); } });
    G.use({ x: atticP.x, z: atticP.z, r: 1.8, label: 'Open the attic door', fn: () => { if (st.key) return; A.bang({ x: 29.3, z: CZ }, 0.35); G.say('Locked. It needs a key.', 3); } });
    G.zone({ x: atticP.x + 0.1, z: CZ, r: 1.1, if: () => st.key, fn: () => { P.lock = true; cm.busy = true; A.keys(); A.creak(null, 0.3); G.tween(0.6, (k) => { adP.rotation.y = k * 1.4; }).then(() => { A.slam(); G.finish(); }); } });
    // ---------- scares ----------
    G.zone({ x: 10.2, z: CZ, r: 1.2, fn: () => { for (let i = 0; i < 3; i++) G.after(0.5 + i * 0.3, () => { A.slam({ x: doorX[2 - i], z: CZ, ref: 14 }); if (i === 2) { G.jolt(0.6); P.flicker(0.7); G.say('Every door on the landing banged at once.', 4); } }); } });
    G.zone({ x: N.xc, z: CZ, r: 2.4, fn: () => { const z0 = ball.position.z, z1 = S.z0 + 2.2; G.tween(3.0, (k) => { const e = 1 - (1 - k) * (1 - k); ball.position.z = z0 + (z1 - z0) * e; ball.position.x = N.xc + e * 0.9; ball.position.y = 0.16 + Math.abs(Math.sin(e * Math.PI * 4)) * 0.5 * (1 - e); ball.rotation.x = e * 30; }); for (const d of [0.02, 0.5, 1.05, 1.75]) G.after(d, () => A.thump({ x: ball.position.x, z: ball.position.z, ref: 9 })); } });
    G.zone({ x: NE.xc, z: NE.zc, r: 2.2, fn: () => { st.type = 1; G.after(0.3, () => { A.bell(dsk); G.jolt(0.45); P.flicker(0.5); G.say('The typewriter stopped. The page says: "HE CANNOT SEE YOU IN THE DARK."', 6); }); } });
    let ty = 0, tyN = 0, drip = 1, creak = 0;
    return {
      spawn: { x: 5.6, z: CZ, yaw: -Math.PI / 2 },
      start() { G.obj('Key box code: _ _ _', 'Find the numbers'); mark(); G.say('Upstairs. Biscuit is barking above you, in the attic.', 5); G.after(5.5, () => G.say('The attic door is locked. Its key is in a box that needs 3 numbers. Someone hid them in the rooms.', 8)); A.bark({ x: 20, z: 8, ref: 26 }, 2); },
      update(dt, t) {
        if (cm.vis) { cm.rig.handL.getWorldPosition(v); lanL.position.set(v.x, v.y - 0.3, v.z); lanL.intensity = 7 * (0.9 + 0.1 * Math.sin(t * 17)); } else lanL.intensity = 0;
        hI.rotation.x = Math.sin(t * 2.4) * 0.16; creak -= dt; if (creak < 0 && Math.hypot(P.x - horse.position.x, P.z - horse.position.z) < 8) { creak = 1.3; A.creak({ x: horse.position.x, z: horse.position.z, ref: 5 }, 0.1); }
        if (!st.type && Math.hypot(P.x - dsk.x, P.z - dsk.z) < 11) { ty -= dt; if (ty < 0) { tyN++; ty = tyN % 9 === 0 ? rand(0.6, 1.4) : rand(0.09, 0.2); A.tick(dsk); } }
        drip -= dt; if (drip < 0) { drip = rand(0.5, 1.4); if (Math.hypot(P.x - SW.xc, P.z - SW.zc) < 8) A.drip(tapP); }
      },
      onCaught() { mark(); },
    };
  },
};
