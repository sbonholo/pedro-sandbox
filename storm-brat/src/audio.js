// All sound is made in code. The band gets louder as you grow, and turns mean for a boss.
let ctx, master, musicBus, fxBus, verb, noiseBuf, timer, nextT = 0, step = 0, layers = 0, tempo = 1;
export const opts = { music: true, sfx: true };

export function unlock() {
  try {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp);
      musicBus = ctx.createGain(); musicBus.gain.value = opts.music ? 0.5 : 0; musicBus.connect(master);
      fxBus = ctx.createGain(); fxBus.gain.value = opts.sfx ? 1 : 0; fxBus.connect(master);
      const len = ctx.sampleRate * 1.8, b = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      verb = ctx.createConvolver(); verb.buffer = b;
      const wet = ctx.createGain(); wet.gain.value = 0.22; verb.connect(wet); wet.connect(musicBus);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      nextT = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 60);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch (e) { ctx = null; }
}
export function suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
export function resume() { if (ctx && ctx.state !== 'running') { ctx.resume().catch(() => {}); nextT = ctx.currentTime + 0.1; } }
export function setMusic(v) { opts.music = v; if (ctx) musicBus.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.1); }
export function setSfx(v) { opts.sfx = v; if (ctx) fxBus.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.02); }
export function setLayers(n) { layers = n; }
export function setTempo(v) { tempo = v; }

const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(t, f, dur, vol, type, bus, to, attack = 0.004) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  return g;
}
function noise(t, dur, vol, f, q, to, type = 'bandpass', bus = fxBus) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
// 16 steps a bar, 4 bars. mood 0 = calm menu, 1 = playing, 2 = boss
let mood = 0; export function setMood(m) { mood = m; }
const ROOT = [40, 40, 45, 43], BASS = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0], RIFF = [64, 0, 67, 0, 69, 0, 67, 64, 0, 0, 62, 0, 64, 0, 0, 0, 64, 0, 67, 0, 69, 0, 71, 0, 72, 0, 71, 69, 67, 0, 0, 0], BOSSR = [40, 41, 38, 39];
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  if (nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.05;
  while (nextT < ctx.currentTime + 0.22) {
    const t = nextT, i = step % 16, bar = Math.floor(step / 16) % 4, r = mood === 2 ? BOSSR[bar] : ROOT[bar], sw = i % 2 ? 0.02 : 0;
    if (mood > 0 || i % 8 === 0) if (BASS[i] || (mood === 2 && i % 2 === 0)) { tone(t + sw, hz(r), 0.2, 0.3, 'triangle', musicBus, null, 0.005); tone(t + sw, hz(r - 12), 0.18, 0.22, 'sine', musicBus); if (mood === 2) tone(t, hz(r), 0.12, 0.06, 'sawtooth', musicBus); }
    if (mood > 0) { if (i % 8 === 0 || (mood === 2 && i % 4 === 0)) tone(t, 135, 0.16, 0.5, 'sine', musicBus, 42); if (i % 8 === 4) { noise(t, 0.14, 0.22, 1900, 0.7, 900, 'bandpass', musicBus); } if (layers > 0 && i % 2 === 0) noise(t, 0.035, i % 4 ? 0.05 : 0.09, 8000, 1, null, 'highpass', musicBus); if (layers > 1 && i % 2) noise(t, 0.02, 0.04, 9500, 1, null, 'highpass', musicBus); }
    const n = RIFF[(step + (bar > 1 ? 16 : 0)) % 32]; if (n && mood !== 2) { const g = tone(t + sw, hz(n + 12), 0.22, mood ? 0.085 : 0.11, 'square', musicBus, null, 0.004); g.connect(verb); }
    if (mood === 2 && i % 4 === 2) { const g = tone(t, hz(r + 24 + (i > 8 ? 6 : 3)), 0.14, 0.09, 'sawtooth', musicBus); g.connect(verb); }
    if (i === 0) for (const k of mood === 2 ? [12, 15, 18] : [12, 16 - (bar === 0 || bar === 1 ? 1 : 0), 19]) tone(t, hz(r + k + 12), 1.7, 0.03, 'sawtooth', musicBus, null, 0.3);
    nextT += (mood === 2 ? 0.108 : 0.122) / tempo; step++;
  }
}
let windSrc, windGain, windF; export function wind(v) { if (!ctx) return; if (!windSrc) { windSrc = ctx.createBufferSource(); windSrc.buffer = noiseBuf; windSrc.loop = true; windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 1.2; windGain = ctx.createGain(); windGain.gain.value = 0; windSrc.connect(windF); windF.connect(windGain); windGain.connect(fxBus); windSrc.start(); } windF.frequency.setTargetAtTime(260 + v * 520, ctx.currentTime, 0.15); windGain.gain.setTargetAtTime(v * 0.1, ctx.currentTime, 0.15); }
const PENT = [0, 2, 4, 7, 9];
const SFX = {
  eat: (t, n = 0) => { const m = 60 + PENT[n % 5] + 12 * Math.min(2, Math.floor(n / 5)); tone(t, hz(m) * 0.7, 0.09, 0.2, 'triangle', fxBus, hz(m + 7)); tone(t + 0.03, hz(m + 12), 0.1, 0.07, 'sine', fxBus); },
  big: t => { tone(t, 150, 0.18, 0.22, 'triangle', fxBus, 95); },
  throw: t => { noise(t, 0.13, 0.2, 700, 1.4, 2600); },
  hit: t => { noise(t, 0.11, 0.3, 1500, 0.8, 300); tone(t, 210, 0.1, 0.25, 'triangle', fxBus, 80); },
  ding: t => { tone(t, 880, 0.08, 0.1, 'square', fxBus, 500); noise(t, 0.07, 0.25, 2600, 1, 900); },
  crack: t => { noise(t, 0.35, 0.45, 900, 0.7, 120); tone(t, 120, 0.3, 0.4, 'triangle', fxBus, 45); },
  dash: t => { noise(t, 0.35, 0.4, 500, 1.6, 4200); },
  hurt: t => { tone(t, 420, 0.3, 0.3, 'sawtooth', fxBus, 90); noise(t, 0.2, 0.25, 900, 1, 300); },
  down: t => { for (let i = 0; i < 5; i++) tone(t + i * 0.11, 440 - i * 70, 0.2, 0.22, 'triangle', fxBus); },
  heal: t => [76, 81, 88].forEach((m, i) => tone(t + i * 0.06, hz(m), 0.4, 0.15, 'sine', fxBus)),
  level: t => { [64, 69, 73, 76, 81].forEach((m, i) => tone(t + i * 0.055, hz(m), 0.45, 0.14, 'square', fxBus)); noise(t, 0.5, 0.18, 600, 1.5, 5000); },
  shot: t => { tone(t, 700, 0.12, 0.09, 'square', fxBus, 220); },
  wreck: t => { noise(t, 0.6, 0.55, 700, 0.6, 70, 'lowpass'); tone(t, 110, 0.5, 0.5, 'sine', fxBus, 32); },
  slam: t => { noise(t, 0.5, 0.6, 400, 0.5, 60, 'lowpass'); tone(t, 90, 0.6, 0.7, 'sine', fxBus, 28); },
  tell: t => { tone(t, 330, 0.12, 0.16, 'square', fxBus); tone(t + 0.16, 330, 0.12, 0.16, 'square', fxBus); },
  boss: t => { for (let i = 0; i < 3; i++) { tone(t + i * 0.42, 98, 0.38, 0.3, 'sawtooth', fxBus, 92); tone(t + i * 0.42, 147, 0.38, 0.2, 'sawtooth', fxBus, 139); } },
  bolt: t => { noise(t, 0.25, 0.5, 4500, 0.6, 400); },
  win: t => { [57, 61, 64, 69, 73, 76, 81].forEach((m, i) => { tone(t + i * 0.09, hz(m), 0.9, 0.18, 'square', fxBus); tone(t + i * 0.09, hz(m + 12), 0.9, 0.1, 'sine', fxBus); }); },
  coin: t => { tone(t, 1320, 0.06, 0.1, 'square', fxBus); tone(t + 0.06, 1760, 0.2, 0.1, 'square', fxBus); },
  tick: t => tone(t, 1500, 0.05, 0.14, 'square', fxBus),
  no: t => tone(t, 180, 0.16, 0.2, 'square', fxBus, 140),
  tap: t => tone(t, 520, 0.07, 0.15, 'triangle', fxBus, 760),
};
const lastP = {}; export function play(name, n) { if (!ctx || ctx.state !== 'running' || !opts.sfx || !SFX[name]) return; const t = ctx.currentTime; if (t - (lastP[name] || 0) < 0.035) return; lastP[name] = t; try { SFX[name](t + 0.001, n); } catch (e) {} }
