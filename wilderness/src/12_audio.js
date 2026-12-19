// ===================== PROCEDURAL AUDIO =====================
const AU = { ctx: null, ok: false, t: 0, birdT: 2, owlT: 20, howlT: 30, frogT: 5, chordT: 0, noteT: 2, chord: 0 };
function initAudio() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const C = AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AU.master = C.createGain(); AU.lp = C.createBiquadFilter(); AU.lp.type = 'lowpass'; AU.lp.frequency.value = 20000;
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    AU.master.connect(AU.lp); AU.lp.connect(comp); comp.connect(C.destination);
    AU.sfxG = C.createGain(); AU.sfxG.connect(AU.master); AU.musG = C.createGain(); AU.musG.connect(AU.master); AU.ambG = C.createGain(); AU.ambG.connect(AU.sfxG);
    const mk = (fn) => { const b = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = b.getChannelData(0); fn(d); return b; };
    AU.white = mk(d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    AU.brown = mk(d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
    // music bus with delay
    AU.delay = C.createDelay(1); AU.delay.delayTime.value = .42; const fb = C.createGain(); fb.gain.value = .32; AU.delay.connect(fb); fb.connect(AU.delay); AU.delay.connect(AU.musG);
    // ambience loops
    const loop = (buf, type, f, q = 1) => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = C.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); s.start(); return { s, f: fl, g }; };
    AU.wind = loop(AU.brown, 'lowpass', 500); AU.wind.g.connect(AU.ambG);
    AU.rain = loop(AU.white, 'bandpass', 3500, .4); AU.rain.g.connect(AU.ambG);
    AU.fallP = mkPanner(14); AU.fall = loop(AU.brown, 'bandpass', 700, .5); AU.fall.g.gain.value = 1.4; AU.fall.g.connect(AU.fallP); AU.fallP.connect(AU.ambG);
    AU.fall2 = loop(AU.white, 'lowpass', 2200); AU.fall2.g.gain.value = .35; AU.fall2.g.connect(AU.fallP);
    AU.riverP = mkPanner(6); AU.river = loop(AU.white, 'lowpass', 1300); AU.river.g.gain.value = .32; AU.river.g.connect(AU.riverP); AU.riverP.connect(AU.ambG);
    AU.fireP = mkPanner(3); AU.fire = loop(AU.white, 'bandpass', 2500, .6); AU.fire.g.connect(AU.fireP); AU.fireP.connect(AU.ambG);
    // crickets
    const cr = C.createOscillator(); cr.frequency.value = 4300; const crg = C.createGain(); crg.gain.value = 0; const lfo = C.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 28; const lg = C.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(crg.gain);
    AU.crick = C.createGain(); AU.crick.gain.value = 0; cr.connect(crg); crg.connect(AU.crick); AU.crick.connect(AU.ambG); cr.start(); lfo.start();
    AU.ok = true; applyVolumes();
  } catch (e) { console.warn('audio unavailable', e); }
}
function mkPanner(ref) { const p = AU.ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.maxDistance = 400; p.rolloffFactor = 1.1; return p; }
function setPos(p, x, y, z) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
function applyVolumes() { if (!AU.ok) return; AU.master.gain.value = S.master; AU.musG.gain.value = S.music * .55; AU.sfxG.gain.value = S.sfx; }
function env(g, t0, a, peak, d, sustain = 0) { g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(Math.max(.0001, sustain || .0001), t0 + a + d); }
function noiseHit(dest, t0, dur, type, f, q, peak, buf = AU.white, a = .005, rate = 1) { const C = AU.ctx; const s = C.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = C.createGain(); env(g, t0, a, peak, dur); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t0, Math.random() * 1.5); s.stop(t0 + a + dur + .05); return { fl, g }; }
function tone(dest, t0, type, f0, f1, dur, peak, a = .005) { const C = AU.ctx; const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const g = C.createGain(); env(g, t0, a, peak, dur); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + a + dur + .05); return o; }
function sfx(name, v) {
  if (!AU.ok || G.mode === 'loading') return; const C = AU.ctx, t = C.currentTime, D = AU.sfxG, r = .9 + Math.random() * .2;
  switch (name) {
    case 'step': { const s = v || 'grass'; const P = { grass: ['bandpass', 2400, .8, .09, .16], dirt: ['lowpass', 900, 1, .08, .22], rock: ['highpass', 1800, 1, .05, .18], wood: ['bandpass', 500, 1.2, .07, .3], water: ['bandpass', 1100, .6, .18, .28], snow: ['lowpass', 2200, 1, .12, .2] }[s] || ['bandpass', 2000, 1, .08, .15];
      noiseHit(D, t, P[3], P[0], P[1] * r, P[2], P[4] * .8); if (s === 'wood') tone(D, t, 'sine', 140 * r, 90, .08, .15); if (s === 'rock') tone(D, t, 'triangle', 900 * r, 700, .03, .04); break; }
    case 'land': noiseHit(D, t, .18, 'lowpass', 600, 1, .45); tone(D, t, 'sine', 90, 50, .15, .35); break;
    case 'jump': noiseHit(D, t, .15, 'bandpass', 900, .7, .08, AU.white, .03); break;
    case 'chop': tone(D, t, 'sine', 160 * r, 90, .14, .6); noiseHit(D, t, .12, 'lowpass', 1400 * r, 1, .5); noiseHit(D, t + .01, .25, 'bandpass', 3000, 2, .08); break;
    case 'mine': tone(D, t, 'triangle', 1900 * r, 1700, .25, .14); tone(D, t, 'sine', 2700 * r, 2600, .35, .08); noiseHit(D, t, .08, 'highpass', 2500, 1, .35); break;
    case 'clink': tone(D, t, 'triangle', 2400, 2300, .3, .15); break;
    case 'rockbreak': noiseHit(D, t, .4, 'lowpass', 1200, 1, .6, AU.brown); for (let k = 0; k < 4; k++) tone(D, t + k * .05, 'triangle', 1200 + Math.random() * 1500, 900, .1, .06); break;
    case 'swing': { const n = noiseHit(D, t, .2, 'bandpass', 500, 1.5, .12, AU.white, .05); n.fl.frequency.exponentialRampToValueAtTime(1800, t + .2); break; }
    case 'hit': tone(D, t, 'sine', 120, 60, .15, .5); noiseHit(D, t, .1, 'lowpass', 900, 1, .4); break;
    case 'hurt': tone(D, t, 'sine', 90, 45, .25, .55); noiseHit(D, t, .2, 'lowpass', 700, 1, .35); break;
    case 'pickup': tone(D, t, 'sine', 620 * r, 940 * r, .09, .12); tone(D, t + .05, 'triangle', 940 * r, 1240 * r, .1, .06); break;
    case 'rustle': for (let k = 0; k < 4; k++) noiseHit(D, t + k * .06, .1, 'bandpass', 3200 + Math.random() * 1500, 1, .1); break;
    case 'craft': for (let k = 0; k < 4; k++) { tone(D, t + k * .28, 'triangle', 500 + Math.random() * 200, 300, .05, .1); noiseHit(D, t + k * .28, .05, 'bandpass', 2000, 2, .1); } break;
    case 'craftdone': tone(D, t, 'sine', 523, 523, .5, .12); tone(D, t + .12, 'sine', 784, 784, .7, .12); break;
    case 'build': for (let k = 0; k < 3; k++) { tone(D, t + k * .3 + .15, 'sine', 220 * r, 120, .1, .4); noiseHit(D, t + k * .3 + .15, .08, 'bandpass', 1200, 1, .3); } break;
    case 'eat': for (let k = 0; k < 3; k++) noiseHit(D, t + .35 + k * .2, .08, 'bandpass', 1800 + Math.random() * 1000, 1.5, .25); break;
    case 'drink': for (let k = 0; k < 2; k++) tone(D, t + .6 + k * .35, 'sine', 320, 160, .14, .25); break;
    case 'splash': noiseHit(D, t, .5, 'lowpass', 2200, .7, .5); noiseHit(D, t, .3, 'highpass', 3000, .7, .15); break;
    case 'swim': noiseHit(D, t, .35, 'bandpass', 900, .6, .12, AU.white, .08); break;
    case 'creak': { const o = tone(D, t, 'sawtooth', 70, 50, 1.4, .08, .3); void o; noiseHit(D, t, 1.2, 'bandpass', 300, 3, .25, AU.brown, .2); break; }
    case 'thud': tone(D, t, 'sine', 70, 35, .6, .8); noiseHit(D, t, .7, 'lowpass', 500, 1, .6, AU.brown); noiseHit(D, t + .05, 1.2, 'bandpass', 2500, .5, .15); break;
    case 'ignite': { const n = noiseHit(D, t, .5, 'bandpass', 400, 1, .3, AU.white, .1); n.fl.frequency.exponentialRampToValueAtTime(2500, t + .5); break; }
    case 'thunder': { const vv = v || 1; noiseHit(D, t, 4.5, 'lowpass', 180, 1, 1.2 * vv, AU.brown, .08); noiseHit(D, t + .3, 3, 'lowpass', 90, 1, .9 * vv, AU.brown, .5); if (vv > .8) noiseHit(D, t, .3, 'highpass', 1500, .5, .5); break; }
    case 'discover': [0, 3, 5, 7, 10].forEach((s, k) => { const f = 392 * Math.pow(2, s / 12); tone(D, t + k * .13, 'sine', f, f, 1.4, .1); tone(AU.delay, t + k * .13, 'sine', f * 2, f * 2, .8, .03); }); break;
    case 'quest': [0, 4, 7, 12].forEach((s, k) => tone(D, t + k * .1, 'triangle', 440 * Math.pow(2, s / 12), 440 * Math.pow(2, s / 12), .6, .08)); break;
    case 'chime': for (let k = 0; k < 8; k++) { const f = 1046 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][k] / 12); tone(D, t + k * .09, 'sine', f, f, 2, .05); tone(AU.delay, t + k * .09, 'sine', f, f, 1, .03); } break;
    case 'deny': tone(D, t, 'square', 150, 120, .12, .05); break;
    case 'break': noiseHit(D, t, .15, 'highpass', 2000, 1, .4); tone(D, t, 'triangle', 400, 200, .2, .2); break;
    case 'sleep': [12, 7, 4, 0].forEach((s, k) => tone(D, t + k * .3, 'sine', 330 * Math.pow(2, s / 12), 330 * Math.pow(2, s / 12), 1.2, .06)); break;
    case 'click': tone(D, t, 'sine', 900, 700, .04, .05); break;
  }
}
function sfx3(name, pos, vol = 1) {
  if (!AU.ok || G.mode !== 'play') return; const C = AU.ctx, t = C.currentTime; const d = Math.hypot(pos.x - PL.pos.x, pos.z - PL.pos.z); if (d > 160) return;
  const p = mkPanner(6); setPos(p, pos.x, pos.y + 1, pos.z); const g = C.createGain(); g.gain.value = vol; g.connect(p); p.connect(AU.sfxG); const r = .9 + Math.random() * .2;
  switch (name) {
    case 'deer': if (Math.random() < .5) noiseHit(g, t, .16, 'bandpass', 900, 1, .5); else { const o = tone(g, t, 'sine', 520 * r, 420, .35, .25, .03); const l = C.createOscillator(); l.frequency.value = 18; const lg = C.createGain(); lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + .4); } break;
    case 'wolf': if (Math.random() < .6 && d > 15) { const o = C.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(380 * r, t); o.frequency.linearRampToValueAtTime(640 * r, t + .7); o.frequency.linearRampToValueAtTime(600 * r, t + 2); o.frequency.linearRampToValueAtTime(420 * r, t + 2.8); const l = C.createOscillator(); l.frequency.value = 5; const lg = C.createGain(); lg.gain.value = 9; l.connect(lg); lg.connect(o.frequency); const gg = C.createGain(); gg.gain.setValueAtTime(.0001, t); gg.gain.linearRampToValueAtTime(.35, t + .4); gg.gain.linearRampToValueAtTime(.3, t + 2.2); gg.gain.exponentialRampToValueAtTime(.0001, t + 3); o.connect(gg); gg.connect(g); o.start(t); l.start(t); o.stop(t + 3.1); l.stop(t + 3.1); }
      else { tone(g, t, 'sawtooth', 160 * r, 110, .35, .2); noiseHit(g, t, .3, 'lowpass', 900, 1, .4); } break;
    case 'bear': tone(g, t, 'sawtooth', 75 * r, 55, 1.1, .45, .1); noiseHit(g, t, 1, 'lowpass', 500, 1, .6, AU.brown, .1); break;
    case 'fox': tone(g, t, 'square', 950 * r, 700, .09, .08); tone(g, t + .14, 'square', 900 * r, 650, .09, .06); break;
    case 'squeak': tone(g, t, 'sine', 1600 * r, 1200, .12, .15); break;
    case 'birdflap': for (let k = 0; k < 6; k++) noiseHit(g, t + k * .05, .04, 'bandpass', 1800, 1, .12); break;
    case 'chirp': { const n = 2 + (Math.random() * 4 | 0), base = 2600 + Math.random() * 2200; for (let k = 0; k < n; k++) tone(g, t + k * (.08 + Math.random() * .08), 'sine', base * (1 + Math.random() * .25), base * (.8 + Math.random() * .5), .06 + Math.random() * .06, .05); break; }
    case 'owl': tone(g, t, 'sine', 380, 340, .35, .12, .08); tone(g, t + .55, 'sine', 380, 330, .55, .12, .08); break;
    case 'frog': for (let k = 0; k < 3; k++) tone(g, t + k * .12, 'square', 190 * r, 170, .06, .05); break;
    case 'moss': tone(g, t, 'sine', 70, 60, 1.5, .3, .4); break;
  }
  setTimeout(() => { try { p.disconnect(); g.disconnect(); } catch (e) { } }, 4000);
}
function updateAudio(dt) {
  if (!AU.ok) return; const C = AU.ctx, L = C.listener, cam = G.camera, t = C.currentTime;
  cam.getWorldDirection(_v1);
  if (L.positionX) { L.positionX.value = cam.position.x; L.positionY.value = cam.position.y; L.positionZ.value = cam.position.z; L.forwardX.value = _v1.x; L.forwardY.value = _v1.y; L.forwardZ.value = _v1.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(cam.position.x, cam.position.y, cam.position.z); L.setOrientation(_v1.x, _v1.y, _v1.z, 0, 1, 0); }
  const play = G.mode === 'play' && !G.paused; const k = 1 - Math.exp(-dt * 2);
  const indoor = indoorFactor(PL.pos.x, PL.pos.y + 1, PL.pos.z);
  const windT = play ? (.04 + G.uniforms.uWind.value * .22 + Math.max(0, PL.pos.y - 40) * .004) * (1 - indoor * .7) : .03;
  AU.wind.g.gain.value += (windT - AU.wind.g.gain.value) * k; AU.wind.f.frequency.value = 300 + G.uniforms.uWind.value * 500;
  AU.rain.g.gain.value += ((play ? ENV.rain * .32 * (PL.sheltered ? .6 : 1) : 0) - AU.rain.g.gain.value) * k;
  AU.crick.gain.value += ((play ? ENV.night * .012 * (1 - ENV.rain) * (1 - ENV.snow) * (PL.pos.y < 40 ? 1 : 0) : 0) - AU.crick.gain.value) * k;
  setPos(AU.fallP, FALL.x, 8, FALL.z); AU.fall.g.gain.value = play ? 1.4 : 0; AU.fall2.g.gain.value = play ? .35 : 0;
  AU.t -= dt; if (AU.t <= 0) { AU.t = .3; const R = riverQuery(PL.pos.x, PL.pos.z); if (R.river >= 0) { const s = RIVERS[R.river].segs; let best = null, bd = 1e9; for (const sg of s) { const d = (sg.ax - PL.pos.x) ** 2 + (sg.az - PL.pos.z) ** 2; if (d < bd) { bd = d; best = sg; } } if (best) setPos(AU.riverP, best.ax, R.s, best.az); } AU.river.g.gain.value = play ? .32 : 0;
    let fire = null, fd = 1e9; for (const o of STRUCTS) if (o.type === 'campfire' && o.lit) { const d = (o.x - PL.pos.x) ** 2 + (o.z - PL.pos.z) ** 2; if (d < fd) { fd = d; fire = o; } }
    if (fire && fd < 900) { setPos(AU.fireP, fire.x, fire.y + .5, fire.z); AU.fire.g.gain.value = play ? .18 + Math.random() * .1 : 0; } else AU.fire.g.gain.value = 0; }
  AU.lp.frequency.value += ((ENV.underwater ? 700 : 20000) - AU.lp.frequency.value) * (ENV.underwater ? .3 : .1);
  if (!play) return;
  // ambient life
  AU.birdT -= dt; if (AU.birdT <= 0) { AU.birdT = .8 + Math.random() * 3; if (ENV.sunEl > .05 && ENV.rain < .4 && PL.pos.y < 45 && !ENV.underwater) { const a = Math.random() * TAU, d = 12 + Math.random() * 30; sfx3('chirp', _v2.set(PL.pos.x + Math.cos(a) * d, PL.pos.y + 6, PL.pos.z + Math.sin(a) * d), .7); } }
  AU.owlT -= dt; if (AU.owlT <= 0) { AU.owlT = 25 + Math.random() * 40; if (ENV.night > .6) { const a = Math.random() * TAU; sfx3('owl', _v2.set(PL.pos.x + Math.cos(a) * 35, PL.pos.y + 10, PL.pos.z + Math.sin(a) * 35), 1); } }
  AU.howlT -= dt; if (AU.howlT <= 0) { AU.howlT = 40 + Math.random() * 60; if (ENV.night > .6) { const w = ANIMALS.find(a => a.type === 'wolf' && !a.dead && a.dP > 40 && a.dP < 150); if (w) sfx3('wolf', w.pos, 1.2); } }
  AU.frogT -= dt; if (AU.frogT <= 0) { AU.frogT = 1 + Math.random() * 3; const M = LAKES[1]; if (ENV.night > .3 && Math.hypot(PL.pos.x - M.x, PL.pos.z - M.z) < 80) sfx3('frog', _v2.set(M.x + (Math.random() - .5) * 40, M.level, M.z + (Math.random() - .5) * 40), .8); }
  updateMusic(dt);
}
// generative ambient score
const PENTA = [0, 2, 4, 7, 9];
const CHORDS = [[0, 7, 12, 16], [-3, 4, 9, 12], [-7, 0, 5, 9], [-5, 2, 7, 11]];
function updateMusic(dt) {
  if (S.music <= 0) return; const C = AU.ctx, t = C.currentTime; const night = ENV.night > .5; const root = night ? 146.8 : 196;
  AU.chordT -= dt;
  if (AU.chordT <= 0) {
    AU.chordT = night ? 12 : 9; const ch = CHORDS[AU.chord++ % CHORDS.length];
    for (const s of ch) { const f = root * Math.pow(2, s / 12); for (const det of [-4, 4]) { const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; const fl = C.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = night ? 600 : 1000; const g = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.022, t + 3); g.gain.linearRampToValueAtTime(.018, t + AU.chordT - 2); g.gain.linearRampToValueAtTime(.0001, t + AU.chordT + 2.5); o.connect(fl); fl.connect(g); g.connect(AU.musG); o.start(t); o.stop(t + AU.chordT + 3); } }
  }
  AU.noteT -= dt;
  if (AU.noteT <= 0) { AU.noteT = (night ? 2.2 : 1.4) + Math.random() * 2.5; if (Math.random() < .7) { const s = PENTA[Math.random() * 5 | 0] + 12 * (1 + (Math.random() * 2 | 0)); const f = root * Math.pow(2, s / 12); tone(AU.musG, t, 'sine', f, f, 2.2, .035, .01); tone(AU.delay, t, 'sine', f, f, 1.2, .02, .01); tone(AU.musG, t, 'triangle', f * 2, f * 2, .6, .008); } }
}
