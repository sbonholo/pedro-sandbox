// The score. Every sound is synthesised (Web Audio) and scheduled a quarter of a second ahead, one sixteenth note
// at a time. One number drives all of it, the intensity:
//   0  exploring: a slow pad, a low drone, a few bell notes
//   1  a fight: the tempo jumps, drums, a pulsing bass, a fast string figure
//   2  a hard fight (the Alpha, or a fight going badly): pounding kick, driven bass, brass hits, crashes, drum fills
//   3  the Colossus: a galloping bass, war drums and the theme on top
//   4  its last phase: faster again, the snare doubles, and the whole score lifts a tone
// It can sit anywhere in between, so the music climbs as a fight gets more dangerous and settles when it is won.

const semi = (n) => 146.832 * Math.pow(2, n / 12);            // n semitones above D3 (the score is in D minor)
// chords: b = bass note, t = the three notes of the chord
const CH = { Dm: { b: -12, t: [0, 3, 7] }, Bb: { b: -16, t: [-4, 0, 3] }, F: { b: -9, t: [3, 7, 10] }, C: { b: -14, t: [-2, 2, 5] }, Gm: { b: -7, t: [0, 5, 8] }, A: { b: -17, t: [-1, 2, 7] } };
// eight bars: the second four swap in a darker ending (G minor, then A major pulling hard back to D) once a fight is serious
const PROG = [['Dm', 'Bb', 'F', 'C'], ['Dm', 'Bb', 'Gm', 'A']];
// the theme: [sixteenth it starts on, note, length in sixteenths] for each of the eight bars
const LEAD = [
  [[0, 24, 6], [6, 27, 2], [8, 26, 4], [12, 24, 4]], [[0, 27, 6], [6, 29, 2], [8, 27, 4], [12, 24, 4]], [[0, 31, 6], [6, 29, 2], [8, 27, 4], [12, 31, 4]], [[0, 29, 8], [8, 26, 4], [12, 22, 4]],
  [[0, 24, 6], [6, 27, 2], [8, 31, 8]], [[0, 32, 6], [6, 31, 2], [8, 27, 8]], [[0, 29, 6], [6, 32, 2], [8, 31, 4], [12, 29, 4]], [[0, 26, 4], [4, 31, 4], [8, 35, 8]],
];
const OST = [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 2, 3, 2];   // the string figure: which chord note on each sixteenth (3 = the octave)
const ACC = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];   // 3 + 3 + 2: where the weight falls
const BPM = [96, 126, 136, 144, 154];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Score {
  // ctx: an AudioContext (or an OfflineAudioContext in tests). out: where the music goes. noise: a buffer of white noise.
  constructor(ctx, out, noise) {
    const c = (this.c = ctx); this.noise = noise; this.step = 0; this.next = 0; this.tr = 0; this.dark = false; this.rs = false; this.I = 0;
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const F = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
    // every layer meets here. Loudness is set by which layers play and how hard, not by a compressor: a fight really is louder than a walk
    this.sum = G(1, out);
    // a hall, made from a burst of fading noise
    const len = Math.floor(c.sampleRate * 1.5), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * t); d[i] = lp * Math.pow(1 - t, 2.4) * (i < 400 ? i / 400 : 1); } }
    this.hall = c.createConvolver(); this.hall.buffer = ir; this.hall.connect(G(0.55, this.sum)); this.send = G(1, this.hall);
    const bus = (v, pan, wet) => { const g = G(v); let o = g; if (pan && c.createStereoPanner) { o = c.createStereoPanner(); o.pan.value = pan; g.connect(o); } o.connect(this.sum); if (wet) o.connect(G(wet, this.send)); return g; };
    this.pad = bus(0.4, 0, 0.5); this.padF = F('lowpass', 700, 0.7, this.pad);
    this.drum = bus(0.9, 0, 0.07); this.snF = F('bandpass', 1900, 0.8, this.drum); this.hatF = F('highpass', 7600, 0.7, bus(0.9, 0.28, 0)); this.crF = F('highpass', 4200, 0.5, bus(0.8, -0.15, 0.3)); this.tomB = bus(0.9, 0.1, 0.22);
    // bass: pushed into a soft clipper for grit, then filtered
    this.bassF = F('lowpass', 420, 0.9, bus(0.9, 0, 0)); const ws = c.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) cv[i] = Math.tanh((i / 511.5 - 1) * 2.6); ws.curve = cv; ws.oversample = '2x'; this.bassOut = G(0.5, this.bassF); ws.connect(this.bassOut); this.bassIn = G(0.6, ws);
    this.ostF = F('lowpass', 1400, 1.4, bus(0.9, -0.3, 0.18)); this.stabF = F('lowpass', 2500, 0.8, bus(0.9, 0.22, 0.32));
    // the theme gets an echo as well as the hall
    const lb = bus(0.9, 0, 0.34); this.leadF = F('lowpass', 3600, 0.7, lb); const dl = c.createDelay(1); dl.delayTime.value = 0.31; const fb = G(0.27, dl); dl.connect(fb); lb.connect(G(0.3, dl)); dl.connect(G(0.6, this.sum));
    this.vib = c.createOscillator(); this.vib.frequency.value = 5.6; this.vibG = G(9); this.vib.connect(this.vibG); this.vib.start();   // a little vibrato on held notes (9 cents)
    this.fx = bus(0.9, 0, 0.4);
  }

  bpm(I) { const i = Math.min(3, Math.max(0, Math.floor(I))); return BPM[i] + (BPM[i + 1] - BPM[i]) * Math.min(1, Math.max(0, I - i)); }
  // Call every frame: now = the audio clock, I = intensity. Schedules everything due in the next quarter second.
  run(now, I, ahead = 0.3) {
    this.I = I; if (this.next < now) this.next = now + 0.05;
    const k = (p, v) => p.setTargetAtTime(v, now, 0.12);
    k(this.padF.frequency, 800 + I * 500); k(this.ostF.frequency, 1500 + I * 800); k(this.bassF.frequency, 420 + I * 230); k(this.stabF.frequency, 2100 + I * 500);
    const drive = 0.55 + Math.max(0, I - 1) * 0.55; k(this.bassIn.gain, drive); k(this.bassOut.gain, 0.62 / Math.sqrt(drive));
    while (this.next < now + ahead) {
      if (this.rs && !(this.step & 15)) { this.step = 0; this.rs = false; }     // after a big moment the eight-bar phrase starts again from the top
      this.stepAt(this.step, this.next, I); this.next += 60 / this.bpm(I) / 4; this.step++;
    }
  }

  // ---- instruments
  env(g, t, peak, a, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  osc(to, type, f, t, dur, peak, a = 0.004, det = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; this.env(g, t, peak, a, dur); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.03); return o; }
  // a held note: fades in, holds, lets go
  hold(to, type, f, t, dur, peak, a, r, det = 0) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, Math.max(t + a, t + dur - r)); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.03); return o; }
  hiss(to, t, dur, peak, a = 0.002) { const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.noise; s.loop = true; this.env(g, t, peak, a, dur); s.connect(g); g.connect(to); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03); }
  drop(to, f0, f1, t, sweep, dur, peak, type = 'sine') { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sweep); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.03); }
  kick(t, g) { this.drop(this.drum, 170, 44, t, 0.11, 0.3, g); this.hiss(this.snF, t, 0.02, g * 0.25); }
  snare(t, g) { this.hiss(this.snF, t, 0.19, g); this.hiss(this.hatF, t, 0.09, g * 0.35); this.drop(this.drum, 215, 150, t, 0.07, 0.11, g * 0.8, 'triangle'); }
  hat(t, g, open) { this.hiss(this.hatF, t, open ? 0.2 : 0.035, g); }
  taiko(t, g) { this.drop(this.tomB, 98, 46, t, 0.2, 0.42, g); this.hiss(this.snF, t, 0.05, g * 0.18); }
  tom(t, g, f) { this.drop(this.tomB, f, f * 0.6, t, 0.16, 0.26, g); }
  crash(t, g) { this.hiss(this.crF, t, 1.5, g, 0.004); this.hiss(this.hatF, t, 0.6, g * 0.5); }
  boom(t, g) { this.drop(this.fx, 120, 32, t, 0.5, 1.1, g); this.hiss(this.snF, t, 0.3, g * 0.3); }
  bass(f, t, dur, g) { this.osc(this.bassIn, 'sawtooth', f, t, dur, g, 0.005); this.osc(this.bassF, 'sine', f, t, dur, g * 0.5, 0.006); }
  pluck(f, t, dur, g) { this.osc(this.ostF, 'sawtooth', f, t, dur, g, 0.004); }
  stab(f, t, dur, g) { this.osc(this.stabF, 'sawtooth', f, t, dur, g, 0.008, 7); this.osc(this.stabF, 'sawtooth', f, t, dur, g, 0.008, -7); }
  bell(f, t, dur, g) { this.osc(this.fx, 'sine', f, t, dur, g, 0.004); this.osc(this.fx, 'sine', f * 2.01, t, dur * 0.5, g * 0.3, 0.004); }
  lead(f, t, dur, g, thick) {
    for (const d of [5, -5]) { const o = this.hold(this.leadF, 'sawtooth', f, t, dur, g, 0.03, 0.07, d); this.vibG.connect(o.detune); o.onended = () => { try { this.vibG.disconnect(o.detune); } catch (e) { /* already gone */ } }; }
    this.hold(this.leadF, 'square', f / 2, t, dur, g * 0.45, 0.03, 0.07); if (thick) this.hold(this.leadF, 'sawtooth', f / 2, t, dur, g * 0.7, 0.03, 0.07, 3);
  }
  // the long low brass blast of a film trailer
  braam(t, f, dur, g) { const c = this.c, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(160, t); lp.frequency.exponentialRampToValueAtTime(1500, t + 0.22); lp.frequency.exponentialRampToValueAtTime(260, t + dur); lp.connect(this.fx); [[1, 0], [1, 9], [1, -9], [2, 4], [0.5, 0]].forEach(([m, d]) => this.hold(lp, 'sawtooth', f * m, t, dur, g, 0.05, dur * 0.7, d)); }

  // ---- one-off moments
  sting(kind, t) {
    const f = (n) => semi(n + this.tr); if (kind === 'start' || kind === 'phase') this.rs = true;
    if (kind === 'start') { this.boom(t, 0.7); this.crash(t, 0.13); for (const n of [-12, -5, 1]) this.stab(f(n), t, 0.55, 0.06); }                                    // D, A and a clashing E flat: danger
    else if (kind === 'phase') { this.boom(t, 0.9); this.crash(t, 0.18); this.braam(t, f(-12), 1.7, 0.085); this.taiko(t + 0.2, 0.5); this.taiko(t + 0.4, 0.6); }
    else if (kind === 'clear') { [24, 26, 31, 36].forEach((n, i) => this.bell(f(n), t + i * 0.1, 1.8, 0.07)); for (const n of [0, 7, 14]) this.hold(this.padF, 'sawtooth', f(n), t, 2.6, 0.05, 0.5, 1.6); }   // D, E, A, D rising: the weight lifts
    else if (kind === 'ult') { [0, 3, 7, 12, 15, 19, 24].forEach((n, i) => this.osc(this.leadF, 'sawtooth', f(n + 12), t + i * 0.055, 0.3, 0.06, 0.004)); this.crash(t + 0.38, 0.16); this.boom(t + 0.38, 0.5); }
  }

  // ---- the arrangement: what plays on sixteenth number st, at time t, at intensity I
  stepAt(st, t, I) {
    const k = st & 15, bar = (st >> 4) & 7, s16 = 60 / this.bpm(I) / 4, beat = (k & 3) === 0, acc = ACC[k];
    if (k === 0 && (bar & 3) === 0) this.tr = I >= 3.75 ? 2 : 0;       // the last phase of a boss lifts everything a tone
    if (k === 0 && bar === 0) this.dark = I >= 1.5;
    const ch = CH[PROG[bar >= 4 && this.dark ? 1 : 0][bar & 3]], tr = this.tr, f = (n) => semi(n + tr), last = (bar & 3) === 3;

    // pad and drone, always; a few bell notes while it is calm
    if (k === 0) {
      const len = s16 * 16;
      for (const n of ch.t) for (const d of [-5, 5]) this.hold(this.padF, 'sawtooth', f(n), t, len + 0.6, 0.05, Math.min(0.9, len * 0.4), 0.6, d);
      if (I >= 2.8) for (const n of ch.t) this.hold(this.padF, 'sawtooth', f(n + 12), t, len + 0.4, 0.022 * sm(2.8, 3.4, I), 0.3, 0.4, 4);
      this.hold(this.pad, 'sine', f(ch.b), t, len, 0.10, 0.02, len * 0.6);
    }
    if ((k === 6 || k === 12) && I < 1.4) this.osc(this.pad, 'sine', f(ch.t[(st >> 2) % 3] + 24), t, 1.2, 0.03 * (1 - sm(0.8, 1.4, I)));

    // drums
    if (I > 0.3) {
      const dg = sm(0.3, 0.9, I), four = I >= 1.5, dbl = I >= 3.75;
      if (four ? beat || (I >= 3.25 && (k === 7 || k === 15)) : k === 0 || k === 8 || (k === 10 && (bar & 1))) this.kick(t, (0.5 + 0.03 * I) * dg * (beat ? 1 : 0.75));
      if (dbl ? (k & 3) === 2 : k === 4 || k === 12) this.snare(t, (0.32 + 0.03 * I) * dg); else if (I >= 3 && (k === 7 || k === 9)) this.hiss(this.snF, t, 0.07, 0.07);
      if (I >= 1.5 || !(k & 1)) this.hat(t, ((k & 3) === 2 ? 0.13 : k & 1 ? 0.055 : 0.085) * dg, I >= 2 && k === 14);
      if (I >= 2 && acc && !beat && (I >= 3 || !(bar & 1))) this.taiko(t, 0.3 * sm(2, 2.6, I));
      if (k === 0 && I >= 1.5 && ((bar & 3) === 0 || (I >= 3.5 && !(bar & 1)))) this.crash(t, 0.1 + 0.012 * I);
      if (last && I >= 2 && k >= 12) this.tom(t, 0.4, [190, 160, 128, 100][k - 12]);                        // a fill into the next phrase
      if (bar === 7 && I >= 3 && k >= 8 && !(dbl && (k & 3) === 2)) this.hiss(this.snF, t, 0.08, 0.06 + (k - 8) * 0.022);   // a snare roll under the last bar
    }
    // bass: eighth notes in a fight, sixteenths with octave jumps in a hard one, a gallop for the boss
    if (I > 0.2) {
      const bg = sm(0.2, 0.8, I) * 0.19;
      if (I < 1.5) { if (!(k & 1)) this.bass(f(ch.b + (k === 14 ? 7 : 0)), t, s16 * 1.7, bg); }
      else if (I < 2.5) this.bass(f(ch.b + (acc && !beat ? 12 : 0)), t, s16 * 0.92, bg * (acc ? 1 : 0.8));
      else if ((k & 3) !== 1) this.bass(f(ch.b + (k === 14 ? 12 : 0)), t, s16 * (beat ? 1.8 : 0.9), bg * (beat ? 1.05 : 0.85));
    }
    // the string figure: fast, quiet, with the 3 + 3 + 2 weight; it gallops with the bass for the boss and gains an octave
    if (I > 0.6 && (I < 2.5 || (k & 3) !== 1)) {
      const og = sm(0.6, 1.3, I) * 0.12, n = (OST[k] === 3 ? ch.t[0] + 12 : ch.t[OST[k]]) + 12;
      this.pluck(f(n), t, s16 * 0.85, og * (acc ? 1.35 : 0.9)); if (I >= 3) this.pluck(f(n + 12), t, s16 * 0.7, og * 0.5 * (acc ? 1.3 : 0.8));
    }
    // brass hits on the weight of the bar
    if (I >= 1.75) {
      const hit = I < 2.5 ? (bar & 1 ? k === 0 : k === 0 || k === 3 || k === 6) : k === 0 || (k === 6 && !(bar & 1)) || (last && (k === 8 || k === 11 || k === 14));
      if (hit) { const sg = sm(1.75, 2.2, I) * 0.07, d = k === 0 ? s16 * 3 : s16 * 1.6; for (const n of ch.t) this.stab(f(n + 12), t, d, sg); this.stab(f(ch.b + 12), t, d, sg * 1.2); }
    }
    // the theme, for the boss
    if (I >= 2.5) for (const [at, n, len] of LEAD[this.dark ? bar : bar & 3]) if (at === k) this.lead(f(n), t, len * s16 * 0.96, 0.095 * sm(2.5, 3, I), I >= 3.4);
  }
}
