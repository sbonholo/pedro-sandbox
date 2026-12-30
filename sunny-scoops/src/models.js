// Things you build or carry: palm trees, the cart, the shop, the house, stalls, cones and speech bubbles.
import * as THREE from 'three';
import {Batch, G, M, MAT, TAU, canvasTex, matOf, lerp, clamp} from './util.js';
import {FL, FLAVORS} from './data.js';

export const WOOD = '#b9834d', WOOD2 = '#a06c3c', WOOD3 = '#8a5a30', CREAM = '#fff4dc', WHITE = '#ffffff';
// windows and lamps share one material so they all light up at night together
export const glowMat = new THREE.MeshBasicMaterial({color: '#6f8fa8'});
export const lampMat = new THREE.MeshBasicMaterial({color: '#d8d2c0'});

// ---------- a roof with a ridge ----------
export function prism(w, h, d) {
  const x = w / 2, z = d / 2, v = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-x, h, 0], [x, h, 0]];
  const f = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]], p = [];
  for (const t of f) for (const i of t) p.push(...v[i]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const PY = new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4); // a pyramid with a 1 x 1 base

// ---------- palm tree ----------
let frondG;
function frond() {
  if (frondG) return frondG;
  const p = [], N = 6, L = 3.3;
  const at = i => { const t = i / N; return [0.5 * Math.sin(Math.PI * (0.12 + 0.88 * t)) * (1 - t * 0.55), 0.9 * t - 1.75 * t * t, L * t]; };
  for (let i = 0; i < N; i++) {
    const [w0, y0, z0] = at(i), [w1, y1, z1] = at(i + 1);
    for (const s of [-1, 1]) { p.push(0, y0 + 0.14, z0, s * w0, y0, z0, s * w1, y1, z1, 0, y0 + 0.14, z0, s * w1, y1, z1, 0, y1 + 0.14, z1); }
  }
  frondG = new THREE.BufferGeometry(); frondG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); frondG.computeVertexNormals(); return frondG;
}
export function palmBatch(r, h = 6 + r() * 2.5) {
  const b = new Batch(), bend = (r() - 0.5) * 2.2, dir = r() * TAU, N = 7, sx = Math.sin(dir), sz = Math.cos(dir);
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, off = bend * t * t, rad = lerp(0.56, 0.3, t) * (i === 0 ? 1.25 : 1);
    b.add(G.cyl8, i % 2 ? '#a5794a' : '#916638', M(sx * off, h * t, sz * off, Math.atan(2 * bend * t / h), dir, 0, rad, h / N * 1.08, rad));
  }
  const tx = sx * bend, tz = sz * bend, n = 8 + (r() * 3 | 0);
  for (let i = 0; i < n; i++) b.add(frond(), ['#3fa34d', '#57b955', '#2f8f45', '#6cc35f'][i % 4], M(tx, h - 0.1, tz, -0.25 + r() * 0.5, i / n * TAU + r() * 0.4, 0, 0.95 + r() * 0.35));
  for (let i = 0; i < 3; i++) b.add(G.sph8, '#6b4a2a', M(tx + Math.sin(i * 2.1) * 0.3, h - 0.38, tz + Math.cos(i * 2.1) * 0.3, 0, 0, 0, 0.36));
  b.add(G.sph8, '#57b955', M(tx, h - 0.05, tz, 0, 0, 0, 0.7, 0.5, 0.7));
  return b;
}
export const stumpGeo = (() => { const b = new Batch(); b.add(G.cyl8, '#916638', M(0, 0.2, 0, 0, 0, 0, 0.7, 0.4, 0.7)); b.add(G.cyl8, '#e2c48d', M(0, 0.405, 0, 0, 0, 0, 0.6, 0.02, 0.6)); return b.geo(); })();

// ---------- cone drawing (for bubbles, buttons and the order card) ----------
function scoopFill(ctx, f, x, y, r) {
  if (f.rainbow) { const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); ['#ff5c6c', '#ffb02e', '#ffe14d', '#5fd16a', '#4aa3ff', '#a06bff'].forEach((c, i) => g.addColorStop(i / 5, c)); return g; }
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05); g.addColorStop(0, shade(f.col, 0.16)); g.addColorStop(0.6, f.col); g.addColorStop(1, shade(f.col, -0.16)); return g;
}
export function shade(hex, a) { const c = new THREE.Color(hex), w = a > 0 ? 1 : 0, k = Math.abs(a); return '#' + new THREE.Color(lerp(c.r, w, k), lerp(c.g, w, k), lerp(c.b, w, k)).getHexString(); }
// draws a cone whose bottom tip is at (cx, by); s is the scoop radius
export function drawCone(ctx, cx, by, s, scoops, top, waffle = 0, ghost = false) {
  const cw = s * 0.92, ch = s * 2.3, ty = by - ch;
  ctx.save(); ctx.globalAlpha = ghost ? 0.3 : 1; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(cx - cw, ty); ctx.lineTo(cx + cw, ty); ctx.lineTo(cx, by); ctx.closePath();
  ctx.fillStyle = waffle === 2 ? '#c47a35' : '#e2a85a'; ctx.fill();
  ctx.save(); ctx.clip(); ctx.strokeStyle = waffle ? 'rgba(120,60,10,.55)' : 'rgba(150,90,30,.38)'; ctx.lineWidth = Math.max(1, s * 0.07);
  for (let i = -6; i < 8; i++) { ctx.beginPath(); ctx.moveTo(cx + i * s * 0.42, ty); ctx.lineTo(cx + i * s * 0.42 - ch * 0.55, by); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + i * s * 0.42, ty); ctx.lineTo(cx + i * s * 0.42 + ch * 0.55, by); ctx.stroke(); }
  if (waffle === 2) { ctx.fillStyle = '#5a341c'; ctx.fillRect(cx - cw, ty, cw * 2, ch * 0.3); }
  ctx.restore();
  const step = s * 1.22; let y = ty - s * 0.55;
  scoops.forEach((id, i) => {
    const f = FL[id]; if (!f) return;
    ctx.fillStyle = scoopFill(ctx, f, cx, y, s); ctx.beginPath(); ctx.arc(cx, y, s, 0, TAU); ctx.fill();
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(cx + k * s * 0.42, y + s * 0.72, s * 0.3, 0, TAU); ctx.fill(); }
    if (f.speck) { ctx.fillStyle = f.speck; for (let k = 0; k < 9; k++) { const a = k * 2.4 + i, d = s * (0.25 + (k * 0.37) % 0.55); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, s * 0.075, 0, TAU); ctx.fill(); } }
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(cx - s * 0.38, y - s * 0.42, s * 0.26, s * 0.15, -0.6, 0, TAU); ctx.fill();
    y -= step;
  });
  if (top && scoops.length) {
    const yy = y + step;
    if (top === 'sau') { ctx.fillStyle = '#5a2f17'; ctx.beginPath(); ctx.arc(cx, yy, s * 1.02, Math.PI * 1.08, Math.PI * 1.92); ctx.quadraticCurveTo(cx + s * 0.6, yy - s * 0.05, cx + s * 0.45, yy + s * 0.25); ctx.quadraticCurveTo(cx + s * 0.25, yy - s * 0.1, cx, yy + s * 0.1); ctx.quadraticCurveTo(cx - s * 0.3, yy - s * 0.15, cx - s * 0.5, yy + s * 0.35); ctx.quadraticCurveTo(cx - s * 0.7, yy - s * 0.05, cx - s * 0.97, yy - s * 0.25); ctx.fill(); }
    if (top === 'spr') { const cs = ['#ff3b6b', '#ffd23b', '#3bc4ff', '#5fd16a', '#ffffff', '#a06bff']; for (let k = 0; k < 14; k++) { const a = Math.PI + (k + 0.5) / 14 * Math.PI, d = s * (0.3 + (k * 0.53) % 0.6); ctx.save(); ctx.translate(cx + Math.cos(a) * d, yy + Math.sin(a) * d); ctx.rotate(k * 1.3); ctx.fillStyle = cs[k % 6]; ctx.fillRect(-s * 0.13, -s * 0.045, s * 0.26, s * 0.09); ctx.restore(); } }
    if (top === 'che') { ctx.strokeStyle = '#3d7a2a'; ctx.lineWidth = Math.max(1.5, s * 0.09); ctx.beginPath(); ctx.moveTo(cx, yy - s * 1.05); ctx.quadraticCurveTo(cx + s * 0.1, yy - s * 1.7, cx + s * 0.5, yy - s * 1.8); ctx.stroke(); ctx.fillStyle = '#e0243c'; ctx.beginPath(); ctx.arc(cx, yy - s * 1.05, s * 0.36, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(cx - s * 0.12, yy - s * 1.17, s * 0.09, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}
export const coneHeight = (s, n) => s * 2.3 + s * 0.55 + Math.max(0, n - 1) * s * 1.22 + s * 1.9;

// ---------- cone you can hold ----------
export function coneMesh(scoops, top) {
  const b = new Batch();
  b.add(G.cone, '#e2a85a', M(0, 0, 0, Math.PI, 0, 0, 0.17, 0.34, 0.17));
  scoops.forEach((id, i) => b.add(G.sph8, FL[id] ? FL[id].col : '#fff', M(0, 0.22 + i * 0.15, 0, 0, i, 0, 0.21)));
  const y = 0.22 + (scoops.length - 1) * 0.15;
  if (top === 'che') b.add(G.sph8, '#e0243c', M(0, y + 0.13, 0, 0, 0, 0, 0.09));
  if (top === 'sau') b.add(G.half, '#5a2f17', M(0, y + 0.01, 0, 0, 0, 0, 0.225));
  if (top === 'spr') for (let k = 0; k < 8; k++) b.add(G.box, ['#ff3b6b', '#ffd23b', '#3bc4ff', '#5fd16a'][k % 4], M(Math.sin(k * 2.4) * 0.07, y + 0.085 - (k % 3) * 0.012, Math.cos(k * 2.4) * 0.07, k, k * 2, 0, 0.045, 0.014, 0.014));
  const m = new THREE.Mesh(b.geo(), MAT.vc); m.castShadow = true; return m;
}

// ---------- speech bubble above a customer ----------
export function makeBubble() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthTest: true, fog: false, transparent: true})); sp.center.set(0.5, 0); sp.scale.set(1.25, 1.875, 1); sp.renderOrder = 5;
  const ctx = c.getContext('2d');
  sp.userData.draw = (order, waffle, pat = 1, hot = false) => {
    ctx.clearRect(0, 0, 128, 192); const n = order.scoops.length, bh = 160;
    ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = hot ? '#ff5c8a' : '#4a2c1a'; ctx.lineWidth = hot ? 7 : 5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.roundRect(8, 6, 112, bh, 30); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48, bh + 3); ctx.lineTo(64, 188); ctx.lineTo(80, bh + 3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(46, bh - 6, 36, 10);
    const s = Math.min(22, 122 / (4.3 + n * 1.22));
    drawCone(ctx, 64, bh - 14, s, order.scoops, order.top, waffle);
    if (pat < 1) { ctx.fillStyle = '#eadfca'; ctx.fillRect(22, 14, 84, 7); ctx.fillStyle = pat > 0.5 ? '#2ec4a6' : pat > 0.25 ? '#ffb02e' : '#ff5c5c'; ctx.fillRect(22, 14, 84 * clamp(pat, 0, 1), 7); }
    tex.needsUpdate = true;
  };
  return sp;
}

// ---------- sign board with words ----------
export function signTex(text, bg = '#ff5c8a', fg = '#ffffff', w = 512, h = 128, sub) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill(); c.strokeStyle = '#fff4dc'; c.lineWidth = 8; c.stroke();
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = h * (sub ? 0.42 : 0.56);
    c.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`; while (c.measureText(text).width > w - 50 && fs > 12) { fs -= 2; c.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`; }
    c.fillText(text, w / 2, sub ? h * 0.37 : h * 0.54);
    if (sub) { c.font = `700 ${h * 0.24}px "Baloo 2", system-ui, sans-serif`; c.fillText(sub, w / 2, h * 0.74); }
  });
}
export function signMesh(text, w, h, bg, fg, sub) {
  const m = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({map: signTex(text, bg, fg, 512, Math.round(512 * h / w), sub), transparent: true})); m.scale.set(w, h, 1); return m;
}
// striped cloth roof made of slats
function awning(b, x, y, z, w, d, col, n = 8, tilt = 0.32) {
  for (let i = 0; i < n; i++) b.add(G.box, i % 2 ? WHITE : col, M(x - w / 2 + (i + 0.5) * w / n, y, z, tilt, 0, 0, w / n * 1.01, 0.06, d));
  for (let i = 0; i < n; i++) b.add(G.cyl8, i % 2 ? WHITE : col, M(x - w / 2 + (i + 0.5) * w / n, y - Math.sin(tilt) * d / 2 - 0.1, z + Math.cos(tilt) * d / 2, 0, 0, Math.PI / 2, 0.3, w / n * 1.01, 0.08));
}

// ---------- market stall ----------
export function stallBatch(kind, col) {
  const b = new Batch();
  b.add(G.box, WOOD, M(0, 0.55, 0.9, 0, 0, 0, 4.4, 1.1, 0.9)); b.add(G.box, CREAM, M(0, 1.13, 0.9, 0, 0, 0, 4.6, 0.08, 1.1));
  for (let i = 0; i < 9; i++) b.add(G.box, i % 2 ? WHITE : col, M(-2.2 + (i + 0.5) * 4.4 / 9, 0.55, 1.36, 0, 0, 0, 4.4 / 9, 1.0, 0.03));
  for (const [x, z] of [[-2.2, 1.3], [2.2, 1.3], [-2.2, -1.3], [2.2, -1.3]]) b.add(G.cyl8, WOOD3, M(x, 1.6, z, 0, 0, 0, 0.16, 3.2, 0.16));
  b.add(G.box, WOOD2, M(0, 1.5, -1.35, 0, 0, 0, 4.4, 3.0, 0.12)); b.add(G.box, WOOD, M(0, 3.2, 0, 0, 0, 0, 4.7, 0.1, 2.9));
  awning(b, 0, 3.0, 1.9, 4.9, 1.6, col, 9);
  b.add(G.box, WOOD, M(0, 1.5, -1.15, 0, 0, 0, 4.2, 0.07, 0.45)); b.add(G.box, WOOD, M(0, 2.2, -1.15, 0, 0, 0, 4.2, 0.07, 0.45));
  if (kind === 'ice') {
    FLAVORS.slice(0, 8).forEach((f, i) => { b.add(G.cyl, WHITE, M(-1.75 + i * 0.5, 1.72, -1.12, 0, 0, 0, 0.4, 0.36, 0.4)); b.add(G.cyl, f.col, M(-1.75 + i * 0.5, 1.91, -1.12, 0, 0, 0, 0.36, 0.04, 0.36)); });
    for (let i = 0; i < 5; i++) { b.add(G.cone, '#e2a85a', M(-1.6 + i * 0.3, 2.45, -1.12, Math.PI, 0, 0, 0.2, 0.42, 0.2)); }
    for (let i = 0; i < 4; i++) { b.add(G.cyl, WHITE, M(-1.5 + i * 0.95, 1.33, 0.9, 0, 0, 0, 0.5, 0.3, 0.5)); b.add(G.sph8, FLAVORS[i].col, M(-1.5 + i * 0.95, 1.5, 0.9, 0, 0, 0, 0.46, 0.3, 0.46)); }
    b.add(G.cone, '#e2a85a', M(1.9, 3.75, 0.6, Math.PI, 0, 0, 0.6, 1.1, 0.6)); b.add(G.sph, '#ff8fb3', M(1.9, 4.5, 0.6, 0, 0, 0, 0.72)); b.add(G.sph, '#fff1c4', M(1.9, 4.98, 0.6, 0, 0, 0, 0.6)); b.add(G.sph8, '#e0243c', M(1.9, 5.36, 0.6, 0, 0, 0, 0.2));
  } else if (kind === 'tool') {
    for (let i = 0; i < 3; i++) { b.add(G.torus, '#2b2b30', M(-1.5 + i * 0.75, 1.9, -1.2, 0, 0, 0, 0.62)); b.add(G.cyl8, WOOD, M(-1.5 + i * 0.75, 1.9, -1.2, Math.PI / 2, 0, 0, 0.14, 0.1, 0.14)); }
    b.add(G.box, '#e2483d', M(1.2, 1.72, -1.12, 0, 0, 0, 0.8, 0.36, 0.36)); b.add(G.box, '#4aa3ff', M(0.35, 2.5, -1.12, 0, 0, 0, 0.6, 0.5, 0.36)); b.add(G.box, '#ffc93c', M(1.3, 2.42, -1.12, 0, 0, 0, 0.5, 0.34, 0.34));
    b.add(G.cyl8, WOOD3, M(-0.6, 2.62, -1.15, 0, 0, 1.2, 0.07, 1.1, 0.07)); b.add(G.box, '#aeb6bd', M(-1.05, 2.82, -1.15, 0, 0, 1.2, 0.3, 0.2, 0.05));
    b.add(G.box, '#f4f1ea', M(-1.2, 1.4, 0.9, 0, 0.3, 0, 0.9, 0.46, 0.6)); b.add(G.box, '#4aa3ff', M(-1.2, 1.66, 0.9, 0, 0.3, 0, 0.94, 0.08, 0.64));
    b.add(G.cyl8, '#c9a24a', M(1.1, 1.75, 0.9, 0, 0, 0.5, 0.04, 1.3, 0.04)); b.add(G.box, '#e2483d', M(0.3, 1.26, 0.9, 0, -0.2, 0, 0.6, 0.2, 0.3));
  } else {
    for (let i = 0; i < 4; i++) { b.add(G.box, WOOD3, M(-1.6 + i * 1.07, 1.3, 0.9, 0, 0, 0, 0.9, 0.28, 0.7)); for (let k = 0; k < 5; k++) b.add(G.sph8, i === 0 ? '#ff8a3d' : i === 1 ? '#9fc4d6' : i === 2 ? '#ffd23b' : '#e8695a', M(-1.6 + i * 1.07 - 0.26 + (k % 3) * 0.26, 1.5 + (k > 2 ? 0.1 : 0), 0.78 + (k % 2) * 0.26, 0, k, 0, i === 1 || i === 3 ? 0.34 : 0.26, 0.2, 0.2)); }
    for (let i = 0; i < 5; i++) b.add(G.sph8, ['#6b4a2a', '#31c46b', '#ffd23b'][i % 3], M(-1.6 + i * 0.8, 1.7, -1.12, 0, 0, 0, 0.34)); for (let i = 0; i < 4; i++) b.add(G.cyl8, '#19b3c9', M(-1.4 + i * 0.9, 2.42, -1.12, 0, 0, 0, 0.2, 0.36, 0.2));
  }
  b.add(G.box, WOOD3, M(2.9, 0.4, 0.4, 0, 0.3, 0, 0.8, 0.8, 0.8)); b.add(G.cyl8, WOOD2, M(-2.95, 0.5, 0.5, 0, 0, 0, 0.75, 1.0, 0.75));
  return b;
}

// ---------- the ice cream cart ----------
export function makeCart() {
  const g = new THREE.Group(), paint = new THREE.MeshLambertMaterial({color: '#ff5c8a'}), white = matOf(WHITE), wood = matOf(WOOD), dark = matOf('#3a2a20');
  const add = (parent, geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const P = {}; for (const k of ['frame', 'box', 'wheels', 'handle', 'top']) { P[k] = new THREE.Group(); g.add(P[k]); }
  // 1 frame
  add(P.frame, G.box, wood, 0, 0.56, 0, 1.0, 0.09, 1.6); for (const [x, z] of [[-0.46, -0.76], [0.46, -0.76], [-0.46, 0.76], [0.46, 0.76]]) add(P.frame, G.box, wood, x, 0.92, z, 0.08, 0.66, 0.08);
  // 2 painted box
  add(P.box, G.box, paint, 0, 0.92, 0, 0.98, 0.62, 1.58);
  for (const s of [-1, 1]) { add(P.box, G.box, white, s * 0.495, 0.92, 0, 0.02, 0.4, 1.3); for (let i = 0; i < 5; i++) add(P.box, G.box, paint, s * 0.505, 0.92, -0.52 + i * 0.26, 0.012, 0.4, 0.13); }
  add(P.box, G.box, white, 0, 1.245, 0, 1.06, 0.05, 1.66);
  const sign = signMesh('ICE CREAM', 0.9, 0.3, '#fff4dc', '#ff5c8a'); sign.position.set(0, 0.95, 0.8); P.box.add(sign);
  // 3 wheels
  const wheel = (lvl) => { const w = new THREE.Group(); add(w, G.torus, dark, 0, 0, 0, 0.84, 0.84, 1.4, 0, Math.PI / 2, 0); for (let i = 0; i < 4; i++) add(w, G.box, wood, 0, 0, 0, 0.05, 0.8, 0.05, i * Math.PI / 4, 0, 0); add(w, G.cyl8, white, 0, 0, 0, 0.2, 0.16, 0.2, 0, 0, Math.PI / 2); return w; };
  P.wl = [wheel(), wheel()]; P.wl[0].position.set(0.6, 0.45, -0.1); P.wl[1].position.set(-0.6, 0.45, -0.1); P.wheels.add(P.wl[0], P.wl[1]);
  add(P.wheels, G.cyl8, dark, 0, 0.16, 0.66, 0.32, 0.1, 0.32, 0, 0, Math.PI / 2); add(P.wheels, G.box, wood, 0, 0.36, 0.66, 0.06, 0.34, 0.06);
  // 4 handle
  for (const s of [-1, 1]) add(P.handle, G.cyl8, wood, s * 0.4, 1.12, -0.98, 0.06, 0.62, 0.06, -0.9, 0, 0); add(P.handle, G.cyl8, white, 0, 1.31, -1.22, 0.07, 0.96, 0.07, 0, 0, Math.PI / 2);
  // 5 top: tubs, glass, umbrella, bell
  P.tubs = []; for (let i = 0; i < 6; i++) { const m = add(P.top, G.cyl, new THREE.MeshLambertMaterial({color: '#ddd'}), -0.24 + (i % 2) * 0.48, 1.275, -0.42 + (i >> 1) * 0.42, 0.36, 0.03, 0.36); P.tubs.push(m); }
  add(P.top, G.box, new THREE.MeshLambertMaterial({color: '#cfefff', transparent: true, opacity: 0.35}), 0, 1.42, 0.74, 0.98, 0.3, 0.03);
  add(P.top, G.cyl8, white, 0, 2.1, 0.02, 0.06, 1.7, 0.06);
  P.umb = new THREE.Group(); P.umb.position.set(0, 2.92, 0.02); P.top.add(P.umb);
  const ub = new Batch(), seg = 10; for (let i = 0; i < seg; i++) { const g2 = new THREE.ConeGeometry(1.15, 0.5, 1, 1, true, i / seg * TAU, TAU / seg); ub.add(g2, i % 2 ? '#ffffff' : '#ff0000', null); }
  P.canopy = new THREE.Mesh(ub.geo(), new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide})); P.canopy.castShadow = true; P.umb.add(P.canopy);
  P.canopyBase = P.canopy.geometry.attributes.color.array.slice();
  add(P.umb, G.sph8, white, 0, 0.3, 0, 0.14, 0.14, 0.14);
  P.fringe = new THREE.Group(); for (let i = 0; i < seg; i++) add(P.fringe, G.sph8, white, Math.sin((i + 0.5) / seg * TAU) * 1.12, -0.26, Math.cos((i + 0.5) / seg * TAU) * 1.12, 0.14, 0.14, 0.14); P.umb.add(P.fringe);
  P.lights = new THREE.Group(); for (let i = 0; i < seg * 2; i++) add(P.lights, G.sph8, new THREE.MeshBasicMaterial({color: ['#ffd23b', '#ff5c8a', '#3bc4ff', '#5fd16a'][i % 4]}), Math.sin(i / seg * Math.PI) * 1.17, -0.3 - (i % 2) * 0.06, Math.cos(i / seg * Math.PI) * 1.17, 0.09, 0.09, 0.09); P.umb.add(P.lights);
  P.bell = new THREE.Group(); P.bell.position.set(0.46, 1.6, -0.78); add(P.bell, G.cyl8, dark, 0, 0.12, 0, 0.03, 0.5, 0.03); add(P.bell, G.half, matOf('#f0b429'), 0, -0.02, 0.1, 0.24, 0.3, 0.24); add(P.bell, G.sph8, matOf('#c98a1a'), 0, -0.04, 0.1, 0.07, 0.07, 0.07); add(P.bell, G.cyl8, dark, 0, 0.3, 0.05, 0.025, 0.14, 0.025, Math.PI / 2, 0, 0); P.top.add(P.bell);
  P.cool = [add(P.top, G.box, white, 0, 0.75, 0.0, 1.14, 0.3, 0.9), add(P.top, G.box, matOf('#aeb6bd'), 0, 1.0, -0.84, 0.7, 0.4, 0.1), add(P.top, G.box, matOf('#f0b429'), 0, 1.26, 0, 1.1, 0.025, 1.7)];
  P.topper = new THREE.Group(); P.topper.position.set(0, 3.25, 0.02); P.top.add(P.topper);
  let col = '#ff5c8a';
  const api = {
    g, P, wheelSpin: 0,
    setStage(n) { P.frame.visible = n >= 1; P.box.visible = n >= 2; P.wheels.visible = n >= 3; P.handle.visible = n >= 4; P.top.visible = n >= 5; },
    setColor(hex) { col = hex; paint.color.set(hex); const c = new THREE.Color(hex), a = P.canopy.geometry.attributes.color, base = P.canopyBase; for (let i = 0; i < a.count; i++) { const red = base[i * 3 + 1] < 0.5; a.setXYZ(i, red ? c.r : 1, red ? c.g : 1, red ? c.b : 1); } a.needsUpdate = true; sign.material.map.dispose(); sign.material.map = signTex('ICE CREAM', '#fff4dc', hex, 512, 171); },
    setUp(up) {
      const s = 1 + up.umb * 0.14; P.umb.scale.set(s, 1, s); P.fringe.visible = up.umb >= 1; P.lights.visible = up.umb >= 3;
      P.bell.scale.setScalar(1 + up.bell * 0.22);
      P.cool.forEach((m, i) => m.visible = up.cooler > i);
      P.wl.forEach(w => { w.children[0].material = up.wheels >= 1 ? matOf('#22242a') : dark; w.children[5].material = up.wheels >= 3 ? matOf('#f0b429') : up.wheels >= 2 ? matOf('#cfd6dc') : white; for (let i = 1; i < 5; i++) w.children[i].material = up.wheels >= 3 ? matOf('#f0b429') : up.wheels >= 2 ? matOf('#cfd6dc') : wood; w.scale.setScalar(1 + up.wheels * 0.04); });
      P.topper.clear(); const n = 2 + up.scoop, tm = coneMesh(FLAVORS.slice(0, n).map(f => f.id), n >= 4 ? 'che' : null); tm.scale.setScalar(1.5); P.topper.add(tm);
    },
    setStock(stock, flav) { const have = flav.filter(id => stock[id] > 0); P.tubs.forEach((m, i) => { m.material.color.set(have[i] ? FL[have[i]].col : '#d9d3c7'); }); },
    lightsOn(on) { P.lights.children.forEach((m, i) => m.material.color.set(on ? ['#ffd23b', '#ff5c8a', '#3bc4ff', '#5fd16a'][i % 4] : '#b9b3a6')); },
    roll(d) { P.wl[0].rotation.x += d / 0.45; P.wl[1].rotation.x += d / 0.45; },
  };
  api.setStage(0); api.setColor(col); return api;
}

// ---------- beach shop, three sizes. It has a counter on both sides, so it looks good from the sea and from the boardwalk ----------
export function shopGroup(lvl, col = '#ff5c8a') {
  const g = new THREE.Group(), b = new Batch(), W = [0, 5.2, 8, 11][lvl], D = [0, 3.6, 5.0, 6.2][lvl], H = [0, 2.7, 3.1, 3.4][lvl];
  b.add(G.box, '#d9b27c', M(0, 0.12, 0, 0, 0, 0, W + 2.4, 0.24, D + 4.6));
  for (let i = 0; i < Math.round((W + 2.4) / 0.6); i++) b.add(G.box, i % 2 ? '#cfa56e' : '#dcb884', M(-(W + 2.4) / 2 + (i + 0.5) * 0.6, 0.245, 0, 0, 0, 0, 0.56, 0.02, D + 4.6));
  const wall = lvl === 1 ? WOOD : CREAM;
  for (const s of [-1, 1]) { b.add(G.box, wall, M(s * (W / 2 - 0.1), H / 2 + 0.24, 0, 0, 0, 0, 0.2, H, D)); for (const z of [-1, 1]) b.add(G.box, WOOD3, M(s * (W / 2 - 0.1), H / 2 + 0.24, z * (D / 2 - 0.1), 0, 0, 0, 0.24, H, 0.24)); }
  for (const z of [-1, 1]) {
    b.add(G.box, wall, M(0, 0.8, z * (D / 2 - 0.1), 0, 0, 0, W, 1.1, 0.3)); b.add(G.box, WHITE, M(0, 1.38, z * (D / 2 + 0.05), 0, 0, 0, W + 0.2, 0.09, 0.7));
    for (let i = 0; i < Math.round(W / 0.5); i++) b.add(G.box, i % 2 ? WHITE : col, M(-W / 2 + (i + 0.5) * 0.5, 0.8, z * (D / 2 + 0.06), 0, 0, 0, 0.5, 1.0, 0.03));
    b.add(G.box, wall, M(0, H + 0.02, z * (D / 2 - 0.1), 0, 0, 0, W, 0.5, 0.3));
    const a = new Batch(); awning(a, 0, H - 0.1, D / 2 + 0.85, W + 0.5, 1.7, col, Math.round(W / 0.55)); b.merge(a, M(0, 0, 0, 0, z > 0 ? 0 : Math.PI, 0));
    b.add(G.box, '#aeb6bd', M(z * (W / 2 - 0.8), 1.5, z * (D / 2 - 0.1), 0, 0, 0, 0.5, 0.36, 0.4));
    for (let i = 0; i < 4; i++) { b.add(G.cyl, WHITE, M(-z * (W / 2 - 1.1 - i * 0.6), 1.56, z * (D / 2 - 0.1), 0, 0, 0, 0.44, 0.3, 0.44)); b.add(G.sph8, FLAVORS[(i + (z > 0 ? 0 : 4)) % 8].col, M(-z * (W / 2 - 1.1 - i * 0.6), 1.73, z * (D / 2 - 0.1), 0, 0, 0, 0.4, 0.26, 0.4)); }
    const stools = lvl === 1 ? 2 : lvl === 2 ? 4 : 6; for (let i = 0; i < stools; i++) { const x = -(stools - 1) * 0.55 + i * 1.1; b.add(G.cyl8, WOOD3, M(x, 0.55, z * (D / 2 + 1.0), 0, 0, 0, 0.1, 0.6, 0.1)); b.add(G.cyl, i % 2 ? col : WHITE, M(x, 0.87, z * (D / 2 + 1.0), 0, 0, 0, 0.5, 0.1, 0.5)); }
    if (lvl >= 2) for (const s of [-1, 1]) { if (lvl === 2 && z < 0) continue; const x = s * (W / 2 + 0.3), zz = z * (D / 2 + 1.5); b.add(G.cyl, WHITE, M(x, 0.95, zz, 0, 0, 0, 1.3, 0.07, 1.3)); b.add(G.cyl8, WOOD3, M(x, 0.6, zz, 0, 0, 0, 0.12, 0.7, 0.12)); b.add(G.cyl8, WHITE, M(x, 1.9, zz, 0, 0, 0, 0.06, 2.2, 0.06)); for (let k = 0; k < 8; k++) b.add(new THREE.ConeGeometry(1.25, 0.5, 1, 1, true, k / 8 * TAU, TAU / 8), k % 2 ? WHITE : col, M(x, 3.05, zz)); }
  }
  // the freezer island in the middle, with tubs and cones
  b.add(G.box, WHITE, M(0, 0.85, 0, 0, 0, 0, W - 1.6, 1.2, 0.9)); b.add(G.box, '#cfefff', M(0, 1.5, 0, 0, 0, 0, W - 1.7, 0.1, 0.8)); b.add(G.box, WOOD2, M(0, 2.25, 0, 0, 0, 0, W - 1.6, 0.08, 0.6));
  const nt = Math.floor((W - 1.8) / 0.55); for (let i = 0; i < nt; i++) { const f = FLAVORS[i % FLAVORS.length], x = -(nt - 1) * 0.275 + i * 0.55; b.add(G.cyl, f.col, M(x, 1.57, 0, 0, 0, 0, 0.4, 0.06, 0.4)); if (i % 2 === 0) b.add(G.cone, '#e2a85a', M(x, 2.52, 0, Math.PI, 0, 0, 0.2, 0.42, 0.2)); }
  // roof
  if (lvl === 1) { b.add(G.box, WOOD3, M(0, H + 0.34, 0, 0, 0, 0, W + 0.5, 0.12, D + 0.4)); b.add(prism(W + 0.7, 0.9, D + 0.6), '#e8c98a', M(0, H + 0.4, 0)); }
  else { b.add(G.box, WHITE, M(0, H + 0.34, 0, 0, 0, 0, W + 0.6, 0.16, D + 0.5)); b.add(PY, lvl === 3 ? '#19b3c9' : '#2ec4a6', M(0, H + 0.42 + 0.7, 0, 0, 0, 0, W + 0.5, 1.4, D + 0.4)); }
  // the giant cone on top
  const cs = [0, 0.75, 1.5, 2.1][lvl], cy = H + (lvl === 1 ? 1.25 : 1.7);
  b.add(G.cone, '#e2a85a', M(0, cy + cs * 0.6, 0, Math.PI, 0, 0, cs, cs * 1.5, cs)); b.add(G.sph, '#ff8fb3', M(0, cy + cs * 1.55, 0, 0, 0, 0, cs * 1.2)); if (lvl > 1) { b.add(G.sph, '#fff1c4', M(0, cy + cs * 2.3, 0, 0, 0, 0, cs)); b.add(G.sph, '#8fe6bf', M(0, cy + cs * 2.95, 0, 0, 0, 0, cs * 0.82)); b.add(G.sph8, '#e0243c', M(0, cy + cs * 3.45, 0, 0, 0, 0, cs * 0.3)); } else b.add(G.sph8, '#e0243c', M(0, cy + cs * 2.2, 0, 0, 0, 0, cs * 0.34));
  if (lvl === 3) for (const s of [-1, 1]) { b.add(G.cyl8, CREAM, M(s * (W / 2 - 0.6), H + 1.2, 0, 0, 0, 0, 1.2, 2.2, 1.2)); b.add(G.cone, col, M(s * (W / 2 - 0.6), H + 2.9, 0, 0, 0, 0, 1.6, 1.3, 1.6)); b.add(G.cyl8, WHITE, M(s * (W / 2 - 0.6), H + 4.0, 0, 0, 0, 0, 0.04, 1.0, 0.04)); b.add(G.box, '#ffc93c', M(s * (W / 2 - 0.6) + 0.25, H + 4.3, 0, 0, 0, 0, 0.5, 0.3, 0.02)); }
  const mesh = b.mesh(MAT.two); g.add(mesh);
  for (const z of [-1, 1]) { const s = signMesh(['', 'SCOOPS', 'SCOOP PARLOR', 'ICE CREAM PALACE'][lvl], [0, 2.6, 4.6, 6.4][lvl], [0, 0.6, 0.8, 0.95][lvl], col, '#ffffff'); s.position.set(0, H + 0.03, z * (D / 2 + 0.08)); s.rotation.y = z > 0 ? 0 : Math.PI; g.add(s); }
  const win = new Batch(); for (const sx of [-1, 1]) win.add(G.box, WHITE, M(sx * (W / 2 + 0.01), 1.9, 0, 0, 0, 0, 0.04, 0.9, D * 0.45)); g.add(new THREE.Mesh(win.geo(), glowMat));
  if (lvl >= 2) { const lb = new Batch(); for (const z of [-1, 1]) for (let i = 0; i < Math.round(W / 0.45); i++) lb.add(G.sph8, WHITE, M(-W / 2 + (i + 0.5) * 0.45, H - 0.55 - Math.sin((i * 0.45 % 2.7) / 2.7 * Math.PI) * 0.14, z * (D / 2 + 1.72), 0, 0, 0, 0.11)); g.add(new THREE.Mesh(lb.geo(), lampMat)); }
  g.userData = {W, D, H}; return g;
}

// ---------- house, three sizes ----------
export function houseGroup(lvl) {
  const g = new THREE.Group(), b = new Batch(), win = new Batch();
  const window_ = (x, y, z, w = 0.9, h = 0.9, side = false) => { b.add(G.box, WHITE, M(x, y, z, 0, side ? Math.PI / 2 : 0, 0, w + 0.16, h + 0.16, 0.08)); win.add(G.box, WHITE, M(x, y, z, 0, side ? Math.PI / 2 : 0, 0, w, h, 0.1)); b.add(G.box, WHITE, M(x, y, z, 0, side ? Math.PI / 2 : 0, 0, 0.05, h, 0.12)); };
  const door = (x, y, z, c) => { b.add(G.box, WHITE, M(x, y + 1.0, z, 0, 0, 0, 1.1, 2.1, 0.08)); b.add(G.box, c, M(x, y + 0.97, z + 0.02, 0, 0, 0, 0.92, 1.94, 0.1)); b.add(G.sph8, '#f0b429', M(x + 0.32, y + 0.95, z + 0.09, 0, 0, 0, 0.09)); };
  if (lvl === 1) {
    for (const [x, z] of [[-2.3, -1.9], [2.3, -1.9], [-2.3, 1.9], [2.3, 1.9], [-2.3, 3.2], [2.3, 3.2]]) b.add(G.cyl8, WOOD3, M(x, 0.4, z, 0, 0, 0, 0.22, 0.8, 0.22));
    b.add(G.box, WOOD2, M(0, 0.86, 0.65, 0, 0, 0, 5.2, 0.14, 5.6));
    b.add(G.box, WOOD, M(0, 2.2, 0, 0, 0, 0, 4.8, 2.6, 4.0)); for (let i = 0; i < 6; i++) b.add(G.box, WOOD2, M(0, 1.1 + i * 0.44, 2.01, 0, 0, 0, 4.8, 0.03, 0.02));
    b.add(prism(5.6, 1.7, 5.0), '#e8c98a', M(0, 3.5, 0)); b.add(prism(5.7, 0.2, 5.1), '#c9a665', M(0, 3.44, 0));
    door(0.9, 0.93, 2.02, '#19b3c9'); window_(-1.1, 2.35, 2.02);
    for (let i = 0; i < 3; i++) b.add(G.box, WOOD2, M(0.9, 0.2 + i * 0.25, 3.7 + (2 - i) * 0.3, 0, 0, 0, 1.4, 0.1, 0.3));
    for (const x of [-2.3, 2.3]) { b.add(G.cyl8, WOOD3, M(x, 1.4, 3.2, 0, 0, 0, 0.1, 1.0, 0.1)); } b.add(G.cyl8, WOOD3, M(-0.9, 1.85, 3.2, 0, 0, Math.PI / 2, 0.08, 2.8, 0.08));
    b.add(G.box, '#ff5c8a', M(-1.6, 1.1, 2.9, 0, 0.3, 0, 0.7, 0.4, 0.6));
  } else if (lvl === 2) {
    b.add(G.box, '#b9b4a8', M(0, 0.2, 0.8, 0, 0, 0, 8, 0.4, 8));
    b.add(G.box, '#fdf6e3', M(0, 2.9, 0, 0, 0, 0, 7, 5.0, 5.4)); b.add(prism(7.8, 2.2, 6.2), '#3f7fd6', M(0, 5.4, 0)); b.add(G.box, '#c0503a', M(2.2, 6.6, -1, 0, 0, 0, 0.7, 1.8, 0.7));
    door(0, 0.4, 2.72, '#e2483d'); for (const x of [-2.2, 2.2]) { window_(x, 1.9, 2.72, 1.1, 1.1); window_(x, 4.2, 2.72, 1.1, 1.0); } window_(0, 4.2, 2.72, 0.9, 1.0);
    for (const s of [-1, 1]) { window_(s * 3.52, 1.9, 0, 1.1, 1.1, true); window_(s * 3.52, 4.2, 0, 1.1, 1.0, true); }
    b.add(G.box, WOOD2, M(0, 0.48, 3.9, 0, 0, 0, 7.4, 0.16, 2.4)); b.add(G.box, '#3f7fd6', M(0, 3.0, 3.9, 0.12, 0, 0, 7.6, 0.1, 2.6));
    for (const x of [-3.5, -1.2, 1.2, 3.5]) b.add(G.cyl8, WHITE, M(x, 1.75, 4.95, 0, 0, 0, 0.16, 2.4, 0.16));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add(G.box, WHITE, M(s * (1.4 + i * 0.5), 0.95, 5.0, 0, 0, 0, 0.08, 0.8, 0.08));
    for (const s of [-1, 1]) b.add(G.box, WHITE, M(s * 2.4, 1.35, 5.0, 0, 0, 0, 2.3, 0.08, 0.1));
    for (let i = 0; i < 14; i++) { const x = -6.2 + i * 0.95; if (Math.abs(x) > 1) { b.add(G.box, WHITE, M(x, 0.55, 7.3, 0, 0, 0, 0.14, 1.0, 0.08)); b.add(G.sph8, ['#ff5c8a', '#ffc93c', '#a06bff', '#ff8a3d'][i % 4], M(x + 0.4, 0.42, 6.7, 0, 0, 0, 0.36)); b.add(G.sph8, '#3fa34d', M(x + 0.4, 0.2, 6.7, 0, 0, 0, 0.5, 0.3, 0.5)); } }
    b.add(G.box, WHITE, M(-3.5, 0.9, 7.3, 0, 0, 0, 5.2, 0.08, 0.06)); b.add(G.box, WHITE, M(3.5, 0.9, 7.3, 0, 0, 0, 5.2, 0.08, 0.06));
  } else {
    b.add(G.box, '#e9e2d0', M(0, 0.25, 1.5, 0, 0, 0, 15, 0.5, 13));
    b.add(G.box, '#fffaf0', M(-2.5, 3.2, -1.5, 0, 0, 0, 8, 5.4, 6)); b.add(PY, '#d9633f', M(-2.5, 6.9, -1.5, 0, 0, 0, 9, 2.0, 7));
    b.add(G.box, '#fffaf0', M(4, 2.1, -0.5, 0, 0, 0, 6, 3.2, 7)); b.add(G.box, '#fdf0d8', M(4, 3.8, -0.5, 0, 0, 0, 6.4, 0.2, 7.4));
    for (let i = 0; i < 9; i++) b.add(G.box, WHITE, M(1.3 + i * 0.68, 4.3, 3.1, 0, 0, 0, 0.08, 0.8, 0.08)); b.add(G.box, WHITE, M(4, 4.72, 3.1, 0, 0, 0, 5.6, 0.08, 0.1));
    b.add(G.cyl8, WHITE, M(4, 5.2, -1, 0, 0, 0, 0.06, 2.6, 0.06)); for (let k = 0; k < 8; k++) b.add(new THREE.ConeGeometry(1.6, 0.6, 1, 1, true, k / 8 * TAU, TAU / 8), k % 2 ? WHITE : '#ff5c8a', M(4, 6.5, -1));
    door(-2.5, 0.5, 1.52, '#19b3c9'); for (const x of [-5, 0]) { window_(x, 2.0, 1.52, 1.3, 1.3); window_(x, 4.5, 1.52, 1.3, 1.2); } window_(-2.5, 4.5, 1.52, 1.1, 1.2);
    window_(4, 2.2, 3.02, 3.6, 2.0); window_(7.02, 2.2, -0.5, 2.4, 1.6, true); window_(-6.52, 2.0, -1.5, 1.4, 1.3, true); window_(-6.52, 4.5, -1.5, 1.4, 1.2, true);
    b.add(G.box, '#fdf0d8', M(-2.5, 3.1, 2.6, 0.08, 0, 0, 5, 0.12, 2.2)); for (const x of [-4.8, -0.2]) b.add(G.cyl8, WHITE, M(x, 1.8, 3.5, 0, 0, 0, 0.2, 2.6, 0.2));
    b.add(G.box, WHITE, M(1.5, 0.52, 6.0, 0, 0, 0, 7.4, 0.06, 4.4)); b.add(G.box, '#3fc6e8', M(1.5, 0.54, 6.0, 0, 0, 0, 6.8, 0.06, 3.8));
    for (const x of [-4.6, -3.4]) { b.add(G.box, WHITE, M(x, 0.75, 6, -0.25, 0, 0, 0.7, 0.08, 1.9)); b.add(G.box, '#ffc93c', M(x, 0.82, 6, -0.25, 0, 0, 0.6, 0.06, 1.7)); }
    b.merge(palmBatch(() => 0.4, 5), M(6.3, 0.5, 6.5)); b.merge(palmBatch(() => 0.7, 6), M(-6.3, 0.5, 5.2));
  }
  const mesh = b.mesh(MAT.two); g.add(mesh); g.add(new THREE.Mesh(win.geo(), glowMat));
  g.userData = [null, {W: 5.4, D: 6.6, z: 0.65, door: [0.9, 4.6]}, {W: 8.2, D: 9, z: 1.2, door: [0, 6.2]}, {W: 15, D: 9, z: -0.5, door: [-2.5, 4.4]}][lvl];
  return g;
}

// building site: posts, rope and a pile of planks that grows as you bring wood
export function siteGroup(w, d) {
  const g = new THREE.Group(), b = new Batch();
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) { b.add(G.cyl8, WOOD3, M(x, 0.5, z, 0, 0, 0, 0.14, 1.0, 0.14)); b.add(G.sph8, '#ff5c8a', M(x, 1.05, z, 0, 0, 0, 0.2)); }
  for (const s of [-1, 1]) { b.add(G.box, '#fff4dc', M(0, 0.85, s * d / 2, 0, 0, 0, w, 0.04, 0.04)); b.add(G.box, '#fff4dc', M(s * w / 2, 0.85, 0, 0, 0, 0, 0.04, 0.04, d)); }
  g.add(b.mesh());
  const pile = new THREE.Group(); g.add(pile);
  g.userData.setPile = n => { while (pile.children.length < Math.min(n, 60)) { const i = pile.children.length, m = new THREE.Mesh(G.box, matOf(i % 2 ? WOOD : WOOD2)); m.scale.set(1.8, 0.1, 0.26); m.position.set(-w / 2 + 1.4 + ((i / 5 | 0) % 2) * 0.1, 0.08 + (i / 5 | 0) * 0.11, -d / 2 + 1 + (i % 5) * 0.3); m.castShadow = true; pile.add(m); } while (pile.children.length > Math.min(n, 60)) pile.remove(pile.children[pile.children.length - 1]); };
  return g;
}

// tools in the hand
export const axeGeo = lvl => { const b = new Batch(); b.add(G.cyl8, WOOD3, M(0, 0.25, 0, 0, 0, 0, 0.06, 0.9, 0.06)); b.add(G.box, ['#aeb6bd', '#dfe6ec', '#f0b429'][lvl], M(0, 0.62, 0.13, 0, 0, 0, 0.05, 0.26, 0.3)); return b.geo(); };
export const hammerGeo = (() => { const b = new Batch(); b.add(G.cyl8, WOOD3, M(0, 0.2, 0, 0, 0, 0, 0.05, 0.6, 0.05)); b.add(G.box, '#6f7880', M(0, 0.5, 0, 0, 0, 0, 0.12, 0.14, 0.34)); return b.geo(); })();
export const rodGeo = lvl => { const b = new Batch(); b.add(G.cyl8, ['', '#c9a24a', '#2b6cb0', '#f0b429'][lvl] || '#c9a24a', M(0, 1.2, 0, 0, 0, 0, 0.035, 3.0, 0.035)); b.add(G.cyl8, '#3a2a20', M(0, 0.0, 0, 0, 0, 0, 0.06, 0.5, 0.06)); b.add(G.cyl8, '#aeb6bd', M(0.07, 0.25, 0, 0, 0, Math.PI / 2, 0.16, 0.06, 0.16)); return b.geo(); };
export const shellGeo = (() => { const b = new Batch(); b.add(G.half, '#ffd9cf', M(0, 0, 0, 0, 0, 0, 0.42, 0.26, 0.36)); for (let i = -2; i <= 2; i++) b.add(G.box, '#ffb9a8', M(i * 0.07, 0.07, 0, 0, i * 0.2, 0, 0.02, 0.12, 0.3)); return b.geo(); })();
export const logGeo = (() => { const b = new Batch(); b.add(G.cyl8, '#916638', M(0, 0.18, 0, 0, 0, Math.PI / 2, 0.36, 1.5, 0.36)); for (const s of [-1, 1]) b.add(G.cyl8, '#e2c48d', M(s * 0.755, 0.18, 0, 0, 0, Math.PI / 2, 0.3, 0.02, 0.3)); b.add(G.cyl8, '#916638', M(0.2, 0.34, 0.1, 0.6, 0, 0.3, 0.1, 0.4, 0.1)); return b.geo(); })();
export const fishGeo = (() => { const b = new Batch(); b.add(G.sph8, '#ffffff', M(0, 0, 0, 0, 0, 0, 0.6, 0.26, 0.14)); b.add(G.cone6, '#ffffff', M(-0.36, 0, 0, 0, 0, -Math.PI / 2, 0.3, 0.26, 0.06)); b.add(G.sph8, '#1d2530', M(0.2, 0.04, 0.06, 0, 0, 0, 0.05)); return b.geo(); })();
