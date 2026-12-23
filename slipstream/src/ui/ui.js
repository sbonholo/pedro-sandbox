// Screens and HUD: builds the track, mode, settings and garage panels from data, keeps the HUD
// numbers current (only touching the page when a value changes), runs the announcement feed,
// the countdown, results and the error toast.

import { TRACKS } from '../sim/tracks.js';
import { Track } from '../sim/track.js';
import { MODES } from '../sim/session.js';
import { PAINTS, RIMS, RIM_COLORS, WHEEL_SIZES } from '../render/car-model.js';
import { CAMERAS } from '../render/camera.js';
import { fmtTime, fmtInt, clamp } from '../core/util.js';

export const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let trackCache = null;
function trackInfo() {
  if (!trackCache) trackCache = TRACKS.map((d) => { const t = new Track(d); return { def: d, len: t.length, corners: t.corners.length, rise: Math.max(...t.y) - Math.min(...t.y), t }; });
  return trackCache;
}

function thumb(t) {
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < t.N; i++) { minx = Math.min(minx, t.x[i]); maxx = Math.max(maxx, t.x[i]); minz = Math.min(minz, t.z[i]); maxz = Math.max(maxz, t.z[i]); }
  const W = 300, H = 86, pad = 8;
  const k = Math.min((W - pad * 2) / (maxx - minx), (H - pad * 2) / (maxz - minz));
  const ox = (W - (maxx - minx) * k) / 2, oz = (H - (maxz - minz) * k) / 2;
  let d = '';
  for (let i = 0; i < t.N; i += 3) d += `${i ? 'L' : 'M'}${(ox + (t.x[i] - minx) * k).toFixed(1)} ${(oz + (maxz - t.z[i]) * k).toFixed(1)}`;
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}Z" fill="none" stroke="#3df2ff" stroke-width="2" opacity=".85"/><circle cx="${(ox + (t.x[0] - minx) * k).toFixed(1)}" cy="${(oz + (maxz - t.z[0]) * k).toFixed(1)}" r="4" fill="#ff2e63"/></svg>`;
}

export class UI {
  constructor(game) {
    this.g = game;
    this.cache = {};
    this.feedEl = $('feed');
    this.rpmArc = $('rpmArc');
    this.rpmLen = this.rpmArc.getTotalLength ? this.rpmArc.getTotalLength() : 377;
    this.rpmArc.style.strokeDasharray = `0 ${this.rpmLen}`;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b) { this.g.audio.ui(b.dataset.act === 'close' || b.dataset.act === 'garage-back' ? 'back' : 'tap'); this.g.action(b.dataset.act, b); }
    });
  }

  /** Set text only if changed (cheap HUD updates). */
  set(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).textContent = v; } }

  show(id, on = true) { $(id).hidden = !on; }

  // ---------------------------------------------------------------- menu
  menuInfo() {
    const s = this.g.save;
    const tr = TRACKS.find((t) => t.id === s.track);
    const md = MODES.find((m) => m.id === s.mode);
    $('menuSel').textContent = `${tr.short} · ${md.name}`;
    $('menuTrack').textContent = tr.name;
    $('menuMode').textContent = md.name;
    const r = s.records[`${s.track}:${s.mode}`];
    let rec = '';
    if (r) {
      if (s.mode === 'timeattack' && r.lap) rec = `BEST LAP <b>${fmtTime(r.lap)}</b>`;
      else if (r.best) rec = `BEST <b>${fmtInt(r.best)}</b>${r.bestChain ? ` · BEST CHAIN <b>${fmtInt(r.bestChain)}</b>` : ''}`;
    }
    $('menuRec').innerHTML = rec || `TOTAL DRIFT SCORE <b>${fmtInt(s.stats.totalScore)}</b>`;
    $('menuHint').textContent = this.g.touchMode ? 'Tap START ENGINE · on-screen pedals and steering' : 'W A S D drive · Space handbrake · Shift clutch kick · Esc pause';
  }

  // ---------------------------------------------------------------- sheets
  openSheet(kind) {
    this.sheetKind = kind;
    const body = $('sheetBody');
    const s = this.g.save;
    $('sheetTitle').textContent = { tracks: 'TRACK SELECT', modes: 'GAME MODES', settings: 'SETTINGS' }[kind];
    if (kind === 'tracks') {
      body.innerHTML = trackInfo().map(({ def, len, corners, rise, t }) => {
        const best = Math.max(...MODES.map((m) => (s.records[`${def.id}:${m.id}`] || {}).best || 0));
        const lap = (s.records[`${def.id}:timeattack`] || {}).lap;
        return `<button class="card-opt" data-act="pick-track" data-id="${def.id}" aria-pressed="${s.track === def.id}">
          <b>${esc(def.name).toUpperCase()}</b><div class="track-thumb">${thumb(t)}</div><p>${esc(def.blurb)}</p>
          <div class="meta"><span>${(len / 1000).toFixed(2)} KM</span><span>${corners} CORNERS</span><span>${Math.round(rise)} M CLIMB</span>${best ? `<span>BEST ${fmtInt(best)}</span>` : ''}${lap ? `<span>LAP ${fmtTime(lap)}</span>` : ''}</div></button>`;
      }).join('');
    } else if (kind === 'modes') {
      body.innerHTML = MODES.map((m) => {
        const r = s.records[`${s.track}:${m.id}`] || {};
        const rec = m.id === 'timeattack' ? (r.lap ? `BEST LAP ${fmtTime(r.lap)}` : '') : r.best ? `BEST ${fmtInt(r.best)}` : '';
        const medal = r.stars ? ` · ${['', 'BRONZE', 'SILVER', 'GOLD'][r.stars]}` : '';
        return `<button class="card-opt" data-act="pick-mode" data-id="${m.id}" aria-pressed="${s.mode === m.id}"><b>${m.name.toUpperCase()}</b><p>${esc(m.blurb)}</p><div class="meta">${rec ? `<span>${rec}${medal}</span>` : '<span>NO RECORD YET</span>'}</div></button>`;
      }).join('');
    } else if (kind === 'settings') this.buildSettings(body);
    this.show('sheet');
  }

  buildSettings(body) {
    const st = this.g.save.settings;
    const seg = (key, opts) => `<div class="seg" data-seg="${key}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(st[key]) === String(v)}">${l}</button>`).join('')}</div>`;
    const slider = (key, label) => `<div class="slider"><span class="lbl">${label}</span><output>${Math.round(st[key] * 100)}</output><input type="range" min="0" max="100" value="${Math.round(st[key] * 100)}" data-slider="${key}" style="--p:${st[key] * 100}%" aria-label="${label}"></div>`;
    body.innerHTML = `
      <div class="group"><span class="lbl">GRAPHICS QUALITY</span>${seg('quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Med'], ['high', 'High'], ['ultra', 'Ultra']])}<p class="note" id="qNote">Now drawing at ${['Low', 'Medium', 'High', 'Ultra'][this.g.q]}. Auto steps down by itself if the game runs slowly.</p></div>
      <div class="group"><span class="lbl">CAMERA</span>${seg('camera', CAMERAS.map((c) => [c.id, c.name.split(' ')[0]]))}</div>
      <div class="group"><span class="lbl">SOUND</span>${slider('master', 'Master')}${slider('engine', 'Engine')}${slider('fx', 'Effects')}${slider('music', 'Music')}${seg('muted', [['false', 'Sound on'], ['true', 'Muted']])}</div>
      <div class="group"><span class="lbl">SPEED UNITS</span>${seg('units', [['kmh', 'km/h'], ['mph', 'mph']])}</div>
      <div class="group"><span class="lbl">DRIFT ASSIST</span>${seg('assist', [['true', 'On'], ['false', 'Off']])}<p class="note">On: the front wheels counter-steer by themselves and a held slide will not spin unless you push it. Off: all you.</p></div>
      <div class="group"><span class="lbl">TOUCH CONTROLS</span>${seg('touch', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']])}</div>
      <div class="group"><span class="lbl">CONTROLS</span><dl class="help-list">
        <dt>W / ↑</dt><dd>Accelerate</dd><dt>S / ↓</dt><dd>Brake, hold when stopped to reverse</dd><dt>A D / ← →</dt><dd>Steer</dd>
        <dt>SPACE</dt><dd>Handbrake: locks the rear wheels to start a slide</dd><dt>SHIFT</dt><dd>Clutch kick: hold, then let go with the throttle down to break the rear loose</dd>
        <dt>R</dt><dd>Reset the car onto the road</dd><dt>C</dt><dd>Change camera</dd><dt>M</dt><dd>Mute</dd><dt>ESC</dt><dd>Pause</dd><dt>GAMEPAD</dt><dd>Stick steer, RT gas, LT brake, A handbrake, B clutch kick</dd></dl></div>
      <div class="group"><span class="lbl">HOW TO DRIFT</span><p class="note">Turn in, then tap the handbrake or kick the clutch with the throttle down. Once the tail is out, the throttle sets the angle: more gas, more angle. Steer where you want to go. Drift close to the walls for a big bonus, change direction without straightening up for a clean transition, and keep the chain alive: it banks 1.3 seconds after the slide ends. Touching a wall costs a quarter of the chain; a crash or spin loses it.</p><button class="mbtn slim" data-act="learn"><span>PLAY THE TUTORIAL</span></button></div>`;
    body.querySelectorAll('[data-seg]').forEach((g) => g.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      g.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false;
      this.g.setSetting(g.dataset.seg, v);
      this.g.audio.ui('tap');
    }));
    body.querySelectorAll('[data-slider]').forEach((inp) => inp.addEventListener('input', () => {
      const v = inp.value / 100;
      inp.style.setProperty('--p', `${inp.value}%`);
      inp.previousElementSibling.textContent = inp.value;
      this.g.setSetting(inp.dataset.slider, v);
    }));
  }

  // ---------------------------------------------------------------- garage
  garageTab(tab) {
    this.tab = tab;
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    const c = this.g.save.car;
    const body = $('garageBody');
    const swatch = (list, key) => `<div class="swatches" data-pick="${key}">${list.map((p) => `<button class="swatch" data-v="${p.id}" aria-pressed="${c[key] === p.id}" aria-label="${p.name}" style="background:${swatchBg(p)}"></button>`).join('')}</div>`;
    const seg = (key, opts) => `<div class="seg" data-pick="${key}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(c[key]) === String(v)}">${l}</button>`).join('')}</div>`;
    const slider = (key, label, min, max, step, fmt) => `<div class="slider"><span class="lbl">${label}</span><output>${fmt(c[key])}</output><input type="range" min="${min}" max="${max}" step="${step}" value="${c[key]}" data-gslider="${key}" style="--p:${((c[key] - min) / (max - min)) * 100}%" aria-label="${label}"></div>`;
    if (tab === 'paint') {
      body.innerHTML = `<div class="group"><span class="lbl">PAINT</span>${swatch(PAINTS, 'paint')}<div class="swatch-name" id="paintName">${PAINTS.find((p) => p.id === c.paint).name}</div></div>`;
    } else if (tab === 'wheels') {
      body.innerHTML = `<div class="group"><span class="lbl">RIM STYLE</span>${seg('rim', RIMS.map((r) => [r.id, r.name]))}</div>
        <div class="group"><span class="lbl">RIM COLOUR</span>${swatch(RIM_COLORS, 'rimColor')}<div class="swatch-name">${RIM_COLORS.find((p) => p.id === c.rimColor).name}</div></div>
        <div class="group"><span class="lbl">WHEEL SIZE</span>${seg('wheelSize', WHEEL_SIZES.map((w) => [w.id, w.name]))}<p class="note">Bigger rims, lower-profile tyres. Looks only.</p></div>`;
    } else {
      body.innerHTML = `${slider('hp', 'Horsepower', 260, 500, 10, (v) => `${v} HP`)}
        ${slider('grip', 'Drift grip', 0, 1, 0.05, (v) => (v < 0.34 ? 'LOOSE' : v > 0.66 ? 'GRIPPY' : 'BALANCED'))}
        ${slider('steer', 'Steering', 0, 1, 0.05, (v) => (v < 0.34 ? 'CALM' : v > 0.66 ? 'QUICK' : 'NORMAL'))}
        ${slider('susp', 'Suspension', 0, 1, 0.05, (v) => (v < 0.34 ? 'SOFT' : v > 0.66 ? 'STIFF' : 'SPORT'))}
        <div class="group"><span class="lbl">GEAR RATIOS</span>${seg('gearing', [[0, 'Short'], [1, 'Standard'], [2, 'Long']])}</div>
        <div class="group"><span class="lbl">DIFFERENTIAL</span>${seg('diff', [['open', 'Open'], ['lsd', 'LSD'], ['welded', 'Welded']])}</div>
        <p class="note">Loose grip and more power slide easier. Short gears pull harder, long gears go faster. An open diff loses drive in a slide; welded holds slides best but pushes in normal bends.</p>`;
    }
    body.querySelectorAll('[data-pick]').forEach((g) => g.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      g.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      let v = b.dataset.v;
      if (g.dataset.pick === 'wheelSize' || g.dataset.pick === 'gearing') v = +v;
      this.g.setCar(g.dataset.pick, v);
      if (g.dataset.pick === 'paint') $('paintName').textContent = PAINTS.find((p) => p.id === v).name;
      const nm = g.parentElement.querySelector('.swatch-name');
      if (nm && g.dataset.pick === 'rimColor') nm.textContent = RIM_COLORS.find((p) => p.id === v).name;
      this.g.audio.ui('tap');
    }));
    body.querySelectorAll('[data-gslider]').forEach((inp) => inp.addEventListener('input', () => {
      const k = inp.dataset.gslider, v = +inp.value;
      inp.style.setProperty('--p', `${((v - inp.min) / (inp.max - inp.min)) * 100}%`);
      const fmt = { hp: (x) => `${x} HP`, grip: (x) => (x < 0.34 ? 'LOOSE' : x > 0.66 ? 'GRIPPY' : 'BALANCED'), steer: (x) => (x < 0.34 ? 'CALM' : x > 0.66 ? 'QUICK' : 'NORMAL'), susp: (x) => (x < 0.34 ? 'SOFT' : x > 0.66 ? 'STIFF' : 'SPORT') }[k];
      inp.previousElementSibling.textContent = fmt(v);
      this.g.setCar(k, v);
    }));
    this.garageStats();
  }

  garageStats() {
    const c = this.g.save.car;
    const power = (c.hp - 200) / 320;
    const drift = clamp(0.35 + (1 - c.grip) * 0.35 + (c.hp - 260) / 240 * 0.2 + (c.diff === 'welded' ? 0.12 : c.diff === 'open' ? -0.15 : 0), 0, 1);
    const handling = clamp(0.4 + c.grip * 0.3 + c.steer * 0.15 + c.susp * 0.15 - (c.diff === 'welded' ? 0.08 : 0), 0, 1);
    const accel = clamp(power * 0.75 + (2 - c.gearing) * 0.12, 0, 1);
    const top = Math.round(8000 * Math.PI * 2 / 60 / ([4.6, 4.1, 3.6][c.gearing] * 0.84) * 0.335 * 3.6 * Math.min(1, 0.78 + c.hp / 2000));
    const row = (n, v, label) => `<div class="stat"><span>${n}</span><span class="bar"><i style="width:${Math.round(v * 100)}%"></i></span><b>${label}</b></div>`;
    $('garageStats').innerHTML = row('POWER', power, c.hp) + row('ACCEL', accel, Math.round(accel * 10)) + row('DRIFT', drift, Math.round(drift * 10)) + row('HANDLING', handling, Math.round(handling * 10)) + row('TOP SPEED', clamp(top / 330, 0, 1), top);
  }

  // ---------------------------------------------------------------- HUD
  hudStart(session, trackDef, units) {
    this.units = units;
    this.set('hudMode', session.mode.name.toUpperCase());
    this.set('hudTrack', trackDef.short.toUpperCase());
    this.set('hudUnit', units === 'mph' ? 'MPH' : 'KM/H');
    this.show('hudProg', !!session.mode.time);
    $('hudChainBox').hidden = !session.mode.score;
    this.show('tele', session.mode.id === 'practice');
    this.show('hudGapLine', !!session.mode.rival);
    this.set('hudBestLbl', session.mode.laps ? 'BEST LAP' : 'BEST CHAIN');
    $('hudProg').querySelector('em').style.left = '70%';
    this.feedEl.innerHTML = '';
    this.cache.chainState = null;
    this.cache.low = false; $('hudTimer').classList.remove('low');
    document.body.classList.toggle('has-mirror', !!session.mode.rival);
    $('mirror').hidden = !session.mode.rival;
  }

  hud(car, session, rivalGap) {
    const kmh = car.kmh;
    const spd = this.units === 'mph' ? kmh * 0.6214 : kmh;
    this.set('hudSpeed', String(Math.round(spd)));
    this.set('hudGear', car.gear === -1 ? 'R' : car.speed < 0.5 && car.throttle < 0.05 ? 'N' : String(car.gear));
    const rpm = Math.round(car.rpm / 50) * 50;
    this.set('hudRpm', `${rpm} RPM`);
    const f = clamp((car.rpm - 0) / 8500, 0, 1);
    const dash = `${(f * this.rpmLen).toFixed(1)} ${this.rpmLen}`;
    if (this.cache.dash !== dash) { this.cache.dash = dash; this.rpmArc.style.strokeDasharray = dash; }
    const red = car.rpm > 7300;
    if (this.cache.red !== red) { this.cache.red = red; $('speedo').classList.toggle('red', red); }
    const sc = session.score;
    // timer
    if (session.mode.time) {
      const l = session.left;
      this.set('hudTimer', `${Math.floor(l / 60)}:${String(Math.floor(l % 60)).padStart(2, '0')}`);
      const low = l < 10;
      if (this.cache.low !== low) { this.cache.low = low; $('hudTimer').classList.toggle('low', low); }
      const p = `${(session.progress * 100).toFixed(1)}%`;
      if (this.cache.prog !== p) { this.cache.prog = p; $('hudProg').querySelector('i').style.width = p; }
      this.set('hudSub', `TARGET ${fmtInt(session.target)}`);
    } else if (session.mode.laps) {
      this.set('hudTimer', session.started ? fmtTime(session.lapTime) : 'ROLLING START');
      this.set('hudSub', `LAP ${session.lap + 1}${session.lapValid ? '' : ' · NOT COUNTED'}`);
    } else if (session.mode.id === 'practice') {
      this.set('hudTimer', fmtTime(session.time).slice(0, -2));
      this.set('hudSub', 'PRACTICE');
    } else {
      this.set('hudTimer', fmtTime(session.time).slice(0, -4));
      this.set('hudSub', `${session.lap} LAPS`);
    }
    // chain
    if (session.mode.score) {
      const live = sc.chain > 0;
      const state = live ? 'live' : 'idle';
      if (this.cache.chainState !== state) { this.cache.chainState = state; $('hudChainBox').classList.toggle('idle', !live); }
      if (live) {
        this.set('hudChain', fmtInt(sc.chain * sc.mult));
        this.set('hudMult', `x${sc.mult.toFixed(2)}`);
        const g = `${(clamp(1 - sc.grace / 1.3, 0, 1) * 100).toFixed(0)}%`;
        if (this.cache.combo !== g) { this.cache.combo = g; $('hudCombo').style.width = g; }
      }
      this.set('hudAngle', `${Math.round(Math.abs(car.beta) * 57.3)}°`);
      this.set('hudTotal', fmtInt(sc.total));
      this.set('hudBest', fmtInt(sc.best));
    } else {
      this.set('hudTotal', session.mode.laps ? fmtTime(session.laps.length ? session.laps[session.laps.length - 1].t : 0) : '-');
      this.set('hudBest', session.mode.laps ? fmtTime(session.bestLap) : '-');
    }
    if (rivalGap !== null && rivalGap !== undefined) this.set('hudGap', `${rivalGap.toFixed(1)} M`);
    if (session.mode.id === 'practice') {
      const tele = [
        ['ANGLE', `${(Math.abs(car.beta) * 57.3).toFixed(0)}°`], ['YAW', `${(car.r * 57.3).toFixed(0)}°/s`],
        ['REAR SLIP', car.slipR.toFixed(2)], ['FRONT SLIP', car.slipF.toFixed(2)],
        ['WHEEL SPIN', `${Math.round(Math.max(0, car.kappa) * 100)}%`], ['LAT G', (car.ayS / 9.81).toFixed(2)],
        ['LONG G', (car.axS / 9.81).toFixed(2)], ['STEER', `${(car.delta * 57.3).toFixed(0)}°`],
        ['BOOST', `${Math.round(car.boost * 100)}%`], ['WALL', car.wallDist < 5 ? `${car.wallDist.toFixed(1)} m` : '-'],
      ];
      const html = tele.map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join('');
      if (this.cache.tele !== html) { this.cache.tele = html; $('tele').innerHTML = html; }
    }
  }

  /** Announcement feed (bonuses, banked chains, lost chains, sectors). */
  feed(e) {
    const el = document.createElement('div');
    let cls = 'pop', text = e.text, small = '';
    if (e.type === 'bonus') small = `+${fmtInt(e.pts)}`;
    else if (e.type === 'bank') { cls += ' bank'; small = `+${fmtInt(e.pts)}`; }
    else if (e.type === 'lose') { cls += ' lose'; small = `-${fmtInt(e.pts)}`; }
    else if (e.type === 'warn') cls += ' warn';
    else if (e.type === 'tandem') cls += ' tandem';
    else if (e.type === 'sector' || e.type === 'lap') {
      small = fmtTime(e.t);
      if (e.delta !== null && e.delta !== undefined) small += ` ${e.delta <= 0 ? '−' : '+'}${Math.abs(e.delta).toFixed(3)}`;
      if (e.delta !== null && e.delta <= 0) cls += ' bank';
    }
    el.className = cls;
    el.innerHTML = `${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}`;
    this.feedEl.prepend(el);
    while (this.feedEl.children.length > 4) this.feedEl.lastChild.remove();
    setTimeout(() => el.remove(), 1950);
  }

  big(text) {
    const b = $('hudBig');
    b.textContent = text;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  }

  countdown(n, sub = '') {
    const el = $('introN');
    this.show('intro', true);
    el.textContent = n;
    el.className = 'intro-n tick' + (n === 'GO' ? ' go' : '');
    void el.offsetWidth;
    $('introSub').textContent = sub;
  }

  results(session, trackDef, rec, newBest) {
    const m = session.mode;
    $('resKicker').textContent = `${m.name.toUpperCase()} · ${trackDef.short.toUpperCase()}`;
    const sc = session.score;
    let medalHtml = '';
    if (m.time) {
      const md = session.medal();
      $('resTitle').textContent = md === 3 ? 'GOLD' : md === 2 ? 'SILVER' : md === 1 ? 'BRONZE' : 'TIME UP';
      medalHtml = `<span class="medal m${md}">${['NO MEDAL', 'BRONZE', 'SILVER', 'GOLD'][md]}</span><span class="note">Target ${fmtInt(session.target)}</span>`;
    } else $('resTitle').textContent = 'SESSION OVER';
    $('resScore').textContent = m.laps ? fmtTime(session.bestLap) : fmtInt(sc.total);
    $('resMedal').innerHTML = medalHtml + (newBest ? '<span class="medal m3">NEW RECORD</span>' : '');
    const cell = (k, v, pb) => `<div><small>${k}</small><b class="${pb ? 'pb' : ''}">${v}</b></div>`;
    const kmh = (v) => (this.units === 'mph' ? `${Math.round(v * 0.6214)} MPH` : `${Math.round(v)} KM/H`);
    let g = '';
    if (m.score) g += cell('BEST CHAIN', fmtInt(sc.best)) + cell('LONGEST DRIFT', `${session.longest.toFixed(1)} S`) + cell('MAX ANGLE', `${Math.round(session.maxAngle * 57.3)}°`);
    if (m.rival) g += cell('TANDEM TIME', `${session.tandemT.toFixed(1)} S`);
    if (m.laps) g += cell('LAPS', String(session.laps.filter((l) => l.valid).length)) + cell('LAST LAP', fmtTime(session.laps.length ? session.laps[session.laps.length - 1].t : 0));
    g += cell('TOP SPEED', kmh(session.topSpeed)) + cell('DRIFT TIME', `${session.driftTime.toFixed(1)} S`);
    g += cell('RECORD', m.laps ? fmtTime(rec.lap) : fmtInt(rec.best), newBest);
    $('resGrid').innerHTML = g;
    this.show('results', true);
  }

  toast(msg, info = false, ms = 5000) {
    const t = $('toast');
    t.textContent = msg; t.className = 'toast' + (info ? ' info' : '');
    t.hidden = false;
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => { t.hidden = true; }, ms);
  }
}

function swatchBg(p) {
  const hex = '#' + p.color.toString(16).padStart(6, '0');
  return `linear-gradient(135deg, ${hex} 0%, ${hex} 45%, rgba(255,255,255,.35) 52%, ${hex} 60%, #000 140%)`;
}
