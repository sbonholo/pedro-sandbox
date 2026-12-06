// All sound is made in code with the Web Audio API: a layered engine (firing-frequency
// oscillators through drive and a load-dependent filter), turbo whistle and blow-off, exhaust
// crackle, tyre squeal, road and wind noise, impacts and wall scrapes, gear clicks, tunnel
// echo, a night ambience per track, interface sounds and a quiet synth score.
// Nothing starts until the first tap or key press.

import { clamp } from './util.js';

export class Audio {
  constructor() {
    this.ready = false;
    this.vol = { master: 0.8, engine: 0.8, fx: 0.8, music: 0.45, muted: false };
    this.amb = null;
  }

  init() {
    if (this.ready) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master.connect(comp).connect(ctx.destination);
    this.engBus = ctx.createGain(); this.fxBus = ctx.createGain(); this.musBus = ctx.createGain();
    this.engBus.connect(this.master); this.fxBus.connect(this.master); this.musBus.connect(this.master);
    // tunnel echo send
    this.verb = ctx.createConvolver();
    this.verb.buffer = this.impulse(1.6, 2.4);
    this.verbSend = ctx.createGain(); this.verbSend.gain.value = 0;
    this.verbSend.connect(this.verb).connect(this.master);

    this.white = this.noiseBuffer(2, false);
    this.brown = this.noiseBuffer(3, true);
    this.buildEngine();
    this.buildTyres();
    this.ready = true;
    this.applyVolumes();
    if (this.pendingAmb) this.setAmbient(this.pendingAmb);
    if (this.wantMusic) this.setMusic(true);
  }

  noiseBuffer(sec, brown) {
    const n = this.ctx.sampleRate * sec;
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }

  impulse(sec, decay) {
    const rate = this.ctx.sampleRate, n = rate * sec;
    const b = this.ctx.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) * (i < rate * 0.012 ? 0.2 : 1);
    }
    return b;
  }

  loopNoise(brown = false) {
    const s = this.ctx.createBufferSource();
    s.buffer = brown ? this.brown : this.white;
    s.loop = true;
    s.loopStart = Math.random();
    s.start(0, Math.random() * 1.5);
    return s;
  }

  applyVolumes() {
    if (!this.ready) return;
    const v = this.vol, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(v.muted ? 0 : v.master, t, 0.05);
    this.engBus.gain.setTargetAtTime(v.engine, t, 0.05);
    this.fxBus.gain.setTargetAtTime(v.fx, t, 0.05);
    this.musBus.gain.setTargetAtTime(v.music * 0.5, t, 0.05);
  }

  setVolumes(v) { Object.assign(this.vol, v); this.applyVolumes(); }

  // ------------------------------------------------------------ engine
  buildEngine() {
    const c = this.ctx;
    const mix = c.createGain(); mix.gain.value = 0.5;
    const mk = (type, gain, detune = 0) => {
      const o = c.createOscillator(); o.type = type; o.detune.value = detune;
      const g = c.createGain(); g.gain.value = gain;
      o.connect(g).connect(mix); o.start();
      return o;
    };
    this.oscs = [
      { o: mk('sawtooth', 0.42), m: 1 },
      { o: mk('square', 0.22), m: 0.5 },
      { o: mk('sawtooth', 0.2, 9), m: 2 },
      { o: mk('triangle', 0.12), m: 3 },
      { o: mk('sine', 0.3), m: 0.25 },
    ];
    // roughness: noise amplitude-modulates the mix a little (combustion texture)
    const rough = this.loopNoise(false);
    const rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 180;
    this.roughG = c.createGain(); this.roughG.gain.value = 0.15;
    rough.connect(rf).connect(this.roughG).connect(mix.gain);
    this.shaper = c.createWaveShaper();
    this.setDrive(2);
    this.engFilter = c.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.Q.value = 1.6;
    this.engPeak = c.createBiquadFilter(); this.engPeak.type = 'peaking'; this.engPeak.gain.value = 6; this.engPeak.Q.value = 1.2;
    this.engGain = c.createGain(); this.engGain.gain.value = 0;
    mix.connect(this.shaper).connect(this.engFilter).connect(this.engPeak).connect(this.engGain);
    this.engGain.connect(this.engBus);
    this.engGain.connect(this.verbSend);
    // intake roar: filtered noise following throttle
    const intake = this.loopNoise(false);
    this.intakeF = c.createBiquadFilter(); this.intakeF.type = 'bandpass'; this.intakeF.Q.value = 0.8;
    this.intakeG = c.createGain(); this.intakeG.gain.value = 0;
    intake.connect(this.intakeF).connect(this.intakeG).connect(this.engBus);
    // turbo whistle
    this.turbo = c.createOscillator(); this.turbo.type = 'sine';
    this.turboG = c.createGain(); this.turboG.gain.value = 0;
    this.turbo.connect(this.turboG).connect(this.engBus); this.turbo.start();
    // road and wind
    const road = this.loopNoise(true);
    this.roadF = c.createBiquadFilter(); this.roadF.type = 'lowpass';
    this.roadG = c.createGain(); this.roadG.gain.value = 0;
    road.connect(this.roadF).connect(this.roadG).connect(this.fxBus);
    const wind = this.loopNoise(false);
    this.windF = c.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.Q.value = 0.5;
    this.windG = c.createGain(); this.windG.gain.value = 0;
    wind.connect(this.windF).connect(this.windG).connect(this.fxBus);
    // wall scrape
    const scr = this.loopNoise(false);
    this.scrF = c.createBiquadFilter(); this.scrF.type = 'bandpass'; this.scrF.frequency.value = 2600; this.scrF.Q.value = 3;
    this.scrG = c.createGain(); this.scrG.gain.value = 0;
    scr.connect(this.scrF).connect(this.scrG).connect(this.fxBus);
    this.lastThr = 0; this.popT = 0;
  }

  setDrive(k) {
    if (this.driveK === k) return;
    this.driveK = k;
    const n = 512, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(x * k) / Math.tanh(k); }
    this.shaper.curve = curve;
  }

  // ------------------------------------------------------------ tyres
  buildTyres() {
    const c = this.ctx;
    const src = this.loopNoise(false);
    this.sq1 = c.createBiquadFilter(); this.sq1.type = 'bandpass'; this.sq1.Q.value = 9; this.sq1.frequency.value = 950;
    this.sq2 = c.createBiquadFilter(); this.sq2.type = 'bandpass'; this.sq2.Q.value = 7; this.sq2.frequency.value = 1750;
    this.sqG = c.createGain(); this.sqG.gain.value = 0;
    const g1 = c.createGain(); g1.gain.value = 1.4; const g2 = c.createGain(); g2.gain.value = 0.7;
    src.connect(this.sq1).connect(g1).connect(this.sqG);
    src.connect(this.sq2).connect(g2).connect(this.sqG);
    // a pitched squeal riding on top, wobbling
    this.sqTone = c.createOscillator(); this.sqTone.type = 'triangle'; this.sqTone.frequency.value = 900;
    const lfo = c.createOscillator(); lfo.frequency.value = 13; const lfoG = c.createGain(); lfoG.gain.value = 26;
    lfo.connect(lfoG).connect(this.sqTone.frequency); lfo.start();
    this.sqToneG = c.createGain(); this.sqToneG.gain.value = 0;
    this.sqTone.connect(this.sqToneG).connect(this.sqG); this.sqTone.start();
    this.sqG.connect(this.fxBus); this.sqG.connect(this.verbSend);
  }

  /** Called every frame while driving. */
  update(s, dt) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const rpm = s.rpm || 900, thr = s.throttle || 0;
    const f0 = (rpm / 60) * 2;
    const on = s.engineOn === false ? 0 : 1;
    for (const o of this.oscs) o.o.frequency.setTargetAtTime(f0 * o.m, t, 0.012);
    const load = clamp(thr, 0, 1);
    this.setDrive(1.6 + load * 3.2);
    this.engFilter.frequency.setTargetAtTime(300 + rpm * 0.22 + load * 2600, t, 0.03);
    this.engPeak.frequency.setTargetAtTime(f0 * 2.2, t, 0.03);
    const lim = s.limiter > 0 ? 0.6 : 1;
    this.engGain.gain.setTargetAtTime(on * lim * (0.16 + load * 0.2 + (rpm / 8000) * 0.12), t, 0.025);
    this.roughG.gain.setTargetAtTime(0.1 + (1 - load) * 0.25, t, 0.05);
    this.intakeF.frequency.setTargetAtTime(500 + rpm * 0.35, t, 0.04);
    this.intakeG.gain.setTargetAtTime(on * load * (0.02 + rpm / 8000 * 0.05), t, 0.04);
    const boost = s.boost || 0;
    this.turbo.frequency.setTargetAtTime(2200 + boost * 6000 + rpm * 0.2, t, 0.05);
    this.turboG.gain.setTargetAtTime(on * boost * boost * 0.022, t, 0.06);
    // blow-off and crackles when the throttle snaps shut at high revs
    if (this.lastThr > 0.6 && thr < 0.2) {
      if (boost > 0.35) this.burst({ freq: 3200, q: 0.9, dur: 0.38, gain: 0.12 * boost, type: 'bandpass', bus: this.engBus });
      if (rpm > 4200) { this.popT = 0.7; }
    }
    this.lastThr = thr;
    this.popped = false;
    if (this.popT > 0) {
      this.popT -= dt;
      if (Math.random() < dt * 14) { this.burst({ freq: 700 + Math.random() * 900, q: 1.2, dur: 0.04 + Math.random() * 0.05, gain: 0.35, type: 'bandpass', bus: this.engBus }); this.popped = true; }
    }
    // tyres
    const sl = clamp((s.slip - 1.3) / 4, 0, 1) * clamp(s.speed / 6, 0, 1);
    const fr = clamp((s.slipF - 1.6) / 4, 0, 1) * clamp(s.speed / 8, 0, 1) * 0.6;
    const sq = Math.max(sl, fr);
    this.sqG.gain.setTargetAtTime(sq * 0.32, t, 0.05);
    this.sqToneG.gain.setTargetAtTime(sq * 0.05, t, 0.05);
    this.sq1.frequency.setTargetAtTime(820 + sq * 300 + s.speed * 3, t, 0.08);
    this.sqTone.frequency.setTargetAtTime(860 + sq * 260 + Math.sin(t * 7) * 30, t, 0.08);
    // road, wind, scrape
    const v = s.speed;
    this.roadF.frequency.setTargetAtTime(160 + v * 9, t, 0.1);
    this.roadG.gain.setTargetAtTime(clamp(v / 50, 0, 1) * 0.22, t, 0.1);
    this.windF.frequency.setTargetAtTime(500 + v * 14, t, 0.1);
    this.windG.gain.setTargetAtTime(clamp((v - 10) / 60, 0, 1) ** 2 * 0.18, t, 0.1);
    this.scrG.gain.setTargetAtTime(s.scrape ? clamp(s.scrape / 10, 0.15, 0.6) : 0, t, 0.03);
    // tunnel echo
    this.verbSend.gain.setTargetAtTime(s.tunnel ? 0.35 : 0.03, t, 0.3);
  }

  /** Quiet everything that belongs to the car (menus, pause). */
  silenceCar() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (const g of [this.engGain, this.intakeG, this.turboG, this.sqG, this.roadG, this.windG, this.scrG]) g.gain.setTargetAtTime(0, t, 0.05);
  }

  burst({ freq = 1000, q = 1, dur = 0.2, gain = 0.3, type = 'bandpass', bus = this.fxBus, attack = 0.002 } = {}) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.white;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(bus);
    if (bus !== this.musBus) g.connect(this.verbSend);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, to = null, bus = this.fxBus, delay = 0 } = {}) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }

  /** One-shot game sounds. */
  event(name, k = 1) {
    if (!this.ready) return;
    switch (name) {
      case 'impact':
        this.burst({ freq: 380, q: 0.6, dur: 0.25 + k * 0.05, gain: clamp(0.15 + k * 0.08, 0, 0.8), type: 'lowpass' });
        this.tone(130, 0.25, { to: 40, gain: clamp(0.2 + k * 0.08, 0, 0.7) });
        this.burst({ freq: 2800, q: 2, dur: 0.12, gain: clamp(k * 0.05, 0, 0.3) });
        break;
      case 'shift': this.burst({ freq: 1800, q: 4, dur: 0.05, gain: 0.08, bus: this.engBus }); break;
      case 'clutch': this.burst({ freq: 2400, q: 6, dur: 0.04, gain: 0.06, bus: this.engBus }); break;
      case 'kick': this.burst({ freq: 900, q: 1.5, dur: 0.1, gain: 0.18, bus: this.engBus }); break;
      case 'handbrake': this.burst({ freq: 3000, q: 8, dur: 0.06, gain: 0.08 }); this.burst({ freq: 2600, q: 8, dur: 0.05, gain: 0.06 }); break;
      case 'start':
        // starter motor, then catch
        for (let i = 0; i < 6; i++) this.burst({ freq: 260 + i * 10, q: 3, dur: 0.07, gain: 0.12, bus: this.engBus, attack: 0.01 });
        break;
      default: break;
    }
  }

  ui(name) {
    if (!this.ready) return;
    switch (name) {
      case 'tap': this.tone(1500, 0.05, { type: 'triangle', gain: 0.05 }); break;
      case 'back': this.tone(900, 0.06, { type: 'triangle', gain: 0.05 }); break;
      case 'beep': this.tone(660, 0.18, { type: 'square', gain: 0.07 }); break;
      case 'go': this.tone(1320, 0.45, { type: 'square', gain: 0.08 }); break;
      case 'bonus': this.tone(1046, 0.12, { gain: 0.08 }); this.tone(1568, 0.18, { gain: 0.07, delay: 0.06 }); break;
      case 'bank': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, { type: 'triangle', gain: 0.07, delay: i * 0.05 })); break;
      case 'lose': this.tone(440, 0.4, { type: 'sawtooth', gain: 0.06, to: 110 }); break;
      case 'lap': [784, 988, 1318].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', gain: 0.08, delay: i * 0.08 })); break;
      case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', gain: 0.08, delay: i * 0.09 })); break;
      default: break;
    }
  }

  // ------------------------------------------------------------ ambience per track
  setAmbient(id) {
    this.pendingAmb = id;
    if (!this.ready) return;
    if (this.amb) { const t = this.ctx.currentTime; this.amb.g.gain.setTargetAtTime(0, t, 0.3); const old = this.amb; setTimeout(() => old.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* already stopped */ } }), 1500); }
    const c = this.ctx;
    const g = c.createGain(); g.gain.value = 0; g.connect(this.fxBus);
    const nodes = [];
    const noiseBand = (freq, q, gain, brown = false, lfoRate = 0) => {
      const s = this.loopNoise(brown); nodes.push(s);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const gg = c.createGain(); gg.gain.value = gain;
      s.connect(f).connect(gg).connect(g);
      if (lfoRate) {
        const l = c.createOscillator(); l.frequency.value = lfoRate; const lg = c.createGain(); lg.gain.value = gain * 0.8;
        l.connect(lg).connect(gg.gain); l.start(); nodes.push(l);
      }
    };
    if (id === 'tokyo') { noiseBand(120, 0.7, 0.35, true); noiseBand(700, 0.6, 0.05, false, 0.11); noiseBand(2400, 2, 0.012, false, 0.07); }
    else if (id === 'touge') {
      noiseBand(380, 0.5, 0.06, false, 0.08); noiseBand(160, 0.7, 0.2, true);
      // crickets: pulsed high tone
      const o = c.createOscillator(); o.frequency.value = 4400; const og = c.createGain(); og.gain.value = 0;
      const p = c.createOscillator(); p.type = 'square'; p.frequency.value = 18; const pg = c.createGain(); pg.gain.value = 0.006;
      p.connect(pg).connect(og.gain); o.connect(og).connect(g); o.start(); p.start(); nodes.push(o, p);
    } else {
      noiseBand(70, 1, 0.4, true); noiseBand(3000, 1, 0.008, false, 0.05);
      const o = c.createOscillator(); o.frequency.value = 55; const og = c.createGain(); og.gain.value = 0.03; o.connect(og).connect(g); o.start(); nodes.push(o);
    }
    g.gain.setTargetAtTime(0.5, c.currentTime, 0.8);
    this.amb = { g, nodes };
  }

  // ------------------------------------------------------------ music: a slow synth loop
  setMusic(on) {
    this.wantMusic = on;
    if (!this.ready) return;
    if (on && !this.music) this.startMusic();
    if (this.music) this.music.g.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.6);
  }

  startMusic() {
    const c = this.ctx;
    const g = c.createGain(); g.gain.value = 0; g.connect(this.musBus);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 3; lp.connect(g);
    const delay = c.createDelay(); delay.delayTime.value = 0.375; const fb = c.createGain(); fb.gain.value = 0.35;
    delay.connect(fb).connect(delay); delay.connect(g);
    // chord progression (minor, night-drive feel)
    const chords = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]];
    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const bar = 2.4;
    let next = c.currentTime + 0.1, k = 0;
    const tick = () => {
      if (!this.music) return;
      while (next < c.currentTime + 1.2) {
        const ch = chords[k % chords.length];
        // pad
        for (const n of ch) for (const det of [-7, 7]) {
          const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = det;
          const e = c.createGain(); e.gain.setValueAtTime(0, next); e.gain.linearRampToValueAtTime(0.028, next + 0.6); e.gain.linearRampToValueAtTime(0, next + bar + 0.3);
          o.connect(e).connect(lp); o.start(next); o.stop(next + bar + 0.4);
        }
        // bass pulse
        for (let i = 0; i < 8; i++) {
          const tt = next + i * bar / 8;
          const o = c.createOscillator(); o.type = 'square'; o.frequency.value = midi(ch[0] - 24);
          const e = c.createGain(); e.gain.setValueAtTime(0.0, tt); e.gain.linearRampToValueAtTime(0.05, tt + 0.01); e.gain.exponentialRampToValueAtTime(0.001, tt + 0.25);
          o.connect(e).connect(lp); o.start(tt); o.stop(tt + 0.3);
        }
        // arpeggio
        for (let i = 0; i < 8; i++) {
          const tt = next + i * bar / 8;
          const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(ch[i % 3] + 12 + (i > 3 ? 12 : 0));
          const e = c.createGain(); e.gain.setValueAtTime(0, tt); e.gain.linearRampToValueAtTime(0.025, tt + 0.005); e.gain.exponentialRampToValueAtTime(0.001, tt + 0.22);
          o.connect(e); e.connect(lp); e.connect(delay); o.start(tt); o.stop(tt + 0.25);
        }
        next += bar; k++;
      }
      this.music.timer = setTimeout(tick, 400);
    };
    this.music = { g };
    tick();
  }

  suspend() { if (this.ready && this.ctx.state === 'running') this.ctx.suspend(); }
  resume() { if (this.ready && this.ctx.state === 'suspended') this.ctx.resume(); }
}
