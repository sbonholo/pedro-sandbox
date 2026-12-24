// All the rules. No graphics, so the whole adventure can also be played by a test script.
import { REGIONS, TYPES, MISSIONS, missionGoal, BOSSES, sizeOf, needXp, valueOf, SKINS } from './data.js';
import { layout, clampTo, regionAt, rng } from './world.js';
const TAU = Math.PI * 2, CELL = 16, key = (x, z) => (Math.floor(x / CELL) + 500) * 1000 + Math.floor(z / CELL) + 500;
const cache = []; const land = i => cache[i] || (cache[i] = layout(i));
// object states
export const IDLE = 0, PULL = 1, ORBIT = 2, FLY = 3, GONE = 4, GROW = 5;
export const RIVALS = ['Gale', 'Blusterina', 'Sir Gust', 'Whirly', 'Breezus', 'Puff Daddy-O'];

export class Game {
  // mode: story | rush | versus
  constructor(mode, save, region = 0, seed = Date.now()) {
    this.mode = mode; this.save = save; this.region = region; this.rnd = rng(seed); this.ev = []; this.t = 0; this.time = mode === 'story' ? Infinity : 90; this.over = false;
    this.lands = mode === 'story' ? REGIONS.map((_, i) => i) : [region]; this.objs = []; this.grid = new Map(); this.busy = []; this.gone = []; this.movers = [];
    for (const i of this.lands) land(i).objs.forEach((o, n) => { const T = TYPES[o.t], q = { id: this.objs.length, n, reg: i, t: o.t, T, x: o.x + REGIONS[i].x, z: o.z + REGIONS[i].z, y: 0, r: o.r, rot: o.rot, k: o.k, s: 1, st: IDLE, need: T.need, tm: 0, wob: 0, lane: o.lane, tilt: 0 }; q.hx = q.x; q.hz = q.z; q.hr = q.rot; this.objs.push(q); this.addGrid(q); if (T.run || T.drive) this.movers.push(q); });
    this.shots = []; this.foes = []; this.pick = []; this.warn = []; this.boss = null; this.spawnT = 6; this.storms = [];
    const r = REGIONS[region], L = mode === 'story' ? save.level : r.lo;
    if (mode === 'story') { const s = this.storm(this.home(region), L, save.skin, true); s.xp = save.xp; this.calm = 0; }
    else {
      const n = mode === 'versus' ? 2 : 1, at = k => [r.x + Math.cos(k * TAU / 5 + 1.57) * r.R * 0.55, r.z + Math.sin(k * TAU / 5 + 1.57) * r.R * 0.55];
      for (let k = 0; k < n; k++) this.storm(at(k ? 2 : 0), L, k ? (save.skin === 'rain' ? 'fire' : 'rain') : save.skin, true, k ? 'Player 2' : (n > 1 ? 'Player 1' : 'You'));
      const free = SKINS.filter(q => !this.storms.some(s => s.skin === q.id)); for (let k = n; k < 5; k++) this.storm(at(n === 1 ? k : [0, 0, 1, 3, 4][k]), L, free[(k * 3 + region) % free.length].id, false, RIVALS[(k + region) % RIVALS.length]);
    }
  }
  home(i) { const r = REGIONS[i]; if (i === 0) return [r.x, r.z + 1]; const p = REGIONS[i - 1], d = Math.hypot(p.x - r.x, p.z - r.z); return [r.x + (p.x - r.x) / d * (r.R - 14), r.z + (p.z - r.z) / d * (r.R - 14)]; }
  storm([x, z], level, skin, human, name = '') {
    const u = this.mode === 'versus' || !human ? { pull: 1, speed: 1, power: 1, heart: 1 } : this.save.ups;
    const s = { id: this.storms.length, x, z, vx: 0, vz: 0, level, s: sizeOf(level), xp: 0, human, name, skin, ups: u, hpMax: 4 + u.heart, hp: 4 + u.heart, ammo: [], inv: 2, dash: 0, dashCd: 0, dx: 0, dz: 1, fireCd: 0, combo: 0, comboT: 0, best: 0, score: 0, aiT: 0, tx: x, tz: z, perkT: 0, stun: 0, slow: 0, bigT: 0 };
    this.storms.push(s); return s;
  }
  addGrid(o) { const k = key(o.x, o.z); let g = this.grid.get(k); if (!g) this.grid.set(k, g = new Set()); g.add(o); o.gk = k; }
  delGrid(o) { const g = this.grid.get(o.gk); if (g) g.delete(o); o.gk = null; }
  near(x, z, r, fn) { const a = Math.floor((x - r) / CELL), b = Math.floor((x + r) / CELL), c = Math.floor((z - r) / CELL), d = Math.floor((z + r) / CELL); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const g = this.grid.get((i + 500) * 1000 + j + 500); if (g) for (const o of g) fn(o); } }
  emit(type, o) { this.ev.push({ type, ...o }); }
  get me() { return this.storms[0]; }

  step(dt, inputs) {
    if (this.over) return; this.t += dt;
    if (this.mode !== 'story') { this.time -= dt; if (this.time <= 0) { this.time = 0; this.over = true; this.emit('over', {}); return; } }
    this.storms.forEach((s, i) => this.moveStorm(s, s.human ? inputs[i] || {} : this.think(s, dt), dt));
    if (this.mode === 'story') { const r = regionAt(this.me.x, this.me.z); if (r !== this.region) { this.region = r; this.save.region = r; this.foes.length = 0; this.shots.length = 0; if (this.boss) { this.boss = null; } this.emit('land', { r }); } } else this.clash();
    this.moveThings(dt); this.moveObjs(dt); this.moveFoes(dt); this.moveShots(dt); this.moveBoss(dt); this.movePicks(dt);
  }
  // ---------- storms ----------
  moveStorm(s, inp, dt) {
    const skin = s.skin; s.s += (sizeOf(s.level) - s.s) * Math.min(1, dt * 4); s.inv = Math.max(0, s.inv - dt); s.dash = Math.max(0, s.dash - dt); s.dashCd = Math.max(0, s.dashCd - dt); s.fireCd -= dt; s.bigT -= dt; s.stun = Math.max(0, s.stun - dt);
    s.comboT -= dt; if (s.comboT <= 0 && s.combo) { if (s.combo >= 8) this.emit('comboEnd', { s, n: s.combo }); s.combo = 0; }
    let m = Math.hypot(inp.x || 0, inp.z || 0), ix = 0, iz = 0; if (m > 0.1 && !s.stun) { const k = Math.min(1, m) / m; ix = inp.x * k; iz = inp.z * k; s.dx = inp.x / m; s.dz = inp.z / m; }
    if (inp.dash && s.dashCd <= 0 && !s.stun) { s.dash = 0.34; s.dashCd = skin === 'night' ? 1.1 : 2.2; this.emit('dash', { s }); this.shots = this.shots.filter(q => q.mine || Math.hypot(q.x - s.x, q.z - s.z) > s.s * 4); }
    const v = (8 + 2.5 * s.s) * (1 + 0.07 * s.ups.speed) * (s.human ? 1 : 0.86); if (s.dash > 0) { ix = s.dx * 2.9; iz = s.dz * 2.9; }
    const a = Math.min(1, dt * (s.dash > 0 ? 30 : 9)); s.vx += (ix * v - s.vx) * a; s.vz += (iz * v - s.vz) * a; const [x, z] = clampTo(s.x + s.vx * dt, s.z + s.vz * dt, this.save.beaten, this.mode === 'story' ? -1 : this.region); s.x = x; s.z = z;
    // eat
    const pr = s.s * 1.5 * (1 + 0.09 * s.ups.pull) * (skin === 'boss' ? 1.3 : 1) + (s.dash > 0 ? s.s * 0.5 : 0); let big = null;
    this.near(s.x, s.z, pr + 7, o => { if (o.st !== IDLE && o.st !== GROW) return; const d = Math.hypot(o.x - s.x, o.z - s.z); if (d > pr + o.r * 0.55) return; if (o.need <= s.level) { this.delGrid(o); o.st = PULL; o.tm = 0; o.by = s; o.a = Math.atan2(o.z - s.z, o.x - s.x); o.d = d; o.y0 = o.y; this.busy.push(o); } else { o.wob = 1; if (!big || o.need < big.need) big = o; } });
    if (big && s.human && s.bigT <= 0) { s.bigT = 1.1; this.emit('big', { s, o: big }); }
    if (inp.fire && s.fireCd <= 0 && s.ammo.length && !s.stun) this.throwAt(s);
    // perks
    s.perkT += dt;
    if (skin === 'rain' && s.perkT > 15) { s.perkT = 0; if (s.hp < s.hpMax) { s.hp++; this.emit('heal', { s }); } }
    if (skin === 'zap' && s.perkT > 1.8) { const e = this.target(s, s.s * 9); if (e && !e.T) { s.perkT = 0; this.emit('bolt', { s, x: e.x, z: e.z, h: e.h || 2 }); this.damage(e, 2 + s.ups.power * 0.5, s); } }
  }
  target(s, range) { let b = null, bd = range; const see = (e, extra = 0) => { const d = Math.hypot(e.x - s.x, e.z - s.z) - extra; if (d < bd) { bd = d; b = e; } }; if (this.boss && !this.boss.hide) see(this.boss, this.boss.r); for (const f of this.foes) see(f); for (const q of this.storms) if (q !== s && q.inv <= 0 && this.mode !== 'story') see(q); return b; }
  throwAt(s) {
    let e = this.target(s, s.s * 13); if (!e) { let bd = 1e9; this.near(s.x, s.z, s.s * 7, o => { if (o.st !== IDLE || o.need <= s.level || o.need > s.level + 7) return; const d = Math.hypot(o.x - s.x, o.z - s.z); if (d < s.s * 7 && d < bd) { bd = d; e = o; } }); }
    const o = s.ammo.shift(); s.fireCd = 0.15; o.st = FLY; o.tm = 0; o.goal = e; const d = e ? Math.hypot(e.x - o.x, e.z - o.z) || 1 : 1, v = 34 + s.s * 9, dx = e ? (e.x - o.x) / d : s.dx, dz = e ? (e.z - o.z) / d : s.dz; o.vx = dx * v; o.vz = dz * v; o.v = v; o.vy = 5 + s.s; this.emit('throw', { s, o });
  }
  gain(s, o) {
    s.combo++; s.comboT = 1.7; s.best = Math.max(s.best, s.combo); const val = valueOf(o.T.need), mult = 1 + Math.min(4, Math.floor(s.combo / 10)); s.xp += val * (this.mode === 'story' ? 1 : 5.4); s.score += Math.max(1, Math.round(o.T.need * o.T.need / (REGIONS[o.reg].lo + 2) * mult));
    if (this.mode === 'story') { const sv = this.save; sv.coins += Math.ceil((1 + o.T.need / 9) * (1 + (mult - 1) * 0.35) * (s.skin === 'candy' ? 1.5 : 1)); sv.eaten++; if (o.reg < 5 && sv.beaten <= o.reg && !this.boss) { sv.mess[o.reg] = Math.min(1, sv.mess[o.reg] + val / REGIONS[o.reg].goal); if (sv.mess[o.reg] >= 1 && o.reg === this.region) this.callBoss(); } this.mission('eat', 1, o.t); this.mission('combo', s.combo); }
    if (s.human) this.emit('eat', { s, o, mult });
    const cap = this.mode === 'story' ? REGIONS[Math.min(4, this.save.beaten)].hi + 1 : REGIONS[this.region].hi + 6;
    while (s.xp >= needXp(s.level) && s.level < cap) { s.xp -= needXp(s.level); s.level++; if (s.hp < s.hpMax) s.hp++; if (s.human) this.emit('level', { s }); } if (s.level >= cap) s.xp = Math.min(s.xp, needXp(s.level) * 0.99);
    if (this.mode === 'story') { this.save.level = s.level; this.save.xp = s.xp; }
  }
  mission(kind, n, t) { MISSIONS[this.region].forEach((m, i) => { if (m[0] !== kind || (kind === 'eat' && m[1] !== t)) return; const p = this.save.prog[this.region], g = missionGoal(m); if (p[i] >= g) return; p[i] = kind === 'combo' ? Math.max(p[i], n) : p[i] + n; if (p[i] >= g) { p[i] = g; const c = 80 + this.region * 90; this.save.coins += c; this.emit('mission', { m, c }); } }); }
  hurt(s, n = 1, fx, fz) {
    if (s.inv > 0 || s.dash > 0) return false; s.hp -= n; s.inv = 1.3; s.combo = 0; for (let k = 0; k < 3 && s.ammo.length; k++) this.lose(s.ammo.pop()); if (fx !== undefined) { const d = Math.hypot(s.x - fx, s.z - fz) || 1; s.vx += (s.x - fx) / d * 20 * Math.sqrt(s.s); s.vz += (s.z - fz) / d * 20 * Math.sqrt(s.s); } this.emit('hurt', { s });
    if (s.hp <= 0) { s.hp = s.hpMax; s.inv = 3; while (s.ammo.length) this.lose(s.ammo.pop()); if (this.mode === 'story') { const c = Math.floor(this.save.coins * 0.08); this.save.coins -= c; if (this.boss) { this.boss.hp = Math.min(this.boss.max, this.boss.hp + this.boss.max * 0.2); this.boss.st = 'walk'; this.boss.t = 2.5; this.boss.hide = false; } this.shots.length = 0; const p = this.boss ? [REGIONS[this.region].x * 2 - this.boss.x, REGIONS[this.region].z * 2 - this.boss.z] : this.home(this.region); [s.x, s.z] = clampTo(p[0], p[1], this.save.beaten); this.emit('down', { s, c }); } else { this.scatter(s); this.emit('down', { s, c: 0 }); } }
    return true;
  }
  scatter(s) { const r = REGIONS[this.region], a = this.rnd() * TAU; s.x = r.x + Math.cos(a) * r.R * 0.7; s.z = r.z + Math.sin(a) * r.R * 0.7; s.vx = s.vz = 0; s.inv = 3; }
  clash() { const S = this.storms; for (let i = 0; i < S.length; i++) for (let j = 0; j < S.length; j++) { const a = S[i], b = S[j]; if (a === b || a.level < b.level + 2 || b.inv > 0 || a.inv > 0) continue; if (Math.hypot(a.x - b.x, a.z - b.z) < a.s * 1.25) { const c = Math.round(b.score * 0.2); b.score -= c; a.score += c; this.emit('gobble', { a, b, c }); while (b.ammo.length) this.lose(b.ammo.pop()); this.scatter(b); } } }
  think(s, dt) { // rival storms
    s.aiT -= dt; if (s.aiT <= 0) { s.aiT = 0.45 + this.rnd() * 0.3; let best = -1e9; for (const o of this.storms) { if (o === s) continue; const d = Math.hypot(o.x - s.x, o.z - s.z); if (o.level >= s.level + 2 && d < o.s * 5) { s.tx = s.x * 2 - o.x; s.tz = s.z * 2 - o.z; best = 1e9; } else if (s.level >= o.level + 2 && d < s.s * 7 && o.inv <= 0 && best < 50) { best = 50; s.tx = o.x; s.tz = o.z; } }
      if (best < 50) { this.near(s.x, s.z, 26 + s.s * 4, o => { if (o.st !== IDLE || o.need > s.level) return; const v = o.need * 1.2 - Math.hypot(o.x - s.x, o.z - s.z) / s.s + this.rnd() * 3; if (v > best) { best = v; s.tx = o.x; s.tz = o.z; } }); if (best < -1e8) { const r = REGIONS[this.region], a = this.rnd() * TAU; s.tx = r.x + Math.cos(a) * r.R * 0.6; s.tz = r.z + Math.sin(a) * r.R * 0.6; s.aiT = 2; } } }
    const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz) || 1, e = this.target(s, s.s * 7); return { x: dx / d * Math.min(1, d), z: dz / d * Math.min(1, d), fire: !!e && s.ammo.length > 5 && Math.sin(this.t * 1.3 + s.id * 2) > 0.55 };
  }
  // ---------- objects ----------
  lose(o) { o.st = GONE; o.tm = this.boss ? 7 + this.rnd() * 5 : this.mode === 'story' ? 32 : 14; o.s = 0; this.gone.push(o); o.dirty = true; }
  moveThings(dt) {
    const v = this.storms; for (const o of this.movers) {
      if (o.st !== IDLE) continue; let s = null, bd = 1e9; for (const q of v) { const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < bd) { bd = d; s = q; } } if (bd > 30 + s.s * 14) continue; const T = o.T; let mv = 0;
      if (T.drive) { const c = REGIONS[o.reg]; mv = T.drive; let nx = o.x + Math.sin(o.rot) * mv * dt, nz = o.z + Math.cos(o.rot) * mv * dt; if (Math.hypot(nx - c.x, nz - c.z) > 170) { nx = 2 * c.x - o.x + (Math.cos(o.rot) * 0); nz = 2 * c.z - o.z; if (Math.abs(Math.sin(o.rot)) > 0.5) nz = o.z; else nx = o.x; } o.x = nx; o.z = nz; }
      else { o.ph = (o.ph || o.id) + dt; if (bd < s.s * 3.6 + 3) { const a = Math.atan2(o.x - s.x, o.z - s.z) + Math.sin(o.ph * 3) * 0.5; turn(o, a, dt * 9); mv = T.run; } else { if (Math.sin(o.ph * 0.7) > 0.3) { mv = T.run * 0.25; o.rot += Math.sin(o.ph * 0.9) * dt; } if (Math.hypot(o.x - o.hx, o.z - o.hz) > 12) { turn(o, Math.atan2(o.hx - o.x, o.hz - o.z), dt * 3); mv = T.run * 0.4; } } const c = REGIONS[o.reg], nx = o.x + Math.sin(o.rot) * mv * dt, nz = o.z + Math.cos(o.rot) * mv * dt; if (Math.hypot(nx - c.x, nz - c.z) < c.R - 4) { o.x = nx; o.z = nz; } o.y = mv > T.run * 0.3 ? Math.abs(Math.sin(o.ph * 11)) * 0.16 * T.h : 0; }
      if (key(o.x, o.z) !== o.gk) { this.delGrid(o); this.addGrid(o); } o.dirty = true;
    }
  }
  moveObjs(dt) {
    let w = 0; const B = this.busy; for (let i = 0; i < B.length; i++) { const o = B[i], s = o.by; o.dirty = true; let keep = true;
      if (o.st === PULL) { o.tm += dt / 0.5; const t = Math.min(1, o.tm), e = t * t; o.a += dt * (4 + 9 * t); const rd = o.d + (s.s * 0.95 - o.d) * t; o.x = s.x + Math.cos(o.a) * rd; o.z = s.z + Math.sin(o.a) * rd; const H = s.s * 1.5; o.y = e * H; o.tilt += dt * 7 * t; o.rot += dt * 8 * t; o.s = 1 + (Math.min(1, s.s * 0.62 / o.T.h) - 1) * e; if (t >= 1) { this.gain(s, o); const cap = 9 + s.ups.power; if (s.ammo.length >= cap) this.lose(s.ammo.shift()); s.ammo.push(o); o.st = ORBIT; o.oh = 0.35 + this.rnd() * 1.7; o.ov = 4.4 + this.rnd() * 1.6; } }
      else if (o.st === ORBIT) { o.a += dt * o.ov; const rd = s.s * (0.62 + o.oh * 0.42); o.x = s.x + Math.cos(o.a) * rd; o.z = s.z + Math.sin(o.a) * rd; o.y += (o.oh * s.s - o.y) * Math.min(1, dt * 6); o.tilt += dt * 3; o.rot += dt * 4; o.s += (Math.min(1, s.s * 0.62 / o.T.h) - o.s) * Math.min(1, dt * 6); }
      else if (o.st === FLY) { o.tm += dt; const g = o.goal, live = g && (g.T ? g.st === IDLE : g.hp > 0); if (live) { const d = Math.hypot(g.x - o.x, g.z - o.z) || 1, k = Math.min(1, dt * 14); o.vx += ((g.x - o.x) / d * o.v - o.vx) * k; o.vz += ((g.z - o.z) / d * o.v - o.vz) * k; o.y += ((g.T ? g.T.h * 0.4 : (g.h || g.s * 1.2)) - o.y) * Math.min(1, dt * 9); if (d < (g.r || g.s || 1) + o.v * dt + 0.3) { this.land(o, g, s); keep = false; } } else { o.vy -= 26 * dt; o.y += o.vy * dt; if (o.y <= 0 || o.tm > 2) { this.emit('hit', { x: o.x, z: o.z, y: 0.3, s: s.s, o }); this.lose(o); keep = false; } } o.x += o.vx * dt; o.z += o.vz * dt; o.tilt += dt * 15; }
      if (o.st === GONE) keep = false; if (keep) B[w++] = o; }
    B.length = w; w = 0; const V = this.gone; for (const o of V) { o.tm -= dt; let ok = o.tm <= 0; if (ok && !this.boss) for (const s of this.storms) if (s.human && Math.hypot(o.hx - s.x, o.hz - s.z) < (this.mode === 'story' ? 16 : 9) + s.s * (this.mode === 'story' ? 9 : 4)) ok = false; if (ok) { o.st = GROW; o.x = o.hx; o.z = o.hz; o.rot = o.hr; o.y = 0; o.tilt = 0; o.s = 0.01; o.need = o.T.need; o.wob = 0; this.addGrid(o); B.push(o); } else V[w++] = o; } V.length = w;
    for (let i = B.length - 1; i >= 0; i--) { const o = B[i]; if (o.st === GROW) { o.s = Math.min(1, o.s + dt * 2.4); o.dirty = true; if (o.s >= 1) { o.st = IDLE; B[i] = B[B.length - 1]; B.pop(); } } else if (o.st === IDLE) { B[i] = B[B.length - 1]; B.pop(); } }
  }
  land(o, g, s) { // a thrown thing arrives
    this.emit('hit', { x: o.x, z: o.z, y: o.y, s: s.s, o, boom: s.skin === 'fire' });
    if (g.T) { g.need -= 2 + (s.ups.power > 2 ? 1 : 0); g.wob = 1.6; if (g.need <= s.level) { this.emit('crack', { o: g }); if (this.mode === 'story') this.mission('crack', 1); } }
    else if (g.ammo) { if (this.hurt(g, 1, o.x, o.z)) { const c = Math.round(g.score * 0.05); g.score -= c; s.score += c; } } else { const n = (1 + s.ups.power * 0.45) * (1 + o.T.need / Math.max(6, s.level) * 0.5); this.damage(g, n, s); if (s.skin === 'fire') for (const f of [...this.foes]) if (f !== g && Math.hypot(f.x - o.x, f.z - o.z) < s.s * 3) this.damage(f, n * 0.6, s); }
    this.lose(o);
  }
  // ---------- Calm Corp ----------
  damage(e, n, s) {
    if (e.hp <= 0) return; if (e.boss) { if (e.hide) return; if (e.st === 'rest') n *= 1.8; } e.hp -= n; e.flash = 1; this.emit('ding', { e, n, crit: e.boss && e.st === 'rest' });
    if (e.hp <= 0) { if (e.boss) return this.winBoss(); this.foes.splice(this.foes.indexOf(e), 1); this.emit('wreck', { e }); s.score += 40; if (this.mode === 'story') { const c = 10 + this.region * 9; this.save.coins += c; this.mission('zap', 1); } if (this.rnd() < 0.4) this.pick.push({ x: e.x, z: e.z, t: 0 }); }
  }
  spawnFoe(k, x, z) { const r = REGIONS[this.region], s = sizeOf((r.lo + r.hi) / 2); const hp = { truck: 3, drone: 2.4, tank: 7 }[k] * (1 + this.region * 0.35); [x, z] = clampTo(x, z, this.region, this.region); const f = { k, x, z, s: s * 0.62, r: s * 0.75, h: k === 'drone' ? s * 1.9 : s * 0.7, hp, max: hp, rot: 0, cd: 1.6 + this.rnd(), a: this.rnd() * TAU, flash: 0, foe: true }; this.foes.push(f); this.emit('foe', { f }); return f; }
  moveFoes(dt) {
    const m = this.me, story = this.mode === 'story'; this.spawnT -= dt;
    if (this.spawnT <= 0 && !this.boss) { this.spawnT = 4.5; const mess = story ? this.save.mess[this.region] : 0.5, want = story ? (mess < 0.12 && this.region === 0 ? 0 : Math.min(6, 1 + this.region * 0.8 + mess * 2.6)) : this.t > 20 ? 2 : 0; if (this.foes.length < Math.floor(want)) { const a = this.rnd() * TAU, d = 20 + m.s * 9, v = this.rnd(); this.spawnFoe(this.region > 0 && v < 0.35 ? 'drone' : this.region > 1 && v > 0.8 ? 'tank' : 'truck', m.x + Math.cos(a) * d, m.z + Math.sin(a) * d); } }
    for (const f of [...this.foes]) {
      f.flash = Math.max(0, f.flash - dt * 6); const t = this.storms.reduce((b, s) => s.human && Math.hypot(s.x - f.x, s.z - f.z) < Math.hypot(b.x - f.x, b.z - f.z) ? s : b, m), dx = t.x - f.x, dz = t.z - f.z, d = Math.hypot(dx, dz) || 1; if (d > 60 + t.s * 22) { this.foes.splice(this.foes.indexOf(f), 1); continue; }
      const slow = t.skin === 'ice' && d < t.s * 6 ? 0.4 : 1, want = f.s * 9; f.a += dt * 0.5; const go = d > want ? 1 : d < want * 0.6 ? -0.8 : 0, sv = (6 + f.s * 4) * slow * (f.k === 'tank' ? 0.6 : 1), px = -dz / d, pz = dx / d, w = Math.sin(f.a * 1.7) * 0.6; let nx = f.x + (dx / d * go + px * w) * sv * dt, nz = f.z + (dz / d * go + pz * w) * sv * dt; [nx, nz] = clampTo(nx, nz, this.region, this.region); f.x = nx; f.z = nz; turn(f, Math.atan2(dx, dz), dt * 5);
      f.cd -= dt * slow; if (f.cd <= 0 && d < want * 1.8) { f.cd = f.k === 'tank' ? 3 : 2.3 + this.rnd(); const n = f.k === 'tank' ? 3 : 1; for (let q = 0; q < n; q++) this.shoot(f.x, f.z, Math.atan2(dx + t.vx * 0.35, dz + t.vz * 0.35) + (q - (n - 1) / 2) * 0.28, f.s * (8 + this.region * 0.6) + 5, f.s * 0.5); this.emit('shot', { x: f.x, z: f.z }); }
      f.hit = (f.hit || 0) - dt; if (d < t.s * 1.1 && f.hit <= 0) { f.hit = 0.35; this.damage(f, t.dash > 0 ? 4 : 1.5, t); }
    }
  }
  shoot(x, z, a, v, r, o = {}) { if (this.shots.length < 90) this.shots.push({ x, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, r, t: 3.4, ...o }); }
  moveShots(dt) { let w = 0; for (const q of this.shots) { q.t -= dt; q.x += q.vx * dt; q.z += q.vz * dt; let ok = q.t > 0; for (const s of this.storms) if (ok && !(q.arm > 0) && Math.hypot(q.x - s.x, q.z - s.z) < q.r + s.s * 0.42) { if (s.dash > 0) ok = false; else if (this.hurt(s, 1, q.x, q.z)) ok = false; if (!ok) this.emit('splat', { x: q.x, z: q.z, r: q.r }); } if (q.arm > 0) q.arm -= dt; if (ok) this.shots[w++] = q; } this.shots.length = w; }
  movePicks(dt) { let w = 0; for (const p of this.pick) { p.t += dt; let ok = p.t < 14; for (const s of this.storms) if (ok && s.human) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.s * 4) { const k = Math.min(1, dt * 5); p.x += (s.x - p.x) * k; p.z += (s.z - p.z) * k; } if (d < s.s * 1.1) { ok = false; s.hp = Math.min(s.hpMax, s.hp + 1); this.emit('heal', { s }); } } if (ok) this.pick[w++] = p; } this.pick.length = w; }
  // ---------- bosses ----------
  callBoss() {
    const r = REGIONS[this.region], B = BOSSES[r.boss], m = this.me, d = Math.hypot(r.x - m.x, r.z - m.z) || 1, sc = sizeOf(r.hi) * 0.95; this.foes.length = 0; this.shots.length = 0; const dist = sc * 9, [x, z] = clampTo(m.x + (r.x - m.x) / d * dist, m.z + (r.z - m.z) / d * dist, this.region, this.region);
    this.boss = { boss: true, kind: r.boss, name: B.name, hp: B.hp, max: B.hp, x, z, s: sc, r: sc * 1.15, h: sc * 1.4, rot: 0, st: 'drop', t: 1.6, n: 0, flash: 0, y: 40, hide: true }; m.hp = m.hpMax; m.inv = Math.max(m.inv, 2.5); this.emit('boss', { b: this.boss, B }); for (const o of this.gone) o.tm = Math.min(o.tm, 3 + this.rnd() * 6);
  }
  moveBoss(dt) {
    const b = this.boss; this.warn.length = 0; if (!b) { if (this.mode === 'story' && this.save.mess[this.region] >= 1 && this.save.beaten === this.region) { this.calm = (this.calm || 0) + dt; if (this.calm > 2.5) { this.calm = 0; this.callBoss(); } } return; }
    const m = this.me, B = BOSSES[b.kind], dx = m.x - b.x, dz = m.z - b.z, d = Math.hypot(dx, dz) || 1, mad = b.hp < b.max * 0.5, slow = m.skin === 'ice' && d < m.s * 7 ? 0.7 : 1, sp = b.s * 3.1 * slow * (mad ? 1.25 : 1), r = this.region; b.flash = Math.max(0, b.flash - dt * 6); b.t -= dt * slow; b.anim = (b.anim || 0) + dt;
    const go = (vx, vz) => { [b.x, b.z] = clampTo(b.x + vx * dt, b.z + vz * dt, r, r); }, touch = q => { if (Math.hypot(m.x - b.x, m.z - b.z) < b.r + m.s * 0.45) this.hurt(m, q || 1, b.x, b.z); };
    if (b.st === 'drop') { b.y = Math.max(0, b.t * 40); this.warn.push({ x: b.x, z: b.z, r: b.r * 1.7, k: 1 - b.t / 1.6 }); if (b.t <= 0) { b.y = 0; b.hide = false; b.st = 'walk'; b.t = 1.3; this.emit('slam', { x: b.x, z: b.z, r: b.r * 1.7 }); } return; }
    if (b.st === 'walk') { turn(b, Math.atan2(dx, dz), dt * 4); if (d > b.r * 2.2) go(dx / d * sp, dz / d * sp); touch(); if (b.t <= 0) { b.act = B.acts[b.n++ % B.acts.length]; b.st = 'tell'; b.t = b.tt = mad ? 0.62 : 0.9; b.aim = Math.atan2(dx, dz); b.lx = m.x; b.lz = m.z; this.emit('tell', { b }); } return; }
    if (b.st === 'tell') { const k = 1 - b.t / b.tt; if (b.act === 'charge') { if (k < 0.7) { b.aim = Math.atan2(dx, dz); b.rot = b.aim; } this.warn.push({ x: b.x, z: b.z, line: b.aim, len: b.s * 15, r: b.r, k }); } if (b.act === 'slam' || b.act === 'dig') { this.warn.push({ x: b.lx, z: b.lz, r: b.r * 2.1, k: k * 0.5 }); } if (b.t <= 0) { b.st = 'act'; b.k = 0; b.t = { charge: 0.85, spray: 1.3, ring: 1.5, slam: 0.75, dig: 1.5, inhale: 2.6, mines: 0.5, summon: 0.4 }[b.act]; b.tt = b.t; if (b.act === 'slam') { b.ox = b.x; b.oz = b.z; } if (b.act === 'dig') { b.hide = true; b.x0 = b.x; this.emit('dust', { x: b.x, z: b.z, r: b.r }); } } return; }
    if (b.st === 'act') {
      const k = 1 - b.t / b.tt, every = q => { if (Math.floor(b.k / q) !== Math.floor((b.k + dt) / q)) { b.k += dt; return true; } b.k += dt; return false; }, sv = b.s * 6.4 + 6;
      if (b.act === 'charge') { go(Math.sin(b.aim) * b.s * 18, Math.cos(b.aim) * b.s * 18); touch(); }
      if (b.act === 'spray') { turn(b, Math.atan2(dx, dz), dt * 3); if (every(mad ? 0.3 : 0.42)) { const n = 3 + (r > 1 ? 2 : 0) + (r > 3 ? 2 : 0); for (let q = 0; q < n; q++) this.shoot(b.x + Math.sin(b.rot) * b.r, b.z + Math.cos(b.rot) * b.r, b.rot + (q - (n - 1) / 2) * 0.27, sv * 1.15, b.s * 0.3); this.emit('shot', b); } touch(); }
      if (b.act === 'ring') { if (every(0.5)) { const n = 11 + r * 2, o = this.rnd(); for (let q = 0; q < n; q++) this.shoot(b.x, b.z, (q + o) / n * TAU, sv * 0.8, b.s * 0.32); this.emit('shot', b); } touch(); }
      if (b.act === 'slam') { b.x = b.ox + (b.lx - b.ox) * k; b.z = b.oz + (b.lz - b.oz) * k; b.y = Math.sin(k * Math.PI) * b.s * 5; b.hide = k > 0.12 && k < 0.88; this.warn.push({ x: b.lx, z: b.lz, r: b.r * 2.1, k: 0.5 + k * 0.5 }); if (b.t <= 0) { b.y = 0; b.hide = false; [b.x, b.z] = clampTo(b.x, b.z, r, r); this.emit('slam', { x: b.x, z: b.z, r: b.r * 2.1 }); if (Math.hypot(m.x - b.x, m.z - b.z) < b.r * 2.1) this.hurt(m, 1, b.x, b.z); if (mad) for (let q = 0; q < 10; q++) this.shoot(b.x, b.z, q / 10 * TAU, sv * 0.7, b.s * 0.28); } }
      if (b.act === 'dig') { if (k < 0.62) { b.lx += (m.x - b.lx) * Math.min(1, dt * 3.4); b.lz += (m.z - b.lz) * Math.min(1, dt * 3.4); if (this.rnd() < dt * 14) this.emit('dust', { x: b.lx, z: b.lz, r: b.r * 0.6 }); } b.y = -b.s * 4; this.warn.push({ x: b.lx, z: b.lz, r: b.r * 1.7, k }); if (b.t <= 0) { b.y = 0; b.hide = false; [b.x, b.z] = clampTo(b.lx, b.lz, r, r); this.emit('slam', { x: b.x, z: b.z, r: b.r * 1.7 }); if (Math.hypot(m.x - b.x, m.z - b.z) < b.r * 1.7) this.hurt(m, 1, b.x, b.z); } }
      if (b.act === 'inhale') { turn(b, Math.atan2(dx, dz), dt * 1.6); const f = Math.cos(Math.atan2(dx, dz) - b.rot); if (f > 0.55 && d < b.s * 14 && m.dash <= 0) { const p = (8 + m.s * 2.5) * 0.72 * dt; [m.x, m.z] = clampTo(m.x - dx / d * p, m.z - dz / d * p, this.save.beaten); if (m.ammo.length > 2 && every(0.5)) { this.lose(m.ammo.pop()); this.emit('steal', { b }); } } touch(); }
      if (b.act === 'mines' && !b.k) { b.k = 1; for (let q = 0; q < 6 + r; q++) { const a = this.rnd() * TAU, e = b.s * (3 + this.rnd() * 6); this.shots.push({ x: b.x + Math.cos(a) * e, z: b.z + Math.sin(a) * e, vx: 0, vz: 0, r: b.s * 0.42, t: 9, arm: 0.8, mine: true }); } this.emit('shot', b); }
      if (b.act === 'summon' && !b.k) { b.k = 1; for (let q = 0; q < (r > 3 ? 3 : 2) && this.foes.length < 5; q++) this.spawnFoe(q ? 'truck' : 'drone', b.x + (q - 1) * b.s * 4, b.z + b.s * 4); }
      if (b.t <= 0) { b.st = 'rest'; b.t = mad ? 1.5 : 2; this.emit('rest', { b }); } return;
    }
    if (b.st === 'rest') { if (b.t <= 0) { b.st = 'walk'; b.t = mad ? 0.7 : 1.3; } }
  }
  winBoss() { const b = this.boss, r = this.region, c = 250 + r * 350, first = this.save.beaten === r; this.boss = null; this.shots.length = 0; this.warn.length = 0; this.foes.length = 0; this.save.coins += c; if (first) this.save.beaten = r + 1; if (r === 4 && !this.save.skins.includes('boss')) this.save.skins.push('boss'); this.spawnT = 12; this.emit('bossWin', { b, r, c }); }
}
function turn(o, a, k) { let d = a - o.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rot += d * Math.min(1, k); }

// A simple player used by the tests and the attract screen.
export function bot(g, i = 0) {
  const s = g.storms[i], b = g.boss, out = { x: 0, z: 0, fire: false, dash: false }; let ax = 0, az = 0;
  for (const q of g.shots) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < s.s * 3.2 + q.r) { ax += (s.x - q.x) / d * 2; az += (s.z - q.z) / d * 2; if (d < s.s * 1.6 + q.r) out.dash = true; } } for (const w of g.warn) { if (w.line !== undefined) { ax += Math.cos(w.line) * 2; az -= Math.sin(w.line) * 2; } else { const d = Math.hypot(w.x - s.x, w.z - s.z); if (d < w.r + s.s) { ax += (s.x - w.x) / (d || 1) * 3 + 0.1; az += (s.z - w.z) / (d || 1) * 3; } } }
  let best = -1e9, tx = s.x, tz = s.z; g.near(s.x, s.z, 24 + s.s * 6, o => { if (o.st !== IDLE || o.need > s.level || (g.mode === 'story' && o.reg !== Math.min(4, g.save.beaten))) return; const v = Math.min(o.need, s.level) * 0.5 - Math.hypot(o.x - s.x, o.z - s.z) / s.s * 1.6 - (b ? Math.max(0, b.r * 3 - Math.hypot(o.x - b.x, o.z - b.z)) : 0); if (v > best) { best = v; tx = o.x; tz = o.z; } });
  if (best < -1e8) { const r = REGIONS[Math.min(4, g.save.beaten)]; tx = g.mode === 'story' ? r.x : REGIONS[g.region].x; tz = g.mode === 'story' ? r.z : REGIONS[g.region].z; }
  const want = Math.min(4, g.save.beaten); if (g.mode === 'story' && g.region !== want) { const r = REGIONS[want], h = REGIONS[g.region], d0 = Math.hypot(s.x - r.x, s.z - r.z); tx = d0 < r.R ? r.x : r.x; tz = r.z; const D = Math.hypot(r.x - h.x, r.z - h.z), ux = (r.x - h.x) / D, uz = (r.z - h.z) / D, al = (s.x - h.x) * ux + (s.z - h.z) * uz, off = Math.abs((s.x - h.x) * uz - (s.z - h.z) * ux); if (off > 2) { tx = h.x + ux * Math.max(0, al); tz = h.z + uz * Math.max(0, al); } }
  const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz) || 1; out.x = dx / d + ax; out.z = dz / d + az; out.fire = !!g.target(s, s.s * 11) || (s.ammo.length > 7 && Math.sin(g.t) > 0.9); return out;
}
