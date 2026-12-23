// Sculpts every animal and the farmer from smooth shapes, turns them into skinned meshes
// with two detail levels, and writes src/creatures-data.js.
// Run: node tools/bake.mjs   (needs the npm package meshoptimizer: MESHOPT=/path/to/node_modules)
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire((process.env.MESHOPT || here) + '/x.js');
const { MeshoptSimplifier } = await import(pathToFileURL(req.resolve('meshoptimizer')).href);
await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true;

/* ---------- maths ---------- */
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const fade = t => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
}
function bumps(p, f) { // round woolly bumps
  const x = p[0] * f, y = p[1] * f, z = p[2] * f, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let m = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const a = X + i, b = Y + j, c = Z + k;
    const dx = a + hash(a, b, c) - x, dy = b + hash(a + 57, b, c) - y, dz = c + hash(a, b + 91, c) - z;
    m = Math.min(m, dx * dx + dy * dy + dz * dz);
  }
  return 1 - Math.min(1, m * 1.3);
}
function rotM([rx, ry, rz]) {
  const d = Math.PI / 180, a = Math.cos(rx * d), b = Math.sin(rx * d), c = Math.cos(ry * d), e = Math.sin(ry * d), f = Math.cos(rz * d), g = Math.sin(rz * d);
  return [c * f, -c * g, e, a * g + b * e * f, a * f - b * e * g, -b * c, b * g - a * e * f, b * f + a * e * g, a * c];
}
/* ---------- shapes ---------- */
const E = (bone, c, r, col, k = .05, rot = null, o = {}) => ({ t: 'e', bone, c, r, col, k, m: rot && rotM(rot), rot, ...o });
const R = (bone, a, ra, b, rb, col, k = .05, o = {}) => ({ t: 'r', bone, a, ra, b, rb, col, k, ...o });
const mb = b => Array.isArray(b) ? b.map(mb) : b.replace(/L$/, 'R');
function mirror(list) {
  const out = [];
  for (const p of list) {
    out.push(p);
    const q = { ...p, bone: mb(p.bone) }, f = v => [-v[0], v[1], v[2]];
    if (p.t === 'e') { q.c = f(p.c); if (p.rot) { q.rot = [p.rot[0], -p.rot[1], -p.rot[2]]; q.m = rotM(q.rot); } } else { q.a = f(p.a); q.b = f(p.b); }
    out.push(q);
  }
  return out;
}
function dist(p, q) {
  let d;
  if (q.t === 'e') {
    let x = p[0] - q.c[0], y = p[1] - q.c[1], z = p[2] - q.c[2];
    if (q.m) { const m = q.m; [x, y, z] = [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z]; }
    const [a, b, c] = q.r, k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
    d = k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
  } else {
    const bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], bz = q.b[2] - q.a[2], x = p[0] - q.a[0], y = p[1] - q.a[1], z = p[2] - q.a[2];
    const t = Math.max(0, Math.min(1, (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)));
    q._t = t;
    d = Math.hypot(x - bx * t, y - by * t, z - bz * t) - (q.ra + (q.rb - q.ra) * t);
    if (q.flat) { const s = q.flat; d = Math.hypot((x - bx * t) * s[0], (y - by * t) * s[1], (z - bz * t) * s[2]) - (q.ra + (q.rb - q.ra) * t); d /= Math.max(...s); }
  }
  if (q.disp) d -= q.disp(p);
  return d;
}
function field(p, prims) {
  let d = 1e9;
  for (const q of prims) {
    const e = dist(p, q), k = q.k;
    if (q.cut) { d = Math.max(d, -e); continue; }
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * .25;
  }
  return Math.max(d, -p[1] - .002);
}
/* ---------- surface nets ---------- */
function mesh(prims, h) {
  let lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const q of prims) { if (q.cut) continue;
    const pts = q.t === 'e' ? [[q.c, Math.max(...q.r)]] : [[q.a, q.ra], [q.b, q.rb]];
    for (const [c, r] of pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] - r - q.k * .3 - .02); hi[i] = Math.max(hi[i], c[i] + r + q.k * .3 + .02); }
  }
  lo = lo.map(v => v - 2 * h); lo[1] = Math.max(lo[1], -2.5 * h);
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 3), [nx, ny, nz] = n;
  const f = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[id(i, j, k)] = field([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h], prims);
  const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = [0, 0, 0], c = 0;
    const v = (a, b, d) => f[id(i + a, j + b, k + d)];
    const edge = (a, b) => { const va = v(...a), vb = v(...b); if ((va < 0) === (vb < 0)) return; const t = va / (va - vb); for (let q = 0; q < 3; q++) s[q] += a[q] + (b[q] - a[q]) * t; c++; };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge([0, a, b], [1, a, b]); edge([a, 0, b], [a, 1, b]); edge([a, b, 0], [a, b, 1]); }
    if (!c) continue;
    vi[id(i, j, k)] = P.length;
    P.push([lo[0] + (i + s[0] / c) * h, lo[1] + (j + s[1] / c) * h, lo[2] + (k + s[2] / c) * h]);
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = f[id(i, j, k)] < 0;
    if (s !== f[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !s);
    if (s !== f[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !s);
    if (s !== f[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !s);
  }
  const N = [], e = h * .6;
  for (const p of P) {
    let g;
    for (let it = 0; it < 3; it++) {
      g = [0, 1, 2].map(a => { const x = p.slice(), y = p.slice(); x[a] += e; y[a] -= e; return field(x, prims) - field(y, prims); });
      const l = Math.hypot(...g) || 1; g = g.map(v => v / l);
      if (it < 2) { const d = field(p, prims); if (Math.abs(d) < h) for (let a = 0; a < 3; a++) p[a] -= g[a] * d * .8; }
    }
    N.push(g);
  }
  return { P, N, I };
}
/* ---------- skin and colour ---------- */
function weights(p, prims, s) {
  const ds = prims.map(q => q.cut ? 9 : dist(p, q)), m = Math.min(...ds), w = {};
  prims.forEach((q, i) => {
    if (q.cut) return; const a = Math.exp(-(ds[i] - m) / s); if (a < .02) return;
    if (Array.isArray(q.bone)) { const t = q.t === 'r' ? (dist(p, q), q._t) : 0; w[q.bone[0]] = (w[q.bone[0]] || 0) + a * (1 - t); w[q.bone[1]] = (w[q.bone[1]] || 0) + a * t; }
    else w[q.bone] = (w[q.bone] || 0) + a;
  });
  return { w, ds, m };
}
/* ---------- small hand-made parts ---------- */
function ball(bone, c, r, col, o = {}) { // ellipsoid
  const P = [], N = [], I = [], U = o.u || 10, V = o.v || 7, m = o.rot ? rotM(o.rot) : null, rr = Array.isArray(r) ? r : [r, r, r];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const a = i / U * 2 * Math.PI, b = j / V * Math.PI; let n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], p = n.map((v, q) => v * rr[q]); n = n.map((v, q) => v / rr[q]);
    if (m) { const t = v => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; p = t(p); n = t(n); }
    const l = Math.hypot(...n); P.push(p.map((v, q) => v + c[q])); N.push(n.map(v => v / l));
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; I.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); }
  return { P, N, I, bone, col, a: o.a ?? 0 };
}
function lathe(bone, c, prof, col, o = {}) { // profile [[radius, y]...] around an axis
  const P = [], N = [], I = [], U = o.u || 24, m = o.rot ? rotM(o.rot) : null;
  prof.forEach(([r, y], j) => {
    const q = prof[Math.min(j + 1, prof.length - 1)], w = prof[Math.max(j - 1, 0)], tr = q[0] - w[0], ty = q[1] - w[1], l = Math.hypot(tr, ty) || 1;
    for (let i = 0; i <= U; i++) {
      const a = i / U * 2 * Math.PI, wob = o.wob ? o.wob(a, r) : 0; let p = [Math.cos(a) * r * (o.sx || 1), y + wob, Math.sin(a) * r], n = [Math.cos(a) * ty / l, -tr / l, Math.sin(a) * ty / l];
      if (m) { const t = v => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; p = t(p); n = t(n); }
      P.push(p.map((v, k) => v + c[k])); N.push(n);
    }
  });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; I.push(a, a + U + 1, a + 1, a + 1, a + U + 1, a + U + 2); }
  return { P, N, I, bone, col, a: o.a ?? .5 };
}
const mirX = g => ({ ...g, bone: mb(g.bone), P: g.P.map(p => [-p[0], p[1], p[2]]), N: g.N.map(p => [-p[0], p[1], p[2]]), I: g.I.reduce((o, _, i) => (i % 3 === 0 && o.push(g.I[i], g.I[i + 2], g.I[i + 1]), o), []) });
const eyes = (bone, c, r, o = {}) => { const e = ball(bone, c, r, 'eye', { u: 10, v: 8, ...o }), hi = ball(bone, [c[0] + r * .62, c[1] + r * .52, c[2] + r * .45], r * .26, 'glint', { u: 5, v: 4 }); return [e, mirX(e), hi, mirX(hi)]; };

/* ---------- creatures ---------- */
const C = {};
const EYE = [18, 12, 10], GL = [255, 255, 255];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mott = (c, f, amt) => p => c.map(v => v * (1 - amt + 2 * amt * noise(p[0] * f + 9, p[1] * f, p[2] * f)));

{ // COW
  const legF = [R(['fuL', 'fuL'], [.19, 1.0, .56], .17, [.2, .56, .6], .082, 'leg', .1), E('flL', [.2, .5, .615], [.068, .085, .07], 'leg', .05), R(['flL', 'ffL'], [.2, .47, .61], .058, [.2, .15, .595], .048, 'shin', .04), E('ffL', [.2, .14, .6], [.058, .05, .062], 'shin', .03), R('ffL', [.2, .09, .605], .058, [.2, .03, .635], .07, 'hoof', .015)];
  const legB = [E('buL', [.2, .98, -.68], [.15, .34, .27], 'leg', .14, [12, 0, 0]), R('buL', [.2, .82, -.66], .15, [.2, .58, -.86], .075, 'leg', .1), E('blL', [.2, .54, -.9], [.058, .09, .07], 'leg', .04), R(['blL', 'bfL'], [.2, .5, -.885], .056, [.2, .15, -.83], .046, 'shin', .04), E('bfL', [.2, .14, -.825], [.056, .05, .06], 'shin', .03), R('bfL', [.2, .09, -.82], .056, [.2, .03, -.79], .068, 'hoof', .015)];
  C.cow = { h: .021, lod: [5200, 1700], s: .05,
    bones: [['body', null, [0, 1.05, -.1]], ['chest', 'body', [0, 1.1, .4]], ['neck', 'chest', [0, 1.18, .72]], ['head', 'neck', [0, 1.42, 1.14]], ['jaw', 'head', [0, 1.33, 1.2]], ['earL', 'head', [.12, 1.5, 1.15]], ['earR', 'head', [-.12, 1.5, 1.15]], ['tail', 'body', [0, 1.32, -.98]], ['tail2', 'tail', [0, .9, -1.07]],
      ['fuL', 'chest', [.19, .98, .56]], ['flL', 'fuL', [.2, .52, .61]], ['ffL', 'flL', [.2, .15, .595]], ['buL', 'body', [.2, 1.0, -.68]], ['blL', 'buL', [.2, .55, -.88]], ['bfL', 'blL', [.2, .15, -.83]]],
    groups: [{ prims: [
      E(['body', 'chest'], [0, 1.0, -.1], [.36, .4, .92], 'coat', .1), E('body', [0, .84, -.12], [.33, .27, .6], 'coat', .12), E('body', [0, 1.17, -.7], [.29, .24, .33], 'coat', .12), E('body', [0, 1.27, -.88], [.2, .1, .14], 'coat', .1),
      E('chest', [0, 1.04, .45], [.31, .37, .34], 'coat', .14), E('chest', [0, .84, .66], [.19, .26, .24], 'coat', .14), R(['body', 'chest'], [0, 1.31, -.85], .075, [0, 1.36, .5], .085, 'coat', .12),
      R(['neck', 'neck'], [0, 1.14, .66], .26, [0, 1.38, 1.07], .155, 'coat', .16), R('neck', [0, .92, .84], .06, [0, 1.2, 1.12], .06, 'coat', .13),
      E('head', [0, 1.46, 1.17], [.125, .135, .17], 'face', .08), R('head', [0, 1.44, 1.2], .118, [0, 1.27, 1.5], .082, 'face', .07), E('head', [0, 1.265, 1.545], [.092, .068, .062], 'nose', .05), R('jaw', [0, 1.34, 1.2], .085, [0, 1.2, 1.47], .058, 'face', .06), E('head', [0, 1.57, 1.13], [.075, .05, .06], 'coat', .06),
      ...mirror([E('head', [.095, 1.475, 1.265], [.035, .032, .045], 'face', .04), E('head', [.052, 1.268, 1.592], [.021, .016, .02], 'nostril', .012), R('earL', [.1, 1.5, 1.14], .03, [.2, 1.49, 1.12], .045, 'ear', .04, { flat: [1, 1.9, 1] }), R('earL', [.2, 1.49, 1.12], .043, [.29, 1.455, 1.12], .016, 'ear', .03, { flat: [1, 1.9, 1] }), ...legF, ...legB]),
      E('body', [0, .63, -.5], [.175, .13, .2], 'udder', .07), ...mirror([R('body', [.075, .55, -.42], .024, [.08, .47, -.41], .017, 'udder', .025), R('body', [.075, .55, -.58], .024, [.08, .47, -.59], .017, 'udder', .025)]),
      R(['tail', 'tail2'], [0, 1.31, -.99], .036, [0, .82, -1.09], .02, 'coat', .05), E('tail2', [0, .7, -1.09], [.046, .15, .046], 'tuft', .03)] }],
    extras: [...eyes('head', [.117, 1.475, 1.275], .027)],
    variants: (() => {
      const base = { nose: [196, 146, 136], nostril: [70, 44, 42], hoof: [58, 50, 45], udder: [226, 170, 158], eye: EYE, glint: GL };
      const patch = (p, a = 1.9, o = 3.3) => sm(.5, .53, noise(p[0] * 2.1 + o, p[1] * 1.5 + 1.7, p[2] * a + 7.3) * .85 + noise(p[0] * 6, p[1] * 6, p[2] * 6) * .15);
      const bl = [30, 27, 27], wh = [240, 236, 228], jr = [178, 122, 72], jd = [112, 70, 42], he = [138, 58, 32], hw = [240, 232, 220];
      return [
        { name: 'Holstein', ...base, coat: p => mix(bl, wh, patch(p)), leg: p => mix(mix(bl, wh, patch(p)), wh, sm(.85, .6, p[1])), shin: wh, tuft: wh, ear: bl, face: p => mix(bl, wh, sm(.05, .03, Math.abs(p[0] + .01)) * sm(1.1, 1.3, p[2])) },
        { name: 'Jersey', ...base, nose: [52, 42, 40], coat: p => mix(mix(jr, jd, sm(.6, 1.1, p[2]) * .5), [226, 196, 156], sm(.95, .65, p[1]) * .7), leg: p => mix(jr, jd, sm(.8, .4, p[1]) * .6), shin: jd, tuft: [50, 34, 26], ear: jr, face: p => mix(mix(jr, jd, .55), [232, 212, 184], sm(1.4, 1.5, p[2])) },
        { name: 'Hereford', ...base, coat: p => mix(he, hw, Math.max(sm(.78, .62, p[1]), sm(1.0, .8, p[1]) * sm(.62, .8, p[2]))), leg: p => mix(he, hw, sm(.5, .3, p[1])), shin: hw, tuft: hw, ear: he, face: hw }];
    })() };
}
{ // PIG
  const leg = (z, u, l, f, back) => [E(u, [.13, .42, z], [.1, .17, .13], 'skin', .09), R([u, l], [.135, .32, z], .075, [.135, .15, z + (back ? -.03 : .01)], .046, 'skin', .06), R(f, [.135, .12, z], .042, [.135, .06, z + .01], .04, 'skin', .03), R(f, [.135, .05, z + .012], .043, [.135, .02, z + .03], .046, 'hoof', .012)];
  C.pig = { h: .0125, lod: [4200, 1400], s: .03,
    bones: [['body', null, [0, .5, -.05]], ['chest', 'body', [0, .5, .25]], ['neck', 'chest', [0, .52, .4]], ['head', 'neck', [0, .54, .52]], ['jaw', 'head', [0, .46, .56]], ['earL', 'head', [.08, .66, .52]], ['earR', 'head', [-.08, .66, .52]], ['tail', 'body', [0, .6, -.55]],
      ['fuL', 'chest', [.13, .42, .3]], ['flL', 'fuL', [.135, .2, .31]], ['ffL', 'flL', [.135, .09, .31]], ['buL', 'body', [.13, .44, -.36]], ['blL', 'buL', [.135, .2, -.38]], ['bfL', 'blL', [.135, .09, -.36]]],
    groups: [{ prims: [E(['body', 'chest'], [0, .5, -.04], [.235, .235, .5], 'skin', .08), E('body', [0, .53, -.32], [.215, .22, .25], 'skin', .1), E('body', [0, .38, -.05], [.2, .15, .36], 'skin', .1), E('chest', [0, .5, .27], [.21, .22, .22], 'skin', .1), R('neck', [0, .52, .35], .19, [0, .54, .5], .16, 'skin', .1),
      E('head', [0, .55, .55], [.145, .145, .15], 'skin', .06), R('head', [0, .52, .6], .115, [0, .47, .77], .068, 'skin', .06), E('head', [0, .468, .815], [.066, .056, .026], 'snout', .018), R('jaw', [0, .45, .58], .085, [0, .415, .73], .04, 'skin', .05),
      ...mirror([E('head', [.024, .472, .838], [.011, .015, .012], 'nostril', .008), E('head', [.1, .48, .57], [.06, .07, .08], 'skin', .05), R('earL', [.085, .66, .5], .032, [.12, .69, .6], .055, 'ear', .03, { flat: [1, 2.6, 1] }), R('earL', [.12, .69, .6], .05, [.125, .6, .68], .012, 'ear', .02, { flat: [1.6, 1.6, 1] }), ...leg(.3, 'fuL', 'flL', 'ffL'), ...leg(-.36, 'buL', 'blL', 'bfL', 1), E('buL', [.13, .47, -.36], [.11, .19, .17], 'skin', .1)]),
      R('tail', [0, .6, -.54], .018, [.03, .63, -.6], .014, 'skin', .03), R('tail', [.03, .63, -.6], .014, [.01, .58, -.63], .012, 'skin', .01), R('tail', [.01, .58, -.63], .012, [-.03, .62, -.65], .009, 'skin', .01)] }],
    extras: eyes('head', [.092, .585, .665], .0155),
    variants: (() => { const b = { eye: EYE, glint: GL, nostril: [120, 60, 60], hoof: [92, 72, 62] }, pk = [232, 170, 156];
      const sp = p => noise(p[0] * 5 + 4, p[1] * 5, p[2] * 5 + 2);
      return [{ name: 'Pink pig', ...b, skin: p => mix(mott(pk, 6, .06)(p), [206, 138, 124], sm(.4, .2, p[1]) * .5), ear: [226, 154, 142], snout: [226, 140, 132] },
        { name: 'Spotted pig', ...b, skin: p => mix(pk, [62, 48, 46], sm(.58, .62, sp(p))), ear: [80, 60, 56], snout: [220, 140, 132] },
        { name: 'Saddleback', ...b, skin: p => mix([52, 44, 44], pk, sm(.1, .05, Math.abs(p[2] - .26))), ear: [52, 44, 44], snout: [150, 104, 100] }]; })() };
}
for (const shorn of [0, 1]) { // SHEEP, woolly and freshly shorn
  const w = shorn ? .8 : 1, dw = shorn ? null : { disp: p => .032 * bumps(p, 13) - .008 };
  const W = (b, c, r, k = .08) => E(b, c, r.map(v => v * w), 'wool', k, null, dw || {});
  const leg = (z, u, l, f, back) => [E(u, [.12, .52, z], [.085 * w, .16, .11 * w], 'wool', .07, null, dw || {}), R([u, l], [.12, .42, z], .05, [.12, .26, z + (back ? -.045 : .01)], .031, 'leg', .04), R([l, f], [.12, .25, z + (back ? -.045 : .01)], .03, [.12, .08, z], .025, 'leg', .02), R(f, [.12, .055, z], .029, [.12, .02, z + .018], .033, 'hoof', .01)];
  C[shorn ? 'sheepShorn' : 'sheep'] = { h: .0125, lod: [shorn ? 3600 : 5400, 1500], s: .03,
    bones: [['body', null, [0, .66, -.05]], ['chest', 'body', [0, .68, .25]], ['neck', 'chest', [0, .76, .38]], ['head', 'neck', [0, .92, .54]], ['jaw', 'head', [0, .85, .58]], ['earL', 'head', [.07, .94, .52]], ['earR', 'head', [-.07, .94, .52]], ['tail', 'body', [0, .7, -.48]],
      ['fuL', 'chest', [.12, .52, .27]], ['flL', 'fuL', [.12, .28, .28]], ['ffL', 'flL', [.12, .08, .27]], ['buL', 'body', [.12, .54, -.32]], ['blL', 'buL', [.12, .28, -.36]], ['bfL', 'blL', [.12, .08, -.32]]],
    groups: [{ prims: [W(['body', 'chest'], [0, .68, -.03], [.27, .27, .46]), W('body', [0, .7, -.27], [.24, .23, .24]), W('chest', [0, .68, .26], [.22, .25, .22]), R('neck', [0, .74, .34], .17 * w, [0, .88, .5], .11 * w, 'wool', .08, dw || {}), E('head', [0, 1.0, .5], [.08, .055, .085].map(v => v * (shorn ? .7 : 1)), 'wool', .03, null, dw || {}),
      E('head', [0, .94, .56], [.074, .08, .095], 'face', .03), R('head', [0, .925, .6], .064, [0, .845, .73], .042, 'face', .04), E('head', [0, .84, .757], [.036, .026, .022], 'nose', .02), R('jaw', [0, .875, .59], .045, [0, .815, .705], .03, 'face', .03),
      ...mirror([R('earL', [.06, .95, .53], .02, [.13, .935, .515], .027, 'ear', .02, { flat: [1, 2, 1] }), R('earL', [.13, .935, .515], .026, [.18, .9, .515], .01, 'ear', .015, { flat: [1, 2, 1] }), ...leg(.27, 'fuL', 'flL', 'ffL'), ...leg(-.32, 'buL', 'blL', 'bfL', 1)]),
      R('tail', [0, .72, -.46], .05 * w, [0, .55, -.52], .035 * w, 'wool', .04)] }],
    extras: eyes('head', [.069, .945, .622], .0145),
    variants: (() => { const b = { eye: [34, 24, 14], glint: GL }, wl = p => mix(shorn ? [236, 226, 210] : [232, 222, 202], [196, 180, 154], (1 - bumps(p, 13)) * .45 + sm(.6, .4, p[1]) * .3), dk = [44, 38, 36];
      return [{ name: 'Suffolk', ...b, wool: wl, face: dk, ear: dk, leg: dk, hoof: [30, 26, 24], nose: [26, 22, 22] }, { name: 'Dorset', ...b, wool: wl, face: [232, 220, 204], ear: [226, 200, 186], leg: [226, 214, 196], hoof: [80, 68, 58], nose: [206, 150, 142] },
        { name: 'Black Welsh', ...b, wool: p => mix([74, 58, 50], [38, 30, 28], (1 - bumps(p, 13)) * .8), face: [32, 27, 26], ear: [32, 27, 26], leg: [32, 27, 26], hoof: [24, 20, 20], nose: [20, 18, 18] }]; })() };
}
{ // GOAT
  const leg = (z, u, l, f, back) => [E(u, [.1, .52, z], [.075, .17, .1], 'coat', .07), R([u, l], [.105, .42, z], .055, [.105, .27, z + (back ? -.055 : .01)], .031, 'coat', .05), R([l, f], [.105, .26, z + (back ? -.055 : .01)], .029, [.105, .08, z], .023, 'shin', .02), R(f, [.105, .055, z], .027, [.105, .02, z + .018], .031, 'hoof', .01)];
  C.goat = { h: .0115, lod: [4200, 1400], s: .028,
    bones: [['body', null, [0, .64, -.05]], ['chest', 'body', [0, .66, .22]], ['neck', 'chest', [0, .74, .34]], ['head', 'neck', [0, .98, .5]], ['jaw', 'head', [0, .92, .54]], ['earL', 'head', [.06, 1.0, .5]], ['earR', 'head', [-.06, 1.0, .5]], ['tail', 'body', [0, .78, -.44]],
      ['fuL', 'chest', [.1, .54, .25]], ['flL', 'fuL', [.105, .29, .26]], ['ffL', 'flL', [.105, .08, .25]], ['buL', 'body', [.1, .56, -.31]], ['blL', 'buL', [.105, .28, -.365]], ['bfL', 'blL', [.105, .08, -.31]]],
    groups: [{ prims: [E(['body', 'chest'], [0, .64, -.04], [.175, .19, .43], 'coat', .06), E('body', [0, .57, -.06], [.17, .15, .28], 'coat', .08), E('body', [0, .68, -.29], [.155, .165, .19], 'coat', .08), E('chest', [0, .64, .24], [.145, .2, .16], 'coat', .08), R('neck', [0, .7, .28], .12, [0, .95, .47], .066, 'coat', .08),
      E('head', [0, 1.0, .53], [.062, .07, .09], 'face', .04), R('head', [0, .985, .57], .056, [0, .9, .72], .036, 'face', .04), E('head', [0, .895, .74], [.032, .024, .018], 'nose', .015), R('jaw', [0, .93, .56], .042, [0, .87, .69], .027, 'face', .03), R('jaw', [0, .86, .67], .02, [0, .74, .67], .006, 'beard', .02),
      ...mirror([R('head', [.028, 1.06, .5], .02, [.05, 1.17, .42], .0155, 'horn', .015), R('head', [.05, 1.17, .42], .0155, [.075, 1.2, .3], .006, 'horn', .01), R('earL', [.055, 1.01, .5], .018, [.125, .985, .49], .025, 'ear', .02, { flat: [1, 2, 1] }), R('earL', [.125, .985, .49], .024, [.175, .935, .5], .009, 'ear', .015, { flat: [1, 2, 1] }), ...leg(.25, 'fuL', 'flL', 'ffL'), ...leg(-.31, 'buL', 'blL', 'bfL', 1)]),
      E('body', [0, .43, -.27], [.085, .08, .1], 'udder', .04), R('tail', [0, .77, -.43], .03, [0, .86, -.5], .012, 'coat', .03)] }],
    extras: eyes('head', [.056, 1.008, .592], .0135),
    variants: (() => { const b = { eye: [40, 28, 12], glint: GL, hoof: [52, 44, 40], horn: [130, 112, 92], udder: [222, 172, 160] }, wh = [238, 232, 222];
      return [{ name: 'Saanen', ...b, coat: mott(wh, 8, .04), face: wh, shin: wh, ear: [230, 206, 194], beard: [222, 214, 200], nose: [214, 160, 150] },
        { name: 'Toggenburg', ...b, coat: mott([140, 96, 62], 8, .08), face: p => mix([128, 86, 56], wh, sm(.034, .044, Math.abs(p[0])) * sm(.5, .6, p[2])), shin: wh, ear: wh, beard: [150, 110, 76], nose: [90, 62, 52] },
        { name: 'Boer', ...b, coat: p => mix(wh, [150, 74, 40], sm(.36, .46, p[2])), face: p => mix([150, 74, 40], wh, sm(.02, .012, Math.abs(p[0]))), shin: wh, ear: [140, 66, 36], beard: [150, 74, 40], nose: [180, 120, 110] }]; })() };
}
{ // HORSE
  const legF = [E('fuL', [.16, 1.1, .5], [.12, .27, .19], 'coat', .1), R('fuL', [.17, .98, .52], .115, [.17, .62, .54], .058, 'coat', .08), E('flL', [.17, .57, .545], [.052, .07, .055], 'coat', .04), R(['flL', 'ffL'], [.17, .54, .54], .044, [.17, .2, .525], .036, 'shin', .03), E('ffL', [.17, .19, .53], [.044, .045, .05], 'shin', .02), R('ffL', [.17, .14, .54], .037, [.17, .1, .57], .042, 'shin', .02), R('ffL', [.17, .075, .575], .048, [.17, .025, .6], .062, 'hoof', .01)];
  const legB = [E('buL', [.17, 1.12, -.58], [.14, .3, .24], 'coat', .12, [10, 0, 0]), R('buL', [.17, .95, -.56], .13, [.17, .66, -.76], .06, 'coat', .08), E('blL', [.17, .62, -.79], [.048, .08, .06], 'coat', .04), R(['blL', 'bfL'], [.17, .58, -.785], .045, [.17, .2, -.73], .037, 'shin', .03), E('bfL', [.17, .19, -.725], [.044, .045, .05], 'shin', .02), R('bfL', [.17, .14, -.715], .037, [.17, .1, -.685], .042, 'shin', .02), R('bfL', [.17, .075, -.68], .048, [.17, .025, -.655], .062, 'hoof', .01)];
  const mane = []; for (let i = 0; i < 12; i++) { const t = i / 11, y = 1.45 + t * .57, z = .5 + t * .5, x = i % 2 ? .012 : -.012; mane.push(R(i < 2 ? 'chest' : 'neck', [x, y + .03, z - .04], .034, [x + .085, y - .2 + t * .05, z - .06], .024, 'mane', .07)); }
  C.horse = { h: .0195, lod: [5600, 1800], s: .045,
    bones: [['body', null, [0, 1.2, -.05]], ['chest', 'body', [0, 1.22, .38]], ['neck', 'chest', [0, 1.36, .56]], ['head', 'neck', [0, 1.92, 1.04]], ['jaw', 'head', [0, 1.82, 1.12]], ['earL', 'head', [.05, 2.04, 1.02]], ['earR', 'head', [-.05, 2.04, 1.02]], ['tail', 'body', [0, 1.36, -.86]], ['tail2', 'tail', [0, .95, -1.0]],
      ['fuL', 'chest', [.16, 1.12, .5]], ['flL', 'fuL', [.17, .58, .545]], ['ffL', 'flL', [.17, .19, .53]], ['buL', 'body', [.17, 1.16, -.56]], ['blL', 'buL', [.17, .63, -.78]], ['bfL', 'blL', [.17, .19, -.725]]],
    groups: [{ prims: [E(['body', 'chest'], [0, 1.18, -.04], [.27, .3, .74], 'coat', .1), E('body', [0, 1.26, -.55], [.26, .24, .33], 'coat', .14), E('chest', [0, 1.18, .42], [.23, .31, .29], 'coat', .14), E('chest', [0, 1.44, .32], [.08, .09, .24], 'coat', .14), R('neck', [0, 1.24, .5], .23, [0, 1.58, .82], .145, 'coat', .16), R('neck', [0, 1.58, .82], .145, [0, 1.88, 1.03], .1, 'coat', .1),
      E('head', [0, 1.93, 1.09], [.09, .11, .135], 'face', .06), R('head', [0, 1.91, 1.12], .092, [0, 1.65, 1.42], .056, 'face', .07), E('head', [0, 1.628, 1.445], [.058, .05, .05], 'nose', .04), R('jaw', [0, 1.81, 1.12], .085, [0, 1.6, 1.38], .04, 'face', .05),
      ...mirror([E('head', [.076, 1.93, 1.17], [.026, .026, .035], 'face', .03), E('head', [.036, 1.635, 1.478], [.013, .018, .014], 'nostril', .01), R('earL', [.052, 2.03, 1.03], .026, [.062, 2.11, 1.035], .024, 'ear', .02, { flat: [1, 1, 1.6] }), R('earL', [.062, 2.11, 1.035], .022, [.05, 2.175, 1.045], .006, 'ear', .015, { flat: [1, 1, 1.6] }), ...legF, ...legB]),
      ...mane, R('head', [0, 2.05, 1.05], .03, [.015, 1.95, 1.2], .018, 'mane', .03),
      R('tail', [0, 1.36, -.84], .05, [0, 1.1, -1.0], .075, 'mane', .05), R(['tail', 'tail2'], [0, 1.1, -1.0], .078, [0, .55, -1.02], .05, 'mane', .05), R('tail2', [0, .55, -1.02], .05, [0, .4, -1.0], .02, 'mane', .03)] }],
    extras: eyes('head', [.094, 1.935, 1.178], .021),
    variants: (() => { const b = { eye: EYE, glint: GL, nostril: [36, 26, 24] }, dk = [26, 21, 20];
      const mk = (name, c, m, sh, nose, o = {}) => ({ name, ...b, coat: mott(c, 3, .07), face: c, ear: c, mane: p => m.map(v => v * (.75 + .5 * noise(p[0] * 60, p[1] * 5, p[2] * 40))), shin: p => mix(c, sh, sm(.55, .4, p[1])), hoof: [54, 46, 42], nose, ...o });
      const ch = [142, 70, 36], blaze = (c, w) => p => mix(c, [238, 232, 224], sm(w, w * .6, Math.abs(p[0])) * sm(1.12, 1.18, p[2]) * sm(1.62, 1.7, p[1] + .3 * (p[2] - 1.1)));
      return [mk('Bay', [118, 62, 34], dk, dk, [44, 32, 28]), mk('Chestnut', ch, [176, 104, 58], [232, 226, 216], [120, 78, 66], { face: blaze(ch, .035) }), mk('Grey', [188, 186, 184], [120, 118, 120], [110, 106, 106], [84, 78, 78], { coat: p => mix([200, 198, 196], [140, 138, 140], sm(.45, .75, noise(p[0] * 9, p[1] * 9, p[2] * 9))) }), mk('Palomino', [206, 158, 92], [240, 228, 204], [232, 224, 210], [150, 110, 90])]; })() };
}
const toes = (x, z, r, l, col, web) => { const o = [R('ffL', [x, .012, z], r, [x + l * .5, .007, z + l], r * .6, col, .006), R('ffL', [x, .012, z], r, [x, .007, z + l * 1.15], r * .6, col, .006), R('ffL', [x, .012, z], r, [x - l * .5, .007, z + l], r * .6, col, .006), R('ffL', [x, .012, z], r, [x, .008, z - l * .5], r * .6, col, .006)]; if (web) o.push(E('ffL', [x, .006, z + l * .55], [l * .42, .005, l * .55], col, .006)); return o; };
{ // CHICKEN
  const tail = []; for (let i = -2; i <= 2; i++) tail.push(E('tail', [i * .013, .345, -.165 + Math.abs(i) * .008], [.013, .085, .034], 'tail', .012, [-38 - Math.abs(i) * 5, 0, i * -9]));
  C.chicken = { h: .0049, lod: [4200, 1200], s: .011,
    bones: [['body', null, [0, .23, 0]], ['neck', 'body', [0, .28, .085]], ['head', 'neck', [0, .415, .125]], ['jaw', 'head', [0, .41, .15]], ['tail', 'body', [0, .29, -.11]], ['wingL', 'body', [.08, .28, .06]], ['wingR', 'body', [-.08, .28, .06]], ['fuL', 'body', [.045, .18, 0]], ['flL', 'fuL', [.046, .11, -.012]], ['ffL', 'flL', [.046, .02, 0]]],
    groups: [{ prims: [E('body', [0, .235, -.005], [.092, .092, .14], 'body', .04, [-14, 0, 0]), E('body', [0, .225, .065], [.074, .08, .076], 'breast', .05), E('body', [0, .215, -.075], [.08, .075, .08], 'body', .05), R('tail', [0, .275, -.09], .058, [0, .315, -.14], .032, 'body', .04), ...tail,
      R(['neck', 'neck'], [0, .27, .075], .064, [0, .35, .108], .04, 'neck', .045), R(['neck', 'head'], [0, .35, .108], .04, [0, .41, .125], .029, 'neck', .02), E('head', [0, .425, .135], [.027, .03, .034], 'neck', .015), E('head', [0, .418, .158], [.02, .018, .016], 'comb', .008),
      ...[[.112, .462, .013, .013], [.128, .47, .012, .019], [.145, .466, .011, .016], [.158, .455, .009, .011]].map(([z, y, a, b]) => E('head', [0, y, z], [.0062, b, a], 'comb', .008)),
      ...mirror([E('head', [.011, .388, .16], [.0055, .019, .011], 'comb', .006), E('wingL', [.082, .245, -.005], [.022, .056, .1], 'wing', .012, [-14, 6, 0]), E('wingL', [.07, .255, -.09], [.013, .032, .055], 'wing', .014, [-20, 10, 0]), R(['fuL', 'fuL'], [.045, .19, 0], .044, [.046, .12, -.01], .02, 'body', .03), R('flL', [.046, .12, -.012], .0095, [.046, .018, 0], .0075, 'leg', .008), ...toes(.046, .002, .0075, .042, 'leg')])] }],
    extras: [...eyes('head', [.0235, .432, .146], .0062, { u: 8, v: 6 }), lathe('head', [0, .42, .168], [[.0115, 0], [.0085, .013], [.0035, .023], [0, .026]], 'beak', { rot: [100, 0, 0], u: 8, a: .3 }), lathe('jaw', [0, .412, .166], [[.008, 0], [.005, .012], [0, .018]], 'beak', { rot: [104, 0, 0], u: 8, a: .3 })],
    variants: (() => { const b = { eye: [24, 14, 6], glint: GL, comb: [196, 34, 30], beak: [222, 164, 72], leg: [222, 170, 66] }, bar = (a, c, f) => p => mix(a, c, sm(.35, .65, .5 + .5 * Math.sin(p[2] * f + p[1] * f * .6 + Math.sin(p[0] * 60)) * .8 + (noise(p[0] * 40, p[1] * 40, p[2] * 40) - .5) * .5));
      return [{ name: 'White Leghorn', ...b, body: [246, 242, 234], breast: [250, 246, 240], neck: [250, 246, 238], wing: [240, 234, 224], tail: [236, 230, 220] },
        { name: 'Rhode Island Red', ...b, body: bar([150, 66, 28], [120, 48, 20], 160), breast: [166, 78, 34], neck: p => mix([176, 90, 36], [150, 66, 28], noise(p[0] * 60, p[1] * 60, p[2] * 60)), wing: bar([138, 58, 24], [98, 40, 20], 200), tail: [34, 34, 32] },
        { name: 'Black Australorp', ...b, body: mott([36, 38, 42], 30, .2), breast: [40, 42, 46], neck: [30, 34, 38], wing: mott([28, 36, 38], 40, .3), tail: [22, 34, 34], leg: [70, 66, 64], beak: [70, 60, 54] },
        { name: 'Barred Rock', ...b, body: bar([214, 212, 206], [60, 60, 62], 330), breast: bar([224, 222, 216], [84, 84, 86], 330), neck: bar([220, 218, 212], [72, 72, 74], 380), wing: bar([200, 198, 194], [50, 50, 52], 300), tail: bar([190, 188, 184], [44, 44, 46], 260) }]; })() };
}
{ // DUCK
  C.duck = { h: .0052, lod: [3600, 1100], s: .012,
    bones: [['body', null, [0, .18, 0]], ['neck', 'body', [0, .22, .12]], ['head', 'neck', [0, .37, .165]], ['jaw', 'head', [0, .36, .19]], ['tail', 'body', [0, .21, -.17]], ['wingL', 'body', [.08, .23, .06]], ['wingR', 'body', [-.08, .23, .06]], ['fuL', 'body', [.045, .13, -.01]], ['flL', 'fuL', [.046, .08, -.012]], ['ffL', 'flL', [.046, .02, 0]]],
    groups: [{ prims: [E('body', [0, .18, -.01], [.096, .082, .175], 'body', .04, [-6, 0, 0]), E('body', [0, .175, .09], [.078, .08, .08], 'breast', .05), R('tail', [0, .2, -.14], .05, [0, .245, -.225], .014, 'tail', .04, { flat: [1, 1.5, 1] }), R('tail', [0, .235, -.19], .012, [0, .275, -.2], .008, 'curl', .01),
      R('neck', [0, .2, .11], .055, [0, .3, .15], .034, 'breast', .05), R(['neck', 'head'], [0, .3, .15], .033, [0, .355, .16], .031, 'ring', .02), E('head', [0, .378, .17], [.034, .036, .045], 'head', .02), R('head', [0, .365, .205], .019, [0, .352, .262], .02, 'bill', .012, { flat: [1, 2, 1] }), R('jaw', [0, .356, .205], .014, [0, .344, .255], .016, 'bill', .006, { flat: [1, 2.4, 1] }),
      ...mirror([E('wingL', [.084, .2, -.03], [.02, .05, .13], 'wing', .012, [-8, 5, 0]), E('wingL', [.06, .22, -.15], [.012, .022, .06], 'wingtip', .012, [-14, 14, 0]), R('fuL', [.045, .13, -.01], .034, [.046, .085, -.012], .015, 'body', .03), R('flL', [.046, .085, -.012], .009, [.046, .018, 0], .0085, 'leg', .008), ...toes(.046, 0, .007, .05, 'leg', 1)])] }],
    extras: eyes('head', [.031, .386, .184], .0065, { u: 8, v: 6 }),
    variants: (() => { const b = { eye: [20, 14, 10], glint: GL, leg: [232, 128, 40] }, w = [248, 245, 238];
      return [{ name: 'Pekin duck', ...b, body: w, breast: w, ring: w, head: w, wing: [242, 238, 230], wingtip: w, tail: w, curl: w, bill: [240, 158, 52] },
        { name: 'Mallard', ...b, body: mott([176, 170, 162], 60, .1), breast: [98, 58, 38], ring: p => p[1] > .315 ? [22, 74, 52] : [236, 234, 228], head: p => mix([16, 78, 54], [30, 110, 92], noise(p[0] * 50, p[1] * 50, p[2] * 50)), wing: p => mix([128, 116, 104], [44, 70, 150], sm(-.08, -.1, p[2]) * sm(.2, .19, p[1])), wingtip: [84, 72, 64], tail: [230, 226, 220], curl: [24, 24, 26], bill: [214, 186, 70] }]; })() };
}
{ // TURKEY
  const fan = []; for (let i = -6; i <= 6; i++) { const a = i * 12.5, s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); fan.push(E('tail', [s * .2, .42 + c * .2, -.27 - (i % 2 ? .008 : 0)], [.036, .17, .009], 'fan', .008, [-14, 0, -a])); }
  C.turkey = { h: .0078, lod: [5000, 1500], s: .018,
    bones: [['body', null, [0, .4, 0]], ['neck', 'body', [0, .5, .15]], ['head', 'neck', [0, .72, .22]], ['jaw', 'head', [0, .71, .25]], ['tail', 'body', [0, .44, -.22]], ['wingL', 'body', [.15, .46, .08]], ['wingR', 'body', [-.15, .46, .08]], ['fuL', 'body', [.08, .3, 0]], ['flL', 'fuL', [.082, .18, -.02]], ['ffL', 'flL', [.082, .03, 0]]],
    groups: [{ prims: [E('body', [0, .4, -.02], [.17, .165, .23], 'body', .06, [-16, 0, 0]), E('body', [0, .41, .1], [.14, .15, .13], 'breast', .07), E('body', [0, .38, -.14], [.13, .12, .13], 'body', .06), R('body', [0, .33, .19], .012, [0, .22, .21], .006, 'beard', .01), ...fan, R('tail', [0, .43, -.18], .09, [0, .47, -.25], .06, 'body', .04),
      R('neck', [0, .47, .14], .085, [0, .6, .2], .04, 'breast', .06), R(['neck', 'head'], [0, .6, .2], .036, [0, .71, .22], .026, 'skin', .02), E('head', [0, .735, .235], [.031, .034, .044], 'headc', .015), R('head', [0, .735, .275], .008, [.012, .67, .295], .009, 'wattle', .008), R('neck', [0, .69, .245], .014, [0, .6, .245], .019, 'wattle', .012, { flat: [2, 1, 1] }), E('neck', [.012, .62, .225], [.016, .018, .014], 'wattle', .01), E('neck', [-.014, .6, .222], [.016, .018, .014], 'wattle', .01),
      ...mirror([E('wingL', [.155, .42, -.03], [.034, .1, .17], 'wing', .015, [-16, 6, 0]), E('wingL', [.12, .42, -.18], [.018, .055, .08], 'wingtip', .015, [-24, 14, 0]), R('fuL', [.08, .32, 0], .07, [.082, .2, -.015], .028, 'body', .05), R('flL', [.082, .2, -.02], .0145, [.082, .025, 0], .0115, 'leg', .01), ...toes(.082, 0, .0115, .07, 'leg')])] }],
    extras: [...eyes('head', [.0275, .742, .252], .0075, { u: 8, v: 6 }), lathe('head', [0, .73, .275], [[.013, 0], [.009, .018], [0, .034]], 'beak', { rot: [106, 0, 0], u: 8, a: .3 })],
    variants: (() => { const b = { eye: [18, 12, 8], glint: GL, wattle: [200, 40, 36], skin: [190, 92, 92], headc: [120, 150, 190], leg: [186, 120, 104], beak: [214, 186, 140], beard: [24, 20, 20] };
      const band = (a, c, e) => p => { const r = Math.hypot(p[0], p[1] - .42) * (1); return r > .345 ? e : r > .325 ? [30, 22, 18] : r > .3 ? c : mix(a, [40, 26, 18], .5 + .5 * Math.sin(r * 160)); };
      return [{ name: 'Bronze turkey', ...b, body: p => mix([64, 42, 28], [132, 84, 42], sm(.5, .8, .5 + .5 * Math.sin(p[2] * 120 + p[1] * 90))), breast: p => mix([70, 44, 28], [150, 92, 44], sm(.55, .85, .5 + .5 * Math.sin(p[1] * 140))), wing: p => mix([80, 58, 42], [214, 204, 188], sm(.5, .7, .5 + .5 * Math.sin(p[2] * 130 + p[1] * 60)) * .7), wingtip: [150, 130, 108], fan: band([122, 76, 42], [140, 86, 44], [232, 218, 192]) },
        { name: 'White turkey', ...b, body: [244, 240, 232], breast: [248, 244, 236], wing: [238, 232, 222], wingtip: [240, 236, 228], fan: p => mix([246, 242, 234], [214, 206, 194], .5 + .5 * Math.sin(Math.hypot(p[0], p[1] - .42) * 90)), headc: [214, 120, 120] }]; })() };
}
{ // RABBIT
  C.rabbit = { h: .0052, lod: [3200, 1000], s: .013,
    bones: [['body', null, [0, .12, -.04]], ['chest', 'body', [0, .12, .05]], ['neck', 'chest', [0, .15, .085]], ['head', 'neck', [0, .2, .12]], ['jaw', 'head', [0, .18, .15]], ['earL', 'head', [.018, .235, .105]], ['earR', 'head', [-.018, .235, .105]], ['tail', 'body', [0, .13, -.17]], ['fuL', 'chest', [.035, .1, .08]], ['flL', 'fuL', [.035, .055, .085]], ['ffL', 'flL', [.035, .02, .09]], ['buL', 'body', [.055, .1, -.08]], ['blL', 'buL', [.06, .05, -.1]], ['bfL', 'blL', [.06, .02, -.06]]],
    groups: [{ prims: [E(['body', 'chest'], [0, .125, -.03], [.07, .078, .115], 'fur', .04, [8, 0, 0]), E('body', [0, .125, -.09], [.074, .08, .075], 'fur', .04), E('chest', [0, .115, .055], [.054, .062, .055], 'fur', .04), R('neck', [0, .14, .06], .05, [0, .185, .105], .038, 'fur', .04), E('head', [0, .2, .125], [.04, .04, .052], 'fur', .02), E('head', [0, .188, .165], [.026, .023, .026], 'muz', .018), E('head', [0, .196, .189], [.008, .006, .006], 'nose', .005),
      E('tail', [0, .125, -.172], [.026, .028, .024], 'puff', .01), ...mirror([R('earL', [.018, .232, .106], .013, [.03, .305, .085], .019, 'ear', .012, { flat: [1, 1, 2] }), R('earL', [.03, .305, .085], .018, [.036, .355, .072], .007, 'ear', .01, { flat: [1, 1, 2] }), E('buL', [.055, .09, -.075], [.034, .058, .06], 'fur', .02), R(['blL', 'bfL'], [.06, .03, -.1], .02, [.062, .014, -.015], .015, 'fur', .015), R(['fuL', 'flL'], [.034, .1, .08], .026, [.036, .05, .085], .017, 'fur', .02), R('ffL', [.036, .05, .085], .016, [.036, .013, .105], .013, 'fur', .012)])] }],
    extras: eyes('head', [.0355, .208, .142], .0085, { u: 8, v: 6 }),
    variants: (() => { const b = { eye: [22, 12, 8], glint: GL, nose: [214, 140, 136], puff: [246, 242, 236] };
      const m = (n, c, z) => ({ name: n, ...b, fur: p => mix(mott(c, 50, .1)(p), mix(c, [250, 244, 234], .6), sm(.08, .04, p[1]) * .7), muz: mix(c, [250, 244, 234], .5), ear: p => mix(c, [226, 170, 158], sm(.0, .006, p[2] - (.16 - p[1] * .25)) * .7) });
      return [m('Brown rabbit', [150, 112, 78]), m('White rabbit', [244, 240, 232]), m('Grey rabbit', [132, 130, 130])]; })() };
}
{ // FARMER, built in layers so clothes sit on top of each other
  const skin = 'skin', A = [.5, .5, .5];
  const arm = [[.185, 1.4, -.01], [.3, 1.155, -.005], [.385, .945, .05]];
  C.farmer = { h: .0098, lod: [9000, 3000], s: .025,
    bones: [['hips', null, [0, .95, 0]], ['chest', 'hips', [0, 1.14, 0]], ['neck', 'chest', [0, 1.45, 0]], ['head', 'neck', [0, 1.53, .01]], ['auL', 'chest', arm[0]], ['alL', 'auL', arm[1]], ['ahL', 'alL', arm[2]], ['fuL', 'hips', [.095, .9, 0]], ['flL', 'fuL', [.1, .5, .01]], ['ffL', 'flL', [.1, .1, -.015]]],
    groups: [
      { a: .75, prims: [R('neck', [0, 1.42, -.005], .055, [0, 1.54, .005], .052, skin, .03), E('head', [0, 1.66, .005], [.088, .115, .102], skin, .03), E('head', [0, 1.585, .035], [.064, .06, .066], skin, .05), E('head', [0, 1.545, .07], [.03, .02, .022], skin, .035), R('head', [0, 1.665, .1], .012, [0, 1.632, .121], .0165, skin, .02),
        E('head', [0, 1.592, .098], [.026, .006, .01], 'lip', .008), ...mirror([E('head', [.05, 1.615, .068], [.028, .026, .026], 'cheek', .03), E('head', [.089, 1.645, -.002], [.012, .028, .018], skin, .012), R('head', [.018, 1.694, .101], .0055, [.052, 1.69, .087], .005, 'hair', .006)])] },
      { a: .9, prims: [E('head', [0, 1.69, -.022], [.096, .1, .1], 'hair', .02, null, { disp: p => .006 * noise(p[0] * 60, p[1] * 14, p[2] * 60) }), E('head', [0, 1.6, -.06], [.08, .07, .055], 'hair', .03, null, { disp: p => .006 * noise(p[0] * 60, p[1] * 14, p[2] * 60) }), ...mirror([R('head', [.088, 1.68, .02], .013, [.085, 1.63, .028], .008, 'hair', .015)])] },
      { a: .25, prims: [E('chest', [0, 1.28, 0], [.158, .165, .105], 'shirt', .05), E('chest', [0, 1.4, -.008], [.14, .06, .082], 'shirt', .06), E('hips', [0, 1.08, 0], [.138, .13, .1], 'shirt', .07), R('chest', [0, 1.43, -.004], .072, [0, 1.465, 0], .064, 'shirt', .02),
        ...mirror([E('auL', [.165, 1.39, -.008], [.058, .05, .058], 'shirt', .06), R(['auL', 'alL'], arm[0], .06, arm[1], .05, 'shirt', .04), R('alL', arm[1], .049, [.345, 1.045, .025], .045, 'shirt', .03), E('alL', [.345, 1.045, .025], [.05, .024, .05], 'shirt', .012, [0, 0, 22])])] },
      { a: .75, prims: mirror([R('alL', [.33, 1.08, .02], .037, [.38, .96, .045], .027, skin, .02), E('ahL', [.396, .912, .06], [.024, .046, .036], skin, .02, [0, 0, 16]), R('ahL', [.404, .885, .075], .0125, [.408, .842, .09], .01, skin, .014), R('ahL', [.407, .88, .058], .0125, [.413, .836, .068], .01, skin, .014), R('ahL', [.405, .882, .04], .012, [.41, .842, .046], .0095, skin, .014), R('ahL', [.38, .925, .09], .0125, [.372, .885, .108], .0105, skin, .014)]) },
      { a: .5, prims: [E('hips', [0, 1.0, -.004], [.152, .13, .118], 'denim', .06), E('hips', [0, .93, -.03], [.145, .09, .11], 'denim', .06), R('chest', [0, 1.1, .072], .05, [0, 1.3, .083], .04, 'denim', .05, { flat: [.52, 1, 1.3] }),
        ...mirror([R('chest', [.075, 1.33, .098], .0125, [.086, 1.455, .02], .0125, 'denim', .012), R('chest', [.086, 1.455, .02], .0125, [.06, 1.3, -.108], .0125, 'denim', .012), R('chest', [.06, 1.3, -.108], .0125, [.02, 1.1, -.106], .0125, 'denim', .012), R(['fuL', 'fuL'], [.082, .92, -.004], .094, [.098, .53, .008], .068, 'denim', .05), R('flL', [.098, .53, .008], .068, [.1, .25, -.008], .066, 'denim', .03), E('flL', [.1, .265, -.008], [.074, .022, .076], 'cuff', .012)])] },
      { a: .3, prims: mirror([R('flL', [.1, .3, -.012], .06, [.1, .1, -.018], .053, 'boot', .02), R('ffL', [.1, .075, -.02], .055, [.106, .055, .11], .05, 'boot', .04, { flat: [1, 1.1, 1] }), E('ffL', [.104, .018, .035], [.06, .02, .13], 'sole', .008)]) }],
    extras: [
      ...(() => { const e = ball('head', [.034, 1.663, .0905], [.0155, .0125, .0085], 'white', { a: .05 }), i = ball('head', [.0345, 1.663, .0965], [.0075, .0082, .0045], 'iris', { u: 8, v: 6 }), h = ball('head', [.0375, 1.6665, .1005], .0021, 'glint', { u: 5, v: 4 }); return [e, mirX(e), i, mirX(i), h, mirX(h)]; })(),
      lathe('head', [0, 1.735, -.012], [[.106, .008], [.1, .035], [.092, .08], [.078, .112], [.045, .128], [.0, .13]], 'straw', { rot: [-7, 0, 0], sx: .94 }),
      lathe('head', [0, 1.735, -.012], [[.107, .004], [.112, .008], [.108, .038], [.101, .04]], 'band', { rot: [-7, 0, 0], sx: .95 }),
      lathe('head', [0, 1.735, -.012], [[.095, .0], [.15, -.004], [.2, -.004], [.212, .002], [.2, .006], [.15, .008], [.1, .012]], 'straw', { rot: [-7, 0, 0], sx: .96, u: 32, wob: (a, r) => r > .13 ? (r - .13) * (Math.cos(2 * a) * .34 + .12) : 0 }),
      ...(() => { const b = ball('chest', [.074, 1.325, .112], [.0095, .0095, .004], 'brass', { a: .05 }); return [b, mirX(b)]; })()],
    variants: [['Sam', [214, 158, 126], [92, 54, 30], [178, 44, 38], [58, 84, 128]], ['Rosa', [156, 104, 74], [32, 22, 20], [226, 158, 52], [70, 88, 108]], ['June', [238, 194, 168], [186, 110, 52], [58, 128, 108], [92, 98, 120]], ['Kofi', [104, 68, 48], [22, 18, 18], [74, 112, 172], [104, 84, 64]]].map(([name, s, h, sh, d]) => ({ name, skin: s, lip: mix(s, [170, 70, 66], .5), cheek: mix(s, [220, 100, 80], .16), hair: h, shirt: sh, denim: mott(d, 14, .09), cuff: mix(d, [220, 224, 230], .35), boot: mott([96, 62, 38], 16, .12), sole: [44, 34, 28], white: [240, 236, 230], iris: mix(h, [60, 80, 60], .5), glint: GL, straw: p => mix([222, 186, 112], [190, 148, 80], .5 + .5 * Math.sin(Math.hypot(p[0], p[2]) * 420 + p[1] * 420)), band: [92, 40, 34], brass: [214, 176, 92] })) };
}

/* ---------- bake ---------- */
const chunks = []; let off = 0; const put = ta => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - b.length % 4) % 4, o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return [o, ta.length]; };
const manifest = {}, only = process.argv.slice(2);
for (const [name, c] of Object.entries(C)) {
  if (only.length && !only.includes(name)) continue;
  const t0 = Date.now(), bones = [];
  for (const b of c.bones) bones.push(b);
  for (const b of c.bones) if (/L$/.test(b[0]) && !bones.some(q => q[0] === b[0].replace(/L$/, 'R'))) bones.push([b[0].replace(/L$/, 'R'), b[1] && c.bones.some(q => q[0] === b[1] && /L$/.test(b[1])) ? b[1].replace(/L$/, 'R') : b[1], [-b[2][0], b[2][1], b[2][2]]]);
  const bi = Object.fromEntries(bones.map((b, i) => [b[0], i]));
  const lods = c.lod.map(target => {
    const V = { p: [], n: [], j: [], w: [], cols: c.variants.map(() => []) }, I = [];
    const total = c.groups.reduce((s, g) => s + (g._m ||= mesh(g.prims, c.h)).I.length / 3, 0);
    const extraTris = c.extras.reduce((s, e) => s + e.I.length / 3, 0);
    for (const g of c.groups) {
      const m = g._m, n = m.P.length, pos = new Float32Array(m.P.flat()), key = m.P.map(p => { const { ds, m: mn } = weights(p, g.prims, c.s); return { ds, mn }; });
      const colOf = (v, i) => { const p = m.P[i], { ds, mn } = key[i], s = c.h * .7; let r = [0, 0, 0], W = 0; g.prims.forEach((q, k) => { if (q.cut) return; const a = Math.exp(-(ds[k] - mn) / s); if (a < .02) return; const cc = c.variants[v][q.col]; if (!cc) throw Error(name + ' has no colour ' + q.col); const rgb = typeof cc === 'function' ? cc(p) : cc; W += a; for (let x = 0; x < 3; x++) r[x] += rgb[x] * a; }); return r.map(x => x / W); };
      const at = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const q = colOf(0, i); at.set([...m.N[i], q[0] / 255, q[1] / 255, q[2] / 255], i * 6); }
      const goal = Math.max(60, Math.floor((target - extraTris) * (m.I.length / 3) / total)) * 3;
      const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.I), pos, 3, at, 6, [.35, .35, .35, .5, .5, .5], null, Math.min(goal, m.I.length), .05);
      const map = new Map(), base = V.p.length / 3;
      for (const i of idx) { if (!map.has(i)) { map.set(i, base + map.size); V.p.push(...m.P[i]); V.n.push(...m.N[i]);
        const { w } = weights(m.P[i], g.prims, c.s), e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), S = e.reduce((s, x) => s + x[1], 0); while (e.length < 4) e.push([bones[0][0], 0]);
        const q = e.map(x => Math.round(x[1] / S * 255)); q[0] += 255 - q.reduce((a, b) => a + b); V.j.push(...e.map(x => { if (bi[x[0]] === undefined) throw Error(name + ' bone ' + x[0]); return bi[x[0]]; })); V.w.push(...q);
        c.variants.forEach((_, v) => V.cols[v].push(...colOf(v, i).map(x => Math.max(0, Math.min(255, Math.round(x)))), Math.round((g.a ?? 1) * 255))); }
        I.push(map.get(i)); }
    }
    for (const e of c.extras) { const base = V.p.length / 3; e.P.forEach((p, i) => { V.p.push(...p); V.n.push(...e.N[i]); V.j.push(bi[e.bone], 0, 0, 0); V.w.push(255, 0, 0, 0); c.variants.forEach((v, k) => { const cc = v[e.col], rgb = typeof cc === 'function' ? cc(p) : cc; V.cols[k].push(...rgb.map(x => Math.round(Math.max(0, Math.min(255, x)))), Math.round(e.a * 255)); }); }); for (const i of e.I) I.push(base + i); }
    const n = V.p.length / 3; let mx = 0; for (const v of V.p) mx = Math.max(mx, Math.abs(v));
    const q = new Int16Array(n * 4), nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { q[i * 4 + k] = Math.round(V.p[i * 3 + k] / mx * 32767); nn[i * 4 + k] = Math.round(V.n[i * 3 + k] * 127); }
    return { n, tris: I.length / 3, s: mx, p: put(q), nr: put(nn), j: put(new Uint8Array(V.j)), w: put(new Uint8Array(V.w)), i: put(new Uint16Array(I)), c: V.cols.map(a => put(new Uint8Array(a))) };
  });
  manifest[name] = { bones, lods, variants: c.variants.map(v => v.name) };
  console.log(name.padEnd(11), 'tris', lods.map(l => l.tris).join(' / '), 'verts', lods.map(l => l.n).join(' / '), Date.now() - t0 + 'ms');
}
const out = path.join(here, '..', 'src', 'creatures-data.js');
writeFileSync(out, `// Made by tools/bake.mjs. Do not edit by hand.\nexport const manifest = ${JSON.stringify(manifest)};\nexport const data = "${Buffer.concat(chunks).toString('base64')}";\n`);
console.log('wrote', out, (off / 1024 | 0) + ' KB');
