// The ancient precinct: the great stair, the causeway, the arena over the chasm, and the fortress gate and hall.
import * as THREE from '../three.js';
import * as G from '../gfx/geo.js';
import * as P from './props.js';
import { groundRect } from './city.js';
import { ARENA, BEAM_POS } from '../core/config.js';

const D2R = Math.PI / 180;
const BLUE_FIRE = { cold: 0x0a34ff, hot: 0x9fe6ff, light: 0x3a9cff, smoke: false, blue: true, gain: 2.4 };
const HOLO_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime, uOn; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
  float n = texture2D(uNoise, vec2(a / 6.2832 * 3.0, r * 0.8 - uTime * 0.12)).r, n2 = texture2D(uNoise, vec2(a / 6.2832 * 7.0 + uTime * 0.03, r * 1.7 - uTime * 0.2)).a;
  float corona = smoothstep(1.0, 0.32, r + (n - 0.5) * 0.55) * smoothstep(0.26, 0.36, r);
  vec3 c = mix(vec3(0.9, 0.03, 0.06), vec3(1.0, 0.5, 0.2), n2 * corona) * corona * (0.5 + 1.8 * n * n2) * 2.6;
  float pupil = smoothstep(0.05, 0.0, abs(p.x) - 0.045 * (1.0 - p.y * p.y * 9.0));
  c += vec3(1.0, 0.75, 0.4) * pupil * step(abs(p.y), 0.30) * 3.0;
  c += vec3(0.25, 0.6, 1.0) * smoothstep(0.02, 0.0, abs(r - 0.94)) * 1.2;
  float scan = 0.82 + 0.18 * sin(vUv.y * 240.0 + uTime * 20.0);
  gl_FragColor = vec4(c * scan * uOn, 1.0);
}`;

export function buildFortress(ctx) {
  const { mats, fx, L, W, M, B, GB, r, fireAt, gate, cacheAt, rubble } = ctx; const root = L.root;
  const AZ = ARENA.z, AY = ARENA.y, AR = ARENA.r;
  const runeTex = P.runeBand();
  M.rune = new THREE.MeshBasicMaterial({ map: runeTex, color: new THREE.Color(0.25, 0.62, 1.0).multiplyScalar(1.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  M.lava = mats.std('rock', { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1.7 });
  const S = 1 / 6, st = (v) => [0.80 * v, 0.80 * v, 0.84 * v];
  const stone = (z, g, v = 1, s = S) => B(z).add('stone', G.boxUV(g, s), st(v));
  // A glowing rune strip on a wall: from (xa,za) to (xb,zb) at height y, h tall.
  const band = (xa, za, xb, zb, y, h, reps, z = za) => {
    const len = Math.hypot(xb - xa, zb - za), g = new THREE.PlaneGeometry(len, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * reps);
    B(z).add('rune', G.xf(g, [(xa + xb) / 2, y, (za + zb) / 2], [0, Math.atan2(-(zb - za), xb - xa) / D2R, 0]));
  };
  const brazier = (x, y, z, s = 1) => {
    B(z).add('stone', G.boxUV(G.merge([G.fin(G.cyl(0.34 * s, 0.5 * s, 1.5 * s, 8).translate(0, 0.75 * s, 0)), G.fin(G.lathe([[0.25, 0], [0.75, 0.25], [0.95, 0.6], [0.9, 0.65], [0.7, 0.45], [0, 0.4]], 12).scale(s, s, s).translate(0, 1.5 * s, 0))]).translate(x, y, z), 0.3), st(0.7));
    W.circle(x, z, 0.6 * s, y + 2.1 * s);
    return fireAt(x, y + 1.95 * s, z, 0.8 * s, BLUE_FIRE);
  };

  // ------------------------------------------------------------ the great stair (z 296 -> 340, rises 6 m)
  const N = 30, run = 44 / N, rise = 6 / N;
  for (let i = 0; i < N; i++) stone(300, G.box(30.8, rise * (i + 1), run + 0.02).translate(0, rise * (i + 1) / 2, 296 + run * (i + 0.5)), 0.86 + (i % 2) * 0.06);
  for (const s of [-1, 1]) {
    stone(300, G.box(6.4, 16, 53).translate(s * 18.6, 8, 314.5), 0.9);
    for (let z = 292; z < 340; z += 12) stone(300, G.taper(G.box(2.2, 16, 3.2).translate(s * 15.2, 8, z), 'y', 1.25, 0.7), 0.8);
    stone(300, G.box(7.4, 1.2, 54).translate(s * 18.6, 16.4, 314.5), 1.0);
    band(s * 15.36, 290, s * 15.36, 339, 11.5, 1.5, 9, 300);
    brazier(s * 13.4, 0.18, 292.5); brazier(s * 13.4, 6, 341.5, 1.2);
    P.put(B(336), P.statue(), s * 25.5, 16.9, 330, s > 0 ? -90 : 90, 1.5);
  }
  // ------------------------------------------------------------ terrace around the chasm, and the chasm itself
  const CR = 54;
  { const sh = new THREE.Shape(); sh.moveTo(-200, 340); sh.lineTo(200, 340); sh.lineTo(200, 466); sh.lineTo(-200, 466); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, AZ, CR, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh, 40); const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i); p.setXYZ(i, x, AY, z); uv.setXY(i, x * S, z * S); }
    g.setIndex(Array.from(g.index.array).reverse()); g.computeVertexNormals();
    GB(400).add('stone', G.fin(g), st(0.7));
    // cut the stair mouth out of the terrace by covering nothing: the terrace starts at z = 340 where the stair ends
    stone(338, G.box(170, 22, 3).translate(-106.4, -5, 339.5), 0.75); stone(338, G.box(170, 22, 3).translate(106.4, -5, 339.5), 0.75);
  }
  const chasm = new G.Batch();
  { let g = G.lathe([[CR, AY + 0.2], [CR + 0.8, 0], [CR + 2.4, -14], [CR - 1, -28], [CR - 6, -44]], 56); g.scale(-1, 1, 1);
    g = G.boxUV(G.crease(G.lumpy(g.translate(0, 0, 0), 1.1, 0.09, 3), 50), 0.11); chasm.add('rockStatic', g.translate(0, 0, AZ), 0.55);
    const fl = groundRect(-58, 58, AZ - 58, AZ + 58, -40, 1 / 9, () => 1, 8); chasm.add('lava', fl, [1, 0.8, 0.7]);
    let col = G.lathe([[0, AY - 0.02], [AR + 0.6, AY - 0.02], [AR + 0.6, AY - 1.6], [AR - 0.4, AY - 2.6], [AR - 2.4, -16], [AR - 5, -44]], 64);
    chasm.add('stone', G.boxUV(G.fin(col).translate(0, 0, AZ), S), st(0.72));
  }
  for (const m of chasm.meshes(M, { cast: false, layer: 1 })) root.add(m);
  const cg = fx.glow(0xff4a14, 150, 0.9); cg.position.set(0, -39.5, AZ + 10); cg.layers.set(1); root.add(cg);
  L.chasmLight = fx.source(new THREE.Vector3(0, -6, AZ + 41), 0xff5a22, 950, 70, 0.2);

  // ------------------------------------------------------------ causeway (z 340 -> 367)
  stone(350, G.box(19, 2.0, 22.4).translate(0, AY - 0.98, 356.4), 0.9);
  for (const z of [346.5, 357.5]) stone(350, G.taper(G.box(15, 50, 4.4).translate(0, AY - 27, z), 'y', 0.75, 1.1), 0.7);
  for (const s of [-1, 1]) {
    stone(350, G.box(0.8, 1.2, 27.2).translate(s * 9.1, AY + 0.6, 353.6), 0.95); band(s * 8.68, 340.4, s * 8.68, 366.8, AY + 0.62, 0.7, 6, 350);
    W.wall(s * 9.1, 340, s * 9.1, 367.4, 0.9).soft = true; W.wall(s * 9.1, 340.2, s * 15.4, 340.2, 0.9).soft = true;
    stone(350, G.box(1.6, 3.2, 1.6).translate(s * 9.1, AY + 1.6, 340.6), 1.0); stone(350, G.box(1.6, 3.2, 1.6).translate(s * 9.1, AY + 1.6, 366.6), 1.0);
  }
  cacheAt('sniper', -5.6, 343.6, 30, AY);
  gate('g5', 367.2, 18, 0, AY);

  // ------------------------------------------------------------ arena floor, rim, pillars
  { const g = new THREE.CircleGeometry(AR + 0.3, 72).rotateX(-Math.PI / 2).translate(0, AY, AZ); const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
    GB(400).add('marble', G.fin(g), [0.95, 1, 1.05]); }
  const ring = (r0, r1, reps, y, key) => { const g = new THREE.RingGeometry(r0, r1, 96, 1).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); uv.setXY(i, (Math.atan2(z, x) / 6.2832 + 0.5) * reps, (rr - r0) / (r1 - r0)); } root.add(Object.assign(new THREE.Mesh(g.translate(0, y, AZ), M[key]), { renderOrder: 3 })); };
  M.runeFloor = new THREE.MeshBasicMaterial({ map: runeTex, color: new THREE.Color(0.25, 0.62, 1.0).multiplyScalar(0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  ring(27.2, 28.9, 14, AY + 0.02, 'runeFloor'); ring(9.2, 9.9, 6, AY + 0.02, 'runeFloor');
  { const t = mats.tg.masks.sigil; if (t) { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 22).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.2, 0.55, 1.0).multiplyScalar(0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(0, AY + 0.02, AZ - 2.2); m.renderOrder = 3; root.add(m); L.arenaSigil = m; } }
  L.northWalls = [];
  for (let k = 0; k < 36; k++) {
    const a0 = (k / 36) * 6.2832, a1 = ((k + 1) / 36) * 6.2832, am = (a0 + a1) / 2, x = Math.cos(am) * AR, z = AZ + Math.sin(am) * AR;
    if (z < AZ && Math.abs(x) < 8.6) continue;
    const c = W.wall(Math.cos(a0) * AR, AZ + Math.sin(a0) * AR, Math.cos(a1) * AR, AZ + Math.sin(a1) * AR, 0.9); c.soft = true;
    if (z > AZ && Math.abs(x) < 6) { L.northWalls.push(c); continue; }
    if (k % 3 !== 1) stone(400, G.xf(G.box(5.2, 0.9 + (k % 4) * 0.25, 1.0), [x, AY + 0.45, z], [0, -am / D2R + 90, 0]), 0.9 + (k % 2) * 0.1);
  }
  L.pillars = [];
  const colG = G.boxUV(G.merge([G.fin(G.rbox(3.4, 0.8, 3.4, 0.08).translate(0, 0.4, 0)), G.fin(G.lathe([[1.42, 0.8], [1.28, 1.3], [1.22, 5], [1.12, 9.6], [1.3, 10.0]], 16)), G.fin(G.rbox(3.2, 0.9, 3.2, 0.08).translate(0, 10.45, 0))]), 0.2); G.tint(colG, [1.15, 1.12, 1.05]);
  const stumpG = G.boxUV(G.merge([G.fin(G.rbox(3.4, 0.8, 3.4, 0.08).translate(0, 0.4, 0)), G.fin(G.lumpy(G.cyl(1.0, 1.28, 1.8, 12, false, 3), 0.25, 1.3, 2).translate(0, 1.7, 0)), G.fin(G.rock(1.1, 1, 5, 0.3, 1.4, false).translate(2.6, 0.7, 1.2)), G.fin(G.rock(0.8, 1, 9, 0.3, 1.4, false).translate(-2.2, 0.5, 2.0)), G.fin(G.cyl(1.15, 1.2, 2.4, 12).rotateZ(1.45).translate(1.0, 1.1, -3.0))]), 0.2); G.tint(stumpG, [1.0, 0.98, 0.92]);
  for (const deg of [22, 64, 116, 158, 202, 244, 296, 338]) {
    const x = Math.cos(deg * D2R) * 24.5, z = AZ + Math.sin(deg * D2R) * 24.5;
    const a = new THREE.Mesh(colG, M.concrete), b = new THREE.Mesh(stumpG, M.concrete);
    for (const m of [a, b]) { m.position.set(x, AY, z); m.rotation.y = deg; m.castShadow = m.receiveShadow = true; root.add(m); } b.visible = false;
    L.pillars.push({ x, z, intact: a, broken: b, col: W.circle(x, z, 1.55), alive: true });
  }
  L.braziers = [45, 135, 225, 315].map((d) => brazier(Math.cos(d * D2R) * 30.6, AY, AZ + Math.sin(d * D2R) * 30.6, 1.3));
  L.arena = { x: 0, y: AY, z: AZ, r: AR };
  L.bossPos = new THREE.Vector3(0, AY, AZ + AR + 8);

  // ------------------------------------------------------------ the gate ledge and the fortress
  const TZ = 448, WZ = 466;       // ledge starts at TZ, the wall face is at WZ
  GB(460).add('marble', groundRect(-13, 13, TZ, WZ + 12.5, AY + 0.03, 1 / 3, () => 1, 3), [0.9, 0.95, 1]);
  stone(460, G.taper(G.box(27, 30, 19).translate(0, AY - 15.2, TZ + 9.2), 'y', 0.55, 1.0), 0.75);
  for (const s of [-1, 1]) {
    W.wall(s * 12.6, TZ - 0.5, s * 12.6, WZ + 42, 0.9).soft = true; W.wall(s * 12.6, TZ, s * 5.6, TZ, 0.8).soft = true;
    stone(460, G.box(1.2, 1.3, 18).translate(s * 13, AY + 0.65, TZ + 9), 0.95);
    // wall either side of the gate, with buttresses, battlements and rune bands
    stone(470, G.box(88, 76, 13).translate(s * 51, 32, WZ + 6.5), 0.86); W.box(s * 51, WZ + 6.5, 44, 6.5);
    for (let x = 16; x < 96; x += 16) { stone(470, G.taper(G.box(5, 52, 4.5).translate(s * x, 20, WZ - 1.6), 'y', 1.5, 0.6), 0.78); }
    for (let x = 9; x < 95; x += 5.4) stone(470, G.box(3.2, 2.8, 2.2).translate(s * x, 71.4, WZ + 1.2), 0.9);
    band(s * 9.5, WZ - 0.06, s * 95, WZ - 0.06, 27, 3.4, 16, 470); band(s * 9.5, WZ - 0.06, s * 95, WZ - 0.06, 55, 2.4, 22, 470);
    // flanking towers with glowing slits
    stone(470, G.box(17, 96, 17).translate(s * 27, 42, WZ + 4), 0.8); stone(470, G.taper(G.box(21, 9, 21).translate(s * 27, 93, WZ + 4), 'y', 0.8, 1.0), 0.9);
    for (let k = 0; k < 4; k++) stone(470, G.box(3.6, 3.4, 3.6).translate(s * 27 + (k % 2 ? 7.6 : -7.6), 99, WZ + 4 + (k < 2 ? 7.6 : -7.6)), 0.9);
    for (const y of [24, 40, 56, 72]) B(470).add('glowBlue', G.fin(G.box(0.7, 5.5, 0.2).translate(s * 27, y, WZ - 4.56)));
    P.put(B(458), P.statue(), s * 18.5, AY, WZ - 5.5, 180, 2.5);
    brazier(s * 9.6, AY, TZ + 2.4, 1.3);
  }
  stone(470, G.box(15.2, 52, 13).translate(0, 50, WZ + 6.5), 0.86);
  // gate surround in dark marble and brass, and the two doors
  { const sh = [[-8.6, 0], [-8.6, 20.5], [-5, 25.5], [0, 27.5], [5, 25.5], [8.6, 20.5], [8.6, 0], [7.0, 0], [7.0, 18.6], [4.2, 22.4], [0, 24], [-4.2, 22.4], [-7.0, 18.6], [-7.0, 0]];
    B(470).add('marbleWall', G.xf(G.boxUV(G.plate(sh, 1.6, 0.12), 0.33), [0, AY, WZ - 0.5]), [1.3, 1.25, 1.1]);
 }
  L.doors = { leaves: [], open: 0, col: W.wall(-7, WZ + 0.6, 7, WZ + 0.6, 1.2) };
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 7, AY, WZ + 0.6); root.add(pivot);
    const b = new G.Batch();
    b.add('marbleWall', G.boxUV(G.rbox(7, 24, 0.9, 0.1).translate(-s * 3.5, 12, 0), 0.33), [0.8, 0.85, 1]);
    for (const y of [3, 9, 15, 20]) b.add('titanium', G.boxUV(G.rbox(6.9, 0.5, 1.1, 0.06).translate(-s * 3.5, y, 0), 0.5), [0.75, 0.6, 0.35]);
    const g = new THREE.PlaneGeometry(1.5, 16), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v * 4, u); }
    b.add('rune', g.translate(-s * 3.5, 11, -0.48));
    for (const m of b.meshes(M)) pivot.add(m);
    L.doors.leaves.push({ pivot, s });
  }
  // the keep and its spires, from which the beam rises
  const keep = (x, z, rb, rt, h, v) => B(470).add('stone', G.boxUV(G.crease(G.cyl(rt, rb, h, 8)).translate(x, h / 2 - 4, z), 1 / 9), st(v));
  keep(BEAM_POS.x, BEAM_POS.z, 30, 17, 150, 0.55); keep(BEAM_POS.x, BEAM_POS.z, 21, 24, 14, 0.7); B(470).add('stone', G.boxUV(G.crease(G.cyl(24, 21, 14, 8)).translate(BEAM_POS.x, 152, BEAM_POS.z), 1 / 9), st(0.7));
  keep(-58, 530, 15, 8, 118, 0.5); keep(62, 540, 17, 9, 132, 0.5); keep(-112, 520, 13, 7, 92, 0.45); keep(118, 512, 13, 7, 84, 0.45);
  for (let i = 0; i < 8; i++) B(470).add('glowBlue', G.fin(G.box(0.9, 9, 0.3)).rotateY((i / 8) * 6.283).translate(BEAM_POS.x + Math.sin((i / 8) * 6.283) * 23, 70 + (i % 2) * 22, BEAM_POS.z + Math.cos((i / 8) * 6.283) * 23));

  // ------------------------------------------------------------ the hall of records
  const HZ0 = WZ + 13, HZ1 = WZ + 42;
  GB(480).add('marble', groundRect(-13, 13, HZ0 - 0.6, HZ1, AY + 0.03, 1 / 3, () => 1, 3), [0.9, 0.95, 1]);
  for (const s of [-1, 1]) {
    stone(480, G.box(2, 26, HZ1 - HZ0).translate(s * 14, AY + 13, (HZ0 + HZ1) / 2), 0.7);
    band(s * 12.96, HZ0 + 1, s * 12.96, HZ1 - 1, AY + 15, 2.2, 6, 480);
    for (let z = HZ0 + 5; z < HZ1 - 3; z += 7.5) { B(480).add('marbleWall', G.boxUV(G.merge([G.fin(G.rbox(2.2, 0.6, 2.2, 0.06).translate(0, 0.3, 0)), G.fin(G.lathe([[0.85, 0.6], [0.72, 1.0], [0.66, 19], [0.9, 19.6]], 14)), G.fin(G.rbox(2.2, 0.7, 2.2, 0.06).translate(0, 19.9, 0))]).translate(s * 9.6, AY, z), 0.33), [1.25, 1.2, 1.1]); W.circle(s * 9.6, z, 1.0); }
    brazier(s * 6.2, AY, HZ1 - 9.5, 1.2);
  }
  stone(480, G.box(30, 26, 2).translate(0, AY + 13, HZ1 + 1), 0.7); stone(480, G.box(30, 1.6, HZ1 - HZ0 + 14).translate(0, AY + 26.6, (HZ0 + HZ1) / 2 - 6), 0.5);
  W.wall(-13, HZ1 - 0.6, 13, HZ1 - 0.6, 1);
  band(-11, HZ1 - 0.08, 11, HZ1 - 0.08, AY + 4.5, 2.6, 5, 480); band(-11, HZ1 - 0.08, 11, HZ1 - 0.08, AY + 19, 2.6, 5, 480);
  // the record: a pedestal, and the image it projects of the thing behind the portals
  const RZ = HZ1 - 8;
  B(480).add('marbleWall', G.boxUV(G.merge([G.fin(G.cyl(2.6, 3.0, 0.5, 8).translate(0, 0.25, 0)), G.fin(G.cyl(1.0, 1.5, 1.2, 8).translate(0, 1.1, 0)), G.fin(G.cyl(1.5, 1.0, 0.3, 8).translate(0, 1.85, 0))]).translate(0, AY, RZ), 0.33), [1.3, 1.25, 1.1]);
  B(480).add('glowBlue', G.fin(G.cyl(1.2, 1.2, 0.06, 8).translate(0, AY + 2.03, RZ))); W.circle(0, RZ, 2.7, AY + 2.1);
  const holo = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShaderMaterial({ uniforms: { uNoise: { value: mats.noise }, uTime: mats.time, uOn: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: HOLO_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  holo.position.set(0, AY + 9.5, RZ + 0.5); holo.rotation.y = Math.PI; holo.visible = false; root.add(holo);
  L.relic = { pos: new THREE.Vector3(0, AY, RZ), holo, src: fx.source(new THREE.Vector3(0, AY + 7, RZ - 2), 0xff2a1a, 0, 30, 0.2), lit: 0 };

  // the bridge of light that the ancient machinery raises once the Colossus falls
  const eb = fx.wall(9, 16, 0x3aa8ff); eb.rotation.x = Math.PI / 2; eb.position.set(0, AY + 0.03, AZ + AR - 0.5); eb.material.uniforms.uOn.value = 0; root.add(eb);
  L.energyBridge = { m: eb, on: false };
  L.anim.push((dt) => {
    const u = eb.material.uniforms.uOn; u.value += ((L.energyBridge.on ? 1.3 : 0) - u.value) * Math.min(1, dt * 2); eb.visible = u.value > 0.01;
    const d = L.doors; for (const lf of d.leaves) lf.pivot.rotation.y = lf.s * d.open * 1.75;
    const h = L.relic; h.holo.material.uniforms.uOn.value += (h.lit - h.holo.material.uniforms.uOn.value) * Math.min(1, dt * 1.5); h.holo.visible = h.holo.material.uniforms.uOn.value > 0.01; h.src.i = 420 * h.holo.material.uniforms.uOn.value;
  });
}
