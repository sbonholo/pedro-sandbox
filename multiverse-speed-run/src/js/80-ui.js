/* ---------- HUD ---------- */
const el = { hud: $('hud'), mph: $('mph'), multi: $('multi'), shields: $('shields'), nextBox: $('nextBox'), nextLabel: $('nextLabel'), nextBar: $('nextBar'), gems: $('gems'),
  level: $('level'), rank: $('rank'), xpBar: $('xpBar'), banner: $('banner'), bannerBig: $('bannerBig'), bannerSub: $('bannerSub'), pops: $('pops'),
  hint: $('hint'), overlay: $('overlay'), hotbar: $('hotbar'), capBar: $('capBar'), blitz: $('btnBlitz'), jump: $('btnJump'), raceHud: $('raceHud'), cele: $('cele') };
const fxFlash = $('flash'), fxHit = $('hitfx');
const GEM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 9 12 22 3 9Z" fill="#3dffc8"/><path d="M12 2 16 9 12 22 8 9Z" fill="#c8fff2"/></svg>';
const LOCK_SVG = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const hudCache = { mph: -1, multi: -1, gems: -1, level: -1, xp: -1, next: '', bar: -1, cap: -1, blitz: -1, mode: '' };
let hudT = 0, bumpT = 0;
function hudUpdate(dt, prog, hi) {
  if (G.state !== 'running' && G.state !== 'over') return;
  const mph = Math.floor(G.mph);
  if (mph !== hudCache.mph) { hudCache.mph = mph; el.mph.textContent = fmtMph(mph); }
  hudT += dt; if (hudT < 0.09) return; hudT = 0;
  const m = Math.round(G.multi * 10);
  if (m !== hudCache.multi) { hudCache.multi = m; el.multi.textContent = 'x' + (m / 10).toFixed(1); }
  const g = Math.floor(S.gems);
  if (g !== hudCache.gems) { hudCache.gems = g; el.gems.textContent = fmt(g); }
  if (G.level !== hudCache.level) { hudCache.level = G.level; el.level.textContent = 'LV ' + G.level; el.rank.textContent = rankOf(G.level); }
  const xp = Math.round(clamp(G.xpRest / G.xpNeed, 0, 1) * 100);
  if (xp !== hudCache.xp) { hudCache.xp = xp; el.xpBar.style.width = xp + '%'; }
  if (G.mode === 'race') { raceHud(); return; }
  // how close to top speed, and the Blitz charge ring
  const cap = Math.round(clamp(G.mph / capEff(), 0, 1) * 100);
  if (cap !== hudCache.cap) { hudCache.cap = cap; el.capBar.style.width = cap + '%'; el.capBar.parentNode.classList.toggle('max', cap >= 97); }
  const bz = G.blitzT > 0 ? Math.round((G.blitzT / 2.4) * 50) + 100 : Math.round(G.blitz * 50);
  if (bz !== hudCache.blitz) { hudCache.blitz = bz; el.blitz.style.setProperty('--c', (bz >= 100 ? (bz - 100) / 50 : bz / 50).toFixed(2)); el.blitz.classList.toggle('ready', G.blitz >= 1 || G.blitzT > 0); }
  // the bar under the title: next universe, a boss's health, or the time left in a secret dimension
  let label, bar, mode = '';
  if (G.boss) { label = G.boss.def.name + (G.boss.enraged ? '  ·  ENRAGED' : ''); bar = Math.round((G.boss.hp / G.boss.max) * 100); mode = 'boss'; }
  else if (G.secret) { label = G.secret.def.name + '  ·  ' + Math.max(0, Math.ceil(G.secret.def.dur - G.secret.t)) + 's'; bar = Math.round((1 - G.secret.t / G.secret.def.dur) * 100); mode = 'secret'; }
  else {
    const gate = bossAt(G.stage) >= 0 && !G.bossBeaten;
    label = G.tear && !G.tearSwapped ? 'TEARING THROUGH' : window.innerWidth < 600 ? (gate ? 'BOSS AT ' : 'NEXT AT ') + fmtMph(hi) + ' MPH' : (gate ? 'GUARDIAN AT ' : 'NEXT: ' + uniShort(G.stage + 1) + ' AT ') + fmtMph(hi) + ' MPH';
    bar = Math.round(prog * 100);
  }
  if (mode !== hudCache.mode) { hudCache.mode = mode; el.nextBox.className = 'next' + (mode ? ' ' + mode : ''); }
  if (label !== hudCache.next) { hudCache.next = label; el.nextLabel.textContent = label; }
  if (bar !== hudCache.bar) { hudCache.bar = bar; el.nextBar.style.width = bar + '%'; }
}
function hudShields() {
  el.shields.textContent = '';
  for (let i = 0; i < G.maxShields; i++) { const s = document.createElement('i'); if (i >= G.shields) s.className = 'off'; el.shields.appendChild(s); }
  el.shields.setAttribute('aria-label', G.shields + ' of ' + G.maxShields + ' shields left');
}
function hudBump(which) {
  const now = performance.now(); if (now - bumpT < 140) return; bumpT = now;
  const e = which === 'multi' ? el.multi : which === 'blitz' ? el.blitz : which === 'boss' ? el.nextBox : el.gems;
  e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump');
}
function banner(big, sub) {
  el.bannerBig.textContent = big; el.bannerSub.textContent = sub || '';
  el.banner.classList.remove('show'); void el.banner.offsetWidth; el.banner.classList.add('show');
}
let popSlot = 0;
function pop(text, cls) {
  if (G.state !== 'running') return;
  while (el.pops.children.length > 3) el.pops.removeChild(el.pops.firstChild);
  const p = document.createElement('div'); p.className = 'pop ' + (cls || ''); p.textContent = text;
  p.style.top = ((popSlot++ % 3) * 26) + 'px';
  el.pops.appendChild(p);
  setTimeout(() => { if (p.parentNode) p.parentNode.removeChild(p); }, 950);
}
let hintTimer = 0;
function showHint(text, ms) { el.hint.textContent = text; el.hint.classList.add('show'); clearTimeout(hintTimer); if (ms) hintTimer = setTimeout(hideHint, ms); }
function hideHint() { el.hint.classList.remove('show'); }
// A card that pops in for unlocks, records, achievements and finished challenges. They queue up and show one at a time.
const celeQ = []; let celeBusy = false;
function celebrate(title, sub, kind) { if (celeQ.length < 7) celeQ.push([title, sub, kind]); if (!celeBusy) celeNext(); }
function celeNext() {
  const it = celeQ.shift();
  el.cele.textContent = '';
  if (!it) { celeBusy = false; return; }
  celeBusy = true;
  const card = document.createElement('div'), t = document.createElement('div'), s = document.createElement('div');
  card.className = 'card ' + (it[2] || 'gold'); t.className = 't'; t.textContent = it[0]; s.className = 's'; s.textContent = it[1] || '';
  card.append(t, s); el.cele.appendChild(card); Sfx.cheer();
  setTimeout(celeNext, celeQ.length > 1 ? 1300 : 2250);
}

/* ---------- screens ---------- */
const SCREENS = ['menu', 'shop', 'skins', 'goals', 'ranks', 'race', 'settings', 'how', 'pause', 'results'];
const ui = { screen: null, returnTo: 'menu', tutStage: 0, tab: { shop: 'up', skins: 'suit', goals: 'daily', ranks: 'mph' } };
function showScreen(id) {
  ui.screen = id;
  for (const s of SCREENS) $(s).classList.toggle('on', s === id);
  el.overlay.classList.toggle('dim', !!id && id !== 'menu');
  el.cele.classList.toggle('over', !!id && id !== 'menu');     // while a card is open, celebrations move to the top edge so they do not cover it
  needRender = true;
}
function refreshMenu() {
  $('mGems').textContent = fmt(S.gems);
  $('mRank').textContent = 'LV ' + G.level + ' ' + rankOf(G.level) + (S.rebirths ? '  ·  REBIRTH ' + S.rebirths : '');
  $('mBest').textContent = 'BEST ' + fmtMph(S.best.mph) + ' MPH';
  $('mEvent').textContent = 'TODAY: ' + uniOf(surgeUni()).short + ' SURGE x2' + (isWeekend() ? '  ·  BOSS RUSH' : '') + (shardStorm() ? '  ·  SHARD STORM' : '');
  $('dotShop').hidden = !(skillPoints() > 0 || canRebirth());
}
function showMenu() { el.hud.hidden = true; hideHint(); ensureDaily(); refreshMenu(); showScreen('menu'); }
const RENDER = { shop: () => renderShop(), skins: () => renderSkins(), goals: () => renderGoals(), ranks: () => renderRanks(), race: () => renderRace(), settings: () => renderSettings() };
function openSheet(id, returnTo) {
  ui.returnTo = returnTo;
  if (RENDER[id]) RENDER[id]();
  showScreen(id); Sfx.click();
}
function closeSheet() {
  Sfx.click(); disarmReset(); raceLobbyLeave();
  if (ui.returnTo === 'pause') showScreen('pause');
  else if (ui.returnTo === 'results') { $('rWallet').textContent = fmt(S.gems); showScreen('results'); }
  else showMenu();
}
function uiStartRun() {
  el.hud.hidden = false; showScreen(null); hudShields();
  for (const k in hudCache) hudCache[k] = typeof hudCache[k] === 'string' ? '' : -1;
  hudCache.mode = '?';
  el.pops.textContent = '';
  const race = G.mode === 'race';
  el.raceHud.hidden = !race; el.nextBox.hidden = race; el.blitz.hidden = race;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (race) return;
  if (!S.tut) { ui.tutStage = 1; showHint(IS_TOUCH ? 'Drag left or right to dodge' : 'Tap A / D or the arrow keys to dodge', 0); }
  else if (viewPortrait && S.runs <= 3) showHint('Tip: turn your phone sideways for a wider view', 4000);
}
function markSteered() {
  if (ui.tutStage !== 1) return;
  ui.tutStage = 2; S.tut = true; saveSoon();
  showHint('Red rings show where things will land. Move away!', 5200);
}
function toMenu() {
  G.state = 'menu'; G.resultFlags = null; G.mode = 'run'; G.secret = null; G.cine = 0; G.blitzT = 0;
  raceCleanup();
  if (G.stage !== 0 || G.theme !== UNIVERSES[0]) { G.stage = 0; applyTheme(0); }
  clearAll(); G.inv = 0; G.overdrive = 0; G.y = 0; G.vy = 0; G.air = false;
  Sfx.musicStop();
  showMenu();
}
function pauseGame() {
  if (G.state !== 'running') return;
  G.state = 'paused'; kl = kr = false; input.left = input.right = false; input.hold = 0; input.pid = -1;
  Sfx.suspend(); showScreen('pause'); saveNow();
}
function resumeGame() {
  if (G.state !== 'paused') return;
  G.state = 'running'; Sfx.resume(); showScreen(null);
}

/* ---------- small builders shared by the menus ---------- */
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
function rowOf(name, small, desc, left) {
  const row = mk('div', 'row'), info = mk('div', 'info'), nm = mk('div', 'name', name);
  if (small) nm.appendChild(mk('small', '', small));
  info.append(nm, mk('div', 'desc', desc));
  if (left) row.appendChild(left);
  row.appendChild(info);
  return row;
}
function buyBtn(id, cost, label) {
  const b = mk('button', 'buy'); b.id = id;
  b.innerHTML = GEM_SVG + '<span>' + fmt(cost) + '</span>'; b.disabled = S.gems < cost; b.setAttribute('aria-label', label + ' for ' + cost + ' gems');
  return b;
}
function tabsInit(boxId, key, render) {
  const box = $(boxId);
  box.addEventListener('click', (e) => { const t = e.target.dataset && e.target.dataset.t; if (!t) return; ui.tab[key] = t; Sfx.click(); render(); });
}
function tabsMark(boxId, key) { for (const b of $(boxId).children) b.classList.toggle('on', b.dataset.t === ui.tab[key]); }
function keepScroll(listId, fn) { const l = $(listId), top = l.scrollTop; fn(l); l.scrollTop = top; }

/* ---------- upgrades, skill tree, rebirth ---------- */
function renderShop() {
  $('shopGems').textContent = fmt(S.gems); tabsMark('shopTabs', 'shop');
  keepScroll('shopList', (list) => {
    list.textContent = '';
    const tab = ui.tab.shop;
    if (tab === 'up') {
      for (const u of UPG) {
        const lv = S.up[u.id], maxed = lv >= u.max, cost = maxed ? 0 : u.cost(lv);
        const row = rowOf(u.name, 'LV ' + lv + (maxed ? ' MAX' : ''), u.desc(lv) + (maxed ? '' : '. Next: ' + u.next(lv)));
        let b;
        if (maxed) { b = mk('button', 'buy own', 'MAX'); b.id = 'buy-' + u.id; b.disabled = true; }
        else { b = buyBtn('buy-' + u.id, cost, 'Buy ' + u.name); b.addEventListener('click', () => buyUpgrade(u)); }
        row.appendChild(b); list.appendChild(row);
      }
    } else if (tab === 'skill') {
      const pts = skillPoints();
      const n = mk('div', 'note'); n.innerHTML = 'Skill points to spend: <b>' + pts + '</b>. You earn one every level. Each branch unlocks from the top down.'; list.appendChild(n);
      SKILLS.forEach((k, i) => {
        if (i % 4 === 0) list.appendChild(mk('div', 'branch', BRANCHES[k.br]));
        const lv = skillLv(k.id), open = skillOpen(k), row = rowOf(k.name, '', k.desc(lv < k.max && lv > 0 ? lv + 1 : lv || 1) + (lv > 0 && lv < k.max ? ' (next level)' : ''));
        row.classList.add('node'); if (!open) row.classList.add('locked');
        const pips = mk('span', 'pips'); for (let p = 0; p < k.max; p++) pips.appendChild(mk('i', p < lv ? 'on' : '')); row.querySelector('.name').appendChild(pips);
        const b = mk('button', 'buy' + (lv >= k.max ? ' own' : ''), lv >= k.max ? 'MAX' : !open ? 'LOCKED' : '+1'); b.id = 'skill-' + k.id;
        b.disabled = lv >= k.max || !open || pts < 1;
        b.setAttribute('aria-label', k.name + (lv >= k.max ? ', maxed' : !open ? ', locked' : ', spend one skill point'));
        b.addEventListener('click', () => { if (buySkill(k.id)) { Sfx.buy(); celebrate(k.name, 'SKILL LEARNED', 'cyan'); renderShop(); refreshMenu(); } else Sfx.deny(); });
        row.appendChild(b); list.appendChild(row);
      });
    } else {
      const need = rebirthReq(S.rebirths), ok = canRebirth(), next = (REBIRTH_PRIZES[S.rebirths + 1] || []).map((key) => { const [kind, id] = key.split(':'); return kind === 'skin' ? skinById(id).name + ' suit' : cosById(kind, id).name + ' ' + COS_WORD[kind].toLowerCase(); });
      const n = mk('div', 'note');
      n.innerHTML = 'Rebirth starts your <b>gems and upgrades</b> again from zero. You keep suits, locker items, skills, level and awards.<br>Every rebirth gives, for ever: <b>+25% gems</b>, <b>+10% top speed</b> and <b>3 skill points</b>.' + (next.length ? '<br>This one also unlocks: <b>' + next.join(', ') + '</b>.' : '');
      list.appendChild(n);
      const row = rowOf('REBIRTH ' + (S.rebirths + 1), S.rebirths ? 'DONE ' + S.rebirths : '', 'Reach ' + fmtMph(need) + ' MPH in a run. Your best since the last rebirth: ' + fmtMph(S.life) + ' MPH.');
      const pr = mk('div', 'prog'); const bar = mk('i'); bar.style.width = Math.round(clamp(S.life / need, 0, 1) * 100) + '%'; pr.appendChild(bar); row.querySelector('.info').appendChild(pr);
      const b = mk('button', 'buy', rebirthArmed ? 'SURE?' : 'REBIRTH'); b.id = 'btnRebirth'; b.disabled = !ok;
      b.addEventListener('click', () => {
        if (!rebirthArmed) { rebirthArmed = true; Sfx.click(); renderShop(); setTimeout(() => { if (rebirthArmed) { rebirthArmed = false; if (ui.screen === 'shop') renderShop(); } }, 4000); return; }
        rebirthArmed = false;
        if (doRebirth()) { Sfx.record(); applySkin(S.skin); buildHotbar(); renderShop(); refreshMenu(); } else Sfx.deny();
      });
      row.appendChild(b); list.appendChild(row);
    }
  });
}
let rebirthArmed = false;
function buyUpgrade(u) {
  const lv = S.up[u.id]; if (lv >= u.max) return;
  const cost = u.cost(lv);
  if (S.gems < cost) { Sfx.deny(); return; }
  S.gems -= cost; S.up[u.id]++; saveNow(); Sfx.buy();
  renderShop();
  const again = $('buy-' + u.id); if (again && !again.disabled) again.focus({ preventScroll: true });
}

/* ---------- locker: suits, lightning, trail, aura, moves ---------- */
const swatchCss = (sk) => (sk.rainbow ? 'linear-gradient(135deg,#ff5a5a,#ffd84a,#4dff9a,#4ab8ff,#b07aff)' : `linear-gradient(160deg, ${sk.suit} 55%, ${sk.suit2} 55%)`);
function renderSkins() {
  $('skinGems').textContent = fmt(S.gems); tabsMark('skinTabs', 'skins');
  keepScroll('skinList', (list) => {
    list.textContent = '';
    const tab = ui.tab.skins;
    if (tab === 'suit') {
      for (const sk of SKINS) {
        const owned = S.owned.includes(sk.id), on = S.skin === sk.id, tier = evoTier(sk.id), mins = (S.mastery[sk.id] || 0);
        const sw = mk('div', 'swatch'); sw.style.background = swatchCss(sk); sw.style.setProperty('--v', sk.visor);
        let desc = sk.bonus > 1 ? '+' + Math.round((sk.bonus - 1) * 100) + '% top speed' : 'Your starter suit';
        if (owned) desc += tier < 3 ? '. Evolves after ' + EVO_MIN[tier] + ' minutes of running (' + Math.floor(mins) + ' so far)' : '. Fully evolved: +12% speed';
        else if (sk.lock) desc += '. ' + sk.lock;
        const row = rowOf(sk.name, owned ? 'FORM ' + ['', 'I', 'II', 'III'][tier] : '', desc, sw);
        let b;
        if (on) { b = mk('button', 'buy eq', 'EQUIPPED'); b.disabled = true; }
        else if (owned) { b = mk('button', 'buy own', 'EQUIP'); b.addEventListener('click', () => { selectSkin(sk.id); Sfx.click(); renderSkins(); }); }
        else if (sk.lock) { b = mk('button', 'buy', 'LOCKED'); b.disabled = true; }
        else {
          b = buyBtn('', sk.cost, 'Buy ' + sk.name);
          b.addEventListener('click', () => {
            if (S.gems < sk.cost || S.owned.includes(sk.id)) { Sfx.deny(); return; }
            S.gems -= sk.cost; S.owned.push(sk.id); Sfx.buy(); selectSkin(sk.id); saveNow(); celebrate(sk.name + ' UNLOCKED', '+' + Math.round((sk.bonus - 1) * 100) + '% TOP SPEED', 'gold'); renderSkins();
          });
        }
        b.id = 'skin-' + sk.id; row.appendChild(b); list.appendChild(row);
      }
      return;
    }
    for (const c of LOCKER[tab]) {
      const key = tab + ':' + c.id, owned = S.cos.includes(key), on = S.eq[tab] === c.id;
      let left;
      if (tab === 'bolt') { left = mk('div', 'sw2'); left.style.background = c.rainbow ? 'conic-gradient(#ff5a5a,#ffd84a,#4dff9a,#4ab8ff,#b07aff,#ff5a5a)' : c.color; left.style.boxShadow = '0 0 14px ' + c.color; }
      else left = mk('div', 'sw3', c.name[0]);
      const row = rowOf(c.name, '', owned || !c.lock ? (c.desc || 'Lightning colour') : c.lock, left);
      let b;
      if (on) { b = mk('button', 'buy eq', 'EQUIPPED'); b.disabled = true; }
      else if (owned) { b = mk('button', 'buy own', 'EQUIP'); b.addEventListener('click', () => { S.eq[tab] = c.id; applyLocker(); saveSoon(); Sfx.click(); needRender = true; renderSkins(); }); }
      else if (c.lock) { b = mk('button', 'buy', 'LOCKED'); b.disabled = true; }
      else {
        b = buyBtn('', c.cost, 'Buy ' + c.name);
        b.addEventListener('click', () => {
          if (S.gems < c.cost || S.cos.includes(key)) { Sfx.deny(); return; }
          S.gems -= c.cost; S.cos.push(key); S.eq[tab] = c.id; applyLocker(); saveNow(); Sfx.buy(); needRender = true; renderSkins();
        });
      }
      b.id = 'cos-' + tab + '-' + c.id; row.appendChild(b); list.appendChild(row);
    }
  });
}
function selectSkin(id) {
  if (!S.owned.includes(id)) return;
  S.skin = id; applySkin(id); buildHotbar(); saveSoon(); needRender = true;
}
// The hotbar shows six suits: the ones you own first (always including the one you are wearing), then the next to unlock.
function hotbarList() {
  const own = SKINS.filter((s) => S.owned.includes(s.id)), rest = SKINS.filter((s) => !S.owned.includes(s.id));
  const list = own.slice(0, 6); if (!list.some((s) => s.id === S.skin)) list[5] = skinById(S.skin);
  return list.concat(rest).slice(0, 6);
}
function buildHotbar() {
  el.hotbar.textContent = '';
  hotbarList().forEach((sk, i) => {
    const owned = S.owned.includes(sk.id), on = S.skin === sk.id;
    const b = document.createElement('button');
    b.className = 'slot' + (on ? ' on' : '') + (owned ? '' : ' locked');
    b.setAttribute('aria-label', sk.name + ' suit' + (on ? ', equipped' : owned ? '' : ', locked'));
    b.title = sk.name + (owned ? '' : sk.lock ? ' (' + sk.lock + ')' : ' (' + fmt(sk.cost) + ' gems)');
    b.innerHTML = '<span class="key">' + (i + 1) + '</span><span class="sw"></span>' + (owned ? '' : LOCK_SVG);
    const sw = b.querySelector('.sw');
    sw.style.background = swatchCss(sk); sw.style.setProperty('--v', sk.visor);
    b.addEventListener('click', () => hotbarPick(sk));
    el.hotbar.appendChild(b);
  });
}
function hotbarPick(sk) {
  if (!sk) return;
  if (S.owned.includes(sk.id)) { if (S.skin !== sk.id) { selectSkin(sk.id); Sfx.click(); } return; }
  if (G.state === 'running') { toast(sk.name + (sk.lock ? ': ' + sk.lock + '.' : ' costs ' + fmt(sk.cost) + ' gems. Unlock it in the Locker after this run.')); Sfx.deny(); }
  else if (G.state === 'menu' && ui.screen === 'menu') { ui.tab.skins = 'suit'; openSheet('skins', 'menu'); }
}

/* ---------- goals: daily challenges, awards, milestones, events ---------- */
function progRow(name, desc, value, goal, done, rewardText) {
  const row = rowOf(name, '', desc); if (done) row.classList.add('done');
  const pr = mk('div', 'prog'), bar = mk('i'); bar.style.width = Math.round(clamp(value / goal, 0, 1) * 100) + '%'; pr.appendChild(bar); row.querySelector('.info').appendChild(pr);
  row.appendChild(mk('div', done ? 'tick' : 'tag2', done ? 'DONE' : rewardText));
  return row;
}
const shortNum = (v) => (v >= 100 ? fmt(v) : Math.round(v * 10) / 10);
function renderGoals() {
  ensureDaily(); tabsMark('goalTabs', 'goals');
  $('goalStreak').textContent = S.daily.streak ? S.daily.streak + ' DAY STREAK' : '';
  const list = $('goalList'), tab = ui.tab.goals; list.textContent = ''; list.scrollTop = 0;
  if (tab === 'daily') {
    list.appendChild(mk('div', 'note', 'Three new challenges every day. Rewards are paid the moment you finish one.'));
    S.daily.list.forEach((c, i) => {
      const t = DAILY.find((x) => x.id === c.id), v = Math.min(liveStat(t.stat) - c.base, c.goal);
      list.appendChild(progRow(['EASY', 'MEDIUM', 'HARD'][i], t.text(c.goal) + '  (' + shortNum(Math.max(v, 0)) + ' / ' + shortNum(c.goal) + ')', v, c.goal, c.done, '+' + fmt(dailyReward(i))));
    });
    list.appendChild(progRow('ALL THREE', 'Finish all three for a bonus and to keep your streak.', S.daily.list.filter((c) => c.done).length, 3, S.daily.bonus, '+' + fmt(dailyReward(2) * 2)));
    const wv = Math.min(liveStat('rings') - S.weekly.base, S.weekly.goal);
    list.appendChild(progRow('THIS WEEK', 'Cross ' + fmt(S.weekly.goal) + ' gold rings before Monday  (' + fmt(Math.max(wv, 0)) + ' / ' + fmt(S.weekly.goal) + ')', wv, S.weekly.goal, S.weekly.done, '+1 SKILL'));
  } else if (tab === 'ach') {
    list.appendChild(mk('div', 'note', S.ach.length + ' of ' + ACHS.length + ' awards earned.'));
    for (const a of ACHS) {
      const done = S.ach.includes(a.id), reward = a.gems ? '+' + fmt(a.gems) : a.sp ? '+' + a.sp + ' SKILL' : (() => { const [kind, id] = a.item.split(':'); return cosById(kind, id).name; })();
      list.appendChild(progRow(a.name, a.desc, Math.min(liveStat(a.stat), a.goal), a.goal, done, reward));
    }
  } else if (tab === 'mile') {
    list.appendChild(mk('div', 'note', 'Reach these speeds for a one-time reward. Your best: ' + fmtMph(S.best.mph) + ' MPH.'));
    MILES.forEach((m, i) => {
      let extra = ''; if (m[2]) { if (m[2] === 'sp') extra = ' and a skill point'; else { const [kind, id] = m[2].split(':'); extra = ' and ' + (kind === 'skin' ? 'the ' + skinById(id).name + ' suit' : cosById(kind, id).name); } }
      list.appendChild(progRow(fmtMph(m[0]) + ' MPH', fmt(m[1]) + ' gems' + extra, Math.min(S.best.mph, m[0]), m[0], i < S.mile, '+' + fmt(m[1])));
    });
  } else {
    for (const ev of eventsToday()) { const row = rowOf(ev.name, '', ev.desc); if (ev.on) row.classList.add('done'); row.appendChild(mk('div', ev.on ? 'tick' : 'tag2', ev.on ? 'ON NOW' : 'LATER')); list.appendChild(row); }
    list.appendChild(mk('div', 'note', 'Star shards found: ' + S.stats.shards + '. Secret dimensions found: ' + S.secretSeen.length + ' of ' + SECRETS.length + '. Guardians beaten: ' + S.bossWon.length + ' of ' + BOSSES.length + '.'));
  }
}
function renderSettings() {
  const mark = (segId, v) => { for (const b of $(segId).children) b.classList.toggle('on', b.dataset.v === v); };
  mark('segQuality', QS.get('q') && QUALITY[QS.get('q')] ? QS.get('q') : S.set.quality);
  mark('segCam', S.set.cam); mark('segSound', S.set.sound ? 'on' : 'off'); mark('segMusic', S.set.music ? 'on' : 'off');
}
function setResultLabels(k1, k3, k4, again) { $('rK1').firstChild.nodeValue = k1; $('rK3').firstChild.nodeValue = k3; $('rK4').textContent = k4; $('btnAgain').textContent = again; }
function showResults(f) {
  if (f.race) { showRaceResults(f.race); return; }
  hideHint();
  setResultLabels('Top speed', 'Distance', 'Reached', 'RUN AGAIN');
  $('rTitle').textContent = G.shields <= 0 ? 'RUN OVER' : 'RUN ENDED';
  $('rWallet').textContent = fmt(S.gems);
  $('rTop').textContent = fmtMph(G.topMph) + ' MPH'; $('rTopNew').hidden = !f.newTop;
  $('rGems').textContent = '+' + fmt(G.runGems);
  $('rDist').textContent = G.runMiles.toFixed(2) + ' MI'; $('rDistNew').hidden = !f.newDist;
  $('rUni').textContent = uniShort(G.stage);
  const next = thrOf(G.stage), cap = capNow(), cheapest = Math.min(...UPG.filter((u) => S.up[u.id] < u.max).map((u) => u.cost(S.up[u.id])));
  let tip;
  if (cap < next) tip = `${uniName(G.stage + 1)} opens at ${fmtMph(next)} MPH. Your top speed is ${fmtMph(cap)} MPH, so buy Top Speed upgrades to get there.`;
  else if (bossAt(G.stage) >= 0) tip = `A guardian blocks the way at ${fmtMph(next)} MPH. Dodge its attacks and grab the golden orbs to strike back.`;
  else tip = `You are fast enough for ${uniName(G.stage + 1)}. Stay un-hit to reach ${fmtMph(next)} MPH.`;
  if (S.gems >= cheapest) tip += ' You have enough gems for an upgrade right now.';
  if (skillPoints() > 0) tip += ' You have skill points to spend in the skill tree.';
  if (canRebirth()) tip += ' You are strong enough to rebirth.';
  $('rTip').textContent = tip;
  if (f.evo) celebrate('SUIT EVOLVED!', hero.skin.name + ' IS NOW FORM ' + ['', 'I', 'II', 'III'][hero.evo], 'pink');
  showScreen('results');
}

/* ---------- buttons ---------- */
const on = (id, fn) => $(id).addEventListener('click', fn);
on('btnPlay', startRun);
on('btnRace', () => openSheet('race', 'menu'));
on('btnShop', () => openSheet('shop', 'menu'));
on('btnSkins', () => openSheet('skins', 'menu'));
on('btnGoals', () => openSheet('goals', 'menu'));
on('btnRanks', () => openSheet('ranks', 'menu'));
on('btnSettings', () => openSheet('settings', 'menu'));
on('btnHow', () => openSheet('how', 'menu'));
on('shopPlay', startRun);
on('btnPause', pauseGame);
on('btnResume', resumeGame);
on('btnRestart', () => { if (G.mode === 'race') { raceCleanup(); G.state = 'over'; raceBegin(); return; } endRun(); G.resultFlags = null; startRun(); });
on('btnPauseSettings', () => openSheet('settings', 'pause'));
on('btnQuit', () => { Sfx.resume(); if (G.mode === 'race') { toMenu(); return; } endRun(); if (G.resultFlags) { const f = G.resultFlags; G.resultFlags = null; showResults(f); } });
on('btnAgain', () => { if (G.mode === 'race') { toMenu(); openSheet('race', 'menu'); raceLobbyEnter(); } else startRun(); });
on('btnResShop', () => openSheet('shop', 'results'));
on('btnResSkins', () => openSheet('skins', 'results'));
on('btnResMenu', () => { Sfx.click(); toMenu(); });
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', closeSheet);
tabsInit('shopTabs', 'shop', renderShop); tabsInit('skinTabs', 'skins', renderSkins); tabsInit('goalTabs', 'goals', renderGoals); tabsInit('rankTabs', 'ranks', () => renderRanks());
$('segQuality').addEventListener('click', (e) => {
  const v = e.target.dataset && e.target.dataset.v; if (!v) return;
  S.set.quality = v; if (v !== 'auto') S.set.autoLevel = ''; saveSoon(); applyQuality(false); renderSettings(); Sfx.click();
});
$('segCam').addEventListener('click', (e) => { const v = e.target.dataset && e.target.dataset.v; if (!v) return; S.set.cam = v; saveSoon(); renderSettings(); Sfx.click(); needRender = true; });
$('segSound').addEventListener('click', (e) => { const v = e.target.dataset && e.target.dataset.v; if (!v) return; S.set.sound = v === 'on'; Sfx.apply(); saveSoon(); renderSettings(); Sfx.click(); });
$('segMusic').addEventListener('click', (e) => { const v = e.target.dataset && e.target.dataset.v; if (!v) return; S.set.music = v === 'on'; Sfx.apply(); saveSoon(); renderSettings(); Sfx.click(); });
// Erasing needs two taps: the first one arms the button for four seconds.
let resetArmed = false, resetTimer = 0;
function disarmReset() { resetArmed = false; clearTimeout(resetTimer); $('btnReset').textContent = 'ERASE PROGRESS'; }
on('btnReset', () => {
  if (!resetArmed) { resetArmed = true; $('btnReset').textContent = 'TAP AGAIN TO ERASE'; clearTimeout(resetTimer); resetTimer = setTimeout(disarmReset, 4000); Sfx.click(); return; }
  disarmReset();
  const midRun = G.state !== 'menu';
  if (midRun) abortRun();
  const keep = S.set, call = S.call, lb = S.lb; S = defaultSave(); S.set = keep; S.call = call; S.lb = lb; saveNow();
  syncLevel(); applySkin('comet'); applyLocker(); buildHotbar();
  G.maxShields = 3; G.shields = 3;
  if (midRun) toMenu(); else refreshMenu();                  // erased in the middle of a run: back to the start
  toast('Progress erased. Fresh start!', 'good');
});

/* ---------- controls ---------- */
const input = { left: false, right: false, hold: 0, side: 0, drag: 0, pid: -1, lastX: 0, startX: 0, startY: 0, startT: 0, startTh: 0, moved: false, jumped: false };
let kl = false, kr = false, klT = 0, krT = 0;                 // raw key state: a tap hops one lane, holding keeps sliding
const dragSens = () => (THETA_MAX * 2) / (Math.min(window.innerWidth, 720) * 0.5);
function pollHold() {
  const now = performance.now();
  input.left = kl && now - klT > 190; input.right = kr && now - krT > 190;
  if (input.pid !== -1 && !input.moved && now - input.startT > 140) { input.hold = input.side; markSteered(); }
}
function laneHop(dir, from = G.thetaT) {
  let t = -1;
  if (dir > 0) { for (let i = 0; i < 3; i++) if (LANES[i] > from + 0.06) { t = i; break; } }
  else for (let i = 2; i >= 0; i--) if (LANES[i] < from - 0.06) { t = i; break; }
  if (t >= 0) G.thetaT = LANES[t];
}
window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName, run = G.state === 'running';
  switch (e.code) {
    case 'ArrowLeft': case 'KeyA': if (!e.repeat) { kl = true; klT = performance.now(); if (run) { laneHop(-1); markSteered(); } } if (run) e.preventDefault(); break;
    case 'ArrowRight': case 'KeyD': if (!e.repeat) { kr = true; krT = performance.now(); if (run) { laneHop(1); markSteered(); } } if (run) e.preventDefault(); break;
    case 'ArrowUp': case 'KeyW': if (run) { if (!e.repeat) requestJump(); e.preventDefault(); } break;
    case 'ShiftLeft': case 'ShiftRight': case 'KeyE': case 'KeyF': if (run && !e.repeat) requestBlitz(); break;
    case 'Escape': case 'KeyP':
      if (e.repeat) break;
      if (run) pauseGame();
      else if (ui.screen === 'pause') resumeGame();
      else if (ui.screen && !['menu', 'pause', 'results'].includes(ui.screen)) closeSheet();
      break;
    case 'Space': case 'Enter':
      if (run) { if (e.code === 'Space') { if (!e.repeat) requestJump(); e.preventDefault(); } break; }
      if (e.repeat || tag === 'BUTTON') break;
      if (ui.screen === 'menu') startRun();
      else if (ui.screen === 'results' && G.mode !== 'race') startRun();
      else if (ui.screen === 'pause') resumeGame();
      e.preventDefault();
      break;
    default:
      if (!e.repeat && /^Digit[1-6]$/.test(e.code)) hotbarPick(hotbarList()[+e.code.slice(5) - 1]);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') kl = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') kr = false;
});
window.addEventListener('blur', () => { kl = kr = false; input.left = input.right = false; input.hold = 0; input.pid = -1; });
canvas.addEventListener('pointerdown', (e) => {
  if (G.state !== 'running') return;
  input.pid = e.pointerId; input.lastX = input.startX = e.clientX; input.startY = e.clientY; input.startT = performance.now(); input.startTh = G.thetaT; input.moved = false; input.jumped = false; input.hold = 0;
  input.side = e.clientX < window.innerWidth / 2 ? -1 : 1;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* older browsers */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== input.pid) return;
  const dx = e.clientX - input.lastX, tx = e.clientX - input.startX, ty = e.clientY - input.startY; input.lastX = e.clientX;
  if (!input.jumped && ty < -34 && Math.abs(ty) > Math.abs(tx) * 1.3) { input.jumped = true; input.hold = 0; requestJump(); }   // swipe up
  if (!input.moved && Math.abs(tx) > 8) { input.moved = true; input.hold = 0; }
  if (input.moved && !input.jumped) { input.drag += dx * dragSens(); markSteered(); }
});
const endPointer = (e) => {
  if (e.pointerId !== input.pid) return;
  const tx = e.clientX - input.startX, quick = performance.now() - input.startT < 240;
  // a quick sideways flick hops exactly one lane from where the finger went down
  if (e.type === 'pointerup' && quick && !input.jumped && Math.abs(tx) > 26 && Math.abs(tx) > Math.abs(e.clientY - input.startY)) { input.drag = 0; laneHop(tx > 0 ? 1 : -1, input.startTh); }
  input.pid = -1; input.hold = 0;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
el.jump.addEventListener('pointerdown', (e) => { e.preventDefault(); requestJump(); });
el.blitz.addEventListener('pointerdown', (e) => { e.preventDefault(); requestBlitz(); });
document.addEventListener('pointerdown', () => { if (G.state !== 'paused') Sfx.resume(); }, { passive: true });
