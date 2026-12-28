// The game shell: scene per chapter, HUD, things to use, monsters, the catch scare, and the main loop.
import * as THREE from 'three';
import { A } from './audio.js';
import { $, clamp, lerp, damp, rand, angDiff, makeView, makeInput, makePlayer } from './core.js';
import { makeRig } from './rig.js';
import { canvasTex } from './tex.js';

const KEY = 'pedro-greywick';
export const save = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { d = {}; } const hot = (window.claude && window.claude.hot && window.claude.hot.data && window.claude.hot.data[KEY]) || {}; const s = Object.assign({ ch: 0, cur: 0, soft: false, lessFlash: false, q: 'med', guide: true, sens: 1, caught: 0, done: 0, tip: 0 }, d, hot); Object.defineProperty(s, 'save', { enumerable: false, value: () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } } }); try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ [KEY]: JSON.parse(JSON.stringify(s)) })); } catch (e) { /* ok */ } return s; })();
let toastEl, toastT; export function toast(msg, ms = 2600) { if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); } toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, ms); }
let oopsT = 0; const oops = (e) => { console.error('game error', e); if (performance.now() - oopsT < 8000) return; oopsT = performance.now(); toast('Oops, a little hiccup. If the game looks stuck, reload the page.', 5000); };
addEventListener('error', (e) => oops(e.message)); addEventListener('unhandledrejection', (e) => oops(e.reason));
export function modal(html) { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="panel">${html}</div>`; document.body.appendChild(m); m.close = () => m.remove(); return m; }

const V = makeView(), I = makeInput(V.canvas), P = makePlayer(V, I);
export const G = { V, I, P, t: 0, scene: null, grid: null, mons: [], uses: [], zones: [], timers: [], tweens: [], lamps: [], ticks: [], flags: {}, target: null, state: 'title', paused: false, caught: false, ch: null, ci: 0, cp: { x: 0, z: 0, yaw: 0 }, fear: 0, chapters: [] };
const ui = { black: $('#black'), white: $('#white'), hud: $('#hud'), obj: $('#obj'), comp: $('#compass'), compI: $('#compass i'), compS: $('#compass span'), msg: $('#msg'), prompt: $('#prompt'), stam: $('#stam'), stamI: $('#stam i'), use: $('#b-use'), card: $('#card'), title: $('#title'), hide: $('#hidev') };
const sparkTex = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,240,200,.5)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
export const wait = (s) => new Promise((r) => G.timers.push({ t: s, fn: r }));
G.after = (s, fn) => { G.timers.push({ t: s, fn }); };
G.tween = (d, fn) => new Promise((r) => G.tweens.push({ t: 0, d, fn, r }));
G.fade = (on, ms = 600) => { ui.black.style.transitionDuration = ms + 'ms'; ui.black.style.opacity = on ? 1 : 0; return new Promise((r) => setTimeout(r, ms)); };
G.flash = (k = 0.6) => { if (save.lessFlash) return; ui.white.style.transitionDuration = '0ms'; ui.white.style.opacity = k * (save.soft ? 0.5 : 1); requestAnimationFrame(() => requestAnimationFrame(() => { ui.white.style.transitionDuration = '350ms'; ui.white.style.opacity = 0; })); };
G.jolt = (k = 1) => { P.shake = Math.max(P.shake, 0.9 * k); A.sting(k); };
G.obj = (text, small = 'Find') => { ui.obj.innerHTML = text ? `<b>${small}</b>${text}` : ''; };
let msgT = 0; G.say = (text, d = 4.5) => { ui.msg.textContent = text; ui.msg.classList.add('on'); msgT = d; };
G.mark = (p) => { G.target = p; };
G.add = (o) => { G.scene.add(o); return o; };
G.use = (u) => { u.on = u.on !== false; u.r = u.r || 1.9; G.uses.push(u); return u; };
G.item = ({ x, y = 1, z, mesh, label, fn, r }) => { mesh.position.set(x, y, z); G.scene.add(mesh); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xffe9b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.position.set(x, y + 0.15, z); sp.scale.setScalar(0.5); G.scene.add(sp); const u = G.use({ x, z, r, label, fn: () => { u.on = false; G.scene.remove(mesh); G.scene.remove(sp); A.chime(); fn && fn(); } }); u.sp = sp; G.ticks.push((dt, t) => { if (u.on) { sp.scale.setScalar(0.42 + Math.sin(t * 3 + x) * 0.12); sp.material.opacity = 0.75 + Math.sin(t * 5 + z) * 0.25; } }); return u; };
G.zone = (z) => { z.once = z.once !== false; z.r = z.r || 3; G.zones.push(z); return z; };
// a small light that can flicker (lanterns, lamps); o: {x,y,z,color,power,dist,flick}
G.lamp = (o) => { const l = new THREE.PointLight(o.color || 0xffb060, o.power || 6, o.dist || 9, 1.6); l.position.set(o.x, o.y, o.z); G.scene.add(l); const L = { l, base: o.power || 6, flick: o.flick === undefined ? 0.12 : o.flick, off: 0, bulb: o.bulb || null, ph: Math.random() * 9 }; G.lamps.push(L); return L; };
G.lampsOut = (d) => { for (const L of G.lamps) L.off = Math.max(L.off, d * rand(0.7, 1.2)); A.flick(); };
G.spawn = (kind, x, z, brain, o = {}) => { const m = new Mon(kind, x, z, brain, o); G.mons.push(m); G.scene.add(m.rig.root); return m; };

export class Mon {
  constructor(kind, x, z, brain, o) { this.rig = makeRig(kind); this.kind = kind; this.x = x; this.z = z; this.y = 0; this.yaw = 0; this.r = 0.3; this.vel = 0; this.brain = brain; this.home = { x, z }; this.busy = false; this.vis = true; this.st = 'idle'; this.tm = 0; this.o = o; this.path = null; this.rp = 0; this.pi = 0; this.sv = 0; }
  dist() { return Math.hypot(this.x - P.x, this.z - P.z); }
  step(tx, tz, speed, dt, collide = true) { const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); if (d < 0.02) { this.vel = 0; return; } const want = Math.atan2(dx, dz); this.yaw += angDiff(want, this.yaw) * (1 - Math.exp(-9 * dt)); const k = Math.max(0.15, Math.cos(angDiff(want, this.yaw))), s = Math.min(speed * k * dt, d); this.x += (dx / d) * s; this.z += (dz / d) * s; if (collide && !this.ghost && G.grid) G.grid.collide(this, this.r); this.vel = speed * k; }
  goto(tx, tz, speed, dt) {
    this.rp -= dt; if (!this.path || this.rp <= 0 || Math.hypot(tx - this.ptx, tz - this.ptz) > 1.2) { this.path = G.grid.path(this.x, this.z, tx, tz); this.rp = 0.7; this.ptx = tx; this.ptz = tz; this.pi = 0; }
    if (!this.path) { this.vel = 0; return false; } let wp = this.path[this.pi]; while (wp && this.pi < this.path.length - 1 && Math.hypot(wp.x - this.x, wp.z - this.z) < 0.45) wp = this.path[++this.pi];
    if (this.pi < this.path.length - 1 && G.grid.los(this.x, this.z, this.path[this.pi + 1].x, this.path[this.pi + 1].z) && Math.hypot(wp.x - this.x, wp.z - this.z) < 1.2) wp = this.path[++this.pi];
    this.step(wp.x, wp.z, speed, dt); return Math.hypot(tx - this.x, tz - this.z) < 0.7;
  }
  face(x, z, dt, rate = 6) { this.yaw += angDiff(Math.atan2(x - this.x, z - this.z), this.yaw) * (1 - Math.exp(-rate * dt)); }
  sees(range = 16, cos = 0.2) { const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz); if (d > range || P.hidden) return false; if (d > 2.2 && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d < cos) return false; return !G.grid || G.grid.los(this.x, this.z, P.x, P.z); }
  show(v) { this.vis = v; this.rig.root.visible = v; }
  update(dt, t) {
    const s = this.rig.s; if (!this.busy && this.brain) this.brain(this, dt, t);
    this.sv = damp(this.sv, this.vel, 8, dt); s.speed = this.sv; if (!this.busy) this.vel = 0;
    const want = clamp(angDiff(Math.atan2(P.x - this.x, P.z - this.z), this.yaw), -1.15, 1.15); s.lookYaw = this.o.noLook ? 0 : want; this.rig.root.position.set(this.x, this.y, this.z); this.rig.root.rotation.y = this.yaw; if (this.vis && !this.hold) this.rig.update(dt, t);
  }
}

// the monster grabs you: it fills the screen, screams, then you wake up at the last safe place
G.catchBy = async (m) => {
  if (G.caught || G.state !== 'play') return; G.caught = true; P.lock = true; m.busy = true; save.caught++; save.save(); m.show(true);
  const want = Math.atan2(-(m.x - P.x), -(m.z - P.z)), s = m.rig.s, wasCrawl = s.crawl; s.crawl = 0; s.mode = 'chase'; const eh = wasCrawl ? 1.42 : m.rig.eyeH;
  A.sting(1.25); A.scream(m.rig.voice); G.flash(0.55); P.flicker(1.3); if (P.hidden) G.unhide();
  await G.tween(1.3, (k) => { P.yaw += angDiff(want, P.yaw) * Math.min(1, k * 6 + 0.1); P.pitch = lerp(P.pitch, 0.1, 0.2); const f = P.fwd(), d = lerp(1.6, 0.62, Math.min(1, k * 5)); m.yaw = Math.atan2(-f.x, -f.z); s.wide = 1; s.jaw = 1; s.reach = 0; s.lookPitch = m.rig.pitchUp || -0.35; m.vel = 0; m.rig.root.position.set(m.x, m.y, m.z); m.rig.root.rotation.y = m.yaw; m.rig.root.updateMatrixWorld(true); m.rig.head.getWorldPosition(v3); m.x += P.x + f.x * d - v3.x; m.z += P.z + f.z * d - v3.z; m.y += (V.camera.position.y - 0.1 - v3.y) * 0.5; P.shake = Math.max(P.shake, 0.7); }); void eh;
  await G.fade(true, 120); A.thump(); s.wide = 0; s.jaw = 0; s.lookPitch = 0; s.crawl = wasCrawl; m.y = 0; m.busy = false; A.tension(0);
  ui.card.hidden = false; ui.card.innerHTML = '<small>It got you</small><b>You wake up again…</b>'; await new Promise((r) => setTimeout(r, 1700)); ui.card.hidden = true;
  P.place(G.cp.x, G.cp.z, G.cp.yaw); P.stam = 1; P.tired = 0; for (const o of G.mons) if (o.reset) o.reset(); if (G.ch.h && G.ch.h.onCaught) G.ch.h.onCaught(); G.caught = false; P.lock = false; await G.fade(false, 900);
};
G.hide = (spot) => { P.hidden = true; P.hideSpot = spot; P.back = { x: P.x, z: P.z }; P.x = spot.x; P.z = spot.z; P.yaw = spot.yaw; P.pitch = 0; ui.hide.hidden = false; A.bang(null, 0.3); };
G.unhide = () => { if (!P.hidden) return; P.hidden = false; P.x = P.back.x; P.z = P.back.z; ui.hide.hidden = true; A.creak(null, 0.12); };

// ---------- chapters ----------
function clearScene() { if (G.scene) { G.scene.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); } G.scene = new THREE.Scene(); G.scene.add(P.rig); G.mons = []; G.uses = []; G.zones = []; G.timers = []; G.tweens = []; G.lamps = []; G.ticks = []; G.flags = {}; G.target = null; G.grid = null; G.onStep = null; G.caught = false; P.hidden = false; P.lock = false; P.canRun = true; V.u.uAb.value = 0.012; ui.hide.hidden = true; G.obj(''); ui.msg.classList.remove('on');
  // dust in the flashlight beam
  const n = 90, a = new Float32Array(n * 3); G.motesSeed = []; for (let i = 0; i < n; i++) G.motesSeed.push([rand(-5, 5), rand(0.2, 3), rand(-5, 5), rand(0.5, 1.5)]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); G.motes = new THREE.Points(g, new THREE.PointsMaterial({ map: sparkTex, size: 0.035, color: 0xfff0d0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); G.motes.frustumCulled = false; G.scene.add(G.motes);
}
export async function loadChapter(i, intro = true) {
  G.state = 'load'; I.active = false; await G.fade(true, intro ? 500 : 1); A.tension(0); const ch = G.chapters[i]; G.ci = i; G.ch = ch; save.cur = i; save.ch = Math.max(save.ch, i); save.save();
  if (intro) { ui.card.hidden = false; ui.card.innerHTML = `<small>Chapter ${i + 1}</small><b>${ch.title}</b>`; await new Promise((r) => setTimeout(r, 60)); }
  clearScene(); ch.h = ch.build(G) || {}; const sp = ch.h.spawn; G.cp = { ...sp }; P.place(sp.x, sp.z, sp.yaw); P.surf = ch.surf; P.power = ch.power || 42; A.amb(ch.amb);
  V.renderer.compile(G.scene, V.camera);
  if (intro) { await new Promise((r) => setTimeout(r, 1900)); ui.card.hidden = true; }
}
G.begin = async () => { G.state = 'play'; I.active = true; ui.title.hidden = true; ui.hud.hidden = false; G.paused = false; if (!I.touch) I.lock(); await G.fade(false, 1200); if (G.ch.h.start) G.ch.h.start(); };
G.finish = async () => { if (G.state !== 'play') return; G.state = 'done'; P.lock = true; A.tension(0); const next = G.ci + 1; if (next >= G.chapters.length) return G.ci >= 3 ? G.ending() : G.soon(); save.ch = Math.max(save.ch, next); save.cur = next; save.save(); await loadChapter(next); G.begin(); };
G.soon = async () => { await G.fade(true, 1200); I.active = false; I.unlock(); ui.hud.hidden = true; const m = modal('<h2>To be continued</h2><p>You made it out of this chapter. The next one is still being built. Check back soon.</p><div class="col"><button class="btn big" id="ok">Back to title</button></div>'); $('#ok', m).onclick = () => { m.close(); G.toTitle(G.ci); }; };
G.ending = async () => { save.done++; save.cur = 0; save.save(); await G.fade(true, 1500); A.stopAll(); I.active = false; I.unlock(); ui.hud.hidden = true; const m = modal(`<h2>You found Biscuit</h2><p>You walked out of Greywick together as the sun came up.</p><p>The monsters got you ${save.caught} time${save.caught === 1 ? '' : 's'}.</p><div class="col"><button class="btn big" id="again">Play again</button></div>`); $('#again', m).onclick = () => { m.close(); save.caught = 0; save.save(); location.hash = ''; G.toTitle(0); }; };
G.toTitle = async (i = save.cur) => { ui.hud.hidden = true; I.active = false; I.unlock(); await loadChapter(Math.min(i, G.chapters.length - 1), false); G.state = 'title'; ui.title.hidden = false; $('#t-play').textContent = save.cur > 0 ? `Continue: Chapter ${G.ci + 1}` : 'Play'; G.fade(false, 1500); };

// ---------- menus ----------
function settings(back) {
  const m = modal(''); const row = (label, id, val) => `<div class="opt"><span>${label}</span><button class="btn" id="${id}">${val}</button></div>`;
  const draw = () => { m.firstChild.innerHTML = '<h2>Settings</h2>' + row('Sound', 's-snd', A.muted ? 'Off' : 'On') + row('Softer jump scares', 's-soft', save.soft ? 'On' : 'Off') + row('Less flashing', 's-flash', save.lessFlash ? 'On' : 'Off') + row('Guide arrow', 's-guide', save.guide ? 'On' : 'Off') + row('Picture quality', 's-q', { low: 'Fast', med: 'Good', high: 'Best' }[save.q]) + row('Look speed', 's-sens', { 0.6: 'Slow', 1: 'Normal', 1.5: 'Fast' }[save.sens] || 'Normal') + '<div class="col"><button class="btn" id="s-ok">Done</button></div>';
    const on = (id, fn) => { $(id, m).onclick = () => { fn(); save.save(); apply(); A.ui(); draw(); }; };
    on('#s-snd', () => A.setMute(!A.muted)); on('#s-soft', () => { save.soft = !save.soft; }); on('#s-flash', () => { save.lessFlash = !save.lessFlash; }); on('#s-guide', () => { save.guide = !save.guide; }); on('#s-q', () => { save.q = { low: 'med', med: 'high', high: 'low' }[save.q]; }); on('#s-sens', () => { save.sens = { 0.6: 1, 1: 1.5, 1.5: 0.6 }[save.sens] || 1; });
    $('#s-ok', m).onclick = () => { m.close(); back && back(); }; };
  draw();
}
function apply() { A.setSoft(save.soft); I.sens = save.sens; if (V.q !== save.q) { V.q = save.q; V.scale = 1; V.fit(); } P.spot.castShadow = save.q !== 'low'; P.spot.shadow.mapSize.set(save.q === 'high' ? 2048 : 1024, save.q === 'high' ? 2048 : 1024); V.u.uGrain.value = save.q === 'low' ? 0.03 : 0.045; }
function pause() {
  if (G.paused || G.state !== 'play' || G.caught) return; G.paused = true; I.unlock(); A.suspend(true);
  const m = modal(`<h2>Paused</h2><p>Chapter ${G.ci + 1}: ${G.ch.title}</p><div class="col"><button class="btn big" id="p-go">Keep playing</button><button class="btn" id="p-set">Settings</button><button class="btn" id="p-quit">Quit to title</button></div>`);
  const go = () => { m.close(); G.paused = false; A.suspend(false); if (!I.touch) I.lock(); };
  $('#p-go', m).onclick = go; $('#p-set', m).onclick = () => { m.hidden = true; settings(() => { m.hidden = false; }); }; $('#p-quit', m).onclick = () => { m.close(); G.paused = false; A.suspend(false); G.toTitle(G.ci); };
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
$('#t-play').onclick = () => { A.unlock(); A.ui(); G.begin(); };
$('#t-set').onclick = () => { A.unlock(); settings(); };
$('#t-ch').onclick = () => { A.unlock(); const m = modal('<h2>Chapters</h2><div class="col">' + G.chapters.map((c, i) => `<button class="btn" data-i="${i}" ${i > save.ch ? 'disabled' : ''}>${i + 1}. ${c.title}</button>`).join('') + '<button class="btn" id="c-x">Back</button></div>'); m.querySelectorAll('[data-i]').forEach((b) => { b.onclick = async () => { m.close(); ui.title.hidden = true; await loadChapter(+b.dataset.i); G.begin(); }; }); $('#c-x', m).onclick = () => m.close(); };

// ---------- frame ----------
let last = 0; const v3 = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  try {
    if (!G.scene) return; const play = G.state === 'play' && !G.paused;
    if (play || G.state === 'done') {
      G.t += dt; const t = G.t;
      for (let i = G.timers.length - 1; i >= 0; i--) { const tm = G.timers[i]; tm.t -= dt; if (tm.t <= 0) { G.timers.splice(i, 1); tm.fn(); } }
      for (let i = G.tweens.length - 1; i >= 0; i--) { const tw = G.tweens[i]; tw.t += dt; const k = Math.min(1, tw.t / tw.d); tw.fn(k); if (k >= 1) { G.tweens.splice(i, 1); tw.r(); } }
      if (I.take('pause')) pause(); if (I.take('light') && !P.lock) { P.lightOn = !P.lightOn; A.ui(); }
      P.update(dt, G);
      for (const z of G.zones) if (!z.done && Math.hypot(z.x - P.x, z.z - P.z) < z.r && (!z.if || z.if())) { if (z.once) z.done = true; z.fn(); }
      // nearest thing to use
      let best = null, bd = 9; if (!P.lock) for (const u of G.uses) { if (!u.on) continue; const d = Math.hypot(u.x - P.x, u.z - P.z); if (d < u.r && d < bd && (d < 0.8 || P.sees(u.x, u.z, 0.35, 5) || P.hidden)) { bd = d; best = u; } }
      if (P.hidden) best = { label: 'Get out', fn: G.unhide };
      ui.prompt.hidden = !best; ui.use.classList.toggle('can', !!best); if (best) { const h = '<kbd>E</kbd>' + best.label; if (ui.prompt.innerHTML !== h) ui.prompt.innerHTML = h; } if (I.take('use') && best) best.fn();
      if (G.ch.h.update) G.ch.h.update(dt, t); for (const m of G.mons) m.update(dt, t); for (const f of G.ticks) f(dt, t);
      for (const L of G.lamps) { L.off -= dt; const k = L.off > 0 ? (Math.sin(t * 50 + L.ph) > 0.93 ? 0.5 : 0) : 1 - L.flick + L.flick * (0.5 + 0.5 * Math.sin(t * 13 + L.ph) * Math.sin(t * 7.3 + L.ph * 2)) - (Math.sin(t * 0.9 + L.ph) > 0.985 ? 0.6 : 0); L.l.intensity = L.base * Math.max(0, k); if (L.bulb) L.bulb.emissiveIntensity = Math.max(0.02, k) * (L.bulbK || 2); }
      // fear from the nearest monster
      let near = 99; for (const m of G.mons) if (m.vis && !m.o.calm) near = Math.min(near, m.dist()); const f = clamp(1 - (near - 2) / 14, 0, 1) || 0; G.fear = damp(G.fear || 0, f, 2, dt); V.u.uFear.value = G.fear; A.heart(G.fear > 0.25 ? G.fear : 0, dt); A.tension(G.caught ? 0 : G.fear); A.ambTick(dt);
      msgT -= dt; if (msgT <= 0) ui.msg.classList.remove('on');
      ui.stam.classList.toggle('on', P.stam < 0.98); ui.stam.classList.toggle('low', P.tired > 0); ui.stamI.style.width = P.stam * 100 + '%';
      const tg = G.target; ui.comp.style.visibility = tg && save.guide ? 'visible' : 'hidden'; if (tg && save.guide) { const dx = tg.x - P.x, dz = tg.z - P.z, fw = P.fwd(), a = Math.atan2(dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw), dx * fw.x + dz * fw.z); ui.compI.style.transform = `rotate(${a}rad)`; ui.compS.textContent = Math.round(Math.hypot(dx, dz)) + ' m'; }
    } else if (G.state === 'title') { G.t += dt; P.yaw = G.cp.yaw + Math.sin(G.t * 0.13) * 0.35; P.pitch = Math.sin(G.t * 0.21) * 0.05; I.dx = I.dy = 0; const lk = P.lock; P.lock = true; P.update(dt, G); P.lock = lk; for (const m of G.mons) if (m.o.title) m.update(dt, G.t); for (const f of G.ticks) f(dt, G.t); for (const L of G.lamps) L.l.intensity = L.base * (0.9 + 0.1 * Math.sin(G.t * 11 + L.ph)); }
    if (G.motes) { const a = G.motes.geometry.attributes.position, c = V.camera.position; G.motesSeed.forEach((s, i) => { const x = s[0] + Math.sin(G.t * 0.2 * s[3] + i) * 0.4, y = s[1] + Math.sin(G.t * 0.15 * s[3] + i * 2) * 0.3, z = s[2] + Math.cos(G.t * 0.17 * s[3] + i) * 0.4; a.setXYZ(i, c.x + ((((x - c.x) % 10) + 15) % 10) - 5, y, c.z + ((((z - c.z) % 10) + 15) % 10) - 5); }); a.needsUpdate = true; }
    V.render(G.scene, dt, G.t);
  } catch (e) { oops(e); }
}
export function boot(chapters) { G.chapters = chapters; apply(); const go = async () => { try { await G.toTitle(); requestAnimationFrame(frame); } catch (e) { oops(e); requestAnimationFrame(frame); } }; if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(go); else go(); }
export { THREE, A, P, I, V, ui, v3, sparkTex };
