// Floor 3: the attic. Find three crank parts for the old dumbwaiter, call it, and ride it down.
// The dolls only move when you are not looking at them with your light.
import * as THREE from 'three';
import { A } from './audio.js';
import { M } from './tex.js';
import { Grid, wallGeo, planeGeo, mergeT, inst } from './grid.js';
import { rand } from './core.js';
import { kit, nightTex } from './props.js';
import { scaryWalls } from './walls.js';

const MAP = [
  '###############',
  '#S....#...#..G#',
  '#.##..#.#.#.#.#',
  '#..#....#...#.#',
  '#.G#.##.###...#',
  '#.##.#....#.#.#',
  '#....#.##.#.#.#',
  '#.#....#D...#G#',
  '###############',
];
export default {
  title: 'The Attic', amb: 'house', surf: 'wood', power: 44,
  build(G) {
    const sc = G.scene, P = G.P, CS = 2, WH = 1.95, g = new Grid(MAP, CS, CS, '#'); G.grid = g;
    const K = kit(G, g), { mk, box, cyl, sph, wd, dk, cl, wh, wood, dkM, rust, brass, blackM } = K, W = g.W, D = g.D, RH = 4.8, EH = 1.5, roofY = (z) => EH + (RH - EH) * (1 - Math.abs(z - D / 2) / (D / 2));
    sc.background = new THREE.Color(0x020203); sc.fog = new THREE.FogExp2(0x050506, 0.055); sc.add(new THREE.HemisphereLight(0x3a4058, 0x0a0806, 0.36));
    const plank = M('planks', { roughness: 0.9, color: 0x8a7a66 }), roofM = M('planks', { roughness: 1, color: 0x5a4c40, side: THREE.DoubleSide });
    mk(wallGeo(g, WH, { uS: 2, vS: 2 }), plank); mk(planeGeo(0, 0, W, D, 0, 2.2, true), M('floorwood', { roughness: 0.7, color: 0x9a8a78 }), 0, 0, 0, 0, false);
    // sloped roof, gable ends, rafters
    const quad = (pts, uv) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2)); ge.setIndex([0, 1, 2, 0, 2, 3]); ge.computeVertexNormals(); return ge; }, sl = Math.hypot(D / 2, RH - EH);
    mk(quad([[0, EH, 0], [W, EH, 0], [W, RH, D / 2], [0, RH, D / 2]], [[0, 0], [W / 2.5, 0], [W / 2.5, sl / 2.5], [0, sl / 2.5]]), roofM, 0, 0, 0, 0, false); mk(quad([[0, RH, D / 2], [W, RH, D / 2], [W, EH, D], [0, EH, D]], [[0, 0], [W / 2.5, 0], [W / 2.5, sl / 2.5], [0, sl / 2.5]]), roofM, 0, 0, 0, 0, false);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(D, 0); sh.lineTo(D, EH); sh.lineTo(D / 2, RH); sh.lineTo(0, EH); sh.lineTo(0, 0); const gab = new THREE.ShapeGeometry(sh), guv = gab.attributes.uv; for (let i = 0; i < guv.count; i++) guv.setXY(i, guv.getX(i) / 2.5, guv.getY(i) / 2.5);
    const moon = new THREE.MeshBasicMaterial({ map: nightTex(), fog: false }); for (const x of [CS - 0.01, W - CS + 0.01]) { mk(gab, roofM, x, 0, 0, -Math.PI / 2, false); const s = x < W / 2 ? 1 : -1; mk(new THREE.CircleGeometry(0.62, 24), moon, x + s * 0.03, 3.1, D / 2, s * Math.PI / 2, false); mk(mergeT([[new THREE.TorusGeometry(0.64, 0.05, 6, 24)], [box(1.28, 0.05, 0.05)], [box(0.05, 1.28, 0.05)]]), dkM, x + s * 0.05, 3.1, D / 2, s * Math.PI / 2, false); G.lamp({ x: x + s * 1.6, y: 2.8, z: D / 2, color: 0x7f9cff, power: 1.6, dist: 9, flick: 0.05 }); }
    const th = Math.atan2(RH - EH, D / 2), raf = [], tie = []; for (let x = 1; x < W; x += 2) { raf.push([[x, (EH + RH) / 2 - 0.14, D / 4], [-th, 0, 0], [0.13, 0.2, sl]], [[x, (EH + RH) / 2 - 0.14, D * 0.75], [th, 0, 0], [0.13, 0.2, sl]]); if ((x - 1) % 4 === 0) tie.push([[x, 3.55, D / 2], [0, 0, 0], [0.13, 0.18, 6.6]], [[x, 4.15, D / 2], [0, 0, 0], [0.11, 1.1, 0.11]]); } raf.push([[W / 2, RH - 0.16, D / 2], [0, 0, 0], [W, 0.22, 0.16]]); sc.add(inst(K.UB, dkM, raf.concat(tie)));
    // junk: crates on top of the partitions, trunks, sheets over old furniture, cobwebs
    const open = (i, j) => !g.solid(i, j), crates = [], lumps = [];
    for (let j = 1; j < g.h - 1; j++) for (let i = 1; i < g.w - 1; i++) { const x = g.cx(i), z = g.cz(j); if (!open(i, j)) { const n = 1 + ((Math.random() * 3) | 0); for (let k = 0; k < n; k++) { const s = rand(0.35, 0.8), px = x + rand(-0.6, 0.6), pz = z + rand(-0.6, 0.6); if (WH + s < roofY(pz) - 0.15) crates.push([[px, WH + s / 2, pz], [0, rand(3), 0], [s * rand(0.8, 1.4), s, s * rand(0.8, 1.3)]]); } continue; }
      if (Math.random() < 0.3) { const sx = !open(i - 1, j) ? -1 : !open(i + 1, j) ? 1 : 0, sz = !open(i, j - 1) ? -1 : !open(i, j + 1) ? 1 : 0; if (sx || sz) { const px = x + sx * 0.66, pz = z + (sx ? rand(-0.5, 0.5) : sz * 0.66), s = rand(0.4, 0.6); if (Math.random() < 0.5) { crates.push([[px, s / 2, pz], [0, rand(0.4), 0], [s, s, s]]); } else lumps.push([[px, 0.5, pz], [0, rand(3), 0], [rand(0.35, 0.5), rand(0.5, 0.9), rand(0.35, 0.5)]]); g.addCircle(px, pz, 0.34); } } }
    sc.add(inst(K.UB, wood, crates)); sc.add(inst(sph(1, 10, 8), K.whM, lumps));
    const webT = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = 'rgba(220,220,220,.5)'; x.lineWidth = 1; for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 16; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 128, Math.sin(a) * 128); x.stroke(); } for (let r = 20; r < 128; r += 18) { x.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 16, rr = r * (1 - 0.08 * (i % 2)); i ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.stroke(); } return c; })()), webM = new THREE.MeshBasicMaterial({ map: webT, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.55 });
    for (let n = 0; n < 16; n++) { const i = 1 + ((Math.random() * (g.w - 2)) | 0), j = 1 + ((Math.random() * (g.h - 2)) | 0); if (!open(i, j)) continue; const m = mk(new THREE.PlaneGeometry(0.9, 0.9), webM, g.xs[i] + 0.45, WH - 0.45, g.zs[j] + 0.02, 0, false); if (open(i, j - 1)) { m.position.set(g.xs[i] + 0.02, WH - 0.45, g.zs[j] + 0.45); m.rotation.y = Math.PI / 2; } m.rotation.z = Math.PI; }
    // hanging bulbs
    const bulbs = [[5, 3], [9, 5], [11, 1]].map(([i, j], n) => { const b = new THREE.MeshStandardMaterial({ color: 0x2a2210, emissive: 0xffc070, emissiveIntensity: 2 }), x = g.cx(i), z = g.cz(j); mk(sph(0.055, 10, 8), b, x, 2.55, z, 0, false); mk(cyl(0.005, 0.005, 1.6, 4), blackM, x, 3.35, z, 0, false); return G.lamp({ x, y: 2.5, z, color: 0xffb468, power: n === 1 ? 4 : 2.6, dist: 9, flick: n === 1 ? 0.3 : 0.75, bulb: b }); });
    // the way in (shut behind you) and the dumbwaiter
    const sp = { x: g.cx(1), z: g.cz(1) }; dk.push([[CS + 0.04, 1.0, sp.z], [0, 0, 0], [0.08, 2.0, 1.2]]);
    const dwC = g.find('D')[0], dw = { x: dwC.x, z: g.zs[8] - 0.32 }; dk.push([[dw.x, 0.85, dw.z], [0, 0, 0], [1.3, 1.7, 0.62]]); mk(box(1.0, 1.0, 0.04), blackM, dw.x, 0.95, dw.z - 0.33, 0, false); g.addBox(dw.x - 0.7, dw.z - 0.35, dw.x + 0.7, g.zs[8]);
    const car = mk(mergeT([[box(0.96, 0.05, 0.5), [0, -0.46, 0]], [box(0.96, 0.05, 0.5), [0, 0.46, 0]], [box(0.05, 0.96, 0.5), [-0.46, 0, 0]], [box(0.05, 0.96, 0.5), [0.46, 0, 0]]]), wood, dw.x, 0.95 - 1.3, dw.z - 0.1); car.visible = false;
    const cog = () => { const p = [[new THREE.TorusGeometry(0.1, 0.03, 6, 14)]]; for (let i = 0; i < 8; i++) p.push([box(0.05, 0.05, 0.05), [Math.cos(i * 0.785) * 0.14, Math.sin(i * 0.785) * 0.14, 0], [0, 0, i * 0.785]]); return mergeT(p); };
    const crank = mk(mergeT([[new THREE.TorusGeometry(0.2, 0.025, 6, 18)], [box(0.36, 0.03, 0.03)], [box(0.03, 0.36, 0.03)], [cyl(0.02, 0.02, 0.14, 6), [0.2, 0, 0.07], [Math.PI / 2, 0, 0]]]), rust, dw.x + 0.95, 1.2, dw.z - 0.3); crank.visible = false; dk.push([[dw.x + 0.95, 0.6, dw.z - 0.1], [0, 0, 0], [0.3, 1.2, 0.3]]);
    const hole = mk(new THREE.CircleGeometry(0.5, 18), blackM, sp.x + 2.2, 0.012, sp.z + 0.2, 0, false); hole.rotation.x = -Math.PI / 2; for (let i = 0; i < 6; i++) wd.push([[sp.x + 2.2 + Math.cos(i) * 0.62, 0.03, sp.z + 0.2 + Math.sin(i) * 0.62], [0, i, 0.3], [0.5, 0.04, 0.12]]);
    K.flush();
    const WL = scaryWalls(G, g, WH, { msgs: ['DO NOT BLINK', 'THEY MOVE', 'KEEP LOOKING', 'ONE OF US', 'DOLLS NEVER SLEEP', 'BEHIND YOU', 'COUNT US', 'WE ARE AWAKE'], living: [['LOOK AWAY', 'WE MOVED', 'CLOSER NOW']], eyes: 34, arms: 18, faces: 5, prints: 34, claws: 26, drips: 0, cracks: 26, molds: 16, faceColor: 0x8a7a66, armColor: 0xc9c2b0 });
    // ---------- state ----------
    const st = { n: 0, awake: false, put: false, called: false, arrived: false, rush: false }, parts = g.find('G'), dwU = { x: dw.x, z: dw.z - 1.1 };
    const partU = [], mark = () => { if (st.n >= 3) return G.mark(dwU); let b = null, bd = 1e9; for (const u of partU) if (u.on) { const d = Math.hypot(u.x - P.x, u.z - P.z); if (d < bd) { bd = d; b = u; } } G.mark(b || dwU); };
    // ---------- the dolls ----------
    const speed = () => (st.rush ? 2.1 : [0, 1.15, 1.35, 1.5][st.n] || 1.5); let tapT = 0;
    const dBrain = (m, dt) => {
      const d = m.dist(); if (d > 22) { if (m.vis) m.show(false); return; } if (!m.vis) m.show(true);
      const seen = P.lit && P.sees(m.x, m.z, 0.5, 30) && g.los(P.x, P.z, m.x, m.z);
      if (seen) { if (!m.hold && m.moved > 0.4 && d < 3.5 && G.t - (m.jt || -9) > 5) { m.jt = G.t; G.jolt(0.5); } m.hold = true; m.moved = 0; m.stun = st.rush ? 0.5 : 1.1; return; }
      m.hold = false; m.rig.s.mode = 'walk'; if (m.stun > 0) { m.stun -= dt; return; } if (!st.awake || m.idx >= st.n * 2 + (st.rush ? 9 : 0)) return;
      if (d < 0.85) return G.catchBy(m); if (d > (st.rush ? 60 : 15)) return;
      const ox = m.x, oz = m.z; if (d < 2.4 && g.los(m.x, m.z, P.x, P.z)) m.step(P.x, P.z, speed(), dt, false); else m.goto(P.x, P.z, speed(), dt); const mv = Math.hypot(m.x - ox, m.z - oz); m.moved += mv;
      if (mv > 0.001 && tapT <= 0 && d < 12) { tapT = 0.42; A.tick({ x: m.x, z: m.z, ref: 5 }); }
    };
    const dolls = [[5, 3], [8, 5], [9, 1], [1, 6], [11, 6], [5, 7]].map(([i, j], idx) => { const x = g.cx(i) + rand(-0.4, 0.4), z = g.cz(j) + rand(-0.4, 0.4), m = G.spawn('dummy', x, z, dBrain, { calm: idx > 1, noLook: true }); m.idx = idx; m.hx = x; m.hz = z; m.yaw = m.hy = rand(6); m.moved = 0; m.stun = 0; m.ghost = true; m.rig.s.mode = 'frozen'; m.rig.s.pose = rand(-1, 1); m.rig.root.position.set(x, 0, z); m.rig.update(0.5, rand(9)); m.hold = true; m.show(false); m.reset = () => { m.x = m.hx; m.z = m.hz; m.yaw = m.hy; m.path = null; m.stun = 3; m.moved = 0; }; return m; });
    // one falls off a pile in front of you
    const fz0 = g.zs[3] - 0.3, fall = G.spawn('dummy', g.cx(6), fz0, null, { calm: true, noLook: true }); fall.rig.s.mode = 'frozen'; fall.rig.s.pose = -1; fall.rig.update(0.5, 2); fall.hold = true; fall.busy = true; fall.y = WH; fall.yaw = 0; fall.show(false);
    // ---------- crank parts ----------
    for (const q of parts) { const m = new THREE.Mesh(cog(), rust); m.scale.setScalar(1.5); m.rotation.x = -1.2; partU.push(G.item({ x: q.x, y: 0.25, z: q.z, mesh: m, label: 'Take the crank part', fn: () => { st.n++; G.cp = { x: P.x, z: P.z, yaw: P.yaw }; A.gear(); G.obj(st.n < 3 ? `Crank parts: ${st.n} of 3` : 'Fix the dumbwaiter', st.n < 3 ? 'Find' : 'Go back'); mark();
      if (st.n === 1) { st.awake = true; G.say('Something moved behind you. The dolls only move when you are NOT looking. Keep your light on them!', 8); G.after(0.6, () => A.tick({ x: P.x, z: P.z + 3, ref: 6 })); }
      else if (st.n === 2) { G.say('More of them are awake now.', 4); G.lampsOut(9); P.flicker(0.9); }
      else { G.say('The last part. Back to the dumbwaiter!', 4); A.scream('lady', { x: P.x - 6, z: P.z, ref: 12 }); } } })); }
    const dU = G.use({ x: dwU.x, z: dwU.z, r: 1.8, label: 'Fix the crank', fn: () => {
      if (st.n < 3) { A.ui(); return G.say(`An old dumbwaiter, a tiny lift. Its crank is broken. You have ${st.n} of 3 parts.`, 5); }
      if (!st.put) { st.put = true; crank.visible = true; A.gear(); dU.label = 'Turn the crank'; G.obj('Turn the crank', 'Call the dumbwaiter'); return; }
      if (!st.called) { st.called = true; st.rush = true; dU.on = false; car.visible = true; G.cp = { x: dwU.x, z: dwU.z, yaw: Math.PI }; A.lift(14); G.obj('Hold them off!', 'The dumbwaiter is coming'); G.say('It is coming up. They ALL heard it. Keep your light on them!', 6); WL.rage(14); G.after(5, () => P.flicker(0.7)); G.after(10, () => { P.flicker(0.9); G.lampsOut(3); });
        G.tween(14, (k) => { car.position.y = 0.95 - 1.3 * (1 - k); crank.rotation.z = -k * 50; }).then(() => { st.arrived = true; A.bang({ x: dw.x, z: dw.z }, 0.7); A.chime(); G.obj('Climb in', 'Go!'); dU.label = 'Climb into the dumbwaiter'; dU.on = true; }); return; }
      if (st.arrived) { dU.on = false; P.lock = true; for (const m of dolls) m.busy = true; A.creak(null, 0.3); G.say('Down, down, down…', 3); G.finish(); } } });
    // ---------- scares ----------
    G.zone({ x: g.cx(4), z: g.cz(1), r: 1.5, fn: () => { A.slam({ x: sp.x - 1, z: sp.z, ref: 8 }); G.jolt(0.5); G.after(1.2, () => G.say('The attic door banged shut. There is a hole in the floor, and barking far below.', 6)); A.bark({ x: sp.x + 2.2, z: sp.z, ref: 12 }, 2); } });
    G.zone({ x: g.cx(5) - 0.6, z: g.cz(3), r: 1.0, fn: () => { fall.show(true); A.scrape({ x: fall.x, z: fall.z, ref: 6 }, 0.35); G.tween(0.6, (k) => { const e = k * k; fall.y = WH * (1 - e) + 0.12 * e; fall.z = fz0 + e * 1.25; fall.rig.root.rotation.x = e * 1.5; }).then(() => { A.thump({ x: fall.x, z: fall.z, ref: 6 }); G.jolt(0.7); P.flicker(0.5); }); } });
    G.zone({ x: g.cx(9), z: g.cz(5), r: 1.6, fn: () => { bulbs[1].base = 0; bulbs[1].off = 999; A.flick(); A.bang({ x: g.cx(9), z: g.cz(5) }, 0.5); G.jolt(0.5); G.after(0.7, () => A.flap({ x: g.cx(9), z: g.cz(4), ref: 8 })); } });
    let bark = 5;
    return {
      spawn: { x: sp.x + 0.4, z: sp.z, yaw: -Math.PI / 2 },
      start() { G.obj('Crank parts: 0 of 3', 'Find'); mark(); G.say('The attic. Dolls everywhere, under dusty sheets. Biscuit is not here…', 6); },
      update(dt) { tapT -= dt; bark -= dt; if (bark < 0) { bark = rand(8, 13); A.bark({ x: sp.x + 2.2, z: sp.z, ref: 30 }, 1); } },
      onCaught() { mark(); if (st.rush && !st.arrived) G.say('Keep your light on them!', 4); },
    };
  },
};
