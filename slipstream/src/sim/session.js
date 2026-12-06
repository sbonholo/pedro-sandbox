// Game modes and their rules: timers, targets, laps and sectors, the tandem bonus, wrong-way
// and spin detection, and the numbers for the results screen. Pure logic, no drawing.

import { DriftScore } from './score.js';
import { clamp } from '../core/util.js';

export const MODES = [
  { id: 'free', name: 'Free Drift', blurb: 'No clock. Chain drifts, bank points, beat your best chain.', time: 0, score: true },
  { id: 'challenge', name: 'Drift Challenge', blurb: 'Two minutes to reach the target score. Bronze, silver and gold.', time: 120, score: true, countdown: true },
  { id: 'tandem', name: 'Tandem Drift', blurb: 'A rival follows your line. Drift together for up to double points.', time: 120, score: true, countdown: true, rival: true },
  { id: 'timeattack', name: 'Time Attack', blurb: 'Fastest lap wins. Three sectors, a ghost of your best lap.', time: 0, score: false, countdown: true, laps: true },
  { id: 'practice', name: 'Practice', blurb: 'No score, no pressure. Live telemetry to learn the car.', time: 0, score: false },
];
export const modeById = (id) => MODES.find((m) => m.id === id) || MODES[0];

export class Session {
  constructor(track, modeId, records = {}) {
    this.track = track;
    this.mode = modeById(modeId);
    this.score = new DriftScore(track);
    this.score.enabled = this.mode.score;
    this.time = 0;            // seconds since GO
    this.left = this.mode.time;
    this.done = false;
    this.events = [];
    // laps
    this.lap = 0; this.lapStart = 0; this.lapValid = true; this.lastS = null;
    this.sector = 0; this.sectorStart = 0; this.sectors = [0, 0, 0];
    this.bestLap = records.lap || 0;
    this.bestSectors = records.sectors || [0, 0, 0];
    this.laps = [];
    this.lapTime = 0;
    this.started = !this.mode.laps; // time attack waits for the line
    // stats
    this.maxAngle = 0; this.topSpeed = 0; this.longest = 0; this.driftTime = 0;
    this.wrongT = 0; this.wrong = false;
    this.tandem = 0; this.tandemT = 0;
    this.target = modeId === 'tandem' ? track.def.tandemTarget : track.def.challengeTarget;
  }

  emit(type, text, extra) { this.events.push({ type, text, ...extra }); }

  update(car, dt, rivalGap = null, rivalDrifting = false) {
    if (this.done) return;
    this.time += dt;
    const t = this.track;
    // tandem bonus: close behind you and both sliding
    if (this.mode.rival && rivalGap !== null) {
      const both = Math.abs(car.beta) > 0.2 && rivalDrifting;
      const k = both ? (rivalGap < 6.5 ? 2 : rivalGap < 12 ? 1.5 : 1) : 1;
      if (k !== this.tandem) {
        if (k > 1 && k > this.tandem) this.emit('tandem', k >= 2 ? 'CLOSE TANDEM x2' : 'TANDEM x1.5');
        this.tandem = k;
      }
      if (k > 1) this.tandemT += dt;
      this.score.extra = k;
    }
    this.score.update(car, dt);
    for (const e of this.score.events) this.events.push(e);
    this.score.events.length = 0;

    // stats
    const a = Math.abs(car.beta);
    if (car.kmh > 25 && a < 1.6) this.maxAngle = Math.max(this.maxAngle, a);
    this.topSpeed = Math.max(this.topSpeed, car.kmh);
    if (this.score.drifting) { this.driftTime += dt; this.longest = Math.max(this.longest, this.score.chainT); }

    // wrong way
    const dot = Math.sin(car.heading) * (car.trackFx || 0) + Math.cos(car.heading) * (car.trackFz || 1);
    const movingBack = (car.vx * (car.trackFx || 0) + car.vz * (car.trackFz || 1)) < -3;
    this.wrongT = (dot < -0.3 && movingBack) ? this.wrongT + dt : Math.max(0, this.wrongT - dt * 2);
    const w = this.wrongT > 1.2;
    if (w && !this.wrong) this.emit('warn', 'WRONG WAY');
    this.wrong = w;

    // laps and sectors (all modes count laps; time attack times them)
    const s = car.s;
    if (this.lastS !== null) {
      const L = t.length;
      const crossedFwd = this.lastS > L * 0.85 && s < L * 0.15;
      const crossedBack = this.lastS < L * 0.15 && s > L * 0.85;
      if (crossedBack) { this.lapValid = false; this.sector = -1; }
      if (crossedFwd) this.onLine();
      const sec = Math.floor(s / (L / 3));
      if (this.started && this.sector >= 0 && sec === this.sector + 1 && sec < 3) {
        const st = this.time - this.sectorStart;
        this.sectors[this.sector] = st;
        const best = this.bestSectors[this.sector];
        this.emit('sector', `SECTOR ${this.sector + 1}`, { t: st, delta: best ? st - best : null });
        this.sector = sec; this.sectorStart = this.time;
      }
    }
    this.lastS = s;
    if (this.started && this.mode.laps) this.lapTime = this.time - this.lapStart;

    if (this.mode.time) {
      this.left = Math.max(0, this.mode.time - this.time);
      if (this.left <= 0) this.finish();
    }
  }

  onLine() {
    if (!this.mode.laps) { this.lap++; return; }
    if (!this.started) {
      this.started = true; this.lapStart = this.time; this.sector = 0; this.sectorStart = this.time; this.lapValid = true;
      this.emit('lapstart', 'GO GO GO');
      return;
    }
    const lt = this.time - this.lapStart;
    if (this.sector === 2) this.sectors[2] = this.time - this.sectorStart;
    const valid = this.lapValid && this.sector === 2;
    this.lap++;
    this.laps.push({ t: lt, valid });
    if (valid) {
      const pb = !this.bestLap || lt < this.bestLap;
      this.emit('lap', pb ? 'NEW BEST LAP' : `LAP ${this.lap}`, { t: lt, delta: this.bestLap ? lt - this.bestLap : null, pb });
      if (pb) { this.bestLap = lt; this.bestSectors = this.sectors.slice(); this.newBest = true; }
    } else this.emit('warn', 'LAP NOT COUNTED');
    this.lapStart = this.time; this.sector = 0; this.sectorStart = this.time; this.lapValid = true;
  }

  /** A reset in time attack spoils the lap. */
  onReset() { if (this.mode.laps && this.started) { this.lapValid = false; this.emit('warn', 'LAP NOT COUNTED'); } this.score.lose('RESET'); }

  finish() {
    if (this.done) return;
    this.score.bank();
    for (const e of this.score.events) this.events.push(e);
    this.score.events.length = 0;
    this.done = true;
  }

  /** Medal for challenge and tandem: 0 none, 1 bronze, 2 silver, 3 gold. */
  medal() {
    if (!this.mode.time) return 0;
    const r = this.score.total / this.target;
    return r >= 1 ? 3 : r >= 0.7 ? 2 : r >= 0.4 ? 1 : 0;
  }

  get progress() { return this.mode.time ? clamp(this.score.total / this.target, 0, 1) : 0; }
}
