// Every machine and product in the game, modelled in code. Machines face +x (their output side).
import * as THREE from 'three';
import { G, M } from './geo.js';
const { sin, cos, PI, abs, max, min, floor } = Math, TAU = PI * 2;
export const BELT_Y = 0.36;
const T = (m, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.setScalar(s));
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
const g = f => { const b = new G(); f(b); return b.geo(); };
const smooth = x => x * x * (3 - 2 * x);

// ---- shared pieces ----
function base(b, w, h, o = {}) { // plinth with hazard strip at the output side
  b.rb(0, 0, 0, w - .08, .12, h - .08, M.concrete, .03);
  b.rb(0, .1, 0, w - .2, .06, h - .2, M.dark, .02);
}
function outlet(b, d, x, z) { // output chute, lined up with the belt in front
  b.rb(x - .16, .12, z, .3, .5, .82, M.dark, .03); b.box(x - .005, .33, z, .02, .26, .56, M.black); b.box(x - .1, .62, z, .22, .06, .82, M.acc);
  b.box(x - .02, .3, z, .1, .05, .62, M.steel); d.box(x + .012, .62, z - .3, .01, .05, .07, M.green); d.box(x + .012, .62, z + .3, .01, .05, .07, M.green);
}
function vents(d, x, y, z, w, n, ry = 0, mat = M.black) { for (let i = 0; i < n; i++) d.box(x, y + i * .07, z, ry ? .015 : w, .032, ry ? w : .015, mat); }
function bolts(d, pts, r = .022) { for (const [x, y, z, ax] of pts) d.cyl(x, y, z, r, .03, M.steel, { seg: 6, ax }); }
function ladder(d, x, z, y0, y1, ax = 'z') { const n = floor((y1 - y0) / .16), o = .1; for (const s of [-1, 1]) d.box(x + (ax === 'z' ? 0 : s * o), y0, z + (ax === 'z' ? s * o : 0), .025, y1 - y0, .025, M.hazard); for (let i = 1; i < n; i++) d.box(x, y0 + i * .16, z, ax === 'z' ? .02 : .2, .02, ax === 'z' ? .2 : .02, M.hazard); }
function rail(d, x0, z0, x1, z1, y, h = .26) { const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), n = max(1, Math.round(L / .4)); for (const k of [.5, 1]) d.box((x0 + x1) / 2, y + h * k, (z0 + z1) / 2, L, .022, .022, M.hazard, 0, a); for (let i = 0; i <= n; i++) d.box(x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n, .025, h, .025, M.hazard); }
function screen(d, x, y, z, w, h, ry = 0, mat = M.cyan) { d.rb(x, y, z, w + .05, h + .05, .04, M.black, .015, ry); d.box(x + sin(ry) * .022, y + .025, z + cos(ry) * .022, w, h, .006, mat, 0, ry); }
function hazard(b, x, y, z, w, d2) { b.box(x, y, z, w, .012, d2, M.hazard); const n = max(2, floor(max(w, d2) / .22)); for (let i = 0; i < n; i++) { const k = (i + .5) / n - .5; b.box(x + (w > d2 ? k * w : 0), y + .003, z + (w > d2 ? 0 : k * d2), w > d2 ? w / n * .45 : w, .012, w > d2 ? d2 : d2 / n * .45, M.black); } }
const fan = (r, n = 5, mat = M.dark) => g(b => { b.cyl(0, -.03, 0, r * .22, .07, M.steel, { seg: 10 }); for (let i = 0; i < n; i++) b.add(new THREE.BoxGeometry(r * .78, .018, r * .36), mat, new THREE.Matrix4().makeRotationY(i / n * TAU).multiply(new THREE.Matrix4().compose(new THREE.Vector3(r * .55, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(.45, 0, 0)), new THREE.Vector3(1, 1, 1)))); });

// Each entry: body, detail (hidden from far away), anim [{geo, f(matrix, entity, phase)}], arms, smoke, top (label height)
export const MODELS = {};
const def = (k, w, h, f) => { const b = new G(), d = new G(), o = { anim: [], arms: [], smoke: [], top: 2 }; f(b, d, o, w, h); o.body = b.geo(); o.detail = d.n ? d.geo() : null; MODELS[k] = o; };
const OZ2 = -.5;

def('silo', 2, 2, (b, d, o) => {
  base(b, 2, 2);
  for (const [x, z] of [[-.62, -.62], [.38, -.62], [-.62, .62], [.38, .62]]) { b.box(x, .16, z, .1, .86, .1, M.iron); d.box(x, .16, z, .2, .05, .2, M.steel); }
  d.box(-.12, .55, -.62, 1, .05, .05, M.iron, 0, 0, .45); d.box(-.12, .55, .62, 1, .05, .05, M.iron, 0, 0, -.45);
  b.cyl(-.12, .62, 0, .22, .42, M.steel, { rt: .72, seg: 24 }); b.cyl(-.12, 1.04, 0, .72, 1.18, M.shell, { seg: 28 });
  for (const y of [1.06, 1.44, 1.82, 2.18]) b.tor(-.12, y, 0, .725, .022, M.steel, { ax: 'y', seg: 28 });
  b.cyl(-.12, 1.5, 0, .732, .26, M.acc, { seg: 28, open: true }); b.cyl(-.12, 2.22, 0, .74, .24, M.grey, { rt: .3, seg: 28 }); b.cyl(-.12, 2.46, 0, .16, .12, M.dark, { seg: 14 });
  b.cyl(-.12, .2, 0, .2, .44, M.dark, { seg: 14 }); b.pipe([[-.12, .34, 0], [.3, .34, 0], [.3, .34, OZ2], [.75, .34, OZ2]], .13, M.steel, 10);
  outlet(b, d, 1, OZ2); ladder(d, -.86, 0, .16, 2.3, 'z'); rail(d, -.45, -.45, .2, -.45, 2.28, .2);
  b.rb(.6, .14, .55, .5, .62, .55, M.navy, .04); screen(d, .6, .42, .84, .3, .2); vents(d, .86, .24, .55, .34, 4, 1);
  d.pipe([[.5, .7, .55], [.5, 1.3, .55], [.38, 1.3, .3]], .03, M.copper);
  o.anim.push({ geo: fan(.26), f: (m, e, p) => T(m, -.12, 2.62, 0, 0, p * 5) });
  o.top = 2.8;
});
def('smelter', 2, 2, (b, d, o) => {
  base(b, 2, 2);
  b.rb(-.18, .14, .06, 1.36, 1.06, 1.5, M.grey, .07); b.rb(-.18, 1.14, .06, 1.44, .12, 1.58, M.acc, .03);
  b.cyl(-.3, 1.24, .1, .56, .34, M.dark, { rt: .44, seg: 22 }); b.cyl(-.3, 1.5, .1, .4, .09, M.hot, { seg: 22 }); b.tor(-.3, 1.57, .1, .45, .055, M.iron, { ax: 'y', seg: 22 });
  // furnace mouth
  b.rb(.0, .3, .86, .72, .62, .12, M.dark, .05); b.box(0, .4, .9, .52, .4, .05, M.hot); for (let i = 0; i < 4; i++) d.box(-.2 + i * .13, .38, .935, .025, .44, .02, M.iron);
  b.box(.52, .36, .2, .06, .34, .6, M.hot); d.box(.55, .5, .2, .03, .04, .64, M.iron); d.box(.55, .6, .2, .03, .04, .64, M.iron);
  // chimneys
  b.cyl(-.62, 1.22, -.5, .17, 1.35, M.brick, { rt: .13, seg: 16 }); b.cyl(-.62, 2.5, -.5, .16, .12, M.dark, { seg: 16 }); for (const y of [1.5, 1.9, 2.3]) d.tor(-.62, y, -.5, .16, .018, M.steel, { ax: 'y', seg: 16 });
  b.cyl(-.18, 1.22, -.55, .1, .8, M.steel, { seg: 12 }); d.cyl(-.18, 2.02, -.55, .15, .06, M.steel, { rt: .02, seg: 12 });
  b.pipe([[.2, 1.2, -.5], [.2, 1.45, -.5], [.62, 1.45, -.5], [.62, .6, -.5]], .08, M.copper, 8);
  outlet(b, d, 1, OZ2); b.rb(.72, .14, .5, .36, .5, .7, M.navy, .04); screen(d, .905, .36, .5, .3, .18, PI / 2, M.warm);
  for (const y of [.34, .66, .98]) bolts(d, [[-.88, y, -.55, 'x'], [-.88, y, .1, 'x'], [-.88, y, .7, 'x']]); vents(d, -.18, .3, -.71, .8, 7); d.pipe([[-.9, .3, .5], [-.95, 1.0, .5], [-.7, 1.35, .4]], .035, M.brass);
  o.anim.push({ geo: g(b2 => { for (const s of [-1, 1]) b2.cyl(0, .02, s * .3, .035, .5, M.chrome, { seg: 8 }); b2.rb(0, .5, 0, .16, .08, .8, M.dark, .02); b2.cyl(0, .1, 0, .3, .3, M.iron, { rt: .34, seg: 18 }); b2.cyl(0, .39, 0, .28, .02, M.hot, { seg: 18 }); }), f: (m, e, p) => { const k = e.p > .5 ? smooth(min(1, (e.p - .5) * 3)) * (e.p > .85 ? (1 - e.p) / .15 : 1) : 0; return T(m, -.3, 1.3 + .16 * sin(p * 1.2) * .3 + .1, .1, 0, 0, -k * .35); } });
  o.smoke.push([-.62, 2.62, -.5, 1]); o.top = 2.75;
});
def('press', 2, 2, (b, d, o) => {
  base(b, 2, 2);
  b.rb(-.15, .14, 0, 1.4, .4, 1.3, M.navy, .05); b.rb(-.15, .52, 0, .9, .1, .9, M.steel, .02); hazard(b, -.15, .535, .56, 1.3, .1); hazard(b, -.15, .535, -.56, 1.3, .1);
  for (const [x, z] of [[-.68, -.48], [.38, -.48], [-.68, .48], [.38, .48]]) { b.cyl(x, .5, z, .075, 1.3, M.chrome, { seg: 14 }); d.cyl(x, .52, z, .11, .08, M.iron, { seg: 10 }); d.cyl(x, 1.72, z, .11, .07, M.iron, { seg: 10 }); }
  b.rb(-.15, 1.76, 0, 1.44, .4, 1.34, M.acc, .06); b.rb(-.15, 2.14, 0, .8, .18, .8, M.dark, .04); b.cyl(-.15, 2.3, 0, .26, .32, M.steel, { seg: 20 }); b.cyl(-.15, 2.6, 0, .3, .05, M.dark, { seg: 20 });
  outlet(b, d, 1, OZ2); b.rb(.72, .14, .5, .38, .8, .66, M.grey, .04); screen(d, .92, .56, .5, .34, .24, PI / 2, M.green); d.box(.93, .4, .36, .02, .06, .06, M.redGlow); d.box(.93, .4, .5, .02, .06, .06, M.green); d.box(.93, .4, .64, .02, .06, .06, M.warm);
  d.pipe([[.72, .92, .5], [.72, 1.9, .5], [.5, 1.98, .3]], .04, M.rubber); d.pipe([[.72, .92, .36], [.72, 2.2, .36], [.15, 2.45, .05]], .035, M.copper); vents(d, -.15, 1.84, .68, .8, 4); vents(d, -.15, 1.84, -.68, .8, 4);
  const ram = e => { const p = e.p || 0; return p < .55 ? 0 : p < .7 ? smooth((p - .55) / .15) : p < .8 ? 1 : 1 - smooth(min(1, (p - .8) / .2)); };
  o.anim.push({ geo: g(b2 => { b2.rb(0, 0, 0, 1.22, .2, 1.12, M.iron, .03); b2.rb(0, -.14, 0, .7, .16, .7, M.chrome, .02); b2.cyl(0, .18, 0, .17, .95, M.chrome, { seg: 16 }); for (const [x, z] of [[-.53, -.48], [.53, -.48], [-.53, .48], [.53, .48]]) b2.cyl(x, -.02, z, .11, .24, M.brass, { seg: 12 }); }), f: (m, e) => T(m, -.15, 1.32 - ram(e) * .53, 0) });
  o.anim.push({ geo: g(b2 => { b2.tor(0, 0, 0, .3, .05, M.iron, { seg: 22 }); for (let i = 0; i < 3; i++) b2.box(0, -.28, 0, .06, .56, .05, M.iron, 0, 0, i * PI / 3); b2.cyl(0, 0, 0, .07, .14, M.steel, { ax: 'z', seg: 10 }); }), f: (m, e, p) => T(m, -.15, 1.98, -.74, 0, 0, p * 4) });
  o.spark = [-.15, .64, 0, .7]; o.top = 2.8; o.show = [-.15, .63, 0, .9];
});
def('refinery', 2, 2, (b, d, o) => {
  base(b, 2, 2);
  b.cyl(-.45, .16, -.4, .3, 2.35, M.shell, { seg: 20 }); b.sph(-.45, 2.51, -.4, .3, M.shell, { half: 1, seg: 20 }); for (const y of [.5, 1.05, 1.6, 2.15]) b.cyl(-.45, y, -.4, .325, .07, M.acc, { seg: 20 });
  b.cyl(.28, .16, -.52, .19, 1.6, M.steel, { seg: 16 }); b.sph(.28, 1.76, -.52, .19, M.steel, { half: 1 });
  b.cyl(-.1, .52, .5, .3, 1.3, M.shell, { ax: 'x', seg: 20 }); b.sph(-.75, .52, .5, .3, M.shell, {}); b.sph(.55, .52, .5, .3, M.shell, {}); for (const x of [-.5, .3]) { b.box(x, .14, .5, .12, .25, .5, M.iron); d.tor(x, .52, .5, .31, .025, M.acc, { ax: 'x', seg: 20 }); }
  b.pipe([[-.45, 2.1, -.12], [-.45, 2.1, .5], [-.45, .8, .5]], .055, M.steel, 8); b.pipe([[-.16, 1.3, -.4], [.28, 1.3, -.4], [.28, 1.3, .3], [.28, .8, .5]], .05, M.copper, 8); b.pipe([[.28, 1.5, -.7], [.7, 1.5, -.7], [.7, .5, -.5]], .06, M.steel, 8);
  b.cyl(.72, .16, .15, .05, 2.5, M.iron, { seg: 8 }); b.cyl(.72, 2.62, .15, .09, .14, M.dark, { seg: 10 }); ladder(d, -.8, -.4, .16, 2.4, 'z'); rail(d, -.8, -.75, -.1, -.75, 1.68, .24); d.cyl(-.45, 1.66, -.4, .46, .03, M.iron, { seg: 16 });
  outlet(b, d, 1, OZ2); screen(d, .82, .5, .62, .22, .18, PI / 2, M.green); b.rb(.74, .14, .62, .16, .7, .4, M.navy, .03); d.tor(-.1, .95, .5, .1, .02, M.red, { ax: 'y' }); d.cyl(-.1, .8, .5, .02, .16, M.steel, { seg: 6 });
  o.anim.push({ geo: g(b2 => { b2.add(new THREE.ConeGeometry(.09, .42, 10), M.hot, new THREE.Matrix4().makeTranslation(0, .2, 0)); b2.add(new THREE.ConeGeometry(.05, .26, 8), M.warm, new THREE.Matrix4().makeTranslation(0, .12, 0)); }), f: (m, e, p) => T(m, .72, 2.74, .15, .12 * sin(p * 9), p * 6, .14 * sin(p * 7.3), max(.02, e.act * (.85 + .25 * sin(p * 23)))) });
  o.anim.push({ geo: g(b2 => { b2.tor(0, 0, 0, .12, .022, M.red); b2.box(0, -.11, 0, .02, .22, .02, M.red); b2.box(0, -.11, 0, .02, .22, .02, M.red, 0, 0, PI / 2); }), f: (m, e, p) => T(m, .45, 1.3, -.1, 0, PI / 2, p * 1.4) });
  o.smoke.push([-.45, 2.85, -.4, .7]); o.top = 3.1;
});
def('assembler', 3, 3, (b, d, o) => {
  base(b, 3, 3); b.rb(0, .14, 0, 2.7, .1, 2.7, M.grey, .03); hazard(b, 0, .235, 1.28, 2.5, .1); hazard(b, 0, .235, -1.28, 2.5, .1);
  b.rb(.05, .22, 0, .95, .34, .95, M.dark, .05); b.cyl(.05, .55, 0, .42, .06, M.steel, { seg: 28 });
  b.rb(-1.12, .22, 0, .42, 1.05, 1.5, M.acc, .06); b.rb(-1.12, 1.25, 0, .5, .1, 1.6, M.dark, .03); screen(d, -.9, .72, 0, .8, .4, PI / 2); vents(d, -1.34, .4, 0, 1.1, 8, 1);
  for (const z of [-1.18, 1.18]) for (const x of [-1.1, 1.15]) b.box(x, .2, z, .1, 2.0, .1, M.iron); for (const z of [-1.18, 1.18]) b.box(.02, 2.14, z, 2.4, .13, .14, M.acc); for (const x of [-1.1, 1.15]) b.box(x, 2.15, 0, .13, .11, 2.4, M.iron);
  for (const x of [-.5, .55]) { b.box(x, 2.1, 0, .16, .05, 1.9, M.dark); d.box(x, 2.085, 0, .09, .02, 1.7, M.warm); }
  b.rb(.85, .22, .85, .55, .5, .45, M.navy, .04); d.box(.85, .73, .85, .4, .05, .3, M.steel); for (let i = 0; i < 3; i++) d.cyl(.7 + i * .14, .76, .85, .045, .1, i % 2 ? M.copper : M.steel, { seg: 8 });
  b.rb(1.2, .24, 0, .5, .1, .56, M.steel, .02); outlet(b, d, 1.5, 0);
  o.anim.push({ geo: g(b2 => { b2.cyl(0, 0, 0, .38, .03, M.chrome, { seg: 28 }); for (let i = 0; i < 4; i++) b2.box(cos(i * PI / 2) * .3, .03, sin(i * PI / 2) * .3, .09, .05, .09, M.iron, 0, i * PI / 2); }), f: (m, e, p) => T(m, .05, .61, 0, 0, floor(p) * PI / 2 + smooth(min(1, (p % 1) * 3)) * PI / 2) });
  o.arms.push({ x: .05, y: .22, z: -.86, yaw: PI / 2, s: .86, ph: 0 }, { x: .05, y: .22, z: .86, yaw: -PI / 2, s: .86, ph: .5 }); o.spark = [.05, .8, 0, .5]; o.show = [.05, .64, 0, 1.25]; o.top = 2.5;
});
def('electro', 3, 3, (b, d, o) => {
  base(b, 3, 3); b.rb(0, .14, 0, 2.7, .3, 2.7, M.white, .06); b.rb(-.95, .4, 0, .75, 1.55, 2.6, M.white, .09); b.box(-.57, .6, 0, .02, 1.1, 2.2, M.glassD);
  b.rb(.4, 1.72, 0, 2.05, .13, 2.62, M.acc, .04); for (const [x, z] of [[1.3, -1.2], [1.3, 1.2], [.35, -1.2], [.35, 1.2]]) b.box(x, .4, z, .08, 1.36, .08, M.steel);
  d.box(.85, .44, 1.2, .9, .5, .02, M.glass); d.box(.85, .44, -1.2, .9, .5, .02, M.glass); d.box(-.1, .44, 1.2, .85, .5, .02, M.glass); d.box(-.1, .44, -1.2, .85, .5, .02, M.glass);
  b.rb(.35, .42, 0, 1.4, .22, .7, M.shell, .04); b.box(.35, .635, 0, 1.3, .015, .5, M.black); for (let i = 0; i < 3; i++) d.box(-.1 + i * .45, 1.7, 0, .1, .025, 2.2, M.cyan);
  for (let i = 0; i < 3; i++) { b.rb(-.95, 1.95, -.8 + i * .8, .56, .28, .6, M.grey, .04); d.cyl(-.95, 2.23, -.8 + i * .8, .2, .03, M.dark, { seg: 16 }); } screen(d, -.56, .95, -.6, .6, .4, PI / 2); screen(d, -.56, .95, .6, .6, .4, PI / 2, M.green);
  b.rb(.7, 1.85, 0, .9, .2, 1.4, M.dark, .03); for (let i = 0; i < 4; i++) d.box(.7, 2.06, -.52 + i * .35, .8, .03, .28, M.navy); outlet(b, d, 1.5, 0); vents(d, -1.335, .6, 0, 1.8, 9, 1, M.grey);
  o.anim.push({ geo: g(b2 => { b2.box(0, 0, 0, .12, .1, 2.2, M.steel); b2.rb(0, -.26, 0, .26, .34, .26, M.acc, .03); b2.cyl(0, -.44, 0, .04, .2, M.chrome, { seg: 8 }); b2.cyl(0, -.47, 0, .02, .05, M.cyan, { seg: 8 }); }), f: (m, e, p) => T(m, .35 + sin(p * 1.6) * .5, 1.5, 0) });
  o.anim.push({ geo: g(b2 => { for (let i = 0; i < 4; i++) { b2.box(-.45 + i * .3, 0, 0, .2, .02, .3, [0x1f8f57, .1, .5]); b2.box(-.45 + i * .3, .02, 0, .08, .02, .08, M.black); } }), f: (m, e, p) => T(m, .35 + ((p * .3) % .3) - .15, .655, 0) });
  o.arms.push({ x: .35, y: .42, z: -.82, yaw: PI / 2, s: .62, ph: .2 }, { x: .35, y: .42, z: .82, yaw: -PI / 2, s: .62, ph: .7 });
  o.anim.push(...[-.8, 0, .8].map(z => ({ geo: fan(.19, 5, M.steel), f: (m, e, p) => T(m, -.95, 2.27, z, 0, p * 7) }))); o.spark = [.35, .72, 0, .4]; o.top = 2.7;
});
def('roboworks', 3, 3, (b, d, o) => {
  base(b, 3, 3); b.rb(0, .14, 0, 2.74, .12, 2.74, M.dark, .04); hazard(b, 0, .255, 1.3, 2.6, .09); hazard(b, 0, .255, -1.3, 2.6, .09);
  b.rb(-1.1, .24, 0, .5, 2.2, 2.5, M.navy, .08); b.rb(-1.1, 2.4, 0, .6, .12, 2.6, M.acc, .04); for (let i = 0; i < 4; i++) { d.box(-.84, .5, -.9 + i * .6, .02, 1.5, .42, M.glassD); d.box(-.83, .55, -.9 + i * .6, .01, .04, .38, M.cyan); d.box(-.83, 1.92, -.9 + i * .6, .01, .04, .38, M.cyan); }
  b.cyl(.25, .24, 0, .62, .24, M.grey, { seg: 32 }); b.cyl(.25, .47, 0, .56, .04, M.steel, { seg: 32 }); b.tor(.25, .5, 0, .6, .03, M.accGlow, { ax: 'y', seg: 36 });
  for (const z of [-1.2, 1.2]) { b.box(1.2, .2, z, .14, 2.3, .14, M.acc); b.box(.1, 2.4, z, 2.4, .16, .16, M.acc); d.box(.1, 2.37, z, 2.2, .03, .06, M.warm); }
  b.rb(.95, .24, .98, .6, .4, .45, M.shell, .04); b.rb(.95, .24, -.98, .6, .4, .45, M.shell, .04); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { d.sph(.8 + i * .28, .72, s * .98, .1, M.white); d.box(.8 + i * .28 + .07, .7, s * .98, .05, .03, .1, M.cyan); }
  outlet(b, d, 1.5, 0); vents(d, -1.36, .5, 0, 1.8, 12, 1, M.steel);
  o.anim.push({ geo: g(b2 => { b2.box(0, 0, 0, .22, .16, 2.4, M.iron); b2.rb(0, -.2, 0, .4, .24, .5, M.dark, .04); b2.cyl(0, -.55, 0, .03, .4, M.chrome, { seg: 8 }); b2.rb(0, -.66, 0, .26, .1, .16, M.hazard, .02); }), f: (m, e, p) => T(m, .25 + sin(p * .9) * .55, 2.42, 0) });
  o.arms.push({ x: .25, y: .24, z: -.95, yaw: PI / 2, s: .92, ph: 0 }, { x: .25, y: .24, z: .95, yaw: -PI / 2, s: .92, ph: .4 }, { x: -.62, y: .24, z: 0, yaw: 0, s: .92, ph: .7 }); o.show = [.25, .5, 0, 2.2, 1]; o.spark = [.25, 1.1, 0, .8]; o.top = 2.9;
});
def('autoplant', 4, 4, (b, d, o) => {
  base(b, 4, 4); b.rb(0, .14, 0, 3.74, .1, 3.74, M.grey, .04); hazard(b, 0, .24, 1.78, 3.5, .1); hazard(b, 0, .24, -1.78, 3.5, .1);
  b.rb(-1.5, .22, 0, .7, 2.3, 3.5, M.white, .1); b.rb(-1.5, 2.48, 0, .82, .14, 3.62, M.acc, .04); d.box(-1.14, .3, .0, .02, 1.5, 1.5, M.black); for (let i = 0; i < 5; i++) { d.box(-1.13, 1.95, -1.4 + i * .7, .02, .3, .5, M.warm); d.rb(-1.5, 2.6, -1.4 + i * .7, .5, .2, .42, M.grey, .03); }
  for (const z of [-1.62, 1.62]) { for (const x of [-.5, .6, 1.7]) b.box(x, .22, z, .16, 2.5, .16, M.iron); b.box(.5, 2.66, z, 2.7, .2, .2, M.acc); } for (const x of [-.5, .6, 1.7]) { b.box(x, 2.7, 0, .13, .13, 3.2, M.iron); d.box(x, 2.67, 0, .06, .03, 2.8, M.warm); }
  b.rb(.4, .22, 0, 2.0, .2, 1.1, M.dark, .05); b.box(.4, .42, .32, 1.9, .05, .12, M.steel); b.box(.4, .42, -.32, 1.9, .05, .12, M.steel);
  for (const [x, z] of [[1.45, 1.3], [-.75, 1.3], [-.75, -1.35]]) { b.rb(x, .22, z, .42, .5, .5, M.navy, .04); screen(d, x, .75, z, .32, .22, PI / 4); } outlet(b, d, 2, -.5); d.pipe([[-1.1, 2.2, 1.4], [-.5, 2.5, 1.4], [1.6, 2.5, 1.4]], .05, M.copper); d.pipe([[-1.1, 2.2, -1.4], [-.5, 2.5, -1.4], [1.6, 2.5, -1.4]], .05, M.blue);
  for (const x of [-.25, 1.05]) for (const s of [-1, 1]) o.arms.push({ x, y: .22, z: s * 1.08, yaw: -s * PI / 2, s: .98, ph: (x + 1) * .37 + s * .2 }); o.show = [.4, .48, 0, 3.6, 2]; o.spark = [.4, .95, 0, 1.4]; o.top = 3.2;
});
def('aero', 4, 4, (b, d, o) => {
  base(b, 4, 4); b.rb(0, .14, 0, 3.74, .14, 3.74, M.concrete, .04); b.cyl(.45, .27, .1, 1.05, .1, M.dark, { seg: 40 }); b.tor(.45, .37, .1, 1.05, .035, M.accGlow, { ax: 'y', seg: 44 }); b.cyl(.45, .36, .1, .5, .14, M.steel, { seg: 24 });
  const tx = -1.25; for (const [x, z] of [[tx - .35, -.35], [tx + .35, -.35], [tx - .35, .35], [tx + .35, .35]]) b.box(x, .26, z + .1, .1, 4.3, .1, M.red);
  for (let i = 0; i < 7; i++) { const y = .8 + i * .6; for (const z of [-.25, .45]) { d.box(tx, y, z, .72, .05, .05, M.red); d.box(tx, y - .28, z, .84, .04, .04, M.red, 0, 0, i % 2 ? .7 : -.7); } for (const x of [tx - .35, tx + .35]) d.box(x, y, .1, .05, .05, .72, M.red); if (i % 2) b.box(tx, y, .1, .78, .05, .78, M.iron); }
  b.rb(tx, 4.5, .1, .95, .16, .95, M.acc, .03); b.cyl(tx, 4.66, .1, .03, .8, M.steel, { seg: 6 }); d.sph(tx, 5.5, .1, .06, M.redGlow); b.rb(tx + .1, .26, 1.4, 1.1, 1.0, .85, M.white, .07); b.rb(tx + .1, 1.24, 1.4, 1.2, .1, .95, M.acc, .03); d.box(tx + .66, .5, 1.4, .02, .4, .6, M.glassD);
  b.sph(1.45, .62, 1.4, .4, M.white, { seg: 20, rows: 14 }); b.sph(1.45, .62, -1.45, .4, M.white, { seg: 20, rows: 14 }); for (const z of [1.4, -1.45]) { d.tor(1.45, .62, z, .405, .02, M.steel, { ax: 'y', seg: 20 }); for (const a of [0, 1.57, 3.14, 4.71]) d.box(1.45 + cos(a) * .3, .2, z + sin(a) * .3, .05, .4, .05, M.iron); } b.pipe([[1.45, .3, 1.1], [1.45, .3, .1], [1.2, .3, .1]], .06, M.steel, 8); b.pipe([[1.45, .3, -1.1], [1.45, .3, -.2], [1.2, .3, -.2]], .06, M.copper, 8);
  b.rb(-1.2, .26, -1.4, 1.2, .8, .8, M.navy, .06); screen(d, -1.2, .5, -.98, .8, .36); outlet(b, d, 2, -.5);
  o.anim.push({ geo: g(b2 => { b2.box(.8, 0, 0, 2.2, .14, .16, M.hazard); b2.box(-.4, -.05, 0, .4, .26, .3, M.dark); b2.cyl(1.6, -.9, 0, .012, .9, M.black, { seg: 5 }); b2.box(1.6, -1, 0, .12, .12, .12, M.red); b2.cyl(0, -.1, 0, .14, .2, M.iron, { seg: 12 }); }), f: (m, e, p) => T(m, tx, 4.75, .1, 0, sin(p * .3) * .8, 0) });
  o.arms.push({ x: .45, y: .26, z: -1.25, yaw: PI / 2, s: 1.05, ph: .1 }, { x: .45, y: .26, z: 1.45, yaw: -PI / 2, s: 1.05, ph: .6 }); o.show = [.45, .5, .1, 4.4, 1]; o.spark = [.45, 1.6, .1, .8]; o.smoke.push([1.45, 1.05, 1.4, .5]); o.top = 5.2;
});
def('packer', 2, 2, (b, d, o) => {
  base(b, 2, 2); b.rb(0, .14, 0, 1.7, .2, 1.76, M.grey, .04); b.rb(-.05, .16, .62, 1.5, 1.2, .46, M.acc, .07); b.rb(-.05, 1.34, .1, 1.5, .34, 1.5, M.white, .08); b.box(-.05, .3, -.5, 1.55, .055, .62, M.rubber);
  for (const x of [-.7, .6]) b.box(x, .2, -.82, .09, 1.2, .09, M.steel); screen(d, -.3, .7, .87, .5, .32); d.cyl(.35, .9, .86, .16, .04, M.card, { ax: 'z', seg: 18 }); d.cyl(.35, .9, .88, .07, .05, M.steel, { ax: 'z', seg: 12 });
  outlet(b, d, 1, OZ2); d.box(-.05, 1.32, -.5, 1.1, .03, .5, M.warm); b.rb(-.35, 1.66, .2, .5, .16, .7, M.dark, .03); vents(d, -.35, 1.83, .2, .4, 1); for (let i = 0; i < 3; i++) d.rb(.32, 1.68 + i * .13, .25, .42, .12, .5, M.card, .01); hazard(b, -.05, .345, -.83, 1.4, .07);
  o.anim.push({ geo: g(b2 => { for (const s of [-1, 1]) b2.box(s * .28, 0, 0, .05, .34, .5, M.steel); b2.box(0, .34, 0, .62, .08, .2, M.dark); b2.cyl(0, .4, 0, .05, .45, M.chrome, { seg: 10 }); }), f: (m, e) => T(m, -.05, .52 + (e.p > .25 && e.p < .7 ? 0 : .34) + .02 * sin((e.p || 0) * 6), -.5) });
  o.boxAnim = [-.05, .36, -.5]; o.top = 2.2;
});
def('dock', 2, 2, (b, d, o) => {
  base(b, 2, 2); b.rb(0, .14, 0, 1.86, .16, 1.86, M.dark, .05); b.cyl(.1, .3, .1, .72, .035, M.grey, { seg: 40 }); b.tor(.1, .34, .1, .7, .022, M.accGlow, { ax: 'y', seg: 44 }); b.box(.1, .336, .1, .09, .008, .56, M.white); b.box(-.1, .336, .1, .09, .008, .56, M.white); b.box(.3, .336, .1, .09, .008, .56, M.white); b.box(.1, .337, .1, .4, .008, .09, M.white);
  for (const [x, z] of [[-.84, -.84], [.84, -.84], [-.84, .84], [.84, .84]]) { b.cyl(x, .28, z, .05, .5, M.steel, { seg: 8 }); d.sph(x, .82, z, .06, M.accGlow); }
  b.rb(-.78, .28, .1, .26, .8, .8, M.acc, .05); screen(d, -.64, .64, .1, .5, .3, PI / 2, M.green); d.cyl(-.78, 1.08, .1, .015, .7, M.steel, { seg: 5 }); d.sph(-.78, 1.8, .1, .04, M.redGlow); o.top = 1.5;
});
def('store', 2, 2, (b, d, o) => {
  base(b, 2, 2); b.box(0, .15, 0, 1.76, .04, 1.76, M.concrete);
  for (const x of [-.82, .6]) for (const z of [-.8, 0, .8]) b.box(x, .15, z, .07, 1.75, .07, M.blue); for (const y of [.62, 1.12]) b.box(-.11, y, 0, 1.46, .045, 1.64, M.steel); for (const y of [.66, 1.16, 1.84]) for (const z of [-.8, .8]) b.box(-.11, y - .06, z, 1.46, .08, .05, M.hazard);
  b.rb(-.11, 1.9, 0, 1.66, .1, 1.8, M.acc, .03); for (let i = 0; i < 6; i++) d.box(-.8 + i * .28, 2, 0, .06, .03, 1.7, M.grey); d.box(-.84, .9, 0, .03, .04, 1.7, M.steel, .5); d.box(-.84, .9, 0, .03, .04, 1.7, M.steel, -.5);
  outlet(b, d, 1, OZ2); b.rb(.78, .14, .5, .26, .7, .6, M.navy, .04); screen(d, .92, .46, .5, .3, .22, PI / 2, M.green); o.shelves = 1; o.top = 2.2;
});
def('lab', 2, 2, (b, d, o) => {
  base(b, 2, 2); b.rb(0, .14, 0, 1.8, .66, 1.8, M.white, .12); b.box(0, .4, .905, 1.2, .24, .02, M.glassD); b.box(0, .4, -.905, 1.2, .24, .02, M.glassD); b.box(.905, .4, 0, .02, .24, 1.2, M.glassD); b.box(-.905, .4, 0, .02, .24, 1.2, M.glassD); b.rb(0, .8, 0, 1.6, .1, 1.6, M.acc, .04);
  b.cyl(-.1, .9, .1, .52, .1, M.steel, { seg: 28 }); d.sph(-.1, 1.0, .1, .5, M.glass, { half: 1, seg: 22 }); for (const a of [0, 1.05, 2.1]) d.add(new THREE.TorusGeometry(.505, .014, 5, 20, PI), M.steel, new THREE.Matrix4().makeRotationY(a).setPosition(-.1, 1.0, .1));
  b.cyl(.62, .9, -.58, .07, .7, M.steel, { seg: 10 }); b.rb(-.62, .9, -.62, .34, .3, .34, M.grey, .03); d.cyl(.6, .9, .62, .1, .34, M.teal, { seg: 12 }); d.cyl(.36, .9, .66, .07, .24, M.steel, { seg: 12 }); d.box(.3, .15, .92, .34, .4, .02, M.dark);
  o.anim.push({ geo: g(b2 => { b2.add(new THREE.SphereGeometry(.36, 20, 8, 0, TAU, 0, .95), M.white, new THREE.Matrix4().makeRotationZ(2.0).setPosition(.1, .1, 0)); b2.cyl(-.08, .08, 0, .018, .34, M.steel, { ax: 'x', seg: 6 }); b2.sph(-.24, .08, 0, .045, M.accGlow); b2.cyl(0, -.1, 0, .06, .16, M.dark, { seg: 10 }); }), f: (m, e, p) => T(m, .62, 1.68, -.58, 0, p * .7) });
  o.anim.push({ geo: g(b2 => { b2.add(new THREE.IcosahedronGeometry(.15, 0), M.cyan); b2.tor(0, 0, 0, .26, .012, M.cyan, { seg: 26 }); b2.tor(0, 0, 0, .3, .012, M.accGlow, { ax: 'x', seg: 26 }); }), f: (m, e, p) => T(m, -.1, 1.22 + .03 * sin(p * 2), .1, p * .9, p * 1.4, 0) }); o.top = 2.1;
});
def('gen', 2, 2, (b, d, o) => {
  base(b, 2, 2); b.rb(-.1, .16, 0, 1.6, .9, 1.16, M.acc, .08); b.rb(-.1, 1.04, 0, 1.3, .16, .9, M.dark, .04); b.cyl(.76, .62, 0, .34, .16, M.steel, { ax: 'x', seg: 24 }); b.tor(.85, .62, 0, .34, .03, M.dark, { ax: 'x', seg: 24 }); b.cyl(-.6, 1.18, -.3, .07, .7, M.steel, { seg: 12 }); b.cyl(-.6, 1.18, .3, .07, .7, M.steel, { seg: 12 });
  vents(d, -.1, .36, .59, 1.0, 7); vents(d, -.1, .36, -.59, 1.0, 7); b.rb(-.4, .14, .78, .7, .5, .28, M.navy, .03); d.box(-.4, .4, .925, .3, .1, .01, M.green); b.cyl(.35, .16, -.78, .16, .5, M.steel, { seg: 14 }); b.cyl(-.1, .16, -.78, .16, .5, M.steel, { seg: 14 }); d.pipe([[.35, .6, -.78], [.35, .9, -.78], [.35, .9, -.5]], .03, M.copper); d.pipe([[-.05, .4, .78], [.6, .3, .78], [.8, .3, .4]], .03, M.rubber);
  o.anim.push({ geo: fan(.32, 6, M.dark), f: (m, e, p) => T(m, .87, .62, 0, 0, 0, -PI / 2).multiply(_r.makeRotationY(p * 9)) }); o.smoke.push([-.6, 1.95, -.3, .6], [-.6, 1.95, .3, .6]); o.top = 1.9;
});
const _r = new THREE.Matrix4();
def('turbine', 2, 2, (b, d, o) => {
  base(b, 2, 2); b.cyl(0, .14, 0, .7, .14, M.concrete, { seg: 28 }); b.cyl(0, .26, 0, .17, 5.2, M.white, { rt: .1, seg: 18 }); b.cyl(0, 1.0, 0, .162, .3, M.acc, { rt: .156, seg: 18 }); b.rb(-.08, 5.36, 0, .72, .3, .32, M.white, .08); b.rb(-.2, 5.62, 0, .24, .08, .2, M.acc, .02); d.box(.13, .4, 0, .02, .5, .22, M.dark); b.rb(.55, .16, .55, .5, .6, .5, M.grey, .04); d.box(.55, .5, .805, .24, .12, .01, M.green); d.sph(-.3, 5.78, 0, .05, M.redGlow);
  bolts(d, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [cos(i * PI / 4) * .32, .28, sin(i * PI / 4) * .32]), .035);
  o.anim.push({ geo: g(b2 => { b2.add(new THREE.ConeGeometry(.15, .26, 16), M.white, new THREE.Matrix4().makeRotationZ(-PI / 2).setPosition(.1, 0, 0)); const s = new THREE.Shape(); s.moveTo(-.05, .1); s.quadraticCurveTo(-.17, .5, -.1, 1.0); s.lineTo(-.02, 2.25); s.lineTo(.03, 2.25); s.quadraticCurveTo(.08, .8, .05, .1); for (let i = 0; i < 3; i++) b2.ext(s, .035, M.white, new THREE.Matrix4().makeRotationX(i * TAU / 3).multiply(new THREE.Matrix4().makeRotationY(PI / 2 - .3))); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; b2.add(new THREE.BoxGeometry(.05, .16, .09), M.red, new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0, 2.1, 0))); } }), f: (m, e, p) => T(m, .32, 5.5, 0, p * 1.5) }); o.top = 3.2;
});
def('fusion', 3, 3, (b, d, o) => {
  base(b, 3, 3); b.rb(0, .14, 0, 2.7, .16, 2.7, M.dark, .05); b.cyl(0, .3, 0, 1.12, .2, M.grey, { seg: 40 }); b.tor(0, .95, 0, .78, .3, M.steel, { ax: 'y', seg: 40, ts: 14 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.add(new THREE.TorusGeometry(.35, .055, 6, 18), i % 2 ? M.acc : M.white, new THREE.Matrix4().makeRotationY(-a).multiply(new THREE.Matrix4().makeTranslation(.78, .95, 0))); b.box(cos(a) * 1.1, .3, sin(a) * 1.1, .14, .6, .14, M.white, 0, -a); }
  b.cyl(0, .4, 0, .2, 1.5, M.chrome, { seg: 20 }); b.cyl(0, 1.0, 0, .235, .5, M.cyan, { seg: 20 }); b.cyl(0, 1.85, 0, .34, .14, M.white, { seg: 24 }); for (const [x, z] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) { b.rb(x, .28, z, .4, .9, .4, M.navy, .05); d.box(x, 1.18, z, .26, .04, .26, M.cyan); d.pipe([[x, 1.1, z], [x * .8, 1.4, z * .8], [x * .55, 1.2, z * .55]], .05, M.copper); }
  o.anim.push({ geo: g(b2 => { b2.tor(0, 0, 0, .5, .03, M.cyan, { ax: 'y', seg: 36 }); b2.tor(0, .16, 0, .42, .02, M.cyan, { ax: 'y', seg: 32 }); }), f: (m, e, p) => T(m, 0, 1.95 + .12 * sin(p * 2), 0, .16 * sin(p * 1.3), p * 2, .16 * cos(p * 1.3), .7 + .3 * e.act) }); o.top = 2.6;
});
def('arm', 1, 1, (b, d, o) => { b.rb(0, 0, 0, .8, .12, .8, M.dark, .04); hazard(b, 0, .115, .34, .7, .07); hazard(b, 0, .115, -.34, .7, .07); b.cyl(0, .1, 0, .24, .16, M.iron, { seg: 18 }); d.box(.38, .13, 0, .05, .02, .16, M.accGlow); bolts(d, [[-.32, .12, .2], [-.32, .12, -.2], [.28, .12, .22], [.28, .12, -.22]]); o.top = 1.5; });

// ---- belts ----
const straight = t => [-.5 + t, 0, 0, 1], bendA = t => { const a = t * PI / 2; return [.5 - .5 * cos(a), -.5 + .5 * sin(a), cos(a) * -1, sin(a)]; }, bendB = t => { const a = t * PI / 2; return [.5 - .5 * cos(a), .5 - .5 * sin(a), cos(a), sin(a)]; };
function beltGeo(f, seg) {
  const fr = new G(), de = new G(), su = new G();
  for (const s of [-1, 1]) { const a = s * .4, c = s * .47; fr.sweep(f, min(a, c), max(a, c), .16, .43, seg, M.grey); fr.sweep(f, min(s * .395, s * .475), max(s * .395, s * .475), .43, .455, seg, M.acc); }
  fr.sweep(f, -.4, .4, .12, .2, seg, M.dark); su.sweep(f, -.4, .4, .2, BELT_Y, seg * 2, [0xffffff, 0, .75], seg === 1 ? 1 : .785);
  for (const t of [.12, .88]) { const [x, z, nx, nz] = f(t); for (const s of [-1, 1]) de.box(x + nx * .42 * s, 0, z + nz * .42 * s, .07, .18, .07, M.iron); }
  const [x, z, nx, nz] = f(.5); de.box(x + nx * .485, .25, z + nz * .485, .1, .08, .1, M.dark);
  return { frame: fr.geo(), detail: de.geo(), top: su.geo() };
}
export const BELTS = [beltGeo(straight, 1), beltGeo(bendA, 7), beltGeo(bendB, 7)];
// where an item sits on a tile that faces +x: rel = entry turn (0 straight, 1 or 3 bends), p = 0..1
export function beltPos(rel, p, o) {
  if (rel === 0) { o.x = -.5 + p; o.z = 0; o.a = 0; } else { const t = max(0, min(1, p)) * PI / 2, s = rel === 1 ? 1 : -1; o.x = .5 - .5 * cos(t); o.z = s * (-.5 + .5 * sin(t)); o.a = -s * (PI / 2 - t); } return o;
}
const nodeBase = (b, d) => { b.rb(0, .1, 0, .96, .26, .96, M.grey, .04); b.rb(0, .3, 0, .9, .055, .9, M.dark, .015); for (const [x, z] of [[-.43, -.43], [.43, -.43], [-.43, .43], [.43, .43]]) { b.box(x, 0, z, .09, .5, .09, M.acc); d.sph(x, .52, z, .035, M.steel); } };
def('splitter', 1, 1, (b, d, o) => { nodeBase(b, d); d.box(0, .357, 0, .5, .006, .1, M.white); d.box(0, .357, 0, .1, .006, .5, M.white); o.anim.push({ geo: g(b2 => { b2.cyl(0, 0, 0, .12, .05, M.steel, { seg: 16 }); b2.cyl(0, .05, 0, .06, .04, M.accGlow, { seg: 12 }); }), f: (m, e, p) => T(m, 0, .74, 0, 0, p) }); for (const s of [-1, 1]) b.box(0, .5, s * .43, .9, .05, .06, M.steel); b.box(0, .7, 0, .08, .05, .9, M.steel); for (const s of [-1, 1]) b.box(0, .5, s * .43, .06, .22, .06, M.steel); o.top = 1.1; });
def('junction', 1, 1, (b, d, o) => { nodeBase(b, d); for (const s of [-1, 1]) { b.box(0, .36, s * .3, .9, .01, .03, M.hazard); b.box(s * .3, .36, 0, .03, .01, .9, M.hazard); } o.top = .9; });
def('sorter', 1, 1, (b, d, o) => { nodeBase(b, d); for (const s of [-1, 1]) b.box(0, .4, s * .43, .1, .62, .07, M.steel); b.rb(0, .92, 0, .34, .16, .94, M.navy, .04); d.box(0, .905, 0, .12, .02, .6, M.redGlow); d.box(.3, .36, 0, .22, .008, .12, M.green); o.top = 1.4; });

// ---- robot arm parts (each starts at its joint) ----
export const ARM = {
  L1: .62, L2: .56, H: .42,
  turret: g(b => { b.cyl(0, .1, 0, .2, .2, M.acc, { seg: 20 }); for (const s of [-1, 1]) b.rb(0, .24, s * .13, .24, .3, .07, M.acc, .03); b.cyl(0, .42, 0, .09, .36, M.dark, { ax: 'z', seg: 14 }); b.rb(-.16, .2, 0, .16, .16, .2, M.dark, .03); }),
  lower: g(b => { b.rb(0, -.02, 0, .15, .66, .15, M.acc, .04); b.rb(-.09, .14, 0, .07, .32, .1, M.dark, .02); b.cyl(0, .62, 0, .095, .24, M.dark, { ax: 'z', seg: 14 }); b.pipe([[-.05, .05, .1], [-.13, .3, .12], [-.03, .58, .1]], .016, M.rubber, 5); }),
  upper: g(b => { b.rb(0, -.06, 0, .13, .2, .17, M.acc, .03); b.cyl(0, .1, 0, .055, .44, M.acc, { rt: .042, seg: 12 }); b.cyl(0, .5, 0, .06, .1, M.dark, { seg: 12 }); }),
  grip: g(b => { b.cyl(0, -.09, 0, .06, .09, M.steel, { seg: 12 }); b.box(0, -.13, 0, .1, .045, .26, M.dark); for (const s of [-1, 1]) b.box(0, -.26, s * .115, .06, .15, .025, M.steel); }),
};
export const DRONE = {
  body: g(b => { b.rb(0, 0, 0, .5, .16, .34, M.white, .06); b.rb(.02, .13, 0, .34, .07, .24, M.dark, .03); b.box(.252, .05, 0, .01, .05, .2, M.cyan); for (const [x, z] of [[.4, .4], [.4, -.4], [-.4, .4], [-.4, -.4]]) { b.pipe([[x * .4, .08, z * .3], [x, .12, z]], .028, M.dark, 6); b.cyl(x, .08, z, .055, .12, M.steel, { seg: 10 }); b.tor(x, .19, z, .22, .014, M.hazard, { ax: 'y', seg: 18, ts: 4 }); } for (const s of [-1, 1]) { b.pipe([[-.1, 0, s * .15], [-.1, -.22, s * .22], [.22, -.22, s * .22]], .014, M.steel, 5); } }),
  rotor: g(b => { for (let i = 0; i < 2; i++) b.box(0, 0, 0, .4, .008, .035, M.black, 0, i * PI / 2); }),
};

// ---- products ----
const ico = (b, x, y, z, r, mat, s = 0) => b.add(new THREE.DodecahedronGeometry(r, 0), mat, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(s, s * 2, s)), new THREE.Vector3(1, .8, 1)));
const ore = (c, me, c2) => g(b => { ico(b, -.07, .1, .04, .13, [c, me, .7], 1); ico(b, .09, .08, -.06, .1, [c2 || c, me, .55], 2); ico(b, .05, .07, .1, .09, [c, me, .7], 3); ico(b, -.05, .06, -.12, .08, [c2 || c, me, .6], 4); });
const ingot = c => g(b => { const s = new THREE.Shape(); s.moveTo(-.13, 0); s.lineTo(.13, 0); s.lineTo(.09, .12); s.lineTo(-.09, .12); b.ext(s, .36, [c, .95, .27], new THREE.Matrix4().makeTranslation(0, .01, -.18), .012); });
export const ITEM_GEO = [
  ore(0x8d5240, .15, 0xa8694f), ore(0x3f8f7d, .2, 0xc27a45), ore(0x24262a, .1, 0x33363c),
  g(b => { b.add(new THREE.ConeGeometry(.2, .2, 12), [0xe2c48a, 0, .95], new THREE.Matrix4().makeTranslation(0, .1, 0)); b.sph(0, .02, 0, .2, [0xd8b878, 0, .95], { half: 1, seg: 12, rows: 4 }); }),
  g(b => { b.cyl(0, .01, 0, .14, .32, [0x2f4a66, .4, .4], { seg: 16 }); for (const y of [.02, .16, .31]) b.tor(0, y, 0, .142, .012, [0x223850, .5, .4], { ax: 'y', seg: 16, ts: 4 }); b.cyl(.06, .33, 0, .025, .015, M.steel, { seg: 8 }); }),
  g(b => { for (const [x, z, h, r] of [[0, 0, .3, 0], [.1, .05, .22, -.3], [-.09, .06, .2, .3], [.02, -.1, .24, .1]]) b.add(new THREE.CylinderGeometry(.0, .06, h, 5), [0xd7b4f2, .25, .12, .12], new THREE.Matrix4().makeRotationZ(r).setPosition(x, h / 2, z)); b.sph(0, 0, 0, .13, [0x9a8ba8, 0, .8], { half: 1, seg: 8, rows: 3 }); }),
  ingot(0xb9c1c8), ingot(0xd9773a),
  g(b => { for (const y of [.02, .18]) b.box(0, y, 0, .4, .035, .2, [0x6d8294, .9, .35]); b.box(0, .05, 0, .4, .14, .035, [0x6d8294, .9, .35]); }),
  g(b => { b.box(0, .02, 0, .34, .035, .34, [0x9fdcea, .5, .04]); b.box(0, .075, 0, .34, .035, .34, [0xb4e6f0, .5, .04]); b.box(0, .13, 0, .34, .035, .34, [0xc4eef5, .5, .04]); }),
  g(b => { const s = new THREE.Shape(), n = 10; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, r = i % 4 < 2 ? .2 : .155; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } const h = new THREE.Path(); h.absarc(0, 0, .06, 0, TAU, true); s.holes.push(h); b.ext(s, .09, M.steel, new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, .02, 0), .008); b.tor(0, .12, 0, .09, .014, M.iron, { ax: 'y', seg: 14, ts: 4 }); }),
  g(b => { b.cyl(0, .16, 0, .15, .03, M.dark, { ax: 'x', seg: 18 }); for (const s of [-1, 1]) b.cyl(s * .13, .16, 0, .16, .025, [0x3a4048, .3, .5], { ax: 'x', seg: 18 }); b.cyl(0, .16, 0, .125, .24, M.copper, { ax: 'x', seg: 18 }); for (let i = 0; i < 5; i++) b.tor(-.09 + i * .045, .16, 0, .125, .012, M.copper, { ax: 'x', seg: 16, ts: 4 }); }),
  g(b => { b.rb(0, .01, 0, .3, .26, .24, [0xf4f4f0, 0, .45], .05); b.box(0, .06, .122, .2, .13, .005, [0x2f8fe8, 0, .5]); b.cyl(.07, .27, 0, .045, .05, [0x2f8fe8, 0, .5], { seg: 10 }); }),
  g(b => { b.rb(-.03, .08, 0, .28, .1, .2, [0xe8412c, .1, .3], .02); b.rb(.13, .08, 0, .13, .19, .2, [0xf5c02c, .1, .3], .03); b.box(.18, .17, 0, .045, .07, .17, M.glassD); b.box(-.05, .17, 0, .22, .05, .17, [0x9b6b3f, 0, .7]); for (const x of [-.11, .12]) for (const z of [-.1, .1]) b.cyl(x, .07, z, .06, .04, M.rubber, { ax: 'z', seg: 12 }); }),
  g(b => { b.box(0, .03, 0, .38, .025, .28, [0x1c8a50, .1, .45]); b.box(-.05, .055, 0, .12, .025, .12, M.black); b.box(.1, .055, .06, .06, .03, .08, M.black); b.box(.1, .055, -.07, .08, .02, .05, M.steel); for (let i = 0; i < 4; i++) b.cyl(-.15, .05, -.1 + i * .065, .015, .04, M.brass, { seg: 6 }); b.box(.02, .053, .11, .2, .006, .015, M.brass); b.box(.02, .053, -.12, .2, .006, .015, M.brass); }),
  g(b => { b.rb(0, .04, 0, .26, .17, .24, [0x7f8890, .8, .4], .03); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(.036, .036, .12, 8), M.red, new THREE.Matrix4().makeRotationX(s * .6).setPosition(-.08 + i * .08, .24, s * .07)); b.cyl(.16, .12, 0, .075, .04, M.steel, { ax: 'x', seg: 14 }); b.pipe([[-.1, .1, .12], [-.1, .06, .19], [.12, .06, .19]], .02, M.copper, 5); }),
  g(b => { b.rb(0, .02, 0, .32, .2, .2, [0x24282e, .2, .4], .02); b.box(0, .06, 0, .325, .1, .205, [0x2fb36a, .1, .4]); for (const s of [-1, 1]) b.cyl(s * .1, .22, 0, .03, .035, M.steel, { seg: 10 }); }),
  g(b => { b.rb(0, .02, 0, .4, .27, .04, M.black, .015); b.box(0, .04, .021, .36, .225, .004, [0x2f8ff0, 0, .2, 1.2]); b.box(0, .0, 0, .16, .025, .14, M.dark); }),
  g(b => { b.rb(0, .03, 0, .2, .035, .36, [0x1d2127, .6, .2], .015); b.box(0, .066, 0, .175, .003, .33, [0x4b8df8, 0, .15, 1.1]); b.box(-.03, .068, -.05, .05, .003, .05, [0xffffff, 0, .3, 1.2]); b.box(.04, .068, -.05, .05, .003, .05, [0xffb648, 0, .3, 1.2]); }),
  g(b => { b.rb(.02, .02, 0, .28, .025, .38, [0xb9c0c8, .85, .3], .01); b.box(.03, .046, 0, .17, .003, .33, M.black); b.box(-.15, .15, 0, .02, .26, .38, [0xb9c0c8, .85, .3], 0, 0, .28); b.box(-.137, .165, 0, .004, .22, .34, [0x6fb2ff, 0, .2, 1.2], 0, 0, .28); }),
  g(b => { b.rb(0, .16, 0, .14, .16, .18, M.white, .04); b.rb(0, .34, 0, .14, .12, .16, M.white, .045); b.box(.071, .385, 0, .006, .035, .1, M.cyan); b.box(.072, .22, 0, .006, .05, .06, [0xf5a81c, 0, .4, 1]); for (const s of [-1, 1]) { b.rb(0, .02, s * .05, .06, .15, .05, M.dark, .015); b.rb(.02, .0, s * .05, .11, .03, .065, M.white, .01); b.rb(0, .17, s * .125, .055, .14, .045, M.dark, .015); b.sph(0, .3, s * .12, .035, M.acc0 || M.hazard, { seg: 8, rows: 6 }); } }),
  g(b => { const s = new THREE.Shape(); s.moveTo(-.24, .05); s.lineTo(.24, .05); s.quadraticCurveTo(.26, .1, .22, .12); s.lineTo(.12, .135); s.quadraticCurveTo(.04, .215, -.06, .215); s.quadraticCurveTo(-.17, .21, -.21, .145); s.quadraticCurveTo(-.26, .13, -.24, .05); b.ext(s, .19, [0xd4202a, .55, .18], new THREE.Matrix4().makeTranslation(0, 0, -.095), .012); const w = new THREE.Shape(); w.moveTo(.105, .137); w.quadraticCurveTo(.03, .203, -.06, .203); w.quadraticCurveTo(-.14, .2, -.17, .15); b.ext(w, .218, M.glassD, new THREE.Matrix4().makeTranslation(0, 0, -.109)); for (const x of [-.15, .15]) for (const z of [-.1, .1]) { b.cyl(x, .055, z, .052, .035, M.rubber, { ax: 'z', seg: 14 }); b.cyl(x, .055, z * 1.02, .03, .037, M.chrome, { ax: 'z', seg: 10 }); } b.box(.243, .09, 0, .012, .018, .17, M.warm); b.box(-.247, .105, 0, .012, .016, .17, M.redGlow); }),
  g(b => { b.box(0, .1, 0, .15, .17, .15, [0xd9a63a, .9, .3]); for (const s of [-1, 1]) { b.box(0, .15, s * .19, .13, .012, .2, [0x24407a, .5, .25]); b.box(0, .162, s * .19, .012, .003, .2, M.steel); b.cyl(0, .155, s * .09, .012, .04, M.steel, { ax: 'z', seg: 6 }); } b.add(new THREE.SphereGeometry(.09, 14, 6, 0, TAU, 0, 1.1), M.white, new THREE.Matrix4().makeRotationZ(PI).setPosition(0, .36, 0)); b.cyl(0, .26, 0, .01, .12, M.steel, { seg: 5 }); }),
  g(b => { b.cyl(0, .1, 0, .075, .36, M.white, { seg: 18 }); b.add(new THREE.SphereGeometry(.075, 18, 8, 0, TAU, 0, PI / 2), M.red, new THREE.Matrix4().makeScale(1, 2, 1).setPosition(0, .46, 0)); b.cyl(0, .3, 0, .077, .035, M.red, { seg: 18 }); b.cyl(0, .02, 0, .065, .08, M.dark, { rt: .045, seg: 14 }); for (let i = 0; i < 4; i++) b.box(cos(i * PI / 2) * .1, .06, sin(i * PI / 2) * .1, .08, .13, .014, M.red, 0, -i * PI / 2, 0); b.cyl(0, .38, .06, .022, .04, M.glassD, { ax: 'z', seg: 10 }); }),
];
export const BOX_GEO = g(b => { b.rb(0, .01, 0, .38, .28, .34, M.card, .012); b.box(0, .288, 0, .385, .006, .07, [0xe3c08c, 0, .6]); b.box(0, .06, .171, .2, .14, .004, M.acc); b.box(0, .06, -.171, .2, .14, .004, M.acc); b.box(.191, .06, 0, .004, .14, .18, M.acc); b.box(-.191, .06, 0, .004, .14, .18, M.acc); });

// ---- surroundings ----
export const TREE_A = g(b => { b.cyl(0, 0, 0, .1, .7, M.bark, { rt: .06, seg: 7 }); for (const [x, y, z, r, c] of [[0, 1.25, 0, .62, 0x4d7d38], [.34, 1.0, .1, .42, 0x426f30], [-.3, 1.05, -.18, .44, 0x5a8a40], [.05, 1.62, .05, .42, 0x659848]]) b.add(new THREE.IcosahedronGeometry(r, 1), [c, 0, .95], new THREE.Matrix4().makeTranslation(x, y, z)); });
export const TREE_B = g(b => { b.cyl(0, 0, 0, .08, .5, M.bark, { seg: 7 }); [[.62, .9, .4], [.5, .85, .85], [.36, .8, 1.3], [.2, .6, 1.75]].forEach(([r, h, y], i) => b.add(new THREE.ConeGeometry(r, h, 9), [[0x2f5e3a, 0x376b42, 0x41784a, 0x4b8653][i], 0, .95], new THREE.Matrix4().makeTranslation(0, y + h / 2, 0))); });
export const ROCK = g(b => { ico(b, 0, .12, 0, .3, [0x8d8a80, 0, .9], 1); ico(b, .3, .08, .1, .17, [0x9a968a, 0, .9], 2); });
export const LAMP = g(b => { b.cyl(0, 0, 0, .09, .16, M.concrete, { seg: 10 }); b.cyl(0, .1, 0, .04, 2.7, M.dark, { rt: .028, seg: 8 }); b.box(.22, 2.76, 0, .56, .05, .07, M.dark); b.rb(.42, 2.7, 0, .3, .07, .15, M.grey, .02); b.box(.42, 2.69, 0, .24, .015, .11, [0xffe6b8, 0, .5, 4]); });
export const FENCE = g(b => { b.box(0, 0, 0, .06, .72, .06, M.iron); b.box(.5, .62, 0, 1, .035, .03, M.steel); b.box(.5, .16, 0, 1, .035, .03, M.steel); for (let i = 1; i < 7; i++) b.box(i / 7, .16, 0, .016, .48, .016, M.steel); });
export const TRUCK = [g(b => { b.rb(1.15, .25, 0, .8, 1.0, .95, [0xffffff, .3, .3, 0, 1], .1); b.box(1.5, .72, 0, .12, .4, .84, M.glassD); b.rb(-.35, .3, 0, 2.1, 1.25, 1.0, M.white, .04); b.box(-.35, .7, .505, 1.4, .4, .01, M.acc); b.box(-.35, .7, -.505, 1.4, .4, .01, M.acc); b.box(.1, .2, 0, 2.8, .12, .6, M.dark); for (const x of [-1.05, -.65, 1.05]) for (const z of [-.42, .42]) b.cyl(x, .2, z, .2, .16, M.rubber, { ax: 'z', seg: 14 }); for (const z of [-.33, .33]) { b.box(1.56, .38, z, .02, .1, .16, M.warm); b.box(-1.41, .34, z, .02, .08, .14, M.redGlow); } })];
export const WORKER = { body: g(b => { b.rb(0, .3, 0, .14, .24, .2, [0xf5821f, 0, .7], .04); b.box(0, .38, 0, .145, .03, .205, [0xe9f0a0, 0, .5, .5]); b.sph(0, .62, 0, .075, [0xc98f6b, 0, .7], { seg: 10, rows: 7 }); b.sph(0, .645, 0, .09, M.acc, { half: 1, seg: 12, rows: 5 }); b.cyl(.02, .64, 0, .105, .014, M.acc, { seg: 12 }); }), leg: g(b => b.rb(0, -.3, 0, .075, .3, .08, M.navy, .02)), arm: g(b => { b.rb(0, -.22, 0, .055, .23, .06, [0xf5821f, 0, .7], .02); b.sph(0, -.24, 0, .034, [0xc98f6b, 0, .7], { seg: 7, rows: 5 }); }) };
