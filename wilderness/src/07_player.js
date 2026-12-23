// ===================== INPUT STATE =====================
const IN = { keys: new Set(), lookX: 0, lookY: 0, mx: 0, my: 0, stickMag: 0, sprint: false, crouchHeld: false, useHeld: false, edges: new Set(), lastLook: 0, padUse: false };
function edge(k) { if (IN.edges.has(k)) { IN.edges.delete(k); return true; } return false; }

// ===================== PLAYER STATE =====================
const PR = .34;
const PL = {
  pos: new THREE.Vector3(SPAWN.x, 0, SPAWN.z), vel: new THREE.Vector3(), yaw: 0, hspeed: 0, moved: 0, onGround: true, onTerrain: true, airT: 0, crouch: false,
  swimming: false, diving: false, climbing: false, ladder: null, climbPh: 0, carry: null, action: null, lookTarget: null, landStr: 1, coyote: 0, jumpBuf: 0, noise: 0,
  stats: { hp: 100, food: 85, water: 85, stam: 100, warm: 70, oxy: 100 }, maxStam: 100, wet: 0, staminaLock: 0, minVy: 0, target: null, steepT: 0, dead: false,
  spawn: { x: SPAWN.x, z: SPAWN.z }, hurt: 0, underwater: false, inWater: 0, fishing: null, lastStepT: 0, regenDelay: 0, blessing: false,
};
const CAM = { yaw: Math.PI, pitch: .28, dist: 4.6, distT: 4.6, cur: 4.6, pivot: new THREE.Vector3(), shake: 0, fov: 62, lookT: 0, menuT: 0 };
const _near = [], _near2 = [];

// ===================== GROUND / COLLISION =====================
const GQ = { h: 0, terrain: true, surf: null };
function groundAt(x, z, feetY, stepUp = .55) {
  let h = getH(x, z); GQ.terrain = true; GQ.surf = null;
  gridQuery(x, z, 2, _near2);
  for (const o of _near2) {
    let sy = null;
    if (o.kind === 'surf' || (o.kind === 'struct' && o.walk)) {
      const dx = x - o.x, dz = z - o.z; const lx = dx * o.cos - dz * o.sin, lz = dx * o.sin + dz * o.cos;
      if (Math.abs(lx) <= o.hw && Math.abs(lz) <= o.hd) { sy = o.ramp ? o.y + clamp((lz + o.hd) / (2 * o.hd), 0, 1) * o.ramp : o.y; }
    } else if (o.kind === 'log' && !o.carried) {
      const vx = o.dx * o.len / 2, vz = o.dz * o.len / 2; let t = ((x - o.x + vx) * o.dx + (z - o.z + vz) * o.dz) / o.len; if (t < 0 || t > 1) continue;
      const px = o.x - vx + o.dx * o.len * t, pz = o.z - vz + o.dz * o.len * t; const d = Math.hypot(x - px, z - pz); if (d < o.r * .95) sy = o.y + Math.sqrt(o.r * o.r - d * d);
    }
    if (sy !== null && sy > h && sy <= feetY + stepUp) { h = sy; GQ.terrain = false; GQ.surf = o; }
  }
  GQ.h = h; return GQ;
}
function resolveCollisions(p, feetY, height = 1.7, r = PR) {
  gridQuery(p.x, p.z, 3, _near);
  for (let iter = 0; iter < 2; iter++) {
    for (const o of _near) {
      if (!o.solid) continue;
      if (o.kind === 'tree' || o.kind === 'rock') { if (!o.alive) continue; }
      if (o.y0 !== undefined && (feetY + height < o.y0 || feetY > o.y1 - .45)) continue;
      if (o.kind === 'tree' && feetY > o.y + o.height * .7) continue;
      if (o.kind === 'rock' && feetY > o.y + o.r * .85) continue;
      if (o.box) {
        const dx = p.x - o.x, dz = p.z - o.z; const lx = dx * o.cos - dz * o.sin, lz = dx * o.sin + dz * o.cos;
        const cx = clamp(lx, -o.hw, o.hw), cz = clamp(lz, -o.hd, o.hd); let ex = lx - cx, ez = lz - cz; let d = Math.hypot(ex, ez);
        if (d < r) {
          let nx, nz, push;
          if (d < 1e-5) { const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz); if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; push = px + r; } else { nx = 0; nz = Math.sign(lz) || 1; push = pz + r; } }
          else { nx = ex / d; nz = ez / d; push = r - d; }
          // back to world
          const wx = nx * o.cos + nz * o.sin, wz = -nx * o.sin + nz * o.cos; p.x += wx * push; p.z += wz * push;
        }
      } else if (o.r) {
        const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), md = o.r + r;
        if (d < md && d > 1e-5) { p.x += dx / d * (md - d); p.z += dz / d * (md - d); }
      }
    }
    // cave dome wall
    const C = PROPS.cave; if (C) { const dx = p.x - C.x, dz = p.z - C.z, d = Math.hypot(dx, dz); const R = C.R - .9;
      if (d > R - .6 && d < R + 1.6 && feetY < C.y + 4) { const a = Math.atan2(dz, dx); if (Math.abs(wrapAngle(a - C.entA)) > C.win * .8) { const inside = d < R + .5; const tgt = inside ? R - .6 : R + 1.6; p.x = C.x + dx / d * tgt; p.z = C.z + dz / d * tgt; } } }
  }
  p.x = clamp(p.x, -BOUND, BOUND); p.z = clamp(p.z, -BOUND, BOUND);
}

// ===================== PLAYER UPDATE =====================
const _wish = new THREE.Vector3(), _prev = new THREE.Vector3();
function updatePlayer(dt) {
  const st = PL.stats; const busy = G.panelOpen && G.panelOpen !== 'build';
  // ----- input → wish direction -----
  let ix = 0, iy = 0;
  if (!busy && !PL.dead) {
    ix = (IN.keys.has('KeyD') ? 1 : 0) - (IN.keys.has('KeyA') ? 1 : 0) + IN.mx; iy = (IN.keys.has('KeyW') ? 1 : 0) - (IN.keys.has('KeyS') ? 1 : 0) + IN.my;
  }
  const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const mag = Math.min(1, il);
  const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw); const rx = -fz, rz = fx;
  _wish.set(fx * iy + rx * ix, 0, fz * iy + rz * ix);
  const locked = PL.action && ACTIONS[PL.action.name].lock;
  if (locked || PL.fishing) _wish.set(0, 0, 0);
  // ----- crouch -----
  if (edge('crouch')) PL.crouch = !PL.crouch;
  if (PL.swimming || PL.climbing) PL.crouch = false;
  // ----- speeds -----
  const wd = waterLevel(PL.pos.x, PL.pos.z) - PL.pos.y; PL.inWater = wd;
  const wantSprint = (IN.sprint || IN.keys.has('ShiftLeft') || IN.keys.has('ShiftRight')) && mag > .3 && !PL.crouch && !PL.carry && st.stam > 1 && PL.staminaLock <= 0;
  let speed = PL.crouch ? 1.8 : (IN.stickMag > 0 && IN.stickMag < .55 ? 2.0 : 4.4);
  let sprinting = false;
  if (wantSprint && !PL.swimming) { speed = 7.3; sprinting = true; }
  if (PL.carry) speed = Math.min(speed, 3.1);
  if (!PL.swimming && wd > .45) speed *= lerp(1, .55, clamp((wd - .45) / .8, 0, 1));
  if (PL.swimming) { speed = (wantSprint ? 3.9 : 2.5); sprinting = wantSprint; }
  if (st.warm < 15) speed *= .85;
  // ----- swimming / climbing / walking -----
  _prev.copy(PL.pos);
  const g = groundAt(PL.pos.x, PL.pos.z, PL.pos.y + .1);
  const wl = waterLevel(PL.pos.x, PL.pos.z); const depth = wl - g.h;
  const shouldSwim = depth > 1.32 && PL.pos.y < wl - .9;
  if (shouldSwim && !PL.swimming) { PL.swimming = true; PL.climbing = false; if (PL.carry) dropCarry(); splash(PL.pos.x, wl, PL.pos.z, 1.2); sfx('splash'); }
  if (PL.swimming && (depth < 1.15 || PL.pos.y > wl - .5 && depth < 1.3)) { PL.swimming = false; PL.diving = false; }
  if (PL.climbing) updateClimb(dt, ix, iy);
  else if (PL.swimming) {
    const a = 1 - Math.exp(-3.2 * dt); PL.vel.x += (_wish.x * speed - PL.vel.x) * a; PL.vel.z += (_wish.z * speed - PL.vel.z) * a;
    const surfY = wl - 1.28; let ty = surfY; PL.diving = IN.crouchHeld && !busy;
    if (PL.diving) ty = Math.max(g.h + .3, PL.pos.y - 2.2 * dt * 6);
    else if (PL.pos.y < surfY - .1) ty = Math.min(surfY, PL.pos.y + (IN.keys.has('Space') ? 3.4 : 1.6) * dt * 6);
    PL.vel.y = (ty - PL.pos.y) * (PL.diving ? 1 : 2.5); PL.vel.y = clamp(PL.vel.y, -2.4, 3);
    PL.pos.addScaledVector(PL.vel, dt); PL.onGround = false; PL.airT = 0; PL.wet = 1;
    if (Math.random() < dt * PL.hspeed * 2 && !PL.diving) { addRipple(PL.pos.x, PL.pos.z, .7); splash(PL.pos.x, wl, PL.pos.z, .3); }
    if (PL.hspeed > .5 && Math.random() < dt * 1.2) sfx('swim');
    if (sprinting) st.stam -= 9 * dt;
  } else {
    const accel = PL.onGround ? (_wish.lengthSq() > 0 ? 11 : 14) : 2.2; const a = 1 - Math.exp(-accel * dt);
    let tx = _wish.x * speed, tz = _wish.z * speed;
    // steep slope handling
    getNormal(PL.pos.x, PL.pos.z, _v4); const steep = PL.onTerrain && PL.onGround && _v4.y < .64;
    if (steep) {
      const upd = -(tx * _v4.x + tz * _v4.z); // >0 means moving uphill
      if (upd > 0) {
        PL.steepT += dt; if (PL.steepT > .25 && st.stam > 8 && !PL.carry && !PL.action) startClimb();
        tx += _v4.x * upd; tz += _v4.z * upd;
      }
      tx += _v4.x * 6; tz += _v4.z * 6;
    } else PL.steepT = 0;
    PL.vel.x += (tx - PL.vel.x) * a; PL.vel.z += (tz - PL.vel.z) * a;
    // jump
    if (edge('jump')) PL.jumpBuf = .15;
    PL.jumpBuf -= dt; PL.coyote -= dt;
    if (PL.onGround) PL.coyote = .12;
    if (PL.jumpBuf > 0 && PL.coyote > 0 && !locked && st.stam > 6 && !PL.carry) {
      PL.vel.y = PL.crouch ? 5.6 : 7.2; PL.onGround = false; PL.coyote = 0; PL.jumpBuf = 0; st.stam -= 7; PL.crouch = false; sfx('jump'); PL.sq = -.18; burst(PL.pos.x, PL.pos.y + .05, PL.pos.z, 6, 2, .8, .4, .12, 1, 1, 1, .7, .4); PL.regenDelay = .6;
    }
    PL.vel.y -= 23 * dt; if (PL.vel.y < -40) PL.vel.y = -40;
    PL.pos.x += PL.vel.x * dt; PL.pos.z += PL.vel.z * dt;
    resolveCollisions(PL.pos, PL.pos.y);
    PL.pos.y += PL.vel.y * dt;
    const gq = groundAt(PL.pos.x, PL.pos.z, Math.max(PL.pos.y, _prev.y));
    if (PL.pos.y <= gq.h + .02 && PL.vel.y <= 0) {
      if (!PL.onGround) onLand(-PL.minVy);
      PL.pos.y = gq.h; PL.vel.y = 0; PL.onGround = true; PL.airT = 0; PL.minVy = 0; PL.onTerrain = gq.terrain;
    } else if (PL.onGround && PL.vel.y <= 0 && PL.pos.y - gq.h < .45 && PL.pos.y - gq.h > 0) {
      PL.pos.y = gq.h; PL.vel.y = 0; PL.onTerrain = gq.terrain;   // stick to slopes / steps down
    } else { PL.onGround = false; PL.airT += dt; PL.minVy = Math.min(PL.minVy, PL.vel.y); }
    if (sprinting) { st.stam -= 11 * dt; PL.regenDelay = .7; }
  }
  if (PL.swimming) resolveCollisions(PL.pos, PL.pos.y);
  // ladder check
  if (!PL.climbing && !PL.swimming && iy > .3) { for (const o of _near) if (o.kind === 'ladder' && Math.hypot(PL.pos.x - o.x, PL.pos.z - o.z) < .9 && PL.pos.y < o.y1 - 1 && PL.pos.y > o.y0 - .5) { PL.climbing = true; PL.ladder = o; PL.vel.set(0, 0, 0); break; } }
  // ----- facing -----
  const hv = Math.hypot(PL.pos.x - _prev.x, PL.pos.z - _prev.z); PL.moved = PL.onGround ? hv : 0; PL.hspeed = damp(PL.hspeed, hv / Math.max(dt, 1e-4), 12, dt);
  if (PL.climbing) { /* facing set in updateClimb */ }
  else if (PL.action && PL.action.face != null) PL.yaw = dampAngle(PL.yaw, PL.action.face, 14, dt);
  else if (_wish.lengthSq() > .01) PL.yaw = dampAngle(PL.yaw, Math.atan2(_wish.x, _wish.z), PL.swimming ? 5 : sprinting ? 9 : 12, dt);
  // ----- stamina -----
  PL.regenDelay -= dt; if (st.stam <= 0) { st.stam = 0; PL.staminaLock = 1.2; }
  PL.staminaLock -= dt;
  if (PL.regenDelay <= 0 && !PL.climbing) st.stam = Math.min(PL.maxStam, st.stam + dt * (st.food < 15 || st.warm < 20 ? 8 : 17));
  // ----- noise for animals -----
  PL.noise = PL.hspeed < .3 ? 1 : PL.crouch ? 4 : sprinting ? 30 : PL.hspeed > 3 ? 16 : 9; if (PL.action && (PL.action.name === 'chop' || PL.action.name === 'mine')) PL.noise = 35;
  // ----- actions -----
  if (PL.action) {
    const a = PL.action; const def = ACTIONS[a.name]; const prevT = a.t; a.t += dt;
    if (prevT < def.dur * def.hit && a.t >= def.dur * def.hit && a.onHit) a.onHit();
    if (a.t >= def.dur) { PL.action = null; if (a.onEnd) a.onEnd(); }
  }
  // held item
  updateHeld(dt);
  // underwater / oxygen
  const headY = PL.pos.y + (PL.swimming ? 1.3 : 1.6); PL.underwater = headY < wl - .05;
  if (PL.underwater) { st.oxy -= dt * 3.4; if (st.oxy <= 0) { st.oxy = 0; damagePlayer(6 * dt, 'drown'); } } else st.oxy = Math.min(100, st.oxy + dt * 25);
  // footsteps in water ripples
  if (!PL.swimming && PL.inWater > .05 && PL.hspeed > .5 && Math.random() < dt * 4) addRipple(PL.pos.x, PL.pos.z, .5);
  G.uniforms.uPlayer.value.copy(PL.pos);
}
function startClimb() { PL.climbing = true; PL.climbPh = 0; PL.vel.set(0, 0, 0); PL.steepT = 0; getNormal(PL.pos.x, PL.pos.z, _v4); PL.yaw = Math.atan2(-_v4.x, -_v4.z); }
function updateClimb(dt, ix, iy) {
  const st = PL.stats;
  if (PL.ladder) {
    const o = PL.ladder; PL.pos.x = damp(PL.pos.x, o.x, 10, dt); PL.pos.z = damp(PL.pos.z, o.z, 10, dt); PL.yaw = dampAngle(PL.yaw, o.yaw, 10, dt);
    const v = iy * 2.2; PL.pos.y += v * dt; PL.climbPh += Math.abs(v) * dt * 3.2; PL.onGround = false; PL.vel.set(0, 0, 0);
    if (PL.pos.y >= o.y1) { PL.pos.y = o.y1; PL.pos.x += Math.sin(o.yaw) * .9; PL.pos.z += Math.cos(o.yaw) * .9; PL.climbing = false; PL.ladder = null; PL.onGround = true; }
    else if (PL.pos.y <= o.y0 && iy < 0 || edge('jump')) { PL.climbing = false; PL.ladder = null; PL.pos.x -= Math.sin(o.yaw) * .5; PL.pos.z -= Math.cos(o.yaw) * .5; }
    PL.hspeed = 0; return;
  }
  getNormal(PL.pos.x, PL.pos.z, _v4);
  PL.yaw = dampAngle(PL.yaw, Math.atan2(-_v4.x, -_v4.z), 8, dt);
  const fx = -_v4.x, fz = -_v4.z, fl = Math.hypot(fx, fz) || 1; const sx = -fz / fl, sz = fx / fl;
  const up = iy * 1.5, side = ix * 1.1;
  PL.pos.x += (fx / fl * up + sx * side) * dt; PL.pos.z += (fz / fl * up + sz * side) * dt;
  resolveCollisions(PL.pos, PL.pos.y);
  PL.pos.y = getH(PL.pos.x, PL.pos.z); PL.climbPh += (Math.abs(up) + Math.abs(side)) * dt * 3.2;
  st.stam -= dt * (3 + Math.abs(up) * 4); PL.regenDelay = .8; PL.onGround = true; PL.onTerrain = true; PL.hspeed = 0;
  if (Math.abs(up) + Math.abs(side) > .1 && Math.random() < dt * 2) sfx('step', 'rock');
  getNormal(PL.pos.x, PL.pos.z, _v4);
  if (_v4.y > .72) { PL.climbing = false; }
  if (st.stam <= 0) { PL.climbing = false; PL.vel.set(_v4.x * 3, 0, _v4.z * 3); PL.onGround = false; PL.pos.y += .1; feed('Too tired to hold on!'); }
  if (edge('jump')) { PL.climbing = false; PL.vel.set(_v4.x * 4, 5, _v4.z * 4); PL.onGround = false; PL.pos.y += .1; }
}
function onLand(v) {
  PL.landStr = clamp((v - 3) / 9, .25, 1); if (v > 4) AN.landW = 1; PL.sq = clamp(v / 26, .06, .3);
  if (v > 13.5) { damagePlayer((v - 13.5) * 5.5, 'fall'); CAM.shake = .5; }
  sfx('land', surfaceType()); if (v > 6) burst(PL.pos.x, PL.pos.y + .05, PL.pos.z, 8, 2.5, 1, .6, .12, .45, .38, .28, .3, .6);
}
function surfaceType() { if (PL.inWater > .05) return 'water'; if (!PL.onTerrain) return 'wood'; getNormal(PL.pos.x, PL.pos.z, _v4); if (_v4.y < .8 || PL.pos.y > 52) return 'rock'; if (trailMask(PL.pos.x, PL.pos.z) > .4) return 'dirt'; return 'grass'; }
function onFootstep() {
  const t = surfaceType(); sfx('step', t);
  if (t === 'water') { addRipple(PL.pos.x, PL.pos.z, .6); splash(PL.pos.x, PL.pos.y + PL.inWater, PL.pos.z, .25); }
  else if (G.uniforms.uSnow.value > .3 || PL.pos.y > 56) emit(PL.pos.x, PL.pos.y + .05, PL.pos.z, 0, .4, 0, .6, .1, .9, .92, .95, .5, .2);
  else if (t === 'dirt' && PL.hspeed > 5) emit(PL.pos.x, PL.pos.y + .05, PL.pos.z, (Math.random() - .5), .5, (Math.random() - .5), .7, .14, .45, .38, .28, .4, .1);
}
function splash(x, y, z, s) { burst(x, y + .05, z, Math.ceil(10 * s), 2 * s, 2.2 * s, .7, .09, .8, .88, .92, 1, .8); }
function damagePlayer(n, why) {
  if (PL.dead || G.mode !== 'play' || tutSafe()) return; PL.stats.hp -= n; PL.hurt = Math.min(1, PL.hurt + n / 25);
  if (n > 3) { CAM.shake = Math.max(CAM.shake, Math.min(.6, n / 30)); sfx('hurt'); }
  if (PL.stats.hp <= 0) { PL.stats.hp = 0; playerDied(why); }
}

// ===================== CAMERA =====================
function updateCamera(dt) {
  const cam = G.camera;
  // look input
  const sens = .0024 * S.sens; CAM.yaw -= IN.lookX * sens; CAM.pitch = clamp(CAM.pitch + IN.lookY * sens * (S.invertY ? -1 : 1), -.75, 1.3);
  if (Math.abs(IN.lookX) + Math.abs(IN.lookY) > .5) CAM.lookT = 0; IN.lookX = IN.lookY = 0; CAM.lookT += dt;
  if (S.autoCam && CAM.lookT > 1.6 && PL.hspeed > 1.5 && !PL.climbing && !G.buildMode) CAM.yaw = dampAngle(CAM.yaw, PL.yaw, .8 * clamp(PL.hspeed / 5, 0, 1), dt);
  const crouchOff = AN.crouchW * .45; const swimOff = PL.swimming ? 1.25 - (PL.diving ? 0 : 0) : 0;
  const pivY = PL.pos.y + (PL.swimming ? 1.25 : 1.55 - crouchOff) + (PL.climbing ? .2 : 0);
  void swimOff;
  CAM.pivot.x = damp(CAM.pivot.x, PL.pos.x, 16, dt); CAM.pivot.z = damp(CAM.pivot.z, PL.pos.z, 16, dt); CAM.pivot.y = damp(CAM.pivot.y, pivY, PL.onGround ? 12 : 7, dt);
  if (Math.abs(CAM.pivot.x - PL.pos.x) > 3 || Math.abs(CAM.pivot.z - PL.pos.z) > 3) { CAM.pivot.x = PL.pos.x; CAM.pivot.z = PL.pos.z; CAM.pivot.y = pivY; }
  const cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch); const dx = Math.sin(CAM.yaw) * cp, dy = -sp, dz = Math.cos(CAM.yaw) * cp;
  const shoulder = .42 * smoothstep(1.5, 4, CAM.distT); const rx = -Math.cos(CAM.yaw), rz = Math.sin(CAM.yaw);
  const px = CAM.pivot.x + rx * shoulder, py = CAM.pivot.y, pz = CAM.pivot.z + rz * shoulder;
  // collision march
  let want = CAM.distT * (G.buildMode ? 1.25 : 1); let hit = want; const steps = 14;
  gridQuery(px - dx * want * .5, pz - dz * want * .5, want * .5 + 2, _near);
  for (let i = 1; i <= steps; i++) {
    const d = want * i / steps; const x = px - dx * d, y = py - dy * d, z = pz - dz * d;
    if (y < getH(x, z) + .28) { hit = Math.max(.6, d - want / steps); break; }
    let blocked = false;
    for (const o of _near) { if (!o.solid) continue; if ((o.kind === 'tree' || o.kind === 'rock') && !o.alive) continue;
      if (o.y0 !== undefined && (y < o.y0 || y > o.y1)) continue; if (o.kind === 'tree' && y > o.y + o.height * .55) continue; if (o.kind === 'rock' && y > o.y + o.r) continue;
      if (o.box) { const ox = x - o.x, oz = z - o.z; const lx = ox * o.cos - oz * o.sin, lz = ox * o.sin + oz * o.cos; if (Math.abs(lx) < o.hw + .15 && Math.abs(lz) < o.hd + .15) { blocked = true; break; } }
      else if (o.r && (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + .15) ** 2) { blocked = true; break; } }
    if (blocked) { hit = Math.max(.6, d - want / steps * 1.2); break; }
  }
  CAM.cur = hit < CAM.cur ? damp(CAM.cur, hit, 30, dt) : damp(CAM.cur, hit, 3.5, dt);
  let cx = px - dx * CAM.cur, cy = py - dy * CAM.cur, cz = pz - dz * CAM.cur;
  const wl = waterLevel(cx, cz); if (Math.abs(cy - wl) < .14) cy = wl + (cy > wl ? .14 : -.14);
  if (CAM.shake > 0) { CAM.shake = Math.max(0, CAM.shake - dt * 1.5); const s = CAM.shake * CAM.shake * .3; cx += (Math.random() - .5) * s; cy += (Math.random() - .5) * s; cz += (Math.random() - .5) * s; }
  cam.position.set(cx, cy, cz);
  cam.lookAt(px + dx * 2, py - dy * 2 + .05, pz + dz * 2);
  const fovT = S.fov + (PL.hspeed > 6 ? 6 : 0) + (PL.swimming ? 3 : 0); if (Math.abs(cam.fov - fovT) > .05) { cam.fov = damp(cam.fov, fovT, 4, dt); cam.updateProjectionMatrix(); }
  ENV.underwater = cy < wl - .02;
}

// ===================== INTERACTION =====================
const INTER = { t: 0, target: null, verb: '', key: 'E', lmb: '' };
function findTarget() {
  const p = PL.pos; const f = _v3.set(Math.sin(PL.yaw), 0, Math.cos(PL.yaw)); const cf = _v4.set(Math.sin(CAM.yaw), 0, Math.cos(CAM.yaw));
  let best = null, bs = 1e9;
  gridQuery(p.x, p.z, 4, _near2);
  const consider = (o, x, z, reach, yy) => {
    const dx = x - p.x, dz = z - p.z; const d = Math.hypot(dx, dz) - (o.r || 0) * .6; if (d > reach) return;
    if (yy !== undefined && Math.abs(yy - p.y) > 2.6) return;
    const dl = Math.hypot(dx, dz) || 1; const dot = Math.max((dx * f.x + dz * f.z) / dl, (dx * cf.x + dz * cf.z) / dl);
    if (dot < .15 && d > .9) return; const sc = d - dot * 1.2; if (sc < bs) { bs = sc; best = o; }
  };
  for (const o of _near2) {
    if (o.kind === 'pickup' && o.alive) consider(o, o.x, o.z, 2.2, o.y);
    else if (o.kind === 'bush' && !o.picked) consider(o, o.x, o.z, 2.2, o.y);
    else if (o.kind === 'chest' && (!o.opened || o.storage)) consider(o, o.x, o.z, 2.2, o.y);
    else if (o.kind === 'lore') consider(o, o.x, o.z, 2.4, o.y);
    else if ((o.kind === 'tree' || o.kind === 'rock') && o.alive) consider(o, o.x, o.z, o.kind === 'tree' ? 2.1 : 2.2, o.y);
    else if (o.kind === 'struct' && o.use) consider(o, o.x, o.z, 2.6, o.y);
    else if (o.kind === 'log' && !o.carried) consider(o, o.x, o.z, 2.2, o.y);
  }
  for (const a of ANIMALS) { if (!a.visible) continue; const d2 = (a.pos.x - p.x) ** 2 + (a.pos.z - p.z) ** 2; if (d2 > 36) continue; if (a.dead && !a.harvested) consider(a, a.pos.x, a.pos.z, 2.4, a.pos.y); else if (a.def.interact && !a.dead) consider(a, a.pos.x, a.pos.z, a.def.interactR || 3, a.pos.y); }
  INTER.target = best; INTER.water = false;
  if (!best && !PL.swimming) { for (const k of [1.2, 2]) { const x = p.x + f.x * k, z = p.z + f.z * k; if (waterLevel(x, z) > getH(x, z) + .12 && Math.abs(waterLevel(x, z) - p.y) < 1.5) { INTER.water = true; break; } } if (PL.inWater > .2) INTER.water = true; }
  PL.lookTarget = best ? (best.pos || best) : null;
  // prompts
  let verb = '', lmb = '';
  const sel = selItem(); const sid = sel ? sel.id : null; const tool = sid && ITEMS[sid].tool;
  if (best) {
    switch (best.kind) {
      case 'pickup': verb = 'Pick up ' + ITEMS[best.item].name; break;
      case 'bush': verb = 'Harvest berries'; break;
      case 'chest': verb = best.storage ? 'Open storage' : 'Open chest'; break;
      case 'lore': verb = 'Read: ' + best.title; break;
      case 'tree': lmb = tool === 'axe' ? 'Chop' : 'Needs an axe'; break;
      case 'rock': lmb = best.crystal ? (sid === 'iron_pick' ? 'Mine crystal' : 'Needs an iron pickaxe') : tool === 'pick' ? (best.ore ? 'Mine iron ore' : 'Mine') : 'Needs a pickaxe'; break;
      case 'struct': verb = structVerb(best); break;
      case 'log': verb = 'Carry log'; break;
      default: if (best.def) { verb = best.dead ? 'Harvest ' + best.def.name : best.def.interactVerb(best); } break;
    }
  } else if (INTER.water) { verb = 'Drink water'; if (sid === 'rod') lmb = 'Cast line'; }
  if (PL.carry) { verb = 'Drop log'; lmb = hasTool('axe') ? '' : ''; }
  INTER.verb = verb; INTER.lmb = lmb;
}
function doInteract() {
  if (PL.action || PL.dead) return;
  if (PL.carry) { dropCarry(); return; }
  const o = INTER.target;
  if (!o) { if (INTER.water) { if (!PL.swimming) startAction('drink', null, () => { PL.stats.water = Math.min(100, PL.stats.water + 30); if (PL.wet < .3) PL.wet = .3; sfx('drink'); refillSkins(); quest('drink'); }); else { PL.stats.water = Math.min(100, PL.stats.water + 20); sfx('drink'); quest('drink'); } } return; }
  const face = Math.atan2((o.pos ? o.pos.x : o.x) - PL.pos.x, (o.pos ? o.pos.z : o.z) - PL.pos.z);
  switch (o.kind) {
    case 'pickup': startAction('gather', face, () => { if (!o.alive) return; const n = o.item === 'stick' ? 2 : 1; if (!addItem(o.item, n)) return; hideRes(o, o.item === 'mushroom' || o.item === 'mushred' || o.item === 'glowcap' ? 1.2 : o.item === 'herb' ? 1.5 : .7); sfx('pickup'); }); break;
    case 'bush': startAction('gather', face, () => { if (o.picked) return; const n = 3 + (Math.random() * 3 | 0); if (!addItem('berries', n)) return; setBerries(o, false); o.respawn = worldTime() + 1; sfx('rustle'); burst(o.x, o.y + .6, o.z, 6, 1.5, 1.2, .7, .08, .3, .55, .15, .6); if (Math.random() < .35) addItem('fiber', 1); }); break;
    case 'chest': startAction('interact', face, () => openChest(o)); break;
    case 'lore': openLore(o); break;
    case 'struct': useStruct(o); break;
    case 'log': PL.carry = o; o.carried = true; sfx('pickup'); quest('carry'); break;
    default: if (o.def) { if (o.dead) startAction('gather', face, () => harvestAnimal(o)); else o.def.interactFn(o); } break;
  }
}
function startAction(name, face, onHit, onEnd) { PL.action = { name, t: 0, face, onHit, onEnd }; if (name === 'build' || name === 'craft') sfx(name); }
function doUse() {
  if (PL.action || PL.dead || PL.swimming || PL.climbing) return;
  if (PL.fishing) { reelFishing(); return; }
  if (PL.carry) { if (hasTool('axe')) { const lg = PL.carry; startAction('chop', PL.yaw, () => { if (PL.carry !== lg) return; addItem('wood', 5); if (Math.random() < .5) addItem('stick', 2); removeLog(lg); PL.carry = null; sfx('chop'); burst(PL.pos.x, PL.pos.y + 1, PL.pos.z, 12, 3, 2, .8, .07, .65, .5, .32); }); } else feed('Need an axe to split the log'); return; }
  const sel = selItem(); const id = sel ? sel.id : null; const def = id ? ITEMS[id] : null; const o = INTER.target;
  if (def && def.food) { startAction('eat', null, () => { if (!removeItem(id, 1)) return; consume(def); }); setHeldTemp('food', 1.6); return; }
  if (def && def.use) { def.use(); return; }
  if (id === 'rod') { if (INTER.water || (!o && waterAhead(5))) startFishing(); else feed('Face open water to fish'); return; }
  const face = o ? Math.atan2((o.pos ? o.pos.x : o.x) - PL.pos.x, (o.pos ? o.pos.z : o.z) - PL.pos.z) : null;
  if (o && o.kind === 'tree' && def && def.tool === 'axe') {
    startAction('chop', face, () => {
      if (!o.alive) return; const pw = def.power; o.hp -= pw; useDurability(sel); sfx('chop'); CAM.shake = Math.max(CAM.shake, .12); PL.noise = 35;
      const hx = o.x - Math.sin(face) * o.r, hz = o.z - Math.cos(face) * o.r; burst(hx, o.y + 1.1, hz, 10, 2.5, 2, .9, .07, .62, .47, .3);
      pop3('+1 Wood', hx, o.y + 1.6, hz); addItem('wood', 1, true); if (o.tk.startsWith('pine') && Math.random() < .3) addItem('resin', 1); if (Math.random() < .2) addItem('stick', 1);
      if (o.hp <= 0) fellTree(o, face);
      quest('chop');
    }); return;
  }
  if (o && o.kind === 'rock' && def && def.tool === 'pick') {
    if (o.crystal && id !== 'iron_pick') { feed('Your stone pick bounces off the crystal'); sfx('clink'); return; }
    startAction('mine', face, () => {
      if (!o.alive) return; o.hp -= def.power; useDurability(sel); sfx('mine'); CAM.shake = Math.max(CAM.shake, .14); PL.noise = 35;
      burst(o.x, o.y + o.r * .6, o.z, 10, 2.5, 2.4, .7, .06, o.crystal ? .5 : .75, o.crystal ? .9 : .72, o.crystal ? 1 : .68);
      if (o.crystal) addItem('crystal', 1); else if (o.ore) addItem('iron_ore', 1); else { addItem('stone', 1); if (Math.random() < .18) addItem('flint', 1); }
      o.k = Math.max(.25, o.hp / o.maxHp); o.sc.refresh(o);
      if (o.hp <= 0) { hideRes(o, o.ore || o.crystal ? 3 : 4); burst(o.x, o.y + .4, o.z, 18, 4, 2, 1, .12, .5, .48, .45); sfx('rockbreak'); }
      quest('mine');
    }); return;
  }
  // attack
  const w = def && def.weapon ? def : null; const dmg = w ? w.weapon : 5; const reach = w && w.reach ? w.reach : 1.9;
  startAction('attack', face ?? PL.yaw, () => {
    let hitA = null, hd = 1e9; const f = PL.yaw;
    for (const a of ANIMALS) { if (a.dead || !a.visible) continue; const dx = a.pos.x - PL.pos.x, dz = a.pos.z - PL.pos.z; const d = Math.hypot(dx, dz) - a.def.radius; if (d > reach) continue; if (Math.abs(wrapAngle(Math.atan2(dx, dz) - f)) > 1.0) continue; if (d < hd) { hd = d; hitA = a; } }
    sfx('swing');
    if (hitA) { hurtAnimal(hitA, dmg, PL.pos); if (w) useDurability(sel); burst(hitA.pos.x, hitA.pos.y + hitA.def.height * .6, hitA.pos.z, 6, 2, 1.5, .5, .07, .6, .1, .08); sfx('hit'); }
  });
}
function waterAhead(r) { for (let k = 1.5; k <= r; k += 1) { const x = PL.pos.x + Math.sin(PL.yaw) * k, z = PL.pos.z + Math.cos(PL.yaw) * k; if (waterLevel(x, z) > getH(x, z) + .3) return { x, z, y: waterLevel(x, z) }; } return null; }

// ===================== TREES FALLING + LOGS =====================
const FALLING = [], LOGS = [];
function fellTree(o, face) {
  hideRes(o, 3); addStump(o); quest('fell');
  const td = VEG.treeDefs[o.tk]; const g = new THREE.Group(); g.position.set(o.x, o.y, o.z);
  const inner = new THREE.Group(); inner.rotation.y = o.ry; inner.scale.setScalar(o.s); g.add(inner);
  const tm = new THREE.Mesh(td.trunk, o.tk === 'birch' ? birchMat : o.tk.startsWith('pine') ? pineBarkMat : barkMat); tm.castShadow = true; inner.add(tm);
  let lm = null; if (td.leaves) { lm = new THREE.Mesh(td.leaves, leafMat); lm.castShadow = true; inner.add(lm); const c = new THREE.InstancedMesh(td.leaves, leafMat, 1); c.setMatrixAt(0, new THREE.Matrix4()); c.setColorAt(0, o.color || new THREE.Color(.4, .6, .2)); c.castShadow = true; inner.remove(lm); inner.add(c); lm = c; }
  G.scene.add(g);
  const dx = Math.sin(face), dz = Math.cos(face);
  FALLING.push({ g, it: o, ang: 0, angV: .12, axis: new THREE.Vector3(dz, 0, -dx), dx, dz, t: 0, landed: false, lm });
  sfx('creak');
}
function updateFalling(dt) {
  for (let i = FALLING.length - 1; i >= 0; i--) {
    const f = FALLING[i]; f.t += dt;
    if (!f.landed) {
      f.angV += (1.4 * 9.8 / Math.max(4, f.it.height) * Math.sin(Math.max(f.ang, .05)) + .1) * dt; f.ang += f.angV * dt;
      const tipX = f.it.x + f.dx * Math.sin(f.ang) * f.it.height * .8, tipZ = f.it.z + f.dz * Math.sin(f.ang) * f.it.height * .8, tipY = f.it.y + Math.cos(f.ang) * f.it.height * .8;
      if (f.ang > 1.48 || tipY < getH(tipX, tipZ) + .3) {
        f.landed = true; f.landT = f.t; sfx('thud'); CAM.shake = Math.max(CAM.shake, .35 * clamp(1 - Math.hypot(PL.pos.x - f.it.x, PL.pos.z - f.it.z) / 40, 0, 1) + .1);
        for (let k = 0; k < 6; k++) { const d = f.it.height * (k / 6) * .9; burst(f.it.x + f.dx * d, getH(f.it.x + f.dx * d, f.it.z + f.dz * d) + .3, f.it.z + f.dz * d, 4, 3, 1, 1.2, .25, .5, .44, .34, .15, .5); }
        if (f.lm) burst(f.it.x + f.dx * f.it.height * .75, getH(f.it.x + f.dx * f.it.height * .75, f.it.z + f.dz * f.it.height * .75) + 1, f.it.z + f.dz * f.it.height * .75, 20, 5, 2, 1.5, .12, .35, .55, .18, .25);
      }
      f.g.quaternion.setFromAxisAngle(f.axis, f.ang);
    } else if (f.t - f.landT > .9) {
      const k = clamp(1 - (f.t - f.landT - .9) / .5, 0, 1); f.g.scale.setScalar(Math.max(.001, k));
      if (k <= 0) {
        G.scene.remove(f.g); FALLING.splice(i, 1);
        const n = f.it.tk === 'giant' ? 3 : f.it.tk === 'dead' ? 1 : 2; const len = Math.min(3.2, f.it.height * .3), r = clamp(f.it.r * .55, .18, .4);
        for (let j = 0; j < n; j++) { const d = 1.5 + j * (len + .3) + len / 2; spawnLog(f.it.x + f.dx * d, f.it.z + f.dz * d, f.dx, f.dz, len, r); }
      }
    }
  }
}
let logGeoCache = {};
function spawnLog(x, z, dx, dz, len, r, y = null) {
  const key = len.toFixed(1) + r.toFixed(2); if (!logGeoCache[key]) { const g = new THREE.CylinderGeometry(r, r * 1.05, len, 12, 1); g.rotateZ(Math.PI / 2); shadeByHeight(g, new THREE.Color(.85, .85, .85), new THREE.Color(1, 1, 1), -r, r); logGeoCache[key] = g; }
  const m = new THREE.Mesh(logGeoCache[key], logMat); m.castShadow = true; m.receiveShadow = true; G.scene.add(m);
  const o = { kind: 'log', x, z, y: 0, dx, dz, len, r, mesh: m, ext: len / 2 + .5, carried: false };
  placeLog(o, x, z, dx, dz, y); LOGS.push(o); return o;
}
function placeLog(o, x, z, dx, dz, y = null) {
  o.x = x; o.z = z; o.dx = dx; o.dz = dz;
  const h1 = Math.max(getH(x - dx * o.len / 2, z - dz * o.len / 2), waterLevel(x - dx * o.len / 2, z - dz * o.len / 2) - o.r * .6), h2 = Math.max(getH(x + dx * o.len / 2, z + dz * o.len / 2), waterLevel(x + dx * o.len / 2, z + dz * o.len / 2) - o.r * .6), hc = getH(x, z);
  o.y = y ?? Math.max(h1, h2, hc) ; o.mesh.position.set(x, o.y + o.r * .9, z); o.mesh.rotation.set(0, -Math.atan2(dz, dx), 0); o.mesh.updateMatrix(); o.y = o.y - o.r * .1;
  gridRemove(o); gridAdd(o);
}
function dropCarry() {
  const o = PL.carry; if (!o) return; PL.carry = null; o.carried = false;
  const fx = Math.sin(PL.yaw), fz = Math.cos(PL.yaw); placeLog(o, PL.pos.x + fx * 1.2, PL.pos.z + fz * 1.2, -fz, fx); sfx('thud');
}
function removeLog(o) { G.scene.remove(o.mesh); gridRemove(o); const i = LOGS.indexOf(o); if (i >= 0) LOGS.splice(i, 1); }
function updateCarry() {
  if (!PL.carry) return; const o = PL.carry; const c = Math.cos(PL.yaw), s = Math.sin(PL.yaw);
  // on right shoulder, pointing forward-ish
  o.mesh.position.set(PL.pos.x - c * .22 * -1 * -1 + s * .1, PL.pos.y + 1.62 + RIG.hips.position.y - .95, PL.pos.z + s * .22 + c * .1);
  o.mesh.rotation.set(0, -Math.atan2(c, s) + .15, .05);
}

// ===================== HELD ITEM / TORCH =====================
let heldTempT = 0, heldTempId = null;
function setHeldTemp(id, t) { heldTempId = id; heldTempT = t; }
function updateHeld(dt) {
  let id = null; const sel = selItem();
  if (sel) { const d = ITEMS[sel.id]; if (d.held) id = d.held; }
  if (PL.action && PL.action.name === 'build') id = 'hammer';
  if (heldTempT > 0) { heldTempT -= dt; id = heldTempId; }
  if (PL.carry || PL.swimming || PL.climbing) id = null;
  setHeld(id);
  const L = RIG.torchLight; const lit = (id === 'torch' || id === 'lantern');
  if (lit) { const fl = RIG.heldCache[id].userData.flame; fl.getWorldPosition(L.position); L.intensity = (id === 'lantern' ? 26 : 20) * (.85 + Math.random() * .15 + Math.sin(G.realTime * 11) * .05); fl.scale.setScalar(.8 + Math.random() * .4); if (id === 'torch' && Math.random() < dt * 10) emit(L.position.x, L.position.y + .05, L.position.z, (Math.random() - .5) * .3, .9, (Math.random() - .5) * .3, .5, .05, 1, .6, .2, .9, -.05); }
  else L.intensity = 0;
}
