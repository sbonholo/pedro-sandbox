// The reusable obstacle system. Every obstacle is a Piece: it owns solids, moves them each step, and tells bots
// how long it stays safe (`ttl`) and what is about to hit them (`threats`). Arenas are just lists of pieces,
// so a new obstacle is one new class here and nothing else in the game needs to change.
//
// Timing: cyclic machines read `M.hz` (the hazard clock) instead of plain time. The match speeds that clock up as
// it goes on, slows it, or runs it backwards, and every machine follows without jumping.
import { makeSolid, setYaw, setYawTilt, toWorld } from './shapes.js';
import { clamp, lerp, ease, TAU, wrapTau } from '../core/util.js';

const tmp = [0, 0, 0];

export class Piece {
  constructor(type) { this.type = type; this.solids = []; this.zone = ''; this.order = 0; this.rank = 0; this.danger = 0; this.fx = 0; }
  add(s) { s.piece = this; this.solids.push(s); return s; }
  update(M, dt) {}
  ttl(t) { return Infinity; }
  threats(pl, M, out) {}
  onStep(pl, M) {}
  affect(pl, M, dt) {}
}

// ---------------------------------------------------------------------------------------------------- Deck
// Anything you can stand on. `pos` is the middle of its top face. It can vanish and come back, tilt, spin,
// slide along a path, carry a belt, or break a moment after someone steps on it.
export class Deck extends Piece {
  constructor(o) {
    super('deck');
    const sh = o.shape;
    this.pos = [o.pos[0], o.pos[1], o.pos[2]]; this.base = this.pos.slice();
    this.yaw = o.yaw || 0; this.yaw0 = this.yaw;
    this.tax = o.tiltAxis ? o.tiltAxis[0] : 1; this.taz = o.tiltAxis ? o.tiltAxis[1] : 0; this.tilt = o.tilt || 0;
    this.motion = o.motion || null;
    this.zone = o.zone || ''; this.order = o.order || 0; this.rank = o.rank || 0; this.danger = o.danger || 0;
    this.tile = !!o.tile;           // floor events may drop it
    this.fragile = o.fragile || 0;  // seconds between the first step on it and the drop (0 = solid)
    this.respawn = o.respawn || 0;  // seconds until a fragile deck comes back (0 = never)
    this.state = 'on'; this.timer = 0; this.goneFor = 0; this.doom = Infinity; this.safe = false; this.cracked = false;
    this.drop = 0;                  // how far it has fallen (for drawing)
    this.ttlFn = o.ttlFn || null;
    this.checkpoint = o.checkpoint || 0; this.finish = !!o.finish; this.seq = o.seq || 0;
    this.solid = this.add(makeSolid(sh.kind, {
      hx: sh.hx || 1, hy: sh.hy || 0.5, hz: sh.hz || 1, r: sh.r || 1, poly: sh.poly || null, moving: !!o.motion,
      vis: Object.assign({ kind: 'deck', mat: 'floor' }, o.vis || {}),
    }));
    if (o.belt) { this.belt = o.belt; this.solid.surf = [0, o.belt]; this.danger += 1.5; }
    if (this.fragile) this.danger += 2.5;
    // Standing spots for bots, as offsets on the top face. Big decks list a few.
    this.nodes = o.nodes || [[0, 0]];
    this.place();
    this.solid.pp = this.solid.p.slice(); this.solid.pm = this.solid.m.slice();
  }
  place() {
    const s = this.solid, m = s.m;
    setYawTilt(m, this.yaw, this.tax, this.taz, this.tilt);
    s.p[0] = this.pos[0] - m[3] * s.hy; s.p[1] = this.pos[1] - m[4] * s.hy - this.drop; s.p[2] = this.pos[2] - m[5] * s.hy;
  }
  // Start the warning. After `warn` seconds the deck drops; it returns after `gone` seconds (Infinity = never).
  vanish(M, warn, gone = Infinity) {
    if (gone === Infinity) this.dead = true; // gone for good, even if it is away right now and due back
    if (this.state === 'on') {
      this.state = 'warn'; this.timer = warn; this.warnLen = warn; this.goneFor = gone; this.doom = M.t + warn;
      M.emit({ type: 'warn', piece: this });
    } else if (this.state === 'warn') {
      if (gone === Infinity) this.goneFor = Infinity;
      if (warn < this.timer) { this.timer = warn; this.doom = M.t + warn; }
    } else if (this.state === 'gone' && gone === Infinity) this.timer = Infinity;
  }
  onStep(pl, M) {
    if (this.fragile && this.state === 'on') { this.cracked = true; this.vanish(M, this.fragile, this.respawn || Infinity); M.emit({ type: 'crack', piece: this, x: this.pos[0], y: this.pos[1], z: this.pos[2] }); }
  }
  update(M, dt) {
    if (this.motion) this.motion(this, M, dt);
    if (this.belt) this.solid.surf[1] = this.belt * M.rate;
    if (this.state === 'warn') {
      this.timer -= dt; this.fx = 1 - clamp(this.timer / Math.min(this.warnLen, 2.2), 0, 1) * 0.6;
      if (this.timer <= 0) { this.state = 'gone'; this.solid.on = false; this.timer = this.goneFor; this.fallV = 0; this.fx = 0; M.emit({ type: 'drop', piece: this, x: this.pos[0], y: this.pos[1], z: this.pos[2], perm: this.goneFor === Infinity }); }
    } else if (this.state === 'gone') {
      this.fallV += 30 * dt; this.drop = Math.min(this.drop + this.fallV * dt, 60);
      this.timer -= dt;
      if (this.timer <= 0) { this.state = 'back'; this.timer = 0.7; this.drop = 3; M.emit({ type: 'rise', piece: this, x: this.pos[0], y: this.pos[1], z: this.pos[2] }); }
    } else if (this.state === 'back') {
      this.timer -= dt; this.drop = 3 * ease(clamp(this.timer / 0.7, 0, 1));
      if (this.timer <= 0) { this.state = 'on'; this.drop = 0; this.solid.on = true; this.doom = Infinity; this.cracked = false; this.safe = false; if (this.dead) this.vanish(M, 1.2, Infinity); }
    } else if (!this.tiltWarn) this.fx = Math.max(0, this.fx - dt * 3);
    this.place();
  }
  ttl(t) {
    if (this.state === 'gone' || this.state === 'back') return 0;
    let v = this.state === 'warn' ? this.timer : this.doom - t;
    if (this.ttlFn) v = Math.min(v, this.ttlFn(t, this.M));
    return v;
  }
  top(lx, lz, out) { return toWorld(this.solid, lx, this.solid.hy, lz, out); }
}

// Motions for decks. Each returns a function(deck, M, dt) that sets pos / yaw / tilt for this step.
export const Motion = {
  spin: (w) => (d, M) => { d.yaw = d.yaw0 + w * M.hz; },
  // Back and forth along a line from the deck's base to base + delta, resting at both ends.
  slide: (dx, dy, dz, period, phase = 0, rest = 0.22) => (d, M) => {
    let u = ((M.hz + phase * period) / period) % 1; if (u < 0) u += 1;
    const half = 0.5 - rest; // travelling takes `half` of the cycle each way
    let k;
    if (u < half) k = ease(u / half); else if (u < 0.5) k = 1; else if (u < 0.5 + half) k = 1 - ease((u - 0.5) / half); else k = 0;
    d.pos[0] = d.base[0] + dx * k; d.pos[1] = d.base[1] + dy * k; d.pos[2] = d.base[2] + dz * k;
  },
  orbit: (cx, cz, radius, w, a0, face = true) => (d, M) => {
    const a = a0 + w * M.hz;
    d.pos[0] = cx + Math.cos(a) * radius; d.pos[2] = cz + Math.sin(a) * radius;
    if (face) d.yaw = d.yaw0 - (a - a0);
  },
  // Mostly flat. Each cycle it warns, leans one way, comes back, then leans the other way.
  rock: (max, period, phase = 0) => (d, M) => {
    let u = ((M.hz + phase * period) / period) % 1; if (u < 0) u += 1;
    const lean = (a, b) => { const k = (u - a) / (b - a); return k <= 0 || k >= 1 ? 0 : k < 0.28 ? ease(k / 0.28) : k > 0.72 ? ease((1 - k) / 0.28) : 1; };
    const warn = (a) => (u > a - 0.07 && u < a + 0.02);
    d.tilt = max * (lean(0.2, 0.47) - lean(0.7, 0.97)) * (d.tiltScale == null ? 1 : d.tiltScale);
    d.tiltWarn = warn(0.2) || warn(0.7);
    if (d.tiltWarn && d.state === 'on') d.fx = 0.7;
    d.danger = Math.abs(d.tilt) > 0.12 || d.tiltWarn ? 4 : 0.5;
  },
  // Rides on the water: stays `lift` above it but never below `floor`.
  float: (lift, floor, amp = 0.12, phase = 0) => (d, M) => {
    d.pos[1] = Math.max(floor, M.water + lift) + Math.sin(M.clock * 1.3 + phase) * amp;
    d.tilt = Math.sin(M.clock * 0.9 + phase * 2) * 0.035;
  },
  both: (a, b) => (d, M, dt) => { a(d, M, dt); b(d, M, dt); },
};

// ---------------------------------------------------------------------------------------------------- Sweeper
// A hub with spinning padded bars. Low bars are jumped, high bars are slid under.
export class Sweeper extends Piece {
  constructor(o) {
    super('sweeper');
    this.pos = o.pos.slice(); this.w = o.w; this.ang0 = o.ang || 0; this.ang = this.ang0; this.parent = o.parent || null; this.off = o.off || [0, 0];
    this.hubR = o.hubR || 0.75; this.inner = o.inner == null ? this.hubR * 0.7 : o.inner; this.zone = o.zone || ''; this.order = o.order || 0;
    this.knock = o.knock || 6.5; this.active = true; this.sink = 0;
    const tall = o.bars.some((b) => b.hi) ? 1.05 : 0.62;
    this.hub = this.add(makeSolid('cyl', { r: this.hubR, hy: tall, walk: false, moving: !!o.parent, vis: { kind: 'hub', tower: !!o.noHub } }));
    this.hub.p[0] = this.pos[0]; this.hub.p[1] = this.pos[1] + tall; this.hub.p[2] = this.pos[2];
    if (o.noHub) this.hub.on = false;
    this.bars = o.bars.map((b) => {
      const s = this.add(makeSolid('box', { hx: b.len / 2, hy: 0.27, hz: 0.27, walk: false, knock: this.knock, moving: true, vis: { kind: 'bar', hi: !!b.hi } }));
      return { s, len: b.len, hi: !!b.hi, ang: b.ang || 0, y: b.hi ? 1.47 : 0.58, on: b.from == null, from: b.from };
    });
    this.reach = Math.max(...this.bars.map((b) => this.inner + b.len));
    this.update({ hz: 0, t: 0 }, 0);
    for (const s of this.solids) { s.pp = s.p.slice(); s.pm = s.m.slice(); }
  }
  update(M, dt) {
    if (this.parent) { const d = this.parent; d.top(this.off[0], this.off[1], tmp); this.pos[0] = tmp[0]; this.pos[1] = tmp[1]; this.pos[2] = tmp[2]; if (d.state === 'gone') this.active = false; else if (d.state === 'on') this.active = true; }
    if (!this.active) this.sink = Math.min(60, this.sink + (20 + this.sink * 2) * dt); else this.sink = Math.max(0, this.sink - 6 * dt);
    const y0 = this.pos[1] - this.sink, live = this.active && this.sink < 0.01;
    this.ang = this.ang0 + this.w * M.hz;
    this.hub.p[0] = this.pos[0]; this.hub.p[1] = y0 + this.hub.hy; this.hub.p[2] = this.pos[2];
    if (!this.hub.vis.tower) this.hub.on = live;
    setYaw(this.hub.m, this.ang);
    for (const b of this.bars) {
      if (!b.on && b.from != null && M.t >= b.from) { b.on = true; b.grow = 0; M.emit && M.emit({ type: 'arm', piece: this }); }
      const a = this.ang + b.ang, c = Math.cos(a), sn = Math.sin(a), r = this.inner + b.len / 2;
      b.s.p[0] = this.pos[0] + c * r; b.s.p[1] = y0 + b.y; b.s.p[2] = this.pos[2] - sn * r;
      setYaw(b.s.m, a);
      b.s.on = live && b.on;
    }
  }
  threats(pl, M, out) {
    if (!this.active) return;
    const dx = pl.x - this.pos[0], dz = pl.z - this.pos[2], d = Math.hypot(dx, dz);
    if (d > this.reach + 0.8 || d < this.inner - 0.4 || Math.abs(pl.y - this.pos[1]) > 2.4) return;
    const w = this.w * M.rate * M.intensity;
    if (Math.abs(w) < 0.02) return;
    const ap = Math.atan2(-dz, dx), half = (0.27 + 0.45) / Math.max(d, 0.8);
    for (const b of this.bars) {
      if (!b.on || d > this.inner + b.len + 0.6) continue;
      let gap = wrapTau((ap - (this.ang + b.ang)) * Math.sign(w));
      let th = gap > TAU - half ? 0 : (gap - half) / Math.abs(w);
      if (th < 2.5) out.push({ kind: 'bar', act: b.hi ? 'slide' : 'jump', tHit: Math.max(0, th), src: b });
    }
  }
}

// ---------------------------------------------------------------------------------------------------- Pusher
// A low wall that drives across a deck and back. Jump it or get pushed off the edge.
export class Pusher extends Piece {
  constructor(o) {
    super('pusher');
    this.a = o.a.slice(); this.b = o.b.slice(); this.period = o.period || 9; this.phase = o.phase || 0; this.zone = o.zone || ''; this.order = o.order || 0;
    const dx = this.b[0] - this.a[0], dz = this.b[2] - this.a[2]; this.len = Math.hypot(dx, dz); this.dx = dx / this.len; this.dz = dz / this.len;
    this.wall = this.add(makeSolid('box', { hx: o.width / 2, hy: (o.height || 1) / 2, hz: 0.32, walk: true, moving: true, vis: { kind: 'wall' } }));
    this.yaw = Math.atan2(this.dx, this.dz); // the wall's thin side faces the way it travels
    this.k = 0; this.dir = 1; this.speed = 0; this.active = true; this.sink = 0; this.parentDeck = o.parent || null;
    this.update({ hz: 0, t: 0, rate: 1, intensity: 1 }, 0);
    this.wall.pp = this.wall.p.slice(); this.wall.pm = this.wall.m.slice();
  }
  update(M, dt) {
    if (this.parentDeck) { const st = this.parentDeck.state; if (st === 'gone') this.active = false; else if (st === 'on') this.active = true; }
    if (!this.active) this.sink = Math.min(60, this.sink + (20 + this.sink * 2) * dt); else this.sink = Math.max(0, this.sink - 6 * dt);
    let u = ((M.hz + this.phase * this.period) / this.period) % 1; if (u < 0) u += 1;
    const rest = 0.16, half = 0.5 - rest;
    let k, moving = 0;
    if (u < half) { k = u / half; moving = 1; } else if (u < 0.5) k = 1; else if (u < 0.5 + half) { k = 1 - (u - 0.5) / half; moving = -1; } else k = 0;
    this.k = k; this.dir = moving; this.speed = this.len / (half * this.period);
    this.fx = (u > half + rest * 0.45 && u < 0.5) || u > 0.5 + half + rest * 0.45 ? 0.8 : moving ? 0.35 : 0;
    const s = this.wall;
    s.p[0] = lerp(this.a[0], this.b[0], k); s.p[1] = lerp(this.a[1], this.b[1], k) + s.hy - this.sink; s.p[2] = lerp(this.a[2], this.b[2], k);
    setYaw(s.m, this.yaw);
    s.on = this.active && this.sink < 0.01;
  }
  threats(pl, M, out) {
    if (!this.active || !this.dir) return;
    const s = this.wall, rx = pl.x - s.p[0], rz = pl.z - s.p[2];
    const along = (rx * this.dx + rz * this.dz) * this.dir, side = Math.abs(-rx * this.dz + rz * this.dx);
    if (side > s.hx + 0.3 || along < -0.3 || Math.abs(pl.y - (s.p[1] - s.hy)) > 1.6) return;
    const sp = this.speed * Math.abs(M.rate) * M.intensity;
    const th = (along - 0.75) / Math.max(0.5, sp);
    if (th < 2) out.push({ kind: 'bar', act: 'jump', tHit: Math.max(0, th), src: this });
  }
}

// ---------------------------------------------------------------------------------------------------- Jet
// A vent that warns, then blasts: straight up (geyser) or sideways (steam).
export class Jet extends Piece {
  constructor(o) {
    super('jet');
    this.pos = o.pos.slice(); this.r = o.r || 1.5; this.dir = o.dir || [0, 1, 0]; this.power = o.power || 15; this.period = o.period || 7; this.phase = o.phase || 0;
    this.parent = o.parent || null; this.off = o.off || [0, 0]; this.level = 0; this.blast = false; this.active = true; this.zone = o.zone || ''; this.kind = o.kind || 'steam';
    this.warn = 1.1; this.dur = o.dur || 1.0;
  }
  update(M, dt) {
    if (this.parent) { const d = this.parent; d.top(this.off[0], this.off[1], tmp); this.pos[0] = tmp[0]; this.pos[1] = tmp[1]; this.pos[2] = tmp[2]; this.active = d.state === 'on' || d.state === 'warn'; }
    let u = ((M.hz + this.phase * this.period) % this.period); if (u < 0) u += this.period;
    const t0 = this.period - this.dur - this.warn;
    const was = this.blast;
    this.blast = this.active && u >= t0 + this.warn;
    this.level = !this.active ? 0 : this.blast ? 2 : u >= t0 ? (u - t0) / this.warn : 0;
    this.tBlast = this.blast ? 0 : t0 + this.warn - u;
    if (this.blast && !was) M.emit({ type: 'jet', piece: this, x: this.pos[0], y: this.pos[1], z: this.pos[2], kind: this.kind });
  }
  affect(pl, M, dt) {
    if (!this.blast || pl.shieldT > 0) return;
    const dx = pl.x - this.pos[0], dz = pl.z - this.pos[2];
    if (this.dir[1] > 0.9) {
      if (dx * dx + dz * dz > this.r * this.r || pl.y < this.pos[1] - 0.6 || pl.y > this.pos[1] + 5) return;
      if (pl.vy < this.power) { pl.vy = Math.min(this.power, pl.vy + 90 * dt); pl.grounded = false; pl.ground = null; pl.coyote = 0; if (!pl.jetT || pl.jetT <= 0) M.emit({ type: 'launch', id: pl.id }); pl.jetT = 0.4; }
    } else {
      // a sideways cone, 7 m long
      const along = dx * this.dir[0] + dz * this.dir[2], side = Math.abs(-dx * this.dir[2] + dz * this.dir[0]);
      if (along < -0.5 || along > 7 || side > this.r || Math.abs(pl.y - this.pos[1]) > 2.2) return;
      const k = this.power * (1 - along / 9);
      pl.vx += this.dir[0] * k * 5 * dt; pl.vz += this.dir[2] * k * 5 * dt; pl.pushT = 0.25;
    }
  }
  threats(pl, M, out) {
    if (!this.active || this.level <= 0) return;
    if (this.dir[1] > 0.9) out.push({ kind: 'zone', x: this.pos[0], z: this.pos[2], r: this.r + 0.5, tHit: this.tBlast });
    else out.push({ kind: 'zone', x: this.pos[0] + this.dir[0] * 3, z: this.pos[2] + this.dir[2] * 3, r: 3.4, tHit: this.tBlast });
  }
}

// ---------------------------------------------------------------------------------------------------- Presser
// A hydraulic stamp. It warns, slams down, holds, and lifts. Being under it flattens you for a moment.
export class Presser extends Piece {
  constructor(o) {
    super('presser');
    this.pos = o.pos.slice(); this.hx = o.hx; this.hz = o.hz; this.period = o.period || 6.5; this.phase = o.phase || 0; this.lift = o.lift || 3.7; this.zone = o.zone || '';
    this.parent = o.parent || null; this.active = true; this.h = this.lift; this.stage = 'up';
    this.head = this.add(makeSolid('box', { hx: o.hx, hy: 0.7, hz: o.hz, walk: true, moving: true, vis: { kind: 'press' } }));
    this.update({ hz: 0, t: 0 }, 0);
    this.head.pp = this.head.p.slice();
  }
  update(M, dt) {
    if (this.parent) this.active = this.parent.state === 'on' || this.parent.state === 'warn';
    let u = ((M.hz + this.phase * this.period) % this.period); if (u < 0) u += this.period;
    const tw = this.period - 2.9; // warn 1.1, slam 0.12, hold 0.8, rise 0.88
    let st = 'up', h = this.lift;
    if (u >= tw) {
      const v = u - tw;
      if (v < 1.1) { st = 'warn'; h = this.lift + Math.sin(v * 30) * 0.03; } else if (v < 1.22) { st = 'slam'; h = this.lift * (1 - (v - 1.1) / 0.12); } else if (v < 2.02) { st = 'down'; h = 0; } else { st = 'rise'; h = this.lift * ease((v - 2.02) / 0.88); }
      this.tHit = st === 'warn' ? 1.1 - v : 0;
    }
    if (!this.active) { st = 'up'; h = this.lift; }
    const prev = this.stage; this.stage = st; this.h = h; this.fx = st === 'warn' ? 1 : 0;
    const s = this.head;
    s.p[0] = this.pos[0]; s.p[1] = this.pos[1] + h + 0.7; s.p[2] = this.pos[2];
    s.on = this.active && st !== 'slam';
    if (st === 'down' && prev !== 'down' && M.players) {
      M.emit({ type: 'slam', piece: this, x: this.pos[0], y: this.pos[1], z: this.pos[2] });
      for (const pl of M.players) {
        if (!pl.alive || pl.shieldT > 0) continue;
        const dx = pl.x - this.pos[0], dz = pl.z - this.pos[2];
        if (Math.abs(dx) < this.hx + 0.3 && Math.abs(dz) < this.hz + 0.3 && pl.y > this.pos[1] - 0.6 && pl.y < this.pos[1] + 2.2) {
          const l = Math.hypot(dx, dz) || 1, ox = Math.abs(dx) / this.hx > Math.abs(dz) / this.hz;
          // shove out of the nearest side so nobody ends up inside the stamp
          if (ox) { pl.x = this.pos[0] + Math.sign(dx || 1) * (this.hx + 0.5); } else { pl.z = this.pos[2] + Math.sign(dz || 1) * (this.hz + 0.5); }
          pl.vx = dx / l * 5; pl.vz = dz / l * 5; pl.vy = 3; pl.stunT = 1.2; pl.flatT = 1.2; pl.hitCd = 0.6; pl.slideT = 0; pl.stats.hits++;
          M.emit({ type: 'hit', id: pl.id, x: pl.x, y: pl.y, z: pl.z, hard: true });
        }
      }
    }
  }
  threats(pl, M, out) {
    if (!this.active || (this.stage !== 'warn' && this.stage !== 'down')) return;
    out.push({ kind: 'zone', x: this.pos[0], z: this.pos[2], r: Math.max(this.hx, this.hz) + 0.7, tHit: this.stage === 'warn' ? this.tHit : 0 });
  }
}

// ---------------------------------------------------------------------------------------------------- Fallers
// Things dropping from above. A ring on the floor shows where; the hit throws nearby players.
export class Fallers extends Piece {
  constructor() { super('fallers'); this.drops = []; this.serial = 0; }
  spawn(M, x, y, z, delay, r = 2.3) { this.drops.push({ id: ++this.serial, x, y, z, t: delay, dur: delay, r }); }
  update(M, dt) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.t -= dt;
      if (d.t > 0) continue;
      this.drops.splice(i, 1);
      M.emit({ type: 'impact', x: d.x, y: d.y, z: d.z, r: d.r });
      for (const pl of M.players) {
        if (!pl.alive || pl.shieldT > 0) continue;
        const dx = pl.x - d.x, dz = pl.z - d.z, l = Math.hypot(dx, dz);
        if (l > d.r || Math.abs(pl.y - d.y) > 2.6) continue;
        const nx = l > 0.05 ? dx / l : 1, nz = l > 0.05 ? dz / l : 0;
        pl.vx = nx * 9.5; pl.vz = nz * 9.5; pl.vy = 7; pl.grounded = false; pl.ground = null; pl.coyote = 0; pl.stunT = 0.7; pl.hitCd = 0.6; pl.slideT = 0; pl.stats.hits++;
        M.emit({ type: 'hit', id: pl.id, x: pl.x, y: pl.y, z: pl.z, hard: true });
      }
    }
  }
  threats(pl, M, out) {
    for (const d of this.drops) { const dx = pl.x - d.x, dz = pl.z - d.z; if (dx * dx + dz * dz < (d.r + 2) * (d.r + 2)) out.push({ kind: 'zone', x: d.x, z: d.z, r: d.r + 0.5, tHit: d.t }); }
  }
}

// A plain solid that is only in the way (towers, rails, hurdles, beams).
export class Block extends Piece {
  constructor(o) {
    super('block');
    const sh = o.shape;
    this.zone = o.zone || '';
    this.solid = this.add(makeSolid(sh.kind, { hx: sh.hx || 1, hy: sh.hy || 0.5, hz: sh.hz || 1, r: sh.r || 1, poly: sh.poly || null, walk: !!o.walk, vis: Object.assign({ kind: 'block' }, o.vis || {}) }));
    this.solid.p = o.pos.slice(); setYaw(this.solid.m, o.yaw || 0);
    this.solid.pp = this.solid.p.slice(); this.solid.pm = this.solid.m.slice();
    this.parent = o.parent || null;
  }
  update(M, dt) { if (this.parent && this.parent.state === 'gone') this.solid.on = false; else if (this.parent && this.parent.state === 'on') this.solid.on = true; }
}
