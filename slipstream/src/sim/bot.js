// A simple robot driver. Used by the menu's cinematic drive-around and by the Node tests.
// Grip mode follows the centre line, brakes for bends and eases off when the tail slides.
// Drift mode flicks the car into bends with a clutch kick, holds the slide with throttle and
// steering, and straightens out after the bend.

import { clamp } from '../core/util.js';

export class Bot {
  constructor(track, { pace = 0.86, drift = false, lane = 0 } = {}) {
    this.track = track; this.pace = pace; this.drift = drift; this.lane = lane;
    this.state = 'grip'; this.t = 0; this.pb = 0; this.pt = {};
  }

  curvAhead(s, ds) {
    const t = this.track;
    return t.curvSmooth[Math.floor((((s + ds) % t.length) + t.length) % t.length / t.step)];
  }

  control(car, out = {}) {
    const t = this.track;
    const dt = 1 / 120;
    const spd = car.speed;
    const s = car.s || 0;
    const b = car.beta;
    const db = (Math.abs(b) - this.pb) / dt;
    this.pb = Math.abs(b);
    // speed target: slowest of the bends inside the braking distance ahead
    const latG = (this.drift ? 6.6 : 8.4) * this.pace;
    let vmax = 90;
    const look = 25 + spd * spd / (2 * 6);
    for (let ds = 0; ds < look; ds += 4) {
      const k = Math.abs(this.curvAhead(s, ds)) + 1e-4;
      const v = Math.sqrt(latG / k);
      vmax = Math.min(vmax, Math.sqrt(v * v + 2 * 6 * Math.max(0, ds - 8)));
    }
    vmax = Math.max(vmax, 10);
    // pure pursuit on a point ahead, aimed along the road
    const p = t.at(s + 7 + spd * 0.5, this.lane, this.pt);
    const dx = p.x - car.x, dz = p.z - car.z;
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    const ang = Math.atan2(dx * fz - dz * fx, Math.max(dx * fx + dz * fz, 0.1));
    let steer = clamp(-ang * 2.4, -1, 1);
    // the same target measured from the direction of travel (what matters while sliding)
    const vh = Math.atan2(car.vx, car.vz);
    let angV = Math.atan2(dx, dz) - vh;
    angV = Math.atan2(Math.sin(angV), Math.cos(angV));
    let thr = 0, brk = 0, kick = false;
    const err = vmax - spd;
    if (err > 0) thr = clamp(err * 0.5 + 0.35, 0, 1);
    else brk = clamp(-err * 0.25, 0, 1);

    if (!this.drift) {
      // traction control like a careful driver
      const slide = Math.abs(b);
      if (slide > 0.08) { thr *= clamp(1 - (slide - 0.08) * 6, 0.15, 1); brk *= clamp(1 - (slide - 0.08) * 4, 0.3, 1); }
    } else {
      this.t += dt;
      const bend = this.curvAhead(s, 10 + spd * 0.4);
      const dir = Math.sign(bend);
      if (this.state === 'grip') {
        if (Math.abs(bend) > 1 / 110 && spd > 13 && spd < vmax + 4 && this.t > 0.6) { this.state = 'init'; this.t = 0; this.dir = dir; }
      } else if (this.state === 'init') {
        steer = -this.dir; thr = 1; brk = 0; kick = this.t < 0.12;
        if (Math.abs(b) > 0.3 || this.t > 0.6) { this.state = 'hold'; this.t = 0; }
      } else if (this.state === 'hold') {
        const want = clamp(0.5 + this.dir * angV * 2, 0.25, 0.85);
        thr = clamp(0.6 + (want - Math.abs(b)) * 2.2 - db * 0.9, 0, 1);
        brk = spd > vmax + 6 ? 0.3 : 0;
        steer = clamp(-angV * 1.6, -1, 1);
        const ending = Math.abs(this.curvAhead(s, 8)) < 1 / 200 && Math.abs(this.curvAhead(s, 25)) < 1 / 200;
        if (ending || Math.abs(b) < 0.1 || spd < 8) { this.state = 'exit'; this.t = 0; }
      } else if (this.state === 'exit') {
        thr = Math.min(thr, 0.45);
        if (Math.abs(b) < 0.08 || this.t > 1.2) { this.state = 'grip'; this.t = 0; }
      }
    }
    out.throttle = thr; out.brake = brk; out.steer = steer; out.hand = 0; out.kick = kick;
    return out;
  }
}
