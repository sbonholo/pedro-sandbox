// The race itself: ship physics, AI drivers, collisions, laps and positions.
// Pure maths on track coordinates (s along, d across), so it runs in Node for testing.
import { clamp, damp, lerp, rng, smooth } from '../core/util.js';

export const TUNE = {
  vmax: 140, // top speed, metres per second (x 3.6 = km/h)
  accel: 62, brake: 92, latA: 108,
  boostV: 1.36, boostA: 1.9, boostDrain: 27, boostRegen: 2.2,
  rechargeRate: 42, driftCharge: 10, padKick: 20, padTime: 1.5,
  shipHalf: 1.7,
  // The player's steering (see move()): fastest sideways speed in metres per second, normal and drifting.
  vLat: 30, vLatDrift: 46,
  // The ship follows the road by itself. Going into a long bend too fast costs speed (scrub) and pushes it out (push, m/s).
  scrub: 0.62, push: 7,
  // Barrel roll: a quick hop sideways.
  dashDist: 7, dashTime: 0.36, dashCool: 1.0,
};
// What each ship is good and bad at, in the order of DESIGNS in ship.js. 1 = the Falcon, the middle of the road.
// speed: top speed. accel: how fast it gets there. turn: how quickly it answers the stick. grip: how little speed it loses in
// sharp bends. curve: top speed in curves. boost: extra speed from turbo. drain: how fast turbo empties the bar.
// hit: speed lost in crashes. home: the track it is made for, where its top speed is HOME times higher.
// Only the player's ship uses these; opponents get theirs from the difficulty. After a change run tools/ships-test.mjs:
// every ship has to be the fastest on its own track.
export const HOME = 1.035;
export const SHIPS = [
  { home: 'highway', speed: 1, accel: 1, turn: 1, grip: 1, curve: 1, boost: 1, drain: 1, hit: 1 },
  { home: 'blackhole', speed: 0.965, accel: 1.1, turn: 1.25, grip: 1.5, curve: 1.05, boost: 0.9, drain: 0.95, hit: 0.8 },
  { home: 'nebula', speed: 1.045, accel: 0.75, turn: 0.8, grip: 0.74, curve: 0.98, boost: 1.12, drain: 1.15, hit: 1.3 },
  { home: 'ring', speed: 0.985, accel: 1.6, turn: 1.2, grip: 1, curve: 1, boost: 1, drain: 0.7, hit: 1.4 },
  { home: 'storm', speed: 0.995, accel: 0.65, turn: 0.85, grip: 1, curve: 0.98, boost: 1.05, drain: 1.1, hit: 0.55 },
];
// Upgrades bought with coins: 5 parts, levels 0 to MAX_UP. Level n costs n x 100 coins; a win pays WIN_COINS.
// They fit every ship. Each level has to be big enough to feel: one Speed level is 15 km/h.
export const PARTS = ['Speed', 'Pickup', 'Curves', 'Turbo', 'Armor'], MAX_UP = 3, WIN_COINS = 100;
export const upCost = (level) => (level + 1) * 100;
export function kitOf(i, up) {
  const k = SHIPS[(i || 0) % SHIPS.length], u = PARTS.map((_, n) => clamp((up && up[n]) | 0, 0, MAX_UP));
  return { speed: k.speed * (1 + 0.03 * u[0]), accel: k.accel * (1 + 0.18 * u[1]), turn: k.turn * (1 + 0.08 * u[2]), grip: k.grip * (1 + 0.2 * u[2]), curve: k.curve * (1 + 0.05 * u[2]),
    boost: k.boost * (1 + 0.05 * u[3]), drain: k.drain * (1 - 0.13 * u[3]), hit: k.hit * (1 - 0.2 * u[4]) };
}
// Throwing asteroids: how many a ship carries, seconds until the next one, extra speed over the ship, flight time, sideways aim.
export const THROW = { start: 2, max: 3, refill: 10, speed: 95, life: 2.6, aim: 9, reach: 230 };
// The bars on the Ship screen, 0 to 10, worked out from the numbers above so they always tell the truth.
export const shipBars = (i, up) => {
  const k = kitOf(i, up), bar = (x) => Math.round(clamp(x, 1, 10) * 10) / 10;
  return [['Speed', bar(5 + (k.speed - 1) * 40)], ['Pickup', bar(5 + (k.accel - 1) * 5)], ['Curves', bar(5 + (k.grip - 1) * 4 + (k.curve - 1) * 20)], ['Turbo', bar(5 + (k.boost - 1) * 12 + (1 / k.drain - 1) * 5)], ['Armor', bar(5 + (1 - k.hit) * 5)]];
};
const H = 1 / 120; // physics step

// The nine rivals. v: top speed (slowest, fastest), skill: how close to the limit they take bends, grip: how fast they can go
// round bends, boostAt: how full the bar is when they use turbo, band: how much they wait for you or catch up.
// Extreme needs a few upgrades to win, Impossible needs nearly all of them. After a change run tools/level-test.mjs.
export const DIFFICULTY = {
  easy: { v: [0.88, 0.97], skill: [0.74, 0.86], grid: 5, band: 0.8, label: 'Easy' },
  normal: { v: [0.96, 1.04], skill: [0.84, 0.94], grid: 7, band: 0.4, label: 'Normal', grip: 1.05 },
  hard: { v: [1.05, 1.13], skill: [0.9, 0.97], grid: 9, band: 0.15, label: 'Hard', grip: 1.18, boostAt: [35, 60] },
  extreme: { v: [1.18, 1.27], skill: [0.94, 1.0], grid: 9, band: 0, label: 'Extreme', grip: 1.4, boostAt: [25, 45] },
  impossible: { v: [1.36, 1.45], skill: [0.96, 1.0], grid: 9, band: 0, label: 'Impossible', grip: 1.7, boostAt: [20, 40] },
};
export const DIFF_ORDER = ['easy', 'normal', 'hard', 'extreme', 'impossible'];
const NAMES = ['Vega', 'Orion', 'Nyx', 'Atlas', 'Lyra', 'Draco', 'Juno', 'Rigel', 'Astra'];
const LOOK = [0, 22, 48, 80, 118, 162, 212, 270];

function makeRacer(id, isPlayer) {
  return {
    id, isPlayer, name: isPlayer ? 'You' : NAMES[(id - 1) % NAMES.length], look: id,
    s: 0, dist: 0, d: 0, v: 0, phi: 0, vphi: 0, steer: 0, slip: 0,
    energy: 55, boosting: false, drifting: false, inRecharge: false,
    padT: 0, hitT: 0, wallT: 0, resetCool: 0, stuckT: 0, bumpT: 0,
    // Height above the road's own line, climbing speed, and everything about being in the air.
    h: 0, vh: 0, air: false, airT: 0, airDur: 1, trick: 0, fall: 0, jump: null, landT: 0,
    pm: 0.19, driftT: 0, tail: 0, split: 0, dashT: 0, dashDir: 1, dashCool: 0,
    vmax: TUNE.vmax, vmax0: TUNE.vmax, latA: TUNE.latA, skill: 0.9,
    lane: 0, lineGain: 0.8, side: 1, inSplit: false, boostOn: false, boostAt: 60,
    ammo: THROW.start, ammoT: 0, spinT: 0,
    kit: SHIPS[0], auto: !isPlayer, lapDone: -1, lapStart: 0, lapTimes: [], bestLap: Infinity, cpNext: 0, splits: [],
    finished: false, finishTime: 0, place: 1,
    ctl: { steer: 0, gas: false, brake: false, boost: false, drift: false },
  };
}

export class Sim {
  constructor(td) {
    this.td = td;
    this.racers = [];
    this.events = [];
    this.blocks = [];
    this.shots = []; // asteroids in flight
    this.others = []; // friend races: the other players' ships, which are not simulated here
    this.tick = 0;
    this.player = null;
    this.reset({ mode: 'race', difficulty: 'normal', laps: 3 });
  }

  reset(o) {
    const td = this.td;
    this.mode = o.mode; this.laps = o.laps; this.diff = o.difficulty;
    this.time = 0; this.raceTime = 0; this.running = false; this.acc = 0;
    this.pendReset = false; this.pendDash = 0; this.pendThrow = false;
    this.events.length = 0; this.shots.length = 0; this.others = [];
    const D = DIFFICULTY[o.difficulty] || DIFFICULTY.normal;
    this.band = D.band;
    const rnd = rng(o.seed || 20261205);
    const count = o.mode === 'trial' || o.mode === 'online' ? 1 : 10; // friend races: other players are not simulated here
    const ais = [];
    for (let i = 1; i < count; i++) {
      const r = makeRacer(i, false);
      const q = (i - 1 + rnd() * 0.8) / 8.8;
      r.vmax0 = r.vmax = TUNE.vmax * lerp(D.v[1], D.v[0], q);
      r.skill = lerp(D.skill[1], D.skill[0], clamp(q + (rnd() - 0.5) * 0.3, 0, 1));
      r.lane = (rnd() * 2 - 1) * 3.5;
      r.lineGain = 0.55 + rnd() * 0.45;
      r.boostAt = D.boostAt ? D.boostAt[0] + rnd() * (D.boostAt[1] - D.boostAt[0]) : 45 + rnd() * 40;
      if (D.grip) r.latA = TUNE.latA * D.grip;
      r.side = rnd() < 0.5 ? -1 : 1;
      ais.push(r);
    }
    ais.sort((a, b) => b.vmax0 - a.vmax0);
    const p = makeRacer(0, true);
    p.auto = !!o.autopilot;
    p.kit = kitOf(o.ship, o.up);
    if (SHIPS[(o.ship || 0) % SHIPS.length].home === this.td.id) p.kit.speed *= HOME;
    p.vmax = p.vmax0 = TUNE.vmax * p.kit.speed; p.latA = TUNE.latA * p.kit.grip;
    const slot = count === 1 ? 0 : D.grid;
    const order = ais.slice();
    order.splice(Math.min(slot, order.length), 0, p);
    order.forEach((r, k) => {
      const g = td.grid(k);
      r.dist = g.dist; r.s = td.wrap(g.dist); r.d = g.d;
    });
    this.racers = [p, ...ais];
    this.player = p;
    this.standings();
  }

  emit(type, r, v) { this.events.push({ type, r, v }); }

  // Advance the race by dt seconds. input = the player's controls.
  step(dt, input) {
    // One-shot presses are remembered until the next physics step, so a fast screen never drops them.
    if (input.reset) this.pendReset = true;
    if (input.dash) this.pendDash = input.dash;
    if (input.throw) this.pendThrow = true;
    this.acc += dt;
    let nsub = 0;
    while (this.acc >= H && nsub < 14) {
      for (const r of this.racers) { r.ps = r.s; r.pd = r.d; r.pphi = r.phi; r.pvphi = r.vphi; r.ph = r.h; }
      this.sub(H, input); this.acc -= H; nsub++;
    }
    if (nsub === 14) this.acc = 0;
    // How far the clock is between the last two physics steps (0..1). The picture is drawn at that point.
    this.alpha = Math.min(1, this.acc / H);
    this.standings();
  }

  sub(h, input) {
    this.time += h; this.tick++;
    if (this.running) this.raceTime += h;
    const pd = this.player.dist;
    for (const r of this.racers) {
      let c;
      if (r.isPlayer && !r.auto) {
        c = r.ctl;
        c.steer = input.steer; c.gas = input.gas; c.brake = input.brake; c.boost = input.boost; c.drift = input.drift;
        if (this.pendReset && this.running) this.resetRacer(r);
        if (this.pendDash && this.running && r.dashCool <= 0 && r.v > 25) {
          r.dashT = TUNE.dashTime; r.dashDir = this.pendDash > 0 ? 1 : -1; r.dashCool = TUNE.dashCool;
          this.emit('dash', r, r.dashDir);
        }
        if (this.pendThrow && this.running && this.mode !== 'trial') this.throwFrom(r);
        this.pendReset = false; this.pendDash = 0; this.pendThrow = false;
      } else {
        // Opponents speed up a little when far behind the player and ease off when far ahead.
        const gap = r.isPlayer ? 0 : clamp((pd - r.dist) / 600, -0.5, 0.5);
        r.vmax = r.vmax0 * (1 + this.band * 0.1 * gap) * (r.finished ? 0.55 : 1);
        c = (this.tick + r.id) % 4 === 0 ? this.ai(r) : r.ctl; // the AI thinks 30 times a second
      }
      if (!this.running) { c = IDLE; }
      this.move(r, c, h);
    }
    this.collide();
    if (this.running) { this.progress(); this.fly2(h); }
  }

  // The nearest ship ahead that an asteroid thrown by r could reach.
  targetFor(r) {
    let best = null, near = THROW.reach;
    for (const list of [this.racers, this.others]) for (const o of list) {
      if (o === r || o.finished || o.present === false) continue;
      const a = this.td.delta(o.s, r.s);
      if (a > 4 && a < near) { near = a; best = o; }
    }
    return best;
  }
  throwFrom(r) {
    if (r.finished || r.fall > 0) return;
    if (r.ammo < 1) { this.emit('noammo', r); return; }
    r.ammo--;
    const shot = this.addShot(r, r.dist + 4, r.d, r.v + THROW.speed, this.targetFor(r));
    this.emit('throw', r, shot);
  }
  addShot(owner, dist, d, v, target) {
    const shot = { owner, target, dist, s: this.td.wrap(dist), d, v, h: owner.h || 0, t: 0 };
    this.shots.push(shot); return shot;
  }
  // Asteroids in flight: along the road, pulled a little towards their target, so a barrel roll still dodges them.
  fly2(h) {
    const p = this.player, td = this.td;
    if (p.ammo < THROW.max && !p.finished && (p.ammoT += h) >= THROW.refill) { p.ammoT = 0; p.ammo++; this.emit('ammo', p); }
    for (const r of this.racers) r.spinT = Math.max(0, r.spinT - h);
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const q = this.shots[i], g = q.target;
      q.t += h; q.dist += q.v * h; q.s = td.wrap(q.s + q.v * h);
      let hit = null;
      if (g) {
        const a = td.delta(g.s, q.s);
        if (a > 0) { q.d += clamp((g.d - q.d) * 4, -THROW.aim, THROW.aim) * h; q.h += ((g.h || 0) - q.h) * Math.min(1, h * 5); }
      }
      const lim = td.hwAt(q.s) - 1; q.d = clamp(q.d, -lim, lim);
      for (const list of [this.racers, this.others]) for (const r of list) {
        if (hit || r === q.owner || r.finished || r.fall > 0 || r.present === false) continue;
        const a = td.delta(q.s, r.s);
        if (a > -2.6 && a < 2.6 + q.v * h && Math.abs(q.d - r.d) < 2.9 && Math.abs(q.h - (r.h || 0)) < 4) hit = r;
      }
      if (hit) {
        // A friend's ship decides on its own screen whether it was hit; here the asteroid only bursts.
        if (this.racers.includes(hit)) {
          hit.v *= 1 - Math.min(0.75, 0.55 * hit.kit.hit); hit.hitT = 0.6; hit.spinT = 0.9; hit.boosting = false; hit.padT = 0;
        }
        this.emit('smash', hit, q);
      }
      if (hit || q.t > THROW.life) this.shots.splice(i, 1);
    }
  }

  move(r, c, h) {
    const td = this.td, T = TUNE, F = td.feat, K = r.kit;
    const k = td.kappaAt(r.s), hw = td.hwAt(r.s), slope = td.slopeAt(r.s);
    const prevS = r.s;
    r.padT = Math.max(0, r.padT - h); r.hitT = Math.max(0, r.hitT - h);
    r.wallT = Math.max(0, r.wallT - h); r.resetCool = Math.max(0, r.resetCool - h); r.bumpT = Math.max(0, r.bumpT - h);

    // Boost energy
    const want = c.boost && r.energy > 0.5 && r.v > 12;
    r.boosting = want && (r.boosting || r.energy >= 6);
    if (r.boosting) { r.energy = Math.max(0, r.energy - T.boostDrain * K.drain * h); if (r.energy <= 0) r.boosting = false; }
    else r.energy = Math.min(100, r.energy + T.boostRegen * h);

    // Speed
    const pad = r.padT > 0;
    const vmax = r.vmax * (r.boosting ? 1 + (T.boostV - 1) * K.boost : 1) * (1 + (K.curve - 1) * clamp(Math.abs(td.bendAt(r.s)) * 400, 0, 1)) + (pad ? 26 : 0);
    const A = T.accel * K.accel * (r.boosting ? T.boostA : 1) + (pad ? 45 : 0);
    let a = 0;
    if (c.gas || r.boosting || pad) a += A * (1 - r.v / vmax);
    else a -= 4 + 16 * (r.v / T.vmax);
    if (c.brake) a -= T.brake;
    a -= slope * (td.loopAt && td.loopAt(r.s) ? 14 : 22);
    if (slope < -0.25) a += (-0.25 - slope) * 60; // a real dive: the steeper it is, the harder it pulls
    // The last stretch before a jump helps slow ships along, so only braking or crashing on the ramp makes you fall short.
    if (c.gas && r.v < 100 && !r.air) for (const j of F.jumps) { const to = j.s0 - r.s; if (to > 0 && to < 90) a += 70; }
    a -= Math.abs(Math.sin(r.phi - r.vphi)) * 30 * (r.v / T.vmax);
    if (r.wallT > 0) a -= 22 * K.hit;
    r.v = Math.max(0, r.v + a * h);

    // Steering. phi = where the nose points, vphi = where the ship is really going, both measured from the road direction.
    const human = r.isPlayer && !r.auto;
    const stick = clamp(c.steer, -1, 1);
    // The player's stick builds up over a moment (a tap is a nudge, a hold is a full turn) and lets go fast.
    const building = Math.abs(stick) > Math.abs(r.steer) && stick * r.steer >= 0;
    r.steer = damp(r.steer, stick, human ? (building ? 14 * K.turn : 30) : 10, h);
    r.drifting = !!c.drift && r.v > 35;
    const low = Math.min(1, r.v / 14);
    const sdot = (r.v * Math.cos(r.vphi)) / clamp(1 - k * r.d, 0.6, 1.6);
    const bend = k * sdot; // how hard the bend swings the road away from under the ship
    // The player's ship follows the road by itself (see below). What a bend still does is push it outward a little when it
    // goes in too fast. The bend is averaged over a stretch of road (bendAt), so quick left-right wiggles cancel out.
    const long = human ? td.bendAt(r.s) * r.v : 0;
    const into = human ? clamp(r.steer * Math.sign(long) * 1.6, 0, 1) : 0; // how much the player steers into it, 0 to 1
    if (human) {
      // The stick says how far the nose points away from the road, and that sets how fast the ship moves sideways.
      // Let go and the ship is straight again almost at once.
      const drift = r.drifting, want = r.steer * r.pm, back = Math.abs(want) < Math.abs(r.phi);
      r.pm = damp(r.pm, Math.asin(Math.min(0.6, ((drift ? T.vLatDrift : T.vLat) * K.turn) / Math.max(r.v, 20))), 7, h);
      const wmax = Math.min(1.7, (drift ? 230 : 155) / Math.max(r.v, 30)) * (back ? 2 : 1);
      r.phi = clamp(r.phi + clamp((want - r.phi) * (drift ? 7 : back ? 20 : 12) * K.turn, -wmax, wmax) * low * h, -r.pm, r.pm);
    } else {
      let wmax = Math.min(1.3, r.latA / Math.max(r.v, 30));
      if (r.drifting) wmax *= 1.5;
      r.phi += (r.steer * wmax * low - bend) * h;
    }
    // Drifting turns tighter but scrubs speed (see the slip term above) and charges boost.
    const cap = ((r.drifting ? 1.3 : 1.05) * r.latA) / Math.max(r.v, 30);
    if (human) {
      // Too fast for the bend: it costs speed and pushes the ship outward, never faster than T.push. Drifting halves both.
      const need = Math.abs(long) + 0.12 - cap;
      if (need > 0 && !r.air) {
        r.v = Math.max(45, r.v - need * T.scrub * r.v * (r.drifting ? 0.45 : 1) * h);
        r.d -= Math.sign(long) * Math.min(T.push, need * T.push * 2) * (r.drifting ? 0.5 : 1) * h;
      }
      r.vphi += clamp((r.phi - r.vphi) * (r.drifting ? 6 : Math.abs(r.phi) < Math.abs(r.vphi) ? 30 : 18), -4, 4) * h;
      // In a drift the tail hangs out: the longer bend and the stick decide how far.
      r.tail = damp(r.tail, r.drifting ? clamp((long / 4.5) * into, -0.4, 0.4) : 0, 6, h);
      r.slip = r.phi - r.vphi + r.tail;
    } else {
      const turn = clamp((r.phi - r.vphi) * (r.drifting ? 4.5 : 9), -cap, cap);
      r.vphi += (turn - bend) * h;
      r.slip = r.phi - r.vphi;
    }
    const sliding = r.drifting && Math.abs(r.slip) > 0.1 && r.v > 60;
    if (sliding) r.energy = Math.min(100, r.energy + T.driftCharge * h);
    if (human) {
      // Drift boost: hold a real slide for a moment, then let go for a free kick of speed.
      if (sliding && Math.abs(r.steer) > 0.5) r.driftT += h;
      else if (!r.drifting) {
        if (r.driftT >= 0.6) {
          const lv = Math.min(r.driftT, 2);
          r.padT = Math.max(r.padT, 0.4 + 0.35 * lv); r.v += 4 + 5 * lv;
          this.emit('driftboost', r, lv >= 1.4 ? 2 : 1);
        }
        r.driftT = 0;
      }
    }

    // Move
    r.dashCool = Math.max(0, r.dashCool - h);
    if (r.dashT > 0) {
      // Barrel roll: a smooth hop of dashDist metres to one side.
      const u = 1 - r.dashT / T.dashTime;
      r.d += r.dashDir * T.dashDist * (Math.PI / (2 * T.dashTime)) * Math.sin(Math.PI * u) * h;
      r.dashT = Math.max(0, r.dashT - h);
    }
    r.d += r.v * Math.sin(r.vphi) * h;
    if (human && !r.air) {
      // The road splits ahead: a ship in the middle is led to the side it is on (or steers to), instead of hitting the divider.
      const room = Math.max(td.islandAt(r.s + r.v * 0.25), td.islandAt(r.s + r.v * 0.45), td.islandAt(r.s + r.v * 0.65));
      if (room > 0 && Math.abs(r.d) < room + T.shipHalf + 1) {
        if (!r.split) r.split = Math.abs(r.steer) > 0.3 ? Math.sign(r.steer) : r.d < 0 ? -1 : 1;
        const side = Math.abs(r.d) > 1.5 ? Math.sign(r.d) : r.split;
        r.d += side * 17 * h;
      } else r.split = 0;
    }
    const adv = sdot * h;
    r.s = td.wrap(r.s + adv); r.dist += adv;
    this.fly(r, prevS, h);
    const low3 = r.h < 2 || !r.air; // nothing on the road can be touched while flying over it

    // Boost pads and recharge strips
    for (const p of F.pads) {
      if (low3 && r.padT < 0.9 && r.s >= p.s0 && r.s <= p.s1 && r.d > p.d0 && r.d < p.d1) {
        r.padT = T.padTime; r.v = Math.min(r.v + T.padKick, r.vmax * T.boostV + 30);
        this.emit('pad', r);
      }
    }
    r.inRecharge = false;
    for (const z of F.recharge) {
      if (low3 && r.s >= z.s0 && r.s <= z.s1 && r.d > z.d0 && r.d < z.d1) { r.energy = Math.min(100, r.energy + T.rechargeRate * h); r.inRecharge = true; }
    }

    if (r.isPlayer && !r.finished && this.running) {
      // Neon tunnels fill the boost bar a little.
      for (const t of F.tunnels || []) if (r.s > t.s0 && r.s < t.s1) r.energy = Math.min(100, r.energy + 9 * h);
    }

    // Rocks, drifting debris, energy barriers
    if (low3) for (const rk of F.rocks) this.hitRock(r, rk.s, rk.d, rk.r, rk, h);
    if (low3) for (const mv of F.movers) this.hitRock(r, mv.s, td.moverD(mv, this.time), mv.r, null, h);
    for (const b of F.barriers) {
      if (low3 && r.hitT <= 0 && td.delta(b.s, prevS) > 0 && td.delta(b.s, r.s) <= 0 && r.d > b.d0 - 0.9 && r.d < b.d1 + 0.9) {
        r.v *= 1 - 0.45 * K.hit; r.energy = Math.max(0, r.energy - 18 * K.hit); r.hitT = 0.4;
        this.emit('zap', r);
      }
    }

    // Side walls and the island in the split section
    const lim = hw - T.shipHalf - 0.2;
    if (r.air) { // no walls up here, but the ship is kept above the road
      if (Math.abs(r.d) > lim) { r.d = Math.sign(r.d) * lim; r.vphi *= 0.6; }
    } else if (r.d > lim) this.wall(r, lim, 1); else if (r.d < -lim) this.wall(r, -lim, -1);
    const iw = td.islandAt(r.s);
    if (iw > 0) {
      const il = iw + T.shipHalf;
      if (Math.abs(r.d) < il) {
        const side = r.d !== 0 ? Math.sign(r.d) : (r.vphi >= 0 ? 1 : -1);
        this.wall(r, side * il, -side);
      }
    }

    // An AI that gets stuck is put back on the road.
    if (r.auto && this.running && !r.finished) {
      r.stuckT = r.v < 6 ? r.stuckT + h : 0;
      if (r.stuckT > 1.5) { r.stuckT = 0; this.resetRacer(r); }
    }
  }

  // Ramps, flying over a gap, landing, and falling in.
  fly(r, prevS, h) {
    const td = this.td;
    r.landT = Math.max(0, r.landT - h);
    if (!r.air) {
      r.h = td.liftAt(r.s);
      for (const j of td.feat.jumps) {
        if (td.delta(j.s0, prevS) > 0 && td.delta(j.s0, r.s) <= 0) {
          r.air = true; r.airT = 0; r.airDur = j.dur; r.jump = j; r.fall = 0;
          r.vh = j.up; r.h = td.lift[j.i0];
          // Steering as you leave the ramp picks the trick: a corkscrew that way, or a backflip going straight.
          r.trick = r.steer > 0.3 ? 1 : r.steer < -0.3 ? -1 : r.isPlayer ? 0 : (r.id % 3) - 1;
          this.emit('jump', r, r.trick);
        }
      }
      return;
    }
    r.airT += h; r.vh -= r.jump.g * h; r.h += r.vh * h;
    if (r.fall > 0) {
      r.fall += h; r.v *= Math.exp(-1.1 * h);
      const over = td.delta(r.s, r.jump.s1 - 3);
      if (over > 0) { r.s = td.wrap(r.jump.s1 - 3); r.dist -= over; }
      if (r.fall > 1.1) { r.resetCool = 0; this.resetRacer(r); }
    } else if (r.h <= 0) {
      if (td.gapAt(r.s)) { r.fall = h; this.emit('fall', r); return; }
      r.air = false; r.h = 0; r.vh = 0; r.landT = 0.5;
      if (r.isPlayer && !r.finished) { r.energy = Math.min(100, r.energy + 25); r.padT = Math.max(r.padT, 0.5); }
      this.emit('land', r, r.trick);
    }
  }

  wall(r, lim, dir) {
    r.d = lim;
    const into = Math.sin(r.vphi) * dir;
    if (into > 0) {
      const imp = into * r.v;
      if (imp > 6) r.v *= 1 - Math.min(0.4, into * 0.7) * r.kit.hit;
      r.vphi = -r.vphi * 0.2;
      r.phi = r.phi * 0.55 - dir * 0.02;
      if (imp > 5) this.emit('wall', r, imp);
    }
    r.wallT = 0.12;
  }

  hitRock(r, rs, rd, rr, rk, h) {
    const td = this.td;
    const dsr = td.delta(rs, r.s);
    const sum = rr + TUNE.shipHalf;
    if (dsr > sum || dsr < -sum) return;
    const dd = r.d - rd;
    if (dsr * dsr + dd * dd >= sum * sum) return;
    let side = dd >= 0 ? 1 : -1;
    if (rk) { if (side > 0 && !rk.roomR) side = -1; else if (side < 0 && !rk.roomL) side = 1; }
    if (r.hitT <= 0) {
      const head = clamp(1 - Math.abs(dd) / sum, 0, 1);
      r.v *= 1 - Math.min(0.85, (0.25 + 0.4 * head) * r.kit.hit);
      r.vphi += side * 0.12; r.phi += side * 0.06;
      r.hitT = 0.6; r.energy = Math.max(0, r.energy - 8 * r.kit.hit);
      this.emit('crash', r, head);
    }
    // Slide sideways around it; hold position until clear.
    r.d += side * 45 * h;
    const dd2 = r.d - rd, rem = sum * sum - dd2 * dd2;
    if (rem > 0 && dsr > 0) {
      const ns = rs - Math.sqrt(rem);
      const back = td.delta(r.s, ns);
      if (back > 0) { r.s = td.wrap(ns); r.dist -= back; }
    }
  }

  collide() {
    const R = this.racers, td = this.td, n = R.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = R[i], b = R[j];
        const dsr = td.delta(b.s, a.s);
        if (dsr > 5.2 || dsr < -5.2) continue;
        const dd = b.d - a.d;
        if (dd > 3.5 || dd < -3.5) continue;
        if (Math.abs(a.h - b.h) > 2.2 || a.fall > 0 || b.fall > 0) continue;
        const nx = dsr / 5.2, ny = dd / 3.5;
        if (nx * nx + ny * ny >= 1) continue;
        if (Math.abs(ny) >= Math.abs(nx) * 0.8) {
          const wantD = 3.5 * Math.sqrt(1 - nx * nx);
          const push = (wantD - Math.abs(dd)) * 0.5 + 0.01, sg = dd >= 0 ? 1 : -1;
          a.d -= sg * push; b.d += sg * push;
          a.vphi -= sg * 0.012; b.vphi += sg * 0.012;
          const rel = Math.abs(a.v * Math.sin(a.vphi) - b.v * Math.sin(b.vphi));
          if (rel > 4 && a.bumpT <= 0 && b.bumpT <= 0) { a.bumpT = b.bumpT = 0.5; this.emit('bump', a.isPlayer ? a : b, rel); }
        } else {
          const front = dsr > 0 ? b : a, rear = dsr > 0 ? a : b;
          const dv = rear.v - front.v;
          if (dv > 0) {
            rear.v -= dv * 0.6; front.v += dv * 0.3;
            if (dv > 6 && rear.bumpT <= 0) { rear.bumpT = front.bumpT = 0.5; this.emit('bump', rear.isPlayer ? rear : front, dv); }
          }
          rear.d += (rear.d - front.d >= 0 ? 1 : -1) * 0.02;
          const pen = (5.2 * Math.sqrt(1 - ny * ny) - Math.abs(dsr)) * 0.5;
          rear.s = td.wrap(rear.s - pen); rear.dist -= pen;
          front.s = td.wrap(front.s + pen); front.dist += pen;
        }
      }
    }
    for (const r of R) {
      const lim = td.hwAt(r.s) - TUNE.shipHalf - 0.2;
      if (r.d > lim) r.d = lim; else if (r.d < -lim) r.d = -lim;
    }
  }

  progress() {
    const L = this.td.L, cps = this.td.feat.checkpoints;
    for (const r of this.racers) {
      if (r.finished) continue;
      const lap = Math.floor(r.dist / L);
      if (lap > r.lapDone) {
        if (r.lapDone >= 0) {
          const t = this.raceTime - r.lapStart;
          r.lapTimes.push(t);
          const best = t < r.bestLap;
          if (best) r.bestLap = t;
          this.emit('lap', r, { time: t, best, splits: r.splits.slice() });
        }
        r.lapDone = lap; r.lapStart = this.raceTime; r.cpNext = 0; r.splits = [];
        if (lap >= this.laps) { r.finished = true; r.finishTime = this.raceTime; r.auto = true; this.emit('finish', r); }
      }
      if (r.lapDone >= 0 && r.cpNext < cps.length && r.dist >= r.lapDone * L + cps[r.cpNext]) {
        const t = this.raceTime - r.lapStart;
        r.splits.push(t);
        this.emit('checkpoint', r, { idx: r.cpNext, time: t });
        r.cpNext++;
      }
    }
  }

  standings() {
    const list = this.racers.slice().sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.dist - a.dist;
    });
    list.forEach((r, i) => { r.place = i + 1; });
    return list;
  }

  // Estimated finish time for someone still racing (used on the results screen).
  estimate(r) {
    if (r.finished) return r.finishTime;
    const left = this.laps * this.td.L - r.dist;
    const avg = Math.max(60, r.dist > 100 ? r.dist / Math.max(this.raceTime, 1) : 110);
    return this.raceTime + left / avg;
  }

  resetRacer(r) {
    if (r.resetCool > 0) return;
    // Put back in or just before a gap: set the ship down on the far side of it.
    const td = this.td;
    r.air = false; r.h = 0; r.vh = 0; r.fall = 0;
    for (const j of td.feat.jumps) if (r.s > j.s0 - 30 && r.s < j.s1 + 2) { const adv = td.delta(j.s1 + 14, r.s); r.s = td.wrap(r.s + adv); r.dist += adv; }
    const iw = this.td.islandAt(r.s);
    r.d = iw > 0 ? (r.d >= 0 ? 1 : -1) * (iw + 8) : 0;
    r.phi = 0; r.vphi = 0; r.v = 35; r.hitT = 1; r.resetCool = 2;
    this.emit('reset', r);
  }

  // The AI driver. Returns controls for racer r.
  ai(r) {
    const td = this.td, F = td.feat, c = r.ctl;
    const look = 20 + r.v * 0.3, sA = r.s + look;
    const hwA = Math.min(td.hwAt(sA), td.hwAt(r.s + look * 0.5)) - 2.8;
    let dT = td.lineAt(sA) * r.lineGain + r.lane;

    // Things in the way. Only the nearest group matters, so a slalom is taken one gate at a time.
    const horizon = 30 + r.v * 0.9, B = this.blocks;
    let nb = 0;
    const add = (ahead, lo, hi, car) => { const b = B[nb] || (B[nb] = { ahead: 0, lo: 0, hi: 0, car: false }); b.ahead = ahead; b.lo = lo; b.hi = hi; b.car = !!car; nb++; };
    for (const rk of F.rocks) {
      const ahead = td.delta(rk.s, r.s);
      if (ahead > -3 && ahead < horizon) add(ahead, rk.d - rk.r - 3.2, rk.d + rk.r + 3.2);
    }
    for (const mv of F.movers) {
      const ahead = td.delta(mv.s, r.s);
      if (ahead > -3 && ahead < horizon) {
        // Debris slides across the road: pass behind it.
        const tA = this.time + ahead / Math.max(r.v, 30), md = td.moverD(mv, tA);
        let lo = md - mv.r - 4, hi = md + mv.r + 4;
        if (Math.cos(mv.w * tA + mv.ph) > 0) { if (lo > -hwA) hi = 999; } else if (hi < hwA) lo = -999;
        add(ahead, lo, hi);
      }
    }
    for (const b of F.barriers) {
      const ahead = td.delta(b.s, r.s);
      if (ahead > -1 && ahead < horizon + 40) add(ahead, b.d0 - 2.8, b.d1 + 2.8);
    }
    for (const o of this.racers) {
      if (o === r) continue;
      const ahead = td.delta(o.s, r.s);
      if (ahead > 2 && ahead < 14 + r.v * 0.3 && o.v < r.v - 1.5) add(ahead, o.d - 4.2, o.d + 4.2, true);
    }
    let first = 1e9;
    for (let i = 0; i < nb; i++) if (!B[i].car && B[i].ahead < first) first = B[i].ahead;
    for (let i = 0; i < nb; i++) if (B[i].car) dT = dodge(dT, B[i].lo, B[i].hi, hwA);
    for (let i = 0; i < nb; i++) if (!B[i].car && B[i].ahead <= first + 35) dT = dodge(dT, B[i].lo, B[i].hi, hwA);
    dT = clamp(dT, -hwA, hwA);

    // Split road: pick a lane before the island and stay in it.
    const iwA = Math.max(td.islandAt(sA), td.islandAt(r.s + look * 0.5), td.islandAt(r.s + 5), td.islandAt(r.s + look * 2));
    if (iwA > 0) {
      if (!r.inSplit) { r.inSplit = true; r.side = r.energy < 45 ? 1 : (r.d + r.lane > 0 ? 1 : -1); }
      const min = iwA + 5.5;
      if (dT * r.side < min) dT = r.side * Math.min(min + 2, hwA);
    } else r.inSplit = false;

    const k = td.kappaAt(r.s);
    const sdot = (r.v * Math.cos(r.vphi)) / clamp(1 - k * r.d, 0.6, 1.6);
    const wmax = Math.min(1.3, r.latA / Math.max(r.v, 30));
    // Aim for a sideways speed that closes the gap to the target line.
    const tau = first < 60 ? 0.42 : 0.6;
    const vLat = clamp((dT - r.d) / tau, -26, 26);
    const phiDes = Math.asin(clamp(vLat / Math.max(r.v, 25), -0.5, 0.5));
    c.steer = clamp((k * sdot + (phiDes - r.phi) * 3.5) / wmax, -1, 1);

    let vAllow = 999;
    for (let i = 0; i < LOOK.length; i++) {
      const kk = Math.abs(td.kappaAt(r.s + LOOK[i]));
      const vt2 = (r.latA * r.skill) / Math.max(kk, 1e-4);
      const va = Math.sqrt(vt2 + 2 * 75 * LOOK[i]);
      if (va < vAllow) vAllow = va;
    }
    c.gas = r.v < vAllow;
    c.brake = r.v > vAllow + 5;
    // Never lift off just before a jump: a corner after the landing can wait.
    for (const j of F.jumps) { const to = td.delta(j.s0, r.s); if (to > 0 && to < 130 && r.v < 135) { c.gas = true; c.brake = false; } }
    const open = vAllow > r.vmax * 1.3 && Math.abs(r.phi) < 0.15;
    if (!r.boostOn && r.energy > r.boostAt && open) r.boostOn = true;
    if (r.boostOn && (r.energy < 4 || !open)) r.boostOn = false;
    c.boost = r.boostOn && !r.finished;
    c.drift = false;
    return c;
  }
}

const IDLE = { steer: 0, gas: false, brake: true, boost: false, drift: false, dash: 0 };

function dodge(d, lo, hi, lim) {
  if (d <= lo || d >= hi) return d;
  let toLo = d - lo < hi - d;
  if (toLo && lo < -lim) toLo = false;
  else if (!toLo && hi > lim) toLo = true;
  return toLo ? lo : hi;
}
