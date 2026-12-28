import { THREE, $, el, stage, loop, damp, clamp, lerp, rand, rng, store, boot, toast, modal, I, beep, noise, sfx, soundBtn, G, bake, vmat, mesh, gradTex, lights, Burst, CONFETTI } from './kit.js';
import { LEVELS, CARGO, STEP, build, step, stars } from './world.js';

const save = store('pedro-wobble-truck', { stars: {}, max: 1, tip: 0 });
const S = stage({ fov: 45, far: 420 }), { scene, camera } = S;
scene.background = gradTex([[0, '#3d9cf0'], [0.5, '#8fd0ff'], [0.8, '#d5efff'], [1, '#fff3d0']]); scene.fog = new THREE.Fog(0xcfeaff, 70, 260);
const LT = lights(scene, { sun: [9, 18, 12], sky: 0xffffff, ground: 0x9ad06a, hemi: 1.0, power: 2.5, size: 17, map: 2048 });
const world = new THREE.Group(); scene.add(world);
const fx = new Burst(scene, 300, G.ico(0.5, 1));
const matV = vmat({ roughness: 0.75 }), matShiny = vmat({ roughness: 0.35 });
const wood = new THREE.MeshStandardMaterial({ color: 0xb9814a, roughness: 0.8 }), logMat = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.9 }), rockMat = new THREE.MeshStandardMaterial({ color: 0x9aa0ad, roughness: 1, flatShading: true });
const sunDisc = mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: 0xfff6c9, fog: false, toneMapped: false }), [0, 0, 0], scene); sunDisc.castShadow = false;
const clouds = []; for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(bake([[G.sph(1, 12, 8), 0xffffff, [0, 0, 0], [0, 0, 0], [3.2, 1.3, 1.6]], [G.sph(1, 12, 8), 0xffffff, [2.6, -0.2, 0.3], [0, 0, 0], [2.2, 1.0, 1.3]], [G.sph(1, 12, 8), 0xffffff, [-2.5, -0.3, -0.2], [0, 0, 0], [2.0, 0.9, 1.2]]]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); c.userData = { x: rand(-60, 60), y: rand(9, 26), z: rand(-70, -40), v: rand(0.3, 0.9) }; c.scale.setScalar(rand(0.8, 1.6)); scene.add(c); clouds.push(c); }

// ---------- level visuals ----------
function terrainGeo(p, zF, zB, depth) {
  const pos = [], col = [], idx = [], c = new THREE.Color(); let n = 0;
  const v = (x, y, z, hex) => { pos.push(x, y, z); c.set(hex); col.push(c.r, c.g, c.b); return n++; }, quad = (a, b, d, e) => idx.push(a, d, b, b, d, e);
  const strip = (f) => { let pa = null; for (let i = 0; i < p.length; i++) { const q = f(p[i][0], p[i][1], i); if (pa) quad(pa[0], pa[1], q[0], q[1]); pa = q; } };
  strip((x, y) => [v(x, y, zF, 0x86d455), v(x, y, zB, 0x6fc24a)]);                                    // grass top
  strip((x, y) => [v(x, y - 0.55, zF, 0x4f9e3a), v(x, y, zF, 0x62b344)]);                               // grass lip
  strip((x, y) => [v(x, y - depth, zF, 0x4a2e1a), v(x, y - 0.55, zF, 0xa9713f)]);                       // dirt face
  for (const [i, s] of [[0, 1], [p.length - 1, -1]]) { const [x, y] = p[i], a = v(x, y, zF, 0x8a5a34), b = v(x, y, zB, 0x7a4e2c), d = v(x, y - depth, zF, 0x4a2e1a), e = v(x, y - depth, zB, 0x4a2e1a); if (s > 0) quad(b, a, e, d); else quad(a, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function roadGeo(p) { const pos = [], idx = []; p.forEach(([x, y], i) => { pos.push(x, y + 0.025, 1.35, x, y + 0.025, -1.35); if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function ridge(x0, x1, z, base, amp, color, seed) { const pos = [], idx = []; let i = 0; for (let x = x0; x <= x1; x += 5, i++) { const y = base + amp * (Math.sin(x * 0.045 + seed) + 0.5 * Math.sin(x * 0.11 + seed * 2.3) + 0.25 * Math.sin(x * 0.23 + seed)); pos.push(x, y, z, x, -60, z); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color })); m.frustumCulled = false; return m; }
const treeP = (x, y, z, s, pine, c) => pine ? [[G.cyl(0.12 * s, 0.16 * s, 0.7 * s, 7), 0x8a5a34, [x, y + 0.35 * s, z]], [G.cone(0.75 * s, 1.1 * s, 8), c, [x, y + 1.15 * s, z]], [G.cone(0.58 * s, 1.0 * s, 8), c, [x, y + 1.8 * s, z]], [G.cone(0.38 * s, 0.8 * s, 8), c, [x, y + 2.4 * s, z]]] : [[G.cyl(0.14 * s, 0.2 * s, 0.9 * s, 7), 0x8a5a34, [x, y + 0.45 * s, z]], [G.sph(0.8 * s, 10, 8), c, [x, y + 1.45 * s, z]], [G.sph(0.55 * s, 10, 8), c, [x + 0.5 * s, y + 1.2 * s, z + 0.2]], [G.sph(0.5 * s, 10, 8), c, [x - 0.45 * s, y + 1.25 * s, z - 0.1]]];
const cargoGeo = {
  crate: () => bake([[G.rbox(0.62, 0.62, 0.62, 0.04), 0xd9a05a], ...[[0, 0.27], [0, -0.27]].flatMap(([, y]) => [[G.box(0.64, 0.08, 0.64), 0xb07a3a, [0, y, 0]]]), [G.box(0.08, 0.64, 0.64), 0xb07a3a, [0.27, 0, 0]], [G.box(0.08, 0.64, 0.64), 0xb07a3a, [-0.27, 0, 0]], [G.box(0.08, 0.7, 0.03), 0xb07a3a, [0, 0, 0.31], [0, 0, 0.785]]]),
  tall: () => bake([[G.rbox(0.5, 0.96, 0.56, 0.06), 0xf5f7fb], [G.box(0.51, 0.02, 0.57), 0xc9cfda, [0, 0.14, 0]], [G.box(0.04, 0.22, 0.04), 0x9aa0ad, [0.17, 0.32, 0.29]], [G.box(0.04, 0.34, 0.04), 0x9aa0ad, [0.17, -0.12, 0.29]]]),
  barrel: () => bake([[G.cyl(0.3, 0.3, 0.66, 18), 0x2f7df0, [0, 0, 0], [Math.PI / 2, 0, 0]], [G.cyl(0.315, 0.315, 0.07, 18), 0xdfe7f5, [0, 0, 0.2], [Math.PI / 2, 0, 0]], [G.cyl(0.315, 0.315, 0.07, 18), 0xdfe7f5, [0, 0, -0.2], [Math.PI / 2, 0, 0]], [G.box(0.36, 0.08, 0.02), 0xffd23f, [0, 0, 0.335]], [G.cyl(0.05, 0.05, 0.03, 8), 0x1d2a4a, [0.14, 0.14, 0.335], [Math.PI / 2, 0, 0]]]),
  melon: () => bake([[G.sph(0.25, 18, 14), 0x4fb84a], ...[0, 1, 2, 3, 4].map((i) => [G.sph(0.253, 14, 10), 0x2a7a2f, [0, 0, 0], [0, 0, i * 0.628], [0.16, 1, 1]])]),
  tv: () => bake([[G.rbox(0.8, 0.54, 0.4, 0.06), 0x3a3f55], [G.rbox(0.6, 0.38, 0.03, 0.03), 0x8fe0ff, [-0.06, 0, 0.2]], [G.cyl(0.03, 0.03, 0.03, 8), 0xffd23f, [0.32, 0.1, 0.21], [Math.PI / 2, 0, 0]], [G.cyl(0.03, 0.03, 0.03, 8), 0xff5a5a, [0.32, -0.02, 0.21], [Math.PI / 2, 0, 0]], [G.cyl(0.012, 0.012, 0.35, 5), 0x9aa0ad, [0.1, 0.4, 0], [0, 0, 0.5]], [G.cyl(0.012, 0.012, 0.35, 5), 0x9aa0ad, [-0.1, 0.4, 0], [0, 0, -0.5]]]),
};
const CC = { crate: '#d9a05a', tall: '#f5f7fb', barrel: '#2f7df0', melon: '#4fb84a', tv: '#5a6080' }, geoCache = {};
const truckGeo = bake([
  [G.rbox(3.1, 0.24, 1.9, 0.06), 0x9a6a3e, [-0.55, 0, 0]], [G.box(3.1, 0.34, 0.07), 0xe8443e, [-0.55, 0.27, 0.93]], [G.box(3.1, 0.34, 0.07), 0xe8443e, [-0.55, 0.27, -0.93]], [G.box(0.14, 0.74, 1.9), 0xe8443e, [-2.03, 0.46, 0]],
  [G.rbox(1.26, 1.26, 1.9, 0.2), 0xe8443e, [1.6, 0.5, 0]], [G.rbox(0.72, 0.5, 1.93, 0.08), 0x9fdcff, [1.64, 0.74, 0]], [G.rbox(0.12, 0.5, 1.5, 0.05), 0x9fdcff, [2.2, 0.74, 0]], [G.rbox(1.3, 0.1, 1.94, 0.04), 0xc0352f, [1.6, 1.14, 0]],
  [G.rbox(0.66, 0.66, 1.8, 0.14), 0xe8443e, [2.5, 0.2, 0]], [G.box(0.06, 0.3, 1.2), 0x3a3f55, [2.83, 0.16, 0]], [G.sph(0.13, 10, 8), 0xfff3a0, [2.8, 0.3, 0.62]], [G.sph(0.13, 10, 8), 0xfff3a0, [2.8, 0.3, -0.62]], [G.rbox(0.18, 0.18, 2.04, 0.06), 0xc9cfda, [2.86, -0.1, 0]], [G.rbox(0.16, 0.16, 2.0, 0.06), 0xc9cfda, [-2.12, -0.02, 0]],
  [G.cyl(0.06, 0.06, 0.7, 8), 0x9aa0ad, [0.92, 1.3, 0.8]], [G.rbox(1.2, 0.14, 0.5, 0.05), 0x3a3f55, [-1.3, 0.0, 0.98]], [G.rbox(1.2, 0.14, 0.5, 0.05), 0x3a3f55, [1.75, 0.0, 0.98]],
  // the dog who drives
  [G.sph(0.3, 14, 12), 0xc98a4a, [1.62, 0.84, 1.02]], [G.sph(0.17, 10, 8), 0xf2d9b0, [1.84, 0.76, 1.1]], [G.sph(0.06, 8, 6), 0x15152a, [1.99, 0.8, 1.12]], [G.sph(0.05, 8, 6), 0x15152a, [1.8, 0.94, 1.24]], [G.sph(1, 10, 8), 0x7a4a2a, [1.42, 0.78, 1.14], [0, 0, 0.4], [0.1, 0.24, 0.12]], [G.box(0.2, 0.05, 0.02), 0xff5a8a, [1.95, 0.62, 1.14], [0, 0, -0.5]],
]);
const wheelGeo = bake([[G.cyl(0.5, 0.5, 0.36, 22), 0x2a2a35, [0, 0, 0], [Math.PI / 2, 0, 0]], [G.cyl(0.27, 0.27, 0.38, 14), 0xdfe3ea, [0, 0, 0], [Math.PI / 2, 0, 0]], ...[0, 1, 2, 3, 4].map((i) => [G.cyl(0.05, 0.05, 0.4, 6), 0x9aa0ad, [Math.cos(i * 1.256) * 0.15, Math.sin(i * 1.256) * 0.15, 0], [Math.PI / 2, 0, 0]]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [G.box(0.1, 0.07, 0.38), 0x1a1a22, [Math.cos(i * 0.785) * 0.49, Math.sin(i * 0.785) * 0.49, 0], [0, 0, i * 0.785]])]);

let lv = null, li = 0, state = 'menu', dyn = [], acc = 0, cam = { x: 0, y: 2, d: 30 }, gas = 0, brake = 0, putt = 0, lastVy = 0, wet = false, time = 0;
const inp = { g: 0, b: 0 }, keys = {};
function load(i) {
  li = clamp(i, 0, LEVELS.length - 1); world.clear(); dyn = []; lv = build(LEVELS[li]); acc = 0; wet = false; lastVy = 0; const T = lv.T, r = rng(li * 97 + 5), depth = 46;
  T.pieces.forEach((p) => { const m = new THREE.Mesh(terrainGeo(p, 2.7, -11, depth), matV); m.receiveShadow = true; world.add(m); const rd = new THREE.Mesh(roadGeo(p), new THREE.MeshStandardMaterial({ color: 0xe3c58d, roughness: 1 })); rd.receiveShadow = true; world.add(rd); });
  const parts = [], hAt = (x) => { for (const p of T.pieces) { if (x < p[0][0] || x > p[p.length - 1][0]) continue; for (let k = 1; k < p.length; k++) if (x <= p[k][0]) { const a = p[k - 1], b = p[k], u = (x - a[0]) / Math.max(0.001, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } } return null; };
  for (let x = -12; x < T.len - 1; x += 1.6 + r() * 2.2) { const y = hAt(x), u = r(); if (y === null || hAt(x + 0.8) === null || hAt(x - 0.8) === null) continue; if (u < 0.5) parts.push(...treeP(x, y - 0.05, -3.2 - r() * 6.5, 0.8 + r() * 0.8, r() < 0.45, [0x3f9e4a, 0x4caf50, 0x2f8f5a, 0x6abf4a][(r() * 4) | 0])); else if (u < 0.75) parts.push([G.sph(0.45 + r() * 0.3, 8, 6), [0x4caf50, 0x58b84a][(r() * 2) | 0], [x, y + 0.15, r() < 0.5 ? 2.1 : -2.3 - r()], [0, 0, 0], [1.2, 0.7, 1]]); else if (u < 0.9) parts.push([G.ico(0.3 + r() * 0.3, 0), 0xb8bcc8, [x, y + 0.1, r() < 0.5 ? 2.2 : -2.4 - r() * 2], [r() * 3, r() * 3, 0]]); else for (let k = 0; k < 4; k++) parts.push([G.sph(0.09, 6, 5), [0xff5a8a, 0xffd23f, 0xffffff, 0xb388ff][(r() * 4) | 0], [x + r() * 0.8, y + 0.2, 1.7 + r() * 0.7]], [G.cyl(0.015, 0.015, 0.2, 4), 0x3f9e4a, [x + r() * 0.8, y + 0.1, 1.9]]); }
  const fy = hAt(T.finish) || 0, chk = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#1d2a4a' : '#ffffff'; x.fillRect(i * 8, j * 8, 8, 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  parts.push([G.cyl(0.14, 0.16, 4.6, 10), 0xe8443e, [T.finish, fy + 2.3, 2.3]], [G.cyl(0.14, 0.16, 4.6, 10), 0xe8443e, [T.finish, fy + 2.3, -2.3]], [G.sph(0.24, 10, 8), 0xffd23f, [T.finish, fy + 4.7, 2.3]], [G.sph(0.24, 10, 8), 0xffd23f, [T.finish, fy + 4.7, -2.3]], [G.rbox(1.3, 0.8, 0.1, 0.05), 0xfff5e6, [-4.2, 1.5, -2.4]], [G.cyl(0.07, 0.07, 1.2, 6), 0x8a5a34, [-4.2, 0.6, -2.4]], [G.cone(0.2, 0.4, 3), 0x35c46f, [-4.0, 1.5, -2.33], [0, 0, -Math.PI / 2], [1, 1, 0.2]]);
  const dm = new THREE.Mesh(bake(parts), matV); dm.castShadow = true; dm.receiveShadow = true; world.add(dm);
  mesh(new THREE.PlaneGeometry(0.9, 4.6), new THREE.MeshBasicMaterial({ map: chk, side: THREE.DoubleSide }), [T.finish, fy + 4.0, 0], world).rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(900, 300), new THREE.MeshStandardMaterial({ color: 0x3fa9f0, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.86 }), [T.len / 2, lv.minY - 3.2, -60], world).rotation.x = -Math.PI / 2;
  world.add(ridge(-90, T.len + 160, -26, lv.minY + 1, 3.5, 0x8fd27a, li), ridge(-120, T.len + 220, -48, lv.minY + 5, 6, 0xa6dca0, li + 4), ridge(-160, T.len + 300, -80, lv.minY + 10, 9, 0xc2e8cf, li + 9));
  for (const b of T.bridges) for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y1]]) for (const z of [1.55, -1.55]) mesh(G.cyl(0.13, 0.15, 1.3, 8), logMat, [x, y + 0.5, z], world);
  const add = (body, obj) => { world.add(obj); const p = body.getPosition(); dyn.push({ body, obj, px: p.x, py: p.y, pa: body.getAngle() }); return obj; };
  for (const p of lv.planks) add(p.body, mesh(G.box(p.L + 0.04, 0.18, 3.0), wood));
  for (const l of lv.logs) { const g = new THREE.Group(); mesh(G.cyl(l.r, l.r, 3.0, 12), logMat, [0, 0, 0], g).rotation.x = Math.PI / 2; mesh(G.box(l.r * 1.2, 0.04, 3.02), 0x6b4226, [0, 0, 0], g); add(l.body, g); }
  for (const k of lv.rocks) add(k.body, mesh(G.ico(k.r, 1), rockMat));
  const tm = new THREE.Mesh(truckGeo, matShiny); tm.castShadow = true; add(lv.chassis, tm);
  for (const w of lv.wheels) { const g = new THREE.Group(); for (const z of [0.98, -0.98]) { const m = new THREE.Mesh(wheelGeo, matShiny); m.position.z = z; m.castShadow = true; g.add(m); } add(w, g); }
  lv.cargo.forEach((c, i) => { const m = new THREE.Mesh(geoCache[c.type] || (geoCache[c.type] = cargoGeo[c.type]()), matShiny); m.castShadow = true; m.position.z = ((i % 3) - 1) * 0.22; c.mesh = add(c.body, m); });
  const p = lv.chassis.getPosition(); cam.x = p.x + 2; cam.y = p.y + 1.5; hud();
}
function hud() {
  const menu = state === 'menu'; $('#home').hidden = $('#home-top').hidden = !menu; for (const id of ['#lvl', '#cargo', '#btn-retry', '#btn-menu', '#prog', '#pad']) $(id).hidden = menu;
  $('#lvl').textContent = `${li + 1}. ${LEVELS[li].name}`; if (lv) $('#cargo').innerHTML = lv.cargo.map((c) => `<i class="${CARGO[c.type].r ? 'r' : ''} ${c.lost ? 'lost' : ''}" style="${c.lost ? '' : 'background:' + CC[c.type]}"></i>`).join('');
  if (menu) { const tot = Object.values(save.stars).reduce((a, b) => a + b, 0); $('#btn-play').textContent = save.max > 1 ? `Play level ${Math.min(save.max, LEVELS.length)}` : 'Play'; $('#stats').textContent = tot ? `Stars: ${tot} of ${LEVELS.length * 3}` : 'Hold Gas to drive. Brake to slow down or back up.'; }
}
const starRow = (n) => [0, 1, 2].map((i) => `<span class="${i < n ? '' : 'off'}">${I.star}</span>`).join('');
function start(i) { state = 'play'; load(i); sfx.win(); if (!save.tip) { save.tip = 1; save.save(); toast('Hold Gas to drive. Go easy on bumps so nothing falls out!', 4200); } }
function levels() {
  sfx.tap(); const m = modal(`<h2>Levels</h2><div class="lv">${LEVELS.map((_, i) => `<button data-i="${i}" ${i + 1 > save.max ? 'disabled' : ''}>${i + 1}<small>${starRow(save.stars[i + 1] || 0)}</small></button>`).join('')}</div><div class="row"><button class="btn alt" id="close">Back</button><button class="btn alt" id="home-b">Home</button></div>`);
  m.querySelectorAll('.lv button').forEach((b) => { b.onclick = () => { m.close(); start(+b.dataset.i); }; }); $('#close', m).onclick = () => m.close(); $('#home-b', m).onclick = () => { m.close(); state = 'menu'; load(Math.min(save.max, LEVELS.length) - 1); };
}
function finish() {
  state = 'won'; const n = stars(lv), p = lv.chassis.getPosition(); save.stars[li + 1] = Math.max(save.stars[li + 1] || 0, n); save.max = Math.max(save.max, Math.min(LEVELS.length, li + 2)); save.save(); sfx.win();
  for (let k = 0; k < 3; k++) setTimeout(() => fx.emit({ x: p.x + rand(-2, 3), y: p.y + 3, z: rand(-1, 1) }, 40, { colors: CONFETTI, speed: 8, up: 5, life: 1.6, size: 0.22, g: 7 }), k * 220);
  setTimeout(() => { const last = li + 1 >= LEVELS.length, m = modal(`<h2>${n === 3 ? 'Perfect delivery!' : 'Delivered!'}</h2><div class="stars">${starRow(n)}</div><p>${lv.kept} of ${lv.cargo.length} still in the truck.</p><div class="row"><button class="btn big green" id="next">${last ? 'Play again' : 'Next level'}</button></div><div class="row"><button class="btn alt" id="again">Retry</button><button class="btn alt" id="lvls">Levels</button></div>`); $('#next', m).onclick = () => { m.close(); start(last ? 0 : li + 1); }; $('#again', m).onclick = () => { m.close(); start(li); }; $('#lvls', m).onclick = () => { m.close(); levels(); }; }, 1100);
}
function failed() { state = 'lost'; sfx.lose(); setTimeout(() => { if (state !== 'lost') return; const m = modal(`<h2>Oh no!</h2><p>${lv.fail}</p><div class="row"><button class="btn big green" id="again">Try again</button></div><div class="row"><button class="btn alt" id="lvls">Levels</button></div>`); $('#again', m).onclick = () => { m.close(); start(li); }; $('#lvls', m).onclick = () => { m.close(); levels(); }; }, 900); }

// ---------- input ----------
const kmap = { ArrowRight: 'g', d: 'g', D: 'g', ArrowUp: 'g', w: 'g', ArrowLeft: 'b', a: 'b', A: 'b', ArrowDown: 'b', s: 'b', ' ': 'b' };
addEventListener('keydown', (e) => { const k = kmap[e.key]; if (k) { keys[k] = 1; e.preventDefault(); } if ((e.key === 'r' || e.key === 'R') && state !== 'menu' && !$('.modal')) start(li); if (e.key === 'Enter' && state === 'menu' && !$('.modal')) start(Math.min(save.max, LEVELS.length) - 1); });
addEventListener('keyup', (e) => { const k = kmap[e.key]; if (k) keys[k] = 0; }); addEventListener('blur', () => { keys.g = keys.b = inp.g = inp.b = 0; });
[['#p-g', 'g'], ['#p-b', 'b']].forEach(([s, k]) => { const b = $(s), on = (e) => { e.preventDefault(); inp[k] = 1; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }, off = () => { inp[k] = 0; b.classList.remove('down'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); b.addEventListener('contextmenu', (e) => e.preventDefault()); });
$('#btn-retry').innerHTML = I.redo; $('#btn-menu').innerHTML = I.map; soundBtn($('#snd'));
$('#btn-play').onclick = () => start(Math.min(save.max, LEVELS.length) - 1); $('#btn-levels').onclick = levels; $('#btn-menu').onclick = levels; $('#btn-retry').onclick = () => start(li);

// ---------- frame ----------
const tv = new THREE.Vector3();
function frame(dt, t) {
  time += dt; gas = state === 'play' && (inp.g || keys.g) ? 1 : 0; brake = state === 'play' && (inp.b || keys.b) ? 1 : 0;
  if (state !== 'menu') {
    acc = Math.min(0.1, acc + dt);
    while (acc >= STEP) {
      for (const d of dyn) { const p = d.body.getPosition(); d.px = p.x; d.py = p.y; d.pa = d.body.getAngle(); }
      step(lv, gas, brake); acc -= STEP;
      const v = lv.chassis.getLinearVelocity(); if (lastVy < -5 && v.y > lastVy + 4) { noise(0.15, Math.min(0.3, -lastVy * 0.03), 260); } lastVy = v.y;
      for (const c of lv.cargo) if (c.lostNow) { c.lostNow = 0; sfx.bad(); toast(`Lost the ${{ crate: 'crate', tall: 'fridge', barrel: 'barrel', melon: 'melon', tv: 'TV' }[c.type]}!`, 1300); hud(); }
      if (state === 'play') { if (lv.done) finish(); else if (lv.fail) failed(); }
    }
  } else { acc = Math.min(0.1, acc + dt); while (acc >= STEP) { for (const d of dyn) { const p = d.body.getPosition(); d.px = p.x; d.py = p.y; d.pa = d.body.getAngle(); } step(lv, 0, 0); acc -= STEP; } }
  const al = acc / STEP;
  for (const d of dyn) { const p = d.body.getPosition(), a = d.body.getAngle(); d.obj.position.x = lerp(d.px, p.x, al); d.obj.position.y = lerp(d.py, p.y, al); d.obj.rotation.z = lerp(d.pa, a, al); }
  const cp = lv.chassis.getPosition(), cv = lv.chassis.getLinearVelocity(), sp = Math.hypot(cv.x, cv.y);
  if (gas) { putt -= dt; if (putt <= 0) { putt = 0.085; beep(55 + sp * 7 + Math.random() * 6, 0.07, 'sawtooth', 0.025); const w = lv.wheels[0].getPosition(); if (Math.random() < 0.6) fx.emit({ x: w.x - 0.4, y: w.y - 0.4, z: rand(-0.9, 0.9) }, 1, { color: 0xe3c58d, speed: 1.2, up: 1.2, life: 0.7, size: 0.3, g: -0.5 }); lv.chassis.getWorldPoint({ x: 0.92, y: 1.7 }); const e = lv.chassis.getWorldPoint({ x: 0.92, y: 1.7 }); fx.emit({ x: e.x, y: e.y, z: 0.8 }, 1, { color: 0xdfe3ea, speed: 0.4, up: 1.4, life: 0.8, size: 0.22, g: -1 }); } }
  if (!wet && cp.y < lv.minY - 3.4) { wet = true; sfx.splash(); fx.emit({ x: cp.x, y: lv.minY - 3.1, z: 0 }, 50, { colors: [0xffffff, 0xbfe9ff], speed: 7, up: 6, life: 1, size: 0.3 }); }
  if (state !== 'menu') $('#prog-i').style.width = clamp((cp.x / lv.T.finish) * 100, 0, 100) + '%';
  // camera
  const th = Math.tan((45 * Math.PI) / 360), need = clamp(6.4 / (th * camera.aspect), 17, 34), menu = state === 'menu';
  cam.d = damp(cam.d, menu ? need * 0.62 : need + sp * 0.35, 2.5, dt); cam.x = damp(cam.x, cp.x + (menu ? 0.4 : 2.4 + clamp(cv.x * 0.28, -2, 4)), 4, dt); cam.y = damp(cam.y, Math.max(cp.y, lv.minY - 3) + 1.3, 3, dt);
  const sway = menu ? Math.sin(t * 0.3) * 0.25 : 0; camera.position.set(cam.x - cam.d * (0.16 + sway), cam.y + 1.6 + cam.d * 0.16, cam.d * 0.97); camera.lookAt(cam.x, cam.y + (camera.aspect < 0.8 && !menu ? cam.d * 0.09 : 0), 0);
  LT.sun.position.set(cam.x + 9, cam.y + 18, 12); LT.sun.target.position.set(cam.x, cam.y, 0);
  sunDisc.position.set(camera.position.x + 60, cam.y + 42, -170); sunDisc.lookAt(camera.position);
  clouds.forEach((c) => { const u = c.userData; u.x += u.v * dt; if (u.x > 80) u.x = -80; c.position.set(camera.position.x * 0.9 + u.x, cam.y + u.y, u.z); });
  fx.update(dt); S.renderer.render(scene, camera);
}
boot(() => { load(Math.min(save.max, LEVELS.length) - 1); loop(frame); });
window.__g = { save, start, inp, keys, get lv() { return lv; }, get state() { return state; } };
