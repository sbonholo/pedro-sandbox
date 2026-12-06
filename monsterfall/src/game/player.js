// The player controller: movement, the sword combo system, firearms, abilities, taking damage.
import * as THREE from '../three.js';
import { PLAYER, COLORS } from '../core/config.js';
import { SWINGS, COMBO, swingU } from '../actors/hero.js';
import { GUNS, GUN_ORDER } from '../actors/weapons.js';
import { clamp, lerp, angDamp, wrapPi, sat, smooth } from '../core/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V(), _c = V(), _d = V(), _md = V(), UP = V(0, 1, 0);
export const ABIL = {
  dash: { name: 'Dash', key: 'Q', cost: 14, cd: 3.2, desc: 'A burst of speed that passes through monsters and cuts them.' },
  blast: { name: 'Energy Blast', key: 'E', cost: 24, cd: 6, desc: 'A bolt of raw energy that bursts on impact.' },
  wave: { name: 'Energy Wave', key: 'F', cost: 34, cd: 10, desc: 'A crescent of energy that crosses the battlefield through everything.' },
  shield: { name: 'Energy Shield', key: 'Z', cost: 30, cd: 14, desc: 'Five seconds in which nothing can hurt you.' },
  ult: { name: 'Ultimate Form', key: 'X', cost: 0, cd: 0, desc: 'Fill the meter in battle, then become unstoppable for a short time.' },
};

export class Player {
  constructor(game) {
    this.g = game; this.hero = game.hero; this.pos = V(); this.vel = V(); this.yaw = 0; this.grounded = true; this.airT = 0;
    this.state = 'move'; this.st = 0; this.dead = false; this.control = true;
    this.anim = { speed: 0, moveX: 0, moveZ: 1, grounded: true, onGround: true, vy: 0, act: null, actT: 0, swing: null, aim: 0, aimPitch: 0, turn: 0, groundY: 0, shield: false, cast: null, firing: false, crouch: 0, lookYaw: 0, lookPitch: 0 };
    this.stance = 'sword'; this.gunId = 'rifle'; this.ammo = {}; this.cd = { dash: 0, blast: 0, wave: 0, shield: 0 };
    this.buf = null; this.bufT = 0; this.step = 0; this.chainT = 0; this.counterT = 0; this.chargeT = -1; this.swing = null; this.hits = new Set(); this.uPrev = 0; this.fired = false; this.lunge = V();
    this.iframes = 0; this.perfect = false; this.shieldT = 0; this.ultT = 0; this.ult = 0; this.sprint = false; this.aim = 0; this.fireT = 0; this.reloadT = 0; this.spread = 0; this.target = null; this.lock = null;
    this.dodgeDir = V(); this.coyote = 0; this.finisher = null; this.castFired = false; this.noDmg = 0;
    this.sprintKey = false; this.sprintAuto = false; this.runT = 0; this.jumpBuf = 0; this.jumping = false; this.realSp = 0; this.last = V();
    // the height of the ground under a foot: the street, a kerb or the ramp near him; his own level when he stands on something or at a drop
    this.anim.ground = (x, z) => { const W = this.g.level.W, y = this.pos.y; if (Math.abs(W.groundY(this.pos.x, this.pos.z) - y) > 0.06) return y; const h = W.groundY(x, z); return Math.abs(h - y) > 0.34 ? y : h; };
    this.hero.gait.onStep = (i, v, F) => this.footfall(i, v, F);
    this.refresh(true);
  }
  // Pull numbers from the progression (level and upgrades).
  refresh(full) {
    const s = this.g.prog.stats(); this.maxHp = s.hp; this.maxEnergy = s.energy; this.swordDmg = s.sword; this.regen = s.regen; this.armor = s.armor; this.S = s;
    if (full) { this.hp = this.maxHp; this.energy = this.maxEnergy; for (const id of GUN_ORDER) this.ammo[id] = { mag: s.mag(id), res: GUNS[id].reserve }; }
  }
  gunMag(id) { return this.S.mag(id); }
  place(p, yaw = 0) { this.pos.copy(p); this.last.copy(p); this.vel.set(0, 0, 0); this.sprintAuto = this.sprintKey = this.sprint = false; this.runT = 0; this.yaw = yaw; this.state = 'move'; this.st = 0; this.swing = null; this.dead = false; this.grounded = true; this.sync(0); this.hero.teleported(); }
  setState(s) { this.state = s; this.st = 0; }
  busy() { return this.state !== 'move'; }
  gainUlt(v) { if (this.ultT <= 0) this.ult = Math.min(100, this.ult + v); }
  spend(c) { if (this.energy < c) { this.g.hud.flashEnergy(); this.g.audio.play('deny'); return false; } this.energy -= c; return true; }

  setStance(st) { if (st === this.stance) return; if (st === 'gun' && !this.g.prog.unlocked(this.gunId)) return; this.stance = st; this.hero.setStance(st); this.hero.setGun(this.gunId); this.g.audio.play('swap'); this.reloadT = 0; this.g.hud.weapon(); }
  setGun(id) { if (!this.g.prog.unlocked(id)) return false; this.gunId = id; this.hero.setGun(id); this.reloadT = 0; if (this.stance !== 'gun') this.setStance('gun'); else { this.g.audio.play('swap'); this.g.hud.weapon(); } return true; }

  // ------------------------------------------------------------ attacks
  startSwing(key, opts = {}) {
    const d = SWINGS[key], g = this.g; this.swing = d; this.swingKey = key; this.sprintAuto = false; this.runT = 0; this.setState('atk'); this.hits.clear(); this.uPrev = -1; this.fired = false; this.swingOpts = opts;
    this.speedK = (this.ultT > 0 ? 1.22 : 1) * (opts.fast || 1);
    // face and close in on the nearest monster in the direction pushed
    const inp = this.inputDir(_a); const dir = inp ? _a : _b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const t = opts.target || g.combat.nearest(this.pos, dir, key === 'counter' ? 9 : 6.5, 0.2); let travel = d.lunge * (inp ? 1 : 0.55);
    if (t) { _c.subVectors(t.pos, this.pos).setY(0); const dist = _c.length(); this.yaw = Math.atan2(_c.x, _c.z); travel = clamp(dist - t.radius - 1.55, 0, d.lunge * 1.5); this.target = t; } else if (inp) this.yaw = Math.atan2(_a.x, _a.z);
    this.lunge.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(travel / Math.max(0.08, d.wind * 0.6 + d.act));
    if (d.hop && this.grounded) { this.vel.y = d.hop; this.grounded = false; }
    g.audio.play(d.heavy ? 'swingHeavy' : 'swing', this.pos, 1, 0.92 + this.step * 0.04);
  }
  inputDir(out) {
    const i = this.g.input, m = Math.hypot(i.move.x, i.move.y); if (m < 0.2 || !this.control) return null;
    const cy = this.g.cam.yaw, fx = Math.sin(cy), fz = Math.cos(cy);
    return out.set(fx * i.move.y - fz * i.move.x, 0, fz * i.move.y + fx * i.move.x).normalize();
  }

  // ------------------------------------------------------------ guns
  aimDir(out, from) {
    const g = this.g, cam = g.gfx.camera; cam.getWorldDirection(_c);
    let far = g.level.W.sweep(cam.position.x, cam.position.y, cam.position.z, cam.position.x + _c.x * 140, cam.position.y + _c.y * 140, cam.position.z + _c.z * 140, 0.02, 0.6) * 140;
    // shots converge on whatever is under the crosshair, monster or wall
    for (const e of g.combat.enemies) { if (!e.alive) continue; for (const s of e.spheres) { _d.subVectors(s.p, cam.position); const t = _d.dot(_c); if (t < 2 || t > far) continue; if (_d.lengthSq() - t * t < s.r * s.r) far = t; } }
    _d.copy(cam.position).addScaledVector(_c, Math.max(far, 6));
    out.subVectors(_d, from).normalize();
    if (g.input.touch || g.input.usedPad || g.settings.assist) { const as = g.combat.assist(from, out, g.input.touch ? 0.30 : 0.10); if (as) out.copy(as); }
    return out;
  }
  fireGun() {
    const g = this.g, d = GUNS[this.gunId], am = this.ammo[this.gunId];
    if (this.reloadT > 0 || this.fireT > 0) return;
    if (am.mag <= 0) { if (am.res > 0) this.reload(); else if (!this.dryT || this.dryT <= 0) { g.audio.play('dry'); g.hud.toast('Out of ammo. Find a supply cache, or use the sword.'); this.dryT = 1.2; } return; }
    this.fireT = 1 / (d.rate * (this.ultT > 0 ? 1.15 : 1)); am.mag--;
    this.hero.group.updateMatrixWorld(true); const mz = this.hero.muzzle(_a); this.aimDir(_b, mz);
    const sp = d.spread + this.spread * (1 - this.aim * 0.6); _b.x += (Math.random() - 0.5) * sp * 2; _b.y += (Math.random() - 0.5) * sp * 2; _b.z += (Math.random() - 0.5) * sp * 2; _b.normalize();
    this.spread = Math.min(0.06, this.spread + d.bloom);
    const dmg = d.dmg * this.S.gun(this.gunId) * (this.ultT > 0 ? 1.4 : 1), col = new THREE.Color(d.color[0], d.color[1], d.color[2]);
    if (d.speed === 0) {
      const end = g.combat.ray(mz, _b, 160, dmg, { weak: d.weak, pierce: 2, colorObj: col });
      const n = 14; for (let i = 0; i < n; i++) { _c.lerpVectors(mz, end, i / n); g.fx.p(_c.x, _c.y, _c.z, 0, 0, 0, 0.22 + i * 0.012, 0.16, 0.02, col.r * 2.5, col.g * 2.5, col.b * 2.5, 1); }
      g.fx.flash(end, 0.8, col);
    } else g.combat.fire(mz, _b, { kind: this.gunId === 'cannon' ? 'orb' : this.gunId === 'launcher' ? 'shell' : 'bolt', owner: 'p', dmg, speed: d.speed, color: d.color, radius: d.radius, gravity: d.gravity, pierce: d.pierce, size: d.size, light: d.radius ? 40 : 0, hitR: d.radius ? 0.3 : 0.14, life: d.gravity ? 5 : 2.2 });
    g.fx.flash(mz, 0.35 + d.recoil * 0.25, col, 0.07); g.fx.light(mz, col, 30 + d.recoil * 40, 7, 0.07); g.fx.sparks(mz, _b, 3, col, 6, 0.4, 2);
    this.hero.recoil(0.012 + d.recoil * 0.022); g.cam.kick(d.recoil); g.audio.play('gun_' + this.gunId, this.pos); this.anim.firing = true; this.firingT = 0.25;
    g.stats.shots++; g.hud.weapon();
    if (am.mag <= 0 && am.res > 0) this.reload();
  }
  reload() { const d = GUNS[this.gunId], am = this.ammo[this.gunId], cap = this.gunMag(this.gunId); if (this.reloadT > 0 || am.mag >= cap || am.res <= 0) return; this.reloadT = d.reload; this.reloadDur = d.reload; this.g.audio.play('reload', this.pos); }
  addAmmo(frac = 0.5) { for (const id of GUN_ORDER) { const am = this.ammo[id]; am.res = Math.min(GUNS[id].reserve, am.res + Math.ceil(GUNS[id].reserve * frac)); } this.g.hud.weapon(); }

  // ------------------------------------------------------------ abilities
  ability(id) {
    const g = this.g, a = ABIL[id], lv = g.prog.abil(id);
    if (id === 'ult') { if (this.ult < 100 || this.ultT > 0) { g.audio.play('deny'); return; } this.ult = 0; this.ultT = this.ultMax = 12 + lv * 2; this.setState('cast'); this.cast = 'ult'; this.castDur = 0.95; this.castFired = false; this.iframes = 1.2; g.audio.play('ult', this.pos); g.onUltimate(); return; }
    if (this.cd[id] > 0) { g.audio.play('deny'); return; }
    if (!this.spend(a.cost)) return;
    this.cd[id] = a.cd * (1 - 0.1 * lv);
    if (id === 'dash') {
      const d = this.inputDir(_a) || _a.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.dodgeDir.copy(d); this.yaw = Math.atan2(d.x, d.z);
      this.setState('cast'); this.cast = 'dash'; this.castDur = 0.20; this.iframes = 0.3; this.dashFrom = this.pos.clone(); this.hits.clear(); g.audio.play('dash', this.pos);
    } else if (id === 'blast') { this.setState('cast'); this.cast = 'blast'; this.castDur = 0.36; this.castFired = false; g.audio.play('charge', this.pos);
    } else if (id === 'shield') { this.shieldT = 5 + lv; this.setState('cast'); this.cast = 'shield'; this.castDur = 0.28; g.audio.play('shield', this.pos); g.fx.ring(this.pos, 0.5, 3, 0.4, this.hero.energy);
    } else if (id === 'wave') { this.step = 0; this.startSwing('wave'); g.audio.play('charge', this.pos); }
  }

  // ------------------------------------------------------------ damage
  hurt(dmg, from, o = {}) {
    const g = this.g; if (this.dead || this.state === 'finish' || this.noDmg > 0 || !this.control && !o.force) return false;
    if (this.iframes > 0) {
      if (this.state === 'dodge' && this.st < 0.26 && !this.perfect) { this.perfect = true; this.counterT = 1.5; this.energy = Math.min(this.maxEnergy, this.energy + 16); this.gainUlt(8); g.slowmo(0.55, 0.3); g.hud.callout('PERFECT DODGE'); g.audio.play('perfect'); g.stats.perfect++; g.prog.count('perfect'); }
      return false;
    }
    if (this.shieldT > 0) { this.hero.shield.material.uniforms.uHit.value = 1; g.audio.play('shieldHit', this.pos); g.fx.sparks(_a.copy(this.pos).setY(this.pos.y + 1.1), UP, 8, this.hero.energy, 6); return false; }
    dmg *= g.diff.dmg * (1 - this.armor) * (this.ultT > 0 ? 0.6 : 1); this.hp -= dmg; g.stats.taken += dmg; g.hud.hurt(dmg); g.shake(0.35 + dmg * 0.01, this.pos); g.audio.play('hurt', this.pos);
    g.fx.sparks(_a.copy(this.pos).setY(this.pos.y + 1.1), UP, 8, { r: 1, g: 0.4, b: 0.3 }, 5);
    if (this.hp <= 0) { this.hp = 0; this.die(); return true; }
    this.iframes = 0.45; this.sprintAuto = false; this.runT = 0;
    if ((dmg >= 12 || o.knock) && this.state !== 'cast') {
      _a.subVectors(this.pos, from).setY(0); if (_a.lengthSq() < 0.001) _a.set(0, 0, -1); _a.normalize();
      this.vel.set(_a.x * (o.knock || 6), o.knock ? 4.5 : 0, _a.z * (o.knock || 6)); if (o.knock) this.grounded = false;
      this.setState('hit'); this.swing = null; this.chargeT = -1;
    }
    return true;
  }
  die() { this.dead = true; this.setState('dead'); this.swing = null; this.vel.set(0, 0, 0); this.shieldT = 0; this.g.onPlayerDown(); }
  heal(v) { this.hp = Math.min(this.maxHp, this.hp + v); }

  // ------------------------------------------------------------ frame
  update(dt) {
    const g = this.g, inp = g.input, an = this.anim, W = g.level.W, ctl = this.control && !this.dead;
    this.st += dt; this.iframes -= dt; this.noDmg -= dt; this.fireT -= dt; if (this.dryT > 0) this.dryT -= dt;
    for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] -= dt;
    this.energy = Math.min(this.maxEnergy, this.energy + this.regen * (this.ultT > 0 ? 3 : 1) * dt);
    if (this.shieldT > 0) this.shieldT -= dt;
    if (this.ultT > 0) { this.ultT -= dt; if (this.ultT <= 0) g.audio.play('ultEnd', this.pos); }
    const uk = this.ultT > 0 ? 1 : 0; if (Math.abs(this.hero.ultK - uk) > 0.002) { this.hero.ultK += (uk - this.hero.ultK) * Math.min(1, dt * 4); this.hero.applyEnergy(); }
    if (this.ultT > 0 && Math.random() < dt * 30) g.fx.motes(_a.copy(this.pos).setY(this.pos.y + 0.9), 1, this.hero.energy, 0.5, 1.8, 0.7);
    this.spread = Math.max(0, this.spread - dt * 0.09); this.jumpBuf -= dt; this.chainT -= dt; this.counterT -= dt; this.bufT -= dt; if (this.bufT <= 0) this.buf = null;
    if (this.firingT > 0) { this.firingT -= dt; if (this.firingT <= 0) an.firing = false; }
    if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) { const am = this.ammo[this.gunId], need = Math.min(this.gunMag(this.gunId) - am.mag, am.res); am.mag += need; am.res -= need; g.hud.weapon(); g.audio.play('reloadEnd', this.pos); } }
    if (this.target && !this.target.alive) this.target = null; if (this.lock && !this.lock.alive) this.lock = null;

    const md = ctl ? this.inputDir(_md) : null, mag = ctl ? Math.min(1, Math.hypot(inp.move.x, inp.move.y)) : 0;   // _md is used for nothing else: the scratch vectors get reused below
    const gun = this.stance === 'gun';
    // remember button presses for a moment so combos feel generous
    if (ctl) {
      if (inp.hit('attack')) { this.buf = 'attack'; this.bufT = 0.32; }
      if (inp.hit('dodge')) { this.buf = 'dodge'; this.bufT = 0.25; }
      if (inp.hit('jump')) this.jumpBuf = 0.14;   // pressed a moment before landing still counts
      if (inp.hit('swap')) { if (this.stance === 'sword') this.setStance('gun'); else this.setStance('sword'); if (this.stance === 'sword' && !g.prog.unlocked(this.gunId)) g.hud.toast('No firearm yet.'); }
      for (let i = 0; i < 6; i++) if (inp.hit('w' + i)) { if (i === 0) this.setStance('sword'); else if (!this.setGun(GUN_ORDER[i - 1])) g.hud.toast(GUNS[GUN_ORDER[i - 1]].name + ' is still locked.'); }
      const wh = inp.takeWheel(); if (wh) { const owned = GUN_ORDER.filter((id) => g.prog.unlocked(id)); if (owned.length) { if (!gun) this.setGun(this.gunId); else this.setGun(owned[(owned.indexOf(this.gunId) + (wh > 0 ? 1 : owned.length - 1)) % owned.length]); } }
      if (inp.hit('lock')) { this.lock = this.lock ? null : g.combat.nearest(this.pos, _b.set(Math.sin(g.cam.yaw), 0, Math.cos(g.cam.yaw)), 40, 0.3); g.audio.play('ui'); }
    }
    let wantYaw = null, speedT = 0, accel = PLAYER.accel; an.act = null; an.cast = null; an.swing = null; an.crouch = 0;
    const canAct = ctl && (this.state === 'move');

    if (this.state === 'move') {
      const aiming = gun && ctl && (inp.held('heavy') || inp.held('aim') || (inp.touch && inp.held('attack')));
      this.aim += ((aiming ? 1 : 0) - this.aim) * Math.min(1, dt * 12);
      // sprint: keep Dodge held after a roll, or just keep running in the open and he builds up to it by himself
      if (this.sprintKey && (!inp.held('dodge') || mag < 0.3 || aiming)) this.sprintKey = false;
      const open = mag > 0.9 && !aiming && this.chargeT < 0 && this.grounded && this.realSp > 4.2 && (inp.touch || !this.threat(12));
      this.runT = open ? this.runT + dt : this.grounded ? 0 : this.runT;
      if (this.runT > (inp.touch ? 0.9 : 1.15)) this.sprintAuto = true;
      if (this.sprintAuto && (mag < 0.5 || aiming || this.chargeT >= 0 || (this.grounded && this.realSp < 3 && this.runT > 0.3) || (!inp.touch && this.threat(6.5)))) { this.sprintAuto = false; this.runT = 0; }
      this.sprint = this.sprintKey || this.sprintAuto;
      speedT = mag < 0.05 ? 0 : (aiming ? 3.0 : this.sprint ? PLAYER.sprint : mag < 0.55 ? lerp(1.4, PLAYER.walk + 1, smooth(0.12, 0.55, mag)) : PLAYER.run) * (this.chargeT >= 0 ? 0.45 : 1);   // a gentle push on a stick is a walk
      if (md) wantYaw = Math.atan2(md.x, md.z);
      const firing = gun && ctl && inp.held('attack');
      if (gun && (aiming || firing || this.firingT > 0)) wantYaw = g.cam.yaw;
      if (this.lock && !md) { _c.subVectors(this.lock.pos, this.pos); wantYaw = Math.atan2(_c.x, _c.z); }
      if (canAct) {
        if (this.buf === 'dodge') { this.buf = null; this.startDodge(md); } else if (inp.hit('slide') && this.grounded && an.speed > 4.5) { this.setState('slide'); this.slideDir = _b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).clone(); g.audio.play('slide', this.pos); } else if (inp.hit('interact')) this.interact(); else if (inp.hit('dash')) this.ability('dash'); else if (inp.hit('blast')) this.ability('blast'); else if (inp.hit('wave')) this.ability('wave'); else if (inp.hit('shield')) this.ability('shield'); else if (inp.hit('ult')) this.ability('ult'); else if (gun) {
          if (inp.hit('reload')) this.reload();
          if (firing && (GUNS[this.gunId].auto || inp.hit('attack') || this.buf === 'attack')) { this.buf = null; this.fireGun(); }
        } else {
          if (this.chargeT >= 0) {
            this.chargeT += dt; an.crouch = 0.05;
            if (this.chargeT > 0.2 && Math.random() < dt * 40) g.fx.motes(this.hero.bladeTip, 1, this.hero.energy, 0.5, -0.5, 0.35);
            if (this.chargeT > 0.6 && !this.chargeCue) { this.chargeCue = true; g.audio.play('chargeReady', this.pos); g.fx.flash(this.hero.bladeTip, 0.8, this.hero.energy); }
            if (!inp.held('heavy')) { const c = this.chargeT; this.chargeT = -1; this.chargeCue = false; if (c >= 0.6) this.startSwing('charged'); else if (this.step === 2 && this.chainT > 0) { this.step = 0; this.startSwing('rise'); } else { this.step = 0; this.startSwing('heavy'); } }
          } else if (inp.hit('heavy')) { this.chargeT = 0; this.hero.guard = 1; } else if (this.buf === 'attack') {
            this.buf = null;
            if (!this.grounded && this.airT > 0.12) this.airAttack(); else if (this.counterT > 0) { this.counterT = 0; this.step = 0; this.startSwing('counter'); g.hud.callout('RIPOSTE'); } else { if (this.chainT <= 0) this.step = 0; this.startSwing(COMBO[this.step]); }
          }
        }
        if (this.jumpBuf > 0 && (this.grounded || this.coyote > 0) && this.state === 'move') { this.vel.y = PLAYER.jump; this.grounded = false; this.coyote = 0; this.jumpBuf = 0; this.jumping = true; this.airT = 0; g.audio.play('jump', this.pos); }
      }
      if (this.chargeT >= 0) { an.act = 'atk'; an.swing = SWINGS.heavy; an.actT = Math.min(SWINGS.heavy.wind * 0.9, this.chargeT * 0.6); }
      if (this.reloadT > 0 && gun) { an.act = 'reload'; an.actT = 1 - this.reloadT / this.reloadDur; }
    } else if (this.state === 'atk') {
      const d = this.swing, t = this.st * this.speedK, u = swingU(d, t); an.act = 'atk'; an.swing = d; an.actT = t; wantYaw = this.yaw; accel = 60;
      if (t > d.wind * 0.4 && t < d.wind + d.act) { this.vel.x = this.lunge.x; this.vel.z = this.lunge.z; } else { this.vel.x *= Math.exp(-dt * 14); this.vel.z *= Math.exp(-dt * 14); }
      if (this.swingOpts.air && t < d.wind + d.act) this.vel.y = Math.max(this.vel.y, -1);
      if (u > 0 && this.uPrev < 1 && d.dmg > 0) {
        const n = g.combat.sword(this, d, Math.max(0, this.uPrev), Math.min(1, u), this.hits, this.swordDmg * d.dmg * (this.ultT > 0 ? 1.8 : 1));
        if (n) { g.hitstop(d.stop * (this.swingKey === 'counter' ? 1.6 : 1)); g.cam.punch(d.heavy ? 0.5 : 0.25); if (this.swingKey === 'l5' || this.swingKey === 'l3') g.prog.count('combo' + (this.swingKey === 'l5' ? 5 : 3)); }
        this.uPrev = u;
      }
      if (u >= 0.55 && !this.fired) {
        this.fired = true; const e = this.hero.energy, dir = _b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const cres = (dmg, speed, life, size) => g.combat.fire(_c.copy(this.pos).setY(this.pos.y + 1.05).addScaledVector(dir, 1.2), dir, { kind: 'crescent', owner: 'p', dmg, speed, color: [e.r, e.g, e.b], pierce: true, life, size, hitR: 1.5 * size, light: 26 });
        if (this.swingKey === 'wave') { cres(62 * this.S.abil('wave'), 27, 1.5, 1.25); g.audio.play('wave', this.pos); g.cam.punch(0.5); } else if (d.crescent) { cres(this.swordDmg * 1.6, 30, 0.7, 1); g.audio.play('wave', this.pos); } else if (this.ultT > 0 && d.dmg > 0 && !d.slam) cres(this.swordDmg * 0.6, 32, 0.45, 0.75);
      }
      if (d.slam && u >= 1 && !this.slammed && this.grounded) { this.slammed = true; this.slam(d.slam, this.swordDmg * 1.3); }
      if (u < 0.2) this.slammed = false;
      // chaining: the next press continues the combo once the cut has landed
      const free = t > d.wind + d.act + 0.07;
      if (free && ctl) {
        if (this.buf === 'dodge') { this.buf = null; this.swing = null; this.startDodge(md); } else if (this.buf === 'attack' && d.dmg > 0 && COMBO.includes(this.swingKey) && this.step < 4) { this.buf = null; this.step++; this.startSwing(COMBO[this.step]); } else if (inp.hit('heavy') && this.step === 1 && this.swingKey === 'l2') { this.step = 0; this.startSwing('rise'); g.hud.callout('RISING CLEAVE'); } else if (inp.hit('heavy')) { this.setState('move'); this.chargeT = 0; this.step = 0; }
      } else if (ctl && this.buf === 'dodge' && t > d.wind * 0.5 && !(u > 0 && u < 1)) { this.buf = null; this.swing = null; this.startDodge(md); }
      if (this.state === 'atk' && t >= d.dur) { this.setState('move'); this.chainT = 0.5; if (this.swingKey === 'l2') this.step = 2; else if (COMBO.includes(this.swingKey) && this.step < 4) this.step++; else { this.step = 0; this.chainT = 0; } this.swing = null; }
    } else if (this.state === 'plunge') {
      an.act = 'plunge'; this.vel.x *= Math.exp(-dt * 3); this.vel.z *= Math.exp(-dt * 3); this.vel.y = Math.min(this.vel.y, -24);
      if (this.grounded) { this.slam(3.8, this.swordDmg * 1.7); this.setState('recover'); this.recoverT = 0.32; g.prog.count('aerial'); }
    } else if (this.state === 'recover') { an.crouch = 0.12 * (1 - sat(this.st / this.recoverT)); this.vel.x *= Math.exp(-dt * 12); this.vel.z *= Math.exp(-dt * 12); if (this.st >= this.recoverT) this.setState('move');
    } else if (this.state === 'dodge') {
      const k = this.st / PLAYER.dodgeTime; an.act = 'dodge'; an.actT = k; const sp = (PLAYER.dodgeDist / PLAYER.dodgeTime) * (1.5 - k);
      this.vel.x = this.dodgeDir.x * sp; this.vel.z = this.dodgeDir.z * sp; wantYaw = gun ? g.cam.yaw : Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
      if (k >= 1) { this.setState('move'); this.perfect = false; if (ctl && (inp.held('dodge')) && mag > 0.3) this.sprintKey = true; }
    } else if (this.state === 'slide') {
      const k = this.st / PLAYER.slideTime; an.act = 'slide'; an.actT = k; const sp = PLAYER.slideSpeed * (1 - k * 0.6);
      this.vel.x = this.slideDir.x * sp; this.vel.z = this.slideDir.z * sp; if (Math.random() < dt * 40) g.fx.sparks(_c.copy(this.pos).setY(this.pos.y + 0.05), _b.copy(this.slideDir).negate(), 1, { r: 1, g: 0.6, b: 0.25 }, 3, 0.5, 6);
      if (k >= 1 || (ctl && inp.hit('jump'))) { this.setState('move'); if (inp.hit('jump') && this.grounded) { this.vel.y = PLAYER.jump; this.grounded = false; } }
    } else if (this.state === 'hit') { an.act = 'hit'; an.actT = this.st / 0.36; this.vel.x *= Math.exp(-dt * 7); this.vel.z *= Math.exp(-dt * 7); if (this.st >= 0.36) this.setState('move');
    } else if (this.state === 'cast') {
      const k = this.st / this.castDur; an.act = 'cast'; an.cast = this.cast; an.actT = k;
      if (this.cast === 'dash') {
        const sp = 9.5 / this.castDur; this.vel.x = this.dodgeDir.x * sp; this.vel.z = this.dodgeDir.z * sp; this.vel.y = 0;
        g.fx.motes(_c.copy(this.pos).setY(this.pos.y + 1), 2, this.hero.energy, 0.4, 0.3, 0.35);
        for (const e of g.combat.enemies) if (e.alive && !this.hits.has(e) && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < e.radius + 1.3 && Math.abs(e.pos.y - this.pos.y) < 3) { this.hits.add(e); g.combat.hurtEnemy(e, 28 * this.S.abil('dash'), { dir: this.dodgeDir.clone(), at: _c.copy(e.pos).setY(e.pos.y + 1), sword: true }); }
      } else { this.vel.x *= Math.exp(-dt * 10); this.vel.z *= Math.exp(-dt * 10); wantYaw = this.cast === 'blast' ? g.cam.yaw : this.yaw; }
      if (this.cast === 'blast' && k > 0.42 && !this.castFired) {
        this.castFired = true; const e = this.hero.energy; this.hero.rig.world('handL', _a); this.aimDir(_b, _a);
        g.combat.fire(_a, _b, { kind: 'orb', owner: 'p', dmg: 78 * this.S.abil('blast'), speed: 46, color: [e.r, e.g, e.b], radius: 4.4, size: 1.5, light: 60, hitR: 0.35 }); g.audio.play('blast', this.pos); g.cam.kick(1.2); g.fx.flash(_a, 0.8, e);
      }
      if (this.cast === 'ult') { this.vel.set(0, 0, 0); if (k > 0.55 && !this.castFired) { this.castFired = true; const e = this.hero.energy; g.fx.ring(this.pos, 0.6, 11, 0.7, e, 2.2); g.fx.ring(this.pos, 0.4, 7, 0.5, e, 1.6); g.fx.motes(_c.copy(this.pos).setY(this.pos.y + 1), 50, e, 1.4, 3, 1.2); g.fx.light(this.pos, e, 600, 22, 0.6); g.shake(0.7, this.pos); g.combat.blast(this.pos, 9, 55, { noWeak: true }); g.flash(0.5); } }
      if (k >= 1) this.setState('move');
    } else if (this.state === 'finish') {
      const d = SWINGS.finish, t = this.st, u = swingU(d, t); an.act = 'atk'; an.swing = d; an.actT = t; this.vel.x = this.vel.z = 0; const e = this.finisher;
      if (t < d.wind && e) { _c.subVectors(e.pos, this.pos).setY(0); const dist = _c.length(); this.yaw = Math.atan2(_c.x, _c.z); if (dist > e.radius + 1.6) { this.pos.addScaledVector(_c.normalize(), Math.min(dist - e.radius - 1.6, 14 * dt)); } }
      if (u >= 1 && !this.fired) { this.fired = true; g.hitstop(0.16); g.shake(0.6, this.pos); g.flash(0.3); if (e && e.alive) { g.combat.hurtEnemy(e, e.isBoss ? e.maxHp * 0.06 : 99999, { dir: _b.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), at: _c.copy(e.pos).setY(e.pos.y + e.height * 0.5), sword: true, heavy: true, finisher: true }); } this.energy = Math.min(this.maxEnergy, this.energy + 30); this.gainUlt(12); this.heal(this.maxHp * 0.08); g.prog.count('finisher'); g.stats.finishers++; }
      if (t >= d.dur) { this.setState('move'); this.finisher = null; g.cam.cine(null); }
    } else if (this.state === 'dead') { an.act = 'dead'; an.actT = this.st / 1.6; this.vel.x = this.vel.z = 0;
    } else if (this.state === 'pose') { an.act = this.poseAct; an.actT = this.st / (this.poseDur || 1.5); this.vel.x = this.vel.z = 0; }

    // ---- integrate
    if (this.state === 'move') {
      // steady acceleration towards the speed asked for: quick off the mark, quicker to stop, quickest to turn back
      const tx = md ? md.x * speedT : 0, tz = md ? md.z * speedT : 0, dvx = tx - this.vel.x, dvz = tz - this.vel.z, dv = Math.hypot(dvx, dvz), cur = Math.hypot(this.vel.x, this.vel.z);
      const a = !this.grounded ? PLAYER.air : tx * this.vel.x + tz * this.vel.z < 0 ? PLAYER.brake * 1.3 : speedT < cur - 0.3 ? PLAYER.brake : cur > PLAYER.run - 0.2 && speedT > PLAYER.run ? PLAYER.sprintAccel : PLAYER.accel, stp = a * dt;
      if (dv <= stp) { this.vel.x = tx; this.vel.z = tz; } else { this.vel.x += (dvx / dv) * stp; this.vel.z += (dvz / dv) * stp; }
    }
    if (wantYaw !== null) { const oy = this.yaw; this.yaw = angDamp(this.yaw, wantYaw, this.state === 'move' ? (gun && this.aim > 0.3 ? 22 : 13) : 20, dt); an.turn = wrapPi(this.yaw - oy) / Math.max(dt, 1e-4); } else an.turn = 0;
    if (!this.grounded) {
      if (this.jumping && this.airT > 0.1 && this.vel.y > 2.5 && ctl && !inp.touch && !inp.held('jump')) { this.vel.y *= 0.6; this.jumping = false; }   // let go early: a shorter hop
      this.vel.y -= PLAYER.gravity * dt * (this.state === 'cast' && this.cast === 'ult' ? 0 : this.vel.y < 0 ? PLAYER.fall : 1);
    }
    // fast moves (dash, riposte) are walked in short steps so they can never skip through a thin wall or an energy gate
    const mx = this.vel.x * dt, mz = this.vel.z * dt, steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.3)); let sup = 0;
    this.pos.y += this.vel.y * dt;
    for (let i = 0; i < steps; i++) { this.pos.x += mx / steps; this.pos.z += mz / steps; sup = W.resolve(this.pos, PLAYER.radius, 0.5); }
    if (this.pos.y <= sup + 0.02 && this.vel.y <= 0.01) {
      if (!this.grounded) {
        const fall = -this.vel.y; this.hero.landed(fall); this.jumping = false;
        if (fall > 7) { g.audio.play('land', this.pos, sat(fall / 13)); g.fx.dust(this.pos, 5, 0.9); }
        if (fall > 15.5 && this.state === 'move') { this.setState('recover'); this.recoverT = 0.22; g.shake(0.22, this.pos); }   // a long drop: he takes a moment to gather himself
      }
      this.grounded = true; this.vel.y = 0; this.airT = 0; this.coyote = 0.1;
      this.pos.y = sup - this.pos.y > 0.02 ? Math.min(sup, this.pos.y + Math.max(0.04, (sup - this.pos.y) * Math.min(1, dt * 20))) : sup;
    } else if (this.grounded && this.pos.y - sup < 0.55 && this.vel.y <= 0) { this.pos.y = Math.max(sup, this.pos.y - dt * 6); } else { if (this.grounded) this.vel.y = Math.min(this.vel.y, 0); this.grounded = false; this.airT += dt; this.coyote -= dt; }
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (dt > 0) { this.realSp += (Math.hypot(this.pos.x - this.last.x, this.pos.z - this.last.z) / dt - this.realSp) * Math.min(1, dt * 12); this.last.copy(this.pos); }   // how fast he is really getting anywhere (a wall stops him, not his legs)
    this.sync(dt, sp);
  }
  // Is a living monster within r metres?
  threat(r) { for (const e of this.g.combat.enemies) if (e.alive && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < r + (e.radius || 0)) return true; return false; }
  // Called by the leg animation each time a foot comes down: the sound belongs to the step you can see.
  footfall(i, v, F) {
    const g = this.g; if (this.dead || !g.audio) return;
    g.audio.play('step', this.pos, v < 0.5 ? 0.2 : Math.min(0.95, 0.38 + v * 0.06), (i ? 1.05 : 0.95) * (v > 7 ? 1.1 : 1));
    if (v > 7 && g.fx) g.fx.dust(_c.set(F.x, F.y - 0.05, F.z), 1, 0.4, 0.14, 1.2);
  }

  sync(dt, sp = 0) {
    const an = this.anim, cy = Math.cos(-this.yaw), sy = Math.sin(-this.yaw), g = this.g;
    an.speed = this.state === 'move' || this.state === 'slide' ? sp : 0; an.grounded = this.grounded || this.state === 'atk' && !(this.swing && this.swing.hop); an.onGround = this.grounded; an.vy = this.vel.y;
    if (sp > 0.2) { an.moveX = (this.vel.x * cy + this.vel.z * sy) / sp; an.moveZ = (-this.vel.x * sy + this.vel.z * cy) / sp; } else { an.moveX = 0; an.moveZ = 1; }
    an.aim = this.aim; an.aimPitch = g.cam ? -g.cam.pitch : 0; an.groundY = g.level.W.groundY(this.pos.x, this.pos.z); an.shield = this.shieldT > 0;
    this.hero.group.position.copy(this.pos); this.hero.group.rotation.y = this.yaw;
    if (dt > 0) this.hero.update(dt, an);
  }

  startDodge(md) {
    const d = md || _b.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); this.dodgeDir.copy(d); if (this.stance !== 'gun') this.yaw = Math.atan2(d.x, d.z);
    this.setState('dodge'); this.iframes = PLAYER.dodgeIFrames; this.perfect = false; this.chargeT = -1; this.g.audio.play('dodge', this.pos); this.g.stats.dodges++;
  }
  airAttack() {
    const g = this.g, t = g.combat.nearest(this.pos, null, 7.5);
    if (t && t.pos.y + t.height * 0.5 > this.pos.y + 1.2) { this.startSwing(this.airFlip ? 'l2' : 'l1', { air: true, target: t, fast: 1.25 }); this.airFlip = !this.airFlip; this.vel.y = Math.max(this.vel.y, 5.5); return; }
    this.setState('plunge'); this.vel.y = -8; g.audio.play('swingHeavy', this.pos);
  }
  slam(radius, dmg) {
    const g = this.g, e = this.hero.energy; g.fx.ring(this.pos, 0.5, radius * 1.25, 0.45, e, 1.8); g.fx.dust(this.pos, 14, 1.4); g.fx.sparks(_c.copy(this.pos).setY(this.pos.y + 0.2), UP, 24, e, 9, 1.2); g.fx.light(this.pos, e, 300, 14, 0.3);
    g.combat.blast(this.pos, radius, dmg, { sword: true, noWeak: true }); g.shake(0.55, this.pos); g.hitstop(0.07); g.audio.play('slam', this.pos);
  }
  interact() {
    const g = this.g;
    // a staggered, weakened monster can be finished
    let best = null, bd = 5.2; for (const e of g.combat.enemies) if (e.alive && e.finishable) { const d = Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) - e.radius; if (d < bd) { bd = d; best = e; } }
    if (best) { this.finisher = best; this.setState('finish'); this.fired = false; this.iframes = 1.2; this.hits.clear(); if (this.stance !== 'sword') this.setStance('sword'); this.vel.y = SWINGS.finish.hop; this.grounded = false; g.audio.play('swingHeavy', this.pos); g.cam.cine('finish'); g.hud.callout('FINISHER'); return; }
    g.mission.interact();
  }
  // Scripted poses for cutscenes and the victory moment.
  pose(act, dur) { this.setState('pose'); this.poseAct = act; this.poseDur = dur; }
}
