// Vehicle physics. A 2D rigid body (position, heading, velocity, yaw rate) on the road plane,
// with a front axle and a driven rear axle (bicycle model), a spinning rear wheel, an engine,
// a gearbox, a clutch, and weight that shifts front to back. The rear tyre uses a combined-slip
// model: wheelspin, a locked handbrake or a clutch kick all eat into sideways grip, which is
// what lets the tail step out. Height, pitch and roll are worked out for drawing only.
// No graphics here: tools/sim-test.mjs drives it in Node.

import { clamp, lerp, sign, approach, wrapAngle } from '../core/util.js';

const G = 9.81;
export const DT = 1 / 120; // fixed physics step
export const SUB = 2;      // sub-steps per physics step (tyres run at 240 Hz)

export const GEARS = [3.45, 2.25, 1.62, 1.24, 1.0, 0.84];
export const REVERSE = 3.3;
const FINALS = [4.6, 4.1, 3.6];
const IDLE = 900, LIMIT = 8000, SHIFT_UP = 7350, SHIFT_DOWN = 3400;

/** Default garage tune. Numbers are 0..1 sliders unless named otherwise. */
export const DEFAULT_TUNE = { hp: 380, grip: 0.5, steer: 0.5, susp: 0.5, gearing: 1, diff: 'lsd' };

/** Engine torque shape, 0..1, peaking near 5600 rpm. */
function torqueShape(rpm) {
  const x = rpm / 1000;
  return clamp(0.52 + 0.17 * x - 0.0152 * x * x, 0.3, 1);
}
let SHAPE_POWER_PEAK = 0;
for (let r = 1000; r <= LIMIT; r += 50) SHAPE_POWER_PEAK = Math.max(SHAPE_POWER_PEAK, torqueShape(r) * r);

/** Tyre force shape from combined normalised slip s (1 = peak). Falls to `tail` when sliding. */
function tyre(s, tail) {
  if (s <= 1) return Math.sin(s * Math.PI * 0.5);
  return tail + (1 - tail) * Math.exp(-(s - 1) * 1.15);
}

export class Car {
  constructor(tune = DEFAULT_TUNE) {
    // body
    this.mass = 1280;
    this.inertia = 1900;
    this.a = 1.22; // CG to front axle
    this.b = 1.33; // CG to rear axle
    this.L = this.a + this.b;
    this.cgH = 0.48;
    this.R = 0.335; // wheel radius
    this.halfW = 0.93;
    this.front = 2.3;
    this.rear = 2.32;
    this.drag = 0.47;
    this.wheelI = 1.7;
    this.engineI = 0.19;
    this.setTune(tune);
    this.reset(0, 0, 0);
  }

  setTune(t) {
    this.tune = { ...DEFAULT_TUNE, ...t };
    const tt = this.tune;
    // Scale torque so the peak power matches the horsepower setting.
    this.torqueScale = (tt.hp * 745.7) / (SHAPE_POWER_PEAK * (Math.PI * 2) / 60);
    this.final = FINALS[clamp(tt.gearing | 0, 0, 2)];
    this.muF = 1.05;
    this.muR = 1.08 + tt.grip * 0.08;
    this.tailR = 0.74 + tt.grip * 0.14 + (tt.diff === 'welded' ? 0.04 : 0);
    this.tailF = 0.86;
    this.steerRate = 3.2 + tt.steer * 3.2;
    this.maxLock = (33 + tt.steer * 9) * Math.PI / 180;
    this.suspRate = 5 + tt.susp * 14; // how fast weight moves
    this.pitchGain = lerp(0.022, 0.009, tt.susp);
    this.rollGain = lerp(0.034, 0.013, tt.susp);
  }

  reset(x, z, heading, y = 0, speed = 0) {
    this.x = x; this.z = z; this.y = y; this.heading = heading;
    const fx = Math.sin(heading), fz = Math.cos(heading);
    this.vx = fx * speed; this.vz = fz * speed;
    this.r = 0;
    this.omega = speed / this.R;
    this.rpm = IDLE;
    this.gear = 1;
    this.shiftT = 0;
    this.kickT = 0; this.kicking = false; this.kickHeld = 0;
    this.delta = 0;
    this.axS = 0; this.ayS = 0;
    this.pitch = 0; this.roll = 0; this.pitchV = 0; this.rollV = 0;
    this.heave = 0;
    this.spinF = 0; this.spinR = 0;
    this.u = speed; this.vl = 0; this.beta = 0;
    this.slipR = 0; this.slipF = 0; this.kappa = 0;
    this.throttle = 0; this.brake = 0; this.hand = 0; this.steerIn = 0;
    this.boost = 0;
    this.load = 0;
    this.wall = null;          // last wall contact this step: { x, z, nx, nz, impact }
    this.wallDist = 9;          // closest body corner to a barrier, metres
    this.hint = -1;
    this.spinTimer = 0; this.spunOut = false;
    this.events = [];           // 'shift', 'pop', 'kick', 'limiter'
    this.reversing = false;
    this.assist = 1;
    this.prev = { x, z, y, heading };
    this.offRoad = 0;
  }

  get speed() { return Math.hypot(this.vx, this.vz); }

  /** Snapshot for render interpolation. */
  savePrev() {
    const p = this.prev;
    p.x = this.x; p.z = this.z; p.y = this.y; p.heading = this.heading;
  }

  /**
   * One physics step. input: { throttle, brake, steer (-1 left .. 1 right), hand, kick (held) }
   */
  step(input, track) {
    this.savePrev();
    this.events.length = 0;
    this.wall = null;
    const h = DT / SUB;
    for (let k = 0; k < SUB; k++) this.substep(input, track, h);
    this.post(track);
  }

  substep(inp, track, dt) {
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const lx = fz, lz = -fx;
    let u = this.vx * fx + this.vz * fz;
    const vl = this.vx * lx + this.vz * lz;
    const spd = Math.hypot(u, vl);

    // ----- driver input -> throttle, brake, gear direction -----
    let thr = clamp(inp.throttle || 0, 0, 1);
    let brk = clamp(inp.brake || 0, 0, 1);
    if (this.gear === -1) {
      // in reverse: brake pedal drives backward, throttle brakes
      if (thr > 0.1 && u > -0.6) { this.gear = 1; }
      else { const t2 = brk; brk = thr; thr = t2; }
    } else if (brk > 0.2 && thr < 0.1 && u < 0.6 && spd < 1.2 && (inp.hand || 0) < 0.5) {
      this.revT = (this.revT || 0) + dt;
      if (this.revT > 0.25) { this.gear = -1; this.revT = 0; }
    } else this.revT = 0;
    const hand = clamp(inp.hand || 0, 0, 1);
    this.throttle = thr; this.brake = brk; this.hand = hand;
    this.reversing = this.gear === -1;

    // ----- steering: speed sensitive, plus counter-steer help while sliding -----
    const beta = spd > 2 ? Math.atan2(vl, Math.max(Math.abs(u), 0.5) * Math.sign(u || 1)) : 0;
    const sliding = Math.abs(beta) > 0.17 && spd > 6;
    const cap = sliding ? this.maxLock + 0.12 : lerp(this.maxLock, 0.27, clamp((spd - 8) / 45, 0, 1));
    let target = -clamp(inp.steer || 0, -1, 1) * cap; // positive delta = left
    if (spd > 5 && u > 0) target += this.assist * 0.85 * clamp(beta, -0.9, 0.9) * clamp((spd - 5) / 6, 0, 1) * clamp((Math.abs(beta) - 0.07) / 0.14, 0, 1);
    const lock = this.maxLock + (sliding ? 0.14 : 0);
    target = clamp(target, -lock, lock);
    this.delta = approach(this.delta, target, this.steerRate * dt * (sliding ? 1.35 : 1));
    this.steerIn = inp.steer || 0;

    // ----- loads (weight transfer front/back) -----
    const Fzs = this.mass * G;
    const dFz = clamp(this.mass * this.axS * this.cgH / this.L, -Fzs * 0.33, Fzs * 0.33);
    const FzF = Math.max(Fzs * this.b / this.L - dFz, 800);
    const FzR = Math.max(Fzs * this.a / this.L + dFz, 800);

    // ----- engine, clutch, gearbox -----
    const gr = this.gear === -1 ? -REVERSE : GEARS[this.gear - 1];
    const Gt = gr * this.final;
    const wheelRpm = Math.abs(this.omega * Gt) * 60 / (Math.PI * 2);
    const kickHeld = !!inp.kick;
    // clutch kick: pressing disengages, letting go (or 0.45 s) re-engages with a bang
    if (kickHeld && !this.kicking && this.kickHeld === 0 && this.gear > 0) { this.kicking = true; this.kickT = 0; this.events.push('clutch'); }
    this.kickHeld = kickHeld ? 1 : 0;
    if (this.kicking) {
      this.kickT += dt;
      this.rpm = clamp(this.rpm + (thr * 16000 - 4000) * dt, IDLE, LIMIT);
      if (!kickHeld || this.kickT > 0.45) {
        // re-engage: engine and rear wheels share their spin (angular momentum is kept)
        const Ie = this.engineI * Gt * Gt;
        const we = this.rpm * Math.PI * 2 / 60 / Gt;
        this.omega = (this.wheelI * this.omega + Ie * we) / (this.wheelI + Ie);
        this.kicking = false;
        this.events.push('kick');
      }
    }
    let Tdrive = 0;
    const clutchIn = !this.kicking && this.shiftT <= 0;
    if (!this.kicking) {
      const launch = (this.gear === 1 || this.gear === -1) ? IDLE + 300 + thr * 2600 : IDLE;
      this.rpm = Math.max(wheelRpm, launch);
      if (this.rpm >= LIMIT) { this.rpm = LIMIT - 40 * Math.random(); thr = 0; this.limiter = 0.08; }
    }
    if (this.limiter > 0) { this.limiter -= dt; thr = 0; }
    // turbo pressure follows throttle with lag
    this.boost = approach(this.boost, thr * clamp((this.rpm - 2600) / 2400, 0, 1), (thr > this.boost ? 1.4 : 4) * dt);
    if (clutchIn) {
      const Tmax = this.torqueScale * torqueShape(this.rpm) * (0.82 + 0.18 * this.boost);
      const Teng = thr > 0 ? Tmax * thr : -(28 + this.rpm * 0.011);
      let eff = 0.9;
      if (this.tune.diff === 'open') eff *= 1 - 0.3 * clamp(Math.abs(this.ayS) / 8, 0, 1);
      Tdrive = Teng * Gt * eff;
    }
    // automatic gearbox, decided on road speed (not wheelspin) so it holds gear in a drift
    if (this.shiftT > 0) this.shiftT -= dt;
    else if (this.gear > 0 && !this.kicking) {
      const groundRpm = Math.abs(spd / this.R * Gt) * 60 / (Math.PI * 2);
      if (groundRpm > SHIFT_UP && this.gear < 6) { this.gear++; this.shiftT = 0.14; this.events.push('shift'); }
      else if (this.gear > 1 && groundRpm < (thr > 0.3 ? SHIFT_DOWN : 2300) && Math.abs(u) > 1) {
        this.gear--; this.shiftT = 0.12; this.events.push('down');
      }
    }

    // ----- rear tyre: combined slip -----
    const uDen = Math.max(Math.abs(u), 4);
    const vlR = vl - this.b * this.r;
    const alphaR = Math.atan2(vlR, Math.max(Math.abs(u), 2));
    const kappa = (this.omega * this.R - u) / uDen;
    const KP = 0.14, AP = 0.155, TANAP = Math.tan(AP);
    const sx = kappa / KP;
    const sy = clamp(Math.tan(alphaR), -25, 25) / TANAP;
    const sR = Math.hypot(sx, sy) + 1e-6;
    const FR = this.muR * FzR * tyre(sR, this.tailR);
    let FxR = FR * sx / sR;
    let FyR = -FR * sy / sR;

    // ----- front tyre: lateral plus braking, friction circle -----
    const vlF = vl + this.a * this.r;
    const alphaF = Math.atan2(vlF, Math.max(Math.abs(u), 2)) - this.delta * (u >= -0.5 ? 1 : -1);
    const syF = clamp(Math.tan(alphaF), -25, 25) / Math.tan(0.13);
    const capF = this.muF * FzF;
    const latF = capF * tyre(Math.abs(syF), this.tailF);
    const Bmax = this.mass * G * 1.25;
    let FxF = -Math.sign(u) * Math.min(brk * Bmax * 0.64, capF * 0.97) * clamp(Math.abs(u) * 2, 0, 1);
    const FyFcap = Math.sqrt(Math.max(capF * capF - FxF * FxF, 0));
    const FyF = -Math.sign(syF) * Math.min(latF, FyFcap);
    this.slipF = Math.abs(syF);

    // ----- rear wheel spin (linearised implicit step: stable at any wheelspin) -----
    const Iw = this.wheelI + (clutchIn ? this.engineI * Gt * Gt : 0);
    const kx = sR < 1 ? (this.muR * FzR * Math.PI * 0.5 / KP) * (this.R / uDen) : 0;
    this.omega += dt * (Tdrive - this.R * FxR) / (Iw + dt * this.R * kx);
    // brakes and handbrake: friction torque pulls the wheel speed toward zero, never past it
    const Tbrake = brk * Bmax * 0.36 * this.R + hand * 5200;
    const dw = Tbrake * dt / Iw;
    this.omega = Math.abs(this.omega) <= dw ? 0 : this.omega - Math.sign(this.omega) * dw;
    this.kappa = kappa;
    this.slipR = sR;

    // ----- body forces in car frame -----
    const cd = Math.cos(this.delta), sd = Math.sin(this.delta);
    let Fx = FxR + FxF * cd - FyF * sd;
    let Fy = FyR + FyF * cd + FxF * sd;
    // drag, rolling resistance, slope
    Fx -= this.drag * u * Math.abs(u) + 160 * clamp(u, -1, 1);
    Fy -= 140 * clamp(vl, -1, 1);
    if (this.trackSlopeF) Fx -= this.mass * G * this.trackSlopeF;
    let torque = this.a * (FyF * cd + FxF * sd) - this.b * FyR;
    // differential: a welded diff resists turning while the rear still grips
    if (this.tune.diff === 'welded' && sR < 1) torque -= this.r * 900 * clamp(spd / 10, 0, 1);
    // drift help: past 55 degrees the body is eased back so a held slide does not spin by itself
    const lim = 0.72;
    if (spd > 4 && u > 0 && Math.abs(beta) > lim && Math.abs(beta) < 2.0) {
      const ex = beta - Math.sign(beta) * lim;
      torque += this.assist * (16000 * ex - this.r * 900 * clamp(Math.abs(ex) * 4, 0, 1));
    }
    // yaw damping (tyre scrub, dampers)
    torque -= this.r * 260;

    // ----- integrate (world frame) -----
    const ax = Fx / this.mass, ay = Fy / this.mass;
    this.vx += (fx * ax + lx * ay) * dt;
    this.vz += (fz * ax + lz * ay) * dt;
    this.r += (torque / this.inertia) * dt;
    // parked: kill creep
    if (spd < 0.4 && thr < 0.05 && brk + hand > 0.05) { this.vx *= 0.85; this.vz *= 0.85; this.r *= 0.8; }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.heading = wrapAngle(this.heading + this.r * dt);
    // weight transfer follows acceleration with suspension lag
    const k = 1 - Math.exp(-this.suspRate * dt);
    this.axS += (ax - this.axS) * k;
    this.ayS += (ay - this.ayS) * k;
    this.load = dFz / Fzs;

    this.collide(track, dt);
  }

  corner(i, out) {
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const lx = fz, lz = -fx;
    const f = i < 2 ? this.front : -this.rear;
    const l = i % 2 === 0 ? this.halfW : -this.halfW;
    out.rx = fx * f + lx * l; out.rz = fz * f + lz * l;
    out.x = this.x + out.rx; out.z = this.z + out.rz;
    return out;
  }

  /** Barriers: push any body corner that went past the wall back in, with a proper impulse. */
  collide(track, dt) {
    if (!track) return;
    const c = this._c || (this._c = {});
    let minGap = 99;
    const q0 = track.project(this.x, this.z, this.hint);
    this.hint = q0.i;
    for (let i = 0; i < 4; i++) {
      this.corner(i, c);
      const q = track.project(c.x, c.z, this.hint);
      const wall = q.hw + 0.55;
      const gap = wall - Math.abs(q.d);
      if (gap < minGap) minGap = gap;
      if (gap >= 0) continue;
      // inward normal
      const sd = Math.sign(q.d);
      const nx = -sd * q.fz, nz = sd * q.fx;
      const pen = -gap;
      this.x += nx * pen; this.z += nz * pen;
      const vpx = this.vx + this.r * c.rz, vpz = this.vz - this.r * c.rx;
      const vn = vpx * nx + vpz * nz;
      if (vn >= 0) continue;
      const kn = nx * c.rz - nz * c.rx;
      const e = 0.22;
      const j = -(1 + e) * vn / (1 / this.mass + (kn * kn) / this.inertia);
      // tangential scrape friction
      const tx = -nz, tz = nx;
      const vt = vpx * tx + vpz * tz;
      const kt = tx * c.rz - tz * c.rx;
      let jt = -vt / (1 / this.mass + (kt * kt) / this.inertia);
      jt = clamp(jt, -0.32 * j, 0.32 * j);
      this.vx += (j * nx + jt * tx) / this.mass;
      this.vz += (j * nz + jt * tz) / this.mass;
      this.r += (j * kn + jt * kt) / this.inertia;
      this.r *= 0.96;
      const impact = -vn;
      if (!this.wall || impact > this.wall.impact) this.wall = { x: c.x, z: c.z, nx, nz, impact, vt, s: q.s };
    }
    this.wallDist = minGap;
  }

  /** After each physics step: values for scoring, drawing and sound. */
  post(track) {
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    this.u = this.vx * fx + this.vz * fz;
    this.vl = this.vx * fz - this.vz * fx;
    const spd = this.speed;
    this.beta = spd > 2 ? Math.atan2(this.vl, Math.abs(this.u) + 0.3) : 0;
    if (track) {
      const q = track.project(this.x, this.z, this.hint);
      this.hint = q.i;
      this.s = q.s; this.d = q.d; this.hwHere = q.hw;
      this.y = q.y;
      this.curv = q.curv;
      // slope along the car's own nose
      this.trackSlopeF = q.slope * (fx * q.fx + fz * q.fz);
      this.trackFx = q.fx; this.trackFz = q.fz;
    }
    // spun out: body slip beyond 110 degrees for half a second, or going backwards fast
    const sideways = Math.abs(this.beta) > 1.9 && spd > 3;
    this.spinTimer = sideways ? this.spinTimer + DT : Math.max(0, this.spinTimer - DT * 2);
    this.spunOut = this.spinTimer > 0.5;
    // wheel spin angles for drawing
    this.spinF += (this.u / this.R) * DT;
    this.spinR += this.omega * DT;
    // body pitch/roll as damped springs driven by acceleration
    const kSpring = 60 + this.tune.susp * 90, kDamp = 9 + this.tune.susp * 6;
    const pT = -this.axS * this.pitchGain, rT = this.ayS * this.rollGain;
    this.pitchV += ((pT - this.pitch) * kSpring - this.pitchV * kDamp) * DT;
    this.rollV += ((rT - this.roll) * kSpring - this.rollV * kDamp) * DT;
    this.pitch += this.pitchV * DT;
    this.roll += this.rollV * DT;
    // a little road texture
    this.heave = Math.sin(this.spinF * 0.37) * 0.004 * clamp(spd / 30, 0, 1) + Math.sin(this.spinF * 1.7) * 0.0015;
  }

  /** Engine sound and HUD helpers. */
  get kmh() { return this.speed * 3.6; }
  get driftAngle() { return Math.abs(this.beta); }
}
