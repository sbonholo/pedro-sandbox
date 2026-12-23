// Menus: the main menu and its pages (missions, character, weapons, upgrades, settings), the pause sheet,
// the "Kael has fallen" sheet and the mission results. Every button here does something real.
import { GUNS, GUN_ORDER } from '../actors/weapons.js';
import { SKINS } from '../actors/kael.js';
import { startTutorial } from './tutorial.js';
import { UPGRADES, ACH, SKIN_HINT, xpNeed, MAX_LEVEL } from '../game/progress.js';
import { PRESETS, ORDER, texLevelOf } from '../core/quality.js';
import { VERSION } from '../core/config.js';
import { fmtTime } from '../core/util.js';

const $ = (id) => document.getElementById(id);
const icon = (id) => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const MISSIONS = [
  { name: 'The Fallen City', text: 'Vael, forty-one days after the portals opened. Fight up the avenue, seal the tear, and reach the fortress under the beam.', built: true },
  { name: 'The Ancient Fortress', text: 'Behind the gate the Wardens sealed. What did they lock inside?' },
  { name: 'The Volcanic Wastes', text: 'Where the Colossi are poured from molten stone.' },
  { name: 'The Frozen Kingdom', text: 'A gate that never closed, under a mile of ice.' },
  { name: 'The Monster Citadel', text: 'The Devourer is waiting.' },
];
const CP_NAMES = ['Avenue of Dawn', 'Avenue cleared', 'Transit Plaza cleared', 'Portal sealed', 'The causeway', 'Fortress gate'];
const FIND = { rifle: 'Standard issue.', blaster: 'Warden cache at the Transit Plaza.', launcher: 'Warden cache at Portal Square.', cannon: 'Carried by the Alpha Brute.', sniper: 'Warden cache on the fortress causeway.' };
const STAT_NAMES = ['Damage', 'Fire rate', 'Range', 'Accuracy'];
const GFX = [
  ['scale', 'Resolution', 'Drops by itself if frames get slow', [[0.5, '50%'], [0.6, '60%'], [0.8, '80%'], [1, '100%']]],
  ['shadow', 'Shadows', 'Moonlight shadows', [[0, 'Off'], [1024, 'Low'], [2048, 'High'], [4096, 'Ultra']]],
  ['textures', 'Textures', 'Repaints every surface (a few seconds)', [['low', 'Low'], ['medium', 'Med'], ['high', 'High'], ['ultra', 'Ultra']]],
  ['fx', 'Effects', 'Sparks, smoke and lights', [[0.4, 'Low'], [0.7, 'Med'], [1, 'High'], [1.5, 'Ultra']]],
  ['msaa', 'Anti-aliasing', 'Smooths jagged edges', [[0, 'Off'], [2, '2x'], [4, '4x']]],
  ['refl', 'Reflections', 'Mirror on the wet street', [[0, 'Off'], [0.5, 'Half'], [1, 'Full']]],
  ['bloom', 'Glow', 'Light bleeding from bright things', [[false, 'Off'], [true, 'On']]],
];
// Where the camera sits behind each menu page, and which way Kael turns (0 = facing the beam).
export const SHOTS = {
  main: { p: [0.4, 1.45, -2.6], l: [3.9, 2.0, 17.1], fov: 44, yaw: 0.22 },
  missions: { p: [-6.5, 7.5, -17], l: [3, 12, 70], fov: 48, yaw: 0 },
  character: { p: [-1.75, 1.3, 5.3], l: [-0.66, 1.1, 2], fov: 36, yaw: -0.49 },
  weapons: { p: [-1.5, 1.35, 4.5], l: [-0.39, 1.12, 1.71], fov: 34, yaw: -0.9 },
  upgrades: { p: [-1.9, 1.5, 5.8], l: [-0.74, 1.05, 1.97], fov: 36, yaw: -0.3 },
  settings: { p: [0.4, 1.45, -2.6], l: [3.9, 2.0, 17.1], fov: 44, yaw: 0.22 },
};

export class Menu {
  constructor(game) {
    this.g = game; this.page = null; this.pauseView = 'main'; this.selGun = null; this.bench = null; this.confirmCb = null;
    document.addEventListener('click', (e) => this.click(e));
    document.addEventListener('input', (e) => { const el = e.target; if (el && el.dataset && el.dataset.range) this.range(el); });
  }
  get open_() { return !$('menu').hidden; }

  // ------------------------------------------------------------ main menu and pages
  open(page = 'main') {
    const g = this.g; this.page = page; $('menu').hidden = false; $('menu').classList.toggle('page', page !== 'main');
    $('mcol').innerHTML = this[page](); $('mcol').scrollTop = 0; g.menuShot(page);
    if (page === 'weapons') g.previewWeapon(this.selGun); else g.previewWeapon(null);
    const f = $('mcol').querySelector('.go') || $('mcol').querySelector('button'); if (f && !g.input.touch) f.focus({ preventScroll: true });
  }
  close() { $('menu').hidden = true; this.page = null; this.closeConfirm(); }
  refresh() { if (this.page) { const s = $('mcol').scrollTop; $('mcol').innerHTML = this[this.page](); $('mcol').scrollTop = s; } if (!$('pause').hidden) this.renderPause(); }
  back() { if (this.confirmCb) { this.closeConfirm(); return true; } if (this.page && this.page !== 'main') { this.g.audio.play('uiBack'); this.open('main'); return true; } return false; }

  head(title, extra = '') { return `<div class="phead"><button class="btn" data-go="main" aria-label="Back" style="padding:0 12px;font-size:20px">${icon('back')}</button><h2>${title}</h2>${extra}</div>`; }
  wallet() { const p = this.g.prog.p; return `<div class="wallet"><span>Level <b class="num">${p.level}</b></span><span>Shards <b class="num">${p.shards}</b></span></div>`; }

  main() {
    const d = this.g.data, m = d.mission, p = d.prog, can = m.cp >= 0;
    return `<div><h1 class="logo">MONSTERFALL</h1><p class="logo-sub">RISE OF THE LAST HERO</p></div>
      <nav class="main" aria-label="Main menu">
        <button data-do="continue" ${can ? 'class="go"' : 'disabled'}>Continue<small>${can ? 'The Fallen City: ' + esc(CP_NAMES[m.cp] || 'checkpoint') : 'No mission in progress'}</small></button>
        <button data-do="new" ${can ? '' : 'class="go"'}>New Game<small>Mission 1 from the beginning</small></button>
        <button data-go="missions">Missions<small>${m.best ? 'Best rank ' + m.best.rank : '1 of 5 built'}</small></button>
        <button data-go="character">Character<small>Level ${p.level}, ${Object.keys(p.ach).length} of ${ACH.length} achievements</small></button>
        <button data-go="weapons">Weapons<small>${p.guns.length} of 5 firearms found</small></button>
        <button data-go="upgrades">Upgrades<small>${p.shards} shards to spend</small></button>
        <button data-go="settings">Settings<small>Graphics, sound, controls</small></button>
      </nav>
      <div class="mfoot">Version ${VERSION}. Progress saves in this browser.</div>`;
  }

  missions() {
    const m = this.g.data.mission;
    return this.head('MISSIONS') + '<div class="pbody">' + MISSIONS.map((x, i) => {
      if (!x.built) return `<div class="row lock"><h3>${icon('lock')}${i + 1}. ${esc(x.name)}</h3><p>${esc(x.text)}</p><div class="chips"><span class="chip">Not built yet</span></div></div>`;
      const best = m.best ? `<span class="chip gold">Best: rank ${m.best.rank}, ${fmtTime(m.best.time)}</span>` : '<span class="chip">Not finished yet</span>';
      return `<div class="row sel"><h3>${icon('sword')}${i + 1}. ${esc(x.name)}</h3><p>${esc(x.text)}</p><div class="chips">${best}${m.cp >= 0 ? `<span class="chip">In progress: ${esc(CP_NAMES[m.cp] || '')}</span>` : ''}</div>
        <div class="split" style="justify-content:flex-start">${m.cp >= 0 ? '<button class="btn pri" data-do="continue">Continue</button><button class="btn" data-do="new">Restart</button>' : '<button class="btn pri" data-do="new">Start mission</button>'}</div></div>`;
    }).join('') + '</div>';
  }

  character() {
    const g = this.g, p = g.prog.p, s = g.prog.stats(), need = xpNeed(p.level), max = p.level >= MAX_LEVEL;
    const skins = Object.keys(SKINS).map((id) => {
      const k = SKINS[id], has = p.skins.includes(id), on = p.skin === id, c = k.energy.map((v) => Math.round(Math.min(1, v) * 255));
      return `<button class="row${on ? ' sel' : ''}${has ? '' : ' lock'}" ${has && !on ? `data-do="skin:${id}"` : 'disabled'}><h3><span class="sw" style="background:rgb(${c})"></span>${esc(k.name)}<span class="chip${on ? ' gold' : ''}" style="margin-left:auto">${on ? 'Equipped' : has ? 'Equip' : 'Locked'}</span></h3><p>${has ? 'Armour and energy colour.' : esc(SKIN_HINT[id])}</p></button>`;
    }).join('');
    const ach = ACH.map((a) => `<div class="row${p.ach[a.id] ? '' : ' lock'}" style="padding:7px 12px"><div class="split"><span><b>${esc(a.name)}</b> <span style="color:var(--muted)">${esc(a.text)}</span></span><span class="chip${p.ach[a.id] ? ' gold' : ''}">${p.ach[a.id] ? 'Done' : a.skin ? 'Unlocks armour' : '+40 shards'}</span></div></div>`).join('');
    return this.head('CHARACTER', this.wallet()) + `<div class="pbody">
      <div class="row"><h3>${icon('helm')}Kael, last Warden of Vael</h3>
        <div class="stat"><span>Level ${p.level}</span><div><i style="width:${max ? 100 : Math.round(p.xp / need * 100)}%"></i></div></div>
        <p class="num">${max ? 'Maximum level reached.' : `${p.xp} / ${need} experience to level ${p.level + 1}`}</p>
        <div class="chips"><span class="chip">Health ${Math.round(s.hp)}</span><span class="chip">Energy ${Math.round(s.energy)}</span><span class="chip">Sword ${Math.round(s.sword)}</span><span class="chip">Armour ${Math.round(s.armor * 100)}%</span></div></div>
      <span class="lbl">Armour appearance</span>${skins}
      <span class="lbl">Achievements (${Object.keys(p.ach).length} of ${ACH.length})</span>${ach}</div>`;
  }

  weapons() {
    const g = this.g, P = g.prog, t = g.input.touch;
    const sword = `<button class="row${this.selGun ? '' : ' sel'}" data-do="gun:"><h3>${icon('sword')}Energy Sword<span class="chip gold" style="margin-left:auto">Level ${P.lv('sword')} / 5</span></h3>
      <p>${t ? 'Tap Attack' : 'Attack'} five times for the full combo. Attack, attack, heavy: Rising Cleave. Hold heavy: Crescent Breaker. Dodge at the last moment, then attack: Riposte. Attack in the air: plunge.</p></button>`;
    const guns = GUN_ORDER.map((id, i) => {
      const d = GUNS[id], has = P.unlocked(id);
      return `<button class="row${this.selGun === id ? ' sel' : ''}${has ? '' : ' lock'}" ${has ? `data-do="gun:${id}"` : 'disabled'}><h3>${icon(has ? id : 'lock')}${esc(d.name)}<span class="chip${has ? ' gold' : ''}" style="margin-left:auto">${has ? 'Level ' + P.lv(id) + ' / 3' : 'Not found'}</span></h3>
        <p>${esc(has ? d.role : 'Where: ' + FIND[id])}</p>${d.stats.map((v, k) => `<div class="stat"><span>${STAT_NAMES[k]}</span><div><i style="width:${Math.round(v * 100)}%"></i></div></div>`).join('')}
        <p class="num">${has ? `Magazine ${P.stats().mag(id)}, reserve ${d.reserve}.${t ? '' : ' Key ' + (i + 2) + '.'}` : ''}</p></button>`;
    }).join('');
    return this.head('WEAPONS', this.wallet()) + `<div class="pbody">${sword}${guns}</div>`;
  }

  upgrades() {
    const P = this.g.prog; let out = '', grp = '';
    for (const u of UPGRADES) {
      if (u.group !== grp) { grp = u.group; out += `<span class="lbl">${grp}</span>`; }
      const l = P.lv(u.id), maxed = l >= u.max, locked = u.gun && !P.unlocked(u.id), cost = maxed ? 0 : u.cost(l), can = P.canBuy(u);
      out += `<div class="row${locked ? ' lock' : ''}"><div class="split"><div style="min-width:0;flex:1"><h3>${esc(u.name)}</h3><p>${esc(u.text)}</p><div class="pipbar" style="margin-top:6px">${Array.from({ length: u.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
        <button class="btn${can ? ' pri' : ''}" ${can ? `data-do="buy:${u.id}"` : 'disabled'}>${maxed ? 'Maxed' : locked ? 'Not found' : cost + ' shards'}</button></div></div>`;
    }
    return this.head('UPGRADES', this.wallet()) + `<div class="pbody"><p style="margin:0;color:var(--muted);font-size:13px">Shards drop from monsters, caches, level-ups and achievements.</p>${out}</div>`;
  }

  settings() { return this.head('SETTINGS') + `<div class="pbody">${this.settingsBody()}</div>`; }
  seg(key, opts, cur, cls = '') { return `<div class="seg ${cls}" data-set="${key}">${opts.map(([v, label]) => `<button data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}">${label}</button>`).join('')}</div>`; }
  settingsBody() {
    const g = this.g, s = g.settings, q = g.q, auto = !s.gfx.preset;
    const near = (opts, v) => opts.reduce((a, b) => (Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a))[0];
    const cur = { scale: near(GFX[0][3], q.scale), shadow: near(GFX[1][3], q.shadow), textures: texLevelOf(q), fx: near(GFX[3][3], q.fx), msaa: near(GFX[4][3], q.msaa), refl: near(GFX[5][3], q.refl), bloom: !!q.bloom };
    const set = (label, hint, ctl) => `<div class="set"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span>${ctl}</div>`;
    const range = (key, v, min, max, step, label) => `<input type="range" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${label}">`;
    const onoff = (key, v) => this.seg(key, [[false, 'Off'], [true, 'On']], !!v);
    const b = this.bench;
    return `<span class="lbl">Graphics</span>
      <div class="row">${this.seg('preset', [['auto', 'Auto'], ...ORDER.map((k) => [k, PRESETS[k].label])], auto ? 'auto' : s.gfx.preset, 'g3')}
        <p>${auto ? `Auto picked ${esc(q.label)} for this device and steps down by itself if the picture runs slowly.` : `${esc(q.label)} selected.`} Now drawing ${g.gfx.w} x ${g.gfx.h} pixels, textures use about ${g.mats.tg.memoryMB()} MB.</p>
        ${GFX.map(([k, label, hint, opts]) => set(label, hint, this.seg(k, opts, cur[k]))).join('')}
        ${set('Frame counter', 'Shows frames per second while playing', onoff('fps', s.fps))}
        ${g.state === 'menu' ? `<div class="split"><button class="btn" data-do="bench">Run benchmark</button><p style="flex:1;min-width:180px" aria-live="polite">${b && b.text ? esc(b.text) : 'Flies the camera through the city for 8 seconds and reports the real frame rate on this device.'}</p></div>` : `<p>${b && b.text ? esc(b.text) : 'A benchmark is in Settings on the main menu.'}</p>`}</div>
      <span class="lbl">Sound</span>
      <div class="row">${set('Master', '', range('master', s.master, 0, 1, 0.05, 'Master volume'))}${set('Music', '', range('music', s.music, 0, 1, 0.05, 'Music volume'))}${set('Effects', '', range('sfx', s.sfx, 0, 1, 0.05, 'Effects volume'))}</div>
      <span class="lbl">Controls</span>
      <div class="row">${set('Look speed', '', range('sens', s.sens, 0.4, 2.5, 0.05, 'Look speed'))}${set('Invert look up and down', '', onoff('invertY', s.invertY))}${set('Camera shake', '', onoff('shake', s.shake))}${set('Aim assist', 'Always on for touch and controllers', onoff('assist', s.assist))}
        <div class="split" style="justify-content:flex-start"><button class="btn" data-do="controls">View controls</button></div></div>
      <span class="lbl">Game</span>
      <div class="row">${set('Difficulty', 'Monster health and damage', this.seg('diff', [['story', 'Story'], ['normal', 'Normal'], ['hard', 'Hard']], s.diff))}
        <div class="split" style="justify-content:flex-start"><button class="btn danger" data-do="reset">Reset all progress</button></div></div>`;
  }

  controlsBody() {
    const row = (k, t) => `<kbd>${k}</kbd><span>${t}</span>`;
    if (this.g.input.touch) return `<div class="keys">${row('Left side', 'Drag to move: a little to walk, all the way to run. Keep running and he sprints.')}${row('Right side', 'Drag to look around.')}${row('Attack', 'Tap for sword combos. With a firearm: hold to aim and fire.')}${row('Heavy', 'Tap for a heavy cut, hold to charge a breaker.')}${row('Dodge', 'Roll. Dodge at the last moment for a Perfect Dodge.')}${row('Weapon', 'Swap between the sword and the firearm.')}${row('Diamonds', 'Dash, Blast, Wave, Shield and the Ultimate Form.')}${row('Gold button', 'Appears for finishers and things to examine.')}</div>`;
    return `<div class="keys">${row('W A S D', 'Move')}${row('Mouse', 'Look (click the view first)')}${row('Left click', 'Attack, or fire')}${row('Right click', 'Heavy attack (hold to charge), or aim')}${row('Shift', 'Tap to dodge')}${row('Sprint', 'Keep running in the open and he breaks into a sprint')}${row('Space', 'Jump (hold for a higher jump). Attack in the air to plunge')}${row('C', 'Slide while sprinting')}${row('1 to 6, Tab, wheel', 'Sword and firearms')}${row('R', 'Reload')}${row('Q E F Z', 'Dash, Blast, Wave, Shield')}${row('X', 'Ultimate Form when the gold bar is full')}${row('G', 'Finisher, and examine')}${row('T', 'Lock on to a monster')}${row('Esc or P', 'Pause')}</div>
      <p style="margin:0;color:var(--muted);font-size:13px">Controllers: left stick move, right stick look, A jump, B dodge, X attack, Y heavy, bumpers Wave and Blast, triggers aim and fire, D-pad for Shield, examine, reload and Ultimate, left stick click to dash.</p>`;
  }

  // ------------------------------------------------------------ sheets
  renderPause() {
    const v = this.pauseView, el = $('pause').firstElementChild;
    if (v === 'settings') el.innerHTML = `<div class="phead"><button class="btn" data-do="p-main" aria-label="Back" style="padding:0 12px;font-size:20px">${icon('back')}</button><h2 style="text-align:left;font-size:20px">Settings</h2></div><div class="pbody">${this.settingsBody()}</div>`;
    else if (v === 'controls') el.innerHTML = `<div class="phead"><button class="btn" data-do="p-main" aria-label="Back" style="padding:0 12px;font-size:20px">${icon('back')}</button><h2 style="text-align:left;font-size:20px">Controls</h2></div>${this.controlsBody()}<div class="acts"><button class="btn" data-do="learn">Play the tutorial</button></div>`;
    else el.innerHTML = `<h2>Paused</h2><div class="acts"><button class="btn pri" data-do="resume">Resume</button><button class="btn" data-do="restart">Restart from checkpoint</button><button class="btn" data-do="p-settings">Settings</button><button class="btn" data-do="p-controls">Controls</button><button class="btn" data-do="quit">Quit to main menu</button></div>`;
  }
  showPause(on) { $('pause').hidden = !on; if (on) { this.pauseView = 'main'; this.renderPause(); const b = $('pause').querySelector('.pri'); if (b && !this.g.input.touch) b.focus(); } else this.closeConfirm(); }
  showOver(on) { $('over').hidden = !on; if (on && !this.g.input.touch) $('overGo').focus(); }
  showResults(d) {
    const g = this.g;
    $('resBody').innerHTML = `<span class="lbl" style="text-align:center">Mission 1 complete</span><h2>THE FALLEN CITY</h2><div class="rank" aria-label="Rank ${d.rank}">${d.rank}</div>
      <div class="grid2 num"><span>Time</span><b>${fmtTime(d.time)}</b><span>Monsters defeated</span><b>${d.kills}</b><span>Longest combo</span><b>${d.combo} hits</b><span>Damage taken</span><b>${d.taken}</b><span>Times fallen</span><b>${d.deaths}</b><span>Reward</span><b>+${d.shards} shards, +${d.xp} experience</b></div>
      <p style="margin:0;color:var(--muted);font-size:13px;text-align:center">Kael now knows the name of his enemy. The next mission, The Ancient Fortress, is not built yet.</p>
      <div class="acts"><button class="btn pri" data-do="quit">Main menu</button><button class="btn" data-do="new!">Play again</button></div>`;
    $('results').hidden = false; if (!g.input.touch) $('results').querySelector('.pri').focus();
  }
  hideSheets() { $('pause').hidden = true; $('over').hidden = true; $('results').hidden = true; this.closeConfirm(); }

  // A yes / no question drawn in the page (browser pop-ups are blocked inside the artifact frame).
  confirm(title, text, yes, cb) {
    this.closeConfirm(); const d = document.createElement('div'); d.className = 'sheet'; d.id = 'confirm'; d.style.zIndex = 55;
    d.innerHTML = `<div role="alertdialog" aria-label="${esc(title)}"><h2 style="font-size:20px">${esc(title)}</h2><p style="margin:0;text-align:center;color:var(--muted)">${esc(text)}</p><div class="acts"><button class="btn pri" data-do="yes">${esc(yes)}</button><button class="btn" data-do="no">Cancel</button></div></div>`;
    document.body.appendChild(d); this.confirmCb = cb; d.querySelector('[data-do="no"]').focus();
  }
  closeConfirm() { const c = $('confirm'); if (c) c.remove(); this.confirmCb = null; }
  info(title, bodyHTML) {
    this.closeConfirm(); const d = document.createElement('div'); d.className = 'sheet'; d.id = 'confirm'; d.style.zIndex = 55;
    d.innerHTML = `<div role="dialog" aria-label="${esc(title)}"><h2 style="font-size:20px">${esc(title)}</h2>${bodyHTML}<div class="acts"><button class="btn pri" data-do="no">Close</button></div></div>`;
    document.body.appendChild(d); this.confirmCb = () => {}; d.querySelector('button').focus();
  }

  // ------------------------------------------------------------ input
  click(e) {
    const g = this.g, el = e.target.closest ? e.target.closest('[data-go], [data-do], [data-set] > button') : null; if (!el || el.disabled) return;
    g.audio.start();
    if (el.dataset.go) { g.audio.play(el.dataset.go === 'main' ? 'uiBack' : 'ui'); this.open(el.dataset.go); return; }
    if (el.parentElement && el.parentElement.dataset.set) { g.audio.play('ui'); this.setting(el.parentElement.dataset.set, el.dataset.v); return; }
    const [act, arg] = el.dataset.do.split(':');
    const newGame = () => { g.audio.play('uiGo'); g.startMission(-1); };
    switch (act) {
      case 'continue': g.audio.play('uiGo'); g.startMission(g.data.mission.cp); break;
      case 'new': if (g.data.mission.cp >= 0) this.confirm('Start again?', 'The mission restarts from the beginning. Kael keeps his level, weapons, upgrades and shards.', 'Restart mission', newGame); else newGame(); break;
      case 'new!': newGame(); break;
      case 'resume': g.audio.play('ui'); g.pause(false); break;
      case 'restart': g.audio.play('uiGo'); g.respawn(); break;
      case 'quit': g.audio.play('uiBack'); g.toMenu(); break;
      case 'p-main': case 'p-settings': case 'p-controls': g.audio.play('ui'); this.pauseView = act.slice(2); this.renderPause(); break;
      case 'learn': g.audio.play('uiGo'); this.pauseView = 'main'; g.pause(false); startTutorial(g, true); break;
      case 'controls': g.audio.play('ui'); this.info('Controls', this.controlsBody()); break;
      case 'skin': g.audio.play('uiGo'); g.prog.setSkin(arg); break;
      case 'gun': g.audio.play('swap'); this.selGun = arg || null; g.previewWeapon(this.selGun); this.refresh(); break;
      case 'buy': { const u = UPGRADES.find((x) => x.id === arg); if (u && g.prog.buy(u)) g.audio.play('levelup'); else g.audio.play('deny'); break; }
      case 'bench': g.audio.play('uiGo'); g.runBenchmark(); break;
      case 'reset': this.confirm('Reset all progress?', 'Level, weapons, upgrades, achievements and the mission checkpoint are erased. Settings are kept.', 'Erase progress', () => { g.resetProgress(); }); break;
      case 'yes': { const cb = this.confirmCb; this.closeConfirm(); g.audio.play('ui'); if (cb) cb(); break; }
      case 'no': g.audio.play('uiBack'); this.closeConfirm(); break;
    }
  }
  setting(key, raw) {
    const g = this.g, s = g.settings, v = raw === 'true' ? true : raw === 'false' ? false : isNaN(+raw) ? raw : +raw;
    if (key === 'preset') { s.gfx.preset = v === 'auto' ? null : v; s.gfx.auto = v === 'auto'; s.gfx.over = {}; g.applyGraphics(); } else if (GFX.some((x) => x[0] === key)) { s.gfx.over[key] = v; g.applyGraphics(); } else { s[key] = v; g.applySettings(); }
    g.save(); this.refresh();
  }
  range(el) { const g = this.g; g.settings[el.dataset.range] = +el.value; g.applySettings(); if (el.dataset.range !== 'sens') g.audio.play('ui'); clearTimeout(this.saveT); this.saveT = setTimeout(() => g.save(), 400); }
}
