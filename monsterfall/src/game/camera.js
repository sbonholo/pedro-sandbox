// Third-person camera: follows Kael, pulls in over the shoulder to aim, stays out of walls,
// widens for the boss, and plays scripted shots for cinematics and menus.
import * as THREE from '../three.js';
import { clamp, lerp, angDamp, wrapPi, Spring, noise2, ease } from '../core/util.js';
import { GUNS } from '../actors/weapons.js';

const _t = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _r = new THREE.Vector3(), _l = new THREE.Vector3();

export class Cam {
  constructor(game) {
    this.g = game; this.cam = game.gfx.camera; this.yaw = 0; this.pitch = 0.14; this.dist = 4.6; this.fov = 58; this.tgt = new THREE.Vector3(0, 1.5, 0);
    this.kickS = new Spring(140, 14); this.punchS = new Spring(160, 13); this.trauma = 0; this.t = 0; this.idleLook = 0; this.shakeOn = true;
    this.mode = 'follow'; this.shot = null; this.finK = 0; this.boss = null; this.side = 0; this.look = new THREE.Vector3(); this.pos = new THREE.Vector3(0, 3, -6);
    this.from = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 55 }; this.to = null; this.tw = 0; this.twDur = 1; this.keys = null; this.onEnd = null;
  }
  kick(a) { this.kickS.kick(-a * 0.55); }
  punch(a) { this.punchS.kick(a * 26); }
  shake(a) { if (this.shakeOn) this.trauma = Math.min(1, this.trauma + a); }
  cine(what) { this.finT = what === 'finish' ? 1 : 0; }
  snapBehind(yaw) { this.yaw = yaw; this.pitch = 0.14; this.tgt.copy(this.g.player.pos).setY(this.g.player.pos.y + 1.5); this.mode = 'follow'; this.keys = null; this.to = null; }

  // Glide to a fixed shot (menus). o: { p:[x,y,z], l:[x,y,z], fov }
  goto(o, dur = 1.2) { this.from.p.copy(this.pos); this.from.l.copy(this.look); this.from.fov = this.cam.fov; this.to = { p: new THREE.Vector3(...o.p), l: new THREE.Vector3(...o.l), fov: o.fov || 50 }; this.tw = dur <= 0 ? 1 : 0; this.twDur = Math.max(0.001, dur); this.mode = 'shot'; this.keys = null; }
  // Play a sequence of shots. keys: [{ t, p, l, fov }] with t in seconds.
  play(keys, onEnd) { this.keys = keys; this.kt = 0; this.onEnd = onEnd || null; this.mode = 'keys'; }
  follow(blend = 0.6) { if (this.mode === 'follow') return; this.mode = 'follow'; this.keys = null; this.to = null; this.blend = blend; this.blendT = 0; this.from.p.copy(this.pos); this.from.l.copy(this.look); this.from.fov = this.cam.fov; }

  update(dt, rdt) {
    const g = this.g, cam = this.cam, pl = g.player; this.t += rdt;
    this.trauma = Math.max(0, this.trauma - rdt * 2.0);
    const tr = this.trauma * this.trauma, sx = (noise2(this.t * 31, 1) - 0.5) * tr, sy = (noise2(this.t * 29, 9) - 0.5) * tr;
    if (this.mode === 'keys' && this.keys) {
      this.kt += rdt; const K = this.keys; let i = 0; while (i < K.length - 2 && this.kt > K[i + 1].t) i++;
      const a = K[i], b = K[i + 1], k = ease.inOut(clamp((this.kt - a.t) / Math.max(0.001, b.t - a.t), 0, 1));
      this.pos.set(lerp(a.p[0], b.p[0], k), lerp(a.p[1], b.p[1], k), lerp(a.p[2], b.p[2], k)); this.look.set(lerp(a.l[0], b.l[0], k), lerp(a.l[1], b.l[1], k), lerp(a.l[2], b.l[2], k));
      cam.fov = lerp(a.fov || 50, b.fov || 50, k);
      if (this.kt >= K[K.length - 1].t) { const cb = this.onEnd; this.onEnd = null; this.keys = null; this.mode = 'hold'; if (cb) cb(); }
    } else if (this.mode === 'shot' && this.to) {
      this.tw = Math.min(1, this.tw + rdt / this.twDur); const k = ease.inOut(this.tw);
      this.pos.lerpVectors(this.from.p, this.to.p, k); this.look.lerpVectors(this.from.l, this.to.l, k); cam.fov = lerp(this.from.fov, this.to.fov, k);
      this.pos.y += Math.sin(this.t * 0.5) * 0.02;
    } else if (this.mode === 'follow') {
      const inp = g.input, lk = pl.control && !pl.dead ? inp.takeLook() : { x: 0, y: 0 };
      this.yaw -= lk.x; this.pitch = clamp(this.pitch + lk.y, -1.05, 1.25);
      if (Math.abs(lk.x) + Math.abs(lk.y) > 0.0005) this.idleLook = 0; else this.idleLook += rdt;
      const gun = pl.stance === 'gun', aim = pl.aim, boss = this.boss && this.boss.alive ? this.boss : null;
      // lock-on, or a gentle pull towards the boss when the camera is left alone
      const lockT = pl.lock || (boss && this.idleLook > 1.4 ? boss : null);
      if (lockT) { _d.subVectors(lockT.focus || lockT.pos, pl.pos); const ty = Math.atan2(_d.x, _d.z), k = pl.lock ? 7 : 1.1; this.yaw = angDamp(this.yaw, ty, k, rdt); if (pl.lock || boss) this.pitch += ((boss ? -0.10 : 0.12) - this.pitch) * Math.min(1, rdt * (pl.lock ? 3 : 0.9)); }
      // without mouse capture or touch, drift behind the direction of travel so the keyboard alone is playable
      if (!inp.locked && !inp.touch && !inp.usedPad && this.idleLook > 0.6 && Math.hypot(pl.vel.x, pl.vel.z) > 2 && !lockT) this.yaw = angDamp(this.yaw, Math.atan2(pl.vel.x, pl.vel.z), 1.6, rdt);
      if (inp.touch && this.idleLook > 2.2 && Math.hypot(pl.vel.x, pl.vel.z) > 3 && !lockT && !gun) this.yaw = angDamp(this.yaw, Math.atan2(pl.vel.x, pl.vel.z), 0.9, rdt);
      const sprint = pl.sprint && pl.state === 'move' ? 1 : 0;
      const wantD = lerp(gun ? 3.5 : boss ? 6.4 : 4.7, 1.75, aim) * (1 - this.finK * 0.3), wantF = lerp(58 + sprint * 6 + (boss ? 4 : 0) + (pl.ultT > 0 ? 3 : 0), gun ? GUNS[pl.gunId].zoom : 50, aim);
      this.dist += (wantD - this.dist) * Math.min(1, rdt * 6); this.fov += (wantF - this.fov) * Math.min(1, rdt * 8);
      this.finK += ((this.finT ? 1 : 0) - this.finK) * Math.min(1, rdt * 4);
      this.side += ((gun ? 0.42 + aim * 0.22 : boss ? 0 : 0.18) - this.side) * Math.min(1, rdt * 6);
      _t.copy(pl.pos); _t.y += 1.52 + (boss ? 0.5 : 0) - aim * 0.02; this.tgt.lerp(_t, Math.min(1, rdt * 16)); this.tgt.x = _t.x + (this.tgt.x - _t.x) * 0.5; this.tgt.z = _t.z + (this.tgt.z - _t.z) * 0.5;
      const kp = this.pitch + this.kickS.step(0, rdt) * 0.05, cp = Math.cos(kp);
      _d.set(Math.sin(this.yaw) * cp, -Math.sin(kp), Math.cos(this.yaw) * cp);
      _r.set(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
      // The pivot starts at Kael's head (always in the open) and only moves to the shoulder if nothing is in the way;
      // then the camera backs away from the pivot until it meets a wall. It pulls in at once and eases back out.
      const W = g.level.W, hs = W.sweep(this.tgt.x, this.tgt.y, this.tgt.z, this.tgt.x + _r.x * this.side, this.tgt.y, this.tgt.z + _r.z * this.side, 0.3, 0.08);
      _l.copy(this.tgt).addScaledVector(_r, this.side * hs); _p.copy(_l).addScaledVector(_d, -this.dist);
      const f = W.sweep(_l.x, _l.y, _l.z, _p.x, _p.y, _p.z, 0.3, 0.2), room = f < 1 ? Math.max(0.15, this.dist * f - 0.12) : this.dist;
      this.room = room < (this.room || 99) ? room : Math.min(room, this.room + rdt * 7);
      _p.copy(_l).addScaledVector(_d, -this.room); this.near = this.room < 0.8;
      const gy = W.groundY(_p.x, _p.z) + 0.25; if (_p.y < gy) _p.y = gy;
      _t.copy(_p).addScaledVector(_d, 20);
      if (this.blend) { this.blendT += rdt / this.blend; const k = ease.inOut(Math.min(1, this.blendT)); this.pos.lerpVectors(this.from.p, _p, k); this.look.lerpVectors(this.from.l, _t, k); cam.fov = lerp(this.from.fov, this.fov, k); if (this.blendT >= 1) this.blend = 0; } else { this.pos.copy(_p); this.look.copy(_t); cam.fov = this.fov - this.punchS.step(0, rdt) * 0.12; }
    }
    cam.position.copy(this.pos); cam.position.x += sx * 0.16; cam.position.y += sy * 0.16;
    cam.lookAt(this.look); cam.rotation.z += sx * 0.012;
    cam.updateProjectionMatrix();
  }
}
