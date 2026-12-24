// Everything drawn on top of the 3D view: resource chips, compass, prompts, the build bar and all menus.
import { ITEMS, ITEM_ORDER, QUALITY, QUALITY_ORDER, HALF, WORLD, SEG, VERSION, REGION } from '../core/config.js';
import { on } from '../core/events.js';
import { storageWorks } from '../core/save.js';
import { KINDS } from '../world/flora.js';
import { LANDMARKS } from '../world/landmarks.js';
import { N, heights } from '../world/heightfield.js';
import { PIECES, costOf } from '../systems/build.js';
import { LOOKS } from '../player/player.js';

const $ = (id) => document.getElementById(id);
const icon = (id) => `<svg class="ic"><use href="#${id}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Buttons react on pointerdown so they feel instant on phones.
// The click that follows a touch is ignored everywhere for a moment, so it cannot hit a button that just appeared.
let lastTouch = 0;
function tap(el, fn) {
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { e.preventDefault(); lastTouch = performance.now(); fn(e); } });
  el.addEventListener('click', (e) => {
    if (performance.now() - lastTouch <= 500) return;
    fn(e);
    if (e.detail > 0) el.blur();      // a mouse click should not leave Space bound to this button
  });
}

export class Hud {
  constructor(game) {
    this.g = game;
    this.panel = null;
    this.el = Object.fromEntries(['hud', 'chips', 'energy', 'compass', 'clock', 'task', 'feed', 'prompt', 'pad', 'btnAct', 'actIcon', 'buildUI', 'buildInfo', 'palette',
      'cross', 'title', 'tPlay', 'tPlayText', 'tNew', 'tFine', 'sheet', 'sheetTitle', 'sheetBody', 'toasts', 'loading', 'bPlace', 'bPlaceText', 'bRemove', 'bMat', 'btnBuild'].map((k) => [k, $(k)]));
    const e = this.el;
    this.cctx = e.compass.getContext('2d');
    this.lastHeading = 99;

    e.chips.innerHTML = ITEM_ORDER.map((k) => `<div class="chip c-${k}" id="chip-${k}" title="${ITEMS[k].name}">${icon(ITEMS[k].icon)}<span>0</span></div>`).join('');
    e.palette.innerHTML = PIECES.map((p, i) => `<button class="piece" data-id="${p.id}" aria-label="${p.name}">${icon(p.icon)}<span>${p.name}</span><kbd>${i + 1}</kbd></button>`).join('');
    for (const b of e.palette.children) tap(b, () => { game.sound.play('click'); game.build.select(b.dataset.id); });

    // HUD buttons
    tap($('btnMap'), () => this.open('map'));
    tap($('btnBag'), () => this.open('bag'));
    tap($('btnMenu'), () => this.open('menu'));
    tap($('btnBuild'), () => game.toggleBuild());
    tap($('bDone'), () => game.toggleBuild());
    tap($('bRotate'), () => { game.build.rotate(); game.sound.play('click'); });
    tap($('bMat'), () => { game.build.toggleMat(); game.sound.play('click'); });
    tap($('bUp'), () => { game.build.changeLevel(1); game.sound.play('click'); });
    tap($('bDown'), () => { game.build.changeLevel(-1); game.sound.play('click'); });
    tap($('bRemove'), () => { game.build.toggleRemove(); game.sound.play('click'); });
    tap($('bPlace'), () => game.confirmBuild());
    $('btnJump').addEventListener('pointerdown', (ev) => { ev.preventDefault(); game.input.jumpQueued = true; });
    const act = $('btnAct');
    act.addEventListener('pointerdown', (ev) => { ev.preventDefault(); try { act.setPointerCapture(ev.pointerId); } catch { /* fine */ } game.input.actionHeld = true; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) act.addEventListener(n, () => { game.input.actionHeld = false; });
    tap($('sheetClose'), () => this.close());

    // Title
    tap(e.tPlay, () => game.play());
    tap(e.tNew, () => this.confirmNew(e.tNew));
    tap($('tSettings'), () => this.open('settings'));
    tap($('tHelp'), () => this.open('help'));

    on('inv', () => this.chips());
    on('target', (n) => this.target(n));
    on('gathered', (g) => { this.feed(`+${g.count} ${ITEMS[g.item].name}`); this.bump(g.item); });
    on('discover', (L) => this.banner(L));
    on('task', () => { e.task.textContent = game.tasks.label(); });
    on('task-done', () => { e.task.classList.remove('flash'); void e.task.offsetWidth; e.task.classList.add('flash'); game.sound.play('done'); });
    on('build', () => this.buildUI());
    on('removed', (p) => this.feed(`Removed ${p.def.name.toLowerCase()}, materials returned`));
    this.chips();
  }

  // ---------- small HUD pieces ----------
  chips() { for (const k of ITEM_ORDER) $('chip-' + k).lastElementChild.textContent = this.g.inventory.count(k); if (this.g.build && this.g.build.active) this.buildUI(); }
  bump(k) { const c = $('chip-' + k); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  feed(text) {
    const d = document.createElement('div'); d.textContent = text; this.el.feed.appendChild(d);
    while (this.el.feed.children.length > 5) this.el.feed.firstChild.remove();
    setTimeout(() => d.remove(), 2500);
  }
  toast(text, bad) {
    const now = performance.now();
    if (this._lastToast === text && now - this._lastToastAt < 1500) return;
    this._lastToast = text; this._lastToastAt = now;
    // Sit just under the task line while playing, so messages never cover the compass
    const tr = this.el.hud.hidden ? null : this.el.task.getBoundingClientRect();
    this.el.toasts.style.top = (tr && tr.bottom > 0 ? Math.round(tr.bottom - this.el.hud.getBoundingClientRect().top + 8) : 24) + 'px';
    const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = text; this.el.toasts.appendChild(d);
    while (this.el.toasts.children.length > 3) this.el.toasts.firstChild.remove();
    setTimeout(() => d.remove(), 3500);
  }
  banner(L) {
    document.querySelectorAll('.banner').forEach((b) => b.remove());
    const d = document.createElement('div'); d.className = 'banner';
    d.innerHTML = `<small>Discovered</small><b>${esc(L.name)}</b><span>Added to your discoveries. First found by ${esc(this.g.player.look.name)}.</span>`;
    this.el.hud.appendChild(d);
    setTimeout(() => d.remove(), 5200);
    this.g.sound.play('discover');
  }
  target(n) {
    const e = this.el, building = this.g.build.active;
    if (!n || building) { e.prompt.hidden = true; e.btnAct.classList.remove('ready'); return; }
    const K = KINDS[n.kind];
    e.actIcon.setAttribute('href', '#' + K.tool);
    e.btnAct.classList.add('ready');
    e.prompt.hidden = false;
    e.prompt.innerHTML = `<kbd>E</kbd><span>${K.verb} ${K.what}</span>`;
  }

  buildUI() {
    const e = this.el, b = this.g.build;
    e.buildUI.hidden = !b.active; e.cross.hidden = !b.active; e.pad.hidden = b.active;
    e.btnBuild.classList.toggle('on', b.active);
    if (!b.active) { if (this.g.gather) this.target(this.g.gather.target); return; }
    e.prompt.hidden = true;
    for (const p of e.palette.children) p.classList.toggle('on', !b.removing && p.dataset.id === b.sel);
    e.bRemove.classList.toggle('on', b.removing);
    const def = PIECES.find((p) => p.id === b.sel);
    e.bMat.style.opacity = def.mats ? 1 : 0.35;
    let html;
    if (b.removing) {
      html = '<b>Remove</b> Aim at a piece and press Remove. You get the materials back.';
      e.bPlaceText.textContent = 'Remove'; e.bPlace.className = 'rm';
    } else {
      const cost = costOf(def, b.mat), costText = Object.entries(cost).map(([k, n]) => `${n} ${k}`).join(' + ');
      html = `<b>${def.name}</b>${def.mats ? ' (' + b.mat + ')' : ''} · ${costText}${def.slot !== 'free' ? ' · Level ' + (b.level + 1) : ''}`;
      if (b.aim && !b.aim.ok) html += `<span class="why">${esc(b.aim.why)}</span>`;
      e.bPlaceText.textContent = 'Place'; e.bPlace.className = b.aim && !b.aim.ok ? 'no' : '';
    }
    html += '<span class="keys">Click or E to confirm · R rotate · T wood/stone · Z/X level · G remove · B done</span>';
    if (e.buildInfo._h !== html) { e.buildInfo.innerHTML = html; e.buildInfo._h = html; }
  }

  // Called every frame while playing.
  update(heading) {
    const g = this.g, e = this.el, p = g.player;
    const w = Math.round(p.energy);
    if (w !== this._w) { this._w = w; e.energy.firstElementChild.style.transform = `scaleX(${w / 100})`; }
    e.energy.classList.toggle('fed', p.fed > 0);
    const label = `Day ${g.sky.day} · ${g.sky.label()}`;
    if (label !== this._clock) { this._clock = label; e.clock.textContent = label; }
    if (Math.abs(heading - this.lastHeading) > 0.004) { this.lastHeading = heading; this.compass(heading); }
  }

  compass(h) {
    const c = this.cctx, W = 480, H = 60, span = Math.PI * 0.8;      // visible arc
    c.clearRect(0, 0, W, H);
    const px = (a) => { let d = a - h; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) < span / 2 ? W / 2 + d / (span / 2) * (W / 2) : null; };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      const x = px(i * Math.PI / 12);
      if (x === null) continue;
      c.globalAlpha = 1 - Math.abs(x - W / 2) / (W / 2) * 0.7;
      if (i % 3 === 0) {
        const t = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i / 3];
        c.fillStyle = t === 'N' ? '#f2b544' : '#eaf2ec';
        c.font = `${t.length === 1 ? '700 28px' : '600 19px'} Figtree, system-ui, sans-serif`;
        c.fillText(t, x, 33);
      } else { c.fillStyle = '#a3b9b1'; c.fillRect(x - 1, 25, 2, 14); }
    }
    // Discovered places
    const p = this.g.player.pos;
    c.fillStyle = '#7fe8dc';
    for (const L of LANDMARKS) {
      if (!this.g.landmarks.discovered[L.id]) continue;
      const x = px(Math.atan2(L.x - p.x, -(L.z - p.z)));
      if (x === null) continue;
      c.globalAlpha = 1 - Math.abs(x - W / 2) / (W / 2) * 0.7;
      c.beginPath(); c.moveTo(x, 46); c.lineTo(x + 6, 52); c.lineTo(x, 58); c.lineTo(x - 6, 52); c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = '#f2b544'; c.beginPath(); c.moveTo(W / 2 - 7, 0); c.lineTo(W / 2 + 7, 0); c.lineTo(W / 2, 9); c.fill();
  }

  // ---------- screens ----------
  showTitle(hasSave) {
    const e = this.el;
    e.loading.hidden = true; e.hud.hidden = true; e.title.hidden = false;
    e.tPlayText.textContent = hasSave ? 'Continue' : 'Play';
    e.tNew.hidden = !hasSave; e.tNew.textContent = 'New world'; e.tNew.classList.remove('danger');
    e.tFine.textContent = storageWorks()
      ? `Phase 1 prototype, version ${VERSION}. One player, one region. Your world is saved on this device.`
      : 'Phase 1 prototype. This browser is blocking storage, so progress will not be saved.';
  }
  showGame() { this.el.title.hidden = true; this.el.hud.hidden = false; this.el.task.textContent = this.g.tasks.label(); this.buildUI(); }
  setTouch(on) { document.body.classList.toggle('touch', on); }

  confirmNew(btn) {
    if (btn.classList.contains('danger')) { this.g.newWorld(); return; }
    btn.classList.add('danger'); btn.textContent = 'Erase this world? Tap again';
    setTimeout(() => { btn.classList.remove('danger'); btn.textContent = btn.dataset.label || 'New world'; }, 4000);
  }

  open(name) {
    const g = this.g, e = this.el;
    g.sound.play('click');
    this.panel = name;
    g.onPanel(true, name);
    e.sheet.hidden = false;
    e.sheet.classList.toggle('short', name === 'character');
    const titles = { menu: 'Paused', bag: 'Backpack', map: REGION, disc: 'Discoveries', character: 'Explorer', settings: 'Settings', help: 'How to play' };
    e.sheetTitle.textContent = titles[name];
    e.sheetBody.innerHTML = '';
    e.sheetBody.scrollTop = 0;
    this['p_' + name](e.sheetBody);
  }
  close() {
    if (!this.panel) return;
    const sub = ['disc', 'character', 'settings', 'help'].includes(this.panel) && this.g.state === 'play' && this._fromMenu;
    this.el.sheet.hidden = true; this.panel = null;
    this.g.onPanel(false);
    if (sub) { this._fromMenu = false; this.open('menu'); }
  }

  btn(parent, html, fn, cls = 'btn wide') { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; tap(b, fn); parent.appendChild(b); return b; }
  add(parent, html) { const d = document.createElement('div'); d.innerHTML = html; const n = d.firstElementChild; parent.appendChild(n); return n; }

  p_menu(body) {
    const go = (n) => () => { this.el.sheet.hidden = true; this.panel = null; this._fromMenu = true; this.open(n); };
    this.btn(body, icon('i-play') + 'Keep exploring', () => this.close(), 'btn wide primary');
    this.btn(body, icon('i-compass') + `Discoveries (${this.g.landmarks.count()} of ${LANDMARKS.length})`, go('disc'));
    this.btn(body, icon('i-person') + 'Explorer', go('character'));
    this.btn(body, icon('i-gear') + 'Settings', go('settings'));
    this.btn(body, icon('i-help') + 'How to play', go('help'));
    this.btn(body, icon('i-close') + 'Save and go to the title screen', () => { this.el.sheet.hidden = true; this.panel = null; this.g.toTitle(); });
    this.add(body, `<p>${storageWorks() ? 'Your world saves by itself every few seconds, on this device.' : 'This browser is blocking storage, so this world cannot be saved.'}</p>`);
  }

  p_bag(body) {
    const g = this.g;
    for (const k of ITEM_ORDER) {
      const r = this.add(body, `<div class="row">${icon(ITEMS[k].icon)}<div class="grow"><b>${ITEMS[k].name}</b><small>${ITEMS[k].desc}</small></div><span class="num">${g.inventory.count(k)}</span></div>`);
      if (k === 'berries') {
        const b = this.btn(r, 'Eat', () => { if (g.eat()) this.open('bag'); }, 'btn');
        b.style.minHeight = '44px';
      }
    }
    this.add(body, '<p>Trees give wood, rocks give stone, and glowing shards give crystal. Things you gather grow back after a few minutes.</p>');
  }

  p_map(body) {
    const cv = this.add(body, '<canvas id="mapCv" width="640" height="640"></canvas>');
    this.drawMap(cv);
    this.add(body, '<p>North is up. Places you have not walked through stay dark. Diamonds are discoveries, amber squares are things you built.</p>');
  }

  drawMap(cv) {
    const g = this.g, c = cv.getContext('2d'), S = cv.width;
    if (!this.mapBase) {
      const b = document.createElement('canvas'); b.width = b.height = N;
      const bc = b.getContext('2d'), img = bc.createImageData(N, N), col = g.terrain.colorData;
      for (let i = 0; i < N * N; i++) {
        const h = heights[i], w = h < 0 ? Math.min(1, 0.45 + -h / 9) : 0, shade = h > 0 ? 0.86 + Math.min(0.3, h / 160) : 1;
        img.data[i * 4] = (col[i * 4] * shade) * (1 - w) + 38 * w; img.data[i * 4 + 1] = (col[i * 4 + 1] * shade) * (1 - w) + 110 * w; img.data[i * 4 + 2] = (col[i * 4 + 2] * shade) * (1 - w) + 140 * w; img.data[i * 4 + 3] = 255;
      }
      bc.putImageData(img, 0, 0);
      this.mapBase = b;
    }
    c.imageSmoothingEnabled = true;
    c.drawImage(this.mapBase, 0, 0, S, S);
    const m = (x) => (x + HALF) / WORLD * S;
    // unexplored
    const E = g.explored, EN = g.EXP, cs = S / EN;
    c.fillStyle = 'rgba(9,20,23,.9)';
    for (let j = 0; j < EN; j++) for (let i = 0; i < EN; i++) if (!E[j * EN + i]) c.fillRect(i * cs - 0.5, j * cs - 0.5, cs + 1, cs + 1);
    // buildings
    c.fillStyle = '#f2b544';
    for (const p of g.build.pieces) c.fillRect(m(p.x) - 2, m(p.z) - 2, 4, 4);
    // discoveries
    c.font = '600 15px Figtree, system-ui, sans-serif'; c.textAlign = 'center';
    for (const L of LANDMARKS) {
      if (!g.landmarks.discovered[L.id]) continue;
      const x = m(L.x), y = m(L.z);
      c.fillStyle = '#7fe8dc'; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 7, y); c.lineTo(x, y + 8); c.lineTo(x - 7, y); c.fill();
      c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 4;
      c.fillText(L.name, Math.min(S - 70, Math.max(70, x)), y - 13);
      c.shadowBlur = 0;
    }
    // player
    const px = m(g.player.pos.x), py = m(g.player.pos.z), a = g.heading();
    c.save(); c.translate(px, py); c.rotate(a);
    c.fillStyle = '#fff'; c.strokeStyle = '#10262b'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 8); c.lineTo(0, 4); c.lineTo(-8, 8); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  p_disc(body) {
    const g = this.g;
    this.add(body, `<p>${g.landmarks.count()} of ${LANDMARKS.length} places found in the ${REGION}. Undiscovered places send a faint light into the sky.</p>`);
    for (const L of LANDMARKS) {
      const d = g.landmarks.discovered[L.id];
      if (!d) { this.add(body, '<div class="disc"><h3>Undiscovered</h3><small style="color:var(--muted)">Somewhere out there. Look for a light.</small></div>'); continue; }
      const date = new Date(d.at);
      this.add(body, `<div class="disc found"><h3>${esc(L.name)}</h3><div>${esc(L.desc)}</div>
        <dl><dt>Location</dt><dd>${Math.round(L.x)} east, ${Math.round(-L.z)} north</dd>
        <dt>Discovered by</dt><dd>${esc(d.by)}</dd>
        <dt>Date</dt><dd>${isNaN(date) ? '' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) + ', '}day ${d.day} of this world</dd>
        <dt>Importance</dt><dd>${esc(L.why)}</dd></dl></div>`);
    }
  }

  p_character(body) {
    const g = this.g, look = g.player.look;
    this.add(body, '<div class="label">Name</div>');
    const inp = this.add(body, `<input class="field" id="lookName" maxlength="14" value="${esc(look.name)}" autocomplete="off" aria-label="Explorer name">`);
    inp.addEventListener('input', () => { g.player.setLook({ name: inp.value.trim().slice(0, 14) || 'Explorer' }); });
    for (const [key, label] of [['outfit', 'Outfit'], ['skin', 'Skin'], ['hair', 'Hair']]) {
      this.add(body, `<div class="label">${label}</div>`);
      const row = this.add(body, '<div class="seg"></div>');
      LOOKS[key].forEach((c, i) => {
        const b = this.btn(row, '', () => { g.player.setLook({ [key]: i }); for (const o of row.children) o.classList.toggle('on', o === b); g.sound.play('click'); }, 'sw' + (look[key] === i ? ' on' : ''));
        b.style.background = c; b.setAttribute('aria-label', `${label} ${i + 1}`);
      });
    }
  }

  p_settings(body) {
    const g = this.g, s = g.settings;
    this.add(body, '<div class="label">Graphics</div>');
    const q = this.add(body, '<div class="seg"></div>');
    for (const k of QUALITY_ORDER) {
      const b = this.btn(q, QUALITY[k].label, () => { g.setQuality(k, true); for (const o of q.children) o.classList.toggle('on', o === b); }, s.quality === k ? 'on' : '');
    }
    this.add(body, '<p>Fast runs best on older phones. Beautiful adds sharper shadows and thicker grass.</p>');
    const toggle = (label, key) => {
      this.add(body, `<div class="label">${label}</div>`);
      const row = this.add(body, '<div class="seg"></div>');
      for (const v of [true, false]) {
        const b = this.btn(row, v ? 'On' : 'Off', () => { s[key] = v; g.applySound(); for (const o of row.children) o.classList.toggle('on', o === b); g.save(); }, s[key] === v ? 'on' : '');
      }
    };
    toggle('Sound effects', 'sfx'); toggle('Music', 'music');
    this.add(body, '<div class="label">Look speed</div>');
    const r = this.add(body, `<input type="range" id="sens" min="0.4" max="2" step="0.1" value="${s.sens}" aria-label="Look speed">`);
    r.addEventListener('input', () => { s.sens = +r.value; g.input.sens = s.sens; });
    r.addEventListener('change', () => g.save());
    if (g.hasWorld) {
      this.add(body, '<div class="label">This world</div>');
      const b = this.btn(body, 'Start a new world', () => { if (b.classList.contains('danger')) { this.el.sheet.hidden = true; this.panel = null; g.onPanel(false); g.newWorld(); } else { b.classList.add('danger'); b.textContent = 'Erase everything you built? Tap again'; } });
    }
    this.add(body, `<p>Afterworld ${VERSION}, Phase 1. Single player. There is no online play or cloud save yet.</p>`);
  }

  p_help(body) {
    const touch = document.body.classList.contains('touch');
    const rows = touch ? [
      ['Move', 'Drag on the left half of the screen. Push far to sprint.'], ['Look', 'Drag on the right half.'],
      ['Gather', 'Walk up to a tree, rock, bush or crystal. Hold the big round button.'], ['Jump', 'The arrow button.'],
      ['Build', 'Hammer button. Pick a piece, look where you want it, tap Place.'],
      ['Levels', 'Use the up arrow to build a second floor or to put a roof on top of walls.'],
    ] : [
      ['W A S D', 'Move. Hold Shift to sprint.'], ['Mouse', 'Click the view, then move the mouse to look. Wheel zooms.'],
      ['E or click', 'Gather the marked tree, rock, bush or crystal.'], ['Space', 'Jump.'],
      ['B', 'Build mode. 1 to 9 pick a piece, R rotates, T switches wood and stone.'],
      ['Z and X', 'Lower or raise the build level (second floors and roofs).'], ['G', 'Remove mode. You get the materials back.'],
      ['M, I, Esc', 'Map, backpack, pause.'],
    ];
    this.add(body, `<div class="help">${rows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div>`);
    this.btn(body, icon('i-play') + 'Play the tutorial', () => {
      const g = this.g;
      this.el.sheet.hidden = true; this.panel = null; this._fromMenu = false; g.onPanel(false);
      if (g.state !== 'play') g.play();
      g.tutorial.start(true);
    });
    this.add(body, '<p>Follow the task at the top of the screen. Faint lights in the sky mark places nobody has discovered yet. Deep water stops you, but floors can be built across it.</p>');
  }
}
