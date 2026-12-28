// All sound is made in code with the Web Audio API (no sound files).
let ac = null, master, wet, nbuf, bbuf, muted = false, soft = false, L = { x: 0, z: 0, yaw: 0 }, amb = null, tens = null, hbT = 0, sched = 0, ambKind = '';
try { muted = localStorage.getItem('pedro-mute') === '1'; } catch (e) { /* ok */ }
const now = () => ac.currentTime, rnd = (a, b) => a + Math.random() * (b - a);
function init() {
  if (ac) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(ac.destination);
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(comp);
  // small feedback echo for a roomy feel
  wet = ac.createGain(); wet.gain.value = 0.22; const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(); dl.delayTime.value = 0.19; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 1600; wet.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(master);
  nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); bbuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const a = nbuf.getChannelData(0), b = bbuf.getChannelData(0); let last = 0; for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; for (let i = 0; i < b.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
}
const ok = () => ac && !document.hidden;
function spat(p) { if (!p) return { pan: 0, g: 1 }; const dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz) || 0.001, rx = Math.cos(L.yaw), rz = -Math.sin(L.yaw); return { pan: Math.max(-0.9, Math.min(0.9, ((dx * rx + dz * rz) / d) * 0.9)), g: 1 / (1 + (d / (p.ref || 6)) ** 2) }; }
function chain(p, v, echo = 0.5) { const g = ac.createGain(), s = spat(p); g.gain.value = 0; let node = g; if (ac.createStereoPanner) { const pn = ac.createStereoPanner(); pn.pan.value = s.pan; g.connect(pn); node = pn; } node.connect(master); if (echo) { const e = ac.createGain(); e.gain.value = echo; node.connect(e); e.connect(wet); } return { g, v: v * s.g }; }
function tone(f, d, { type = 'sine', v = 0.2, to = 0, at = 0.005, p = null, delay = 0, echo = 0.5, vib = 0, vibF = 6 } = {}) {
  if (!ok()) return; const t = now() + delay, o = ac.createOscillator(), c = chain(p, v, echo); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.1); }
  c.g.gain.setValueAtTime(0.0001, t); c.g.gain.exponentialRampToValueAtTime(Math.max(0.0002, c.v), t + at); c.g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(c.g); o.start(t); o.stop(t + d + 0.05);
}
function nz(d, { v = 0.2, f = 1000, q = 1, type = 'lowpass', to = 0, at = 0.004, p = null, delay = 0, echo = 0.5, brown = false } = {}) {
  if (!ok()) return; const t = now() + delay, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), c = chain(p, v, echo); s.buffer = brown ? bbuf : nbuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d); fl.Q.value = q;
  c.g.gain.setValueAtTime(0.0001, t); c.g.gain.exponentialRampToValueAtTime(Math.max(0.0002, c.v), t + at); c.g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl); fl.connect(c.g); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05);
}
function loopNoise(brown, type, f, q, v) { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = brown ? bbuf : nbuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = v; s.connect(fl); fl.connect(g); s.start(); return { s, fl, g }; }
function lfo(param, rate, depth) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); return o; }
const S = {
  step(surf, run) { const v = run ? 0.2 : 0.11; if (surf === 'tile') { nz(0.05, { v: v * 1.3, f: 2200, type: 'bandpass', q: 1.5, echo: 0.9 }); tone(110, 0.07, { v: v * 0.8, to: 60 }); } else if (surf === 'wood') { tone(rnd(70, 90), 0.1, { v: v * 1.5, to: 45 }); nz(0.04, { v: v * 0.5, f: 900 }); if (Math.random() < 0.12) S.creak(null, 0.05); } else if (surf === 'rock') { nz(0.09, { v: v * 1.4, f: rnd(1400, 2600), type: 'bandpass', q: 0.8, echo: 1 }); tone(80, 0.06, { v, to: 50 }); } else { nz(0.1, { v: v * 1.2, f: rnd(500, 900), brown: false }); nz(0.07, { v: v * 0.6, f: 3500, type: 'highpass', delay: 0.02 }); } },
  sting(k = 1) { const v = (soft ? 0.4 : 1) * k; for (const f of [311, 329, 466, 622, 659]) tone(f * rnd(0.99, 1.01), 1.5, { type: 'sawtooth', v: 0.11 * v, at: 0.004, vib: 9, vibF: 7, echo: 0.9 }); nz(0.5, { v: 0.5 * v, f: 5000, to: 500, echo: 0.8 }); tone(70, 1.2, { v: 0.6 * v, to: 28, echo: 0 }); },
  scream(kind, p) { const v = soft ? 0.35 : 0.9; if (kind === 'stag') { tone(140, 1.5, { type: 'sawtooth', v: 0.4 * v, to: 60, vib: 30, vibF: 23, p }); tone(900, 1.3, { type: 'sawtooth', v: 0.2 * v, to: 500, vib: 120, vibF: 31, p }); nz(1.3, { v: 0.35 * v, f: 1800, q: 2, type: 'bandpass', to: 700, p }); } else if (kind === 'crawler') { for (let i = 0; i < 9; i++) nz(0.03, { v: 0.4 * v, f: 3200, type: 'bandpass', q: 5, delay: i * 0.045, p }); tone(1900, 1.0, { type: 'sawtooth', v: 0.25 * v, to: 2600, vib: 300, vibF: 37, delay: 0.3, p }); nz(1.0, { v: 0.4 * v, f: 4000, type: 'highpass', delay: 0.3, p }); } else if (kind === 'man') { tone(95, 1.6, { type: 'sawtooth', v: 0.45 * v, to: 48, vib: 14, vibF: 11, p }); tone(190, 1.6, { type: 'square', v: 0.15 * v, to: 97, vib: 20, vibF: 13, p }); nz(1.2, { v: 0.2 * v, f: 600, q: 3, type: 'bandpass', p }); } else { tone(1250, 1.4, { type: 'sawtooth', v: 0.3 * v, to: 1900, vib: 180, vibF: 9, p }); tone(1310, 1.4, { type: 'sawtooth', v: 0.25 * v, to: 880, vib: 90, vibF: 17, p }); nz(1.2, { v: 0.3 * v, f: 2600, q: 3, type: 'bandpass', p }); } },
  growl(p, v = 0.3) { tone(rnd(55, 75), 1.1, { type: 'sawtooth', v, to: 40, vib: 12, vibF: rnd(18, 30), p, at: 0.2 }); nz(1.0, { v: v * 0.4, f: 300, q: 2, type: 'bandpass', p, at: 0.2 }); },
  click3(p) { for (let i = 0; i < rnd(3, 7); i++) nz(0.025, { v: 0.3, f: rnd(2400, 3600), type: 'bandpass', q: 6, delay: i * rnd(0.05, 0.09), p }); },
  breath(p, v = 0.15) { nz(0.9, { v, f: 700, q: 1.5, type: 'bandpass', at: 0.3, p }); nz(0.7, { v: v * 0.8, f: 500, q: 1.5, type: 'bandpass', at: 0.2, delay: 1.1, p }); },
  whisper(p) { for (let i = 0; i < 6; i++) nz(rnd(0.08, 0.2), { v: 0.12, f: rnd(1800, 4200), q: 6, type: 'bandpass', delay: i * 0.17 + rnd(0, 0.05), at: 0.03, p, echo: 1 }); },
  owl(p) { tone(420, 0.25, { v: 0.12, to: 400, at: 0.05, p, echo: 1 }); tone(400, 0.5, { v: 0.14, to: 360, at: 0.08, delay: 0.4, p, echo: 1 }); },
  snap(p) { nz(0.05, { v: 0.4, f: 2600, type: 'bandpass', q: 2, p, echo: 1 }); tone(240, 0.06, { v: 0.25, to: 90, p }); },
  drip(p) { tone(rnd(900, 1500), 0.09, { v: 0.12, to: rnd(1800, 2600), p, echo: 1.3 }); },
  creak(p, v = 0.16) { const f = rnd(180, 320); tone(f, rnd(0.5, 1.1), { type: 'sawtooth', v: v * 0.5, to: f * rnd(1.2, 1.6), vib: 15, vibF: rnd(9, 15), at: 0.1, p, echo: 0.9 }); nz(0.6, { v: v * 0.25, f: 1200, q: 8, type: 'bandpass', at: 0.1, p }); },
  bang(p, v = 0.6) { tone(90, 0.35, { v, to: 35, p, echo: 1 }); nz(0.2, { v: v * 0.7, f: 900, p, echo: 1.2 }); },
  slam(p) { S.bang(p, 0.9); nz(0.08, { v: 0.5, f: 3000, type: 'bandpass', p }); },
  rumble(d = 2.5, v = 0.6) { nz(d, { v, f: 120, brown: true, at: 0.3, echo: 0 }); for (let i = 0; i < 9; i++) nz(0.15, { v: v * 0.5, f: rnd(300, 900), delay: rnd(0, d * 0.8) }); },
  bark(p, n = 2) { for (let i = 0; i < n; i++) { const d = i * 0.26 + rnd(0, 0.03); tone(rnd(420, 480), 0.13, { type: 'sawtooth', v: 0.3, to: 230, at: 0.012, p, delay: d, echo: 1.1 }); nz(0.1, { v: 0.2, f: 1300, q: 2, type: 'bandpass', p, delay: d }); } },
  whine(p) { tone(900, 0.5, { v: 0.14, to: 1300, at: 0.08, p, vib: 20, vibF: 7 }); tone(1250, 0.5, { v: 0.12, to: 800, at: 0.05, p, delay: 0.5 }); },
  keys(p) { for (let i = 0; i < 5; i++) tone(rnd(2800, 5200), 0.08, { type: 'triangle', v: 0.07, p, delay: i * rnd(0.03, 0.07), echo: 1 }); },
  bell(p) { for (let i = 0; i < 28; i++) { tone(1900, 0.06, { type: 'square', v: 0.16, p, delay: i * 0.055, echo: 1.2 }); tone(2850, 0.05, { type: 'square', v: 0.09, p, delay: i * 0.055 + 0.02 }); } },
  piano(p, notes, gap = 0.34) { notes.forEach((n, i) => { if (!n) return; tone(n, 1.4, { type: 'triangle', v: 0.22, at: 0.006, p, delay: i * gap, echo: 1.2 }); tone(n * 2.01, 0.7, { v: 0.06, p, delay: i * gap }); }); },
  chime() { tone(880, 0.25, { type: 'triangle', v: 0.14, echo: 0.8 }); tone(1320, 0.4, { type: 'triangle', v: 0.14, delay: 0.09, echo: 0.8 }); },
  ui() { tone(520, 0.05, { type: 'triangle', v: 0.1, echo: 0 }); },
  flick() { nz(0.04, { v: 0.2, f: 5000, type: 'highpass' }); tone(120, 0.06, { type: 'square', v: 0.05 }); },
  flap(p) { for (let i = 0; i < 14; i++) nz(0.07, { v: 0.35, f: rnd(500, 1200), q: 1, type: 'bandpass', delay: i * rnd(0.05, 0.08), p }); for (let i = 0; i < 4; i++) tone(rnd(700, 900), 0.16, { type: 'sawtooth', v: 0.2, to: 500, vib: 60, vibF: 30, delay: i * 0.22, p }); },
  scrape(p, d = 2) { tone(1400, d, { type: 'sawtooth', v: 0.1, to: 900, vib: 200, vibF: 43, at: 0.2, p, echo: 1.2 }); nz(d, { v: 0.2, f: 2600, q: 6, type: 'bandpass', at: 0.2, p }); nz(d, { v: 0.3, f: 150, brown: true, at: 0.2, p }); },
  horn(p) { tone(392, 0.9, { type: 'square', v: 0.3, p, echo: 1 }); tone(494, 0.9, { type: 'square', v: 0.25, p }); },
  laugh(p) { for (let i = 0; i < 6; i++) tone(rnd(520, 700) - i * 30, 0.14, { type: 'triangle', v: 0.16, to: 380, delay: i * 0.17, p, echo: 1.4, vib: 30, vibF: 12 }); },
  tick(p) { nz(0.02, { v: 0.14, f: 2500, type: 'bandpass', q: 4, p, echo: 0.8 }); },
  gong(p) { for (const f of [196, 293.7, 392]) tone(f, 3, { type: 'triangle', v: 0.3, p, at: 0.01, echo: 1.3 }); },
  thump(p) { tone(60, 0.25, { v: 0.5, to: 35, p, echo: 0.6 }); },
  match() { nz(0.25, { v: 0.2, f: 4500, type: 'highpass', at: 0.02 }); nz(0.5, { v: 0.1, f: 800, delay: 0.2, at: 0.1 }); },
  gear(p) { for (let i = 0; i < 5; i++) { nz(0.06, { v: 0.3, f: 1800, type: 'bandpass', q: 4, delay: i * 0.14, p }); tone(160, 0.08, { type: 'square', v: 0.12, delay: i * 0.14, p }); } },
  lift(d = 6) { tone(48, d, { type: 'sawtooth', v: 0.16, at: 0.5, echo: 0.4 }); nz(d, { v: 0.2, f: 220, brown: true, at: 0.5 }); for (let i = 0; i < d * 2; i++) nz(0.05, { v: 0.18, f: 2000, type: 'bandpass', q: 5, delay: i * 0.5 }); },
};
function ambStart(kind) {
  const g = ac.createGain(); g.gain.value = 0; g.connect(master); const nodes = [], add = (n) => { nodes.push(n.s || n); (n.g || n).connect(g); return n; };
  const dr = (f, type, v, lp) => { const o = ac.createOscillator(), og = ac.createGain(), fl = ac.createBiquadFilter(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = lp; og.gain.value = v; o.connect(fl); fl.connect(og); og.connect(g); o.start(); nodes.push(o); return og; };
  if (kind === 'forest' || kind === 'menu') { const w = add(loopNoise(true, 'bandpass', 420, 0.6, 0.55)); nodes.push(lfo(w.fl.frequency, 0.07, 180), lfo(w.g.gain, 0.11, 0.25)); const h = add(loopNoise(false, 'highpass', 5200, 0.5, 0.012)); nodes.push(lfo(h.g.gain, 0.19, 0.008)); dr(43, 'sine', 0.1, 200); dr(64.4, 'sine', 0.05, 200); }
  else if (kind === 'mine') { add(loopNoise(true, 'lowpass', 140, 0.5, 0.8)); const w = add(loopNoise(true, 'bandpass', 260, 2.5, 0.2)); nodes.push(lfo(w.fl.frequency, 0.05, 90)); dr(36.7, 'sine', 0.16, 150); dr(55.3, 'triangle', 0.04, 180); }
  else if (kind === 'school') { dr(120, 'sawtooth', 0.016, 700); dr(60, 'sine', 0.05, 200); dr(179.6, 'sine', 0.012, 400); const w = add(loopNoise(true, 'bandpass', 500, 1, 0.14)); nodes.push(lfo(w.g.gain, 0.09, 0.08)); dr(41.2, 'sine', 0.09, 200); }
  else { const w = add(loopNoise(true, 'bandpass', 350, 1.4, 0.3)); nodes.push(lfo(w.fl.frequency, 0.06, 140), lfo(w.g.gain, 0.13, 0.15)); dr(49, 'sine', 0.1, 200); dr(73.9, 'sine', 0.04, 200); dr(98.4, 'triangle', 0.015, 300); }
  g.gain.linearRampToValueAtTime(1, now() + 2.5); return { g, nodes, kind };
}
export const A = Object.assign(S, {
  unlock() { init(); if (ac && ac.state === 'suspended' && !document.hidden) ac.resume(); if (ac && ambKind && (!amb || amb.kind !== ambKind)) A.amb(ambKind); },
  get muted() { return muted; },
  setMute(m) { muted = m; try { localStorage.setItem('pedro-mute', m ? '1' : '0'); } catch (e) { /* ok */ } if (master) master.gain.value = m ? 0 : 0.9; },
  setSoft(s) { soft = s; },
  listener(x, z, yaw) { L.x = x; L.z = z; L.yaw = yaw; },
  amb(kind) { ambKind = kind || ''; if (!ac) return; if (amb) { const o = amb; o.g.gain.cancelScheduledValues(now()); o.g.gain.setValueAtTime(o.g.gain.value, now()); o.g.gain.linearRampToValueAtTime(0, now() + 1.5); setTimeout(() => { o.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* ok */ } }); o.g.disconnect(); }, 1800); amb = null; } if (kind) amb = ambStart(kind); },
  // a quiet rising string cluster while danger is near (x = 0..1)
  tension(x) { if (!ac) return; if (!tens) { const g = ac.createGain(), fl = ac.createBiquadFilter(); g.gain.value = 0; fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 0.7; fl.connect(g); g.connect(master); const os = [233, 246.9, 277.2, 311.1, 466.2].map((f) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(fl); o.start(); lfo(o.frequency, 0.3 + Math.random() * 0.4, 2.5); return o; }); tens = { g, fl, os }; } tens.g.gain.setTargetAtTime(x * x * 0.085, now(), 0.4); tens.fl.frequency.setTargetAtTime(500 + x * 1500, now(), 0.5); },
  // heartbeat, call every frame with 0..1
  heart(x, dt) { if (!ok() || x <= 0.02) { hbT = 0; return; } hbT -= dt; if (hbT <= 0) { hbT = 60 / (58 + x * 80); const v = 0.25 + x * 0.5; tone(62, 0.13, { v, to: 38, echo: 0 }); tone(55, 0.12, { v: v * 0.7, to: 34, delay: 0.2, echo: 0 }); } },
  // little random noises that fit the place
  ambTick(dt, near) { if (!ok()) return; sched -= dt; if (sched > 0) return; sched = rnd(5, 13); const p = { x: L.x + rnd(-16, 16), z: L.z + rnd(-16, 16), ref: 9 }; const k = ambKind, r = Math.random(); if (k === 'forest') { if (r < 0.3) S.owl(p); else if (r < 0.6) S.snap(p); else if (r < 0.75) S.whisper(p); else S.creak(p, 0.1); } else if (k === 'mine') { if (r < 0.55) { S.drip(p); S.drip({ ...p, x: p.x + 2 }); } else if (r < 0.8) nz(0.4, { v: 0.2, f: 500, p, echo: 1.3 }); else S.creak(p, 0.12); } else if (k === 'school') { if (r < 0.3) S.bang(p, 0.25); else if (r < 0.55) S.creak(p, 0.12); else if (r < 0.7) S.laugh({ ...p, ref: 5 }); else S.drip(p); } else if (k === 'house') { if (r < 0.4) S.creak(p, 0.16); else if (r < 0.6) S.thump(p); else if (r < 0.75) S.whisper(p); else S.creak(p, 0.1); } void near; },
  stopAll() { A.amb(null); A.tension(0); },
  suspend(s) { if (!ac) return; try { s ? ac.suspend() : ac.resume(); } catch (e) { /* ok */ } },
});
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => A.suspend(document.hidden));
