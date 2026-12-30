// Every sound is made by code: taps, bells, waves and a small ukulele tune. No sound files.
let ctx = null, master, sfxG, musG, ambG, noiseBuf, timer = 0, nextT = 0, step = 0, want = {sfx: true, music: true}, started = false;

export function initAudio(set) { want = set; }
function boot() {
  if (ctx) return true;
  try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); } catch (e) { return false; }
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  sfxG = ctx.createGain(); sfxG.connect(master); musG = ctx.createGain(); musG.connect(master); ambG = ctx.createGain(); ambG.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVol(); return true;
}
function applyVol() { if (!ctx) return; sfxG.gain.value = want.sfx ? 1 : 0; ambG.gain.value = want.sfx ? 1 : 0; musG.gain.value = want.music ? 0.5 : 0; }
export function setAudio(set) { want = set; applyVol(); }
// call from the first tap, browsers only allow sound after a touch
export function unlock() {
  if (!boot()) return; if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (started) return; started = true;
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14; const lg = ctx.createGain(); lg.gain.value = 0.035; lfo.connect(lg); lg.connect(g.gain); n.connect(f); f.connect(g); g.connect(ambG); n.start(); lfo.start();
  nextT = ctx.currentTime + 0.3; timer = setInterval(tune, 120);
}
export function hush(on) { if (!ctx) return; if (on) ctx.suspend().catch(() => {}); else if (started) ctx.resume().catch(() => {}); }

function tone(type, f0, f1, dur, vol, at = 0, dest = sfxG) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
}
function hiss(type, f0, f1, dur, vol, at = 0, q = 1) {
  const t = ctx.currentTime + at, n = ctx.createBufferSource(); n.buffer = noiseBuf; n.playbackRate.value = 0.8 + Math.random() * 0.4; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); g.connect(sfxG); n.start(t, Math.random()); n.stop(t + dur + 0.03);
}
const S = {
  chop() { hiss('lowpass', 1400, 300, 0.09, 0.5); tone('sine', 150, 60, 0.12, 0.5); },
  fall() { hiss('bandpass', 900, 200, 0.6, 0.3, 0, 0.7); tone('sine', 90, 40, 0.3, 0.6, 0.55); },
  coin() { tone('triangle', 1320, 1320, 0.09, 0.22); tone('triangle', 1760, 1760, 0.16, 0.22, 0.07); },
  cash() { [1047, 1319, 1568, 2093].forEach((f, i) => tone('triangle', f, f, 0.14, 0.2, i * 0.06)); },
  bell() { for (const at of [0, 0.22]) { tone('sine', 1568, 1568, 0.9, 0.22, at); tone('sine', 2637, 2637, 0.55, 0.1, at); tone('triangle', 3136, 3136, 0.3, 0.05, at); } },
  plop() { tone('sine', 520, 170, 0.1, 0.4); },
  tap() { tone('sine', 720, 720, 0.04, 0.2); },
  yay() { [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.13, 0.2, i * 0.07)); },
  ok() { tone('triangle', 784, 784, 0.1, 0.18); tone('triangle', 1047, 1047, 0.14, 0.18, 0.08); },
  buy() { tone('triangle', 880, 880, 0.08, 0.2); tone('triangle', 1175, 1175, 0.16, 0.2, 0.07); },
  no() { tone('triangle', 300, 220, 0.16, 0.2); },
  hammer() { hiss('highpass', 2400, 1800, 0.04, 0.4); tone('square', 230, 180, 0.05, 0.12); },
  splash() { hiss('bandpass', 1800, 400, 0.4, 0.35, 0, 0.8); },
  bite() { tone('square', 1400, 1400, 0.06, 0.12); tone('square', 1400, 1400, 0.06, 0.12, 0.11); },
  reel() { tone('square', 900 + Math.random() * 200, 800, 0.02, 0.05); },
  pick() { tone('sine', 880, 1320, 0.1, 0.22); },
  pop() { tone('sine', 400, 900, 0.07, 0.22); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, i === 4 ? 0.5 : 0.16, 0.22, i * 0.11)); [262, 392].forEach(f => tone('sine', f, f, 0.8, 0.14, 0.44)); },
  gull() { tone('sine', 1500, 1100, 0.18, 0.05); tone('sine', 1600, 1150, 0.2, 0.05, 0.24); tone('sine', 1550, 1000, 0.3, 0.04, 0.5); },
  zzz() { tone('sine', 520, 260, 0.7, 0.14); tone('sine', 390, 195, 0.9, 0.12, 0.5); },
};
export function sfx(name) { if (!ctx || !want.sfx || ctx.state !== 'running') return; try { S[name] && S[name](); } catch (e) { /* sound is never worth a crash */ } }

// a sunny four-chord tune on a plucked string
const CH = [[262, 330, 392, 523], [196, 294, 392, 494], [220, 330, 440, 523], [175, 262, 349, 440]], MEL = [784, 659, 784, 880, 784, 659, 587, 523, 587, 659, 784, 659, 587, 523, 440, 523];
function pluck(f, t, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g); g.connect(musG); o.start(t); o.stop(t + 0.55); }
function tune() {
  if (!ctx || ctx.state !== 'running' || !want.music) { if (ctx) nextT = Math.max(nextT, ctx.currentTime + 0.1); return; }
  while (nextT < ctx.currentTime + 0.3) {
    const bar = Math.floor(step / 8) % 16, c = CH[bar % 4], s = step % 8, e = 60 / 104 / 2;
    if (s === 0) pluck(c[0] / 2, nextT, 0.16);
    if (s === 0 || s === 3 || s === 6) for (let i = 0; i < 4; i++) pluck(c[i], nextT + i * 0.014, 0.05);
    if (s === 2 || s === 5) for (let i = 3; i >= 1; i--) pluck(c[i], nextT + (3 - i) * 0.012, 0.035);
    if (bar % 8 >= 4 && (s % 2 === 0)) pluck(MEL[(bar * 4 + s / 2) % 16], nextT, 0.06);
    nextT += e * (s % 2 ? 0.92 : 1.08); step++;
  }
}
