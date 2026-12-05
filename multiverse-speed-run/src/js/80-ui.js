/* ---------- HUD ---------- */
const el = { hud: $('hud'), mph: $('mph'), multi: $('multi'), shields: $('shields'), nextLabel: $('nextLabel'), nextBar: $('nextBar'), gems: $('gems'),
  level: $('level'), rank: $('rank'), xpBar: $('xpBar'), banner: $('banner'), bannerBig: $('bannerBig'), bannerSub: $('bannerSub'), pops: $('pops'),
  hint: $('hint'), overlay: $('overlay'), hotbar: $('hotbar') };
const fxFlash = $('flash'), fxHit = $('hitfx');
const GEM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 9 12 22 3 9Z" fill="#3dffc8"/><path d="M12 2 16 9 12 22 8 9Z" fill="#c8fff2"/></svg>';
const LOCK_SVG = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const hudCache = { mph: -1, multi: -1, gems: -1, level: -1, xp: -1, next: '', bar: -1 };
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
  const label = G.tear && !G.tearSwapped ? 'TEARING THROUGH' : window.innerWidth < 600 ? 'NEXT AT ' + fmtMph(hi) + ' MPH' : 'NEXT: ' + uniName(G.stage + 1) + ' AT ' + fmtMph(hi) + ' MPH';
  if (label !== hudCache.next) { hudCache.next = label; el.nextLabel.textContent = label; }
  const bar = Math.round(prog * 100);
  if (bar !== hudCache.bar) { hudCache.bar = bar; el.nextBar.style.width = bar + '%'; }
}
function hudShields() {
  el.shields.textContent = '';
  for (let i = 0; i < G.maxShields; i++) { const s = document.createElement('i'); if (i >= G.shields) s.className = 'off'; el.shields.appendChild(s); }
  el.shields.setAttribute('aria-label', G.shields + ' of ' + G.maxShields + ' shields left');
}
function hudBump(which) {
  const now = performance.now(); if (now - bumpT < 140) return; bumpT = now;
  const e = which === 'multi' ? el.multi : el.gems;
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

/* ---------- screens ---------- */
const SCREENS = ['menu', 'shop', 'skins', 'settings', 'how', 'pause', 'results'];
const ui = { screen: null, returnTo: 'menu', tutStage: 0 };
function showScreen(id) {
  ui.screen = id;
  for (const s of SCREENS) $(s).classList.toggle('on', s === id);
  el.overlay.classList.toggle('dim', !!id && id !== 'menu');
  needRender = true;
}
function refreshMenu() {
  $('mGems').textContent = fmt(S.gems);
  $('mRank').textContent = 'LV ' + G.level + ' ' + rankOf(G.level);
  $('mBest').textContent = 'BEST ' + fmtMph(S.best.mph) + ' MPH';
}
function showMenu() { el.hud.hidden = true; hideHint(); refreshMenu(); showScreen('menu'); }
function openSheet(id, returnTo) {
  ui.returnTo = returnTo;
  if (id === 'shop') renderShop(); else if (id === 'skins') renderSkins(); else if (id === 'settings') renderSettings();
  showScreen(id); Sfx.click();
}
function closeSheet() {
  Sfx.click(); disarmReset();
  if (ui.returnTo === 'pause') showScreen('pause');
  else if (ui.returnTo === 'results') { $('rWallet').textContent = fmt(S.gems); showScreen('results'); }
  else showMenu();
}
function uiStartRun() {
  el.hud.hidden = false; showScreen(null); hudShields();
  for (const k in hudCache) hudCache[k] = typeof hudCache[k] === 'string' ? '' : -1;
  el.pops.textContent = '';
  if (!S.tut) { ui.tutStage = 1; showHint(IS_TOUCH ? 'Drag left or right to dodge' : 'Press A / D or the arrow keys to dodge', 0); }
  else if (viewPortrait && S.runs <= 3) showHint('Tip: turn your phone sideways for a wider view', 4000);
}
function markSteered() {
  if (ui.tutStage !== 1) return;
  ui.tutStage = 2; S.tut = true; saveSoon();
  showHint('Red rings show where things will land. Move away!', 5200);
}
function toMenu() {
  G.state = 'menu'; G.resultFlags = null;
  if (G.stage !== 0) { G.stage = 0; applyTheme(0); }
  clearHazards(false); clearGems(); pickup.type = 0; G.inv = 0; G.overdrive = 0;
  Sfx.musicStop();
  showMenu();
}
function pauseGame() {
  if (G.state !== 'running') return;
  G.state = 'paused'; input.left = input.right = false; input.hold = 0; input.pid = -1;
  Sfx.suspend(); showScreen('pause'); saveNow();
}
function resumeGame() {
  if (G.state !== 'paused') return;
  G.state = 'running'; Sfx.resume(); showScreen(null);
}

function renderShop() {
  $('shopGems').textContent = fmt(S.gems);
  const list = $('shopList'); list.textContent = '';
  for (const u of UPG) {
    const lv = S.up[u.id], maxed = lv >= u.max, cost = maxed ? 0 : u.cost(lv);
    const row = document.createElement('div'); row.className = 'row';
    const info = document.createElement('div'); info.className = 'info';
    const name = document.createElement('div'); name.className = 'name'; name.textContent = u.name;
    const small = document.createElement('small'); small.textContent = 'LV ' + lv + (maxed ? ' MAX' : ''); name.appendChild(small);
    const desc = document.createElement('div'); desc.className = 'desc'; desc.textContent = u.desc(lv) + (maxed ? '' : '. Next: ' + u.next(lv));
    info.append(name, desc);
    const b = document.createElement('button'); b.className = 'buy'; b.id = 'buy-' + u.id;
    if (maxed) { b.textContent = 'MAX'; b.disabled = true; b.classList.add('own'); }
    else {
      b.innerHTML = GEM_SVG + '<span>' + fmt(cost) + '</span>'; b.disabled = S.gems < cost;
      b.setAttribute('aria-label', 'Buy ' + u.name + ' for ' + cost + ' gems');
      b.addEventListener('click', () => buyUpgrade(u));
    }
    row.append(info, b); list.appendChild(row);
  }
}
function buyUpgrade(u) {
  const lv = S.up[u.id]; if (lv >= u.max) return;
  const cost = u.cost(lv);
  if (S.gems < cost) { Sfx.deny(); return; }
  S.gems -= cost; S.up[u.id]++; saveNow(); Sfx.buy();
  const top = $('shopList').scrollTop; renderShop(); $('shopList').scrollTop = top;
  const again = $('buy-' + u.id); if (again && !again.disabled) again.focus({ preventScroll: true });
}
function renderSkins() {
  $('skinGems').textContent = fmt(S.gems);
  const list = $('skinList'); list.textContent = '';
  for (const sk of SKINS) {
    const owned = S.owned.includes(sk.id), on = S.skin === sk.id;
    const row = document.createElement('div'); row.className = 'row';
    const sw = document.createElement('div'); sw.className = 'swatch';
    sw.style.background = sk.rainbow ? 'linear-gradient(135deg,#ff5a5a,#ffd84a,#4dff9a,#4ab8ff,#b07aff)' : `linear-gradient(160deg, ${sk.suit} 55%, ${sk.suit2} 55%)`;
    sw.style.setProperty('--v', sk.visor);
    const info = document.createElement('div'); info.className = 'info';
    const name = document.createElement('div'); name.className = 'name'; name.textContent = sk.name;
    const desc = document.createElement('div'); desc.className = 'desc';
    desc.textContent = sk.bonus > 1 ? '+' + Math.round((sk.bonus - 1) * 100) + '% top speed' : 'Your starter suit';
    info.append(name, desc);
    const b = document.createElement('button'); b.className = 'buy'; b.id = 'skin-' + sk.id;
    if (on) { b.textContent = 'EQUIPPED'; b.disabled = true; b.classList.add('eq'); }
    else if (owned) { b.textContent = 'EQUIP'; b.classList.add('own'); b.addEventListener('click', () => { selectSkin(sk.id); renderSkins(); }); }
    else {
      b.innerHTML = GEM_SVG + '<span>' + fmt(sk.cost) + '</span>'; b.disabled = S.gems < sk.cost;
      b.setAttribute('aria-label', 'Buy ' + sk.name + ' for ' + sk.cost + ' gems');
      b.addEventListener('click', () => {
        if (S.gems < sk.cost || S.owned.includes(sk.id)) { Sfx.deny(); return; }
        S.gems -= sk.cost; S.owned.push(sk.id); Sfx.buy(); selectSkin(sk.id); saveNow(); renderSkins();
      });
    }
    row.append(sw, info, b); list.appendChild(row);
  }
}
function selectSkin(id) {
  if (!S.owned.includes(id)) return;
  S.skin = id; applySkin(id); buildHotbar(); saveSoon(); needRender = true;
}
function buildHotbar() {
  el.hotbar.textContent = '';
  SKINS.forEach((sk, i) => {
    const owned = S.owned.includes(sk.id), on = S.skin === sk.id;
    const b = document.createElement('button');
    b.className = 'slot' + (on ? ' on' : '') + (owned ? '' : ' locked');
    b.setAttribute('aria-label', sk.name + ' skin' + (on ? ', equipped' : owned ? '' : ', locked, ' + sk.cost + ' gems'));
    b.title = sk.name + (owned ? '' : ' (' + fmt(sk.cost) + ' gems)');
    b.innerHTML = '<span class="key">' + (i + 1) + '</span><span class="sw"></span>' + (owned ? '' : LOCK_SVG);
    const sw = b.querySelector('.sw');
    sw.style.background = sk.rainbow ? 'linear-gradient(135deg,#ff5a5a,#ffd84a,#4dff9a,#4ab8ff,#b07aff)' : `linear-gradient(160deg, ${sk.suit} 55%, ${sk.suit2} 55%)`;
    sw.style.setProperty('--v', sk.visor);
    b.addEventListener('click', () => hotbarPick(sk));
    el.hotbar.appendChild(b);
  });
}
function hotbarPick(sk) {
  if (!sk) return;
  if (S.owned.includes(sk.id)) { if (S.skin !== sk.id) { selectSkin(sk.id); Sfx.click(); } return; }
  if (G.state === 'running') { toast(sk.name + ' costs ' + fmt(sk.cost) + ' gems. Unlock it in Skins after this run.'); Sfx.deny(); }
  else if (G.state === 'menu' && ui.screen === 'menu') openSheet('skins', 'menu');
}
function renderSettings() {
  const mark = (segId, v) => { for (const b of $(segId).children) b.classList.toggle('on', b.dataset.v === v); };
  mark('segQuality', QS.get('q') && QUALITY[QS.get('q')] ? QS.get('q') : S.set.quality);
  mark('segCam', S.set.cam); mark('segSound', S.set.sound ? 'on' : 'off'); mark('segMusic', S.set.music ? 'on' : 'off');
}
function showResults(newTop, newDist) {
  hideHint();
  $('rTitle').textContent = G.shields <= 0 ? 'RUN OVER' : 'RUN ENDED';
  $('rWallet').textContent = fmt(S.gems);
  $('rTop').textContent = fmtMph(G.topMph) + ' MPH'; $('rTopNew').hidden = !newTop;
  $('rGems').textContent = '+' + fmt(G.runGems);
  $('rDist').textContent = G.runMiles.toFixed(2) + ' MI'; $('rDistNew').hidden = !newDist;
  $('rUni').textContent = uniName(G.stage);
  const next = thrOf(G.stage), cap = capNow(), cheapest = Math.min(...UPG.filter((u) => S.up[u.id] < u.max).map((u) => u.cost(S.up[u.id])));
  let tip;
  if (cap < next) tip = `${uniName(G.stage + 1)} opens at ${fmtMph(next)} MPH. Your top speed is ${fmtMph(cap)} MPH, so buy Top Speed upgrades to get there.`;
  else tip = `You are fast enough for ${uniName(G.stage + 1)}. Stay un-hit to reach ${fmtMph(next)} MPH.`;
  if (S.gems >= cheapest) tip += ' You have enough gems for an upgrade right now.';
  $('rTip').textContent = tip;
  showScreen('results');
}

/* ---------- buttons ---------- */
const on = (id, fn) => $(id).addEventListener('click', fn);
on('btnPlay', startRun);
on('btnShop', () => openSheet('shop', 'menu'));
on('btnSkins', () => openSheet('skins', 'menu'));
on('btnSettings', () => openSheet('settings', 'menu'));
on('btnHow', () => openSheet('how', 'menu'));
on('shopPlay', startRun);
on('btnPause', pauseGame);
on('btnResume', resumeGame);
on('btnRestart', () => { endRun(); G.resultFlags = null; startRun(); });
on('btnPauseSettings', () => openSheet('settings', 'pause'));
on('btnQuit', () => { Sfx.resume(); endRun(); if (G.resultFlags) { const f = G.resultFlags; G.resultFlags = null; showResults(f.newTop, f.newDist); } });
on('btnAgain', startRun);
on('btnResShop', () => openSheet('shop', 'results'));
on('btnResSkins', () => openSheet('skins', 'results'));
on('btnResMenu', () => { Sfx.click(); toMenu(); });
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', closeSheet);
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
  const keep = S.set; S = defaultSave(); S.set = keep; saveNow();
  syncLevel(); applySkin('comet'); buildHotbar();
  G.maxShields = 3; G.shields = 3;
  if (midRun) toMenu(); else refreshMenu();                  // erased in the middle of a run: back to the start
  toast('Progress erased. Fresh start!', 'good');
});

/* ---------- controls ---------- */
const input = { left: false, right: false, hold: 0, side: 0, drag: 0, pid: -1, lastX: 0, startX: 0, startT: 0, moved: false };
const dragSens = () => (THETA_MAX * 2) / (Math.min(window.innerWidth, 720) * 0.5);
function pollHold() {
  if (input.pid !== -1 && !input.moved && performance.now() - input.startT > 140) { input.hold = input.side; markSteered(); }
}
window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  switch (e.code) {
    case 'ArrowLeft': case 'KeyA': input.left = true; if (G.state === 'running') { markSteered(); e.preventDefault(); } break;
    case 'ArrowRight': case 'KeyD': input.right = true; if (G.state === 'running') { markSteered(); e.preventDefault(); } break;
    case 'Escape': case 'KeyP':
      if (e.repeat) break;
      if (G.state === 'running') pauseGame();
      else if (ui.screen === 'pause') resumeGame();
      else if (ui.screen && !['menu', 'pause', 'results'].includes(ui.screen)) closeSheet();
      break;
    case 'Space': case 'Enter':
      if (e.repeat || tag === 'BUTTON') break;
      if (ui.screen === 'menu' || ui.screen === 'results') startRun();
      else if (ui.screen === 'pause') resumeGame();
      e.preventDefault();
      break;
    default:
      if (!e.repeat && /^Digit[1-6]$/.test(e.code)) hotbarPick(SKINS[+e.code.slice(5) - 1]);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
});
window.addEventListener('blur', () => { input.left = input.right = false; input.hold = 0; input.pid = -1; });
canvas.addEventListener('pointerdown', (e) => {
  if (G.state !== 'running') return;
  input.pid = e.pointerId; input.lastX = input.startX = e.clientX; input.startT = performance.now(); input.moved = false; input.hold = 0;
  input.side = e.clientX < window.innerWidth / 2 ? -1 : 1;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* older browsers */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== input.pid) return;
  const dx = e.clientX - input.lastX; input.lastX = e.clientX;
  if (!input.moved && Math.abs(e.clientX - input.startX) > 8) { input.moved = true; input.hold = 0; }
  if (input.moved) { input.drag += dx * dragSens(); markSteered(); }
});
const endPointer = (e) => { if (e.pointerId === input.pid) { input.pid = -1; input.hold = 0; } };
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerdown', () => { if (G.state !== 'paused') Sfx.resume(); }, { passive: true });
