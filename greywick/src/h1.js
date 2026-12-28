// Floor 1: downstairs. Find matches, light three candles to open the door to the stairs, go up.
// The pale lady: do not look at her. She will not come near a lit candle.
import * as THREE from 'three';
import { A } from './audio.js';
import { M, canvasTex } from './tex.js';
import { Grid, wallGeo, planeGeo, mergeT } from './grid.js';
import { rand } from './core.js';
import { kit, portrait } from './props.js';
import { scaryWalls } from './walls.js';

export const HOUSE = [
  '###########w#####w#####w###',
  '#########.....#.....#.....#',
  '#########.....#.....#.....#',
  '#########.....d.....d.....w',
  '#########.....#.....#.....#',
  '#.....###.....#.....#.....#',
  '#.....#####d#####d#####d###',
  '#.....L.d.................#',
  '#.....#####d#####d#####d###',
  '#.....###.....#.....#.....#',
  '#########.....#.....#.....#',
  '#########.....d.....d.....w',
  '#########.....#.....#.....#',
  '#########.....#.....#.....#',
  '###########w#####E#####w###',
];
// the six rooms, the hall and the stair hall share one footprint on both house floors
export const rooms = (g) => { const room = (c, r) => { const x0 = g.xs[c], z0 = g.zs[r]; return { x0, z0, x1: x0 + 6.5, z1: z0 + 6.5, xc: x0 + 3.25, zc: z0 + 3.25 }; }; return { NW: room(9, 1), N: room(15, 1), NE: room(21, 1), SW: room(9, 9), S: room(15, 9), SE: room(21, 9), C: { x0: 0.25, x1: 6.75, z0: 4.75, z1: 11.25, xc: 3.5, zc: 8 }, CZ: 8.0 }; };

export default {
  title: 'Downstairs', amb: 'house', surf: 'wood', power: 42,
  build(G) {
    const sc = G.scene, P = G.P, V = G.V, H = 3.0, g = new Grid(HOUSE, 2.0, 0.25, '#wLE'); G.grid = g;
    const K = kit(G, g), { mk, box, cyl, sph, wd, dk, cl, sn, dkM, wood, brass, blackM } = K;
    sc.background = new THREE.Color(0x020203); sc.fog = new THREE.FogExp2(0x040304, 0.05); sc.add(new THREE.HemisphereLight(0x3b3f58, 0x0b0806, 0.42));
    const wg = wallGeo(g, H, { uS: 2.6, vS: 0 }); mk(wg, M('wallpaper', { roughness: 0.9, color: 0xa39c94 }));
    mk(planeGeo(0, 0, g.W, g.D, 0, 2.4, true), M('floorwood', { roughness: 0.5 }), 0, 0, 0, 0, false); mk(planeGeo(0, 0, g.W, g.D, H, 3, false), M('plaster'), 0, 0, 0, 0, false);
    const { NW: Kt, N: Dn, NE: Lb, SW: N, S: F, SE: Pr, C, CZ } = rooms(g);
    K.windows(wg); K.trims();
    [10.3, 15.9, 22.6, 28.2].forEach((x, i) => { K.pic(x, 7.03, 0, i); K.pic(x, 8.97, Math.PI, i + 1); }); K.pic(F.x1 - 0.03, F.z0 + 1.3, -Math.PI / 2, 2, 1.0); K.pic(F.x1 - 0.03, F.z1 - 1.3, -Math.PI / 2, 3, 1.0); K.pic(F.x0 + 0.03, F.z1 - 1.3, Math.PI / 2, 1, 1.0); K.pic(Dn.x0 + 0.03, Dn.z0 + 1.2, Math.PI / 2, 0); K.pic(C.xc + 1.4, C.z0 + 0.03, 0, 3, 1.0); K.pic(C.xc + 1.4, C.z1 - 0.03, Math.PI, 0, 1.0);
    K.rug(F.xc, F.zc, 2.6, 4.6); K.rug(19.2, CZ, 1.1, 19, Math.PI / 2); K.rug(Pr.xc - 0.3, Pr.zc, 2.6, 3.6); K.rug(N.xc, N.zc, 2.2, 3);
    // ----- foyer -----
    dk.push([[F.x0 + 0.35, 0.4, F.z0 + 1.2], [0, 0, 0], [0.55, 0.8, 1.3]], [[F.x1 - 0.4, 0.9, F.z0 + 0.4], [0, 0, 0], [0.06, 1.8, 0.06]], [[F.x1 - 0.4, 1.75, F.z0 + 0.4], [0, 0.6, 0], [0.5, 0.04, 0.04]], [[F.x1 - 0.4, 1.7, F.z0 + 0.4], [0, -0.9, 0], [0.5, 0.04, 0.04]]); g.addBox(F.x0, F.z0 + 0.5, F.x0 + 0.66, F.z0 + 1.9); g.addCircle(F.x1 - 0.4, F.z0 + 0.4, 0.2);
    const noteP = { x: F.x0 + 0.38, z: F.z0 + 1.2 }; mk(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshStandardMaterial({ color: 0xc9c2ae, roughness: 1 }), noteP.x, 0.806, noteP.z, 0, false).rotation.set(-Math.PI / 2, 0, 0.3);
    const chands = [K.chand(F.xc, F.zc, H), K.chand(Dn.xc, Dn.z0 + 2.0, H)];
    for (const i of [0, 1]) mk(mergeT([[box(0.98, 2.12, 0.08), [(i ? -1 : 1) * 0.5, 1.06, 0]], [sph(0.035), [(i ? -1 : 1) * 0.9, 1.0, -0.07]]]), dkM, g.xs[17] + i * 2, 0, g.cz(14));
    // ----- kitchen -----
    dk.push([[Kt.x0 + 2.35, 0.45, Kt.z0 + 0.35], [0, 0, 0], [4.6, 0.9, 0.66]], [[Kt.x0 + 0.3, 1.0, Kt.z1 - 1.1], [0, 0, 0], [0.56, 2.0, 1.6]], [[Kt.x0 + 2.35, 1.95, Kt.z0 + 0.2], [0, 0, 0], [1.4, 0.7, 0.34]]); sn.push([[Kt.x1 - 0.7, 0.5, Kt.z0 + 0.42], [0, 0, 0], [1.0, 1.0, 0.76]], [[Kt.x1 - 0.7, 2.0, Kt.z0 + 0.3], [0, 0, 0], [0.22, 2.0, 0.22]]); g.addBox(Kt.x0, Kt.z0, Kt.x0 + 4.7, Kt.z0 + 0.72); g.addBox(Kt.x1 - 1.25, Kt.z0, Kt.x1, Kt.z0 + 0.84); g.addBox(Kt.x0, Kt.z1 - 1.95, Kt.x0 + 0.62, Kt.z1 - 0.25);
    const kt = { x: Kt.x1 - 1.4, z: Kt.z1 - 1.5 }; K.table(kt.x, kt.z, 1.2, 0.9, 0.76, wd); g.addCircle(kt.x, kt.z, 0.62);
    // ----- dining room -----
    const tb = { x: Dn.xc, z: Dn.z0 + 2.0 }; K.table(tb.x, tb.z, 3.4, 1.1); dk.push([[Dn.x0 + 1.0, 0.5, Dn.z1 - 0.32], [0, 0, 0], [1.6, 1.0, 0.5]]); g.addBox(tb.x - 2.2, tb.z - 1.05, tb.x + 2.2, tb.z + 1.05); g.addBox(Dn.x0 + 0.2, Dn.z1 - 0.6, Dn.x0 + 1.8, Dn.z1);
    for (const dx of [-1.1, 0, 1.1]) { K.chair(tb.x + dx, tb.z - 0.8, Math.PI + rand(-0.1, 0.1)); K.chair(tb.x + dx + rand(-0.1, 0.1), tb.z + 0.85, rand(-0.25, 0.25)); } K.chair(tb.x - 2.0, tb.z, -Math.PI / 2); K.chair(tb.x + 2.0, tb.z, Math.PI / 2);
    for (const dx of [-1.1, 0, 1.1]) for (const s of [-1, 1]) mk(cyl(0.13, 0.09, 0.02, 14), K.waxM, tb.x + dx, 0.81, tb.z + s * 0.33, 0, false);
    // ----- library -----
    K.shelf(Lb.x0 + 1.05, Lb.z0 + 0.22, 0); K.shelf(Lb.x1 - 1.05, Lb.z0 + 0.22, 0); K.shelf(Lb.x0 + 1.05, Lb.z1 - 0.22, Math.PI); K.shelf(Lb.x1 - 1.05, Lb.z1 - 0.22, Math.PI); K.shelf(Lb.x0 + 0.22, Lb.z1 - 1.35, Math.PI / 2);
    const rd = { x: Lb.x1 - 1.3, z: Lb.z0 + 1.8 }; wd.push([[rd.x, 0.38, rd.z], [0, 0.2, 0], [1.0, 0.76, 0.7]]); g.addCircle(rd.x, rd.z, 0.62); K.armchair(Lb.x0 + 1.3, Lb.z0 + 1.9, 0.5);
    const fbook = mk(box(0.2, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: 0x4a1c14, roughness: 0.7 }), Lb.x0 + 1.05, 1.9, Lb.z1 - 0.5);
    // ----- nursery -----
    const crib = [[box(1.3, 0.1, 0.75), [0, 0.42, 0]], [box(0.05, 0.95, 0.75), [-0.65, 0.48, 0]], [box(0.05, 0.95, 0.75), [0.65, 0.48, 0]], [box(1.3, 0.05, 0.04), [0, 0.93, 0.36]], [box(1.3, 0.05, 0.04), [0, 0.93, -0.36]]]; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) crib.push([box(0.025, 0.5, 0.025), [-0.56 + i * 0.14, 0.68, s * 0.36]]); mk(mergeT(crib), wood, N.x0 + 1.1, 0, N.z0 + 0.8); g.addBox(N.x0 + 0.4, N.z0 + 0.38, N.x0 + 1.8, N.z0 + 1.22);
    dk.push([[N.x0 + 1.2, 0.5, N.z1 - 0.32], [0, 0, 0], [1.4, 1.0, 0.56]]); g.addBox(N.x0 + 0.48, N.z1 - 0.62, N.x0 + 1.92, N.z1);
    const rk = new THREE.Group(), rkI = new THREE.Group(); rk.position.set(N.x1 - 1.5, 0, N.z1 - 1.5); rk.rotation.y = -2.3; rk.add(rkI); const rkm = new THREE.Mesh(mergeT([[box(0.5, 0.05, 0.5), [0, 0.42, 0]], [box(0.5, 0.75, 0.05), [0, 0.82, -0.26], [-0.16, 0, 0]], [box(0.05, 0.05, 0.5), [-0.27, 0.62, 0]], [box(0.05, 0.05, 0.5), [0.27, 0.62, 0]], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [box(0.04, 0.42, 0.04), [a * 0.23, 0.21, b * 0.22]]), [box(0.04, 0.04, 0.95), [-0.23, 0.02, 0]], [box(0.04, 0.04, 0.95), [0.23, 0.02, 0]]]), dkM); rkm.castShadow = rkm.receiveShadow = true; rkI.add(rkm); sc.add(rk); g.addCircle(rk.position.x, rk.position.z, 0.45);
    const toyC = [0xa83232, 0x2f5fa8, 0xb89a2c, 0x3a8a4a]; for (let i = 0; i < 7; i++) mk(box(0.12, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: toyC[i % 4], roughness: 0.7 }), N.xc - 1.4 + rand(-0.7, 0.7), 0.06, N.zc + 1.2 + rand(-0.7, 0.7), rand(3));
    const fur = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 1 }), teddy = mk(mergeT([[sph(0.13, 12, 10), [0, 0.14, 0], [0, 0, 0], [1, 1.1, 0.9]], [sph(0.1, 12, 10), [0, 0.36, 0]], [sph(0.04), [0.08, 0.45, 0]], [sph(0.04), [-0.08, 0.45, 0]], [sph(0.045), [0, 0.34, 0.085]], [sph(0.05), [0.13, 0.2, 0.05], [0, 0, 0], [1, 1.5, 1]], [sph(0.05), [-0.13, 0.2, 0.05], [0, 0, 0], [1, 1.5, 1]], [sph(0.055), [0.08, 0.04, 0.12], [0, 0, 0], [1, 1, 1.5]], [sph(0.055), [-0.08, 0.04, 0.12], [0, 0, 0], [1, 1, 1.5]]]), fur, N.x0 + 2.4, 0, N.z0 + 1.6, 0.6); teddy.add(new THREE.Mesh(mergeT([[sph(0.012, 6, 5), [0.035, 0.385, 0.09]], [sph(0.012, 6, 5), [-0.035, 0.385, 0.09]]]), blackM));
    // ----- parlor -----
    sn.push([[Pr.x1 - 0.32, 0.8, Pr.z0 + 1.15], [0, 0, 0], [0.64, 1.6, 2.0]]); dk.push([[Pr.x1 - 0.38, 1.64, Pr.z0 + 1.15], [0, 0, 0], [0.8, 0.08, 2.3]]); mk(box(0.04, 0.95, 1.1), blackM, Pr.x1 - 0.64, 0.5, Pr.z0 + 1.15, 0, false); g.addBox(Pr.x1 - 0.7, Pr.z0 + 0.1, Pr.x1, Pr.z0 + 2.2); G.lamp({ x: Pr.x1 - 0.95, y: 0.3, z: Pr.z0 + 1.15, color: 0xff4a18, power: 0.9, dist: 4.5, flick: 0.5 });
    mk(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshStandardMaterial({ map: portrait(9), roughness: 0.8 }), Pr.x1 - 0.655, 2.38, Pr.z0 + 1.15, -Math.PI / 2, false);
    cl.push([[Pr.x0 + 1.6, 0.25, Pr.z1 - 1.0], [0, 0, 0], [2.0, 0.5, 0.8]], [[Pr.x0 + 1.6, 0.68, Pr.z1 - 0.58], [0, 0, 0], [2.0, 0.9, 0.2]]); g.addBox(Pr.x0 + 0.6, Pr.z1 - 1.42, Pr.x0 + 2.6, Pr.z1 - 0.45); K.armchair(Pr.x0 + 1.0, Pr.z0 + 1.1, 0.7);
    const ck = { x: Pr.x1 - 0.5, z: Pr.z1 - 0.42, ref: 9 }; dk.push([[ck.x, 1.1, ck.z], [0, 0, 0], [0.56, 2.2, 0.46]]); g.addBox(ck.x - 0.3, ck.z - 0.26, Pr.x1, Pr.z1); mk(new THREE.CircleGeometry(0.2, 20), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (x) => { x.fillStyle = '#c9c0a4'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#1a1208'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * 0.5236; x.beginPath(); x.moveTo(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46); x.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56); x.stroke(); } x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 20); x.moveTo(64, 64); x.lineTo(40, 78); x.stroke(); }), roughness: 0.5 }), ck.x, 1.82, ck.z - 0.235, Math.PI, false); const pend = mk(mergeT([[box(0.015, 0.6, 0.015), [0, -0.3, 0]], [cyl(0.07, 0.07, 0.015, 14), [0, -0.62, 0], [Math.PI / 2, 0, 0]]]), brass, ck.x, 1.5, ck.z - 0.24, 0, false);
    // ----- the stair hall behind the locked door -----
    K.stairs(4.7, C.zc, -1, 11, 2.0); mk(box(3.3, 0.02, 2.1), blackM, 2.3, H - 0.012, C.zc, 0, false); G.lamp({ x: 1.6, y: 2.6, z: C.zc, color: 0x8fa8ff, power: 1.1, dist: 6, flick: 0.15 }); const stairP = { x: 5.5, z: C.zc };
    dk.push([[C.x1 - 0.4, 0.4, C.z0 + 0.9], [0, 0, 0], [0.5, 0.8, 1.1]], [[C.x1 - 0.4, 0.4, C.z1 - 0.9], [0, 0, 0], [0.5, 0.8, 1.1]]); g.addBox(C.x1 - 0.66, C.z0 + 0.3, C.x1, C.z0 + 1.5); g.addBox(C.x1 - 0.66, C.z1 - 1.5, C.x1, C.z1 - 0.3);
    const cdP = new THREE.Group(); cdP.position.set(g.cx(6), 0, 7.02); const cdL = new THREE.Mesh(mergeT([[box(0.1, 2.12, 1.96), [0, 1.06, 0.98]], [box(0.13, 0.08, 1.96), [0, 0.5, 0.98]], [box(0.13, 0.08, 1.96), [0, 1.6, 0.98]]]), dkM); cdL.castShadow = cdL.receiveShadow = true; cdP.add(cdL); sc.add(cdP);
    const marks = [7.5, 8.0, 8.5].map((z) => { const m = new THREE.MeshBasicMaterial({ color: 0x1c140c }); mk(sph(0.06, 10, 8), m, 7.03, 2.5, z, 0, false); return m; });
    // ----- candles -----
    const lit = [], cands = [K.candle(tb.x, 0.8, tb.z, tb.x, tb.z + 1.5), K.candle(rd.x, 0.76, rd.z, rd.x - 0.9, rd.z + 0.6), K.candle(N.x0 + 1.2, 1.0, N.z1 - 0.34, N.x0 + 1.3, N.z1 - 1.3)];
    const eyeM = K.flush();
    const WL = scaryWalls(G, g, H, { msgs: ['GET OUT', 'DO NOT LOOK', 'SHE IS IN THE WALLS', 'HELP ME', 'IT SEES YOU', 'TOO LATE', 'WE ARE STILL HERE', 'LEAVE', 'NOT ALONE', 'RUN', 'THE WALLS ARE AWAKE', 'NO WAY OUT', 'SHE IS HUNGRY', 'TURN AROUND'], living: [['HELLO', 'I SEE YOU', 'BEHIND YOU'], ['COME CLOSER', 'CLOSER', 'TOO CLOSE']], eyes: 54, arms: 24, faces: 10, prints: 60, claws: 40, drips: 60, cracks: 56, molds: 44 });
    // ---------- state ----------
    const st = { matches: false, n: 0, open: false, rockA: 1 }, doorP = { x: 8.0, z: CZ }, LIM = 1.5;
    const nearLight = (x, z, r) => lit.some((c) => Math.hypot(c.x - x, c.z - z) < r), inView = (x, z, cos) => P.sees(x, z, cos, 40) && g.los(P.x, P.z, x, z);
    const mark = () => { if (st.open) return G.mark(stairP); if (!st.matches) return G.mark(st.note ? kt : noteP); let b = null, bd = 1e9; for (const c of cands) if (!c.lit) { const d = Math.hypot(c.ux - P.x, c.uz - P.z); if (d < bd) { bd = d; b = c; } } G.mark(b ? { x: b.ux, z: b.uz } : doorP); };
    // ---------- the pale lady ----------
    const SPOTS = [[10.4, 3.5], [14.6, 2.2], [16.9, 4.7], [21.6, 4.7], [19.25, 5.3], [24.0, 4.6], [28.0, 4.6], [26.0, 1.7], [12.5, 10.3], [14.6, 10.7], [10.5, 12.8], [17.0, 14.6], [21.5, 10.4], [21.5, 14.6], [26.0, 14.4], [23.8, 12.0], [27.8, 12.8], [9.9, 8], [28.6, 8], [15.0, 8], [23.0, 8], [8.1, 8]].map(([x, z]) => ({ x, z }));
    const Ld = { st: 'away', t: 9, gaze: 0, unseen: 0, life: 0, on: false, glimpsed: false, wh: 0, lost: 0 };
    const place = (x, z) => { lady.x = x; lady.z = z; lady.yaw = Math.atan2(P.x - x, P.z - z); lady.path = null; lady.show(true); Ld.st = 'stand'; Ld.gaze = 0; Ld.unseen = 0; Ld.glimpsed = false; Ld.life = 28; lady.rig.s.mode = 'idle'; lady.rig.s.reach = 0; lady.rig.s.jaw = 0; };
    const vanish = (t) => { lady.show(false); Ld.st = 'away'; Ld.gaze = 0; Ld.t = t === undefined ? (st.open ? rand(6, 10) : rand(20, 30) - st.n * 5) : t; };
    const lady = G.spawn('lady', 0, 0, (m, dt) => {
      const s = m.rig.s, d = m.dist(), pos = { x: m.x, z: m.z, ref: 9 };
      if (Ld.st === 'away') { if (!Ld.on) return; Ld.t -= dt; if (Ld.t > 0) return; const c = SPOTS.filter((p) => { const dd = Math.hypot(p.x - P.x, p.z - P.z); return dd > 4.5 && dd < 11 && !nearLight(p.x, p.z, 5.5) && !inView(p.x, p.z, 0.15); }), near = c.filter((p) => g.los(p.x, p.z, P.x, P.z)), pick = near.length && Math.random() < 0.7 ? near : c; if (pick.length) { const p = pick[(Math.random() * pick.length) | 0]; place(p.x, p.z); } else Ld.t = 2; return; }
      if (Ld.st === 'stand') {
        const seen = (P.lit || d < 5) && P.sees(m.x, m.z, 0.8, 18) && g.los(P.x, P.z, m.x, m.z);
        if (seen) { if (!Ld.glimpsed) { Ld.glimpsed = true; A.sting(0.45); if (!st.tip) { st.tip = 1; G.say('Do NOT look at her! Turn away and she will go.', 5); } } Ld.gaze += dt; Ld.unseen = 0; Ld.wh -= dt; if (Ld.wh < 0) { Ld.wh = 0.6; A.whisper(pos); } } else { Ld.gaze = Math.max(0, Ld.gaze - dt * 0.6); Ld.unseen += dt; }
        Ld.life -= dt; s.mode = 'idle'; s.reach = Math.min(1, Ld.gaze / LIM); s.jaw = s.reach * 0.6;
        if (nearLight(m.x, m.z, 4.5)) { A.whisper(pos); return vanish(); }
        if (Ld.gaze > LIM || d < 1.5) { Ld.st = 'rush'; Ld.lost = 0; WL.rage(3); A.scream('lady', pos); G.jolt(0.7); P.flicker(0.6); return; }
        if (!seen && ((Ld.glimpsed && Ld.unseen > 2.5) || Ld.life < 0) && !inView(m.x, m.z, 0.1)) vanish();
      } else if (Ld.st === 'rush') {
        s.mode = 'chase'; s.reach = 1; s.jaw = 1; Ld.lost = g.los(m.x, m.z, P.x, P.z) ? 0 : Ld.lost + dt; if (d < 1.1) return G.catchBy(m);
        if (Ld.lost > 1.3 || nearLight(m.x, m.z, 3.4)) { A.whisper(pos); return vanish(rand(10, 15)); } m.goto(P.x, P.z, 6, dt);
      }
    }, { noLook: true }); lady.ghost = true; lady.show(false); lady.reset = () => vanish(14);
    // ---------- things to use ----------
    G.use({ x: noteP.x + 0.5, z: noteP.z, r: 1.8, label: 'Read the note', fn() { this.on = false; st.note = 1; A.ui(); G.say('"She took the little dog upstairs. Three candles open the door to the stairs. She hates their light."', 8); G.after(8.2, () => G.say('"If you see her, do NOT look at her."', 5)); if (!st.matches) { G.obj('Find matches', 'To light the candles'); mark(); } } });
    G.item({ x: kt.x, y: 0.82, z: kt.z, mesh: new THREE.Mesh(box(0.1, 0.035, 0.06), new THREE.MeshStandardMaterial({ color: 0xa83a22, roughness: 0.7 })), label: 'Take the matches', r: 1.7, fn: () => { st.matches = true; G.obj('Light the candles: 0 of 3', 'Find'); mark(); G.say('A box of matches. Three candles to find.', 4); G.after(2.2, () => { A.slam({ x: Kt.xc, z: Kt.z1, ref: 7 }); G.jolt(0.55); P.flicker(0.5); }); } });
    const dU = G.use({ x: doorP.x + 0.6, z: doorP.z, r: 1.6, label: 'Open the door', fn: () => { A.bang({ x: 7, z: 8 }, 0.35); G.say(`It will not move. Three marks above it. ${st.n} of 3 are glowing.`, 5); } });
    const light = (c) => { c.lit = true; c.L.base = c.power; c.fl.visible = true; lit.push(c); st.n++; A.match(); marks[st.n - 1].color.set(0xffb040); G.cp = { x: P.x, z: P.z, yaw: P.yaw }; G.obj(st.n < 3 ? `Light the candles: ${st.n} of 3` : 'Go upstairs', st.n < 3 ? 'Find' : 'Biscuit is up there');
      if (st.n === 1) { G.say('The dark pulls back. She will not come near a lit candle.', 5); G.after(1.5, () => A.gong(ck)); Ld.on = true; Ld.t = Math.max(Ld.t, 9); }
      else if (st.n === 2) { G.say('Two candles.', 3); G.after(2, () => { eyeM.visible = true; A.whisper(); P.flicker(0.9); G.jolt(0.45); G.say('The pictures… the walls… everything is looking at you.', 5); WL.rage(7); for (const ch of chands) ch.userData.amp = 1; }); }
      else { st.open = true; st.rockA = 0; dU.on = false; g.set(6, 7, 'd'); G.say('All three. A lock clicked. The door to the stairs is open.', 6); A.rumble(2.2, 0.5); P.shake = 0.6; A.creak({ x: 7, z: 8, ref: 14 }, 0.4); G.tween(2.2, (k) => { cdP.rotation.y = -k * k * (3 - 2 * k) * 1.45; }); G.after(2.8, () => { A.scream('lady', { x: 19, z: 3, ref: 26 }); WL.rage(10); }); if (Ld.st === 'away') Ld.t = Math.min(Ld.t, 7); }
      mark(); };
    for (const c of cands) c.u = G.use({ x: c.ux, z: c.uz, r: 1.8, label: 'Light the candle', fn: () => { if (!st.matches) { A.ui(); return G.say('You need something to light it with. Try the kitchen.', 4); } c.u.on = false; light(c); } });
    G.use({ x: F.xc, z: F.z1 - 0.5, r: 1.6, label: 'Open the front door', fn: () => { A.bang({ x: F.xc, z: F.z1 }, 0.35); G.say('It is locked tight.', 3); } });
    G.zone({ x: stairP.x - 0.5, z: stairP.z, r: 1.0, if: () => st.open, fn: () => { lady.busy = true; lady.show(false); A.creak(null, 0.25); G.say('Up the stairs…', 2); G.finish(); } });
    // ---------- scares ----------
    G.zone({ x: F.xc, z: CZ, r: 1.1, fn: () => { place(28.6, CZ); Ld.life = 40; G.say('Something is standing at the end of the hall. Do NOT look at it.', 6); A.whisper({ x: 28.6, z: CZ, ref: 12 }); } });
    G.zone({ x: N.xc, z: N.zc, r: 2.4, fn: () => { A.piano({ x: N.x0 + 1.2, z: N.z1 - 0.4, ref: 7 }, [1318.5, 1174.7, 1046.5, 1174.7, 1318.5, 1318.5, 1318.5, 0, 1174.7, 1174.7, 1174.7, 0, 1318.5, 1568, 1568], 0.42); G.say('A music box… and the chair is rocking.', 4); } });
    G.zone({ x: Lb.xc, z: Lb.zc, r: 2.2, fn: () => { G.after(1.2, () => { G.tween(0.45, (k) => { fbook.position.y = 1.9 - 1.87 * k * k; fbook.position.z = Lb.z1 - 0.5 - k * 0.5; fbook.rotation.x = k * 5; }).then(() => { A.thump({ x: fbook.position.x, z: fbook.position.z, ref: 6 }); G.jolt(0.45); }); }); } });
    G.zone({ x: Pr.xc, z: Pr.zc, r: 2.4, fn: () => { G.after(0.8, () => { A.gong(ck); P.flicker(0.5); }); } });
    let tick = 0, drip = 2, creak = 0, tdT = 6, bark = 4;
    return {
      spawn: { x: F.xc, z: F.z1 - 1.3, yaw: 0 },
      start() { A.slam(); P.shake = 0.6; G.obj('Find Biscuit', 'He is somewhere upstairs'); mark(); G.say('The door slammed shut behind you. Biscuit is barking somewhere upstairs.', 6); G.after(6.5, () => { if (!st.note && !st.matches) G.say('There is a note on the little table.', 4); }); },
      update(dt, t) {
        const k = Ld.st === 'stand' ? Math.min(1, Ld.gaze / LIM) : Ld.st === 'rush' ? 1 : 0; V.u.uAb.value = 0.012 + k * 0.11; if (k > 0.2) P.shake = Math.max(P.shake, k * 0.3);
        for (const c of cands) if (c.lit) c.fl.scale.set(0.2 + Math.sin(t * 17 + c.x) * 0.02, 0.32 + Math.sin(t * 23 + c.z) * 0.04, 1);
        for (const ch of chands) { ch.userData.amp = Math.max(0.12, (ch.userData.amp || 0.12) - dt * 0.05); ch.rotation.z = Math.sin(t * 1.1 + ch.userData.ph) * 0.14 * ch.userData.amp; ch.rotation.x = Math.cos(t * 0.9 + ch.userData.ph) * 0.1 * ch.userData.amp; }
        rkI.rotation.x = Math.sin(t * 2.1) * 0.17 * st.rockA; creak -= dt; if (creak < 0 && st.rockA && Math.hypot(P.x - rk.position.x, P.z - rk.position.z) < 9) { creak = 1.5; A.creak({ x: rk.position.x, z: rk.position.z, ref: 5 }, 0.1); }
        pend.rotation.z = Math.sin(t * 3.14) * 0.22; tick -= dt; if (tick < 0) { tick = 1; if (Math.hypot(P.x - ck.x, P.z - ck.z) < 10) A.tick(ck); }
        drip -= dt; if (drip < 0) { drip = rand(1.6, 3.4); if (Math.hypot(P.x - Kt.xc, P.z - Kt.zc) < 8) A.drip({ x: Kt.x0 + 2.3, z: Kt.z0 + 0.4, ref: 5 }); }
        bark -= dt; if (bark < 0) { bark = rand(7, 12); if (Math.random() < 0.7) A.bark({ x: 2, z: 8, ref: 26 }, 2); else A.whine({ x: 2, z: 8, ref: 26 }); }
        tdT -= dt; if (tdT < 0 && st.n >= 1) { tdT = rand(9, 16); const f = P.fwd(), x = P.x - f.x * 2.6, z = P.z - f.z * 2.6; if (!g.blocked(x, z) && !inView(teddy.position.x, teddy.position.z, 0.2)) { teddy.position.set(x, 0, z); teddy.rotation.y = Math.atan2(P.x - x, P.z - z); } }
      },
      onCaught() { mark(); },
    };
  },
};
