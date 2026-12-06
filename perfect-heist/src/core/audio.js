// All sound is synthesised with the Web Audio API (no audio files). Three separate buses:
// music, dialogue and effects, each with its own volume. Two reverbs (grand hall, small room)
// are cross-faded as the player moves between rooms.
let ctx = null, master, buses = {}, revBig, revSmall, sendBig, sendSmall, noiseBuf;
let musicState = null, ambState = null;
const vol = { master: 0.8, music: 0.6, dialogue: 0.9, effects: 0.9 };

function impulse(seconds, decay) {
  const n = Math.floor(ctx.sampleRate * seconds); const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}

export const audio = {
  ready: false,
  init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = vol.master;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    for (const k of ['music', 'dialogue', 'effects']) { buses[k] = ctx.createGain(); buses[k].gain.value = vol[k]; buses[k].connect(master); }
    revBig = ctx.createConvolver(); revBig.buffer = impulse(3.6, 2.4); revSmall = ctx.createConvolver(); revSmall.buffer = impulse(1.1, 3.2);
    sendBig = ctx.createGain(); sendSmall = ctx.createGain(); sendBig.gain.value = 0.35; sendSmall.gain.value = 0.1;
    buses.effects.connect(sendBig); buses.effects.connect(sendSmall); buses.dialogue.connect(sendBig); buses.dialogue.connect(sendSmall);
    sendBig.connect(revBig); sendSmall.connect(revSmall); revBig.connect(master); revSmall.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.ready = true; startAmbience(); startMusic();
  },
  setVolume(k, v) { vol[k] = v; if (!ctx) return; (k === 'master' ? master : buses[k]).gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
  suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
  resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
  // Reverb and room tone follow the room: size 0 (small, dry) .. 1 (grand hall).
  setRoom(size, tone = 400) {
    if (!ctx) return; const t = ctx.currentTime;
    sendBig.gain.setTargetAtTime(0.08 + size * 0.5, t, 0.5); sendSmall.gain.setTargetAtTime(0.28 - size * 0.2, t, 0.5);
    if (ambState) { ambState.filter.frequency.setTargetAtTime(tone, t, 0.8); ambState.gain.gain.setTargetAtTime(0.035 + size * 0.03, t, 0.8); }
  },
  setListener(p, fwd) {
    if (!ctx) return; const l = ctx.listener;
    if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = fwd.x; l.forwardY.value = fwd.y; l.forwardZ.value = fwd.z; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
    else { l.setPosition(p.x, p.y, p.z); l.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
  },
  setTension(x) { if (musicState) musicState.tension = x; },
  play(name, pos, arg) { if (!ctx || ctx.state !== 'running') return; const f = SFX[name]; if (f) f(out(pos, name), ctx.currentTime, arg); },
};

// Output node: spatialised if a position is given.
function out(pos, name) {
  const bus = name && name.startsWith('voice') ? buses.dialogue : buses.effects;
  if (!pos) return bus;
  const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.5; p.rolloffFactor = 1.4; p.maxDistance = 60;
  if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y ?? 1.5; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y ?? 1.5, pos.z);
  p.connect(bus); return p;
}
function noise(dest, t, dur, { type = 'bandpass', f = 1000, q = 1, g = 0.3, f2 = null, attack = 0.002 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
  const gn = ctx.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + attack); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(gn); gn.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(dest, t, dur, f, { type = 'sine', g = 0.2, f2 = null, attack = 0.005 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const gn = ctx.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + attack); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn); gn.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function bell(dest, t, f, g = 0.25, dur = 2.2) { [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(dest, t, dur / (1 + i * 0.6), f * m, { g: g / (1 + i * 1.5) })); }

export const CHIME_NOTES = [392, 493.9, 587.3, 784];
const SFX = {
  step(d, t, a) {
    const s = a?.surface || 'marble', v = (a?.vol ?? 1) * (0.85 + Math.random() * 0.3), det = 0.9 + Math.random() * 0.2;
    if (s === 'marble') { noise(d, t, 0.05, { f: 2600 * det, q: 1.5, g: 0.2 * v }); tone(d, t, 0.09, 150 * det, { g: 0.22 * v, f2: 70 }); }
    else if (s === 'wood') { tone(d, t, 0.12, 110 * det, { g: 0.3 * v, f2: 60, type: 'triangle' }); noise(d, t, 0.06, { f: 900 * det, q: 1, g: 0.14 * v }); if (Math.random() < 0.12) tone(d, t + 0.02, 0.2, 320 * det, { g: 0.03 * v, f2: 380, type: 'sawtooth' }); }
    else if (s === 'carpet') { noise(d, t, 0.11, { type: 'lowpass', f: 420 * det, g: 0.2 * v, attack: 0.01 }); }
    else { noise(d, t, 0.08, { f: 1400 * det, q: 0.7, g: 0.2 * v }); tone(d, t, 0.08, 95 * det, { g: 0.2 * v, f2: 55 }); noise(d, t + 0.03, 0.06, { type: 'highpass', f: 3000, g: 0.04 * v }); }
  },
  land(d, t) { tone(d, t, 0.16, 90, { g: 0.4, f2: 45 }); noise(d, t, 0.1, { type: 'lowpass', f: 500, g: 0.3 }); },
  click(d, t) { noise(d, t, 0.03, { f: 3200, q: 3, g: 0.3 }); tone(d, t, 0.04, 900, { g: 0.1, type: 'square' }); },
  clunk(d, t) { tone(d, t, 0.25, 120, { g: 0.5, f2: 50, type: 'triangle' }); noise(d, t, 0.12, { f: 600, q: 0.8, g: 0.35 }); noise(d, t + 0.06, 0.05, { f: 2500, q: 2, g: 0.15 }); },
  ratchet(d, t) { for (let i = 0; i < 5; i++) noise(d, t + i * 0.055, 0.03, { f: 2000 + i * 150, q: 4, g: 0.22 }); },
  grind(d, t, a) { const dur = a?.dur || 1.6; noise(d, t, dur, { type: 'lowpass', f: 180, f2: 260, g: 0.5, attack: 0.15 }); noise(d, t, dur, { f: 700, q: 0.6, g: 0.12, attack: 0.2 }); tone(d, t, dur, 48, { g: 0.25, f2: 40, type: 'sawtooth', attack: 0.2 }); },
  door(d, t) { tone(d, t, 0.7, 180, { g: 0.05, f2: 320, type: 'sawtooth', attack: 0.1 }); noise(d, t, 0.6, { f: 500, q: 2, g: 0.1, attack: 0.1 }); tone(d, t + 0.62, 0.2, 90, { g: 0.3, f2: 50 }); },
  drawer(d, t) { noise(d, t, 0.35, { f: 800, f2: 400, q: 1, g: 0.18, attack: 0.05 }); tone(d, t + 0.33, 0.1, 140, { g: 0.2, f2: 80 }); },
  glass(d, t) { noise(d, t, 0.5, { type: 'highpass', f: 4000, g: 0.05, attack: 0.1 }); tone(d, t, 0.6, 1800, { g: 0.03, f2: 2100 }); tone(d, t + 0.5, 0.15, 220, { g: 0.15, f2: 120 }); },
  pickup(d, t) { tone(d, t, 0.12, 660, { g: 0.15 }); tone(d, t + 0.08, 0.2, 990, { g: 0.15 }); noise(d, t, 0.08, { f: 1200, g: 0.08 }); },
  paper(d, t) { noise(d, t, 0.25, { type: 'highpass', f: 2500, g: 0.12, attack: 0.04 }); noise(d, t + 0.12, 0.18, { f: 4000, q: 1, g: 0.08, attack: 0.03 }); },
  coinThrow(d, t) { noise(d, t, 0.2, { type: 'highpass', f: 1500, f2: 5000, g: 0.08, attack: 0.05 }); },
  coin(d, t) { [0, 0.13, 0.22, 0.28].forEach((o, i) => { tone(d, t + o, 0.5, 4200 - i * 150, { g: 0.2 / (i + 1) }); tone(d, t + o, 0.35, 6100, { g: 0.1 / (i + 1) }); }); },
  chime(d, t, a) { bell(d, t, CHIME_NOTES[a?.i ?? 0], 0.3); },
  wrong(d, t) { tone(d, t, 0.3, 180, { g: 0.2, type: 'sawtooth', f2: 120 }); tone(d, t, 0.3, 190, { g: 0.15, type: 'square', f2: 126 }); },
  solve(d, t) { [523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(d, t + i * 0.13, f, 0.2, 2.5)); noise(d, t, 1.4, { type: 'highpass', f: 5000, g: 0.04, attack: 0.5 }); },
  discover(d, t) { [659.3, 880, 1318.5].forEach((f, i) => bell(d, t + i * 0.09, f, 0.14, 1.8)); },
  beam(d, t) { tone(d, t, 0.8, 300, { g: 0.12, f2: 1200, attack: 0.3 }); tone(d, t, 0.8, 303, { g: 0.1, f2: 1210, type: 'triangle', attack: 0.3 }); },
  spotted(d, t) { tone(d, t, 0.5, 220, { g: 0.22, type: 'sawtooth', f2: 440 }); tone(d, t, 0.5, 277, { g: 0.16, type: 'sawtooth', f2: 554 }); noise(d, t, 0.3, { f: 1800, g: 0.1 }); },
  suspicious(d, t) { tone(d, t, 0.35, 330, { g: 0.12, type: 'triangle', f2: 392 }); },
  calm(d, t) { tone(d, t, 0.5, 392, { g: 0.1, type: 'triangle', f2: 262 }); },
  caught(d, t) { [220, 207, 196, 147].forEach((f, i) => tone(d, t + i * 0.16, 0.5, f, { g: 0.22, type: 'sawtooth' })); },
  alarm(d, t) { for (let i = 0; i < 3; i++) { tone(d, t + i * 0.5, 0.25, 880, { g: 0.12, type: 'square' }); tone(d, t + i * 0.5 + 0.25, 0.25, 660, { g: 0.12, type: 'square' }); } },
  ui(d, t) { tone(d, t, 0.06, 1200, { g: 0.07 }); },
  uiOpen(d, t) { tone(d, t, 0.12, 500, { g: 0.07, f2: 900 }); },
  // Guard and radio "speech": a short formant murmur. Real voice acting is not available, so lines are subtitled.
  voice(d, t, a) { const n = a?.n || 5, base = a?.pitch || 115; for (let i = 0; i < n; i++) { const tt = t + i * 0.13, f = base * (0.9 + Math.random() * 0.35); const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, tt); o.frequency.linearRampToValueAtTime(f * (0.85 + Math.random() * 0.3), tt + 0.1); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500 + Math.random() * 1100; bp.Q.value = 4; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.5, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.11); o.connect(bp); bp.connect(g); g.connect(d); o.start(tt); o.stop(tt + 0.14); } },
  voiceRadio(d, t, a) { noise(d, t, 0.06, { f: 2500, q: 1, g: 0.12 }); SFX.voice(d, t + 0.05, { n: a?.n || 6, pitch: 210 }); noise(d, t + 0.05 + (a?.n || 6) * 0.13, 0.05, { f: 2500, q: 1, g: 0.1 }); },
  finale(d, t) { [130.8, 196, 261.6, 329.6, 392, 523.3].forEach((f, i) => { tone(d, t + i * 0.25, 5 - i * 0.3, f, { g: 0.1, type: 'triangle', attack: 0.8 }); tone(d, t + i * 0.25, 5 - i * 0.3, f * 1.005, { g: 0.07, type: 'sawtooth', attack: 1.2 }); }); bell(d, t + 1.6, 1046.5, 0.15, 4); },
};

function startAmbience() {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; const g = ctx.createGain(); g.gain.value = 0.04;
  s.connect(f); f.connect(g); g.connect(buses.effects); s.start();
  const hum = ctx.createOscillator(); hum.frequency.value = 58; const hg = ctx.createGain(); hg.gain.value = 0.012; hum.connect(hg); hg.connect(buses.effects); hum.start();
  ambState = { filter: f, gain: g };
  // Distant one-off sounds: building creaks, far thunder, a clock.
  const loop = () => {
    if (ctx.state === 'running') {
      const t = ctx.currentTime, r = Math.random(), pos = { x: (Math.random() - 0.5) * 60, y: 6, z: (Math.random() - 0.5) * 60 };
      if (r < 0.4) { const d = out(pos); tone(d, t, 0.5, 70 + Math.random() * 40, { g: 0.12, f2: 60, type: 'sawtooth', attack: 0.2 }); }
      else if (r < 0.65) noise(buses.effects, t, 3.5, { type: 'lowpass', f: 90, g: 0.16, attack: 0.6 });
      else { const d = out(pos); for (let i = 0; i < 4; i++) noise(d, t + i, 0.03, { f: 3000, q: 6, g: 0.14 }); }
    }
    setTimeout(loop, 9000 + Math.random() * 14000);
  };
  setTimeout(loop, 6000);
}

// Generative score: slow minor-key pads, sparse plucked notes, and a pulse that only enters with tension.
function startMusic() {
  musicState = { tension: 0, bar: 0 };
  const chords = [[110, 164.8, 220, 261.6], [98, 146.8, 196, 246.9], [87.3, 130.8, 174.6, 220], [82.4, 123.5, 164.8, 207.7]];
  const padGain = ctx.createGain(); padGain.gain.value = 0.5; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; padGain.connect(lp); lp.connect(buses.music); lp.connect(sendBig);
  const bar = 6.4;
  const tick = () => {
    if (ctx.state === 'running') {
      const t = ctx.currentTime + 0.1, ch = chords[musicState.bar % 4], ten = musicState.tension;
      ch.forEach((f, i) => { for (const det of [-3, 3]) { const o = ctx.createOscillator(); o.type = i === 0 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = det + (Math.random() - 0.5) * 4; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + bar * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + bar * 1.15); o.connect(g); g.connect(padGain); o.start(t); o.stop(t + bar * 1.2); } });
      const plucks = 1 + ((Math.random() * 3) | 0);
      for (let i = 0; i < plucks; i++) { const f = ch[1 + ((Math.random() * 3) | 0)] * (Math.random() < 0.5 ? 2 : 4), tt = t + Math.random() * bar; tone(buses.music, tt, 1.6, f, { g: 0.035, type: 'triangle' }); tone(sendBig, tt, 1.6, f, { g: 0.03 }); }
      if (ten > 0.15) { const n = 16; for (let i = 0; i < n; i++) { const tt = t + i * bar / n; tone(buses.music, tt, 0.16, ch[0] / 2, { g: 0.1 * ten, type: 'sawtooth', f2: ch[0] / 2.1 }); if (ten > 0.6 && i % 2) noise(buses.music, tt, 0.04, { type: 'highpass', f: 6000, g: 0.04 * ten }); } }
      lp.frequency.setTargetAtTime(700 + ten * 1500, t, 1);
      musicState.bar++;
    }
    setTimeout(tick, bar * 1000);
  };
  tick();
}
