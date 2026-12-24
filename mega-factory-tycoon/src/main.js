import * as THREE from 'three';
import { Sim, DX, DZ, dirOf } from './sim.js';
import { View } from './render.js';
import { MODELS } from './models.js';
import { BUILD, ITEMS, TECH, CH, NP, W, PACK } from './data.js';
import { UI, $, ico, money, num } from './ui.js';
import { demoSim } from './demo.js';
import { Tutorial } from './tutorial.js';
import * as A from './audio.js';
const KEY = 'pedro-mega-factory-v1', OKEY = 'pedro-mega-factory-opt', HALF = W / 2, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del: k => { try { localStorage.removeItem(k); } catch { } } };
let lastErr = 0; const oops = m => { console.error(m); if (performance.now() - lastErr < 6000) return; lastErr = performance.now(); try { G.ui.toast('Something went wrong, but your factory is safe. If it keeps happening, reload the page.', 'bad'); } catch { } };
addEventListener('error', e => oops(e.error || e.message)); addEventListener('unhandledrejection', e => oops(e.reason));

const G = {
  sim: null, mode: null, playing: false, opt: { q: 'auto', sfx: true, music: true, cycle: true, icons: true }, float: [], acc: 0,
  // camera: where we are, and where we are gliding to
  cam: { x: 0, z: 0, d: 30, yaw: .7, pitch: .85 }, to: { x: 0, z: 0, d: 30, yaw: .7, pitch: .85 }, vel: { x: 0, z: 0 },

  async start() {
    Object.assign(this.opt, JSON.parse(store.get(OKEY) || '{}')); let raw = store.get(KEY); const hot = window.claude?.hot?.data; if (hot?.save) raw = JSON.stringify(hot.save); let data = null; try { data = raw && JSON.parse(raw); if (data && !Array.isArray(data.es)) data = null; } catch { }
    this.view = new View($('#gl')); this.ui = new UI(this); this.applyOpt(); this.view.dist = 40; $('#ui').hidden = true;
    const T = await this.view.thumbs(p => { $('#lb').style.width = p * 80 + '%'; }); this.ui.T = T; this.demo = demoSim(); this.view.sim = this.demo; this.view.noIcons = true; $('#lb').style.width = '100%';
    const cont = data && data.es.length; $('#load').outerHTML = `<div class="acts">${cont ? `<button class="btn go" id="go">Continue</button><button class="btn" id="tt">Tutorial</button><button class="btn" id="nf">New factory</button>` : `<button class="btn go" id="go">Start building</button>`}</div>`;
    $('#go').onclick = () => this.enter(cont ? data : null); if (cont) $('#tt').onclick = () => { data.at = Date.now(); this.enter(data); this.practice(); }; if (cont) { let n = 0; $('#nf').onclick = e => { if (!n) { n = 1; e.currentTarget.textContent = 'Erase the old one?'; return; } store.del(KEY); this.enter(null); }; }
    this.controls(); addEventListener('resize', () => this.view.resize()); this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; A.hush(document.hidden); if (document.hidden) { this.save(); this.away = Date.now(); } else { this.last = performance.now(); if (this.playing && this.away) this.back((Date.now() - this.away) / 1000); this.away = 0; } }); addEventListener('pagehide', () => this.save());
    window.claude?.hot?.snapshot?.(() => this.playing ? { save: (this.real || this.sim).save() } : {});
  },
  enter(data) {
    A.wake(); this.applyOpt(); this.sim = new Sim(data); this.view.sim = this.sim; this.view.noIcons = !this.opt.icons; this.view.workers = []; this.view.parts = []; this.demo = null; this.playing = true; $('#title').style.opacity = 0; $('#title').style.pointerEvents = 'none'; setTimeout(() => $('#title').remove(), 520); $('#ui').hidden = false;
    const c = this.centre(); Object.assign(this.cam, { x: c[0], z: c[1], d: 46, yaw: this.cam.yaw % (2 * PI), pitch: 1.05 }); Object.assign(this.to, { x: c[0], z: c[1], d: innerWidth < innerHeight ? 25 : innerHeight < 470 ? 24 : 21, yaw: .72, pitch: .86 }); this.ui.show(null); if (data) { this.back((Date.now() - data.at) / 1000, true); if (this.sim.tut >= 0) this.tut = new Tutorial(this, false, this.sim.tut); }
    else this.ui.modal(`<h2>Welcome, boss</h2><p>Bring in iron ore, melt it, and sell it. The tutorial takes you to your first money, one step at a time.</p>`, 'Show me how', () => { this.tut = new Tutorial(this, false); }, 'I know how to play');
  },
  // the tutorial on an empty practice plot, while the real factory waits
  practice() { if (this.tut) return; if (!this.real) { this.real = this.sim; this.save(); } const s = new Sim(); this.setMode(null); this.ui.show(null); this.sim = this.view.sim = s; this.view.workers = []; this.lvq = []; this.to.x = this.to.z = 0; this.to.d = innerWidth < innerHeight ? 25 : 21; this.to.yaw = .72; this.to.pitch = .86; this.tut = new Tutorial(this, true); },
  endPractice() { const s = this.real; this.real = null; this.lvq = []; if (s) this.swap(s); },
  centre() { let x = 0, z = 0, n = 0; for (const e of this.sim.ents.values()) { x += e.x - HALF; z += e.z - HALF; n++; } if (n) return [x / n + 1, z / n + 1]; return [0, 0]; },
  back(sec, first) { if (sec < 60 || this.real) return; const v = this.sim.offline(sec); if (v > 0) this.ui.modal(`<h2>Welcome back</h2><p>Your factory kept working while you were away and earned</p><div class="num" style="font-size:52px;line-height:1;color:var(--cash);margin-bottom:16px">${money(v)}</div>`, 'Collect', () => A.play('cash')); },
  // ---- saving ----
  save() { if (!this.playing) return false; return store.set(KEY, JSON.stringify((this.real || this.sim).save())); },
  code() { return btoa(unescape(encodeURIComponent(JSON.stringify((this.real || this.sim).save())))); },
  loadCode(c) { try { const d = JSON.parse(decodeURIComponent(escape(atob(c.replace(/\s/g, ''))))); if (!Array.isArray(d.es)) return false; const s = new Sim(d); this.leave(); this.swap(s); return true; } catch { return false; } },
  leave() { this.tut?.clear(); this.real = null; this.lvq = []; }, fresh() { store.del(KEY); this.leave(); this.swap(new Sim()); this.to.x = this.to.z = 0; this.tut = new Tutorial(this, false); }, swap(s) { this.setMode(null); this.sim = s; this.view.sim = s; this.view.workers = []; const c = this.centre(); this.to.x = c[0]; this.to.z = c[1]; this.save(); },
  setOpt(k, v) { this.opt[k] = v; if (k === 'q') { this.view.noAO = false; this.autoQ = null; this.view.q = null; } store.set(OKEY, JSON.stringify(this.opt)); this.applyOpt(); },
  applyOpt() { const o = this.opt; A.AU.sfx = o.sfx; A.AU.music = o.music; A.volume(); this.view.cycle = o.cycle; if (!o.cycle) this.view.setDay(.3); this.view.noIcons = !o.icons; const touch = matchMedia('(pointer:coarse)').matches, q = o.q === 'auto' ? (this.autoQ || (touch ? 'med' : 'high')) : o.q; if (this.view.q !== q) this.view.quality(q); this.fps = null; },

  // ---- main loop ----
  loop(t) {
    requestAnimationFrame(q => this.loop(q)); if (this.hidden || document.hidden) return; const raw = (t - this.last) / 1000; this.last = t; const dt = clamp(raw, 0, .1), s = this.view.sim;
    try {
      this.acc += dt; let n = 0; while (this.acc >= 1 / 30 && n++ < 4) { s.tick(1 / 30); this.acc -= 1 / 30; if (!this.playing) s.feed?.(); } if (n >= 4) this.acc = Math.min(this.acc, 1 / 30);
      this.camera(dt); if (this.playing) { this.events(); this.floats(dt); this.tags(); this.view.calm = !!this.tut; this.tut?.tick(dt); this.ut = (this.ut || 0) + dt; if (this.ut > .12) { this.ut = 0; this.ui.tick(); A.humLevel(s.ents.size * .0012 * clamp(1.6 - this.cam.d / 50, .2, 1)); } this.st = (this.st || 0) + dt; if (this.st > 10) { this.st = 0; this.save(); } }
      this.view.frame(dt, clamp(this.acc * 30, 0, 1));
    } catch (e) { oops(e); } this.tune(raw);
  },
  tune(raw) { // keeps the game smooth: lowers picture size first, then effects
    if (raw > .5) return; const f = this.fps || (this.fps = { t: 0, n: 0, w: 0 }); f.w += raw; if (f.w < 3) return; f.t += raw; f.n++; if (f.t < 2.5) return; const fps = f.n / f.t; this.lastFps = fps; f.t = f.n = 0; const v = this.view;
    const auto = this.opt.q === 'auto', drop = q => { this.autoQ = q; v.quality(q); f.w = 0; }; if (fps < 44) { if (auto && v.aoOn) { v.noAO = true; drop('high'); } else if (v.pr > 1.3) v.scalePR(.85); else if (auto && v.q === 'high') drop('med'); else if (v.pr > 1) v.scalePR(.85); else if (auto && v.q === 'med' && fps < 34) drop('low'); else if (v.pr > .8 && fps < 34) v.scalePR(.85); } else if (fps > 57 && this.opt.q !== 'auto') { const m = Math.min(devicePixelRatio, { low: 1.25, med: 1.7, high: 2 }[v.q]); if (v.pr < m * .8) v.scalePR(1.1); }
  },
  camera(dt) {
    const c = this.cam, o = this.to, k = 1 - Math.exp(-dt * 11); if (!this.playing) { o.yaw += dt * .05; o.d = innerWidth < innerHeight ? 40 : 31; o.pitch = .62; o.x = -1; o.z = 1.5; }
    const K = this.keys, sp = dt * o.d * .9; let mx = 0, mz = 0; if (K) { mx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0); mz = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0); if (K.q) o.yaw += dt * 1.8; if (K.e) o.yaw -= dt * 1.8; } if (mx || mz) { const s = Math.sin(o.yaw), q = Math.cos(o.yaw); o.x += (mx * s + mz * q) * sp * 1; o.z += (-mx * q + mz * s) * sp; }
    if (!this.drag) { o.x += this.vel.x * dt; o.z += this.vel.z * dt; const f = Math.exp(-dt * 5); this.vel.x *= f; this.vel.z *= f; } o.x = clamp(o.x, -HALF - 4, HALF + 4); o.z = clamp(o.z, -HALF - 4, HALF + 4); o.d = clamp(o.d, 8, 78); o.pitch = clamp(o.pitch, .32, 1.45);
    for (const q of ['x', 'z', 'd', 'yaw', 'pitch']) c[q] += (o[q] - c[q]) * (this.drag && (q === 'x' || q === 'z') ? 1 : k); const V = this.view, p = V.cam.position; p.set(c.x + Math.cos(c.yaw) * Math.cos(c.pitch) * c.d, Math.sin(c.pitch) * c.d + .5, c.z + Math.sin(c.yaw) * Math.cos(c.pitch) * c.d); V.target = { x: c.x, z: c.z }; V.dist = c.d; V.cam.lookAt(c.x, .6, c.z); V.cam.updateMatrixWorld();
  },
  turn(d) { A.play('tap'); this.to.yaw += d * PI / 4; }, tilt() { A.play('tap'); const l = [.45, .86, 1.4], i = l.findIndex(v => v > this.to.pitch + .06); this.to.pitch = l[i < 0 ? 0 : i]; },
  focus(e) { const b = BUILD[e.t]; this.to.x = e.x + b.w / 2 - HALF; this.to.z = e.z + b.h / 2 - HALF; this.to.d = Math.min(this.to.d, 20); this.vel.x = this.vel.z = 0; },

  // ---- pointing at the world ----
  ray(x, y) { const v = new THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(this.view.cam), o = this.view.cam.position; return [o, v.sub(o).normalize()]; },
  ground(x, y, h = 0) { const [o, d] = this.ray(x, y); if (d.y > -.02) return null; const t = (h - o.y) / d.y; return [o.x + d.x * t + HALF, o.z + d.z * t + HALF]; },
  tile(x, y, h = 0) { const g = this.ground(x, y, h); return g && [Math.floor(g[0]), Math.floor(g[1])]; },
  pick(x, y) { for (let h = 3; h >= 0; h -= .12) { const c = this.tile(x, y, h); if (!c) continue; const e = this.sim.at(c[0], c[1]); if (e) { const top = e.kind === 'belt' ? .4 : (MODELS[e.t]?.top || 1) * .85; if (top >= h) return e; } } return null; },
  select(e) { this.view.selE = e; if (e) { this.ui.show('ent', e); if (innerWidth < 640) { const c = this.to; const b = BUILD[e.t]; const sh = c.d * .3; c.x = e.x + b.w / 2 - HALF + Math.cos(c.yaw) * sh; c.z = e.z + b.h / 2 - HALF + Math.sin(c.yaw) * sh; } else { const b = BUILD[e.t], x = e.x + b.w / 2 - HALF, z = e.z + b.h / 2 - HALF; if (this.screen(x, 0, z)[0] > innerWidth - 470) { const c = this.to, k = c.d * (innerWidth < 1000 ? .24 : .12); c.x = x + Math.sin(c.yaw) * k; c.z = z - Math.cos(c.yaw) * k; } } } },

  // ---- modes: place a machine, draw belts, remove, buy land ----
  setMode(m, keep) {
    const V = this.view; if (V.offer) V.offer.visible = false; V.hideGhost(); V.plan = null; V.gridOn = false; this.path = null; this.mode = null; this.pl = null; $('#tags').innerHTML = ''; this.landTags = null; if (!m) { this.ui.tool(null); return; }
    if (!keep) { this.ui.show(null); } V.selE = null; this.mode = m; const T = this.ui, touch = this.touch; V.gridOn = true;
    const done = `<button class="btn" id="tx">${ico('x')} Done</button>`;
    if (m === 'belt') { T.tool(`<div class="tx"><b>Conveyor belt, $3 a tile</b><span id="th">${touch ? 'Drag one finger to draw. Two fingers move the camera.' : 'Drag from an orange arrow to the next machine.'}</span></div><button class="btn sq" id="tr" aria-label="Turn">${ico('rot')}</button>${done}`); this.beltR = this.beltR || 0; $('#tr').onclick = () => { A.play('tap'); this.beltR = (this.beltR + 1) & 3; $('#th').textContent = 'Turned. Press a tile to see which way the arrow faces, then let go to place it.'; }; }
    else if (m === 'remove') T.tool(`<div class="tx"><b>Remove</b><span id="th">Tap or drag over things to sell them. Belts give all their money back, machines give 80%.</span></div>${done}`);
    else if (m === 'land') { T.tool(`<div class="tx"><b>Buy land</b><span>Every new plot costs more. Tap a price to buy it.</span></div>${done}`); V.offer.visible = true; this.to.d = Math.max(this.to.d, innerWidth < innerHeight ? 62 : 46); this.to.pitch = Math.max(this.to.pitch, .95); this.drawTags(); }
    else { const b = BUILD[m.place], c = m.move ? [m.x, m.z] : this.freeSpot(m.place); this.pl = { t: m.place, r: m.r ?? this.lastR ?? 0, x: c[0], z: c[1], move: m.move || 0 }; T.tool(`<div class="tx"><b>${m.move ? 'Move ' : ''}${b.n}${m.move ? '' : ', ' + money(b.cost)}</b><span id="th">${touch ? 'Tap or drag to choose the spot.' : 'Click to place. R turns it.'}</span></div><button class="btn" id="tr">${ico('rot')} Turn</button><button class="btn go" id="tp">${ico('ok')} Place</button>${done}`); $('#tr').onclick = () => this.rotate(); $('#tp').onclick = () => this.put(); this.showGhost(); }
    $('#tx').onclick = () => { A.play('tap'); this.setMode(null); };
  },
  freeSpot(t) { const c = [Math.floor(this.cam.x + HALF), Math.floor(this.cam.z + HALF)]; let best = c, bd = 1e9; for (let z = -10; z <= 10; z++) for (let x = -10; x <= 10; x++) if (this.sim.canPlace(t, c[0] + x, c[1] + z, 0)) { const d = x * x + z * z; if (d < bd) { bd = d; best = [c[0] + x, c[1] + z]; } } return best; },
  rotate() { if (!this.pl) return; A.play('tap'); this.pl.r = (this.pl.r + 1) & 3; this.lastR = this.pl.r; this.showGhost(); },
  showGhost() { const p = this.pl, ok = this.sim.canPlace(p.t, p.x, p.z, p.r, p.move) && (p.move || this.sim.cash >= BUILD[p.t].cost); p.ok = ok; this.view.moveGhost(p.t, p.x, p.z, p.r, ok); const b = $('#tp'); if (b) b.disabled = !ok; },
  ghostTo(c) { const p = this.pl, [w, h] = this.sim.size(p.t, p.r), x = clamp(c[0] - ((w - 1) >> 1), 0, W - w), z = clamp(c[1] - ((h - 1) >> 1), 0, W - h); if (x !== p.x || z !== p.z) { p.x = x; p.z = z; this.tut?.snap(p); this.showGhost(); } },
  put() {
    const p = this.pl, s = this.sim; if (!p) return; if (this.tut && !this.tut.allow(p)) return; if (!this.sim.canPlace(p.t, p.x, p.z, p.r, p.move)) { A.play('no'); this.ui.toast(s.owned(p.x, p.z) ? 'Something is in the way.' : 'That is not your land yet.', 'bad'); return; }
    if (p.move) { s.move(p.move, p.x, p.z, p.r); const e = s.ents.get(p.move); this.setMode(null); if (e) this.select(e); return; } const e = s.place(p.t, p.x, p.z, p.r); if (!e) { A.play('no'); this.ui.toast(`You need ${money(BUILD[p.t].cost)}.`, 'bad'); return; }
    this.lastR = p.r; const pickMe = (e.kind === 'machine' && Object.values(s.last).indexOf(e.rec) < 0 && this.choices(e) > 1) || e.t === 'sorter'; if (pickMe) { this.setMode(null); this.select(e); return; } if (s.cash < BUILD[p.t].cost || ['silo', 'smelter', 'dock'].includes(p.t) && s.goal < 5) { this.setMode(null); return; } if (this.touch) { const c = this.freeSpot(p.t); p.x = c[0]; p.z = c[1]; } this.showGhost();
  },
  choices(e) { return Object.values(RECIPES_).filter(r => r.m === e.t && this.sim.recipeOk(r)).length; },
  addPath(c) { // extend the drawn belt tile by tile, never diagonally
    const P = this.path; let [x, z] = P[P.length - 1]; let g = 0; while ((x !== c[0] || z !== c[1]) && g++ < 80) { const dx = c[0] - x, dz = c[1] - z, prev = P.length > 1 ? dirOf(P[P.length - 2], P[P.length - 1]) : -1; const alongX = Math.abs(dx) === Math.abs(dz) ? prev !== -1 && !(prev & 1) : Math.abs(dx) > Math.abs(dz); if (alongX) x += Math.sign(dx); else z += Math.sign(dz); const back = P.findIndex(q => q[0] === x && q[1] === z); if (back >= 0) P.length = back + 1; else P.push([x, z]); }
  },
  showPlan() { const p = this.sim.planBelt(this.path, this.beltR); this.plan = p; this.view.plan = p.cells; this.view.planBad = !p.ok; const h = $('#th'); if (h) h.textContent = p.ok ? `${p.cells.filter(c => c.act === 'new').length} belts, ${money(p.cost)}` : p.cost0 > this.sim.cash ? `Not enough cash: ${money(p.cost0)}` : 'Blocked. Go around, or stay on your land.'; },
  markDel(c) { const e = this.sim.at(c[0], c[1]); if (e && !this.path.some(q => q.id === e.id)) this.path.push({ id: e.id, x: c[0], z: c[1], r: 0, act: 'del' }); this.view.plan = this.path; this.view.planBad = false; },

  controls() {
    const el = $('#gl'), P = new Map(); let pinch = null, moved = 0, t0 = 0, act = null, grab = null, lastMove = 0; this.keys = {}; this.touch = matchMedia('(pointer:coarse)').matches;
    const mid = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; };
    const panFrom = (x, y) => { grab = this.ground(x, y); this.vel.x = this.vel.z = 0; }, pan = (x, y) => { if (!grab) return; const g = this.ground(x, y); if (!g) return; let dx = grab[0] - g[0], dz = grab[1] - g[1]; const L = Math.hypot(dx, dz), m = this.cam.d * .5; if (L > m) { dx *= m / L; dz *= m / L; } this.to.x = this.cam.x = clamp(this.cam.x + dx, -HALF - 4, HALF + 4); this.to.z = this.cam.z = clamp(this.cam.z + dz, -HALF - 4, HALF + 4); const now = performance.now(), q = Math.max(.008, (now - lastMove) / 1000); lastMove = now; this.vel.x = this.vel.x * .6 + dx / q * .4; this.vel.z = this.vel.z * .6 + dz / q * .4; this.camera(0); };
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      A.wake(); if (!this.playing) return; try { el.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.touch = e.pointerType !== 'mouse'; document.activeElement?.blur?.();
      if (P.size === 2) { if (act === 'belt' || act === 'del') { this.path = null; this.view.plan = null; } act = 'pinch'; pinch = mid(); panFrom(pinch.x, pinch.y); this.drag = true; return; } if (P.size > 2) return; moved = 0; t0 = performance.now(); lastMove = t0; const c = this.tile(e.clientX, e.clientY);
      if (e.button === 1 || e.button === 2) { act = 'turn'; return; }
      if (this.mode === 'belt' && c) { act = 'belt'; this.path = [c]; this.showPlan(); return; } if (this.mode === 'remove' && c) { act = 'del'; this.path = []; const h = this.pick(e.clientX, e.clientY); if (h) this.path.push({ id: h.id, x: h.x, z: h.z, r: 0, act: 'del' }); this.view.plan = this.path; return; }
      if (this.pl && this.touch && c) { const p = this.pl, [w, h] = this.sim.size(p.t, p.r); if (c[0] >= p.x - 1 && c[0] <= p.x + w && c[1] >= p.z - 1 && c[1] <= p.z + h) { act = 'ghost'; return; } } act = 'pan'; panFrom(e.clientX, e.clientY); this.drag = true;
    });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) { if (this.pl && e.pointerType === 'mouse') { const c = this.tile(e.clientX, e.clientY); if (c) this.ghostTo(c); } return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (act === 'pinch' && P.size >= 2) { const m = mid(); this.to.d = clamp(this.to.d * pinch.d / Math.max(20, m.d), 8, 78); this.cam.d += (this.to.d - this.cam.d) * .6; let a = m.a - pinch.a; a = Math.atan2(Math.sin(a), Math.cos(a)); this.to.yaw += a; this.cam.yaw += a; this.camera(0); pan(m.x, m.y); pinch = m; panFrom(m.x, m.y); return; }
      if (act === 'turn') { this.to.yaw += dx * .006; this.to.pitch += dy * .005; return; } const c = this.tile(e.clientX, e.clientY); if (act === 'belt' && c && this.path) { const l = this.path[this.path.length - 1]; if (l[0] !== c[0] || l[1] !== c[1]) { this.addPath(c); this.showPlan(); A.play('belt', 50); } return; } if (act === 'del' && c && this.path) { if (moved > 8) this.markDel(c); return; } if (act === 'ghost' && c) { this.ghostTo(c); return; } if (act === 'pan' && moved > 5) pan(e.clientX, e.clientY);
    });
    const up = (e, cancel) => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (act === 'pinch') { if (P.size === 0) { act = null; this.drag = false; this.vel.x = this.vel.z = 0; } else if (P.size === 1) { const [q] = P.values(); act = 'pan'; moved = 99; panFrom(q.x, q.y); } return; } const a = act; act = null; this.drag = false; if (cancel) { this.path = null; this.view.plan = null; return; } if (performance.now() - lastMove > 70) this.vel.x = this.vel.z = 0; const tap = moved < 9 && performance.now() - t0 < 600;
      if (a === 'belt' && this.path && this.tut) { this.path = this.tut.path(this.path); if (!this.path) { this.view.plan = null; return; } }
      if (a === 'belt' && this.path) { const pl = this.sim.planBelt(this.path, this.beltR); if (pl.ok) { const n = this.sim.layBelt(pl); A.play(n ? 'place' : 'no'); } else { A.play('no'); this.ui.toast(pl.cost0 > this.sim.cash ? 'Not enough cash for that belt.' : pl.cells.some(c => this.sim.at(c.x, c.z)?.kind === 'belt') && !this.sim.unlocked('junction') ? 'Belts can cross from factory level 2.' : 'The belt is blocked there.', 'bad'); } this.path = null; this.view.plan = null; $('#th').textContent = this.touch ? 'Drag one finger to draw. Two fingers move the camera.' : 'Drag to draw another belt.'; return; }
      if (a === 'del' && this.path) { let v = 0; for (const q of this.path) v += this.sim.remove(q.id); if (this.path.length) { A.play('remove'); const h = $('#th'); if (h) h.textContent = `Got ${money(v)} back.`; } this.path = null; this.view.plan = null; return; }
      if (!tap) return; this.vel.x = this.vel.z = 0; if (this.pl) { const c = this.tile(e.clientX, e.clientY); if (!c) return; if (e.pointerType === 'mouse') { this.ghostTo(c); this.put(); } else { this.ghostTo(c); A.play('tap'); } return; } if (this.mode) return; const h = this.pick(e.clientX, e.clientY); if (h) { A.play('tap'); this.select(h); } else if (this.ui.open) this.ui.show(null);
    }; el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true));
    el.addEventListener('wheel', e => { e.preventDefault(); if (this.playing) this.to.d = clamp(this.to.d * Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0016), 8, 78); }, { passive: false }); for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', e => { if (!this.playing || /TEXTAREA|INPUT/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(); this.keys[k] = true; if (/^arrow/.test(k)) e.preventDefault(); if (e.repeat) return; if (k === 'r') this.pl ? this.rotate() : this.mode === 'belt' && $('#tr').click(); if (k === 'escape') { if (!$('#big').hidden) $('#big .btn').click(); else if (this.mode) this.setMode(null); else this.ui.show(null); } if (k === 'b') this.setMode(this.mode === 'belt' ? null : 'belt'); if (k === 'x' || k === 'delete') this.setMode(this.mode === 'remove' ? null : 'remove'); }); addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { this.keys = {}; });
  },

  // ---- things the factory tells us ----
  events() {
    if (this.lvq?.length && !this.tut && !this.ui.open && !this.mode && $('#big').hidden) { A.play('level'); this.ui.level(...this.lvq.shift()); }
    const s = this.sim, V = this.view, U = this.ui; for (const [k, a, b, c] of s.ev.splice(0)) {
      if (k === 'place') { V.pop.set(a.id, .3); if (a.kind !== 'belt') { const q = s.size(a.t, a.r); V.burst(a.x + q[0] / 2 - HALF, a.z + q[1] / 2 - HALF, q[0]); A.play('place'); } } else if (k === 'remove') { const q = s.size(a.t, a.r); if (a.kind !== 'belt') V.burst(a.x + q[0] / 2 - HALF, a.z + q[1] / 2 - HALF, q[0]); if (V.selE === a) V.selE = null; }
      else if (k === 'upgrade') { V.pop.set(a.id, .8); const q = s.size(a.t, a.r); V.burst(a.x + q[0] / 2 - HALF, a.z + q[1] / 2 - HALF, q[0], 1); A.play('up'); } else if (k === 'level') { (this.lvq = this.lvq || []).push([a, b, c]); } else if (k === 'goal' && this.tut) { A.play('goal'); } else if (k === 'goal') { A.play('goal'); U.toast(`Goal done: ${a.t}. ${money(a.cash)}${a.rp ? ` and ${a.rp} research points` : ''}.`, 'good'); $('#goal').classList.remove('min'); }
      else if (k === 'tech') { A.play('tech'); U.toast(`${TECH[a].n} researched.`, 'good'); } else if (k === 'land') { A.play('land'); const x = (a % NP + .5) * CH - HALF, z = (Math.floor(a / NP) + .5) * CH - HALF; V.burst(x, z, CH, 1); V.burst(x, z, CH, 2); } else if (k === 'hot') { A.play('goal'); U.toast(`${ITEMS[a.k].n} sells for ${a.m} times the price for 90 seconds.`, '', U.T.i[a.k]); } else if (k === 'orderdone') { A.play('goal'); U.toast(`Order ready: collect it from ${a.who}.`, 'good', U.T.i[a.k]); }
      else if (k === 'made' && a.t === 'press' && this.cam.d < 26) A.play('stamp', 160); else if (k === 'rp' && b >= 1) this.pop3(a, '+' + num(b), 'rp');
    }
  },
  pop3(e, t, c = '') { if (this.float.length > 11) return; const d = document.createElement('div'); d.className = 'fl ' + c; d.textContent = t; $('#ui').append(d); const b = BUILD[e.t]; this.float.push({ d, x: e.x + b.w / 2 - HALF, y: 1.7, z: e.z + b.h / 2 - HALF, l: 0 }); },
  screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.view.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z < 1]; },
  floats(dt) { this.fc = (this.fc || 0) + dt; if (this.fc > .7) { this.fc = 0; let any = 0; for (const e of this.sim.mach || []) if (e.take) { any = 1; if (this.cam.d < 58) this.pop3(e, '+' + money(e.take)); e.take = 0; } if (any) A.play('cash', 500); } for (let i = 0; i < this.float.length; i++) { const f = this.float[i]; f.l += dt; if (f.l > 1.3) { f.d.remove(); this.float.splice(i--, 1); continue; } const [x, y, ok] = this.screen(f.x, f.y + f.l * 1.3, f.z); f.d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${Math.min(1, f.l * 8)})`; f.d.style.opacity = ok ? 1 - Math.max(0, f.l - .8) * 2 : 0; } },
  drawTags() { const s = this.sim, c = s.landCost(), L = this.landTags = []; const b = $('#tags'); b.innerHTML = ''; for (let p = 0; p < NP * NP; p++) if (s.plotBuyable(p)) { const e = document.createElement('button'); e.className = 'tagm ' + (s.cash < c ? 'no' : ''); e.style.pointerEvents = 'auto'; e.textContent = money(c); e.onclick = () => { if (s.buyLand(p)) this.drawTags(); else { A.play('no'); this.ui.toast(`You need ${money(c - s.cash)} more for this plot.`, 'bad'); } }; b.append(e); L.push([e, (p % NP + .5) * CH - HALF, (Math.floor(p / NP) + .5) * CH - HALF]); } this.tagC = s.cash >= c; },
  tags() { if (!this.landTags) return; if ((this.sim.cash >= this.sim.landCost()) !== this.tagC) this.drawTags(); for (const [e, x, z] of this.landTags) { const [a, b, ok] = this.screen(x, .3, z); e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%)`; e.hidden = !ok; } },
};
import { RECIPES as RECIPES_ } from './data.js';
window.__game = G; G.start().catch(e => { console.error(e); const l = $('#load'); if (l) l.textContent = 'This device could not start the 3D view. Try another browser, or close other tabs and reload.'; });
