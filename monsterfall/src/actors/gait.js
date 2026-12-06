// Kael's legs. Each foot is planted on a spot in the world and stays exactly there until it is its turn to step, so
// feet never slide. The rhythm (how often he steps, how long a foot stays down, how far ahead it lands, how high it
// lifts) follows his real speed, which gives a walk with both feet down between steps, a run with both feet in the
// air between steps, and a sprint, all from one piece of code. It also copes with turning on the spot, side-stepping,
// backing away, lunges, kerbs and the fortress ramp.
import * as THREE from '../three.js';
import { clamp, lerp, smooth, wrapPi } from '../core/util.js';
import { ik2 } from './rig.js';

// Metres: ankle joint above the sole, heel behind it, ball of the foot ahead of it, the longest a leg reaches, half the gap between the feet.
const ANKLE = 0.10, HEEL = 0.09, BALL = 0.13, LEG = 0.872, HIPW = 0.122, TOE_OUT = 0.10;
const _h = new THREE.Vector3(), _t = new THREE.Vector3(), _pole = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _e = new THREE.Euler();
const fract = (x) => x - Math.floor(x), s01 = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

export class Gait {
  constructor(rig) {
    this.rig = rig; this.hips = rig.b('hips');
    // feet[0] is the left foot (+X side), feet[1] the right. x, y, z: its spot on the ground (under the ankle when the foot is flat).
    // ax, ay, az: where the ankle joint has to be this frame. s: how far through a step it is (1 = standing).
    this.feet = ['L', 'R'].map((n, i) => ({ side: i ? -1 : 1, thigh: rig.b('thigh' + n), shin: rig.b('shin' + n), foot: rig.b('foot' + n), x: 0, y: 0, z: 0, yaw: 0, planted: true, s: 1, fx: 0, fy: 0, fz: 0, fyaw: 0, lx: 0, ly: 0, lz: 0, H: 0.05, p0: 0, pitch: 0, slope: 0, tilt: 0, lift: 0, ax: 0, ay: 0, az: 0, pt: 1 }));
    this.phase = 0; this.w = 0; this.on = false; this.fresh = true; this.moving = false; this.idleT = 0;
    this.v = 0; this.vx = 0; this.vz = 0; this.px = 0; this.pz = 0; this.S = 0.6; this.duty = 0.6; this.acc = 0;
    // what the rest of the body reads: sep = how far the left foot leads the right, lat = which foot carries him (+1 left),
    // air = both feet off the ground in a run, press = how deep he is into a step, lead = the leg that goes first in a jump
    this.drop = 0; this.applied = 0; this.sep = 0; this.lat = 0; this.air = 0; this.press = 0; this.runK = 0; this.sprK = 0; this.lead = 0; this.onStep = null;
  }
  reset() { this.fresh = true; }
  // Undo last frame's pelvis drop before the pose is eased again.
  begin() { if (this.applied) { this.hips.position.y += this.applied; this.applied = 0; } }

  slopeAt(F, o) { const fx = Math.sin(F.yaw) * 0.12, fz = Math.cos(F.yaw) * 0.12; return clamp(Math.atan2(o.ground(F.x + fx, F.z + fz) - o.ground(F.x - fx, F.z - fz), 0.24), -0.25, 0.25); }
  // How far a standing foot is from where it should rest: above 1 it is worth a step (17 cm out of place, or turned 43 degrees).
  off(F, o, cy, sy) { const hx = F.side * (HIPW + (o.width || 0)), hz = F.side * (o.stagger || 0); return Math.max(Math.hypot(o.x + hx * cy + hz * sy - F.x, o.z - hx * sy + hz * cy - F.z) / 0.17, Math.abs(wrapPi(o.yaw + F.side * TOE_OUT - F.yaw)) / 0.75); }

  // Stand both feet under the body (after a landing, a roll, a blink, a respawn).
  snap(o) {
    const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw);
    for (const F of this.feet) {
      const lx = F.side * (HIPW + (o.width || 0)), lz = F.side * (o.stagger || 0);
      F.x = o.x + lx * cy + lz * sy; F.z = o.z - lx * sy + lz * cy; F.y = o.ground(F.x, F.z); F.yaw = o.yaw + F.side * TOE_OUT;
      F.planted = true; F.s = 1; F.pitch = 0; F.lift = 0; F.pt = 1; F.slope = F.tilt = this.slopeAt(F, o); F.ax = F.x; F.az = F.z; F.ay = F.y + ANKLE;
    }
    this.fresh = false; this.moving = false; this.idleT = 0;
  }

  // o: { x, y, z, yaw, ground(x, z), enable, width, stagger }.  Works out where each foot is this frame.
  update(dt, o) {
    if (dt <= 0) return;
    const L = this.feet[0], R = this.feet[1], cy = Math.cos(o.yaw), sy = Math.sin(o.yaw);
    // how the body really moved, so lunges, shoves and walls count and not just the stick
    let rvx = (o.x - this.px) / dt, rvz = (o.z - this.pz) / dt; this.px = o.x; this.pz = o.z;
    const far = rvx * rvx + rvz * rvz > 1024;                              // faster than any step: a blink, a cut or a respawn
    if (this.fresh || far) { rvx = rvz = 0; this.vx = this.vz = 0; }
    if (!o.enable && this.on) this.lead = (L.ax - R.ax) * sy + (L.az - R.az) * cy >= 0 ? 0 : 1;
    if (this.fresh || far || (o.enable && !this.on)) this.snap(o);
    this.on = o.enable;
    const kv = Math.min(1, dt * 20); this.vx += (rvx - this.vx) * kv; this.vz += (rvz - this.vz) * kv;
    const v0 = this.v, v = (this.v = Math.hypot(this.vx, this.vz)), moving = o.enable && v > (this.moving ? 0.2 : 0.35);
    this.acc += (clamp((v - v0) / dt, -60, 60) - this.acc) * Math.min(1, dt * 10); const hurry = clamp(this.acc / 30, 0, 1);   // getting up to speed: quicker, shorter steps
    const dx = moving ? this.vx / v : sy, dz = moving ? this.vz / v : cy, fwd = dx * sy + dz * cy;
    const runK = (this.runK = smooth(1.9, 4.6, v)), sprK = (this.sprK = smooth(6.2, 8.6, v));
    const dirK = 0.72 + 0.28 * Math.max(0, fwd);                           // shorter steps sideways and backwards
    const f = 0.78 + 1.05 * (1 - Math.exp(-v / 3.6)) + 0.03 * Math.max(0, v - 5.6), T = 1 / f;   // full cycles (two steps) a second
    const Smax = (0.80 + 0.02 * sprK) * dirK;                              // how far the body can travel over one planted foot
    const d = (this.duty = clamp(Smax / Math.max(0.05, v * T), 0.17, 0.62)), S = (this.S = d * v * T), ahead = S * lerp(0.40, 0.30, runK);
    const baseW = HIPW * (1 - 0.3 * runK) + (o.width || 0);                // a runner's feet land nearer one line

    if (moving && !this.moving) {
      if (!L.planted) this.phase = d + (1 - d) * L.s; else if (!R.planted) this.phase = d + (1 - d) * R.s - 0.5;
      else this.phase = ((L.x - R.x) * dx + (L.z - R.z) * dz <= 0 ? d : d - 0.5) + 0.001;     // the foot that is further back steps first
    }
    this.moving = moving; if (moving) { this.phase += dt * f; this.idleT = 0; } else this.idleT += dt;
    let e0 = 0, e1 = 0; if (!moving && o.enable) { e0 = this.off(L, o, cy, sy); e1 = this.off(R, o, cy, sy); }

    let down = 0, press = 0;
    for (let i = 0; i < 2; i++) {
      const F = this.feet[i], O = this.feet[1 - i], c = fract(this.phase + 0.5 * i), err = i ? e1 : e0, oerr = i ? e0 : e1;
      const hx = F.side * (moving ? baseW : HIPW + (o.width || 0)), hz = moving ? 0 : F.side * (o.stagger || 0);
      if (F.planted) {
        F.pt += dt; let lift = false;
        // a planted foot may pivot where it stands, but it never twists far from the way he faces
        const ex = wrapPi(F.yaw - o.yaw - F.side * TOE_OUT);
        if (Math.abs(ex) > 0.8) {
          const r = ex - Math.sign(ex) * 0.8, wx = F.x - o.x, wz = F.z - o.z; F.yaw -= r;
          if (!moving && wx * wx + wz * wz < 0.12) { const c2 = Math.cos(r), s2 = -Math.sin(r); F.x = o.x + wx * c2 + wz * s2; F.z = o.z - wx * s2 + wz * c2; }   // spinning on the spot: the foot goes round with him
        }
        if (o.enable && moving) {
          const rel = (F.x - o.x) * dx + (F.z - o.z) * dz, side = Math.abs((F.x - o.x) * dz - (F.z - o.z) * dx);
          if (c >= d && c < d + 0.45 && F.pt > 0.05 && (d < 0.5 || O.planted)) { lift = true; F.s = Math.min(0.3, (c - d) / (1 - d)); }   // its turn in the rhythm
          else if ((rel < ahead - S - 0.03 || side > 0.45 || rel * rel + side * side > 0.52) && F.pt > 0.04) { lift = true; F.s = 0; }   // left behind by a lunge, a shove or a sharp turn
        } else if (o.enable && (O.planted ? this.idleT > 0.06 && F.pt > 0.12 && err > 1 && err >= oerr : err > 2.8 && F.pt > 0.04)) { lift = true; F.s = 0; }   // shuffle into a proper stance; at once if a stop left it far behind
        if (lift) { F.planted = false; F.fx = F.x; F.fy = F.y; F.fz = F.z; F.fyaw = F.yaw; F.p0 = F.pitch; F.H = moving ? 0.05 + 0.23 * runK + 0.10 * sprK : 0.04 + Math.min(0.05, err * 0.012); }
      }
      if (!F.planted) {
        const dur = moving ? (1 - d) * T * (1 - 0.4 * hurry) : 0.19; F.s = Math.min(1, F.s + dt / dur);
        if (moving) F.H += (0.05 + 0.23 * runK + 0.10 * sprK - F.H) * Math.min(1, dt * 14);   // a step that began as a walk and turns into a run lifts higher on the way
        // where the body will be when this foot comes down, and so where the foot should land
        const rem = (1 - F.s) * dur, a = moving ? ahead : 0;
        const tx = o.x + this.vx * rem + hx * cy + hz * sy + dx * a, tz = o.z + this.vz * rem - hx * sy + hz * cy + dz * a, tyaw = o.yaw + F.side * TOE_OUT, ty = o.ground(tx, tz), k = s01(F.s);
        F.x = F.fx + (tx - F.fx) * k; F.z = F.fz + (tz - F.fz) * k; F.y = F.fy + (ty - F.fy) * k; F.yaw = F.fyaw + wrapPi(tyaw - F.fyaw) * k;
        F.lx = tx - o.x - this.vx * rem; F.lz = tz - o.z - this.vz * rem; F.ly = ty;   // where it will land, measured from where he will be
        F.lift = (F.H + Math.abs(ty - F.fy) * 0.6) * Math.sin(Math.PI * Math.pow(F.s, 0.72));   // kicks up behind him, comes down gently in front
        const p1 = -(0.30 + 0.55 * runK), p2 = moving && fwd > 0.2 ? 0.22 - 0.14 * runK : 0;   // toes trail, then lift ready for the ground
        F.pitch = F.s < 0.45 ? lerp(F.p0, p1, s01(F.s / 0.45)) : lerp(p1, p2, s01((F.s - 0.45) / 0.55));
        if (F.s >= 1) {
          F.planted = true; F.pt = 0; F.x = tx; F.z = tz; F.y = ty; F.yaw = tyaw; F.lift = 0; F.slope = this.slopeAt(F, o);
          if (moving) { const cl = fract(this.phase + 0.5 * i), e = cl > 0.5 ? cl - 1 : cl; if (Math.abs(e) > 0.05) this.phase -= e; }   // keep the rhythm honest after a stumble
          if (this.onStep && o.enable) this.onStep(i, v, F);
        }
      }
      if (F.planted) {
        down++; let want = 0;
        if (moving) {          // roll through the foot: heel first, flat, then up onto the toes
          const u = clamp((ahead - ((F.x - o.x) * dx + (F.z - o.z) * dz)) / Math.max(0.2, S), 0, 1), uh = lerp(0.5, 0.3, runK);
          if (fwd > 0.2) want = (0.22 - 0.14 * runK) * Math.max(0, 1 - u / 0.16) - (u > uh ? Math.pow((u - uh) / (1 - uh), 1.25) * lerp(0.55, 0.95, runK) : 0);
          press = Math.max(press, Math.sin(Math.PI * u));
        }
        F.pitch += (want - F.pitch) * Math.min(1, dt * 30);
      }
      F.tilt += ((F.planted ? F.slope : 0) - F.tilt) * Math.min(1, dt * 14);
      // ankle joint from the spot on the ground: pivot on the heel when the toes are up, on the ball when the heel is up
      const p = F.pitch, fxw = Math.sin(F.yaw), fzw = Math.cos(F.yaw); let az, ay;
      if (p >= 0) { az = -HEEL + HEEL * Math.cos(p) - ANKLE * Math.sin(p); ay = HEEL * Math.sin(p) + ANKLE * Math.cos(p); } else { az = BALL - BALL * Math.cos(p) - ANKLE * Math.sin(p); ay = -BALL * Math.sin(p) + ANKLE * Math.cos(p); }
      F.ax = F.x + fxw * az; F.az = F.z + fzw * az; F.ay = F.y + ay + F.lift;
    }
    this.sep += ((L.ax - R.ax) * sy + (L.az - R.az) * cy - this.sep) * Math.min(1, dt * 24);
    this.lat += ((moving && d > 0.3 ? (L.planted && !R.planted ? 1 : R.planted && !L.planted ? -1 : 0) : 0) - this.lat) * Math.min(1, dt * 9);
    this.air += ((moving && down === 0 ? 1 : 0) - this.air) * Math.min(1, dt * 14);
    this.press += ((moving ? press : 0) - this.press) * Math.min(1, dt * 26);
    this.w += ((o.enable ? 1 : 0) - this.w) * Math.min(1, dt * (o.enable ? 45 : 26));
  }

  // Call after the body is posed: lowers the pelvis until the planted legs can reach, then bends each leg to its ankle.
  solve(dt, o) {
    const hips = this.hips; let need = 0;
    if (this.w > 0.01 && this.on) for (const F of this.feet) {
      F.thigh.getWorldPosition(_h);
      if (F.planted) need = Math.max(need, _h.y - F.ay - Math.sqrt(Math.max(0.05, LEG * LEG - (_h.x - F.ax) ** 2 - (_h.z - F.az) ** 2)));
      else if (F.s > 0.55) {          // a foot about to land: start sinking now, so nothing jolts when the heel touches
        const ax = o.x + F.lx - _h.x, az = o.z + F.lz - _h.z;
        need = Math.max(need, (_h.y - F.ly - ANKLE - 0.012 - Math.sqrt(Math.max(0.05, LEG * LEG - ax * ax - az * az))) * smooth(0.55, 0.95, F.s));
      }
    }
    need = clamp(need, 0, 0.38); this.drop += (need - this.drop) * Math.min(1, dt * (need > this.drop ? 50 : 10));
    if (this.w <= 0.01) return;
    this.applied = this.drop * this.w; hips.position.y -= this.applied; hips.updateMatrixWorld(true);
    for (const F of this.feet) {
      const ky = o.yaw + wrapPi(F.yaw - o.yaw) * 0.5 + F.side * 0.1;     // knees point between the way he faces and the way the foot points
      _t.set(F.ax, F.ay, F.az); _pole.set(Math.sin(ky), 0.25, Math.cos(ky));
      if (!F.planted) {               // a foot in the air never asks for more than the leg has: it tucks in instead of stretching
        F.thigh.getWorldPosition(_h); const dy = _t.y - _h.y, hx = _t.x - _h.x, hz = _t.z - _h.z, hh = Math.hypot(hx, hz), max = Math.sqrt(Math.max(0.01, LEG * LEG * 0.97 - dy * dy));
        if (hh > max) { _t.x = _h.x + (hx / hh) * max; _t.z = _h.z + (hz / hh) * max; }
      }
      ik2(F.thigh, F.shin, F.foot, _t, _pole, this.w);
      // the foot keeps the direction it was planted in, and rolls heel-to-toe
      F.shin.getWorldQuaternion(_pq); _q.setFromEuler(_e.set(-(F.pitch + F.tilt), F.yaw, 0, 'YXZ')).premultiply(_pq.invert());
      if (this.w >= 0.995) F.foot.quaternion.copy(_q); else F.foot.quaternion.slerp(_q, this.w);
    }
  }
}
