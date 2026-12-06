// Everything drawn over the 3D view while playing: bars, objective, weapon and abilities, boss bar, damage numbers,
// the waypoint marker, the radar, subtitles and title cards, and the on-screen touch buttons.
import * as THREE from '../three.js';
import { GUNS, GUN_ORDER } from '../actors/weapons.js';
import { ABIL } from '../game/player.js';

const $ = (id) => document.getElementById(id);
const icon = (id) => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const ABILS = ['dash', 'blast', 'wave', 'shield', 'ult'];
const _v = new THREE.Vector3();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Hud {
  constructor(game) {
    this.g = game; this.el = $('hud'); this.touchEl = $('touch'); this.shown = false; this.cineOn = false;
    this.hurtK = 0; this.pulseK = 0; this.way = null; this.bossE = null; this.promptM = null; this.finT = 0; this.wKey = ''; this.last = {};
    this.toastT = 0; this.toastQ = []; this.sayT = 0; this.unlockT = 0; this.unlockQ = []; this.fpsT = 0; this.mapT = 0; this.hitT = 0; this.rotT = 0;
    // ability widgets: a row of diamonds for mouse players, real buttons for touch
    const key = (id) => ABIL[id].key;
    $('hAbil').innerHTML = ABILS.map((id) => `<div class="ab${id === 'ult' ? ' ult' : ''}" data-a="${id}" title="${esc(ABIL[id].name)}">${icon(id)}<i class="cd"></i><kbd>${key(id)}</kbd></div>`).join('');
    $('tAbil').innerHTML = ABILS.map((id) => `<button class="ab${id === 'ult' ? ' ult' : ''}" data-act="${id}" data-a="${id}" aria-label="${esc(ABIL[id].name)}">${icon(id)}<i class="cd"></i></button>`).join('');
    this.abEls = ABILS.map((id) => [...document.querySelectorAll(`[data-a="${id}"]`)]);
    // floating damage numbers
    this.dmg = []; const host = $('hDmg');
    for (let i = 0; i < 18; i++) { const el = document.createElement('span'); el.className = 'num'; el.hidden = true; host.appendChild(el); this.dmg.push({ el, on: false, t: 0, pos: new THREE.Vector3(), life: 0.8 }); }
    this.dmgI = 0;
    // radar
    this.mini = $('hMini').querySelector('canvas'); this.mctx = this.mini.getContext('2d'); this.map = null;
    $('bSkip').addEventListener('click', () => { game.audio.play('ui'); game.mission.skip(); });
    $('bPause').addEventListener('click', () => game.pause(true));
    game.input.onStick = (on, x, y, dx = 0, dy = 0) => { const s = $('stick'); s.classList.toggle('on', on); if (on) { s.style.left = x + 'px'; s.style.top = y + 'px'; s.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`; } };
  }

  // ------------------------------------------------------------ visibility
  show(on) { this.shown = on; this.layout(); if (!on) { $('toast').hidden = true; this.toastQ.length = 0; this.toastT = 0; this.clearSay(); $('hUnlock').hidden = true; this.unlockQ.length = 0; this.unlockT = 0; for (const d of this.dmg) { d.on = false; d.el.hidden = true; } $('hCall').classList.remove('on'); } else { this.wKey = ''; this.last = {}; } }
  layout() { const vis = this.shown && !this.cineOn; this.el.hidden = !vis; this.touchEl.hidden = !(vis && this.g.input.touch); document.body.classList.toggle('touch', this.g.input.touch); }
  cine(on, skippable) { this.cineOn = !!on; $('cine').classList.toggle('on', !!on); $('bSkip').hidden = !(on && skippable); $('toast').style.visibility = on ? 'hidden' : ''; this.layout(); if (on) this.g.input.clear(); }

  // ------------------------------------------------------------ messages
  toast(text, ms = 3600) {
    if (!this.shown) return;
    if (this.toastT > 0 && this.toastAge < 1.4 && this.toastQ.length < 4) { this.toastQ.push([text, ms]); return; }
    const t = $('toast'); t.textContent = text; t.hidden = false; this.toastT = ms / 1000; this.toastAge = 0;
  }
  callout(text) { const c = $('hCall'); c.textContent = text; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
  say(who, text, dur = 3.5) {
    const cls = who === 'RECORD' ? ' class="r"' : ''; $('sub').innerHTML = `<b${cls}>${esc(who)}</b>${esc(text)}`; this.sayT = dur;
    if (who !== 'KAEL') this.g.audio.play('comm');
  }
  clearSay() { $('sub').textContent = ''; this.sayT = 0; }
  title(big, small, dur = 4) { const c = $('card'); c.querySelector('h2').textContent = big; c.querySelector('small').textContent = small || ''; c.style.setProperty('--d', dur + 's'); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
  objective(text, sub) { $('objT').textContent = text; $('objS').textContent = sub || ''; }
  waypoint(pos) { this.way = pos ? pos.clone() : null; if (!pos) $('hWay').hidden = true; }
  prompt(text) { this.promptM = text; }
  finisherHint() { this.finT = 2.5; if (!this.finTold) { this.finTold = true; this.toast(this.g.input.touch ? 'A staggered monster glows. Get close and tap the gold button to finish it.' : 'A staggered monster glows. Get close and press G to finish it.', 5200); } }
  unlock(name, text, id, label = 'New weapon') {
    if (this.unlockT > 0) { this.unlockQ.push([name, text, id, label]); return; }
    const u = $('hUnlock'); u.querySelector('use').setAttribute('href', '#i-' + (GUNS[id] ? id : id || 'helm')); u.querySelector('.lbl').textContent = label; u.querySelector('h3').textContent = name; u.querySelector('p').textContent = text || ''; u.hidden = false; this.unlockT = 4.2;
  }
  boss(e, title) {
    this.bossE = e || null; $('hBoss').hidden = !e; if (!e) return;
    $('bossN').textContent = title || e.name || ''; $('bossP').innerHTML = e.isBoss ? '<i style="left:33%"></i><i style="left:66%"></i>' : ''; this.last.boss = -1;
  }
  hurt(dmg) { this.hurtK = Math.min(1, this.hurtK + 0.3 + dmg * 0.018); }
  flashEnergy() { this.enFlash = 0.5; }
  weapon() { this.wKey = ''; }
  damage(pos, amount, weak, alive) {
    if (!this.shown) return; const d = this.dmg[this.dmgI]; this.dmgI = (this.dmgI + 1) % this.dmg.length;
    d.on = true; d.t = 0; d.life = weak ? 1.0 : 0.75; d.pos.copy(pos); d.pos.x += (Math.random() - 0.5) * 0.5; d.pos.y += 0.3 + Math.random() * 0.3;
    d.el.textContent = Math.max(1, Math.round(amount)); d.el.className = weak ? 'num w' : 'num'; d.el.hidden = false; this.hitT = 0.14;
  }
  results(data) { this.g.onResults(data); }

  // ------------------------------------------------------------ frame
  set(key, value, fn) { if (this.last[key] !== value) { this.last[key] = value; fn(value); } }
  update(dt) {
    const g = this.g, pl = g.player, cam = g.gfx.camera, L = this.last;
    // timers that run whether or not the HUD is visible
    this.hurtK = Math.max(0, this.hurtK - dt * 1.5);
    if (this.sayT > 0) { this.sayT -= dt; if (this.sayT <= 0) $('sub').textContent = ''; }
    if (this.toastT > 0) { this.toastT -= dt; this.toastAge += dt; if (this.toastT <= 0) { if (this.toastQ.length) { const n = this.toastQ.shift(); this.toastT = 0; this.toast(n[0], n[1]); } else $('toast').hidden = true; } }
    if (this.unlockT > 0) { this.unlockT -= dt; if (this.unlockT <= 0) { $('hUnlock').hidden = true; if (this.unlockQ.length) this.unlock(...this.unlockQ.shift()); } }
    if (!this.shown || this.cineOn) return;
    const W = innerWidth, H = innerHeight;

    // bars
    const hp = Math.max(0, pl.hp / pl.maxHp);
    this.set('hp', Math.round(hp * 500), () => { $('hpF').style.transform = $('hpL').style.transform = `scaleX(${hp.toFixed(3)})`; $('hpF').classList.toggle('low', hp < 0.3); });
    this.set('hpT', Math.ceil(pl.hp) + '/' + Math.round(pl.maxHp), (v) => { $('hpT').textContent = v.replace('/', ' / '); });
    const en = pl.energy / pl.maxEnergy; this.set('en', Math.round(en * 300), () => { $('enF').style.transform = `scaleX(${en.toFixed(3)})`; });
    if (this.enFlash > 0) { this.enFlash -= dt; $('enF').style.filter = this.enFlash > 0 ? `brightness(${1 + Math.sin(this.enFlash * 40) * 0.8 + 0.8})` : ''; }
    const ultOn = pl.ultT > 0, ul = ultOn ? pl.ultT / (pl.ultMax || 12) : pl.ult / 100;
    this.set('ul', Math.round(ul * 300), () => { $('ulF').style.transform = `scaleX(${Math.min(1, ul).toFixed(3)})`; });
    this.set('lvl', g.prog.p.level, (v) => { $('lvl').textContent = v; });

    // abilities
    for (let i = 0; i < ABILS.length; i++) {
      const id = ABILS[i]; let k = 0, off = false, ready = false;
      if (id === 'ult') { k = ultOn ? 1 - ul : 1 - pl.ult / 100; ready = pl.ult >= 100 && !ultOn; off = !ready && !ultOn; } else { const max = ABIL[id].cd * (1 - 0.1 * g.prog.abil(id)); k = Math.max(0, pl.cd[id] / max); off = k > 0 || pl.energy < ABIL[id].cost; }
      this.set('ab' + i, Math.round(k * 60) + (off ? 100 : 0) + (ready ? 1000 : 0), () => { for (const el of this.abEls[i]) { el.style.setProperty('--k', k.toFixed(3)); el.classList.toggle('off', off); el.classList.toggle('ready', ready); } });
    }

    // weapon card
    const gun = pl.stance === 'gun', am = pl.ammo[pl.gunId], rl = gun && pl.reloadT > 0;
    const wk = pl.stance + pl.gunId + (gun ? am.mag + '/' + am.res : '') + rl + g.prog.p.guns.length;
    if (wk !== this.wKey) {
      this.wKey = wk; const d = GUNS[pl.gunId];
      $('wIcon').firstElementChild.setAttribute('href', gun ? '#i-' + pl.gunId : '#i-sword'); $('wName').textContent = gun ? d.name : 'Energy Sword';
      $('wAmmo').innerHTML = gun ? (rl ? '<small>Reloading</small>' : `${am.mag}<small> / ${am.res}</small>`) : '';
      $('wSlots').innerHTML = `<span class="${gun ? '' : 'on'}"><em>1</em>${icon('sword')}</span>` + GUN_ORDER.map((id, i) => { const has = g.prog.unlocked(id); return `<span class="${gun && id === pl.gunId ? 'on' : ''}" style="${has ? '' : 'opacity:.4'}"><em>${i + 2}</em>${icon(has ? id : 'lock')}</span>`; }).join('');
      $('tAtk').firstElementChild.firstElementChild.setAttribute('href', gun ? '#i-' + pl.gunId : '#i-sword'); $('tHeavy').hidden = gun; $('tReload').hidden = !gun;
      const low = gun && !rl && am.mag <= Math.max(1, Math.round(pl.gunMag(pl.gunId) * 0.2)); $('wAmmo').style.color = low ? 'var(--red)' : '';
    }

    // crosshair and combo
    if (this.hitT > 0) this.hitT -= dt;
    this.set('cross', (gun ? 1 : 0) + (this.hitT > 0 ? 2 : 0), () => { const c = $('cross'); c.classList.toggle('on', gun); c.classList.toggle('hit', this.hitT > 0); });
    if (gun) { const s = 1 + pl.spread * 14 - pl.aim * 0.25; this.set('crossS', Math.round(s * 20), () => { $('cross').style.transform = `translate(-50%, -50%) scale(${s.toFixed(2)})`; }); }
    const combo = g.combat.combo; this.set('combo', combo, () => { $('hCombo').classList.toggle('on', combo >= 2); if (combo >= 2) $('comboN').textContent = combo; });

    // boss bar
    const b = this.bossE;
    if (b) { const k = Math.max(0, b.hp / b.maxHp); this.set('boss', Math.round(k * 1000), () => { $('bossF').style.transform = $('bossL').style.transform = `scaleX(${k.toFixed(4)})`; }); }

    // prompt: a finisher in reach beats whatever the mission offers
    let ptxt = this.promptM; if (this.finT > 0) this.finT -= dt;
    for (const e of g.combat.enemies) if (e.alive && e.finishable && Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z) - e.radius < 5.2) { ptxt = 'Finisher'; break; }
    if (pl.dead || pl.state === 'finish') ptxt = null;
    this.set('prompt', ptxt || '', (v) => { const p = $('hPrompt'); p.hidden = !v; if (v) p.lastElementChild.textContent = v; $('tAct').hidden = !v; });

    // waypoint marker
    const w = $('hWay');
    if (this.way) {
      const dist = Math.hypot(this.way.x - pl.pos.x, this.way.z - pl.pos.z);
      if (dist < 7) w.hidden = true; else {
        _v.copy(this.way).project(cam); let x = (_v.x * 0.5 + 0.5) * W, y = (-_v.y * 0.5 + 0.5) * H;
        if (_v.z > 1) { x = W - x; y = H * 0.82; }
        x = Math.min(W - 34, Math.max(34, x)); y = Math.min(H * 0.8, Math.max(96, y));
        w.hidden = false; w.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`; this.set('wayD', Math.round(dist), (v) => { w.firstElementChild.textContent = v + ' m'; });
      }
    }

    // damage numbers
    for (const d of this.dmg) {
      if (!d.on) continue; d.t += dt; const k = d.t / d.life; if (k >= 1) { d.on = false; d.el.hidden = true; continue; }
      _v.copy(d.pos); _v.y += k * 0.9; _v.project(cam); if (_v.z > 1) { d.el.style.opacity = 0; continue; }
      d.el.style.transform = `translate(${((_v.x * 0.5 + 0.5) * W).toFixed(0)}px, ${((-_v.y * 0.5 + 0.5) * H).toFixed(0)}px) translate(-50%, -50%) scale(${(1.25 - k * 0.3).toFixed(2)})`; d.el.style.opacity = (1 - k * k).toFixed(2);
    }

    // radar (mouse players only: on a phone that corner belongs to the buttons)
    if (!g.input.touch && (this.mapT -= dt) <= 0) { this.mapT = 0.05; this.radar(); }
    if (g.settings.fps) { this.fpsT -= dt; if (this.fpsT <= 0) { this.fpsT = 0.5; const f = $('hFps'); f.hidden = false; f.textContent = Math.round(g.gfx.fps) + ' fps  ' + g.gfx.w + 'x' + g.gfx.h + '  ' + (g.q.label || ''); } } else this.set('fpsOff', 1, () => { $('hFps').hidden = true; });
    if (g.input.touch) { const port = H > W; this.set('rot', port && this.rotT < 7, (v) => { $('rotate').hidden = !v; }); if (port) this.rotT += dt; }
  }

  // The level's solid shapes, drawn once; each frame a rotated window of it is copied around Kael.
  bakeMap() {
    const S = 2, x0 = -80, x1 = 80, z0 = -50, z1 = 560, c = document.createElement('canvas'); c.width = (x1 - x0) * S; c.height = (z1 - z0) * S; const k = c.getContext('2d');
    const X = (x) => (x1 - x) * S, Z = (z) => (z1 - z) * S;
    for (const o of this.g.level.W.cols) {
      if (!o.on) continue; const tall = o.top > 2.5; k.fillStyle = tall ? 'rgba(126,170,235,.42)' : 'rgba(126,170,235,.2)';
      if (o.t === 1) { k.beginPath(); k.arc(X(o.x), Z(o.z), Math.max(1.5, o.rad * S), 0, 7); k.fill(); continue; }
      k.save(); k.translate(X(o.x), Z(o.z)); k.rotate(Math.atan2(o.s, o.c)); k.fillRect(-o.hw * S, -o.hd * S, o.hw * 2 * S, o.hd * 2 * S); k.restore();
    }
    this.map = { c, S, x1, z1 };
  }
  radar() {
    const g = this.g, pl = g.player, k = this.mctx, N = this.mini.width, C = N / 2, yaw = g.cam.yaw, Z = 2.1;
    if (!this.map) this.bakeMap(); const m = this.map;
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, N, N); k.translate(C, C); k.rotate(yaw);
    const sc = Z / m.S; k.drawImage(m.c, -(m.x1 - pl.pos.x) * m.S * sc, -(m.z1 - pl.pos.z) * m.S * sc, m.c.width * sc, m.c.height * sc);
    const dot = (p, r, col) => { let dx = -(p.x - pl.pos.x) * Z, dz = -(p.z - pl.pos.z) * Z; const d = Math.hypot(dx, dz), lim = C - 8; if (d > lim) { dx *= lim / d; dz *= lim / d; } k.fillStyle = col; k.beginPath(); k.arc(dx, dz, r, 0, 7); k.fill(); };
    for (const c of g.level.caches) if (!c.open) dot(c.pos, 5, '#3fb0ff');
    for (const e of g.combat.enemies) if (e.alive) dot(e.isBoss ? e.root : e.pos, e.isBoss ? 11 : e.kind === 'alpha' ? 8 : e.kind === 'brute' ? 6.5 : 5, e.finishable ? '#ffd27a' : '#ff3d5a');
    if (this.way) { let dx = -(this.way.x - pl.pos.x) * Z, dz = -(this.way.z - pl.pos.z) * Z; const d = Math.hypot(dx, dz), lim = C - 10; if (d > lim) { dx *= lim / d; dz *= lim / d; } k.save(); k.translate(dx, dz); k.rotate(Math.PI / 4 - yaw); k.strokeStyle = '#ffd27a'; k.lineWidth = 3; k.strokeRect(-6, -6, 12, 12); k.restore(); }
    k.rotate(-pl.yaw); k.fillStyle = '#e7f4ff'; k.beginPath(); k.moveTo(0, -11); k.lineTo(7.5, 8); k.lineTo(0, 4); k.lineTo(-7.5, 8); k.closePath(); k.fill();
  }
}
