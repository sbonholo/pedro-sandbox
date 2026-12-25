let ac, master, music, on = true, nextT = 0, step = 0, scale = [0, 2, 4, 7, 9], root = 220, lastPop = 0;
export const setSound = v => { on = v; if (master) master.gain.setTargetAtTime(v ? 0.55 : 0, ac.currentTime, 0.05); };
export function wake() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = on ? 0.55 : 0; const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination); music = ac.createGain(); music.gain.value = 0.2; music.connect(master); } if (ac.state === 'suspended') ac.resume(); } catch { ac = null; } }
export const sleep = () => { try { ac && ac.suspend(); } catch { /* fine */ } };
function tone(f0, f1, d, type = 'sine', g = 0.3, when = 0, out = master) { if (!ac || !on) return; const t = ac.currentTime + when, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + 0.03); }
let nb; function noise(d, f, g, when = 0, q = 0.8, f2) { if (!ac || !on) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const D = nb.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1; } const t = ac.currentTime + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = nb; s.loop = true; b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2 || f * 0.3, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(a); a.connect(master); s.start(t); s.stop(t + d); }
export const sfx = {
  pop(tier, combo) { if (!ac) return; const t = ac.currentTime; if (t - lastPop < 0.045) return; lastPop = t; const f = 620 * Math.pow(0.84, tier - 1) * Math.pow(1.059, Math.min(combo, 24) * 0.5); tone(f, f * 1.9, 0.09, 'sine', 0.26); if (tier > 4) { tone(f * 0.5, f * 0.25, 0.22, 'triangle', 0.3); noise(0.22, 900, 0.16); } if (tier > 7) { tone(90, 38, 0.5, 'sine', 0.5); noise(0.6, 600, 0.3); } },
  grow() { [0, 4, 7, 12, 16].forEach((n, i) => tone(330 * Math.pow(2, n / 12), 330 * Math.pow(2, n / 12), 0.26, 'triangle', 0.24, i * 0.07)); noise(0.7, 400, 0.12, 0, 1, 3000); },
  big() { tone(210, 150, 0.13, 'triangle', 0.16); },
  gust() { noise(0.5, 500, 0.35, 0, 1.5, 2400); },
  zap() { noise(0.14, 9000, 0.6); noise(1.3, 700, 0.6, 0.05); tone(1400, 60, 0.22, 'sawtooth', 0.22); tone(70, 32, 1.0, 'sine', 0.6, 0.05); },
  ready() { tone(880, 880, 0.12, 'sine', 0.16); tone(1318, 1318, 0.22, 'sine', 0.16, 0.1); },
  star(i) { const f = 660 * Math.pow(2, [0, 4, 7][i] / 12); tone(f, f, 0.5, 'triangle', 0.3); tone(f * 2, f * 2, 0.4, 'sine', 0.12, 0.03); },
  burp() { if (!ac) return; for (let i = 0; i < 14; i++) tone(120 - i * 3 + (i % 3) * 14, 88 - i * 2, 0.09, 'sawtooth', 0.22, i * 0.05); },
  gulp() { tone(300, 60, 0.45, 'triangle', 0.5); noise(0.5, 1200, 0.35); [0, 7, 12].forEach((n, i) => tone(392 * Math.pow(2, n / 12), 392 * Math.pow(2, n / 12), 0.22, 'triangle', 0.24, 0.18 + i * 0.08)); },
  lose() { [0, -3, -7, -12].forEach((n, i) => tone(330 * Math.pow(2, n / 12), 320 * Math.pow(2, n / 12), 0.24, 'triangle', 0.28, i * 0.12)); noise(0.9, 1500, 0.3); },
  crash(t) { noise(0.5 + t * 0.07, 500 + 900 / t, 0.4, 0, 1.2, 90); noise(0.35, 2600, 0.14, 0.05); tone(80, 34, 0.5, 'sine', 0.4); },
  thunder() { noise(2.6, 260, 0.55, 0.35, 0.8, 50); noise(0.9, 900, 0.2, 0.3, 0.8, 120); },
  power() { [0, 5, 9, 12, 17].forEach((n, i) => tone(440 * Math.pow(2, n / 12), 440 * Math.pow(2, n / 12), 0.2, 'triangle', 0.22, i * 0.05)); },
  click() { tone(520, 760, 0.06, 'sine', 0.16); },
};
export function tune(key) { [root, scale] = key === 'ocean' ? [174.6, [0, 3, 5, 7, 10]] : key === 'beach' ? [261.6, [0, 2, 4, 7, 9]] : [220, [0, 2, 4, 7, 11]]; }
const BASS = [0, 0, 3, 4], MEL = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 3, 5, 4, 2, 1, -1];
export function musicTick() { if (!ac || !on || ac.state !== 'running') return; if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05; while (nextT < ac.currentTime + 0.25) { const w = nextT - ac.currentTime, bar = Math.floor(step / 16) % 4, n = d => root * Math.pow(2, (scale[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12); if (step % 4 === 0) tone(n(BASS[bar]) / 2, n(BASS[bar]) / 2, 0.42, 'triangle', 0.55, w, music); if (step % 2 === 0 || step % 7 === 3) { const m = MEL[(step + bar * 3) % 16]; tone(n(m + BASS[bar] + 5), n(m + BASS[bar] + 5), 0.3, 'sine', step % 4 ? 0.28 : 0.42, w, music); } if (step % 8 === 4) tone(n(BASS[bar] + 7), n(BASS[bar] + 7), 0.6, 'sine', 0.2, w, music); step++; nextT += 0.17; } }
