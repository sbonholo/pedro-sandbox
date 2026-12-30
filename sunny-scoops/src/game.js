// The rules of the game: you, the cart, trees, building, the day, money and the big round button.
import * as THREE from 'three';
import {g, save, stockTotal, capacity, canBuildCart, fame, TUT, GOALS, newMissions, MIS_TEXT} from './state.js';
import {PL, terrainY, groundY, onPier, clockOf, isNight} from './world.js';
import {makeCart, palmBatch, stumpGeo, shopGroup, houseGroup, siteGroup, axeGeo, hammerGeo, rodGeo, shellGeo, logGeo} from './models.js';
import {makePerson, disposePerson, pose, SKINS, HAIRS, BRIGHTS} from './people.js';
import {UPG, PAINTS, AXES, SHOP, HOUSE, CART_WOOD, PARTS, DAY_SECS, FL, fameNext} from './data.js';
import {MAT, G, TAU, clamp, lerp, angLerp, dist, rng, fmt, smooth} from './util.js';
import * as ui from './ui.js';
import {sfx} from './audio.js';
import {initFolk, updateFolk} from './folk.js';
import {initPanels} from './panels.js';
import {initFishing, updateFishing} from './fishing.js';

const STYLES = ['short', 'long', 'curly', 'pony', 'bun', 'bald'];
const _v = new THREE.Vector3(), _c = new THREE.Color();

export function initGame(scene, camera, W, Q) {
  const sv = g.sv; Object.assign(g, {scene, camera, W, Q, in: {x: 0, y: 0, act: false}, cam: {yaw: 0, pitch: 0.56, dist: 14, tx: sv.px, ty: 2, tz: sv.pz, d: 14, p: 0.56}, focus: null, decks: [], act: null, shift: 0});

  // ---------- small sparks, chips and confetti ----------
  const PN = 280, ppos = new Float32Array(PN * 3), pcol = new Float32Array(PN * 4), psize = new Float32Array(PN), parts = Array.from({length: PN}, () => ({life: 0}));
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3)); pgeo.setAttribute('col', new THREE.BufferAttribute(pcol, 4)); pgeo.setAttribute('size', new THREE.BufferAttribute(psize, 1));
  const pmat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {sc: {value: 600}}, vertexShader: 'attribute vec4 col; attribute float size; varying vec4 vc; uniform float sc; void main(){ vc = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * sc / -mv.z; gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying vec4 vc; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; gl_FragColor = vec4(vc.rgb, vc.a * smoothstep(0.25, 0.14, r));\n#include <colorspace_fragment>\n}'});
  const pts = new THREE.Points(pgeo, pmat); pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
  let pi = 0;
  g.burst = (x, y, z, cols, n = 10, o = {}) => { for (let i = 0; i < n; i++) { const p = parts[pi = (pi + 1) % PN], a = Math.random() * TAU, s = (o.spd || 3) * (0.4 + Math.random() * 0.8); p.x = x + (Math.random() - 0.5) * (o.spread || 0.3); p.y = y + Math.random() * 0.2; p.z = z + (Math.random() - 0.5) * (o.spread || 0.3); p.vx = Math.sin(a) * s; p.vz = Math.cos(a) * s; p.vy = (o.up ?? 3.5) * (0.5 + Math.random() * 0.8); p.g = o.grav ?? 9; p.life = p.max = (o.life || 0.8) * (0.6 + Math.random() * 0.6); p.size = (o.size || 0.16) * (0.6 + Math.random() * 0.8); _c.set(cols[i % cols.length]); p.r = _c.r; p.gc = _c.g; p.b = _c.b; } };
  g.confetti = (x, y, z, n = 46) => g.burst(x, y, z, ['#ff4f86', '#ffc531', '#12b596', '#4aa3ff', '#ffffff', '#a06bff'], n, {spd: 4.5, up: 7, grav: 7, life: 1.6, size: 0.2, spread: 1});
  function updParts(dt) { pmat.uniforms.sc.value = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360)) * (g.pr || 1); for (let i = 0; i < PN; i++) { const p = parts[i]; if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.98; p.vz *= 0.98; } const a = p.life > 0 ? Math.min(1, p.life / p.max * 2.5) : 0; ppos[i * 3] = p.x || 0; ppos[i * 3 + 1] = p.life > 0 ? p.y : -99; ppos[i * 3 + 2] = p.z || 0; pcol[i * 4] = p.r || 0; pcol[i * 4 + 1] = p.gc || 0; pcol[i * 4 + 2] = p.b || 0; pcol[i * 4 + 3] = a; psize[i] = p.size || 0; } pgeo.attributes.position.needsUpdate = pgeo.attributes.col.needsUpdate = pgeo.attributes.size.needsUpdate = true; }

  // ---------- helpers everyone uses ----------
  g.gY = (x, z) => { let y = groundY(x, z); for (const d of g.decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 && d.y > y) y = d.y; return y; };
  g.project = (x, y, z) => { _v.set(x, y, z).project(camera); return {x: (_v.x * 0.5 + 0.5) * innerWidth, y: (-_v.y * 0.5 + 0.5) * innerHeight, ok: _v.z > -1 && _v.z < 1}; };
  g.float3 = (x, y, z, text, cls) => { const p = g.project(x, y, z); if (p.ok) ui.floatAt(clamp(p.x, 40, innerWidth - 40), clamp(p.y, 90, innerHeight - 60), text, cls); };
  g.addMoney = (n, at, earned = true) => { n = Math.round(n); if (n <= 0) return; sv.money += n; if (earned) { sv.earned += n; sv.today.earn += n; g.mis('earn', n); } if (at) g.float3(at.x, at.y, at.z, '+' + fmt(n), 'm'); };
  g.spend = n => { if (sv.money < n) { sfx('no'); ui.toast(`You need ${fmt(n - sv.money)} more.`); return false; } sv.money -= n; sfx('buy'); return true; };
  g.mis = (k, n = 1) => { for (const m of sv.mis) if (m.k === k && !m.done) { m.have += n; if (m.have >= m.need) { m.done = true; g.addMoney(m.pay, null, false); sfx('yay'); ui.toast(`Job done: ${MIS_TEXT[k](m.need)}. +${fmt(m.pay)}`, true); } } };
  g.toast = ui.toast;

  // ---------- you ----------
  const pl = g.pl = {x: sv.px, z: sv.pz, y: g.gY(sv.px, sv.pz), ry: sv.pry, moving: false, mode: 'stand', sw: 0, swing: false, hit: false, lock: 0, r: 0.45};
  const tools = {};
  g.setLook = () => {
    const L = sv.look; if (pl.P) disposePerson(pl.P);
    pl.P = makePerson({skin: SKINS[L.skin], hair: HAIRS[L.hair], style: STYLES[L.style], top: BRIGHTS[L.shirt], shorts: '#3d6fd6', sleeve: 1, hat: 'vendor', hatCol: PAINTS[L.hat], apron: '#ffffff', scale: 1});
    scene.add(pl.P.g);
    tools.axe = new THREE.Mesh(axeGeo(sv.axe), MAT.vc); tools.hammer = new THREE.Mesh(hammerGeo, MAT.vc); tools.rod = new THREE.Mesh(rodGeo(Math.max(1, sv.rod)), MAT.vc);
    for (const k in tools) { tools[k].rotation.x = Math.PI / 2; tools[k].visible = false; tools[k].castShadow = true; pl.P.hand.add(tools[k]); }
    g.tools = tools;
  };
  g.setLook();

  // ---------- the cart ----------
  const cart = g.cart = makeCart(); scene.add(cart.g);
  const cp = g.cartPos = {x: sv.cart.x, z: sv.cart.z, ry: sv.cart.ry, y: 0};
  g.refreshCart = () => { const c = sv.cart; cart.setStage(c.built ? 5 : c.prog > 0 ? Math.min(5, 1 + Math.floor(c.prog * 5)) : 0); cart.setColor(PAINTS[c.color]); cart.setUp(c.up); cart.setStock(sv.stock, sv.flav); };
  g.refreshCart();
  g.letGo = (auto) => { if (sv.cart.held) { sv.cart.held = false; g.autoGrab = !!auto; } };
  g.grab = () => { if (sv.cart.built) { sv.cart.held = true; g.autoGrab = false; } };

  // ---------- palms ----------
  g.trees = W.trees.map((s, i) => { const r = rng(100 + i), y = terrainY(s.x, s.z) - 0.1, mesh = palmBatch(r).mesh(MAT.two), stump = new THREE.Mesh(stumpGeo, MAT.vc); mesh.position.set(s.x, y, s.z); stump.position.set(s.x, y + 0.05, s.z); stump.visible = false; scene.add(mesh, stump); return {x: s.x, z: s.z, y, mesh, stump, hp: AXES[sv.axe].hits, st: 'up', t: 0, ph: r() * 6, shake: 0, col: W.addCircle(s.x, s.z, 0.55)}; });
  const fallAxis = new THREE.Vector3();
  function updTrees(dt) {
    for (const t of g.trees) {
      if (t.st === 'up') { t.shake = Math.max(0, t.shake - dt * 3); t.mesh.rotation.set(0, 0, Math.sin(g.t * 0.9 + t.ph) * 0.022 + Math.sin(g.t * 38) * t.shake * 0.05); }
      else if (t.st === 'fall') { t.t += dt; const a = Math.min(1, t.t / 0.85); t.mesh.quaternion.setFromAxisAngle(fallAxis.set(Math.cos(t.dir), 0, -Math.sin(t.dir)), a * a * 1.48); if (a >= 1) { t.st = 'gone'; t.t = 0; t.mesh.visible = false; t.stump.visible = true; W.removeCircle(t.col); const n = AXES[sv.axe].wood; sv.wood += n; sv.st.chop += n; g.mis('chop', n); g.float3(t.x, t.y + 1.6, t.z, `+${n} wood`, 'w'); sfx('pick'); g.burst(t.x + Math.sin(t.dir) * 3, t.y + 0.5, t.z + Math.cos(t.dir) * 3, ['#57b955', '#3fa34d', '#e2c48d'], 16, {spd: 3, up: 3, size: 0.22}); } }
      else if (t.st === 'gone') { t.t += dt; if (t.t > 70 && dist(pl.x, pl.z, t.x, t.z) > 3) { t.st = 'grow'; t.t = 0; t.mesh.visible = true; t.mesh.rotation.set(0, 0, 0); t.mesh.scale.setScalar(0.01); t.stump.visible = false; t.hp = AXES[sv.axe].hits; W.cols.push(t.col); } }
      else if (t.st === 'grow') { t.t += dt; const a = Math.min(1, t.t / 2.5); t.mesh.scale.setScalar(a * a * (3 - 2 * a)); if (a >= 1) t.st = 'up'; }
    }
  }
  function chopHit(t) {
    t.hp--; t.shake = 1; sfx('chop'); g.burst(t.x + (pl.x - t.x) * 0.3, t.y + 1.2, t.z + (pl.z - t.z) * 0.3, ['#e2c48d', '#b9834d', '#916638'], 9, {spd: 2.6, up: 3, size: 0.14, life: 0.6});
    if (t.hp <= 0) { t.st = 'fall'; t.t = 0; t.dir = Math.atan2(t.x - pl.x, t.z - pl.z); sfx('fall'); }
  }

  // ---------- shells and driftwood to pick up ----------
  g.picks = [];
  const pr = rng(Date.now() & 0xffff);
  function placePick(p) { for (let k = 0; k < 30; k++) { const x = -82 + pr() * 164, z = p.kind === 'shell' ? 27 + pr() * 10 : 12 + pr() * 22; if (Math.abs(x - PL.pier.x) < 6 || W.cols.some(c => dist(x, z, c.x, c.z) < c.r + 1) || dist(x, z, pl.x, pl.z) < 8) continue; p.x = x; p.z = z; break; } p.mesh.position.set(p.x, terrainY(p.x, p.z) + 0.02, p.z); p.mesh.rotation.y = pr() * TAU; p.mesh.visible = true; p.on = true; }
  for (let i = 0; i < 12; i++) { const kind = i < 9 ? 'shell' : 'log', mesh = new THREE.Mesh(kind === 'shell' ? shellGeo : logGeo, MAT.vc); mesh.castShadow = true; scene.add(mesh); const p = {kind, mesh, x: 0, z: 30, on: false, t: 0}; placePick(p); g.picks.push(p); }
  function updPicks(dt) { for (const p of g.picks) { if (p.on) { if (dist(pl.x, pl.z, p.x, p.z) < (p.kind === 'log' ? 1.5 : 1.15)) { p.on = false; p.mesh.visible = false; p.t = p.kind === 'log' ? 80 : 35; if (p.kind === 'shell') { sv.shells++; sv.st.shells++; g.mis('shells'); g.float3(p.x, pl.y + 1.4, p.z, '+1 shell', 's'); g.burst(p.x, pl.y + 0.3, p.z, ['#ffd9cf', '#ffffff'], 6, {spd: 1.5, up: 2.5, size: 0.12}); } else { sv.wood += 2; sv.st.chop += 2; g.mis('chop', 2); g.float3(p.x, pl.y + 1.4, p.z, '+2 wood', 'w'); } sfx('pick'); } } else if ((p.t -= dt) <= 0) placePick(p); } }

  // ---------- shop and house ----------
  const B = g.B = {shop: {}, house: {}};
  g.refreshBuilding = k => {
    const s = sv[k], p = PL[k], b = B[k], y = terrainY(p.x, p.z) - 0.06, make = lvl => { const o = k === 'shop' ? shopGroup(lvl, PAINTS[sv.cart.color]) : houseGroup(lvl); o.position.set(p.x, y, p.z); scene.add(o); return o; };
    for (const n of ['grp', 'next', 'site']) if (b[n]) { b[n].traverse(o => { if (o.geometry && o.geometry !== G.box && o.geometry !== G.cyl8 && o.geometry !== G.plane) o.geometry.dispose(); if (o.geometry === G.plane && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); scene.remove(b[n]); b[n] = null; }
    (b.boxes || []).forEach(x => { x.off = true; const i = W.boxes.indexOf(x); if (i >= 0) W.boxes.splice(i, 1); }); b.boxes = []; g.decks = g.decks.filter(d => d.k !== k);
    const lvl = s.paid ? s.lvl + 1 : s.lvl, need = s.paid ? (k === 'shop' ? SHOP : HOUSE)[lvl].wood : 0;
    if (lvl > 0) {
      const o = make(lvl), u = o.userData; b[s.paid ? 'next' : 'grp'] = o;
      if (s.paid) { o.scale.y = 0.05 + 0.95 * s.prog / need; const w = k === 'shop' ? u.W + 4 : u.W + 2, d = k === 'shop' ? u.D + 6 : u.D + 2; b.site = siteGroup(w, d); b.site.position.set(p.x, y + 0.06, p.z + (k === 'shop' ? 0 : u.z)); b.site.userData.setPile(s.prog); scene.add(b.site); }
      if (k === 'shop') { b.boxes.push(W.addBox(p.x - u.W / 2 - 0.1, p.x + u.W / 2 + 0.1, p.z - u.D / 2 - 0.42, p.z + u.D / 2 + 0.42)); g.decks.push({k, x0: p.x - u.W / 2 - 1.2, x1: p.x + u.W / 2 + 1.2, z0: p.z - u.D / 2 - 2.3, z1: p.z + u.D / 2 + 2.3, y: y + 0.26}); b.counters = [{x: p.x, z: p.z + u.D / 2 + 1.7, s: 1}, {x: p.x, z: p.z - u.D / 2 - 1.7, s: -1}]; b.D = u.D; b.Wd = u.W; }
      else { const bx = [[], [[-2.7, 2.7, -2.2, 3.5]], [[-3.8, 3.8, -3, 5.2]], [[-6.7, 1.7, -4.7, 1.7], [0.9, 7.2, -4.2, 3.2], [-2.3, 5.3, 3.9, 8.1]]][lvl]; for (const q of bx) b.boxes.push(W.addBox(p.x + q[0], p.x + q[1], p.z + q[2], p.z + q[3])); if (lvl === 3) g.decks.push({k, x0: p.x - 7.5, x1: p.x + 7.5, z0: p.z - 5, z1: p.z + 8, y: y + 0.5}); b.door = {x: p.x + u.door[0], z: p.z + u.door[1]}; }
    }
    W.plotSigns[k].visible = lvl === 0;
  };
  g.refreshBuilding('shop'); g.refreshBuilding('house');
  const counter = () => { const cs = B.shop.counters; return !cs ? null : dist(pl.x, pl.z, cs[0].x, cs[0].z) < dist(pl.x, pl.z, cs[1].x, cs[1].z) ? cs[0] : cs[1]; };
  function depositWood(k, dt) {
    const s = sv[k], T = (k === 'shop' ? SHOP : HOUSE)[s.lvl + 1], b = B[k]; g.buildT = (g.buildT || 0) - dt; if (g.buildT > 0) return;
    if (sv.wood <= 0) { if (!g.noWood) { g.noWood = true; sfx('no'); ui.toast(`Bring more wood. ${s.prog} of ${T.wood} so far.`); } return; }
    g.buildT = 0.09; g.noWood = false; sv.wood--; s.prog++; sfx('hammer'); b.next.scale.y = 0.05 + 0.95 * s.prog / T.wood; b.site.userData.setPile(s.prog);
    g.burst(PL[k].x + (Math.random() - 0.5) * 4, pl.y + 1 + Math.random() * 2, PL[k].z + (Math.random() - 0.5) * 3, ['#e2c48d', '#ffc531'], 3, {spd: 2, up: 2, size: 0.12, life: 0.5});
    if (s.prog >= T.wood) { s.lvl++; s.paid = false; s.prog = 0; g.refreshBuilding(k); sfx('win'); g.confetti(PL[k].x, pl.y + 4, PL[k].z, 70); g.card(T.name + '!', k === 'shop' ? 'Your shop is open. Walk by the counter to collect the money it makes.' : 'Home sweet home. Go in to sleep, cook fish and change your look.'); save(); }
  }

  // ---------- pop-up card ----------
  let cardT = 0;
  let pending = null; // a card waits while you are busy serving or fishing
  g.card = (title, text, extra = '') => { if (g.serving || g.fishing || ui.sheetOpen() === 'serve') { pending = [title, text, extra]; return; } ui.$('cardB').innerHTML = `<h2>${title}</h2>${extra}<p>${text}</p><button class="btn pk wide" data-a="card">OK</button>`; ui.paintCones(ui.$('cardB')); ui.$('card').classList.add('on'); cardT = 9; };
  g.closeCard = () => { ui.$('card').classList.remove('on'); cardT = 0; };

  // ---------- day and night ----------
  function newDay(slept, where) {
    const y = {...sv.today}, d = sv.day; sv.day++; sv.today = {earn: 0, served: 0, perfect: 0}; sv.mis = newMissions(sv); sv.buffs.rest = slept && where === 'house' ? 1 : 0;
    g.card('Day ' + sv.day, slept ? (where === 'house' ? 'You slept well. You walk faster all day.' : 'Good morning! A house would let you wake up rested.') : 'A new morning on the beach.', `<div class="stat"><div><b>${fmt(y.earn)}</b><small>earned on day ${d}</small></div><div><b>${y.served}</b><small>ice creams sold</small></div></div>`);
    save();
  }
  g.sleep = where => { if (g.sleeping) return; g.sleeping = true; g.modal = true; sfx('zzz'); ui.$('fade').classList.add('on'); sv.st.slept += where === 'house' ? 1 : 0; setTimeout(() => { sv.tod = 0.03; newDay(true, where); ui.$('fade').classList.remove('on'); g.sleeping = false; g.modal = !!ui.sheetOpen(); }, 1100); };

  // ---------- which thing can the big button do right now ----------
  function findAct() {
    if (g.serving || g.fishing || g.sleeping) return null;
    const c = sv.cart, q = g.queue && g.queue[0];
    const busy = g.in.act && g.act && g.act.hold; // do not swap the button while you are holding it to chop or build
    if (!busy && c.built && q && q.st === 'queue' && q.arrived && !pl.moving && dist(pl.x, pl.z, cp.x, cp.z) < 3.3) return {k: 'serve', label: 'Serve', icon: 'cone'};
    let best = null, bd = 1e9; const tryA = (d, max, a) => { if (d < max && d - max < bd) { bd = d - max; best = a; } };
    const dBench = Math.min(dist(pl.x, pl.z, PL.bench.x, PL.bench.z + 1.6), c.built ? 99 : dist(pl.x, pl.z, PL.cartSpot.x, PL.cartSpot.z) - 0.6);
    if (!c.built) tryA(dBench, 3.4, c.prog > 0 || canBuildCart(sv) ? {k: 'bench', label: 'Build', icon: 'hammer', hold: true, p: c.prog * 100} : {k: 'bench', label: 'Bench', icon: 'hammer'}); else tryA(dBench, 3, {k: 'bench', label: 'Upgrade', icon: 'hammer'});
    for (const s of W.stalls) tryA(dist(pl.x, pl.z, s.x, s.z), 3.3, {k: 'stall', v: s.kind, label: 'Shop', icon: 'shop'});
    for (const k of ['shop', 'house']) { const s = sv[k], b = B[k], T = (k === 'shop' ? SHOP : HOUSE)[s.lvl + 1];
      if (s.paid) tryA(dist(pl.x, pl.z, PL[k].x, PL[k].z) - (k === 'shop' ? 5 : 6), 4.5, {k: 'plot', v: k, label: 'Build', icon: 'hammer', hold: true, p: s.prog / T.wood * 100, sub: `${s.prog}/${T.wood}`});
      else if (s.lvl === 0) tryA(dist(pl.x, pl.z, PL[k].x, PL[k].z), 8, {k: 'plotinfo', v: k, label: 'Look', icon: k});
      else if (k === 'shop') { const ct = counter(); tryA(dist(pl.x, pl.z, ct.x, ct.z), 3.6, {k: 'plotinfo', v: k, label: 'Shop', icon: 'shop'}); }
      else tryA(dist(pl.x, pl.z, b.door.x, b.door.z), 3, {k: 'plotinfo', v: k, label: 'Go in', icon: 'house'});
    }
    tryA(dist(pl.x, pl.z, PL.hammock.x, PL.hammock.z), 2.9, {k: 'rest', label: 'Rest', icon: 'bed'});
    if (onPier(pl.x, pl.z)) tryA(dist(pl.x, pl.z, PL.fish.x, PL.fish.z), 5.5, {k: 'fish', label: 'Fish', icon: 'hook'});
    let bt = null, btd = 2.5; for (const t of g.trees) if (t.st === 'up') { const d = dist(pl.x, pl.z, t.x, t.z); if (d < btd) { btd = d; bt = t; } }
    if (bt) tryA(btd, 2.5, {k: 'chop', t: bt, label: 'Chop', icon: 'axe', hold: true, p: (1 - bt.hp / AXES[sv.axe].hits) * 100});
    if (c.built && !c.held) tryA(dist(pl.x, pl.z, cp.x, cp.z), 3, {k: 'take', label: 'Take cart', icon: 'cart'});
    return best;
  }
  g.press = () => {
    const a = g.act; if (!a) { if (sv.cart.built && !sv.cart.held) ui.toast('Walk to your cart to take it.'); return; }
    sfx('tap');
    if (a.k === 'serve') g.startServe();
    else if (a.k === 'bench') { const c = sv.cart; if (!c.built && c.prog === 0 && canBuildCart(sv)) { sv.wood -= CART_WOOD; sv.parts.wheel -= PARTS.wheel.need; sv.parts.cooler -= PARTS.cooler.need; c.prog = 0.001; g.refreshCart(); } else if (c.built || c.prog === 0) g.openBench(); }
    else if (a.k === 'stall') g.openStall(a.v);
    else if (a.k === 'plotinfo') g.openPlot(a.v);
    else if (a.k === 'rest') g.openRest();
    else if (a.k === 'fish') g.startFishing();
    else if (a.k === 'take') g.grab();
    else if (a.k === 'chop') g.letGo(true);
    else if (a.k === 'plot') { g.letGo(true); g.noWood = false; }
  };
  let hamT = 0;
  function holdAct(dt) {
    const a = g.act; pl.busy = null; tools.axe.visible = tools.hammer.visible = false; if (!g.fishing) tools.rod.visible = false;
    if (!a || !a.hold || !g.in.act || g.modal) { if (pl.swing) stepSwing(dt, null); return; }
    if (a.k === 'chop') { tools.axe.visible = true; pl.busy = 'chop'; pl.ry = angLerp(pl.ry, Math.atan2(a.t.x - pl.x, a.t.z - pl.z), 1 - Math.exp(-dt * 14)); if (!pl.swing) { pl.swing = true; pl.sw = 0; pl.hit = false; } stepSwing(dt, a.t); }
    else if (a.k === 'bench' && sv.cart.prog > 0 && !sv.cart.built) {
      const c = sv.cart; tools.hammer.visible = true; pl.busy = 'hammer'; pl.ry = angLerp(pl.ry, Math.atan2(PL.cartSpot.x - pl.x, PL.cartSpot.z - pl.z), 1 - Math.exp(-dt * 10));
      const st0 = Math.floor(c.prog * 5); c.prog = Math.min(1, c.prog + dt / 5.5); if ((hamT -= dt) <= 0) { hamT = 0.2; sfx('hammer'); g.burst(cp.x + (Math.random() - 0.5), cp.y + 0.6 + Math.random(), cp.z + (Math.random() - 0.5), ['#ffc531', '#e2c48d'], 3, {spd: 2, up: 2.5, size: 0.11, life: 0.45}); }
      if (Math.floor(c.prog * 5) !== st0) { g.refreshCart(); sfx('pop'); g.burst(cp.x, cp.y + 1, cp.z, ['#ffffff', '#ffc531'], 12, {spd: 3, up: 3, size: 0.14}); }
      if (c.prog >= 1) { c.built = true; c.held = false; g.autoGrab = true; g.refreshCart(); sfx('win'); g.confetti(cp.x, cp.y + 2.5, cp.z, 80); sv.mis = newMissions(sv); save(); g.in.act = false; setTimeout(() => g.openBench(true), 900); }
    }
    else if (a.k === 'plot') { tools.hammer.visible = true; pl.busy = 'hammer'; pl.ry = angLerp(pl.ry, Math.atan2(PL[a.v].x - pl.x, PL[a.v].z - pl.z), 1 - Math.exp(-dt * 10)); depositWood(a.v, dt); }
  }
  function stepSwing(dt, t) { pl.sw += dt / 0.46; if (pl.sw > 0.55 && !pl.hit) { pl.hit = true; if (t && t.st === 'up') chopHit(t); } if (pl.sw >= 1) { pl.swing = false; pl.sw = 0; } pl.P.sw = pl.sw < 0.55 ? Math.pow(pl.sw / 0.55, 2.2) : 1 - (pl.sw - 0.55) / 0.45 * 0.25; if (pl.swing) pl.busy = 'chop', tools.axe.visible = true; }

  // ---------- moving ----------
  function updPlayer(dt) {
    const c = sv.cart; let mx = g.in.x, my = g.in.y; if (g.modal || pl.busy || g.serving || g.fishing) mx = my = 0;
    const mag = Math.min(1, Math.hypot(mx, my)); pl.moving = mag > 0.12;
    if (pl.moving && g.autoGrab && c.built && !c.held && dist(pl.x, pl.z, cp.x, cp.z) < 3.4) g.grab();
    let spd = c.held ? UPG.wheels.val[c.up.wheels] : 6.6; spd *= 1 + (sv.buffs.speed > 0 ? 0.25 : 0) + (sv.buffs.rest && sv.house.lvl ? HOUSE[sv.house.lvl].rest : 0); if (pl.z > 41.5 && !onPier(pl.x, pl.z)) spd *= 0.68;
    const ox = pl.x, oz = pl.z;
    if (pl.moving) { const yaw = g.cam.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), wx = (fx * my - fz * mx) / Math.max(mag, 1e-3), wz = (fz * my + fx * mx) / Math.max(mag, 1e-3); pl.ry = angLerp(pl.ry, Math.atan2(wx, wz), 1 - Math.exp(-dt * (c.held ? 7.5 : 13))); const k = c.held ? clamp(Math.cos(Math.atan2(wx, wz) - pl.ry) * 1.4, 0.25, 1) : 1; pl.x += wx * spd * mag * k * dt; pl.z += wz * spd * mag * k * dt; }
    W.collide(pl, pl.r);
    const pier = onPier(pl.x, pl.z);
    if (c.held) { const tx = pl.x + Math.sin(pl.ry) * 1.42, tz = pl.z + Math.cos(pl.ry) * 1.42, q = {x: tx, z: tz}; W.collide(q, 0.8); if (!onPier(q.x, q.z)) q.z = Math.min(q.z, 38.4); else q.x = clamp(q.x, PL.pier.x - 2.2, PL.pier.x + 2.2), q.z = Math.min(q.z, PL.pier.z1 - 1.2); q.x = clamp(q.x, -90, 90); pl.x += q.x - tx; pl.z += q.z - tz; }
    pl.x = clamp(pl.x, -90.5, 90.5); pl.z = clamp(pl.z, -72, pier ? PL.pier.z1 - 0.7 : 46); if (pier && pl.z > 29) pl.x = clamp(pl.x, PL.pier.x - 2.6, PL.pier.x + 2.6);
    const moved = Math.hypot(pl.x - ox, pl.z - oz); pl.y = lerp(pl.y, g.gY(pl.x, pl.z), 1 - Math.exp(-dt * 16));
    pl.P.ph += moved * 2.6; pl.step = (pl.step || 0) + moved; if (pl.step > 1.5) { pl.step = 0; if (pl.z > 40.5 && !pier) { g.burst(pl.x, 0.1, pl.z, ['#ffffff', '#bfeaf5'], 5, {spd: 1.6, up: 2.2, size: 0.13, life: 0.5}); } else if (pl.z > -3 && !pier) g.burst(pl.x, pl.y + 0.05, pl.z, ['#f1dba6'], 2, {spd: 0.8, up: 0.9, size: 0.16, life: 0.4, grav: 2}); }
    pl.mode = g.serving ? 'scoop' : g.fishing ? (g.fishing.st === 'reel' ? 'reel' : 'fish') : pl.busy === 'chop' ? 'chop' : pl.busy === 'hammer' ? 'hammer' : c.held ? (moved > 0.002 ? 'push' : 'pushidle') : moved > 0.002 ? (spd > 7.4 ? 'run' : 'walk') : 'stand';
    pl.P.g.position.set(pl.x, pl.y, pl.z); pl.P.g.rotation.y = pl.ry; pose(pl.P, pl.mode, g.t, dt);
    // cart follows
    if (c.held) { const k = 1 - Math.exp(-dt * 20); const tx = pl.x + Math.sin(pl.ry) * 1.42, tz = pl.z + Math.cos(pl.ry) * 1.42, d0 = Math.hypot(tx - cp.x, tz - cp.z); cp.x = lerp(cp.x, tx, k); cp.z = lerp(cp.z, tz, k); cp.ry = angLerp(cp.ry, pl.ry, k); cart.roll(d0 * k * (moved > 0.002 ? 1 : 0)); c.x = cp.x; c.z = cp.z; c.ry = cp.ry; }
    cp.y = lerp(cp.y, g.gY(cp.x, cp.z) - 0.02, 1 - Math.exp(-dt * 14)); cart.g.position.set(cp.x, cp.y, cp.z); cart.g.rotation.y = cp.ry;
    sv.px = pl.x; sv.pz = pl.z; sv.pry = pl.ry; if (g.started) sv.cy = g.cam.yaw;
  }

  // ---------- camera ----------
  function updCamera(dt) {
    const c = g.cam, f = g.focus, port = innerHeight > innerWidth;
    let tx = pl.x + Math.sin(pl.ry) * 1.1, tz = pl.z + Math.cos(pl.ry) * 1.1, ty = pl.y + 1.5, d = c.dist * (port ? 1.18 : 1), p = c.pitch;
    if (f) { tx = f.x; ty = f.y; tz = f.z; d = f.d * (port ? 1.15 : 1); p = f.p; if (f.yaw != null) c.yaw = angLerp(c.yaw, f.yaw, 1 - Math.exp(-dt * 3.5)); }
    // steering: when you push the stick forward and a bit sideways, the camera swings round behind you
    if (!f && pl.moving && !g.modal && g.t - (c.manual || -9) > 1.6) { const df = angLerp(0, pl.ry - c.yaw, 1), ad = Math.abs(df); c.yaw += Math.sin(df) * (1 - smooth(0.75, 1.3, ad)) * 1.25 * dt; }
    const k = 1 - Math.exp(-dt * 7), k2 = 1 - Math.exp(-dt * 4);
    c.tx = lerp(c.tx, tx, k); c.ty = lerp(c.ty, ty, k); c.tz = lerp(c.tz, tz, k); c.d = lerp(c.d, d, k2); c.p = lerp(c.p, p, k2);
    g.shift = lerp(g.shift, g.serving || g.fishing || ui.sheetOpen() === 'serve' ? (innerHeight < 521 ? (g.fishing ? 0.5 : 0) : innerWidth < 760 ? 1 : 0.6) : 0, k2);
    const cpch = Math.cos(c.p), x = c.tx - Math.sin(c.yaw) * cpch * c.d, z = c.tz - Math.cos(c.yaw) * cpch * c.d;
    camera.position.set(x, Math.max(c.ty + Math.sin(c.p) * c.d, g.gY(x, z) + 1.3), z); camera.lookAt(c.tx, c.ty - g.shift * c.d * 0.36, c.tz);
  }

  // ---------- arrow to the next place ----------
  const beacon = new THREE.Mesh(G.cone, new THREE.MeshBasicMaterial({color: '#ffc531'})); beacon.scale.set(0.9, 1.3, 0.9); beacon.rotation.x = Math.PI; beacon.visible = false; scene.add(beacon);
  g.place = at => {
    if (at === 'tree') { let b = null, bd = 1e9; for (const t of g.trees) if (t.st === 'up') { const d = dist(pl.x, pl.z, t.x, t.z); if (d < bd) { bd = d; b = t; } } return b ? {x: b.x, z: b.z, h: 9} : null; }
    if (at === 'beach') { let b = null, bd = 1e9; for (const n of g.npcs || []) if (n.st === 'want') { const d = dist(pl.x, pl.z, n.x, n.z); if (d < bd) { bd = d; b = n; } } return b && sv.cart.held ? {x: b.x, z: b.z, h: 4.4} : sv.cart.built && !sv.cart.held ? {x: cp.x, z: cp.z, h: 4.2} : {x: PL.beach.x, z: PL.beach.z, h: 3}; }
    if (at === 'fish') return sv.rod ? {x: PL.fish.x, z: PL.fish.z, h: 3.5} : g.place('tool');
    if (at === 'pier') return {x: PL.fish.x, z: PL.fish.z, h: 3.5};
    const s = W.stalls.find(s => s.kind === at); if (s) return {x: s.x, z: s.z, h: 6.5};
    if (at === 'bench') return {x: PL.bench.x, z: PL.bench.z + 1, h: 4.5};
    if (at === 'shop' || at === 'house') return {x: PL[at].x, z: PL[at].z + 3, h: sv[at].lvl ? 9 : 4};
    return null;
  };
  function task() { const t = TUT[sv.tut]; if (t) return {text: t.text(sv), sub: t.sub(sv), at: t.at}; const gl = GOALS.find(x => !sv.done[x.id]); if (!gl) return {text: 'You own the beach!', sub: 'Keep selling and have fun.', at: null}; const n = gl.n ? gl.n(sv) : null; return {text: gl.text, sub: (n ? `${Math.min(n[0], n[1])} of ${n[1]}. ` : '') + `Reward ${fmt(gl.pay)}`, at: sv.way === gl.id ? gl.at : null, id: gl.id}; }
  let goalT = 0;
  function updGoals(dt) {
    if ((goalT -= dt) > 0) return; goalT = 0.5;
    while (TUT[sv.tut] && TUT[sv.tut].ok(sv)) { sv.tut++; sfx('yay'); ui.$('task').classList.remove('pop'); void ui.$('task').offsetWidth; ui.$('task').classList.add('pop'); if (sv.tut === TUT.length) { g.addMoney(25, null, false); g.card('Open for business!', 'You built a cart and sold your first ice creams. Here is $25 to help. Now upgrade, unlock flavors, and save up for your own shop.'); } save(); }
    if (sv.tut >= TUT.length) for (const gl of GOALS) if (!sv.done[gl.id] && gl.ok(sv)) { sv.done[gl.id] = 1; if (sv.way === gl.id) sv.way = null; g.addMoney(gl.pay, null, false); sfx('win'); ui.toast(`Goal done: ${gl.text}. +${fmt(gl.pay)}`, true, 3600); g.confetti(pl.x, pl.y + 3, pl.z, 50); save(); break; }
  }
  function updWay() {
    const tk = g.task = task(), w = ui.$('way'), place = sv.way && sv.way.startsWith('place:') ? sv.way.slice(6) : null, at = place || tk.at, tgt = at && !g.modal && !g.serving && !g.fishing ? g.place(at) : null;
    if (place && tgt && dist(pl.x, pl.z, tgt.x, tgt.z) < 6) sv.way = null;
    if (!tgt || dist(pl.x, pl.z, tgt.x, tgt.z) < 5) { w.hidden = true; beacon.visible = false; return; }
    const gy = g.gY(tgt.x, tgt.z) + tgt.h; beacon.visible = true; beacon.position.set(tgt.x, gy + Math.abs(Math.sin(g.t * 3)) * 0.8, tgt.z); beacon.rotation.y = g.t * 2;
    const p = g.project(tgt.x, gy + 1.5, tgt.z), m = 44, top = 150, bot = innerHeight - 190; let x = p.x, y = p.y, rot = 180;
    const on = p.ok && x > m && x < innerWidth - m && y > top && y < bot;
    if (!on) { const a = Math.atan2(tgt.x - pl.x, tgt.z - pl.z) - g.cam.yaw, sx = -Math.sin(a), sy = -Math.cos(a), cx = innerWidth / 2, cy = (top + bot) / 2, k = Math.min((cx - m) / Math.max(1e-3, Math.abs(sx)), ((bot - top) / 2) / Math.max(1e-3, Math.abs(sy))); x = cx + sx * k; y = cy + sy * k; rot = Math.atan2(sx, -sy) * 180 / Math.PI; }
    w.hidden = false; w.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; w.firstElementChild.style.transform = `rotate(${rot.toFixed(0)}deg)`; w.lastElementChild.textContent = Math.round(dist(pl.x, pl.z, tgt.x, tgt.z)) + ' m';
  }

  // ---------- pills on screen ----------
  let hudT = 0;
  function hud(dt) {
    const a = g.act, b = ui.$('bAct'); b.classList.toggle('idle', !a); const lab = a ? a.label : '', ic = a ? a.icon : 'hand';
    ui.setHTML('actI', (ui.IC[ic] || ui.IC.hand).replace(/#43281a/g, '#fff')); ui.setHTML('actT', a && a.sub ? a.sub : lab); b.style.setProperty('--p', a && a.hold ? a.p || 0 : 0); b.classList.toggle('dn', !!(a && a.hold && g.in.act));
    if ((hudT -= dt) > 0) return; hudT = 0.12;
    ui.setPill('money', 'coin', sv.money >= 100000 ? Math.floor(sv.money / 1000) + 'K' : Math.floor(sv.money).toLocaleString('en-US')); ui.setPill('wood', 'log', sv.wood);
    const h = clockOf(sv.tod), hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10, night = isNight(sv.tod);
    ui.setHTML('clock', ui.IC[night ? 'moon' : 'sun'] + `<span class="ck"><small>Day ${sv.day}</small>${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}</span>`);
    const tk = g.task || task(); ui.setHTML('taskT', tk.text); ui.setHTML('taskS', tk.sub);
    const st = ui.$('stock'); st.hidden = !sv.cart.built; if (sv.cart.built) { const tot = stockTotal(sv); ui.setHTML('stock', sv.flav.map(id => `<i class="${sv.stock[id] > 0 ? '' : 'z'}" style="--c:${FL[id].col}">${sv.stock[id] || 0}</i>`).join('') + `<i class="cn ${sv.cones > 0 ? '' : 'z'}">${sv.cones}</i>`); st.classList.toggle('warn', tot === 0 || sv.cones === 0); }
    const bf = []; if (sv.buffs.speed > 0) bf.push(`Fast ${Math.ceil(sv.buffs.speed)}s`); if (sv.buffs.tips > 0) bf.push(`Big tips ${Math.ceil(sv.buffs.tips)}s`); if (sv.buffs.rest && sv.house.lvl) bf.push('Rested'); if (g.streak > 1) bf.push(`Streak x${g.streak}`); ui.setHTML('buffs', bf.map(t => `<span>${t}</span>`).join(''));
    const bc = ui.$('bCart'), bb = ui.$('bBell'); bc.hidden = !sv.cart.built || !sv.cart.held; if (!bc.hidden) ui.setHTML('bCart', ui.IC.cart + '<span>Park</span>'); bb.hidden = !sv.cart.built || dist(pl.x, pl.z, cp.x, cp.z) > 4; bb.classList.toggle('cd', (g.bellCd || 0) > 0);
    ui.setHTML('bGoals', ui.IC.flag + (sv.mis.some(m => !m.done) ? `<span class="dot">${sv.mis.filter(m => !m.done).length}</span>` : ''));
  }

  // ---------- one step of the whole game ----------
  let saveT = 0, tillT = 0, gullT = 20;
  g.sim = dt => {
    g.t += dt; const s = sv;
    if (!g.sleeping) { s.tod += dt / DAY_SECS; if (s.tod >= 1) { s.tod -= 1; newDay(false); } }
    for (const k of ['speed', 'tips']) if (s.buffs[k] > 0) s.buffs[k] = Math.max(0, s.buffs[k] - dt);
    if (g.bellCd > 0) g.bellCd -= dt;
    g.act = findAct(); holdAct(dt); updPlayer(dt); updTrees(dt); updPicks(dt); updateFolk(dt); updateFishing(dt); updGoals(dt);
    if (s.shop.lvl) { const T = SHOP[s.shop.lvl], rate = T.rate / 60 * (1 + 0.06 * (s.flav.length - 3)) * (isNight(s.tod) ? 0.35 : 1), b = {counter: counter()}; if (s.shop.till < T.cap) s.shop.till = Math.min(T.cap, s.shop.till + rate * dt);
      if ((tillT -= dt) <= 0) { tillT = 3.2; if (s.shop.till < T.cap && dist(pl.x, pl.z, PL.shop.x, PL.shop.z) < 45) g.float3(PL.shop.x, pl.y + 5, PL.shop.z, '+' + fmt(Math.max(1, rate * 3.2)), 's'); }
      if (s.shop.till >= 1 && b.counter && dist(pl.x, pl.z, b.counter.x, b.counter.z) < 3.4) { const n = Math.floor(s.shop.till); s.shop.till -= n; g.addMoney(n, {x: b.counter.x, y: pl.y + 2.4, z: b.counter.z}); sfx('cash'); g.burst(b.counter.x, pl.y + 1.6, b.counter.z - 1, ['#ffc531', '#ffe27a'], 14, {spd: 3, up: 5, size: 0.17}); ui.toast(`Collected ${fmt(n)} from your shop.`, true); } }
    if ((gullT -= dt) <= 0) { gullT = 14 + Math.random() * 22; if (!isNight(s.tod)) sfx('gull'); }
    if (cardT > 0 && (cardT -= dt) <= 0) g.closeCard();
    if (pending && !g.serving && !g.fishing && !ui.sheetOpen()) { const c = pending; pending = null; g.card(...c); }
    cart.lightsOn(W.lampsOn);
    if ((saveT += dt) > 8) { saveT = 0; save(); }
  };
  g.frame = dt => { W.setTime(sv.tod, g.t); updCamera(dt); W.update(dt, g.t, camera, pl); updParts(dt); updWay(); hud(dt); };

  initFolk(); initPanels(); initFishing();
  if (!sv.mis.length && sv.cart.built) sv.mis = newMissions(sv);
  // money the shop made while you were away (two hours at most)
  if (sv.shop.lvl) { const T = SHOP[sv.shop.lvl], away = clamp((Date.now() - sv.t) / 1000, 0, 7200), add = Math.min(T.cap - sv.shop.till, T.rate / 60 * away * 0.5); if (add > 5) { sv.shop.till += add; g.welcome = `Your shop made ${fmt(add)} while you were away. Walk by the counter to collect it.`; } }
}
