// Chapter 2: Greywick Mine. Find three gears for the lift while a blind thing listens for you.
import * as THREE from 'three';
import { A } from './audio.js';
import { M, T } from './tex.js';
import { Grid, wallGeo, planeGeo, mergeT, inst } from './grid.js';
import { rand } from './core.js';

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
  title: 'The Old Mine', amb: 'mine', surf: 'rock', power: 44,
  build(G) {
    const sc = G.scene, P = G.P, CS = 3, H = 3.3, g = new Grid(MAP, CS, CS, '#'); G.grid = g;
    const mk = (geo, mat, x = 0, y = 0, z = 0, ry = 0, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = sh; m.receiveShadow = true; sc.add(m); return m; };
    sc.background = new THREE.Color(0x020202); sc.fog = new THREE.FogExp2(0x020202, 0.06); sc.add(new THREE.HemisphereLight(0x39404a, 0x0a0806, 0.3));
    const rock = M('rock', { roughness: 0.95 }), wood = M('planks', { roughness: 0.95 }), rust = M('rust', { roughness: 0.7, metalness: 0.4 });
    mk(wallGeo(g, H, { uS: 3.4, vS: 3.4, jitter: 0.3, seg: 1 }), rock); mk(planeGeo(0, 0, g.W, g.D, 0, 2.6, true, 1.5, 0.1), M('dirt', { roughness: 1 }), 0, -0.04, 0, 0, false); mk(planeGeo(0, 0, g.W, g.D, H, 3.6, false, 1.2, 0.55), rock, 0, 0, 0, 0, false);
    const open = (i, j) => !g.solid(i, j), C = (i, j) => ({ x: g.cx(i), z: g.cz(j) });
    // timber frames in the tunnels, rubble, stalactites
    const posts = [], lint = [], rub = [], stal = []; let k = 0;
    for (let j = 1; j < g.h - 1; j++) for (let i = 1; i < g.w - 1; i++) { if (!open(i, j)) continue; const ns = !open(i - 1, j) && !open(i + 1, j), ew = !open(i, j - 1) && !open(i, j + 1), x = g.cx(i), z = g.cz(j); k++;
      if ((ns || ew) && (i + j) % 2 === 0) { const a = ew ? 0 : Math.PI / 2, dx = ew ? 0 : 1.22, dz = ew ? 1.22 : 0; posts.push([[x + dx, 1.5, z + dz], [0, 0, 0.03], 1], [[x - dx, 1.5, z - dz], [0, 0, -0.03], 1]); lint.push([[x, 3.02, z], [0, a, 0], 1]); }
      if (k % 5 === 0) rub.push([[x + rand(-1, 1), 0.1, z + rand(-1, 1)], [rand(6), rand(6), 0], rand(0.15, 0.4)]); if (k % 3 === 0) stal.push([[x + rand(-1.1, 1.1), H - 0.25, z + rand(-1.1, 1.1)], [Math.PI, 0, 0], [rand(0.5, 1.2), rand(0.6, 1.8), rand(0.5, 1.2)]]); }
    sc.add(inst(new THREE.BoxGeometry(0.2, 3.0, 0.2), wood, posts)); sc.add(inst(new THREE.BoxGeometry(0.24, 0.22, 2.7), wood, lint)); sc.add(inst(new THREE.DodecahedronGeometry(1, 0), rock, rub)); sc.add(inst(new THREE.ConeGeometry(0.16, 0.6, 6), rock, stal, false));
    // rails along the entry tunnel and a cart
    const rz = g.cz(15), rails = [], sl = []; for (let x = 4; x < g.W - 4; x += 0.75) sl.push([[x, 0.03, rz], [0, 0, 0], 1]); rails.push([[g.W / 2, 0.1, rz - 0.45], [0, 0, 0], 1], [[g.W / 2, 0.1, rz + 0.45], [0, 0, 0], 1]);
    sc.add(inst(new THREE.BoxGeometry(0.16, 0.06, 1.3), wood, sl)); sc.add(inst(new THREE.BoxGeometry(g.W - 8, 0.08, 0.07), rust, rails));
    const cart = new THREE.Group(); cart.add(new THREE.Mesh(mergeT([[new THREE.BoxGeometry(1.5, 0.75, 1.0), [0, 0.75, 0]], [new THREE.BoxGeometry(1.6, 0.08, 1.1), [0, 1.14, 0]], ...[[0.5, 0.45], [0.5, -0.45], [-0.5, 0.45], [-0.5, -0.45]].map(([x, z]) => [new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), [x, 0.26, z], [Math.PI / 2, 0, 0]])]), rust)); cart.children[0].castShadow = cart.children[0].receiveShadow = true; cart.position.set(g.cx(15), 0, rz); sc.add(cart); let cartC = g.addCircle(cart.position.x, rz, 0.8);
    // lanterns
    const lamps = [[7, 15], [14, 15], [5, 9], [12, 5], [17, 5], [9, 9], [3, 5]].map(([i, j]) => { const { x, z } = C(i, j), b = new THREE.MeshStandardMaterial({ color: 0x332a18, emissive: 0xffa040, emissiveIntensity: 2 }); mk(mergeT([[new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8)], [new THREE.CylinderGeometry(0.1, 0.1, 0.03, 8), [0, 0.11, 0]], [new THREE.CylinderGeometry(0.006, 0.006, 0.5, 4), [0, 0.36, 0]]]), b, x + 0.9, 2.45, z + 0.3, 0, false); return G.lamp({ x: x + 0.9, y: 2.35, z: z + 0.3, color: 0xff9838, power: 5, dist: 10, flick: 0.3, bulb: b }); });
    // glowing mushrooms near the gears (a small hint)
    const gears = g.find('G'), mush = []; for (const q of gears) for (let n = 0; n < 9; n++) mush.push([[q.x + rand(-1.2, 1.2), rand(0.03, 0.12), q.z + rand(-1.2, 1.2)], [0, 0, 0], rand(0.5, 1.3)]);
    sc.add(inst(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: 0x3fffd0 }), mush, false)); for (const q of gears) G.lamp({ x: q.x, y: 0.3, z: q.z, color: 0x30ffc8, power: 0.5, dist: 4, flick: 0.1 });
    // the caved-in entrance behind you
    const s0 = C(1, 15); sc.add(inst(new THREE.DodecahedronGeometry(1, 1), rock, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [[s0.x - 1.1 + (i % 3) * 0.25, 0.4 + Math.floor(i / 3) * 0.95, s0.z - 1 + (i % 3) * 1.0], [i, i * 2, i * 3], rand(0.7, 1.1)]))); g.addBox(0, s0.z - 1.5, s0.x - 0.7, s0.z + 1.5);
    // the lift
    const L = g.find('L')[0], cage = new THREE.Group(), bars = [[new THREE.BoxGeometry(2.2, 0.08, 2.2), [0, 0.04, 0]], [new THREE.BoxGeometry(2.2, 0.08, 2.2), [0, 2.5, 0]]]; for (const [x, z] of [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05], [-0.35, -1.05], [0.35, -1.05], [-1.05, -0.35], [-1.05, 0.35], [1.05, -0.35], [1.05, 0.35]]) bars.push([new THREE.BoxGeometry(0.06, 2.5, 0.06), [x, 1.27, z]]);
    const cm = new THREE.Mesh(mergeT(bars), rust); cm.castShadow = cm.receiveShadow = true; cage.add(cm); cage.position.set(L.x, H + 0.2, L.z - 2.2); sc.add(cage); mk(new THREE.BoxGeometry(2.6, 0.1, 2.6), new THREE.MeshBasicMaterial({ color: 0x000000 }), L.x, H - 0.02, L.z - 2.2, 0, false);
    const mach = { x: L.x + 2.2, z: L.z - 2.6 }; mk(mergeT([[new THREE.BoxGeometry(0.9, 1.3, 0.6), [0, 0.65, 0]], [new THREE.BoxGeometry(0.06, 0.5, 0.06), [0.3, 1.5, 0], [0, 0, -0.5]]]), rust, mach.x, 0, mach.z); g.addBox(mach.x - 0.5, mach.z - 0.35, mach.x + 0.5, mach.z + 0.35);
    const slots = [0, 1, 2].map((i) => { const m = mk(cog(), rust, mach.x - 0.26 + i * 0.26, 0.85, mach.z + 0.32, 0, false); m.visible = false; return m; });
    function cog() { const p = [[new THREE.TorusGeometry(0.1, 0.03, 6, 14)]]; for (let i = 0; i < 8; i++) p.push([new THREE.BoxGeometry(0.05, 0.05, 0.05), [Math.cos(i * 0.785) * 0.14, Math.sin(i * 0.785) * 0.14, 0], [0, 0, i * 0.785]]); return mergeT(p); }
    // ----- state -----
    const st = { n: 0, put: false, called: false, arrived: false }, c = { st: 'wait', tx: 0, tz: 0, sniff: 0, click: 2, heard: 0, taught: false, breath: 0 };
    const mark = () => { let b = null, bd = 1e9; for (const u of gearU) if (u.on) { const d = Math.hypot(u.x - P.x, u.z - P.z); if (d < bd) { bd = d; b = u; } } G.mark(b || mach); };
    const gearU = gears.map((q, i) => { const m = new THREE.Mesh(cog(), rust); m.scale.setScalar(1.6); m.rotation.x = -1.2; return G.item({ x: q.x, y: 0.25, z: q.z, mesh: m, label: 'Take the gear', fn: () => { st.n++; G.cp = { x: P.x, z: P.z, yaw: P.yaw }; G.obj(st.n < 3 ? `Lift gears: ${st.n} of 3` : 'Put the gears in the lift machine', st.n < 3 ? 'Find' : 'Go back'); mark(); A.gear(); if (st.n === 1) { G.say('A gear for the lift. Two more.', 4); if (cartC) { g.removeCircle(cartC); cartC = null; A.scrape({ x: cart.position.x, z: rz, ref: 14 }, 2.6); G.tween(2.6, (t) => { cart.position.x = g.cx(15) + t * t * 9.5; }).then(() => { A.bang({ x: cart.position.x, z: rz, ref: 14 }, 0.9); cartC = g.addCircle(cart.position.x, rz, 0.8); }); } } else if (st.n === 2) { G.say('The lights…', 3); G.lampsOut(11); P.flicker(1); G.after(1.5, () => A.click3({ x: P.x + 3, z: P.z })); } else { G.say('That was loud. It heard that.', 4); A.scream('crawler', { x: craw.x, z: craw.z, ref: 14 }); c.st = 'hunt'; c.tx = P.x; c.tz = P.z; c.heard = 6; } void i; } }); });
    const mU = G.use({ x: mach.x, z: mach.z + 0.6, r: 2.2, label: 'Put in the gears', on: false, fn: () => { if (!st.put) { st.put = true; slots.forEach((s) => { s.visible = true; }); A.gear(); mU.label = 'Pull the lever'; G.obj('Pull the lever', 'Call the lift'); } else if (!st.called) { st.called = true; mU.on = false; A.lift(16); G.obj('Wait for the lift. Stay quiet!', 'It is coming'); G.say('The lift is coming down. It is so loud…', 5); c.st = 'hunt'; c.tx = L.x; c.tz = L.z + 2; c.heard = 16; G.tween(16, (t) => { cage.position.y = H + 0.2 - t * (H + 0.2); slots.forEach((s, i) => { s.rotation.z = t * 40 * (i % 2 ? -1 : 1); }); }).then(() => { st.arrived = true; A.bang({ x: L.x, z: L.z - 2.2 }, 0.8); A.chime(); G.obj('Get in the lift', 'Go!'); G.mark({ x: L.x, z: L.z - 2.2 }); }); } } });
    G.ticks.push(() => { mU.on = st.n >= 3 && !st.called; });
    G.zone({ x: L.x, z: L.z - 2.2, r: 1.0, if: () => st.arrived, fn: () => G.finish() });
    // ----- the crawler: blind, hunts by sound -----
    const cells = g.openCells(), far = () => { for (let i = 0; i < 30; i++) { const q = cells[(Math.random() * cells.length) | 0]; if (Math.hypot(q.x - P.x, q.z - P.z) > 14) return q; } return cells[0]; };
    const craw = G.spawn('crawler', g.cx(13), g.cz(9), (m, dt) => {
      const s = m.rig.s, d = m.dist(), R = P.noise * 15, hears = d < R; s.crawl = 1;
      if (c.st === 'wait') { m.show(false); return; }
      c.click -= dt; if (c.click < 0) { c.click = c.st === 'hunt' ? rand(0.8, 1.4) : rand(2.5, 5); A.click3({ x: m.x, z: m.z, ref: 8 }); }
      if (hears && c.st !== 'hunt') { c.st = 'hunt'; A.growl({ x: m.x, z: m.z, ref: 9 }, 0.35); if (!c.taught) { c.taught = true; G.say('It cannot see. It hears you. Stand still, or hold C to sneak.', 7); } }
      if (hears) { c.tx = P.x; c.tz = P.z; c.heard = 3.5; }
      if (c.st === 'hunt') { c.heard -= dt; s.mode = 'chase'; s.jaw = 0.5; m.goto(c.tx, c.tz, 3.8, dt); if (d < 1.2 && P.noise > 0.14) return G.catchBy(m); if (d < 1.7 && P.noise <= 0.14) { c.st = 'sniff'; c.sniff = rand(2.5, 4); } else if (c.heard <= 0 || Math.hypot(c.tx - m.x, c.tz - m.z) < 0.9) { c.st = 'sniff'; c.sniff = 2.5; } }
      else if (c.st === 'sniff') { c.sniff -= dt; s.mode = 'idle'; s.jaw = 0.25; m.vel = 0; m.face(P.x, P.z, dt, 1.2); c.breath -= dt; if (c.breath < 0) { c.breath = 1.6; A.breath({ x: m.x, z: m.z, ref: 5 }, 0.3); } if (d < 3 && P.noise > 0.14) return G.catchBy(m); if (d < 0.6) return G.catchBy(m); if (c.sniff <= 0) { const q = far(); c.st = 'patrol'; c.tx = q.x; c.tz = q.z; } }
      else { s.mode = 'walk'; s.jaw = 0; if (m.goto(c.tx, c.tz, 1.7, dt)) { const q = cells[(Math.random() * cells.length) | 0]; c.tx = q.x; c.tz = q.z; } if (d < 0.7) return G.catchBy(m); }
    }, {});
    craw.show(false); craw.reset = () => { const q = far(); craw.x = q.x; craw.z = q.z; c.st = c.st === 'wait' ? 'wait' : 'patrol'; c.tx = q.x; c.tz = q.z; craw.path = null; };
    // first sight: it scuttles across the tunnel ahead
    G.zone({ x: g.cx(4), z: rz, r: 2.2, fn: () => { craw.x = g.cx(7); craw.z = g.cz(13); craw.show(true); c.st = 'script'; craw.busy = true; A.click3({ x: craw.x, z: craw.z }); P.flicker(0.4); const p0 = { x: g.cx(7), z: g.cz(13) + 1.5 }, p1 = { x: g.cx(7), z: rz }, p2 = { x: g.cx(12) + 1.5, z: rz }; craw.rig.s.mode = 'chase'; G.tween(0.9, (t) => { craw.x = p0.x + (p1.x - p0.x) * t; craw.z = p0.z + (p1.z - p0.z) * t; craw.yaw = 0; craw.vel = 4; }).then(() => G.tween(2.2, (t) => { craw.x = p1.x + (p2.x - p1.x) * t; craw.z = p1.z; craw.yaw = Math.PI / 2; craw.vel = 4.5; })).then(() => { craw.busy = false; const q = far(); c.st = 'patrol'; c.tx = q.x; c.tz = q.z; }); G.after(0.5, () => G.jolt(0.6)); G.after(3.2, () => { if (!c.taught) { c.taught = true; G.say('It cannot see. It hears you. Stand still, or hold C to sneak.', 7); } }); } });
    return {
      spawn: { x: s0.x + 1.2, z: s0.z, yaw: -Math.PI / 2 },
      start() { A.rumble(3, 0.8); P.shake = 1; G.obj('Lift gears: 0 of 3', 'Find'); mark(); G.say('The way in caved in behind you. The only way out is the old lift.', 6); G.after(4, () => A.bark({ x: L.x, z: L.z - 30, ref: 30 }, 2)); },
      update() { cart.rotation.z = Math.sin(G.t * 30) * (cartC ? 0 : 0.01); },
      onCaught() { if (st.called && !st.arrived) { c.st = 'patrol'; } },
    };
  },
};
void T;
