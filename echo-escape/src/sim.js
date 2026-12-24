// Pure game rules: no graphics, no clock, same input always gives the same result.
export const HZ = 60, LOOP = 600, SPEED = 4.4, R = 0.3, QUICK = 120;
const DOOR = { A: 'a', B: 'b', C: 'c', H: 'h', X: 's' };
const BRIDGE = { 1: 'a', 2: 'b', 3: 'c' };

export function parseRoom(level) {
  const rows = level.map, h = rows.length, w = rows[0].length;
  const room = { w, h, cells: [], plates: [], doors: [], bridges: [], lasers: [], start: null, exit: null, cog: null };
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const c = rows[z][x];
    let type = 'floor', ch = null;
    if (c === '#') type = 'wall';
    else if (c === '_') type = 'gap';
    else if (DOOR[c]) { type = 'door'; ch = DOOR[c]; room.doors.push({ x, z, ch }); }
    else if (BRIDGE[c]) { type = 'bridge'; ch = BRIDGE[c]; room.bridges.push({ x, z, ch }); }
    else if ('abchs'.includes(c)) room.plates.push({ x, z, ch: c, need: c === 'h' ? 2 : 1, quick: c === 's' });
    else if (c === 'S') room.start = { x, z };
    else if (c === 'E') room.exit = { x, z };
    else if (c === '*') room.cog = { x, z };
    room.cells.push({ x, z, type, ch });
  }
  room.lasers = (level.lasers || []).map(([x, z, dx, dz]) => ({ x, z, dx, dz }));
  return room;
}

export class World {
  constructor(room, echoes = []) {
    this.room = room;
    this.echoes = echoes;
    this.reset();
  }
  reset() {
    const s = this.room.start;
    this.tick = 0;
    this.p = { x: s.x, z: s.z, rot: 0, moving: false };
    this.rec = { x: [s.x], z: [s.z], rot: [0], zap: false };
    this.on = { a: false, b: false, c: false, h: false, s: false };
    this.count = {};
    this.quickUntil = -1;
    this.doorOpen = this.room.doors.map(() => false);
    this.inside = new Map();
    this.cogBy = -1;           // -1 nobody, 0..n echo, 99 player
    this.beams = this.room.lasers.map(() => 0);
    this.events = [];
    this.settle(true);
  }
  cell(x, z) {
    const { w, h, cells } = this.room;
    return x < 0 || z < 0 || x >= w || z >= h ? null : cells[z * w + x];
  }
  echoAt(e, t = this.tick) {
    const i = Math.min(t, e.x.length - 1);
    return { x: e.x[i], z: e.z[i], rot: e.rot[i], done: t >= e.x.length - 1 };
  }
  actors() {
    const list = this.echoes.map((e, i) => ({ ...this.echoAt(e), id: i }));
    list.push({ x: this.p.x, z: this.p.z, id: 99 });
    return list;
  }
  solid(c) {
    if (!c) return true;
    if (c.type === 'wall' || c.type === 'gap') return true;
    if (c.type === 'bridge') return !this.on[c.ch];
    if (c.type === 'door') return !this.doorOpen[this.room.doors.findIndex(d => d.x === c.x && d.z === c.z)];
    return false;
  }
  // Works out plates, doors and beams from where everybody stands now.
  settle(first) {
    const A = this.actors();
    for (const p of this.room.plates) {
      const key = p.x + ',' + p.z;
      const now = A.filter(a => Math.abs(a.x - p.x) < 0.56 && Math.abs(a.z - p.z) < 0.56).map(a => a.id);
      const was = this.inside.get(key) || [];
      if (p.quick) {
        if (!first && now.some(id => !was.includes(id))) { this.quickUntil = this.tick + QUICK; this.events.push('press'); }
        const on = this.tick < this.quickUntil;
        if (this.on.s && !on) this.events.push('release');
        this.on.s = on;
      } else {
        const on = now.length >= p.need;
        if (on !== this.on[p.ch] && !first) this.events.push(on ? 'press' : 'release');
        else if (now.length > was.length && !first) this.events.push('half');
        this.on[p.ch] = on;
      }
      this.count[key] = now.length;
      this.inside.set(key, now);
    }
    this.room.doors.forEach((d, i) => {
      const held = this.doorOpen[i] && A.some(a => Math.abs(a.x - d.x) < 0.78 && Math.abs(a.z - d.z) < 0.78);
      const open = this.on[d.ch] || held;
      if (open !== this.doorOpen[i] && !first) this.events.push(open ? 'open' : 'close');
      this.doorOpen[i] = open;
    });
    this.room.lasers.forEach((l, i) => { this.beams[i] = this.beam(l); });
  }
  // Beam length measured from the emitter cell centre.
  beam(l) {
    let n = 1;
    for (; ; n++) {
      const c = this.cell(l.x + l.dx * n, l.z + l.dz * n);
      if (!c || c.type === 'wall') break;
      if (c.type === 'door' && this.solid(c)) break;
    }
    let len = n - 0.5;
    for (const e of this.echoes) {
      const q = this.echoAt(e);
      const along = (q.x - l.x) * l.dx + (q.z - l.z) * l.dz;
      const side = Math.abs((q.x - l.x) * l.dz) + Math.abs((q.z - l.z) * l.dx);
      if (side < 0.37 && along > 0.3 && along - 0.3 < len) len = Math.max(0.5, along - 0.3);
    }
    return len;
  }
  // ix, iz: stick direction, length 0..1. Returns null | 'win' | 'zap' | 'fall' | 'time'
  step(ix, iz) {
    this.events.length = 0;
    const p = this.p;
    const m = Math.hypot(ix, iz);
    p.moving = m > 0.12;
    if (p.moving) {
      const k = Math.min(1, m) * SPEED / HZ / m;
      p.x += ix * k; p.z += iz * k;
      p.rot = Math.atan2(ix, iz);
    }
    const under = this.cell(Math.round(p.x), Math.round(p.z));
    const falling = under && under.type === 'bridge' && !this.on[under.ch];
    if (!falling) for (let n = 0; n < 3; n++) this.pushOut(p);
    this.tick++;
    this.rec.x.push(p.x); this.rec.z.push(p.z); this.rec.rot.push(p.rot);
    this.settle();
    if (this.cogBy < 0 && this.room.cog) {
      const g = this.room.cog;
      for (const a of this.actors()) if (Math.hypot(a.x - g.x, a.z - g.z) < 0.55) { this.cogBy = a.id; this.events.push('cog'); break; }
    }
    if (falling) return 'fall';
    for (let i = 0; i < this.room.lasers.length; i++) {
      const l = this.room.lasers[i];
      const along = (p.x - l.x) * l.dx + (p.z - l.z) * l.dz;
      const side = Math.abs((p.x - l.x) * l.dz) + Math.abs((p.z - l.z) * l.dx);
      if (side < 0.27 && along > 0.2 && this.beams[i] > along + 0.1) { this.rec.zap = true; return 'zap'; }
    }
    if (Math.hypot(p.x - this.room.exit.x, p.z - this.room.exit.z) < 0.42) return 'win';
    if (this.tick >= LOOP) return 'time';
    return null;
  }
  pushOut(p) {
    const cx = Math.round(p.x), cz = Math.round(p.z);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (!this.solid(this.cell(x, z))) continue;
      const nx = Math.max(x - 0.5, Math.min(p.x, x + 0.5)), nz = Math.max(z - 0.5, Math.min(p.z, z + 0.5));
      let dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d >= R) continue;
      if (d < 1e-6) { // centre is inside the block: leave by the nearest side
        const ox = p.x - x, oz = p.z - z;
        if (Math.abs(ox) > Math.abs(oz)) p.x = x + Math.sign(ox || 1) * (0.5 + R); else p.z = z + Math.sign(oz || 1) * (0.5 + R);
      } else { p.x += dx / d * (R - d); p.z += dz / d * (R - d); }
    }
  }
}
