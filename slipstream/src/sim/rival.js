// Tandem rival. It follows the player's own driving line: every physics step the player's
// position, heading, slide angle and pedals are written to a trail, and the rival moves along
// that trail a few metres behind, copying the slide. It has its own pace, so it loses ground if
// you are much faster and catches up in the slides; it backs off rather than ram you.
// No graphics here.

import { clamp } from '../core/util.js';

const MAXP = 4000;

export class Rival {
  constructor() {
    this.trail = new Float32Array(MAXP * 8); // odo, x, z, y, heading, beta, brake, steer
    this.head = 0; this.count = 0;
    this.odo = 0;        // player's distance travelled
    this.rodo = 0;       // rival's distance along the same trail
    this.v = 0;
    this.skill = 0.965;
    this.state = { x: 0, z: 0, y: 0, heading: 0, beta: 0, brake: 0, delta: 0, spinF: 0, spinR: 0, pitch: 0, roll: 0, slope: 0, vx: 0, vz: 0, slip: 0 };
    this.prev = { x: 0, z: 0, y: 0, heading: 0 };
    this.gap = 10;
    this.wobble = 0;
  }

  /** Start the trail with a straight run-up from the rival's start to the player's. */
  start(track, s0, behind = 11) {
    this.head = 0; this.count = 0; this.odo = 0;
    const p = {};
    for (let d = -behind; d <= 0; d += 1) {
      track.at(s0 + d, 0, p);
      this.push(d + behind, p.x, p.z, p.y, p.heading, 0, 0, 0);
    }
    this.odo = behind;
    this.rodo = 0;
    this.v = 0;
    this.sample(0, this.state);
    Object.assign(this.prev, { x: this.state.x, z: this.state.z, y: this.state.y, heading: this.state.heading });
  }

  push(odo, x, z, y, h, beta, brake, steer) {
    const o = this.head * 8;
    const T = this.trail;
    T[o] = odo; T[o + 1] = x; T[o + 2] = z; T[o + 3] = y; T[o + 4] = h; T[o + 5] = beta; T[o + 6] = brake; T[o + 7] = steer;
    this.head = (this.head + 1) % MAXP;
    this.count = Math.min(this.count + 1, MAXP);
  }

  /** Record the player after each physics step. */
  record(car, dt) {
    const last = (this.head - 1 + MAXP) % MAXP;
    const T = this.trail;
    const dx = car.x - T[last * 8 + 1], dz = car.z - T[last * 8 + 2];
    const d = Math.hypot(dx, dz);
    // only moving forward extends the line; reversing does not drag the rival backward
    const fwd = dx * Math.sin(car.heading) + dz * Math.cos(car.heading);
    if (d < 0.25 || (fwd < 0 && car.u < 0)) return;
    if (d > 8) { // a reset teleported the car: jump the rival behind it
      this.odo += 30;
      this.push(this.odo - 10, car.x - Math.sin(car.heading) * 10, car.z - Math.cos(car.heading) * 10, car.y, car.heading, 0, 0, 0);
      this.push(this.odo, car.x, car.z, car.y, car.heading, 0, 0, 0);
      this.rodo = this.odo - 10; this.v = car.speed;
      return;
    }
    this.odo += d;
    this.push(this.odo, car.x, car.z, car.y, car.heading, car.beta, car.brake, car.delta);
  }

  /** Find the trail point at a given distance (binary search over the ring). */
  sample(odo, out) {
    const T = this.trail, n = this.count;
    if (!n) return out;
    const start = (this.head - n + MAXP) % MAXP;
    const at = (k) => T[((start + k) % MAXP) * 8];
    let lo = 0, hi = n - 1;
    if (odo <= at(0)) hi = 0;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (at(mid) <= odo) lo = mid; else hi = mid; }
    const a = ((start + lo) % MAXP) * 8, b = ((start + hi) % MAXP) * 8;
    const t = hi === lo ? 0 : clamp((odo - T[a]) / (T[b] - T[a] || 1), 0, 1);
    const L = (i) => T[a + i] + (T[b + i] - T[a + i]) * t;
    out.x = L(1); out.z = L(2); out.y = L(3);
    let dh = T[b + 4] - T[a + 4];
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    out.heading = T[a + 4] + dh * t;
    out.beta = L(5); out.brake = L(6); out.delta = L(7);
    return out;
  }

  /** Step the rival. Returns the gap in metres along the line. */
  step(car, dt, time) {
    const S = this.state;
    Object.assign(this.prev, { x: S.x, z: S.z, y: S.y, heading: S.heading });
    const gap = this.odo - this.rodo;
    // wants to sit ~7 m behind; limited by its own pace (a share of the player's speed + a little catch-up)
    const want = 7;
    const pace = car.speed * this.skill + clamp((gap - want) * 0.9, -6, 5);
    const target = clamp(pace, 0, Math.max(car.speed * 1.12, 4));
    this.v += clamp(target - this.v, -9 * dt, 6 * dt);
    if (gap < 4.2) this.v = Math.min(this.v, car.speed * 0.85);
    this.rodo = Math.min(this.rodo + this.v * dt, this.odo - 2.5);
    this.gap = this.odo - this.rodo;
    const old = { x: S.x, z: S.z };
    this.sample(this.rodo, S);
    // copy the slide with a small imperfection
    this.wobble = Math.sin(time * 1.7) * 0.04 + Math.sin(time * 3.1) * 0.02;
    const extra = S.beta * 0.08 + this.wobble * Math.min(1, Math.abs(S.beta) * 4);
    S.heading += -extra;
    S.vx = (S.x - old.x) / dt; S.vz = (S.z - old.z) / dt;
    const spd = Math.hypot(S.vx, S.vz);
    S.speed = spd;
    S.spinF += spd / 0.335 * dt;
    S.spinR += (spd / 0.335) * (1 + Math.abs(S.beta) * 1.5) * dt;
    S.slip = Math.abs(S.beta) > 0.2 ? 1.5 + Math.abs(S.beta) * 6 : 0;
    S.roll = clamp(-S.beta * 0.03, -0.03, 0.03);
    S.pitch = S.brake > 0.1 ? 0.012 : 0;
    S.slope = 0;
    return this.gap;
  }
}
