// Fishing from the end of the pier: cast, wait for the bite, then keep the green zone on the fish.
import * as THREE from 'three';
import {g, save} from './state.js';
import {PL} from './world.js';
import {FISH, RODS} from './data.js';
import {G, clamp, lerp, angLerp, fmt, matOf} from './util.js';
import * as ui from './ui.js';
import {sfx} from './audio.js';

let bob, line, tip = new THREE.Vector3(), lp;
const FISH_SVG = c => `<svg viewBox="0 0 46 30"><path d="M4 15c6-11 22-12 30 0-8 12-24 11-30 0z" fill="${c}" stroke="#43281a" stroke-width="2"/><path d="M33 15l10-8v16z" fill="${c}" stroke="#43281a" stroke-width="2" stroke-linejoin="round"/><circle cx="13" cy="13" r="2" fill="#43281a"/></svg>`;

export function initFishing() {
  g.fishing = null;
  bob = new THREE.Group(); const a = new THREE.Mesh(G.sph8, matOf('#ff4f5e')), b = new THREE.Mesh(G.half, matOf('#ffffff')); a.scale.setScalar(0.34); b.scale.setScalar(0.35); bob.add(a, b); bob.visible = false; g.scene.add(bob);
  lp = new Float32Array(6); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); line = new THREE.Line(lg, new THREE.LineBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.8})); line.frustumCulled = false; line.visible = false; g.scene.add(line);
  g.startFishing = start; g.fishCmd = cmd;
}
function start() {
  const s = g.sv; if (!s.rod) { sfx('no'); ui.toast('You need a fishing rod. The Tool Shed sells one.'); return; }
  g.letGo(true); g.fishing = {st: 'cast', t: 0, bx: PL.fish.x + (Math.random() - 0.5) * 3, bz: PL.pier.z1 + 6 + Math.random() * 3, msg: ''};
  g.focus = {x: PL.fish.x, y: 2.6, z: PL.pier.z1 + 1, d: 11.5, p: 0.36, yaw: 0.55}; g.tools.rod.visible = true; bob.visible = line.visible = true;
  render(); ui.openSheet('fishp'); ui.$('acts').classList.add('off'); sfx('tap');
}
function stop() { g.fishing = null; g.focus = null; bob.visible = line.visible = false; g.tools.rod.visible = false; if (ui.sheetOpen() === 'fishp') ui.closeSheet(); ui.$('acts').classList.remove('off'); g.autoGrab = true; save(); }
function pickFish() {
  const s = g.sv, rod = RODS[s.rod], night = g.W.night > 0.6; let tot = 0; const w = FISH.map(f => { const x = ((night && f.night) || f.w) * (f.rare ? rod.rare : 1); tot += x; return x; });
  let r = Math.random() * tot; for (let i = 0; i < FISH.length; i++) if ((r -= w[i]) <= 0) return FISH[i]; return FISH[0];
}
function render() {
  const f = g.fishing, e = ui.$('fishB'); if (!f) return; let h = '';
  if (f.st === 'cast' || f.st === 'wait') h = `<h2>${f.msg || 'Waiting for a bite...'}</h2><p>Watch the float. Tap Hook when it dips.</p><button class="btn no wide" data-a="fishx">Stop fishing</button>`;
  else if (f.st === 'bite') h = `<h2>A bite!</h2><p>Quick!</p><button class="btn pk wide" data-a="hook">Hook it!</button>`;
  else if (f.st === 'reel') h = `<h2>Reel it in</h2><p>Hold to move the green zone right. Let go and it slides left. Keep the fish inside.</p><div class="reel" id="reel"><div class="zone" id="rz"></div><div class="fi" id="rf">${FISH_SVG(f.fish.col)}</div></div><div class="bar" id="rb"><i></i></div>`;
  else if (f.st === 'done') h = `<h2>${f.win ? (f.fish.id === 'chest' ? 'Treasure!' : f.fish.id === 'boot' ? 'An old boot.' : `You caught a ${f.fish.name.toLowerCase()}!`) : 'It got away.'}</h2><p>${f.win ? (f.fish.id === 'chest' ? `There was ${fmt(f.fish.price)} inside.` : `Worth ${fmt(f.fish.price)} at the Trading Post${f.fish.junk ? '' : ', or cook it at home'}.`) : 'No worries. Try again.'}</p><div style="display:flex;gap:8px"><button class="btn no" style="flex:1;min-height:54px" data-a="fishx">Stop</button><button class="btn pk" style="flex:2;min-height:54px;font-size:19px" data-a="hook">Fish again</button></div>`;
  e.innerHTML = h;
}
function cmd(a) {
  const f = g.fishing; if (!f) return;
  if (a === 'fishx') return stop();
  if (f.st === 'bite') { const s = g.sv, rod = RODS[s.rod]; f.fish = pickFish(); f.st = 'reel'; f.zw = clamp(rod.zone - (f.fish.hard - 1) * 0.08, 0.2, 0.6); f.zp = 0.3; f.fp = 0.5; f.tg = 0.5; f.ft = 0.5; f.fv = 0; f.prog = 0.32; f.t = 0; f.grace = 0.6; sfx('splash'); render(); }
  else if (f.st === 'done') { f.st = 'cast'; f.t = 0; f.msg = ''; f.bx = PL.fish.x + (Math.random() - 0.5) * 3; f.bz = PL.pier.z1 + 6 + Math.random() * 3; render(); sfx('tap'); }
}
export function updateFishing(dt) {
  const f = g.fishing; if (!f) return; const s = g.sv, pl = g.pl, t = g.t, rod = RODS[s.rod];
  pl.ry = angLerp(pl.ry, 0, 1 - Math.exp(-dt * 8)); f.t += dt;
  g.tools.rod.updateWorldMatrix(true, false); tip.set(0, 2.7, 0).applyMatrix4(g.tools.rod.matrixWorld);
  let by = Math.sin(t * 2.4) * 0.05 + 0.05, bx = f.bx, bz = f.bz;
  if (f.st === 'cast') { const a = clamp(f.t / 0.65, 0, 1); bx = lerp(tip.x, f.bx, a); bz = lerp(tip.z, f.bz, a); by = lerp(tip.y, 0.05, a) + Math.sin(a * Math.PI) * 3; if (a >= 1) { f.st = 'wait'; f.t = 0; f.wait = (2.2 + Math.random() * 4.5) * rod.bite; sfx('splash'); g.burst(f.bx, 0.1, f.bz, ['#ffffff', '#bfeaf5'], 12, {spd: 2, up: 3.5, size: 0.14, life: 0.6}); } }
  else if (f.st === 'wait') { if (f.t > f.wait) { f.st = 'bite'; f.t = 0; sfx('bite'); g.float3(f.bx, 1.2, f.bz, '!', 'big'); g.burst(f.bx, 0.1, f.bz, ['#ffffff'], 8, {spd: 1.6, up: 3, size: 0.12, life: 0.5}); render(); } }
  else if (f.st === 'bite') { by = -0.22 + Math.sin(t * 22) * 0.08; if (f.t > 1.9) { f.st = 'wait'; f.t = 0; f.wait = (1.8 + Math.random() * 3.5) * rod.bite; f.msg = 'Too late. Wait for the next one...'; render(); } }
  else if (f.st === 'reel') {
    const hold = g.in.any || g.in.act, hard = f.fish.hard;
    f.zp = clamp(f.zp + (hold ? 0.95 : -0.72) * dt, 0, 1 - f.zw);
    if ((f.ft -= dt) <= 0) { f.ft = (0.5 + Math.random() * 1.1) / hard; f.tg = clamp(f.fp + (Math.random() - 0.5) * 0.8 * hard, 0.05, 0.95); }
    f.fv = lerp(f.fv, (f.tg - f.fp) * 2.6 * hard, 1 - Math.exp(-dt * 5)); f.fp = clamp(f.fp + f.fv * dt, 0.03, 0.97);
    const inside = f.fp > f.zp - 0.02 && f.fp < f.zp + f.zw + 0.02; f.grace -= dt; f.prog += inside ? dt * 0.3 : f.grace > 0 ? 0 : -dt * 0.17;
    const z = ui.$('rz'), fi = ui.$('rf'), rb = ui.$('rb'); if (z) { z.style.left = f.zp * 100 + '%'; z.style.width = f.zw * 100 + '%'; fi.style.left = f.fp * 100 + '%'; rb.style.setProperty('--p', clamp(f.prog, 0, 1) * 100); }
    if ((f.rt = (f.rt || 0) - dt) <= 0 && hold) { f.rt = 0.09; sfx('reel'); }
    by = -0.1 + Math.sin(t * 14) * 0.07; bx = f.bx + Math.sin(t * 5) * 0.6 * (1 - f.prog); bz = lerp(f.bz, PL.pier.z1 + 2, clamp(f.prog, 0, 1) * 0.7);
    if (f.prog >= 1) { f.st = 'done'; f.win = true; const fish = f.fish;
      if (fish.id === 'chest') { g.addMoney(fish.price, {x: pl.x, y: pl.y + 2.6, z: pl.z}); sfx('cash'); } else { s.fish[fish.id] = (s.fish[fish.id] || 0) + 1; g.float3(pl.x, pl.y + 2.6, pl.z, '+1 ' + fish.name.toLowerCase(), 's'); }
      if (fish.id !== 'boot') { s.st.fish++; g.mis('fish'); } sfx(fish.rare ? 'win' : 'yay'); g.burst(pl.x, pl.y + 2, pl.z + 1, [fish.col, '#ffffff', '#ffc531'], fish.rare ? 34 : 16, {spd: 3, up: 5, size: 0.18}); render(); save(); }
    else if (f.prog <= 0) { f.st = 'done'; f.win = false; sfx('no'); render(); }
  } else by = -5;
  bob.position.set(bx, by, bz); lp[0] = tip.x; lp[1] = tip.y; lp[2] = tip.z; lp[3] = bx; lp[4] = Math.max(by, 0) + 0.1; lp[5] = bz; line.geometry.attributes.position.needsUpdate = true; line.visible = bob.visible = f.st !== 'done';
  if (Math.hypot(g.in.x, g.in.y) > 0.6 && f.st !== 'reel') stop();
}
