// Pace King: screens, buttons, saving, and the frame loop.
import {createWorld} from './world.js';
import {A} from './audio.js';
import * as G from './game.js';
import {LANE, RACES, SHOES, MEALS, SNACKS, DRILLS, STATS, GOALS, goalPay} from './data.js';
import {SKINS, KITS, HAIRS, STYLES} from './runner.js';

const $ = id => document.getElementById(id), KEY = 'pedro-pace-king-v1';
const show = (id, v) => { $(id).hidden = !v; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ic = (n, c = '') => `<svg class="i ${c}"><use href="#i-${n}"/></svg>`;
const ord = n => n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
const hex = n => '#' + n.toString(16).padStart(6, '0');
const fmtTime = s => { s = Math.max(0, Math.round(s)); const h = s / 3600 | 0, m = (s / 60 | 0) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const fmtPace = v => v > 0.6 ? fmtTime(1000 / v) : '--:--';
const pct = x => Math.round(x * 100) + '%';
const medalSvg = (pos, size = 40) => { const c = pos === 1 ? ['#ffe07a', '#f5b921', '#b97f00'] : pos === 2 ? ['#f4f6f9', '#c3cbd6', '#7f8a99'] : pos === 3 ? ['#f0b98a', '#cd7f3c', '#8a4b17'] : ['#3a4a66', '#2a3850', '#1c2740'];
  return `<svg class="medal${pos > 3 || !pos ? ' none' : ''}" width="${size}" height="${size}" viewBox="0 0 48 48"><path d="M13 2h9l3 13h-7z" fill="#2b7fff"/><path d="M26 2h9l-5 13h-7z" fill="#e2502f"/><circle cx="24" cy="29" r="16" fill="${c[1]}"/><circle cx="24" cy="29" r="12" fill="${c[0]}" stroke="${c[2]}" stroke-width="1.5"/><text x="24" y="35.5" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-style="italic" font-weight="800" font-size="19" fill="${c[2]}">${pos && pos <= 3 ? pos : ''}</text></svg>`; };

// ---------- saved progress
const DEF = () => ({v: 1, name: 'You', coins: 30, stats: {end: {lvl: 1, xp: 0}, spd: {lvl: 1, xp: 0}, rhy: {lvl: 1, xp: 0}}, shoe: 0, shoes: [0], meals: {}, snacks: {banana: 2}, medals: {}, free: 0, tot: {km: 0, races: 0, golds: 0}, look: {skin: 1, kit: 0, hair: 1, style: 0, shades: 1, band: 1, bib: 7}, snd: 1, tut: 0, tut2: 0, hop: 0, dodge: 0, goals: ['coins', 'clears', 'medal'], gl: {}, gn: 0, last: {meal: 'toast', snacks: []}, resume: null, runs: 0});
let sv = DEF();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) sv = {...sv, ...s, stats: {...sv.stats, ...s.stats}, look: {...sv.look, ...s.look}, tot: {...sv.tot, ...s.tot}}; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) {} };
// a run saved by the first version of the game has no road items: it cannot be continued
if (sv.resume && !Array.isArray(sv.resume.items)) sv.resume = null;
// ---------- goals: three at a time, each pays coins and comes back harder
function goalsFix() { if (!sv.gl || typeof sv.gl !== 'object') sv.gl = {}; const ok = Array.isArray(sv.goals) ? sv.goals.filter((id, i, a) => GOALS.some(x => x.id === id) && a.indexOf(id) === i).slice(0, 3) : []; sv.goals = ok; while (sv.goals.length < 3) sv.goals.push(newGoal([])); }
function newGoal(skip) { sv.gn = (sv.gn || 0) + 1; for (let k = 0; k < GOALS.length; k++) { const id = GOALS[(sv.gn + k) % GOALS.length].id; if (!sv.goals.includes(id) && !skip.includes(id)) return id; } return GOALS[0].id; }
const goalOf = id => { const d = GOALS.find(x => x.id === id), l = sv.gl[id] || 0, n = d.n(l); return {id, l, n, text: d.text(n), pay: goalPay(l)}; };
function checkGoals(f) { const done = []; sv.goals.forEach((id, i) => { const q = goalOf(id); if ((f[id] || 0) >= q.n) { done.push(q); sv.coins += q.pay; sv.gl[id] = q.l + 1; sv.goals[i] = ''; } }); const skip = done.map(q => q.id); sv.goals.forEach((id, i) => { if (!id) sv.goals[i] = newGoal(skip); }); return done; }
goalsFix();

let W, st = 'hub', tab = 'race', g = null, paused = false, fin = false, finT = 0, sum = null, pre = null, frameAt = 0, bad = false, peek = -1;
let gmin = 1.7, gmax = 4, hintT = 3, breathT = 0, lastFlow = -1, lastPos = 0, lastZone = '', hudN = 0, toastT = 0, draftT = 0, resetArm = 0, lastCoins = -1, lastTb = '', podDone = false, hintOn = '', hillTag = '';
const portrait = () => innerWidth / innerHeight < 0.9;
const unlocked = i => i === 0 || ((sv.medals[RACES[i - 1].id] || {}).best || 99) <= 3;
const hubTheme = () => { let t = 'park'; RACES.forEach((r, i) => { if (unlocked(i)) t = r.theme; }); return t; };

addEventListener('error', () => { bad = true; show('err', true); });
addEventListener('unhandledrejection', () => { show('err', true); });
function toast(t) { $('toast').textContent = t; show('toast', true); toastT = 2.6; }

// ---------- hub
function top() { $('tName').textContent = sv.name.toUpperCase(); $('tOvr').textContent = 'OVR ' + G.overall(sv); $('tCoins').textContent = sv.coins.toLocaleString('en-US'); $('uSnd').setAttribute('href', sv.snd ? '#i-snd' : '#i-mute'); }
const leaves = n => `<span class="leaf" aria-label="${n} of 5 healthy">${[1, 2, 3, 4, 5].map(i => ic('leaf', i <= n ? 'y' : '')).join('')}</span>`;
function paneRace() {
  let h = '<h2 class="pt">Pick a race</h2>' + goalsHtml(null);
  if (sv.resume) { const r = RACES.find(x => x.id === sv.resume.raceId); h += `<div class="resume"><div><b>${r ? r.name : 'Free Run'}</b><small>Saved at ${(sv.resume.dist / 1000).toFixed(1)} km</small></div><button class="btn" data-a="resume">Continue</button><button class="btn ghost" data-a="drop">Drop</button></div>`; }
  RACES.forEach((r, i) => { const m = sv.medals[r.id], open = unlocked(i);
    h += `<button class="bib${open ? '' : ' lock'}" data-a="race" data-v="${r.id}"><span class="bno">No. ${r.no}</span><span class="bk">${r.short}</span><span class="bi"><b>${r.name}</b><small>${open ? `${r.field} runners · ${r.prize[0].toLocaleString('en-US')} coins` : `Finish top 3 in ${RACES[i - 1].name}`}</small>${m ? `<small class="pb">Best ${m.best}${ord(m.best)} · ${fmtTime(m.time)}</small>` : ''}</span><span class="bm">${open ? (m && m.best <= 3 ? medalSvg(m.best, 38) : ic('go')) : ic('lock')}</span></button>`; });
  return h + `<button class="bib free" data-a="free"><span class="bno">Any distance</span><span class="bk">Free</span><span class="bi"><b>Free Run</b><small>Run as far as you want. It gets harder the farther you go.</small>${sv.free ? `<small class="pb">Longest ${sv.free.toFixed(1)} km</small>` : ''}</span><span class="bm">${ic('go')}</span></button>`;
}
function goalsHtml(f) { return `<div class="goals"><h3>Goals</h3>${sv.goals.map(id => { const q = goalOf(id), v = f ? Math.min(q.n, Math.floor(f[id] || 0)) : -1; return `<div class="goal"><span>${q.text}${v >= 0 && id !== 'medal' ? `<small>${v} / ${q.n}</small>` : ''}</span><b>${ic('coin')}${q.pay}</b></div>`; }).join('')}</div>`; }
function paneTrain() {
  let h = '<h2 class="pt">Training</h2><p class="sub">Short drills on the track. Do well to earn more XP.</p>';
  for (const d of DRILLS) { const s = sv.stats[d.stat], max = s.lvl >= G.MAXLVL;
    h += `<div class="stat"><div class="hd"><b>${STATS[d.stat]}</b><span>LEVEL ${s.lvl}</span></div><div class="bar"><i style="width:${max ? 100 : s.xp / G.need(s.lvl) * 100}%"></i></div><p>${d.gain}.</p><div class="ft"><small><b>${d.name}</b> · ${d.dur} s<br>${d.text}</small><button class="btn" data-a="drill" data-v="${d.id}">Train</button></div></div>`; }
  return h;
}
function paneShoes() {
  let h = '<h2 class="pt">Shoes</h2><p class="sub">Better shoes give a longer stride and save energy. Tap a pair to see it.</p>';
  SHOES.forEach((s, i) => { const own = sv.shoes.includes(i), on = sv.shoe === i;
    h += `<div class="row" data-a="peek" data-v="${i}"><span class="sw" style="color:${hex(s.col)}">${ic('shoe')}</span><span><b>${s.name}</b><small>${i ? `+${Math.round(s.stride / 1.12 * 100)}% stride · ${Math.round(s.eff * 100)}% less energy` : 'No bonus'}</small><small>${s.text}</small></span>${on ? '<button class="btn on" disabled>Wearing</button>' : own ? `<button class="btn ghost" data-a="wear" data-v="${i}">Wear</button>` : `<button class="btn gold" data-a="buyshoe" data-v="${i}"${sv.coins < s.price ? ' disabled' : ''}>${ic('coin')}${s.price.toLocaleString('en-US')}</button>`}</div>`; });
  return h;
}
function paneFood() {
  const rows = (list, bag, a) => list.map(f => `<div class="row"><span class="sw" style="color:${f.leaf >= 4 ? 'var(--green)' : f.leaf <= 1 ? 'var(--tartan)' : 'var(--amber)'}">${ic(a === 'buymeal' ? 'food' : 'bolt')}</span><span><b>${f.name}</b><small>${leaves(f.leaf)}${f.text}</small>${f.price ? `<small class="own">You have ${bag[f.id] || 0}</small>` : '<small class="own">Always free</small>'}</span>${f.price ? `<button class="btn gold" data-a="${a}" data-v="${f.id}"${sv.coins < f.price ? ' disabled' : ''}>${ic('coin')}${f.price}</button>` : '<span></span>'}</div>`).join('');
  return `<h2 class="pt">Kitchen</h2><p class="sub">Healthier food gives more energy. More green leaves means healthier.</p><h3>Meals: eat one before a race</h3>${rows(MEALS, sv.meals, 'buymeal')}<h3>Snacks: carry up to 3 in a race</h3>${rows(SNACKS, sv.snacks, 'buysnack')}`;
}
function paneMedals() {
  let h = `<h2 class="pt">Medals</h2><div class="tot"><div><b>${sv.tot.km.toFixed(0)}</b><small>km run</small></div><div><b>${sv.tot.races}</b><small>races</small></div><div><b>${sv.tot.golds}</b><small>golds</small></div></div>`;
  for (const r of RACES) { const m = sv.medals[r.id]; h += `<div class="mrow">${medalSvg(m ? m.best : 0)}<span><b>${r.name}</b><small>${m ? `Best place ${m.best}${ord(m.best)} · ${m.golds} gold${m.golds === 1 ? '' : 's'}` : 'Not finished yet'}</small></span><span class="t num">${m ? fmtTime(m.time) : '--:--'}</span></div>`; }
  return h + `<div class="mrow">${medalSvg(0)}<span><b>Free Run</b><small>Longest run</small></span><span class="t num">${sv.free ? sv.free.toFixed(1) + ' km' : '--'}</span></div>`;
}
function renderTab() {
  $('pane').innerHTML = {race: paneRace, train: paneTrain, shoes: paneShoes, food: paneFood, medals: paneMedals}[tab]();
  for (const b of $('nav').children) b.classList.toggle('on', b.dataset.tab === tab);
  top();
}
function setTab(t) { if (peek >= 0) { peek = -1; W.setLook(sv.look, sv.shoe); } tab = t; renderTab(); $('pane').scrollTop = 0; layout(); }
function layout() { if (!W) return; const p = portrait(); if (st === 'race') W.setShift(0, p ? 0.1 : 0.03); else W.setShift(p ? 0 : 0.2, p ? (st === 'res' ? 0.3 : 0.25) : 0); show('logo', st !== 'race' && st !== 'res'); }
function goHub() { st = 'hub'; g = null; paused = false; W.hub(hubTheme()); show('hud', false); show('res', false); show('pre', false); show('pause', false); show('big', false); show('hub', true); $('vig').className = ''; A.crowd(0.05); renderTab(); layout(); }

function act(a, v, el) {
  A.init(); A.wake();
  if (a === 'race') { const i = RACES.findIndex(r => r.id === v); if (!unlocked(i)) return toast(`Finish top 3 in ${RACES[i - 1].name} to unlock`); A.ui(); openPre('race', v); }
  else if (a === 'free') { A.ui(); openPre('free', ''); }
  else if (a === 'drill') { A.ui(); startRun(v, ''); }
  else if (a === 'resume') resumeRun();
  else if (a === 'drop') { sv.resume = null; save(); renderTab(); }
  else if (a === 'peek') { peek = +v; A.ui(); W.setLook(sv.look, peek); }
  else if (a === 'wear') { sv.shoe = +v; peek = -1; A.ui(); save(); W.setLook(sv.look, sv.shoe); renderTab(); }
  else if (a === 'buyshoe') { const s = SHOES[+v]; if (sv.coins < s.price) return toast('Not enough coins yet'); sv.coins -= s.price; sv.shoes.push(+v); sv.shoe = +v; peek = -1; A.coin(); save(); W.setLook(sv.look, sv.shoe); renderTab(); toast(`${s.name}: yours now`); }
  else if (a === 'buymeal' || a === 'buysnack') { const f = (a === 'buymeal' ? MEALS : SNACKS).find(x => x.id === v), bag = a === 'buymeal' ? sv.meals : sv.snacks; if (sv.coins < f.price) return toast('Not enough coins yet'); sv.coins -= f.price; bag[v] = (bag[v] || 0) + 1; A.coin(); save(); const y = $('pane').scrollTop; renderTab(); $('pane').scrollTop = y; }
}

// ---------- before the race: food
function openPre(mode, raceId) {
  const left = id => (sv.snacks[id] || 0), m = sv.last.meal;
  pre = {mode, raceId, meal: m === 'toast' || (sv.meals[m] || 0) > 0 ? m : 'toast', snacks: []};
  for (const id of sv.last.snacks) if (pre.snacks.length < 3 && left(id) - pre.snacks.filter(x => x === id).length > 0) pre.snacks.push(id);
  drawPre(); show('pre', true);
}
function drawPre() {
  const r = RACES.find(x => x.id === pre.raceId), P = G.derive(sv, pre.meal), mine = P.g1 * P.stride;
  let h = r ? `<h2>${r.name}</h2><p>${r.km} km · ${r.field} runners · 1st place wins ${r.prize[0]} coins</p><p class="coach">Coach: the leaders run about <b>${fmtPace(r.top)}</b> per km. Your steady green pace is <b>${fmtPace(mine)}</b>. ${mine * 1.15 >= r.top ? 'You can win this. Jump clean, grab coins and fire TURBO.' : mine * 1.15 > r.top * 0.95 ? 'It will be close. Do not miss a TURBO or a sprint zone.' : 'This will be hard. Training and better shoes will help.'}</p>`
    : `<h2>Free Run</h2><p>No finish line. Run as far as you want, then press the flag to stop.</p><p class="coach">Coach: stay in the green and grab the blue bottles. You keep every coin you pick up.</p>`;
  h += '<h3>Meal before the race</h3><div class="chips">' + MEALS.filter(m => !m.price || (sv.meals[m.id] || 0) > 0).map(m => `<button class="pick${pre.meal === m.id ? ' on' : ''}" data-p="meal" data-v="${m.id}"><b>${m.name}${m.price ? ' ×' + sv.meals[m.id] : ''}</b><small>${m.text}</small></button>`).join('') + '</div>';
  h += '<h3>Snacks to carry</h3><div class="slots">' + [0, 1, 2].map(i => { const f = SNACKS.find(x => x.id === pre.snacks[i]); return `<button class="slot${f ? ' full' : ''}" data-p="slot" data-v="${i}">${f ? f.name : 'Empty'}</button>`; }).join('') + '</div><div class="chips">';
  const have = SNACKS.filter(f => (sv.snacks[f.id] || 0) > 0);
  h += have.length ? have.map(f => { const n = sv.snacks[f.id] - pre.snacks.filter(x => x === f.id).length; return `<button class="pick" data-p="snack" data-v="${f.id}"${n <= 0 || pre.snacks.length >= 3 ? ' disabled' : ''}><b>${f.name} ×${n}</b><small>${f.text}</small></button>`; }).join('') : '<p>No snacks yet. Buy some in the Food tab.</p>';
  $('preC').innerHTML = h + `</div><div class="acts"><button class="btn ghost" data-p="back">Back</button><button class="btn big gold" data-p="go">Start</button></div>`;
}
function preAct(p, v) {
  A.init(); A.ui();
  if (p === 'meal') pre.meal = v; else if (p === 'snack') { if (pre.snacks.length < 3) pre.snacks.push(v); } else if (p === 'slot') pre.snacks.splice(+v, 1);
  else if (p === 'back') return show('pre', false);
  else if (p === 'go') {
    const go = () => { if (pre.meal !== 'toast') sv.meals[pre.meal]--; for (const id of pre.snacks) sv.snacks[id]--; sv.last = {meal: pre.meal, snacks: pre.snacks.slice()}; sv.resume = null; startRun(pre.mode, pre.raceId, pre.meal, pre.snacks); };
    return sv.tut2 ? go() : tutor(go);
  }
  drawPre();
}
let tutNext = null;
function tutor(next) { tutNext = next; show('tut', true); }

// ---------- running
const FREE = ['park', 'river', 'coast', 'city', 'capital', 'night'];
function startRun(mode, raceId, meal = 'toast', snacks = []) {
  A.init(); A.wake(); const m = raceId && sv.medals[raceId];
  g = G.newRun({mode, raceId, sv, mealId: meal, snackIds: snacks, seed: (Date.now() % 100000) + sv.runs * 7, golds: m ? m.golds : 0, tut: mode === 'race' && (sv.hop || 0) < 2});
  g.theme = mode === 'race' ? RACES.find(r => r.id === raceId).theme : mode === 'free' ? FREE[sv.runs % FREE.length] : 'track';
  sv.runs++; save(); begin();
}
function resumeRun() {
  if (!sv.resume) return; A.init(); A.wake();
  g = JSON.parse(JSON.stringify(sv.resume)); Object.assign(g, {st: 'count', countT: 3.4, cn: 9, cad: 0, tapCad: 0, lastTapT: -9, lastSide: 0, holdUntil: 0, streak: 0, flow: 0, ev: [], stAnn: 0, stillT: 0, jt: -1, y: 0, stun: 0, inv: 2, turboT: 0, padT: 0, szOn: false, hill: 0, x: g.lane * LANE});
  begin();
}
function begin() {
  st = 'race'; paused = false; fin = false; finT = 0; sum = null; hintT = 3; lastFlow = lastPos = -1; lastZone = ''; draftT = 0; lastCoins = -1; lastTb = ''; podDone = false; hillTag = ''; setHint(''); A.restart(); $('pop').textContent = '';
  if (peek >= 0) { peek = -1; W.setLook(sv.look, sv.shoe); }
  W.start(g, g.theme); show('hub', false); show('pre', false); show('res', false); show('pause', false); show('hud', true); layout(); hudInit(); A.crowd(g.mode === 'race' ? 0.14 : 0.04);
}
function snapshot() { if (!g || g.st !== 'run' || (g.mode !== 'race' && g.mode !== 'free')) return; const c = {...g, ev: []}; sv.resume = JSON.parse(JSON.stringify(c)); save(); }
function pause() { if (st !== 'race' || paused || fin) return; paused = true; snapshot(); $('pTxt').textContent = g.mode === 'race' || g.mode === 'free' ? 'Your run is saved. You can also come back to it later.' : 'Take a breath.'; show('bEnd', g.mode === 'free' && g.st === 'run'); $('pGoals').innerHTML = g.drill ? '' : goalsHtml(G.feats(g)); show('pause', true); A.crowd(0); }
function unpause() { if (!paused) return; paused = false; show('pause', false); A.wake(); A.crowd(g.mode === 'race' ? 0.14 : 0.04); }

function msg(t, c = '') { const e = document.createElement('div'); e.innerHTML = `<span class="m ${c}">${esc(t)}</span>`; const box = $('hmsg'); box.textContent = ''; box.appendChild(e); }
function big(t) { $('big').innerHTML = `<span>${t}</span>`; show('big', true); }
function pop(t, c = '#fff') { $('pop').innerHTML = `<span style="color:${c}">${esc(t)}</span>`; }
function flash(c) { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = c; }
function setHint(k, text) { if (k === hintOn) return; hintOn = k; const h = $('hint'); if (!k) { h.hidden = true; return; } h.className = k; $('hintT').textContent = text; h.hidden = false; }
function hudInit() {
  const P = g.P, race = RACES.find(r => r.id === g.raceId), drill = !!g.drill; gmin = drill ? 1.3 : 1.7; gmax = drill ? 4.05 : P.g1 + P.yw + 0.5; const f = c => ((c - gmin) / (gmax - gmin) * 100).toFixed(1) + '%';
  $('gauge').style.background = `linear-gradient(90deg,var(--easy) 0 ${f(P.g0)},var(--green) ${f(P.g0)} ${f(P.g1)},var(--amber) ${f(P.g1)} ${f(P.g1 + P.yw)},var(--red) ${f(P.g1 + P.yw)} 100%)`;
  if (drill) $('gauge').style.background = 'linear-gradient(90deg,#3c4960,#55627a)';
  show('gband', drill && g.mode !== 'rhy'); show('hen', !drill); show('hflow', !drill); show('hgap', g.mode === 'race'); show('bStop', g.mode === 'free'); show('hdots', g.mode === 'race'); show('bTurbo', !drill); show('hrow', !drill);
  $('hgoal').textContent = g.mode === 'race' ? `/ ${race.km} km` : g.mode === 'free' ? 'km' : DRILLS.find(d => d.id === g.mode).name;
  $('hpf').textContent = g.mode === 'race' ? `of ${race.field}` : g.mode === 'free' ? 'coins' : 'score';
  $('hdots').innerHTML = g.rivals.map(r => `<i style="background:${hex(KITS[r.kit % KITS.length])}"></i>`).join('');
  $('snk').innerHTML = g.snacks.map((s, i) => { const fd = SNACKS.find(x => x.id === s.id); return `<button data-s="${i}"${s.used ? ' disabled' : ''} aria-label="Eat ${fd.name}"><b>EAT</b>${fd.name.split(' ')[0]}</button>`; }).join('');
  for (const id of ['padL', 'padR']) $(id).lastElementChild.style.opacity = 0;
  $('hmsg').textContent = ''; $('judge').textContent = ''; $('htag').textContent = ''; $('gzl').textContent = 'READY'; $('gpace').textContent = ''; $('vig').className = ''; hudN = 0; hud(true);
}
function hud(force) {
  if (!g || st !== 'race') return; hudN++;
  const P = g.P, slow = force || hudN % 6 === 0, race = g.mode === 'race', drill = g.drill;
  $('gneedle').style.left = Math.min(1, Math.max(0, (g.cad - gmin) / (gmax - gmin))) * 100 + '%';
  if (drill) {
    if (g.mode !== 'rhy') { const a = (drill.lo - gmin) / (gmax - gmin), b = (drill.hi - gmin) / (gmax - gmin); $('gband').style.left = Math.max(0, a) * 100 + '%'; $('gband').style.width = (Math.min(1, b) - Math.max(0, a)) * 100 + '%'; const inb = g.cad >= drill.lo && g.cad <= drill.hi; $('gband').style.borderColor = inb ? '#5cf09c' : '#fff'; $('gband').style.boxShadow = inb ? '0 0 16px #5cf09c' : '0 0 14px #fff'; }
    else for (const [id, side] of [['padL', 1], ['padR', 2]]) { const em = $(id).lastElementChild; let nb = null; for (let i = drill.bi; i < drill.beats.length; i++) { const b = drill.beats[i]; if (b.side === side && b.q < 0 && b.t > g.rt - 0.1) { nb = b; break; } } const d = nb ? nb.t - g.rt : 9; if (d < 0.7 && g.st === 'run') { const k = Math.max(0, d / 0.7); em.style.opacity = 1 - k * 0.7; em.style.transform = `scale(${1 + k * 1.1})`; } else em.style.opacity = 0; }
    if (slow) { $('hp').textContent = Math.round(drill.score * 100); $('hps').textContent = '%'; $('hdist').textContent = Math.max(0, Math.ceil(drill.dur - g.rt)); $('hclock').textContent = 's left'; $('hfill').style.width = Math.min(100, g.rt / drill.dur * 100) + '%'; $('hme').style.left = Math.min(100, g.rt / drill.dur * 100) + '%'; if ($('gzl').textContent !== drill.label && g.st === 'run') $('gzl').textContent = drill.label; $('gpace').textContent = g.mode === 'rhy' && drill.combo > 2 ? 'COMBO ' + drill.combo : ''; }
    if (g.mode === 'rhy') { const j = $('judge'); if (g.rt - drill.lastT < 0.5 && drill.last) { j.textContent = drill.last; j.style.color = drill.last === 'PERFECT' ? '#5cf09c' : drill.last === 'GOOD' ? '#9fd0ff' : drill.last === 'OK' ? '#f5c46a' : '#ff7b7b'; } else j.textContent = ''; }
    return;
  }
  const e = g.energy / P.pool; $('efill').style.transform = `scaleX(${e.toFixed(3)})`;
  if (g.coins !== lastCoins) { const up = g.coins > lastCoins && lastCoins >= 0; lastCoins = g.coins; $('hcn').textContent = g.coins * g.cv; if (up) { const c = $('hco'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } }
  const tbOn = g.turboT > 0, tb = tbOn ? 'on' : g.turbo >= 1 ? 'rdy' : ''; $('bTurbo').style.setProperty('--p', (tbOn ? g.turboT / G.TURBO : g.turbo) * 100); if (tb !== lastTb) { lastTb = tb; $('bTurbo').className = tb; }
  if (slow) {
    const ef = $('efill'); ef.className = e < 0.22 ? 'low' : e < 0.5 ? 'mid' : ''; $('epct').textContent = Math.round(e * 100) + '%';
    $('hdist').textContent = (g.dist / 1000).toFixed(2); $('hclock').textContent = fmtTime(g.clock); $('gpace').textContent = g.st === 'run' ? fmtPace(g.speed) + ' /km' : '';
    const pr = race ? Math.min(1, g.dist / g.goal) : (g.dist % 1000) / 1000; $('hfill').style.width = pr * 100 + '%'; $('hme').style.left = pr * 100 + '%';
    if (race) {
      if (g.pos !== lastPos) { lastPos = g.pos; $('hp').textContent = g.pos; $('hps').textContent = ord(g.pos); }
      const d = $('hdots').children; let ah = null, bh = null;
      g.rivals.forEach((r, i) => { d[i].style.left = Math.min(1, r.dist / g.goal) * 100 + '%'; if (r.fin) return; if (r.dist > g.dist) { if (!ah || r.dist < ah.dist) ah = r; } else if (!bh || r.dist > bh.dist) bh = r; });
      $('gA').textContent = ah ? `▲ ${ah.name}  +${fmtTime((ah.dist - g.dist) / Math.max(1, ah.v))}` : ''; $('gB').textContent = bh ? `▼ ${bh.name}  -${fmtTime((g.dist - bh.dist) / Math.max(1, bh.v))}` : '';
    } else { $('hp').textContent = Math.round(g.dist / 1000 * 3) + g.coins; $('hps').textContent = ''; }
    const fl = Math.round(g.flow * 5); if (fl !== lastFlow) { lastFlow = fl; const p = $('hflow').children; for (let i = 0; i < 5; i++) p[i].classList.toggle('on', i < fl); $('fl').textContent = fl >= 5 ? 'IN THE ZONE' : g.draft ? 'DRAFTING' : ''; }
  }
}
const ZL = {walk: 'TOO SLOW', easy: 'EASY', green: 'STEADY', push: 'PUSHING', red: 'SPRINT!'};
function events() {
  for (const e of g.ev) {
    const k = e[0];
    if (k === 'count') { big(e[1]); A.count(); }
    else if (k === 'go') { big('GO!'); A.go(); A.crowd(g.mode === 'race' ? 0.4 : 0.05); setTimeout(() => { if (g && g.st === 'run') { show('big', false); A.crowd(g.mode === 'race' ? 0.12 : 0.03); } }, 900); }
    else if (k === 'coin') A.pick();
    else if (k === 'jump') A.jump();
    else if (k === 'land') { A.land(); W.fx('land'); }
    else if (k === 'lane') { A.lane(); if (hintOn === 'l' || hintOn === 'r') { sv.dodge = (sv.dodge || 0) + 1; setHint(''); } }
    else if (k === 'clear') { A.clear(); W.fx('clear'); pop('Nice jump!', '#9fd0ff'); sv.hop = (sv.hop || 0) + 1; }
    else if (k === 'hit') { A.hit(); W.fx('hit', e[2]); flash('r'); msg(e[2] ? `Ouch! -${e[2] * g.cv} coins` : 'Ouch!', 'bad'); if (navigator.vibrate) try { navigator.vibrate(60); } catch (x) {} }
    else if (k === 'smash') { A.smash(); W.fx('smash'); pop('Smash! +' + 2 * g.cv, '#ffb21e'); }
    else if (k === 'pick') { A.power(e[1]); W.fx('pick', e[1]); if (e[1] === 'w') pop('+12% energy', '#7fc0ff'); else if (e[1] === 'm') msg('Coin magnet!', 'gold'); else pop('TURBO charge!', '#ffd23a'); }
    else if (k === 'pad') { A.pad(); W.fx('pad'); pop('Speed pad!', '#35f0c0'); }
    else if (k === 'ready') { A.ready(); msg('TURBO ready: press it!', 'gold'); }
    else if (k === 'turbo') { A.turbo(); W.fx('turbo'); flash('g'); $('vig').classList.add('turbo'); msg('TURBO!', 'gold big'); }
    else if (k === 'turboEnd') { A.turboEnd(); $('vig').classList.remove('turbo'); }
    else if (k === 'zoneIn') { A.zoneIn(); $('vig').classList.add('zone'); msg('Sprint zone: tap fast!', 'gold big'); hillTag = $('htag').textContent; $('htag').textContent = 'SPRINT ZONE'; A.crowd(0.4); }
    else if (k === 'zoneOut') { A.zoneOut(e[1] >= 60); $('vig').classList.remove('zone'); msg(`Sprint ${e[1]}: +${e[2] * g.cv} coins`, e[1] >= 60 ? 'gold' : 'info'); $('htag').textContent = g.hill > 0 ? 'UPHILL' : g.hill < 0 ? 'DOWNHILL' : ''; A.crowd(g.mode === 'race' ? 0.12 : 0.03); }
    else if (k === 'hill') { if (!g.szOn) $('htag').textContent = e[1] > 0 ? 'UPHILL' : e[1] < 0 ? 'DOWNHILL' : ''; }
    else if (k === 'zone') { if (!g.drill) { $('gzl').textContent = g.wall ? 'THE WALL' : ZL[e[1]]; $('gzl').style.color = {walk: '#c7d0de', easy: '#9fd0ff', green: '#5cf09c', push: '#ffd27a', red: '#ff7b7b'}[e[1]]; } $('vig').classList.toggle('red', e[1] === 'red' && !g.drill && !g.szOn); }
    else if (k === 'wall') { msg('You hit the wall', 'bad big'); $('vig').classList.add('wall'); $('gzl').textContent = 'THE WALL'; A.wall(); hintT = 5; }
    else if (k === 'unwall') { msg(sv.runs <= 6 ? 'Back in it: stay in the green' : 'Back in it', 'good'); $('vig').classList.remove('wall'); $('gzl').textContent = ZL[g.zone]; A.unwall(); }
    else if (k === 'km') { const every = g.ts >= 20 ? 5 : g.ts >= 14 ? 2 : 1; if (e[1] % every === 0) { A.km(); if (e[1] * 1000 < g.goal - 100) msg(`${e[1]} km · ${fmtTime(g.clock)}`); snapshot(); } }
    else if (k === 'stationAhead') msg('Water ahead: grab the bottles', 'info');
    else if (k === 'eat') { const f = SNACKS.find(x => x.id === e[1]); msg(`${f.name}: +${Math.round((f.now + (f.slow || 0)) * 100)}% energy`, 'good'); A.eat(); for (const b of $('snk').children) b.disabled = g.snacks[+b.dataset.s].used; }
    else if (k === 'crash') msg('Sugar crash', 'bad');
    else if (k === 'pos') { const up = e[1] < e[2]; if (g.rt > 4) { msg(up ? (e[3] ? `Passed ${e[3]}: ${e[1]}${ord(e[1])}` : `Up to ${e[1]}${ord(e[1])}`) : `Down to ${e[1]}${ord(e[1])}`, up ? 'good' : 'bad'); A.pass(up); } }
    else if (k === 'draft') { if (g.rt - draftT > 25 && g.rt > 8) { draftT = g.rt; msg('Drafting: saving energy', 'info'); } lastFlow = -1; }
    else if (k === 'kick') { msg('Final kick: 500 m to go', 'gold'); A.crowd(0.45); }
    else if (k === 'call') { msg(e[1] ? 'Sprint!' : 'Jog', e[1] ? 'bad big' : 'good big'); A.call(e[1]); }
    else if (k === 'beat') A.hitBeat(e[1]);
    else if (k === 'finish' || k === 'drillEnd') onFinish();
  }
  g.ev.length = 0;
}
// Arrows on the screen the first few times a hurdle or a barrier comes up.
function swipeHints() {
  if (g.st !== 'run' || g.drill || ((sv.hop || 0) >= 4 && (sv.dodge || 0) >= 4) || g.turboT > 0) return setHint('');
  for (const it of g.items) {
    if (it.s) continue; const d = (it.z - g.dist) / g.vs; if (d < 0.5 || d > 15) continue;
    if ((it.t === 'H' || (it.t === 'h' && it.l === g.lane)) && (sv.hop || 0) < 4) return g.jt < 0 ? setHint('up', 'Swipe up to jump') : setHint('');
    if (it.t === 'b' && it.l === g.lane && (sv.dodge || 0) < 4) { let to = 0; for (const l of [g.lane + 1, g.lane - 1]) if (l >= -1 && l <= 1 && !g.items.some(o => o.t === 'b' && Math.abs(o.z - it.z) < 2 && o.l === l)) { to = l - g.lane; break; } return to ? setHint(to > 0 ? 'r' : 'l', to > 0 ? 'Swipe right' : 'Swipe left') : setHint(''); }
  }
  setHint('');
}
function hints(dt) {
  if (g.st === 'run') swipeHints(); else setHint('');
  if (sv.runs > 5 || g.mode !== 'race' || g.st !== 'run') return; hintT -= dt; if (hintT > 0) return;
  const P = g.P, snack = g.snacks.some(s => !s.used);
  if (g.rt > 2 && g.cad < 1.2) { msg('Tap left, right, left, right', 'info'); hintT = 4; }
  else if (g.zone === 'red' && !g.wall && !g.szOn && g.turboT <= 0 && g.goal - g.dist > 600) { msg('Too fast: slow your taps', 'bad'); hintT = 6; }
  else if ((g.zone === 'easy' || g.zone === 'walk') && !g.wall && g.rt > 6 && g.energy > P.pool * 0.5) { msg('Tap faster to reach the green', 'info'); hintT = 6; }
  else if (g.energy < P.pool * 0.3 && snack) { msg('Low energy: eat a snack', 'info'); hintT = 9; }
  else hintT = 1;
}

// ---------- the finish
function bar(k, xp) { const s = sv.stats[k], b = {k, xp, l0: s.lvl, x0: s.xp}; b.ups = G.addXp(s, xp); b.l1 = s.lvl; b.x1 = s.xp; return b; }
function onFinish() {
  if (fin) return; fin = true; finT = 0; sv.resume = null; const mode = g.mode, rw = G.reward(g); $('vig').className = ''; setHint(''); $('htag').textContent = '';
  const run = {coins: g.coins, clears: g.clears, zone: g.zoneBest, road: rw.road, prize: rw.prize, goals: g.drill ? [] : checkGoals(G.feats(g))};
  if (mode === 'race') {
    const i = RACES.findIndex(r => r.id === g.raceId), race = RACES[i], m = sv.medals[race.id] || (sv.medals[race.id] = {best: 99, time: 0, golds: 0, runs: 0}), was = unlocked(i + 1);
    const pb = !m.time || g.fin < m.time; m.runs++; if (g.pos < m.best) m.best = g.pos; if (pb) m.time = g.fin; if (g.pos === 1) { m.golds++; sv.tot.golds++; }
    sv.tot.races++; sv.tot.km += race.km; sv.coins += rw.coins;
    sum = {mode, race, run, pos: g.pos, time: g.fin, pb, coins: rw.coins, bars: ['end', 'spd', 'rhy'].map(k => bar(k, rw.xp)), table: G.table(g), unlock: !was && RACES[i + 1] && unlocked(i + 1) ? RACES[i + 1].name : ''};
    if (g.pos <= 3) W.burst(); A.fanfare(g.pos); A.crowd(g.pos <= 3 ? 0.6 : 0.3); big(g.pos === 1 ? 'WIN!' : g.pos + ord(g.pos));
  } else if (mode === 'free') {
    const km = g.dist / 1000, rec = km > sv.free; if (rec) sv.free = km; sv.tot.km += km; sv.coins += rw.coins;
    sum = {mode, km, rec, run, time: g.fin, coins: rw.coins, bars: ['end', 'spd', 'rhy'].map(k => bar(k, rw.xp))}; A.fanfare(2);
  } else {
    const d = DRILLS.find(x => x.id === mode), xp = G.drillXp(sv.stats[d.stat].lvl, rw.score);
    sum = {mode, d, score: rw.score, stars: rw.stars, coins: 0, bars: [bar(d.stat, xp)]}; A.fanfare(rw.stars >= 2 ? 2 : 0);
  }
  save();
}
function showResults() {
  st = 'res'; show('hud', false); show('big', false); layout(); const s = sum; let h = '';
  const bars = s.bars.map(b => `<div class="xp"><span style="text-align:left;color:var(--fg)">${STATS[b.k]}</span><div class="bar"><i data-w="${b.l1 >= G.MAXLVL ? 100 : b.x1 / G.need(b.l1) * 100}" style="width:${b.ups ? 0 : b.x0 / G.need(b.l0) * 100}%"></i></div><span class="${b.ups ? 'up' : ''}">${b.ups ? 'LEVEL ' + b.l1 : '+' + b.xp + ' XP'}</span></div>`).join('');
  const r = s.run, extra = r ? `<div class="kv s3"><div><b class="num">${r.road}</b><small>road coins</small></div><div><b class="num">${r.clears}</b><small>hurdles</small></div><div><b class="num">${r.zone || '-'}</b><small>best sprint</small></div></div>${r.goals.map(q => `<div class="gd"><span>Goal done: ${q.text}</span><b>+${q.pay}</b></div>`).join('')}` : '';
  if (s.mode === 'race') {
    h = `<div class="rtop">${medalSvg(s.pos, 86)}<div id="rpos">${s.pos}${ord(s.pos)}<small>${s.race.name}</small></div></div>
    <div class="kv"><div class="${s.pb ? 'new' : ''}"><b class="num">${fmtTime(s.time)}</b><small>${s.pb ? 'new best time' : 'time'}</small></div><div><b class="num">${fmtPace(s.race.km * 1000 / s.time)}</b><small>per km</small></div><div class="new"><b class="num">+${s.coins}</b><small>coins</small></div></div>
    ${s.unlock ? `<p class="note">New race unlocked: <b>${s.unlock}</b></p>` : ''}${s.pos > 3 ? `<p class="note" style="background:#2a2412;border-color:var(--amber);color:#ffe2a8!important">Finish in the top 3 to win a medal. Training and better shoes make you faster.</p>` : ''}
    ${extra}<h3>You got stronger</h3>${bars}<h3>Results</h3><ol class="tb">${s.table.map((r, i) => `<li class="${r.you ? 'you' : ''}"><span>${i + 1}</span><span>${r.you ? esc(sv.name) : r.name}</span><span>${fmtTime(r.time)}</span></li>`).join('')}</ol>
    <div class="acts"><button class="btn ghost" data-r="again">Race again</button><button class="btn big" data-r="home">Continue</button></div>`;
  } else if (s.mode === 'free') {
    h = `<div class="rtop"><div id="rpos">${s.km.toFixed(2)} km<small>Free Run${s.rec ? ' · new longest run' : ''}</small></div></div>
    <div class="kv"><div><b class="num">${fmtTime(s.time)}</b><small>time</small></div><div><b class="num">${fmtPace(s.km * 1000 / Math.max(1, s.time))}</b><small>per km</small></div><div class="new"><b class="num">+${s.coins}</b><small>coins</small></div></div>
    ${extra}<h3>You got stronger</h3>${bars}<div class="acts"><button class="btn big" data-r="home">Continue</button></div>`;
  } else {
    h = `<div class="rtop"><div id="rpos">${Math.round(s.score * 100)}%<small>${s.d.name} · ${['Keep practicing', 'Good work', 'Great session', 'Perfect session'][s.stars]}</small></div></div>
    <h3>${STATS[s.d.stat]}</h3>${bars}<div class="acts"><button class="btn ghost" data-r="again">Train again</button><button class="btn big" data-r="home">Continue</button></div>`;
  }
  $('resC').innerHTML = h; show('res', true); $('resC').scrollTop = 0; top();
  setTimeout(() => { for (const i of $('resC').querySelectorAll('.bar i')) i.style.width = i.dataset.w + '%'; if (s.bars.some(b => b.ups)) A.level(); else if (s.coins) A.coin(); }, 350);
}

// ---------- runner editor
function drawMe() {
  const L = sv.look, sw = (key, list) => `<div class="swr">${list.map((c, i) => `<button class="swb${L[key] === i ? ' on' : ''}" data-m="${key}" data-v="${i}" aria-label="${key} ${i + 1}"><i style="background:${hex(c)}"></i></button>`).join('')}</div>`;
  $('meC').innerHTML = `<h2>Your runner</h2><h3>Name</h3><input id="nm" maxlength="10" value="${esc(sv.name)}" autocomplete="off" aria-label="Runner name">
  <h3>Skin</h3>${sw('skin', SKINS)}<h3>Kit colour</h3>${sw('kit', KITS)}<h3>Hair colour</h3>${sw('hair', HAIRS)}
  <h3>Hair style</h3><div class="chips">${STYLES.map((s, i) => `<button class="btn ${L.style === i ? '' : 'ghost'}" data-m="style" data-v="${i}">${s}</button>`).join('')}</div>
  <h3>Extras</h3><div class="chips"><button class="btn ${L.shades ? '' : 'ghost'}" data-m="shades" data-v="${L.shades ? 0 : 1}">Sunglasses</button><button class="btn ${L.band ? '' : 'ghost'}" data-m="band" data-v="${L.band ? 0 : 1}">Headband</button></div>
  <div class="acts"><button class="btn ghost" data-m="reset">${resetArm ? 'Tap again to erase everything' : 'Erase progress'}</button><button class="btn big" data-m="done">Done</button></div>`;
}

// ---------- the loop
function sim(dt) {
  frameAt = performance.now();
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) show('toast', false); }
  if (!g || (st !== 'race' && st !== 'res') || paused) return;
  if (window.__bot && st === 'race') G.bot(g, window.__bot);
  G.step(g, dt);
  if (st === 'race') {
    events(); hints(dt);
    if (fin) { finT += dt; const pod = g.mode === 'race' && g.pos <= 3;
      if (pod && !podDone && finT > 2) { podDone = true; W.podium(g, sum.table.slice(0, 3)); flash('w'); A.flash(); show('big', false); show('hud', false); }
      if (finT > (pod ? 4.6 : g.mode === 'race' ? 3 : 1.6)) showResults(); }
  }
}
function tick(dt) {
  sim(dt);
  const run = st === 'race' || st === 'res', strike = W.update(paused ? 0 : dt, run ? g : null, run ? 'run' : tab === 'shoes' && st === 'hub' ? 'shoes' : 'home');
  if (strike && st === 'race' && !paused && g.st === 'run') { if (g.jt < 0) A.step(strike, Math.min(1, g.speed / 6)); if (!g.drill) A.beat({flow: Math.round(g.flow * 5), turbo: g.turboT > 0, zone: g.szOn, int: 1 / Math.max(1.4, g.cad)}); if (g.energy < g.P.pool * 0.25 && !g.drill && (breathT = (breathT + 1) % 2) === 0) A.breath(); }
  hud(); W.render();
}
// Picture quality follows the device: it steps down when frames are slow, and tries once to step back up, so it never stays blurry after one hiccup.
let last = 0, slowN = 0, fastN = 0, shOff = false, wentUp = false, qLock = false;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (document.hidden || bad || !(raw > 0) || raw > 0.5) return;
  if (raw > 1 / 40) { fastN = 0; if (++slowN > 90) { slowN = 0; const q = W.quality; if (wentUp) qLock = true; if (q > 1.5) W.setQuality(Math.max(1.5, q - 0.3)); else if (!shOff) { shOff = true; W.shadowsOff(); } else if (q > 1.05) W.setQuality(Math.max(1, q - 0.25)); } }
  else { slowN = Math.max(0, slowN - 2); if (raw < 1 / 55 && !qLock && W.quality < Math.min(2, devicePixelRatio || 1) - 0.05) { if (++fastN > 900) { fastN = 0; wentUp = true; W.setQuality(W.quality + 0.3); } } }
  tick(Math.min(0.05, raw));
}

// ---------- start up
function boot() {
  try { W = createWorld($('cv')); } catch (e) { show('err', true); $('err').querySelector('p').textContent = 'This device could not start the 3D picture. Try another browser.'; return; }
  W.setLook(sv.look, sv.shoe); A.set(sv.snd); goHub();
  addEventListener('resize', () => { W.resize(); layout(); });
  $('nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { A.init(); A.ui(); setTab(b.dataset.tab); } });
  $('pane').addEventListener('click', e => { const b = e.target.closest('button[data-a]') || e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a, b.dataset.v, b); });
  $('preC').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) preAct(b.dataset.p, b.dataset.v); });
  $('pre').addEventListener('click', e => { if (e.target === $('pre')) show('pre', false); });
  $('resC').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; A.ui(); const s = sum; if (b.dataset.r === 'again') { if (s.mode === 'race') { goHub(); openPre('race', s.race.id); } else startRun(s.mode, ''); } else goHub(); });
  $('bMe').addEventListener('click', () => { A.init(); A.ui(); resetArm = 0; drawMe(); show('me', true); });
  $('me').addEventListener('click', e => { if (e.target === $('me')) { show('me', false); top(); } });
  $('meC').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m; A.ui();
    if (m === 'done') { show('me', false); top(); return; }
    if (m === 'reset') { if (!resetArm) { resetArm = 1; drawMe(); return; } sv = DEF(); save(); resetArm = 0; show('me', false); W.setLook(sv.look, sv.shoe); goHub(); toast('Progress erased'); return; }
    sv.look[m] = +b.dataset.v; save(); W.setLook(sv.look, sv.shoe); const y = $('meC').scrollTop; drawMe(); $('meC').scrollTop = y; });
  $('meC').addEventListener('input', e => { if (e.target.id === 'nm') { sv.name = e.target.value.trim().slice(0, 10) || 'You'; save(); } });
  $('bSnd').addEventListener('click', () => { sv.snd = sv.snd ? 0 : 1; A.init(); A.set(sv.snd); A.ui(); save(); top(); });
  $('bTut').addEventListener('click', () => { sv.tut = 1; sv.tut2 = 1; save(); show('tut', false); const n = tutNext; tutNext = null; if (n) n(); });
  $('bPause').addEventListener('click', e => { e.stopPropagation(); pause(); });
  $('bStop').addEventListener('click', e => { e.stopPropagation(); if (g && g.dist > 100) G.finishFree(g); else toast('Run a little first'); });
  $('bResume').addEventListener('click', unpause);
  $('bQuit').addEventListener('click', () => { if (g && g.drill) sv.resume = null; goHub(); });
  $('bEnd').addEventListener('click', () => { unpause(); G.finishFree(g); });
  $('bErr').addEventListener('click', () => { bad = false; show('err', false); });
  $('snk').addEventListener('pointerdown', e => { const b = e.target.closest('[data-s]'); if (b) { e.stopPropagation(); if (g && !paused) G.eat(g, +b.dataset.s); } });
  const live = () => st === 'race' && !paused && g && g.st === 'run';
  const tapNow = side => { if (!live()) return; G.tap(g, side, g.rt + Math.min(0.05, (performance.now() - frameAt) / 1000)); const p = $(side === 1 ? 'padL' : 'padR'); p.classList.add('hit'); setTimeout(() => p.classList.remove('hit'), 90); };
  const jump = () => { if (live()) G.jump(g); }, steer = d => { if (live()) G.steer(g, d); }, fire = () => { if (live()) G.fire(g); };
  $('bTurbo').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); A.wake(); fire(); });
  // every touch is a step; a quick flick up is a jump, a quick flick sideways changes lane
  const ptr = new Map();
  $('hud').addEventListener('pointerdown', e => { if (e.target.closest('#bPause,#bStop,#snk,#bTurbo')) return; e.preventDefault(); A.wake(); ptr.set(e.pointerId, {x: e.clientX, y: e.clientY, t: performance.now(), used: false}); tapNow(e.target.closest('#padL') ? 1 : e.target.closest('#padR') ? 2 : e.clientX < innerWidth / 2 ? 1 : 2); });
  $('hud').addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p || p.used) return; const now = performance.now(), dx = e.clientX - p.x, dy = e.clientY - p.y, th = Math.max(20, Math.min(innerWidth, innerHeight) * 0.05);
    if (now - p.t > 420) { p.x = e.clientX; p.y = e.clientY; p.t = now; return; }
    if (-dy > th && -dy > Math.abs(dx) * 1.1) { p.used = true; jump(); } else if (Math.abs(dx) > th && Math.abs(dx) > Math.abs(dy) * 1.1) { p.used = true; steer(dx > 0 ? 1 : -1); }
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => ptr.delete(e.pointerId));
  $('hud').addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (e.repeat || e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
    if (st === 'race') {
      if (k === 'arrowleft' || k === 'f') { e.preventDefault(); tapNow(1); } else if (k === 'arrowright' || k === 'j') { e.preventDefault(); tapNow(2); }
      else if (k === 'a') steer(-1); else if (k === 'd') steer(1);
      else if (k === ' ' || k === 'arrowup' || k === 'w') { e.preventDefault(); jump(); }
      else if (k === 'shift' || k === 'e' || k === 'enter') { e.preventDefault(); fire(); }
      else if (k >= '1' && k <= '3') { if (g && !paused) G.eat(g, +k - 1); } else if (k === 'escape' || k === 'p') { paused ? unpause() : pause(); }
    }
  });
  let woke = false; addEventListener('pointerdown', () => { woke = true; A.init(); A.wake(); }, {once: true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); A.sleep(); save(); } else if (woke && !paused) A.wake(); });
  addEventListener('pagehide', () => { snapshot(); save(); });
  window.__pk = {hud: () => hud(true), get g() { return g; }, get st() { return st; }, get sv() { return sv; }, set sv(v) { sv = v; }, sim, tick, W, G, startRun, goHub, setTab, showResults, save, get sum() { return sum; }};
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) try { window.claude.hot.snapshot(() => { snapshot(); save(); return {}; }); } catch (e) {}
  requestAnimationFrame(frame);
}
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('italic 800 40px "Barlow Condensed"'), document.fonts.load('700 20px "Barlow Condensed"')]), new Promise(r => setTimeout(r, 1200))]).then(boot, boot); else boot();
