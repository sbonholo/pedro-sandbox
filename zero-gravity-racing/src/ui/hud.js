// Everything drawn with HTML on top of the 3D view: race HUD, menu, and the sheet with every panel.
import { fmtTime, ordinal } from '../core/util.js';
import { DESIGNS, PAINTS, ENGINES } from '../ships/ship.js';
import { shipBars, SHIPS, PARTS, MAX_UP, upCost } from '../game/sim.js';
import { TRACKS, findTrack, customTracks } from '../track/tracks.js';
import { DIFFICULTY, DIFF_ORDER } from '../game/sim.js';
import { boardKey, trackKey } from '../core/board.js';

export const LAP_CHOICES = [1, 3, 5, 10];
const lapsLabel = (n) => n + (n === 1 ? ' LAP' : ' LAPS');
const levelClass = (d) => (d === 'impossible' ? 'hot' : d === 'extreme' ? 'warm' : '');

const $ = (id) => document.getElementById(id);
const PANELS = { build: 'pBuild', ship: 'pShip', settings: 'pSettings', help: 'pHelp', pause: 'pPause', results: 'pResults', board: 'pBoard', friends: 'pFriends' };

export class Hud {
  constructor(h, input, td, board, save) {
    this.h = h; this.td = td; this.board = board; this.save = save;
    this.bsel = { kind: 'race', track: save.settings.track, level: save.settings.difficulty, laps: save.settings.laps };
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
    click('pSkip', () => h.skipWait());
    click('pRestart', () => h.restart());
    click('pQuit', () => h.quit());
    click('pSettingsBtn', () => { this.returnTo = 'pause'; this.open('settings'); });
    click('rAgain', () => h.restart());
    click('rMenu', () => h.quit());
    click('mBoard', () => this.openBoard());
    click('mBuild', () => h.buildOpen());
    click('mFriends', () => this.open('friends'));
    click('fCreate', () => h.friendsCreate());
    click('fJoin', () => h.friendsJoin($('fCode').value));
    click('fLeave', () => h.friendsLeave());
    click('fGo', () => h.friendsStart());
    click('fCopy', () => {
      const code = $('fCodeShow').textContent;
      const done = () => this.friendNote('Copied. Send the code to your friends.');
      try { navigator.clipboard.writeText(code).then(done, () => this.selectCode()); } catch (e) { this.selectCode(); }
    });
    const codeIn = $('fCode');
    codeIn.addEventListener('input', () => { const v = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (v !== codeIn.value) codeIn.value = v; });
    codeIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); h.friendsJoin(codeIn.value); } });
    click('rBoard', () => { this.returnTo = 'results'; this.openBoard(); });
    for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => { h.click(); this.close(); });

    // Menu pickers
    const stepper = (id, list, get, set, show) => {
      const el = $(id), label = el.dataset.label;
      el.innerHTML = `<button class="sb" aria-label="Previous ${label.toLowerCase()}">&lsaquo;</button><span class="sv"><small>${label}</small><b></b></span><button class="sb" aria-label="Next ${label.toLowerCase()}">&rsaquo;</button>`;
      const [prev, , next] = el.children;
      const go = (dir) => { h.click(); const L = typeof list === 'function' ? list() : list, i = L.indexOf(get()); set(L[(i + dir + L.length) % L.length]); };
      prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
      el.refresh = () => { const b = el.querySelector('b'); const v = get(); b.textContent = show(v); b.className = id.endsWith('Level') ? levelClass(v) : ''; };
      return el;
    };
    // Built-in tracks, then the ones this player built. The leaderboard lists built-in tracks only.
    const trackIds = () => [...TRACKS.map((t) => t.id), ...customTracks().map((d) => d.id)], trackName = (id) => (findTrack(id) || TRACKS[0]).name;
    const officialIds = TRACKS.map((t) => t.id);
    this.steppers = [
      stepper('sTrack', trackIds, () => this.save.settings.track, (v) => h.setSetting('track', v), trackName),
      stepper('sLevel', DIFF_ORDER, () => this.save.settings.difficulty, (v) => h.setSetting('difficulty', v), (v) => DIFFICULTY[v].label),
      stepper('sLaps', LAP_CHOICES, () => this.save.settings.laps, (v) => h.setSetting('laps', v), lapsLabel),
      stepper('bTrack', officialIds, () => this.bsel.track, (v) => { this.bsel.track = v; this.drawBoard(); }, trackName),
      stepper('bLevel', DIFF_ORDER, () => this.bsel.level, (v) => { this.bsel.level = v; this.drawBoard(); }, (v) => DIFFICULTY[v].label),
      stepper('fTrack', trackIds, () => this.save.settings.track, (v) => h.setSetting('track', v), trackName),
      stepper('fLaps', LAP_CHOICES, () => this.save.settings.laps, (v) => h.setSetting('laps', v), lapsLabel),
      stepper('bLaps', LAP_CHOICES, () => this.bsel.laps, (v) => { this.bsel.laps = v; this.drawBoard(); }, lapsLabel),
    ];
    for (const b of $('bKind').children) b.addEventListener('click', () => { h.click(); this.bsel.kind = b.dataset.k; this.drawBoard(); });
    board.onChange = () => { if (this.sheet === 'board') this.drawBoard(); if (this.sheet === 'results' && this.lastResults) this.drawStats(); };
    for (const b of $('qualitySeg').children) b.addEventListener('click', () => { h.click(); h.setSetting('quality', b.dataset.q); });
    for (const [seg, key] of [['soundSeg', 'sound'], ['musicSeg', 'music'], ['gasSeg', 'autoGas']]) {
      for (const b of $(seg).children) b.addEventListener('click', () => { h.setSetting(key, b.dataset.v === '1'); h.click(); });
    }
    DESIGNS.forEach((d, i) => {
      const b = document.createElement('button'); b.textContent = d.name; b.dataset.i = i;
      b.addEventListener('click', () => { h.click(); h.setLook('design', i); });
      $('designSeg').appendChild(b);
    });
    for (const b of $('sTabs').children) b.addEventListener('click', () => { h.click(); this.shipTab(b.dataset.t); });
    // The bars stay in place and slide to the new length, so two designs are easy to compare.
    $('shipBars').replaceChildren(...shipBars(0).map(([name]) => { const el = document.createElement('div'); el.className = 'bar-row'; el.innerHTML = `<span>${name}</span><i></i><b></b>`; return el; }));
    PARTS.forEach((name, i) => {
      const b = document.createElement('button'); b.className = 'part';
      b.innerHTML = `<b>${name}</b><i>${'<u></u>'.repeat(MAX_UP)}</i><span></span>`;
      b.addEventListener('click', () => h.buyPart(i));
      $('partGrid').appendChild(b);
    });
    const turn = (d) => h.setLook('design', (this.save.look.design + d + DESIGNS.length) % DESIGNS.length);
    click('shipPrev', () => turn(-1)); click('shipNext', () => turn(1));
    const swatches = (host, list, key, css) => list.forEach((p, i) => {
      const b = document.createElement('button'); b.className = 'swatch'; b.dataset.i = i;
      b.style.background = css(p); b.setAttribute('aria-label', p.name); b.title = p.name;
      b.addEventListener('click', () => { h.click(); h.setLook(key, i); });
      $(host).appendChild(b);
    });
    swatches('paintSw', PAINTS, 'paint', (p) => '#' + p.hex.toString(16).padStart(6, '0'));
    swatches('engineSw', ENGINES, 'engine', (p) => `radial-gradient(circle, #fff 0%, rgb(${p.rgb.map((v) => Math.round(v * 255)).join(',')}) 45%, #05070c 100%)`);

    for (const [id, name] of [['tL', 'left'], ['tR', 'right'], ['tGas', 'gas'], ['tBrake', 'brake'], ['tBoost', 'boost'], ['tDrift', 'drift']]) input.bind($(id), name);
    input.bindTap($('tDashL'), -1); input.bindTap($('tDashR'), 1); input.bindTap($('tRock'), 0);
    $('touch').hidden = !this.touch; $('hud').classList.toggle('touch', !!this.touch); document.body.classList.toggle('touch', !!this.touch);
    for (const b of $('hTabs').children) b.addEventListener('click', () => { h.click(); this.helpTab(b.dataset.t); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.refit());

    this.map = $('map'); this.mctx = this.map.getContext('2d');
    this.setTrack(td);
  }

  // Minimap: the track is drawn once, the dots every frame.
  setTrack(td) {
    this.td = td;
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
    const s = save.settings, r = save.records, t = findTrack(s.track) || TRACKS[0];
    const race = r.boards[boardKey(s.track, 'race', s.difficulty, s.laps)], lap = r.lap[trackKey(s.track)];
    const parts = [];
    if (lap) parts.push(`<span>Best lap <b>${fmtTime(lap)}</b></span>`);
    if (race) parts.push(`<span>Race <b>${fmtTime(race[0].t)}</b></span>`);
    if (save.garage.coins) parts.push(`<span>Coins <b>${save.garage.coins}</b></span>`);
    if (save.stats.wins) parts.push(`<span>Wins <b>${save.stats.wins}</b></span>`);
    $('records').innerHTML = parts.length ? parts.join(' · ') : `${lapsLabel(s.laps).toLowerCase()} of ${t.name} against 9 ships.`;
    $('trackKicker').textContent = t.name.toUpperCase();
    const fit = SHIPS.findIndex((q) => q.home === t.id);
    $('trackBlurb').textContent = t.blurb + (fit >= 0 ? ` Best ship: ${DESIGNS[fit].name}.` : '');
    this.fit();
  }
  hideMenu() { $('menu').hidden = true; }
  fit() { $('rotateTip').hidden = !(this.touch && innerHeight > innerWidth); this.refit(); }
  // Words that are too long for their button or box get tighter, then smaller, and only then a second line. Never cut off.
  refit() {
    const range = document.createRange();
    const wide = (el) => { range.selectNodeContents(el); return range.getBoundingClientRect().width; };
    for (const el of document.querySelectorAll('.stepper .sv b, .btn, .seg button, .stat b, .players .tr span:nth-child(2)')) {
      if (!el.offsetParent) continue;
      const st = el.style; st.fontSize = st.letterSpacing = st.whiteSpace = '';
      const box = el.matches('.sv b') ? el.parentElement : el, room = box.clientWidth - (el.tagName === 'BUTTON' ? 10 : el.matches('.stat b') ? 0 : 2);
      if (wide(el) <= room) continue;
      st.letterSpacing = '.02em';
      for (let px = parseFloat(getComputedStyle(el).fontSize); wide(el) > room && px > 11; ) st.fontSize = (px -= 0.5) + 'px';
      if (wide(el) > room) st.whiteSpace = 'normal';
    }
  }
  shipTab(t) {
    for (const b of $('sTabs').children) b.setAttribute('aria-pressed', b.dataset.t === t ? 'true' : 'false');
    for (const p of $('pShip').querySelectorAll('[data-p]')) p.hidden = p.dataset.p !== t;
    this.refit();
  }
  helpTab(t) {
    for (const b of $('hTabs').children) b.setAttribute('aria-pressed', b.dataset.t === t ? 'true' : 'false');
    for (const p of $('pHelp').querySelectorAll('[data-p]')) p.hidden = p.dataset.p !== t;
  }

  sync(save) {
    const s = save.settings, press = (host, test) => { for (const b of $(host).children) b.setAttribute('aria-pressed', test(b) ? 'true' : 'false'); };
    for (const st of this.steppers) st.refresh();
    press('qualitySeg', (b) => b.dataset.q === s.quality);
    press('soundSeg', (b) => (b.dataset.v === '1') === s.sound);
    press('musicSeg', (b) => (b.dataset.v === '1') === s.music);
    press('gasSeg', (b) => (b.dataset.v === '1') === !!s.autoGas);
    press('designSeg', (b) => +b.dataset.i === save.look.design);
    press('paintSw', (b) => +b.dataset.i === save.look.paint);
    press('engineSw', (b) => +b.dataset.i === save.look.engine);
    $('shipName').textContent = DESIGNS[save.look.design % DESIGNS.length].name;
    const D = DESIGNS[save.look.design % DESIGNS.length];
    $('shipSub').textContent = 'Best on ' + findTrack(SHIPS[save.look.design % SHIPS.length].home).name; $('shipPro').textContent = D.pro; $('shipCon').textContent = D.con;
    const up = save.garage.parts, coins = save.garage.coins;
    $('coinN').textContent = coins;
    PARTS.forEach((name, i) => {
      const el = $('partGrid').children[i + 1], lv = up[i] | 0, top = lv >= MAX_UP, cost = upCost(lv);
      [...el.children[1].children].forEach((u, k) => u.classList.toggle('on', k < lv));
      el.lastChild.textContent = top ? 'Full' : cost + ' coins';
      el.classList.toggle('can', !top && coins >= cost); el.classList.toggle('top', top);
      el.setAttribute('aria-label', `${name}, level ${lv} of ${MAX_UP}` + (top ? '' : `, ${cost} coins`));
    });
    shipBars(save.look.design, up).forEach(([name, v], i) => {
      const el = $('shipBars').children[i];
      el.className = 'bar-row' + (v >= 7 ? ' hi' : v <= 3.1 ? ' lo' : ''); el.style.setProperty('--v', v);
      el.lastChild.textContent = Math.round(v); el.setAttribute('aria-label', `${name} ${Math.round(v)} of 10`);
    });
    $('tGas').hidden = !!s.autoGas;
    this.refit();
  }

  // ----- sheet -----
  open(name) {
    this.sheet = name;
    $('sheet').hidden = false;
    $('sheet').classList.toggle('side', name === 'ship');
    for (const k in PANELS) $(PANELS[k]).hidden = k !== name;
    if (name === 'ship') $('menu').hidden = true; // so the ship is in full view
    $(PANELS[name]).scrollTop = 0;
    if (name === 'help') this.helpTab('ctl');
    if (name === 'ship') this.shipTab('ship');
    this.h.sheetChanged(name);
    this.refit();
  }
  close() {
    const was = this.sheet;
    if (!was) return;
    this.sheet = null; $('sheet').hidden = true;
    if (was === 'ship') $('menu').hidden = false;
    if (this.returnTo) { const r = this.returnTo; this.returnTo = null; this.open(r); return; }
    this.h.sheetChanged(null, was);
  }

  // ----- leaderboard -----
  openBoard(kind) {
    const s = this.save.settings;
    this.bsel = { kind: kind || this.bsel.kind || 'race', track: s.track, level: s.difficulty, laps: s.laps };
    this.open('board');
    this.drawBoard();
  }
  async drawBoard() {
    const b = this.bsel, B = this.board, key = boardKey(b.track, b.kind, b.level, b.laps);
    for (const x of $('bKind').children) x.setAttribute('aria-pressed', x.dataset.k === b.kind ? 'true' : 'false');
    for (const st of this.steppers) st.refresh();
    $('bLevel').hidden = b.kind !== 'race'; $('bLaps').hidden = b.kind === 'lap'; $('bRow').hidden = b.kind === 'lap';
    $('bRow').style.gridTemplateColumns = b.kind === 'race' ? '' : '1fr';
    this.refit();
    const table = $('bTable'), note = $('bNote'), draw = ++this.boardDraw || (this.boardDraw = 1);
    const row = (place, name, t, you) => {
      const el = document.createElement('div');
      el.className = 'tr' + (you ? ' you' : '') + (place === 1 ? ' gold' : '');
      for (const v of [String(place), name, fmtTime(t)]) { const sp = document.createElement('span'); sp.textContent = v; el.appendChild(sp); }
      return el;
    };
    const local = b.kind === 'lap'
      ? (this.save.records.lap[trackKey(b.track)] ? [{ t: this.save.records.lap[trackKey(b.track)], at: '' }] : [])
      : this.save.records.boards[key] || [];
    if (B.shared) {
      const top = B.top(key, 10);
      const names = await B.names(top.map((r) => r.id));
      if (draw !== this.boardDraw) return; // a newer draw started while names were loading
      table.replaceChildren(...top.map((r, i) => row(i + 1, r.me ? 'You' : (names[r.id] && names[r.id].name) || 'Racer', r.t, r.me)));
      if (!top.length) table.replaceChildren(Object.assign(document.createElement('p'), { className: 'note', textContent: B.state === 'live' ? 'No times yet. Be the first!' : 'Loading times...' }));
      note.textContent = B.state === 'slow' ? 'The board is slow right now and may be out of date.'
        : !B.canWrite ? 'Your times stay on this device. To join the board, ask the owner for Contributor access.'
        : 'Everyone\'s best times.';
    } else {
      table.replaceChildren(...local.map((r, i) => row(i + 1, r.at ? 'You, ' + r.at : 'You', r.t, true)));
      if (!local.length) table.replaceChildren(Object.assign(document.createElement('p'), { className: 'note', textContent: 'No times yet. Finish a race to get on the board.' }));
      note.textContent = B.state === 'error' ? 'The shared board did not answer. These are your times on this device.'
        : 'These times are on this device only.';
    }
  }

  // ----- race HUD -----
  showHud(mode) {
    $('hud').hidden = false; $('menu').hidden = true;
    $('pOnline').hidden = mode !== 'online'; $('pRestart').hidden = mode === 'online';
    $('pResume').disabled = false; $('pResume').textContent = 'Resume'; $('pSkip').hidden = true;
    $('posOf').parentElement.parentElement.hidden = mode === 'trial';
    $('tRock').hidden = $('ammo').hidden = mode === 'trial'; // nobody to throw at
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
    if (this.cache.am !== o.ammo) {
      this.cache.am = o.ammo; $('tRock').lastElementChild.textContent = 'x' + o.ammo; $('tRock').classList.toggle('empty', !o.ammo);
      [...$('ammo').querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', i < o.ammo));
    }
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
    this.drawResults(o);
    this.open('results');
  }
  // Also called while friends are still finishing, to update the table in place.
  drawResults(o) {
    const sub = o.mode === 'online' ? 'OF ' + o.total + ' PLAYERS' : 'OF ' + o.total + ' SHIPS';
    $('rPlace').innerHTML = o.mode === 'trial'
      ? `${fmtTime(o.time)}<small>TIME TRIAL, ${lapsLabel(o.laps)}</small>`
      : `${ordinal(o.place)}<small>${o.place === 1 ? 'YOU WON' : o.place <= 3 ? 'ON THE PODIUM' : sub} &middot; ${o.mode === 'online' ? 'FRIENDS RACE' : o.levelLabel.toUpperCase()}${o.coins ? ` &middot; <em>+${o.coins} COINS</em>` : ''}</small>`;
    this.lastResults = o;
    this.drawStats();
    // Names can come from other players, so the table is built with textContent, never as HTML.
    const row = (cells, you) => {
      const el = document.createElement('div'); el.className = 'tr' + (you ? ' you' : '');
      for (const c of cells) { const sp = document.createElement('span'); sp.textContent = c; el.appendChild(sp); }
      return el;
    };
    const first = o.table && o.table[0];
    $('rTable').replaceChildren(...(o.mode === 'trial'
      ? o.lapTimes.map((t, i) => row([String(i + 1), 'Lap ' + (i + 1), fmtTime(t)], true))
      : o.table.map((r) => row([String(r.place), r.name, r.racing ? 'racing...' : r.place === 1 ? fmtTime(r.time) : '+' + (r.time - first.time).toFixed(2) + (r.est ? ' est.' : '')], r.you))));
    $('rAgain').textContent = o.mode === 'online' ? 'Back to lobby' : 'Race again';
    this.refit();
  }

  // The pause in a friends race. o: { by, ready, missing: [names], keen: [names who want to go on], skip }
  drawPause(o) {
    const list = (a) => (a.length > 2 ? a.slice(0, 2).join(', ') + ' and ' + (a.length - 2) + ' more' : a.join(' and '));
    $('pOnline').textContent = o.ready ? `Waiting for ${list(o.missing)} to press Resume.`
      : o.keen.length ? `${list(o.keen)} ${o.keen.length > 1 ? 'are' : 'is'} ready. Press Resume to go on.`
      : `${o.by || 'You'} paused the race for everyone. All players have to press Resume.`;
    $('pResume').disabled = o.ready; $('pResume').textContent = o.ready ? 'Waiting...' : 'Resume';
    $('pSkip').hidden = !o.skip;
    this.refit();
  }

  // ----- race friends -----
  // In the lobby a note takes the place of the line about the players for a moment, so the panel keeps its size.
  friendNote(text) {
    $('fNote').textContent = text || ''; $('fWhat').hidden = !!text;
    clearTimeout(this.noteT);
    if (text && $('pFriends').classList.contains('in')) this.noteT = setTimeout(() => this.friendNote(''), 5000);
  }
  selectCode() {
    const r = document.createRange(); r.selectNodeContents($('fCodeShow'));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    this.friendNote('Copy the selected code and send it to your friends.');
  }
  // o: { available, inRoom, code, host, players: [{name, you, host, status}], config, canStart, waiting }
  drawFriends(o) {
    $('fStart').hidden = o.inRoom; $('fLobby').hidden = !o.inRoom; $('pFriends').classList.toggle('in', !!o.inRoom);
    $('fGo').hidden = !o.inRoom || !o.host; $('fLeave').hidden = !o.inRoom;
    $('fCreate').disabled = !o.available; $('fJoin').disabled = !o.available;
    if (!o.inRoom) return;
    $('fCodeShow').textContent = o.code;
    $('fHostSet').hidden = !o.host;
    const t = (o.config && (findTrack(o.config.track) || (o.config.name ? { name: o.config.name } : null))) || null, laps = o.config ? o.config.laps : 3;
    $('fWhat').textContent = o.host
      ? `${o.players.length} of 10 players. Start when everyone is here.`
      : o.waiting ? 'A race is on. You will join the next one.'
      : `${o.players.length} of 10 players. ${t ? t.name + ', ' + lapsLabel(laps).toLowerCase() + '. ' : ''}Waiting for the host to start.`;
    $('fPlayers').classList.toggle('many', o.players.length > 5);
    $('fPlayers').replaceChildren(...o.players.map((p, i) => {
      const el = document.createElement('div'); el.className = 'tr' + (p.you ? ' you' : '') + (p.host ? ' host' : '');
      for (const c of [String(i + 1), p.name, p.status === 'READY' ? '\u2713' : p.status === 'FINISHED' ? 'DONE' : p.status]) { const sp = document.createElement('span'); sp.textContent = c; el.appendChild(sp); }
      return el;
    }));
    $('fGo').disabled = !o.canStart;
    for (const st of this.steppers) st.refresh();
    this.refit();
  }

  drawStats() {
    const o = this.lastResults, rank = o.rank();
    const stat = (label, val, rec) => `<div class="stat"><b>${val}</b><span>${label}</span>${rec ? '<em>NEW</em>' : ''}</div>`;
    $('rStats').classList.toggle('n4', !!rank);
    $('rStats').innerHTML = stat('TIME', fmtTime(o.time), o.newRace) + stat('<i>BEST </i>LAP', fmtTime(o.bestLap), o.newLap) + stat('<i>TOP </i>KM/H', Math.round(o.topSpeed), false)
      + (rank ? stat('OF ' + rank.of, '#' + rank.place, false) : '');
    this.refit();
  }

  toast(text, ms) {
    const t = $('toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => { t.hidden = true; }, ms || 3200);
  }
  loaded() { $('loading').hidden = true; }
  loading(text) { $('loadTxt').textContent = text; $('loading').hidden = false; }
  loadText(t) { $('loadTxt').textContent = t; }
}
