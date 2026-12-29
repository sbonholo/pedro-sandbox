// Monsters are sculpted at load: soft shapes along bones are melted into one skin, then animated by code.
import * as T from 'three';
import { solid } from './gfx.js';
const { min, max, abs, sqrt, sin, cos, exp, PI, floor, ceil, hypot } = Math;
const nz = (x, y, z) => sin(x * 1.7 + sin(y * 2.3 + z)) * sin(y * 1.9 + sin(z * 2.1 + x * 1.3)) * sin(z * 1.8 + sin(x * 2.2 + y));
export function sculpt(prims, cell, disp = () => 0) {
  const N = prims.length, P = new Float64Array(N * 11); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  prims.forEach((p, i) => { const { a, b = a, r, q = r, k = .1, bone = 0, cut = 0 } = p; P.set([...a, ...b, r, q, k, bone, cut], i * 11); if (!cut) for (let j = 0; j < 3; j++) { lo[j] = min(lo[j], a[j] - r, b[j] - q); hi[j] = max(hi[j], a[j] + r, b[j] + q); } });
  const pad = .06 + cell * 2; lo = lo.map(v => v - pad); hi = hi.map(v => v + pad);
  const one = (i, x, y, z) => { const o = i * 11, ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3] - ax, by = P[o + 4] - ay, bz = P[o + 5] - az, px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz; const t = bb < 1e-9 ? 0 : min(1, max(0, (px * bx + py * by + pz * bz) / bb)); const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; return sqrt(dx * dx + dy * dy + dz * dz) - P[o + 6] - (P[o + 7] - P[o + 6]) * t; };
  const base = (x, y, z) => { let d = 9; for (let i = 0; i < N; i++) { const e = one(i, x, y, z), k = P[i * 11 + 8]; if (P[i * 11 + 10]) { const h = max(k - abs(d + e), 0) / k; d = max(d, -e) + h * h * k * .25; } else { const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } } return d; };
  const f = (x, y, z) => { const d = base(x, y, z); return abs(d) < .16 ? d - disp(x, y, z) : d; };
  const n = [0, 1, 2].map(j => ceil((hi[j] - lo[j]) / cell) + 1), [nx, ny, nzz] = n, V = new Float32Array(nx * ny * nzz), B = 6, id = (i, j, k) => i + nx * (j + ny * k);
  for (let K = 0; K < nzz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    const c = base(lo[0] + (I + B / 2) * cell, lo[1] + (J + B / 2) * cell, lo[2] + (K + B / 2) * cell), far = abs(c) > B * cell * .9 + .1;
    for (let k = K; k < min(nzz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) V[id(i, j, k)] = far ? c : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); }
  const map = new Int32Array(V.length).fill(-1), pos = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nzz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const g = [0, 1, 2, 3, 4, 5, 6, 7].map(c => V[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]); let s = 0; for (const v of g) if (v < 0) s++; if (!s || s === 8) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if (g[a] < 0 !== g[b] < 0) { const t = g[a] / (g[a] - g[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    map[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell); }
  const q4 = (a, b, c, d, fl) => { if (min(a, b, c, d) < 0) return; fl ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nzz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = V[id(i, j, k)] < 0;
    if (v !== V[id(i + 1, j, k)] < 0) q4(map[id(i, j - 1, k - 1)], map[id(i, j, k - 1)], map[id(i, j, k)], map[id(i, j - 1, k)], v);
    if (v !== V[id(i, j + 1, k)] < 0) q4(map[id(i - 1, j, k - 1)], map[id(i - 1, j, k)], map[id(i, j, k)], map[id(i, j, k - 1)], v);
    if (v !== V[id(i, j, k + 1)] < 0) q4(map[id(i - 1, j - 1, k)], map[id(i, j - 1, k)], map[id(i, j, k)], map[id(i - 1, j, k)], v); }
  const nv = pos.length / 3, nor = [], ao = [], si = [], sw = [], e = cell * .5, nb = 1 + max(...prims.map(p => p.bone || 0));
  for (let i = 0; i < nv; i++) { let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; const grad = () => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
    let g = grad(); const d = max(-cell, min(cell, f(x, y, z))); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; g = grad(); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor.push(...g);
    let o = 0; for (const h of [.04, .1, .2]) o += max(0, h - base(x + g[0] * h, y + g[1] * h, z + g[2] * h)) / h; ao.push(max(.12, 1 - o * .62));
    const w = new Array(nb).fill(0); for (let p = 0; p < N; p++) if (!P[p * 11 + 10]) { const b = P[p * 11 + 9], d = max(0, one(p, x, y, z)); w[b] = max(w[b], 1 / (d + .035) ** 4); }
    const top = w.map((v, b) => [v, b]).sort((a, b) => b[0] - a[0]).slice(0, 4); while (top.length < 4) top.push([0, 0]); const S = top.reduce((a, t) => a + t[0], 0); for (const t of top) { sw.push(t[0] / S); si.push(t[1]); } }
  return { pos, nor, ao, si, sw, idx };
}
// Claws, teeth, horns and eyes added onto a sculpt. kind: 1 = bone, 2 = glowing
function spike(m, bone, p, d, len, r, bend = [0, 0, 0], kind = 1) {
  const s0 = m.pos.length / 3, D = new T.Vector3(...d).normalize(), U = new T.Vector3(.3, 1, .2).cross(D).normalize(), W = new T.Vector3().crossVectors(D, U), S = 6, A = 8;
  for (let i = 0; i <= S; i++) { const t = i / S, R = r * (1 - t) ** .75 + .0008, c = [0, 1, 2].map(j => p[j] + D.getComponent(j) * len * t + bend[j] * t * t * len);
    for (let k = 0; k < A; k++) { const a = k / A * PI * 2, n = [0, 1, 2].map(j => U.getComponent(j) * cos(a) + W.getComponent(j) * sin(a)); m.pos.push(...c.map((v, j) => v + n[j] * R)); m.nor.push(...n); m.ao.push(.35 + .65 * min(1, t * 2.2)); m.si.push(bone, 0, 0, 0); m.sw.push(1, 0, 0, 0); m.kind.push(kind); } }
  for (let i = 0; i < S; i++) for (let k = 0; k < A; k++) { const a = s0 + i * A + k, b = s0 + i * A + (k + 1) % A; m.idx.push(a, b, a + A, b, b + A, a + A); } }
function ball(m, bone, p, r, kind = 2) { const g = new T.IcosahedronGeometry(r, 3), s0 = m.pos.length / 3, a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = [a.getX(i), a.getY(i), a.getZ(i)]; m.pos.push(v[0] + p[0], v[1] + p[1], v[2] + p[2]); m.nor.push(...v.map(c => c / r)); m.ao.push(1); m.si.push(bone, 0, 0, 0); m.sw.push(1, 0, 0, 0); m.kind.push(kind); m.idx.push(s0 + i); } }
const mir = p => [-p[0], p[1], p[2]];

// ---- The four body plans. Each gives bones [name, parent, position] and shapes along them.
function ripper() {
  const B = [['hips', -1, [0, 1.08, -.05]], ['spine', 0, [0, 1.28, 0]], ['chest', 1, [0, 1.56, .14]], ['neck', 2, [0, 1.8, .34]], ['head', 3, [0, 1.92, .5]], ['jaw', 4, [0, 1.86, .52]]], b = {}, P = [], sides = [1, -1];
  sides.forEach((s, i) => { const n = 'LR'[i], x = v => [v[0] * s, v[1], v[2]]; B.push(['arm' + n, 2, x([.29, 1.7, .18])], ['fore' + n, 6 + i * 7, x([.6, 1.34, .1])], ['hand' + n, 7 + i * 7, x([.8, .86, .28])], ['leg' + n, 0, x([.15, 1.04, -.03])], ['shin' + n, 9 + i * 7, x([.24, .62, .2])], ['ank' + n, 10 + i * 7, x([.23, .27, -.14])], ['foot' + n, 11 + i * 7, x([.23, .07, .02])]); });
  B.forEach((v, i) => b[v[0]] = i); const p = (bone, a, bb, r, q, k = .09, cut = 0) => P.push({ bone: b[bone], a, b: bb, r, q, k, cut });
  p('hips', [-.09, 1.05, -.05], [.09, 1.05, -.05], .12, .12); p('spine', [0, 1.1, -.03], [0, 1.4, .04], .105, .12, .12); p('chest', [0, 1.45, .08], [0, 1.7, .2], .2, .17, .14); p('chest', [-.2, 1.66, .16], [.2, 1.66, .16], .12, .12, .12); p('chest', [0, 1.42, -.06], [0, 1.78, .04], .1, .12, .1);
  p('neck', [0, 1.74, .22], [0, 1.9, .44], .1, .085, .08); p('head', [0, 1.98, .46], [0, 1.93, .72], .125, .075, .07); p('head', [0, 2.03, .36], [0, 2.02, .5], .1, .12, .07); p('head', [-.075, 1.97, .62], [.075, 1.97, .62], .05, .05, .04); p('jaw', [0, 1.83, .48], [0, 1.795, .7], .062, .05, .025);
  for (let i = 0; i < 4; i++) for (const s of sides) p('chest', [s * .06, 1.44 + i * .075, .25 + i * .02], [s * .19, 1.42 + i * .075, .1], .026, .02, .035);
  sides.forEach((s, i) => { const n = 'LR'[i], x = (a, y, z) => [a * s, y, z]; p('arm' + n, x(.25, 1.7, .18), x(.34, 1.65, .16), .115, .1, .09); p('arm' + n, x(.32, 1.64, .16), x(.6, 1.34, .1), .09, .056); p('fore' + n, x(.6, 1.34, .1), x(.7, 1.1, .19), .066, .082, .05); p('fore' + n, x(.7, 1.1, .19), x(.8, .86, .28), .07, .04, .05); p('hand' + n, x(.8, .86, .28), x(.82, .78, .33), .055, .055, .04);
    [[.75, .66, .36], [.8, .63, .4], [.87, .64, .39], [.9, .74, .3]].forEach((f, j) => p('hand' + n, x(.82, .78, .33), x(...f), .03, .02, .02)); p('leg' + n, x(.14, 1.03, -.03), x(.24, .62, .2), .125, .065); p('shin' + n, x(.24, .62, .2), x(.23, .27, -.14), .072, .042, .05); p('ank' + n, x(.23, .27, -.14), x(.23, .07, .02), .045, .05, .04); for (const t of [-.06, 0, .06]) p('foot' + n, x(.23, .06, .0), x(.23 + t, .035, .19), .045, .025, .03); });
  p('head', [-.085, 1.995, .72], [-.085, 1.995, .74], .036, .036, .03, 1); p('head', [.085, 1.995, .72], [.085, 1.995, .74], .036, .036, .03, 1);
  return { B, P, cell: .024, extra(m) { for (const s of sides) { ball(m, b.head, [s * .072, 1.992, .7], .027); ball(m, b.head, [s * .105, 2.03, .62], .016); ball(m, b.head, [s * .1, 1.955, .71], .013); for (let i = 0; i < 6; i++) { spike(m, b.head, [s * (.016 + i * .013), 1.89 + i * .004, .775 - i * .032], [s * .1, -1, .15], .075 - i * .007, .0095); spike(m, b.jaw, [s * (.013 + i * .011), 1.83 + i * .003, .735 - i * .032], [s * .1, 1, .1], .06 - i * .006, .0085); } spike(m, b.head, [s * .07, 2.09, .42], [s * .5, .7, -.8], .3, .032, [0, .5, .1]);
      const n = s > 0 ? 'L' : 'R'; [[.75, .66, .36], [.8, .63, .4], [.87, .64, .39], [.9, .74, .3]].forEach(f => spike(m, b['hand' + n], [f[0] * s, f[1], f[2]], [0, -.85, .5], .17, .018, [0, .1, -.4])); for (const t of [-.06, 0, .06]) spike(m, b['foot' + n], [(.23 + t) * s, .035, .19], [t * 2, -.1, 1], .08, .016, [0, -.4, 0]); }
    for (let i = 0; i < 7; i++) spike(m, i < 3 ? b.spine : b.chest, [0, 1.2 + i * .1, -.13 + i * i * .006], [0, .4, -1], .12 + .1 * sin(i / 6 * PI), .024, [0, .5, 0]); },
    disp: (x, y, z) => .012 * nz(x * 9, y * 9, z * 9) + .007 * sin(y * 60 + sin(x * 20) * 2) * (z > .1 && y < 1.7 && y > 1 ? 1 : .25), hit: [['head', [0, .04, .12], .2, 1], ['chest', [0, .05, .04], .31, 0], ['hips', [0, .05, 0], .24, 0], ['legL', [.05, -.25, .1], .16, 0], ['legR', [-.05, -.25, .1], .16, 0], ['foreL', [.1, -.2, .1], .13, 0], ['foreR', [-.1, -.2, .1], .13, 0]] };
}
function crawler() {
  const B = [['body', -1, [0, .52, 0]], ['front', 0, [0, .55, .22]], ['head', 1, [0, .56, .5]], ['jaw', 2, [0, .5, .52]], ['tail', 0, [0, .56, -.35]], ['tail2', 4, [0, .72, -.72]], ['tail3', 5, [0, 1.02, -.92]]], b = {}, P = [], legs = [];
  for (const [li, z] of [.3, .02, -.26].entries()) for (const s of [1, -1]) { const n = li + (s > 0 ? 'L' : 'R'), i = B.length, dz = (li - 1) * -.22; B.push(['t' + n, li ? 0 : 1, [s * .16, .54, z]], ['f' + n, i, [s * .5, .84, z + dz * .6]]); legs.push({ n, s, z, dz, ph: (li + (s > 0 ? 0 : 1)) % 2 * PI }); }
  B.forEach((v, i) => b[v[0]] = i); const p = (bone, a, bb, r, q, k = .08, cut = 0) => P.push({ bone: b[bone], a, b: bb, r, q, k, cut });
  p('body', [0, .52, .05], [0, .56, -.3], .17, .2, .1); p('front', [0, .56, .16], [0, .58, .36], .19, .15, .1); p('head', [0, .6, .46], [0, .57, .74], .14, .08, .08); p('head', [-.08, .62, .55], [.08, .62, .55], .07, .07, .05); p('jaw', [0, .475, .48], [0, .455, .72], .065, .045, .02);
  p('tail', [0, .56, -.35], [0, .72, -.72], .13, .075, .1); p('tail2', [0, .72, -.72], [0, 1.02, -.92], .075, .05); p('tail3', [0, 1.02, -.92], [0, 1.28, -.78], .05, .075, .04);
  for (const l of legs) { const k = [l.s * .5, .84, l.z + l.dz * .6], f = [l.s * .82, .03, l.z + l.dz * 1.6]; p('t' + l.n, [l.s * .14, .54, l.z], k, .075, .042, .06); p('f' + l.n, k, f, .05, .014, .03); }
  return { B, P, legs, cell: .022, extra(m) { for (const s of [1, -1]) { for (const [x, y, z, r] of [[.075, .64, .71, .026], [.105, .67, .62, .02], [.045, .67, .7, .015], [.115, .63, .65, .013]]) ball(m, b.head, [x * s, y, z], r); for (let i = 0; i < 6; i++) { spike(m, b.head, [s * (.014 + i * .013), .515, .8 - i * .035], [s * .1, -1, .2], .08 - i * .008, .01); spike(m, b.jaw, [s * (.012 + i * .012), .49, .755 - i * .035], [s * .1, 1, .2], .06 - i * .006, .009); } spike(m, b.jaw, [s * .07, .46, .66], [s * .8, 0, 1], .26, .024, [-s * .9, .1, .1]); }
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) spike(m, i < 3 ? b.body : b.front, [s * .07, .7, -.32 + i * .13], [s * .4, 1, -.6], .16, .022, [0, 0, -.4]); spike(m, b.tail3, [0, 1.3, -.76], [0, .3, 1], .28, .045, [0, -.7, 0], 1); for (const l of legs) spike(m, b['f' + l.n], [l.s * .82, .06, l.z + l.dz * 1.6], [l.s * .2, -1, 0], .08, .014); },
    disp: (x, y, z) => .014 * nz(x * 11, y * 11, z * 11) + .013 * max(0, sin(z * 38)) * (y > .55 && abs(x) < .3 ? 1 : 0), hit: [['head', [0, .03, .14], .19, 1], ['front', [0, .02, .05], .24, 0], ['body', [0, .02, -.12], .28, 0], ['tail2', [0, .1, -.05], .15, 0]] };
}
function drifter() {
  const B = [['body', -1, [0, 0, 0]], ['eye', 0, [0, .06, .2]], ['jaw', 0, [0, -.2, .12]]], b = {}, P = [], tn = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + .2, x = cos(a), z = sin(a), k = B.length; const len = .34 + .1 * (i % 3); for (let j = 0; j < 4; j++) B.push([`k${i}${j}`, j ? k + j - 1 : 0, [x * (.26 + .05 * j), -.24 - j * len, z * (.26 + .05 * j) - .06 * j]]); tn.push({ i, a, x, z, len }); }
  B.forEach((v, i) => b[v[0]] = i); const p = (bone, a, bb, r, q, k = .09, cut = 0) => P.push({ bone: b[bone], a, b: bb, r, q, k, cut });
  p('body', [0, .1, -.05], [0, .16, -.12], .4, .36, .1); p('body', [0, -.12, 0], [0, -.2, 0], .3, .24, .12); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; p('body', [cos(a) * .2, .36, sin(a) * .2 - .1], [cos(a) * .34, -.06, sin(a) * .34 - .04], .09, .11, .07); }
  p('body', [0, .06, .42], [0, .06, .5], .185, .2, .07, 1); p('jaw', [0, -.27, .2], [0, -.3, .3], .11, .07, .05);
  for (const t of tn) for (let j = 0; j < 4; j++) { const q = j2 => [t.x * (.26 + .05 * j2), -.24 - j2 * t.len, t.z * (.26 + .05 * j2) - .06 * j2]; p(`k${t.i}${j}`, q(j), q(j + 1), .075 - j * .016, .06 - j * .016, .05); }
  return { B, P, tn, cell: .027, extra(m) { ball(m, b.eye, [0, .06, .24], .165, 3); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; spike(m, b.body, [cos(a) * .19, .06 + sin(a) * .19, .37], [-cos(a) * .5, -sin(a) * .5, 1], .1, .014, [-cos(a) * .4, -sin(a) * .4, 0]); } for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; spike(m, b.body, [cos(a) * .25, .4, sin(a) * .25 - .1], [cos(a) * .6, 1, sin(a) * .6], .2, .03, [cos(a) * .5, .2, sin(a) * .5]); } for (const t of tn) spike(m, b[`k${t.i}3`], [t.x * .46, -.22 - 4 * t.len, t.z * .46 - .24], [t.x * .3, -1, t.z * .3], .16, .014); },
    disp: (x, y, z) => .02 * nz(x * 8, y * 8, z * 8) + .01 * sin(Math.atan2(z, x) * 14) * (y > -.1 ? 1 : 0), hit: [['eye', [0, 0, .06], .21, 1], ['body', [0, .05, -.06], .44, 0]] };
}
function brute(boss) {
  const B = [['hips', -1, [0, 1.2, -.35]], ['spine', 0, [0, 1.5, -.12]], ['chest', 1, [0, 1.95, .15]], ['neck', 2, [0, 2.12, .55]], ['head', 3, [0, 2.12, .75]], ['jaw', 4, [0, 1.98, .78]]], b = {}, P = [], sides = [1, -1];
  sides.forEach((s, i) => { const x = v => [v[0] * s, v[1], v[2]], n = 'LR'[i]; B.push(['arm' + n, 2, x([.66, 2.12, .22])], ['fore' + n, 6 + i * 6, x([1.02, 1.36, .22])], ['hand' + n, 7 + i * 6, x([1.02, .52, .55])], ['leg' + n, 0, x([.3, 1.15, -.35])], ['shin' + n, 9 + i * 6, x([.46, .64, -.08])], ['foot' + n, 10 + i * 6, x([.44, .14, -.32])]); });
  B.forEach((v, i) => b[v[0]] = i); const p = (bone, a, bb, r, q, k = .16, cut = 0) => P.push({ bone: b[bone], a, b: bb, r, q, k, cut });
  p('hips', [-.18, 1.2, -.35], [.18, 1.2, -.35], .27, .27); p('spine', [0, 1.35, -.25], [0, 1.75, 0], .34, .44, .2); p('chest', [-.3, 1.98, .12], [.3, 1.98, .12], .46, .46, .2); p('chest', [0, 2.3, -.1], [0, 2.05, -.3], .34, .3, .2); p('chest', [-.24, 1.76, .42], [.24, 1.76, .42], .25, .25, .12);
  p('neck', [0, 2.1, .4], [0, 2.13, .65], .27, .22); p('head', [0, 2.2, .72], [0, 2.1, 1.02], .22, .15, .1); p('head', [-.13, 2.22, .88], [.13, 2.22, .88], .1, .1, .08); p('jaw', [0, 1.95, .74], [0, 1.9, 1.04], .16, .12, .04); p('chest', [0, 1.74, .8], [0, 1.72, 1], .19, .22, .08, 1);
  sides.forEach((s, i) => { const n = 'LR'[i], x = (a, y, z) => [a * s, y, z]; p('arm' + n, x(.62, 2.16, .16), x(.8, 2.0, .2), .36, .3); p('arm' + n, x(.8, 1.95, .2), x(1.02, 1.36, .22), .25, .18); p('fore' + n, x(1.02, 1.36, .22), x(1.04, .95, .4), .21, .27, .12); p('fore' + n, x(1.04, .95, .4), x(1.02, .52, .55), .27, .17, .12); p('hand' + n, x(1.02, .46, .56), x(1.02, .3, .62), .2, .19, .1); for (const t of [-.16, -.02, .12]) p('hand' + n, x(1.02 + t, .28, .7), x(1.02 + t, .1, .8), .085, .07, .05); p('hand' + n, x(.88, .4, .6), x(.76, .2, .74), .08, .06, .06);
    p('leg' + n, x(.3, 1.12, -.35), x(.46, .64, -.08), .27, .19); p('shin' + n, x(.46, .64, -.08), x(.44, .16, -.32), .19, .12, .1); p('foot' + n, x(.44, .13, -.3), x(.46, .09, .04), .13, .12, .1); });
  return { B, P, cell: boss ? .04 : .038, extra(m) { ball(m, b.chest, [0, 1.74, .66], .18, 3); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; spike(m, b.chest, [cos(a) * .2, 1.74 + sin(a) * .2, .68], [-cos(a) * .35, -sin(a) * .35, 1], .15, .026, [-cos(a) * .5, -sin(a) * .5, 0]); } for (const s of sides) { ball(m, b.head, [s * .12, 2.2, 1.0], .036); ball(m, b.head, [s * .17, 2.26, .92], .022); for (let i = 0; i < 6; i++) { spike(m, b.jaw, [s * (.02 + i * .03), 2.0, 1.13 - i * .05], [s * .15, 1, .2], i === 2 ? .26 : .12, i === 2 ? .035 : .02); spike(m, b.head, [s * (.02 + i * .028), 2.02, 1.12 - i * .045], [s * .1, -1, .2], .11, .017); }
      const n = s > 0 ? 'L' : 'R'; for (const t of [-.16, -.02, .12]) spike(m, b['hand' + n], [(1.02 + t) * s, .1, .8], [0, -.4, 1], .16, .045, [0, -.5, 0]); for (let i = 0; i < 4; i++) spike(m, b['arm' + n], [s * (.6 + i * .13), 2.46 - i * .08, .06 + i * .04], [s * (.3 + i * .3), 1, -.3], .34 - i * .04, .075, [0, 0, -.3]); for (let i = 0; i < 3; i++) spike(m, b['fore' + n], [s * 1.24, 1.15 - i * .17, .34 + i * .06], [s, .5, -.3], .22, .05, [0, .4, 0]);
      spike(m, b.head, [s * .17, 2.32, .78], [s, .45, boss ? -.2 : .2], boss ? 1 : .42, boss ? .1 : .07, [-s * .5, .75, boss ? .1 : .7]); if (boss) { spike(m, b.head, [s * .1, 2.36, .7], [s * .5, 1, -.5], .6, .06, [0, .4, .3]); ball(m, b.head, [s * .06, 2.27, 1.0], .026); for (let i = 0; i < 4; i++) spike(m, b.chest, [s * .22, 2.4 - i * .16, -.35 - i * .04], [s * .5, .8, -1], .6 - i * .08, .07, [0, .5, 0]); } }
    for (let i = 0; i < 6; i++) spike(m, i < 2 ? b.spine : b.chest, [0, 1.6 + i * .17, -.52 + i * .02], [0, .7, -1], .24 + .16 * sin(i / 5 * PI), .06, [0, .4, 0]); },
    disp: (x, y, z) => .035 * nz(x * 5, y * 5, z * 5) + .018 * nz(x * 13, y * 13, z * 13) + .02 * max(0, sin(y * 17 + sin(x * 5))) * (z < 0 ? 1 : 0), hit: [['head', [0, .06, .14], .3, 1], ['chest', [0, -.21, .55], .24, 1], ['chest', [0, 0, 0], .66, 0], ['hips', [0, .1, 0], .42, 0], ['armL', [.15, -.2, 0], .34, 0], ['armR', [-.15, -.2, 0], .34, 0], ['foreL', [0, -.4, .15], .3, 0], ['foreR', [0, -.4, .15], .3, 0], ['shinL', [0, -.1, 0], .26, 0], ['shinR', [0, -.1, 0], .26, 0]] };
}
export const KINDS = {
  ripper: { make: ripper, hp: 60, speed: 4.7, dmg: 14, pts: 100, reach: 2, col: 0x9a7f72, glow: 0xff5a1e, scale: 1, rad: .5, tall: 2.2, bump: .9 },
  crawler: { make: crawler, hp: 32, speed: 6.4, dmg: 10, pts: 80, reach: 1.5, col: 0x6d6250, glow: 0xffc02e, scale: 1.12, rad: .5, tall: 1, bump: .9 },
  drifter: { make: drifter, hp: 48, speed: 3.2, dmg: 13, pts: 130, reach: 18, col: 0x8d6f86, glow: 0x9cff4a, scale: 1.1, rad: .55, tall: 1, fly: 3, bump: .8 },
  brute: { make: brute, hp: 320, speed: 3, dmg: 26, pts: 400, reach: 3.3, col: 0x6f6a66, glow: 0xff3a12, scale: 1.02, rad: 1, tall: 2.7, bump: 1.3 },
  boss: { make: () => brute(true), hp: 2100, speed: 3.3, dmg: 30, pts: 3000, reach: 5.6, col: 0x54464c, glow: 0xff2050, scale: 1.9, rad: 1.8, tall: 5, bump: 1.4 } };
export function buildKind(k, coarse = 1) {
  const K = KINDS[k], d = K.def = K.make(), m = sculpt(d.P, d.cell * coarse, d.disp); m.kind = new Array(m.pos.length / 3).fill(0); d.extra(m);
  const g = K.geo = new T.BufferGeometry(), F = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', F(m.pos, 3)); g.setAttribute('normal', F(m.nor, 3)); g.setAttribute('color', F(m.ao.flatMap(a => [a, a, a]), 3)); g.setAttribute('aK', F(m.kind, 1)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(m.si, 4)); g.setAttribute('skinWeight', F(m.sw, 4)); g.setIndex(m.idx); K.tris = m.idx.length / 3;
}
const HEAD = `varying float vK;varying vec3 vBp;uniform vec3 uGlow,uSun;uniform float uDis,uHit,uPow,uT,uIce;
float ds(vec3 p){return texture2D(tB,p.xy*.9+p.z*.4).z*.6+texture2D(tB,p.zy*2.1).z*.4;}`;
export function newMonster(kind) {
  const K = KINDS[kind], d = K.def, u = { uGlow: { value: new T.Color(K.glow) }, uSun: { value: new T.Color }, uDis: { value: 1 }, uHit: { value: 0 }, uPow: { value: 0 }, uT: { value: 0 }, uIce: { value: 0 } };
  const mat = solid('skin', { key: 'mon', color: 0xffffff, scale: kind === 'boss' ? .55 : kind === 'brute' ? .7 : 1.15, bump: K.bump * 1.5, uni: { ...u, uC: { value: new T.Color(K.col) } }, roughness: 1,
    vhead: 'attribute float aK;varying float vK;varying vec3 vBp;', vert: 'vK=aK;vBp=position;', head: HEAD + 'uniform vec3 uC;',
    extra: `float n0=ds(vBp),cut=uDis*1.15-.08;if(n0<cut)discard;float ao=vColor.r;float bone=step(.5,vK)*step(vK,1.5),eye=step(1.5,vK);
      vec3 sk=uC*mix(vec3(.55,.42,.42),vec3(1.12,1.05,.95),alb.r*1.3)*alb.r*1.25;float belly=smoothstep(-.2,.9,-vTn.y)*.35;sk=mix(sk,sk*vec3(1.5,1.05,.9),belly);
      alb=mix(sk,mix(vec3(.16,.11,.075),vec3(.66,.58,.45),ao),bone);rg=mix(rg*.95,.42,bone);bn*=1.-max(bone,eye)*.92;
      alb=mix(alb,vec3(.02),eye);rg=mix(rg,.12,eye);alb=mix(alb,vec3(.35,.6,.8)*(.4+alb),uIce*.6);
      float pul=.6+.4*sin(uT*3.+vBp.y*5.);emi+=uGlow*b.w*(1.-bone)*(1.-eye)*(.5+3.5*uPow)*pul*ao;
      if(vK>2.5){vec3 e=normalize(vTn);float r=length(e.xy);float iris=smoothstep(.62,.5,r),pup=smoothstep(.12,.2,abs(e.x)+abs(e.y)*.22);float fib=.6+.4*sin(atan(e.y,e.x)*38.+r*9.);emi+=mix(vec3(.10,.03,.02),uGlow*fib*(2.2+5.*uPow)*pup,iris*step(0.,e.z));}
      else emi+=eye*uGlow*(5.+6.*uPow);
      emi+=uGlow*smoothstep(.09,.0,n0-cut)*step(.001,uDis)*7.;emi+=vec3(1.,.75,.5)*uHit*(.22+.5*alb);`,
    after: `{vec3 V=normalize(vViewPosition);float fr=pow(1.-saturate(dot(V,normal)),3.);vec3 L=normalize((viewMatrix*vec4(SUNV,0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*pow(saturate(dot(V,normal)),1.4)*vColor.r*FILL;totalEmissiveRadiance+=uSun*fr*pow(saturate(dot(-V,L)*.5+.5),4.)*.16*vColor.r*(1.-eye);}` });
  const oc = mat.onBeforeCompile; mat.onBeforeCompile = s => { oc(s); s.fragmentShader = s.fragmentShader.replace('SUNV', 'vec3(.0970,.2230,-.9700)').replace('FILL', '.34'); };
  const bones = d.B.map(([n, p, q]) => { const o = new T.Bone; o.name = n; const pp = p < 0 ? [0, 0, 0] : d.B[p][2]; o.position.set(q[0] - pp[0], q[1] - pp[1], q[2] - pp[2]); o.userData.y = o.position.y; return o; }), by = {};
  d.B.forEach(([n, p], i) => { by[n] = bones[i]; if (p >= 0) bones[p].add(bones[i]); });
  const mesh = new T.SkinnedMesh(K.geo, mat); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.scale.setScalar(K.scale);
  return { kind, K, d, mesh, u, b: by, bones, hits: d.hit.map(([n, o, r, c]) => ({ bone: by[n], o: new T.Vector3(...o), r: r * K.scale, crit: c, w: new T.Vector3 })) };
}
// ---- Movement. m.gait 0..1 = how fast, m.atk 0..1 windup, m.swing 0..1 strike, m.dead seconds
export function animate(m, t, dt) {
  const k = 1 - exp(-dt * 14), b = m.b, s = m.seed, r = (n, x, y = 0, z = 0) => { const o = b[n].rotation; o.x += (x - o.x) * k; o.y += (y - o.y) * k; o.z += (z - o.z) * k; };
  const g = m.gait, w = m.atk, h = m.swing, br = sin(t * 2 + s), fl = m.flinch, D = min(1, m.dead * 2.2), p = m.phase, up = (n, y) => b[n].position.y += (b[n].userData.y + y - b[n].position.y) * k;
  const look = max(-.7, min(.7, m.lookX || 0)), lookY = max(-.5, min(.6, m.lookY || 0));
  if (m.kind === 'ripper') {
    up('hips', -abs(sin(p)) * .07 * g - .05 * g - w * .16 - D * .72); r('hips', .16 * g + D * .5, sin(p) * .1 * g, sin(p) * .06 * g); r('spine', .06 + .16 * g + .3 * w - .35 * h + D * .5 - fl * .5, -sin(p) * .16 * g + (h - w) * .5 * m.hand, 0); r('chest', .05 * br + .1 * g + .15 * w + D * .5 - fl * .4, -sin(p) * .14 * g + (h * 1.1 - w * .6) * m.hand, 0);
    r('neck', -.2 * g + D * .6 - w * .2, look * .5, 0); r('head', -.16 * g - lookY + sin(t * 7 + s) * .04 + D * .5 - w * .2, look * .5, sin(t * 1.3 + s) * .1); r('jaw', .15 + .12 * br + .7 * max(w, h) + m.roar * .75 + D * .4);
    for (const [n, q, sd] of [['L', 0, 1], ['R', PI, -1]]) { const S = sin(p + q), C = cos(p + q), a = m.hand === sd ? 1 : .35; r('leg' + n, -S * .85 * g - .2 * w - D * 1.1, 0, sd * D * .4); r('shin' + n, max(0, C) * 1.1 * g + .3 * w + D * 1.7); r('ank' + n, -max(0, C) * .5 * g - .1 * w - D * .5); r('foot' + n, max(0, S) * .4 * g);
      r('arm' + n, S * .7 * g + .06 * br - w * 1.9 * a + h * 0.1 - 1.0 * h * a, 0, sd * (-.34 + .75 * w * a - .3 * g * .5 - h * .9 * a) + sd * D * .7); r('fore' + n, -.35 * g - .3 - .9 * w * a - .2 * h - m.roar * .5, 0, sd * -.12); r('hand' + n, .2 - .4 * w + .7 * h, 0, 0); }
  } else if (m.kind === 'crawler') {
    up('body', .015 * br - w * .2 - D * .36 + sin(p * 2) * .02 * g); r('body', -m.air * .45 - w * .06 + fl * .2, sin(p) * .06 * g, sin(p) * .05 * g + D * 2.3 * m.hand); r('front', w * .12 - m.air * .2, 0, 0); r('head', -w * .3 - lookY * .6 + .05 * br + D * .4, look * .8, 0); r('jaw', .12 + .8 * max(w, h, m.air) + .1 * sin(t * 17 + s) * (1 - g)); r('tail', .1 * br - .4 * m.air, sin(t * 2 + s) * .25, 0); r('tail2', .2 * w + .1 * br, sin(t * 2.3 + s) * .25); r('tail3', .25 * w - .3 * h, sin(t * 2.6 + s) * .3);
    for (const l of m.d.legs) { const S = sin(p + l.ph), C = max(0, cos(p + l.ph)); r('t' + l.n, 0, -l.s * S * .5 * g - l.s * m.air * .4, l.s * (C * .45 * g + w * .3 - m.air * .3 + D * .9)); r('f' + l.n, 0, 0, l.s * (-C * .3 * g + w * .2 + m.air * .6 - D * 1.9)); }
  } else if (m.kind === 'drifter') {
    r('body', .25 * g + .06 * br - w * .35 + h * .5 - lookY * .8 + fl * .4, 0, .08 * sin(t * 1.4 + s) + D * .8); r('jaw', .2 + .1 * br + w * .8 + h * .5); r('eye', 0, look * .4 + .06 * sin(t * 3 + s)); b.eye.scale.setScalar(1 + w * .16);
    for (const q of m.d.tn) for (let j = 0; j < 4; j++) { const f = t * 2.2 + q.i * 1.3 - j * .8 + s, a = .1 + .1 * j + .25 * w; r(`k${q.i}${j}`, sin(f) * .2 + .22 * g * (j ? 1 : .6) - q.z * -a * w, 0, cos(f * .8) * .16 + q.x * a * w); }
  } else {
    up('hips', -abs(sin(p)) * .08 * g + .02 * br - D * .75 + w * .12); r('hips', -.42 * w + .3 * h + .06 * g + D * .3, 0, sin(p) * .06 * g); r('spine', -.42 * w + .4 * h + .03 * br + D * .4 - fl * .12, -sin(p) * .08 * g); r('chest', -.2 * w + .25 * h + .02 * br + D * .3, -sin(p) * .08 * g + look * .2); r('neck', .3 * w - .1 * h + D * .3, look * .4); r('head', .35 * w - lookY * .5 - .2 * h + D * .5, look * .4, sin(t * 1.1 + s) * .06); r('jaw', .1 + .05 * br + .55 * max(w, h) + m.roar * .7);
    for (const [n, q, sd] of [['L', 0, 1], ['R', PI, -1]]) { const S = sin(p + q), C = max(0, cos(p + q)); r('leg' + n, S * .5 * g + .5 * w - D * .9, 0, sd * .06); r('shin' + n, C * .5 * g + D * 1.3); r('foot' + n, -.2 * C * g); r('arm' + n, -S * .55 * g - 2.1 * w - .75 * h - m.roar * .3, 0, sd * (.1 * br * .4 + .4 * w + D * .6 + m.roar * .7)); r('fore' + n, -C * .5 * g - .7 * w + .35 * h - D * .4); r('hand' + n, C * .35 * g + .2 * h); }
  }
}
