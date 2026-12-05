// All sound is made on the fly with the Web Audio API: no audio files to download.
export class Sound {
  constructor() { this.ctx = null; this.sfx = true; this.music = true; this.fallsGain = null; }

  // Browsers only allow sound after a tap or click, so this is called from the Play button.
  start() {
    if (this.ctx) { this.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = 0.7; this.master.connect(c.destination);
      this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
      this.musicBus = c.createGain(); this.musicBus.connect(this.master);
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // Wind
      const w = this.loop(), wf = c.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 380;
      const wg = c.createGain(); wg.gain.value = 0.05;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.025;
      lfo.connect(lg); lg.connect(wg.gain); lfo.start();
      w.connect(wf); wf.connect(wg); wg.connect(this.sfxBus);
      // Waterfall (volume follows distance)
      const f = this.loop(), ff = c.createBiquadFilter(); ff.type = 'bandpass'; ff.frequency.value = 1100; ff.Q.value = 0.5;
      this.fallsGain = c.createGain(); this.fallsGain.gain.value = 0;
      f.connect(ff); ff.connect(this.fallsGain); this.fallsGain.connect(this.sfxBus);
      // Echo for the music
      this.delay = c.createDelay(1); this.delay.delayTime.value = 0.45;
      const fb = c.createGain(); fb.gain.value = 0.35;
      this.delay.connect(fb); fb.connect(this.delay); this.delay.connect(this.musicBus);
      this.nextNote = c.currentTime + 2;
      this.apply();
    } catch { this.ctx = null; }
  }
  loop() { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(); return s; }
  apply() { if (!this.ctx) return; this.sfxBus.gain.value = this.sfx ? 1 : 0; this.musicBus.gain.value = this.music ? 1 : 0; }
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, when = 0, bus) {
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  burst(dur, type, freq, vol = 0.2, when = 0) {
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || !this.sfx || this.ctx.state !== 'running') return;
    switch (name) {
      case 'step': this.burst(0.07, 'bandpass', 420 + Math.random() * 200, 0.07); break;
      case 'splash': this.burst(0.16, 'bandpass', 900 + Math.random() * 400, 0.08); break;
      case 'chop': this.burst(0.09, 'lowpass', 1200, 0.3); this.tone(120, 0.14, 'triangle', 0.3, -60); break;
      case 'rock': this.burst(0.05, 'highpass', 1800, 0.25); this.tone(380, 0.07, 'triangle', 0.18, -120); break;
      case 'crystal': this.tone(1320, 0.5, 'sine', 0.14); this.tone(1980, 0.4, 'sine', 0.07, 0, 0.02); break;
      case 'pick': this.tone(620, 0.1, 'sine', 0.16, 260); break;
      case 'gain': this.tone(784, 0.12, 'sine', 0.13, 0, 0.05); this.tone(1047, 0.2, 'sine', 0.13, 0, 0.14); break;
      case 'place': this.tone(170, 0.12, 'triangle', 0.3, -70); this.burst(0.04, 'highpass', 2500, 0.12); break;
      case 'remove': this.tone(240, 0.14, 'triangle', 0.22, -140); break;
      case 'error': this.tone(150, 0.14, 'square', 0.06); break;
      case 'click': this.tone(900, 0.04, 'sine', 0.07); break;
      case 'eat': this.tone(500, 0.08, 'sine', 0.14, 200); this.tone(700, 0.1, 'sine', 0.12, 250, 0.09); break;
      case 'discover': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 1.2, 'sine', 0.13, 0, i * 0.13)); break;
      case 'done': [659, 880].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.12, 0, i * 0.12)); break;
    }
  }

  // Called every frame: waterfall volume, and a slow drifting tune.
  update(fallsDist, night) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (this.fallsGain) this.fallsGain.gain.value = Math.max(0, 1 - fallsDist / 70) ** 2 * 0.16;
    if (this.music && c.currentTime > this.nextNote) {
      const scale = night > 0.5 ? [220, 261.6, 293.7, 349.2, 392, 440] : [261.6, 293.7, 329.6, 392, 440, 523.3];
      const f = scale[Math.floor(Math.random() * scale.length)] * (Math.random() < 0.3 ? 0.5 : 1);
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 6);
      o.connect(g); g.connect(this.musicBus); g.connect(this.delay); o.start(t); o.stop(t + 6.2);
      this.nextNote = t + 2.5 + Math.random() * 4;
    }
  }
}
