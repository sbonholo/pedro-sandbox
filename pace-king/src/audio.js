// Pace King: every sound is made by the browser's synthesizer. No sound files.
let ctx = null, master = null, noise = null, crowdG = null, on = true;

function env(vol, d, when) { const g = ctx.createGain(), t = ctx.currentTime + when; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(master); return [g, t]; }
function tone(f, d = 0.12, type = 'sine', vol = 0.2, when = 0, f2 = 0) {
  if (!ctx || !on) return; const [g, t] = env(vol, d, when), o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.02);
}
function hiss(freq, d = 0.06, vol = 0.15, when = 0, type = 'lowpass', q = 0.7) {
  if (!ctx || !on) return; const [g, t] = env(vol, d, when), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(g); s.start(t, Math.random() * 1.5, d + 0.05);
}

export const A = {
  init() {
    if (ctx) return; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = on ? 0.9 : 0; master.connect(ctx.destination);
    const n = ctx.sampleRate * 2; noise = ctx.createBuffer(1, n, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
    src.buffer = noise; src.loop = true; f1.type = 'bandpass'; f1.frequency.value = 850; f1.Q.value = 0.45; f2.type = 'bandpass'; f2.frequency.value = 2500; f2.Q.value = 0.8; g2.gain.value = 0.3;
    crowdG = ctx.createGain(); crowdG.gain.value = 0; src.connect(f1); src.connect(f2); f1.connect(crowdG); f2.connect(g2); g2.connect(crowdG); crowdG.connect(master); src.start();
  },
  set(v) { on = !!v; if (master) master.gain.value = on ? 0.9 : 0; },
  wake() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
  sleep() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
  crowd(v) { if (crowdG) crowdG.gain.setTargetAtTime(v, ctx.currentTime, 0.5); },
  step(side, k) { hiss(650 + 500 * k + (side === 1 ? 0 : 70), 0.055, 0.1 + 0.12 * k); tone(118 - side * 6, 0.07, 'sine', 0.09 + 0.07 * k, 0, 52); },
  wrong() { tone(150, 0.1, 'square', 0.07, 0, 110); },
  count() { tone(440, 0.16, 'triangle', 0.25); },
  go() { tone(880, 0.4, 'triangle', 0.25); tone(233, 0.6, 'sawtooth', 0.08); tone(311, 0.6, 'sawtooth', 0.07); hiss(1800, 0.5, 0.12, 0, 'bandpass'); },
  water() { tone(520, 0.12, 'sine', 0.2, 0, 260); tone(620, 0.12, 'sine', 0.18, 0.11, 300); tone(700, 0.14, 'sine', 0.16, 0.22, 340); },
  eat() { hiss(2400, 0.05, 0.18, 0, 'bandpass', 2); hiss(1900, 0.05, 0.16, 0.12, 'bandpass', 2); tone(660, 0.12, 'sine', 0.12, 0.2, 880); },
  wall() { tone(190, 0.6, 'sawtooth', 0.12, 0, 60); tone(95, 0.7, 'sine', 0.2, 0, 45); },
  unwall() { tone(330, 0.18, 'triangle', 0.18, 0, 660); },
  pass(up) { if (up) { tone(660, 0.09, 'triangle', 0.16); tone(880, 0.14, 'triangle', 0.16, 0.09); } else { tone(392, 0.1, 'triangle', 0.13); tone(294, 0.16, 'triangle', 0.13, 0.1); } },
  km() { tone(1250, 0.05, 'sine', 0.1); tone(1660, 0.07, 'sine', 0.08, 0.06); },
  coin() { tone(988, 0.07, 'square', 0.08); tone(1319, 0.2, 'square', 0.08, 0.07); },
  ui() { tone(720, 0.035, 'triangle', 0.1); },
  tick(when = 0, hi = false) { tone(hi ? 1900 : 1500, 0.03, 'square', 0.09, Math.max(0, when)); },
  beat(q) { tone(q >= 1 ? 1320 : q >= 0.7 ? 990 : 700, 0.06, 'sine', 0.12); },
  call(sprint) { if (sprint) { tone(784, 0.1, 'square', 0.12); tone(1047, 0.2, 'square', 0.12, 0.1); } else tone(523, 0.2, 'triangle', 0.14); },
  breath() { hiss(1300, 0.2, 0.035, 0, 'bandpass', 1.2); },
  level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, i * 0.09)); },
  fanfare(pos) {
    if (pos === 1) { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.7 : 0.16, 'triangle', 0.2, i * 0.13)); [523, 659, 784].forEach(f => tone(f, 0.8, 'sawtooth', 0.04, 0.66)); }
    else if (pos <= 3 && pos > 0) [523, 659, 784].forEach((f, i) => tone(f, i === 2 ? 0.5 : 0.16, 'triangle', 0.2, i * 0.14));
    else { tone(440, 0.2, 'triangle', 0.16); tone(523, 0.35, 'triangle', 0.16, 0.18); }
  },
};
