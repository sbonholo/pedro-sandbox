/* ---------- sound: everything is synthesised with Web Audio, no audio files ---------- */
const Sfx = (() => {
  let ctx = null, master, sfx, mus, noiseBuf, windFilter, windGain, musTimer = 0, nextT = 0, step = 0, stageIdx = 0, musicOn = false, lastRing = 0;
  const TRANS = [0, 3, -2, 5, 2, 7];
  const CHORDS = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      sfx = ctx.createGain(); sfx.connect(master); mus = ctx.createGain(); mus.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const dd = noiseBuf.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
      const wind = ctx.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 400; windFilter.Q.value = 0.7;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      wind.connect(windFilter); windFilter.connect(windGain); windGain.connect(sfx); wind.start();
      apply();
    } catch (e) { ctx = null; return false; }
    return true;
  }
  function apply() { if (!ctx) return; sfx.gain.value = S.set.sound ? 1 : 0; mus.gain.value = S.set.music ? 0.5 : 0; }
  function resume() { if (init() && ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  function suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
  function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = 0, dest = null, cutoff = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (cutoff) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); node = f; }
    node.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, type = 'lowpass', when = 0, slideTo = 0, q = 0.8, dest = null) {
    if (!ctx) return;
    const t = ctx.currentTime + when, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 20), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || sfx); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  const PENT = [0, 2, 4, 7, 9];
  function schedule(i, t) {
    const bar = Math.floor(i / 16) % 4, s = i % 16, ch = CHORDS[bar], tr = TRANS[stageIdx % TRANS.length], when = t - ctx.currentTime;
    const f = (semi) => 110 * Math.pow(2, (semi + tr) / 12);
    if (s % 4 === 0) { tone(120, 0.16, 'sine', 0.5, when, 40, mus); }
    if (s % 2 === 1) noise(0.04, s % 4 === 3 ? 0.07 : 0.04, 7000, 'highpass', when, 0, 0.8, mus);
    if (s === 4 || s === 12) noise(0.09, 0.09, 1800, 'bandpass', when, 0, 0.9, mus);
    if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) tone(f(ch[0] - 12 + (s === 11 ? 12 : 0)), 0.17, 'sawtooth', 0.16, when, 0, mus, 520);
    if (s % 2 === 0) { const order = [0, 1, 2, 1, 2, 0, 1, 2]; tone(f(ch[order[(s / 2) % 8]] + 12 + (s === 6 || s === 14 ? 12 : 0)), 0.12, 'square', 0.045, when, 0, mus, 2600); }
  }
  function tick() {
    if (!ctx || !musicOn || ctx.state !== 'running') return;
    const spb = 60 / Math.min(124 + stageIdx * 4, 156) / 4;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.18) { if (S.set.music) schedule(step, nextT); nextT += spb; step++; }
  }
  return {
    resume, suspend, apply,
    wake() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    setWind(sp) { if (!ctx) return; const t = ctx.currentTime; windGain.gain.setTargetAtTime(0.015 + sp * 0.15, t, 0.2); windFilter.frequency.setTargetAtTime(280 + sp * 2300, t, 0.2); },
    quiet() { if (ctx) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); },
    musicStart(stage) { if (!init()) return; stageIdx = stage; step = 0; nextT = 0; musicOn = true; clearInterval(musTimer); musTimer = setInterval(tick, 50); },
    musicStop() { musicOn = false; clearInterval(musTimer); },
    setStage(stage) { stageIdx = stage; },
    gem(n) { const p = PENT[n % 5] + 12 * (Math.floor(n / 5) % 2); const f = 660 * Math.pow(2, p / 12); tone(f, 0.1, 'triangle', 0.13); tone(f * 2, 0.07, 'sine', 0.05, 0.01); },
    ring() { if (!ctx || ctx.currentTime - lastRing < 0.09) return; lastRing = ctx.currentTime; tone(1500, 0.05, 'sine', 0.025, 0, 1100); },
    hit() { noise(0.4, 0.55, 1100, 'lowpass', 0, 160); tone(190, 0.42, 'sine', 0.5, 0, 42); tone(90, 0.3, 'square', 0.12, 0, 40, null, 600); },
    thud(v) { if (v <= 0.02) return; tone(105, 0.24, 'sine', 0.4 * v, 0, 38); noise(0.16, 0.25 * v, 500, 'lowpass', 0, 120); },
    near() { tone(880, 0.07, 'triangle', 0.1); tone(1320, 0.1, 'triangle', 0.1, 0.06); },
    tear(dur) { tone(90, dur, 'sawtooth', 0.13, 0, 900, null, 1800); noise(dur, 0.2, 300, 'bandpass', 0, 5000, 1.2); },
    boom() { tone(95, 0.95, 'sine', 0.6, 0, 28); noise(0.9, 0.4, 1400, 'lowpass', 0, 90); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.3, 'sine', 0.07, 0.04 * i)); },
    level() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, i * 0.09)); },
    buy() { tone(880, 0.08, 'triangle', 0.14); tone(1318.5, 0.14, 'triangle', 0.14, 0.07); },
    deny() { tone(170, 0.16, 'square', 0.09, 0, 120, null, 900); },
    click() { tone(720, 0.035, 'sine', 0.07); },
    pickup() { tone(520, 0.26, 'sine', 0.18, 0, 1250); tone(1040, 0.2, 'triangle', 0.08, 0.08, 1800); },
    overdrive() { [220, 330, 440].forEach((f) => tone(f, 0.7, 'sawtooth', 0.09, 0, f * 2, null, 2400)); noise(0.6, 0.18, 600, 'bandpass', 0, 6000, 1); },
    go() { tone(440, 0.1, 'square', 0.08, 0, 0, null, 2000); tone(880, 0.22, 'square', 0.1, 0.12, 0, null, 2600); },
  };
})();
