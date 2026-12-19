// Tiny synthesized sound kit (no files): ambience, footsteps, bites, impacts, roars
export function makeAudio() {
  let ctx = null, master = null, amb = null, on = true, noise = null;
  const init = () => {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    const len = ctx.sampleRate * 3; noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // ambience: wind + fire crackle bed
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    amb = ctx.createGain(); amb.gain.value = 0.09; src.connect(lp).connect(amb).connect(master); src.start();
  };
  const burst = (dur, f, q, gain, type = 'bandpass', t0 = 0) => {
    const s = ctx.createBufferSource(); s.buffer = noise;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); const t = ctx.currentTime + t0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(master); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
    return fl;
  };
  const tone = (f0, f1, dur, gain, type = 'sine', t0 = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  };
  const A = {
    unlock() { try { init(); ctx.resume(); } catch {} },
    set(v) { on = v; if (ctx) master.gain.setTargetAtTime(v ? 0.8 : 0, ctx.currentTime, 0.1); },
    get on() { return on; },
    pause() { ctx?.suspend(); }, resume() { if (ctx && on) ctx.resume(); },
    step(w) { if (!ctx || !on) return; const k = Math.min(1, w / 500); burst(0.12 + k * 0.15, 120 + (1 - k) * 200, 0.8, 0.05 + k * 0.12, 'lowpass'); if (k > 0.5) tone(70, 35, 0.25, 0.12 * k); },
    bite() { if (!ctx || !on) return; burst(0.07, 2600, 1.5, 0.25); burst(0.05, 900, 2, 0.15, 'bandpass', 0.02); },
    hit(k = 1) { if (!ctx || !on) return; tone(150 * (1.2 - k * 0.3), 40, 0.35, 0.35 * k); burst(0.25, 500, 0.7, 0.3 * k, 'lowpass'); },
    slam() { if (!ctx || !on) return; tone(90, 28, 0.7, 0.5); burst(0.6, 300, 0.5, 0.45, 'lowpass'); burst(0.3, 1800, 1, 0.12); },
    whoosh() { if (!ctx || !on) return; const f = burst(0.35, 600, 1.2, 0.18); f.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.3); },
    roar(pitch = 1) {
      if (!ctx || !on) return;
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), t = ctx.currentTime;
      o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.setValueAtTime(95 * pitch, t); o.frequency.linearRampToValueAtTime(140 * pitch, t + 0.25); o.frequency.exponentialRampToValueAtTime(60 * pitch, t + 1.1);
      o2.frequency.value = 0; o2.frequency.setValueAtTime(97 * pitch, t); o2.frequency.exponentialRampToValueAtTime(58 * pitch, t + 1.1);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1600, t + 0.3); lp.frequency.exponentialRampToValueAtTime(300, t + 1.1); lp.Q.value = 3;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(lp); o2.connect(lp); lp.connect(g).connect(master); o.start(t); o2.start(t); o.stop(t + 1.3); o2.stop(t + 1.3);
      burst(1.0, 700, 0.6, 0.15);
    },
    block() { if (!ctx || !on) return; tone(220, 120, 0.12, 0.22, 'square'); burst(0.12, 1400, 1.2, 0.18, 'bandpass'); },
    parry() { if (!ctx || !on) return; [0, 0.03].forEach((d, i) => tone(1250 + i * 420, 900 + i * 300, 0.45, 0.16, 'triangle', d)); burst(0.08, 3200, 2, 0.22, 'highpass'); },
    growl(pitch = 1) {
      if (!ctx || !on) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain(), t = ctx.currentTime;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(70 * pitch, t); o.frequency.linearRampToValueAtTime(95 * pitch, t + 0.35);
      lfo.frequency.value = 28; lg.gain.value = 18 * pitch; lfo.connect(lg).connect(o.frequency);
      lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 4;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(lp).connect(g).connect(master); o.start(t); lfo.start(t); o.stop(t + 0.5); lfo.stop(t + 0.5);
    },
    yelp(pitch = 1) { if (!ctx || !on) return; tone(520 * pitch, 260 * pitch, 0.18, 0.12, 'sawtooth'); },
    coin() { if (!ctx || !on) return; [0, 0.08, 0.16].forEach((d, i) => tone(880 * (1 + i * 0.25), 1300 * (1 + i * 0.25), 0.18, 0.12, 'triangle', d)); },
    click() { if (!ctx || !on) return; tone(600, 400, 0.05, 0.06, 'triangle'); },
  };
  return A;
}
