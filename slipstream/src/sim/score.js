// Drift scoring. A "chain" is a run of drifting with no break longer than 1.3 seconds.
// Points per second depend on drift angle, speed, how steady the steering is, how tight the
// bend is, and how close the car is to a barrier. The multiplier grows while the chain lasts
// and with clean direction changes. The chain is banked into the total when it ends, and lost
// on a crash or a spin.

import { clamp } from '../core/util.js';

const D = Math.PI / 180;

export class DriftScore {
  constructor(track) {
    this.track = track;
    this.total = 0; this.best = 0;
    this.extra = 1;          // outside bonus factor on points per second (tandem)
    this.enabled = true;
    this.events = [];
    this.resetChain();
  }

  resetChain() {
    this.chain = 0; this.mult = 1; this.chainT = 0; this.grace = 9; this.dir = 0;
    this.multT = 0; this.proxT = 0; this.highT = 0; this.flags = {};
    this.corner = -1; this.cornerHit = 0; this.cornerSeen = 0;
    this.lastSteer = 0; this.jitter = 0;
    this.rate = 0;
  }

  get drifting() { return this.grace < 0.05; }
  get live() { return this.chain > 0 && this.grace < 1.3; }
  get pending() { return this.chain * this.mult; }

  emit(type, text, pts = 0) { this.events.push({ type, text, pts }); }

  bonus(text, pts, multAdd = 0) {
    this.chain += pts;
    if (multAdd) this.mult = Math.min(5, this.mult + multAdd);
    this.emit('bonus', text, pts);
  }

  bank() {
    if (this.chain > 0) {
      const pts = Math.round(this.chain * this.mult);
      this.total += pts;
      if (pts > this.best) { this.best = pts; }
      this.emit('bank', 'BANKED', pts);
    }
    this.resetChain();
  }

  lose(text) {
    if (this.chain > 50) this.emit('lose', text, Math.round(this.chain * this.mult));
    this.resetChain();
  }

  update(car, dt) {
    if (!this.enabled) return;
    const kmh = car.kmh;
    const ang = Math.abs(car.beta);
    const drifting = ang > 12 * D && kmh > 25 && car.u > 0 && !car.reversing;

    if (car.wall && car.wall.impact > 2.5) { this.lose('CRASH'); return; }
    if (car.spunOut) { this.lose('SPUN OUT'); return; }
    if (car.wall && car.wall.impact > 0.6 && this.chain > 0) {
      this.chain *= 0.75; this.proxT = 0;
      if (!this.flags.scrape) { this.emit('warn', 'WALL TOUCH  -25%'); this.flags.scrape = true; }
    }

    // steering steadiness (how much the steering input is being sawed back and forth)
    const ds = Math.abs((car.steerIn || 0) - this.lastSteer) / dt;
    this.lastSteer = car.steerIn || 0;
    this.jitter += (ds - this.jitter) * Math.min(1, dt * 3);

    // perfect corner: a whole marked bend drifted from entry to exit
    const tr = this.track;
    const cid = tr && car.hint >= 0 ? tr.cornerAt[car.hint] : -1;
    if (cid !== this.corner) {
      if (this.corner >= 0 && this.cornerSeen > 0.6 && this.cornerHit / this.cornerSeen > 0.9 && this.chain > 0) {
        this.bonus('PERFECT CORNER', 1500, 0.5);
      }
      this.corner = cid; this.cornerHit = 0; this.cornerSeen = 0;
    }
    if (cid >= 0) { this.cornerSeen += dt; if (drifting) this.cornerHit += dt; }

    if (drifting) {
      const dir = Math.sign(car.beta);
      if (this.dir !== 0 && dir !== this.dir && this.chainT > 0.6) this.bonus('CLEAN TRANSITION', 750, 0.5);
      this.dir = dir;
      this.grace = 0;
      this.chainT += dt;
      // points per second
      let angleF = Math.pow(clamp((ang - 12 * D) / (33 * D), 0, 1), 0.8);
      if (ang > 75 * D) angleF *= 1 - clamp((ang - 75 * D) / (45 * D), 0, 0.6);
      angleF = 0.25 + angleF * 0.75;
      const speedF = clamp(Math.pow(kmh / 100, 1.1), 0.25, 2.2);
      const stabF = 1.15 - clamp(this.jitter / 10, 0, 0.35);
      const cornerF = 1 + clamp(Math.abs(car.curv || 0) * 55, 0, 0.6);
      const near = car.wallDist < 1.4;
      const proxF = near ? 1 + 1.6 * (1 - Math.max(car.wallDist, 0) / 1.4) : 1;
      this.rate = 280 * angleF * speedF * stabF * cornerF * proxF * this.extra;
      this.chain += this.rate * dt;
      // multiplier grows a quarter every 1.5 s
      this.multT += dt;
      if (this.multT > 1.5) { this.multT = 0; this.mult = Math.min(5, this.mult + 0.25); }
      // near barrier
      if (near) {
        this.proxT += dt;
        if (this.proxT > 0.45 && !this.flags.prox) { this.bonus('NEAR WALL', 600, 0.25); this.flags.prox = true; }
      } else if (this.proxT > 0) { this.proxT = 0; this.flags.prox = false; }
      if (this.chainT > 5 && !this.flags.long) { this.bonus('LONG DRIFT', 1000); this.flags.long = true; }
      if (this.chainT > 12 && !this.flags.mara) { this.bonus('MARATHON DRIFT', 3000, 0.5); this.flags.mara = true; }
      if (kmh > 110) {
        this.highT += dt;
        if (this.highT > 1 && !this.flags.high) { this.bonus('HIGH SPEED', 900, 0.25); this.flags.high = true; }
      }
    } else {
      this.grace += dt;
      this.rate = 0;
      if (this.chain > 0 && this.grace > 1.3) this.bank();
    }
  }
}
