// Spring-damped chase camera. It swings toward the direction of travel when the car slides (so
// you see the drift angle), looks ahead along the velocity, pulls back and widens with speed,
// leans a little in big drifts, and shakes on impacts. Three presets: close, standard, wide.

import * as THREE from '../three.js';
import { clamp, wrapAngle, damp } from '../core/util.js';

export const CAMERAS = [
  { id: 'close', name: 'Close Chase', dist: 4.7, height: 1.55, look: 0.85, fov: 64, lag: 7.5 },
  { id: 'standard', name: 'Standard Chase', dist: 6.3, height: 2.05, look: 0.95, fov: 60, lag: 6 },
  { id: 'wide', name: 'Wide Cinematic', dist: 9.2, height: 3.1, look: 1.0, fov: 54, lag: 4.2 },
];

export class ChaseCam {
  constructor(camera) {
    this.cam = camera;
    this.preset = CAMERAS[1];
    this.az = 0; this.h = 2; this.dist = 6;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.shakeT = 0; this.shakeA = 0;
    this.roll = 0;
    this.fovKick = 0;
    this._t = new THREE.Vector3();
  }

  setPreset(id) { this.preset = CAMERAS.find((c) => c.id === id) || CAMERAS[1]; }

  snap(car) {
    this.az = car.heading;
    this.update(car, 1 / 60, true);
  }

  shake(a) { this.shakeA = Math.min(1.2, this.shakeA + a); }

  update(c, dt, snap = false) {
    const P = this.preset;
    const spd = Math.hypot(c.vx, c.vz);
    const velAz = spd > 2 ? Math.atan2(c.vx, c.vz) : c.heading;
    // aim between nose and travel direction (more toward travel when sliding)
    const slide = clamp(Math.abs(c.beta || 0) / 0.6, 0, 1);
    let want = c.heading + wrapAngle(velAz - c.heading) * (0.45 + 0.35 * slide);
    if (c.u < -1) want = velAz + Math.PI; // reversing: stay behind the nose
    const d = wrapAngle(want - this.az);
    this.az = snap ? want : wrapAngle(this.az + d * (1 - Math.exp(-P.lag * dt)));
    const speedK = clamp(spd / 55, 0, 1);
    const dist = P.dist * (1 + speedK * 0.22);
    const height = P.height * (1 + speedK * 0.08);
    const tx = c.x - Math.sin(this.az) * dist, tz = c.z - Math.cos(this.az) * dist;
    const ty = c.y + height;
    // the spring works on the offset from the car, so speed does not stretch the follow distance
    const t = this._t.set(tx - c.x, ty - c.y, tz - c.z);
    if (!this.off) this.off = new THREE.Vector3().copy(t);
    if (snap) { this.off.copy(t); this.vel.set(0, 0, 0); }
    else {
      // critically damped spring, solved exactly (stable at any frame time)
      const w = P.lag * 1.6, ex = Math.exp(-w * dt);
      for (const k of ['x', 'y', 'z']) {
        const d0 = this.off[k] - t[k];
        const tmp = (this.vel[k] + w * d0) * dt;
        this.vel[k] = (this.vel[k] - w * tmp) * ex;
        this.off[k] = t[k] + (d0 + tmp) * ex;
      }
    }
    this.pos.set(c.x + this.off.x, Math.max(c.y + this.off.y, c.y + 0.6), c.z + this.off.z);
    // look ahead along the velocity
    const ahead = 1.5 + spd * 0.075;
    const vx = spd > 1 ? c.vx / spd : Math.sin(c.heading), vz = spd > 1 ? c.vz / spd : Math.cos(c.heading);
    const lx = c.x + vx * ahead, lz = c.z + vz * ahead, ly = c.y + P.look;
    if (snap) this.look.set(lx, ly, lz);
    else {
      this.look.x = damp(this.look.x, lx, 14, dt); this.look.y = damp(this.look.y, ly, 10, dt); this.look.z = damp(this.look.z, lz, 14, dt);
    }
    // shake
    this.shakeA = Math.max(0, this.shakeA - dt * 2.4);
    this.shakeT += dt * 38;
    const sa = this.shakeA * this.shakeA * 0.22;
    this.cam.position.set(
      this.pos.x + Math.sin(this.shakeT * 1.3) * sa,
      this.pos.y + Math.sin(this.shakeT * 1.7 + 1) * sa * 0.7,
      this.pos.z + Math.sin(this.shakeT * 0.9 + 2) * sa,
    );
    this.cam.lookAt(this.look);
    // lean into big drifts, subtle
    const rollWant = clamp(-(c.beta || 0) * 0.07, -0.06, 0.06) * slide;
    this.roll = damp(this.roll, rollWant, 3, dt);
    this.cam.rotateZ(this.roll);
    const fov = P.fov + speedK * 9 + this.fovKick;
    this.fovKick = damp(this.fovKick, 0, 4, dt);
    if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    return speedK;
  }
}
