import { THREE, $, el, stage, loop, tween, wait, ease, damp, clamp, lerp, rand, rng, fmt, store, boot, toast, toScreen, modal, I, coin, beep, sfx, chord, soundBtn, G, bake, vmat, mesh, gradTex, lights, Burst, CONFETTI } from './kit.js';

const save = store('pedro-toy-sort-town', { level: 1, coins: 30, cur: null, tip: 0 });
const CAP = 4, SPX = 1.62, ROWH = 5.7, HINT = 15, JAR = 40;

// ---------- solver / levels ----------
const isDone = (s) => s.every((j) => !j.length || (j.length === CAP && j.every((x) => x === j[0])));
function solve(jars, budget = 30000, bfs = false) {
  if (!bfs) { const r = solve(jars, 25000, true); if (r) return r; }
  const key = (s) => s.map((j) => j.join('')).sort().join('|'), seen = new Set([key(jars)]), stack = [{ s: jars, path: [] }]; let n = 0, qi = 0;
  while (qi < stack.length && n++ < budget) {
    const { s, path } = bfs ? stack[qi++] : stack.pop(); if (isDone(s)) return path; const moves = [];
    for (let a = 0; a < s.length; a++) {
      const A = s[a]; if (!A.length) continue; const t = A[A.length - 1], uni = A.every((x) => x === t); if (uni && A.length === CAP) continue; let usedEmpty = false;
      for (let b = 0; b < s.length; b++) { if (a === b) continue; const Bj = s[b]; if (Bj.length >= CAP) continue; if (!Bj.length) { if (uni || usedEmpty) continue; usedEmpty = true; moves.push([a, b, 0]); } else if (Bj[Bj.length - 1] === t) moves.push([a, b, 1 + Bj.length]); }
    }
    moves.sort((x, y) => x[2] - y[2]);
    for (const [a, b] of moves) { const ns = s.map((j) => j.slice()); ns[b].push(ns[a].pop()); const k = key(ns); if (seen.has(k)) continue; seen.add(k); stack.push({ s: ns, path: path.concat([[a, b]]) }); }
  }
  return null;
}
function genLevel(level) {
  const T = Math.min(3 + Math.floor((level - 1) / 2), 9); let jars;
  for (let k = 0; k < 10; k++) {
    const r = rng(level * 131 + k * 7919 + 3), kinds = [0, 1, 2, 3, 4, 5, 6, 7, 8]; for (let i = 8; i > 0; i--) { const j = (r() * (i + 1)) | 0; [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const all = []; for (let t = 0; t < T; t++) for (let i = 0; i < CAP; i++) all.push(kinds[t]); for (let i = all.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; }
    jars = []; for (let t = 0; t < T; t++) jars.push(all.slice(t * CAP, t * CAP + CAP)); jars.push([], []);
    if (!jars.some((j) => j.length === CAP && j.every((x) => x === j[0])) && solve(jars, 30000, k < 9 ? false : true)) return jars;
  }
  return jars;
}

// ---------- toys ----------
const DK = 0x15152a, starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.2 : 0.44; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }); g.translate(0, 0, -0.08); return g; })();
const TOY = [
  () => [[G.sph(0.42, 24, 18), 0xf0443e], [G.cyl(0.425, 0.425, 0.13, 28), 0xffffff], [G.sph(0.11, 10, 8), 0xffffff, [0, 0.39, 0], [0, 0, 0], [1, 0.4, 1]]],
  () => [[G.rbox(0.72, 0.72, 0.72, 0.1), 0x2f7df0], [G.rbox(0.46, 0.46, 0.75, 0.05), 0x8fbcff], [G.rbox(0.75, 0.46, 0.46, 0.05), 0x8fbcff], [G.rbox(0.46, 0.75, 0.46, 0.05), 0x8fbcff]],
  () => [[G.sph(1, 18, 14), 0xffd21f, [-0.04, -0.1, 0], [0, 0, 0], [0.4, 0.3, 0.32]], [G.sph(0.23, 16, 12), 0xffd21f, [0.14, 0.2, 0]], [G.cone(0.09, 0.2, 10), 0xff8a1f, [0.4, 0.17, 0], [0, 0, -Math.PI / 2]], [G.sph(0.04, 8, 6), DK, [0.25, 0.27, 0.17]], [G.sph(0.04, 8, 6), DK, [0.25, 0.27, -0.17]], [G.sph(1, 10, 8), 0xf0b800, [-0.08, -0.06, 0.3], [0, 0, 0], [0.2, 0.14, 0.06]], [G.sph(1, 10, 8), 0xf0b800, [-0.08, -0.06, -0.3], [0, 0, 0], [0.2, 0.14, 0.06]], [G.cone(0.12, 0.2, 8), 0xffd21f, [-0.42, 0.02, 0], [0, 0, 1.2]]],
  () => [[G.sph(0.37, 20, 16), 0x9a6238], [G.sph(0.14, 12, 10), 0x9a6238, [0.27, 0.3, 0]], [G.sph(0.14, 12, 10), 0x9a6238, [-0.27, 0.3, 0]], [G.sph(0.08, 10, 8), 0xe8c9a0, [0.27, 0.3, 0.09]], [G.sph(0.08, 10, 8), 0xe8c9a0, [-0.27, 0.3, 0.09]], [G.sph(0.17, 12, 10), 0xe8c9a0, [0, -0.08, 0.28]], [G.sph(0.06, 8, 8), 0x2a1a12, [0, -0.02, 0.43]], [G.sph(0.045, 8, 8), DK, [0.14, 0.1, 0.33]], [G.sph(0.045, 8, 8), DK, [-0.14, 0.1, 0.33]]],
  () => [[starGeo, 0xff4fa3], [G.sph(0.04, 8, 8), DK, [0.09, 0.03, 0.14]], [G.sph(0.04, 8, 8), DK, [-0.09, 0.03, 0.14]]],
  () => [[G.tor(0.27, 0.16, 14, 28), 0xe8b06a], [G.tor(0.27, 0.165, 14, 28), 0xa45cff, [0, 0, 0.05], [0, 0, 0], [1, 1, 0.75]], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [G.rbox(0.09, 0.03, 0.03, 0.01), [0xffffff, 0xffd23f, 0x4fd3ff, 0xff6b8b][i % 4], [Math.cos(i * 0.785) * 0.27, Math.sin(i * 0.785) * 0.27, 0.18], [0, 0, i * 1.3]])],
  () => [[G.rbox(0.66, 0.54, 0.52, 0.1), 0x20b8b0], [G.cyl(0.11, 0.11, 0.06, 14), 0xffffff, [0.15, 0.05, 0.25], [Math.PI / 2, 0, 0]], [G.cyl(0.11, 0.11, 0.06, 14), 0xffffff, [-0.15, 0.05, 0.25], [Math.PI / 2, 0, 0]], [G.cyl(0.05, 0.05, 0.08, 10), DK, [0.15, 0.05, 0.26], [Math.PI / 2, 0, 0]], [G.cyl(0.05, 0.05, 0.08, 10), DK, [-0.15, 0.05, 0.26], [Math.PI / 2, 0, 0]], [G.rbox(0.3, 0.07, 0.04, 0.02), 0x0e6f6a, [0, -0.14, 0.26]], [G.cyl(0.025, 0.025, 0.16, 6), 0x8a8f9c, [0, 0.35, 0]], [G.sph(0.07, 8, 8), 0xff4a4a, [0, 0.45, 0]], [G.cyl(0.08, 0.08, 0.08, 10), 0x8a8f9c, [0.36, 0, 0], [0, 0, Math.PI / 2]], [G.cyl(0.08, 0.08, 0.08, 10), 0x8a8f9c, [-0.36, 0, 0], [0, 0, Math.PI / 2]]],
  () => [[G.rbox(0.82, 0.24, 0.42, 0.09), 0x35c46f, [0, -0.08, 0]], [G.rbox(0.44, 0.24, 0.38, 0.09), 0x35c46f, [-0.04, 0.13, 0]], [G.rbox(0.36, 0.15, 0.4, 0.04), 0xbfe9ff, [-0.04, 0.14, 0]], ...[[0.24, 0.2], [-0.24, 0.2], [0.24, -0.2], [-0.24, -0.2]].flatMap(([x, z]) => [[G.cyl(0.12, 0.12, 0.1, 14), 0x2a2a35, [x, -0.22, z], [Math.PI / 2, 0, 0]], [G.cyl(0.05, 0.05, 0.12, 8), 0xdfe3ea, [x, -0.22, z], [Math.PI / 2, 0, 0]]]), [G.sph(0.05, 8, 6), 0xfff3a0, [0.41, -0.06, 0.12]], [G.sph(0.05, 8, 6), 0xfff3a0, [0.41, -0.06, -0.12]]],
  () => [[G.cap(0.2, 0.3, 6, 16), 0xf7f7fb], [G.cone(0.2, 0.26, 16), 0xff7a1a, [0, 0.42, 0]], ...[0, 1, 2].map((i) => [G.cone(1, 1, 4), 0xff7a1a, [Math.cos(i * 2.094 + 0.5) * 0.24, -0.26, Math.sin(i * 2.094 + 0.5) * 0.24], [0, -i * 2.094 - 0.5, 0], [0.14, 0.28, 0.04]]), [G.sph(0.08, 10, 8), 0x4fb6ff, [0, 0.08, 0.18]], [G.cone(0.1, 0.18, 10), 0xffd23f, [0, -0.44, 0], [Math.PI, 0, 0]]],
];
const TCOL = [0xf0443e, 0x2f7df0, 0xffd21f, 0x9a6238, 0xff4fa3, 0xa45cff, 0x20b8b0, 0x35c46f, 0xff7a1a];
const toyGeo = [], toyMat = vmat({ roughness: 0.38 });
function makeToy(t) { const m = new THREE.Mesh(toyGeo[t] || (toyGeo[t] = bake(TOY[t]())), toyMat); m.castShadow = true; m.userData.t = t; return m; }

// ---------- puzzle scene ----------
const S = stage({ fov: 40, far: 400 }), { camera } = S;
const P = new THREE.Scene(), T = new THREE.Scene(); let scene = T;
P.background = new THREE.Color(0xffd9c2);
lights(P, { sun: [-7, 11, 14], sky: 0xffffff, ground: 0xffc9a8, hemi: 1.15, power: 1.9, size: 13, map: 2048 });
function dotsTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffd9c2'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ffcbb0'; for (const [a, b] of [[32, 32], [96, 96]]) { x.beginPath(); x.arc(a, b, 13, 0, 6.3); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(44, 34); return t; }
const wall = mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshStandardMaterial({ map: dotsTex(), roughness: 1 }), [0, 0, -1.3], P); wall.castShadow = false;
const shelfG = new THREE.Group(); P.add(shelfG);
const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
const glassGeo = new THREE.CylinderGeometry(0.6, 0.6, 3.62, 28, 1, true), rimGeo = G.tor(0.6, 0.045, 8, 28), baseGeo = G.cyl(0.66, 0.7, 0.16, 28), lidGeo = bake([[G.cyl(0.68, 0.68, 0.2, 28), 0xffffff], [G.sph(0.13, 12, 10), 0xffffff, [0, 0.2, 0]]]);
const woodMat = new THREE.MeshStandardMaterial({ color: 0xc98a52, roughness: 0.7 }), fxP = new Burst(P, 200, G.ico(0.5, 0)), hl = mesh(G.tor(0.72, 0.07, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9 }), [0, 0, 0], P); hl.rotation.x = Math.PI / 2; hl.visible = false; hl.castShadow = false;
const hl2 = hl.clone(); hl2.material = hl.material.clone(); hl2.material.color.set(0x8a5cf0); P.add(hl2);

let plan = null, jars = [], moves = [], sel = null, busy = false, state = 'home', perRow = 4, usedJar = false, pcam = { c: new THREE.Vector3(0, 0, 0), d: 20 }, hint = null, moveN = 0;
const toyY = (i) => 0.5 + i * 0.86, jarPos = (i, n) => { const rows = Math.ceil(n / perRow), r = Math.floor(i / perRow), inRow = r === rows - 1 ? n - r * perRow : perRow, c = i - r * perRow; return new THREE.Vector3((c - (inRow - 1) / 2) * SPX, -r * ROWH, 0); };
function layout(animate) {
  const n = jars.length, rows = Math.ceil(n / perRow); shelfG.clear();
  for (let r = 0; r < rows; r++) mesh(G.rbox(perRow * SPX + 1.2, 0.3, 2.3, 0.1), woodMat, [0, -r * ROWH - 0.23, -0.2], shelfG);
  jars.forEach((j, i) => { const p = jarPos(i, n); if (animate) { const p0 = j.g.position.clone(); tween(0.4, (k) => j.g.position.lerpVectors(p0, p, k)); } else j.g.position.copy(p); });
  const W = perRow * SPX + 1.3, top = 5.1, bot = -(rows - 1) * ROWH - 0.5, Hh = top - bot, th = Math.tan((40 * Math.PI) / 360), u = Math.max(0.5, (S.h - 200) / S.h);
  pcam.d = Math.max(Hh / (2 * th * u), W / (2 * th * camera.aspect)) * 1.03; pcam.c.set(0, (top + bot) / 2 - (25 / S.h) * 2 * th * pcam.d, 0);
}
function makeJar(list) {
  const g = new THREE.Group(); mesh(baseGeo, 0xffffff, [0, -0.02, 0], g); const gl = new THREE.Mesh(glassGeo, glassMat); gl.position.y = 1.87; gl.renderOrder = 2; g.add(gl); mesh(rimGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), [0, 3.68, 0], g).rotation.x = Math.PI / 2;
  const j = { g, toys: [], done: false, lid: null }; P.add(g);
  list.forEach((t, i) => { const m = makeToy(t); m.position.y = toyY(i); m.rotation.y = rand(-0.3, 0.3); g.add(m); j.toys.push(m); });
  return j;
}
function buildLevel(data) {
  for (const j of jars) P.remove(j.g); jars = data.map(makeJar); plan = null; moves = []; sel = null; busy = false; hint = null; usedJar = data.length > Math.min(3 + Math.floor((save.level - 1) / 2), 9) + 2; moveN = 0;
  perRow = camera.aspect < 0.8 ? (jars.length <= 6 ? 3 : 4) : Math.min(6, Math.max(4, Math.ceil(jars.length / 2))); if (jars.length <= perRow + 1 && camera.aspect >= 0.8) perRow = jars.length;
  layout(false); jars.forEach((j, i) => { check(j, true); j.g.scale.setScalar(0); tween(0.45, (k) => j.g.scale.setScalar(k), { e: ease.back, delay: 0.25 + i * 0.05 }); }); hudP();
}
const snapshot = () => jars.map((j) => j.toys.map((m) => m.userData.t));
function persist() { save.cur = { level: save.level, jars: snapshot() }; save.save(); }
function check(j, quiet) {
  const t = j.toys.map((m) => m.userData.t), full = t.length === CAP && t.every((x) => x === t[0]); if (full === j.done) return;
  j.done = full; if (!full) { if (j.lid) { j.g.remove(j.lid); j.lid = null; } return; }
  const lid = new THREE.Mesh(lidGeo, vmat({ roughness: 0.4 })); lid.material.color.set(TCOL[t[0]]); lid.castShadow = true; j.g.add(lid); j.lid = lid; lid.position.y = quiet ? 3.78 : 7;
  if (!quiet) { tween(0.4, (k) => { lid.position.y = lerp(7, 3.78, k); }, { e: ease.bounce }).then(() => { fxP.emit({ x: j.g.position.x, y: j.g.position.y + 3.8, z: 0.5 }, 22, { colors: [TCOL[t[0]], 0xffffff, 0xffd23f], speed: 4, up: 2, life: 0.8, size: 0.14 }); }); chord([659, 880, 1175], 0.2, 'triangle', 0.09, 0.06); j.toys.forEach((m, i) => tween(0.4, (k) => { m.position.y = toyY(i) + Math.sin(k * Math.PI) * 0.22; m.rotation.y += 0.25; }, { delay: i * 0.05 })); }
}
function select(i) { sel = i; const m = jars[i].toys[jars[i].toys.length - 1]; tween(0.16, (k) => { m.position.y = lerp(m.position.y, 4.45, k); }, { e: ease.back }); beep(620, 0.06, 'triangle', 0.09); }
function deselect() { if (sel === null) return; const j = jars[sel], i = j.toys.length - 1, m = j.toys[i], y0 = m.position.y; sel = null; tween(0.2, (k) => { m.position.y = lerp(y0, toyY(i), k); }, { e: ease.bounce }); }
const canMove = (a, b) => a !== b && jars[a].toys.length && !jars[a].done && jars[b].toys.length < CAP && (!jars[b].toys.length || jars[b].toys[jars[b].toys.length - 1].userData.t === jars[a].toys[jars[a].toys.length - 1].userData.t);
async function move(a, b, undo) {
  busy = true; hint = null; const A = jars[a], Bj = jars[b], m = A.toys.pop(), w = new THREE.Vector3(); m.getWorldPosition(w); A.g.remove(m); P.add(m); m.position.copy(w); sel = null;
  const top = new THREE.Vector3(Bj.g.position.x, Bj.g.position.y + 4.45, 0), end = new THREE.Vector3(Bj.g.position.x, Bj.g.position.y + toyY(Bj.toys.length), 0), dist = w.distanceTo(top), r0 = m.rotation.y;
  if (w.y < A.g.position.y + 4.3) await tween(0.1, (k) => { m.position.y = lerp(w.y, A.g.position.y + 4.45, k); });
  const s = m.position.clone(); sfx.whoosh();
  await tween(0.14 + dist * 0.018, (k) => { m.position.lerpVectors(s, top, k); m.position.y += Math.sin(k * Math.PI) * (0.5 + dist * 0.06); m.position.z = Math.sin(k * Math.PI) * 0.9; m.rotation.y = r0 + k * Math.PI * 2; }, { e: ease.io });
  await tween(0.24, (k) => { m.position.y = lerp(top.y, end.y, k); }, { e: ease.bounce });
  P.remove(m); Bj.g.add(m); m.position.set(0, toyY(Bj.toys.length), 0); Bj.toys.push(m); sfx.pop(); m.scale.set(1.2, 0.8, 1.2); tween(0.2, (k) => m.scale.set(lerp(1.2, 1, k), lerp(0.8, 1, k), lerp(1.2, 1, k)), { e: ease.back });
  if (!undo) { moves.push([a, b]); moveN++; } if (plan && !undo && plan.m.length && plan.m[0][0] === a && plan.m[0][1] === b) plan.m.shift(); else plan = null; check(A); check(Bj); busy = false; persist(); hudP();
  if (!undo && isDone(snapshot())) win();
}
function tapJar(i) {
  if (busy || state !== 'play') return; const j = jars[i];
  if (sel === null) { if (j.done) { sfx.tap(); return; } if (!j.toys.length) return; select(i); }
  else if (sel === i) { deselect(); sfx.tap(); }
  else if (canMove(sel, i)) move(sel, i);
  else { sfx.bad(); const x = j.g.position.x; tween(0.3, (k) => { j.g.position.x = x + Math.sin(k * Math.PI * 5) * 0.08 * (1 - k); }, { e: ease.lin }); if (j.toys.length && !j.done) { deselect(); select(i); } }
}

// ---------- town ----------
T.background = gradTex([[0, '#58b7ff'], [0.55, '#a9defc'], [1, '#e6f7ff']]); T.fog = new THREE.Fog(0xcfeeff, 60, 190);
const TL = lights(T, { sun: [14, 22, 10], sky: 0xffffff, ground: 0x9ad0ff, hemi: 1.0, power: 2.4, size: 17, map: 2048 });
mesh(new THREE.CircleGeometry(220, 48), new THREE.MeshStandardMaterial({ color: 0x3fb4f2, roughness: 0.25 }), [0, -0.75, 0], T).rotation.x = -Math.PI / 2;
mesh(G.cyl(13.4, 14.2, 0.7, 56), 0xf2dca0, [0, -0.52, 0], T); mesh(G.cyl(12.4, 12.9, 0.8, 56), 0x8fd659, [0, -0.4, 0], T);
const ring = (a, b, c, y) => { const m = mesh(new THREE.RingGeometry(a, b, 64), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), [0, y, 0], T); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
ring(4.35, 5.2, 0xf3e3c3, 0.012); ring(8.05, 8.75, 0xf3e3c3, 0.012); const plaza = mesh(new THREE.CircleGeometry(1.9, 40), new THREE.MeshStandardMaterial({ color: 0xf3e3c3, roughness: 0.9 }), [0, 0.014, 0], T); plaza.rotation.x = -Math.PI / 2; plaza.castShadow = false;
for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; const m = mesh(new THREE.PlaneGeometry(0.8, 6.6), new THREE.MeshStandardMaterial({ color: 0xf3e3c3, roughness: 0.9 }), [Math.sin(a) * 5.2, 0.011, Math.cos(a) * 5.2], T); m.rotation.set(-Math.PI / 2, 0, -a); m.castShadow = false; }
const win2 = 0xbfe9ff, door = 0x7a4a2a;
const wins = (w, h, d, rows, cols, y0 = 0.5) => { const o = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) o.push([G.rbox(0.24, 0.26, 0.05, 0.02), win2, [(c - (cols - 1) / 2) * (w / (cols + 0.4)), y0 + r * 0.55, d / 2 + 0.01]]); return o; };
const tree = (x, z, s, pine, c = 0x3f9e4a) => pine ? [[G.cyl(0.1 * s, 0.13 * s, 0.5 * s, 8), 0x8a5a34, [x, 0.25 * s, z]], [G.cone(0.6 * s, 0.9 * s, 10), c, [x, 0.9 * s, z]], [G.cone(0.46 * s, 0.8 * s, 10), c, [x, 1.4 * s, z]], [G.cone(0.3 * s, 0.6 * s, 10), c, [x, 1.85 * s, z]]] : [[G.cyl(0.11 * s, 0.15 * s, 0.7 * s, 8), 0x8a5a34, [x, 0.35 * s, z]], [G.sph(0.6 * s, 14, 10), c, [x, 1.1 * s, z]], [G.sph(0.42 * s, 12, 10), c, [x + 0.35 * s, 0.9 * s, z + 0.1]], [G.sph(0.4 * s, 12, 10), c, [x - 0.33 * s, 0.95 * s, z - 0.1]]];
const BLD = {
  house: (c, r) => ({ p: [[G.rbox(1.5, 1.1, 1.3, 0.08), c, [0, 0.55, 0]], [G.cone(1.25, 0.9, 4), r, [0, 1.52, 0], [0, Math.PI / 4, 0], [1, 1, 0.9]], [G.rbox(0.32, 0.56, 0.06, 0.03), door, [0, 0.3, 0.66]], [G.rbox(0.3, 0.3, 0.06, 0.03), win2, [0.47, 0.66, 0.66]], [G.rbox(0.3, 0.3, 0.06, 0.03), win2, [-0.47, 0.66, 0.66]], [G.rbox(0.22, 0.5, 0.22, 0.03), 0xb5533c, [0.42, 1.6, -0.1]]] }),
  tall: (c, r) => ({ p: [[G.rbox(1.4, 2.5, 1.3, 0.08), c, [0, 1.25, 0]], [G.rbox(1.55, 0.16, 1.45, 0.05), r, [0, 2.56, 0]], ...wins(1.4, 2.5, 1.3, 3, 3, 0.95), [G.rbox(0.34, 0.56, 0.06, 0.03), door, [0, 0.3, 0.66]]] }),
  shop: (c, a, top) => ({ p: [[G.rbox(1.7, 1.05, 1.25, 0.08), c, [0, 0.52, 0]], [G.rbox(1.8, 0.12, 0.6, 0.04), a, [0, 1.0, 0.8], [0.35, 0, 0]], [G.rbox(0.8, 0.5, 0.06, 0.03), win2, [-0.3, 0.5, 0.63]], [G.rbox(0.32, 0.6, 0.06, 0.03), door, [0.5, 0.32, 0.63]], [G.rbox(1.74, 0.14, 1.3, 0.05), a, [0, 1.1, 0]], ...(top || [])] }),
  tower: (c, r, light) => ({ p: [[G.cyl(0.5, 0.68, 2.7, 14), c, [0, 1.35, 0]], ...(light ? [[G.cyl(0.57, 0.62, 0.5, 14), r, [0, 0.95, 0]], [G.cyl(0.52, 0.55, 0.5, 14), r, [0, 2.0, 0]], [G.cyl(0.42, 0.42, 0.45, 12), 0xfff3a0, [0, 2.92, 0]]] : [[G.cyl(0.3, 0.3, 0.05, 20), 0xffffff, [0, 2.2, 0.52], [Math.PI / 2, 0, 0]], [G.box(0.04, 0.22, 0.03), DK, [0, 2.28, 0.56]], [G.box(0.16, 0.04, 0.03), DK, [0.06, 2.2, 0.56]]]), [G.cone(0.72, 0.9, 14), r, [0, light ? 3.55 : 3.15, 0]], [G.rbox(0.3, 0.55, 0.06, 0.03), door, [0, 0.3, 0.66]]] }),
  trees: (pine, c) => ({ p: [...tree(-0.5, 0.2, 1.1, pine, c), ...tree(0.55, -0.2, 0.85, pine, c), ...tree(0.1, 0.65, 0.65, pine, c)] }),
  windmill: () => ({ p: [[G.cyl(0.42, 0.75, 2.2, 10), 0xfff5e6, [0, 1.1, 0]], [G.cone(0.6, 0.7, 10), 0xd9483b, [0, 2.55, 0]], [G.rbox(0.3, 0.55, 0.06, 0.03), door, [0, 0.3, 0.74]], [G.rbox(0.24, 0.26, 0.05, 0.02), win2, [0, 1.3, 0.6]]], spin: { p: [[G.cyl(0.12, 0.12, 0.2, 10), 0x8a5a34, [0, 0, 0], [Math.PI / 2, 0, 0]], ...[0, 1, 2, 3].map((i) => [G.rbox(0.3, 1.5, 0.05, 0.02), 0xf2d9b0, [Math.sin(i * 1.571) * 0.8, Math.cos(i * 1.571) * 0.8, 0.05], [0, 0, -i * 1.571]])], at: [0, 2.05, 0.72], v: 1.4 } }),
  wheel: () => ({ p: [...[1, -1].flatMap((k) => [[G.cyl(0.07, 0.07, 2.6, 8), 0xe8e8f0, [0.55, 1.2, k * 0.35], [0, 0, 0.42]], [G.cyl(0.07, 0.07, 2.6, 8), 0xe8e8f0, [-0.55, 1.2, k * 0.35], [0, 0, -0.42]]]), [G.rbox(1.7, 0.16, 1.0, 0.05), 0xd9483b, [0, 0.08, 0]]], spin: { p: [[G.tor(1.45, 0.06, 8, 40), 0xff5a8a], [G.tor(0.2, 0.08, 8, 16), 0xffd23f], ...[0, 1, 2, 3].map((i) => [G.cyl(0.03, 0.03, 2.9, 6), 0xffffff, [0, 0, 0], [0, 0, i * 0.785]]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [G.rbox(0.34, 0.3, 0.3, 0.08), CONFETTI[i % 6], [Math.cos(i * 0.785) * 1.45, Math.sin(i * 0.785) * 1.45, 0]])], at: [0, 2.3, 0], v: 0.5 } }),
  castle: () => ({ p: [[G.rbox(1.7, 1.1, 1.5, 0.05), 0xd9d3e6, [0, 0.55, 0]], [G.rbox(0.9, 1.9, 0.9, 0.05), 0xe6e0f2, [0, 0.95, -0.1]], [G.cone(0.75, 0.8, 4), 0x8a5cf0, [0, 2.3, -0.1], [0, Math.PI / 4, 0]], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, z]) => [[G.cyl(0.3, 0.33, 1.6, 12), 0xe6e0f2, [x * 0.85, 0.8, z * 0.75]], [G.cone(0.38, 0.6, 12), 0x8a5cf0, [x * 0.85, 1.9, z * 0.75]]]), [G.rbox(0.42, 0.65, 0.06, 0.2), door, [0, 0.33, 0.76]], [G.cyl(0.02, 0.02, 0.5, 5), DK, [0, 2.95, -0.1]], [G.box(0.3, 0.18, 0.02), 0xff5a8a, [0.16, 3.1, -0.1]]] }),
  tent: () => ({ p: [[G.cyl(1.15, 1.15, 0.6, 16), 0xfff5e6, [0, 0.3, 0]], [G.cone(1.3, 1.3, 16), 0xe8443e, [0, 1.25, 0]], [G.cone(0.75, 0.76, 16), 0xfff5e6, [0, 1.56, 0]], [G.cone(0.32, 0.35, 16), 0xe8443e, [0, 1.78, 0]], [G.rbox(0.4, 0.5, 0.06, 0.1), DK, [0, 0.27, 1.13]], [G.cyl(0.02, 0.02, 0.5, 5), DK, [0, 2.15, 0]], [G.box(0.3, 0.18, 0.02), 0xffd23f, [0.16, 2.3, 0]]] }),
  rocket: () => ({ p: [[G.cyl(1.0, 1.1, 0.14, 20), 0x9aa0ad, [0, 0.07, 0]], [G.cap(0.42, 1.3, 8, 18), 0xf7f7fb, [0, 1.45, 0]], [G.cone(0.42, 0.7, 18), 0xe8443e, [0, 2.75, 0]], ...[0, 1, 2].map((i) => [G.cone(1, 1, 4), 0xe8443e, [Math.cos(i * 2.094) * 0.52, 0.55, Math.sin(i * 2.094) * 0.52], [0, -i * 2.094, 0], [0.3, 0.7, 0.07]]), [G.sph(0.18, 12, 10), 0x4fb6ff, [0, 1.75, 0.38]]] }),
  pond: () => ({ p: [[G.cyl(1.15, 1.2, 0.08, 24), 0x5fc8f5, [0, 0.04, 0]], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [G.sph(0.2, 8, 6), 0xb8bcc8, [Math.cos(i * 0.9) * 1.15, 0.08, Math.sin(i * 0.9) * 1.15], [0, 0, 0], [1, 0.6, 1]]), [G.cyl(0.03, 0.03, 0.8, 5), 0x3f9e4a, [-0.9, 0.4, -0.5]], [G.cyl(0.03, 0.03, 0.6, 5), 0x3f9e4a, [-0.75, 0.3, -0.7]], [G.cap(0.05, 0.16, 4, 8), 0x7a4a2a, [-0.9, 0.85, -0.5]]], duck: 1 }),
  balloons: () => ({ p: [[G.rbox(0.8, 0.6, 0.5, 0.06), 0xff8ab0, [0, 0.4, 0]], [G.cyl(0.14, 0.14, 0.08, 12), DK, [0.25, 0.1, 0.27], [Math.PI / 2, 0, 0]], [G.cyl(0.14, 0.14, 0.08, 12), DK, [-0.25, 0.1, 0.27], [Math.PI / 2, 0, 0]], [G.rbox(0.95, 0.08, 0.65, 0.03), 0xffffff, [0, 0.74, 0]]], bob: { p: [0, 1, 2, 3, 4].flatMap((i) => [[G.sph(0.24, 14, 10), CONFETTI[i], [(i - 2) * 0.3, 1.6 + (i % 2) * 0.35, (i % 3) * 0.12 - 0.1], [0, 0, 0], [1, 1.2, 1]], [G.cyl(0.008, 0.008, 0.9, 4), 0xffffff, [(i - 2) * 0.22, 1.05 + (i % 2) * 0.17, 0], [0, 0, -(i - 2) * 0.18]]]) } }),
  fountain: () => ({ p: [[G.cyl(1.15, 1.25, 0.32, 24), 0xd9d3c4, [0, 0.16, 0]], [G.cyl(0.98, 0.98, 0.06, 24), 0x5fc8f5, [0, 0.32, 0]], [G.cyl(0.14, 0.2, 0.9, 12), 0xd9d3c4, [0, 0.75, 0]], [G.cyl(0.5, 0.2, 0.16, 16), 0xd9d3c4, [0, 1.2, 0]], [G.cyl(0.44, 0.44, 0.04, 16), 0x5fc8f5, [0, 1.28, 0]], [G.sph(0.16, 10, 8), 0xbfe9ff, [0, 1.5, 0], [0, 0, 0], [1, 1.6, 1]]] }),
  school: () => ({ p: [[G.rbox(2.1, 1.15, 1.2, 0.06), 0xd9684a, [0, 0.57, 0]], [G.cone(1.0, 0.6, 4), 0x6b4a8a, [0, 1.45, 0], [0, Math.PI / 4, 0], [1.5, 1, 0.9]], [G.rbox(0.5, 0.8, 0.5, 0.05), 0xfff5e6, [0, 1.6, 0.1]], [G.cone(0.42, 0.45, 4), 0x6b4a8a, [0, 2.2, 0.1], [0, Math.PI / 4, 0]], [G.sph(0.1, 8, 8), 0xffd23f, [0, 1.65, 0.36]], ...wins(2.1, 1.15, 1.2, 1, 4, 0.7).filter((_, i) => i !== 1 && i !== 2), [G.rbox(0.44, 0.62, 0.06, 0.03), door, [0, 0.32, 0.61]]] }),
  factory: () => ({ p: [[G.rbox(2.0, 1.2, 1.3, 0.06), 0xffd166, [0, 0.6, 0]], ...[-0.5, 0.5].map((x) => [G.cone(0.72, 0.5, 4), 0xff7a59, [x, 1.44, 0], [0, Math.PI / 4, 0], [1, 1, 1.25]]), [G.cyl(0.2, 0.24, 1.7, 12), 0xd9483b, [0.75, 1.5, -0.35]], [G.cyl(0.25, 0.25, 0.16, 12), 0xffffff, [0.75, 2.2, -0.35]], [G.rbox(0.5, 0.66, 0.06, 0.03), door, [-0.5, 0.34, 0.66]]], spin: { p: [[G.tor(0.3, 0.09, 6, 10), 0x2f7df0], [G.cyl(0.1, 0.1, 0.1, 8), 0x2f7df0, [0, 0, 0], [Math.PI / 2, 0, 0]]], at: [0.42, 0.72, 0.68], v: -1.2 }, smoke: [0.75, 2.4, -0.35] }),
  barn: () => ({ p: [[G.rbox(1.6, 1.2, 1.4, 0.05), 0xc93a2f, [0, 0.6, 0]], [G.cone(1.2, 0.8, 4), 0x6b3a2a, [0, 1.6, 0], [0, Math.PI / 4, 0], [1, 1, 0.95]], [G.rbox(0.7, 0.8, 0.05, 0.02), 0xfff5e6, [0, 0.42, 0.71]], [G.box(0.06, 0.95, 0.03), 0xc93a2f, [0, 0.42, 0.74], [0, 0, 0.72]], [G.box(0.06, 0.95, 0.03), 0xc93a2f, [0, 0.42, 0.74], [0, 0, -0.72]], [G.cyl(0.4, 0.4, 1.9, 12), 0xdfe3ea, [1.15, 0.95, -0.3]], [G.sph(0.4, 12, 8), 0xb8bcc8, [1.15, 1.9, -0.3], [0, 0, 0], [1, 0.6, 1]]] }),
};
const cone3 = [[G.cone(0.2, 0.5, 10), 0xe8b06a, [0, 1.42, 0], [Math.PI, 0, 0]], [G.sph(0.24, 12, 10), 0xff8ab0, [0, 1.75, 0]], [G.sph(0.19, 12, 10), 0xfff5e6, [0, 2.02, 0]]];
const TOWN = [
  ['Fountain', () => BLD.fountain()],
  ['Red House', () => BLD.house(0xfff0d9, 0xd9483b)], ['Toy Shop', () => BLD.shop(0xffd166, 0xe8443e, [[G.sph(0.3, 14, 10), 0xf0443e, [0.4, 1.46, 0]], [G.rbox(0.44, 0.44, 0.44, 0.06), 0x2f7df0, [-0.35, 1.38, 0]]])], ['Oak Trees', () => BLD.trees(0, 0x4caf50)],
  ['Blue House', () => BLD.house(0xe3f2ff, 0x2f7df0)], ['Bakery', () => BLD.shop(0xffe3c2, 0xc97a3a, [[G.tor(0.26, 0.12, 10, 20), 0xe8b06a, [0, 1.5, 0.2]]])], ['Yellow House', () => BLD.house(0xfff3b0, 0xff9f1c)],
  ['Windmill', () => BLD.windmill()], ['Pine Trees', () => BLD.trees(1, 0x2f8f5a)], ['School', () => BLD.school()], ['Duck Pond', () => BLD.pond()], ['Ice Cream Stand', () => BLD.shop(0xd9f5ff, 0xff8ab0, cone3)], ['Green House', () => BLD.house(0xe9ffd9, 0x35a85a)],
  ['Clock Tower', () => BLD.tower(0xfff0d9, 0x6b4a8a)], ['Balloon Cart', () => BLD.balloons()], ['Pink House', () => BLD.house(0xffe3ee, 0xff5a8a)], ['Circus Tent', () => BLD.tent()], ['Apple Trees', () => { const b = BLD.trees(0, 0x58b84a); [[-0.5, 1.4, 0.75], [-0.2, 1.0, 0.7], [0.7, 1.0, 0.25], [0.2, 0.7, 1.05]].forEach((p) => b.p.push([G.sph(0.1, 8, 6), 0xe8443e, p])); return b; }], ['Fire Station', () => BLD.shop(0xe8443e, 0xfff5e6, [[G.rbox(0.4, 0.9, 0.4, 0.04), 0xe8443e, [0.55, 1.6, -0.2]], [G.sph(0.14, 10, 8), 0xffd23f, [0.55, 2.12, -0.2]]])],
  ['Ferris Wheel', () => BLD.wheel()], ['Barn', () => BLD.barn()], ['Pine Forest', () => BLD.trees(1, 0x3a9a6a)], ['Toy Factory', () => BLD.factory()], ['Lighthouse', () => BLD.tower(0xfff5e6, 0xe8443e, 1)], ['Orange House', () => BLD.house(0xfff0d9, 0xff7a1a)], ['Castle', () => BLD.castle()], ['Maple Trees', () => BLD.trees(0, 0xff9f43)], ['Flower Shop', () => BLD.shop(0xf0e3ff, 0x8a5cf0, [[G.sph(0.18, 10, 8), 0xff5a8a, [-0.4, 1.3, 0.1]], [G.sph(0.18, 10, 8), 0xffd23f, [0, 1.3, 0.1]], [G.sph(0.18, 10, 8), 0xff8ab0, [0.4, 1.3, 0.1]]])],
  ['Tall Flats', () => BLD.tall(0xffe3c2, 0xd9684a)], ['Rocket', () => BLD.rocket()], ['Purple House', () => BLD.house(0xf0e3ff, 0x8a5cf0)], ['Pet Shop', () => BLD.shop(0xd9ffe9, 0x20b8b0, [[G.sph(0.24, 12, 10), 0x9a6238, [0, 1.4, 0]], [G.sph(0.1, 8, 8), 0x9a6238, [0.2, 1.6, 0]], [G.sph(0.1, 8, 8), 0x9a6238, [-0.2, 1.6, 0]]])], ['Cherry Trees', () => BLD.trees(0, 0xffa6c9)], ['Candy Shop', () => BLD.shop(0xffe3ee, 0x4fd3ff, [[G.sph(0.24, 12, 10), 0xff5a8a, [0, 1.48, 0]], [G.cyl(0.02, 0.02, 0.4, 5), 0xffffff, [0, 1.2, 0]]])], ['Museum', () => BLD.tall(0xe3f2ff, 0x2f7df0)],
];
const SLOT = [[0, 0, 0]]; [[6, 2.95, [0, 3, 1, 4, 2, 5]], [12, 6.65, null, 5], [16, 10.4, null, 7]].forEach(([n, r, ord, step]) => { for (let i = 0; i < n; i++) { const k = ord ? ord[i] : (i * step) % n, a = (k / n) * Math.PI * 2 + (n === 12 ? 0.26 : 0.1); SLOT.push([Math.sin(a) * r, Math.cos(a) * r, a]); } });
const townMat = vmat({ roughness: 0.7 }), spins = [], bobs = [], smokes = [], fxT = new Burst(T, 240, G.ico(0.5, 0)), builtG = [];
function addBuilding(i) {
  const def = TOWN[i][1](), g = new THREE.Group(), m = new THREE.Mesh(bake(def.p), townMat); m.castShadow = m.receiveShadow = true; g.add(m);
  if (def.spin) { const s = new THREE.Mesh(bake(def.spin.p), townMat); s.castShadow = true; s.position.set(...def.spin.at); g.add(s); spins.push([s, def.spin.v]); }
  if (def.bob) { const b = new THREE.Mesh(bake(def.bob.p), townMat); b.castShadow = true; g.add(b); bobs.push(b); }
  if (def.duck) [[0.3, 0.2, 0.5], [-0.4, -0.3, 2.5]].forEach(([x, z, r]) => { const d = makeToy(2); d.scale.setScalar(0.6); d.position.set(x, 0.27, z); d.rotation.y = r; g.add(d); bobs.push(d); });
  if (def.smoke) smokes.push([g, def.smoke]);
  const [x, z, a] = SLOT[i]; g.position.set(x, 0, z); g.rotation.y = a; g.scale.setScalar(i ? 1.12 : 1.2); T.add(g); builtG[i] = g; return g;
}
[[-2.2, 11.2, 1, 0], [3.1, 11.4, 0, 1], [11.5, 1.5, 0.9, 1], [-11.3, -2.6, 1, 0], [6.5, -10.6, 0.8, 1], [-7.2, -9.6, 1.1, 0], [-10.2, 6.4, 0.8, 1], [9.6, 7.4, 1, 0]].forEach(([x, z, s, p]) => { const m = new THREE.Mesh(bake(tree(0, 0, s, p)), townMat); m.castShadow = true; m.position.set(x, 0, z); T.add(m); });
const cars = [0x35c46f, 0xff5a8a, 0x2f7df0].map((c, i) => { const m = makeToy(7); m.material = toyMat.clone(); m.material.color.set(i ? c : 0xffffff); m.scale.setScalar(0.85); T.add(m); return { m, a: i * 2.1, r: i === 2 ? 8.4 : 4.78, v: (i === 1 ? -0.5 : 0.42) * (i === 2 ? 0.6 : 1) }; });
const clouds = []; for (let i = 0; i < 7; i++) { const g = new THREE.Mesh(bake([[G.sph(1, 12, 8), 0xffffff, [0, 0, 0], [0, 0, 0], [1.6, 0.8, 1]], [G.sph(1, 12, 8), 0xffffff, [1.4, -0.1, 0.2], [0, 0, 0], [1.1, 0.6, 0.8]], [G.sph(1, 12, 8), 0xffffff, [-1.3, -0.15, -0.1], [0, 0, 0], [1.0, 0.55, 0.8]]]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); g.scale.setScalar(rand(1.2, 2.2)); g.userData = { o: -1.4 + i * 0.47 + rand(-0.1, 0.1), r: rand(30, 44), y: rand(5, 15) }; T.add(g); clouds.push(g); }
let tAng = 0.6, tR = 30, tLook = new THREE.Vector3(0, 1, 0), tFocus = null, drag = null, spinV = 0.12;
const builtCount = () => Math.min(TOWN.length, save.level);
for (let i = 0; i < builtCount(); i++) addBuilding(i);

// ---------- flow ----------
const ui = { lvl: $('#lvl'), coins: $('#coins'), home: $('#home'), hometop: $('#home-top'), tools: $('#tools'), town: $('#btn-town'), fade: $('#fade'), built: $('#built') };
ui.town.innerHTML = I.home; $('#btn-undo').innerHTML = I.undo; $('#btn-reset').innerHTML = I.redo; soundBtn($('#snd'));
function hudP() {
  ui.lvl.textContent = 'Level ' + save.level; ui.coins.innerHTML = coin + fmt(save.coins);
  const home = state === 'home'; ui.home.hidden = ui.hometop.hidden = !home; ui.tools.hidden = state !== 'play'; ui.town.hidden = state !== 'play';
  if (home) { const n = builtCount(); ui.built.textContent = n >= TOWN.length ? 'Your town is complete! Keep playing for coins.' : `Town: ${n} of ${TOWN.length} built. Next: ${TOWN[n][0]}`; $('#btn-play').textContent = 'Play level ' + save.level; }
  $('#btn-undo').disabled = !moves.length || busy; $('#btn-hint').innerHTML = `Hint <small>${coin}${HINT}</small>`; $('#btn-jar').innerHTML = `+ Jar <small>${coin}${JAR}</small>`; $('#btn-jar').disabled = usedJar;
}
async function fadeTo(fn) { ui.fade.classList.add('on'); await wait(0.3); fn(); S.onResize(); await wait(0.05); ui.fade.classList.remove('on'); }
function play() {
  if (state !== 'home') return; sfx.win();
  fadeTo(() => { scene = P; state = 'play'; const c = save.cur; buildLevel(c && c.level === save.level && !isDone(c.jars) ? c.jars : genLevel(save.level)); if (!save.tip) { save.tip = 1; save.save(); toast('Tap a jar to pick up the top toy. Tap another jar to drop it.', 4500); } });
}
function toTown() { if (busy) return; fadeTo(() => { scene = T; state = 'home'; tFocus = null; hudP(); }); }
async function win() {
  busy = true; state = 'won'; hudP(); const lv = save.level, earn = 10 + lv * 2, idx = lv < TOWN.length ? lv : -1; sfx.win();
  for (const j of jars) fxP.emit({ x: j.g.position.x, y: j.g.position.y + 2, z: 1 }, 14, { colors: CONFETTI, speed: 6, up: 3, life: 1.1, size: 0.16 });
  save.level++; save.coins += earn; save.cur = null; save.save(); await wait(1.1);
  await fadeTo(() => { scene = T; state = 'town'; hudP(); if (idx > 0) { const [x, z] = SLOT[idx]; tFocus = new THREE.Vector3(x, 1, z); } });
  if (idx > 0) {
    await wait(0.5); const g = addBuilding(idx), s = g.scale.x; g.position.y = 14; await tween(0.75, (k) => { g.position.y = lerp(14, 0, k); }, { e: ease.bounce });
    sfx.thud(); chord([523, 659, 784, 1047], 0.3); fxT.emit({ x: g.position.x, y: 0.3, z: g.position.z }, 18, { color: 0xf3e3c3, speed: 3, up: 1, life: 0.6, size: 0.25 }); fxT.emit({ x: g.position.x, y: 2.5, z: g.position.z }, 50, { colors: CONFETTI, speed: 6, up: 4, life: 1.4, size: 0.2 });
    tween(0.4, (k) => g.scale.set(s * (1 + (1 - k) * 0.2), s * (1 - (1 - k) * 0.25), s * (1 + (1 - k) * 0.2)), { e: ease.out }); await wait(0.9);
  }
  const m = modal(`<h2>Level ${lv} done!</h2><div class="stars">${I.star}${I.star}${I.star}</div>${idx > 0 ? `<p class="new">New in town: ${TOWN[idx][0]}</p>` : '<p class="new">Your town is complete!</p>'}<p>${coin} +${earn} coins · ${moveN} moves</p><div class="row"><button class="btn big green" id="next">Next level</button></div><div class="row"><button class="btn alt" id="look">Look at my town</button></div>`);
  $('#next', m).onclick = () => { m.close(); state = 'home'; busy = false; play(); }; $('#look', m).onclick = () => { m.close(); state = 'home'; busy = false; tFocus = null; hudP(); };
}
$('#btn-play').onclick = play; ui.town.onclick = toTown;
$('#btn-undo').onclick = () => { if (busy || !moves.length) return; deselect(); const [a, b] = moves.pop(); move(b, a, true); };
$('#btn-reset').onclick = () => { if (busy) return; sfx.tap(); save.cur = null; buildLevel(genLevel(save.level)); persist(); };
$('#btn-hint').onclick = () => {
  if (busy) return; if (save.coins < HINT) { sfx.bad(); toast('Not enough coins. Finish levels to earn more.'); return; }
  deselect(); if (!plan || !plan.m.length) { const path = solve(snapshot(), 40000); plan = path && path.length ? { m: path } : null; } if (!plan) { toast('No easy way from here. Try Undo or add a jar.'); return; }
  save.coins -= HINT; save.save(); hint = plan.m[0]; beep(880, 0.15, 'triangle', 0.1); hudP();
};
$('#btn-jar').onclick = () => { if (busy || usedJar) return; if (save.coins < JAR) { sfx.bad(); toast('Not enough coins. Finish levels to earn more.'); return; } save.coins -= JAR; usedJar = true; plan = null; deselect(); const j = makeJar([]); jars.push(j); j.g.position.set(0, 8, 0); if (jars.length > perRow * Math.ceil((jars.length - 1) / perRow) && camera.aspect < 0.8 && jars.length > 12) perRow++; layout(true); sfx.win(); persist(); hudP(); };
S.canvas.addEventListener('pointerdown', (e) => {
  if (scene === T) { drag = { x: e.clientX, a: tAng }; return; }
  let best = -1, bd = 1e9; const v = new THREE.Vector3();
  jars.forEach((j, i) => { const a = toScreen(v.copy(j.g.position).setY(j.g.position.y + 2), camera), b = toScreen(v.copy(j.g.position).setY(j.g.position.y + 5), camera), top = toScreen(v.copy(j.g.position).setX(j.g.position.x + SPX / 2), camera); const hw = Math.abs(top.x - toScreen(v.copy(j.g.position), camera).x), hh = Math.abs(a.y - b.y); const dx = Math.abs(e.clientX - a.x), dy = Math.abs(e.clientY - a.y); if (dx < hw && dy < hh && dx + dy * 0.3 < bd) { bd = dx + dy * 0.3; best = i; } });
  if (best >= 0) tapJar(best);
});
addEventListener('pointermove', (e) => { if (drag) { tAng = drag.a - (e.clientX - drag.x) * 0.008; spinV = 0; tFocus = null; } });
addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
S.onResize = () => { if (scene === P && jars.length) layout(false); };

const tv = new THREE.Vector3(), cl = new THREE.Vector3(0, 1, 0);
function frame(dt, t) {
  if (scene === P) {
    camera.position.set(pcam.c.x, pcam.c.y + 1.2, pcam.d); camera.lookAt(pcam.c);
    jars.forEach((j, ji) => j.toys.forEach((m, i) => { if (sel === ji && i === j.toys.length - 1 && !busy) { m.rotation.y += dt * 2.2; m.position.y = 4.45 + Math.sin(t * 5) * 0.08; } else if (!j.done) m.rotation.z = Math.sin(t * 1.5 + ji + i) * 0.03; }));
    hl.visible = hl2.visible = !!hint && !busy; if (hint) { const s = 1 + Math.sin(t * 6) * 0.08; hl.position.copy(jars[hint[0]].g.position).setY(jars[hint[0]].g.position.y + 3.75); hl2.position.copy(jars[hint[1]].g.position).setY(jars[hint[1]].g.position.y + 3.75); hl.scale.setScalar(s); hl2.scale.setScalar(2 - s); }
    fxP.update(dt);
  } else {
    if (!drag) { spinV = damp(spinV, tFocus ? 0.05 : 0.12, 1, dt); tAng += spinV * dt; }
    const n = builtCount(), fr = tFocus ? 7.5 : n < 7 ? 6.8 : n < 19 ? 10.5 : 14.5, th = Math.tan((40 * Math.PI) / 360), need = Math.max(fr / (th * camera.aspect), (fr * 0.72) / th) * 0.95;
    tR = damp(tR, need, 2.5, dt); tLook.lerp(tFocus || cl, 1 - Math.exp(-3 * dt));
    camera.position.set(tLook.x + Math.sin(tAng) * tR * 0.82, 1 + tR * 0.5, tLook.z + Math.cos(tAng) * tR * 0.82); camera.lookAt(tLook);
    TL.sun.position.set(tLook.x + 14, 22, tLook.z + 10); TL.sun.target.position.copy(tLook);
    spins.forEach(([s, v]) => { s.rotation.z += v * dt; }); bobs.forEach((b, i) => { b.position.y = (b.userData.t === 2 ? 0.27 : 0) + Math.sin(t * 1.8 + i * 1.3) * 0.05; if (b.userData.t !== 2) b.rotation.z = Math.sin(t * 1.2 + i) * 0.05; });
    cars.forEach((c) => { c.a += c.v * dt; c.m.position.set(Math.sin(c.a) * c.r, 0.3, Math.cos(c.a) * c.r); c.m.rotation.y = c.a + (c.v > 0 ? 0 : Math.PI); c.m.visible = c.r < 6 || n > 7; });
    clouds.forEach((c) => { const u = c.userData; u.o += dt * 0.008; if (u.o > 1.5) u.o = -1.5; const a = tAng + Math.PI + u.o; c.position.set(Math.sin(a) * u.r, u.y, Math.cos(a) * u.r); c.rotation.y = a; });
    if (smokes.length && Math.random() < dt * 5) for (const [g, p] of smokes) { g.localToWorld(tv.set(...p)); fxT.emit(tv, 1, { color: 0xffffff, speed: 0.3, up: 1.2, life: 1.6, size: 0.3, g: -0.6 }); }
    fxT.update(dt);
  }
  S.renderer.render(scene, camera);
}
boot(() => { hudP(); loop(frame); });
window.__g = { save, get jars() { return jars; }, get state() { return state; }, get busy() { return busy; }, tapJar, solve, snapshot, genLevel, play, get sel() { return sel; } };
