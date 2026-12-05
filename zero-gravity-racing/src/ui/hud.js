// Everything drawn with HTML on top of the 3D view: race HUD, menu, and the sheet with every panel.
import { fmtTime, ordinal } from '../core/util.js';
import { DESIGNS, PAINTS, ENGINES } from '../ships/ship.js';

const $ = (id) => document.getElementById(id);
const PANELS = { ship: 'pShip', settings: 'pSettings', help: 'pHelp', pause: 'pPause', results: 'pResults' };

export class Hud {
  constructor(h, input, td) {
    this.h = h; this.td = td;
    this.touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.cache = {};
    this.sheet = null; this.returnTo = null;
    this.msgT = 0; this.toastT = 0;
    const click = (id, fn) => $(id).addEventListener('click', () => { h.click(); fn(); });

    click('mRace', () => h.startRace('race'));
    click('mTrial', () => h.startRace('trial'));
    click('mShip', () => this.open('ship'));
    click('mSettings', () => this.open('settings'));
    click('mHelp', () => this.open('help'));
    click('btnPause', () => h.pause());
    click('pResume', () => h.resume());
    click('pRestart', () => h.restart());
    click('pQuit', () => h.quit());
    click('pSettingsBtn', () => { this.returnTo = 'pause'; this.open('settings'); });
    click('rAgain', () => h.restart());
    click('rMenu', () => h.quit());
    for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => { h.click(); this.close(); });

    for (const b of $('diffSeg').children) b.addEventListener('click', () => { h.click(); h.setSetting('difficulty', b.dataset.d); });
    for (const b of $('qualitySeg').children) b.addEventListener('click', () => { h.click(); h.setSetting('quality', b.dataset.q); });
    for (const [seg, key] of [['soundSeg', 'sound'], ['musicSeg', 'music'], ['gasSeg', 'autoGas']]) {
      for (const b of $(seg).children) b.addEventListener('click', () => { h.setSetting(key, b.dataset.v === '1'); h.click(); });
    }
    DESIGNS.forEach((d, i) => {
      const b = document.createElement('button'); b.textContent = d.name; b.dataset.i = i;
      b.addEventListener('click', () => { h.click(); h.setLook('design', i); });
      $('designSeg').appendChild(b);
    });
    const swatches = (host, list, key, css) => list.forEach((p, i) => {
      const b = document.createElement('button'); b.className = 'swatch'; b.dataset.i = i;
      b.style.background = css(p); b.setAttribute('aria-label', p.name); b.title = p.name;
      b.addEventListener('click', () => { h.click(); h.setLook(key, i); });
      $(host).appendChild(b);
    });
    swatches('paintSw', PAINTS, 'paint', (p) => '#' + p.hex.toString(16).padStart(6, '0'));
    swatches('engineSw', ENGINES, 'engine', (p) => `radial-gradient(circle, #fff 0%, rgb(${p.rgb.map((v) => Math.round(v * 255)).join(',')}) 45%, #05070c 100%)`);

    for (const [id, name] of [['tL', 'left'], ['tR', 'right'], ['tGas', 'gas'], ['tBrake', 'brake'], ['tBoost', 'boost'], ['tDrift', 'drift']]) input.bind($(id), name);
    input.bindTap($('tDashL'), -1); input.bindTap($('tDashR'), 1);
    $('touch').hidden = !this.touch;

    // Minimap: the track is drawn once, the dots every frame.
    this.map = $('map'); this.mctx = this.map.getContext('2d');
    const S = this.map.width, pad = 18;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of td.pos) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const sc = (S - pad * 2) / Math.max(x1 - x0, z1 - z0);
    this.mapXY = (p) => [S / 2 + (p.x - (x0 + x1) / 2) * sc, S / 2 + (p.z - (z0 + z1) / 2) * sc];
    this.mapBase = document.createElement('canvas'); this.mapBase.width = this.mapBase.height = S;
    const g = this.mapBase.getContext('2d');
    g.lineJoin = 'round';
    for (const [w, col] of [[9, 'rgba(8,16,32,.9)'], [4, 'rgba(160,215,255,.95)']]) {
      g.beginPath();
      td.pos.forEach((p, i) => { const [x, y] = this.mapXY(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath(); g.lineWidth = w; g.strokeStyle = col; g.stroke();
    }
    const [sx, sy] = this.mapXY(td.pos[0]);
    g.fillStyle = '#fff'; g.fillRect(sx - 2, sy - 7, 4, 14);
    this._p = { x: 0, y: 0, z: 0 };
  }

  set(id, text) { if (this.cache[id] !== text) { this.cache[id] = text; $(id).textContent = text; } }

  // ----- menu -----
  showMenu(save) {
    $('menu').hidden = false; $('hud').hidden = true;
    const r = save.records, best = r.race[save.settings.difficulty];
    const parts = [];
    if (r.bestLap) parts.push(`Best lap <b>${fmtTime(r.bestLap)}</b>`);
    if (best) parts.push(`Best race <b>${fmtTime(best)}</b>`);
    if (r.trial) parts.push(`Time trial <b>${fmtTime(r.trial)}</b>`);
    if (save.stats.wins) parts.push(`Wins <b>${save.stats.wins}</b>`);
    $('records').innerHTML = parts.length ? parts.join(' &nbsp;·&nbsp; ') : 'Three laps of Asteroid Highway against 9 ships.';
    this.fit();
  }
  hideMenu() { $('menu').hidden = true; }
  fit() { $('rotateTip').hidden = !(this.touch && innerHeight > innerWidth); }

  sync(save) {
    const s = save.settings, press = (host, test) => { for (const b of $(host).children) b.setAttribute('aria-pressed', test(b) ? 'true' : 'false'); };
    press('diffSeg', (b) => b.dataset.d === s.difficulty);
    press('qualitySeg', (b) => b.dataset.q === s.quality);
    press('soundSeg', (b) => (b.dataset.v === '1') === s.sound);
    press('musicSeg', (b) => (b.dataset.v === '1') === s.music);
    press('gasSeg', (b) => (b.dataset.v === '1') === !!s.autoGas);
    press('designSeg', (b) => +b.dataset.i === save.look.design);
    press('paintSw', (b) => +b.dataset.i === save.look.paint);
    press('engineSw', (b) => +b.dataset.i === save.look.engine);
    $('tGas').hidden = !!s.autoGas;
  }

  // ----- sheet -----
  open(name) {
    this.sheet = name;
    $('sheet').hidden = false;
    $('sheet').classList.toggle('side', name === 'ship');
    for (const k in PANELS) $(PANELS[k]).hidden = k !== name;
    if (name === 'ship') $('menu').hidden = true; // so the ship is in full view
    $(PANELS[name]).scrollTop = 0;
    this.h.sheetChanged(name);
  }
  close() {
    const was = this.sheet;
    if (!was) return;
    this.sheet = null; $('sheet').hidden = true;
    if (was === 'ship') $('menu').hidden = false;
    if (this.returnTo) { const r = this.returnTo; this.returnTo = null; this.open(r); return; }
    this.h.sheetChanged(null, was);
  }

  // ----- race HUD -----
  showHud(mode) {
    $('hud').hidden = false; $('menu').hidden = true;
    $('posOf').parentElement.parentElement.hidden = mode === 'trial';
    $('wrong').hidden = true; $('count').hidden = true; $('msg').classList.remove('show');
  }
  race(o) {
    this.set('posN', String(o.place)); this.set('posSuf', ordinal(o.place).slice(-2)); this.set('posOf', '/ ' + o.total);
    this.set('lapTxt', `LAP ${o.lap}/${o.laps}`);
    this.set('timeTxt', fmtTime(o.time));
    this.set('bestTxt', 'BEST LAP ' + fmtTime(o.best));
    this.set('spdN', String(Math.round(o.speed)));
    const f = Math.round(o.energy) / 100;
    if (this.cache.en !== f) { this.cache.en = f; $('boostFill').style.transform = `scaleX(${f})`; }
    const cls = (o.boosting ? 'on ' : '') + (o.recharge ? 'charge' : '');
    if (this.cache.bc !== cls) { this.cache.bc = cls; $('boostBar').className = 'boost ' + cls; }
    this.set('boostLbl', o.recharge ? 'RECHARGING' : o.boosting ? 'TURBO' : o.energy < 6 ? 'BOOST EMPTY' : 'BOOST');
    if (this.cache.wrong !== o.wrong) { this.cache.wrong = o.wrong; $('wrong').hidden = !o.wrong; }
  }
  drawMap(racers) {
    const g = this.mctx, S = this.map.width, td = this.td;
    g.clearRect(0, 0, S, S); g.drawImage(this.mapBase, 0, 0);
    for (let i = racers.length - 1; i >= 0; i--) {
      const r = racers[i], p = td.pos[td.index(r.s)], [x, y] = this.mapXY(p);
      g.beginPath(); g.arc(x, y, r.isPlayer ? 8 : 5, 0, 6.283);
      g.fillStyle = r.isPlayer ? '#3ec3ff' : '#ff5a6b'; g.fill();
      if (r.isPlayer) { g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); }
    }
  }
  message(html, cls, ms) {
    const m = $('msg');
    m.innerHTML = html; m.className = 'show ' + (cls || '');
    clearTimeout(this.msgT);
    this.msgT = setTimeout(() => m.classList.remove('show'), ms || 1500);
  }
  count(text, go) {
    const c = $('count');
    if (text == null) { c.hidden = true; return; }
    c.hidden = false; c.textContent = text;
    c.className = ''; void c.offsetWidth; c.className = 'pop' + (go ? ' go' : '');
  }
  flash() { const f = $('flash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }

  results(o) {
    $('rPlace').innerHTML = o.mode === 'trial'
      ? `${fmtTime(o.time)}<small>TIME TRIAL, ${o.laps} LAPS</small>`
      : `${ordinal(o.place)}<small>${o.place === 1 ? 'YOU WON' : o.place <= 3 ? 'ON THE PODIUM' : 'OF ' + o.total + ' SHIPS'}</small>`;
    const stat = (label, val, rec) => `<div class="stat"><b>${val}</b><span>${label}</span>${rec ? '<em>NEW RECORD</em>' : ''}</div>`;
    $('rStats').innerHTML = stat('RACE TIME', fmtTime(o.time), o.newRace) + stat('BEST LAP', fmtTime(o.bestLap), o.newLap) + stat('TOP SPEED', Math.round(o.topSpeed) + ' km/h', false);
    $('rTable').innerHTML = o.mode === 'trial' ? o.lapTimes.map((t, i) => `<div class="tr you"><span>${i + 1}</span><span>Lap ${i + 1}</span><span>${fmtTime(t)}</span></div>`).join('')
      : o.table.map((r) => `<div class="tr${r.you ? ' you' : ''}"><span>${r.place}</span><span>${r.name}</span><span>${r.place === 1 ? fmtTime(r.time) : '+' + (r.time - o.table[0].time).toFixed(2)}${r.est ? ' est.' : ''}</span></div>`).join('');
    this.open('results');
  }

  toast(text, ms) {
    const t = $('toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => { t.hidden = true; }, ms || 3200);
  }
  loaded() { $('loading').hidden = true; }
  loadText(t) { $('loadTxt').textContent = t; }
}
