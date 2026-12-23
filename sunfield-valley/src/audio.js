// All sound is made by code: animals, tools, weather, birds and a quiet tune.
import { rand, pick, clamp } from './util.js';
let A = null, master, fx, amb, mus, noiseB, wind, rainN, water, on = true; const vol = { sound: .8, music: .5 };
export function startAudio() {
  if (A) { if (A.state === 'suspended') A.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A = new C(); } catch { return; }
  master = A.createDynamicsCompressor(); master.connect(A.destination); fx = gain(vol.sound, master); amb = gain(vol.sound * .7, master); mus = gain(vol.music * .5, master);
  noiseB = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noiseB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .96 + w * .04; d[i] = w * .35 + b * 3; }
  wind = loop('lowpass', 420, .0); rainN = loop('highpass', 1400, 0); water = loop('bandpass', 900, 0); tune();
}
const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; };
function loop(type, f, v) { const s = A.createBufferSource(); s.buffer = noiseB; s.loop = true; const q = A.createBiquadFilter(); q.type = type; q.frequency.value = f; const g = gain(v, amb); s.connect(q).connect(g); s.start(); return { g: g.gain, f: q.frequency }; }
export function setVolume(s, m) { vol.sound = s; vol.music = m; if (A) { fx.gain.value = s; amb.gain.value = s * .7; mus.gain.value = m * .5; } }
export function pauseAudio(p) { if (A) (p ? A.suspend() : A.resume()).catch(() => {}); }
function env(g, t, a, d, v) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f0, f1, len, v, o = {}) { if (!A) return; const t = A.currentTime + (o.at || 0), s = A.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); let n = s; if (o.vib) { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = o.vib; lg.gain.value = f0 * (o.vd || .06); l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + len + .1); } if (o.bp) { const q = A.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = o.bp; q.Q.value = o.q || 1.4; n.connect(q); n = q; } const g = A.createGain(); env(g, t, o.a || .01, len, v * (o.bp ? 2.2 : 1)); if (o.am) { const l = A.createOscillator(), lg = A.createGain(), m = A.createGain(); l.type = 'square'; l.frequency.value = o.am; lg.gain.value = .5; m.gain.value = .5; l.connect(lg).connect(m.gain); l.start(t); l.stop(t + len + .1); n.connect(m); n = m; } n.connect(g).connect(o.to || fx); s.start(t); s.stop(t + len + .15); }
function hiss(len, v, f, type = 'bandpass', o = {}) { if (!A) return; const t = A.currentTime + (o.at || 0), s = A.createBufferSource(); s.buffer = noiseB; s.playbackRate.value = o.r || 1; const q = A.createBiquadFilter(); q.type = type; q.frequency.setValueAtTime(f, t); if (o.f1) q.frequency.exponentialRampToValueAtTime(o.f1, t + len); q.Q.value = o.q || .8; const g = A.createGain(); env(g, t, o.a || .005, len, v); s.connect(q).connect(g).connect(o.to || fx); s.start(t, rand(1.5)); s.stop(t + len + .1); }
const voice = {
  cow: v => { const f = rand(105, 135); tone(f, f * .74, 1.25, v * .5, { type: 'sawtooth', bp: 420, q: 1.6, a: .16 }); tone(f, f * .74, 1.2, v * .3, { type: 'sawtooth', bp: 760, q: 3, a: .22 }); },
  chicken: v => { const n = pick([2, 3, 4]); for (let i = 0; i < n; i++) { const l = i === n - 1 && Math.random() < .4, f = l ? 860 : rand(520, 640); tone(f, f * (l ? .72 : .6), l ? .26 : .07, v * .3, { type: 'sawtooth', bp: l ? 1500 : 1150, q: 2, at: i * .15 }); } },
  duck: v => { const n = pick([1, 2, 3]); for (let i = 0; i < n; i++) tone(300, 210, .15, v * .4, { type: 'sawtooth', bp: 1150, q: 2.4, at: i * .22 }); }, turkey: v => tone(640, 380, .85, v * .35, { type: 'sawtooth', bp: 1100, q: 1.6, am: 13 }),
  pig: v => { const n = pick([1, 2, 3]); for (let i = 0; i < n; i++) { tone(170, 110, .16, v * .5, { type: 'sawtooth', bp: 520, q: 1.2, am: 42, at: i * .24 }); hiss(.13, v * .3, 700, 'bandpass', { at: i * .24 }); } }, sheep: v => tone(rand(300, 360), 250, .75, v * .4, { type: 'sawtooth', bp: 950, q: 1.8, vib: 8.5, vd: .08, a: .04 }), goat: v => tone(rand(430, 500), 340, .6, v * .38, { type: 'sawtooth', bp: 1350, q: 1.8, vib: 12, vd: .1, a: .02 }),
  horse: v => { tone(1050, 420, 1.1, v * .28, { type: 'sawtooth', bp: 1300, q: 1.4, vib: 13, vd: .09, a: .05 }); hiss(.35, v * .25, 500, 'lowpass', { at: 1.1 }); }, rabbit: v => tone(1300, 1650, .06, v * .1)
};
export const say = (kind, dist = 0) => { const v = clamp(1 - dist / 26); if (A && v > .03) (voice[kind] || (() => {}))(v * v); };
export const sfx = {
  step: w => hiss(.07, w ? .16 : .1, w ? 700 : 340, 'lowpass', { r: rand(.8, 1.2) }), hoe: () => { hiss(.16, .5, 260, 'lowpass'); tone(120, 60, .1, .35); }, plant: () => { hiss(.09, .25, 900); tone(420, 620, .07, .1); }, water: () => { hiss(.5, .28, 2400, 'highpass', { a: .05 }); for (let i = 0; i < 5; i++) tone(rand(700, 1300), rand(1100, 1700), .05, .05, { at: i * .08 }); },
  harvest: () => { hiss(.12, .35, 1800, 'bandpass'); tone(520, 780, .09, .14, { at: .05 }); }, pop: () => tone(480, 900, .08, .18), coin: () => { tone(1180, 1180, .1, .12, { type: 'triangle' }); tone(1760, 1760, .28, .12, { type: 'triangle', at: .07 }); }, click: () => tone(620, 520, .035, .08, { type: 'triangle' }), no: () => { tone(210, 160, .14, .18, { type: 'triangle' }); }, build: () => { for (let i = 0; i < 4; i++) { hiss(.06, .4, 1300, 'bandpass', { at: i * .13 }); tone(260, 170, .06, .25, { type: 'square', bp: 700, at: i * .13 }); } },
  level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .4, .14, { type: 'triangle', at: i * .09 })), heart: () => { tone(700, 900, .1, .1); tone(1000, 1250, .16, .1, { at: .09 }); }, milk: () => { for (let i = 0; i < 4; i++) hiss(.12, .28, 1700, 'bandpass', { at: i * .16, f1: 800 }); }, thunder: () => { hiss(2.6, .9, 190, 'lowpass', { r: .5 }); hiss(.25, .5, 900, 'bandpass'); }, hoof: () => { hiss(.05, .3, 420, 'lowpass'); tone(150, 90, .04, .2); }, engine: k => tone(48 + k * 26, 44 + k * 24, .16, .16 + k * .05, { type: 'sawtooth', bp: 190, q: .8, a: .04 }), splash: () => hiss(.22, .3, 1100, 'bandpass')
};
let nb = 2, nc = 1;
export function ambience(dt, s) { // s: wind, rain, water, night, moving
  if (!A) return; const t = A.currentTime; wind.g.setTargetAtTime(.05 + s.wind * .16, t, .6); wind.f.setTargetAtTime(300 + s.wind * 380, t, .6); rainN.g.setTargetAtTime(s.rain * .24, t, .5); water.g.setTargetAtTime(s.water * .16, t, .4);
  nb -= dt; if (nb < 0 && s.night < .4 && s.rain < .3) { nb = rand(.7, 4.5); const f = rand(2300, 4300), k = Math.random(), v = rand(.012, .04); if (k < .4) for (let i = 0; i < 4; i++) tone(f, f * 1.18, .06, v, { at: i * .1, to: amb }); else if (k < .75) { tone(f, f * .8, .16, v, { to: amb }); tone(f * .85, f * 1.1, .14, v, { at: .2, to: amb }); } else for (let i = 0; i < 9; i++) tone(f * 1.1, f, .03, v * .8, { at: i * .05, to: amb }); }
  nc -= dt; if (nc < 0 && s.night > .5 && s.rain < .3) { nc = rand(.5, 1.5); const f = rand(4100, 4700); for (let i = 0; i < 3; i++) tone(f, f, .035, .012, { at: i * .06, to: amb }); }
}
function tune() { // a slow guitar-like tune, never the same twice
  const ch = [[196, 247, 294, 392], [165, 196, 247, 330], [131, 196, 262, 330], [147, 220, 294, 370]], sc = [392, 440, 494, 587, 659, 784]; let bar = 0, last = 3;
  const pluck = (f, at, v) => { tone(f, f, 1.5, v, { type: 'triangle', at, to: mus, a: .006 }); tone(f * 2, f * 2, .5, v * .25, { at, to: mus }); };
  const play = () => { if (A.state === 'running' && vol.music > .01) { const c = ch[bar % 4], rest = bar % 12 > 7; c.forEach((f, i) => pluck(f, i * .3, .09)); c.slice(1).forEach((f, i) => pluck(f, 1.5 + i * .3, .06)); if (!rest) for (let i = 0; i < 4; i++) if (Math.random() < .62) { last = clamp(last + pick([-2, -1, -1, 0, 1, 1, 2]), 0, 5); pluck(sc[last], i * .6 + pick([0, 0, .3]), .085); } bar++; } setTimeout(play, 2400); }; setTimeout(play, 1500);
}
