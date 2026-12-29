// Pace King: every sound is made by the browser's synthesizer. No sound files.
// The music is played by the runner's feet: every step moves the song forward one note.
let ctx = null, master = null, bus = null, mus = null, noise = null, crowdG = null, on = true;
const nf = m => 440 * Math.pow(2, (m - 69) / 12);

function env(vol, d, when, out = bus, atk = 0.008) { const g = ctx.createGain(), t = ctx.currentTime + when; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(out); return [g, t]; }
function tone(f, d = 0.12, type = 'sine', vol = 0.2, when = 0, f2 = 0, out = bus) {
  if (!ctx || !on) return; const [g, t] = env(vol, d, when, out), o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.02);
}
function hiss(freq, d = 0.06, vol = 0.15, when = 0, type = 'lowpass', q = 0.7, out = bus, f2 = 0) {
  if (!ctx || !on) return; const [g, t] = env(vol, d, when, out), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d); f.Q.value = q; s.connect(f); f.connect(g); s.start(t, Math.random() * 1.5, d + 0.05);
}
// a plucked note with a filter, for the bass and the tune
function pluck(m, d, type, vol, when, cut) {
  if (!ctx || !on) return; const [g, t] = env(vol, d, when, mus, 0.005), o = ctx.createOscillator(), f = ctx.createBiquadFilter(); o.type = type; o.frequency.value = nf(m); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(cut * 2.2, t); f.frequency.exponentialRampToValueAtTime(cut * 0.6, t + d); o.connect(f); f.connect(g); o.start(t); o.stop(t + d + 0.02);
}

// The song: four chords, eight steps each.
const ROOT = [45, 41, 48, 43], CH = [[69, 72, 76], [65, 69, 72], [67, 72, 76], [67, 71, 74]];
const DRUM = ['k', '', 's', '', 'k', 'k', 's', ''], BASS = [0, -1, -1, 12, 7, -1, 0, -1], ARP = [0, 1, 2, 1, 0, 2, 1, 2];
const LEAD = [[76, 0, 74, 76, 0, 79, 76, 0], [72, 0, 69, 72, 0, 74, 72, 0], [76, 0, 79, 76, 0, 74, 72, 0], [74, 0, 71, 74, 0, 79, 74, 71]];
const PENTA = [0, 3, 5, 7, 10];
const S = {n: 0, chain: 0, chainT: 0};

export const A = {
  init() {
    if (ctx) return; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = on ? 0.9 : 0; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(master);
    bus = ctx.createGain(); bus.gain.value = 1; bus.connect(comp); mus = ctx.createGain(); mus.gain.value = 0.62; mus.connect(comp);
    const n = ctx.sampleRate * 2; noise = ctx.createBuffer(1, n, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
    src.buffer = noise; src.loop = true; f1.type = 'bandpass'; f1.frequency.value = 850; f1.Q.value = 0.45; f2.type = 'bandpass'; f2.frequency.value = 2500; f2.Q.value = 0.8; g2.gain.value = 0.3;
    crowdG = ctx.createGain(); crowdG.gain.value = 0; src.connect(f1); src.connect(f2); f1.connect(crowdG); f2.connect(g2); g2.connect(crowdG); crowdG.connect(bus); src.start();
  },
  set(v) { on = !!v; if (master) master.gain.value = on ? 0.9 : 0; },
  wake() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
  sleep() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
  crowd(v) { if (crowdG) crowdG.gain.setTargetAtTime(v, ctx.currentTime, 0.5); },
  restart() { S.n = 0; S.chain = 0; },
  // One step of the song. o = {flow: 0 to 5, turbo, zone, int: seconds until the next step}
  beat(o) {
    if (!ctx || !on) return; const n = S.n++, st = n % 8, bar = (n >> 3) % 4, half = Math.min(0.3, o.int / 2), hot = o.turbo || o.zone, d = DRUM[st];
    if (d === 'k') { tone(150, 0.22, 'sine', 0.5, 0, 42, mus); hiss(900, 0.03, 0.12, 0, 'lowpass', 0.7, mus); }
    else if (d === 's') { hiss(1900, 0.13, 0.26, 0, 'bandpass', 0.9, mus); tone(210, 0.09, 'triangle', 0.16, 0, 150, mus); }
    hiss(8200, 0.035, st % 2 ? 0.07 : 0.045, 0, 'highpass', 0.7, mus);
    if (o.flow >= 2 || hot) hiss(9000, 0.03, 0.04, half, 'highpass', 0.7, mus);
    if (hot && st % 2) hiss(1500, 0.07, 0.13, 0, 'bandpass', 1.6, mus);
    if (BASS[st] >= 0) pluck(ROOT[bar] + BASS[st], 0.22, 'sawtooth', 0.26, 0, 420);
    if (o.flow >= 1) pluck(CH[bar][ARP[st]], 0.14, 'square', 0.05, 0, 1900);
    if (o.flow >= 3) pluck(CH[bar][ARP[(st + 3) % 8]] + 12, 0.1, 'square', 0.032, half, 2600);
    const L = LEAD[bar][st]; if (L && (o.flow >= 4 || o.turbo)) { pluck(L, 0.24, 'triangle', 0.15, 0, 3200); pluck(L + 0.08, 0.24, 'sawtooth', 0.035, 0, 2400); }
    if (o.turbo) pluck(ROOT[bar] + 24 + (st % 2 ? 7 : 0), 0.1, 'sawtooth', 0.07, 0, 3000);
  },
  step(side, k) { hiss(650 + 500 * k + (side === 1 ? 0 : 70), 0.05, 0.07 + 0.08 * k); tone(118 - side * 6, 0.06, 'sine', 0.06 + 0.05 * k, 0, 52); },
  count() { tone(440, 0.16, 'triangle', 0.25); },
  go() { tone(880, 0.4, 'triangle', 0.25); tone(233, 0.6, 'sawtooth', 0.08); tone(311, 0.6, 'sawtooth', 0.07); hiss(1800, 0.5, 0.12, 0, 'bandpass'); },
  water() { tone(520, 0.12, 'sine', 0.2, 0, 260); tone(620, 0.12, 'sine', 0.18, 0.11, 300); tone(700, 0.14, 'sine', 0.16, 0.22, 340); },
  eat() { hiss(2400, 0.05, 0.18, 0, 'bandpass', 2); hiss(1900, 0.05, 0.16, 0.12, 'bandpass', 2); tone(660, 0.12, 'sine', 0.12, 0.2, 880); },
  wall() { tone(190, 0.6, 'sawtooth', 0.12, 0, 60); tone(95, 0.7, 'sine', 0.2, 0, 45); },
  unwall() { tone(330, 0.18, 'triangle', 0.18, 0, 660); },
  pass(up) { if (up) { tone(660, 0.09, 'triangle', 0.16); tone(880, 0.14, 'triangle', 0.16, 0.09); } else { tone(392, 0.1, 'triangle', 0.13); tone(294, 0.16, 'triangle', 0.13, 0.1); } },
  km() { tone(1250, 0.05, 'sine', 0.1); tone(1660, 0.07, 'sine', 0.08, 0.06); },
  coin() { tone(988, 0.07, 'square', 0.08); tone(1319, 0.2, 'square', 0.08, 0.07); },
  // a road coin: each one in a row rings a little higher
  pick() { if (!ctx) return; const t = ctx.currentTime; S.chain = t - S.chainT < 0.9 ? Math.min(14, S.chain + 1) : 0; S.chainT = t; const m = 76 + PENTA[S.chain % 5] + 12 * (S.chain / 5 | 0); tone(nf(m), 0.06, 'square', 0.06); tone(nf(m + 7), 0.16, 'square', 0.055, 0.05); tone(nf(m + 12), 0.2, 'sine', 0.05, 0.05); },
  jump() { tone(260, 0.2, 'sine', 0.14, 0, 620); hiss(1200, 0.16, 0.07, 0, 'bandpass', 1.2, bus, 3200); },
  land() { tone(110, 0.09, 'sine', 0.16, 0, 55); hiss(500, 0.07, 0.12); },
  clear() { tone(1047, 0.07, 'triangle', 0.13); tone(1568, 0.14, 'triangle', 0.13, 0.06); },
  lane() { hiss(2200, 0.09, 0.07, 0, 'bandpass', 1.5, bus, 900); },
  hit() { hiss(900, 0.3, 0.36, 0, 'lowpass', 0.8, bus, 200); tone(140, 0.28, 'square', 0.16, 0, 50); tone(96, 0.34, 'sine', 0.26, 0, 40); },
  smash() { hiss(2600, 0.22, 0.3, 0, 'bandpass', 0.8, bus, 500); tone(180, 0.16, 'sawtooth', 0.14, 0, 70); tone(1319, 0.12, 'square', 0.07, 0.03); },
  ready() { [988, 1319, 1976].forEach((f, i) => tone(f, 0.12, 'triangle', 0.16, i * 0.07)); },
  turbo() { tone(110, 0.7, 'sawtooth', 0.16, 0, 880); tone(220, 0.7, 'square', 0.07, 0, 1760); hiss(500, 0.8, 0.22, 0, 'bandpass', 0.9, bus, 6000); tone(1760, 0.3, 'triangle', 0.1, 0.55); },
  turboEnd() { tone(660, 0.3, 'sawtooth', 0.07, 0, 165); },
  power(t) { if (t === 'z') { tone(440, 0.1, 'sawtooth', 0.1, 0, 880); tone(880, 0.2, 'sawtooth', 0.1, 0.09, 1760); } else if (t === 'm') { tone(330, 0.3, 'sine', 0.16, 0, 990); tone(335, 0.3, 'sine', 0.12, 0, 1000); } else A.water(); },
  pad() { tone(330, 0.2, 'sawtooth', 0.09, 0, 1320); hiss(3000, 0.18, 0.08, 0, 'bandpass', 2, bus, 7000); },
  zoneIn() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.1, 'square', 0.1, i * 0.07)); hiss(4000, 0.5, 0.1, 0, 'highpass'); },
  zoneOut(good) { (good ? [784, 988, 1175, 1568] : [784, 659]).forEach((f, i) => tone(f, 0.14, 'triangle', 0.16, i * 0.09)); },
  flash() { hiss(5000, 0.4, 0.14, 0, 'highpass'); tone(1568, 0.5, 'sine', 0.08); },
  ui() { tone(720, 0.035, 'triangle', 0.1); },
  tick(when = 0, hi = false) { tone(hi ? 1900 : 1500, 0.03, 'square', 0.09, Math.max(0, when)); },
  hitBeat(q) { tone(q >= 1 ? 1320 : q >= 0.7 ? 990 : 700, 0.06, 'sine', 0.12); },
  call(sprint) { if (sprint) { tone(784, 0.1, 'square', 0.12); tone(1047, 0.2, 'square', 0.12, 0.1); } else tone(523, 0.2, 'triangle', 0.14); },
  breath() { hiss(1300, 0.2, 0.035, 0, 'bandpass', 1.2); },
  level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, i * 0.09)); },
  fanfare(pos) {
    if (pos === 1) { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.7 : 0.16, 'triangle', 0.2, i * 0.13)); [523, 659, 784].forEach(f => tone(f, 0.8, 'sawtooth', 0.04, 0.66)); }
    else if (pos <= 3 && pos > 0) [523, 659, 784].forEach((f, i) => tone(f, i === 2 ? 0.5 : 0.16, 'triangle', 0.2, i * 0.14));
    else { tone(440, 0.2, 'triangle', 0.16); tone(523, 0.35, 'triangle', 0.16, 0.18); }
  },
};
