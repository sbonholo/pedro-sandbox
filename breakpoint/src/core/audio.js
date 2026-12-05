// All sound is made in code with Web Audio: no audio files. Effects can be placed in the world (they come from
// the right direction and fade with distance), there is a background bed per arena, and the music is a small
// sequencer whose layers come in as the match gets tense.
const SCALES = {
  vertical: { root: 50, steps: [0, 2, 3, 5, 7, 8, 10] },   // D minor
  industrial: { root: 52, steps: [0, 1, 3, 5, 7, 8, 10] }, // E phrygian
  skyline: { root: 48, steps: [0, 2, 4, 6, 7, 9, 11] },    // C lydian
  aqua: { root: 45, steps: [0, 2, 3, 5, 7, 9, 10] },       // A dorian
  menu: { root: 50, steps: [0, 2, 3, 5, 7, 8, 10] },
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class GameAudio {
  constructor() { this.ctx = null; this.on = true; this.musicOn = true; this.vol = 0.8; this.mvol = 0.6; this.intensity = 0; this.theme = 'menu'; this.step = 0; this.nextT = 0; this.timer = null; this.playing = false; this.bed = null; this.lastStep = 0; this.rateK = 1; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 5;
    this.master.connect(this.comp); this.comp.connect(c.destination);
    this.sfx = c.createGain(); this.mus = c.createGain(); this.amb = c.createGain(); this.sfx.connect(this.master); this.mus.connect(this.master); this.amb.connect(this.master);
    this.musF = c.createBiquadFilter(); this.musF.type = 'lowpass'; this.musF.frequency.value = 900; this.musF.connect(this.mus);
    const n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    this.apply();
    if (this.wantMusic) this.startMusic(this.theme);
    if (this.wantBed) this.setBed(this.wantBed);
  }
  apply() { if (!this.ctx) return; const t = this.ctx.currentTime; this.sfx.gain.setTargetAtTime(this.on ? this.vol : 0, t, 0.03); this.amb.gain.setTargetAtTime(this.on ? this.vol * 0.55 : 0, t, 0.1); this.mus.gain.setTargetAtTime(this.musicOn ? this.mvol * 0.5 : 0, t, 0.1); }
  setOptions(on, music, vol, mvol) { this.on = on; this.musicOn = music; this.vol = vol; this.mvol = mvol; this.apply(); }
  setPaused(p) { if (!this.ctx) return; if (p) this.ctx.suspend(); else this.ctx.resume(); }
  listener(px, py, pz, fx, fy, fz) {
    if (!this.ctx) return; const l = this.ctx.listener;
    if (l.positionX) { l.positionX.value = px; l.positionY.value = py; l.positionZ.value = pz; l.forwardX.value = fx; l.forwardY.value = fy; l.forwardZ.value = fz; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; } else { l.setPosition(px, py, pz); l.setOrientation(fx, fy, fz, 0, 1, 0); }
  }
  // where: null for a sound in your head (menus, your own actions), or [x, y, z] in the world
  out(where) {
    const c = this.ctx; if (!where) return this.sfx;
    const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 5; p.maxDistance = 90; p.rolloffFactor = 1.3;
    if (p.positionX) { p.positionX.value = where[0]; p.positionY.value = where[1]; p.positionZ.value = where[2]; } else p.setPosition(where[0], where[1], where[2]);
    p.connect(this.sfx); return p;
  }
  tone(dest, type, f0, f1, dur, gain, t0 = 0, curve = 'exp') {
    const c = this.ctx, t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.012, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss(dest, type, f0, f1, q, dur, gain, t0 = 0, attack = 0.008) {
    const c = this.ctx, t = c.currentTime + t0, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  // name, where (null or [x, y, z]), k = strength or variant
  play(name, where = null, k = 1) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const d = this.out(where), r = () => 0.85 + Math.random() * 0.3, T = (...a) => this.tone(d, ...a), N = (...a) => this.hiss(d, ...a);
    switch (name) {
      case 'step': N('bandpass', 260 * r() * (k > 1 ? 1.6 : 1), 180, 1.2, 0.06, 0.13 * Math.min(1, k)); if (k > 1) T('sine', 1100 * r(), 900, 0.05, 0.02); break;
      case 'jump': T('sine', 240 * r(), 520, 0.11, 0.2); N('highpass', 1200, 3000, 0.7, 0.08, 0.05); break;
      case 'djump': T('triangle', 420, 980, 0.14, 0.2); T('sine', 840, 1560, 0.12, 0.08, 0.03); N('highpass', 2500, 6000, 0.7, 0.12, 0.05); break;
      case 'land': T('sine', 110 * r(), 48, 0.14, 0.32 * Math.min(1.4, k)); N('lowpass', 900, 200, 0.7, 0.09, 0.16 * Math.min(1.4, k)); break;
      case 'slide': N('bandpass', 900, 380, 0.9, 0.5, 0.2, 0, 0.03); break;
      case 'mantle': N('lowpass', 500, 300, 0.7, 0.07, 0.2); N('lowpass', 600, 300, 0.7, 0.07, 0.16, 0.14); break;
      case 'hit': T('sine', 160, 55, 0.2, 0.5); N('bandpass', 1400, 500, 0.8, 0.14, 0.35); T('square', 320, 90, 0.08, 0.1); break;
      case 'warn': T('square', 880, 880, 0.07, 0.07); T('square', 880, 880, 0.07, 0.07, 0.13); break;
      case 'drop': N('lowpass', 420, 70, 0.8, 0.55, 0.5 * k); T('sine', 90, 36, 0.4, 0.4 * k); N('bandpass', 2400, 900, 2, 0.08, 0.18 * k); break;
      case 'rise': N('bandpass', 300, 1100, 1, 0.4, 0.12, 0, 0.1); break;
      case 'crack': T('triangle', 2400 * r(), 1500, 0.06, 0.12); T('triangle', 3300 * r(), 2100, 0.05, 0.08, 0.02); N('highpass', 4000, 7000, 0.7, 0.07, 0.1); break;
      case 'impact': T('sine', 130, 30, 0.5, 0.75); N('lowpass', 1600, 100, 0.7, 0.45, 0.6); break;
      case 'slam': for (const f of [212, 331, 547, 823]) T('sine', f * r(), f * 0.97, 0.5, 0.11); T('sine', 85, 34, 0.35, 0.7); N('bandpass', 2000, 600, 1, 0.12, 0.35); break;
      case 'steam': N('highpass', 2600, 1500, 0.8, 1.0, 0.3, 0, 0.05); break;
      case 'geyser': N('bandpass', 700, 1500, 0.8, 1.0, 0.36, 0, 0.06); N('lowpass', 300, 150, 0.7, 0.8, 0.22); break;
      case 'splash': N('bandpass', 1300, 500, 0.7, 0.45, 0.4, 0, 0.01); N('highpass', 3500, 5000, 0.7, 0.25, 0.14, 0.03); break;
      case 'whoosh': N('bandpass', 380, 900, 1.3, 0.34, 0.16 * k, 0, 0.12); break;
      case 'arm': T('sawtooth', 110, 220, 0.5, 0.08); N('bandpass', 800, 1600, 2, 0.4, 0.1); break;
      case 'burst': N('bandpass', 500, 2600, 1.2, 0.4, 0.26, 0, 0.05); T('sawtooth', 160, 480, 0.3, 0.07); break;
      case 'shield': for (const [f, t] of [[523, 0], [659, 0.04], [784, 0.08], [1047, 0.12]]) T('sine', f, f, 0.5, 0.09, t); break;
      case 'blink': T('sawtooth', 1800, 200, 0.14, 0.14); T('sine', 300, 1500, 0.1, 0.12, 0.1); N('highpass', 3000, 8000, 0.7, 0.14, 0.12); break;
      case 'focus': T('sine', 420, 70, 0.7, 0.3); N('lowpass', 2400, 200, 1, 0.7, 0.18); break;
      case 'out': T('triangle', 520, 130, 0.35, 0.16 * k); break;
      case 'outMe': for (const [f, t] of [[392, 0], [330, 0.16], [262, 0.32], [196, 0.5]]) T('triangle', f, f * 0.97, 0.3, 0.2, t); break;
      case 'checkpoint': T('sine', 784, 784, 0.12, 0.16); T('sine', 1175, 1175, 0.22, 0.16, 0.1); break;
      case 'count': T('square', 440, 440, 0.12, 0.12); T('sine', 440, 440, 0.2, 0.2); break;
      case 'go': T('square', 880, 880, 0.3, 0.12); T('sine', 880, 1320, 0.4, 0.25); N('highpass', 3000, 6000, 0.7, 0.3, 0.1); break;
      case 'click': T('sine', 660, 520, 0.05, 0.12); break;
      case 'tab': T('sine', 520, 660, 0.06, 0.1); break;
      case 'equip': T('triangle', 520, 780, 0.09, 0.14); T('triangle', 780, 1040, 0.12, 0.12, 0.07); break;
      case 'deny': T('square', 180, 140, 0.14, 0.1); break;
      case 'level': for (const [f, t] of [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32], [1319, 0.46]]) { T('triangle', f, f, 0.34, 0.16, t); T('sine', f * 2, f * 2, 0.3, 0.05, t); } break;
      case 'alert': T('sawtooth', 300, 600, 0.22, 0.09); T('sawtooth', 300, 600, 0.22, 0.09, 0.26); break;
      case 'final': T('sawtooth', 110, 55, 0.9, 0.2); N('lowpass', 800, 100, 1, 0.9, 0.25); break;
      case 'wind': N('bandpass', 300, 700, 0.6, 4.8, 0.3, 0, 1.2); N('highpass', 1800, 2600, 0.5, 4.5, 0.08, 0, 1.5); break;
      case 'surge': N('lowpass', 250, 900, 0.7, 3.5, 0.35, 0, 1.6); break;
      case 'win': for (const [f, t, l] of [[523, 0, 0.18], [523, 0.18, 0.09], [523, 0.27, 0.09], [659, 0.36, 0.3], [784, 0.66, 0.3], [1047, 0.96, 0.9]]) { T('triangle', f, f, l + 0.1, 0.2, t); T('sawtooth', f / 2, f / 2, l + 0.1, 0.06, t); } break;
      case 'lose': for (const [f, t] of [[330, 0], [294, 0.22], [262, 0.44], [196, 0.7]]) T('triangle', f, f, 0.42, 0.16, t); break;
      case 'xp': T('sine', 900 + k * 60, 1300 + k * 60, 0.06, 0.07); break;
    }
  }
  // ---- background bed per arena: filtered noise plus a low drone
  setBed(theme) {
    this.wantBed = theme; if (!this.ctx) return;
    if (this.bed) { const b = this.bed; b.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.3); setTimeout(() => { try { b.s.stop(); b.o.stop(); b.o2.stop(); } catch (e) { /* already stopped */ } }, 1500); this.bed = null; }
    if (!theme) return;
    const c = this.ctx, P = { vertical: [180, 0.7, 55, 0.05, 0.22], industrial: [120, 0.6, 43, 0.09, 0.3], skyline: [520, 0.5, 98, 0.02, 0.32], aqua: [260, 1.2, 62, 0.06, 0.26], menu: [200, 0.6, 55, 0.03, 0.12] }[theme] || [200, 0.7, 55, 0.04, 0.2];
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), og = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = P[0]; f.Q.value = P[1];
    o.type = 'sine'; o.frequency.value = P[2]; o2.type = 'sine'; o2.frequency.value = P[2] * 1.503; og.gain.value = P[3];
    lfo.frequency.value = 0.13; lg.gain.value = P[0] * 0.35; lfo.connect(lg); lg.connect(f.frequency);
    g.gain.value = 0.0001; g.gain.setTargetAtTime(P[4], c.currentTime, 0.8);
    s.connect(f); f.connect(g); o.connect(og); o2.connect(og); og.connect(g); g.connect(this.amb); s.start(); o.start(); o2.start(); lfo.start();
    this.bed = { s, o, o2, g };
  }
  // ---- music
  startMusic(theme) {
    this.theme = theme; this.wantMusic = true; if (!this.ctx || this.playing) return;
    this.playing = true; this.step = 0; this.nextT = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 40);
  }
  stopMusic() { this.wantMusic = false; this.playing = false; clearInterval(this.timer); }
  setIntensity(x) { this.intensity = x; if (this.ctx) this.musF.frequency.setTargetAtTime(500 + x * x * 6500, this.ctx.currentTime, 0.4); }
  note(type, midi, t, dur, gain, det = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = hz(midi); o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.musF); o.start(t); o.stop(t + dur + 0.03);
  }
  drum(kind, t, gain) {
    const c = this.ctx;
    if (kind === 'kick') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + 0.25); } else {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800; const d = kind === 'hat' ? 0.04 : 0.13;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(this.mus); s.start(t, Math.random()); s.stop(t + d + 0.02);
    }
  }
  schedule() {
    const c = this.ctx; if (!c || !this.playing || c.state !== 'running') return;
    const S = SCALES[this.theme] || SCALES.menu, x = this.intensity, bpm = this.theme === 'menu' ? 96 : 116 + x * 22, sp = 60 / bpm / 4;
    const deg = (d) => S.root + S.steps[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    while (this.nextT < c.currentTime + 0.12) {
      const s = this.step, t = this.nextT, bar = Math.floor(s / 16), b = s % 16, chord = [0, 5, 3, 4][bar % 4];
      if (b === 0) for (const d of [0, 2, 4]) { this.note('sawtooth', deg(chord + d) + 12, t, sp * 15, 0.035, -6); this.note('sawtooth', deg(chord + d) + 12, t, sp * 15, 0.035, 7); }
      if (this.theme === 'menu') { if (b % 4 === 0) this.note('triangle', deg(chord + [0, 2, 4, 7][(b / 4) % 4]) + 24, t, sp * 5, 0.07); } else {
        if (b % 4 === 0 && x > 0.08) this.drum('kick', t, 0.5 + x * 0.25);
        if (x > 0.3 && (b % 4 === 2 || (x > 0.7 && b % 2 === 1))) this.drum('hat', t, 0.07 + x * 0.06);
        if (x > 0.5 && (b === 4 || b === 12)) this.drum('snare', t, 0.16 + x * 0.1);
        if (x > 0.2 && [0, 3, 6, 8, 11, 14].includes(b)) this.note('sawtooth', deg(chord) - 12, t, sp * 2.2, 0.16);
        if (x > 0.45) this.note('square', deg(chord + [0, 2, 4, 7, 4, 2, 9, 7][(s + (bar % 2) * 3) % 8]) + 24, t, sp * 1.4, 0.035 + x * 0.03);
        if (x > 0.85 && b % 8 === 0) this.note('sawtooth', deg(chord + 4) + 36, t, sp * 6, 0.03);
      }
      this.step++; this.nextT += sp;
    }
  }
}
