// The people on the beach: where they sit, when they want ice cream, the line at your cart and the serving.
import * as THREE from 'three';
import {g, save, stockTotal, maxScoops, fame} from './state.js';
import {PL, terrainY} from './world.js';
import {makeBubble, coneMesh} from './models.js';
import {makePerson, pose, randomLook} from './people.js';
import {UPG, FL, TP, WAFFLE, NAMES, THANKS} from './data.js';
import {G, TAU, clamp, lerp, angLerp, dist, rng, pick, fmt, matOf} from './util.js';
import * as ui from './ui.js';
import {sfx} from './audio.js';

const _v = new THREE.Vector3();
let vendors = [], visitors = [], helper = null, shopSeen = -1, rings = [];

export function initFolk() {
  const {scene, W, Q} = g, r = rng(4242);
  g.npcs = []; g.queue = []; g.serving = null; g.streak = 0;
  for (const s of W.stalls) { const P = makePerson({...randomLook(r, false), top: '#ffffff', sleeve: 1, apron: s.kind === 'ice' ? '#ff5c8a' : s.kind === 'tool' ? '#4aa3ff' : '#ffb02e', hat: 'cap', hatCol: '#ffffff', glasses: false, scale: 1}); P.g.position.set(s.vx, 1.3, s.vz); P.g.rotation.y = s.ry; scene.add(P.g); vendors.push({P, s}); }
  const spots = W.spots.map((s, i) => ({s, k: r()})).sort((a, b) => a.k - b.k).map(o => o.s), n = Math.min(Q.npc, spots.length);
  for (let i = 0; i < n + Q.walkers; i++) {
    const walker = i >= n, kid = r() < 0.27, P = makePerson({...randomLook(r, kid), lite: true}), sp = walker ? {x: -70 + r() * 140, z: -7.2 + r() * 2, ry: 0, walker: true} : spots[i];
    const o = {P, spot: sp, x: sp.x, z: sp.z, y: g.gY(sp.x, sp.z), ry: sp.ry, st: 'idle', sub: walker ? 'stand' : pick(['sit', 'sit', 'lie', 'stand'], r), subT: 3 + r() * 30, wantT: 6 + r() * 45, kid, walker, name: NAMES[i % NAMES.length], spd: kid ? 4.8 : 3.2, mode: 'sit', bubble: null, cone: null, pat: 0, patMax: 1, wantLeft: 0, tx: sp.x, tz: sp.z, lastPat: 2};
    scene.add(P.g); g.npcs.push(o);
  }
  // ring that spreads when the bell rings
  for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({color: '#ffc531', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({m, t: 9}); }
  g.ringBell = ringBell; g.startServe = startServe; g.closeServe = closeServe; g.serveCmd = serveCmd; g.cartOpen = cartOpen;
}

const cartOpen = () => { const s = g.sv; return s.cart.built && stockTotal(s) > 0 && s.cones > 0 && dist(g.pl.x, g.pl.z, g.cartPos.x, g.cartPos.z) < 7; };
function slot(i) { const c = g.cartPos, fx = Math.sin(c.ry), fz = Math.cos(c.ry), d = 2.05 + i * 1.15, s = i ? (i % 2 ? 0.32 : -0.32) : 0; return {x: c.x + fx * d + fz * s, z: c.z + fz * d - fx * s}; }
function makeOrder() {
  const s = g.sv, have = s.flav.filter(id => s.stock[id] > 0), pool = have.length ? have : s.flav, mx = maxScoops(s), lv = fame(s);
  const n = clamp(1 + Math.floor(Math.pow(Math.random(), 1.35 - Math.min(0.7, lv * 0.07)) * mx), 1, mx), left = {...s.stock}, scoops = [];
  for (let i = 0; i < n; i++) { const ok = pool.filter(id => !have.length || left[id] > 0); if (!ok.length) break; const id = pick(ok); left[id]--; scoops.push(id); }
  return {scoops: scoops.length ? scoops : [pool[0]], top: s.tops.length && Math.random() < 0.45 ? pick(s.tops) : null};
}
const canMake = o => { const left = {...g.sv.stock}; return o.scoops.every(id => (left[id] = (left[id] || 0) - 1) >= 0); };
function showBubble(n, hot) { if (!n.bubble) { n.bubble = makeBubble(); g.scene.add(n.bubble); } n.bubble.visible = true; n.bubble.userData.draw(n.order, g.sv.waffle, n.st === 'queue' ? n.pat / n.patMax : 1, hot); n.hot = hot; n.lastPat = n.pat / n.patMax; }
function leaveQueue(n) { const i = g.queue.indexOf(n); if (i >= 0) g.queue.splice(i, 1); n.arrived = false; }
function goHome(n, wantT) { n.st = 'idle'; n.sub = 'return'; n.wantT = wantT; if (n.bubble) n.bubble.visible = false; }

function ringBell() {
  const s = g.sv, c = g.cartPos; if (!s.cart.built || (g.bellCd || 0) > 0) return;
  if (dist(g.pl.x, g.pl.z, c.x, c.z) > 5) return;
  g.bellCd = [9, 7.5, 6, 5][s.cart.up.bell]; sfx('bell'); s.st.bell++; g.mis('bell'); g.bellSwing = 1;
  const R = UPG.bell.val[s.cart.up.bell]; rings.forEach((r, i) => { r.t = -i * 0.22; r.R = R; r.m.position.set(c.x, g.gY(c.x, c.z) + 0.12, c.z); });
  if (!(stockTotal(s) > 0 && s.cones > 0)) { ui.toast(s.cones > 0 ? 'No ice cream left. Restock at Scoop Supply.' : 'No cones left. Buy cones at Scoop Supply.'); return; }
  if (g.W.night > 0.85) { ui.toast('Almost everyone is asleep. Sell again in the morning.'); }
  let joins = 3 + s.cart.up.bell;
  for (const n of [...g.npcs].sort((a, b) => dist(a.x, a.z, c.x, c.z) - dist(b.x, b.z, c.x, c.z))) {
    if (joins <= 0 || g.queue.length >= 6) break; const d = dist(n.x, n.z, c.x, c.z); if (d > R) break;
    if (n.st === 'idle' && n.sub !== 'swim' && n.sub !== 'eat' && !n.cone && (n.wantT < 40 || Math.random() < 0.5) && g.W.night < 0.85) { n.st = 'want'; n.order = makeOrder(); n.wantLeft = 55; }
    if (n.st === 'want') { n.st = 'come'; n.arrived = false; g.queue.push(n); showBubble(n, false); joins--; }
  }
}

// ---------- serving ----------
function startServe() {
  const n = g.queue[0], s = g.sv; if (!n || n.st !== 'queue' || !n.arrived || g.serving) return;
  if (!(stockTotal(s) > 0)) { ui.toast('No ice cream left. Restock at Scoop Supply.'); return; }
  if (s.cones <= 0) { ui.toast('No cones left. Buy cones at Scoop Supply.'); return; }
  if (!canMake(n.order)) { n.order = makeOrder(); showBubble(n, true); }
  g.serving = {n, order: n.order, built: [], top: null, t: 0, tMax: 13 * UPG.umb.val[s.cart.up.umb]}; n.st = 'served';
  g.letGo(true); const c = g.cartPos, cands = [c.ry + 1.2, c.ry - 1.2], yaw = cands.sort((a, b) => Math.abs(angLerp(0, a - g.cam.yaw, 1)) - Math.abs(angLerp(0, b - g.cam.yaw, 1)))[0];
  g.focus = {x: (c.x + n.x) / 2, y: g.cartPos.y + 1.5, z: (c.z + n.z) / 2, d: 9.6, p: 0.42, yaw};
  renderServe(); ui.openSheet('serve'); ui.$('acts').classList.add('off');
}
function closeServe(keep) {
  const sv = g.serving; if (sv && sv.n.st === 'served') { sv.n.st = 'queue'; }
  g.serving = null; g.focus = null; if (!keep) { if (ui.sheetOpen() === 'serve') ui.closeSheet(); ui.$('acts').classList.remove('off'); g.autoGrab = true; }
}
function renderServe() {
  const sv = g.serving, s = g.sv, o = sv.order, mx = maxScoops(s), full = sv.built.length >= mx;
  const tubs = s.flav.map((id, i) => `<button class="tub ${s.stock[id] - sv.built.filter(x => x === id).length > 0 && !full ? '' : 'z'}" style="--c:${FL[id].rainbow ? 'conic-gradient(#ff5c6c,#ffb02e,#ffe14d,#5fd16a,#4aa3ff,#a06bff,#ff5c6c)' : FL[id].col}" data-a="tub" data-v="${id}" aria-label="${FL[id].name}"><em>${(s.stock[id] || 0) - sv.built.filter(x => x === id).length}</em></button>`).join('');
  const tops = s.tops.length ? `<div class="tops">${s.tops.map(id => `<button class="top-b ${sv.top === id ? 'on' : ''}" data-a="top" data-v="${id}">${TP[id].name}</button>`).join('')}</div>` : '';
  ui.$('serveB').innerHTML = `<div class="who"><b>${sv.n.name} wants this</b>${g.streak > 1 ? `<span class="streak">Streak x${g.streak}</span>` : ''}<div class="tip" title="Tip"><i id="tipI"></i></div><button class="x" data-a="servex" aria-label="Close">${ui.IC.x}</button></div>
  <div class="mid"><div class="card"><small>Order</small>${ui.coneTag(o.scoops, o.top, s.waffle, 92, 124, null, mx)}</div><div class="card me"><small>Yours</small>${ui.coneTag(sv.built, sv.top, s.waffle, 92, 124, o.scoops, mx)}</div>${tops}</div>
  <div class="tubs">${tubs}</div>
  <div class="go"><button class="btn undo" data-a="undo" aria-label="Undo">${ui.IC.undo}</button><button class="btn pk ${sv.built.length ? '' : 'no'}" data-a="give">Give it!</button></div>`;
  ui.paintCones(ui.$('serveB'));
}
function serveCmd(a, v) {
  const sv = g.serving, s = g.sv; if (!sv) return;
  if (a === 'tub') { if (sv.built.length >= maxScoops(s) || (s.stock[v] || 0) - sv.built.filter(x => x === v).length <= 0) return; sv.built.push(v); sfx('plop'); renderServe(); }
  else if (a === 'top') { sv.top = sv.top === v ? null : v; sfx('tap'); renderServe(); }
  else if (a === 'undo') { if (sv.top) sv.top = null; else sv.built.pop(); sfx('tap'); renderServe(); }
  else if (a === 'servex') closeServe();
  else if (a === 'give') give();
}
function give() {
  const sv = g.serving, s = g.sv, o = sv.order, n = sv.n; if (!sv.built.length) { sfx('no'); return; }
  s.cones--; for (const id of sv.built) s.stock[id]--;
  const want = {}; o.scoops.forEach(id => want[id] = (want[id] || 0) + 1); let pay = 0, m = 0; for (const id of sv.built) if (want[id] > 0) { want[id]--; pay += FL[id].price; m++; }
  const topOk = (sv.top || null) === (o.top || null), all = m === o.scoops.length && sv.built.length === m, exact = all && topOk && sv.built.every((id, i) => id === o.scoops[i]);
  if (o.top && sv.top === o.top) pay += TP[o.top].price; if (m > 0 && s.waffle) pay += WAFFLE[s.waffle - 1].bonus; if (m === 0) pay = 1;
  const fast = clamp(1 - sv.t / sv.tMax, 0, 1), mult = 1 + (exact ? 0.15 + 0.25 * fast : all ? 0.1 * fast : 0) + s.cart.up.umb * 0.05 + Math.min(0.4, g.streak * 0.04) + (s.buffs.tips > 0 ? 0.3 : 0), total = Math.max(1, Math.round(pay * mult));
  if (exact) { g.streak++; s.perfect++; s.today.perfect++; s.best = Math.max(s.best, g.streak); g.mis('perfect'); } else g.streak = 0;
  s.served++; s.today.served++; s.st.tips += total - pay; g.mis('served');
  g.addMoney(total, {x: n.x, y: n.y + 2.9, z: n.z}); sfx(exact ? 'cash' : 'coin'); if (exact) setTimeout(() => sfx('yay'), 160);
  g.float3(n.x, n.y + 2.2, n.z, exact ? 'Perfect!' : all ? pick(THANKS) : m > 0 ? 'Close enough!' : 'Not what I wanted...', exact ? 'big' : 's');
  g.burst(n.x, n.y + 1.6, n.z, exact ? ['#ffc531', '#ff4f86', '#ffffff'] : ['#ffc531'], exact ? 18 : 8, {spd: 2.6, up: 4.5, size: 0.16});
  // the customer walks off with the cone
  n.cone = coneMesh(sv.built, sv.top); n.P.g.add(n.cone); n.st = 'happy'; n.t = 0; n.happy = exact || all; if (n.bubble) n.bubble.visible = false; leaveQueue(n);
  g.cart.setStock(s.stock, s.flav); g.serving = null;
  const nx = g.queue[0];
  if (nx && nx.st === 'queue' && nx.arrived && stockTotal(s) > 0 && s.cones > 0) { g.nextServe = 0.4; ui.$('serveB').style.opacity = 0.5; }
  else { closeServe(); if (!(stockTotal(s) > 0)) ui.toast('Sold out! Restock at Scoop Supply.'); else if (s.cones <= 0) ui.toast('No cones left. Buy cones at Scoop Supply.'); }
  save();
}

function walk(n, tx, tz, dt, spd) { const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz); if (d < 0.12) return true; const st = Math.min(d, spd * dt); n.x += dx / d * st; n.z += dz / d * st; n.ry = angLerp(n.ry, Math.atan2(dx, dz), 1 - Math.exp(-dt * 10)); n.P.ph += st * (n.kid ? 3.6 : 2.6); return d < 0.3; }

export function updateFolk(dt) {
  const s = g.sv, pl = g.pl, c = g.cartPos, t = g.t, night = g.W.night, open = cartOpen(), notice = 12 + s.cart.up.bell * 1.5, lv = fame(s);
  // next customer in line steps up by itself
  if (g.nextServe > 0 && (g.nextServe -= dt) <= 0) { ui.$('serveB').style.opacity = 1; if (ui.sheetOpen() === 'serve' && !g.serving) { const nx = g.queue[0]; if (nx && nx.st === 'queue' && nx.arrived) startServe(); else closeServe(); } }
  if (g.serving) { const sv = g.serving; sv.t += dt; const e = ui.$('tipI'); if (e) e.style.setProperty('--p', clamp(100 - sv.t / sv.tMax * 100, 0, 100)); if (Math.hypot(g.in.x, g.in.y) > 0.5) closeServe(); }
  if (g.bellSwing > 0) { g.bellSwing -= dt * 1.2; g.cart.P.bell.rotation.z = Math.sin(t * 26) * 0.5 * Math.max(0, g.bellSwing); }
  for (const r of rings) { r.t += dt; const a = r.t / 0.9; r.m.visible = a > 0 && a < 1; if (r.m.visible) { r.m.scale.setScalar(1 + a * r.R); r.m.material.opacity = (1 - a) * 0.75; } }
  for (const v of vendors) pose(v.P, dist(pl.x, pl.z, v.s.x, v.s.z) < 6 ? 'wave' : 'stand', t, dt);

  for (let qi = 0; qi < g.npcs.length; qi++) {
    const n = g.npcs[qi], P = n.P, sp = n.spot; let mode = 'stand', swim = false;
    if (n.st === 'idle') {
      const land = n.sub !== 'swim';
      if (land && !n.cone && night < 0.8 && (n.wantT -= dt * (1 + lv * 0.1)) <= 0) { n.st = 'want'; n.order = makeOrder(); n.wantLeft = 55; showBubble(n, false); }
      n.subT -= dt;
      if (n.sub === 'sit' || n.sub === 'lie' || n.sub === 'stand' || n.sub === 'eat') {
        mode = n.sub === 'eat' ? (n.walker ? 'eat' : 'siteat') : n.sub; if (!n.walker) n.ry = angLerp(n.ry, sp.ry, 1 - Math.exp(-dt * 4));
        if (n.subT <= 0) { if (n.sub === 'eat') { if (n.cone) { n.cone.geometry.dispose(); n.cone.removeFromParent(); n.cone = null; } n.sub = n.walker ? 'stand' : 'sit'; n.subT = 8 + Math.random() * 20; }
          else if (n.walker) { n.sub = 'stroll'; n.tx = clamp(n.x + (Math.random() - 0.5) * 70, -82, 82); n.tz = -8.6 + Math.random() * 3.6; }
          else { const k = Math.random(); if (night > 0.5 || k < 0.45) { n.sub = pick(['sit', 'lie', 'sit', 'stand']); n.subT = 10 + Math.random() * 30; } else if (k < 0.75) { n.sub = 'stroll'; n.tx = clamp(sp.x + (Math.random() - 0.5) * 40, -82, 62); n.tz = 31 + Math.random() * 6; } else { n.sub = 'toswim'; n.tx = clamp(sp.x + (Math.random() - 0.5) * 16, -80, 60); n.tz = 47 + Math.random() * 7; } } }
      } else if (n.sub === 'stroll') { mode = n.cone ? 'walkhold' : 'walk'; if (walk(n, n.tx, n.tz, dt, n.spd * 0.62)) { n.sub = n.walker ? 'stand' : 'pause'; n.subT = 3 + Math.random() * 7; } }
      else if (n.sub === 'pause') { if (n.subT <= 0) n.sub = 'return'; }
      else if (n.sub === 'return') { mode = n.cone ? 'walkhold' : 'walk'; if (n.walker) { n.sub = n.cone ? 'eat' : 'stroll'; n.subT = 16; n.tx = clamp(n.x + (Math.random() - 0.5) * 60, -82, 82); n.tz = -8.6 + Math.random() * 3.6; if (n.cone) mode = 'eat'; } else if (walk(n, sp.x, sp.z, dt, n.spd * 0.8)) { n.sub = n.cone ? 'eat' : 'sit'; n.subT = n.cone ? 16 : 8 + Math.random() * 25; } }
      else if (n.sub === 'toswim') { mode = 'walk'; if (walk(n, n.tx, n.tz, dt, n.spd * 0.7)) { n.sub = 'swim'; n.subT = 14 + Math.random() * 22; n.hx = n.x; n.hz = n.z; } }
      else if (n.sub === 'swim') { mode = 'swim'; swim = true; P.ph += dt * 3; n.x = n.hx + Math.sin(t * 0.3 + qi) * 2.5; n.z = n.hz + Math.cos(t * 0.23 + qi * 2) * 1.8; n.ry += dt * 0.3; if (n.subT <= 0) n.sub = 'return'; }
    } else if (n.st === 'want') {
      const d = dist(n.x, n.z, c.x, c.z); mode = d < 30 && s.cart.built ? 'wave' : 'stand'; if (d < 30) n.ry = angLerp(n.ry, Math.atan2(c.x - n.x, c.z - n.z), 1 - Math.exp(-dt * 5));
      if (open && d < notice && g.queue.length < 5) { n.st = 'come'; n.arrived = false; g.queue.push(n); }
      else if ((n.wantLeft -= dt) <= 0) goHome(n, 20 + Math.random() * 30);
    } else if (n.st === 'come' || n.st === 'queue') {
      const i = g.queue.indexOf(n), q = slot(Math.max(0, i)), d = dist(n.x, n.z, q.x, q.z);
      if (i < 0) { n.st = 'want'; n.wantLeft = 20; }
      else if (d > 20 || !s.cart.built) { leaveQueue(n); n.st = 'want'; n.wantLeft = 30; showBubble(n, false); }
      else {
        if (d > 0.3) { mode = n.kid ? 'run' : 'walk'; walk(n, q.x, q.z, dt, n.spd * (n.st === 'come' ? 1.25 : 1)); if (d > 2.6) n.arrived = false; }
        else { n.ry = angLerp(n.ry, Math.atan2(c.x - n.x, c.z - n.z), 1 - Math.exp(-dt * 8)); if (n.st === 'come') { n.st = 'queue'; n.patMax = n.pat = (24 + i * 7) * UPG.umb.val[s.cart.up.umb]; } n.arrived = true; mode = i === 0 ? 'wave' : 'stand'; }
        if (n.st === 'queue') { n.pat -= dt * (i === 0 ? 0.55 : 1); const hot = i === 0; if (hot !== n.hot || Math.abs(n.lastPat - n.pat / n.patMax) > 0.05) showBubble(n, hot);
          if (n.pat <= 0) { leaveQueue(n); goHome(n, 25 + Math.random() * 30); g.float3(n.x, n.y + 2.4, n.z, 'Too slow...', 's'); } }
      }
    } else if (n.st === 'served') { mode = 'stand'; n.ry = angLerp(n.ry, Math.atan2(c.x - n.x, c.z - n.z), 1 - Math.exp(-dt * 8)); }
    else if (n.st === 'happy') { n.t += dt; mode = n.happy ? 'cheer' : 'hold'; if (n.t > (n.happy ? 1.0 : 0.6)) { n.st = 'idle'; n.sub = 'return'; n.wantT = (75 + Math.random() * 90); } }

    n.y = lerp(n.y, swim ? -1.3 * P.o.scale + Math.sin(t * 2 + qi) * 0.06 : g.gY(n.x, n.z), 1 - Math.exp(-dt * (swim ? 3 : 14)));
    P.g.position.set(n.x, n.y, n.z); P.g.rotation.y = n.ry; pose(P, mode, t, dt);
    if (n.cone) { P.hand.getWorldPosition(_v); P.g.worldToLocal(_v); n.cone.position.copy(_v); n.cone.position.y += 0.02; }
    if (n.bubble && n.bubble.visible) n.bubble.position.set(n.x, n.y + 2.05 * P.o.scale + (mode === 'cheer' ? 0.2 : 0), n.z);
  }
  updShopFolk(dt);
}

// people who buy at your shop, and the helper behind the counter
function updShopFolk(dt) {
  const s = g.sv, b = g.B.shop, lvl = s.shop.lvl, sc = g.scene, t = g.t;
  if (shopSeen !== lvl) {
    shopSeen = lvl; const r = rng(99 + lvl);
    for (const v of visitors) { if (v.cone) v.cone.geometry.dispose(); v.P.body.geometry.dispose(); sc.remove(v.P.g); } visitors = []; if (helper) { helper.body.geometry.dispose(); sc.remove(helper.g); helper = null; }
    if (lvl > 0) { helper = makePerson({...randomLook(r, false), top: '#ffffff', sleeve: 1, apron: '#ff5c8a', hat: 'vendor', hatCol: '#ff5c8a', scale: 1}); sc.add(helper.g);
      for (let i = 0; i < [0, 2, 3, 5][lvl]; i++) { const P = makePerson({...randomLook(r, r() < 0.3), lite: true}); sc.add(P.g); visitors.push({P, st: 'wait', t: i * 3 + 1, x: 0, z: 0, y: 0, ry: 0, kid: P.o.kid, spd: 3, cone: null}); } }
  }
  if (!lvl || !b.counters) return;
  // the helper serves whichever counter has a customer, and walks round the freezer to get there
  const buyer = visitors.find(v => v.st === 'buy'), h = helper; h.side = buyer ? buyer.side : h.side || 1;
  const zt = h.side * (b.D / 2 - 1.0), endX = b.Wd / 2 - 0.6, crossing = Math.abs((h.z ?? zt) - zt) > 0.25, xt = crossing ? endX : buyer ? clamp(buyer.x - PL.shop.x, -endX, endX) : 0, k = 1 - Math.exp(-dt * 6), x0 = h.xo ?? 0, z0 = h.z ?? zt;
  h.xo = lerp(x0, xt, k); if (!crossing || Math.abs(h.xo - endX) < 0.3) h.z = lerp(z0, zt, k); else h.z = z0;
  const mv = Math.hypot(h.xo - x0, h.z - z0); h.ph += mv * 2.6; h.g.position.set(PL.shop.x + h.xo, g.gY(PL.shop.x, PL.shop.z), PL.shop.z + h.z);
  h.g.rotation.y = angLerp(h.g.rotation.y, mv > 0.004 ? Math.atan2(h.xo - x0, h.z - z0) : h.side > 0 ? 0 : Math.PI, 1 - Math.exp(-dt * 9)); pose(h, mv > 0.004 ? 'walk' : buyer ? 'scoop' : 'stand', t, dt);
  visitors.forEach((v, i) => {
    const P = v.P; let mode = 'stand';
    if (v.st === 'wait') { P.g.visible = false; if ((v.t -= dt) <= 0 && g.W.night < 0.8) { v.st = 'go'; v.side = i % 2 ? 1 : -1; const ct = b.counters[v.side > 0 ? 0 : 1]; v.x = PL.shop.x + (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 14); v.z = v.side > 0 ? 22 + Math.random() * 8 : -6; v.sx = ct.x + (i - (visitors.length - 1) / 2) * 0.9; v.sz = ct.z - v.side * 0.35; P.g.visible = true; P.g.scale.setScalar(P.o.scale); } }
    else if (v.st === 'go') { mode = 'walk'; if (walk(v, v.sx, v.sz, dt, v.spd)) { v.st = 'buy'; v.t = 2.2 + Math.random() * 1.5; } }
    else if (v.st === 'buy') { v.ry = angLerp(v.ry, v.side > 0 ? Math.PI : 0, 1 - Math.exp(-dt * 8)); if ((v.t -= dt) <= 0) { const fl = s.flav; v.cone = coneMesh([pick(fl), pick(fl)].slice(0, 1 + (Math.random() * 2 | 0)), null); P.g.add(v.cone); v.st = 'away'; v.tx = v.x + (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 12); v.tz = v.side > 0 ? 16 + Math.random() * 14 : -7; g.burst(v.x, v.y + 2, v.z, ['#ffc531'], 4, {spd: 1.5, up: 3, size: 0.13}); } }
    else if (v.st === 'away') { mode = 'walkhold'; if (walk(v, v.tx, v.tz, dt, v.spd)) { v.st = 'fade'; v.t = 0; } }
    else if (v.st === 'fade') { mode = 'eat'; v.t += dt; if (v.t > 5) { const k = Math.max(0.01, 1 - (v.t - 5) * 2); P.g.scale.setScalar(P.o.scale * k); if (k <= 0.02) { if (v.cone) { v.cone.geometry.dispose(); v.cone.removeFromParent(); v.cone = null; } v.st = 'wait'; v.t = 2 + Math.random() * 6; } } }
    if (v.st !== 'wait') { v.y = g.gY(v.x, v.z); P.g.position.set(v.x, v.y, v.z); P.g.rotation.y = v.ry; pose(P, mode, t, dt); if (v.cone) { P.hand.getWorldPosition(_v); P.g.worldToLocal(_v); v.cone.position.copy(_v); } }
  });
}
