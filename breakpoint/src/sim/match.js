// One match: the rules, the clock, the director that keeps changing the arena, and the results.
// Pure maths. `step()` advances everything by 1/60 s; the game draws whatever state it finds afterwards.
// Nothing here depends on who is a person and who is a bot, so the same class could run on a server.
import { buildArena } from './arenas.js';
import { Deck, Piece } from './pieces.js';
import { makePlayer, stepPlayer } from './player.js';
import { Bot } from './bots.js';
import { topAt } from './shapes.js';
import { rng, clamp, lerp, TAU } from '../core/util.js';

export const DT = 1 / 60;
export const MODES = {
  classic: { id: 'classic', name: 'Classic Survival', text: 'Twenty players. The arena falls apart. Last one standing wins.' },
  team: { id: 'team', name: 'Team Survival', text: 'Four teams of five. Every player you outlast scores for your team.' },
  speed: { id: 'speed', name: 'Speed Run', text: 'Race the obstacle course. Fall and you restart from the last checkpoint.' },
  chaos: { id: 'chaos', name: 'Chaos', text: 'Classic rules with twice the surprises: low gravity, ice, meteor showers.' },
};
export const MODE_ORDER = ['classic', 'team', 'speed', 'chaos'];
export const TEAMS = [{ name: 'Amber', color: '#ffb422' }, { name: 'Cobalt', color: '#3d8bff' }, { name: 'Coral', color: '#ff5d6c' }, { name: 'Mint', color: '#3ddc97' }];

const COMPASS = ['south', 'south-west', 'west', 'north-west', 'north', 'north-east', 'east', 'south-east'];

export class Match {
  constructor(o) {
    this.mode = o.mode; this.chaos = o.mode === 'chaos'; this.seed = o.seed >>> 0;
    const rnd = this.rnd = rng(this.seed);
    const A = this.arena = buildArena(o.arena, rnd, o.mode);
    this.pieces = A.pieces; this.solids = []; this.decks = []; this.nodes = [];
    for (const p of this.pieces) { p.M = this; for (const s of p.solids) this.solids.push(s); if (p instanceof Deck) this.decks.push(p); }
    this.walk = this.solids.filter((s) => s.walk);
    this.movers = this.solids.filter((s) => s.moving);
    this.beams = this.solids.filter((s) => s.vis && s.vis.kind === 'beam');
    this.hazards = this.pieces.filter((p) => p.threats !== Piece.prototype.threats);
    this.affectors = this.pieces.filter((p) => p.affect !== Piece.prototype.affect);
    for (const d of this.decks) d.nodes.forEach((n, i) => this.nodes.push({ id: this.nodes.length, deck: d, lx: n[0], lz: n[1], seq: d.seq + i / d.nodes.length }));
    this.t = 0; this.clock = 0; this.hz = 0; this.rate = o.mode === 'speed' ? 1 : 0; this.rateTarget = 1; this.pressure = 0; this.intensity = 1; this.boost = 0; this.cc = 0;
    this.env = { g: 1, jump: 1, fric: 1, windX: 0, windZ: 0 };
    this.wind = { x: 0, z: 0, k: 0, on: false };
    this.water = A.water ? A.water(0) : -1e9; this.surge = 0; this.surgeTo = 0;
    this.events = []; this.effects = []; this.gs = null;
    this.evT = this.chaos ? 8 : 13; this.sd = false; this.sdT = 0; this.sdNext = 0; this.capped = false; this.lastEvent = '';
    this.players = o.roster.map((r, i) => {
      const pl = makePlayer(i, r), sp = A.spawns[i % A.spawns.length];
      pl.x = sp[0]; pl.y = sp[1]; pl.z = sp[2]; pl.yaw = pl.pyaw = sp[3]; pl.px = pl.x; pl.py = pl.y; pl.pz = pl.z; pl.grounded = false;
      return pl;
    });
    this.bots = this.players.filter((p) => p.bot).map((p) => new Bot(p, rng(this.seed + p.id * 977 + 13)));
    this.alive = this.players.length; this.finishers = 0; this.phase = 'ready'; this.winner = null; this.endT = 0; this.doneT = 0;
    this.limit = o.mode === 'speed' ? 240 : 320; this.spectate = !!o.spectate;
    // settle everyone on the floor before the countdown
    this.settle();
  }
  settle() {
    for (const pl of this.players) { const y = this.groundAt(pl.x, pl.y + 2, pl.z, 6); if (y !== -Infinity) { pl.y = pl.py = y; pl.grounded = true; pl.ground = this.gs; } }
  }
  start() { this.phase = 'live'; }
  // Before the start and after the end: the machines keep running and everyone stands where they are, but the match clock is stopped.
  idle(dt) {
    if (this.phase === 'done') this.rate *= Math.max(0, 1 - dt * 1.6); // the machines wind down after the match
    this.clock += dt; this.hz += dt * (this.phase === 'ready' ? 1 : this.rate);
    for (const s of this.solids) { const p = s.p, q = s.pp, m = s.m, n = s.pm; q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; for (let i = 0; i < 9; i++) n[i] = m[i]; }
    const rate = this.rate; if (this.phase === 'ready') this.rate = 1;
    for (const p of this.pieces) p.update(this, dt);
    this.rate = rate;
    this.sync(dt);
    for (const pl of this.players) {
      if (!pl.alive) continue;
      const i = pl.inp; i.mx = i.mz = 0; i.jumpPress = i.slidePress = i.abilityPress = i.jumpHeld = false;
      stepPlayer(pl, this, dt);
      if (pl.y < this.arena.killY) { const sp = this.arena.spawns[pl.id % this.arena.spawns.length]; pl.x = sp[0]; pl.y = sp[1] + 0.2; pl.z = sp[2]; pl.vx = pl.vy = pl.vz = 0; }
    }
  }
  // How fast each moving solid travels and turns, from where it was one step ago.
  sync(dt) {
    for (const s of this.movers) {
      const p = s.p, q = s.pp, m = s.m, n = s.pm, v = s.v, wv = s.w, k = 1 / dt;
      v[0] = (p[0] - q[0]) * k; v[1] = (p[1] - q[1]) * k; v[2] = (p[2] - q[2]) * k;
      const r21 = m[2] * n[1] + m[5] * n[4] + m[8] * n[7], r12 = m[1] * n[2] + m[4] * n[5] + m[7] * n[8];
      const r02 = m[0] * n[2] + m[3] * n[5] + m[6] * n[8], r20 = m[2] * n[0] + m[5] * n[3] + m[8] * n[6];
      const r10 = m[1] * n[0] + m[4] * n[3] + m[7] * n[6], r01 = m[0] * n[1] + m[3] * n[4] + m[6] * n[7];
      wv[0] = (r21 - r12) * 0.5 * k; wv[1] = (r02 - r20) * 0.5 * k; wv[2] = (r10 - r01) * 0.5 * k;
    }
  }
  emit(e) { e.t = this.t; this.events.push(e); }
  banner(title, text, kind = 'event') { this.emit({ type: 'banner', title, text, kind }); }

  // Height of the highest floor at (x, z) that is no higher than y0 and no more than `depth` below it.
  groundAt(x, y0, z, depth) {
    let best = -Infinity; this.gs = null;
    const lo = y0 - depth;
    for (const s of this.walk) { if (!s.on) continue; const y = topAt(s, x, z); if (y <= y0 && y >= lo && y > best) { best = y; this.gs = s; } }
    return best;
  }
  // Seconds until the water covers a floor at height y (looking a few seconds ahead), 0 if it already does.
  floodIn(y) {
    const A = this.arena;
    if (!A.water) return Infinity;
    if (this.water >= y + 0.5) return 0;
    for (let c = 0.5; c <= 8; c += 0.5) if (A.water(this.cc + c) >= y + 0.5) return c;
    return this.surgeTo > 0 && this.water + this.surgeTo >= y + 0.5 ? 2.5 : Infinity;
  }

  step() {
    if (this.phase !== 'live') return;
    const dt = DT, A = this.arena, speed = this.mode === 'speed';
    this.t += dt; this.clock += dt;
    const prog = clamp(this.t / 170, 0, 1);
    this.intensity = speed ? 1 : (1 + 0.7 * prog + (this.chaos ? 0.2 : 0) + this.boost + 0.25 * Math.max(0, this.pressure)) * (this.sd ? 1 + Math.min(0.9, (this.t - this.sdT) * 0.012) : 1);
    const ramp = this.t < 6 ? 0.3 : 1.3; // the machines spin up gently at the start
    this.rate += clamp(this.rateTarget - this.rate, -dt * ramp, dt * ramp);
    this.hz += dt * this.rate * this.intensity;
    if (!speed) {
      const n = this.players.length, expect = n * Math.max(0.1, 1 - this.t / 172) ** 1.1;
      // Pressure: above 0 when more players are left than the pace wants, so the director pushes harder.
      this.pressure += clamp(clamp((this.alive - expect) / 4, -1, 1) - this.pressure, -dt * 0.5, dt * 0.5);
      this.cc += dt * (1 + 0.3 * this.pressure);
      this.direct(dt, prog);
    }
    this.surge += clamp(this.surgeTo - this.surge, -dt * 0.9, dt * 0.9);
    if (A.water) this.water = A.water(this.cc) + this.surge + Math.sin(this.t * 0.7) * 0.06;
    const w = this.wind; w.k += clamp((w.on ? 1 : 0) - w.k, -dt * 1.5, dt * 1.5); this.env.windX = w.x * w.k; this.env.windZ = w.z * w.k;
    for (let i = this.effects.length - 1; i >= 0; i--) if (this.t >= this.effects[i].until) { this.effects[i].end(); this.effects.splice(i, 1); }

    for (const s of this.solids) { const p = s.p, q = s.pp, m = s.m, n = s.pm; q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; for (let i = 0; i < 9; i++) n[i] = m[i]; }
    for (const p of this.pieces) { if (p.killAt && this.t >= p.killAt) p.active = false; p.update(this, dt); }
    this.sync(dt);
    for (const b of this.bots) b.update(this, dt);
    for (const pl of this.players) {
      if (!pl.alive || pl.done) continue;
      if (pl.respawnT > 0) { pl.respawnT -= dt; if (pl.respawnT <= 0) this.respawn(pl); continue; }
      for (const a of this.affectors) a.affect(pl, this, dt);
      pl.wade = this.water > pl.y + 0.15;
      stepPlayer(pl, this, dt);
      const g = pl.ground && pl.ground.piece;
      if (speed && g && g instanceof Deck) {
        if (g.seq > pl.seq) pl.seq = g.seq;
        if (g.checkpoint > pl.cp) { pl.cp = g.checkpoint; pl.cpDeck = g; pl.cpSeq = g.seq; if (!pl.bot && pl.cp > 1) this.emit({ type: 'checkpoint', id: pl.id, n: pl.cp }); }
        if (g.finish) this.finish(pl);
      }
    }
    if (!speed) this.separate();
    // out of the arena
    let outs = null;
    for (const pl of this.players) {
      if (!pl.alive || pl.done || pl.respawnT > 0) continue;
      const drowned = pl.y < this.water - 0.55;
      if (pl.y < A.killY || drowned) {
        if (speed) { pl.respawnT = 0.75; pl.stats.falls++; this.emit({ type: 'fall', id: pl.id, x: pl.x, y: pl.y, z: pl.z }); } else (outs || (outs = [])).push({ pl, drowned });
      }
    }
    if (outs) {
      outs.sort((a, b) => a.pl.y - b.pl.y);
      for (const o of outs) this.eliminate(o.pl, o.drowned);
    }
    this.checkEnd();
  }

  respawn(pl) {
    const d = pl.cpDeck || this.decks[0];
    const sp = this.arena.spawns[pl.id % 5];
    d.top(sp[0] * 0.8, d.checkpoint === 1 ? 2 : 0, P3);
    pl.x = pl.px = P3[0]; pl.y = pl.py = P3[1] + 0.05; pl.z = pl.pz = P3[2]; pl.vx = pl.vy = pl.vz = 0; pl.yaw = pl.pyaw = 0;
    pl.grounded = false; pl.ground = null; pl.stunT = 0; pl.slideT = 0; pl.mantle = null; pl.respawned = true;
    this.emit({ type: 'respawn', id: pl.id, x: pl.x, y: pl.y, z: pl.z });
  }
  finish(pl) {
    if (pl.done) return;
    pl.done = true; pl.finishT = this.t; pl.place = ++this.finishers;
    this.emit({ type: 'finish', id: pl.id, place: pl.place, time: this.t });
  }
  eliminate(pl, drowned) {
    pl.alive = false; pl.outT = this.t; pl.place = this.alive; this.alive--;
    this.emit({ type: 'out', id: pl.id, place: pl.place, x: pl.x, y: pl.y, z: pl.z, drowned, left: this.alive });
    if (this.alive === 3 && this.mode !== 'team') this.banner('Final three', 'Stay on your feet', 'final');
  }
  separate() {
    const ps = this.players, n = ps.length, D = 0.84;
    for (let i = 0; i < n; i++) {
      const a = ps[i]; if (!a.alive || a.mantle) continue;
      for (let j = i + 1; j < n; j++) {
        const b = ps[j]; if (!b.alive || b.mantle) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
        if (d2 > D * D || Math.abs(b.y - a.y) > 1.5) continue;
        const d = Math.sqrt(d2), nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, o = (D - d) * 0.3;
        a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
        const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rv < 0) { a.vx += nx * rv * 0.5; a.vz += nz * rv * 0.5; b.vx -= nx * rv * 0.5; b.vz -= nz * rv * 0.5; }
      }
    }
  }
  checkEnd() {
    if (this.phase !== 'live') return;
    const ps = this.players;
    if (this.mode === 'speed') {
      const me = ps[0];
      if (me.done && !this.endT && !this.spectate) this.endT = this.t + 4;
      if ((this.endT && this.t >= this.endT) || this.t >= this.limit || this.finishers === ps.length) this.end();
      return;
    }
    if (this.mode === 'team') {
      let team = -1, many = false;
      for (const p of ps) if (p.alive) { if (team < 0) team = p.team; else if (p.team !== team) { many = true; break; } }
      if (!many) this.end();
    } else if (this.alive <= 1) this.end();
    if (this.t >= this.limit) this.end();
  }
  end() {
    if (this.phase === 'done') return;
    this.phase = 'done'; this.doneT = this.t;
    const ps = this.players;
    if (this.mode === 'speed') {
      // unfinished runners are ranked by how far they got
      const rest = ps.filter((p) => !p.done).sort((a, b) => b.z - a.z);
      rest.forEach((p, i) => { p.place = this.finishers + i + 1; p.dnf = true; });
      this.winner = ps.find((p) => p.place === 1) || null;
    } else {
      const left = ps.filter((p) => p.alive).sort((a, b) => b.y - a.y);
      left.forEach((p, i) => { p.place = i + 1; p.outT = this.t; });
      if (!left.length) { const last = ps.slice().sort((a, b) => a.place - b.place)[0]; this.winner = last; } else this.winner = left[0];
      if (this.mode === 'team') {
        const n = ps.length;
        this.teams = [0, 1, 2, 3].map((t) => ({ team: t, score: 0, alive: 0 }));
        for (const p of ps) { const T = this.teams[p.team]; T.score += p.alive ? n - 1 : n - p.place; if (p.alive) T.alive++; }
        const wt = this.winner ? this.winner.team : -1;
        if (wt >= 0) this.teams[wt].score += 10;
        this.teams.sort((a, b) => b.score - a.score);
        this.teams.forEach((T, i) => { T.place = i + 1; });
      }
    }
    if (this.winner) this.winner.win = true;
    this.emit({ type: 'end', winner: this.winner ? this.winner.id : -1 });
  }

  // ------------------------------------------------------------------------------------------- the director
  direct(dt, prog) {
    const A = this.arena, t = this.t;
    for (const z of A.zones) if (!z.started && this.cc >= z.at) this.collapse(z);
    if (t >= this.evT && this.alive > 1) {
      this.runEvent(prog);
      this.evT = t + lerp(11, 5.5, prog) * (this.chaos ? 0.55 : 1) * (1 - 0.4 * this.pressure) * this.rnd.range(0.85, 1.2);
    }
    const zonesDone = A.zones.every((z) => z.started && t > z.endT) && (!A.endAt || this.cc > A.endAt);
    if (zonesDone && !this.sd) { this.sd = true; this.sdT = t; this.sdNext = t + 5; this.banner('Sudden death', 'Everything speeds up from here', 'final'); }
    if (this.sd && t >= this.sdNext) {
      this.sdNext = t + 4.6;
      const tiles = this.decks.filter((d) => d.zone === A.final && d.state === 'on' && !d.dead);
      if (tiles.length > 2) { this.rnd.shuffle(tiles); const k = Math.max(1, Math.round(tiles.length * this.rnd.range(0.3, 0.45))); for (let i = 0; i < k; i++) tiles[i].vanish(this, 1.7, 3.3); } else this.debris(4 + Math.floor((t - this.sdT) / 12), true);
    }
    if (t > 285 && !this.capped) {
      this.capped = true; this.banner('The floor is going', 'Last one in the air wins', 'final');
      const left = this.decks.filter((d) => d.state !== 'gone' && !d.dead);
      this.rnd.shuffle(left).forEach((d, i) => d.vanish(this, 4 + i * (18 / Math.max(1, left.length)), Infinity));
    }
  }
  collapse(z) {
    z.started = true;
    const ds = this.decks.filter((d) => d.zone === z.id);
    let maxO = 0.001; for (const d of ds) maxO = Math.max(maxO, d.order);
    for (const d of ds) d.vanish(this, 3 + d.order / maxO * z.wipe, Infinity);
    z.endT = this.t + 3 + z.wipe + 0.6;
    for (const p of this.pieces) if (p.zone === z.id && !(p instanceof Deck) && !p.parent) p.killAt = z.endT - 0.5;
    this.emit({ type: 'zone', label: z.label });
    this.banner(z.label + ' collapsing', 'Get off it before it drops', 'collapse');
  }
  effect(until, end) { this.effects.push({ until, end }); }
  runEvent(prog) {
    const A = this.arena, R = this.rnd, pool = Object.assign({}, A.events);
    if (this.chaos) Object.assign(pool, { lowgrav: 2.5, springs: 2, ice: 2, meteor: 2.5 }, pool.reverse ? {} : { reverse: 1.5 });
    if (prog < 0.12) { delete pool.purge; delete pool.gust; }
    delete pool[this.lastEvent];
    const ids = Object.keys(pool); if (!ids.length) return;
    let tot = 0; for (const k of ids) tot += pool[k];
    let r = R() * tot, id = ids[0];
    for (const k of ids) { r -= pool[k]; if (r <= 0) { id = k; break; } }
    this.lastEvent = id;
    const tiles = this.decks.filter((d) => d.tile && d.state === 'on' && !d.dead && (d.ttlFn ? d.ttlFn(this.t, this) > 6 : true));
    if (id === 'tiles') {
      if (tiles.length < 4) return this.debris(6 + Math.floor(prog * 8));
      R.shuffle(tiles); const k = Math.ceil(tiles.length * clamp(R.range(0.2, 0.34) + 0.14 * this.pressure, 0.12, 0.6));
      for (let i = 0; i < k; i++) tiles[i].vanish(this, 2.3, R.range(4, 6));
      this.banner('Floor drop', 'Flashing floors are about to fall');
    } else if (id === 'purge') {
      if (tiles.length < 6) return this.debris(6 + Math.floor(prog * 8));
      R.shuffle(tiles); const k = clamp(Math.ceil(this.alive / 6) + 1, 2, 4);
      tiles.forEach((d, i) => { if (i < k) { d.safe = true; } else d.vanish(this, 4.4, 4.2); });
      const safe = tiles.slice(0, k);
      this.effect(this.t + 9.6, () => { for (const d of safe) d.safe = false; });
      this.emit({ type: 'purge' });
      this.banner('Purge', 'Only the green floors stay. Get on one');
    } else if (id === 'debris') { this.debris(6 + Math.floor(prog * 8)); this.banner('Incoming', 'Step out of the red rings'); } else if (id === 'meteor') { this.debris(18 + Math.floor(prog * 10)); this.banner('Meteor shower', 'Keep moving'); } else if (id === 'reverse') {
      this.rateTarget = -this.rateTarget; this.banner('Reverse', 'Every machine changes direction');
    } else if (id === 'overdrive') {
      this.boost = 0.55; this.effect(this.t + 8, () => { this.boost = 0; }); this.banner('Overdrive', 'The machines run faster for 8 seconds');
    } else if (id === 'gust') {
      const a = R() * TAU, w = this.wind; w.x = Math.cos(a) * 11.5; w.z = Math.sin(a) * 11.5;
      const from = COMPASS[Math.round(((Math.atan2(-w.x, -w.z) + TAU) % TAU) / (TAU / 8)) % 8];
      this.emit({ type: 'gustWarn', x: w.x, z: w.z });
      this.effect(this.t + 2.2, () => { w.on = true; this.emit({ type: 'gust', x: w.x, z: w.z }); });
      this.effect(this.t + 7, () => { w.on = false; });
      this.banner('Wind', 'A strong gust from the ' + from + ' in 2 seconds');
    } else if (id === 'surge') {
      this.surgeTo = 1.3; this.effect(this.t + 3 + 5.5, () => { this.surgeTo = 0; }); this.emit({ type: 'surge' });
      this.banner('Surge', 'The water jumps up. Get higher');
    } else if (id === 'lowgrav') {
      this.env.g = 0.5; this.effect(this.t + 9, () => { this.env.g = 1; }); this.banner('Low gravity', 'Jumps go twice as far for 9 seconds');
    } else if (id === 'springs') {
      this.env.jump = 1.35; this.effect(this.t + 9, () => { this.env.jump = 1; }); this.banner('Super jump', 'Everyone jumps higher for 9 seconds');
    } else if (id === 'ice') {
      this.env.fric = 0.16; this.effect(this.t + 8, () => { this.env.fric = 1; }); this.banner('Ice floor', 'No grip for 8 seconds');
    }
  }
  debris(n, quiet) {
    const live = this.players.filter((p) => p.alive);
    if (!live.length) return;
    n = Math.round(n * (1 + 0.6 * this.pressure));
    for (let i = 0; i < n; i++) {
      const pl = this.rnd.pick(live), x = pl.x + this.rnd.range(-3.5, 3.5), z = pl.z + this.rnd.range(-3.5, 3.5);
      const y = this.groundAt(x, pl.y + 3, z, 9);
      if (y !== -Infinity) this.arena.fallers.spawn(this, x, y, z, 1.5 + i * 0.22 + this.rnd() * 0.3);
    }
    if (!quiet) this.emit({ type: 'debris' });
  }
}
const P3 = [0, 0, 0];
