// Menus, panels and the in-match HUD. Plain DOM over the 3D canvas. Every button carries data-act (and maybe
// data-arg); one click listener routes them to the callbacks the game passes in. No button exists without one.
import { ARENAS, ARENA_ORDER } from '../sim/arenas.js';
import { MODES, MODE_ORDER, TEAMS } from '../sim/match.js';
import { ABILITIES, ABILITY_ORDER } from '../sim/player.js';
import { xpFor, rankOf, RANKS, SLOTS, OUTFITS, COLORS, BODY_LIST, ACHIEVEMENTS, EMOTES, CAST, unlocked, unlockText, abilityUnlocked, challengeDef, DAILY_XP, WEEKLY_XP, dayKey, MAX_LEVEL } from '../meta/progress.js';
import { boardKey } from '../core/board.js';
import { fmtTime, ordinal } from '../core/util.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const hex = (h) => '#' + h.toString(16).padStart(6, '0');
const PICS = {
  vertical: 'radial-gradient(circle at 50% 120%, #ffb422 0, rgba(255,180,34,0) 46%), repeating-linear-gradient(90deg, rgba(120,170,255,.22) 0 2px, transparent 2px 22px), linear-gradient(180deg, #0c1836, #05070f)',
  industrial: 'radial-gradient(circle at 20% 30%, #ffd9a6 0, rgba(255,217,166,0) 30%), radial-gradient(circle at 70% 120%, #ff7a2a 0, rgba(255,122,42,0) 50%), linear-gradient(180deg, #3a2414, #0b0806)',
  skyline: 'radial-gradient(circle at 78% 22%, #fff 0, rgba(255,255,255,0) 22%), linear-gradient(180deg, #2f6fd6, #8fc3f5 62%, #f3f7fb 62%, #dfe9f5)',
  aqua: 'radial-gradient(circle at 50% -20%, #bff6ff 0, rgba(191,246,255,0) 55%), linear-gradient(180deg, #0d7a8c, #06405e 60%, #021a2e)',
};
const PRESET_NAMES = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', cinematic: 'Cinematic' };

export class Hud {
  constructor(cb, P, board) {
    this.cb = cb; this.P = P; this.board = board; this.sheet = null; this.tab = {}; this.cache = {}; this.bannerT = 0; this.toastT = 0; this.confirm = null;
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
      const act = el.dataset.act, arg = el.dataset.arg;
      cb.click(act);
      this.act(act, arg, el);
    });
    document.addEventListener('change', (e) => { if (e.target.id === 'nameIn') { const v = e.target.value.replace(/[^\w \-.]/g, '').trim().slice(0, 12) || 'Rookie'; e.target.value = v; cb.setName(v); } });
    addEventListener('resize', () => this.layout()); this.layout();
  }
  layout() { $('rotate').hidden = !(this.inMatch && this.touch && innerHeight > innerWidth * 1.15); }
  act(a, arg, el) {
    const cb = this.cb;
    switch (a) {
      case 'play': cb.play(false); break;
      case 'ranked': cb.play(true); break;
      case 'open': this.open(arg); break;
      case 'close': this.close(); break;
      case 'tab': this.tab[this.sheet] = arg; this.render(); break;
      case 'mode': cb.pick(arg, null); this.render(); break;
      case 'arena': cb.pick(null, arg); this.render(); break;
      case 'daily': cb.pick('speed', 'daily'); this.render(); break;
      case 'body': cb.setBody(arg); this.render(); break;
      case 'ability': cb.setAbility(arg); this.render(); break;
      case 'equip': { const [slot, id] = arg.split(':'); cb.equip(slot, id); this.render(); break; }
      case 'emote': cb.emote(Number(arg)); break;
      case 'set': { const [k, v] = arg.split(':'); cb.setSetting(k, v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : isNaN(Number(v)) ? v : Number(v)); this.render(); break; }
      case 'pause': cb.pause(); break;
      case 'resume': cb.resume(); break;
      case 'quit': cb.quit(); break;
      case 'again': cb.again(); break;
      case 'next': cb.next(); break;
      case 'skip': cb.skip(); break;
      case 'reset': if (this.confirm === 'reset') { this.confirm = null; cb.reset(); } else { this.confirm = 'reset'; this.render(); } break;
      case 'noreset': this.confirm = null; this.render(); break;
    }
  }

  // ------------------------------------------------------------------------------------------------ menu
  menu(pick) {
    const P = this.P, r = rankOf(P.rating), m = $('menu');
    const ch = P.ch.daily.map((c) => this.chRow(c, false)).join('');
    const arenaName = pick.arena === 'daily' ? 'Daily course' : ARENAS[pick.arena].name;
    m.innerHTML = `
      <div class="menu-col">
        <div><div class="logo"><span class="l1" data-t="Break">Break</span><span class="l2">point</span></div>
        <p class="tagline">Twenty players. One arena that keeps falling apart.</p></div>
        <div class="play-row">
          <button class="btn primary" data-act="play">Play ${ic('play')}</button>
          <button class="next-up cut" data-act="open" data-arg="modes"><span><b>${esc(MODES[pick.mode].name)}</b><small>${esc(arenaName)}</small></span><span class="chg">Change</span></button>
        </div>
        <div class="menu-grid">
          <button class="btn" data-act="open" data-arg="modes">${ic('modes')}Game modes</button>
          <button class="btn" data-act="open" data-arg="character">${ic('char')}Character</button>
          <button class="btn" data-act="open" data-arg="locker">${ic('locker')}Locker</button>
          <button class="btn" data-act="open" data-arg="ranked">${ic('rank')}Ranked</button>
          <button class="btn" data-act="open" data-arg="boards">${ic('board')}Leaderboards</button>
          <button class="btn" data-act="open" data-arg="challenges">${ic('check')}Challenges</button>
          <button class="btn" data-act="open" data-arg="settings">${ic('gear')}Settings</button>
          <button class="btn" data-act="open" data-arg="help">${ic('help')}How to play</button>
        </div>
        <div class="ver">Version ${this.cb.version} · 19 computer players · saved on this device</div>
      </div>
      <div class="side">
        <div class="card cut pcard">
          <div class="who"><b>${esc(P.name)}</b><span class="lv">Level ${P.level}</span></div>
          <div class="xpbar"><i style="width:${P.level >= MAX_LEVEL ? 100 : Math.round(P.xp / xpFor(P.level) * 100)}%"></i></div>
          <div class="sub"><span><i class="rank-dot" style="background:${r.color}"></i>${r.name} · ${P.rating}</span><span>${P.stats.wins} ${P.stats.wins === 1 ? 'win' : 'wins'}</span></div>
        </div>
        <div class="card cut daily"><h3>Today's challenges</h3><div class="ch-list">${ch}</div></div>
      </div>`;
    m.hidden = false;
  }
  chRow(c, weekly) {
    const d = challengeDef(c.id, weekly); if (!d) return '';
    return `<div class="ch${c.done ? ' done' : ''}"><div class="t"><span>${esc(d.text)}</span><span class="num">${c.done ? 'Done' : c.n + ' / ' + d.goal}</span></div><div class="xpbar"><i style="width:${Math.round(c.n / d.goal * 100)}%"></i></div></div>`;
  }
  hideMenu() { $('menu').hidden = true; }

  // ------------------------------------------------------------------------------------------------ sheets
  open(name, data) { this.sheet = name; this.data = data || null; this.confirm = null; this.render(); this.cb.sheet(name); const f = $('sheet').querySelector('[data-focus]') || $('sheet').querySelector('button'); if (f) f.focus({ preventScroll: true }); }
  close() { if (!this.sheet) return; const was = this.sheet; this.sheet = null; $('sheet').hidden = true; this.cb.sheet(null, was); }
  panel(title, body, foot = '', clear = false, closable = true) {
    const s = $('sheet'); s.className = clear ? 'clear' : '';
    s.innerHTML = `<section class="panel" role="dialog" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2>${closable ? `<button class="x" data-act="close" aria-label="Close">${ic('x')}</button>` : ''}</header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</section>`;
    s.hidden = false;
  }
  tabs(list, cur) { return `<div class="tabs" role="tablist">${list.map(([id, label]) => `<button role="tab" aria-selected="${id === cur}" data-act="tab" data-arg="${id}">${esc(label)}</button>`).join('')}</div>`; }
  seg(key, opts, cur) { return `<div class="seg">${opts.map(([v, label]) => `<button aria-pressed="${String(v) === String(cur)}" data-act="set" data-arg="${key}:${v}">${esc(label)}</button>`).join('')}</div>`; }
  render() {
    const n = this.sheet; if (!n) return;
    const keep = $('sheet').querySelector('.body'), top = keep ? keep.scrollTop : 0;
    this['s_' + n]();
    const b = $('sheet').querySelector('.body'); if (b && keep) b.scrollTop = top;
  }

  s_modes() {
    const pick = this.cb.picked();
    const modes = MODE_ORDER.map((id) => `<button class="opt" aria-pressed="${pick.mode === id}" data-act="mode" data-arg="${id}"><b>${esc(MODES[id].name)}</b><small>${esc(MODES[id].text)}</small></button>`).join('');
    const speed = pick.mode === 'speed';
    const arenas = ARENA_ORDER.map((id) => `<button class="opt" aria-pressed="${pick.arena === id}" data-act="arena" data-arg="${id}"><div class="arena-pic" style="background:${PICS[id]}"></div><b>${esc(ARENAS[id].name)}${speed ? ' course' : ''}</b><small>${speed ? this.bestLine(id) : esc(ARENAS[id].blurb)}</small></button>`).join('');
    const daily = speed ? `<button class="opt" aria-pressed="${pick.arena === 'daily'}" data-act="daily"><div class="arena-pic" style="background:linear-gradient(120deg,#ffc21a,#ff5d6c)"></div><b>Daily course</b><small>A new course every day, the same for everyone.</small></button>` : '';
    this.panel('Game modes', `<div><div class="lbl">Mode</div><div class="grid wide" style="margin-top:8px">${modes}</div></div><div><div class="lbl">${speed ? 'Course' : 'Arena'}</div><div class="grid wide" style="margin-top:8px">${arenas}${daily}</div></div>`,
      `<button class="btn primary" data-act="play" data-focus>Play ${ic('play')}</button>`);
  }
  bestLine(id) { const t = this.P.stats.speedBest[id]; return t ? 'Your best: ' + fmtTime(t) : 'No time yet'; }

  s_character() {
    const P = this.P;
    const bodies = BODY_LIST.map((b) => { const ok = unlocked(P, b); return `<button class="opt${ok ? '' : ' locked'}" aria-pressed="${P.body === b.id}" ${ok ? '' : 'disabled'} data-act="body" data-arg="${b.id}"><b>${esc(b.name)}</b><small>${esc(b.text)}</small>${ok ? '' : `<span class="lock">${esc(unlockText(b))}</span>`}</button>`; }).join('');
    const abil = ABILITY_ORDER.map((id) => { const a = ABILITIES[id], ok = abilityUnlocked(P, id); return `<button class="opt${ok ? '' : ' locked'}" aria-pressed="${P.ability === id}" ${ok ? '' : 'disabled'} data-act="ability" data-arg="${id}"><b>${ic(id)} ${esc(a.name)}</b><small>${esc(a.text)} Ready again after ${a.cd} s.</small>${ok ? '' : `<span class="lock">Reach level ${a.level}</span>`}</button>`; }).join('');
    const em = EMOTES.map((e, i) => `<button class="btn small ghost" data-act="emote" data-arg="${i + 1}">${esc(e)}</button>`).join('');
    this.panel('Character', `<div class="field"><label for="nameIn">Your name</label><input id="nameIn" type="text" maxlength="12" value="${esc(P.name)}" autocomplete="off" spellcheck="false"></div>
      <div><div class="lbl">Body</div><p class="note">Every body runs and jumps exactly the same.</p><div class="grid" style="margin-top:8px">${bodies}</div></div>
      <div><div class="lbl">Ability</div><p class="note">Pick one to take into the match.</p><div class="grid wide" style="margin-top:8px">${abil}</div></div>
      <div><div class="lbl">Emotes (keys 1 to 4 in a match)</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${em}</div></div>`, '', true);
  }

  s_locker() {
    const P = this.P, cur = this.tab.locker || 'outfit', slot = SLOTS.find((s) => s[0] === cur) || SLOTS[0];
    const items = slot[2].map((it) => {
      const ok = unlocked(P, it), on = P.look[slot[0]] === it.id;
      const sw = slot[2] === OUTFITS ? `<span class="sw"><i style="background:${hex(it.primary)}"></i><i style="background:${hex(it.secondary)}"></i><i style="background:${hex(it.accent)}"></i></span>` : slot[2] === COLORS && it.hex != null ? `<span class="sw"><i style="background:${hex(it.hex)}"></i></span>` : '';
      return `<button class="opt${ok ? '' : ' locked'}" aria-pressed="${on}" ${ok ? '' : 'disabled'} data-act="equip" data-arg="${slot[0]}:${it.id}">${sw}<b>${esc(it.name)}</b>${ok ? '' : `<span class="lock">${esc(unlockText(it))}</span>`}</button>`;
    }).join('');
    this.panel('Locker', `${this.tabs(SLOTS.map((s) => [s[0], s[1]]), slot[0])}<div class="grid">${items}</div><p class="note">Everything here is for looks only and is unlocked by playing. Nothing is for sale.</p>`, '', true);
  }

  s_ranked() {
    const P = this.P, r = rankOf(P.rating);
    const ladder = RANKS.map((x, i) => `<div class="row${i === r.index ? ' me' : ''}"><span class="pl"><i class="rank-dot" style="background:${x.color}"></i></span><b>${x.name}</b><span class="v num">${x.at}+</span></div>`).join('');
    this.panel('Ranked', `<div class="kv"><div><b style="color:${r.color}">${r.name}</b><span>Your division</span></div><div><b class="num">${P.rating}</b><span>Rating</span></div><div><b class="num">${r.next ? r.next.at - P.rating : 0}</b><span>${r.next ? 'Points to ' + r.next.name : 'Top division'}</span></div></div>
      <div class="xpbar"><i style="width:${r.next ? Math.round(r.into / r.span * 100) : 100}%;background:${r.color}"></i></div>
      <p class="lead">A ranked match is Classic Survival in a random arena. Finish in the top half and your rating goes up; finish lower and it drops. Bots get better as you climb.</p>
      <div class="rows">${ladder}</div>`, `<button class="btn primary" data-act="ranked" data-focus>Play ranked ${ic('play')}</button>`);
  }

  s_boards() {
    const P = this.P, cur = this.tab.boards || 'speed', B = this.board;
    let body = '';
    if (cur === 'speed') {
      const sub = this.tab.boardArena || 'daily', today = dayKey(), key = sub === 'daily' ? boardKey(null, today) : boardKey(sub);
      const chips = this.seg2([['daily', 'Daily'], ...ARENA_ORDER.map((a) => [a, ARENAS[a].name.replace('The ', '')])], sub);
      let rows = '';
      if (B && B.shared) {
        const top = B.top(key, 20);
        rows = top.length ? top.map((e, i) => `<div class="row${e.me ? ' me' : ''}"><span class="pl num">${i + 1}</span><b>${esc((this.names && this.names[e.id]) || (e.me ? P.name : 'Player'))}</b><span class="v num">${fmtTime(e.t)}</span></div>`).join('') : '<p class="note">No times yet. Be the first.</p>';
        const ids = top.map((e) => e.id).filter((id) => !(this.names && this.names[id]));
        if (ids.length && !this.namesBusy) { this.namesBusy = true; B.names(ids).then((n) => { this.names = this.names || {}; for (const id of ids) this.names[id] = (n[id] && typeof n[id].name === 'string' && n[id].name) || 'Player'; this.namesBusy = false; if (this.sheet === 'boards') this.render(); }); }
        body = `<p class="lead">Fastest Speed Run times from everyone who plays through this link.${B.canWrite ? '' : ' You can see the board; to add your own times, ask for edit access to the game.'}</p>${chips}<div class="rows">${rows}</div>`;
      } else {
        const t = sub === 'daily' ? (P.stats.daily && P.stats.daily.day === today ? P.stats.daily.t : 0) : P.stats.speedBest[sub];
        body = `<p class="lead">Your best Speed Run times on this device. Open the game from its Claude link to see everyone's times.</p>${chips}<div class="rows">${t ? `<div class="row me"><span class="pl num">1</span><b>${esc(P.name)}</b><span class="v num">${fmtTime(t)}</span></div>` : '<p class="note">No time yet on this course.</p>'}</div>`;
      }
    } else if (cur === 'ladder') {
      const all = CAST.map((c) => ({ name: c.name, rating: c.rating })).concat([{ name: P.name, rating: P.rating, me: true }]).sort((a, b) => b.rating - a.rating), i = all.findIndex((x) => x.me);
      const from = Math.max(0, Math.min(all.length - 12, i - 6)), slice = all.slice(from, from + 12);
      body = `<p class="lead">You and the 60 computer players you meet in matches, by ranked rating. You are ${ordinal(i + 1)} of ${all.length}.</p><div class="rows">${slice.map((e, k) => { const r = rankOf(e.rating); return `<div class="row${e.me ? ' me' : ''}"><span class="pl num">${from + k + 1}</span><b><i class="rank-dot" style="background:${r.color}"></i>${esc(e.name)}${e.me ? '' : ' <span class="note">bot</span>'}</b><span class="v num">${e.rating}</span></div>`; }).join('')}</div>`;
    } else {
      const S = P.stats, h = P.history.map((m) => `<div class="row"><span class="pl num">${m.place}</span><b>${esc(MODES[m.mode].name)} · ${esc(m.arena === 'daily' ? 'Daily course' : ARENAS[m.arena].name)}${m.ranked ? ' · ranked' : ''}</b><span class="v num">${fmtTime(m.time, false)}</span></div>`).join('');
      body = `<div class="kv"><div><b class="num">${S.matches}</b><span>Matches</span></div><div><b class="num">${S.wins}</b><span>Wins</span></div><div><b class="num">${S.top3}</b><span>Top 3 finishes</span></div><div><b class="num">${S.bestStreak}</b><span>Best win streak</span></div><div><b class="num">${S.jumps}</b><span>Jumps</span></div><div><b class="num">${(S.dist / 1000).toFixed(1)} km</b><span>Distance run</span></div></div><div><div class="lbl">Last matches</div><div class="rows" style="margin-top:8px">${h || '<p class="note">Play a match and it will show up here.</p>'}</div></div>`;
    }
    this.panel('Leaderboards', `${this.tabs([['speed', 'Speed Run'], ['ladder', 'Bot ladder'], ['me', 'My record']], cur)}${body}`);
    $('sheet').querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => { this.tab.boardArena = b.dataset.sub; this.cb.click(); this.render(); }));
  }
  seg2(opts, cur) { return `<div class="seg">${opts.map(([v, label]) => `<button aria-pressed="${v === cur}" data-sub="${v}">${esc(label)}</button>`).join('')}</div>`; }

  s_challenges() {
    const P = this.P, cur = this.tab.challenges || 'daily';
    let body;
    if (cur === 'ach') body = `<div class="grid wide">${ACHIEVEMENTS.map((a) => `<div class="opt${P.ach[a.id] ? '' : ' locked'}" ${P.ach[a.id] ? 'aria-pressed="true"' : ''}><b>${esc(a.name)}</b><small>${esc(a.text)}</small><small>${P.ach[a.id] ? 'Earned' : '+' + a.xp + ' XP'}${a.reward ? ' · ' + esc(a.reward) : ''}</small></div>`).join('')}</div>`;
    else { const w = cur === 'weekly', list = w ? P.ch.weekly : P.ch.daily; body = `<p class="lead">${w ? `Three challenges a week, worth ${WEEKLY_XP} XP each. New ones every Monday.` : `Three challenges a day, worth ${DAILY_XP} XP each. New ones at midnight. You have played ${P.days.run} day${P.days.run === 1 ? '' : 's'} in a row.`}</p><div class="ch-list">${list.map((c) => this.chRow(c, w)).join('')}</div>`; }
    this.panel('Challenges', `${this.tabs([['daily', 'Daily'], ['weekly', 'Weekly'], ['ach', 'Achievements']], cur)}${body}`);
  }

  s_settings() {
    const s = this.P.settings, q = this.cb.quality(), cur = this.tab.settings || 'graphics', inMatch = this.inMatch;
    const row = (label, note, ctl) => `<div class="setting"><span>${label}${note ? `<small>${note}</small>` : ''}</span>${ctl}</div>`;
    let body;
    if (cur === 'graphics') body = row('Quality', 'Sets everything below at once.', this.seg('preset', Object.entries(PRESET_NAMES), q.preset))
      + row('Picture size', 'Smaller is faster.', this.seg('scale', [[0.5, '50%'], [0.67, '67%'], [0.85, '85%'], [1, '100%']], s.scale))
      + row('Shadows', '', this.seg('shadows', [['off', 'Off'], ['low', 'Low'], ['med', 'Medium'], ['high', 'High']], q.shadowKey))
      + row('Textures', 'Changes at the next match.', this.seg('textures', [['low', 'Low'], ['med', 'Medium'], ['high', 'High']], q.texKey))
      + row('Effects', 'Particles, glow and soft shading.', this.seg('effects', [['low', 'Low'], ['med', 'Medium'], ['high', 'High']], q.fxKey))
      + row('View distance', '', this.seg('view', [['near', 'Near'], ['far', 'Far']], s.view))
      + row('Smooth edges', '', this.seg('aa', [[0, 'Off'], [2, '2×'], [4, '4×']], q.msaa))
      + row('Motion blur', '', this.seg('blur', [[false, 'Off'], [true, 'On']], s.blur))
      + row('Frame limit', 'V-sync is always on in a browser.', this.seg('fps', [[30, '30'], [60, '60'], [0, 'Screen']], s.fps))
      + `<p class="note">${inMatch ? 'Some changes apply at the next match. ' : ''}The game lowers the picture size by itself if it runs slowly. Now: ${esc(this.cb.perfLine())}</p>`;
    else if (cur === 'sound') body = row('Sound effects', '', this.seg('sound', [[false, 'Off'], [true, 'On']], s.sound)) + row('Effects volume', '', this.seg('vol', [[0.3, 'Low'], [0.55, 'Medium'], [0.8, 'High'], [1, 'Max']], s.vol))
      + row('Music', '', this.seg('music', [[false, 'Off'], [true, 'On']], s.music)) + row('Music volume', '', this.seg('mvol', [[0.3, 'Low'], [0.6, 'Medium'], [0.85, 'High']], s.mvol));
    else if (cur === 'controls') body = row('Look speed', '', this.seg('sens', [[0.6, 'Slow'], [1, 'Normal'], [1.5, 'Fast']], s.sens))
      + row('Camera follows you', 'Turns to face the way you run.', this.seg('follow', [[false, 'Off'], [true, 'On']], s.follow))
      + row('Always sprint', 'Shift then walks instead.', this.seg('alwaysSprint', [[false, 'Off'], [true, 'On']], s.alwaysSprint))
      + row('Name tags', '', this.seg('tags', [[false, 'Off'], [true, 'On']], s.tags))
      + row('Camera shake', '', this.seg('shake', [[false, 'Off'], [true, 'On']], s.shake));
    else body = this.confirm === 'reset' ? `<p class="lead">This deletes your level, rank, unlocks and records on this device. It cannot be undone.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn warn" data-act="reset">Delete everything</button><button class="btn ghost" data-act="noreset">Keep my progress</button></div>`
      : `<p class="lead">Your progress is saved in this browser only. It is not sent anywhere. Clearing the browser's site data also clears it.</p><div><button class="btn warn" data-act="reset">Reset my progress</button></div>`;
    this.panel('Settings', `${this.tabs([['graphics', 'Graphics'], ['sound', 'Sound'], ['controls', 'Controls'], ['data', 'Saved data']], cur)}${body}`);
  }

  s_help() {
    const t = this.cb.isTouch();
    const keys = t ? `<div class="keys"><kbd>Left thumb</kbd><span>Move. Push all the way to sprint.</span><kbd>Right thumb</kbd><span>Drag to look around.</span><kbd>Big button</kbd><span>Jump. Hold it longer to jump higher.</span><kbd>Slide button</kbd><span>Slide under high bars.</span><kbd>Yellow button</kbd><span>Your ability.</span></div>`
      : `<div class="keys"><kbd>W A S D</kbd><span>Move</span><kbd>Mouse</kbd><span>Look (click the game first). Arrow keys also turn the camera.</span><kbd>Space</kbd><span>Jump. Hold it longer to jump higher.</span><kbd>Shift</kbd><span>Sprint</span><kbd>C</kbd><span>Slide</span><kbd>E</kbd><span>Use your ability (or right mouse button)</span><kbd>1 2 3 4</kbd><span>Emotes</span><kbd>Esc</kbd><span>Pause</span></div><p class="note">A gamepad works too: left stick moves, A jumps, B slides, X uses the ability.</p>`;
    this.panel('How to play', `<p class="lead">Stay on the arena longer than everyone else. Fall off and you are out.</p>
      <div class="grid wide">
        <div class="opt"><b>Flashing red floor</b><small>It is about to drop. Get off it.</small></div>
        <div class="opt"><b>Green floor</b><small>Safe during a purge. Everything else drops.</small></div>
        <div class="opt"><b>Orange bar</b><small>Low. Jump over it.</small></div>
        <div class="opt"><b>Blue bar</b><small>High. Slide under it.</small></div>
        <div class="opt"><b>Red ring on the floor</b><small>Something is about to land there.</small></div>
        <div class="opt"><b>Ledges</b><small>Jump at a wall and keep pushing: you climb up.</small></div>
      </div>${keys}`);
  }

  s_pause() {
    this.panel('Paused', `<p class="lead">${esc(this.data && this.data.line || '')}</p><div style="display:grid;gap:8px;width:min(100%,320px)"><button class="btn primary" data-act="resume" data-focus>Resume</button><button class="btn" data-act="open" data-arg="settings">${ic('gear')}Settings</button><button class="btn" data-act="open" data-arg="help">${ic('help')}How to play</button><button class="btn warn" data-act="quit">Leave match</button></div>`, '', false, false);
  }

  s_results() {
    const d = this.data, P = this.P, o = d.out, r = d.result;
    const tm = r.mode === 'team' && r.teamPlace > 0;
    const title = r.mode === 'speed' ? (r.finished ? 'Finished' : 'Out of time') : tm ? (r.won ? 'Team win' : 'Team result') : r.won ? 'Winner' : r.place <= 3 ? 'So close' : 'Eliminated';
    const sub = r.mode === 'speed' ? (r.finished ? `Your time: ${fmtTime(r.time)}${o.best ? ' · new best' : ''}` : 'You did not reach the finish.') : tm ? `${r.won ? 'Your team scored the most.' : 'Team ' + TEAMS[d.teams[0].team].name + ' scored the most.'} You came ${ordinal(r.place)} of ${r.players}.` : r.won ? `You outlasted all ${r.players - 1} of them.` : `${esc(d.winner)} won the match.`;
    const lines = o.xp.map(([l, n]) => `<div><span>${esc(l)}</span><span class="num">+${n}</span></div>`).join('');
    const stats = [[r.mode === 'speed' ? fmtTime(r.time) : fmtTime(r.time, false), r.mode === 'speed' ? 'Time' : 'Survived'], [r.stats.jumps, 'Jumps'], [r.stats.slides, 'Slides'], [r.stats.mantles, 'Climbs'], [r.mode === 'speed' ? r.stats.falls : r.stats.hits, r.mode === 'speed' ? 'Falls' : 'Times hit'], [Math.round(r.stats.dist) + ' m', 'Distance']].map(([v, l]) => `<div><b class="num">${v}</b><span>${l}</span></div>`).join('');
    const team = d.teams ? `<div><div class="lbl">Teams</div><div class="rows" style="margin-top:8px">${d.teams.map((t) => `<div class="row${t.team === 0 ? ' me' : ''}"><span class="pl num">${t.place}</span><b><i class="rank-dot" style="background:${TEAMS[t.team].color}"></i>${TEAMS[t.team].name}${t.team === 0 ? ' (your team)' : ''}</b><span class="v num">${t.score}</span></div>`).join('')}</div></div>` : '';
    const top = d.order.slice(0, 5).map((p) => `<div class="row${p.me ? ' me' : ''}"><span class="pl num">${p.place}</span><b>${esc(p.name)}</b><span class="v num">${p.val}</span></div>`).join('') + (d.mine && d.mine.place > 5 ? `<div class="row me"><span class="pl num">${d.mine.place}</span><b>${esc(d.mine.name)}</b><span class="v num">${d.mine.val}</span></div>` : '');
    const ch = o.ch.length ? `<div><div class="lbl">Challenges</div><div class="ch-list" style="margin-top:8px">${o.ch.map((c) => `<div class="ch${c.done ? ' done' : ''}"><div class="t"><span>${esc(c.text)}</span><span class="num">${c.done ? 'Done' : c.n + ' / ' + c.goal}</span></div><div class="xpbar"><i style="width:${Math.round(c.n / c.goal * 100)}%"></i></div></div>`).join('')}</div></div>` : '';
    const unl = o.unlocks.length ? `<div><div class="lbl">Unlocked</div><div class="unl" style="margin-top:8px">${o.unlocks.map((u) => `<span>${esc(u)}</span>`).join('')}</div></div>` : '';
    const rate = r.ranked ? `<div class="sub-box" style="display:inline-block;margin-top:6px">Rating ${o.rating >= 0 ? '+' : ''}${o.rating} → ${P.rating}${o.rankUp ? ' · promoted to ' + o.rankUp.name : ''}</div>` : '';
    this.panel(title, `<div class="res-top"><div class="res-place num">${ordinal(tm ? r.teamPlace : r.place)}<small>${tm ? 'of 4 teams' : 'of ' + r.players}</small></div><div><h3>${sub}</h3>${rate}</div></div>
      <div class="two"><div style="display:grid;gap:14px;align-content:start">
        <div><div class="lbl">Level ${d.level0}${P.level > d.level0 ? ' → ' + P.level : ''} · +${o.total} XP</div><div class="xpbar"><i id="resBar" style="width:${d.bar0}%"></i></div><div class="xplines">${lines}</div></div>${unl}${ch}</div>
        <div style="display:grid;gap:14px;align-content:start"><div class="kv">${stats}</div>${team}<div><div class="lbl">${r.mode === 'speed' ? 'Finish order' : 'Final standings'}</div><div class="rows" style="margin-top:8px">${top}</div></div></div></div>`,
    `<button class="btn ghost" data-act="quit">Menu</button><button class="btn" data-act="open" data-arg="modes">Change mode</button><button class="btn primary" data-act="again" data-focus>Play again ${ic('play')}</button>`, false, false);
    requestAnimationFrame(() => { const b = $('resBar'); if (b) setTimeout(() => { b.style.width = (P.level >= MAX_LEVEL ? 100 : Math.round(P.xp / xpFor(P.level) * 100)) + '%'; }, P.level > d.level0 ? 0 : 250); });
  }

  // ------------------------------------------------------------------------------------------------ in a match
  matchStart(M, me, touch) {
    this.inMatch = true; this.touch = touch; this.cache = {}; $('hud').hidden = false; $('touch').hidden = !touch; $('feed').innerHTML = ''; $('banner').innerHTML = ''; $('spect').hidden = true; $('hPlace').hidden = true; $('move').hidden = true;
    const a = ABILITIES[me.ability]; $('abilUse').setAttribute('href', '#i-' + me.ability); $('tAbilUse').setAttribute('href', '#i-' + me.ability); $('abilName').textContent = a.name; $('abilKey').textContent = me.ability === 'djump' ? 'Jump again in the air' : 'Press E';
    $('abil').hidden = false; $('hTeams').hidden = M.mode !== 'team'; $('run').hidden = M.mode !== 'speed';
    if (M.mode === 'speed') { const n = M.decks.reduce((m, d) => Math.max(m, d.checkpoint), 0); this.cps = n; $('run').innerHTML = Array.from({ length: n }, () => '<i></i>').join('') + '<span id="runPos"></span>'; }
    $('hLeftLbl').textContent = M.mode === 'speed' ? 'place' : 'left';
    this.layout();
  }
  matchEnd() { this.inMatch = false; $('hud').hidden = true; $('touch').hidden = true; $('intro').hidden = true; $('count').hidden = true; $('alert').className = ''; this.layout(); }
  set(id, key, v) { if (this.cache[id + key] === v) return false; this.cache[id + key] = v; return true; }
  frame(M, me, st) {
    const c = this.cache;
    const left = M.mode === 'speed' ? st.racePos : M.alive; if (this.set('hLeft', 't', left)) $('hLeft').textContent = left;
    const t = Math.floor(M.t); if (this.set('timer', 't', t)) $('timer').textContent = fmtTime(M.t, false);
    if (M.mode === 'team' && this.set('teams', 't', st.teamKey)) $('hTeams').innerHTML = st.teams.map((x) => `<div class="${x.team === 0 ? 'mine' : ''}"><i style="background:${TEAMS[x.team].color}"></i><span>${TEAMS[x.team].name}</span><span class="num">${x.alive}</span></div>`).join('');
    if (M.mode === 'speed' && this.set('run', 'cp', me.cp)) { $('run').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < me.cp)); }
    const ready = me.cd <= 0, cdK = ready ? 0 : me.cd / ABILITIES[me.ability].cd;
    if (this.set('abil', 'r', ready)) $('abil').classList.toggle('ready', ready);
    const sec = ready ? '' : Math.ceil(me.cd); if (this.set('abil', 's', sec)) $('abilSec').textContent = sec;
    const pk = Math.round(cdK * 40); if (this.set('abil', 'p', pk)) { $('abilCd').style.transform = `scaleY(${cdK})`; $('tAbil').style.setProperty('--p', Math.round(cdK * 100) + '%'); }
    const al = st.focus ? 'focus' : st.danger ? 'on' : ''; if (this.set('alert', 'c', al)) $('alert').className = al;
    if (this.set('move', 'h', !st.danger)) $('move').hidden = !st.danger;
    if (this.bannerT > 0 && (this.bannerT -= st.dt) <= 0) $('banner').innerHTML = '';
    if (this.hintT > 0 && (this.hintT -= st.dt) <= 0) $('hint').hidden = true;
  }
  banner(title, text, kind) { const b = $('banner'); b.className = kind || ''; b.innerHTML = `<div class="b cut">${esc(title)}</div>${text ? `<div class="s">${esc(text)}</div>` : ''}`; this.bannerT = 3.4; }
  feed(html) { const f = $('feed'), d = document.createElement('div'); d.innerHTML = html; f.appendChild(d); while (f.children.length > 4) f.removeChild(f.firstChild); setTimeout(() => { if (d.parentNode) d.remove(); }, 5000); }
  hint(text, sec = 6) { const h = $('hint'); h.textContent = text; h.hidden = false; this.hintT = sec; }
  out(place, n, watching) { $('abil').hidden = true; $('touch').hidden = true; $('hPlace').hidden = false; $('hPlace').textContent = `You finished ${ordinal(place)} of ${n}`; this.spectate(watching); }
  spectate(name) { $('spect').hidden = false; $('spectTxt').textContent = name ? 'Watching ' + name : 'Watching'; }
  intro(mode, arena, text, skip) { const el = $('intro'); el.innerHTML = `<span class="mode cut">${esc(mode)}</span><h2>${esc(arena)}</h2><p>${esc(text)}</p><div class="cards" id="introCards"></div><div class="skip">${esc(skip)}</div>`; el.hidden = false; }
  introCard(name, color) { const c = $('introCards'); if (!c) return; const s = document.createElement('span'); s.textContent = name; if (color) s.style.borderLeftColor = color; c.appendChild(s); }
  introEnd() { $('intro').hidden = true; }
  count(n) { const el = $('count'); if (n == null) { el.hidden = true; return; } el.hidden = false; el.innerHTML = `<b>${n}</b>`; }
  fps(text) { const el = $('fps'); el.hidden = !text; if (text) el.textContent = text; }
  stick(on, x, y, dx, dy) { const s = $('stick'); s.classList.toggle('on', on); $('stickHint').hidden = on || this.stickUsed; if (on) { this.stickUsed = true; s.style.left = x + 'px'; s.style.top = y + 'px'; s.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`; } }
  toast(text, ms = 3200) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.hidden = true; }, ms); }
  loading(k, text) { if (k != null) $('loadBar').style.width = Math.round(k * 100) + '%'; if (text) $('loadTxt').textContent = text; }
  loaded() { const l = $('loading'); l.classList.add('done'); setTimeout(() => { l.hidden = true; }, 500); }
  veil(on) { $('veil').classList.toggle('on', on); }
}
