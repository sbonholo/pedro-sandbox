// The three monster species of the Fallen City: Shadow (fast stalker), Brute (armoured bruiser, plus its Alpha),
// and Sky Reaper (flier). Each has its own skeleton, model, movement and attacks. Copies share one geometry.
import * as THREE from '../three.js';
import * as G from '../gfx/geo.js';
import { Rig } from './rig.js';
import { clamp, lerp, angTo, wrapPi, sat, smooth, ease } from '../core/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const _a = V(), _b = V(), _c = V(), UP = V(0, 1, 0);
const VIOLET = new THREE.Color(0.55, 0.25, 1.0), ORANGE = new THREE.Color(1.0, 0.42, 0.08), GREEN = new THREE.Color(0.3, 1.0, 0.45), RED = new THREE.Color(1, 0.12, 0.16);
const TPL = {};

// ---------------------------------------------------------------- models
function shadowTpl() {
  const D = [['root', null, 0, 0, 0], ['body', 'root', 0, 1.0, -0.2], ['chest', 'body', 0, 1.08, 0.45], ['neck', 'chest', 0, 1.16, 0.85], ['head', 'neck', 0, 1.1, 1.2], ['jaw', 'head', 0, 1.03, 1.24], ['t1', 'body', 0, 1.0, -0.6], ['t2', 't1', 0, 0.95, -1.15], ['t3', 't2', 0, 0.86, -1.7]];
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) D.push(['fu' + n, 'chest', 0.26 * s, 1.02, 0.5], ['fl' + n, 'fu' + n, 0.33 * s, 0.56, 0.40], ['fp' + n, 'fl' + n, 0.33 * s, 0.11, 0.6], ['hu' + n, 'body', 0.22 * s, 0.98, -0.38], ['hl' + n, 'hu' + n, 0.3 * s, 0.55, -0.14], ['hp' + n, 'hl' + n, 0.3 * s, 0.23, -0.52]);
  const rig = new Rig(D), I = (n) => rig.i(n), uv = (g) => G.boxUV(g, 1.7), K = 'body';
  rig.blend(K, uv(G.tube([[0, 1.0, -0.72], [0, 1.02, -0.25], [0, 1.1, 0.28], [0, 1.15, 0.72]], [0.12, 0.2, 0.3, 0.19], 10, 14).scale(0.8, 1, 1)), (x, y, z) => [I('body'), I('chest'), smooth(-0.25, 0.45, z)]);
  rig.blend(K, uv(G.tube([[0, 1.15, 0.68], [0, 1.2, 0.95], [0, 1.14, 1.22]], [0.19, 0.13, 0.11], 8, 8)), (x, y, z) => [I('chest'), I('neck'), smooth(0.7, 0.98, z)]);
  rig.part('head', K, uv(G.crease(G.hull([[0, 0.06, 0.46], [0.07, 0.0, 0.40], [-0.07, 0.0, 0.40], [0.14, 0.09, 0.02], [-0.14, 0.09, 0.02], [0, 0.2, 0.06], [0.1, -0.05, 0.04], [-0.1, -0.05, 0.04], [0, 0.17, -0.14], [0.08, 0.13, 0.26], [-0.08, 0.13, 0.26], [0.1, 0.02, -0.12], [-0.1, 0.02, -0.12]]), 24)));
  rig.part('jaw', K, uv(G.crease(G.hull([[0, -0.02, 0.36], [0.07, 0.0, 0.3], [-0.07, 0.0, 0.3], [0.09, 0.0, -0.06], [-0.09, 0.0, -0.06], [0, -0.07, 0.1]]), 24)));
  for (const s of [-1, 1]) {
    rig.part('head', 'glow', G.xf(G.box(0.02, 0.026, 0.17), [s * 0.098, 0.115, 0.17], [0, s * 18, 0]));
    rig.part('head', K, uv(G.xf(G.crease(G.plate([[0, 0], [0.09, 0.03], [0.42, 0.20], [0.12, 0.10]], 0.03, 0.008)), [s * 0.1, 0.14, -0.05], [0, s * 100 + 90, s * -14])));
    for (let i = 0; i < 3; i++) rig.part('jaw', 'glow', G.cone(0.014, 0.07, 4).translate(s * (0.03 + i * 0.018), 0.035, 0.3 - i * 0.07));
  }
  for (let i = 0; i < 7; i++) { const z = -0.55 + i * 0.2, h = 0.16 + 0.16 * Math.sin(i * 0.9 + 0.5); rig.part(z < 0.2 ? 'body' : 'chest', K, uv(G.xf(G.cone(0.05, h, 4), [0, (z < 0.2 ? 0.2 : 0.22 + (z - 0.2) * 0.05) + h / 2 - 0.03, z - (z < 0.2 ? -0.2 : 0.45)], [-22, 0, 0]))); }
  rig.blend(K, uv(G.tube([[0, 1.0, -0.6], [0, 0.95, -1.15], [0, 0.86, -1.7], [0, 0.82, -2.25]], [0.12, 0.08, 0.05, 0.012], 7, 14)), (x, y, z) => (z > -1.15 ? [I('t1'), I('t2'), smooth(-0.7, -1.15, z)] : [I('t2'), I('t3'), smooth(-1.25, -1.7, z)]));
  rig.part('t3', K, uv(G.xf(G.crease(G.plate([[0, 0], [0.12, -0.2], [0, -0.62], [-0.12, -0.2]], 0.03, 0.008)), [0, -0.03, -0.42], [90, 0, 0])));
  const limb = (b, a, c, r0, r1) => { const A = rig.bind[I(a)], C = c; return uv(G.tube([[0, 0, 0], [(C[0] - A.x) * 0.5, (C[1] - A.y) * 0.5, (C[2] - A.z) * 0.5 + 0.02], [C[0] - A.x, C[1] - A.y, C[2] - A.z]], [r0, (r0 + r1) / 2, r1], 7, 6)); };
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    rig.part('fu' + n, K, limb(0, 'fu' + n, [0.33 * s, 0.56, 0.40], 0.115, 0.07)); rig.part('fl' + n, K, limb(0, 'fl' + n, [0.33 * s, 0.11, 0.6], 0.07, 0.05));
    rig.part('hu' + n, K, limb(0, 'hu' + n, [0.3 * s, 0.55, -0.14], 0.15, 0.085)); rig.part('hl' + n, K, limb(0, 'hl' + n, [0.3 * s, 0.23, -0.52], 0.08, 0.05)); rig.part('hp' + n, K, uv(G.tube([[0, 0, 0], [0, -0.14, 0.06], [0, -0.21, 0.2]], [0.05, 0.045, 0.03], 6, 5)));
    rig.part('fp' + n, K, uv(G.sph(0.075, 8, 6).translate(0, -0.03, 0.02)));
    // scythe claws: the Shadow's signature silhouette
    for (let k = 0; k < 3; k++) rig.part('fp' + n, K, uv(G.xf(G.crease(G.plate([[0, 0.03], [0.16, 0.07], [0.42, -0.04], [0.5, -0.2], [0.34, -0.06], [0.12, -0.02], [0, -0.03]], 0.018, 0.005)), [(k - 1) * 0.05 * s, -0.04, 0.03], [0, -90 + (k - 1) * 14 * s, 0])), [1.5, 1.4, 1.9]);
  }
  return { defs: D, geos: rig.geos() };
}

function bruteTpl(alpha) {
  const D = [['root', null, 0, 0, 0], ['hips', 'root', 0, 1.45, 0], ['chest', 'hips', 0, 2.15, 0.12], ['head', 'chest', 0, 2.72, 0.52], ['jaw', 'head', 0, 2.6, 0.64]];
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) D.push(['ua' + n, 'chest', 0.98 * s, 2.5, 0.12], ['fa' + n, 'ua' + n, 1.32 * s, 1.62, 0.26], ['fi' + n, 'fa' + n, 1.38 * s, 0.82, 0.5], ['th' + n, 'hips', 0.45 * s, 1.3, 0], ['sh' + n, 'th' + n, 0.52 * s, 0.68, 0.06], ['ft' + n, 'sh' + n, 0.52 * s, 0.12, 0.1]);
  const rig = new Rig(D), I = (n) => rig.i(n), uv = (g) => G.boxUV(g, 0.62), K = 'body';
  const R = (r, seed, sx, sy, sz, amp = 0.3) => G.rock(r, 2, seed, amp, 1.5).scale(sx, sy, sz);
  rig.part('hips', K, uv(R(1, 3, 0.72, 0.5, 0.58)));
  rig.blend(K, uv(R(1, 5, 0.98, 0.92, 0.78).translate(0, 1.95, 0.1)), (x, y, z) => [I('hips'), I('chest'), smooth(1.45, 1.95, y)]);
  for (const [x, y, z, s, sd] of [[0, 0.55, -0.5, 0.62, 11], [0.5, 0.42, -0.45, 0.5, 12], [-0.5, 0.42, -0.45, 0.5, 13], [0, 0.05, -0.62, 0.55, 14], [0.42, 0.72, 0.0, 0.42, 15], [-0.42, 0.72, 0.0, 0.42, 16], [0, 0.28, 0.62, 0.42, 17]]) rig.part('chest', K, uv(R(s, sd, 1.15, 0.6, 1.0, 0.36).translate(x, y, z)));
  rig.part('chest', 'glow', G.sph(0.26, 10, 8).translate(0, -0.12, 0.62));
  rig.part('head', K, uv(G.crease(G.hull([[0, 0.22, 0.36], [0.26, 0.2, 0.1], [-0.26, 0.2, 0.1], [0.2, -0.12, 0.34], [-0.2, -0.12, 0.34], [0, 0.34, -0.1], [0.3, 0.0, -0.2], [-0.3, 0.0, -0.2], [0, 0.0, 0.5], [0.16, 0.26, 0.3], [-0.16, 0.26, 0.3]]), 26)));
  rig.part('jaw', K, uv(G.crease(G.hull([[0, -0.02, 0.4], [0.2, 0.02, 0.26], [-0.2, 0.02, 0.26], [0.24, 0.04, -0.1], [-0.24, 0.04, -0.1], [0, -0.16, 0.14]]), 26)));
  for (const s of [-1, 1]) {
    rig.part('head', 'glow', G.sph(0.045, 6, 5).translate(s * 0.14, 0.1, 0.4));
    rig.part('jaw', K, uv(G.xf(G.cone(0.05, 0.24, 5), [s * 0.17, 0.12, 0.26], [-8, 0, s * -8])), [2.2, 2.1, 1.9]);
    rig.part('head', K, uv(G.tube([[s * 0.24, 0.2, -0.05], [s * 0.46, 0.4, 0.05], [s * 0.5, 0.66, 0.3], [s * 0.38, 0.8, 0.56 + (alpha ? 0.2 : 0)]], [0.11, 0.09, 0.06, 0.01], 6, 9).scale(1, alpha ? 1.25 : 1, 1)), [1.6, 1.5, 1.4]);
  }
  const seg = (b, to, r0, r1, sd) => { const A = rig.bind[I(b)]; return uv(G.lumpy(G.tube([[0, 0, 0], [(to[0] - A.x) * 0.5, (to[1] - A.y) * 0.5, (to[2] - A.z) * 0.5], [to[0] - A.x, to[1] - A.y, to[2] - A.z]], [r0, (r0 + r1) / 2 + 0.03, r1], 8, 6), 0.06, 2.2, sd)); };
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    rig.part('ua' + n, K, uv(R(0.56, 21 + s, 1.05, 0.9, 1.05, 0.34).translate(0.05 * s, 0.12, 0)));
    rig.part('ua' + n, K, seg('ua' + n, [1.32 * s, 1.62, 0.26], 0.34, 0.27, 3)); rig.part('fa' + n, K, seg('fa' + n, [1.38 * s, 0.82, 0.5], 0.27, 0.4, 5));
    rig.part('fa' + n, K, uv(R(0.36, 31, 0.9, 0.8, 1.0, 0.4).translate(0.06 * s, -0.5, 0.2)));
    rig.part('fi' + n, K, uv(R(0.46, 41 + s, 1, 0.92, 1.1, 0.3)));
    for (let k = 0; k < 3; k++) rig.part('fi' + n, K, uv(G.xf(G.cone(0.085, 0.3, 5), [(k - 1) * 0.2, -0.12, 0.42], [100, 0, 0])), [2, 1.9, 1.7]);
    rig.part('th' + n, K, seg('th' + n, [0.52 * s, 0.68, 0.06], 0.4, 0.3, 7)); rig.part('sh' + n, K, seg('sh' + n, [0.52 * s, 0.12, 0.1], 0.28, 0.33, 9));
    rig.part('ft' + n, K, uv(R(0.36, 51, 1.0, 0.42, 1.5, 0.25).translate(0, 0.02, 0.16)));
  }
  if (alpha) for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 1.3 - 0.15, h = 0.6 + (i % 3) * 0.3; rig.part('chest', 'glow', G.xf(G.cyl(0, 0.13, h, 5).translate(0, h / 2, 0), [Math.cos(a) * 0.62, 0.55 + (i % 2) * 0.2, -0.45 - Math.sin(a) * 0.18], [-30 - (i % 3) * 12, 0, (Math.cos(a)) * -42])); }
  return { defs: D, geos: rig.geos() };
}

function reaperTpl() {
  const D = [['root', null, 0, 0, 0], ['body', 'root', 0, 0, 0], ['neck', 'body', 0, 0.12, 0.75], ['head', 'neck', 0, 0.2, 1.35], ['jaw', 'head', 0, 0.12, 1.4], ['t1', 'body', 0, 0, -0.7], ['t2', 't1', 0, 0, -1.5], ['t3', 't2', 0, 0, -2.3]];
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) D.push(['wa' + n, 'body', 0.3 * s, 0.16, 0.35], ['wb' + n, 'wa' + n, 1.7 * s, 0.36, 0.45], ['wc' + n, 'wb' + n, 2.9 * s, 0.2, 0.2], ['wd' + n, 'wb' + n, 2.9 * s, 0.2, 0.2], ['we' + n, 'wa' + n, 1.7 * s, 0.36, 0.45]);
  const rig = new Rig(D), I = (n) => rig.i(n), uv = (g) => G.boxUV(g, 1.5), K = 'body';
  rig.blend(K, uv(G.tube([[0, -0.02, -0.85], [0, 0.03, -0.25], [0, 0.08, 0.4], [0, 0.13, 0.78]], [0.12, 0.3, 0.34, 0.19], 10, 12)), (x, y, z) => [I('body'), I('body'), 0]);
  rig.blend(K, uv(G.tube([[0, 0.13, 0.72], [0, 0.2, 1.05], [0, 0.22, 1.36]], [0.19, 0.12, 0.1], 8, 8)), (x, y, z) => [I('neck'), I('head'), smooth(1.0, 1.36, z)]);
  rig.part('head', K, uv(G.crease(G.hull([[0, 0.0, 0.52], [0.11, 0.05, 0.1], [-0.11, 0.05, 0.1], [0, 0.14, 0.12], [0.09, -0.06, 0.1], [-0.09, -0.06, 0.1], [0, 0.2, -0.2], [0.07, 0.02, -0.14], [-0.07, 0.02, -0.14]]), 24)));
  rig.part('head', K, uv(G.crease(G.plate([[0, 0], [0.12, 0.2], [-0.2, 0.34], [-0.42, 0.26], [-0.2, 0.1]], 0.03, 0.008)).rotateY(-PI / 2).translate(0, 0.1, 0)));
  rig.part('jaw', K, uv(G.crease(G.hull([[0, -0.02, 0.42], [0.07, 0.0, 0.1], [-0.07, 0.0, 0.1], [0, -0.06, 0.12]]), 24)));
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) rig.part('head', 'glow', G.sph(0.022 - k * 0.006, 6, 4).translate(s * (0.075 - k * 0.012), 0.075 - k * 0.01, 0.16 + k * 0.09));
  rig.blend(K, uv(G.tube([[0, -0.02, -0.7], [0, 0, -1.5], [0, 0, -2.3], [0, 0, -3.0]], [0.13, 0.08, 0.045, 0.012], 7, 14)), (x, y, z) => (z > -1.5 ? [I('t1'), I('t2'), smooth(-0.8, -1.5, z)] : [I('t2'), I('t3'), smooth(-1.6, -2.3, z)]));
  rig.part('t3', K, uv(G.xf(G.crease(G.plate([[0, 0], [0.16, -0.25], [0, -0.8], [-0.16, -0.25]], 0.03, 0.008)), [0, 0, -0.66], [90, 0, 0])));
  for (const s of [-1, 1]) rig.part('body', K, uv(G.tube([[s * 0.16, -0.2, -0.3], [s * 0.2, -0.42, -0.5], [s * 0.2, -0.5, -0.3]], [0.07, 0.05, 0.015], 5, 6)));
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    const bone = (b, a, c, r0, r1) => rig.part(b, K, uv(G.tube([[0, 0, 0], [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2, (c[2] - a[2]) / 2], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]], [r0, (r0 + r1) / 2, r1], 6, 4)));
    const S = [0.3 * s, 0.16, 0.35], E = [1.7 * s, 0.36, 0.45], Wp = [2.9 * s, 0.2, 0.2], C = [4.35 * s, 0.05, 0.55], Dp = [3.95 * s, 0, -1.15], Ee = [2.1 * s, 0.04, -1.55], B0 = [0.24 * s, 0.1, 0.5], B1 = [0.18 * s, 0, -0.95];
    bone('wa' + n, S, E, 0.1, 0.07); bone('wb' + n, E, Wp, 0.07, 0.05); bone('wc' + n, Wp, C, 0.045, 0.012); bone('wd' + n, Wp, Dp, 0.04, 0.012); bone('we' + n, E, Ee, 0.045, 0.012);
    rig.part('wc' + n, K, uv(G.xf(G.cone(0.03, 0.2, 4), [0, 0.06, 0.02], [20, 0, 0])));
    // membrane: stretched between the body, the arm and three finger bones; vertices ride the bone they sit on
    const mid = (p, q, pull) => [(p[0] + q[0]) / 2 + (S[0] - (p[0] + q[0]) / 2) * pull, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + (0.3 - (p[2] + q[2]) / 2) * pull];
    const vs = [[B0, 'body'], [B1, 'body'], [E, 'wb' + n], [Wp, 'wc' + n], [C, 'wc' + n], [Dp, 'wd' + n], [Ee, 'we' + n], [mid(Ee, B1, 0.3), 'we' + n, 'body'], [mid(Dp, Ee, 0.22), 'wd' + n, 'we' + n], [mid(C, Dp, 0.18), 'wc' + n, 'wd' + n], [S, 'wa' + n]];
    const tris = [[0, 10, 2], [0, 2, 6], [0, 6, 7], [0, 7, 1], [2, 3, 8], [2, 8, 6], [3, 5, 8], [3, 9, 5], [3, 4, 9]];
    const pos = [], uvs = [], si = [], sw = [];
    for (const t of tris) for (const k of (s > 0 ? t : [t[0], t[2], t[1]])) { const v = vs[k]; pos.push(...v[0]); uvs.push(v[0][0] * 0.22 * s, v[0][2] * 0.22 + 0.5); si.push(I(v[1]), v[2] ? I(v[2]) : 0, 0, 0); sw.push(v[2] ? 0.5 : 1, v[2] ? 0.5 : 0, 0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.computeVertexNormals(); G.tint(g, 1);
    rig.raw('wing', g);
  }
  return { defs: D, geos: rig.geos() };
}

// ---------------------------------------------------------------- base class
class Monster {
  constructor(game, kind, tplKey, mats, o) {
    this.g = game; this.kind = kind; Object.assign(this, o);
    const tpl = TPL[tplKey] || (TPL[tplKey] = tplKey === 'shadow' ? shadowTpl() : tplKey === 'reaper' ? reaperTpl() : bruteTpl(tplKey === 'alpha'));
    this.rig = new Rig(tpl.defs); this.M = mats; this.group = this.rig.attach(tpl.geos, mats, { sphere: [this.height * 0.5, this.height * 1.6 + 2] });
    this.group.visible = false; game.gfx.scene.add(this.group);
    this.pos = V(); this.vel = V(); this.yaw = 0; this.alive = false; this.active = false; this.dying = false; this.state = 'idle'; this.st = 0; this.t = Math.random() * 10; this.phase = Math.random() * 6;
    this.flashV = 0; this.finishable = false; this.spawnT = 0; this.cool = {}; this.spheres = this.sph.map((s) => ({ p: V(), r: s.r, weak: s.weak, bone: this.rig.b(s.bone), off: s.off || [0, 0, 0] }));
    this.focus = V(); this.warns = []; this.token = false; this.scaleK = this.scale || 1; this.group.scale.setScalar(this.scaleK); this.emBase = mats.body.emissiveIntensity; this.name = o.name;
  }
  set(s) { this.state = s; this.st = 0; if (s !== 'windup' && s !== 'lunge' && s !== 'spit') this.glowUp = 0; }
  spawn(pos, yaw = 0, o = {}) {
    const g = this.g; this.pos.copy(pos); this.yaw = yaw; this.vel.set(0, 0, 0); this.maxHp = this.baseHp * g.diff.hp * (o.hpK || 1); this.hp = this.maxHp; this.poise = this.maxPoise;
    this.alive = true; this.active = true; this.dying = false; this.finishable = false; this.spawnT = 0.9; this.dis = 1; this.cool = {}; this.token = false; this.elite = !!o.elite; this.avoidT = 0; this.blockT = 0;
    this.group.visible = true; this.set('spawn'); this.rig.clear(); this.rig.apply(1, true); this.M.body.userData.u.uDisCol.value.copy(RED); this.onSpawn && this.onSpawn(o);
    g.fx.ring(pos, 0.3, this.radius * 2.6, 0.6, RED, 1.6); g.fx.motes(_a.copy(pos).setY(pos.y + this.height * 0.5), 14, RED, this.radius, 2.2, 0.9); g.fx.light(_a, RED, 120, 10, 0.5); g.audio.play('spawn', pos, 0.6);
    g.combat.add(this); this.place();
  }
  clearWarns() { for (const w of this.warns) w.end(); this.warns.length = 0; }
  release() { if (this.token) { this.token = false; this.g.monsters.tokens--; } }
  hurt(dmg, info = {}) {
    if (!this.alive) return 0; dmg = this.modify ? this.modify(dmg, info) : dmg; if (dmg <= 0) return 0;
    const before = this.hp; this.hp -= dmg; this.flashV = 1; this.poise -= dmg * (info.heavy ? 1.6 : 1);
    if (info.dir && this.mass < 50) { const k = (info.heavy ? 5 : 2.4) / this.mass; this.vel.x += info.dir.x * k; this.vel.z += info.dir.z * k; if (info.launch && !this.flying) this.vel.y = 6 / Math.sqrt(this.mass); }
    if (this.hp <= 0) { this.hp = 0; this.die(info); return before; }   // only the health that was left counts as dealt
    if (this.poise <= 0) { this.poise = this.maxPoise; this.clearWarns(); this.release(); this.set('stagger'); this.staggerDur = this.staggerTime; this.finishable = this.hp < this.maxHp * 0.45 || info.finisher; this.g.audio.play(this.voice + 'Hurt', this.pos); if (this.finishable) this.g.hud.finisherHint(); } else if (this.flinch && this.state !== 'stagger' && this.state !== 'spawn' && !(this.noFlinch && this.noFlinch())) { this.clearWarns(); this.release(); this.set('hurt'); }
    return dmg;
  }
  die(info) {
    this.alive = false; this.dying = true; this.dis = 0; this.finishable = false; this.clearWarns(); this.release(); this.set('dead');
    const g = this.g, c = this.color; this.M.body.userData.u.uDisCol.value.copy(c);
    g.fx.motes(_a.copy(this.pos).setY(this.pos.y + this.height * 0.5), 26 * this.scaleK, c, this.radius * 1.2, 2.6, 1.3); g.fx.light(_a, c, 200, 12, 0.5); g.audio.play(this.voice + 'Die', this.pos);
    for (const m of this.rig.meshes) m.castShadow = false;
  }
  near(d) { const p = this.g.player.pos; return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < d; }
  dist() { const p = this.g.player.pos; return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }
  toPlayer(out) { const p = this.g.player.pos; return out.set(p.x - this.pos.x, 0, p.z - this.pos.z); }
  face(dt, rate = 6) { const p = this.g.player.pos; this.yaw = angTo(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z), rate * dt); }
  // Move towards a point at up to `speed`, turning at `turn` rad/s. Returns distance left.
  go(tx, tz, speed, dt, turn = 6, acc = 8) {
    const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz); if (d < 0.05) return 0;
    const av = this.avoidT > 0, want = Math.atan2(dx, dz) + (av ? this.avoidSide * 1.3 : 0);   // blocked: slide around the obstacle
    this.yaw = angTo(this.yaw, want, turn * dt * (av ? 2 : 1));
    const f = Math.max(0, Math.cos(wrapPi(want - this.yaw))), k = Math.min(1, acc * dt);
    this.vel.x += (Math.sin(this.yaw) * speed * f - this.vel.x) * k; this.vel.z += (Math.cos(this.yaw) * speed * f - this.vel.z) * k; return d;
  }
  brake(dt, k = 8) { this.vel.x *= Math.exp(-dt * k); this.vel.z *= Math.exp(-dt * k); }
  // Did a melee strike land? Checks range, the arc in front, and that the hero is not above it.
  strike(range, arcCos, dmg, o = {}) {
    const pl = this.g.player, d = this.toPlayer(_a).length(); if (d > range + 0.4 || pl.pos.y - this.pos.y > (o.high || 2.2)) return false;
    if (arcCos > -1 && d > 0.3) { _a.normalize(); if (_a.x * Math.sin(this.yaw) + _a.z * Math.cos(this.yaw) < arcCos) return false; }
    return pl.hurt(dmg * (this.elite ? 1.15 : 1), this.pos, o);
  }
  place() {
    this.group.position.copy(this.pos); this.group.rotation.y = this.yaw; this.group.updateMatrixWorld(true);
    for (const s of this.spheres) { const e = s.bone.matrixWorld.elements, c = Math.cos(this.yaw), sn = Math.sin(this.yaw), k = this.scaleK; s.p.set(e[12] + (s.off[0] * c + s.off[2] * sn) * k, e[13] + s.off[1] * k, e[14] + (-s.off[0] * sn + s.off[2] * c) * k); }
    this.focus.copy(this.pos).setY(this.pos.y + this.height * 0.6);
  }
  update(dt) {
    if (!this.active) return; const g = this.g, u = this.M.body.userData.u; this.st += dt; this.t += dt;
    this.flashV = Math.max(0, this.flashV - dt * 7); const f = this.flashV * 0.3; u.uFlash.value.setRGB(f, f * 0.9, f);
    for (const k in this.cool) this.cool[k] -= dt;
    if (this.dying) {
      this.dis += dt / 1.15; u.uDissolve.value = this.dis; if (this.M.wing) this.M.wing.userData.u.uDissolve.value = this.dis; if (this.M.glow) this.M.glow.color.multiplyScalar(Math.exp(-dt * 3));
      this.vel.y -= 14 * dt; this.pos.addScaledVector(this.vel, dt); const gy = g.level.W.groundY(this.pos.x, this.pos.z); if (this.pos.y < gy) { this.pos.y = gy; this.vel.set(0, 0, 0); }
      this.animate(dt); this.rig.apply(dt); this.place();
      if (this.dis >= 1) { this.active = false; this.group.visible = false; g.combat.remove(this); u.uDissolve.value = 0; for (const m of this.rig.meshes) m.castShadow = true; }
      return;
    }
    if (this.state === 'spawn') { this.spawnT -= dt; this.dis = Math.max(0, this.spawnT / 0.9); u.uDissolve.value = this.dis * 0.95; if (this.M.wing) this.M.wing.userData.u.uDissolve.value = this.dis * 0.95; if (this.spawnT <= 0) { u.uDissolve.value = 0; this.set(this.firstState || 'idle'); } } else if (this.state === 'stagger') { this.brake(dt, 6); if (this.st > this.staggerDur) { this.finishable = false; this.set(this.firstState || 'idle'); } } else if (this.state === 'hurt') { this.brake(dt, 5); if (this.st > 0.28) this.set(this.firstState || 'idle'); } else this.think(dt);
    // movement and world collision
    // (lunges and charges are walked in short steps so nothing skips through an energy gate)
    const W = g.level.W, ox = this.pos.x, oz = this.pos.z, mx = this.vel.x * dt, mz = this.vel.z * dt, steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.3));
    if (this.flying && this.state !== 'stagger') this.pos.y += this.vel.y * dt; else { this.vel.y -= 22 * dt; this.pos.y += this.vel.y * dt; }
    for (let i = 0; i < steps; i++) { this.pos.x += mx / steps; this.pos.z += mz / steps; W.resolve(this.pos, this.radius * 0.8, 0.5, true); }
    if (!this.flying || this.state === 'stagger') { const gy = W.groundY(this.pos.x, this.pos.z) + (this.flying ? 0.45 : 0); if (this.pos.y <= gy) { this.pos.y = gy; this.vel.y = 0; } }
    // Walking into something solid? Pick the open side and go around it for a moment.
    const wantD = Math.hypot(this.vel.x, this.vel.z) * dt, gotD = Math.hypot(this.pos.x - ox, this.pos.z - oz);
    this.blockT = wantD > 0.012 && gotD < wantD * 0.45 ? (this.blockT || 0) + dt : Math.max(0, (this.blockT || 0) - dt * 2);
    if (this.avoidT > 0) this.avoidT -= dt; else if (this.blockT > 0.28) {
      const h = Math.atan2(this.vel.x, this.vel.z), free = (sd) => !W.solid(this.pos.x + Math.sin(h + sd * 1.3) * 2.4, this.pos.z + Math.cos(h + sd * 1.3) * 2.4, this.pos.y + 0.5, 0.4, true);
      const l = free(1), r = free(-1); this.avoidSide = l && !r ? 1 : r && !l ? -1 : this.avoidSide || (Math.random() < 0.5 ? 1 : -1); this.avoidT = 0.9 + Math.random() * 0.6; this.blockT = 0;
    }
    this.M.body.emissiveIntensity = this.emBase * (this.state === 'stagger' ? 0.35 : 1) * (1 + 0.15 * Math.sin(this.t * 3 + this.phase)) + (this.glowUp || 0);
    this.animate(dt); this.rig.apply(dt); this.place();
  }
}

// ---------------------------------------------------------------- Shadow
class Shadow extends Monster {
  constructor(game) {
    const m = game.mats; super(game, 'shadow', 'shadow', { body: m.char('hide', { emissive: 0xffffff, emissiveIntensity: 1.5, rim: VIOLET, rimPow: 0.9 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.8, 3.2) }) },
      { name: 'Shadow', baseHp: 62, radius: 0.62, height: 1.35, mass: 1, maxPoise: 34, staggerTime: 1.9, flinch: true, color: VIOLET, voice: 'shadow', xp: 18, shards: 7, firstState: 'stalk',
        sph: [{ bone: 'chest', r: 0.55 }, { bone: 'head', r: 0.36, weak: 1.5 }, { bone: 'body', r: 0.5 }] });
    this.dir = Math.random() < 0.5 ? 1 : -1; this.ring = 5 + Math.random() * 3; this.gait = 0; this.wait = 0.6 + Math.random() * 1.6;
  }
  onSpawn() { this.wait = 0.5 + Math.random() * 1.8; this.dir = Math.random() < 0.5 ? 1 : -1; }
  think(dt) {
    const g = this.g, pl = g.player, d = this.dist(), tp = this.toPlayer(_a);
    if (this.state === 'stalk') {
      // circle the hero, drifting in and out, then ask for a turn to attack
      const ang = Math.atan2(-tp.x, -tp.z) + this.dir * 0.9, r = this.ring + Math.sin(this.t * 0.7 + this.phase) * 1.2;
      this.go(pl.pos.x + Math.sin(ang) * r, pl.pos.z + Math.cos(ang) * r, d > 12 ? 9.5 : 5.2, dt, 7, 6);
      if (pl.state === 'atk' && pl.st < 0.08 && d < 4.2 && (this.cool.evade || 0) <= 0 && Math.random() < 0.4) { this.cool.evade = 2.2; this.set('evade'); this.side = Math.random() < 0.5 ? 1 : -1; g.audio.play('shadowHop', this.pos, 0.5); return; }
      this.wait -= dt;
      if (this.wait <= 0 && d < 11 && !pl.dead && g.monsters.token(this)) { this.set('windup'); g.audio.play('shadowHiss', this.pos); }
      if (Math.random() < dt * 0.3) this.dir *= -1;
    } else if (this.state === 'evade') { const a = this.yaw + this.side * PI / 2; this.vel.x = Math.sin(a) * 13 * (1 - this.st / 0.3); this.vel.z = Math.cos(a) * 13 * (1 - this.st / 0.3); if (this.st > 0.3) this.set('stalk');
    } else if (this.state === 'windup') {
      this.face(dt, 9); this.brake(dt, 10); this.glowUp = this.st * 3;
      if (this.st > 0.5) { this.set('lunge'); this.hitDone = false; const k = Math.min(1, d / 15 + 0.35); tp.normalize(); this.vel.set(tp.x * 17 * k, 4.6, tp.z * 17 * k); this.yaw = Math.atan2(tp.x, tp.z); g.audio.play('shadowLunge', this.pos); }
    } else if (this.state === 'lunge') {
      this.glowUp = 1.5; if (!this.hitDone && this.st > 0.05 && this.strike(1.7, 0.1, 13)) this.hitDone = true;
      if (this.st > 0.62) { this.glowUp = 0; this.release(); this.set('recover'); }
    } else if (this.state === 'recover') { this.brake(dt, 7); if (this.st > 0.55) { this.wait = 1.4 + Math.random() * 2.2; this.ring = 5 + Math.random() * 3; this.set('stalk'); } } else this.set('stalk');
  }
  animate(dt) {
    const r = this.rig, sp = Math.hypot(this.vel.x, this.vel.z), run = smooth(0.5, 9, sp); r.clear(); this.gait += dt * (4 + sp * 1.5) * (sp > 0.3 ? 1 : 0);
    const s = Math.sin(this.gait), c = Math.cos(this.gait), st = this.state, A = 0.25 + run * 0.6;
    let crouch = 0.1, pitch = 0, legF = 0, legH = 0, jaw = 0.15;
    if (st === 'windup') { crouch = 0.1 + sat(this.st / 0.4) * 0.3; pitch = -0.22; jaw = 0.5; } else if (st === 'lunge') { crouch = -0.05; pitch = 0.1; legF = -1.25; legH = 0.9; jaw = 0.9; } else if (st === 'stagger') { crouch = 0.5; pitch = 0.25 + Math.sin(this.t * 5) * 0.03; jaw = 0.6; } else if (st === 'hurt') { pitch = -0.3 * Math.sin(PI * sat(this.st / 0.28)); } else if (st === 'dead') { crouch = 0.6; pitch = 0.3; }
    r.move('body', 0, -crouch + Math.abs(s) * 0.05 * run, 0); r.set('body', pitch + c * 0.07 * run, 0, st === 'stagger' ? 0.5 : 0); r.set('chest', -pitch * 0.5 - c * 0.1 * run, 0, 0);
    r.set('neck', (st === 'stagger' ? 0.7 : 0.1) + pitch * 0.3, 0, 0); r.set('head', 0.15 - pitch * 0.5, 0, 0); r.set('jaw', jaw, 0, 0);
    for (const [n, k] of [['L', 1], ['R', -1]]) {
      const ph = legF ? 0 : s * (run > 0.6 ? 1 : k) , ph2 = legH ? 0 : Math.sin(this.gait + (run > 0.6 ? 2.2 : PI * 0.5 * k)) * (run > 0.6 ? 1 : k);
      r.set('fu' + n, legF + ph * A + crouch * 0.6, 0, k * 0.06); r.set('fl' + n, -crouch * 1.0 - Math.max(0, -ph) * A * 0.9 - (legF ? -0.2 : 0), 0, 0); r.set('fp' + n, legF ? -0.7 : 0.2 * ph, 0, 0);
      r.set('hu' + n, legH - ph2 * A - crouch * 0.7, 0, 0); r.set('hl' + n, crouch * 1.3 + Math.max(0, ph2) * A * 0.8, 0, 0); r.set('hp' + n, -crouch * 0.6, 0, 0);
    }
    const tw = this.t * 3; r.set('t1', 0.1 + (st === 'windup' ? -0.5 : 0), Math.sin(tw) * 0.25, 0); r.set('t2', 0.05, Math.sin(tw - 0.9) * 0.35, 0); r.set('t3', 0, Math.sin(tw - 1.8) * 0.45, 0);
  }
}

// ---------------------------------------------------------------- Brute
class Brute extends Monster {
  constructor(game, alpha = false) {
    const m = game.mats; super(game, alpha ? 'alpha' : 'brute', alpha ? 'alpha' : 'brute', { body: m.char('rock', { emissive: 0xffffff, emissiveIntensity: alpha ? 2.0 : 1.5, rim: ORANGE, rimPow: 0.75 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.1, 0.2) }) },
      alpha ? { name: 'Alpha Brute', baseHp: 1500, radius: 1.75, height: 4.7, scale: 1.42, mass: 400, maxPoise: 330, staggerTime: 3.2, color: ORANGE, voice: 'brute', xp: 220, shards: 90, isMini: true, firstState: 'approach', sph: [{ bone: 'chest', r: 1.5 }, { bone: 'head', r: 0.75, weak: 1.6 }, { bone: 'hips', r: 1.1 }, { bone: 'chest', off: [0, 0.35, -0.75], r: 0.8, weak: 1.5 }] }
        : { name: 'Brute', baseHp: 330, radius: 1.25, height: 3.3, scale: 1, mass: 200, maxPoise: 130, staggerTime: 2.6, color: ORANGE, voice: 'brute', xp: 60, shards: 22, firstState: 'approach', sph: [{ bone: 'chest', r: 1.05 }, { bone: 'head', r: 0.5, weak: 1.6 }, { bone: 'hips', r: 0.8 }] });
    this.alpha = alpha; this.walk = 0; this.arm = 0; this.cdir = V();
  }
  onSpawn() { this.cool = { slam: 2 + Math.random() * 2, charge: 3 + Math.random() * 3, leap: 5, swipe: 0 }; }
  // thick plates: blows to the front are blunted unless they are heavy
  modify(dmg, info) { if (info.heavy || info.weak || this.state === 'stagger' || !info.dir) return dmg; const f = -(info.dir.x * Math.sin(this.yaw) + info.dir.z * Math.cos(this.yaw)); return dmg * (f > 0.3 ? 0.72 : 1.15); }
  think(dt) {
    const g = this.g, pl = g.player, d = this.dist(), k = this.scaleK, S = this.state;
    if (S === 'approach') {
      this.go(pl.pos.x, pl.pos.z, d < 3.4 * k ? 0 : (this.alpha ? 3.6 : 2.9), dt, 2.6, 5);
      if (pl.dead || this.st < 0.5) return;
      if (d < 4.0 * k && this.cool.swipe <= 0) { this.set('swipe'); this.hitDone = false; this.arm = Math.random() < 0.5 ? 1 : -1; g.audio.play('bruteGrunt', this.pos); } else if (d < 7.5 * k && this.cool.slam <= 0) { this.set('slam'); this.hitDone = false; this.warns.push(g.fx.warn(0, this.pos, 0, 6.4 * k)); g.audio.play('bruteRoar', this.pos, 0.8); } else if (this.alpha && d > 7 && d < 26 && this.cool.leap <= 0) { this.set('leap'); this.lt = pl.pos.clone(); this.lt.y = g.level.W.groundY(this.lt.x, this.lt.z); this.warns.push(g.fx.warn(0, this.lt, 0, 6.2)); g.audio.play('bruteRoar', this.pos); } else if (d > 8 && d < 24 && this.cool.charge <= 0) { this.set('charge'); this.toPlayer(this.cdir).normalize(); this.yaw = Math.atan2(this.cdir.x, this.cdir.z); this.warns.push(g.fx.warn(2, this.pos, this.yaw, [3.4 * k, 19])); this.hitDone = false; g.audio.play('bruteRoar', this.pos); }
    } else if (S === 'swipe') {
      this.brake(dt, 6); if (this.st < 0.5) this.face(dt, 2.5);
      if (this.st > 0.58 && !this.hitDone) { this.hitDone = true; this.strike(4.4 * k, 0.15, this.alpha ? 24 : 17, { knock: 7 }); g.audio.play('bruteSwing', this.pos); g.fx.dust(_a.copy(this.pos).addScaledVector(_b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), 2.5 * k), 5, 1.2); }
      if (this.st > 1.25) { this.cool.swipe = 1.1; this.set('approach'); }
    } else if (S === 'slam') {
      this.brake(dt, 8); const w = this.warns[0]; if (w) w.set(sat(this.st / 0.95));
      if (this.st > 0.95 && !this.hitDone) { this.hitDone = true; this.clearWarns(); this.quake(this.pos, 6.4 * k, this.alpha ? 27 : 19); this.wave = { t: 0, r0: 2, r1: 11.5 * k, hit: false, at: this.pos.clone(), dmg: this.alpha ? 16 : 12 }; }
      if (this.st > 2.0) { this.cool.slam = 5 + Math.random() * 3; this.set('approach'); }
    } else if (S === 'charge') {
      const w = this.warns[0];
      if (this.st < 1.0) { this.brake(dt, 8); if (w) w.set(this.st); } else {
        if (w) this.clearWarns(); const sp = 15; this.vel.x = this.cdir.x * sp; this.vel.z = this.cdir.z * sp;
        if (Math.random() < dt * 30) g.fx.dust(this.pos, 1, 1.4);
        if (!this.hitDone && this.strike(2.4 * k, 0.2, this.alpha ? 28 : 22, { knock: 10 })) this.hitDone = true;
        const px = this.pos.x, pz = this.pos.z; _a.copy(this.pos).addScaledVector(this.cdir, 1.6); const blocked = g.level.W.solid(_a.x, _a.z, this.pos.y + 1, this.radius * 0.6);
        if (blocked) { this.vel.set(0, 0, 0); g.shake(0.5, this.pos); g.audio.play('slam', this.pos); g.fx.dust(_a, 12, 1.6); this.set('stagger'); this.staggerDur = 2.2; this.finishable = this.hp < this.maxHp * 0.45; this.cool.charge = 7; return; }
        if (this.st > 2.25) { this.cool.charge = 6 + Math.random() * 3; this.set('skid'); }
      }
    } else if (S === 'skid') { this.brake(dt, 3.5); if (this.st > 0.9) this.set('approach');
    } else if (S === 'leap') {
      const w = this.warns[0]; if (w) w.set(sat(this.st / 1.75));
      if (this.st < 0.75) { this.brake(dt, 8); this.face(dt, 3); this.l0 = this.pos.clone(); } else if (this.st < 1.75) { const u = (this.st - 0.75) / 1.0; this.pos.x = lerp(this.l0.x, this.lt.x, u); this.pos.z = lerp(this.l0.z, this.lt.z, u); this.pos.y = lerp(this.l0.y, this.lt.y, u) + Math.sin(PI * u) * 7; this.vel.set(0, 0, 0); this.air = true; } else if (this.air) { this.air = false; this.pos.y = this.lt.y; this.clearWarns(); this.quake(this.pos, 6.2, 30); this.wave = { t: 0, r0: 2, r1: 15, hit: false, at: this.pos.clone(), dmg: 18 }; }
      if (this.st > 2.9) { this.cool.leap = 9 + Math.random() * 4; this.set('approach'); }
    } else this.set('approach');
    // the shock ring from a slam rolls outward: jump it or be far away
    if (this.wave) { const wv = this.wave; wv.t += dt; const r = lerp(wv.r0, wv.r1, wv.t / 0.55), dd = Math.hypot(pl.pos.x - wv.at.x, pl.pos.z - wv.at.z); if (!wv.hit && Math.abs(dd - r) < 1.0 && pl.pos.y - wv.at.y < 0.7 && pl.grounded) { wv.hit = true; pl.hurt(wv.dmg, wv.at, { knock: 5 }); } if (wv.t > 0.55) this.wave = null; }
  }
  quake(pos, r, dmg) { const g = this.g; g.fx.ring(pos, 1, r * 1.8, 0.55, ORANGE, 1.8); g.fx.dust(pos, 20, 2.2); g.fx.sparks(_a.copy(pos).setY(pos.y + 0.3), UP, 26, ORANGE, 11, 1.2); g.fx.light(pos, ORANGE, 500, 18, 0.4); g.shake(0.8, pos); g.audio.play('slam', pos, 1.2); if (this.dist() < r && g.player.pos.y - pos.y < 1.6) g.player.hurt(dmg, pos, { knock: 9 }); }
  animate(dt) {
    const r = this.rig, sp = Math.hypot(this.vel.x, this.vel.z), S = this.state, t = this.st; r.clear(); this.walk += dt * (1.6 + sp * 0.9) * (sp > 0.2 ? 1 : 0);
    const s = Math.sin(this.walk), c = Math.cos(this.walk), mv = smooth(0.2, 2.5, sp);
    if (s * this.lastS < 0 && mv > 0.3 && this.near(40)) { this.g.audio.play('bruteStep', this.pos, 0.5 * this.scaleK); if (this.near(14)) this.g.shake(0.08 * this.scaleK, this.pos); } this.lastS = s;
    let lean = 0.22, armL = [0.25, 0, 0.18], armR = [0.25, 0, -0.18], fa = -0.35, jaw = 0.1, drop = 0, twist = 0;
    if (S === 'swipe') { const w = sat(t / 0.5), k = smooth(0.5, 0.72, t), a = this.arm; const up = [-2.2 * w + 3.0 * k, 0, a * (0.9 * w - 1.4 * k)]; if (a > 0) armL = up; else armR = up; twist = a * (0.5 * w - 1.1 * k); lean = 0.2 + 0.25 * k; fa = -0.2; jaw = 0.5; } else if (S === 'slam' || S === 'leap') { const tt = S === 'leap' ? t - 0.85 : t, w = sat(tt / 0.7), k = smooth(0.82, 0.98, tt); armL = [-2.9 * w + 3.4 * k, 0, 0.3]; armR = [-2.9 * w + 3.4 * k, 0, -0.3]; lean = -0.25 * w + 0.85 * k; drop = 0.35 * k + (S === 'leap' && t < 0.75 ? 0.4 * sat(t / 0.7) : 0); jaw = 0.7 * w; fa = -0.4 * w; } else if (S === 'charge') { const w = sat(t / 0.9); lean = 0.3 + 0.5 * w; armL = [0.9 * w, 0, 0.4]; armR = [0.9 * w, 0, -0.4]; jaw = 0.6; drop = 0.15 * w; } else if (S === 'stagger') { lean = 0.75; drop = 0.75; armL = [0.5, 0, 0.3]; armR = [0.5, 0, -0.3]; jaw = 0.5; } else if (S === 'spawn') { lean = 0.5 * sat(this.spawnT); jaw = 0.6; } else if (S === 'dead') { lean = 0.9; drop = 0.9; }
    r.move('hips', 0, -drop + Math.abs(s) * 0.06 * mv, 0); r.set('hips', lean * 0.4, s * 0.12 * mv + twist * 0.3, c * 0.05 * mv);
    r.set('chest', lean * 0.6 + Math.sin(this.t * 1.3) * 0.02, -s * 0.16 * mv + twist * 0.7, 0); r.set('head', -lean * 0.7 + (S === 'stagger' ? 0.6 : 0), -twist * 0.4, 0); r.set('jaw', jaw, 0, 0);
    r.set('uaL', armL[0] + s * 0.3 * mv, armL[1], armL[2]); r.set('uaR', armR[0] - s * 0.3 * mv, armR[1], armR[2]); r.set('faL', fa, 0, 0); r.set('faR', fa, 0, 0);
    const legA = 0.45 * mv + (S === 'charge' && t > 1 ? 0.45 : 0);
    for (const [n, k] of [['L', 1], ['R', -1]]) { r.set('th' + n, -k * s * legA - drop * 0.9 - lean * 0.3, 0, k * 0.08); r.set('sh' + n, Math.max(0, k * c) * legA * 1.2 + drop * 1.7 + 0.1, 0, 0); r.set('ft' + n, -drop * 0.8 + lean * 0.2, 0, 0); }
  }
  noFlinch() { return true; }
}

// ---------------------------------------------------------------- Sky Reaper
class Reaper extends Monster {
  constructor(game) {
    const m = game.mats; super(game, 'reaper', 'reaper', { body: m.char('hide', { color: new THREE.Color(0.75, 1.1, 1.0), emissive: new THREE.Color(0.45, 4.0, 0.4), emissiveIntensity: 1.4, rim: GREEN, rimPow: 0.8 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 3.2, 1.2) }), wing: m.char('membrane', { side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 1.0, rim: GREEN, rimPow: 0.5 }) },
      { name: 'Sky Reaper', baseHp: 88, radius: 0.95, height: 1.2, mass: 1.6, maxPoise: 60, staggerTime: 2.4, flinch: true, color: GREEN, voice: 'reaper', xp: 30, shards: 11, flying: true, firstState: 'hover', sph: [{ bone: 'body', r: 0.72 }, { bone: 'head', r: 0.4, weak: 1.6 }, { bone: 'body', off: [0, 0, -1.2], r: 0.5 }] });
    this.wp = V(); this.flap = 0; this.alt = 7.5; this.roll = 0;
  }
  onSpawn(o) { this.pos.y += o.low ? 2 : 6; this.pick(); this.cool = { dive: 3 + Math.random() * 4, spit: 1 + Math.random() * 2 }; }
  pick() { const p = this.g.player.pos, a = Math.random() * 6.283, r = 9 + Math.random() * 6; this.wp.set(p.x + Math.sin(a) * r, 0, p.z + Math.cos(a) * r); this.alt = 6.5 + Math.random() * 3; this.wait = 1.4 + Math.random() * 1.8; }
  think(dt) {
    const g = this.g, pl = g.player, W = g.level.W, S = this.state, gy = W.groundY(this.pos.x, this.pos.z), d = this.dist();
    if (S === 'hover') {
      const left = this.go(this.wp.x, this.wp.z, 8.5, dt, 3.2, 3); this.vel.y = (gy + this.alt + Math.sin(this.t * 1.3) * 0.5 - this.pos.y) * 2.2;
      if (left < 2.5) this.face(dt, 4);
      this.wait -= dt; if (this.wait > 0 || pl.dead) return;
      if (this.cool.dive <= 0 && d < 26 && g.monsters.token(this)) { this.set('diveUp'); this.dv = pl.pos.clone(); this.toPlayer(_a); this.yaw = Math.atan2(_a.x, _a.z); this.warns.push(g.fx.warn(2, _b.copy(this.pos).setY(gy), this.yaw, [2.2, Math.max(4, d + 5)], 1, GREEN)); g.audio.play('reaperScreech', this.pos); } else if (this.cool.spit <= 0 && d < 34) { this.set('spit'); this.shot = false; } else this.pick();
    } else if (S === 'spit') {
      this.brake(dt, 4); this.face(dt, 6); this.vel.y = (gy + this.alt - this.pos.y) * 2; this.glowUp = sat(this.st / 0.6) * 2.5;
      if (this.st > 0.65 && !this.shot) { this.shot = true; this.glowUp = 0; const from = _a.copy(this.spheres[1].p); _b.copy(pl.pos).addScaledVector(pl.vel, Math.min(1, from.distanceTo(pl.pos) / 17) * 0.8).setY(pl.pos.y + 0.9).sub(from).normalize(); g.combat.fire(from, _b, { kind: 'orb', owner: 'e', dmg: 14, speed: 17, color: [0.3, 1.0, 0.45], radius: 2.3, size: 1.0, light: 24, life: 5 }); g.audio.play('reaperSpit', this.pos); }
      if (this.st > 1.1) { this.cool.spit = 2.6 + Math.random() * 2.5; this.pick(); this.set('hover'); }
    } else if (S === 'diveUp') {
      this.brake(dt, 5); this.vel.y = 2.5; const w = this.warns[0]; if (w) w.set(sat(this.st / 0.85));
      if (this.st > 0.85) { this.clearWarns(); this.set('dive'); this.hitDone = false; this.d0 = this.pos.clone(); this.d1 = this.dv.clone(); this.d1.y += 1.1; _a.subVectors(this.d1, this.d0).setY(0).normalize(); this.d2 = this.d1.clone().addScaledVector(_a, 7); this.d2.y = this.d1.y + 1.6; this.dlen = this.d0.distanceTo(this.d1) + 7; g.audio.play('reaperDive', this.pos); }
    } else if (S === 'dive') {
      const u = sat(this.st / (this.dlen / 25)), a = 1 - u; _a.set(0, 0, 0).addScaledVector(this.d0, a * a).addScaledVector(this.d1, 2 * a * u).addScaledVector(this.d2, u * u); _b.subVectors(_a, this.pos);
      this.vel.set(0, 0, 0); this.pos.copy(_a); if (_b.lengthSq() > 1e-6) this.yaw = Math.atan2(_b.x, _b.z); this.pitchK = clamp(-_b.y / (Math.hypot(_b.x, _b.z) + 0.01), -1, 1);
      if (!this.hitDone && pl.pos.distanceTo(_c.copy(this.pos).setY(this.pos.y - 0.6)) < 1.9 && pl.hurt(20, this.pos, { knock: 5 })) this.hitDone = true;
      if (Math.random() < dt * 60) g.fx.p(this.pos.x, this.pos.y, this.pos.z, 0, 0, 0, 0.3, 0.5, 0.05, 0.3, 1.6, 0.6, 0.8);
      if (u >= 1) { this.release(); this.pitchK = 0; this.set('low'); }
    } else if (S === 'low') { this.brake(dt, 2.5); this.vel.y = (gy + 2.3 - this.pos.y) * 3; if (this.st > 1.5) { this.cool.dive = 6 + Math.random() * 4; this.pick(); this.set('hover'); }
    } else this.set('hover');
  }
  animate(dt) {
    const r = this.rig, S = this.state, dive = S === 'dive' ? 1 : 0, fall = S === 'stagger' || S === 'dead'; r.clear();
    this.flap += dt * (fall ? 2 : dive ? 2 : 9 + Math.max(0, this.vel.y) * 0.8); const f = Math.sin(this.flap), f2 = Math.sin(this.flap - 0.7), f3 = Math.sin(this.flap - 1.3);
    this.roll += (clamp(-this.vel.x * Math.cos(this.yaw) + this.vel.z * Math.sin(this.yaw), -1, 1) * 0.04 - this.roll) * Math.min(1, dt * 4);
    r.set('body', (this.pitchK || 0) * 0.9 + (fall ? 0.6 : -0.12) + f * 0.03, 0, fall ? 0.9 + Math.sin(this.t * 3) * 0.1 : this.roll * 6); r.move('body', 0, fall ? 0 : -f * 0.12, 0);
    r.set('neck', fall ? 0.5 : 0.18 - (this.pitchK || 0) * 0.5, 0, 0); r.set('head', (S === 'spit' ? -0.3 : 0.15), 0, 0); r.set('jaw', S === 'spit' || dive ? 0.8 : 0.12, 0, 0);
    const tw = this.t * 2.4; r.set('t1', 0.1 + f * 0.05, Math.sin(tw) * 0.2, 0); r.set('t2', 0.05, Math.sin(tw - 0.8) * 0.3, 0); r.set('t3', 0, Math.sin(tw - 1.6) * 0.4, 0);
    for (const [n, k] of [['L', 1], ['R', -1]]) {
      if (dive) { r.set('wa' + n, 0, k * -0.95, k * 0.25); r.set('wb' + n, 0, k * -0.5, 0); r.set('wc' + n, 0, k * -0.6, 0); r.set('wd' + n, 0, k * -0.3, 0); r.set('we' + n, 0, k * -0.1, 0); } else if (fall) { r.set('wa' + n, 0, k * -0.5, k * (0.7 + f * 0.1)); r.set('wb' + n, 0, k * -0.8, k * 0.5); r.set('wc' + n, 0, k * -0.9, 0); r.set('wd' + n, 0, k * -0.5, 0); r.set('we' + n, 0, 0, 0); } else { r.set('wa' + n, 0, k * 0.05, k * (0.12 + f * 0.5)); r.set('wb' + n, 0, k * -0.05, k * (f2 * 0.42 - 0.1)); r.set('wc' + n, 0, k * 0.05, k * f3 * 0.3); r.set('wd' + n, 0, 0, k * f3 * 0.22); r.set('we' + n, 0, 0, k * f2 * 0.2); }
    }
    for (const b of ['waL', 'waR', 'wbL', 'wbR']) r.stiff[r.i(b)] = 26;
    if (!dive && !fall && f > 0.985 && this.near(30) && !this._fl) { this._fl = true; this.g.audio.play('wing', this.pos, 0.35); } if (f < 0) this._fl = false;
  }
}

// ---------------------------------------------------------------- manager
export { Monster, VIOLET, ORANGE, GREEN, RED };
export class Monsters {
  constructor(game) { this.g = game; this.pool = { shadow: [], brute: [], reaper: [], alpha: [] }; this.all = []; this.tokens = 0; this.maxTokens = 2; }
  make(kind) { const g = this.g, m = kind === 'shadow' ? new Shadow(g) : kind === 'reaper' ? new Reaper(g) : new Brute(g, kind === 'alpha'); this.pool[kind].push(m); this.all.push(m); return m; }
  // Builds a first set up front so nothing stutters mid-fight.
  warm(counts) { for (const k in counts) for (let i = this.pool[k].length; i < counts[k]; i++) this.make(k); }
  spawn(kind, pos, yaw = 0, o = {}) { const m = this.pool[kind].find((x) => !x.active) || this.make(kind); m.spawn(pos, yaw, o); return m; }
  token(m) { if (m.token) return true; if (this.tokens >= this.maxTokens) return false; this.tokens++; m.token = true; return true; }
  alive() { let n = 0; for (const m of this.all) if (m.alive) n++; return n; }
  clear() { for (const m of this.all) { if (m.active) { m.clearWarns(); m.release(); m.alive = false; m.active = false; m.dying = false; m.group.visible = false; m.M.body.userData.u.uDissolve.value = 0; this.g.combat.remove(m); } } this.tokens = 0; }
  update(dt) {
    const A = this.all, pl = this.g.player;
    for (const m of A) if (m.active) m.update(dt);
    // keep bodies apart
    for (let i = 0; i < A.length; i++) { const a = A[i]; if (!a.alive) continue;
      for (let j = i + 1; j < A.length; j++) { const b = A[j]; if (!b.alive || a.flying !== b.flying) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), m = a.radius + b.radius; if (d < m && d > 1e-4) { const k = (m - d) / d * 0.5, wa = b.mass / (a.mass + b.mass), wb = 1 - wa; a.pos.x -= dx * k * wa; a.pos.z -= dz * k * wa; b.pos.x += dx * k * wb; b.pos.z += dz * k * wb; } }
      if (!a.flying && !pl.dead && a.state !== 'lunge' && a.state !== 'charge' && a.state !== 'leap') { const dx = a.pos.x - pl.pos.x, dz = a.pos.z - pl.pos.z, d = Math.hypot(dx, dz), m = a.radius + 0.45; if (d < m && d > 1e-4 && Math.abs(pl.pos.y - a.pos.y) < a.height) { const k = (m - d) / d; if (a.mass > 50) { pl.pos.x -= dx * k; pl.pos.z -= dz * k; } else { a.pos.x += dx * k * 0.7; a.pos.z += dz * k * 0.7; pl.pos.x -= dx * k * 0.3; pl.pos.z -= dz * k * 0.3; } } }
    }
  }
}
