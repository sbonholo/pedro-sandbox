// Mission 1: The Fallen City. A step-by-step script: triggers, monster waves, cinematics, checkpoints, the ending.
import * as THREE from '../three.js';
import { ARENA } from '../core/config.js';
import { GUNS, GUN_ORDER } from '../actors/weapons.js';
import { sat } from '../core/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), RED = new THREE.Color(1, 0.12, 0.16), BLUE = new THREE.Color(0.2, 0.6, 1), GREENH = new THREE.Color(0.3, 1, 0.5), GOLD = new THREE.Color(1, 0.8, 0.3);
const S = (k, x, z, d = 0, o) => ({ k, x, z, d, o });

// Waves for each encounter. Positions are in metres on the map; d = seconds of delay inside the wave.
const ENC = {
  avenue: { gates: ['g1a', 'g1b'], name: 'Defeat the Shadows', waves: [[S('shadow', -8, 80), S('shadow', 8, 84, 0.5), S('shadow', 0, 98, 1.0)], [S('shadow', -9, 70, 0), S('shadow', 9, 96, 0.4), S('shadow', 3, 62, 0.9), S('shadow', -4, 102, 1.4)]] },
  plaza: { gates: ['g2a', 'g2b'], name: 'Clear the Transit Plaza', waves: [[S('shadow', -20, 150), S('shadow', 20, 146, 0.4), S('shadow', 0, 176, 0.8), S('brute', 12, 180, 1.5)], [S('reaper', -16, 160, 0), S('reaper', 18, 170, 0.8), S('shadow', -24, 132, 1.2), S('shadow', 24, 130, 1.6)], [S('brute', -18, 176, 0), S('reaper', 0, 180, 0.6), S('shadow', 22, 150, 1.0), S('shadow', -22, 152, 1.3)]] },
  portal: { gates: ['g3a', 'g3b'], name: 'Hold against the portal', waves: [[S('shadow', -3, 256, 0), S('shadow', 3, 256, 0.5), S('shadow', 0, 254, 1.0), S('shadow', -5, 252, 1.6)], [S('brute', 0, 255, 0), S('reaper', -8, 256, 0.8, { low: 1 }), S('reaper', 8, 256, 1.4, { low: 1 }), S('brute', 2, 254, 3.2)]] },
  stair: { gates: [], name: 'Break the ambush', waves: [[S('reaper', -10, 322, 0), S('reaper', 10, 326, 0.6), S('shadow', -6, 332, 0.4), S('shadow', 6, 334, 0.9), S('reaper', 0, 338, 1.6)]] },
};
const LINES = {
  intro: [[1.0, 'card', 'VAEL CITY', 'Day 41 of the Fall'], [5.4, 'ORACLE', 'Warden Kael. Yours is the last signal on my board.'], [8.8, 'ORACLE', 'The beam over the old fortress is feeding every portal in the city.'], [12.2, 'KAEL', "Then that's where I'm going."]],
  portal: [[0.3, 'ORACLE', 'There. That is the tear. Everything in this city came through it.'], [3.4, 'KAEL', 'Then I close it.']],
  alpha: [[0.2, 'ORACLE', 'Something is coming through. Something big.']],
  boss: [[0.4, 'KAEL', 'These marks... they are the same as the ones on my blade.'], [4.8, 'card', 'THE COLOSSUS', 'Warden of the Gate']],
  bossDown: [[1.5, 'KAEL', 'Stay down.'], [5.0, 'ORACLE', 'The gate is answering you, Kael. It knows what you carry.']],
  record: [[0.6, 'RECORD', 'Sealed by the Wardens. Let no gate be opened from within.'], [4.6, 'KAEL', "A record. It's showing me something."], [7.6, 'card', 'THE DEVOURER', ''], [9.2, 'RECORD', 'It does not conquer worlds. It eats them. We built the gates to starve it.'], [13.6, 'KAEL', 'Someone opened them from this side.'], [16.6, 'ORACLE', "Kael... the beam. It isn't a weapon. It's a dinner bell."]],
};

export class Mission {
  constructor(game) {
    this.g = game; this.step = 'none'; this.t = 0; this.enc = null; this.cp = 0; this.done = {}; this.cine = null; this.pick = []; this.hint = {}; this.drops = [];
    const geo = new THREE.OctahedronGeometry(0.2, 0);
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; game.gfx.scene.add(m); this.pick.push({ m, on: false, kind: 'hp', pos: V(), vy: 0, t: 0 }); }
  }
  get L() { return this.g.level; }

  // ------------------------------------------------------------ flow
  begin(cp) {
    const g = this.g, L = this.L; this.reset(); this.cp = Math.max(0, cp); this.done = {};
    for (const c of L.caches) { c.open = false; }
    L.portal.open = 1; L.portal.disc.material.uniforms.uOpen.value = 1; L.portal.src.on = true; L.portal.glow.visible = true; L.portalCol.on = true;
    L.doors.open = 0; L.doors.col.on = true; L.energyBridge.on = false; for (const w of L.northWalls) w.on = true; L.relic.lit = 0;
    for (const p of L.pillars) { p.alive = true; p.intact.visible = true; p.broken.visible = false; p.col.rad = 1.55; p.col.top = 1e9; }
    if (cp < 0) { this.alphaReached = false; g.player.place(V(0, 0, 0), 0); this.playIntro(); return; }
    const order = ['avenue', 'toPlaza', 'toPortal', 'toBridge', 'toArena', 'toGate'], pos = [L.checkpoints[0], L.checkpoints[2], L.checkpoints[3], L.checkpoints[4], L.checkpoints[5], V(0, ARENA.y, ARENA.z + 10)];
    const D = [[], ['avenue'], ['plaza', 'cacheHint'], ['portal', 'portalCine', 'grow'], ['stair', 'stairTalk', 'cp4'], ['boss']];
    for (let i = 0; i <= this.cp; i++) for (const k of D[i]) this.done[k] = true;
    if (this.cp >= 3) this.closePortal(true); if (this.cp >= 5) this.openGate(true);
    g.player.place(pos[this.cp], 0); g.cam.snapBehind(0); this.go(order[this.cp]); g.hud.cine(false); g.player.control = true;
    // fell to the Alpha: come back at the fight itself, not at the waves before it
    if (this.cp === 2 && this.alphaReached) { for (const k of ['portal', 'portalCine', 'grow']) this.done[k] = true; g.player.place(V(0, 0, 232), 0); g.cam.snapBehind(0); this.startAlpha(true); } else this.alphaReached = false;
  }
  reset() { const g = this.g; g.monsters.clear(); g.combat.clearShots(); if (g.boss.active) { g.boss.clearWarns(); g.boss.rainEnd(); g.boss.beam.visible = false; g.boss.active = false; g.boss.alive = false; g.boss.group.visible = false; g.combat.remove(g.boss); } this.enc = null; this.cine = null; for (const k in this.L.gates) this.L.setGate(k, false); for (const p of this.pick) { p.on = false; p.m.visible = false; } g.hud.boss(null); g.cam.boss = null; g.audio.setIntensity(0); }
  go(step) {
    const g = this.g, h = g.hud; this.step = step; this.t = 0;
    const O = { avenue: ['Follow the Avenue of Dawn towards the beam', V(0, 1, 60)], toPlaza: ['Reach the Transit Plaza', V(0, 1, 132)], toPortal: ['Follow the red glow to its source', V(0, 1, 224)], toBridge: ['Climb to the ancient fortress', V(0, 7, 352)], toArena: ['Cross the causeway', V(0, 7, 385)], toGate: ['Enter the fortress', V(0, 7.5, 496.4)] }[step];
    if (O) { h.objective(O[0]); h.waypoint(O[1]); g.audio.play('objective'); }
  }
  checkpoint(i) { const g = this.g; this.cp = i; g.data.mission.cp = i; g.save(); g.hud.toast('Checkpoint reached'); g.player.heal(g.player.maxHp * 0.35); g.player.addAmmo(0.34); }
  say(who, text, dur) { this.g.hud.say(who, text, dur || Math.max(2.6, text.length * 0.058)); }

  // A scripted shot sequence with timed lines. Control returns when it ends (or is skipped).
  play(name, keys, onEnd, opt = {}) {
    const g = this.g; g.player.control = false; g.input.clear(); g.hud.cine(true, !opt.noSkip); g.player.vel.set(0, 0, 0);
    this.cine = { name, t: 0, lines: (LINES[name] || []).slice(), end: keys[keys.length - 1].t, onEnd, done: false };
    g.cam.play(keys, null);
  }
  endCine() { const c = this.cine; if (!c || c.done) return; c.done = true; this.cine = null; const g = this.g; g.hud.cine(false); g.hud.clearSay(); g.player.control = true; g.cam.follow(0.7); if (c.onEnd) c.onEnd(); }
  skip() { if (this.cine) this.endCine(); }

  playIntro() {
    const g = this.g; g.player.yaw = 0; g.audio.setIntensity(0);
    this.play('intro', [{ t: 0, p: [-30, 46, -70], l: [0, 20, 200], fov: 50 }, { t: 5.2, p: [-9, 9, -26], l: [0, 6, 120], fov: 46 }, { t: 9.0, p: [3.4, 1.9, 5.4], l: [0, 1.5, 0], fov: 38 }, { t: 12.4, p: [1.7, 1.7, 3.7], l: [0, 1.56, 0], fov: 33 }, { t: 15.2, p: [0.5, 2.4, -5.2], l: [0, 2.2, 30], fov: 56 }],
      () => { g.cam.snapBehind(0); g.hud.title('THE FALLEN CITY', 'Mission 1', 4.5); this.go('avenue'); this.tutorial(0); g.data.mission.seenIntro = true; g.data.mission.cp = 0; g.save(); });
  }
  tutorial(i) {
    const g = this.g, t = g.input.touch, T = [
      t ? 'Drag on the left to move. Drag on the right to look around.' : 'Move with W A S D. Click the view, then move the mouse to look.',
      t ? 'Tap DODGE to roll through attacks. Keep running and Kael breaks into a sprint.' : 'Tap Shift to roll through attacks. Keep running and Kael breaks into a sprint. Space jumps.',
      t ? 'Tap ATTACK up to five times for a full combo. Hold HEAVY to charge a breaker.' : 'Left click up to five times for a full combo. Hold right click to charge a breaker.',
    ];
    if (i < T.length) { g.hud.toast(T[i], 6200); this.tutT = 7; this.tutI = i + 1; } else this.tutT = 0;
  }

  startEnc(id) { const e = ENC[id], g = this.g; this.enc = { id, def: e, wave: -1, q: [], live: [], t: 0, total: e.waves.reduce((n, w) => n + w.length, 0), killed: 0 }; for (const k of e.gates) this.L.setGate(k, true); if (e.gates.length) g.audio.play('gate', g.player.pos); g.hud.objective(e.name, '0 / ' + this.enc.total); g.hud.waypoint(null); g.audio.setIntensity(1); g.audio.sting('start'); this.nextWave(); }
  nextWave() { const e = this.enc; e.wave++; e.t = 0; e.q = e.def.waves[e.wave].map((s) => Object.assign({}, s)); }
  spawn(s) { const g = this.g, W = this.L.W, y = W.groundY(s.x, s.z); const m = g.monsters.spawn(s.k, V(s.x, y, s.z), Math.atan2(g.player.pos.x - s.x, g.player.pos.z - s.z), s.o || {}); return m; }

  // ------------------------------------------------------------ set pieces
  closePortal(instant) {
    const L = this.L, g = this.g, p = L.portal; L.portalCol.on = false; p.src.on = false; p.glow.visible = false;
    if (instant) { p.open = 0; p.disc.material.uniforms.uOpen.value = 0.0001; p.disc.visible = false; return; }
    p.closing = 2.2; g.audio.play('ult', L.portalPos); g.shake(0.6, g.player.pos);
  }
  openGate(instant) { const L = this.L; L.energyBridge.on = true; for (const w of L.northWalls) w.on = false; L.doors.col.on = false; if (instant) L.doors.open = 1; else { this.doorT = 0.001; this.g.audio.play('door', V(0, ARENA.y, 466)); } }
  bossStart(quick) {
    const g = this.g, b = g.boss; this.enc = null; g.monsters.clear(); this.L.setGate('g5', true); b.enter(); g.cam.boss = b; g.audio.setIntensity(3); g.audio.sting('phase'); g.hud.objective('Bring down the Colossus'); g.hud.waypoint(null);
    if (quick) { b.st = 4.4; b.drop = b.dropT = 0; for (let i = 0; i < 2; i++) { b.hand[i].cur.copy(b.rest(i)); b.hand[i].t = 1; } b.entered = [true, true, false, true, true]; g.hud.boss(b, 'THE COLOSSUS'); return; }
    const p = g.player.pos;
    this.play('boss', [{ t: 0, p: [-7, ARENA.y + 1.7, 399], l: [0, ARENA.y + 2.5, 431], fov: 50 }, { t: 2.6, p: [6, ARENA.y + 1.4, 406], l: [0, ARENA.y + 5, 433], fov: 46 }, { t: 4.8, p: [0, ARENA.y + 1.6, 396], l: [0, ARENA.y + 17, 437], fov: 58 }, { t: 7.4, p: [0, ARENA.y + 2.2, p.z - 5], l: [0, ARENA.y + 15, 437], fov: 60 }],
      () => { g.hud.boss(b, 'THE COLOSSUS'); if (b.state === 'enter' && b.st < 7.2) { b.st = Math.max(b.st, 6.9); b.drop = b.dropT = 0; for (let i = 0; i < 2; i++) { b.hand[i].cur.copy(b.rest(i)); b.hand[i].t = 1; } } g.cam.yaw = 0; g.cam.pitch = -0.05; }, {});
  }

  // ------------------------------------------------------------ frame
  update(dt, rdt) {
    const g = this.g, pl = g.player, L = this.L, z = pl.pos.z; this.t += dt;
    if (this.cine) { const c = this.cine; c.t += rdt; while (c.lines.length && c.lines[0][0] <= c.t) { const l = c.lines.shift(); if (l[1] === 'card') g.hud.title(l[2], l[3], 3.4); else this.say(l[1], l[2]); } if (c.t >= c.end + 0.05) this.endCine(); }
    if (this.tutT > 0 && !this.cine && !this.enc) { this.tutT -= dt; if (this.tutT <= 0) this.tutorial(this.tutI); }
    // waves
    const e = this.enc;
    if (e) {
      e.t += dt; for (let i = e.q.length - 1; i >= 0; i--) if (e.q[i].d <= e.t) { e.live.push(this.spawn(e.q[i])); e.q.splice(i, 1); }
      let alive = 0; for (const m of e.live) if (m.alive) alive++;
      const killed = e.live.length - alive + (e.killedPrev || 0); if (killed !== e.killed) { e.killed = killed; g.hud.objective(e.def.name, killed + ' / ' + e.total); }
      if (!e.q.length && alive === 0 && e.t > 0.5) { if (e.wave < e.def.waves.length - 1) { e.killedPrev = killed; e.live = []; this.nextWave(); this.onWave(e.id, e.wave); } else { const id = e.id; this.enc = null; for (const k of e.def.gates) L.setGate(k, false); g.audio.setIntensity(0); g.audio.sting('clear'); this.onClear(id); } }
    }
    // story steps (each trigger fires once)
    const once = (k) => { if (this.done[k]) return false; this.done[k] = true; return true; };
    if (!this.cine && !pl.dead) {
      if (this.step === 'avenue' && z > 54 && once('avenue')) { this.startEnc('avenue'); this.say('ORACLE', 'Movement all around you. Shadows. Fast, and they hunt in packs.'); }
      if (this.step === 'toPlaza') { if (z > 112 && once('cacheHint')) this.say('ORACLE', 'A Warden supply cache, just ahead. Take what it holds.'); if (z > 130 && once('plaza')) { this.startEnc('plaza'); this.say('ORACLE', 'Brute. Its plates turn light cuts aside. Hit it hard, or from behind.'); } }
      if (this.step === 'toPortal') {
        if (z > 201 && once('grow')) this.say('KAEL', 'The ground is... growing.');
        if (z > 219 && once('portalCine')) { const p = pl.pos; this.play('portal', [{ t: 0, p: [p.x + 2.2, 2.0, p.z - 4.5], l: [0, 5.5, 262], fov: 52 }, { t: 3.6, p: [1.5, 3.2, 238], l: [0, 5.8, 262], fov: 40 }, { t: 5.6, p: [0.5, 3.0, 240], l: [0, 5.8, 262], fov: 38 }], () => { this.startEnc('portal'); }); }
      }
      if (this.step === 'toBridge') { if (z > 300 && once('stairTalk')) { this.say('KAEL', 'This stair is older than the city.'); this.sayLater = [3.6, 'ORACLE', 'My records end at the fortress wall. Whoever built it did not want to be remembered.']; } if (z > 316 && once('stair')) this.startEnc('stair'); if (z > 346 && once('cp4')) { this.checkpoint(4); this.go('toArena'); } }
      if (this.step === 'toArena' && z > 372 && Math.hypot(pl.pos.x, z - ARENA.z) < 27 && once('boss')) { this.step = 'boss'; this.bossStart(!!this.seenBoss); this.seenBoss = true; }
      if (this.step === 'toGate') {
        const r = L.relic.pos, d = Math.hypot(pl.pos.x - r.x, pl.pos.z - r.z); g.hud.prompt(d < 6.5 && !this.done.record ? 'Examine the record' : null);
        if (z > 470 && once('hall')) this.say('KAEL', 'Nobody has stood in here for a very long time.');
      }
    }
    if (this.sayLater) { this.sayLater[0] -= dt; if (this.sayLater[0] <= 0) { this.say(this.sayLater[1], this.sayLater[2]); this.sayLater = null; } }
    if (this.step === 'boss' && g.boss.alive && !this.cine) { this.supplyT = (this.supplyT || 22) - dt; if (this.supplyT <= 0) { this.supplyT = 26; const a = Math.random() * 6.283; this.drop(V(Math.sin(a) * 18, ARENA.y, ARENA.z - 8 + Math.cos(a) * 14), 'ammo', true); this.drop(V(Math.sin(a + 2) * 16, ARENA.y, ARENA.z - 8 + Math.cos(a + 2) * 12), 'hp', true); } }
    // caches open when Kael reaches them
    for (const c of L.caches) if (!c.open && c.pos.distanceTo(pl.pos) < 2.5 && !pl.dead) this.openCache(c);
    // portal collapse and the fortress doors
    const p = L.portal; if (p.closing > 0) { p.closing -= dt; const k = sat(p.closing / 2.2); p.disc.material.uniforms.uOpen.value = Math.max(0.0001, k * k); if (Math.random() < dt * 40) g.fx.motes(_a.copy(L.portalPos).setY(5.6), 2, RED, 4 * k + 0.5, -2, 0.6); if (p.closing <= 0) { p.disc.visible = false; g.fx.explosion(_a.copy(L.portalPos).setY(5.6), 3, RED); g.flash(0.5); g.audio.play('boom', L.portalPos); } }
    if (this.doorT > 0) { this.doorT += dt / 4.5; L.doors.open = Math.min(1, this.doorT); if (this.doorT >= 1) this.doorT = 0; }
    if (L.arenaSigil) L.arenaSigil.material.color.setRGB(0.2, 0.55, 1).multiplyScalar(this.step === 'boss' || this.step === 'toGate' ? 1.1 + 0.3 * Math.sin(this.t * 2) : 0.5);
    // pickups
    for (const k of this.pick) {
      if (!k.on) continue; k.t += dt; k.m.rotation.y += dt * 3; const d = k.pos.distanceTo(_a.copy(pl.pos).setY(pl.pos.y + 0.8));
      if (d < 5 && !pl.dead) k.pos.lerp(_a, Math.min(1, dt * (9 - d))); else { k.vy -= 14 * dt; k.pos.y += k.vy * dt; const gy = L.W.groundY(k.pos.x, k.pos.z) + 0.5; if (k.pos.y < gy) { k.pos.y = gy; k.vy = 0; } }
      k.m.position.copy(k.pos); k.m.position.y += Math.sin(k.t * 3) * 0.08;
      if (d < 1.1 && !pl.dead) { k.on = false; k.m.visible = false; if (k.kind === 'hp') pl.heal(pl.maxHp * (k.big ? 0.3 : 0.14)); else if (k.kind === 'ammo') pl.addAmmo(k.big ? 0.3 : 0.16); else pl.energy = Math.min(pl.maxEnergy, pl.energy + 25); g.audio.play('pickup', pl.pos); g.fx.motes(_a, 6, k.m.material.color, 0.3, 1.5, 0.5); } else if (k.t > 40) { k.on = false; k.m.visible = false; }
    }
  }
  drop(pos, kind, big) { const k = this.pick.find((x) => !x.on); if (!k) return; k.on = true; k.kind = kind; k.big = !!big; k.pos.copy(pos); k.pos.y += 1; k.vy = 4; k.t = 0; k.m.visible = true; k.m.scale.setScalar(big ? 1.6 : 1); k.m.material.color.copy(kind === 'hp' ? GREENH : kind === 'ammo' ? GOLD : BLUE).multiplyScalar(2.4); }
  openCache(c) {
    const g = this.g; c.open = true; g.audio.play('cache', c.pos); g.fx.motes(_a.copy(c.pos).setY(c.pos.y + 1), 20, BLUE, 0.6, 2.4, 1); g.fx.ring(c.pos, 0.3, 3, 0.5, BLUE); g.player.addAmmo(1);
    if (g.prog.unlockGun(c.id)) { g.prog.addShards(30); g.hud.unlock(GUNS[c.id].name, GUNS[c.id].role, c.id); g.player.ammo[c.id] = { mag: g.player.gunMag(c.id), res: GUNS[c.id].reserve }; g.player.setGun(c.id); const n = GUN_ORDER.indexOf(c.id) + 2; g.hud.toast(g.input.touch ? 'Tap the weapon button to change weapons.' : 'Press ' + n + ' for the ' + GUNS[c.id].short + ', 1 for the sword, Tab to swap.', 6000); } else g.hud.toast('Ammunition restored.');
    g.hud.weapon(); g.save();
  }
  onWave(id, w) {
    if (id === 'plaza' && w === 1) { this.say('ORACLE', this.g.input.touch ? 'Sky Reapers overhead. Switch to your rifle and bring them down.' : 'Sky Reapers overhead. Switch to your rifle (Tab) and bring them down.'); }
    if (id === 'avenue' && w === 1) this.g.hud.toast(this.g.input.touch ? 'Dodge just before a hit lands for a PERFECT DODGE, then attack.' : 'Dodge just before a hit lands for a PERFECT DODGE, then attack to riposte.', 6000);
    if (id === 'portal' && w === 1) this.say('KAEL', 'More of them. Keep coming, then.');
  }
  onClear(id) {
    const g = this.g;
    if (id === 'avenue') { this.say('KAEL', 'They die like anything else.'); this.checkpoint(1); this.go('toPlaza'); } else if (id === 'plaza') { this.checkpoint(2); this.go('toPortal'); this.say('ORACLE', 'Plaza is clear. The red glow to the north. That is where they come from.'); } else if (id === 'portal') {
      // a breather, then the Alpha steps through
      const p = g.player.pos; this.drop(V(p.x - 1.5, p.y, p.z - 1), 'hp', true); this.drop(V(p.x + 1.5, p.y, p.z - 1), 'ammo', true);
      this.startAlpha(false);
    } else if (id === 'stair') { this.say('ORACLE', 'The causeway is open. Supplies on the left as you cross.'); if (this.step === 'toBridge' || this.step === 'toArena') this.go(this.step); }
  }
  // The Alpha Brute arrives. quick = a retry: straight to the fight, without the waves or the camera shot.
  startAlpha(quick) {
    const g = this.g, ready = () => { g.audio.setIntensity(2); g.audio.sting('phase'); g.hud.objective('Defeat the Alpha Brute'); g.hud.waypoint(null); };
    if (quick) ready(); else this.play('alpha', [{ t: 0, p: [7, 2.4, 243], l: [0, 4, 261], fov: 50 }, { t: 3.0, p: [4.5, 1.7, 247], l: [0, 4.6, 258], fov: 44 }], ready);
    const a = g.monsters.spawn('alpha', V(0, 0, 258.5), Math.PI); this.alphaM = a; g.hud.boss(a, 'ALPHA BRUTE'); this.L.setGate('g3a', true); this.L.setGate('g3b', true); this.step = 'alpha'; this.alphaReached = true;
  }
  // Called for every monster defeated.
  onKill(e) {
    const g = this.g, c = g.prog; c.count('kills'); g.stats.kills++; if (e.kind === 'reaper') c.count('reaper');
    c.addShards(e.shards || 0); c.addXp((e.xp || 0) * (e.elite ? 1.5 : 1));
    if (!e.isBoss) { const r = Math.random(); if (g.player.hp < g.player.maxHp * 0.6 && r < 0.4 || r < 0.14) this.drop(e.pos, 'hp'); else if (r < 0.5) this.drop(e.pos, 'ammo'); else if (r < 0.7) this.drop(e.pos, 'en'); }
    if (e.kind === 'alpha' && this.step === 'alpha') {
      c.count('alpha'); g.hud.boss(null); g.slowmo(1.2, 0.3); g.audio.setIntensity(0); g.audio.sting('clear'); this.L.setGate('g3a', false); this.L.setGate('g3b', false); this.closePortal(false);
      if (c.unlockGun('cannon')) { g.hud.unlock(GUNS.cannon.name, 'Torn from the Alpha. ' + GUNS.cannon.role, 'cannon'); g.player.ammo.cannon = { mag: g.player.gunMag('cannon'), res: GUNS.cannon.reserve }; }
      this.say('ORACLE', 'The tear is closing. Kael, the beam is still burning. The fortress. Go.'); this.checkpoint(3); this.go('toBridge');
    }
  }
  bossDown() {
    const g = this.g, pl = g.player, c = g.prog; c.count('colossus'); g.hud.boss(null); g.cam.boss = null; g.slowmo(2.0, 0.25); g.audio.setIntensity(0); g.audio.sting('clear'); g.monsters.clear(); this.L.setGate('g5', false); pl.noDmg = 12; g.stats.bossDone = true;
    c.addXp(500); c.addShards(200);
    this.play('bossDown', [{ t: 0, p: [pl.pos.x - 7, ARENA.y + 2.4, pl.pos.z - 7], l: [0, ARENA.y + 15, 437], fov: 56 }, { t: 3.4, p: [-15, ARENA.y + 6, 408], l: [0, ARENA.y + 9, 438], fov: 50 }, { t: 6.4, p: [pl.pos.x + 2.4, ARENA.y + 1.3, pl.pos.z + 4.2], l: [pl.pos.x, ARENA.y + 1.6, pl.pos.z], fov: 40 }, { t: 9.4, p: [pl.pos.x + 1.6, ARENA.y + 1.5, pl.pos.z + 3.4], l: [pl.pos.x, ARENA.y + 1.7, pl.pos.z], fov: 36 }],
      () => { pl.setState('move'); this.openGate(false); this.checkpoint(5); this.go('toGate'); }, { noSkip: true });
    pl.yaw = 0; pl.pose('victory', 9);
  }
  bossSummon(ph) { const n = ph >= 3 ? 5 : 3; for (let i = 0; i < n; i++) { const a = -1.2 + i * (2.4 / (n - 1)) + Math.PI, r = 26; const x = Math.sin(a) * r, z = ARENA.z + Math.cos(a) * r * 0.9; this.spawn(S(ph >= 3 && i % 2 ? 'reaper' : 'shadow', x, z)); } this.say('ORACLE', 'It is opening tears of its own. Watch your back.'); }
  interact() {
    const g = this.g, pl = g.player, L = this.L;
    if (this.step === 'toGate' && !this.done.record && Math.hypot(pl.pos.x - L.relic.pos.x, pl.pos.z - L.relic.pos.z) < 6.5) {
      this.done.record = true; g.hud.prompt(null); L.relic.lit = 1; g.audio.play('ult', L.relic.pos, 0.6); const z = L.relic.pos.z;
      this.play('record', [{ t: 0, p: [4.5, ARENA.y + 2, z - 12], l: [0, ARENA.y + 4, z], fov: 48 }, { t: 5, p: [0.5, ARENA.y + 1.8, z - 14], l: [0, ARENA.y + 9, z + 0.5], fov: 50 }, { t: 12, p: [-3.5, ARENA.y + 2.2, z - 9], l: [0, ARENA.y + 9.5, z + 0.5], fov: 44 }, { t: 20.5, p: [-1.5, ARENA.y + 1.7, z - 11], l: [0, ARENA.y + 9.5, z + 0.5], fov: 38 }], () => this.complete());
    }
  }
  complete() {
    const g = this.g, s = g.stats, c = g.prog; g.player.control = false; this.step = 'done';
    const score = Math.round(Math.min(100, Math.max(0, 100 - s.deaths * 12 - Math.min(30, s.taken / 28) - Math.max(0, (s.time - 840) / 30) + Math.min(10, g.combat.maxCombo / 6))));
    const rank = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 50 ? 'B' : 'C', shards = { S: 160, A: 120, B: 90, C: 60 }[rank], xp = 320 + { S: 200, A: 120, B: 60, C: 0 }[rank];
    if (rank === 'S') c.count('rankS'); c.addShards(shards); c.addXp(xp); c.check();
    const m = g.data.mission; m.done = true; m.runs++; m.cp = -1; if (!m.best || score > m.best.score) m.best = { score, rank, time: Math.round(s.time) };
    g.save(); g.hud.results({ rank, score, time: s.time, kills: s.kills, combo: g.combat.maxCombo, taken: Math.round(s.taken), deaths: s.deaths, shards, xp });
  }
}
