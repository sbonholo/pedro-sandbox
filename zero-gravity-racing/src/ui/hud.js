// Everything drawn with HTML on top of the 3D view: race HUD, menu, and the sheet with every panel.
import { fmtTime, ordinal } from '../core/util.js';
import { DESIGNS, PAINTS, ENGINES } from '../ships/ship.js';
import { TRACKS, findTrack, customTracks } from '../track/tracks.js';
import { DIFFICULTY, DIFF_ORDER } from '../game/sim.js';
import { openLevel, levelName, levelLaps } from '../track/levels.js';
import { boardKey, trackKey } from '../core/board.js';

export const LAP_CHOICES = [1, 3, 5, 10];
const lapsLabel = (n) => n + (n === 1 ? ' LAP' : ' LAPS');
const levelClass = (d) => (d === 'impossible' ? 'hot' : d === 'extreme' ? 'warm' : '');

const $ = (id) => document.getElementById(id);
const PANELS = { build: 'pBuild', ship: 'pShip', settings: 'pSettings', help: 'pHelp', pause: 'pPause', results: 'pResults', board: 'pBoard', friends: 'pFriends', levels: 'pLevels' };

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
    click('mLevels', () => this.openLevels());
    click('lvGo', () => h.startLevel(this.lvSel));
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
    click('rBoard', () => { this.returnTo = 'results'; if (this.lastResults && this.lastResults.mode === 'level') this.openLevels(); else this.openBoard(); });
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
    $('touch').hidden = !this.touch; $('hud').classList.toggle('touch', !!this.touch);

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
    if (lap) parts.push(`Best lap <b>${fmtTime(lap)}</b>`);
    if (race) parts.push(`Best race <b>${fmtTime(race[0].t)}</b>`);
    if (save.stats.wins) parts.push(`Wins <b>${save.stats.wins}</b>`);
    $('records').innerHTML = parts.length ? parts.join(' &nbsp;·&nbsp; ') : `${lapsLabel(s.laps).toLowerCase()} of ${t.name} against 9 ships.`;
    $('mLevels').textContent = 'Level ' + save.levels.open;
    $('trackKicker').textContent = t.name.toUpperCase();
    $('trackBlurb').textContent = t.blurb;
    this.fit();
  }
  hideMenu() { $('menu').hidden = true; }
  fit() { $('rotateTip').hidden = !(this.touch && innerHeight > innerWidth); }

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

  // ----- levels -----
  openLevels(n) {
    this.open('levels');
    this.lvSel = n || this.save.levels.open;
    this.drawLevels();
    const on = $('lvGrid').querySelector('[aria-pressed="true"]');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
  drawLevels() {
    const L = this.save.levels, sel = this.lvSel, count = Math.max(20, Math.ceil((L.open + 5) / 5) * 5);
    $('lvGrid').replaceChildren(...Array.from({ length: count }, (_, i) => {
      const n = i + 1, b = document.createElement('button'), done = n < L.open;
      b.textContent = String(n); b.className = done ? 'done' : n === L.open ? 'now' : 'locked';
      b.disabled = n > L.open;
      b.setAttribute('aria-label', `Level ${n}, ${levelName(n)}, ${done ? 'won' : n === L.open ? 'open' : 'locked'}`);
      b.setAttribute('aria-pressed', n === sel ? 'true' : 'false');
      b.addEventListener('click', () => { this.h.click(); this.lvSel = n; this.drawLevels(); });
      return b;
    }));
    const d = openLevel(sel), I = d.info, s = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
    $('lvName').textContent = `${sel}. ${levelName(sel)}`;
    const parts = [s(I.drops.length, 'big drop') + ' (' + Math.max(...I.drops) + ' m)'];
    if (I.jumps) parts.push(s(I.jumps, 'jump'));
    if (I.twists) parts.push(s(I.twists, 'corkscrew'));
    if (d.rocks) parts.push('rocks');
    $('lvInfo').textContent = `${parts.join(', ')}. ${levelLaps(sel)} laps.` + (L.best[sel] ? ` Your best: ${fmtTime(L.best[sel])}.` : sel === L.open ? ' Finish 1st to open the next level.' : '');
    $('lvGo').textContent = `Race level ${sel}`;
    // The circuit from above.
    const c = $('lvMap'), g = c.getContext('2d'), S = c.width, P = d.ctrl;
    const xs = P.map((p) => p[0]), zs = P.map((p) => p[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = (S - 36) / Math.max(x1 - x0, z1 - z0);
    const at = (p) => [S / 2 + (p[0] - (x0 + x1) / 2) * k, S / 2 + (p[2] - (z0 + z1) / 2) * k];
    g.clearRect(0, 0, S, S); g.lineJoin = 'round';
    const ys = P.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
    for (let i = 0; i < P.length; i++) { // blue is low, amber is high
      const [ax, ay] = at(P[i]), [bx, by] = at(P[(i + 1) % P.length]), t = (P[i][1] - lo) / Math.max(1, hi - lo);
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineWidth = 7; g.lineCap = 'round';
      g.strokeStyle = `rgb(${Math.round(62 + 193 * t)},${Math.round(195 - 13 * t)},${Math.round(255 - 216 * t)})`; g.stroke();
    }
    const [sx, sy] = at(P[0]); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx, sy, 9, 0, 7); g.fill();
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
      note.textContent = B.state === 'slow' ? 'The leaderboard is slow to answer, so it may be out of date.'
        : !B.canWrite ? 'You can see everyone\'s times, but yours are only saved on this device. Ask the owner to make you a Contributor.'
        : 'Everyone who plays this game is on this board. It keeps each player\'s best time.';
    } else {
      table.replaceChildren(...local.map((r, i) => row(i + 1, r.at ? 'You, ' + r.at : 'You', r.t, true)));
      if (!local.length) table.replaceChildren(Object.assign(document.createElement('p'), { className: 'note', textContent: 'No times yet. Finish a race to get on the board.' }));
      note.textContent = B.state === 'error' ? 'The shared leaderboard could not be reached, so these are this device\'s best times.'
        : 'These are your best times on this device. Open the game from its Claude link to race other players.';
    }
  }

  // ----- race HUD -----
  showHud(mode) {
    $('hud').hidden = false; $('menu').hidden = true;
    $('pOnline').hidden = mode !== 'online'; $('pRestart').hidden = mode === 'online';
    $('posOf').parentElement.parentElement.hidden = mode === 'trial';
    $('wrong').hidden = true; $('count').hidden = true; $('msg').classList.remove('show');
  }
  race(o) {
    this.set('posN', String(o.place)); this.set('posSuf', ordinal(o.place).slice(-2)); this.set('posOf', '/ ' + o.total);
    this.set('lapTxt', `${o.lv ? 'LV ' + o.lv + ' \u00b7 ' : ''}LAP ${o.lap}/${o.laps}`);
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
    this.drawResults(o);
    this.open('results');
  }
  // Also called while friends are still finishing, to update the table in place.
  drawResults(o) {
    const sub = o.mode === 'online' ? 'OF ' + o.total + ' PLAYERS' : 'OF ' + o.total + ' SHIPS';
    $('rPlace').innerHTML = o.mode === 'trial'
      ? `${fmtTime(o.time)}<small>TIME TRIAL, ${lapsLabel(o.laps)}</small>`
      : `${ordinal(o.place)}<small>${o.mode === 'level' && o.won ? 'LEVEL ' + o.lv + ' CLEARED' : o.place === 1 ? 'YOU WON' : o.place <= 3 ? 'ON THE PODIUM' : sub} &middot; ${o.mode === 'online' ? 'FRIENDS RACE' : o.mode === 'level' ? (o.won ? 'LEVEL ' + (o.lv + 1) + ' IS OPEN' : 'FINISH 1ST TO CLEAR LEVEL ' + o.lv) : o.levelLabel.toUpperCase()}</small>`;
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
    $('rAgain').textContent = o.mode === 'online' ? 'Back to lobby' : o.mode !== 'level' ? 'Race again' : o.won ? 'Play level ' + (o.lv + 1) : 'Try again';
    $('rBoard').textContent = o.mode === 'level' ? 'Levels' : 'Leaderboard';
  }

  // ----- race friends -----
  friendNote(text) { $('fNote').textContent = text || ''; }
  selectCode() {
    const r = document.createRange(); r.selectNodeContents($('fCodeShow'));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    this.friendNote('Copy the selected code and send it to your friends.');
  }
  // o: { available, inRoom, code, host, players: [{name, you, host, status}], config, canStart, waiting }
  drawFriends(o) {
    $('fStart').hidden = o.inRoom; $('fLobby').hidden = !o.inRoom;
    $('fCreate').disabled = !o.available; $('fJoin').disabled = !o.available;
    if (!o.inRoom) return;
    $('fCodeShow').textContent = o.code;
    $('fHostSet').hidden = !o.host;
    const t = (o.config && (findTrack(o.config.track) || (o.config.name ? { name: o.config.name } : null))) || null, laps = o.config ? o.config.laps : 3;
    $('fWhat').textContent = o.host
      ? `${o.players.length} of 10 players. Pick the track and length, then start when everyone is here.`
      : o.waiting ? 'A race is on. You will join the next one.'
      : `${o.players.length} of 10 players. ${t ? t.name + ', ' + lapsLabel(laps).toLowerCase() + '. ' : ''}Waiting for the host to start.`;
    $('fPlayers').replaceChildren(...o.players.map((p, i) => {
      const el = document.createElement('div'); el.className = 'tr' + (p.you ? ' you' : '') + (p.host ? ' host' : '');
      for (const c of [String(i + 1), p.name, p.status]) { const sp = document.createElement('span'); sp.textContent = c; el.appendChild(sp); }
      return el;
    }));
    $('fGo').hidden = !o.host; $('fGo').disabled = !o.canStart;
    for (const st of this.steppers) st.refresh();
  }

  drawStats() {
    const o = this.lastResults, rank = o.rank();
    const stat = (label, val, rec) => `<div class="stat"><b>${val}</b><span>${label}</span>${rec ? '<em>NEW RECORD</em>' : ''}</div>`;
    $('rStats').innerHTML = stat('RACE TIME', fmtTime(o.time), o.newRace) + stat('BEST LAP', fmtTime(o.bestLap), o.newLap) + stat('TOP SPEED', Math.round(o.topSpeed) + ' km/h', false)
      + (rank ? stat('LEADERBOARD', '#' + rank.place + ' of ' + rank.of, false) : '');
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
