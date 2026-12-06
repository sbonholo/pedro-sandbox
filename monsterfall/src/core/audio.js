// All sound is synthesised in code (Web Audio): effects, monster voices, ambience and a score that
// thickens when a fight starts and again for boss battles. Nothing is downloaded.
const N = (a) => a;   // readability marker for note tables

// Each effect is a list of layers.  n = filtered noise, o = oscillator.  f: [start Hz, end Hz], d: seconds, g: gain, a: attack.
const FX = {
  swing: [['n', { f: [700, 3200], q: 1.4, d: 0.2, g: 0.5, a: 0.04 }], ['o', { t: 'sine', f: [520, 190], d: 0.16, g: 0.12 }]],
  swingHeavy: [['n', { f: [300, 2200], q: 1.0, d: 0.34, g: 0.7, a: 0.08 }], ['o', { t: 'triangle', f: [330, 90], d: 0.3, g: 0.2 }]],
  hit: [['n', { f: [3800, 900], q: 0.8, d: 0.11, g: 0.7 }], ['o', { t: 'square', f: [240, 70], d: 0.12, g: 0.3 }], ['o', { t: 'sine', f: [1900, 1300], d: 0.18, g: 0.10 }]],
  hitHeavy: [['n', { f: [3000, 500], q: 0.7, d: 0.2, g: 0.9 }], ['o', { t: 'sine', f: [150, 42], d: 0.3, g: 0.8 }], ['o', { t: 'sine', f: [2400, 1500], d: 0.3, g: 0.12 }]],
  impact: [['n', { f: [2600, 700], q: 1, d: 0.08, g: 0.45 }], ['o', { t: 'triangle', f: [420, 140], d: 0.08, g: 0.2 }]],
  clang: [['o', { t: 'square', f: [1250, 1180], d: 0.22, g: 0.14 }], ['o', { t: 'sine', f: [2970, 2800], d: 0.3, g: 0.12 }], ['n', { f: [5000, 3000], q: 2, d: 0.05, g: 0.3 }]],
  slam: [['o', { t: 'sine', f: [120, 30], d: 0.6, g: 1.0 }], ['n', { f: [900, 120], q: 0.6, d: 0.5, g: 0.8 }]],
  boom: [['o', { t: 'sine', f: [160, 28], d: 0.8, g: 1.0 }], ['n', { f: [2400, 90], q: 0.5, d: 0.7, g: 0.9 }]],
  blastHit: [['o', { t: 'sine', f: [300, 40], d: 0.5, g: 0.8 }], ['n', { f: [4000, 300], q: 0.6, d: 0.45, g: 0.6 }], ['o', { t: 'sawtooth', f: [900, 200], d: 0.25, g: 0.12 }]],
  blast: [['o', { t: 'sawtooth', f: [220, 880], d: 0.18, g: 0.25 }], ['n', { f: [800, 5000], q: 1, d: 0.25, g: 0.4 }], ['o', { t: 'sine', f: [140, 60], d: 0.3, g: 0.5 }]],
  charge: [['o', { t: 'sawtooth', f: [110, 520], d: 0.4, g: 0.16, a: 0.2 }], ['n', { f: [400, 3000], q: 3, d: 0.4, g: 0.2, a: 0.25 }]],
  chargeReady: [['o', { t: 'sine', f: [880, 1320], d: 0.2, g: 0.2 }], ['o', { t: 'sine', f: [1760, 1760], d: 0.3, g: 0.08 }]],
  wave: [['n', { f: [300, 4200], q: 0.9, d: 0.5, g: 0.6, a: 0.05 }], ['o', { t: 'sawtooth', f: [660, 110], d: 0.5, g: 0.2 }]],
  dash: [['n', { f: [1500, 6000], q: 1.2, d: 0.25, g: 0.5, a: 0.02 }], ['o', { t: 'sine', f: [300, 900], d: 0.2, g: 0.15 }]],
  dodge: [['n', { f: [500, 1600], q: 0.8, d: 0.22, g: 0.35, a: 0.05 }]],
  jump: [['n', { f: [400, 1200], q: 1, d: 0.12, g: 0.2 }]], land: [['o', { t: 'sine', f: [110, 50], d: 0.14, g: 0.5 }], ['n', { f: [700, 200], q: 0.7, d: 0.1, g: 0.3 }]],
  step: [['n', { f: [900, 300], q: 0.9, d: 0.055, g: 0.22 }], ['o', { t: 'sine', f: [95, 60], d: 0.05, g: 0.2 }]],
  slide: [['n', { f: [2500, 900], q: 0.8, d: 0.6, g: 0.35, a: 0.05 }]],
  hurt: [['o', { t: 'sawtooth', f: [260, 90], d: 0.22, g: 0.35 }], ['n', { f: [1800, 400], q: 0.8, d: 0.15, g: 0.5 }]],
  perfect: [['o', { t: 'sine', f: [660, 1320], d: 0.25, g: 0.3 }], ['o', { t: 'sine', f: [990, 1980], d: 0.4, g: 0.18 }]],
  shield: [['o', { t: 'sine', f: [220, 660], d: 0.35, g: 0.3, a: 0.1 }], ['n', { f: [2000, 6000], q: 4, d: 0.3, g: 0.2 }]], shieldHit: [['o', { t: 'sine', f: [900, 500], d: 0.2, g: 0.3 }], ['n', { f: [5000, 2000], q: 3, d: 0.1, g: 0.3 }]],
  ult: [['o', { t: 'sawtooth', f: [55, 440], d: 0.9, g: 0.35, a: 0.4 }], ['n', { f: [200, 8000], q: 0.8, d: 1.0, g: 0.6, a: 0.6 }], ['o', { t: 'sine', f: [880, 1760], d: 1.2, g: 0.2, a: 0.5 }]],
  ultEnd: [['o', { t: 'sine', f: [880, 220], d: 0.5, g: 0.2 }]], deny: [['o', { t: 'square', f: [160, 120], d: 0.1, g: 0.14 }]],
  swap: [['n', { f: [3000, 1200], q: 2, d: 0.06, g: 0.3 }], ['o', { t: 'square', f: [700, 420], d: 0.05, g: 0.08 }]], ui: [['o', { t: 'sine', f: [880, 1100], d: 0.06, g: 0.14 }]], uiBack: [['o', { t: 'sine', f: [700, 520], d: 0.07, g: 0.12 }]], uiGo: [['o', { t: 'sine', f: [520, 1040], d: 0.16, g: 0.2 }], ['o', { t: 'triangle', f: [260, 260], d: 0.25, g: 0.12 }]],
  dry: [['o', { t: 'square', f: [1500, 1200], d: 0.03, g: 0.12 }]], reload: [['n', { f: [2600, 1800], q: 3, d: 0.05, g: 0.4 }], ['o', { t: 'square', f: [300, 180], d: 0.06, g: 0.1, at: 0.22 }], ['n', { f: [1500, 3200], q: 3, d: 0.06, g: 0.4, at: 0.5 }]], reloadEnd: [['o', { t: 'sine', f: [500, 1000], d: 0.08, g: 0.14 }], ['n', { f: [3500, 2500], q: 3, d: 0.04, g: 0.35 }]],
  gun_rifle: [['o', { t: 'sawtooth', f: [900, 180], d: 0.11, g: 0.26 }], ['n', { f: [5000, 1200], q: 0.8, d: 0.09, g: 0.5 }], ['o', { t: 'sine', f: [140, 60], d: 0.08, g: 0.4 }]],
  gun_blaster: [['o', { t: 'square', f: [1500, 600], d: 0.05, g: 0.14 }], ['n', { f: [6000, 2500], q: 1, d: 0.045, g: 0.35 }]],
  gun_cannon: [['o', { t: 'sine', f: [200, 34], d: 0.6, g: 1.0 }], ['o', { t: 'sawtooth', f: [500, 60], d: 0.4, g: 0.3 }], ['n', { f: [3000, 200], q: 0.6, d: 0.5, g: 0.7 }]],
  gun_launcher: [['o', { t: 'sine', f: [260, 70], d: 0.2, g: 0.8 }], ['n', { f: [900, 300], q: 1.5, d: 0.16, g: 0.6 }]],
  gun_sniper: [['n', { f: [8000, 600], q: 0.6, d: 0.35, g: 0.9 }], ['o', { t: 'sawtooth', f: [2200, 120], d: 0.25, g: 0.3 }], ['o', { t: 'sine', f: [110, 40], d: 0.35, g: 0.7 }]],
  spawn: [['o', { t: 'sawtooth', f: [60, 240], d: 0.6, g: 0.25, a: 0.3 }], ['n', { f: [200, 2400], q: 2, d: 0.6, g: 0.4, a: 0.4 }]],
  shadowHiss: [['n', { f: [5200, 2600], q: 3, d: 0.45, g: 0.5, a: 0.1 }]], shadowLunge: [['n', { f: [900, 4500], q: 1.5, d: 0.25, g: 0.5 }], ['o', { t: 'sawtooth', f: [500, 240], d: 0.25, g: 0.14, v: 30 }]], shadowHop: [['n', { f: [2000, 800], q: 1, d: 0.12, g: 0.3 }]],
  shadowHurt: [['o', { t: 'sawtooth', f: [700, 280], d: 0.25, g: 0.22, v: 45 }], ['n', { f: [3000, 1200], q: 2, d: 0.2, g: 0.3 }]], shadowDie: [['o', { t: 'sawtooth', f: [600, 80], d: 0.7, g: 0.25, v: 40 }], ['n', { f: [4000, 300], q: 1, d: 0.7, g: 0.35 }]],
  bruteGrunt: [['o', { t: 'sawtooth', f: [95, 60], d: 0.35, g: 0.5, v: 22 }]], bruteRoar: [['o', { t: 'sawtooth', f: [70, 130], d: 1.0, g: 0.6, v: 18, a: 0.15 }], ['n', { f: [300, 900], q: 1.2, d: 1.0, g: 0.5, a: 0.2 }]], bruteSwing: [['n', { f: [200, 1400], q: 0.8, d: 0.35, g: 0.7, a: 0.1 }]], bruteStep: [['o', { t: 'sine', f: [70, 34], d: 0.22, g: 0.8 }], ['n', { f: [400, 100], q: 0.7, d: 0.18, g: 0.4 }]],
  bruteHurt: [['o', { t: 'sawtooth', f: [140, 60], d: 0.6, g: 0.5, v: 25 }]], bruteDie: [['o', { t: 'sawtooth', f: [120, 30], d: 1.4, g: 0.6, v: 16 }], ['n', { f: [600, 80], q: 0.7, d: 1.4, g: 0.6 }]],
  reaperScreech: [['o', { t: 'sawtooth', f: [1400, 2600], d: 0.6, g: 0.22, v: 60, a: 0.05 }], ['n', { f: [3000, 6000], q: 4, d: 0.6, g: 0.3 }]], reaperSpit: [['n', { f: [1200, 400], q: 2, d: 0.2, g: 0.5 }], ['o', { t: 'sine', f: [500, 200], d: 0.2, g: 0.2 }]], reaperDive: [['n', { f: [400, 5000], q: 1, d: 0.9, g: 0.6, a: 0.5 }]],
  reaperHurt: [['o', { t: 'sawtooth', f: [1800, 900], d: 0.25, g: 0.2, v: 70 }]], reaperDie: [['o', { t: 'sawtooth', f: [2000, 300], d: 0.8, g: 0.22, v: 50 }], ['n', { f: [5000, 500], q: 1, d: 0.8, g: 0.3 }]], wing: [['n', { f: [300, 120], q: 0.8, d: 0.2, g: 0.5, a: 0.06 }]],
  bossRoar: [['o', { t: 'sawtooth', f: [48, 96], d: 2.2, g: 0.9, v: 12, a: 0.3 }], ['o', { t: 'sawtooth', f: [72, 60], d: 2.2, g: 0.5, v: 9 }], ['n', { f: [150, 1200], q: 0.9, d: 2.2, g: 0.9, a: 0.4 }]],
  bossGrowl: [['o', { t: 'sawtooth', f: [50, 38], d: 1.0, g: 0.7, v: 14, a: 0.2 }], ['n', { f: [200, 400], q: 1, d: 1.0, g: 0.4 }]], bossHurt: [['o', { t: 'sawtooth', f: [110, 40], d: 1.3, g: 0.8, v: 20 }], ['n', { f: [800, 100], q: 0.7, d: 1.2, g: 0.6 }]],
  bossSlam: [['o', { t: 'sine', f: [90, 22], d: 1.1, g: 1.2 }], ['n', { f: [1200, 60], q: 0.5, d: 1.0, g: 1.0 }]], bossCharge: [['o', { t: 'sawtooth', f: [60, 600], d: 1.5, g: 0.3, a: 1.0 }], ['n', { f: [300, 6000], q: 2, d: 1.5, g: 0.5, a: 1.2 }]], bossBeam: [['o', { t: 'sawtooth', f: [140, 110], d: 1.9, g: 0.5, v: 40 }], ['n', { f: [2500, 900], q: 0.6, d: 1.9, g: 0.9, a: 0.05 }]],
  rockFall: [['o', { t: 'sine', f: [130, 36], d: 0.5, g: 0.9 }], ['n', { f: [1500, 150], q: 0.6, d: 0.6, g: 0.8 }]], thunder: [['n', { f: [300, 50], q: 0.5, d: 2.6, g: 0.5, a: 0.1 }], ['o', { t: 'sine', f: [60, 30], d: 2.2, g: 0.35 }]],
  pickup: [['o', { t: 'sine', f: [660, 990], d: 0.1, g: 0.2 }], ['o', { t: 'sine', f: [990, 1480], d: 0.16, g: 0.16, at: 0.08 }]], cache: [['n', { f: [1000, 4000], q: 2, d: 0.3, g: 0.3 }], ['o', { t: 'sine', f: [330, 660], d: 0.4, g: 0.25, at: 0.1 }], ['o', { t: 'sine', f: [660, 990], d: 0.5, g: 0.2, at: 0.3 }]],
  levelup: [['o', { t: 'triangle', f: [440, 440], d: 0.14, g: 0.25 }], ['o', { t: 'triangle', f: [554, 554], d: 0.14, g: 0.25, at: 0.12 }], ['o', { t: 'triangle', f: [659, 659], d: 0.14, g: 0.25, at: 0.24 }], ['o', { t: 'triangle', f: [880, 880], d: 0.5, g: 0.3, at: 0.36 }]],
  objective: [['o', { t: 'sine', f: [587, 587], d: 0.2, g: 0.16 }], ['o', { t: 'sine', f: [880, 880], d: 0.4, g: 0.16, at: 0.16 }]], comm: [['o', { t: 'square', f: [1200, 1200], d: 0.04, g: 0.05 }], ['o', { t: 'square', f: [1600, 1600], d: 0.04, g: 0.05, at: 0.06 }]],
  gate: [['o', { t: 'sawtooth', f: [80, 200], d: 0.5, g: 0.3, a: 0.2 }], ['n', { f: [600, 3000], q: 3, d: 0.5, g: 0.3 }]], door: [['o', { t: 'sawtooth', f: [45, 38], d: 3.0, g: 0.5, v: 6, a: 0.3 }], ['n', { f: [200, 120], q: 1, d: 3.0, g: 0.6, a: 0.3 }]],
};
const CHORDS = [N([146.83, 174.61, 220.0]), N([116.54, 146.83, 174.61]), N([174.61, 220.0, 261.63]), N([130.81, 164.81, 196.0])];   // Dm, Bb, F, C

export class Audio {
  constructor() { this.ctx = null; this.vol = { master: 0.8, music: 0.6, sfx: 0.9 }; this.last = {}; this.voices = 0; this.intensity = 0; this.target = 0; this.step = 0; this.next = 0; this.on = false; this.lp = { x: 0, y: 0, z: 0 }; this.rx = 1; this.rz = 0; }
  // Must be called from a tap or click.
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx; this.master = c.createGain(); this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 5; this.master.connect(this.comp); this.comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master); this.mus = c.createGain(); this.mus.connect(this.master);
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
    // music buses: pad (always), drive (combat), boss
    this.bus = [0, 1, 2].map(() => { const g = c.createGain(); g.gain.value = 0; g.connect(this.mus); return g; });
    this.padF = c.createBiquadFilter(); this.padF.type = 'lowpass'; this.padF.frequency.value = 700; this.padF.connect(this.bus[0]);
    // ambience: wind through the towers
    const w = c.createBufferSource(); w.buffer = b; w.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = 0.6; const wg = c.createGain(); wg.gain.value = 0.06; w.connect(wf); wf.connect(wg); wg.connect(this.sfx); w.start(); this.wind = { f: wf, g: wg };
    this.on = true; this.applyVol(); this.next = c.currentTime + 0.1;
  }
  applyVol() { if (!this.ctx) return; this.master.gain.value = this.vol.master; this.sfx.gain.value = this.vol.sfx; this.mus.gain.value = this.vol.music * 0.55; }
  suspend(s) { if (!this.ctx) return; try { if (s) this.ctx.suspend(); else this.ctx.resume(); } catch (e) { /* fine */ } }
  listener(p) { this.lp.x = p.x; this.lp.y = p.y; this.lp.z = p.z; }

  play(name, pos, vol = 1, pitch = 1) {
    const c = this.ctx, def = FX[name]; if (!c || !def || c.state !== 'running') return; const now = c.currentTime;
    if (this.last[name] && now - this.last[name] < 0.035) return; this.last[name] = now; if (this.voices > 40) return;
    let pan = 0, att = 1;
    if (pos) { const dx = pos.x - this.lp.x, dy = pos.y - this.lp.y, dz = pos.z - this.lp.z, d = Math.hypot(dx, dy, dz); att = 1 / (1 + Math.pow(d / 9, 1.6)); if (att < 0.02) return; pan = Math.max(-1, Math.min(1, (dx * this.rx + dz * this.rz) / (d + 3))); }
    const out = c.createGain(); out.gain.value = vol * att; let dst = out;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; out.connect(p); p.connect(this.sfx); } else out.connect(this.sfx);
    for (const [kind, o] of def) {
      const t0 = now + (o.at || 0), d = o.d, g = c.createGain(), a = o.a || 0.004;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(o.g, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      let src;
      if (kind === 'n') { src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true; const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f[0] * pitch, t0); f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f[1] * pitch), t0 + d); src.connect(f); f.connect(g); } else {
        src = c.createOscillator(); src.type = o.t; src.frequency.setValueAtTime(o.f[0] * pitch, t0); src.frequency.exponentialRampToValueAtTime(Math.max(20, o.f[1] * pitch), t0 + d);
        if (o.v) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.v; lg.gain.value = o.f[0] * 0.18 * pitch; l.connect(lg); lg.connect(src.frequency); l.start(t0); l.stop(t0 + d + 0.05); }
        src.connect(g);
      }
      g.connect(dst); src.start(t0, kind === 'n' ? Math.random() : 0); src.stop(t0 + d + 0.05); this.voices++; src.onended = () => { this.voices--; };
    }
  }
  setIntensity(v) { this.target = v; }

  // ---- music: one bar of D minor harmony every 2.5 s; layers fade with the action
  note(bus, type, freq, t, dur, gain, cutoff) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (cutoff) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.25), t + dur); o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  drum(bus, kind, t, gain) {
    const c = this.ctx, g = c.createGain(); g.connect(bus);
    if (kind === 'k') { const o = c.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.16); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); o.start(t); o.stop(t + 0.32); } else {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; const f = c.createBiquadFilter(); f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : kind === 't' ? 180 : 1700; f.Q.value = kind === 't' ? 4 : 0.8;
      const d = kind === 'h' ? 0.04 : kind === 't' ? 0.3 : 0.16; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); s.start(t, Math.random()); s.stop(t + d + 0.02);
    }
  }
  update(dt, cam) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (cam) { this.listener(cam.position); const e = cam.matrixWorld.elements; this.rx = e[0]; this.rz = e[2]; }
    this.intensity += (this.target - this.intensity) * Math.min(1, dt * 0.9); const I = this.intensity, now = c.currentTime;
    this.bus[0].gain.value = 0.5 + 0.2 * Math.min(1, I); this.bus[1].gain.value = Math.min(1, Math.max(0, I)) * 0.8; this.bus[2].gain.value = Math.min(1, Math.max(0, I - 1)) * 0.9;
    this.padF.frequency.value = 600 + I * 700; this.wind.f.frequency.value = 340 + Math.sin(now * 0.13) * 120; this.wind.g.gain.value = 0.05 + 0.02 * Math.sin(now * 0.31);
    const bpm = 96, s16 = 60 / bpm / 4; if (this.next < now) this.next = now + 0.05;
    while (this.next < now + 0.25) {
      const st = this.step, t = this.next, bar = Math.floor(st / 16) % 4, ch = CHORDS[bar], k = st % 16;
      if (k === 0) { for (const f of ch) for (const det of [0.997, 1.003]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f * det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 0.9); g.gain.linearRampToValueAtTime(0.0001, t + s16 * 16 + 0.6); o.connect(g); g.connect(this.padF); o.start(t); o.stop(t + s16 * 16 + 0.7); } this.note(this.bus[0], 'sine', ch[0] / 2, t, s16 * 15, 0.16); }
      if (k === 6 || k === 12) this.note(this.bus[0], 'sine', ch[(st >> 2) % 3] * 4, t, 1.2, 0.03);
      if (I > 0.05) {
        if (k % 2 === 0) this.note(this.bus[1], 'sawtooth', ch[0] / 2 * (k === 14 ? 1.5 : 1), t, s16 * 1.6, 0.16, 500 + I * 500);
        if (k === 0 || k === 8 || (k === 10 && bar % 2)) this.drum(this.bus[1], 'k', t, 0.55); if (k === 4 || k === 12) this.drum(this.bus[1], 's', t, 0.22); if (k % 2 === 0) this.drum(this.bus[1], 'h', t, 0.05 + (k % 4 === 2 ? 0.04 : 0));
      }
      if (I > 1.05) {
        this.note(this.bus[2], 'triangle', ch[[0, 1, 2, 1][k % 4]] * (k % 8 < 4 ? 2 : 4), t, s16 * 0.9, 0.07);
        if (k === 3 || k === 6 || k === 11 || k === 14) this.drum(this.bus[2], 't', t, 0.5); if (k % 4 === 0) this.drum(this.bus[2], 'k', t, 0.45);
        if (k === 0) for (const f of ch) this.note(this.bus[2], 'sawtooth', f * 2, t, s16 * 14, 0.035, 1800);
      }
      this.step++; this.next += s16;
    }
  }
}
