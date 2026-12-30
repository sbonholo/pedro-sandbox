// Starts everything: the picture, the controls, the title screen and the loop that runs the game.
import * as THREE from 'three';
import {g, load, fresh, save, wipe} from './state.js';
import {buildWorld} from './world.js';
import {initGame} from './game.js';
import * as ui from './ui.js';
import {initAudio, unlock, hush, sfx} from './audio.js';
import {clamp} from './util.js';

const $ = ui.$, QS = {best: {pr: 2, shadow: 2048, npc: 38, walkers: 6}, mid: {pr: 1.5, shadow: 1024, npc: 30, walkers: 5}, fast: {pr: 1, shadow: 0, npc: 22, walkers: 3, low: true}};
let renderer, scene, camera, W, autoQ = 'best', last = 0, hidden = false, frames = 0, slow = 0, titleT = 0;

function fail(msg) { const l = $('load'); l.hidden = false; l.textContent = msg; }
window.addEventListener('error', e => { if (g.started) ui.toast('Oops, a little hiccup. Your game is saved, keep playing.'); console.error(e.error || e.message); });
window.addEventListener('unhandledrejection', e => console.error(e.reason));

async function boot() {
  const saved = load(); g.sv = saved || fresh(); const sv = g.sv; initAudio(sv.set);
  try { await Promise.race([document.fonts.load('800 40px "Baloo 2"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* the fallback font is fine */ }
  const cv = $('cv'), small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer:coarse)').matches; autoQ = small ? 'mid' : 'best';
  try { renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'}); } catch (e) { return fail('This device cannot show the 3D beach. Try another browser.'); }
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(52, 1, 0.3, 900);
  const q0 = QS[sv.set.q === 'auto' ? autoQ : sv.set.q === 'best' ? 'best' : 'fast'];
  W = buildWorld(scene, {...q0, shadow: q0.shadow || 1024});
  initGame(scene, camera, W, q0);
  g.applyQuality = applyQuality; applyQuality(); addEventListener('resize', resize); resize();
  wire();
  // title
  $('load').hidden = true; $('title').classList.remove('off'); g.modal = true; $('bNew').hidden = !saved; if (saved) $('bPlay').textContent = 'Keep playing';
  g.focus = {x: 6, y: 2.4, z: 8, d: 30, p: 0.3, yaw: 0.4}; g.cam.yaw = 0.4;
  window.__ss = g; g.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) g.sim(dt); g.frame(dt); renderer.render(scene, camera); }; g.ren = renderer;
  last = performance.now(); requestAnimationFrame(loop);
}
function applyQuality() {
  const s = g.sv.set, o = QS[s.q === 'auto' ? autoQ : s.q === 'best' ? 'best' : 'fast'];
  g.pr = Math.min(window.devicePixelRatio || 1, o.pr); renderer.setPixelRatio(g.pr); const on = !!o.shadow; if (renderer.shadowMap.enabled !== on) { renderer.shadowMap.enabled = on; W.sun.castShadow = on; scene.traverse(m => { if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x.needsUpdate = true); }); }
  resize();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 64 : 50; camera.updateProjectionMatrix(); }

function start() {
  unlock(); g.started = true; g.modal = false; g.focus = null; g.cam.yaw = g.sv.cy ?? -2.1; $('title').classList.add('off'); $('hud').classList.remove('off'); $('acts').classList.remove('off'); sfx('ok');
  if (g.welcome) setTimeout(() => ui.toast(g.welcome, true, 5000), 800);
  else if (g.sv.tut === 0 && g.sv.wood === 0) setTimeout(() => g.card('Welcome to the beach!', 'People here love ice cream, and nobody sells it. Build a cart and be the first. Follow the yellow arrow to the palm trees.'), 500);
  save();
}

function loop(now) {
  requestAnimationFrame(loop); let dt = (now - last) / 1000; last = now; if (hidden || !(dt > 0)) return; const raw = dt; dt = Math.min(dt, 0.05);
  if (!g.started) { titleT += dt; g.focus.yaw = 0.4 + titleT * 0.045; }
  if (!g.paused) g.sim(dt);
  g.frame(g.paused ? 0 : dt); renderer.render(scene, camera);
  // step the picture down on a slow device
  if (g.started && g.sv.set.q === 'auto' && autoQ !== 'fast') { frames++; if (raw > 0.034) slow++; if (frames >= 150) { if (slow > 75) { autoQ = autoQ === 'best' ? 'mid' : 'fast'; applyQuality(); } frames = slow = 0; } }
}

// ---------- controls ----------
function wire() {
  const cv = $('cv'), keys = new Set(), ptr = new Map(); let joyId = null, jx = 0, jy = 0, pinch = 0;
  const setKeys = () => { const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), y = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0); if (joyId === null) { g.in.x = x; g.in.y = y; } };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (!g.started) { if (k === 'enter' || k === ' ') start(); return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (g.serving) { const i = '1234567890-='.indexOf(k); if (i >= 0 && g.sv.flav[i]) return g.cmd('tub', g.sv.flav[i]); if (k === 'enter' || k === ' ') return g.cmd('give'); if (k === 'backspace') return g.cmd('undo'); if (k === 'escape') return g.cmd('servex'); }
    if (g.fishing && (k === 'e' || k === ' ' || k === 'enter')) { g.in.act = true; if (!e.repeat) g.cmd('hook'); return; }
    if (k === 'escape' || k === 'p') { if (ui.sheetOpen()) ui.closeSheet(); else if (g.fishing) g.cmd('fishx'); else g.openPause(); return; }
    if (g.modal) return;
    keys.add(k); setKeys();
    if ((k === 'e' || k === ' ') && !e.repeat) { g.in.act = true; g.press(); }
    if (k === 'b') g.ringBell(); if (k === 'q') { if (g.sv.cart.held) g.letGo(false); else if (g.act && g.act.k === 'take') g.grab(); }
    if (k === 'g') g.openGoals(); if (k === 'i') g.openBag();
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); setKeys(); if (k === 'e' || k === ' ' || k === 'enter') g.in.act = false; });
  addEventListener('blur', () => { keys.clear(); setKeys(); g.in.act = false; });
  const joy = $('joy'), knob = $('joyK');
  cv.addEventListener('pointerdown', e => {
    unlock(); if (!g.started) return; cv.setPointerCapture(e.pointerId); const touch = e.pointerType !== 'mouse';
    if (touch && joyId === null && e.clientX < innerWidth * 0.46 && !g.modal) { joyId = e.pointerId; jx = e.clientX; jy = e.clientY; joy.hidden = false; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; knob.style.transform = ''; }
    else ptr.set(e.pointerId, {x: e.clientX, y: e.clientY});
    g.in.any = ptr.size + (joyId !== null ? 1 : 0);
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId === joyId) { let dx = e.clientX - jx, dy = e.clientY - jy; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx *= m / d; dy *= m / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; g.in.x = dx / m; g.in.y = -dy / m; return; }
    const p = ptr.get(e.pointerId); if (!p) return;
    if (ptr.size >= 2) { const o = [...ptr.entries()].find(([id]) => id !== e.pointerId)[1], d = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (pinch) g.cam.dist = clamp(g.cam.dist * pinch / d, 8, 26); pinch = d; }
    else if (!g.focus) { g.cam.yaw -= (e.clientX - p.x) * 0.0062; g.cam.pitch = clamp(g.cam.pitch + (e.clientY - p.y) * 0.004, 0.22, 1.15); g.cam.manual = g.t; }
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = e => { if (e.pointerId === joyId) { joyId = null; joy.hidden = true; g.in.x = g.in.y = 0; setKeys(); } ptr.delete(e.pointerId); pinch = 0; g.in.any = ptr.size + (joyId !== null ? 1 : 0); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); g.cam.dist = clamp(g.cam.dist * (1 + Math.sign(e.deltaY) * 0.09), 8, 26); }, {passive: false});
  cv.addEventListener('contextmenu', e => e.preventDefault());
  // holding anywhere on the fishing sheet reels in
  const fp = $('fishp'); let fpN = 0; fp.addEventListener('pointerdown', () => { fpN++; g.in.any = 1; }); const fu = () => { fpN = Math.max(0, fpN - 1); if (!fpN) g.in.any = ptr.size; }; fp.addEventListener('pointerup', fu); fp.addEventListener('pointercancel', fu); fp.addEventListener('pointerleave', fu);
  // the big button
  const act = $('bAct'); act.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); try { act.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } g.in.act = true; g.press(); });
  const au = () => { g.in.act = false; }; act.addEventListener('pointerup', au); act.addEventListener('pointercancel', au); act.addEventListener('lostpointercapture', au); act.addEventListener('contextmenu', e => e.preventDefault());
  $('bBell').innerHTML = ui.IC.bell.replace(/#fff/g, '#fff8dc'); $('bBell').addEventListener('click', () => g.ringBell());
  $('bCart').addEventListener('click', () => { g.letGo(false); sfx('tap'); ui.toast('Cart parked. Walk back to it and press Take cart.'); });
  $('bPause').innerHTML = ui.IC.pause; $('bBag').innerHTML = ui.IC.bag; $('sheetX').innerHTML = ui.IC.x; document.querySelector('#task .go').innerHTML = ui.IC.arrow; document.querySelector('#way .a').innerHTML = ui.IC.arrow;
  $('bPause').addEventListener('click', () => g.openPause()); $('bBag').addEventListener('click', () => g.openBag()); $('bGoals').addEventListener('click', () => g.openGoals()); $('task').addEventListener('click', () => g.openGoals());
  $('sheetX').addEventListener('click', () => { sfx('tap'); ui.closeSheet(); }); $('shade').addEventListener('click', () => ui.closeSheet());
  $('bPlay').addEventListener('click', start); $('bNew').addEventListener('click', () => { if ($('bNew').dataset.sure) { wipe(); location.reload(); } else { $('bNew').dataset.sure = 1; $('bNew').textContent = 'Tap again to erase your saved game'; } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; unlock(); if (b.classList.contains('no') && !['close', 'fishx', 'newgame', 'set', 'give'].includes(b.dataset.a)) { sfx('no'); if (b.closest('.row,.sbody')) { const m = g.sv.money; ui.toast(b.dataset.a === 'upg' ? 'You need more money or wood for that.' : 'Not enough money yet. Sell more ice cream.'); } return; } g.cmd(b.dataset.a, b.dataset.v); });
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (hidden) { save(); hush(true); keys.clear(); g.in.x = g.in.y = 0; g.in.act = false; } else { hush(false); last = performance.now(); } });
  addEventListener('pagehide', save);
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) try { hot.snapshot(() => { save(); return {}; }); } catch (e) { /* not in a viewer */ }
}
boot();
