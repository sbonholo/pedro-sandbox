// Combat bookkeeping: who can be hit, sword arc tests, shots in flight, blasts, and damage to the hero.
import * as THREE from '../three.js';
import { clamp } from '../core/util.js';
import { COLORS } from '../core/config.js';

const D2R = Math.PI / 180;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _l = new THREE.Vector3(), _col = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);

// Closest distance between segment a->b and point p; t returns where along the segment.
function segPoint(a, b, p, out) { _c.subVectors(b, a); const l2 = _c.lengthSq() || 1e-9; const t = clamp(_n.subVectors(p, a).dot(_c) / l2, 0, 1); out.copy(a).addScaledVector(_c, t); return t; }

export class Combat {
  constructor(game) {
    this.g = game; this.enemies = []; this.shots = []; this.pool = { bolt: [], orb: [], shell: [], crescent: [] };
    const sc = game.gfx.scene;
    this.geo = {
      bolt: new THREE.CapsuleGeometry(0.035, 0.9, 3, 6).rotateX(Math.PI / 2),
      orb: new THREE.SphereGeometry(0.3, 14, 10),
      shell: new THREE.CapsuleGeometry(0.07, 0.16, 3, 8).rotateX(Math.PI / 2),
      crescent: new THREE.TorusGeometry(1.7, 0.09, 6, 22, Math.PI * 0.9).rotateZ(Math.PI * 0.05).rotateX(-Math.PI / 2).translate(0, 0, -1.2),
    };
    this.scene = sc; this.combo = 0; this.comboT = 0; this.maxCombo = 0;
  }
  add(e) { if (!this.enemies.includes(e)) this.enemies.push(e); }
  remove(e) { const i = this.enemies.indexOf(e); if (i >= 0) this.enemies.splice(i, 1); }
  alive() { let n = 0; for (const e of this.enemies) if (e.alive) n++; return n; }

  mesh(kind, color) {
    let m = this.pool[kind].pop();
    if (!m) { m = new THREE.Mesh(this.geo[kind], new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); m.frustumCulled = false; this.scene.add(m); }
    m.material.color.copy(color); m.visible = true; return m;
  }

  // ---------------------------------------------------------------- sword
  // Tests the part of a swing between progress u0 and u1 against every enemy. hits remembers who this swing already cut.
  sword(pl, def, u0, u1, hits, dmg) {
    const lo = Math.min(def.a0 + (def.a1 - def.a0) * u0, def.a0 + (def.a1 - def.a0) * u1) * D2R, hi = Math.max(def.a0 + (def.a1 - def.a0) * u0, def.a0 + (def.a1 - def.a0) * u1) * D2R;
    const cy = Math.cos(-pl.yaw), sy = Math.sin(-pl.yaw), reach = def.reach * (1 + pl.hero.ultK * 0.25); let any = 0;
    _n.crossVectors(def.e1, def.e2);
    for (const e of this.enemies) {
      if (!e.alive || hits.has(e)) continue;
      for (const s of e.spheres) {
        if (s.hidden) continue;
        const dx = s.p.x - pl.pos.x, dz = s.p.z - pl.pos.z;
        _a.set(dx * cy + dz * sy - def.pivot[0], s.p.y - pl.pos.y - def.pivot[1], -dx * sy + dz * cy - def.pivot[2]);
        const a = _a.dot(def.e1), b = _a.dot(def.e2), h = _a.dot(_n), dist = Math.hypot(a, b);
        if (dist > reach + s.r || Math.abs(h) > def.thick + s.r) continue;
        if (!def.all) { const phi = Math.atan2(b, a), pad = 0.24 + Math.asin(Math.min(1, s.r / Math.max(dist, 0.4))); if (phi < lo - pad || phi > hi + pad) continue; }
        hits.add(e); any++;
        _b.copy(s.p).sub(pl.pos).setY(0).normalize();
        const crit = s.weak || 1;
        this.hurtEnemy(e, dmg * crit, { dir: _b, heavy: !!def.heavy, launch: !!def.launch, at: _c.copy(s.p).addScaledVector(_b, -s.r * 0.8), sword: true, weak: crit > 1, part: s });
        break;
      }
    }
    return any;
  }

  hurtEnemy(e, dmg, info) {
    if (!e.alive) return;
    const g = this.g, dealt = e.hurt(dmg, info); if (dealt <= 0) { if (info.at) { g.fx.sparks(info.at, UP, 5, { r: 0.7, g: 0.7, b: 0.8 }, 5); g.audio.play('clang', info.at); } return; }
    const at = info.at || e.pos, ec = g.hero.energy;
    if (info.sword) { g.fx.sparks(at, info.dir || UP, 12 + (info.heavy ? 12 : 0), ec, 10); g.fx.flash(at, info.heavy ? 1.3 : 0.9, ec); g.fx.light(_l.copy(at).addScaledVector(info.dir || UP, -0.7).setY(at.y + 0.5), ec, 18, 7, 0.12); g.audio.play(info.heavy ? 'hitHeavy' : 'hit', at); } else { g.fx.sparks(at, info.dir ? _l.copy(info.dir).negate() : UP, 6, info.color || ec, 7); g.fx.flash(at, 0.6, info.color || ec, 0.1); g.audio.play('impact', at); }
    g.hud.damage(at, dealt, info.weak, e.alive); if (info.weak) g.prog.count('weak');
    this.combo++; this.comboT = 3.2; if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    g.player.gainUlt(dealt * 0.11); g.stats.dealt += dealt;
    if (!e.alive) g.onKill(e, info);
  }

  // Everything hostile within radius of pos takes damage that falls off with distance.
  blast(pos, radius, dmg, info = {}) {
    let n = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue; let best = 1e9, bs = null;
      for (const s of e.spheres) { if (s.hidden) continue; const d = s.p.distanceTo(pos) - s.r; if (d < best) { best = d; bs = s; } }
      if (best > radius || !bs) continue;
      _b.copy(e.pos).sub(pos).setY(0).normalize();
      this.hurtEnemy(e, dmg * (1 - 0.55 * clamp(best / radius, 0, 1)) * (info.noWeak ? 1 : 1), Object.assign({ dir: _b.clone(), at: bs.p.clone(), heavy: true }, info)); n++;
    }
    return n;
  }

  // ---------------------------------------------------------------- shots
  // o: { kind, owner 'p' | 'e', dmg, speed, color, radius (blast), gravity, pierce, life, size, weak }
  fire(pos, dir, o) {
    _col.setRGB(o.color[0], o.color[1], o.color[2]).multiplyScalar(o.gain || 2.6);
    const m = this.mesh(o.kind, _col); m.position.copy(pos); m.scale.setScalar(o.size || 1);
    const s = { m, kind: o.kind, pos: pos.clone(), vel: dir.clone().multiplyScalar(o.speed), o, life: o.life || 3.5, hits: new Set(), t: 0, bounced: false, col: _col.clone() };
    m.quaternion.setFromUnitVectors(FWD, dir); this.shots.push(s); return s;
  }
  // An instant shot. Returns the point it stopped at.
  ray(from, dir, range, dmg, o = {}) {
    const g = this.g, W = g.level.W; let tWorld = W.sweep(from.x, from.y, from.z, from.x + dir.x * range, from.y + dir.y * range, from.z + dir.z * range, 0.02, 0.5) * range;
    const cands = [];
    for (const e of this.enemies) { if (!e.alive) continue; for (const s of e.spheres) { if (s.hidden) continue; _a.subVectors(s.p, from); const t = _a.dot(dir); if (t < 0 || t > tWorld) continue; const d2 = _a.lengthSq() - t * t; if (d2 < (s.r + 0.08) ** 2) cands.push({ e, s, t: t - Math.sqrt(Math.max(0, s.r * s.r - d2)) }); } }
    cands.sort((x, y) => x.t - y.t); const seen = new Set(); let end = tWorld, n = 0;
    for (const c of cands) {
      if (seen.has(c.e)) continue; seen.add(c.e);
      // prefer a weak point on the same enemy if the ray also passes through one
      let best = c; for (const k of cands) if (k.e === c.e && (k.s.weak || 1) > (best.s.weak || 1)) best = k;
      const wk = best.s.weak ? (o.weak || best.s.weak) : 1;
      this.hurtEnemy(c.e, dmg * wk, { dir, at: _b.copy(from).addScaledVector(dir, best.t).clone(), color: o.colorObj, weak: wk > 1, heavy: true, part: best.s });
      if (++n >= (o.pierce || 1)) { end = c.t; break; }
    }
    return _a.copy(from).addScaledVector(dir, end).clone();
  }

  // Bends an aim direction towards the best target inside a cone (touch and controller aiming).
  assist(from, dir, cone = 0.14, range = 70) {
    let best = null, bd = cone;
    for (const e of this.enemies) { if (!e.alive) continue; for (const s of e.spheres) { if (s.hidden) continue; _a.subVectors(s.p, from); const dist = _a.length(); if (dist > range) continue; _a.multiplyScalar(1 / dist); const ang = Math.acos(clamp(_a.dot(dir), -1, 1)) - Math.atan(s.r / dist) * 0.5 - (s.weak ? 0.02 : 0); if (ang < bd) { bd = ang; best = _b.copy(_a).clone(); } } }
    return best;
  }
  // Nearest enemy, weighted towards the direction given (for sword lunges and lock-on).
  nearest(pos, dir, maxDist, coneCos = -1) {
    let best = null, bs = 1e9;
    for (const e of this.enemies) {
      if (!e.alive || e.untargetable) continue; _a.subVectors(e.pos, pos).setY(0); const d = _a.length() - e.radius; if (d > maxDist) continue;
      const dot = d > 0.01 && dir ? _a.normalize().dot(dir) : 1; if (dot < coneCos) continue;
      const score = d * (1.6 - dot * 0.6) + (e.flying && e.pos.y - pos.y > 3.5 ? 6 : 0); if (score < bs) { bs = score; best = e; }
    }
    return best;
  }

  update(dt) {
    const g = this.g, W = g.level.W, pl = g.player;
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], o = s.o; s.t += dt; s.life -= dt;
      if (o.gravity) s.vel.y -= o.gravity * dt;
      _a.copy(s.pos); _b.copy(s.pos).addScaledVector(s.vel, dt); let dead = s.life <= 0, hitPos = null;
      // world
      const tw = W.sweep(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, 0.05, 0.4);
      if (tw < 1) {
        if (o.gravity && !s.bounced && s.vel.y < 0 && _b.y <= W.groundY(_b.x, _b.z) + 0.1) { s.bounced = true; s.vel.y *= -0.38; s.vel.x *= 0.6; s.vel.z *= 0.6; _b.y = W.groundY(_b.x, _b.z) + 0.12; g.audio.play('clang', _b, 0.4); } else { _b.lerpVectors(_a, _b, tw); dead = true; hitPos = _b.clone(); }
      }
      if (!dead && o.owner === 'p') {
        for (const e of this.enemies) {
          if (!e.alive || s.hits.has(e)) continue;
          for (const sp of e.spheres) {
            if (sp.hidden) continue; segPoint(_a, _b, sp.p, _c);
            if (_c.distanceToSquared(sp.p) > (sp.r + (o.hitR || 0.12)) ** 2) continue;
            s.hits.add(e); const wk = sp.weak ? (o.weak || sp.weak) : 1;
            if (!o.radius) this.hurtEnemy(e, o.dmg * wk, { dir: _n.copy(s.vel).normalize().clone(), at: _c.clone(), color: s.col, weak: wk > 1, heavy: o.kind !== 'bolt', part: sp });
            if (!o.pierce) { dead = true; hitPos = _c.clone(); }
            break;
          }
          if (dead) break;
        }
      } else if (!dead && o.owner === 'e' && !pl.dead) {
        _c.copy(pl.pos); _c.y += 1.0; segPoint(_a, _b, _c, _n);
        if (_n.distanceToSquared(_c) < 0.62 * 0.62) { dead = true; hitPos = _n.clone(); if (!o.radius) pl.hurt(o.dmg, s.pos, { shot: true }); }
      }
      s.pos.copy(_b); s.m.position.copy(_b);
      if (s.vel.lengthSq() > 0.01) s.m.quaternion.setFromUnitVectors(FWD, _n.copy(s.vel).normalize());
      // trails
      if (s.kind === 'orb') { g.fx.p(_b.x, _b.y, _b.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.35, 0.5 * (o.size || 1), 0.05, s.col.r, s.col.g, s.col.b, 0.8, 0, 2, 0, 0); } else if (s.kind === 'shell') { if (Math.random() < 0.6) g.fx.s(_b.x, _b.y, _b.z, 0, 0.3, 0, 0.9, 0.2, 0.7, 0.12, 0.11, 0.1, 0.3); g.fx.p(_b.x, _b.y, _b.z, 0, 0, 0, 0.12, 0.3, 0.1, 2.4, 0.9, 0.2, 1); } else if (s.kind === 'crescent') { g.fx.p(_b.x + (Math.random() - 0.5) * 2.6, _b.y - 0.3 + Math.random() * 0.6, _b.z + (Math.random() - 0.5) * 2.6, 0, 1.2, 0, 0.4, 0.12, 0.0, s.col.r, s.col.g, s.col.b, 1, 0, 1, 0, 7); }
      if (o.light && s.t < 6) g.fx.light(_b, s.col, o.light, 9, 0.05);
      if (dead) {
        const at = hitPos || s.pos;
        if (o.radius) {
          g.fx.explosion(at, o.radius * 0.36, s.col, 0.05); g.audio.play(o.kind === 'shell' ? 'boom' : 'blastHit', at); g.shake(0.25, at);
          if (o.owner === 'p') this.blast(at, o.radius, o.dmg, { color: s.col }); else if (pl.pos.distanceTo(at) < o.radius + 0.4) pl.hurt(o.dmg, at, { blast: true });
        } else if (hitPos) { g.fx.sparks(at, UP, 5, s.col, 6); g.fx.flash(at, 0.45, s.col, 0.09); }
        s.m.visible = false; this.pool[s.kind].push(s.m); this.shots.splice(i, 1);
      }
    }
  }
  clearShots() { for (const s of this.shots) { s.m.visible = false; this.pool[s.kind].push(s.m); } this.shots.length = 0; }
}
