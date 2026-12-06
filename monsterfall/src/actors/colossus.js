// The Colossus: warden of the fortress gate. It stands in the chasm at the north edge of the arena,
// so only its upper body rises above the floor. Fists slam and sweep across the arena (solved with IK so they
// land exactly on their warning marks), it calls down rubble, breathes a molten beam, and opens portals.
import * as THREE from '../three.js';
import * as G from '../gfx/geo.js';
import { Rig, ik2 } from './rig.js';
import { clamp, lerp, sat, smooth, ease, angTo, wrapPi } from '../core/util.js';
import { ARENA } from '../core/config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const _a = V(), _b = V(), _c = V(), _pole = V(), UP = V(0, 1, 0);
const ORANGE = new THREE.Color(1.0, 0.42, 0.08), HOT = new THREE.Color(1.0, 0.72, 0.35), RED = new THREE.Color(1, 0.12, 0.16);
const ROOT_Z = ARENA.z + ARENA.r + 3.5;

function build(mats) {
  const D = [['root', null, 0, 0, 0], ['pelvis', 'root', 0, -2, 0], ['spine', 'pelvis', 0, 3.5, 0.4], ['chest', 'spine', 0, 9, 0.8], ['neck', 'chest', 0, 14.5, 1.4], ['head', 'neck', 0, 16.2, 2.2], ['jaw', 'head', 0, 15.1, 3.1]];
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) D.push(['sh' + n, 'chest', 7.0 * s, 13.5, 0.8], ['el' + n, 'sh' + n, 8.6 * s, 5.0, 1.4], ['ha' + n, 'el' + n, 9.0 * s, -4.0, 2.0]);
  const rig = new Rig(D), I = (n) => rig.i(n), uv = (g) => G.boxUV(g, 0.17), K = 'body';
  const R = (r, seed, sx, sy, sz, amp = 0.3, det = 3) => G.rock(r, det, seed, amp, 1.4).scale(sx, sy, sz);
  // torso: a dark core wrapped in drifting plates of basalt
  rig.blend(K, uv(R(1, 3, 5.6, 6.4, 4.4, 0.22).translate(0, 0.5, 0.2)), (x, y, z) => [I('pelvis'), I('spine'), smooth(-1, 3.5, y)]);
  rig.blend(K, uv(R(1, 5, 7.2, 5.6, 5.0, 0.25).translate(0, 10.4, 0.9)), (x, y, z) => [I('spine'), I('chest'), smooth(6.5, 9.5, y)]);
  for (const [x, y, z, s, sd] of [[2.9, 3.2, 3.3, 2.6, 21], [-2.9, 3.2, 3.3, 2.6, 22], [3.4, 0.2, 3.6, 2.2, 23], [-3.4, 0.2, 3.6, 2.2, 24], [0, 5.3, 3.2, 2.4, 25], [4.8, 3.6, -0.4, 2.8, 26], [-4.8, 3.6, -0.4, 2.8, 27], [0, 4.6, -3.6, 3.6, 28], [3.0, 1.0, -3.2, 2.8, 29], [-3.0, 1.0, -3.2, 2.8, 30]]) rig.part('chest', K, uv(R(s, sd, 1.15, 0.9, 0.55, 0.38, 2).translate(x, y, z)));
  rig.part('chest', 'glow', G.sph(1.9, 14, 10).scale(1, 1.15, 0.6).translate(0, 1.6, 3.25));
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.5, h = 3.2 + (i % 2) * 1.6 + (3 - Math.abs(i - 3)) * 0.8; rig.part('chest', K, uv(G.xf(G.crease(G.cyl(0.25, 0.78, h, 6)), [Math.sin(a) * 4.6, 5.0 + h * 0.3, -3.3 - Math.cos(a) * 0.8], [-34, 0, -a * 40])), [1.3, 1.25, 1.2]); }
  rig.blend(K, uv(G.lumpy(G.tube([[0, 13.2, 1.0], [0, 14.8, 1.5], [0, 16.0, 2.0]], [2.4, 1.9, 1.7], 9, 6), 0.3, 0.6, 3)), (x, y, z) => [I('chest'), I('neck'), smooth(13.5, 15.5, y)]);
  // head: heavy brow, deep eyes, a crown of broken columns, a jaw that hangs open when it roars
  rig.part('head', K, uv(G.crease(G.hull([[0, 2.0, 1.2], [1.7, 1.6, 0.5], [-1.7, 1.6, 0.5], [1.5, -0.6, 1.5], [-1.5, -0.6, 1.5], [0, 0.6, 2.2], [0, 2.6, -0.6], [1.9, 0.6, -1.3], [-1.9, 0.6, -1.3], [0, -0.4, -1.6], [1.25, 1.0, 1.75], [-1.25, 1.0, 1.75], [0, 1.35, 2.05], [0.9, -0.9, 1.9], [-0.9, -0.9, 1.9]]), 22)));
  rig.part('head', K, uv(G.crease(G.hull([[-1.9, 1.15, 1.6], [1.9, 1.15, 1.6], [-1.7, 1.75, 1.2], [1.7, 1.75, 1.2], [-1.5, 1.0, 2.25], [1.5, 1.0, 2.25], [0, 1.5, 2.45]]), 22)), [1.25, 1.2, 1.15]);
  rig.part('jaw', K, uv(G.crease(G.hull([[0, -0.5, 1.5], [1.35, 0.1, 0.9], [-1.35, 0.1, 0.9], [1.6, 0.35, -1.2], [-1.6, 0.35, -1.2], [0, -1.15, 0.1], [0.8, 0.2, 1.5], [-0.8, 0.2, 1.5]]), 22)));
  rig.part('head', 'glow', G.sph(1.0, 10, 8).scale(1.1, 0.55, 0.6).translate(0, -0.55, 1.05));
  for (const s of [-1, 1]) {
    rig.part('head', 'glow', G.sph(0.3, 8, 6).scale(1.3, 0.75, 0.6).translate(s * 0.82, 0.74, 2.02));
    for (let k = 0; k < 4; k++) rig.part('jaw', K, uv(G.xf(G.cone(0.2, 0.75, 5), [s * (0.3 + k * 0.32), 0.42, 1.35 - k * 0.42], [0, 0, 0])), [2.2, 2.1, 1.9]);
    for (let k = 0; k < 3; k++) rig.part('head', K, uv(G.xf(G.crease(G.cyl(0.14, 0.5 - k * 0.07, 2.6 + k * 0.9, 6)), [s * (1.5 - k * 0.5), 2.7 + k * 0.5, -0.5 - k * 0.3], [-18 - k * 8, 0, s * (-30 + k * 12)])), [1.35, 1.3, 1.25]);
  }
  const seg = (b, to, r0, r1, sd) => { const A = rig.bind[I(b)]; return uv(G.lumpy(G.tube([[0, 0, 0], [(to[0] - A.x) * 0.5, (to[1] - A.y) * 0.5, (to[2] - A.z) * 0.5], [to[0] - A.x, to[1] - A.y, to[2] - A.z]], [r0, (r0 + r1) / 2 + 0.2, r1], 9, 8), 0.35, 0.55, sd)); };
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    rig.part('sh' + n, K, uv(R(3.4, 41 + s, 1.1, 0.95, 1.1, 0.3).translate(0.6 * s, 0.8, 0)));
    rig.part('sh' + n, K, uv(R(2.2, 43 + s, 1.2, 0.7, 1.0, 0.4, 2).translate(1.0 * s, 3.0, -0.4)), [1.2, 1.15, 1.1]);
    rig.part('sh' + n, K, seg('sh' + n, [8.6 * s, 5.0, 1.4], 2.3, 1.8, 3)); rig.part('el' + n, K, seg('el' + n, [9.0 * s, -4.0, 2.0], 1.8, 2.3, 5));
    rig.part('el' + n, K, uv(R(2.0, 51, 1, 1, 1, 0.35, 2))); rig.part('el' + n, K, uv(R(1.9, 53, 1.1, 1.3, 0.8, 0.4, 2).translate(0.5 * s, -5.5, -0.8)), [1.2, 1.15, 1.1]);
    rig.part('ha' + n, K, uv(R(2.5, 61 + s, 1.05, 0.9, 1.15, 0.28).translate(0, -1.5, 0.3)));
    for (let k = 0; k < 4; k++) rig.part('ha' + n, K, uv(R(0.85, 70 + k, 1, 1, 1.3, 0.3, 2).translate((k - 1.5) * 1.05, -2.4, 2.1)), [1.3, 1.25, 1.2]);
    rig.part('ha' + n, 'glow', G.sph(0.95, 10, 8).scale(1, 0.5, 1).translate(0, 0.35, 0.2));
  }
  return { rig, geos: rig.geos() };
}

export class Colossus {
  constructor(game) {
    const g = (this.g = game), m = g.mats; this.name = 'The Colossus'; this.isBoss = true; this.kind = 'colossus';
    this.M = { body: m.char('rock', { emissive: 0xffffff, emissiveIntensity: 1.6, rim: ORANGE, rimPow: 0.55 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.2, 0.25) }) };
    const b = build(m); this.rig = b.rig; this.group = this.rig.attach(b.geos, this.M, { sphere: [8, 60] }); this.group.visible = false; this.group.rotation.y = PI; g.gfx.scene.add(this.group);
    this.root = V(0, ARENA.y, ROOT_Z); this.pos = V().copy(this.root); this.focus = V(0, ARENA.y + 15, ROOT_Z - 3); this.radius = 9; this.height = 22; this.mass = 1e6;
    this.alive = false; this.active = false; this.untargetable = true; this.finishable = false; this.maxHp = 1; this.hp = 1; this.phase = 1;
    const sp = (bone, r, off) => ({ p: V(), r, bone: this.rig.b(bone), off: off || [0, 0, 0], weak: undefined });
    this.sHead = sp('head', 2.5, [0, 0.4, 0.6]); this.sCore = sp('chest', 2.4, [0, 1.6, 3.0]); this.sFist = [sp('haL', 2.6, [0, -1.5, 0.4]), sp('haR', 2.6, [0, -1.5, 0.4])]; this.sChest = sp('chest', 5.2, [0, 1, 0]);
    this.spheres = [this.sHead, this.sCore, this.sFist[0], this.sFist[1], this.sChest];
    // hand 0 is the model's left arm, which is on the west (-X) side because the Colossus faces south
    this.hand = [0, 1].map((i) => ({ cur: V(), from: V(), to: V(), t: 1, dur: 1, e: ease.inOut, planted: 0, side: i ? 1 : -1 }));
    this.state = 'off'; this.st = 0; this.t = 0; this.lean = 0; this.leanT = 0; this.twist = 0; this.twistT = 0; this.drop = -34; this.dropT = -34; this.jaw = 0; this.jawT = 0; this.headYaw = 0; this.flashV = 0;
    this.warns = []; this.rain = []; this.cool = { slam: 1, sweep: 6, rain: 9, beam: 12, summon: 0 }; this.poise = 900; this.eyeK = 1; this.glowBase = new THREE.Color(3.2, 1.2, 0.25);
    this.rocks = []; for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(G.boxUV(G.rock(1.5, 1, 90 + i, 0.4, 1.4, false), 0.3), g.mats.m.rockStatic); r.visible = false; g.gfx.scene.add(r); this.rocks.push(r); }
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 1, 12, 1, true).rotateX(PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.5, 0.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.beam.visible = false; g.gfx.scene.add(this.beam);
    this.light = g.fx.source(V(0, ARENA.y + 14, ROOT_Z - 4), 0xff5a1e, 0, 60, 0.15);
  }
  rest(i) { return _a.set(this.hand[i].side * 8.4, ARENA.y + 1.5, ROOT_Z - 5.4).clone(); }
  set(s) { this.state = s; this.st = 0; }
  clearWarns() { for (const w of this.warns) w.end(); this.warns.length = 0; }
  move(i, to, dur, e = ease.inOut) { const h = this.hand[i]; h.from.copy(h.cur); h.to.copy(to); h.t = 0; h.dur = dur; h.e = e; }

  // Rises out of the chasm. The mission plays its cinematic around this.
  enter() {
    const g = this.g; this.maxHp = 6400 * g.diff.hp; this.hp = this.maxHp; this.phase = 1; this.alive = true; this.active = true; this.group.visible = true; this.invuln = true; this.poise = 900;
    this.drop = this.dropT = -34; this.lean = this.leanT = 0.3; for (let i = 0; i < 2; i++) { this.hand[i].cur.set(this.hand[i].side * 9, ARENA.y - 20, ROOT_Z - 2); this.hand[i].t = 1; this.hand[i].planted = 0; }
    this.set('enter'); this.cool = { slam: 2.5, sweep: 9, rain: 14, beam: 10, summon: 0 }; this.M.body.userData.u.uDissolve.value = 0; this.M.glow.color.copy(this.glowBase); this.eyeK = 1; g.combat.add(this); this.entered = [false, false, false];
  }
  hurt(dmg, info = {}) {
    if (!this.alive || this.invuln) return 0; const open = info.part && info.part.weak; if (!open) dmg *= 0.5;
    const before = this.hp; this.hp -= dmg; this.flashV = 1; this.poise -= dmg; const g = this.g;
    if (this.hp <= 0) { dmg = before; this.hp = 0; this.alive = false; this.finishable = false; this.clearWarns(); this.rainEnd(); this.beam.visible = false; this.set('dying'); g.onBossDown(this); return dmg; }
    const ph = this.hp < this.maxHp * 0.33 ? 3 : this.hp < this.maxHp * 0.66 ? 2 : 1;
    if (ph > this.phase) { this.phase = ph; this.clearWarns(); this.beam.visible = false; this.set('rage'); this.poise = 900; g.onBossPhase(ph); return dmg; }
    if (this.poise <= 0 && this.state !== 'collapse' && this.state !== 'rage') { this.poise = 1000 + this.phase * 150; this.clearWarns(); this.beam.visible = false; this.set('collapse'); g.audio.play('bossHurt', this.focus); g.hud.callout('COLOSSUS STAGGERED'); }
    return dmg;
  }
  rainEnd() { for (const r of this.rain) if (r.w) r.w.end(); this.rain.length = 0; for (const r of this.rocks) r.visible = false; }
  // A hand strikes the floor: shock, dust, damage in a circle, and a ring that must be jumped.
  impact(at, r, dmg) {
    const g = this.g, pl = g.player; g.fx.ring(at, 1.5, r * 2.3, 0.6, ORANGE, 2.0); g.fx.ring(at, 1, r * 1.3, 0.4, HOT, 1.4); g.fx.dust(at, 26, 3.2, 0.14, 5); g.fx.sparks(_a.copy(at).setY(at.y + 0.4), UP, 40, ORANGE, 14, 1.3); g.fx.shards(_a, 16, { r: 0.12, g: 0.1, b: 0.1 }, 12, 0.5);
    g.fx.light(at, ORANGE, 900, 26, 0.5); g.shake(1, at); g.audio.play('bossSlam', at);
    if (dmg > 0 && Math.hypot(pl.pos.x - at.x, pl.pos.z - at.z) < r && pl.pos.y - at.y < 2.4) pl.hurt(dmg, at, { knock: 11 });
    if (dmg > 0) this.wave = { t: 0, at: at.clone(), r0: r * 0.6, r1: r * 3.2, hit: false };
  }

  think(dt) {
    const g = this.g, pl = g.player, S = this.state, st = this.st, ph = this.phase, spd = ph === 3 ? 0.78 : ph === 2 ? 0.9 : 1;
    const px = clamp(pl.pos.x, -24, 24), pz = pl.pos.z, reachZ = ROOT_Z - 27;
    if (S === 'enter') {
      // one hand, then the other, then the head
      if (st > 0.6 && !this.entered[0]) { this.entered[0] = true; this.move(0, this.rest(0), 0.5, ease.inCubic); }
      if (st > 1.1 && !this.entered[3]) { this.entered[3] = true; this.impact(this.rest(0), 4, 0); }
      if (st > 1.9 && !this.entered[1]) { this.entered[1] = true; this.move(1, this.rest(1), 0.5, ease.inCubic); }
      if (st > 2.4 && !this.entered[4]) { this.entered[4] = true; this.impact(this.rest(1), 4, 0); }
      if (st > 2.6) { this.dropT = 0; this.leanT = 0.15; }
      if (st > 4.6 && !this.entered[2]) { this.entered[2] = true; this.roar(2.2); }
      if (st > 7.2) { this.invuln = false; this.set('idle'); this.wait = 1.2; }
    } else if (S === 'idle') {
      this.leanT = 0.16; this.twistT = clamp(-pl.pos.x / 40, -0.5, 0.5); this.wait -= dt; for (const k in this.cool) this.cool[k] -= dt;
      if (this.wait > 0 || pl.dead) return;
      const far = pz < reachZ;
      if (ph >= 2 && this.cool.summon <= 0 && g.monsters.alive() < 2) { this.cool.summon = 26; this.set('summon'); } else if (ph >= 2 && this.cool.beam <= 0) { this.cool.beam = 15 * spd; this.set('beam'); this.bdir = Math.atan2(pl.pos.x - 0, pl.pos.z - (ROOT_Z - 6)); this.bw = g.fx.warn(2, _a.set(0, ARENA.y, ROOT_Z - 6), this.bdir, [5.6, 62]); this.warns.push(this.bw); g.audio.play('bossCharge', this.focus); } else if (this.cool.rain <= 0 && (far || Math.random() < 0.5)) { this.cool.rain = 13 * spd; this.set('rain'); this.roar(1.6); } else if (this.cool.sweep <= 0 && !far) { this.cool.sweep = 11 * spd; this.set('sweep'); this.sdir = pl.pos.x > 0 ? 1 : -1; this.warns.push(g.fx.warn(1, _a.set(0, ARENA.y, ROOT_Z), PI - this.sdir * 0.45, 25, 1.9)); g.audio.play('bossGrowl', this.focus); } else if (this.cool.slam <= 0 && !far) { this.cool.slam = 2.6 * spd; this.startSlam(px > 0 ? 1 : 0, ph >= 2 ? 1 : 0); } else if (far && this.cool.rain > 2) this.cool.rain -= dt * 3;
    } else if (S === 'slam') {
      const i = this.si, h = this.hand[i], wu = 1.15 * spd, w = this.warns[0];
      if (st < wu) { if (st < wu * 0.62) { this.tgt.set(clamp(pl.pos.x, -22, 22), ARENA.y, Math.max(pl.pos.z, reachZ)); const d = Math.hypot(this.tgt.x, this.tgt.z - ARENA.z); if (d > ARENA.r - 3) { this.tgt.x *= (ARENA.r - 3) / d; this.tgt.z = ARENA.z + (this.tgt.z - ARENA.z) * (ARENA.r - 3) / d; } if (w) w.m.position.set(this.tgt.x, ARENA.y + 0.05, this.tgt.z); } if (w) w.set(st / wu); this.leanT = 0.05; this.twistT = h.side * -0.35; } else if (!this.struck) {
        this.struck = true; this.clearWarns(); this.move(i, _a.copy(this.tgt).setY(ARENA.y + 1.7), 0.16, ease.inQuad); this.hitAt = 0.16;
      }
      if (this.struck) {
        this.leanT = this.leanFor(this.tgt); this.twistT = h.side * 0.3;
        if (this.hitAt > 0) { this.hitAt -= dt; if (this.hitAt <= 0) { this.impact(this.tgt, 5.6, 24); h.planted = (ph === 1 ? 3.6 : 2.8); } }
        if (this.hitAt <= 0 && this.again > 0 && h.planted < (ph === 1 ? 3.6 : 2.8) - 0.55) { const a = this.again - 1; this.startSlam(1 - i, a, true); return; }
        if (this.hitAt <= 0 && h.planted <= 0 && this.hand[1 - i].planted <= 0) { this.set('idle'); this.wait = 1.1 * spd; }
      }
    } else if (S === 'sweep') {
      const wu = 1.35 * spd, i = this.sdir > 0 ? 1 : 0, w = this.warns[0], R = 19;
      const a0 = this.sdir * 1.25, a1 = -this.sdir * 0.35, at = (a) => _a.set(Math.sin(a) * R, ARENA.y + 1.8, ROOT_Z - Math.cos(a) * R).clone();
      if (st < wu) { if (w) w.set(st / wu); if (st < 0.1) this.move(i, at(a0), wu * 0.8); this.leanT = 0.75; this.twistT = -this.sdir * 0.5; this.swept = -9; } else {
        this.clearWarns(); const u = sat((st - wu) / 0.95), a = lerp(a0, a1, ease.inOut(u)); this.hand[i].cur.copy(at(a)); this.hand[i].t = 1; this.twistT = lerp(-this.sdir * 0.4, this.sdir * 0.5, u); this.leanT = 0.82;
        if (u < 1) {
          if (Math.random() < dt * 50) g.fx.dust(this.hand[i].cur, 2, 2.6, 0.13, 4);
          const pa = Math.atan2(pl.pos.x, ROOT_Z - pl.pos.z), pd = Math.hypot(pl.pos.x, ROOT_Z - pl.pos.z);
          if (!this.sweptHit && pd > 9 && pd < 25 && Math.abs(wrapPi(pa - a)) < 0.16 && pl.pos.y - ARENA.y < 2.6 && pl.hurt(28, this.hand[i].cur, { knock: 13 })) this.sweptHit = true;
          for (const p of g.level.pillars) if (p.alive) { const qa = Math.atan2(p.x, ROOT_Z - p.z), qd = Math.hypot(p.x, ROOT_Z - p.z); if (qd > 12 && qd < 23 && Math.abs(wrapPi(qa - a)) < 0.12) this.breakPillar(p); }
        }
        if (st > wu + 0.95 && !this.sweptEnd) { this.sweptEnd = true; this.hand[i].planted = 2.2; this.move(i, at(a1), 0.01); }
        if (st > wu + 3.4) { this.set('idle'); this.wait = 1.0 * spd; }
      }
    } else if (S === 'rain') {
      this.leanT = -0.18; this.twistT = 0;
      if (st > 0.5 && !this.rained) { this.rained = true; const n = 7 + ph * 2; for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, r = k < 3 ? Math.random() * 3.5 : 4 + Math.random() * 20; let x = pl.pos.x + Math.sin(a) * r, z = pl.pos.z + Math.cos(a) * r; const d = Math.hypot(x, z - ARENA.z); if (d > ARENA.r - 2) { x *= (ARENA.r - 2) / d; z = ARENA.z + (z - ARENA.z) * (ARENA.r - 2) / d; } const p = V(x, ARENA.y, z); this.rain.push({ p, t: -k * 0.16, w: g.fx.warn(0, p, 0, 3.1), rock: null, done: false }); } }
      if (st > 3.6) { this.set('idle'); this.wait = 0.8 * spd; }
    } else if (S === 'beam') {
      const wu = 1.5 * spd; this.leanT = 0.42; this.jawT = 1; this.twistT = clamp(-this.bdir - PI, -0.6, 0.6) * 0; this.eyeK = 1.6;
      if (st < wu) { if (this.bw) this.bw.set(st / wu); if (st < wu * 0.7) { this.bdir = angTo(this.bdir, Math.atan2(pl.pos.x, pl.pos.z - (ROOT_Z - 6)), 1.2 * dt); if (this.bw) { this.bw.m.rotation.y = this.bdir; this.bw.m.position.set(Math.sin(this.bdir) * 31, ARENA.y + 0.05, ROOT_Z - 6 + Math.cos(this.bdir) * 31); } } if (Math.random() < dt * 40) g.fx.motes(this.sHead.p, 1, HOT, 2.5, -1, 0.5); } else {
        this.clearWarns(); this.bw = null; const u = (st - wu) / 1.9, dist = lerp(8, 62, sat(u));
        const hit = _b.set(Math.sin(this.bdir) * dist, ARENA.y, ROOT_Z - 6 + Math.cos(this.bdir) * dist); this.rig.world('jaw', _a); _a.y += 0.6;
        this.beam.visible = u < 1; this.beam.position.copy(_a); this.beam.lookAt(hit); const len = _a.distanceTo(hit); this.beam.scale.set(0.8 + Math.sin(this.t * 40) * 0.12, 0.8, len);
        if (u < 1) {
          if (!this.beamSnd) { this.beamSnd = true; g.audio.play('bossBeam', this.focus); }
          g.fx.sparks(hit, UP, 3, HOT, 12, 1.2); if (Math.random() < 0.5) g.fx.smoke(hit, 1, 2.2, 0.05, 3); g.fx.light(hit, ORANGE, 500, 20, 0.08); g.fx.p(hit.x, hit.y + 0.5, hit.z, 0, 0, 0, 0.2, 5, 2, 3, 1.2, 0.3, 1);
          if (Math.hypot(pl.pos.x - hit.x, pl.pos.z - hit.z) < 3.3 && pl.pos.y - ARENA.y < 3) pl.hurt(20, hit, { knock: 6 });
          for (const p of g.level.pillars) if (p.alive && Math.hypot(p.x - hit.x, p.z - hit.z) < 2.6) this.breakPillar(p);
          g.shake(0.12, pl.pos);
        }
        if (u > 1.5) { this.beam.visible = false; this.beamSnd = false; this.jawT = 0; this.eyeK = 1; this.set('idle'); this.wait = 1.4 * spd; }
      }
    } else if (S === 'summon') {
      this.leanT = -0.1; this.jawT = st < 1.6 ? 0.8 : 0;
      if (st > 0.2 && !this.summoned) { this.summoned = true; g.audio.play('bossRoar', this.focus, 0.8); g.onBossSummon(ph); }
      if (st > 2.2) { this.summoned = false; this.set('idle'); this.wait = 1.5; }
    } else if (S === 'rage') {
      this.leanT = -0.25; if (st < 0.1 && !this.raged) { this.raged = true; this.roar(2.4); this.M.body.emissiveIntensity = 1.6 + this.phase * 0.7; this.invuln = true; }
      if (st > 3.0) { this.raged = false; this.invuln = false; this.cool.rain = 0; this.cool.slam = 1.5; this.set('idle'); this.wait = 0.4; }
    } else if (S === 'collapse') {
      this.leanT = 1.32; this.dropT = -7.2; this.twistT = 0; this.jawT = 0.6;
      if (st < 0.1) for (let i = 0; i < 2; i++) { this.move(i, _a.set(this.hand[i].side * 13, ARENA.y + 1.6, ROOT_Z - 14), 0.9); this.hand[i].planted = 6.2; }
      if (st > 1.0 && !this.fell) { this.fell = true; this.impact(_a.set(0, ARENA.y, ROOT_Z - 15), 4, 0); this.g.hud.finisherHint(); }
      this.finishable = st > 1.0 && st < 5.8;
      if (st > 6.2) { this.fell = false; this.finishable = false; this.dropT = 0; this.jawT = 0; this.set('idle'); this.wait = 1.4; }
    } else if (S === 'dying') {
      // goes limp, cracks blaze, then slides back into the dark
      this.leanT = st < 2.6 ? -0.3 : 0.5; this.jawT = 1; this.twistT = Math.sin(st * 2.3) * 0.25; this.M.body.emissiveIntensity = 2 + st * 1.6; if (st > 2.6) this.dropT = -46;
      if (st < 4 && Math.random() < dt * 9) { _a.set((Math.random() - 0.5) * 12, ARENA.y + 4 + Math.random() * 14, ROOT_Z - 3 - Math.random() * 3); g.fx.explosion(_a, 2.2, HOT); g.audio.play('boom', _a, 0.7); g.shake(0.3, pl.pos); }
      if (st < 0.1) for (let i = 0; i < 2; i++) this.move(i, _a.set(this.hand[i].side * 10, ARENA.y + 2 + i, ROOT_Z - 7), 1.2);
      if (st > 2.6 && st < 2.7) for (let i = 0; i < 2; i++) this.move(i, _a.set(this.hand[i].side * 9, ARENA.y - 30, ROOT_Z), 2.4, ease.inQuad);
      if (st > 6.5) { this.active = false; this.group.visible = false; this.light.i = 0; g.combat.remove(this); }
    }
  }
  startSlam(i, again, chain) { this.set('slam'); this.si = i; this.again = again; this.struck = false; this.tgt = this.tgt || V(); this.hitAt = 0; const h = this.hand[i]; this.move(i, _a.set(h.side * 7, ARENA.y + 21, ROOT_Z - 9), chain ? 0.5 : 0.8, ease.outCubic); this.warns.push(this.g.fx.warn(0, this.g.player.pos, 0, 5.6)); this.g.audio.play('bossGrowl', this.focus, 0.7); }
  leanFor(p) { const d = Math.hypot(p.x, ROOT_Z - p.z); return clamp((d - 7) / 15, 0.1, 1.05); }
  roar(dur) { const g = this.g; this.jawT = 1; this.roarT = dur; this.sHead.weak = 1.8; g.audio.play('bossRoar', this.focus); g.shake(0.8, g.player.pos); g.fx.ring(_a.set(0, ARENA.y, ROOT_Z - 6), 2, 40, 1.2, ORANGE, 0.8); }
  breakPillar(p) { const g = this.g; p.alive = false; p.intact.visible = false; p.broken.visible = true; p.col.rad = 1.6; p.col.top = ARENA.y + 2.6; _a.set(p.x, ARENA.y + 4, p.z); g.fx.dust(_a, 24, 3, 0.2, 5); g.fx.shards(_a, 22, { r: 0.2, g: 0.19, b: 0.18 }, 10, 0.6); g.audio.play('rockFall', _a); g.shake(0.4, _a); }

  update(dt) {
    if (!this.active) return; const g = this.g, pl = g.player, rig = this.rig; this.st += dt; this.t += dt; this.flashV = Math.max(0, this.flashV - dt * 6);
    if (this.roarT > 0) { this.roarT -= dt; if (this.roarT <= 0) { this.jawT = 0; this.sHead.weak = undefined; } }
    this.think(dt);
    // rubble called down by a roar
    for (let i = this.rain.length - 1; i >= 0; i--) {
      const r = this.rain[i]; r.t += dt; if (r.t < 0) continue; r.w.set(sat(r.t / 1.5));
      if (r.t > 1.0 && !r.rock) { r.rock = this.rocks.find((x) => !x.visible); if (r.rock) { r.rock.visible = true; r.rock.rotation.set(Math.random() * 6, Math.random() * 6, 0); } }
      if (r.rock) { const u = sat((r.t - 1.0) / 0.5); r.rock.position.set(r.p.x, r.p.y + (1 - u * u) * 34 + 1, r.p.z); r.rock.rotation.x += dt * 3; }
      if (r.t >= 1.5) { r.w.end(); if (r.rock) r.rock.visible = false; g.fx.explosion(r.p, 2.2, ORANGE, 0.1); g.fx.shards(_a.copy(r.p).setY(r.p.y + 0.5), 8, { r: 0.15, g: 0.13, b: 0.12 }, 9, 0.4); g.audio.play('rockFall', r.p); g.shake(0.3, r.p); if (Math.hypot(pl.pos.x - r.p.x, pl.pos.z - r.p.z) < 3.1 && pl.pos.y - r.p.y < 3) pl.hurt(16, r.p, { knock: 6 }); this.rain.splice(i, 1); }
    }
    if (this.state !== 'rain') this.rained = false; if (this.state !== 'sweep') { this.sweptHit = false; this.sweptEnd = false; }
    if (this.wave) { const w = this.wave; w.t += dt; const r = lerp(w.r0, w.r1, w.t / 0.6), d = Math.hypot(pl.pos.x - w.at.x, pl.pos.z - w.at.z); if (!w.hit && Math.abs(d - r) < 1.1 && pl.grounded && pl.pos.y - w.at.y < 0.7) { w.hit = true; pl.hurt(10, w.at, { knock: 5 }); } if (w.t > 0.6) this.wave = null; }
    // body
    const k = Math.min(1, dt * 2.6); this.lean += (this.leanT - this.lean) * k; this.twist += (this.twistT - this.twist) * k; this.drop += (this.dropT - this.drop) * Math.min(1, dt * (this.state === 'enter' ? 0.9 : this.state === 'dying' ? 0.5 : 2.2)); this.jaw += (this.jawT - this.jaw) * Math.min(1, dt * 6);
    rig.clear(); const br = Math.sin(this.t * 0.9) * 0.02;
    rig.move('pelvis', 0, 0, 0); rig.set('spine', this.lean * 0.5 + br, this.twist * 0.5, 0); rig.set('chest', this.lean * 0.5 + br, this.twist * 0.5, 0);
    _a.subVectors(pl.pos, this.root); this.headYaw += (clamp(-Math.atan2(_a.x, -_a.z), -0.7, 0.7) - this.headYaw) * Math.min(1, dt * 1.5);
    rig.set('neck', -this.lean * 0.25, this.headYaw * 0.5 - this.twist * 0.3, 0); rig.set('head', -this.lean * 0.3 + (this.state === 'collapse' ? 0.3 : 0) + (this.roarT > 0 ? -0.5 : 0), this.headYaw * 0.5, Math.sin(this.t * 0.6) * 0.03); rig.set('jaw', this.jaw * 0.6, 0, 0);
    for (const b of ['spine', 'chest', 'neck', 'head']) rig.stiff[rig.i(b)] = 6;
    rig.apply(dt);
    this.group.position.set(this.root.x, this.root.y + this.drop, this.root.z); this.group.updateMatrixWorld(true);
    // arms: each wrist is driven to its world target
    for (let i = 0; i < 2; i++) {
      const h = this.hand[i], n = i ? 'R' : 'L';
      if (h.t < 1) { h.t = Math.min(1, h.t + dt / h.dur); h.cur.lerpVectors(h.from, h.to, h.e(h.t)); if (this.state === 'slam' && !this.struck && this.si === i) h.cur.y += Math.sin(h.t * PI) * 2; }
      if (h.planted > 0) { h.planted -= dt; if (h.planted <= 0 && this.alive && this.state !== 'collapse') this.move(i, this.rest(i), 1.1); }
      if (this.state === 'idle' && h.t >= 1 && h.planted <= 0 && h.cur.distanceTo(this.rest(i)) > 0.5) this.move(i, this.rest(i), 1.0);
      _pole.set(h.side * 0.7, 0.55, 0.45); _b.copy(h.cur); _b.y += this.drop < -2 && this.state !== 'enter' && this.state !== 'dying' ? this.drop * 0 : 0;
      ik2(rig.b('sh' + n), rig.b('el' + n), rig.b('ha' + n), _b, _pole, 1);
      const open = h.planted > 0; this.sFist[i].weak = open ? 1.6 : undefined;
    }
    this.group.updateMatrixWorld(true);
    for (const s of this.spheres) { const e = s.bone.matrixWorld.elements; _a.set(s.off[0], s.off[1], s.off[2]).transformDirection(s.bone.matrixWorld).multiplyScalar(Math.hypot(s.off[0], s.off[1], s.off[2])); s.p.set(e[12] + _a.x, e[13] + _a.y, e[14] + _a.z); }
    this.sCore.weak = this.phase >= 2 ? 2.0 : undefined; if (this.state === 'collapse') { this.sHead.weak = 1.8; this.sCore.weak = 2.0; } else if (this.roarT <= 0 && this.state !== 'beam') this.sHead.weak = undefined; else if (this.state === 'beam') this.sHead.weak = 1.8;
    // what the sword should chase: a planted fist, or the head when it is down
    let tg = null, bd = 1e9; for (let i = 0; i < 2; i++) if (this.hand[i].planted > 0) { const d = this.sFist[i].p.distanceTo(pl.pos); if (d < bd) { bd = d; tg = this.sFist[i].p; } }
    if (this.state === 'collapse' && this.st > 1) { const d = this.sHead.p.distanceTo(pl.pos); if (d < bd) tg = this.sHead.p; }
    this.untargetable = !tg; if (tg) { this.pos.set(tg.x, ARENA.y, tg.z); this.radius = 2.2; } else { this.pos.copy(this.root); this.radius = 9; }
    this.focus.copy(this.sHead.p); this.focus.y -= 4;
    // glow follows health and anger
    const f = this.flashV * 0.3, u = this.M.body.userData.u; u.uFlash.value.setRGB(f, f * 0.7, f * 0.5);
    if (this.alive) this.M.body.emissiveIntensity = (1.4 + this.phase * 0.55) * (1 + 0.12 * Math.sin(this.t * 2.2)) * (this.state === 'collapse' ? 0.5 : 1);
    this.M.glow.color.copy(this.glowBase).multiplyScalar((0.7 + this.phase * 0.3) * this.eyeK * (this.state === 'collapse' ? 0.4 : 1) * (this.state === 'dying' ? Math.max(0, 1 - (this.st - 3) / 3) * 2 : 1));
    this.light.pos.copy(this.sCore.p); this.light.i = this.group.visible ? 500 + this.phase * 250 : 0;
  }
}
