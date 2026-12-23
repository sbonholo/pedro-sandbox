// ===================== HUD =====================
const STAT_DEF = [
  ['hp', 'Health', 'var(--hp)', '<path d="M8 14 C-2 7 2 0 8 4 C14 0 18 7 8 14Z" fill="#d9534a"/>'],
  ['food', 'Hunger', 'var(--food)', '<path d="M3 9 C1 4 6 1 10 3 C14 5 15 10 11 12 C8 14 5 13 3 9Z" fill="#e0a03c"/><rect x="10" y="11" width="5" height="2" rx="1" fill="#eee" transform="rotate(35 12 12)"/>'],
  ['water', 'Thirst', 'var(--water)', '<path d="M8 1 C12 7 13 9 13 11 A5 5 0 0 1 3 11 C3 9 4 7 8 1Z" fill="#4aa3e0"/>'],
  ['stam', 'Stamina', 'var(--stam)', '<path d="M9 1 L3 9 H8 L6 15 L13 6 H8 Z" fill="#b9d65a"/>'],
  ['warm', 'Warmth', 'var(--warm)', '<path d="M8 1 C12 5 13 8 11 12 A4 4 0 0 1 4 11 C3 8 6 7 6 4 C7 6 8 6 8 1Z" fill="#ef8a4c"/>'],
];
const UI = { t: 0, invDirty: true, compassEls: [], statEls: {}, lastPrompt: '' };
function invDirty() { UI.invDirty = true; }
function buildHUD() {
  const st = $('stats'); st.innerHTML = STAT_DEF.map(([k, n, c, ic]) => `<div class="stat" id="st_${k}" title="${n}"><svg viewBox="0 0 16 16">${ic}</svg><div class="bar"><i style="background:${c}"></i></div></div>`).join('');
  for (const [k] of STAT_DEF) UI.statEls[k] = { row: $('st_' + k), bar: $('st_' + k).querySelector('i') };
  const cp = $('compass'); const marks = [['N', Math.PI], ['NE', Math.PI * .75], ['E', Math.PI / 2], ['SE', Math.PI / 4], ['S', 0], ['SW', -Math.PI / 4], ['W', -Math.PI / 2], ['NW', -Math.PI * .75]];
  for (const [l, b] of marks) { const e = document.createElement('div'); e.className = 't'; e.textContent = l; if (l.length > 1) e.style.fontSize = '10px'; cp.appendChild(e); UI.compassEls.push({ e, b }); }
  for (const L of LANDMARKS) { if (L.hidden) continue; const e = document.createElement('div'); e.className = 't m'; e.textContent = '◆'; e.title = L.name; cp.appendChild(e); UI.compassEls.push({ e, L }); }
  $('hotbar').addEventListener('pointerdown', (ev) => { const s = ev.target.closest('.slot'); if (s) { INV.sel = +s.dataset.i; invDirty(); ev.stopPropagation(); } });
}
function renderSlot(s, i, extra = '') {
  if (!s) return `<div class="slot ${extra}" data-i="${i}">${i < 8 && extra.includes('hb') ? `<span class="k">${i + 1}</span>` : ''}</div>`;
  const d = ITEMS[s.id]; const durMax = d.dur || 0;
  return `<div class="slot ${extra}" data-i="${i}" title="${d.name}">${i < 8 && extra.includes('hb') ? `<span class="k">${i + 1}</span>` : ''}${ICONS[s.id] || ''}${s.n > 1 ? `<span class="n">${s.n}</span>` : ''}${d.charges ? `<span class="n">${s.ch}/${d.charges}</span>` : ''}${durMax ? `<span class="dur"><i style="width:${clamp(s.dur / durMax * 100, 0, 100)}%"></i></span>` : ''}</div>`;
}
function updateHUD(dt) {
  UI.t -= dt;
  // prompt (every frame cheap)
  const pr = $('prompt'); let ptxt = '';
  if (G.buildMode) ptxt = BUILD.why ? `<span style="color:#f99">${BUILD.why}</span>` : `<kbd>${G.isTouch ? 'USE' : 'LMB'}</kbd>Place ${BP[BUILD.sel].name}`;
  else if (PL.fishing) ptxt = PL.fishing.bite ? `<kbd>${G.isTouch ? 'USE' : 'LMB'}</kbd><b style="color:var(--gold)">Reel in now!</b>` : 'Waiting for a bite…';
  else { const parts = []; if (INTER.verb) parts.push(`<kbd>${G.isTouch ? 'E' : 'E'}</kbd>${INTER.verb}`); if (INTER.lmb) parts.push(`<kbd>${G.isTouch ? 'USE' : 'LMB'}</kbd>${INTER.lmb}`); if (PL.carry) parts.push(`<kbd>${G.isTouch ? 'USE' : 'LMB'}</kbd>Split log (axe)`); ptxt = parts.join('&nbsp;&nbsp;&nbsp;'); }
  if (ptxt !== UI.lastPrompt) { pr.innerHTML = ptxt; pr.classList.toggle('hidden', !ptxt); UI.lastPrompt = ptxt; }
  // action bar (crafting progress)
  const ab = $('actbar'); if (PL.action && (PL.action.name === 'craft' || PL.action.name === 'drink' || PL.action.name === 'build')) { ab.classList.remove('hidden'); ab.firstChild.style.width = (PL.action.t / ACTIONS[PL.action.name].dur * 100) + '%'; } else ab.classList.add('hidden');
  // compass every frame
  const W = $('compass').clientWidth;
  for (const c of UI.compassEls) {
    let b = c.b; if (c.L) { if (!(G.world.discovered[c.L.id] || questTarget() === c.L.id)) { c.e.style.display = 'none'; continue; } b = Math.atan2(c.L.x - PL.pos.x, c.L.z - PL.pos.z); c.e.style.color = questTarget() === c.L.id ? '#fff' : ''; }
    const rel = wrapAngle(b - CAM.yaw); if (Math.abs(rel) > Math.PI / 2) { c.e.style.display = 'none'; continue; } c.e.style.display = ''; c.e.style.left = (W / 2 + rel / (Math.PI / 2) * W / 2) + 'px';
  }
  const hurt = Math.max(PL.hurt, PL.stats.hp < 25 ? .4 + Math.sin(G.realTime * 4) * .2 : 0); $('hurt').style.boxShadow = `inset 0 0 ${120 + hurt * 80}px rgba(170,20,10,${hurt * .7})`;
  const ox = $('oxy'); if (PL.stats.oxy < 99.5) { ox.classList.remove('hidden'); ox.firstChild.style.width = PL.stats.oxy + '%'; } else ox.classList.add('hidden');
  if (UI.t > 0) return; UI.t = .1;
  const s = PL.stats; const max = { hp: 100, food: 100, water: 100, stam: PL.maxStam, warm: 100 };
  for (const [k] of STAT_DEF) { const v = s[k] / max[k] * 100; const e = UI.statEls[k]; e.bar.style.width = clamp(v, 0, 100) + '%'; e.row.classList.toggle('low', v < 20 && k !== 'stam'); }
  UI.statEls.warm.bar.style.background = s.warm < 30 ? '#7ab8ff' : 'var(--warm)';
  if (UI.invDirty) { const hb = $('hotbar'); hb.innerHTML = INV.slots.slice(0, 8).map((x, i) => renderSlot(x, i, 'hb' + (i === INV.sel ? ' sel' : ''))).join(''); UI.invDirty = false; if (G.panelOpen === 'inv' || G.panelOpen === 'storage') refreshPanel(); }
  const w = G.world; const h = Math.floor(w.tod), m = Math.floor((w.tod - h) * 60);
  $('clock').innerHTML = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · Day ${w.day}<small>${WEATHERS[WX.cur].name} · ${PL.sheltered ? 'Sheltered' : PL.nearFire > .1 ? 'By the fire' : PL.wet > .5 ? 'Soaked' : tempWord()}</small>`;
  $('fps').classList.toggle('hidden', !S.showFps); if (S.showFps) $('fps').textContent = PERF.fps.toFixed(0) + ' fps · ' + (PERF.scale * 100).toFixed(0) + '% res · ' + G.renderer.info.render.calls + ' calls';
  updateBuildBar();
}
function tempWord() { const w = PL.stats.warm; return w < 15 ? 'Freezing' : w < 30 ? 'Cold' : w < 50 ? 'Cool' : w < 80 ? 'Comfortable' : 'Warm'; }
function questTarget() { const q = QUESTS[G.world.quest]; if (!q) return null; return { 'Echoes in Stone': 'ruins', 'Light Under the Hill': 'cave', 'The Old Promise': 'elder', 'Skyreach': 'summit', 'Fresh Water': 'lake' }[q.title] || null; }
function updateObjective() { const q = QUESTS[G.world.quest]; $('objective').innerHTML = q ? `<b>${q.title.toUpperCase()}</b>${q.text}` : '<b>WARDEN OF THE WILD</b>Explore freely. More of the world awaits beyond the mountains.'; }
function feed(msg) { const f = $('feed'); const d = document.createElement('div'); d.textContent = msg; f.appendChild(d); while (f.children.length > 6) f.firstChild.remove(); setTimeout(() => d.remove(), 3300); return d; }
const POPS = [];
function pop3(text, x, y, z, color) { const el = document.createElement('div'); el.className = 'pop3d'; el.textContent = text; if (color) el.style.color = color; document.body.appendChild(el); POPS.push({ el, x: x + (Math.random() - .5) * .4, y, z, t: 0 }); if (POPS.length > 14) POPS.shift().el.remove(); }
function updatePops(dt) {
  for (let i = POPS.length - 1; i >= 0; i--) { const p = POPS[i]; p.t += dt; p.y += dt * 1.2; if (p.t > 1.15) { p.el.remove(); POPS.splice(i, 1); continue; }
    _v1.set(p.x, p.y, p.z).project(G.camera); if (_v1.z > 1 || G.panelOpen) { p.el.style.display = 'none'; continue; } p.el.style.display = '';
    const s = p.t < .14 ? .4 + p.t / .14 * .8 : 1.2 - Math.min(.2, (p.t - .14) * .6);
    p.el.style.left = ((_v1.x * .5 + .5) * innerWidth) + 'px'; p.el.style.top = ((-_v1.y * .5 + .5) * innerHeight) + 'px'; p.el.style.transform = `translate(-50%,-50%) scale(${s.toFixed(2)})`; p.el.style.opacity = p.t > .8 ? ((1.15 - p.t) / .35).toFixed(2) : 1; }
}
function flash(a = .45) { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; })); }
function confetti() { const cols = [[1, .83, .16], [1, .28, .34], [.21, .84, .29], [.18, .48, 1], [1, 1, 1]]; for (const c of cols) burst(PL.pos.x, PL.pos.y + 1.2, PL.pos.z, 10, 5, 4, 1.4, .06, c[0], c[1], c[2], 1, 1); }
let bannerT = 0;
function banner(small, title, sub) { const b = $('banner'); b.querySelector('small').textContent = small; b.querySelector('h2').textContent = title; b.querySelector('p').textContent = sub || ''; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); if (G.mode === 'play' && /DISCOVERED|QUEST|LEGENDARY|PROMISE|CHAPTER/.test(small)) { flash(.4); confetti(); } clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 4800); }
function updateBuildBar() {
  const bb = $('buildbar'), help = $('buildhelp'); bb.classList.toggle('hidden', !G.buildMode); help.classList.toggle('hidden', !G.buildMode); if (!G.buildMode) return;
  const key = BUILD.sel + BUILD.stone + JSON.stringify(INV.slots.map(s => s && s.n)); if (bb.dataset.k === key) return; bb.dataset.k = key;
  bb.innerHTML = BP_ORDER.map(t => { const c = costOf(t); const cs = Object.entries(c).map(([k, v]) => `${v} ${ITEMS[k].name.split(' ').pop()}`).join(', '); const lock = BP[t].need && !BP[t].need(); return `<button class="bp ${t === BUILD.sel ? 'sel' : ''} ${!affordable(t) || lock ? 'no' : ''}" data-t="${t}">${BP[t].name}<small>${lock ? BP[t].hint : cs}</small></button>`; }).join('')
    + (G.isTouch ? `<button class="bp" data-a="rot">Rotate</button><button class="bp" data-a="mat">${BUILD.stone ? 'Stone' : 'Wood'}</button><button class="bp" data-a="rm">Remove</button><button class="bp" data-a="exit">Done</button>` : '');
  help.innerHTML = `R rotate · ${G.world.flags.stoneBuild ? 'T ' + (BUILD.stone ? 'stone' : 'wood') + ' · ' : ''}X remove piece · Wheel choose · B exit`;
}
function setBuildSel(t) { BUILD.sel = t; sfx('click'); }

// ===================== PANELS =====================
function panelShell(title, body, tabs = '', wide = 760) { return `<div class="panel" id="pnl"><div class="card" style="width:min(${wide}px,96vw)"><div class="hd"><h2>${title}</h2>${tabs}<button class="x" data-close>&times;</button></div><div class="bd">${body}</div></div></div>`; }
let PANEL = { name: null, tab: null, selSlot: -1, data: null };
function openPanel(name, tab, data) {
  if (G.mode !== 'play' && !['settings', 'controls', 'confirm'].includes(name)) return;
  PANEL = { name, tab: tab || PANEL.tab, selSlot: -1, data }; G.panelOpen = name;
  if (name === 'inv' && !tab) PANEL.tab = 'bag'; if (name === 'journal' && !tab) PANEL.tab = PANEL.tab && ['quests', 'places', 'creatures', 'feats'].includes(PANEL.tab) ? PANEL.tab : 'quests';
  if (document.pointerLockElement) document.exitPointerLock();
  if (['pause', 'map', 'settings', 'controls', 'lore', 'confirm'].includes(name) && G.mode === 'play') G.paused = true;
  if (G.buildMode && name !== 'build') G.buildMode = false;
  refreshPanel(); sfx('click');
}
function closePanel() { $('panels').innerHTML = ''; const was = G.panelOpen; G.panelOpen = null; G.paused = false; PANEL.name = null; if (was === 'settings' && G.mode === 'menu') { } if (G.mode === 'play' && !G.isTouch && !G.noLock) requestLock(); }
function refreshPanel() {
  const P = PANEL, root = $('panels'); let html = '';
  if (P.name === 'inv') html = invPanel();
  else if (P.name === 'storage') html = storagePanel();
  else if (P.name === 'journal') html = journalPanel();
  else if (P.name === 'map') html = panelShell('Map of the Ancient Wilderness', `<canvas id="mapcv" width="720" height="720"></canvas><p style="color:var(--dim);font-size:12px;margin:8px 0 0">Unexplored areas are shrouded. ◆ discovered landmarks · ● your camp · ▲ you</p>`, '', 780);
  else if (P.name === 'pause') html = panelShell('Paused', `<div style="display:flex;flex-direction:column;gap:10px;min-width:260px">${['Resume:resume', 'Save Game:save', 'Load Last Save:load', 'Journal:journal', 'Settings:settings', 'Controls:controls', 'Quit to Menu:quit'].map(s => { const [l, a] = s.split(':'); return `<button class="btn${a === 'resume' ? ' primary' : ''}" data-act="${a}">${l}</button>`; }).join('')}</div><p style="color:var(--dim);font-size:12px;margin-top:14px">Autosaves every 90 seconds, when you sleep, and when you leave the tab.</p>`, '', 360);
  else if (P.name === 'settings') html = settingsPanel();
  else if (P.name === 'controls') html = panelShell('Controls', controlsHTML(), '', 640);
  else if (P.name === 'lore') html = panelShell(P.data.title, `<div class="lore">${P.data.text.replace(/</g, '&lt;')}</div>`, '', 560);
  else if (P.name === 'death') html = panelShell('You collapsed', `<p class="lore">${P.data}</p><p style="color:var(--dim)">You wake at your ${PL.spawn.x === SPAWN.x && PL.spawn.z === SPAWN.z ? 'first camp' : 'bed'}, weak but alive. Your belongings are safe.</p><button class="btn primary" data-act="respawn">Wake up</button>`, '', 460);
  else if (P.name === 'confirm') html = panelShell(P.data.title, `<p>${P.data.text}</p><div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn" data-close>Cancel</button><button class="btn primary" data-act="confirm">${P.data.ok}</button></div>`, '', 440);
  root.innerHTML = html;
  if (P.name === 'map') drawMap();
  const pn = $('pnl'); if (!pn) return;
  pn.addEventListener('click', onPanelClick); pn.addEventListener('input', onPanelInput); pn.addEventListener('change', onPanelInput);
  pn.addEventListener('pointerdown', (e) => { if (e.target === pn) { if (P.name !== 'death') closePanel(); } });
  setupDrag(pn);
}
function tabsHTML(list, cur) { return `<div class="tabs">${list.map(([k, l]) => `<button class="tab ${k === cur ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>`; }
function invPanel() {
  const tab = PANEL.tab === 'craft' ? 'craft' : 'bag'; const tabs = tabsHTML([['bag', 'Bag'], ['craft', 'Crafting']], tab);
  if (tab === 'bag') {
    const sel = PANEL.selSlot >= 0 ? INV.slots[PANEL.selSlot] : null; const d = sel && ITEMS[sel.id];
    let det = '<p>Select an item to see what it does. Drag items to rearrange; the first row is your hotbar (keys 1–8).</p>';
    if (d) { const acts = []; if (d.food) acts.push(`<button class="btn small" data-act="eat">Eat</button>`); if (d.use) acts.push(`<button class="btn small" data-act="useitem">Use</button>`); if (d.wear) acts.push(`<button class="btn small" data-act="wear">Equip</button>`); if (PANEL.selSlot >= 8) acts.push(`<button class="btn small" data-act="tohot">To hotbar</button>`); acts.push(`<button class="btn small" data-act="drop">Discard</button>`);
      const fx = d.food ? Object.entries(d.food).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${{ food: 'Food', water: 'Water', hp: 'Health', stam: 'Stamina', warm: 'Warmth' }[k]}`).join(' · ') : '';
      det = `<div style="display:flex;gap:12px;align-items:center"><div style="width:56px;height:56px">${ICONS[sel.id] || ''}</div><div><h3>${d.name}</h3><small style="color:var(--dim)">${sel.n > 1 ? sel.n + ' carried' : ''}${d.dur ? ' · Durability ' + Math.ceil(sel.dur) + '/' + d.dur : ''}</small></div></div><p>${d.desc}</p>${fx ? `<p style="color:#cfe8a8">${fx}</p>` : ''}<div style="display:flex;gap:6px;flex-wrap:wrap">${acts.join('')}</div>`; }
    const slots = INV.slots.slice(0, INV.size).map((s, i) => renderSlot(s, i, (i < 8 ? 'hb ' : '') + (i === PANEL.selSlot ? 'sel' : ''))).join('');
    const eq = `<div class="sec">Equipment</div><div style="display:flex;gap:8px;font-size:13px;color:var(--dim)"><div class="slot" title="Backpack">${INV.equip.backpack ? ICONS.backpack : ''}</div><div class="slot" title="Coat">${INV.equip.coat ? ICONS.fur_coat : ''}</div><div style="align-self:center">${INV.equip.backpack ? 'Backpack (+8 slots)' : 'No backpack'} · ${INV.equip.coat ? 'Fur coat (+warmth)' : 'No coat'}</div></div>`;
    return panelShell('Inventory', `<div class="invwrap"><div><div class="sec" style="margin-top:0">Hotbar & Bag ${INV.size}/24</div><div class="grid">${slots}</div>${eq}</div><div class="detail">${det}</div></div>`, tabs, 880);
  }
  const st = nearStations(); const stHTML = ['workbench', 'campfire', 'furnace'].map(k => `<span style="color:${st[k] ? '#9fd67a' : 'var(--dim)'}">${st[k] ? '●' : '○'} ${STATION_NAMES[k]}</span>`).join(' &nbsp; ');
  const fire = STRUCTS.find(o => o.type === 'campfire' && o.lit && Math.hypot(o.x - PL.pos.x, o.z - PL.pos.z) < 4.5) || STRUCTS.find(o => o.type === 'campfire' && Math.hypot(o.x - PL.pos.x, o.z - PL.pos.z) < 4.5);
  const fireHTML = fire ? `<div style="margin:8px 0;font-size:13px">Campfire: ${fire.lit ? 'burning (' + Math.ceil(fire.fuel / 60) + ' min of fuel)' : 'cold'} <button class="btn small" data-act="fuel">Add wood</button></div>` : '';
  const cats = {}; for (const r of RECIPES) (cats[r.cat] = cats[r.cat] || []).push(r);
  let body = `<div style="font-size:13px">${stHTML}</div>${fireHTML}`;
  for (const c in cats) {
    body += `<div class="sec">${c}</div><div class="recipes">` + cats[c].map(r => { const ok = canCraft(r, st); const d = ITEMS[r.out]; const req = Object.entries(r.req).map(([k, v]) => `<span class="${count(k) >= v ? 'ok' : 'bad'}">${count(k)}/${v} ${ITEMS[k].name}</span>`).join(', ');
      return `<button class="rec ${ok ? 'can' : ''} ${r.station && !st[r.station] ? 'lock' : ''}" data-craft="${RECIPES.indexOf(r)}" title="${d.desc}">${ICONS[r.out] || ''}<div><div class="nm">${d.name}</div><div class="rq">${req}${r.station ? `<br>Needs: ${STATION_NAMES[r.station]}` : ''}</div></div></button>`; }).join('') + '</div>';
  }
  return panelShell('Crafting', body, tabs, 900);
}
function storagePanel() {
  const o = PANEL.data; const ch = o.storage;
  return panelShell('Storage', `<div class="sec" style="margin-top:0">Chest — click an item to move it</div><div class="grid" style="display:grid;grid-template-columns:repeat(6,54px);gap:6px">${ch.map((s, i) => renderSlot(s, 100 + i)).join('')}</div><div class="sec">Your bag</div><div class="grid" style="display:grid;grid-template-columns:repeat(8,54px);gap:6px">${INV.slots.slice(0, INV.size).map((s, i) => renderSlot(s, i)).join('')}</div>`, '', 560);
}
function journalPanel() {
  const tab = PANEL.tab; const tabs = tabsHTML([['quests', 'Quests'], ['places', 'Places'], ['creatures', 'Creatures'], ['feats', 'Feats']], tab); const w = G.world; let body = '';
  if (tab === 'quests') body = `<div class="list">${QUESTS.map((q, i) => i > w.quest ? '' : `<div class="row ${i < w.quest ? 'done' : ''}"><div class="ic">${i < w.quest ? '✓' : '◆'}</div><div><b>${q.title}</b><p>${q.text}</p></div></div>`).join('')}${w.quest < QUESTS.length - 1 ? `<div class="row"><div class="ic">…</div><div><p>More will be revealed.</p></div></div>` : ''}</div>`;
  else if (tab === 'places') body = `<div class="list">${LANDMARKS.filter(l => !l.hidden).map(l => w.discovered[l.id] ? `<div class="row"><div class="ic">◆</div><div><b>${l.name}</b><p>${l.desc}</p></div></div>` : `<div class="row done"><div class="ic">?</div><div><b>Undiscovered</b><p>Somewhere in the wilderness…</p></div></div>`).join('')}</div><p style="color:var(--dim);font-size:12px">Beyond the mountains lie lands not yet charted: tropical forests, frozen peaks, valleys of ancient beasts, islands and lost cities. Their paths are not open yet.</p>`;
  else if (tab === 'creatures') body = `<div class="list">${Object.keys(SPECIES).map(k => w.bestiary[k] ? `<div class="row"><div class="ic">❖</div><div><b>${SPECIES[k].name}</b><p>${SPECIES[k].lore || ''}</p></div></div>` : `<div class="row done"><div class="ic">?</div><div><b>Unknown creature</b><p>Not yet encountered.</p></div></div>`).join('')}</div>`;
  else { const a = Object.values(w.ach); const s = w.stats; body = `<div class="list">${a.length ? a.map(x => `<div class="row"><div class="ic">★</div><div><b>${x.title}</b><p>${x.desc}</p></div></div>`).join('') : '<p>No feats yet.</p>'}</div><div class="sec">Record</div><p style="color:var(--dim)">Days survived: ${w.day} · Nights: ${s.nights} · Items crafted: ${s.crafted} · Pieces built: ${s.built} · Hunts: ${s.kills} · Landmarks: ${Object.keys(w.discovered).filter(k => !LANDMARKS.find(l => l.id === k)?.hidden).length}/${LANDMARKS.filter(l => !l.hidden).length}</p>`; }
  return panelShell('Journal', body, tabs, 680);
}
function settingsPanel() {
  const sel = (k, opts) => `<select data-set="${k}">${opts.map(([v, l]) => `<option value="${v}" ${String(S[k]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const rng = (k, a, b, st) => `<input type="range" data-set="${k}" min="${a}" max="${b}" step="${st}" value="${S[k]}">`;
  const chk = (k) => `<input type="checkbox" data-set="${k}" ${S[k] ? 'checked' : ''}>`;
  return panelShell('Settings', `<div class="set">
    <label>Graphics quality</label>${sel('quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']])}
    <label>Adaptive resolution (keeps framerate smooth)</label>${chk('adaptive')}
    <label>Shadows</label>${chk('shadows')}
    <label>Post effects (bloom, light shafts)</label>${chk('post')}
    <label>Grass density</label>${rng('grassMul', .3, 1.5, .1)}
    <label>Field of view</label>${rng('fov', 50, 85, 1)}
    <label>Look sensitivity</label>${rng('sens', .3, 2.5, .1)}
    <label>Invert vertical look</label>${chk('invertY')}
    <label>Camera follows movement</label>${chk('autoCam')}
    <label>Master volume</label>${rng('master', 0, 1, .05)}
    <label>Music</label>${rng('music', 0, 1, .05)}
    <label>Effects & ambience</label>${rng('sfx', 0, 1, .05)}
    <label>Show FPS</label>${chk('showFps')}
  </div><div style="display:flex;justify-content:space-between;margin-top:16px"><button class="btn small" data-act="resetset">Reset to defaults</button><button class="btn primary" data-close>Done</button></div>`, '', 560);
}
function controlsHTML() {
  if (G.isTouch) return `<div class="keys"><kbd>Left thumb</kbd><span>Move (push far to run)</span><kbd>Right side drag</kbd><span>Look around</span><kbd>USE</kbd><span>Use the selected tool, eat, attack, place pieces</span><kbd>E</kbd><span>Interact, pick up, harvest, open, drink</span><kbd>JUMP / DUCK</kbd><span>Jump, swim up · crouch, dive</span><kbd>BAG / MAP / BUILD</kbd><span>Inventory & crafting · map · build mode</span><kbd>Hotbar</kbd><span>Tap a slot to select</span></div>`;
  return `<div class="keys"><kbd>W A S D</kbd><span>Move</span><kbd>Shift</kbd><span>Sprint · swim faster</span><kbd>Space</kbd><span>Jump · swim up · let go when climbing</span><kbd>C / Ctrl</kbd><span>Crouch (sneak up on animals) · hold to dive</span><kbd>Mouse</kbd><span>Look (click the game to capture the mouse)</span><kbd>Left click</kbd><span>Use selected item: chop, mine, attack, eat, fish, place</span><kbd>E</kbd><span>Interact: pick up, harvest, drink, open, read, carry logs</span><kbd>1–8 / Wheel</kbd><span>Select hotbar slot (wheel zooms with Ctrl)</span><kbd>Tab / I</kbd><span>Inventory & crafting</span><kbd>B</kbd><span>Build mode · R rotate · T wood/stone · X remove</span><kbd>M / J</kbd><span>Map · Journal</span><kbd>G</kbd><span>Drop a carried log</span><kbd>Esc</kbd><span>Pause / close</span><kbd>Gamepad</kbd><span>L stick move · R stick look · A jump · B crouch · X interact · Y bag · RT use · LT sprint · LB/RB hotbar · D-pad up build · Start pause · Back map</span></div><p style="color:var(--dim);font-size:13px">Tip: walking into a steep rock face starts a climb. Sprinting, chopping and mining make noise that animals hear.</p>`;
}
function onPanelInput(e) {
  const k = e.target.dataset.set; if (!k) return; const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? parseFloat(e.target.value) : e.target.value;
  S[k] = v; saveSettings(); applySettings(k);
}
function onPanelClick(e) {
  const t = e.target.closest('[data-close],[data-tab],[data-act],[data-craft],.slot'); if (!t) return;
  if (t.dataset.close !== undefined) { closePanel(); return; }
  if (t.dataset.tab) { PANEL.tab = t.dataset.tab; PANEL.selSlot = -1; refreshPanel(); sfx('click'); return; }
  if (t.dataset.craft) { craft(RECIPES[+t.dataset.craft]); setTimeout(refreshPanel, 50); return; }
  const a = t.dataset.act;
  if (a) {
    sfx('click'); const s = PANEL.selSlot >= 0 ? INV.slots[PANEL.selSlot] : null;
    switch (a) {
      case 'resume': closePanel(); break;
      case 'save': saveGame(false); break;
      case 'load': closePanel(); loadGame(); break;
      case 'journal': openPanel('journal'); break;
      case 'settings': openPanel('settings'); break;
      case 'controls': openPanel('controls'); break;
      case 'quit': saveGame(true); closePanel(); toMenu(); break;
      case 'respawn': closePanel(); respawnPlayer(); break;
      case 'confirm': { const fn = PANEL.data.fn; closePanel(); fn(); break; }
      case 'resetset': S = Object.assign({}, DEFAULT_SETTINGS); saveSettings(); applySettings('all'); refreshPanel(); break;
      case 'eat': if (s) { const id = s.id; closePanel(); INV.sel = PANEL.selSlot < 8 ? PANEL.selSlot : INV.sel; startAction('eat', null, () => { if (removeItem(id, 1)) consume(ITEMS[id]); }); setHeldTemp('food', 1.6); } break;
      case 'useitem': if (s) { const old = INV.sel; INV.sel = PANEL.selSlot; closePanel(); ITEMS[s.id].use(); setTimeout(() => INV.sel = old, 50); } break;
      case 'wear': if (s) { equipWear(s.id); refreshPanel(); } break;
      case 'drop': if (s) { INV.slots[PANEL.selSlot] = null; PANEL.selSlot = -1; invDirty(); refreshPanel(); } break;
      case 'tohot': if (s) { const tmp = INV.slots[INV.sel]; INV.slots[INV.sel] = s; INV.slots[PANEL.selSlot] = tmp; PANEL.selSlot = INV.sel; invDirty(); refreshPanel(); } break;
      case 'fuel': { const f = STRUCTS.find(o => o.type === 'campfire' && Math.hypot(o.x - PL.pos.x, o.z - PL.pos.z) < 4.5); if (f) addFuel(f); refreshPanel(); break; }
    }
    return;
  }
  if (t.classList.contains('slot') && t.dataset.i !== undefined) {
    const i = +t.dataset.i;
    if (PANEL.name === 'storage') { moveStorage(i); return; }
    if (PANEL.name === 'inv') { if (PANEL.dragged) { PANEL.dragged = false; return; } if (PANEL.selSlot >= 0 && PANEL.selSlot !== i && !INV.slots[PANEL.selSlot] === false && PANEL.tapSwap) { swapSlots(PANEL.selSlot, i); PANEL.tapSwap = false; } else { PANEL.selSlot = i; PANEL.tapSwap = G.isTouch; } refreshPanel(); }
  }
}
function swapSlots(a, b) { const t = INV.slots[a]; INV.slots[a] = INV.slots[b]; INV.slots[b] = t; PANEL.selSlot = b; invDirty(); }
function setupDrag(pn) {
  if (PANEL.name !== 'inv' || G.isTouch) return; let from = -1;
  pn.addEventListener('pointerdown', e => { const s = e.target.closest('.slot'); if (s && s.dataset.i !== undefined && INV.slots[+s.dataset.i]) from = +s.dataset.i; });
  pn.addEventListener('pointerup', e => { const s = e.target.closest('.slot'); if (from >= 0 && s && s.dataset.i !== undefined && +s.dataset.i !== from) { swapSlots(from, +s.dataset.i); PANEL.dragged = true; refreshPanel(); } from = -1; });
}
function moveStorage(i) {
  const o = PANEL.data; if (i >= 100) { const s = o.storage[i - 100]; if (!s) return; const before = count(s.id); addItem(s.id, s.n, true); const moved = count(s.id) - before; s.n -= moved; if (s.n <= 0) o.storage[i - 100] = null; }
  else { const s = INV.slots[i]; if (!s) return; const k = o.storage.findIndex(x => x && x.id === s.id && x.n < ITEMS[s.id].stack); const e = k >= 0 ? k : o.storage.indexOf(null); if (e < 0) { feed('Storage full'); return; } if (o.storage[e]) { const sp = ITEMS[s.id].stack - o.storage[e].n; const m = Math.min(sp, s.n); o.storage[e].n += m; s.n -= m; if (s.n <= 0) INV.slots[i] = null; } else { o.storage[e] = s; INV.slots[i] = null; } }
  o.rec.inv = o.storage; invDirty(); refreshPanel(); sfx('pickup'); scheduleSave();
}
function openStorage(o) { openPanel('storage', null, o); }
function openChest(c) { c.opened = true; for (const [id, n] of c.loot) addItem(id, n); sfx('craftdone'); burst(c.x, c.y + .6, c.z, 12, 1.5, 1.5, 1, .08, 1, .85, .4, -.2); stat('chests'); scheduleSave(); }
function openLore(o) { G.world.flags['lore_' + o.id] = true; if (o.id === 'ruins_rune' && !G.world.flags.stoneBuild) { G.world.flags.stoneBuild = true; } openPanel('lore', null, o); sfx('discover'); }

// ===================== MAP =====================
let mapBase = null;
function buildMapBase() {
  const N = 360; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const im = g.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -HALF + (i + .5) / N * WORLD, z = -HALF + (j + .5) / N * WORLD; const h = getH(x, z); const wl = waterLevel(x, z);
    const sh = clamp(.75 + (getH(x - 2, z - 2) - getH(x + 2, z + 2)) * .12, .35, 1.25);
    let r, gg, b;
    if (wl > h + .05) { const d = clamp((wl - h) / 6, 0, 1); r = lerp(70, 30, d); gg = lerp(130, 80, d); b = lerp(140, 110, d); }
    else if (h > 55) { r = 225; gg = 230; b = 235; } else if (h > 38) { r = 130; gg = 125; b = 115; }
    else { const f = fbm(x * .0065 + 50, z * .0065 - 20, 3); r = lerp(150, 70, clamp(f + .3, 0, 1)); gg = lerp(160, 105, clamp(f + .3, 0, 1)); b = lerp(95, 55, clamp(f + .3, 0, 1)); if (trailMask(x, z) > .3) { r = 175; gg = 150; b = 110; } }
    const k = (j * N + i) * 4; im.data[k] = r * sh; im.data[k + 1] = gg * sh; im.data[k + 2] = b * sh; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); mapBase = c;
}
function drawMap() {
  const cv = $('mapcv'); if (!cv) return; const g = cv.getContext('2d'); const W = cv.width; if (!mapBase) buildMapBase();
  g.fillStyle = '#d8c9a3'; g.fillRect(0, 0, W, W); g.imageSmoothingEnabled = true; g.drawImage(mapBase, 0, 0, W, W);
  // parchment tint + fog of war
  g.fillStyle = 'rgba(216,190,140,.18)'; g.fillRect(0, 0, W, W);
  const ex = G.world.explored, cs = W / 64; g.fillStyle = 'rgba(40,34,26,.86)';
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) if (!ex[j * 64 + i]) g.fillRect(i * cs - .5, j * cs - .5, cs + 1, cs + 1);
  const tp = (x, z) => [(x + HALF) / WORLD * W, (z + HALF) / WORLD * W];
  g.font = '600 14px Georgia, serif'; g.textAlign = 'center';
  for (const L of LANDMARKS) { if (L.hidden || !G.world.discovered[L.id]) continue; const [x, y] = tp(L.x, L.z); g.fillStyle = '#2a1d0e'; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 6, y); g.lineTo(x, y + 7); g.lineTo(x - 6, y); g.fill(); g.fillStyle = '#f6e7c4'; g.strokeStyle = 'rgba(30,20,10,.8)'; g.lineWidth = 3; g.strokeText(L.name, x, y - 12); g.fillText(L.name, x, y - 12); }
  const qt = questTarget(); if (qt) { const L = LANDMARKS.find(l => l.id === qt); const [x, y] = tp(L.x, L.z); g.strokeStyle = '#ffd86a'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(x, y, 18, 0, TAU); g.stroke(); g.setLineDash([]); }
  for (const o of STRUCTS) { const [x, y] = tp(o.x, o.z); g.fillStyle = o.type === 'campfire' ? '#ff9a40' : '#5a3a1f'; g.beginPath(); g.arc(x, y, o.type === 'foundation' ? 2 : 3, 0, TAU); g.fill(); }
  const [px, py] = tp(PL.pos.x, PL.pos.z); g.save(); g.translate(px, py); g.rotate(-PL.yaw + Math.PI); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.stroke(); g.fill(); g.restore();
  g.fillStyle = '#2a1d0e'; g.font = '700 16px Georgia, serif'; g.fillText('N', W / 2, 20);
}

// ===================== INPUT =====================
function requestLock() { const c = G.renderer.domElement; if (G.noLock || G.isTouch || document.pointerLockElement) return; try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => { G.noLock = true; }); } catch (e) { G.noLock = true; } }
function setupInput() {
  const cv = G.renderer.domElement;
  document.addEventListener('pointerlockerror', () => { G.noLock = true; });
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const c = e.code; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault();
    if (G.mode !== 'play') { if (c === 'Escape' && G.panelOpen) closePanel(); return; }
    if (c === 'Escape') { if (G.panelOpen && PANEL.name !== 'death') closePanel(); else if (G.buildMode) G.buildMode = false; else if (!G.panelOpen) openPanel('pause'); return; }
    if (c === 'Tab' || c === 'KeyI') { if (G.panelOpen === 'inv') closePanel(); else if (!G.panelOpen) openPanel('inv'); return; }
    if (c === 'KeyM') { if (G.panelOpen === 'map') closePanel(); else if (!G.panelOpen) openPanel('map'); return; }
    if (c === 'KeyJ') { if (G.panelOpen === 'journal') closePanel(); else if (!G.panelOpen) openPanel('journal'); return; }
    if (G.panelOpen) return;
    IN.keys.add(c); initAudio();
    if (e.repeat) return;
    if (c === 'Space') IN.edges.add('jump');
    if (c === 'KeyC' || c === 'ControlLeft') { IN.edges.add('crouch'); IN.crouchHeld = true; }
    if (c === 'Enter' && TK.active()) TK.next(); // the mouse is captured, so Enter stands in for the Next button
    if (c === 'KeyE') doInteract();
    if (c === 'KeyB') toggleBuild();
    if (c === 'KeyG' && PL.carry) dropCarry();
    if (c.startsWith('Digit')) { const n = +c.slice(5); if (n >= 1 && n <= 8) { if (G.buildMode) { const t = BP_ORDER[n - 1]; if (t) setBuildSel(t); } else { INV.sel = n - 1; invDirty(); } } }
    if (G.buildMode) { if (c === 'KeyR') { BUILD.rot = (BUILD.rot + 1) % 4; BUILD.angle += Math.PI / 8; } if (c === 'KeyT' && G.world.flags.stoneBuild) BUILD.stone = !BUILD.stone; if (c === 'KeyX') removeTargeted(); }
    else if (c === 'KeyR' && PL.carry) doUse();
  });
  window.addEventListener('keyup', (e) => { IN.keys.delete(e.code); if (e.code === 'KeyC' || e.code === 'ControlLeft') IN.crouchHeld = false; });
  window.addEventListener('blur', () => { IN.keys.clear(); IN.useHeld = false; });
  let downAt = 0, dragDist = 0;
  cv.addEventListener('mousedown', (e) => {
    if (G.mode !== 'play' || G.panelOpen) return; initAudio();
    if (!document.pointerLockElement && !G.noLock && !G.isTouch) { requestLock(); return; }
    downAt = performance.now(); dragDist = 0;
    if (document.pointerLockElement && e.button === 0) { if (G.buildMode) tryPlace(); else { IN.useHeld = true; doUse(); } }
    if (e.button === 2 && G.buildMode) { BUILD.rot = (BUILD.rot + 1) % 4; BUILD.angle += Math.PI / 8; }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) IN.useHeld = false;
    if (G.noLock && G.mode === 'play' && !G.panelOpen && e.target === cv && e.button === 0 && dragDist < 6 && performance.now() - downAt < 400) { if (G.buildMode) tryPlace(); else doUse(); }
  });
  window.addEventListener('mousemove', (e) => {
    if (G.mode !== 'play' || G.panelOpen) return;
    if (document.pointerLockElement) { IN.lookX += e.movementX; IN.lookY += e.movementY; }
    else if (G.noLock && (e.buttons & 1 || e.buttons & 2)) { IN.lookX += e.movementX * 1.4; IN.lookY += e.movementY * 1.4; dragDist += Math.abs(e.movementX) + Math.abs(e.movementY); }
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('wheel', (e) => {
    if (G.mode !== 'play' || G.panelOpen) return; const d = Math.sign(e.deltaY);
    if (G.buildMode && !e.ctrlKey) { const i = BP_ORDER.indexOf(BUILD.sel); setBuildSel(BP_ORDER[(i + d + BP_ORDER.length) % BP_ORDER.length]); }
    else if (e.ctrlKey || e.altKey) CAM.distT = clamp(CAM.distT + d * .5, 1.8, 9);
    else { INV.sel = (INV.sel + d + 8) % 8; invDirty(); }
  }, { passive: true });
  $('buildbar').addEventListener('click', (e) => { const b = e.target.closest('.bp'); if (!b) return; if (b.dataset.t) setBuildSel(b.dataset.t); const a = b.dataset.a; if (a === 'rot') { BUILD.rot = (BUILD.rot + 1) % 4; BUILD.angle += Math.PI / 8; } if (a === 'mat') { if (G.world.flags.stoneBuild) BUILD.stone = !BUILD.stone; else feed('Learn stonework at the ruins first'); } if (a === 'rm') removeTargeted(); if (a === 'exit') toggleBuild(); $('buildbar').dataset.k = ''; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'play') { saveGame(true); if (!G.panelOpen) openPanel('pause'); } if (AU.ctx) AU.ctx.suspend(); } else if (AU.ctx && G.mode !== 'loading') AU.ctx.resume(); });
  window.addEventListener('resize', onResize);
  if (G.isTouch) setupTouch();
}
function toggleBuild() { if (G.panelOpen || PL.swimming) return; G.buildMode = !G.buildMode; $('buildbar').dataset.k = ''; if (G.buildMode) { feed('Build mode: choose a piece below'); quest('buildmode'); } }
function removeTargeted() { const o = targetStruct(); if (!o) { feed('Aim at one of your structures'); return; } removeStruct(o, true); sfx('rockbreak'); burst(o.x, o.y + .5, o.z, 12, 3, 1.5, .8, .2, .5, .45, .4, .3); scheduleSave(); }
// ----- gamepad -----
const PAD = { prev: [] };
function pollGamepad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && [...pads].find(x => x && x.connected); if (!p) { if (PAD.on) { IN.mx = IN.my = 0; PAD.on = false; } return; }
  PAD.on = true; const dz = (v) => Math.abs(v) < .15 ? 0 : (v - Math.sign(v) * .15) / .85; const b = (i) => p.buttons[i] && p.buttons[i].pressed; const pressed = (i) => b(i) && !PAD.prev[i];
  if (G.panelOpen) { if (pressed(1) || pressed(9)) { if (PANEL.name !== 'death') closePanel(); } if (pressed(3) && G.panelOpen === 'inv') closePanel(); padNav(p, pressed); }
  else if (G.mode === 'play') {
    IN.mx = dz(p.axes[0]); IN.my = -dz(p.axes[1]); IN.stickMag = Math.hypot(IN.mx, IN.my);
    IN.lookX += dz(p.axes[2]) * 900 * dt; IN.lookY += dz(p.axes[3]) * 650 * dt;
    IN.sprint = b(6) || b(10);
    if (pressed(0)) IN.edges.add('jump'); if (pressed(1)) IN.edges.add('crouch'); IN.crouchHeld = b(1);
    if (pressed(2)) doInteract(); if (pressed(3)) openPanel('inv'); if (pressed(7)) { initAudio(); if (G.buildMode) tryPlace(); else doUse(); }
    if (pressed(4)) { if (G.buildMode) { const i = BP_ORDER.indexOf(BUILD.sel); setBuildSel(BP_ORDER[(i - 1 + BP_ORDER.length) % BP_ORDER.length]); } else { INV.sel = (INV.sel + 7) % 8; invDirty(); } }
    if (pressed(5)) { if (G.buildMode) { const i = BP_ORDER.indexOf(BUILD.sel); setBuildSel(BP_ORDER[(i + 1) % BP_ORDER.length]); } else { INV.sel = (INV.sel + 1) % 8; invDirty(); } }
    if (pressed(12)) toggleBuild(); if (pressed(14) || pressed(15)) { BUILD.rot = (BUILD.rot + 1) % 4; BUILD.angle += Math.PI / 8; } if (pressed(13) && G.buildMode) removeTargeted();
    if (pressed(9)) openPanel('pause'); if (pressed(8)) openPanel('map');
  } else if (G.mode === 'menu') { padNav(p, pressed); }
  PAD.prev = p.buttons.map(x => x.pressed);
}
function padNav(p, pressed) {
  const scope = G.panelOpen ? $('pnl') : $('menu'); if (!scope) return; const els = [...scope.querySelectorAll('button,select,input')].filter(e => e.offsetParent); if (!els.length) return;
  let i = els.indexOf(document.activeElement);
  if (pressed(13) || pressed(15)) { i = (i + 1) % els.length; els[i].focus(); } if (pressed(12) || pressed(14)) { i = (i - 1 + els.length) % els.length; els[i].focus(); }
  if (pressed(0) && i >= 0) els[i].click(); if (pressed(4) || pressed(5)) { const tabs = [...scope.querySelectorAll('.tab')]; const cur = tabs.findIndex(t => t.classList.contains('on')); if (tabs.length) tabs[(cur + (pressed(5) ? 1 : tabs.length - 1)) % tabs.length].click(); }
}
// ----- touch -----
function setupTouch() {
  document.body.classList.add('touch'); $('touch').classList.remove('hidden');
  const joy = $('joy'), base = $('joybase'), knob = $('joyknob'); let jid = null, jx = 0, jy = 0;
  joy.addEventListener('pointerdown', e => { if (G.mode !== 'play') return; initAudio(); jid = e.pointerId; jx = e.clientX; jy = e.clientY; base.style.display = 'block'; base.style.left = (jx - 60) + 'px'; base.style.top = (jy - 60 - (window.innerHeight - joy.getBoundingClientRect().height)) + 'px'; joy.setPointerCapture(e.pointerId); });
  joy.addEventListener('pointermove', e => { if (e.pointerId !== jid) return; let dx = e.clientX - jx, dy = e.clientY - jy; const l = Math.hypot(dx, dy), m = 55; if (l > m) { dx = dx / l * m; dy = dy / l * m; } knob.style.left = (33 + dx) + 'px'; knob.style.top = (33 + dy) + 'px'; IN.mx = dx / m; IN.my = -dy / m; IN.stickMag = Math.min(1, l / m); IN.sprint = l > m * 1.6 || $('tSprint').classList.contains('on'); });
  const jend = e => { if (e.pointerId !== jid) return; jid = null; IN.mx = IN.my = 0; IN.stickMag = 0; knob.style.left = knob.style.top = '33px'; base.style.display = 'none'; if (!$('tSprint').classList.contains('on')) IN.sprint = false; };
  joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
  const look = $('look'); let lid = null, lx = 0, ly = 0;
  look.addEventListener('pointerdown', e => { if (G.mode !== 'play') return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; look.setPointerCapture(e.pointerId); });
  look.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; IN.lookX += (e.clientX - lx) * 2.2; IN.lookY += (e.clientY - ly) * 2.2; lx = e.clientX; ly = e.clientY; });
  const lend = e => { if (e.pointerId === lid) lid = null; }; look.addEventListener('pointerup', lend); look.addEventListener('pointercancel', lend);
  const tb = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (G.mode !== 'play') return; initAudio(); fn(); });
  tb('tJump', () => IN.edges.add('jump')); tb('tCrouch', () => { IN.edges.add('crouch'); IN.crouchHeld = true; setTimeout(() => IN.crouchHeld = false, 600); });
  tb('tAct', () => doInteract()); tb('tUse', () => { if (G.buildMode) tryPlace(); else doUse(); });
  tb('tSprint', () => { const on = $('tSprint').classList.toggle('on'); IN.sprint = on; });
  tb('tBuild', toggleBuild); tb('tBag', () => G.panelOpen === 'inv' ? closePanel() : openPanel('inv')); tb('tMap', () => G.panelOpen === 'map' ? closePanel() : openPanel('map')); tb('tPause', () => openPanel('pause'));
}
