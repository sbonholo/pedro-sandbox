/* ---------- race mode: a short sprint against rivals, your own ghost and, when they are here, other players ---------- */
const RACE_LEN = 3200, RACE_V = 92, PLACES = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'];
const race = { count: 0, t: 0, d0: 0, v: 0, rivals: [], rec: [], recT: 0, rid: '', sendT: 0, lastCount: 9, streak: 0, timer: 0, code: '', keypad: false, joining: false };
const raceProg = () => G.d - race.d0;
const fmtTime = (ms) => (ms > 0 ? (ms / 1000).toFixed(2) + 's' : '--');
// a simple blocky stand-in for another racer
function makeFigure(hex, ghost) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.scale.setScalar(1.25); g.visible = false; scene.add(g);
  const m = ghost ? new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, metalness: 0.15, emissive: hex, emissiveIntensity: 0.25 });
  const box = (w, h, d, x, y, z, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (parent || body).add(b); return b; };
  box(0.82, 0.8, 0.44, 0, 1.22, 0); box(0.66, 0.62, 0.62, 0, 1.97, 0);
  const limb = (x, y, h) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); box(0.3, h, 0.33, 0, -h / 2, 0, p); return p; };
  return { g, body, legL: limb(-0.21, 0.82, 0.82), legR: limb(0.21, 0.82, 0.82), armL: limb(-0.555, 1.58, 0.78), armR: limb(0.555, 1.58, 0.78), ph: Math.random() * 6 };
}
const FIG_COLORS = [0xff4fc3, 0x3dffa0, 0xffa52a], BOT_NAMES = ['BOLT BOT', 'ZIP BOT', 'DASH BOT'];
const figs = FIG_COLORS.map((c) => makeFigure(c, false)), ghostFig = makeFigure(0xffffff, true);
const finishGate = new THREE.Group(); finishGate.visible = false; scene.add(finishGate);
finishGate.add(new THREE.Mesh(new THREE.TorusGeometry(R + 3.2, 0.5, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.6, 2.6), fog: false })),
  new THREE.Mesh(new THREE.TorusGeometry(R + 4.6, 0.25, 6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 0.5), fog: false })));

function raceBegin(rid, t0) {
  Sfx.resume(); raceLobbyLeave(true);
  G.mode = 'race';
  const st = (dayNum() * 3 + 5) % NU;
  if (G.stage !== st || G.theme !== uniOf(st)) { G.stage = st; applyTheme(st); G.flash = 0.5; }
  clearAll(); resetRunState(40, st);
  G.grace = 99; G.blitz = 0; G.maxShields = 3; G.shields = 3; G.wspeed = 10;
  Object.assign(race, { count: t0 ? clamp((t0 - Date.now()) / 1000, 0.6, 8) : 3.2, t: 0, d0: G.d, v: 0, rec: [0], recT: 0, rid: rid || Math.random().toString(36).slice(2, 8), sendT: 0, lastCount: 9, streak: 0 });
  // rivals: live players in this race first, then bots to make four runners, then your ghost
  race.rivals = [];
  for (const p of netPeers()) if (race.rivals.length < 3 && p.presence && p.presence.rid === race.rid) race.rivals.push({ kind: 'live', peer: p.peer, name: netName(p.presence), d: 0, v: 0, th: 0, y: 0, done: false, ms: 0, fig: figs[race.rivals.length] });
  for (let i = 0; race.rivals.length < 3; i++) race.rivals.push({ kind: 'bot', name: BOT_NAMES[i], d: 0, v: 0, base: RACE_V * (0.87 + 0.04 * i + rnd(-0.015, 0.015)), th: LANES[i], thT: LANES[i], y: 0, done: false, ms: 0, slow: 0, st: rnd(4, 9), laneT: 1, fig: figs[race.rivals.length] });
  if (S.race.ghost.length > 4) race.rivals.push({ kind: 'ghost', name: 'YOUR BEST', d: 0, v: 0, th: 0, y: 0, done: false, ms: S.race.best, fig: ghostFig });
  for (const r of ribbons) r.reset();
  uiStartRun(); banner('GET READY', uniShort(st) + ' SPRINT'); Sfx.musicStart(uniOf(st));
  if (!t0) t0 = Date.now() + race.count * 1000;
  netPresence({ st: 'race', rid: race.rid, t0, d: 0, v: 0, th: 0, y: 0, at: Date.now(), ms: 0 });
}
// A player who joins this race after it was set up takes over one of the bots.
function raceAdopt() {
  for (const p of netPeers()) {
    const pr = p.presence;
    if (!pr || pr.rid !== race.rid || race.rivals.some((r) => r.peer === p.peer)) continue;
    const r = race.rivals.find((x) => x.kind === 'bot' && !x.done); if (!r) return;
    r.kind = 'live'; r.peer = p.peer; r.name = netName(pr);
  }
}
function raceHit(pos, hex) {
  burst(pos, _col.set(hex), 22, 18, 0.6, 0.6, 6);
  G.shake = 0.8; G.hitFx = 0.8; G.inv = 1.3; race.v *= 0.45; race.streak = 0; Sfx.hit(); pop('CRASH!', 'bad');
  try { if (navigator.vibrate) navigator.vibrate(50); } catch (e) { /* no haptics */ }
}
function raceBoost(n, text) { race.v = Math.min(race.v + n, RACE_V + 12); if (text) pop(text, 'gold'); }
function raceUpdate(dt) {
  G.runTime = race.t;
  race.adoptT = (race.adoptT || 0) - dt; if (race.adoptT <= 0) { race.adoptT = 0.5; raceAdopt(); }
  if (race.count > 0) {
    race.count -= dt; const c = Math.ceil(race.count);
    if (c !== race.lastCount && c >= 1 && c <= 3) { race.lastCount = c; banner(String(c), 'GET READY'); Sfx.count(); }
    if (race.count <= 0) { banner('GO!', 'FIRST TO THE GATE WINS'); Sfx.go(); G.grace = 1.0; G.spawnT = 0.6; G.gemT = 0.4; }
    G.wspeed = damp(G.wspeed, 0, 6, dt); G.mph = 0; moveRunner(dt);
    return 0;
  }
  race.t += dt;
  race.v = Math.min(race.v + (RACE_V - race.v) * 0.9 * dt + 6 * dt, RACE_V + 12); if (race.v > RACE_V) race.v -= 3 * dt;
  G.wspeed = race.v; G.mph = race.v * 6.5; G.accelN = clamp((RACE_V - race.v) / RACE_V, 0, 1); G.lastMph = G.mph;
  const adv = race.v * dt; G.d += adv; G.runDist += adv;
  moveRunner(dt);
  if (G.inv > 0) G.inv -= dt;
  if (G.grace > 0) G.grace -= dt; else if (raceProg() < RACE_LEN - 260) { G.spawnT -= dt; if (G.spawnT <= 0) spawnWave(); }
  G.gemT -= dt; if (G.gemT <= 0 && raceProg() < RACE_LEN - 320) spawnGemPattern();
  stepDangers(dt, adv); stepGems(dt, adv);
  // rivals
  const now = Date.now(), peers = netPeers();
  for (const r of race.rivals) {
    if (r.kind === 'bot') {
      if (r.done) continue;
      r.st -= dt; if (r.st <= 0) { r.slow = 0.9; r.st = rnd(5, 11); }
      if (r.slow > 0) r.slow -= dt;
      r.v += (r.base * (r.slow > 0 ? 0.5 : 1) - r.v) * 1.5 * dt; r.d += r.v * dt;
      r.laneT -= dt; if (r.laneT <= 0) { r.thT = LANES[rndi(0, 2)]; r.laneT = rnd(1, 3); r.y = 0; }
      r.th = damp(r.th, r.thT, 8, dt);
      if (r.d >= RACE_LEN) { r.done = true; r.ms = race.t * 1000 - ((r.d - RACE_LEN) / Math.max(r.v, 1)) * 1000; }
    } else if (r.kind === 'ghost') {
      const g = S.race.ghost, i = race.t / 0.25, a = Math.floor(i);
      r.d = a + 1 < g.length ? lerp(g[a], g[a + 1], i - a) : RACE_LEN + (race.t * 1000 - S.race.best) * 0.09; r.th = Math.sin(race.t * 0.7) * 0.5;
    } else {
      const p = peers.find((x) => x.peer === r.peer), pr = p && p.presence;
      if (!pr || pr.rid !== race.rid) continue;
      const lag = clamp((now - netNum(pr.at, now)) / 1000, 0, 0.6);
      r.v = netNum(pr.v, 0); r.d = clamp(netNum(pr.d, 0) + r.v * lag, 0, RACE_LEN + 400); r.th = clamp(netNum(pr.th, 0), -THETA_MAX, THETA_MAX); r.y = clamp(netNum(pr.y, 0), 0, 4);
      if (pr.st === 'done' && netNum(pr.ms, 0) > 0) { r.done = true; r.ms = netNum(pr.ms, 0); }
    }
  }
  race.recT += dt; if (race.recT >= 0.25) { race.recT -= 0.25; race.rec.push(Math.round(raceProg())); }
  race.sendT -= dt; if (race.sendT <= 0) { race.sendT = 0.2; netPresence({ st: 'race', rid: race.rid, d: Math.round(raceProg()), v: Math.round(race.v), th: Math.round(G.theta * 100) / 100, y: Math.round(G.y * 10) / 10, at: now }); }
  if (raceProg() >= RACE_LEN) raceFinish(true);
  return adv;
}
function raceFinish(done) {
  if (!done) { raceCleanup(); return; }
  const ms = Math.round(race.t * 1000);
  // final order: anyone still running is placed by how far they have left to go
  const rows = race.rivals.filter((r) => r.kind !== 'ghost').map((r) => ({ name: r.name, ms: r.done ? r.ms : ms + ((RACE_LEN - r.d) / Math.max(r.v || 60, 30)) * 1000, live: r.kind === 'live' }));
  rows.push({ name: 'YOU', ms, me: true }); rows.sort((a, b) => a.ms - b.ms);
  const place = rows.findIndex((r) => r.me) + 1;
  const reward = Math.round([60, 35, 20, 10][Math.min(place, 4) - 1] * gemValueOf(Math.min(S.best.stage, 30)) * (1 + 0.25 * S.rebirths));
  addGems(reward, 'race'); addXp(40); stat('races');
  if (place === 1) { stat('raceWins'); S.race.wins++; }
  const best = !S.race.best || ms < S.race.best;
  if (best) { S.race.best = ms; S.race.ghost = race.rec.slice(0, 1200); }
  G.state = 'over'; G.overT = 0; clearHazards(true); clearObstacles(true); clearGems(); Sfx.musicStop(); Sfx.record();
  shockwave('#ffffff', 1); G.flash = 0.5;
  checkGoals(false); saveNow(); lbPost();
  netPresence({ st: 'done', rid: race.rid, ms, d: RACE_LEN, v: 0, at: Date.now() });
  G.resultFlags = { race: { ms, place, rows, reward, best } };
}
function raceCleanup() {
  for (const f of figs) f.g.visible = false; ghostFig.g.visible = false; finishGate.visible = false;
  race.rivals = []; race.count = 0;
  netPresence({ st: 'idle', rid: '' });
}
function showRaceResults(r) {
  hideHint();
  setResultLabels('Your time', 'Best time', 'Reward', 'RACE AGAIN');
  $('rTitle').textContent = 'RACE: ' + PLACES[r.place - 1] + ' PLACE';
  $('rWallet').textContent = fmt(S.gems);
  $('rTop').textContent = fmtTime(r.ms); $('rTopNew').hidden = !r.best;
  $('rGems').textContent = '+' + fmt(r.reward);
  $('rDist').textContent = fmtTime(S.race.best); $('rDistNew').hidden = true;
  $('rUni').textContent = '+' + fmt(r.reward);
  $('rTip').textContent = r.rows.map((x, i) => (i + 1) + '. ' + x.name + '  ' + fmtTime(x.ms)).join('     ');
  if (r.best) celebrate('NEW BEST TIME!', fmtTime(r.ms) + '  ·  YOUR GHOST WILL RACE YOU NEXT TIME', 'gold');
  showScreen('results');
}
function raceRender(dt) {
  const on = G.mode === 'race' && (G.state === 'running' || G.state === 'over' || G.state === 'paused');
  finishGate.visible = on;
  if (!on) { if (figs[0].g.visible || ghostFig.g.visible) { for (const f of figs) f.g.visible = false; ghostFig.g.visible = false; } return; }
  const dd = RACE_LEN - raceProg(), f = frameAt(G.d + dd, _sf);
  finishGate.position.set(f.p.x, f.p.y, -dd); finishGate.quaternion.setFromUnitVectors(Z_AXIS, f.t); finishGate.visible = dd > -30 && dd < 520;
  for (const fg of figs) fg.used = false; ghostFig.used = false;
  for (const r of race.rivals) {
    const fg = r.fig, rel = r.d - raceProg(); fg.used = true;
    fg.g.visible = rel > -28 && rel < 300 && G.state !== 'over';
    if (!fg.g.visible) continue;
    placeOn(fg.g, G.d + rel, r.th, r.y || 0);
    fg.ph += dt * 15; const s = Math.sin(fg.ph);
    fg.legL.rotation.x = s; fg.legR.rotation.x = -s; fg.armL.rotation.x = -s * 0.9; fg.armR.rotation.x = s * 0.9; fg.body.rotation.x = -0.35;
  }
  for (const fg of figs) if (!fg.used) fg.g.visible = false; if (!ghostFig.used) ghostFig.g.visible = false;
}
const raceEls = [$('raceMe'), $('raceR0'), $('raceR1'), $('raceR2')];
function raceHud() {
  const me = raceProg(); let place = 1;
  raceEls[0].style.left = clamp(me / RACE_LEN, 0, 1) * 100 + '%';
  let k = 1;
  for (const r of race.rivals) {
    if (r.kind === 'ghost') continue;
    if (r.d > me) place++;
    if (k < 4) raceEls[k++].style.left = clamp(r.d / RACE_LEN, 0, 1) * 100 + '%';
  }
  for (; k < 4; k++) raceEls[k].style.left = '-20px';
  $('racePlace').textContent = PLACES[place - 1];
  $('raceTime').textContent = race.count > 0 ? Math.ceil(race.count) : race.t.toFixed(1);
}

/* ---------- lobby ---------- */
function renderRace() {
  $('raceBest').textContent = S.race.best ? 'BEST ' + fmtTime(S.race.best) : '';
  const list = $('raceList'), st = (dayNum() * 3 + 5) % NU; list.textContent = '';
  if (race.keypad) {
    list.appendChild(mk('div', 'note', 'Pick a three-number room code and tell your friends. Everyone who enters the same code, with this game open, races together.'));
    list.appendChild(mk('div', 'code', race.code.padEnd(3, '·')));
    const pad = mk('div', 'keypad');
    for (const n of '1234567890') { const b = mk('button', '', n); b.addEventListener('click', () => { if (race.code.length < 3) race.code += n; Sfx.click(); renderRace(); }); pad.appendChild(b); }
    list.appendChild(pad);
    const row = mk('div', 'foot');
    const clr = mk('button', 'btn small', 'CLEAR'); clr.addEventListener('click', () => { race.code = ''; Sfx.click(); renderRace(); });
    const go = mk('button', 'btn small', 'JOIN ROOM'); go.disabled = race.code.length < 3; go.id = 'btnRoomJoin';
    go.addEventListener('click', () => { if (race.code.length < 3) return; race.keypad = false; netJoin(race.code); Sfx.buy(); renderRace(); });
    const pub = mk('button', 'btn small', 'PUBLIC LOBBY'); pub.addEventListener('click', () => { race.keypad = false; race.code = ''; netJoin(''); Sfx.click(); renderRace(); });
    row.append(clr, pub, go); list.appendChild(row);
    return;
  }
  const n = mk('div', 'note');
  n.innerHTML = 'A short sprint on today\'s track: <b>' + uniOf(st).name + '</b>. Everyone runs at the same speed, so clean dodges and jumps win. Gems and near misses give a boost. A crash slows you down.';
  list.appendChild(n);
  const add = (name, tag, me) => { const r = mk('div', 'lb-row' + (me ? ' me' : '')); r.append(mk('span', 'who', name), mk('span', 'val', tag)); list.appendChild(r); };
  add(callsign(S.call), 'YOU', true);
  let others = 0;
  for (const p of netPeers()) { const pr = p.presence || {}; if (pr.st === 'lobby' || pr.st === 'race') { add(netName(pr), pr.st === 'race' ? 'RACING' : 'LIVE'); others++; } }
  for (let i = 0; i + others < 3; i++) add(BOT_NAMES[i], 'BOT');
  if (S.race.ghost.length > 4) add('YOUR BEST RUN', 'GHOST');
  list.appendChild(mk('div', 'note', !NET.room ? 'Live racing is not available here, so you race bots and your own ghost.'
    : others ? 'Other players are here. Press START and everyone in this lobby races together.'
      : 'Nobody else is in ' + (NET.code ? 'room ' + NET.code : 'the lobby') + ' right now, so bots fill the other lanes. Players show up here when they open RACE at the same time.'));
  $('btnRoom').hidden = !NET.room; $('btnRoom').textContent = NET.code ? 'ROOM ' + NET.code : 'PRIVATE ROOM';
}
function raceLobbyEnter() {
  netPresence({ st: 'lobby', rid: '' });
  clearInterval(race.timer);
  race.timer = setInterval(() => {
    if (ui.screen !== 'race') { clearInterval(race.timer); return; }
    // if someone in the lobby has started a countdown, join their race
    const now = Date.now();
    for (const p of netPeers()) { const pr = p.presence || {}, t0 = netNum(pr.t0, 0); if (pr.st === 'race' && typeof pr.rid === 'string' && pr.rid && t0 - now > 500 && t0 - now < 8000) { raceBegin(pr.rid.slice(0, 12), t0); return; } }
    if (!race.keypad) renderRace();
  }, 1000);
}
function raceLobbyLeave(starting) { clearInterval(race.timer); race.keypad = false; if (!starting && G.mode !== 'race') netPresence({ st: 'idle', rid: '' }); }
$('btnRaceGo').addEventListener('click', () => raceBegin());
$('btnRoom').addEventListener('click', () => { race.keypad = true; race.code = ''; Sfx.click(); renderRace(); });
$('btnRace').addEventListener('click', raceLobbyEnter);

/* ---------- shared data: the leaderboard and live rivals. Everything here is optional and fails quietly. ---------- */
const NET = { db: null, user: null, lobby: null, room: null, code: '', uid: '', rows: [], sub: null, busy: false, last: '' };
const netNum = (v, def) => (typeof v === 'number' && isFinite(v) ? v : def);
const netCall = (c) => (Array.isArray(c) && c.length === 3 && c.every((v) => typeof v === 'number' && isFinite(v)) ? callsign(c.map((v) => Math.abs(Math.floor(v)))) : 'MYSTERY RUNNER');
const netName = (pr) => netCall(pr && pr.n);
function netPeers() { try { return NET.room ? NET.room.peers().filter((p) => !p.isMe && p.kind !== 'agent') : []; } catch (e) { return []; } }
function netPresence(patch) { if (!NET.room) return; try { NET.room.presence(Object.assign({ n: S.call }, patch)).catch(() => {}); } catch (e) { /* not connected */ } }
async function netJoin(code) {
  if (!NET.lobby || race.joining) return;
  race.joining = true;
  try {
    if (NET.room && NET.room !== NET.lobby && NET.room.leave) await NET.room.leave();
    NET.room = code ? await NET.lobby.join('race-' + code) : NET.lobby; NET.code = code;
  } catch (e) { NET.room = NET.lobby; NET.code = ''; toast('Could not open that room. You are in the public lobby.'); }
  race.joining = false;
  netPresence({ st: 'lobby', rid: '' }); if (ui.screen === 'race') renderRace();
}
async function netInit() {
  try {
    const c = window.claude; if (!c || typeof c.use !== 'function') return;
    const [db, user, room] = await Promise.all([c.use('db'), c.use('user'), c.use('room')]);
    NET.db = db; NET.user = user; NET.lobby = room; NET.room = room;
    if (user) NET.uid = (await user.id()) || '';
    if (db) NET.sub = db.collection('scores').onSnapshot((snap) => {
      NET.rows = snap.docs.slice(0, 300).map((d) => { const v = d.data() || {}; return { id: d.id, call: v.c, mph: netNum(v.mph, 0), wk: typeof v.wk === 'string' ? v.wk : '', wmph: netNum(v.wmph, 0), race: netNum(v.race, 0) }; });
      if (ui.screen === 'ranks') renderRanks();
    }, () => { NET.sub = null; });
    if (S.lb) lbPost();
    if (ui.screen === 'ranks') renderRanks(); if (ui.screen === 'race') renderRace();
  } catch (e) { /* no shared features here */ }
}
// Post my scores (only if I joined the leaderboard, only when they changed, one write at a time).
function lbPost() {
  if (S.wk.key !== weekKey()) S.wk = { key: weekKey(), mph: 0 };
  if (G.mode === 'run' && G.topMph > S.wk.mph && G.state !== 'menu') S.wk.mph = Math.floor(G.topMph);
  if (!S.lb || !NET.db || !NET.uid || NET.busy) return;
  const row = { c: S.call, mph: Math.floor(S.best.mph), wk: S.wk.key, wmph: S.wk.mph, race: S.race.best }, key = JSON.stringify(row);
  if (key === NET.last) return;
  NET.busy = true;
  NET.db.collection('scores').doc(NET.uid).set(row).then(() => { NET.last = key; }).catch(() => {}).then(() => { NET.busy = false; });
}
function renderRanks() {
  tabsMark('rankTabs', 'ranks');
  const tab = ui.tab.ranks, list = $('rankList'); list.textContent = '';
  $('rankMe').textContent = callsign(S.call);
  let rows = NET.rows.filter((r) => r.id !== NET.uid).map((r) => ({ name: netCall(r.call), v: tab === 'mph' ? r.mph : tab === 'week' ? (r.wk === weekKey() ? r.wmph : 0) : r.race }));
  rows.push({ name: callsign(S.call), v: tab === 'mph' ? S.best.mph : tab === 'week' ? (S.wk.key === weekKey() ? S.wk.mph : 0) : S.race.best, me: true });
  rows = rows.filter((r) => r.v > 0 || r.me);
  rows.sort((a, b) => (tab === 'race' ? (a.v || 1e12) - (b.v || 1e12) : b.v - a.v));
  list.appendChild(mk('div', 'note', !NET.db ? 'The shared leaderboard is not available here, so this shows only you.'
    : !S.lb ? 'Tap JOIN to post your scores. Everyone who can open this game will see your racing name and scores, never your real name.'
      : 'Shared with everyone who can open this game. ' + (tab === 'week' ? 'The weekly cup starts fresh every Monday.' : '')));
  rows.slice(0, 25).forEach((r, i) => {
    const row = mk('div', 'lb-row' + (r.me ? ' me' : ''));
    const who = mk('span', 'who', r.name); if (r.me) who.appendChild(mk('small', '', S.lb && NET.db ? 'YOU' : 'YOU (not posted)'));
    row.append(mk('span', 'n', String(i + 1)), who, mk('span', 'val', r.v > 0 ? (tab === 'race' ? fmtTime(r.v) : fmtMph(r.v) + ' MPH') : '--'));
    list.appendChild(row);
  });
  $('btnJoin').hidden = !NET.db; $('btnJoin').textContent = S.lb ? 'LEAVE' : 'JOIN';
}
$('btnJoin').addEventListener('click', () => {
  S.lb = !S.lb; saveNow(); Sfx.click();
  if (S.lb) { NET.last = ''; lbPost(); toast('You are on the leaderboard as ' + callsign(S.call) + '.', 'good'); }
  else if (NET.db && NET.uid) { NET.last = ''; NET.db.collection('scores').doc(NET.uid).delete().catch(() => {}); }
  renderRanks();
});
$('btnName').addEventListener('click', () => { S.call = [rndi(0, 15), rndi(0, 15), rndi(0, 99)]; saveNow(); Sfx.click(); NET.last = ''; lbPost(); renderRanks(); });
