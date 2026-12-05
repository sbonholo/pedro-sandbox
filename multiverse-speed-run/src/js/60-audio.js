/* ---------- sound: everything is synthesised with Web Audio, no audio files ---------- */
const Sfx = (() => {
  let ctx = null, master, sfx, mus, musFilter, noiseBuf, windFilter, windGain, humA, humB, humFilter, humGain, musTimer = 0, nextT = 0, step = 0, musicOn = false, lastRing = 0, lastStep = 0, lastZap = 0, tier = 0;
  let prof = UNIVERSES[0].mus, lap = 0, boss = false, speedN = 0;
  const SCALES = { min: [0, 2, 3, 5, 7, 8, 10], maj: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11] };
  const PROG = [0, 5, 2, 4];                                   // chord roots, as steps of the scale
  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      sfx = ctx.createGain(); sfx.connect(master); mus = ctx.createGain();
      musFilter = ctx.createBiquadFilter(); musFilter.type = 'lowpass'; musFilter.frequency.value = 1400; musFilter.Q.value = 0.6; mus.connect(musFilter); musFilter.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const dd = noiseBuf.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
      const wind = ctx.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 400; windFilter.Q.value = 0.7;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      wind.connect(windFilter); windFilter.connect(windGain); windGain.connect(sfx); wind.start();
      // the runner's own hum: two detuned voices whose pitch climbs with speed
      humA = ctx.createOscillator(); humA.type = 'sawtooth'; humB = ctx.createOscillator(); humB.type = 'square';
      humFilter = ctx.createBiquadFilter(); humFilter.type = 'lowpass'; humFilter.frequency.value = 300; humFilter.Q.value = 2;
      humGain = ctx.createGain(); humGain.gain.value = 0;
      humA.connect(humFilter); humB.connect(humFilter); humFilter.connect(humGain); humGain.connect(sfx); humA.start(); humB.start();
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
  // one sixteenth note of music. Each universe has its own key, scale, tempo and lead sound; a boss fight has its own driving pattern.
  function schedule(i, t) {
    const sc = SCALES[boss ? 'phr' : prof[1]] || SCALES.min, bar = Math.floor(i / 16) % 4, s = i % 16, when = t - ctx.currentTime;
    const deg = (d) => sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), root = PROG[bar];
    const f = (semi) => 110 * Math.pow(2, (semi + prof[0] + (lap % 3) * 2) / 12), lead = prof[3];
    if (s % 4 === 0 || (boss && s % 4 === 2)) tone(boss ? 140 : 120, 0.16, 'sine', 0.5, when, 40, mus);                       // kick
    if (s % 2 === 1 || speedN > 0.6) noise(0.04, s % 4 === 3 ? 0.07 : 0.035 + speedN * 0.02, 7000, 'highpass', when, 0, 0.8, mus);  // hats, busier at speed
    if (s === 4 || s === 12) noise(0.09, 0.09, 1800, 'bandpass', when, 0, 0.9, mus);                                             // snare
    if (boss) {
      tone(f(deg(root) - 12 + (s % 4 === 3 ? 1 : 0)), 0.1, 'sawtooth', 0.17, when, 0, mus, 700);
      if (s === 0 || s === 6 || s === 10) { tone(f(deg(root) + 12), 0.22, 'square', 0.05, when, 0, mus, 1800); tone(f(deg(root + 4) + 12), 0.22, 'square', 0.04, when, 0, mus, 1800); }
      if (s === 14) tone(f(deg(root) + 25), 0.12, 'sawtooth', 0.04, when, f(deg(root) + 13), mus, 3000);
    } else {
      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) tone(f(deg(root) - 12 + (s === 11 ? 12 : 0)), 0.17, 'sawtooth', 0.16, when, 0, mus, 520);
      if (s % 2 === 0) { const order = [0, 2, 4, 2, 4, 0, 2, 4]; tone(f(deg(root + order[(s / 2) % 8]) + 12 + (s === 6 || s === 14 ? 12 : 0)), 0.12, lead, lead === 'triangle' ? 0.08 : 0.045, when, 0, mus, 2600); }
      if (s === 0 && bar % 2 === 0) tone(f(deg(root + 2) + 24), 0.9, 'sine', 0.03, when, 0, mus);                                 // a soft pad note
    }
  }
  function tick() {
    if (!ctx || !musicOn || ctx.state !== 'running') return;
    const bpm = Math.min((prof[2] + lap * 4) * (boss ? 1.12 : 1) * (1 + speedN * 0.06), 176), spb = 60 / bpm / 4;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.18) { if (S.set.music) schedule(step, nextT); nextT += spb; step++; }
  }
  return {
    resume, suspend, apply,
    wake() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    // Called every frame. sp < 0 means "not running": everything fades out. Wind, hum, crackle and the music filter all follow speed.
    drive(sp, accel, power) {
      if (!ctx) return;
      const t = ctx.currentTime;
      if (sp < 0) { windGain.gain.setTargetAtTime(0, t, 0.1); humGain.gain.setTargetAtTime(0, t, 0.1); speedN = 0; tier = 0; return; }
      speedN = sp;
      windGain.gain.setTargetAtTime(0.015 + sp * 0.15, t, 0.2); windFilter.frequency.setTargetAtTime(280 + sp * 2300, t, 0.2);
      const hz = 48 * Math.pow(2, sp * 2.4 + accel * 0.35);
      humA.frequency.setTargetAtTime(hz, t, 0.08); humB.frequency.setTargetAtTime(hz * 0.502, t, 0.08);
      humFilter.frequency.setTargetAtTime(220 + sp * 1900 + accel * 700, t, 0.1); humGain.gain.setTargetAtTime(0.012 + sp * 0.05 + accel * 0.04, t, 0.12);
      musFilter.frequency.setTargetAtTime(1100 + sp * 9000, t, 0.4);
      // each third of the speed range has its own "gear": a rising chirp when you break into the next one
      const now = Math.floor(clamp(sp, 0, 0.999) * 3);
      if (now > tier) { tone(300 + now * 160, 0.35, 'sawtooth', 0.07, 0, 1200 + now * 500, null, 3000); noise(0.3, 0.1, 900, 'bandpass', 0, 5000, 1.5); }
      tier = now;
      if (power > 0.45 && t - lastZap > 0.07 && Math.random() < (power - 0.4) * 0.22) { lastZap = t; noise(0.03 + Math.random() * 0.05, 0.03 + power * 0.035, 3500 + Math.random() * 4000, 'highpass', 0, 0, 2); }
    },
    quiet() { if (ctx) { windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); humGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } },
    musicStart(u) { if (!init()) return; prof = u.mus || UNIVERSES[0].mus; lap = lapOf(G.stage); boss = false; step = 0; nextT = 0; musicOn = true; clearInterval(musTimer); musTimer = setInterval(tick, 50); },
    musicStop() { musicOn = false; boss = false; clearInterval(musTimer); },
    setStage(u) { prof = u.mus || UNIVERSES[0].mus; lap = lapOf(G.stage); },
    musicBoss(on) { boss = on; },
    gem(n) { const p = PENT[n % 5] + 12 * (Math.floor(n / 5) % 2); const f = 660 * Math.pow(2, p / 12); tone(f, 0.1, 'triangle', 0.13); tone(f * 2, 0.07, 'sine', 0.05, 0.01); },
    shard() { [1318.5, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.35, 'sine', 0.1, i * 0.05)); },
    ring() { if (!ctx || ctx.currentTime - lastRing < 0.09) return; lastRing = ctx.currentTime; tone(1500, 0.05, 'sine', 0.025, 0, 1100); },
    step(sp) { if (!ctx || ctx.currentTime - lastStep < 0.05) return; lastStep = ctx.currentTime; const v = 0.13 * (1 - sp * 0.75); tone(95 + sp * 60, 0.06, 'sine', v, 0, 45); noise(0.025, v * 0.5, 2400 + sp * 2000, 'bandpass', 0, 0, 1.2); },
    jump(second) { tone(second ? 420 : 300, 0.16, 'square', 0.07, 0, second ? 980 : 720, null, 2200); noise(0.12, 0.08, 700, 'bandpass', 0, 2600, 1); },
    land() { tone(120, 0.12, 'sine', 0.25, 0, 50); noise(0.07, 0.12, 900, 'lowpass', 0, 200); },
    hit() { noise(0.4, 0.55, 1100, 'lowpass', 0, 160); tone(190, 0.42, 'sine', 0.5, 0, 42); tone(90, 0.3, 'square', 0.12, 0, 40, null, 600); },
    thud(v) { if (v <= 0.02) return; v = Math.min(v, 1.6); tone(105, 0.24, 'sine', 0.4 * v, 0, 38); noise(0.16, 0.25 * v, 500, 'lowpass', 0, 120); },
    near() { tone(880, 0.07, 'triangle', 0.1); tone(1320, 0.1, 'triangle', 0.1, 0.06); },
    lock() { tone(1200, 0.06, 'square', 0.06, 0, 0, null, 3000); tone(1600, 0.09, 'square', 0.06, 0.07, 0, null, 3000); },
    crumble() { noise(0.45, 0.3, 700, 'lowpass', 0, 90); tone(70, 0.4, 'sawtooth', 0.12, 0, 34, null, 400); },
    tear(dur) { tone(90, dur, 'sawtooth', 0.13, 0, 900, null, 1800); noise(dur, 0.2, 300, 'bandpass', 0, 5000, 1.2); tone(45, dur, 'sine', 0.2, 0, 110); },
    boom() { tone(95, 0.95, 'sine', 0.6, 0, 28); noise(0.9, 0.4, 1400, 'lowpass', 0, 90); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 1.3, 'sine', 0.07, 0.04 * i)); },
    sonic() { tone(70, 0.6, 'sine', 0.55, 0, 30); noise(0.5, 0.3, 2400, 'lowpass', 0, 120); noise(0.7, 0.12, 500, 'bandpass', 0.05, 7000, 1.4); },
    record() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone(f, 0.5, 'triangle', 0.12, i * 0.07); tone(f * 2, 0.4, 'sine', 0.04, i * 0.07); }); tone(80, 0.7, 'sine', 0.4, 0, 34); },
    cheer() { [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, i * 0.08)); },
    level() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, i * 0.09)); },
    buy() { tone(880, 0.08, 'triangle', 0.14); tone(1318.5, 0.14, 'triangle', 0.14, 0.07); },
    deny() { tone(170, 0.16, 'square', 0.09, 0, 120, null, 900); },
    click() { tone(720, 0.035, 'sine', 0.07); },
    pickup() { tone(520, 0.26, 'sine', 0.18, 0, 1250); tone(1040, 0.2, 'triangle', 0.08, 0.08, 1800); },
    ready() { tone(660, 0.1, 'triangle', 0.1); tone(990, 0.1, 'triangle', 0.1, 0.09); tone(1320, 0.2, 'triangle', 0.1, 0.18); },
    blitz() { [110, 165, 220].forEach((f) => tone(f, 0.9, 'sawtooth', 0.1, 0, f * 4, null, 3200)); noise(0.8, 0.3, 400, 'bandpass', 0, 8000, 1); for (let i = 0; i < 6; i++) noise(0.05, 0.12, 5000, 'highpass', i * 0.07, 0, 2); },
    overdrive() { [220, 330, 440].forEach((f) => tone(f, 0.7, 'sawtooth', 0.09, 0, f * 2, null, 2400)); noise(0.6, 0.18, 600, 'bandpass', 0, 6000, 1); },
    go() { tone(440, 0.1, 'square', 0.08, 0, 0, null, 2000); tone(880, 0.22, 'square', 0.1, 0.12, 0, null, 2600); },
    count() { tone(520, 0.12, 'square', 0.09, 0, 0, null, 2200); },
    portalNear() { [392, 523.25, 659.25, 880].forEach((f, i) => tone(f, 0.5, 'sine', 0.07, i * 0.1)); },
    portalEnter() { tone(200, 1.1, 'sine', 0.3, 0, 1600); noise(1.0, 0.25, 300, 'bandpass', 0, 6000, 2); [784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, 0.6, 'triangle', 0.06, 0.25 + i * 0.07)); tone(55, 0.9, 'sine', 0.35, 0.2, 30); },
    portalExit() { tone(1600, 0.8, 'sine', 0.22, 0, 180); noise(0.7, 0.2, 5000, 'bandpass', 0, 300, 2); },
    bossIntro() { tone(55, 2.2, 'sawtooth', 0.22, 0, 41, null, 500); tone(58.3, 2.2, 'sawtooth', 0.18, 0, 43, null, 500); noise(2.0, 0.2, 200, 'lowpass', 0, 900); [0, 0.5, 1.0].forEach((w) => tone(82, 0.4, 'square', 0.14, w, 60, null, 700)); },
    bossCast() { tone(180, 0.3, 'sawtooth', 0.09, 0, 520, null, 1800); },
    bossHit() { tone(240, 0.3, 'square', 0.16, 0, 70, null, 1400); noise(0.25, 0.3, 2600, 'bandpass', 0, 500, 1); tone(1200, 0.12, 'sine', 0.1, 0, 2400); },
    bossDie() { [0, 0.25, 0.5, 0.8].forEach((w) => { tone(110, 0.5, 'sine', 0.5, w, 30); noise(0.5, 0.4, 1800, 'lowpass', w, 100); }); [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 1.2, 'triangle', 0.09, 1.1 + i * 0.09)); },
  };
})();
