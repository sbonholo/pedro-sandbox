// All sound is made in code with the Web Audio API: rocket engine, wind, effects and a music loop.
import { clamp } from './util.js';

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
const CHORDS = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]]; // Am F C G

export class GameAudio {
  constructor() { this.ctx = null; this.sound = true; this.music = true; this.intense = false; this.step = 0; this.nextT = 0; this.paused = false; }

  // Must be called from a tap or key press: browsers only allow sound after the player interacts.
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(c.destination);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.gain.value = 0.2; this.musicBus.connect(this.master);
    this.padBus = c.createBiquadFilter(); this.padBus.type = 'lowpass'; this.padBus.frequency.value = 1250; this.padBus.connect(this.musicBus);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;

    // Engine: two saws and a sub through a low-pass filter, plus filtered noise for the wind and the turbo.
    this.engGain = c.createGain(); this.engGain.gain.value = 0;
    this.engFilter = c.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 400; this.engFilter.Q.value = 2;
    this.engFilter.connect(this.engGain); this.engGain.connect(this.sfxBus);
    this.osc = [['sawtooth', 1, 0.5], ['sawtooth', 1.506, 0.28], ['sine', 0.5, 0.7], ['square', 2.01, 0.0]].map(([type, mul, vol]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = 60 * mul; g.gain.value = vol;
      o.connect(g); g.connect(this.engFilter); o.start();
      return { o, g, mul };
    });
    const mkNoise = (type, freq, q) => {
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.sfxBus); src.start();
      return { f, g };
    };
    this.wind = mkNoise('bandpass', 700, 0.7);
    this.turbo = mkNoise('highpass', 1400, 0.5);
    this.scrape = mkNoise('bandpass', 1900, 3);
    this.timer = setInterval(() => this.schedule(), 60);
    this.nextT = c.currentTime + 0.1;
    this.apply();
  }

  apply() {
    if (!this.ctx) return;
    this.sfxBus.gain.value = this.sound ? 1 : 0;
    this.musicBus.gain.value = this.music ? 0.2 : 0;
  }
  setPaused(p) {
    this.paused = p;
    if (!this.ctx) return;
    if (p) this.ctx.suspend(); else this.ctx.resume();
  }

  // speed 0..1.4, throttle 0..1, boost 0..1, scrape 0..1
  engine(speed, throttle, boost, scrape) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, f = 46 + 128 * speed + 34 * boost;
    for (const o of this.osc) o.o.frequency.setTargetAtTime(f * o.mul, t, 0.06);
    this.osc[3].g.gain.setTargetAtTime(0.16 * boost, t, 0.08);
    this.engFilter.frequency.setTargetAtTime(260 + 900 * throttle + 1100 * speed + 1700 * boost, t, 0.08);
    this.engGain.gain.setTargetAtTime(0.05 + 0.1 * throttle + 0.07 * boost, t, 0.08);
    this.wind.f.frequency.setTargetAtTime(400 + 1800 * speed, t, 0.1);
    this.wind.g.gain.setTargetAtTime(0.07 * speed * speed, t, 0.1);
    this.turbo.g.gain.setTargetAtTime(0.11 * boost, t, 0.06);
    this.scrape.g.gain.setTargetAtTime(0.16 * scrape, t, 0.03);
  }
  quiet() { this.engine(0, 0, 0, 0); if (this.ctx) this.engGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); }

  tone(freq, dur, type, vol, slideTo, when, bus) {
    const c = this.ctx; if (!c) return;
    const t = (when || c.currentTime), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  burst(dur, type, freq, vol, when, bus, q) {
    const c = this.ctx; if (!c) return;
    const t = (when || c.currentTime), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noise; src.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q || 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus || this.sfxBus); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  sfx(name, amt) {
    const c = this.ctx; if (!c || !this.sound) return;
    const t = c.currentTime, a = clamp(amt == null ? 1 : amt, 0.2, 1);
    switch (name) {
      case 'click': this.tone(660, 0.07, 'triangle', 0.12); break;
      case 'count': this.tone(520, 0.16, 'square', 0.14); break;
      case 'go': this.tone(1040, 0.5, 'square', 0.16); this.tone(1560, 0.5, 'sine', 0.1); break;
      case 'checkpoint': this.tone(880, 0.12, 'triangle', 0.16); this.tone(1320, 0.2, 'triangle', 0.16, 0, t + 0.09); break;
      case 'lap': [784, 988, 1175].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.16, 0, t + i * 0.09)); break;
      case 'pad': this.tone(280, 0.4, 'sawtooth', 0.13, 1500); this.burst(0.35, 'highpass', 2000, 0.12); break;
      case 'star': this.tone(NOTE(76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][((amt || 1) - 1) % 10]), 0.16, 'triangle', 0.15); this.tone(NOTE(88 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][((amt || 1) - 1) % 10]), 0.1, 'sine', 0.06, 0, t + 0.03); break;
      case 'trail': [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.14, 0, t + i * 0.05)); this.burst(0.5, 'highpass', 2200, 0.14); break;
      case 'loop': this.tone(200, 1.8, 'sawtooth', 0.1, 900); this.burst(2.2, 'bandpass', 800, 0.3, 0, null, 0.6); break;
      case 'boost': this.tone(180, 0.45, 'sawtooth', 0.12, 900); this.burst(0.5, 'bandpass', 1200, 0.2); break;
      case 'empty': this.tone(220, 0.14, 'square', 0.07, 150); break;
      case 'crash': this.burst(0.45, 'lowpass', 520, 0.6 * a); this.tone(150, 0.4, 'sine', 0.5 * a, 38); break;
      case 'wall': this.burst(0.2, 'bandpass', 1300, 0.3 * a, 0, null, 2); this.tone(110, 0.14, 'sine', 0.25 * a, 60); break;
      case 'bump': this.tone(130, 0.14, 'sine', 0.3 * a, 70); this.burst(0.1, 'lowpass', 900, 0.2 * a); break;
      case 'zap': this.tone(1700, 0.34, 'sawtooth', 0.14, 160); this.burst(0.3, 'highpass', 3000, 0.16); break;
      case 'reset': this.tone(300, 0.3, 'sine', 0.14, 900); break;
      case 'roll': this.burst(0.32, 'bandpass', 950, 0.34, 0, null, 1.2); this.tone(480, 0.26, 'sine', 0.1, 1150); break;
      case 'driftboost': this.tone(440, 0.18, 'sawtooth', 0.11, 990); this.tone(880, 0.32, 'triangle', 0.13, 1320, t + 0.08); this.burst(0.3, 'highpass', 2500, 0.1); break;
      case 'jump': this.tone(150, 1.1, 'sawtooth', 0.12, 1250); this.burst(1.3, 'bandpass', 700, 0.34, 0, null, 0.7); this.tone(620, 0.9, 'sine', 0.08, 1500, t + 0.12); break;
      case 'land': this.tone(120, 0.5, 'sine', 0.6, 34); this.burst(0.4, 'lowpass', 700, 0.5); this.tone(700, 0.25, 'triangle', 0.12, 1400, t + 0.06); break;
      case 'fall': this.tone(900, 1.1, 'sine', 0.2, 70); break;
      case 'drop': this.tone(90, 1.6, 'sawtooth', 0.12, 520); this.burst(2.2, 'bandpass', 500, 0.4, 0, null, 0.5); break;
      case 'finish': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.17, 0, t + i * 0.11)); break;
      case 'record': [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.14, 0, t + i * 0.08)); break;
    }
  }

  // Music: a 16-step loop over four chords, scheduled a little ahead of time.
  schedule() {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05;
    const stepLen = 60 / 124 / 4;
    while (this.nextT < c.currentTime + 0.25) {
      if (this.music) this.playStep(this.step, this.nextT, stepLen);
      this.step = (this.step + 1) % 64; this.nextT += stepLen;
    }
  }
  playStep(step, t, len) {
    const bar = Math.floor(step / 16), s = step % 16, ch = CHORDS[bar], B = this.musicBus;
    const P = this.padBus;
    if (s === 0) for (const n of ch.slice(1)) { this.tone(NOTE(n), len * 15.5, 'sawtooth', 0.07, 0, t, P); this.tone(NOTE(n) * 1.005, len * 15.5, 'sawtooth', 0.055, 0, t, P); }
    if (s % 2 === 0) this.tone(NOTE(ch[0] - 12), len * 1.7, 'sawtooth', this.intense ? 0.4 : 0.22, 0, t, P);
    const arp = [1, 2, 3, 2, 1, 3, 2, 3][s % 8];
    if (this.intense || s % 2 === 0) this.tone(NOTE(ch[arp] + 12), len * 0.9, 'square', 0.05, 0, t, B);
    if (this.intense) {
      if (s % 4 === 0) this.tone(130, 0.16, 'sine', 0.7, 42, t, B);
      if (s % 4 === 2) this.burst(0.05, 'highpass', 7000, 0.16, t, B);
      if (s === 4 || s === 12) this.burst(0.12, 'bandpass', 1800, 0.28, t, B);
    }
  }
}
