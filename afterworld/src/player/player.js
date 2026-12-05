// The explorer: a simple jointed character, third-person movement, and collisions.
import * as THREE from '../three.js';
import { HALF, WATER, DEEP, clamp, lerp } from '../core/config.js';
import { heightAt, SITES } from '../world/heightfield.js';

export const LOOKS = {
  outfit: ['#c8553d', '#2f7f8a', '#d9a441', '#5b6fb5', '#5c8a45', '#8a4f9a'],
  skin: ['#f1c9a5', '#d9a273', '#a86f48', '#6f4428'],
  hair: ['#2b2019', '#6b4423', '#c79a4b', '#b5482c', '#d8d8d8'],
};
export const DEFAULT_LOOK = { name: 'Explorer', outfit: 0, skin: 1, hair: 1 };

const RADIUS = 0.35, GRAVITY = 24, JUMP = 8.4, WALK = 5.4, SPRINT = 8.8, STEP_UP = 0.65;

export class Player {
  constructor(scene, world) {
    this.world = world;           // { colliders, build }
    this.pos = new THREE.Vector3(SITES.spawn.x, 0, SITES.spawn.z + 13);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI;           // facing the Arrival Stone
    this.grounded = true;
    this.coyote = 0;
    this.energy = 100; this.fed = 0; this.tired = false; this.rest = 0;
    this.phase = 0; this.speed = 0;
    this.swingT = -1; this.onHit = null;
    this.inWater = false;
    this.safe = this.pos.clone();
    this.look = { ...DEFAULT_LOOK };
    this.onStep = () => {};
    this.onRescue = () => {};
    this.build(scene);
    this.pos.y = heightAt(this.pos.x, this.pos.z);
    this.sync(0);
  }

  build(scene) {
    const m = (c) => new THREE.MeshLambertMaterial({ color: c });
    this.mats = { skin: m('#d9a273'), outfit: m('#c8553d'), pants: m('#3b3f4f'), hair: m('#6b4423'), pack: m('#7a5a36'), dark: m('#2a2622'), metal: m('#b9c0c7'), accent: m('#f2b544') };
    const M = this.mats, g = new THREE.Group();
    const add = (geo, mat, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const pivot = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); return p; };

    this.torso = add(new THREE.CapsuleGeometry(0.24, 0.34, 4, 10), M.outfit, 0, 1.12, 0);
    this.torso.scale.z = 0.78;
    add(new THREE.CylinderGeometry(0.19, 0.24, 0.12, 10), M.accent, 0, 1.43, 0);                  // scarf
    this.head = add(new THREE.IcosahedronGeometry(0.21, 2), M.skin, 0, 1.66, 0);
    add(new THREE.SphereGeometry(0.225, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M.hair, 0, 1.68, -0.01);
    add(new THREE.SphereGeometry(0.2, 10, 6), M.hair, 0, 1.63, -0.06).scale.set(1.05, 0.95, 0.9);
    add(new THREE.SphereGeometry(0.028, 6, 4), M.dark, -0.075, 1.67, 0.19);
    add(new THREE.SphereGeometry(0.028, 6, 4), M.dark, 0.075, 1.67, 0.19);
    add(new THREE.BoxGeometry(0.36, 0.42, 0.18), M.pack, 0, 1.14, -0.25);
    const roll = add(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 8), M.accent, 0, 1.4, -0.25); roll.rotation.z = Math.PI / 2;

    const limb = (x, y, r, len, mat) => {
      const p = pivot(x, y, 0);
      add(new THREE.CapsuleGeometry(r, len, 3, 8), mat, 0, -(len / 2 + r * 0.6), 0, p);
      return p;
    };
    this.armL = limb(-0.34, 1.36, 0.075, 0.42, M.outfit);
    this.armR = limb(0.34, 1.36, 0.075, 0.42, M.outfit);
    add(new THREE.SphereGeometry(0.08, 8, 6), M.skin, 0, -0.56, 0, this.armL);
    add(new THREE.SphereGeometry(0.08, 8, 6), M.skin, 0, -0.56, 0, this.armR);
    this.legL = limb(-0.13, 0.8, 0.1, 0.46, M.pants);
    this.legR = limb(0.13, 0.8, 0.1, 0.46, M.pants);
    add(new THREE.BoxGeometry(0.2, 0.14, 0.32), M.dark, 0, -0.73, 0.04, this.legL);
    add(new THREE.BoxGeometry(0.2, 0.14, 0.32), M.dark, 0, -0.73, 0.04, this.legR);

    // Axe in the right hand
    const tool = new THREE.Group();
    tool.position.set(0, -0.56, 0.02); tool.rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.025, 0.03, 0.62, 6), M.pack, 0, 0.22, 0, tool);
    add(new THREE.BoxGeometry(0.05, 0.16, 0.24), M.metal, 0, 0.46, 0.1, tool);
    this.armR.add(tool);

    this.group = g;
    scene.add(g);
  }

  setLook(look) {
    Object.assign(this.look, look);
    this.mats.outfit.color.set(LOOKS.outfit[this.look.outfit] || LOOKS.outfit[0]);
    this.mats.skin.color.set(LOOKS.skin[this.look.skin] || LOOKS.skin[0]);
    this.mats.hair.color.set(LOOKS.hair[this.look.hair] || LOOKS.hair[0]);
  }

  swing(onHit) { if (this.swingT < 0) { this.swingT = 0; this.onHit = onHit; } }
  faceTo(x, z) { this.targetYaw = Math.atan2(x - this.pos.x, z - this.pos.z); }

  // Where the feet can stand at (x, z) for a body currently at height y.
  ground(x, z, y) {
    const t = heightAt(x, z), p = this.world.build.surfaceAt(x, z, y + STEP_UP);
    return p !== null && p > t ? p : t;
  }

  canStand(x, z) {
    if (Math.abs(x) > HALF - 6 || Math.abs(z) > HALF - 6) return false;
    const t = heightAt(x, z), plat = this.world.build.surfaceAt(x, z, this.pos.y + STEP_UP);
    if (plat !== null) return true;
    if (t < DEEP) return false;
    if (this.grounded) {
      const dh = t - this.pos.y, step = Math.hypot(x - this.pos.x, z - this.pos.z);
      if (dh > 0.03 && dh > step * 1.55) return false;       // too steep to climb
    }
    return true;
  }

  update(dt, inp, camYaw) {
    const p = this.pos, v = this.vel;
    // Wanted direction, relative to the camera
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const wx = -fz * inp.mx + fx * inp.my, wz = fx * inp.mx + fz * inp.my;
    const moving = Math.hypot(wx, wz) > 0.05;

    // Energy and sprint
    this.fed = Math.max(0, this.fed - dt);
    let sprinting = inp.sprint && moving && !this.tired && this.grounded;
    if (sprinting && this.fed <= 0) { this.energy = Math.max(0, this.energy - 13 * dt); this.rest = 0.7; if (this.energy <= 0) this.tired = true; }
    else { this.rest -= dt; if (this.rest <= 0) this.energy = Math.min(100, this.energy + 10 * dt); }
    if (this.tired && this.energy > 18) this.tired = false;

    const terr = heightAt(p.x, p.z);
    this.inWater = terr < WATER - 0.25 && p.y < WATER - 0.2;
    let top = sprinting ? SPRINT : WALK;
    if (this.inWater) top *= 0.55;
    const acc = this.grounded ? 14 : 4;
    v.x = lerp(v.x, wx * top, Math.min(1, acc * dt));
    v.z = lerp(v.z, wz * top, Math.min(1, acc * dt));

    // Horizontal move with sliding
    const nx = p.x + v.x * dt, nz = p.z + v.z * dt;
    if (this.canStand(nx, nz)) { p.x = nx; p.z = nz; }
    else if (this.canStand(nx, p.z)) { p.x = nx; v.z = 0; }
    else if (this.canStand(p.x, nz)) { p.z = nz; v.x = 0; }
    else { v.x = v.z = 0; }

    // Push out of trees, rocks, ruins and walls
    this.world.colliders.near(p.x, p.z, 6, (c) => {
      if (c.node && !c.node.alive) return;
      const dx = p.x - c.x, dz = p.z - c.z, min = c.r + RADIUS, d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-6) { const d = Math.sqrt(d2); p.x = c.x + dx / d * min; p.z = c.z + dz / d * min; }
    });
    this.world.build.collide(p, p.y, RADIUS);

    // Jump and gravity
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    if (inp.jump && this.coyote > 0) { v.y = JUMP; this.grounded = false; this.coyote = 0; }
    v.y -= GRAVITY * dt;
    p.y += v.y * dt;
    const g = this.ground(p.x, p.z, v.y <= 0 ? p.y : p.y - STEP_UP + 0.05);
    if (p.y <= g) { p.y = g; v.y = 0; this.grounded = true; }
    else if (this.grounded && v.y <= 0 && p.y - g < 0.55) { p.y = g; v.y = 0; }
    else this.grounded = false;

    // Safety net: never leave the explorer stuck in deep water
    if (this.grounded && terr >= 0.3 && this.world.build.surfaceAt(p.x, p.z, p.y + STEP_UP) === null) this.safe.copy(p);
    if (terr < DEEP - 0.3 && p.y < WATER - 1.2) { p.copy(this.safe); v.set(0, 0, 0); this.onRescue(); }

    // Facing
    this.speed = Math.hypot(v.x, v.z);
    if (this.swingT >= 0 && this.targetYaw !== undefined) this.yaw = turn(this.yaw, this.targetYaw, 14 * dt);
    else if (moving) this.yaw = turn(this.yaw, Math.atan2(wx, wz), 11 * dt);
    this.sync(dt);
  }

  // Pose the model.
  sync(dt) {
    const g = this.group, sp = clamp(this.speed / WALK, 0, 1.6);
    const before = Math.sin(this.phase);
    this.phase += this.speed * dt * 1.75;
    if (this.grounded && sp > 0.2 && before * Math.sin(this.phase) < 0) this.onStep(this.inWater);
    const sw = Math.sin(this.phase) * Math.min(1, sp) * 0.8;
    g.position.set(this.pos.x, this.pos.y + Math.abs(Math.cos(this.phase)) * 0.05 * Math.min(1, sp) - (this.inWater ? 0.05 : 0), this.pos.z);
    g.rotation.y = this.yaw;
    const k = Math.min(1, 14 * dt || 1);
    let lL = sw, lR = -sw, aL = -sw * 0.8, aR = sw * 0.8, lean = sp * 0.07;
    if (!this.grounded) { lL = 0.55; lR = -0.25; aL = -0.5; aR = -0.5; lean = 0.1; }
    if (this.swingT >= 0) {
      this.swingT += dt / 0.42;
      const t = this.swingT;
      aR = t < 0.4 ? lerp(0, -2.7, t / 0.4) : t < 0.6 ? lerp(-2.7, 0.35, (t - 0.4) / 0.2) : lerp(0.35, 0, (t - 0.6) / 0.4);
      if (t >= 0.58 && this.onHit) { const f = this.onHit; this.onHit = null; f(); }
      if (t >= 1) { this.swingT = -1; this.targetYaw = undefined; }
      this.armR.rotation.x = aR;
    } else this.armR.rotation.x = lerp(this.armR.rotation.x, aR, k);
    this.legL.rotation.x = lerp(this.legL.rotation.x, lL, k);
    this.legR.rotation.x = lerp(this.legR.rotation.x, lR, k);
    this.armL.rotation.x = lerp(this.armL.rotation.x, aL, k);
    this.torso.rotation.x = lerp(this.torso.rotation.x, lean, k);
    this.torso.scale.y = 1 + Math.sin(performance.now() * 0.002) * 0.012;
  }

  teleport(x, z, yaw, yHint) {
    this.pos.set(x, heightAt(x, z), z);
    const s = yHint === undefined ? null : this.world.build.surfaceAt(x, z, yHint + STEP_UP);
    if (s !== null && s > this.pos.y) this.pos.y = s;
    this.vel.set(0, 0, 0); this.grounded = true;
    if (yaw !== undefined) this.yaw = yaw;
    this.safe.copy(this.pos);
    this.sync(0);
  }
}

function turn(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, t);
}
