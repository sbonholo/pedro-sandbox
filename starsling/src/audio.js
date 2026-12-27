// Every sound is made by the browser while you play. No sound files are used.
const A = { ctx: null, bus: null, echo: null, master: null, noiseBuf: null, oscs: [], pad: null, rumble: null, root: 110, on: true };
const SCALE = [0, 2, 4, 7, 9];

export function audioInit() {
  if (A.ctx) { if (A.ctx.state === 'suspended' && !A.paused) A.ctx.resume().catch(() => {}); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = A.ctx = new C();
    A.master = c.createGain(); A.master.gain.value = A.on ? 0.9 : 0;
    const comp = c.createDynamicsCompressor(); A.master.connect(comp); comp.connect(c.destination);
    A.bus = c.createGain(); A.bus.connect(A.master);
    const d = c.createDelay(1); d.delayTime.value = 0.27; const fb = c.createGain(); fb.gain.value = 0.32; const wet = c.createGain(); wet.gain.value = 0.35;
    A.echo = c.createGain(); A.echo.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(A.master);
    const n = c.sampleRate * 1.5; A.noiseBuf = c.createBuffer(1, n, c.sampleRate); const ch = A.noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    // soft space hum
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 430; f.Q.value = 0.7;
    A.pad = c.createGain(); A.pad.gain.value = 0;
    for (const [mul, det] of [[1, -7], [1, 7], [1.5, 0], [2, 5]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = A.root * mul; o.detune.value = det; o.connect(f); o.start(); A.oscs.push([o, mul]); }
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.07; lg.gain.value = 170; l.connect(lg); lg.connect(f.frequency); l.start();
    f.connect(A.pad); A.pad.connect(A.bus); A.pad.gain.linearRampToValueAtTime(0.05, c.currentTime + 2.5);
    // rift rumble
    const rs = c.createBufferSource(); rs.buffer = A.noiseBuf; rs.loop = true; const rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 150;
    A.rumble = c.createGain(); A.rumble.gain.value = 0; rs.connect(rf); rf.connect(A.rumble); A.rumble.connect(A.bus); rs.start();
  } catch (e) { A.ctx = null; }
}
export function audioSetOn(on) { A.on = on; if (A.master) A.master.gain.setTargetAtTime(on ? 0.9 : 0, A.ctx.currentTime, 0.03); }
export function audioPause(p) { A.paused = p; if (!A.ctx) return; try { if (p) A.ctx.suspend(); else A.ctx.resume(); } catch (e) { /* fine */ } }
export function audioRoot(hz) { A.root = hz; if (!A.ctx) return; for (const [o, m] of A.oscs) o.frequency.setTargetAtTime(hz * m, A.ctx.currentTime, 0.8); }
export function audioRumble(k) { if (A.rumble) A.rumble.gain.setTargetAtTime(k * 0.5, A.ctx.currentTime, 0.1); }

function tone(f, d, type, v, glide, when, echo) {
  const c = A.ctx; if (!c || !A.on) return;
  const t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(A.bus); if (echo !== false) g.connect(A.echo); o.start(t); o.stop(t + d + 0.05);
}
function noise(d, f0, f1, v) {
  const c = A.ctx; if (!c || !A.on) return;
  const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = A.noiseBuf; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f); f.connect(g); g.connect(A.bus); s.start(t, Math.random()); s.stop(t + d + 0.05);
}
const hz = (i) => A.root * 4 * Math.pow(2, (Math.floor(i / 5) * 12 + SCALE[i % 5]) / 12);

export const sfx = {
  click() { tone(700, 0.06, 'triangle', 0.08, 1, 0, false); },
  release() { noise(0.28, 700, 3400, 0.16); tone(hz(0) / 2, 0.18, 'sine', 0.1, 1.6, 0, false); },
  catch(step, perfect) {
    tone(hz(step), 0.5, 'triangle', 0.24); tone(hz(step) * 2, 0.32, 'sine', 0.07, 0, 0.02);
    if (perfect) { tone(hz(step + 2) * 2, 0.5, 'sine', 0.13, 0, 0.07); tone(hz(step + 4) * 2, 0.6, 'sine', 0.1, 0, 0.14); noise(0.35, 5000, 9000, 0.05); }
    else noise(0.12, 500, 250, 0.1);
  },
  shard(n) { tone(1568 * (1 + (n % 4) * 0.06), 0.13, 'sine', 0.11, 1.5); },
  bounce() { tone(260, 0.26, 'sine', 0.25, 0.5); noise(0.1, 1200, 500, 0.1); },
  die() { tone(150, 1.0, 'sawtooth', 0.3, 0.22); noise(0.8, 900, 110, 0.4); },
  zone() { for (let i = 0; i < 4; i++) tone(hz(i * 2), 0.5, 'triangle', 0.16, 0, i * 0.09); },
  mission() { for (let i = 0; i < 3; i++) tone(hz(5 + i * 2), 0.4, 'sine', 0.16, 0, i * 0.08); },
  buy() { tone(hz(5), 0.25, 'triangle', 0.18); tone(hz(9), 0.5, 'triangle', 0.18, 0, 0.1); },
};
