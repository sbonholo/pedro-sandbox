// Computer players. A bot only produces the same inputs a person does (stick, jump, slide, sprint, ability),
// so it plays by exactly the same rules. Skill 0..1 changes how soon it notices danger, how well it times
// jumps, how often it simply gets it wrong, and how smart its choice of floor is.
import { Deck } from './pieces.js';
import { closest, hit } from './shapes.js';
import { lerp } from '../core/util.js';

const P = [0, 0, 0];
const APEX = 9.7 * 9.7 / 52; // height of a full jump

// How far a running jump carries, for a landing `rise` metres above (+) or below (-) the take-off.
function jumpRange(rise, speed, extra) {
  if (rise > APEX + 1.55) return 0;
  const tDown = rise < APEX ? Math.sqrt(2 * (APEX - rise) / 36) : 0;
  return speed * (0.373 + tDown + extra) * 0.86 + 0.45;
}

export class Bot {
  constructor(pl, rnd) {
    this.pl = pl; this.rnd = rnd; const s = this.s = pl.skill;
    this.thinkT = rnd() * 0.4; this.target = null; this.holdUntil = 0; this.th = []; this.react = new Map();
    this.holdJump = false; this.blockT = 0; this.avoid = null; this.avoidT = 0; this.stuckT = 0; this.urgent = false; this.tdist = 0; this.cs = -1; this.fallFrom = 0;
    this.notice = lerp(1.25, 0.15, s); this.err = lerp(0.24, 0.03, s); this.jit = lerp(0.1, 0.02, s);
    this.sprints = s > 0.3; this.freezeT = 0; this.bias = Math.floor(rnd() * 1e6); this.idleDir = rnd() * 6.28; this.lookErr = 0;
  }
  seenTtl(d, M) {
    if (d.state === 'gone' || d.state === 'back') return 0;
    if (d.state === 'warn' && d.warnLen - d.timer < this.notice && d.timer > 0.9) return Infinity; // has not noticed the warning yet
    return d.ttl(M.t);
  }
  // Floor height under a point, ignoring floors this bot knows are about to go.
  ground(M, x, y0, z, depth) {
    const y = M.groundAt(x, y0, z, depth);
    if (y === -Infinity) return y;
    const pc = M.gs.piece;
    if (pc instanceof Deck && pc.state === 'warn' && this.seenTtl(pc, M) < 0.7) return -Infinity;
    if (y < M.water - 0.3) return -Infinity; // already under water (ankle-deep is fine to wade through)
    return y;
  }
  // Can I get to (tx, ty, tz) in a straight line, with jumps and drops?
  reach(M, tx, ty, tz) {
    const pl = this.pl, dx = tx - pl.x, dz = tz - pl.z, dist = Math.hypot(dx, dz);
    if (dist < 0.8) return 0;
    const n = Math.ceil(dist / 0.7), sx = dx / n, sz = dz / n, sp = this.sprints ? 10.4 : 7.6, extra = pl.ability === 'djump' ? 0.4 : 0;
    let lastY = pl.y, gap = 0, cost = 0;
    for (let i = 1; i <= n; i++) {
      const y = this.ground(M, pl.x + sx * i, lastY + 3.6, pl.z + sz * i, 3.6 + 16);
      if (y === -Infinity) { gap += dist / n; if (gap > 13) return -1; continue; }
      const rise = y - lastY;
      if (rise > 3.3) return -1;
      if (gap > 0) { if (gap + 0.5 > jumpRange(rise, sp, extra)) return -1; cost += gap + 1; gap = 0; } else if (rise > 0.6) cost += rise;
      lastY = y;
    }
    return gap === 0 ? cost : -1;
  }
  // What is past the edge in front of me? 1: a jump I can make, -1: a drop to walk off, 0: nothing.
  landing(M, mx, mz) {
    const pl = this.pl, sp = this.sprints ? 10.4 : 7.6, extra = pl.ability === 'djump' && pl.cd <= 0 ? 0.4 : 0;
    for (let d = 1; d <= 10; d += 0.5) {
      const y = this.ground(M, pl.x + mx * d, pl.y + 3.4, pl.z + mz * d, 3.4 + 16);
      if (y === -Infinity) continue;
      const rise = y - pl.y;
      if (rise < -2.2 && d < 2.6) return -1;
      return d - 0.4 <= jumpRange(rise, sp, extra) ? 1 : 0;
    }
    return 0;
  }
  think(M) {
    const pl = this.pl, s = this.s;
    const here = pl.ground && pl.ground.piece instanceof Deck ? pl.ground.piece : null;
    const hereTtl = here ? this.seenTtl(here, M) : pl.grounded ? 99 : 0;
    const urgent = !!here && hereTtl < 3.2;
    if (urgent && !this.urgent) this.freezeT = this.rnd() < 0.6 ? this.rnd() * lerp(1.3, 0, s) : 0; // weaker bots dither when the floor starts to flash
    this.urgent = urgent;
    this.lookErr = this.rnd.gauss() * this.jit * 3;
    if (M.mode === 'speed') return this.pickCourse(M);
    if (this.target && M.t < this.holdUntil && !this.urgent) { const d = this.target.deck; if (d.state === 'on' && this.seenTtl(d, M) > 4) return; }
    const cands = [];
    for (const nd of M.nodes) {
      const d = nd.deck;
      if (d.state === 'gone' || d.state === 'back' || (nd === this.avoid && M.t < this.avoidT)) continue;
      const ttl = this.seenTtl(d, M);
      if (ttl < 2.2 && d !== here) continue;
      d.top(nd.lx, nd.lz, P);
      const dx = P[0] - pl.x, dz = P[2] - pl.z, dist = Math.hypot(dx, dz), dy = P[1] - pl.y;
      if (dist > 36 || dy > 3.2 || P[1] < M.water + 0.6) continue;
      // Stay put while the floor here is fine; think ahead (rank) mostly when it is time to move, and more so for smart bots.
      let sc = Math.min(ttl, 24) * 0.9 - dist * 0.28 - Math.max(0, dy) * 1.3 + d.rank * (this.urgent ? lerp(0.5, 2.4, s) : lerp(0, 1.1, s)) - d.danger * lerp(0.2, 1.3, s) + (d.safe ? 45 : 0) + (this.target === nd ? 2.2 : 0) + (d === here && hereTtl > 8 ? 5 : 0);
      sc += (((this.bias + nd.id * 7919) * 2654435761 >>> 0) / 4294967296) * lerp(4.5, 1, s); // every bot has its own favourite spots
      let crowd = 0;
      for (const o of M.players) if (o.alive && o !== pl) { const ex = o.x - P[0], ez = o.z - P[2]; if (ex * ex + ez * ez < 6.5 && Math.abs(o.y - P[1]) < 2) crowd++; }
      cands.push({ nd, sc: sc - crowd * 1.2, x: P[0], y: P[1], z: P[2] });
    }
    cands.sort((a, b) => b.sc - a.sc);
    let pick = null;
    if (cands.length > 3 && this.rnd() < lerp(0.18, 0, s)) { const k = 1 + Math.floor(this.rnd() * Math.min(5, cands.length - 1)), c = cands[k]; cands[k] = cands[0]; cands[0] = c; } // a poor choice now and then
    const lim = this.urgent ? 14 : 5;
    // Of the best few, take the one that is worth the jumping it needs.
    let bestSc = -1e9;
    for (let i = 0; i < Math.min(lim, cands.length); i++) {
      const c = cands[i], cost = c.nd.deck === here ? 0 : this.reach(M, c.x, c.y, c.z);
      if (cost < 0) continue;
      const v = c.sc - cost * 0.9;
      if (v > bestSc) { bestSc = v; pick = c.nd; }
      if (cost === 0 && i === 0) break;
    }
    if (!pick && this.urgent && cands.length) pick = cands[0].nd; // nothing reachable: go for it anyway
    if (pick) { this.target = pick; this.holdUntil = M.t + this.rnd.range(1.5, 4.5); }
  }
  pickCourse(M) {
    const pl = this.pl;
    if (pl.respawned) { pl.respawned = false; this.cs = pl.cpSeq - 0.5; this.target = null; }
    let first = null, firstSeq = Infinity, second = null;
    for (const nd of M.nodes) {
      if (nd.seq <= this.cs + 1e-6) continue;
      if (nd.seq < firstSeq - 1e-6) { firstSeq = nd.seq; }
    }
    let best = 1e9;
    for (const nd of M.nodes) {
      if (Math.abs(nd.seq - firstSeq) > 1e-6) continue;
      nd.deck.top(nd.lx, nd.lz, P);
      const d = Math.hypot(P[0] - pl.x, P[2] - pl.z) + (nd.deck.state !== 'on' ? 50 : 0);
      if (d < best) { best = d; first = nd; }
    }
    this.target = first;
  }
  update(M, dt) {
    const pl = this.pl, inp = pl.inp;
    inp.jumpPress = inp.slidePress = inp.abilityPress = false;
    if (!pl.alive || pl.done || pl.respawnT > 0) { inp.mx = inp.mz = 0; inp.jumpHeld = false; return; }
    if ((this.thinkT -= dt) <= 0) { this.think(M); this.thinkT = lerp(0.32, 0.1, this.s) * (0.8 + this.rnd() * 0.4); }
    if (pl.mantle) return;
    if (this.freezeT > 0) { this.freezeT -= dt; inp.mx = inp.mz = 0; inp.jumpHeld = false; return; }
    let mx = 0, mz = 0, want = 0;
    const tg = this.target;
    this.tdist = 0;
    if (tg) {
      tg.deck.top(tg.lx, tg.lz, P);
      const dx = P[0] - pl.x, dz = P[2] - pl.z, d = Math.hypot(dx, dz), on = pl.ground && pl.ground.piece === tg.deck;
      if (M.mode === 'speed') {
        if (d < 1.1 || (pl.z > P[2] + 0.2 && Math.abs(dx) < 2.5)) { this.cs = tg.seq; this.thinkT = 0; }
        if (d > 0.2) { mx = dx / d; mz = dz / d; want = 1; }
      } else if (d > (on ? 0.9 : 0.25)) { mx = dx / d; mz = dz / d; want = d > 2.5 ? 1 : 0.55 + d * 0.18; }
      this.tdist = d;
    }
    // things about to hit me
    const th = this.th; th.length = 0;
    for (const h of M.hazards) h.threats(pl, M, th);
    let fear = false;
    for (const t of th) {
      if (t.kind !== 'zone' || t.tHit > 1.9) continue;
      const ex = pl.x - t.x, ez = pl.z - t.z, d = Math.hypot(ex, ez);
      if (d > t.r + 0.5) continue;
      const k = (t.r + 0.9 - d) / (t.r + 0.9), ux = d > 0.05 ? ex / d : Math.cos(this.idleDir), uz = d > 0.05 ? ez / d : Math.sin(this.idleDir);
      mx = mx * want + ux * k * 3; mz = mz * want + uz * k * 3; want = 1; fear = true;
    }
    if (pl.grounded && pl.ground.m[4] < 0.985 && pl.ground.piece.motion) { const m = pl.ground.m; mx = mx * want - m[3] * 5; mz = mz * want - m[5] * 5; want = 1; } // tilting floor: run uphill
    const ml = Math.hypot(mx, mz);
    if (ml > 1e-4) { mx /= ml; mz /= ml; } else want = 0;
    let moving = want > 0.05;

    if (pl.grounded) {
      this.fallFrom = pl.y; this.holdJump = false;
      if (moving && pl.stunT <= 0) {
        const look = Math.max(0.35, 0.5 + pl.speed * 0.075 + this.lookErr);
        const ay = this.ground(M, pl.x + mx * look, pl.y + 1.1, pl.z + mz * look, 1.85);
        if (ay === -Infinity) {
          const land = this.landing(M, mx, mz);
          if (land > 0) { inp.jumpPress = true; this.holdJump = this.rnd() > lerp(0.1, 0.01, this.s); this.blockT = 0; } else if (land === 0) {
            if (this.urgent && this.blockT > 0.45) { inp.jumpPress = true; this.holdJump = true; } else {
              want = 0; moving = false; this.blockT += dt;
              if (this.blockT > 0.5 && M.mode !== 'speed') { this.avoid = tg; this.avoidT = M.t + 2.5; this.thinkT = 0; this.holdUntil = 0; if (!this.urgent) this.blockT = 0; }
            }
          }
        } else { this.blockT = 0; if (ay > pl.y + 0.5) { inp.jumpPress = true; this.holdJump = true; } }
        // a beam at head height with room underneath: slide
        if (M.beams.length && pl.slideT <= 0) for (const b of M.beams) { let near = false; for (const d of [0.55, 1.0, 1.5]) if (closest(b, pl.x + mx * d, pl.y + 1.35, pl.z + mz * d, 0.4) && hit.pen > 0) { near = true; break; } if (near) { inp.slidePress = true; break; } }
      }
    } else if (pl.vy < -2.5 && pl.cd <= 0 && pl.airJumps < 1 && pl.y < this.fallFrom - 0.2) {
      if (M.groundAt(pl.x + pl.vx * 0.3, pl.y + 0.6, pl.z + pl.vz * 0.3, 7) === -Infinity) { if (pl.ability === 'djump') inp.jumpPress = true; else if (pl.ability === 'blink' && moving) inp.abilityPress = true; }
    }
    // bars and walls: jump or slide at the right moment (or not, for weaker bots)
    for (const t of th) {
      if (t.kind !== 'bar') continue;
      let r = this.react.get(t.src);
      if (!r || M.t > r.until) { if (t.tHit > 1.4) continue; r = { until: M.t + t.tHit + 0.45, lag: this.rnd.gauss() * this.jit * 2, fail: pl.focusT <= 0 && this.rnd() < this.err, done: false }; this.react.set(t.src, r); }
      if (r.done || t.tHit > (t.act === 'jump' ? 0.3 : 0.2) + r.lag) continue;
      r.done = true;
      if (r.fail) { if (pl.ability === 'shield' && pl.cd <= 0 && this.s > 0.3) inp.abilityPress = true; continue; }
      if (t.act === 'jump') { if (pl.grounded) { inp.jumpPress = true; this.holdJump = true; } } else if (pl.grounded && pl.slideT <= 0) inp.slidePress = true;
    }
    if (pl.cd <= 0 && pl.stunT <= 0 && !inp.abilityPress) {
      const a = pl.ability;
      if (a === 'burst' && (this.urgent || M.mode === 'speed') && this.tdist > 7 && this.rnd() < 0.05) inp.abilityPress = true;
      else if (a === 'focus' && th.length >= 2 && this.rnd() < 0.02) inp.abilityPress = true;
      else if (a === 'shield' && fear && this.rnd() < 0.06) inp.abilityPress = true;
      else if (a === 'blink' && this.urgent && this.tdist > 8 && pl.grounded && this.rnd() < 0.04) inp.abilityPress = true;
    }
    if (moving && pl.grounded && pl.speed < 0.8 && pl.stunT <= 0) {
      this.stuckT += dt;
      if (this.stuckT > 0.9) { inp.jumpPress = true; this.holdJump = true; this.stuckT = 0; if (M.mode !== 'speed') { this.avoid = tg; this.avoidT = M.t + 2; this.holdUntil = 0; } }
    } else this.stuckT = 0;
    inp.mx = mx * want; inp.mz = mz * want;
    inp.jumpHeld = inp.jumpPress || (this.holdJump && !pl.grounded && pl.vy > 0);
    inp.sprint = this.sprints && (this.urgent || this.tdist > 5 || M.mode === 'speed');
  }
}
