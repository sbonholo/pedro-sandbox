/* ---------- universe look ---------- */
function applyTheme(stage) {
  const u = uniOf(stage), hue = lapOf(stage) * 0.11;
  const C = (hex, target) => { target.set(hex); if (hue) target.offsetHSL(hue, 0, 0); return target; };
  if (!skyRT || skyRT.width !== Q().sky) { if (skyRT) skyRT.dispose(); skyRT = makeSkyRT(Q().sky); }
  bakeSky(skyRT, stage); skyMat.uniforms.tA.value = skyRT.texture;
  bakeSky(envRT, stage);
  const oldEnv = envMap; envMap = pmrem.fromEquirectangular(envRT.texture); scene.environment = envMap.texture; if (oldEnv) oldEnv.dispose();
  C(u.fog[0], fogU.uFogColor.value); fogU.uFogNear.value = u.fog[1]; fogU.uFogFar.value = u.fog[2];
  scene.fog.color.copy(fogU.uFogColor.value); scene.fog.near = u.fog[1]; scene.fog.far = u.fog[2];
  C(u.hemi[0], hemi.color); C(u.hemi[1], hemi.groundColor); hemi.intensity = u.hemi[2];
  C(u.key[0], keyLight.color); keyLight.intensity = u.key[1];
  C(u.rim[0], rimLight.color); rimLight.intensity = u.rim[1];
  C(u.tube.glass, tubeU.uGlass.value); C(u.tube.grid, tubeU.uGrid.value); C(u.tube.grid2, tubeU.uGrid2.value); C(u.tube.ring, tubeU.uRing.value);
  C(u.streak, streakU.uColor.value); C(u.dust[0], dustU.uC1.value); C(u.dust[1], dustU.uC2.value);
  C(u.gem, gemColor); C(u.gemBig, gemBigColor);
  C(u.vortex[0], vortexU.uColA.value); C(u.vortex[1], vortexU.uColB.value);
  starsU.uAmt.value = u.sky.stars;
  if (u.planet) {
    const pl = u.planet;
    planet.visible = true; C(pl.c1, planetMat.uniforms.uC1.value); C(pl.c2, planetMat.uniforms.uC2.value); C(pl.rim, planetMat.uniforms.uRim.value);
    planet.position.set(pl.dir[0], pl.dir[1], pl.dir[2]).normalize();
    planetMat.uniforms.uSun.value.set(-planet.position.x * 0.7 + 0.3, -planet.position.y * 0.7 + 0.6, -planet.position.z * 0.7 + 0.2).normalize();
    planet.position.multiplyScalar(900); planet.scale.setScalar(900 * pl.size);
    planetRing.visible = !!pl.ring;
  } else planet.visible = false;
  floorGrid.visible = u.id === 'glitch';
  for (let i = 0; i < GEM_MAX; i++) if (gems.type[i]) gemMesh.setColorAt(i, gems.type[i] === 2 ? gemBigColor : gemColor);
  gemMesh.instanceColor.needsUpdate = true;
  propsReset();
  needRender = true;
}

/* ---------- numbers that drive a run ---------- */
const MULTI_MAX = 10;
const capNow = () => baseCap(S.up.top) * hero.skin.bonus * (1 + 0.03 * (G.level - 1));
const capEff = () => capNow() * (1 + 0.15 * (G.multi - 1)) * (G.overdrive > 0 ? 1.25 : 1);
const worldSpeed = (mph) => Math.min(24 + 11 * Math.log2(1 + mph / 50), 125);
const difficulty = () => clamp(0.07 * G.stage + G.runTime / 150, 0, 1);
const nearestLane = (th) => { let b = 0, bd = 9; for (let i = 0; i < LANES.length; i++) { const d = Math.abs(LANES[i] - th); if (d < bd) { bd = d; b = i; } } return b; };
function syncLevel() { const l = levelFromXp(S.xp); G.level = l.lv; G.xpRest = l.rest; G.xpNeed = l.need; }
syncLevel();
function addXp(x) {
  S.xp += x; G.runXp += x; G.xpRest += x;
  while (G.xpRest >= G.xpNeed) {
    G.xpRest -= G.xpNeed; G.level++; G.xpNeed = xpNeed(G.level);
    Sfx.level();
    if (rankOf(G.level) !== rankOf(G.level - 1)) banner('RANK UP!', rankOf(G.level)); else pop('LEVEL ' + G.level, 'gold');
  }
}
function addMulti(x) {
  const before = Math.floor(G.multi);
  G.multi = Math.min(MULTI_MAX, G.multi + x);
  if (Math.floor(G.multi) > before) { pop('MULTI x' + Math.floor(G.multi), 'gold'); hudBump('multi'); }
}
function addGems(v, src) { S.gems += v; G.runGems += v; if (G.src) G.src[src] = (G.src[src] || 0) + v; hudBump('gems'); saveSoon(); }

/* ---------- run control ---------- */
// A strong runner skips the universes they have outgrown and starts deeper in.
function startStage() { const cap = capNow(); let s = 0; while (thrOf(s) <= cap * 0.4) s++; return s; }
function startRun() {
  Sfx.resume();
  const s0 = startStage(), mph0 = s0 > 0 ? thrOf(s0 - 1) * 0.9 : 40;
  if (G.stage !== s0) { G.stage = s0; applyTheme(s0); G.flash = 0.5; }
  clearHazards(false); clearGems(); pickup.type = 0;
  Object.assign(G, { state: 'running', mph: mph0, multi: 1, runTime: 0, runGems: 0, runXp: 0, runDist: 0, runMiles: 0, topMph: mph0, startStage: s0, tear: 0, tearT: 0, tearSwapped: false,
    inv: 0, overdrive: 0, grace: 2.4, slowmo: 0, shake: 0, hitFx: 0, spawnT: 1.0, gemT: 0.6, pickupT: rnd(16, 24), safeLane: 2,
    lastRing: Math.floor(G.d / 40), vortexDist: 420, gemStreak: 0, thetaT: G.theta, overT: 0 });
  vortexU.uTear.value = 0;
  G.maxShields = 3 + S.up.shield; G.shields = G.maxShields;
  S.runs++; saveSoon();
  for (const r of ribbons) r.reset();
  uiStartRun();
  banner(s0 > 0 ? 'WARP START!' : 'GO!', uniName(s0));
  Sfx.go(); Sfx.musicStart(s0);
}
function endRun() {
  if (G.state !== 'running' && G.state !== 'paused') return;
  G.state = 'over'; G.overT = 0; G.tear = 0; vortexU.uTear.value = 0; G.vortexDist = 420;
  clearHazards(true);
  Sfx.musicStop();
  const newTop = G.topMph > S.best.mph + 0.5, newDist = G.runMiles > S.best.dist + 0.005;
  if (newTop) S.best.mph = Math.floor(G.topMph);
  if (newDist) S.best.dist = Math.round(G.runMiles * 100) / 100;
  if (G.stage > S.best.stage) S.best.stage = G.stage;
  saveNow();
  G.resultFlags = { newTop, newDist };
}
// Stops a run without recording anything (used when progress is erased mid-run).
function abortRun() { G.state = 'over'; G.overT = 0; G.tear = 0; G.resultFlags = null; vortexU.uTear.value = 0; G.vortexDist = 420; clearHazards(false); Sfx.musicStop(); }
function hitPlayer(h) {
  G.shields--; G.inv = 1.7; G.mph *= 0.6; G.multi = Math.max(1, G.multi * 0.5); G.gemStreak = 0;
  G.shake = 1; G.hitFx = 1; G.slowmo = 0.3;
  Sfx.hit();
  try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* no haptics */ }
  burst(h.group.position, _col.set(HZ_TYPES[h.type].burst), 26, 20, 0.7, 0.7, 6);
  killHazard(h);
  pop(G.shields > 0 ? 'OUCH! SHIELD LOST' : 'OUT OF SHIELDS', 'bad');
  hudShields();
  if (G.shields <= 0) endRun();
}
function smashHazard(h) {
  burst(h.group.position, _col.set(HZ_TYPES[h.type].burst), 22, 24, 0.6, 0.7, 4);
  const v = Math.round(gemValueOf(G.stage) * 3 * G.multi);
  addGems(v, 'smash'); pop('SMASH +' + fmt(v), 'gold'); G.shake = Math.max(G.shake, 0.35); Sfx.thud(0.8);
  killHazard(h);
}
function nearMiss() {
  const v = Math.max(1, Math.round(gemValueOf(G.stage) * G.multi));
  addGems(v, 'near'); addMulti(0.05); pop('NEAR MISS +' + fmt(v)); Sfx.near();
}
function landHazard(h) {
  h.landed = true; h.age = 0;
  surf(h.d, h.th, 0.4, _v3b);
  burst(_v3b, _col.set(HZ_TYPES[h.type].burst), 14, 13, 0.55, 0.55, 10);
  const dd = h.d - G.d, near = clamp(1 - dd / 90, 0, 1);
  G.shake = Math.max(G.shake, near * 0.3); Sfx.thud(near * near);
  for (let i = 0; i < GEM_MAX; i++) if (gems.type[i] && Math.abs(gems.d[i] - h.d) < h.r + 1.0 && Math.abs(gems.th[i] - h.th) * R < h.r + 0.7) killGem(i);
}
function collectGem(i, t) {
  const v = Math.max(1, Math.round(gemValueOf(G.stage) * (t === 2 ? 5 : 1) * G.multi * (G.overdrive > 0 ? 2 : 1)));
  addGems(v, t === 2 ? 'big' : 'gem'); addXp(t === 2 ? 5 : 1); addMulti(0.005);
  G.gemStreak++; Sfx.gem(G.gemStreak);
  surf(gems.d[i], gems.th[i], 1, _v3b);
  burst(_v3b, t === 2 ? gemBigColor : gemColor, t === 2 ? 12 : 5, 7, 0.4, 0.4);
  if (t === 2) pop('+' + fmt(v), 'gold');
  killGem(i);
}

/* ---------- spawning ---------- */
function spawnWave() {
  const df = difficulty(), u = uniOf(G.stage);
  const lead = lerp(2.7, 1.5, df), interval = lerp(1.75, 0.66, df);
  G.spawnT = interval * rnd(0.85, 1.2);
  const nb = Math.random() < clamp(0.1 + df * 0.75, 0, 0.82) ? 2 : 1;
  const reach = interval < 0.95 ? 1 : 2;
  const safe = clamp(G.safeLane + rndi(-reach, reach), 0, 2);
  G.safeLane = safe;
  const lanes = [0, 1, 2].filter((l) => l !== safe);
  if (Math.random() < 0.5) lanes.reverse();
  const cur = nearestLane(G.theta);
  if (cur !== safe && lanes[0] !== cur && Math.random() < 0.7) lanes.reverse();   // standing still is never safe for long
  const dT = G.d + G.wspeed * lead + 6;
  for (let i = 0; i < nb; i++) spawnHazard(u.hazard, dT + rnd(-4, 4), LANES[lanes[i]] + rnd(-0.05, 0.05), Math.max(0.7, lead - rnd(0.95, 1.25)));
  if (Math.random() < 0.45) for (let k = 0; k < 3; k++) spawnGem(dT - 5 + k * 5, LANES[safe], 1);
}
function spawnGemPattern() {
  const d0 = G.d + 300, kind = rndi(0, 3), a = rndi(0, 2), big = uniOf(G.stage).id === 'crystal' ? 0.4 : 0.15;
  if (kind === 0) for (let i = 0; i < 5; i++) spawnGem(d0 + i * 5, LANES[a], 1);
  else if (kind === 1) { const ph = rnd(TAU); for (let i = 0; i < 7; i++) spawnGem(d0 + i * 6, Math.sin(ph + i * 0.6) * 0.66, 1); }
  else if (kind === 2) { const b = rndi(0, 2); for (let i = 0; i < 5; i++) spawnGem(d0 + i * 6, lerp(LANES[a], LANES[b], i / 4), 1); }
  else { for (let i = 0; i < 3; i++) spawnGem(d0 + i * 5, LANES[a], 1); if (Math.random() < big * 2) spawnGem(d0 + 17, LANES[a], 2); }
  if (Math.random() < big) spawnGem(d0 + 40 + rnd(20), LANES[rndi(0, 2)], 2);
  G.gemT = rnd(2.6, 4.0);
}

/* ---------- breaking into the next universe ---------- */
function startTear() {
  G.tear = 1; G.tearT = 0; G.tearSwapped = false;
  G.tearDur = G.mph >= thrOf(G.stage + 1) ? 1.3 : 2.2;
  clearHazards(true); G.grace = 99;
  banner('DIMENSIONAL TEAR!', 'NEXT: ' + uniName(G.stage + 1));
  Sfx.tear(G.tearDur);
}
function updateTear(dt) {
  G.tearT += dt;
  if (!G.tearSwapped) {
    const k = clamp(G.tearT / G.tearDur, 0, 1);
    G.vortexDist = lerp(420, 5, k * k * k);
    vortexU.uTear.value = k;
    G.flash = Math.max(G.flash, Math.pow(k, 7));
    if (k >= 1) {
      G.tearSwapped = true; G.stage++;
      clearGems(); pickup.type = 0;
      applyTheme(G.stage);
      G.flash = 1; G.grace = 2.3; G.spawnT = 0.4; G.gemT = 0.6; G.vortexDist = 420; vortexU.uTear.value = 0; G.shake = Math.max(G.shake, 0.5);
      const bonus = 15 * gemValueOf(G.stage);
      addGems(bonus, 'tear'); addXp(30); addMulti(0.5);
      if (G.stage > S.best.stage) S.best.stage = G.stage;
      banner(uniName(G.stage), 'UNIVERSE ' + (G.stage + 1) + '  +' + fmt(bonus) + ' GEMS');
      Sfx.boom(); Sfx.setStage(G.stage);
    }
  } else if (G.tearT > G.tearDur + 0.9) G.tear = 0;
}

/* ---------- one step of the game ---------- */
function steer(dt) {
  pollHold();
  const dir = clamp((input.right ? 1 : 0) - (input.left ? 1 : 0) + input.hold, -1, 1);
  if (dir) G.thetaT += dir * 3.3 * dt;
  if (input.drag) { G.thetaT += input.drag; input.drag = 0; }
  G.thetaT = clamp(G.thetaT, -THETA_MAX, THETA_MAX);
  const prev = G.theta;
  G.theta = damp(G.theta, G.thetaT, 16, dt);
  G.thetaV = dt > 0 ? (G.theta - prev) / dt : 0;
}
function update(dt) {
  G.runTime += dt;
  const cap = capEff(), acc = accelOf(S.up.acc) * (G.overdrive > 0 ? 2 : 1);
  if (G.mph < cap) G.mph = Math.min(cap, G.mph + (acc * G.mph * (1 - G.mph / cap) + 2) * dt);
  else G.mph = damp(G.mph, cap, 1.2, dt);
  if (G.mph > G.topMph) G.topMph = G.mph;
  G.wspeed = damp(G.wspeed, worldSpeed(G.mph), 3, dt);
  const adv = G.wspeed * dt;
  G.d += adv; G.runDist += adv; G.runMiles += (G.mph * dt) / 3600;
  steer(dt);

  const ring = Math.floor(G.d / 40);
  if (ring > G.lastRing) { const n = ring - G.lastRing; G.lastRing = ring; if (!G.tear) addMulti(0.02 * n); Sfx.ring(); }
  addXp(adv * 0.02);

  if (G.inv > 0) G.inv -= dt;
  if (G.overdrive > 0) { G.overdrive -= dt; if (G.overdrive <= 0) G.inv = Math.max(G.inv, 1.0); }
  if (G.grace > 0 && !G.tear) G.grace -= dt;

  if (!G.tear && G.mph >= thrOf(G.stage)) startTear();
  if (G.tear) updateTear(dt);
  if (G.state !== 'running') return adv;

  if (!G.tear && G.grace <= 0) { G.spawnT -= dt; if (G.spawnT <= 0) spawnWave(); }
  G.gemT -= dt;
  if (!G.tear && G.gemT <= 0) spawnGemPattern();
  G.pickupT -= dt;
  if (G.pickupT <= 0 && !pickup.type && !G.tear) {
    pickup.type = G.shields < G.maxShields && Math.random() < 0.55 ? 1 : 2;
    pickup.d = G.d + 280; pickup.th = LANES[rndi(0, 2)]; G.pickupT = rnd(20, 32);
  }

  // hazards
  for (const h of hazards) {
    if (!h.active) continue;
    if (!h.landed) { h.t += dt; if (h.t >= h.fallT) landHazard(h); } else h.age += dt;
    const dd = h.d - G.d, zone = h.r * 0.75 + 0.35;
    if (!h.hitDone && dd < zone && dd > -(zone + adv)) {
      const lat = Math.abs(h.th - G.theta) * R, u = h.t / h.fallT;
      const low = h.landed || (1 - u * u) * h.offUp < 2.6;
      if (low && lat < h.r * 0.85 + 0.34) {
        h.hitDone = true;
        if (G.overdrive > 0) smashHazard(h);
        else if (G.inv <= 0) { hitPlayer(h); if (G.state !== 'running') return adv; }
      }
    }
    if (h.active && !h.passDone && dd < -(zone + 0.2)) {
      h.passDone = true;
      if (!h.hitDone && h.landed && Math.abs(h.th - G.theta) * R < h.r + 1.45) nearMiss();
    }
    if (h.active && dd < -16) killHazard(h);
  }
  // gems
  const reach = magnetOf(S.up.mag) + (G.overdrive > 0 ? 2.5 : 0), pull = reach * 1.9, magnet = S.up.mag > 0 || G.overdrive > 0;
  for (let i = 0; i < GEM_MAX; i++) {
    const t = gems.type[i]; if (!t) continue;
    const dd = gems.d[i] - G.d;
    if (dd < -8) { killGem(i); continue; }
    if (dd < 18 && dd > -(1.4 + adv)) {
      const lat = (gems.th[i] - G.theta) * R;
      if (magnet && Math.abs(lat) < pull) gems.th[i] -= (lat / R) * Math.min(1, dt * (5 + (18 - Math.max(dd, 0)) * 0.7));
      if (dd < 1.3 && Math.abs(lat) < reach) collectGem(i, t);
    }
  }
  // pickup
  if (pickup.type) {
    const dd = pickup.d - G.d;
    if (dd < -8) pickup.type = 0;
    else if (dd < 1.6 && dd > -(1.6 + adv) && Math.abs(pickup.th - G.theta) * R < 2.3) {
      if (pickup.type === 1) {
        if (G.shields < G.maxShields) { G.shields++; hudShields(); pop('+1 SHIELD'); }
        else { const v = Math.round(20 * gemValueOf(G.stage) * G.multi); addGems(v, 'shield'); pop('+' + fmt(v), 'gold'); }
        Sfx.pickup();
      } else {
        G.overdrive = 5; G.inv = 0;
        banner('OVERDRIVE!', 'SMASH THROUGH EVERYTHING'); Sfx.overdrive();
      }
      surf(pickup.d, pickup.th, 1.1, _v3b); burst(_v3b, _col.set(pickup.type === 1 ? 0x6ac8ff : 0xffc24a), 18, 12, 0.6, 0.6);
      pickup.type = 0;
    }
  }
  return adv;
}
function idleUpdate(dt) {
  G.wspeed = damp(G.wspeed, G.state === 'over' ? 14 : 27, 1.4, dt);
  const adv = G.wspeed * dt;
  G.d += adv;
  if (G.state === 'menu') G.thetaT = Math.sin(G.time * 0.45) * 0.3;
  const prev = G.theta;
  G.theta = damp(G.theta, G.thetaT, 5, dt); G.thetaV = dt > 0 ? (G.theta - prev) / dt : 0;
  G.mph = damp(G.mph, 40, 1.5, dt);
  if (G.state === 'over') { G.overT += dt; if (G.overT > 0.9 && G.resultFlags) { const f = G.resultFlags; G.resultFlags = null; showResults(f.newTop, f.newDist); } }
  return adv;
}

/* ---------- camera ---------- */
const CAMS = {
  action:  { back: 10.6, side: 2.2, up: 7.2, ahead: 14, lookUp: 0.2, roll: -0.07, fov: 58, follow: 0.78 },
  actionP: { back: 12.6, side: 0.9, up: 9.2, ahead: 12, lookUp: 0.2, roll: -0.03, fov: 72, follow: 0.82 },
  chase:   { back: 10.8, side: 0, up: 7.6, ahead: 14, lookUp: 0.2, roll: 0, fov: 60, follow: 0.85 },
  chaseP:  { back: 12.8, side: 0, up: 9.4, ahead: 12, lookUp: 0.2, roll: 0, fov: 72, follow: 0.85 },
  hero:    { back: -7.8, side: 5.2, up: 2.0, ahead: 0, lookUp: 1.55, roll: -0.07, fov: 50, follow: 1 },
  heroP:   { back: -10, side: 3.3, up: 2.8, ahead: 0, lookUp: 1.65, roll: -0.04, fov: 62, follow: 1 },
};
const CAM = Object.assign({}, CAMS.hero);
let camTh = 0;
const _cr = new THREE.Vector3(), _cs = new THREE.Vector3(), _cp = new THREE.Vector3(), _ct = new THREE.Vector3(), _cu = new THREE.Vector3();
function updateCamera(dt, snap) {
  const mode = G.state === 'menu' ? 'hero' : S.set.cam, T = CAMS[mode + (viewPortrait ? 'P' : '')];
  const k = snap ? 1 : 1 - Math.exp(-(G.state === 'menu' ? 2.2 : 3.2) * dt);
  for (const p in T) CAM[p] += (T[p] - CAM[p]) * k;
  camTh = snap ? G.theta * CAM.follow : damp(camTh, G.theta * CAM.follow, 6, dt);
  const f = frameAt(G.d, FR), c = Math.cos(camTh), s = Math.sin(camTh);
  _cr.set(f.n.x * c + f.b.x * s, f.n.y * c + f.b.y * s, f.n.z * c + f.b.z * s);          // out of the tube
  _cs.set(f.b.x * c - f.n.x * s, f.b.y * c - f.n.y * s, f.b.z * c - f.n.z * s);          // to the side
  const sway = G.state === 'menu' ? Math.sin(G.time * 0.28) * 1.1 : 0;
  _cp.set(f.p.x, f.p.y, 0).addScaledVector(_cr, R + CAM.up).addScaledVector(f.t, -CAM.back).addScaledVector(_cs, CAM.side + sway);
  if (G.shake > 0.001 && !REDUCED) _cp.x += (Math.random() - 0.5) * G.shake * 0.5, _cp.y += (Math.random() - 0.5) * G.shake * 0.5;
  camera.position.copy(_cp);
  surf(G.d + CAM.ahead, G.theta * clamp(CAM.follow, 0, 1), CAM.lookUp, _ct);
  camera.up.copy(_cu.copy(Y_AXIS).lerp(_cr, 0.75).normalize());
  camera.lookAt(_ct);
  camera.rotateZ(CAM.roll + (REDUCED ? 0 : (Math.random() - 0.5) * G.shake * 0.02));
  const tk = G.tear && !G.tearSwapped ? clamp(G.tearT / G.tearDur, 0, 1) : 0;
  const fovT = CAM.fov + (G.state === 'menu' ? 0 : U_SPEEDN.value * 13 + tk * 16 + (G.overdrive > 0 ? 5 : 0));
  camera.fov = snap ? fovT : damp(camera.fov, fovT, 5, dt);
  camera.updateProjectionMatrix();
}

/* ---------- everything that only affects what you see ---------- */
let sparkAcc = 0;
const _vp = new THREE.Vector3();
function visuals(dt, adv) {
  U_D.value = G.d % L; U_TIME.value = G.time; starsU.uTime.value = G.time;
  const running = G.state === 'running';
  const tk = G.tear && !G.tearSwapped ? clamp(G.tearT / G.tearDur, 0, 1) : 0;
  const spN = clamp((G.wspeed - 26) / 90, 0, 1);
  U_SPEEDN.value = damp(U_SPEEDN.value, clamp(spN + tk * 0.5 + (G.overdrive > 0 ? 0.25 : 0), 0, 1.3), 4, dt);
  streakU.uTravel.value = (G.d + G.time * 26) % 440; dustU.uTravel.value = G.d % 460;
  tubeU.uHot.value = damp(tubeU.uHot.value, G.overdrive > 0 ? 1 : tk, 5, dt);

  propsUpdate(); heroUpdate(dt); gemsRender(dt); pickupRender(dt); hazardsRender(dt);

  // sparks shed by the runner
  sparkAcc += QS.has('nofx') ? 0 : (8 + spN * 34 + (G.overdrive > 0 ? 40 : 0)) * dt;
  while (sparkAcc >= 1) {
    sparkAcc -= 1;
    surf(G.d - Math.random() * 0.4, G.theta + (Math.random() - 0.5) * 0.18, 0.1 + Math.random() * 1.9, _vp);
    _col.copy(aura.material.color).multiplyScalar(0.45 + Math.random() * 0.4);
    spawnP(_vp.x, _vp.y, _vp.z, (Math.random() - 0.5) * 3, Math.random() * 2.5, -G.wspeed * (0.3 + Math.random() * 0.45), _col, 0.3 + Math.random() * 0.35, 0.07 + Math.random() * 0.1, 1.2, -1.5);
  }
  partsUpdate(dt, adv);

  // the vortex ahead
  const lo = G.stage > 0 ? thrOf(G.stage - 1) : 40, hi = thrOf(G.stage);
  const prog = running ? clamp((G.mph - lo) / (hi - lo), 0, 1) : 0.25;
  const vf = frameAt(G.d + G.vortexDist, _sf);
  vortex.position.set(vf.p.x, vf.p.y, -G.vortexDist);
  vortex.scale.setScalar(lerp(150, 250, prog) + tk * 460);
  vortexU.uPow.value = damp(vortexU.uPow.value, clamp(0.35 + 0.6 * prog + tk, 0, 1.5), 3, dt);

  updateCamera(dt, false);
  vortex.quaternion.copy(camera.quaternion);
  skyGroup.position.copy(camera.position);
  if (floorGrid.visible) floorGrid.position.set(camera.position.x, pathY(G.d) - 95, -620);

  // post effects
  if (finalPass) {
    surf(G.d + 150, 0, 0, _vp).project(camera);
    const fu = finalPass.uniforms;
    fu.uCenter.value.set(clamp(_vp.x * 0.5 + 0.5, 0.2, 0.8), clamp(_vp.y * 0.5 + 0.5, 0.25, 0.75));
    const blur = Q().blur && !REDUCED ? (running || G.state === 'over' ? U_SPEEDN.value * 0.5 : 0.05) + tk * 0.5 : 0;
    fu.uBlur.value = blur; fu.uCA.value = (G.hitFx > 0 ? G.hitFx * 1.2 : 0) + tk * 0.8; fu.uWarp.value = REDUCED ? 0 : tk * 0.06;
  }
  if (bloomPass) bloomPass.strength = 0.72 + tk * 0.5 + (G.overdrive > 0 ? 0.15 : 0);
  U_PX.value = renderer.getDrawingBufferSize(_v2).y / (2 * Math.tan((camera.fov * Math.PI) / 360));

  // screen overlays
  if (G.flash > 0) G.flash = Math.max(0, G.flash - (G.tear && !G.tearSwapped ? 0 : dt / 0.8));
  if (G.hitFx > 0) G.hitFx = Math.max(0, G.hitFx - dt / 0.6);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.2);
  fxFlash.style.opacity = (Math.min(G.flash, REDUCED ? 0.45 : 1)).toFixed(3);
  fxHit.style.opacity = G.hitFx.toFixed(3);
  if (running) Sfx.setWind(spN); else Sfx.quiet();
  hudUpdate(dt, prog, hi);
}
function render() {
  if (composer) composer.render(); else renderer.render(scene, camera);
  needRender = false;
}
