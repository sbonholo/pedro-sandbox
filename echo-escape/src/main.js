import { LEVELS } from './levels.js';
import { parseRoom, World, HZ, LOOP } from './sim.js';
import { View, ECHO } from './view.js';
import * as snd from './audio.js';

const $ = id => document.getElementById(id), root = $('game');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastT;
function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms); }
const oops = () => toast('Something jammed. Your progress is saved. Tap Restart if the room looks stuck.', 5000);
addEventListener('error', oops); addEventListener('unhandledrejection', oops);

// ---------- progress ----------
const KEY = 'pedro-echo-escape-1';
let save = { stars: {}, best: {}, music: true, sfx: true };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
const total = () => Object.values(save.stars).reduce((s, n) => s + bits(n), 0);
const unlocked = i => i === 0 || !!save.stars[i - 1] || !!save.stars[i];
snd.opts.music = save.music; snd.opts.sfx = save.sfx;

let view;
try { view = new View($('stage'), reduced); } catch (e) { $('nogl').hidden = false; throw e; }

// ---------- game state ----------
// mode: title | rooms | ready | run | freeze | rewind | win
let mode = 'title', paused = false, idx = 0, level, room, world, echoes = [], acc = 0, clock = 0, after = null, rew = null, leaving = false, replay = null, lastTick = 99, footT = 0;
const stick = { x: 0, z: 0, id: null, ox: 0, oy: 0 }, keys = {};
const cogs = n => [1, 2, 4].map(b => `<svg class="cog${n & b ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#cog"/></svg>`).join('');

function screen(name) {
  root.dataset.screen = name; for (const s of ['title', 'rooms', 'hud', 'win', 'pause']) $(s).hidden = s !== name && !(s === 'hud' && name === 'pause');
  layout();
}
function layout() {
  const w = innerWidth, h = innerHeight, s = root.dataset.screen, wide = w > h * 1.05;
  const px = v => parseFloat(getComputedStyle(root).getPropertyValue(v)) || 0, st = px('--st'), sb = px('--sb');
  if (s === 'title') view.resize(wide ? { t: 20, b: 20, l: w * 0.44, r: 20 } : { t: st + h * 0.27, b: sb + h * 0.27, l: 6, r: 6 });
  else if (s === 'win') view.resize(wide ? { t: 30, b: 30, l: 20, r: Math.min(460, w * 0.42) } : { t: st + 16, b: $('win').firstElementChild.offsetHeight + sb + 20, l: 10, r: 10 });
  else view.resize(wide ? { t: st + 84, b: sb + 18, l: 130, r: 130 } : { t: st + 128, b: sb + 128, l: 8, r: 8 });
}
function goTitle() { mode = 'title'; paused = false; snd.setLayers(3); view.showTitle(); const n = total(); $('play').textContent = n ? 'Keep going' : 'Play'; $('score').textContent = n ? `${n} of 30 cogs` : ''; screen('title'); }
function goRooms() {
  if (mode !== 'title') { mode = 'title'; view.showTitle(); snd.setLayers(1); } paused = false;
  $('grid').innerHTML = LEVELS.map((L, i) => { const open = unlocked(i), s = save.stars[i] || 0; return `<button class="room look${L.look}" data-i="${i}" ${open ? '' : 'disabled'} aria-label="Room ${i + 1}, ${L.name}${open ? '' : ', locked'}"><b>${open ? i + 1 : '<svg viewBox="0 0 24 24"><use href="#lock"/></svg>'}</b><span>${L.name}</span><i>${cogs(s)}</i></button>`; }).join('');
  $('total').textContent = `${total()} of 30`; screen('rooms');
}
function startRoom(i) {
  idx = i; level = LEVELS[i]; room = parseRoom(level); echoes = []; replay = null; leaving = false; paused = false;
  view.setRoom(level, room); $('name').textContent = `${i + 1}. ${level.name}`; root.style.setProperty('--n', level.max);
  $('echo').hidden = $('undo').hidden = level.max === 0; hint(level.tip); fresh(); screen('hud');
}
function hint(t, strong) { const e = $('tip'); e.textContent = t; e.classList.toggle('strong', !!strong); e.classList.remove('gone'); }
function fresh() { world = new World(room, echoes); mode = 'ready'; acc = 0; lastTick = 99; stick.x = stick.z = 0; view.setEchoes(echoes.length); view.hero.lx = undefined; snd.setLayers(echoes.length); snd.setTempo(1); view.spinTo = 1; hud(); }
function hud() {
  const left = level.max - echoes.length; $('pips').innerHTML = Array.from({ length: level.max }, (_, i) => `<i style="${i < echoes.length ? `background:${ECHO[i]}` : ''}"></i>`).join('');
  $('echo').disabled = !(mode === 'run' && left > 0); $('undo').disabled = !echoes.length || mode === 'rewind' || mode === 'freeze';
  $('echo').classList.toggle('empty', left <= 0); timer();
}
let shown = -1;
function timer() {
  const f = Math.max(0, 1 - world.tick / LOOP); $('arc').style.strokeDashoffset = 100 * (1 - f); $('hand').style.transform = `rotate(${-360 * f}deg)`;
  const s = Math.ceil(f * 10); if (s !== shown) { shown = s; $('sec').textContent = s; $('clock').classList.toggle('low', s <= 3); }
}
const buzz = p => { try { if (save.sfx && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

function commit(kind) { // turn this try into an echo, then wind time back
  const rec = world.rec; mode = 'freeze'; clock = 0; const c = ECHO[echoes.length];
  const p = world.p; view.burst(p.x, 0.6, p.z, [c, '#ffffff'], 22, 2.6, 0.07, 3); view.hero.squash = 1; snd.play(kind === 'zap' ? 'zap' : 'echo'); buzz(kind === 'zap' ? [30, 30, 40] : 25); if (kind === 'zap') view.shake(0.7);
  after = () => { echoes = [...echoes, rec]; }; hud();
}
function lose(msg) { mode = 'freeze'; clock = 0; after = () => {}; if (msg) toast(msg); hud(); }
function startRewind() { mode = 'rewind'; clock = 0; rew = { from: world.tick, dur: reduced ? 0.25 : 0.35 + 0.45 * Math.min(1, world.tick / LOOP) }; view.spinTo = -26; snd.play('rewind'); root.classList.add('rewinding'); hud(); }
function endRewind() { root.classList.remove('rewinding'); after && after(); after = null; fresh(); }
function undo() { if ($('undo').disabled) return; snd.play('tap'); const n = echoes.slice(0, -1); after = () => { echoes = n; }; if (world.tick > 4) startRewind(); else { after(); after = null; fresh(); } }
function restart() { paused = false; echoes = []; screen('hud'); root.classList.remove('rewinding'); fresh(); hint(level.tip); }

function onWin() {
  mode = 'win'; clock = 0; leaving = true; snd.play('win'); buzz([20, 40, 20, 40, 60]); const e = room.exit;
  view.burst(e.x, 0.7, e.z, ['#ffd257', '#ffffff', ...ECHO], 60, 5, 0.09, 7); view.shake(0.25);
  const s = 1 | (world.cogBy >= 0 ? 2 : 0) | (echoes.length <= level.par ? 4 : 0), t = world.tick / HZ, old = save.best[idx];
  save.stars[idx] = (save.stars[idx] || 0) | s; const rec = !old || t < old; if (rec) save.best[idx] = +t.toFixed(2); store();
  const last = idx === LEVELS.length - 1;
  $('wtitle').textContent = last ? 'You beat the clock' : ['Out in time', 'Nice escape', 'Well wound', 'Teamwork'][idx % 4];
  const par = level.par === 0 ? 'No echoes used' : `${level.par} ${level.par === 1 ? 'echo' : 'echoes'} or fewer`;
  $('goals').innerHTML = [['Escaped', s & 1, `${t.toFixed(1)} s${rec && old ? ', new best' : ''}`], ['Golden cog', s & 2, s & 2 ? (world.cogBy === 99 ? 'You got it' : `Echo ${world.cogBy + 1} got it`) : 'Still in the room'], [par, s & 4, level.par === 0 ? '' : `You used ${echoes.length}`]]
    .map(([a, on, b], i) => `<li class="${on ? 'on' : ''}" style="--d:${0.5 + i * 0.22}s"><svg class="cog${on ? ' on' : ''}" viewBox="0 0 24 24"><use href="#cog"/></svg><b>${a}</b><span>${b}</span></li>`).join('');
  [1, 2, 4].forEach((b, i) => { if (s & b) setTimeout(() => mode === 'win' && snd.play('star'), 1250 + i * 220); });
  $('next').textContent = last ? 'All rooms' : 'Next room'; $('wrooms').hidden = last; $('again').style.gridColumn = last ? '1/-1' : ''; hud();
}
function startReplay() {
  replay = { w: null, t: 0, end: world.tick }; const all = [...echoes, world.rec]; replay.all = all; replay.cogBy = world.cogBy; replay.mk = () => { const w = new World(room, all); w.p.x = w.p.z = -9; w.settle(true); return w; }; replay.w = replay.mk(); replay.acc = 0;
  leaving = false; view.hero.lx = undefined;
}
const replayStep = w => { w.tick++; w.settle(); const g = room.cog; if (w.cogBy < 0 && g) for (const a of w.actors()) if (Math.hypot(a.x - g.x, a.z - g.z) < 0.55) w.cogBy = a.id; };

function fire(list) { for (const e of list) { snd.play(e); if (e === 'cog') { const g = room.cog; view.burst(g.x, 0.6, g.z, ['#ffd257', '#fff'], 18, 3, 0.07); buzz(15); } if (e === 'press' || e === 'half') { view.shake(0.12); buzz(10); } } }

function input() {
  let x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), z = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if (x || z) { const m = Math.hypot(x, z); return [x / m, z / m]; } return window.__bot ? window.__bot(world) : [stick.x, stick.z];
}
function update(dt) {
  if (mode === 'title') return;
  if (mode === 'ready' || mode === 'run') {
    let [ix, iz] = input();
    if (mode === 'ready' && Math.hypot(ix, iz) > 0.18) { mode = 'run'; $('tip').classList.add('gone'); hud(); }
    if (mode === 'run') {
      acc += dt; let res = null;
      while (acc >= 1 / HZ && !res) { acc -= 1 / HZ; if (window.__bot) [ix, iz] = input(); res = world.step(ix, iz); if (world.events.length) fire(world.events); }
      const s = Math.ceil(10 - world.tick / 60); if (s < lastTick) { if (lastTick < 99 && s <= 5 && s > 0) snd.play(s % 2 ? 'tick' : 'tock'); lastTick = s; snd.setTempo(s <= 3 ? 1.3 : 1); }
      if (world.p.moving) { footT -= dt; if (footT <= 0) { footT = 0.19; snd.play('step'); view.burst(world.p.x, 0.05, world.p.z, '#ffffff', 1, 0.5, 0.045, 1); } }
      timer(); const room4 = echoes.length < level.max;
      if (res === 'win') onWin();
      else if (res === 'zap') { if (room4) commit('zap'); else { snd.play('zap'); view.shake(0.7); lose('No echoes left. Try again, or undo one.'); } }
      else if (res === 'time') { snd.play('time'); if (room4) commit('time'); else lose(level.max ? 'Out of time. Try again, or undo an echo.' : 'Out of time. Try again.'); }
      else if (res === 'fall') { snd.play('fall'); lose('The bridge went out. Try again.'); }
    }
    if (mode !== 'win') { const t = mode === 'run' ? Math.max(0, world.tick - 1 + acc * HZ) : 0; view.pose(echoes, world.rec, Math.min(t, world.tick), dt, { trail: true }); }
    view.machines(world, dt);
  } else if (mode === 'freeze') { clock += dt; view.pose(echoes, world.rec, world.tick, dt, {}); view.machines(world, dt); if (clock > 0.32) startRewind(); }
  else if (mode === 'rewind') {
    clock += dt; const k = Math.min(1, clock / rew.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, t = rew.from * (1 - e);
    view.pose(echoes, world.rec, t, dt, {}); view.machines(world, dt); $('arc').style.strokeDashoffset = 100 * t / LOOP; $('hand').style.transform = `rotate(${-360 * (1 - t / LOOP)}deg)`; if (k >= 1) endRewind();
  } else if (mode === 'win') {
    clock += dt;
    if (!replay) { view.pose(echoes, world.rec, world.tick, dt, { leave: true }); view.machines(world, dt); if (clock > 1.05) { startReplay(); screen('win'); } }
    else {
      const R = replay; R.acc += dt; while (R.acc >= 1 / HZ) { R.acc -= 1 / HZ; R.t++; if (R.t <= R.end) replayStep(R.w); if (R.t > R.end + 55) { R.w = R.mk(); R.t = 0; view.hero.lx = undefined; for (const e of view.echoes) e.lx = undefined; } }
      view.pose(echoes, world.rec, Math.min(R.t, R.end), dt, { leave: R.t >= R.end, trail: true }); view.machines(R.w, dt);
    }
  }
}
let prev = 0;
function loop(now) {
  requestAnimationFrame(loop); const ms = now - prev, dt = Math.min(0.05, ms / 1000); prev = now; if (document.hidden || paused || !dt) return;
  update(dt); view.frame(dt); view.govern(ms);
}

// ---------- controls ----------
const stage = $('stage'), base = $('base'), knob = $('knob');
stage.addEventListener('pointerdown', e => { snd.unlock(); if (stick.id !== null || paused) return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; try { stage.setPointerCapture(e.pointerId); } catch (_) {} if (mode === 'ready' || mode === 'run') { base.hidden = false; base.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; knob.style.transform = ''; } });
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return; let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy), M = 46;
  if (d > M * 1.35) { const k = (d - M * 1.35) / d; stick.ox += dx * k; stick.oy += dy * k; base.style.transform = `translate(${stick.ox}px,${stick.oy}px)`; dx = e.clientX - stick.ox; dy = e.clientY - stick.oy; }
  const q = Math.hypot(dx, dy), m = Math.min(1, q / (M * 0.72)); stick.x = q > 7 ? dx / q * m : 0; stick.z = q > 7 ? dy / q * m : 0; const c = Math.min(1, M / (q || 1)); knob.style.transform = `translate(${dx * c}px,${dy * c}px)`;
});
const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.z = 0; base.hidden = true; } };
stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift); stage.addEventListener('contextmenu', e => e.preventDefault());
const drop = () => { stick.id = null; stick.x = stick.z = 0; base.hidden = true; for (const k in keys) keys[k] = false; };

function echoNow() { if (mode === 'run' && echoes.length < level.max && world.tick > 8) commit('echo'); }
function pause(v) { if (v === paused || !['ready', 'run', 'freeze', 'rewind'].includes(mode)) return; paused = v; drop(); if (v) { $('ptitle').textContent = level.name; toggles(); } screen(v ? 'pause' : 'hud'); if (v) { view.frame(0.001); snd.suspend(); $('resume').focus({ preventScroll: true }); } else { snd.resume(); $('resume').blur(); } }
function toggles() { for (const b of document.querySelectorAll('[data-t]')) { const on = save[b.dataset.t]; b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = (b.dataset.t === 'music' ? 'Music' : 'Sounds') + (on ? ' on' : ' off'); } }
const click = (id, fn) => $(id).addEventListener('click', () => { snd.unlock(); snd.play('tap'); fn(); });
click('play', () => { let i = LEVELS.findIndex((_, k) => !save.stars[k]); startRoom(i < 0 ? 0 : i); }); click('toRooms', goRooms); click('back', goTitle); click('pauseB', () => pause(true)); click('resume', () => pause(false));
click('restart', () => { snd.resume(); restart(); }); click('leave', () => { snd.resume(); goRooms(); }); click('wrooms', goRooms); click('again', () => startRoom(idx)); click('next', () => idx === LEVELS.length - 1 ? goRooms() : startRoom(idx + 1)); click('hintB', () => hint(level.hint, true));
$('echo').addEventListener('pointerdown', e => { e.preventDefault(); echoNow(); }); $('echo').addEventListener('click', e => { if (e.detail === 0) echoNow(); }); $('undo').addEventListener('click', undo);
$('grid').addEventListener('click', e => { const b = e.target.closest('.room'); if (b && !b.disabled) { snd.play('tap'); startRoom(+b.dataset.i); } });
document.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { snd.unlock(); const k = b.dataset.t; save[k] = !save[k]; (k === 'music' ? snd.setMusic : snd.setSfx)(save[k]); store(); toggles(); if (paused) snd.suspend(); }));
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code; snd.unlock(); const inPlay = !paused && ['ready', 'run'].includes(mode);
  if (/^(Arrow|Key[WASD]$)/.test(k)) { if (root.dataset.screen === 'hud') e.preventDefault(); keys[k] = true; }
  if (k === 'Space' || k === 'KeyE') { if (inPlay) { e.preventDefault(); if (!e.repeat) echoNow(); } } if (e.repeat) return;
  if (inPlay && (k === 'KeyZ' || k === 'Backspace')) undo(); if (inPlay && k === 'KeyR') restart(); if (inPlay && k === 'KeyH') hint(level.hint, true); if (k === 'Escape' || k === 'KeyP') pause(!paused);
  if (k === 'Enter' && mode === 'win' && replay && document.activeElement?.tagName !== 'BUTTON') $('next').click();
});
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', drop);
document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); if (mode === 'ready' || mode === 'run') pause(true); snd.suspend(); } else if (!paused) snd.resume(); });
let rz; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(layout); });
stage.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('The picture stopped. Reload to keep playing, your progress is saved.', 9000); });

const boot = data => { toggles(); goTitle(); if (data && Number.isInteger(data.room) && LEVELS[data.room]) startRoom(data.room); requestAnimationFrame(t => { prev = t; loop(t); }); };
const hot = window.claude?.hot;
hot?.snapshot?.(() => (mode === 'title' ? {} : { room: idx }));
const ready = () => (hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {}));
Promise.race([document.fonts?.load ? document.fonts.load('800 40px Grandstander') : 0, new Promise(r => setTimeout(r, 1200))]).then(ready, ready);
window.__echo = { get mode() { return mode; }, get world() { return world; }, get n() { return echoes.length; }, start: startRoom, echoNow, view, rooms: LEVELS };
