// All sound is made in code: a wind-up music box plus effects. Each echo adds a layer to the music.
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
function pluck(t, m, vol, long = 1) { // music-box tine
  const g = tone(t, hz(m), 1.5 * long, vol, 'sine', musicBus); g.connect(verb);
  tone(t, hz(m) * 3.01, 0.5 * long, vol * 0.22, 'sine', musicBus);
  tone(t, hz(m) * 6.2, 0.12, vol * 0.12, 'sine', musicBus);
}
// D major, 4 bars of 8, gentle and slightly mechanical
const CH = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 59, 62, 67], [45, 52, 57, 61, 67]];
const LEAD = [78, 0, 74, 76, 78, 0, 81, 0, 78, 0, 74, 0, 71, 0, 74, 0, 79, 0, 78, 76, 74, 0, 71, 0, 73, 0, 76, 0, 81, 0, 79, 0];
const ARP = [2, 4, 3, 4, 2, 4, 3, 4];
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  if (nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.05;
  while (nextT < ctx.currentTime + 0.22) {
    const s = step % 64, bar = Math.floor(s / 8) % 4, i = s % 8, c = CH[bar], t = nextT;
    pluck(t, c[ARP[i]] + 12, i % 4 === 0 ? 0.1 : 0.06, 0.8);
    if (LEAD[s % 32] && (s < 32 || i % 4 === 0)) pluck(t, LEAD[s % 32], 0.13);
    if (layers >= 1 && (i === 0 || i === 5)) tone(t, hz(c[0]), 0.7, 0.24, 'triangle', musicBus, null, 0.01);
    if (layers >= 2) noise(t, 0.045, i % 2 ? 0.05 : 0.025, 7500, 1, null, 'highpass', musicBus);
    if (layers >= 3 && i === 0) for (const k of [1, 2, 3]) tone(t, hz(c[k]), 2, 0.05, 'sawtooth', musicBus, null, 0.35);
    if (layers >= 4 && (i === 2 || i === 6)) { noise(t, 0.12, 0.09, 1800, 0.8, 700, 'bandpass', musicBus); pluck(t, c[3] + 24, 0.05, 0.5); }
    nextT += 0.27 / tempo; step++;
  }
}
const SFX = {
  step: t => noise(t, 0.05, 0.09, 900 + Math.random() * 500, 2),
  press: t => { tone(t, 220, 0.12, 0.35, 'triangle', fxBus, 130); tone(t + 0.05, 660, 0.35, 0.16, 'sine', fxBus); tone(t + 0.12, 990, 0.45, 0.13, 'sine', fxBus); },
  half: t => { tone(t, 200, 0.12, 0.3, 'triangle', fxBus, 130); tone(t + 0.05, 550, 0.25, 0.1, 'sine', fxBus); },
  release: t => { tone(t, 500, 0.16, 0.12, 'sine', fxBus, 280); },
  open: t => { noise(t, 0.32, 0.22, 300, 1.2, 1100); tone(t, 90, 0.3, 0.3, 'triangle', fxBus, 150); },
  close: t => { noise(t, 0.2, 0.16, 900, 1.2, 250); tone(t + 0.12, 95, 0.16, 0.42, 'triangle', fxBus, 60); },
  cog: t => [81, 86, 90, 93].forEach((m, i) => tone(t + i * 0.07, hz(m), 0.6, 0.17, 'sine', fxBus)),
  zap: t => { tone(t, 1300, 0.35, 0.18, 'sawtooth', fxBus, 90); noise(t, 0.3, 0.4, 3500, 0.7, 500); },
  fall: t => tone(t, 520, 0.6, 0.25, 'triangle', fxBus, 70),
  echo: t => [74, 81, 86].forEach((m, i) => tone(t + i * 0.05, hz(m), 0.9, 0.13, 'sine', fxBus)),
  rewind: t => { noise(t, 0.75, 0.3, 400, 2.5, 5000); for (let i = 0; i < 13; i++) tone(t + i * 0.052, 1900 - i * 60, 0.03, 0.12, 'square', fxBus); },
  tick: t => { tone(t, 1750, 0.04, 0.13, 'square', fxBus); },
  tock: t => { tone(t, 1300, 0.04, 0.13, 'square', fxBus); },
  time: t => { for (let i = 0; i < 3; i++) tone(t + i * 0.1, 330 - i * 60, 0.18, 0.2, 'triangle', fxBus); },
  win: t => { [74, 78, 81, 86, 90].forEach((m, i) => { tone(t + i * 0.085, hz(m), 1.4, 0.2, 'sine', fxBus); tone(t + i * 0.085, hz(m) * 2, 0.5, 0.05, 'triangle', fxBus); }); tone(t, hz(38), 1.2, 0.35, 'triangle', fxBus); },
  star: t => { tone(t, hz(88), 0.7, 0.18, 'sine', fxBus); tone(t, hz(93), 0.7, 0.1, 'sine', fxBus); },
  tap: t => tone(t, 700, 0.06, 0.14, 'triangle', fxBus, 480),
};
export function play(name) { if (ctx && ctx.state === 'running' && opts.sfx && SFX[name]) try { SFX[name](ctx.currentTime + 0.001); } catch (e) {} }
