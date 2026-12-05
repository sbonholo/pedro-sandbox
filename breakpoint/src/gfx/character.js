// Player characters: one skinned mesh each, modelled and rigged in code (15 bones), animated every frame from
// what the player is doing. Limbs bend smoothly because vertices near a joint follow both bones.
// Outfit colours, helmets, back items and body types are cosmetic only: every body has the same collision size.
import * as THREE from '../three.js';
import { clamp, damp, wrapPi, TAU } from '../core/util.js';

const R = 0, HIPS = 1, SPINE = 2, CHEST = 3, HEAD = 4, AL = 5, FL = 6, AR = 7, FR = 8, LL = 9, SL = 10, TL = 11, LR = 12, SR = 13, TR = 14;
export const BODIES = {
  runner: { name: 'Runner', w: 1, bulk: 1, head: 1, h: 1 },
  titan: { name: 'Titan', w: 1.24, bulk: 1.32, head: 0.96, h: 1.03 },
  sprite: { name: 'Sprite', w: 0.86, bulk: 0.82, head: 1.2, h: 0.92 },
};

class Build {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.idx = [[], [], []]; }
  v(x, y, z, nx, ny, nz, u, v, col, b0, b1 = 0, w1 = 0) {
    const i = this.p.length / 3; this.p.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / l, ny / l, nz / l); this.uv.push(u, v); this.c.push(col[0], col[1], col[2]); this.si.push(b0, b1, 0, 0); this.sw.push(1 - w1, w1, 0, 0);
    return i;
  }
  // rings: [x, y, z, rx, rz, bone0, bone1, weight1]. The tube runs through the ring centres; the ends are closed.
  tube(rings, seg, col, grp) {
    const base = this.p.length / 3; let len = 0;
    rings.forEach((r, j) => {
      if (j) len += Math.hypot(r[0] - rings[j - 1][0], r[1] - rings[j - 1][1], r[2] - rings[j - 1][2]);
      for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, cx = Math.cos(a), sz = Math.sin(a); this.v(r[0] + cx * r[3], r[1], r[2] + sz * r[4], cx / r[3], 0, sz / r[4], i / seg * (r[3] + r[4]) * 3.14, len, r[8] || col, r[5], r[6] || 0, r[7] || 0); }
    });
    const id = this.idx[grp], w = seg + 1, down = rings[rings.length - 1][1] < rings[0][1]; // keep faces pointing outwards whichever way the tube runs
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; if (down) id.push(a, b, c, b, d, c); else id.push(a, c, b, b, c, d); }
    for (const end of [0, rings.length - 1]) { const r = rings[end], top = (end > 0) !== down, c = this.v(r[0], r[1], r[2], 0, top ? 1 : -1, 0, 0, 0, col, r[5], r[6] || 0, r[7] || 0), o = base + end * w; for (let i = 0; i < seg; i++) top ? id.push(c, o + i + 1, o + i) : id.push(c, o + i, o + i + 1); }
  }
  ball(cx, cy, cz, rx, ry, rz, col, grp, bone, seg = 10, rows = 7, p0 = 0, pl = TAU, t0 = 0, tl = Math.PI, oval = false) {
    const base = this.p.length / 3;
    for (let j = 0; j <= rows; j++) {
      const th = t0 + tl * j / rows, st = Math.sin(th), ct = Math.cos(th);
      // a rounded patch, not a rectangle: rows near the top and bottom are narrower
      const k = oval ? Math.pow(Math.max(0, 1 - Math.pow(Math.abs(j / rows * 2 - 1), 2.4)), 1 / 2.4) * 0.92 + 0.08 : 1;
      for (let i = 0; i <= seg; i++) { const ph = p0 + pl * (0.5 + (i / seg - 0.5) * k), x = Math.sin(ph) * st, z = Math.cos(ph) * st; this.v(cx + x * rx, cy + ct * ry, cz + z * rz, x / rx, ct / ry, z / rz, i / seg, j / rows, col, bone); }
    }
    const id = this.idx[grp], w = seg + 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; id.push(a, c, b, b, c, d); }
  }
  box(cx, cy, cz, hx, hy, hz, col, grp, bone, b1 = 0, w1 = 0) {
    const id = this.idx[grp];
    for (const [nx, ny, nz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const u = nx ? [0, 0, 1] : [1, 0, 0], w = ny ? [0, 0, 1] : [0, 1, 0];
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => this.v(cx + (nx + u[0] * a + w[0] * c) * hx, cy + (ny + u[1] * a + w[1] * c) * hy, cz + (nz + u[2] * a + w[2] * c) * hz, nx, ny, nz, a, c, col, bone, b1, w1));
      // wind the face so it points outwards
      const out = (u[1] * w[2] - u[2] * w[1]) * nx + (u[2] * w[0] - u[0] * w[2]) * ny + (u[0] * w[1] - u[1] * w[0]) * nz > 0;
      if (out) id.push(q[0], q[1], q[2], q[0], q[2], q[3]); else id.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    const all = []; let o = 0;
    this.idx.forEach((id, k) => { g.addGroup(o, id.length, k); for (const i of id) all.push(i); o += id.length; });
    g.setIndex(all);
    return g;
  }
}

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

function bonePositions(B) {
  const h = B.h, sx = 0.215 * B.w;
  return [[-1, 0, 0, 0], [0, 0, 0.8 * h, 0], [1, 0, 0.13 * h, 0], [2, 0, 0.17 * h, 0], [3, 0, 0.24 * h, 0], [3, sx, 0.16 * h, 0], [5, 0, -0.24 * h, 0], [3, -sx, 0.16 * h, 0], [7, 0, -0.24 * h, 0],
    [1, 0.105, -0.03 * h, 0], [9, 0, -0.34 * h, 0], [10, 0, -0.35 * h, 0], [1, -0.105, -0.03 * h, 0], [12, 0, -0.34 * h, 0], [13, 0, -0.35 * h, 0]];
}

// look: { body, primary, secondary, accent, visor, helmet, back, shoes, gloves }
// A stocky, big-helmeted athlete: reads clearly from far away, and the limbs are thick enough to bend nicely.
export function buildBody(look) {
  const B = BODIES[look.body] || BODIES.runner, b = new Build(), h = B.h, k = B.bulk, sx = 0.215 * B.w, w = B.w;
  const P = lin(look.primary), S2 = lin(look.secondary), Ac = lin(look.accent), Vz = lin(look.visor || 0x7fe8ff), dark = [0.012, 0.014, 0.02];
  const visor = [Vz[0] * 1.5 + 0.05, Vz[1] * 1.5 + 0.05, Vz[2] * 1.5 + 0.05], trimC = mixc(S2, [1, 1, 1], 0.14), P2 = mixc(P, [0, 0, 0], 0.18);
  // torso: shorts in the second colour, top in the main colour, a band of the accent colour across the chest
  b.tube([[0, 0.7 * h, 0, 0.13 * k, 0.11 * k, HIPS, 0, 0, S2], [0, 0.78 * h, 0, 0.175 * k, 0.14 * k, HIPS, 0, 0, S2], [0, 0.87 * h, 0, 0.175 * k, 0.138 * k, HIPS, SPINE, 0.5, S2], [0, 0.9 * h, 0, 0.172 * k, 0.136 * k, SPINE, 0, 0, P2],
    [0, 0.98 * h, 0, 0.165 * k * w, 0.13 * k, SPINE, 0, 0, P], [0, 1.08 * h, 0, 0.19 * k * w, 0.142 * k, SPINE, CHEST, 0.6, P], [0, 1.17 * h, 0, 0.205 * k * w, 0.148 * k, CHEST, 0, 0, P], [0, 1.2 * h, 0, 0.206 * k * w, 0.148 * k, CHEST, 0, 0, Ac], [0, 1.235 * h, 0, 0.2 * k * w, 0.145 * k, CHEST, 0, 0, Ac], [0, 1.26 * h, 0, 0.19 * k * w, 0.14 * k, CHEST, 0, 0, P],
    [0, 1.31 * h, 0, 0.12 * k, 0.11 * k, CHEST, 0, 0, P2], [0, 1.37 * h, 0, 0.075, 0.075, HEAD, 0, 0, dark]], 16, P, 0);
  b.tube([[0, 0.855 * h, 0, 0.181 * k, 0.144 * k, HIPS], [0, 0.9 * h, 0, 0.18 * k, 0.143 * k, HIPS, SPINE, 0.5]], 16, dark, 1); // belt
  b.ball(0, 0.878 * h, 0.142 * k, 0.035, 0.026, 0.012, visor, 2, HIPS, 8, 5); // buckle light
  for (const s of [1, -1]) {
    const L = s > 0 ? LL : LR, Sn = s > 0 ? SL : SR, Ft = s > 0 ? TL : TR, x = s * 0.105;
    // leg: thigh in the second colour, shin in the main colour, a chunky boot
    b.tube([[x, 0.8 * h, 0, 0.098 * k, 0.105 * k, HIPS, L, 0.5, S2], [x, 0.68 * h, 0, 0.102 * k, 0.108 * k, L, 0, 0, S2], [x, 0.54 * h, 0, 0.09 * k, 0.095 * k, L, 0, 0, S2], [x, 0.47 * h, 0, 0.082 * k, 0.088 * k, L, Sn, 0.3, S2], [x, 0.4 * h, 0, 0.08 * k, 0.086 * k, L, Sn, 0.8, P2],
      [x, 0.3 * h, -0.008, 0.086 * k, 0.092 * k, Sn, 0, 0, P], [x, 0.17 * h, 0, 0.075 * k, 0.078 * k, Sn, 0, 0, P], [x, 0.1 * h, 0, 0.07 * k, 0.072 * k, Sn, 0, 0, P2]], 12, S2, 0);
    b.ball(x, 0.435 * h, 0.066 * k, 0.062 * k, 0.07, 0.036, trimC, 1, Sn, 8, 5);
    const shoe = lin(look.shoes == null ? look.accent : look.shoes);
    b.ball(x, 0.075, 0.035, 0.088 * k, 0.078, 0.15, shoe, 1, Ft, 12, 7);
    b.tube([[x, 0.1, 0, 0.076 * k, 0.08 * k, Ft], [x, 0.17, 0, 0.08 * k, 0.083 * k, Sn]], 12, shoe, 1); // boot cuff
    b.ball(x, 0.026, 0.04, 0.094 * k, 0.028, 0.158, dark, 1, Ft, 12, 4);
    // arm: sleeve in the main colour, forearm darker, a mitt
    const A = s > 0 ? AL : AR, F = s > 0 ? FL : FR, ax = s * sx;
    b.tube([[ax, 1.3 * h, 0, 0.078 * k, 0.082 * k, CHEST, A, 0.6, P], [ax, 1.23 * h, 0, 0.082 * k, 0.086 * k, A, 0, 0, P], [ax, 1.1 * h, 0, 0.074 * k, 0.078 * k, A, 0, 0, P], [ax, 1.045 * h, 0, 0.068 * k, 0.072 * k, A, F, 0.25, P], [ax, 0.985 * h, 0, 0.066 * k, 0.07 * k, A, F, 0.8, P2], [ax, 0.9 * h, 0, 0.066 * k, 0.07 * k, F, 0, 0, S2], [ax, 0.82 * h, 0, 0.058 * k, 0.06 * k, F, 0, 0, S2]], 11, P, 0);
    b.ball(ax * 1.03, 1.285 * h, 0, 0.1 * k, 0.062 * k, 0.1 * k, trimC, 1, A, 10, 6);
    b.ball(ax, 0.775 * h, 0.008, 0.066 * k, 0.078, 0.07 * k, lin(look.gloves == null ? look.accent : look.gloves), 1, F, 10, 7);
  }
  // helmet with a wrap-around visor
  const hy = 1.535 * h, hr = 0.2 * B.head, shell = mixc(P, [1, 1, 1], 0.1);
  b.ball(0, hy, 0, hr, hr * 1.0, hr * 1.04, shell, 1, HEAD, 20, 13);
  b.ball(0, hy + hr * 0.02, hr * 0.03, hr * 1.035, hr * 1.02, hr * 1.06, dark, 1, HEAD, 20, 9, -1.28, 2.56, 0.93, 0.92, true);
  b.ball(0, hy + hr * 0.02, hr * 0.045, hr * 1.04, hr * 1.02, hr * 1.065, visor, 2, HEAD, 20, 8, -1.1, 2.2, 1.04, 0.7, true);
  b.tube([[0, hy - hr * 0.98, 0, hr * 0.62, hr * 0.64, HEAD], [0, hy - hr * 0.8, 0, hr * 0.84, hr * 0.87, HEAD]], 14, dark, 1);
  for (const s of [1, -1]) b.ball(s * hr * 0.98, hy - hr * 0.05, 0, 0.022, hr * 0.3, hr * 0.3, trimC, 1, HEAD, 8, 6);
  const hm = look.helmet;
  if (hm === 'fin') b.box(0, hy + hr * 1.0, -0.03, 0.014, 0.06, hr * 0.7, Ac, 1, HEAD);
  else if (hm === 'antenna') { b.box(hr * 0.5, hy + hr + 0.08, -0.02, 0.008, 0.1, 0.008, dark, 1, HEAD); b.ball(hr * 0.5, hy + hr + 0.2, -0.02, 0.032, 0.032, 0.032, visor, 2, HEAD, 6, 4); } else if (hm === 'horns') { for (const s of [1, -1]) b.ball(s * hr * 0.72, hy + hr * 0.82, 0, 0.036, 0.085, 0.036, Ac, 1, HEAD, 6, 5); } else if (hm === 'ears') { for (const s of [1, -1]) b.ball(s * hr * 0.6, hy + hr * 0.92, 0, 0.062, 0.075, 0.03, Ac, 1, HEAD, 8, 5); } else if (hm === 'crown') { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.box(Math.cos(a) * hr * 0.55, hy + hr * 0.92, Math.sin(a) * hr * 0.55, 0.018, 0.055, 0.018, lin(0xffc93c), 1, HEAD); } } else if (hm === 'stripe') b.ball(0, hy, 0, 0.04, hr * 1.03, hr * 1.07, Ac, 1, HEAD, 6, 12);
  const bk = look.back, by = 1.12 * h, bz = -0.16 * k;
  if (bk === 'pack') { for (const s of [1, -1]) { b.ball(s * 0.085, by, bz - 0.02, 0.066, 0.16, 0.066, Ac, 1, CHEST, 8, 6); b.ball(s * 0.085, by - 0.17, bz - 0.02, 0.04, 0.03, 0.04, visor, 2, CHEST, 6, 4); } b.box(0, by + 0.02, bz + 0.03, 0.1, 0.1, 0.03, dark, 1, CHEST); } else if (bk === 'cape') {
    const base = b.p.length / 3, cols = 6, rows = 6, id = b.idx[0];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = i / cols - 0.5, y = (1.29 - j * 0.115) * h, z = bz + 0.01 - j * 0.03 - Math.cos(u * 3) * 0.012; b.v(u * (0.36 + j * 0.035) * w, y, z, 0, 0.2, -1, i / cols, j / rows, mixc(Ac, [0, 0, 0], j / rows * 0.25), j < 3 ? CHEST : SPINE, j < 3 ? SPINE : HIPS, j < 3 ? j / 3 : (j - 3) / 3); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i, c = a + cols + 1; id.push(a, a + 1, c, a + 1, c + 1, c); }
  } else if (bk === 'wings') { for (const s of [1, -1]) { b.box(s * 0.24, by + 0.1, bz - 0.04, 0.17, 0.035, 0.01, Ac, 1, CHEST); b.box(s * 0.33, by, bz - 0.06, 0.11, 0.025, 0.01, mixc(Ac, [1, 1, 1], 0.3), 1, CHEST); } } else if (bk === 'flag') { b.box(0.07, by + 0.42, bz, 0.011, 0.5, 0.011, dark, 1, CHEST); b.box(0.07, by + 0.8, bz - 0.13, 0.007, 0.11, 0.13, Ac, 1, CHEST); } else if (bk === 'tank') { b.ball(0, by, bz - 0.03, 0.09, 0.18, 0.075, lin(0xd9dee6), 1, CHEST, 10, 7); b.box(0, by, bz + 0.03, 0.11, 0.03, 0.03, dark, 1, CHEST); }
  return { geo: b.finish(), bones: bonePositions(B), B };
}

let shared = null;
export function characterMaterials(T, Q) {
  if (shared) return shared;
  const suit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, normalMap: Q.normals ? T.fabric.normalMap : null, roughnessMap: T.fabric.orm, side: THREE.DoubleSide, envMapIntensity: 0.9 });
  const hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0.15, roughnessMap: T.plastic.orm, normalMap: Q.normals ? T.plastic.normalMap : null, envMapIntensity: 1.3 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  shared = [suit, hard, glow];
  return shared;
}
export function resetCharacterMaterials() { if (shared) for (const m of shared) m.dispose(); shared = null; }

const E = new THREE.Euler(0, 0, 0, 'YXZ');

export class Character {
  constructor(look, T, Q, name, tagColor) {
    const { geo, bones, B } = buildBody(look);
    this.B = B; this.look = look;
    this.bones = bones.map(() => new THREE.Bone());
    bones.forEach((d, i) => { const bn = this.bones[i]; bn.position.set(d[1], d[2], d[3]); if (d[0] >= 0) this.bones[d[0]].add(bn); });
    this.rest = bones.map((d) => d[2]);
    this.bones[R].rotation.order = 'YXZ';
    this.mesh = new THREE.SkinnedMesh(geo, characterMaterials(T, Q));
    this.mesh.add(this.bones[R]); this.mesh.bind(new THREE.Skeleton(this.bones));
    this.mesh.castShadow = !!Q.shadow; this.mesh.receiveShadow = false; this.mesh.frustumCulled = false;
    this.cur = new Float32Array(15 * 3); this.tg = new Float32Array(15 * 3);
    this.ph = Math.random() * 6; this.land = 0; this.tumble = 0; this.hipY = 0; this.override = null; this.t0 = Math.random() * 10; this.visible = true; this.pos = new THREE.Vector3(); this.yaw = 0;
    if (name) { this.tag = makeTag(name, tagColor); }
  }
  landed(impact) { this.land = clamp(impact / 22, 0.25, 1); }
  setVisible(v) { this.visible = v; this.mesh.visible = v; if (this.tag) this.tag.visible = v && this.tagOn !== false; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); if (this.tag) { this.tag.material.map.dispose(); this.tag.material.dispose(); } }

  // pl: the simulated player. k: blend between the last two physics steps. Sets every bone for this frame.
  pose(pl, k, dt, time) {
    const T = this.tg, t = time + this.t0; T.fill(0);
    const x = pl.px + (pl.x - pl.px) * k, y = pl.py + (pl.y - pl.py) * k, z = pl.pz + (pl.z - pl.pz) * k, yaw = pl.pyaw + wrapPi(pl.yaw - pl.pyaw) * k;
    this.pos.set(x, y, z); this.yaw = yaw;
    let hipY = 0, pitch = 0, sy = 1, sxz = 1, fast = 16, spin = 0;
    const sp = pl.speed, air = !pl.grounded && !pl.mantle, ov = this.override;
    this.land = Math.max(0, this.land - dt * 5);
    if (ov) {
      const s = Math.sin(t * 6);
      if (ov === 'cheer') { hipY = Math.abs(Math.sin(t * 5)) * 0.24 - 0.04; T[AL * 3] = -2.9; T[AL * 3 + 2] = 0.5 + s * 0.12; T[AR * 3] = -2.9; T[AR * 3 + 2] = -0.5 - s * 0.12; T[SL * 3] = T[SR * 3] = 0.3 + Math.abs(Math.sin(t * 5)) * 0.4; T[LL * 3] = T[LR * 3] = -0.2; T[HEAD * 3] = -0.25; } else if (ov === 'flex') { T[AL * 3] = -1.45; T[AL * 3 + 2] = 1.15; T[FL * 3] = -2.1 + s * 0.15; T[AR * 3] = -1.45; T[AR * 3 + 2] = -1.15; T[FR * 3] = -2.1 - s * 0.15; T[HIPS * 3 + 1] = Math.sin(t * 2.5) * 0.35; T[CHEST * 3] = -0.12; hipY = -0.03; } else if (ov === 'spin') { spin = t * 7; T[AL * 3 + 2] = 1.45; T[AR * 3 + 2] = -1.45; T[LL * 3 + 2] = 0.12; T[LR * 3 + 2] = -0.12; hipY = Math.abs(Math.sin(t * 3.5)) * 0.1; } else if (ov === 'sad') { T[HIPS * 3] = 0.35; T[HEAD * 3] = 0.5; T[AL * 3 + 2] = 0.08; T[AR * 3 + 2] = -0.08; T[SL * 3] = T[SR * 3] = 0.25; hipY = -0.06; } else { T[AL * 3 + 2] = 0.1; T[AR * 3 + 2] = -0.1; T[CHEST * 3] = Math.sin(t * 1.7) * 0.03; }
    } else if (pl.mantle) {
      const m = clamp(pl.mantle.t / pl.mantle.dur, 0, 1), up = 1 - m;
      T[AL * 3] = T[AR * 3] = -2.9 * up - 0.5 * m; T[FL * 3] = T[FR * 3] = -0.2 - 0.9 * m; T[LL * 3] = -1.3 * m; T[SL * 3] = 1.5 * m; T[LR * 3] = 0.2 * m; T[SR * 3] = 0.3; T[HIPS * 3] = 0.25 * m; fast = 24;
    } else if (pl.flatT > 0.02) {
      sy = 0.26; sxz = 1.32; T[AL * 3 + 2] = 1.3; T[AR * 3 + 2] = -1.3; T[LL * 3 + 2] = 0.4; T[LR * 3 + 2] = -0.4;
    } else if (pl.slideT > 0) {
      hipY = -0.4 * this.B.h; T[HIPS * 3] = -1.05; T[SPINE * 3] = 0.3; T[CHEST * 3] = 0.15; T[HEAD * 3] = 0.5; T[LL * 3] = -0.28; T[SL * 3] = 0.12; T[LR * 3] = -0.95; T[SR * 3] = 1.65; T[AL * 3] = 0.55; T[AL * 3 + 2] = 0.5; T[AR * 3] = 0.35; T[AR * 3 + 2] = -0.55; T[FL * 3] = T[FR * 3] = -0.3; fast = 26;
    } else if (air) {
      if (pl.stunT > 0.05) { this.tumble += dt * 11; pitch = this.tumble; T[LL * 3] = T[LR * 3] = -1.2; T[SL * 3] = T[SR * 3] = 1.6; T[AL * 3] = T[AR * 3] = -1; T[AL * 3 + 2] = 0.6; T[AR * 3 + 2] = -0.6; } else if (pl.vy > 1.5) { T[LL * 3] = -0.95; T[SL * 3] = 1.45; T[LR * 3] = -0.2; T[SR * 3] = 0.75; T[AL * 3] = -2.5; T[AR * 3] = -2.1; T[AL * 3 + 2] = 0.25; T[AR * 3 + 2] = -0.25; T[FL * 3] = T[FR * 3] = -0.35; T[HIPS * 3] = -0.06; fast = 22; } else { const f = Math.sin(t * 10); T[AL * 3] = -0.6 + f * 0.35; T[AR * 3] = -0.6 - f * 0.35; T[AL * 3 + 2] = 1.2; T[AR * 3 + 2] = -1.2; T[LL * 3] = -0.35 + f * 0.25; T[LR * 3] = -0.35 - f * 0.25; T[SL * 3] = T[SR * 3] = 0.65; T[HIPS * 3] = 0.12; }
    } else if (sp > 0.7) {
      this.ph += sp * dt * (TAU / (1.5 + 0.13 * sp));
      const A = Math.min(1.08, 0.36 + sp * 0.066), s = Math.sin(this.ph), c = Math.cos(this.ph);
      T[LL * 3] = -A * s - 0.12; T[SL * 3] = 0.2 + 1.3 * Math.max(0, c) * A; T[TL * 3] = 0.2 * s; T[LR * 3] = A * s - 0.12; T[SR * 3] = 0.2 + 1.3 * Math.max(0, -c) * A; T[TR * 3] = -0.2 * s;
      T[AL * 3] = A * 0.95 * s; T[FL * 3] = -1.3 - 0.3 * s; T[AL * 3 + 2] = 0.16; T[AR * 3] = -A * 0.95 * s; T[FR * 3] = -1.3 + 0.3 * s; T[AR * 3 + 2] = -0.16;
      T[HIPS * 3] = 0.1 + sp * 0.017; T[HIPS * 3 + 1] = 0.15 * s * A; T[CHEST * 3 + 1] = -0.3 * s * A; T[HEAD * 3] = -0.1 - sp * 0.008; T[HEAD * 3 + 1] = 0.15 * s * A;
      hipY = (-0.05 + 0.055 * Math.abs(c)) * A; fast = 30; this.tumble = 0;
    } else {
      this.tumble = 0;
      T[CHEST * 3] = Math.sin(t * 1.7) * 0.03; T[AL * 3 + 2] = 0.1; T[AR * 3 + 2] = -0.1; T[FL * 3] = T[FR * 3] = -0.18; T[HIPS * 3 + 2] = Math.sin(t * 0.8) * 0.03; T[HEAD * 3 + 1] = Math.sin(t * 0.5) * 0.25;
      if (pl.stunT > 0) { T[HIPS * 3 + 2] = Math.sin(t * 14) * 0.2; T[HEAD * 3 + 2] = Math.sin(t * 11) * 0.3; T[AL * 3 + 2] = 0.9; T[AR * 3 + 2] = -0.9; } else if (pl.emoteT > 0) {
        const s = Math.sin(t * 9), e = pl.emote;
        if (e === 1) { T[AR * 3] = -2.75; T[AR * 3 + 2] = -0.25; T[FR * 3 + 2] = s * 0.6; T[HEAD * 3 + 2] = -0.1; } else if (e === 2) { const d = Math.sin(t * 6.5); T[HIPS * 3 + 1] = d * 0.5; hipY = -0.06 + Math.abs(d) * 0.06; T[AL * 3] = -1.6 - d; T[AR * 3] = -1.6 + d; T[FL * 3] = T[FR * 3] = -1; T[SL * 3] = 0.35 + d * 0.25; T[SR * 3] = 0.35 - d * 0.25; T[LL * 3] = -0.2; T[LR * 3] = -0.2; } else if (e === 3) { T[AL * 3] = -1.45; T[AL * 3 + 2] = 1.15; T[FL * 3] = -2.1 + s * 0.1; T[AR * 3] = -1.45; T[AR * 3 + 2] = -1.15; T[FR * 3] = -2.1 - s * 0.1; T[CHEST * 3] = -0.12; } else { T[AR * 3] = -1.9; T[AR * 3 + 2] = -0.95; T[FR * 3] = -2.25; T[CHEST * 3] = -0.05; }
      }
    }
    if (this.land > 0 && !pl.slideT && !ov) { const l = this.land; hipY -= 0.2 * l; T[SL * 3] += 1.0 * l; T[SR * 3] += 1.0 * l; T[LL * 3] -= 0.55 * l; T[LR * 3] -= 0.55 * l; T[HIPS * 3] += 0.3 * l; }
    if (!air || pl.stunT <= 0.05) this.tumble *= Math.max(0, 1 - dt * 10);
    const cur = this.cur, kf = 1 - Math.exp(-fast * dt);
    for (let i = 3; i < 45; i++) cur[i] += (T[i] - cur[i]) * kf;
    for (let i = 1; i < 15; i++) this.bones[i].rotation.set(cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]);
    this.hipY = damp(this.hipY, hipY, 22, dt);
    this.bones[HIPS].position.y = this.rest[HIPS] + this.hipY;
    const root = this.bones[R], pt = pitch || this.tumble, sn = Math.sin(pt), cs = Math.cos(pt), fy = Math.sin(yaw), fz = Math.cos(yaw);
    root.position.set(x - fy * 0.8 * sn, y + 0.8 * (1 - cs), z - fz * 0.8 * sn);
    root.rotation.set(pt, yaw + spin, 0);
    root.scale.set(sxz, sy, sxz);
    if (this.tag) this.tag.position.set(x, y + 2.12 * this.B.h * sy, z);
  }
}

function makeTag(name, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.font = '700 30px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(236, g.measureText(name).width + 34);
  g.fillStyle = 'rgba(8,14,26,0.62)'; g.beginPath(); g.roundRect(128 - w / 2, 12, w, 40, 6); g.fill();
  g.fillStyle = color || '#ffffff'; g.fillRect(128 - w / 2, 12, 5, 40);
  g.fillStyle = '#f2f6ff'; g.fillText(name, 131, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, sizeAttenuation: false }));
  s.scale.set(0.19, 0.0475, 1); s.renderOrder = 20;
  return s;
}
