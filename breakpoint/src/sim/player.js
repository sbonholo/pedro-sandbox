// The movement controller: one function that moves one player by one step. Pure maths, no graphics.
// The same code moves the human and the bots; only where the inputs come from differs. That is also what would
// let a server run it for online play later: send inputs in, get positions out.
import { closest, hit, pointVel, toLocal, toWorld } from './shapes.js';
import { clamp, dampAngle } from '../core/util.js';

export const TUNE = {
  r: 0.42, h: 1.75,          // body: two balls, one at the feet and one at the chest
  run: 7.6, sprint: 10.4, accel: 62, decel: 50, airAccel: 24,
  jump: 9.7, jump2: 9.2, gUp: 26, gCut: 58, gDown: 36, term: 46,
  coyote: 0.12, buffer: 0.14, // forgiveness: jump a moment after leaving an edge, or a moment before landing
  slideSpeed: 12.4, slideTime: 0.72, slideCd: 0.3, slideFric: 2.6,
  reach: 1.95, mantleMin: 0.45, // ledges this far above the feet can be climbed
};

export const ABILITIES = {
  djump: { id: 'djump', name: 'Double Jump', text: 'Jump once more in the air.', cd: 3, level: 1 },
  burst: { id: 'burst', name: 'Speed Burst', text: 'Run much faster for a moment.', cd: 10, dur: 2.5, level: 2 },
  shield: { id: 'shield', name: 'Shield', text: 'Bars, stamps, steam and falling crates cannot throw you.', cd: 14, dur: 2.6, level: 4 },
  blink: { id: 'blink', name: 'Short Teleport', text: 'Jump 7 metres forward in an instant.', cd: 9, dist: 7, level: 6 },
  focus: { id: 'focus', name: 'Slow Motion', text: 'The whole arena slows down so you can think.', cd: 16, dur: 2.4, level: 8 },
};
export const ABILITY_ORDER = ['djump', 'burst', 'shield', 'blink', 'focus'];

export function makePlayer(id, o) {
  return {
    id, name: o.name || 'Player', bot: !!o.bot, skill: o.skill == null ? 0.5 : o.skill, team: o.team || 0, look: o.look || null, ability: o.ability || 'djump',
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, px: 0, py: 0, pz: 0, pyaw: 0,
    alive: true, done: false, place: 0, outT: 0, finishT: 0, cp: 0, seq: 0, respawnT: 0,
    grounded: false, ground: null, coyote: 0, buffer: 0, airJumps: 0, fromJump: false,
    slideT: 0, slideCd: 0, mantle: null, mantleCd: 0, stunT: 0, flatT: 0, hitCd: 0, landT: 0, jetT: 0, pushT: 0, wade: false,
    cd: 0, burstT: 0, shieldT: 0, focusT: 0, airT: 0, speed: 0, emote: 0, emoteT: 0,
    inp: { mx: 0, mz: 0, jumpPress: false, jumpHeld: false, sprint: false, slidePress: false, abilityPress: false },
    stats: { jumps: 0, slides: 0, mantles: 0, hits: 0, abilities: 0, dist: 0, air: 0, close: 0, falls: 0 },
  };
}

const pv = [0, 0, 0], tv = [0, 0, 0];

function doJump(pl, W, v) {
  pl.vy = v; pl.grounded = false; pl.ground = null; pl.coyote = 0; pl.buffer = 0; pl.fromJump = true;
  if (pl.slideT > 0) { pl.slideT = 0; pl.slideCd = TUNE.slideCd; }
  pl.stats.jumps++; W.emit({ type: 'jump', id: pl.id, x: pl.x, y: pl.y, z: pl.z });
}

function blocked(pl, W, x, y, z) {
  for (const s of W.solids) { if (!s.on) continue; if (closest(s, x, y + TUNE.r + 0.1, z, TUNE.r - 0.05) && hit.pen > 0.05) return true; if (closest(s, x, y + TUNE.h - TUNE.r, z, TUNE.r - 0.05) && hit.pen > 0.05) return true; }
  return false;
}

function useAbility(pl, W, dx, dz) {
  const a = ABILITIES[pl.ability];
  if (!a) return;
  if (pl.ability === 'djump') {
    if (pl.grounded || pl.airJumps > 0 || pl.mantle) return;
    pl.vy = TUNE.jump2 * W.env.jump; pl.airJumps = 1; pl.fromJump = true; pl.buffer = 0;
    W.emit({ type: 'djump', id: pl.id, x: pl.x, y: pl.y, z: pl.z });
  } else if (pl.ability === 'burst') pl.burstT = a.dur;
  else if (pl.ability === 'shield') pl.shieldT = a.dur;
  else if (pl.ability === 'focus') pl.focusT = a.dur;
  else if (pl.ability === 'blink') {
    let d = a.dist;
    for (; d > 1.5; d -= 0.5) if (!blocked(pl, W, pl.x + dx * d, pl.y, pl.z + dz * d)) break;
    const fx = pl.x, fy = pl.y, fz = pl.z;
    pl.x += dx * d; pl.z += dz * d; pl.mantle = null;
    if (!pl.grounded) pl.vy = Math.max(pl.vy, 3.5);
    pl.grounded = false; pl.ground = null; pl.coyote = TUNE.coyote;
    W.emit({ type: 'blink', id: pl.id, x: fx, y: fy, z: fz, tx: pl.x, ty: pl.y, tz: pl.z });
  }
  pl.cd = a.cd; pl.stats.abilities++;
  W.emit({ type: 'ability', id: pl.id, ability: pl.ability, x: pl.x, y: pl.y, z: pl.z });
}

function tryMantle(pl, W, fx, fz) {
  const T = TUNE, ax = pl.x + fx * (T.r + 0.5), az = pl.z + fz * (T.r + 0.5);
  const y = W.groundAt(ax, pl.y + T.reach, az, T.reach - T.mantleMin);
  if (y === -Infinity) return false;
  const s = W.gs;
  if (s.m[4] < 0.93 || !s.on) return false;
  const h = y - pl.y;
  pl.mantle = { s, t: 0, dur: 0.22 + 0.12 * (h / T.reach), sx: pl.x, sy: pl.y, sz: pl.z, l: toLocal(s, ax + fx * 0.2, y, az + fz * 0.2, [0, 0, 0]) };
  pl.vx = pl.vy = pl.vz = 0; pl.slideT = 0; pl.yaw = Math.atan2(fx, fz);
  pl.stats.mantles++; W.emit({ type: 'mantle', id: pl.id, x: pl.x, y: pl.y, z: pl.z });
  return true;
}

function knock(pl, s, W) {
  pointVel(s, hit.x, hit.y, hit.z, tv);
  let kx = tv[0] + hit.nx * 4, kz = tv[2] + hit.nz * 4;
  const l = Math.hypot(kx, kz) || 1, sp = Math.min(11, Math.hypot(tv[0], tv[2]) * 0.5 + s.knock);
  pl.vx = kx / l * sp; pl.vz = kz / l * sp; pl.vy = 5.6;
  pl.grounded = false; pl.ground = null; pl.coyote = 0; pl.stunT = 0.6; pl.hitCd = 1.1; pl.slideT = 0; pl.mantle = null; pl.fromJump = false;
  pl.stats.hits++; W.emit({ type: 'hit', id: pl.id, x: hit.x, y: hit.y, z: hit.z });
}

export function stepPlayer(pl, W, dt) {
  const T = TUNE, inp = pl.inp, env = W.env;
  pl.px = pl.x; pl.py = pl.y; pl.pz = pl.z; pl.pyaw = pl.yaw;
  for (const k of ['stunT', 'flatT', 'hitCd', 'landT', 'jetT', 'pushT', 'slideCd', 'mantleCd', 'cd', 'burstT', 'shieldT', 'focusT', 'emoteT']) if (pl[k] > 0) pl[k] = Math.max(0, pl[k] - dt);
  if (inp.jumpPress) pl.buffer = T.buffer; else if (pl.buffer > 0) pl.buffer -= dt;

  let mx = inp.mx, mz = inp.mz, mag = Math.hypot(mx, mz);
  if (mag > 1) { mx /= mag; mz /= mag; mag = 1; }
  const stunned = pl.stunT > 0, hasIn = mag > 0.05;
  const fx = hasIn ? mx / mag : Math.sin(pl.yaw), fz = hasIn ? mz / mag : Math.cos(pl.yaw);
  if (hasIn || inp.jumpPress) pl.emoteT = 0;

  if (inp.abilityPress && pl.cd <= 0 && !stunned) useAbility(pl, W, fx, fz);

  // ---- climbing onto a ledge: the body is carried up and over, following the ledge if it moves
  if (pl.mantle) {
    const m = pl.mantle;
    if (!m.s.on) { pl.mantle = null; pl.mantleCd = 0.3; } else {
      m.t += dt; const k = m.t / m.dur;
      toWorld(m.s, m.l[0], m.l[1], m.l[2], tv);
      const ky = Math.min(1, k * 1.5), kh = clamp((k - 0.35) / 0.65, 0, 1);
      const ey = ky * ky * (3 - 2 * ky), eh = kh * kh * (3 - 2 * kh);
      pl.x = m.sx + (tv[0] - m.sx) * eh; pl.z = m.sz + (tv[2] - m.sz) * eh; pl.y = m.sy + (tv[1] - m.sy) * ey;
      if (k >= 1) {
        pl.mantle = null; pl.mantleCd = 0.15; pl.x = tv[0]; pl.y = tv[1]; pl.z = tv[2];
        pointVel(m.s, pl.x, pl.y, pl.z, pv); pl.vx = pv[0] + fx * (hasIn ? 3 : 0); pl.vy = pv[1]; pl.vz = pv[2] + fz * (hasIn ? 3 : 0);
        pl.grounded = true; pl.ground = m.s; pl.airJumps = 0; pl.coyote = T.coyote; pl.fromJump = false;
      }
      pl.speed = 0;
      return;
    }
  }

  if (stunned) { mx *= 0.2; mz *= 0.2; }
  const top = (inp.sprint ? T.sprint : T.run) * (pl.burstT > 0 ? 1.45 : 1) * (pl.landT > 0 ? 0.55 : 1) * (pl.wade ? 0.62 : 1);
  const wx = mx * top, wz = mz * top;
  const wasGrounded = pl.grounded;
  if (pl.grounded && (!pl.ground || !pl.ground.on)) { pl.grounded = false; pl.ground = null; pl.coyote = T.coyote; }

  if (pl.grounded) {
    const g = pl.ground, m = g.m; pointVel(g, pl.x, pl.y, pl.z, pv);
    let rx = pl.vx - pv[0], rz = pl.vz - pv[2];
    const nx = m[3], ny = m[4], nz = m[5];
    // steep floors pull you downhill and leave you less grip
    const steep = clamp((0.982 - ny) / 0.045, 0, 1);
    if (pl.slideT > 0) {
      pl.slideT -= dt;
      const f = Math.exp(-T.slideFric * dt * env.fric);
      rx = rx * f + wx * 1.1 * dt; rz = rz * f + wz * 1.1 * dt;
      if (pl.slideT <= 0 || (rx * rx + rz * rz < 5 && pl.slideT < T.slideTime - 0.35)) { pl.slideT = 0; pl.slideCd = T.slideCd; }
    } else {
      const a = (hasIn ? T.accel : T.decel) * env.fric * (stunned ? 0.45 : 1) * (1 - 0.9 * steep);
      const dx = wx + env.windX * 0.36 - rx, dz = wz + env.windZ * 0.36 - rz, l = Math.hypot(dx, dz), st = a * dt;
      if (l <= st) { rx += dx; rz += dz; } else { rx += dx / l * st; rz += dz / l * st; }
    }
    if (steep > 0) { const gs = 30 * steep * ny; rx += nx * gs * dt; rz += nz * gs * dt; }
    pl.vx = rx + pv[0]; pl.vz = rz + pv[2];
    pl.vy = pv[1] - (rx * nx + rz * nz) / ny;
    pl.speed = Math.hypot(rx, rz); pl.stats.dist += pl.speed * dt;
    if (inp.slidePress && pl.slideT <= 0 && pl.slideCd <= 0 && !stunned) {
      const fast = pl.speed > 3, s2 = fast ? Math.max(pl.speed + 2.4, T.slideSpeed) : 4.2;
      pl.vx = pv[0] + fx * s2; pl.vz = pv[2] + fz * s2; pl.slideT = fast ? T.slideTime : 0.6; pl.yaw = Math.atan2(fx, fz);
      pl.stats.slides++; W.emit({ type: 'slide', id: pl.id, x: pl.x, y: pl.y, z: pl.z });
    }
    if (pl.buffer > 0 && !stunned) doJump(pl, W, T.jump * env.jump + Math.max(0, pv[1]));
  } else {
    if (hasIn) {
      const a = T.airAccel * (stunned ? 0.2 : 1) * dt, sp0 = Math.hypot(pl.vx, pl.vz), cap = Math.max(top, sp0);
      const dx = wx - pl.vx, dz = wz - pl.vz, l = Math.hypot(dx, dz);
      if (l <= a) { pl.vx = wx; pl.vz = wz; } else { pl.vx += dx / l * a; pl.vz += dz / l * a; }
      const sp1 = Math.hypot(pl.vx, pl.vz);
      if (sp1 > cap) { pl.vx *= cap / sp1; pl.vz *= cap / sp1; }
    }
    const g = (pl.vy > 0 ? (pl.fromJump && !inp.jumpHeld ? T.gCut : T.gUp) : T.gDown) * env.g;
    pl.vy = Math.max(-T.term, pl.vy - g * dt);
    pl.coyote -= dt; pl.airT += dt; pl.stats.air += dt;
    pl.speed = Math.hypot(pl.vx, pl.vz);
    if (pl.buffer > 0 && pl.coyote > 0 && !stunned) doJump(pl, W, T.jump * env.jump);
    else if (inp.jumpPress && pl.ability === 'djump' && pl.cd <= 0 && !stunned && pl.airJumps < 1) useAbility(pl, W, fx, fz);
    if (!pl.grounded && pl.vy < 5 && pl.mantleCd <= 0 && hasIn && !stunned && tryMantle(pl, W, fx, fz)) return;
  }
  if (!pl.grounded && (env.windX || env.windZ)) { pl.vx += env.windX * dt; pl.vz += env.windZ * dt; }
  if (hasIn && pl.slideT <= 0 && !stunned) pl.yaw = dampAngle(pl.yaw, Math.atan2(mx, mz), 16, dt);

  // ---- move and collide (in small pieces when fast, so thin floors are never skipped)
  const vy0 = pl.vy, travel = Math.hypot(pl.vx, pl.vy, pl.vz) * dt, n = travel > 0.3 ? Math.min(4, Math.ceil(travel / 0.3)) : 1, h = dt / n, r = T.r;
  const low = pl.slideT > 0 || pl.flatT > 0;
  let gHit = null, gny = 0.6, gvy = 0;
  for (let i = 0; i < n; i++) {
    pl.x += pl.vx * h; pl.y += pl.vy * h; pl.z += pl.vz * h;
    for (let it = 0; it < 2; it++) {
      let any = false;
      for (const s of W.solids) {
        if (!s.on) continue;
        const dx = pl.x - s.p[0], dy = pl.y + 0.9 - s.p[1], dz = pl.z - s.p[2], rr = s.br + 1.4;
        if (dx * dx + dy * dy + dz * dz > rr * rr) continue;
        for (let k = 0; k < (low ? 1 : 2); k++) {
          if (!closest(s, pl.x, pl.y + (k ? T.h - r : r), pl.z, r) || hit.pen <= 0) continue;
          // A bar throws you once, then passes through you for a moment (no juggling). A shield lets it pass harmlessly.
          if (s.knock > 0) { if (pl.shieldT <= 0 && pl.hitCd <= 0) { knock(pl, s, W); any = true; } continue; }
          let nx = hit.nx, ny = hit.ny, nz = hit.nz, pen = hit.pen;
          if (k === 1 && ny > 0.3) { const l = Math.hypot(nx, nz); if (l < 0.25) continue; nx /= l; nz /= l; ny = 0; pen = Math.min(pen, 0.2); }
          pl.x += nx * pen; pl.y += ny * pen; pl.z += nz * pen;
          pointVel(s, hit.x, hit.y, hit.z, pv);
          const rvn = (pl.vx - pv[0]) * nx + (pl.vy - pv[1]) * ny + (pl.vz - pv[2]) * nz;
          if (rvn < 0) { pl.vx -= nx * rvn; pl.vy -= ny * rvn; pl.vz -= nz * rvn; }
          if (k === 0 && ny > gny && s.walk) { gny = ny; gHit = s; gvy = pv[1]; }
          any = true;
        }
      }
      if (!any) break;
    }
  }
  if (gHit && pl.vy - gvy <= 2) { pl.grounded = true; pl.ground = gHit; } else if (pl.grounded) {
    // keep the feet on the floor over small steps, slopes and floors that move down
    const y = W.groundAt(pl.x, pl.y + 0.4, pl.z, 0.85);
    if (y !== -Infinity) { const s = W.gs, ny = s.m[4]; pl.y = y + r * (1 / ny - 1); pl.ground = s; } else { pl.grounded = false; pl.ground = null; pl.coyote = T.coyote; pl.fromJump = false; }
  }
  if (pl.grounded && !wasGrounded) {
    const impact = -vy0; pl.airJumps = 0; pl.fromJump = false;
    if (impact > 21) pl.landT = 0.32; else if (impact > 15) pl.landT = 0.12;
    if (impact > 4 || pl.airT > 0.25) W.emit({ type: 'land', id: pl.id, x: pl.x, y: pl.y, z: pl.z, impact });
    pl.airT = 0;
  }
  if (pl.grounded && pl.ground.piece) pl.ground.piece.onStep(pl, W);
}
