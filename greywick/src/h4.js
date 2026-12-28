// Floor 4: the cellar and the old tunnels under the house. Find three keys, open Biscuit's cage, follow him out.
// The crawler is blind and hunts by sound. Sneak or stand still when it is close.
import * as THREE from 'three';
import { A } from './audio.js';
import { M } from './tex.js';
import { Grid, wallGeo, planeGeo, mergeT, inst } from './grid.js';
import { rand } from './core.js';
import { makeDog } from './rig.js';
import { kit, nightTex } from './props.js';
import { scaryWalls } from './walls.js';

const MAP = [
  '#####################',
  '#.....#.........G...#',
  '#.###.#.#########.#.#',
  '#.#G#.#.#.......#.#.#',
  '#.#.#.#.#.#...#.#.#.#',
  '#.#...#...#.L.#...#.#',
  '#.#####.###...###.#.#',
  '#.......#.......#.#.#',
  '#####.###.#####.#.#.#',
  '#.....#...#...#.#...#',
  '#.#####.###.#.#.###.#',
  '#.#.....#...#.#...#.#',
  '#.#.#####.###.###.#.#',
  '#.#.......#..G..#...#',
  '#.#####.#########.###',
  '#S.....T......T.....#',
  '#####################',
];
export default {
  title: 'The Cellar', amb: 'mine', surf: 'rock', power: 44,
  build(G) {
    const sc = G.scene, P = G.P, CS = 3, H = 3.3, g = new Grid(MAP, CS, CS, '#'); G.grid = g;
    const K = kit(G, g), { mk, box, cyl, sph, wd, dk, sn, wood, rust, blackM } = K;
    sc.background = new THREE.Color(0x020202); sc.fog = new THREE.FogExp2(0x020202, 0.06); sc.add(new THREE.HemisphereLight(0x39404a, 0x0a0806, 0.3));
    const rock = M('rock', { roughness: 0.95 });
    mk(wallGeo(g, H, { uS: 3.4, vS: 3.4, jitter: 0.24, seg: 1 }), rock); mk(planeGeo(0, 0, g.W, g.D, 0, 2.6, true, 1.5, 0.1), M('dirt', { roughness: 1 }), 0, -0.04, 0, 0, false); mk(planeGeo(0, 0, g.W, g.D, H, 3.6, false, 1.2, 0.5), rock, 0, 0, 0, 0, false);
    const open = (i, j) => !g.solid(i, j), C = (i, j) => ({ x: g.cx(i), z: g.cz(j) }), rz = g.cz(15);
    // timber frames, rubble, roots
    const posts = [], lint = [], rub = [], stal = []; let k = 0;
    for (let j = 1; j < g.h - 1; j++) for (let i = 1; i < g.w - 1; i++) { if (!open(i, j)) continue; const ns = !open(i - 1, j) && !open(i + 1, j), ew = !open(i, j - 1) && !open(i, j + 1), x = g.cx(i), z = g.cz(j); k++;
      if ((ns || ew) && (i + j) % 2 === 0) { const a = ew ? 0 : Math.PI / 2, dx = ew ? 0 : 1.22, dz = ew ? 1.22 : 0; posts.push([[x + dx, 1.5, z + dz], [0, 0, 0.03], 1], [[x - dx, 1.5, z - dz], [0, 0, -0.03], 1]); lint.push([[x, 3.02, z], [0, a, 0], 1]); }
      if (k % 5 === 0) rub.push([[x + rand(-1, 1), 0.1, z + rand(-1, 1)], [rand(6), rand(6), 0], rand(0.15, 0.4)]); if (k % 4 === 0) stal.push([[x + rand(-1.1, 1.1), H - 0.3, z + rand(-1.1, 1.1)], [Math.PI, 0, 0], [rand(0.3, 0.7), rand(1, 2.4), rand(0.3, 0.7)]]); }
    sc.add(inst(box(0.2, 3.0, 0.2), wood, posts)); sc.add(inst(box(0.24, 0.22, 2.7), wood, lint)); sc.add(inst(new THREE.DodecahedronGeometry(1, 0), rock, rub)); sc.add(inst(new THREE.ConeGeometry(0.1, 0.6, 5), M('bark', { roughness: 1 }), stal, false));
    // wine cellar by the dumbwaiter: barrels and racks
    const brl = []; for (const [i, s] of [[2, 1], [3, -1], [5, 1], [6, 1], [9, -1], [11, 1], [16, -1]]) { const x = g.cx(i) + rand(-0.8, 0.8), z = rz + s * 1.02; brl.push([[x, 0, z], [0, rand(6), 0], 1]); g.addCircle(x, z, 0.42); }
    sc.add(inst(mergeT([[cyl(0.36, 0.33, 1.0, 14), [0, 0.5, 0]], [cyl(0.375, 0.375, 0.05, 14), [0, 0.25, 0]], [cyl(0.375, 0.375, 0.05, 14), [0, 0.78, 0]]]), wood, brl));
    for (const x of [g.cx(4), g.cx(8)]) { dk.push([[x, 1.0, rz - 1.25], [0, 0, 0], [2.2, 2.0, 0.4]]); for (let r = 0; r < 4; r++) for (let b = 0; b < 7; b++) if (Math.random() < 0.7) mk(cyl(0.045, 0.045, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x0c1a10, roughness: 0.25 }), x - 0.9 + b * 0.3, 0.35 + r * 0.45, rz - 1.02, 0, false).rotation.x = Math.PI / 2; g.addBox(x - 1.1, rz - 1.5, x + 1.1, rz - 1.03); }
    const roll = mk(mergeT([[cyl(0.36, 0.36, 1.0, 14), [0, 0, 0], [Math.PI / 2, 0, 0]], [cyl(0.375, 0.375, 0.05, 14), [0, 0, 0.28], [Math.PI / 2, 0, 0]], [cyl(0.375, 0.375, 0.05, 14), [0, 0, -0.28], [Math.PI / 2, 0, 0]]]), wood, g.cx(15), 0.36, rz); let rollC = g.addCircle(roll.position.x, rz, 0.5);
    // lanterns, glowing mushrooms by the keys
    for (const [i, j] of [[7, 15], [14, 15], [12, 5], [9, 9], [17, 11]]) { const { x, z } = C(i, j), b = new THREE.MeshStandardMaterial({ color: 0x332a18, emissive: 0xffa040, emissiveIntensity: 2 }); mk(mergeT([[cyl(0.07, 0.07, 0.18, 8)], [cyl(0.1, 0.1, 0.03, 8), [0, 0.11, 0]], [cyl(0.006, 0.006, 0.5, 4), [0, 0.36, 0]]]), b, x + 0.9, 2.45, z + 0.3, 0, false); G.lamp({ x: x + 0.9, y: 2.35, z: z + 0.3, color: 0xff9838, power: 5, dist: 10, flick: 0.3, bulb: b }); }
    const keysAt = g.find('G'), mush = []; for (const q of keysAt) for (let n = 0; n < 9; n++) mush.push([[q.x + rand(-1.2, 1.2), rand(0.03, 0.12), q.z + rand(-1.2, 1.2)], [0, 0, 0], rand(0.5, 1.3)]);
    sc.add(inst(sph(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: 0x3fffd0 }), mush, false)); for (const q of keysAt) G.lamp({ x: q.x, y: 0.3, z: q.z, color: 0x30ffc8, power: 0.5, dist: 4, flick: 0.1 });
    // the dumbwaiter you came down in
    const s0 = C(1, 15); dk.push([[s0.x - 1.15, 0.85, s0.z], [0, 0, 0], [0.62, 1.7, 1.3]]); mk(box(0.04, 1.0, 1.0), blackM, s0.x - 0.83, 0.95, s0.z, 0, false); mk(cyl(0.012, 0.012, 1.4, 5), M('cloth', { color: 0x8a7a5a }), s0.x - 0.6, 0.02, s0.z + 0.5, 0, false).rotation.z = Math.PI / 2; g.addBox(0, s0.z - 1.5, s0.x - 0.8, s0.z + 1.5);
    // Biscuit's cage
    const L = g.find('L')[0], cg = { x: L.x, z: L.z - 2.6 }, cgb = [[box(1.5, 0.05, 1.3), [0, 0.03, 0]], [box(1.5, 0.04, 0.04), [0, 1.0, -0.63]], [box(1.5, 0.04, 0.04), [0, 1.0, 0.63]], [box(0.04, 0.04, 1.3), [-0.73, 1.0, 0]], [box(0.04, 0.04, 1.3), [0.73, 1.0, 0]], ...[-0.44, -0.15, 0.15, 0.44].map((x) => [box(0.03, 0.03, 1.3), [x, 1.0, 0]])]; for (let i = 0; i < 8; i++) { cgb.push([box(0.03, 1.0, 0.03), [-0.73 + i * 0.208, 0.5, -0.63]]); if (i < 7) cgb.push([box(0.03, 1.0, 0.03), [-0.73, 0.5, -0.63 + i * 0.21]], [box(0.03, 1.0, 0.03), [0.73, 0.5, -0.63 + i * 0.21]]); } mk(mergeT(cgb), rust, cg.x, 0, cg.z);
    const cdoor = new THREE.Group(); cdoor.position.set(cg.x - 0.73, 0, cg.z + 0.63); const cdb = []; for (let i = 0; i < 8; i++) cdb.push([box(0.03, 1.0, 0.03), [i * 0.208, 0.5, 0]]); cdb.push([box(1.46, 0.03, 0.03), [0.73, 0.98, 0]], [box(1.46, 0.03, 0.03), [0.73, 0.06, 0]]); cdoor.add(new THREE.Mesh(mergeT(cdb), rust)); sc.add(cdoor); g.addBox(cg.x - 0.8, cg.z - 0.7, cg.x + 0.8, cg.z + 0.7);
    const brassM = new THREE.MeshStandardMaterial({ color: 0xd8b040, roughness: 0.35, metalness: 0.3, emissive: 0x3a2a08 }), locks = [0, 1, 2].map((i) => mk(mergeT([[box(0.09, 0.08, 0.04)], [new THREE.TorusGeometry(0.03, 0.008, 5, 10, Math.PI), [0, 0.04, 0]]]), brassM, cg.x - 0.3 + i * 0.3, 0.55, cg.z + 0.67, 0, false));
    // the gate and the steps up to the garden
    const gx = g.xs[19], gate = new THREE.Group(); gate.position.set(gx, 0, rz - 1.45); const gb = []; for (let i = 0; i < 12; i++) gb.push([box(0.04, 2.5, 0.04), [0, 1.25, i * 0.26]]); gb.push([box(0.05, 0.05, 2.9), [0, 2.45, 1.43]], [box(0.05, 0.05, 2.9), [0, 0.15, 1.43]], [box(0.05, 0.05, 2.9), [0, 1.3, 1.43]]); const gm = new THREE.Mesh(mergeT(gb), rust); gm.castShadow = true; gate.add(gm); sc.add(gate); const gateBox = g.addBox(gx - 0.15, rz - 1.5, gx + 0.15, rz + 1.5), gateP = { x: gx - 1.1, z: rz };
    K.stairs(gx + 0.5, rz, 1, 7, 2.6, 0.24, 0.36); const hatch = mk(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: nightTex(), fog: false, side: THREE.DoubleSide }), gx + 2.75, 2.75, rz, -Math.PI / 2, false); hatch.rotation.z = 0.5; G.lamp({ x: gx + 1.6, y: 2.5, z: rz, color: 0x8fa8ff, power: 2.6, dist: 9, flick: 0.05 });
    K.flush();
    const WL = scaryWalls(G, g, H, { eyes: 44, arms: 18, faces: 0, prints: 0, claws: 0, drips: 0, cracks: 40, jitter: 0.24, shy: true, armColor: 0x9a968a });
    // ---------- state ----------
    const st = { n: 0, free: false }, c = { st: 'wait', tx: 0, tz: 0, sniff: 0, click: 2, heard: 0, taught: false, breath: 0 }, cageU = { x: cg.x, z: cg.z + 1.5 };
    const keyU = [], mark = () => { if (st.free) return G.mark(gateP); if (st.n >= 3) return G.mark(cageU); let b = null, bd = 1e9; for (const u of keyU) if (u.on) { const d = Math.hypot(u.x - P.x, u.z - P.z); if (d < bd) { bd = d; b = u; } } G.mark(b || cageU); };
    const keyGeo = mergeT([[new THREE.TorusGeometry(0.05, 0.013, 6, 14), [0, 0, 0], [Math.PI / 2, 0, 0]], [box(0.16, 0.016, 0.02), [0.13, 0, 0]], [box(0.02, 0.016, 0.05), [0.19, 0, 0.03]], [box(0.02, 0.016, 0.04), [0.15, 0, 0.025]]]);
    // ---------- the crawler: blind, hunts by sound ----------
    const cells = g.openCells(), far = () => { for (let i = 0; i < 30; i++) { const q = cells[(Math.random() * cells.length) | 0]; if (Math.hypot(q.x - P.x, q.z - P.z) > 14) return q; } return cells[0]; };
    const craw = G.spawn('crawler', g.cx(13), g.cz(9), (m, dt) => {
      const s = m.rig.s, d = m.dist(), R = P.noise * 15, hears = d < R; s.crawl = 1;
      if (c.st === 'wait') { m.show(false); return; }
      c.click -= dt; if (c.click < 0) { c.click = c.st === 'hunt' || c.st === 'final' ? rand(0.7, 1.2) : rand(2.5, 5); A.click3({ x: m.x, z: m.z, ref: 8 }); }
      if (c.st === 'final') { s.mode = 'chase'; s.jaw = 0.6; if (d < 1.15) return G.catchBy(m); m.goto(P.x, P.z, 3.8, dt); return; }
      if (hears && c.st !== 'hunt') { c.st = 'hunt'; A.growl({ x: m.x, z: m.z, ref: 9 }, 0.35); if (!c.taught) { c.taught = true; G.say('It cannot see. It hears you. Stand still, or hold C to sneak.', 7); } }
      if (hears) { c.tx = P.x; c.tz = P.z; c.heard = 3.5; }
      if (c.st === 'hunt') { c.heard -= dt; s.mode = 'chase'; s.jaw = 0.5; m.goto(c.tx, c.tz, 3.8, dt); if (d < 1.2 && P.noise > 0.14) return G.catchBy(m); if (d < 1.7 && P.noise <= 0.14) { c.st = 'sniff'; c.sniff = rand(2.5, 4); } else if (c.heard <= 0 || Math.hypot(c.tx - m.x, c.tz - m.z) < 0.9) { c.st = 'sniff'; c.sniff = 2.5; } }
      else if (c.st === 'sniff') { c.sniff -= dt; s.mode = 'idle'; s.jaw = 0.25; m.vel = 0; m.face(P.x, P.z, dt, 1.2); c.breath -= dt; if (c.breath < 0) { c.breath = 1.6; A.breath({ x: m.x, z: m.z, ref: 5 }, 0.3); } if (d < 3 && P.noise > 0.14) return G.catchBy(m); if (d < 0.6) return G.catchBy(m); if (c.sniff <= 0) { const q = far(); c.st = 'patrol'; c.tx = q.x; c.tz = q.z; } }
      else { s.mode = 'walk'; s.jaw = 0; if (m.goto(c.tx, c.tz, 1.7, dt)) { const q = cells[(Math.random() * cells.length) | 0]; c.tx = q.x; c.tz = q.z; } if (d < 0.7) return G.catchBy(m); }
    }, {});
    const chase = () => { craw.x = g.cx(9); craw.z = g.cz(9); craw.path = null; craw.show(true); c.st = 'final'; };
    craw.show(false); craw.reset = () => { if (st.free) return chase(); const q = far(); craw.x = q.x; craw.z = q.z; c.st = c.st === 'wait' ? 'wait' : 'patrol'; c.tx = q.x; c.tz = q.z; craw.path = null; };
    // ---------- keys, cage, gate ----------
    for (const q of keysAt) { const m = new THREE.Mesh(keyGeo, brassM); m.scale.setScalar(1.3); keyU.push(G.item({ x: q.x, y: 0.3, z: q.z, mesh: m, label: 'Take the key', fn: () => { st.n++; G.cp = { x: P.x, z: P.z, yaw: P.yaw }; A.keys(); G.obj(st.n < 3 ? `Cage keys: ${st.n} of 3` : 'Open the cage', st.n < 3 ? 'Find' : 'Biscuit is waiting'); mark();
      if (st.n === 1) { G.say('A key. Two more padlocks.', 4); if (rollC) { g.removeCircle(rollC); rollC = null; A.scrape({ x: roll.position.x, z: rz, ref: 14 }, 2.4); const x0 = roll.position.x; G.tween(2.4, (t) => { roll.position.x = x0 + t * t * 5.2; roll.rotation.z = -t * t * 14; }).then(() => { A.bang({ x: roll.position.x, z: rz, ref: 14 }, 0.9); rollC = g.addCircle(roll.position.x, rz, 0.5); }); } }
      else if (st.n === 2) { G.say('The lights…', 3); G.lampsOut(11); P.flicker(1); G.after(1.5, () => A.click3({ x: P.x + 3, z: P.z })); }
      else { G.say('The last key. That was loud. It heard that.', 4); A.scream('crawler', { x: craw.x, z: craw.z, ref: 14 }); if (c.st !== 'wait') { c.st = 'hunt'; c.tx = P.x; c.tz = P.z; c.heard = 6; } } } })); }
    G.use({ x: cageU.x, z: cageU.z, r: 2.0, label: 'Open the cage', fn() { if (st.n < 3) { A.ui(); A.whine({ x: cg.x, z: cg.z }); return G.say(`Biscuit! Three padlocks on his cage. You have ${st.n} of 3 keys.`, 5); } this.on = false; st.free = true; for (const l of locks) l.visible = false; G.cp = { x: cageU.x, z: cageU.z + 0.4, yaw: 0 }; A.gear(); A.bark({ x: cg.x, z: cg.z }, 3); G.tween(0.6, (t) => { cdoor.rotation.y = -t * 1.9; }); G.obj('Follow Biscuit out!', 'RUN'); mark(); G.say('Biscuit! The gate key is on his collar. Follow him to the garden steps!', 6); G.after(1.6, () => { chase(); A.scream('crawler', { x: craw.x, z: craw.z, ref: 14 }); G.jolt(0.8); G.lampsOut(3); WL.rage(40); }); } });
    G.use({ x: gateP.x, z: gateP.z, r: 1.8, label: 'Open the gate', fn: () => { if (st.free) return; A.bang({ x: gx, z: rz }, 0.4); G.say('Locked. Behind it, steps go up to the garden. You can smell the night air.', 5); } });
    G.zone({ x: gateP.x + 0.2, z: rz, r: 1.3, if: () => st.free, fn: () => { P.lock = true; craw.busy = true; A.keys(); A.creak(null, 0.35); A.bark(null, 3); const i = g.boxes.indexOf(gateBox); if (i >= 0) g.boxes.splice(i, 1); G.flash(0.8); G.tween(0.7, (t) => { gate.rotation.y = -t * 1.4; }).then(() => { A.chime(); G.finish(); }); } });
    // ---------- Biscuit ----------
    const dog = makeDog(), dg = { x: cg.x, z: cg.z, yaw: 0, path: null, rp: 0, pi: 0, bark: 3 }; sc.add(dog.root);
    G.ticks.push((dt, t) => {
      let sp = 0; const dp = Math.hypot(P.x - dg.x, P.z - dg.z);
      if (st.free) { const tg = dp < 7 ? { x: gateP.x - 0.6, z: rz + 0.5 } : P; if (Math.hypot(tg.x - dg.x, tg.z - dg.z) > 1.2) { dg.rp -= dt; if (dg.rp <= 0 || !dg.path) { dg.path = g.path(dg.x, dg.z, tg.x, tg.z); dg.rp = 0.4; dg.pi = 0; } if (dg.path) { let wp = dg.path[dg.pi]; while (wp && dg.pi < dg.path.length - 1 && Math.hypot(wp.x - dg.x, wp.z - dg.z) < 0.5) wp = dg.path[++dg.pi]; const dx = wp.x - dg.x, dz = wp.z - dg.z, d = Math.hypot(dx, dz); if (d > 0.05) { sp = 5.8; dg.yaw = Math.atan2(dx, dz); dg.x += (dx / d) * Math.min(d, sp * dt); dg.z += (dz / d) * Math.min(d, sp * dt); } } } else dg.yaw = Math.atan2(P.x - dg.x, P.z - dg.z); } else dg.yaw = Math.atan2(P.x - dg.x, P.z - dg.z);
      dog.root.position.set(dg.x, st.free ? 0 : 0.05, dg.z); dog.root.rotation.y = dg.yaw; dog.update(dt, t, sp, st.free || dp < 6 ? 1 : 0.25);
      dg.bark -= dt; if (dg.bark < 0) { dg.bark = st.free ? rand(1.2, 2.4) : rand(7, 12); if (st.free) A.bark({ x: dg.x, z: dg.z, ref: 9 }, 2); else A.whine({ x: dg.x, z: dg.z, ref: 28 }); }
    });
    // first sight: it scuttles across the tunnel ahead
    G.zone({ x: g.cx(4), z: rz, r: 2.2, fn: () => { craw.x = g.cx(7); craw.z = g.cz(13); craw.show(true); c.st = 'script'; craw.busy = true; A.click3({ x: craw.x, z: craw.z }); P.flicker(0.4); const p0 = { x: g.cx(7), z: g.cz(13) + 1.5 }, p1 = { x: g.cx(7), z: rz }, p2 = { x: g.cx(12) + 1.5, z: rz }; craw.rig.s.mode = 'chase'; G.tween(0.9, (t) => { craw.x = p0.x + (p1.x - p0.x) * t; craw.z = p0.z + (p1.z - p0.z) * t; craw.yaw = 0; craw.vel = 4; }).then(() => G.tween(2.2, (t) => { craw.x = p1.x + (p2.x - p1.x) * t; craw.z = p1.z; craw.yaw = Math.PI / 2; craw.vel = 4.5; })).then(() => { craw.busy = false; if (c.st === 'script') { const q = far(); c.st = 'patrol'; c.tx = q.x; c.tz = q.z; } }); G.after(0.5, () => G.jolt(0.6)); G.after(3.2, () => { if (!c.taught) { c.taught = true; G.say('It cannot see. It hears you. Stand still, or hold C to sneak.', 7); } }); } });
    return {
      spawn: { x: s0.x + 0.3, z: s0.z, yaw: -Math.PI / 2 },
      start() { A.bang(null, 0.8); A.rumble(1.6, 0.5); P.shake = 0.9; G.obj('Cage keys: 0 of 3', 'Find'); mark(); G.say('The rope snapped. No way back up. This is the cellar… and old tunnels.', 6); G.after(6.5, () => G.say('Biscuit is whining in the dark. He is locked in a cage. Find the 3 keys.', 6)); },
      update() { },
      onCaught() { mark(); if (st.free) G.say('Follow Biscuit! RUN!', 4); },
    };
  },
};
