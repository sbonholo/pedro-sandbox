/* ---------- universe look ---------- */
function applyThemeObj(u, hue, seed) {
  G.theme = u; G.themeHue = hue; G.themeSeed = seed;
  const C = (hex, target) => { target.set(hex); if (hue) target.offsetHSL(hue, 0, 0); return target; };
  if (!skyRT || skyRT.width !== Q().sky) { if (skyRT) skyRT.dispose(); skyRT = makeSkyRT(Q().sky); }
  bakeSky(skyRT, u, hue, seed); skyMat.uniforms.tA.value = skyRT.texture; tubeU.tSky.value = skyRT.texture;
  bakeSky(envRT, u, hue, seed);
  const oldEnv = envMap; envMap = pmrem.fromEquirectangular(envRT.texture); scene.environment = envMap.texture; if (oldEnv) oldEnv.dispose();
  C(u.fog[0], fogU.uFogColor.value); fogU.uFogNear.value = u.fog[1]; fogU.uFogFar.value = u.fog[2];
  scene.fog.color.copy(fogU.uFogColor.value); scene.fog.near = u.fog[1]; scene.fog.far = u.fog[2];
  C(u.hemi[0], hemi.color); C(u.hemi[1], hemi.groundColor); hemi.intensity = u.hemi[2];
  C(u.key[0], keyLight.color); keyLight.intensity = u.key[1];
  C(u.rim[0], rimLight.color); rimLight.intensity = u.rim[1];
  C(u.tube.glass, tubeU.uGlass.value); C(u.tube.grid, tubeU.uGrid.value);
  // near-white grid lines would hide a pale runner once speed widens them, so very bright grids are held back
  for (const g of [tubeU.uGrid.value, tubeU.uRing.value]) { const lum = 0.2126 * g.r + 0.7152 * g.g + 0.0722 * g.b; if (lum > 0.5) g.multiplyScalar(0.5 / lum); } C(u.tube.grid2, tubeU.uGrid2.value); C(u.tube.ring, tubeU.uRing.value);
  C(u.streak, streakU.uColor.value); C(u.dust[0], dustU.uC1.value); C(u.dust[1], dustU.uC2.value);
  C(u.gem, gemColor); C(u.gemBig, gemBigColor);
  C(u.vortex[0], vortexU.uColA.value); C(u.vortex[1], vortexU.uColB.value);
  starsU.uAmt.value = u.sky.stars; starsU.uLow.value = FAR_SCENE[u.id] ? 0.27 : -2;
  if (u.planet) {
    const pl = u.planet;
    planet.visible = true; C(pl.c1, planetMat.uniforms.uC1.value); C(pl.c2, planetMat.uniforms.uC2.value); C(pl.rim, planetMat.uniforms.uRim.value);
    planet.position.set(pl.dir[0], pl.dir[1], pl.dir[2]).normalize();
    planetMat.uniforms.uSun.value.set(-planet.position.x * 0.7 + 0.3, -planet.position.y * 0.7 + 0.6, -planet.position.z * 0.7 + 0.2).normalize();
    moonMat.uniforms.uSun.value.copy(planetMat.uniforms.uSun.value);
    moon.visible = true; moon.position.copy(planet.position).add(_v3a.set(0.16, 0.1, 0.05)).normalize().multiplyScalar(880); moon.scale.setScalar(900 * pl.size * 0.2);
    planet.position.multiplyScalar(900); planet.scale.setScalar(900 * pl.size);
    planetRing.visible = !!pl.ring; C(pl.c2, planetRing.material.uniforms.uColor.value);
  } else { planet.visible = false; moon.visible = false; }
  floorGrid.visible = u.id === 'glitch';
  for (let i = 0; i < GEM_MAX; i++) if (gems.type[i] === 1 || gems.type[i] === 2) gemMesh.setColorAt(i, gems.type[i] === 2 ? gemBigColor : gemColor);
  gemMesh.instanceColor.needsUpdate = true;
  propsReset();
  needRender = true;
}
function applyTheme(stage) { applyThemeObj(uniOf(stage), lapOf(stage) * 0.11, (stage % NU) * 1.37 + lapOf(stage) * 0.61); }

/* ---------- numbers that drive a run ---------- */
const MULTI_MAX = 10, GRAV = 46, JUMP_V = 14.5;
const surgeUni = () => dayNum() % NU;                                              // today's surging universe: double gems there
const isWeekend = () => { const d = new Date().getDay(); return d === 0 || d === 6; };  // weekend: boss rush (tougher bosses, triple rewards)
const shardStorm = () => { const d = new Date().getDay(); return d === 3 || d === 0; }; // Wednesdays and Sundays: star shards everywhere
const capNow = () => baseCap(S.up.top) * hero.skin.bonus * evoBonus(hero.skin.id) * (1 + 0.03 * (G.level - 1)) * (1 + 0.1 * S.rebirths) * (1 + 0.08 * skillLv('over'));
const capEff = () => capNow() * (1 + 0.15 * (G.multi - 1)) * (G.overdrive > 0 ? 1.25 : 1) * (G.blitzT > 0 ? 1.2 : 1);
const gemMul = () => (1 + 0.1 * S.up.gemv) * (1 + 0.1 * skillLv('sense')) * (1 + 0.25 * S.rebirths) * (!G.secret && G.mode === 'run' && G.stage % NU === surgeUni() ? 2 : 1);
const luckMul = () => 1 - 0.1 * S.up.luck;
const worldSpeed = (mph) => Math.min(24 + 11 * Math.log2(1 + mph / 50), 125);
const difficulty = () => (G.mode === 'race' ? 0.42 : G.secret ? 0.7 : clamp(0.07 * G.stage + G.runTime / 150, 0, 1));
const nearestLane = (th) => { let b = 0, bd = 9; for (let i = 0; i < LANES.length; i++) { const d = Math.abs(LANES[i] - th); if (d < bd) { bd = d; b = i; } } return b; };
const smashing = () => G.overdrive > 0 || G.blitzT > 0;
function syncLevel() { const l = levelFromXp(S.xp); G.level = l.lv; G.xpRest = l.rest; G.xpNeed = l.need; }
syncLevel();
function addXp(x) {
  S.xp += x; G.runXp += x; G.xpRest += x;
  while (G.xpRest >= G.xpNeed) {
    G.xpRest -= G.xpNeed; G.level++; G.xpNeed = xpNeed(G.level);
    Sfx.level();
    if (rankOf(G.level) !== rankOf(G.level - 1)) { banner('RANK UP!', rankOf(G.level)); celebrate('RANK UP!', rankOf(G.level) + '  +1 SKILL POINT', 'gold'); }
    else { pop('LEVEL ' + G.level + '  +1 SKILL POINT', 'gold'); if (G.state === 'running') shockRing(true, _col2.set(0xffd24a).multiplyScalar(1.5), 0.6, 5, 0.6); }
  }
}
function addMulti(x) {
  const before = Math.floor(G.multi);
  G.multi = Math.min(MULTI_MAX, G.multi + x);
  if (G.multi > S.stats.maxMulti) S.stats.maxMulti = Math.floor(G.multi * 10) / 10;
  if (Math.floor(G.multi) > before) { pop('MULTI x' + Math.floor(G.multi), 'gold'); hudBump('multi'); }
}
function addGems(v, src) { S.gems += v; G.runGems += v; S.stats.gems += v; if (G.src) G.src[src] = (G.src[src] || 0) + v; hudBump('gems'); saveSoon(); }
const stat = (k, n = 1) => { S.stats[k] += n; };

/* ---------- run control ---------- */
// A strong runner skips the universes they have outgrown and starts deeper in.
function startStage() { const cap = capNow(); let s = 0; while (thrOf(s) <= cap * 0.4) s++; return s; }
function clearAll() { clearHazards(false); clearObstacles(false); clearGems(); pickup.type = 0; portalClear(); bossClear(); }
function resetRunState(mph0, s0) {
  Object.assign(G, { state: 'running', mph: mph0, lastMph: mph0, multi: 1, runTime: 0, runGems: 0, runXp: 0, runDist: 0, runMiles: 0, topMph: mph0, startStage: s0, tear: 0, tearT: 0, tearSwapped: false,
    inv: 0, overdrive: 0, grace: 2.4, slowmo: 0, shake: 0, hitFx: 0, spawnT: 1.0, gemT: 0.6, pickupT: rnd(16, 24) * luckMul(), safeLane: 2,
    lastRing: Math.floor(G.d / 40), vortexDist: 420, gemStreak: 0, thetaT: G.theta, overT: 0,
    y: 0, vy: 0, air: false, jumps: 0, jumpBuf: 0, landT: 9, squash: 0, blitz: 0.4, blitzT: 0, accelN: 0,
    boss: null, bossBeaten: false, secret: null, portalT: rnd(24, 38) * luckMul(), shardT: rnd(18, 36), noHitT: 0, revived: false, recordShown: false, cine: 0, shock: 0, evoBefore: evoTier(hero.skin.id) });
}
function startRun() {
  Sfx.resume();
  G.mode = 'run';
  const s0 = startStage(), cap = capNow(), q = skillLv('start');
  let mph0 = s0 > 0 ? thrOf(s0 - 1) * 0.9 : 40;
  if (q) mph0 = Math.max(mph0, Math.min(cap * (0.15 + 0.15 * q), thrOf(s0) * 0.85));
  if (G.stage !== s0 || G.theme !== uniOf(s0)) { G.stage = s0; applyTheme(s0); G.flash = 0.5; }
  clearAll();
  resetRunState(mph0, s0);
  G.mileRun = MILES.findIndex((m) => m[0] > mph0); if (G.mileRun < 0) G.mileRun = MILES.length;
  G.prevBest = S.best.mph;
  vortexU.uTear.value = 0;
  G.maxShields = 3 + S.up.shield; G.shields = G.maxShields;
  S.runs++; saveSoon();
  for (const r of ribbons) r.reset();
  uiStartRun();
  banner(s0 > 0 ? 'WARP START!' : 'GO!', uniName(s0));
  Sfx.go(); Sfx.musicStart(uniOf(s0));
}
function endRun() {
  if (G.state !== 'running' && G.state !== 'paused') return;
  if (G.mode === 'race') { raceFinish(false); return; }
  if (G.secret) { G.secret = null; applyTheme(G.stage); }                       // ended inside a secret dimension: put the real universe back
  G.state = 'over'; G.overT = 0; G.tear = 0; vortexU.uTear.value = 0; G.vortexDist = 420; G.cine = 0; G.blitzT = 0;
  clearHazards(true); clearObstacles(true); portalClear(); bossClear();
  Sfx.musicStop();
  const newTop = G.topMph > S.best.mph + 0.5, newDist = G.runMiles > S.best.dist + 0.005;
  if (newTop) S.best.mph = Math.floor(G.topMph);
  if (newDist) S.best.dist = Math.round(G.runMiles * 100) / 100;
  if (G.stage > S.best.stage) S.best.stage = G.stage;
  S.life = Math.max(S.life, Math.floor(G.topMph));
  S.stats.topStage = Math.max(S.stats.topStage, G.stage); S.stats.noHit = Math.max(S.stats.noHit, G.noHitT);
  S.mastery[hero.skin.id] = (S.mastery[hero.skin.id] || 0) + G.runTime / 60;          // minutes run in this suit
  const evo = evoTier(hero.skin.id) > G.evoBefore;
  if (evo) applySkin(hero.skin.id);
  checkGoals(true);
  saveNow();
  lbPost();
  G.resultFlags = { newTop, newDist, evo };
}
// Stops a run without recording anything (used when progress is erased mid-run).
function abortRun() { G.state = 'over'; G.overT = 0; G.tear = 0; G.resultFlags = null; G.secret = null; G.cine = 0; G.blitzT = 0; vortexU.uTear.value = 0; G.vortexDist = 420; clearAll(); Sfx.musicStop(); }

function takeHit(pos, hex) {
  if (G.mode === 'race') { raceHit(pos, hex); return; }                                   // in a race a crash only slows you down
  if (G.secret && G.secret.def.kind === 'gauntlet') { exitSecret(false); return; }        // the gauntlet throws you out instead of costing a shield
  burst(pos, _col.set(hex), 26, 20, 0.7, 0.7, 6);
  S.stats.noHit = Math.max(S.stats.noHit, G.noHitT); stat('hits');
  G.shake = 1; G.hitFx = 1; G.slowmo = 0.3; G.gemStreak = 0; G.noHitT = 0;
  Sfx.hit();
  try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* no haptics */ }
  if (G.shields <= 1 && !G.revived && skillLv('wind')) {                                  // Second Wind: the last hit does not end the run, once
    G.revived = true; G.inv = 2.6; G.mph *= 0.7;
    banner('SECOND WIND!', 'ONE MORE CHANCE'); shockwave('#3dffa0', 0.8); hudShields(); return;
  }
  G.shields--; G.inv = 1.7 + 0.4 * skillLv('iron'); G.mph *= 0.6;
  G.multi = Math.max(1, G.multi * [0.5, 0.7, 0.85][skillLv('combo')]);
  pop(G.shields > 0 ? 'OUCH! SHIELD LOST' : 'OUT OF SHIELDS', 'bad');
  hudShields();
  if (G.shields <= 0) endRun();
}
function hitPlayer(h) { const p = _v3c.copy(h.group.position); killHazard(h); takeHit(p, HZ_TYPES[h.type].burst); }
function smashHazard(h) {
  burst(h.group.position, _col.set(HZ_TYPES[h.type].burst), 22, 24, 0.6, 0.7, 4);
  const v = Math.round(gemValueOf(G.stage) * 3 * G.multi * gemMul());
  addGems(v, 'smash'); pop('SMASH +' + fmt(v), 'gold'); G.shake = Math.max(G.shake, 0.35); Sfx.thud(0.8); stat('smashed');
  killHazard(h);
}
function smashObstacle(o) {
  surf(o.d, G.theta, 1.2, _v3b); burst(_v3b, _col.set(OB[o.kind].color), 26, 26, 0.6, 0.7, 4);
  const v = Math.round(gemValueOf(G.stage) * 3 * G.multi * gemMul());
  addGems(v, 'smash'); pop('SMASH +' + fmt(v), 'gold'); G.shake = Math.max(G.shake, 0.4); Sfx.thud(0.9); stat('smashed');
  killObstacle(o);
}
function nearMiss() {
  if (G.mode === 'race') { raceBoost(3, 'NEAR MISS! BOOST'); Sfx.near(); stat('near'); return; }
  const v = Math.max(1, Math.round(gemValueOf(G.stage) * G.multi * gemMul()));
  addGems(v, 'near'); addMulti(0.05); pop('NEAR MISS +' + fmt(v)); Sfx.near(); stat('near'); G.blitz = Math.min(1, G.blitz + 0.05);
}
function landHazard(h) {
  h.landed = true; h.age = 0;
  surf(h.d, h.th, 0.4, _v3b);
  burst(_v3b, _col.set(HZ_TYPES[h.type].burst), h.big ? 30 : 14, h.big ? 22 : 13, 0.55, h.big ? 0.8 : 0.55, 10);
  const dd = h.d - G.d, near = clamp(1 - dd / 90, 0, 1);
  G.shake = Math.max(G.shake, near * (h.big ? 0.7 : 0.3)); Sfx.thud(near * near * (h.big ? 1.6 : 1));
  if (h.big) shockRing(true, _col2.set(HZ_TYPES[h.type].burst).multiplyScalar(1.4), 1.5, 9, 0.6, h.d, h.th);
  for (let i = 0; i < GEM_MAX; i++) if (gems.type[i] && gems.type[i] < 3 && Math.abs(gems.d[i] - h.d) < h.r + 1.0 && Math.abs(gems.th[i] - h.th) * R < h.r + 0.7) killGem(i);
}
function collectGem(i, t) {
  surf(gems.d[i], gems.th[i], 1 + gems.h[i], _v3b);
  if (G.mode === 'race') { burst(_v3b, gemColor, 6, 8, 0.4, 0.45); killGem(i); raceBoost(t === 2 ? 4 : 1); Sfx.gem(race.streak++); return; }   // gems are boosts in a race
  if (t === 3) { burst(_v3b, orbColor, 14, 12, 0.5, 0.5); killGem(i); bossHit(1); return; }
  if (t === 4) {
    stat('shards'); burst(_v3b, shardColor, 18, 12, 0.7, 0.5); Sfx.shard(); killGem(i);
    const v = Math.round(25 * gemValueOf(G.stage) * gemMul()); addGems(v, 'shard'); addXp(10);
    if (G.secret && G.secret.def.kind === 'star') { G.secret.got++; pop('STAR SHARD ' + G.secret.got + ' / ' + G.secret.def.goal, 'gold'); } else pop('STAR SHARD! +' + fmt(v), 'gold');
    return;
  }
  const v = Math.max(1, Math.round(gemValueOf(G.stage) * (t === 2 ? 5 : 1) * G.multi * (G.overdrive > 0 ? 2 : 1) * gemMul() * (G.secret ? 2 : 1)));
  addGems(v, t === 2 ? 'big' : 'gem'); addXp(t === 2 ? 5 : 1); addMulti(0.005);
  G.blitz = Math.min(1, G.blitz + 0.012 * (1 + 0.12 * S.up.blitz));
  G.gemStreak++; Sfx.gem(G.gemStreak);
  burst(_v3b, t === 2 ? gemBigColor : gemColor, t === 2 ? 14 : 6, 8, 0.4, 0.45);
  if (t === 2) pop('+' + fmt(v), 'gold');
  killGem(i);
}

/* ---------- moves: jump and Blitz ---------- */
function requestJump() { if (G.state === 'running') G.jumpBuf = 0.15; }
function doJump() {
  const second = G.air;
  G.vy = second ? JUMP_V * 0.92 : JUMP_V; G.air = true; G.jumps++; G.jumpBuf = 0; G.squash = 0;
  stat('jumps'); Sfx.jump(second);
  if (!S.tutJump) { S.tutJump = true; saveSoon(); }
  surf(G.d, G.theta, 0.2 + G.y, _v3b); burst(_v3b, aura.material.color, second ? 14 : 8, 6, 0.3, 0.4);
  if (second) shockRing(true, _col2.copy(aura.material.color).multiplyScalar(1.5), 0.4, 2.6, 0.35);
}
function landNow() {
  G.y = 0; G.vy = 0; G.air = false; G.jumps = 0; G.squash = 1; G.landT = 0;
  Sfx.land(); shockRing(true, _col2.copy(aura.material.color).multiplyScalar(1.3), 0.5, 3.2, 0.4);
  surf(G.d, G.theta, 0.15, _v3b); burst(_v3b, _col.copy(tubeU.uGrid.value), 10, 7, 0.3, 0.35, 8);
}
function requestBlitz() {
  if (G.state !== 'running' || G.blitzT > 0 || G.mode === 'race') return;
  if (G.blitz < 1) { Sfx.deny(); hudBump('blitz'); return; }
  G.blitz = 0; G.blitzT = 2.4; G.inv = 0; stat('blitz');
  if (!S.tutBlitz) { S.tutBlitz = true; saveSoon(); hideHint(); }
  if (skillLv('aegis') && G.shields < G.maxShields) { G.shields++; hudShields(); pop('+1 SHIELD'); }
  banner('BLITZ!', 'SMASH THROUGH EVERYTHING'); shockwave(cosById('bolt', S.eq.bolt).color, 1); Sfx.blitz(); G.slowmo = 0.18;
  if (G.boss) bossHit(2);
}

/* ---------- spawning ---------- */
function jumpHint() { if (!S.tutJump) showHint(IS_TOUCH ? 'Swipe up or tap JUMP to leap over it!' : 'Press SPACE to jump over it!', 4500); }
function spawnWave() {
  const df = difficulty(), u = G.theme;
  const lead = lerp(2.7, 1.5, df), interval = lerp(1.75, 0.66, df);
  let wait = interval * rnd(0.85, 1.2);
  const dT = G.d + G.wspeed * lead + 6, cur = nearestLane(G.theta);
  const kinds = u.obs || [], early = G.stage === 0 && G.runTime < 12 && !G.secret;
  const kind = kinds.length && !early && !learning() && Math.random() < clamp(0.24 + df * 0.36, 0, 0.6) ? kinds[rndi(0, kinds.length - 1)] : 'fall';
  if (kind === 'bar' || kind === 'ring') {
    // a jump obstacle crosses every lane, so it gets extra room before and after
    const extra = interval < 1.0 ? 0.35 : 0, dJ = dT + G.wspeed * extra;
    if (!spawnObstacle(kind, kind === 'ring' ? G.d + (G.wspeed + 30) * (lead + extra) + 6 : dJ, [1, 1, 1], G.safeLane)) { G.spawnT = 0.3; return; }
    for (let k = -1; k <= 1; k++) spawnGem(dJ + k * 3.4, LANES[G.safeLane], 1, 2.2 - Math.abs(k) * 0.7);       // an arc of gems to jump through
    wait = Math.max(wait, 1.0) + extra; jumpHint();
  } else if (kind === 'spin') {
    spawnObstacle('spin', dT, [0, 0, 0], G.safeLane); wait = Math.max(wait, 1.25);
  } else {
    const nb = kind === 'laser' || Math.random() < clamp(0.1 + df * 0.75, 0, 0.82) ? 2 : 1;
    const reach = interval < 0.95 ? 1 : 2;
    const safe = clamp(G.safeLane + rndi(-reach, reach), 0, 2);
    G.safeLane = safe;
    const lanes = [0, 1, 2].filter((l) => l !== safe);
    if (Math.random() < 0.5) lanes.reverse();
    if (cur !== safe && lanes[0] !== cur && Math.random() < 0.7) lanes.reverse();   // standing still is never safe for long
    const blocked = [false, false, false]; for (let i = 0; i < nb; i++) blocked[lanes[i]] = true;
    if (kind === 'fall') for (let i = 0; i < nb; i++) spawnHazard(u.hazard, dT + rnd(-4, 4), LANES[lanes[i]] + rnd(-0.05, 0.05), Math.max(0.7, lead - rnd(0.95, 1.25)));
    else if (kind === 'giant') {
      // one huge meteor covers two lanes side by side; if the safe lane is the middle one it becomes two normal ones
      if (safe === 1) for (const l of [0, 2]) spawnHazard(u.hazard, dT + rnd(-3, 3), LANES[l], Math.max(0.7, lead - 1.0));
      else spawnHazard(u.hazard, dT, (LANES[safe === 0 ? 1 : 0] + LANES[safe === 0 ? 2 : 1]) / 2, Math.max(0.9, lead - 0.8), true);
    } else if (kind === 'gap') {
      if (blocked[0] && blocked[2]) { spawnObstacle('gap', dT, [1, 0, 0], safe); spawnObstacle('gap', dT, [0, 0, 1], safe); } else spawnObstacle('gap', dT, blocked, safe);
    } else spawnObstacle(kind, dT, kind === 'laser' ? [safe !== 0, safe !== 1, safe !== 2] : blocked, safe);
    if (Math.random() < 0.45) for (let k = 0; k < 3; k++) spawnGem(dT - 5 + k * 5, LANES[safe], 1);
  }
  G.spawnT = wait;
}
function spawnGemPattern() {
  const d0 = G.d + 300, kind = rndi(0, 3), a = rndi(0, 2), big = (G.theme.id === 'crystal' ? 0.4 : 0.15) * (1 + skillLv('jackpot'));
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
  G.tearDur = G.mph >= thrOf(G.stage + 1) && bossAt(G.stage + 1) < 0 ? 1.3 : 2.2;
  clearHazards(true); clearObstacles(true); portalClear(); G.grace = 99;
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
    if (k > 0.86 && G.slowmo <= 0) G.slowmo = 0.3;                                 // time stretches for a beat as the barrier breaks
    if (k >= 1) {
      G.tearSwapped = true; G.stage++; G.bossBeaten = false;
      clearGems(); pickup.type = 0;
      applyTheme(G.stage);
      G.flash = 1; G.grace = 2.3; G.spawnT = 0.4; G.gemT = 0.6; G.vortexDist = 420; vortexU.uTear.value = 0;
      shockwave(G.theme.tube.ring, 1); G.shake = Math.max(G.shake, 0.8);
      surf(G.d + 4, G.theta, 1.2, _v3b); burst(_v3b, _col.set(G.theme.tube.grid).multiplyScalar(1.5), 44, 40, 0.9, 0.8);
      const bonus = Math.round(15 * gemValueOf(G.stage) * gemMul());
      addGems(bonus, 'tear'); addXp(30); addMulti(0.5); stat('tears');
      S.stats.topStage = Math.max(S.stats.topStage, G.stage);
      if (G.stage > S.best.stage) S.best.stage = G.stage;
      banner(uniName(G.stage), 'UNIVERSE ' + (G.stage + 1) + '  +' + fmt(bonus) + ' GEMS' + (G.stage % NU === surgeUni() ? '  SURGE x2!' : ''));
      Sfx.boom(); Sfx.setStage(G.theme);
      checkGoals(false);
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
// Steering, jumping and landing. Shared by runs and races.
function moveRunner(dt) {
  steer(dt);
  if (G.jumpBuf > 0) { G.jumpBuf -= dt; if (!G.air || G.jumps < 1 + skillLv('double')) doJump(); }
  if (G.air) { G.vy -= GRAV * dt; G.y += G.vy * dt; if (G.y <= 0 && G.vy < 0) landNow(); }
  G.landT += dt;
  if (G.squash > 0) G.squash = Math.max(0, G.squash - dt * 6);
}
// Falling hazards and track obstacles: movement, hits, smashes and near misses. Returns false if the run just ended.
function stepDangers(dt, adv) {
  for (const h of hazards) {
    if (!h.active) continue;
    if (!h.landed) { h.t += dt; if (h.t >= h.fallT) landHazard(h); } else h.age += dt;
    const dd = h.d - G.d, zone = h.r * 0.75 + 0.35;
    if (!h.hitDone && dd < zone && dd > -(zone + adv)) {
      const lat = Math.abs(h.th - G.theta) * R, u = h.t / h.fallT;
      const low = h.landed || (1 - u * u) * h.offUp < 2.6 + G.y;
      if (low && lat < h.r * 0.85 + 0.34 && G.y < h.r * 1.7) {
        h.hitDone = true;
        if (smashing()) smashHazard(h);
        else if (G.inv <= 0 && !(G.cine > 0)) { hitPlayer(h); if (G.state !== 'running') return false; }
      }
    }
    if (h.active && !h.passDone && dd < -(zone + 0.2)) {
      h.passDone = true; if (!h.hitDone) dodged++;
      if (!h.hitDone && h.landed && Math.abs(h.th - G.theta) * R < h.r + 1.45) nearMiss();
    }
    if (h.active && dd < -16) killHazard(h);
  }
  for (const o of obs) {
    if (!o.on) continue;
    o.t += dt; if (o.vd) o.d += o.vd * dt;
    const K = OB[o.kind], dd = o.d - G.d;
    if (o.kind === 'laser' && !o.locked) { if (dd < o.lockD) { o.locked = true; o.open = o.safe; Sfx.lock(); } else o.open = (o.safe + 1 + Math.floor(o.t / 0.42)) % 3; }
    if (o.kind === 'gap' && !o.opened && dd < G.wspeed * 0.9 + 8) {
      o.opened = true; Sfx.crumble();
      for (let l = 0; l < 3; l++) if (o.lanes[l]) { surf(o.d, LANES[l], 0.1, _v3b); burst(_v3b, _col.copy(tubeU.uGrid.value), 16, 9, 0.7, 0.5, 26); }
    }
    if (!o.done && dd < K.depth && o.pd > -K.depth && !o.hit && obstacleBlocks(o)) {
      if (smashing()) { if (o.kind !== 'gap') { smashObstacle(o); continue; } }
      else if (G.inv <= 0 && !(G.cine > 0)) {
        o.hit = true;
        if (o.kind === 'gap') { G.vy = 13; G.air = true; G.jumps = 1; G.y = 0.02; pop('THE FLOOR IS GONE!', 'bad'); }       // bounce back out of the hole
        surf(G.d, G.theta, 1.1, _v3b); takeHit(_v3b, OB[o.kind].color);
        if (G.state !== 'running') return false;
      }
    }
    if (!o.done && dd < -K.depth) {
      o.done = true;
      if (!o.hit && (o.kind === 'bar' || o.kind === 'ring')) {
        if (G.mode === 'race') raceBoost(3, 'CLEAN JUMP! BOOST');
        else { const v = Math.max(1, Math.round(2 * gemValueOf(G.stage) * G.multi * gemMul())); addGems(v, 'jump'); addMulti(0.04); pop('CLEAN JUMP +' + fmt(v)); G.blitz = Math.min(1, G.blitz + 0.04); }
      }
      else if (!o.hit && (o.kind === 'rock' || o.kind === 'laser')) nearMiss();
    }
    o.pd = dd;
    if (dd < -24) killObstacle(o);
  }
  return true;
}
function stepGems(dt, adv) {
  const reach = magnetOf(S.up.mag) + (smashing() ? 2.5 : 0), pull = reach * 1.9, magnet = S.up.mag > 0 || smashing();
  for (let i = 0; i < GEM_MAX; i++) {
    const t = gems.type[i]; if (!t) continue;
    const dd = gems.d[i] - G.d;
    if (dd < -8) { killGem(i); continue; }
    if (dd < 18 && dd > -(1.4 + adv)) {
      const lat = (gems.th[i] - G.theta) * R;
      if (magnet && Math.abs(lat) < pull) { gems.th[i] -= (lat / R) * Math.min(1, dt * (5 + (18 - Math.max(dd, 0)) * 0.7)); gems.h[i] += (G.y - gems.h[i]) * Math.min(1, dt * 6); }
      if (dd < 1.3 && Math.abs(lat) < reach && Math.abs(gems.h[i] - G.y) < 1.7) collectGem(i, t);
    }
  }
}
function update(dt) {
  if (G.mode === 'race') return raceUpdate(dt);
  G.runTime += dt; G.noHitT += dt;
  const boss = G.boss, blitz = G.blitzT > 0;
  let cap = capEff();
  if (learning()) { cap = Math.min(cap, thrOf(G.stage) * 0.6); if (learnStep() < 3 && !G.tear) G.grace = Math.max(G.grace, 0.3); }   // first steps: no hazards yet, no barrier
  if (boss) cap = Math.min(cap, thrOf(G.stage) * 0.999);                              // the guardian holds the barrier shut
  const acc = accelOf(S.up.acc) * (1 + 0.1 * skillLv('slip')) * (G.overdrive > 0 ? 2 : 1) * (blitz ? 3 : 1);
  if (G.mph < cap) G.mph = Math.min(cap, G.mph + (acc * G.mph * (1 - G.mph / cap) + 2) * dt);
  else G.mph = damp(G.mph, cap, 1.2, dt);
  if (G.mph > G.topMph) G.topMph = G.mph;
  G.accelN = damp(G.accelN, clamp((((G.mph - G.lastMph) / Math.max(dt, 1e-4)) / Math.max(G.mph, 40)) * 5, 0, 1), 5, dt); G.lastMph = G.mph;
  G.wspeed = damp(G.wspeed, worldSpeed(G.mph) * (blitz ? 1.12 : 1), 3, dt);
  const adv = G.wspeed * dt;
  G.d += adv; G.runDist += adv; G.runMiles += (G.mph * dt) / 3600;
  moveRunner(dt);

  const ring = Math.floor(G.d / 40);
  if (ring > G.lastRing) { const n = ring - G.lastRing; G.lastRing = ring; S.stats.rings += n; if (!G.tear) addMulti(0.02 * n); Sfx.ring(); }
  addXp(adv * 0.02);

  if (G.inv > 0) G.inv -= dt;
  if (G.cine > 0) G.cine -= dt;
  if (G.overdrive > 0) { G.overdrive -= dt; if (G.overdrive <= 0) G.inv = Math.max(G.inv, 1.0); }
  if (G.blitzT > 0) { G.blitzT -= dt; if (G.blitzT <= 0) { G.inv = Math.max(G.inv, 1.0); shockRing(false, _col2.copy(boltColor), R + 1, 30, 0.5, G.d + 2); } }
  else if (G.blitz < 1) {
    G.blitz = Math.min(1, G.blitz + dt * 0.02 * (1 + 0.12 * S.up.blitz));
    if (G.blitz >= 1) { Sfx.ready(); hudBump('blitz'); if (!S.tutBlitz) showHint(IS_TOUCH ? 'BLITZ is ready! Tap the lightning button' : 'BLITZ is ready! Press SHIFT', 5000); }
  }
  if (G.grace > 0 && !G.tear) G.grace -= dt;

  // speed milestones and records
  if (!G.secret) {
    while (G.mileRun < MILES.length && G.mph >= MILES[G.mileRun][0]) {
      const m = MILES[G.mileRun++];
      shockwave('#ffffff', 0.8); banner(fmtMph(m[0]) + ' MPH!', 'SPEED MILESTONE'); Sfx.sonic(); G.slowmo = Math.max(G.slowmo, 0.22);
      if (skillLv('boom')) { clearHazards(true); clearObstacles(true); G.grace = Math.max(G.grace, 1.2); }
      claimMilestones();
    }
    if (!G.recordShown && G.prevBest >= 100 && G.mph > G.prevBest + 1) {
      G.recordShown = true; shockwave('#ffd24a', 1); Sfx.record(); G.slowmo = Math.max(G.slowmo, 0.45);
      celebrate('NEW RECORD!', 'THE FASTEST YOU HAVE EVER RUN', 'gold');
      surf(G.d, G.theta, 1.2, _v3b); burst(_v3b, _col.set(0xffd24a).multiplyScalar(1.6), 40, 26, 0.9, 0.7);
    }
  }

  if (!G.tear && !boss && !G.secret && G.mph >= thrOf(G.stage)) {
    const b = bossAt(G.stage);
    if (b >= 0 && !G.bossBeaten) startBoss(b); else startTear();
  }
  if (G.tear) updateTear(dt);
  if (G.state !== 'running') return adv;

  if (G.boss) bossUpdate(dt);
  else if (G.secret) secretUpdate(dt);
  else {
    if (!G.tear && G.grace <= 0) { G.spawnT -= dt; if (G.spawnT <= 0) spawnWave(); }
    G.gemT -= dt;
    if (!G.tear && G.gemT <= 0) spawnGemPattern();
    G.pickupT -= dt;
    if (G.pickupT <= 0 && !pickup.type && !G.tear) {
      pickup.type = G.shields < G.maxShields && Math.random() < 0.55 ? 1 : 2;
      pickup.d = G.d + 280; pickup.th = LANES[rndi(0, 2)]; G.pickupT = rnd(20, 32) * luckMul();
    }
    G.shardT -= dt;
    if (G.shardT <= 0 && !G.tear) { spawnGem(G.d + 290, LANES[rndi(0, 2)], 4, Math.random() < 0.5 ? 2.1 : 0); G.shardT = rnd(40, 75) * (shardStorm() ? 0.3 : 1); }
    portalStep(dt);
  }
  if (!stepDangers(dt, adv)) return adv;
  stepGems(dt, adv);
  portalTouch(adv);
  if (G.state !== 'running') return adv;
  // pickup
  if (pickup.type) {
    const dd = pickup.d - G.d;
    if (dd < -8) pickup.type = 0;
    else if (dd < 1.6 && dd > -(1.6 + adv) && Math.abs(pickup.th - G.theta) * R < 2.3) {
      if (pickup.type === 1) {
        if (G.shields < G.maxShields) { G.shields++; hudShields(); pop('+1 SHIELD'); }
        else { const v = Math.round(20 * gemValueOf(G.stage) * G.multi * gemMul()); addGems(v, 'shield'); pop('+' + fmt(v), 'gold'); }
        Sfx.pickup();
      } else {
        G.overdrive = 5; G.inv = 0;
        banner('OVERDRIVE!', 'SMASH THROUGH EVERYTHING'); Sfx.overdrive(); shockwave('#ffc24a', 0.7);
      }
      surf(pickup.d, pickup.th, 1.1, _v3b); burst(_v3b, _col.set(pickup.type === 1 ? 0x6ac8ff : 0xffc24a), 18, 12, 0.6, 0.6);
      pickup.type = 0;
    }
  }
  goalTick(dt);
  return adv;
}
function idleUpdate(dt) {
  G.wspeed = damp(G.wspeed, G.state === 'over' ? 14 : 27, 1.4, dt);
  const adv = G.wspeed * dt;
  G.d += adv;
  if (G.state === 'menu') G.thetaT = Math.sin(G.time * 0.45) * 0.3;
  const prev = G.theta;
  G.theta = damp(G.theta, G.thetaT, 5, dt); G.thetaV = dt > 0 ? (G.theta - prev) / dt : 0;
  G.mph = damp(G.mph, 40, 1.5, dt); G.accelN = 0;
  if (G.y > 0 || G.vy > 0) { G.vy -= GRAV * dt; G.y = Math.max(0, G.y + G.vy * dt); if (G.y === 0) { G.vy = 0; G.air = false; G.squash = 1; } }
  if (G.squash > 0) G.squash = Math.max(0, G.squash - dt * 6);
  if (G.state === 'over') { G.overT += dt; if (G.overT > 0.9 && G.resultFlags) { const f = G.resultFlags; G.resultFlags = null; showResults(f); } }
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
  cine:    { back: 15, side: 7, up: 4.2, ahead: 70, lookUp: 12, roll: -0.12, fov: 50, follow: 0.4 },      // boss introductions
  cineP:   { back: 17, side: 3, up: 6, ahead: 70, lookUp: 14, roll: -0.06, fov: 66, follow: 0.4 },
};
const CAM = Object.assign({}, CAMS.hero);
let camTh = 0, camKick = 0, camY = 0;
const _cr = new THREE.Vector3(), _cs = new THREE.Vector3(), _cp = new THREE.Vector3(), _ct = new THREE.Vector3(), _cu = new THREE.Vector3();
function updateCamera(dt, snap) {
  const menu = G.state === 'menu', mode = menu ? 'hero' : G.cine > 0 ? 'cine' : S.set.cam, T = CAMS[mode + (viewPortrait ? 'P' : '')];
  const k = snap ? 1 : 1 - Math.exp(-(menu ? 2.2 : 3.2) * dt);
  for (const p in T) CAM[p] += (T[p] - CAM[p]) * k;
  camTh = snap ? G.theta * CAM.follow : damp(camTh, G.theta * CAM.follow, 6, dt);
  // the camera reacts to what the runner does: it pulls back and drops with speed, lags when you accelerate, and follows jumps
  const sp = menu ? 0 : U_SPEEDN.value, live = menu || REDUCED ? 0 : 1;
  camKick = damp(camKick, live * (G.accelN * 1.6 + (G.blitzT > 0 ? 2.4 : 0)), 3.5, dt);
  camY = damp(camY, live * (G.y * 0.4 - (G.landT < 0.22 ? (1 - G.landT / 0.22) * 0.35 : 0)), 12, dt);
  const f = frameAt(G.d, FR), c = Math.cos(camTh), s = Math.sin(camTh);
  _cr.set(f.n.x * c + f.b.x * s, f.n.y * c + f.b.y * s, f.n.z * c + f.b.z * s);          // out of the tube
  _cs.set(f.b.x * c - f.n.x * s, f.b.y * c - f.n.y * s, f.b.z * c - f.n.z * s);          // to the side
  const sway = menu ? Math.sin(G.time * 0.28) * 1.1 : 0;
  _cp.set(f.p.x, f.p.y, 0).addScaledVector(_cr, R + CAM.up - sp * 0.9 * live + camY).addScaledVector(f.t, -(CAM.back + sp * 1.1 * live + camKick)).addScaledVector(_cs, CAM.side + sway);
  const shake = REDUCED ? 0 : G.shake * 0.5 + (menu ? 0 : sp * sp * 0.05);
  if (shake > 0.001) _cp.x += (Math.random() - 0.5) * shake, _cp.y += (Math.random() - 0.5) * shake;
  camera.position.copy(_cp);
  surf(G.d + CAM.ahead, G.theta * clamp(CAM.follow, 0, 1), CAM.lookUp + camY * 0.6, _ct);
  camera.up.copy(_cu.copy(Y_AXIS).lerp(_cr, 0.75).normalize());
  camera.lookAt(_ct);
  camera.rotateZ(CAM.roll + live * clamp(-G.thetaV * 0.03, -0.1, 0.1) + (REDUCED ? 0 : (Math.random() - 0.5) * G.shake * 0.02));
  const tk = G.tear && !G.tearSwapped ? clamp(G.tearT / G.tearDur, 0, 1) : 0;
  const fovT = CAM.fov + (menu ? 0 : sp * 13 + tk * 16 + (smashing() ? 6 : 0) + camKick * 1.5);
  camera.fov = snap ? fovT : damp(camera.fov, Math.min(fovT, 118), 5, dt);
  camera.updateProjectionMatrix();
}

/* ---------- everything that only affects what you see ---------- */
let sparkAcc = 0, stepAcc = 0;
const _vp = new THREE.Vector3();
function visuals(dt, adv) {
  U_D.value = G.d % L; U_TIME.value = G.time; starsU.uTime.value = G.time;
  const running = G.state === 'running', blitz = G.blitzT > 0, hot = G.overdrive > 0 || blitz;
  const tk = G.tear && !G.tearSwapped ? clamp(G.tearT / G.tearDur, 0, 1) : 0;
  const spN = clamp((G.wspeed - 26) / 90, 0, 1);
  U_SPEEDN.value = damp(U_SPEEDN.value, clamp(spN + tk * 0.5 + (hot ? 0.25 : 0), 0, 1.3), 4, dt);
  streakU.uTravel.value = (G.d + G.time * 26) % 440; dustU.uTravel.value = G.d % 460;
  tubeU.uHot.value = damp(tubeU.uHot.value, blitz ? 0.3 : hot ? 0.45 : tk, 5, dt);
  tubeU.uBoost.value = damp(tubeU.uBoost.value, running ? clamp(G.accelN * 0.8 + (blitz ? 0.25 : 0) + spN * spN * 0.15, 0, 1.3) : 0, 4, dt);

  propsUpdate(); heroUpdate(dt); gemsRender(dt); pickupRender(dt);
  const marks = tubeU.uMarks.value;
  let n = hazardsRender(dt); n = obstaclesRender(dt, marks, n);
  for (; n < MARKS; n++) marks[n].set(0, 0, 0, 0);
  bossRender(dt); portalRender(dt); raceRender(dt);

  // lightning, afterimages, the pressure cone and the locker's own effects
  const power = G.state === 'menu' ? 0.2 : G.state === 'over' ? 0.1 : 0.12 + spN * 0.75 + G.accelN * 0.35 + (hot ? 0.7 : 0);
  boltsUpdate(dt, power);
  const xs = clamp((G.wspeed - 92) / 30, 0, 1);
  ghostsUpdate(dt, adv, running && !QS.has('nofx') ? (blitz ? 16 : G.overdrive > 0 ? 9 : xs > 0.5 ? 3.5 * xs : 0) : 0);
  coneU.uPow.value = damp(coneU.uPow.value, running ? clamp(xs * 0.4 + (blitz ? 0.6 : 0), 0, 1) : 0, 5, dt); coneU.uColor.value.copy(aura.material.color);
  sonicCone.visible = coneU.uPow.value > 0.02 && !QS.has('nofx');
  ringsUpdate(dt); lockerFx(dt, spN);

  // sparks shed by the runner, and a puff of light under each footfall
  sparkAcc += QS.has('nofx') ? 0 : (8 + spN * 34 + (hot ? 40 : 0)) * dt;
  while (sparkAcc >= 1) {
    sparkAcc -= 1;
    surf(G.d - Math.random() * 0.4, G.theta + (Math.random() - 0.5) * 0.18, 0.1 + Math.random() * 1.9 + G.y, _vp);
    _col.copy(aura.material.color).multiplyScalar(0.45 + Math.random() * 0.4);
    spawnP(_vp.x, _vp.y, _vp.z, (Math.random() - 0.5) * 3, Math.random() * 2.5, -G.wspeed * (0.3 + Math.random() * 0.45), _col, 0.3 + Math.random() * 0.35, 0.07 + Math.random() * 0.1, 1.2, -1.5);
  }
  if (running && !G.air && !blitz) {
    const beat = Math.floor(hero.phase / Math.PI);
    if (beat !== stepAcc) {
      stepAcc = beat; Sfx.step(spN);
      if (!QS.has('nofx')) { surf(G.d, G.theta + (beat % 2 ? 0.035 : -0.035), 0.08, _vp); _col.copy(boltColor).multiplyScalar(0.9); for (let i = 0; i < 3; i++) spawnP(_vp.x, _vp.y, _vp.z, (Math.random() - 0.5) * 4, 1 + Math.random() * 2, -G.wspeed * 0.5, _col, 0.22, 0.12, 2, 0); }
    }
  }
  partsUpdate(dt, adv);

  // the vortex ahead
  const lo = G.stage > 0 ? thrOf(G.stage - 1) : 40, hi = thrOf(G.stage);
  const prog = running ? clamp((G.mph - lo) / (hi - lo), 0, 1) : 0.25;
  const vf = frameAt(G.d + G.vortexDist, _sf);
  vortex.position.set(vf.p.x, vf.p.y, -G.vortexDist);
  vortex.scale.setScalar(lerp(150, 250, prog) + tk * 460);
  vortex.visible = !G.secret && G.mode === 'run';
  vortexU.uPow.value = damp(vortexU.uPow.value, clamp(0.35 + 0.6 * prog + tk, 0, 1.5), 3, dt);

  updateCamera(dt, false);
  vortex.quaternion.copy(camera.quaternion);
  skyGroup.position.copy(camera.position);
  if (floorGrid.visible) floorGrid.position.set(camera.position.x, pathY(G.d) - 95, -620);

  // post effects
  if (G.shock > 0) G.shock = Math.max(0, G.shock - dt * 1.5);
  if (finalPass) {
    surf(G.d + 150, 0, 0, _vp).project(camera);
    const fu = finalPass.uniforms, live = running || G.state === 'over';
    fu.uCenter.value.set(clamp(_vp.x * 0.5 + 0.5, 0.2, 0.8), clamp(_vp.y * 0.5 + 0.5, 0.25, 0.75));
    const sn = U_SPEEDN.value;
    fu.uBlur.value = Q().blur && !REDUCED ? (live ? sn * 0.3 + sn * sn * 0.22 + (blitz ? 0.12 : 0) : 0.05) + tk * 0.5 : 0;
    surf(G.d, G.theta, 1.2 + G.y, _vp).project(camera); fu.uHero.value.set(_vp.x * 0.5 + 0.5, _vp.y * 0.5 + 0.5);
    fu.uCA.value = (G.hitFx > 0 ? G.hitFx * 1.2 : 0) + tk * 0.8 + (blitz ? 0.5 : 0);
    fu.uWarp.value = REDUCED ? 0 : tk * 0.06 + (live ? sn * sn * 0.022 : 0) + (blitz ? 0.02 : 0);
    fu.uHaze.value = REDUCED || !live ? 0 : clamp(sn - 0.6, 0, 1) * 1.2 + (hot ? 0.4 : 0);
    fu.uShockR.value = (1 - G.shock) * 1.25; fu.uShockS.value = REDUCED ? 0 : G.shock * G.shock;
    fu.uAspect.value = camera.aspect;
    if (G.boss) fu.uTint.value.copy(G.boss.tint).multiplyScalar(0.05 + 0.03 * Math.sin(G.time * 5)); else fu.uTint.value.setRGB(0, 0, 0);
  }
  // the brighter and faster things get, the more the eye closes: bloom and exposure ease off at extreme speed
  if (bloomPass) bloomPass.strength = 0.66 - U_SPEEDN.value * 0.16 + tk * 0.5 + (hot ? 0.12 : 0) + G.shock * 0.25;
  renderer.toneMappingExposure = 1.05 - clamp(U_SPEEDN.value, 0, 1) * 0.2 - (G.boss ? 0.06 : 0);
  U_PX.value = renderer.getDrawingBufferSize(_v2).y / (2 * Math.tan((camera.fov * Math.PI) / 360));

  // screen overlays
  if (G.flash > 0) G.flash = Math.max(0, G.flash - (G.tear && !G.tearSwapped ? 0 : dt / 0.8));
  if (G.hitFx > 0) G.hitFx = Math.max(0, G.hitFx - dt / 0.6);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.2);
  fxFlash.style.opacity = (Math.min(G.flash, REDUCED ? 0.45 : 1)).toFixed(3);
  fxHit.style.opacity = G.hitFx.toFixed(3);
  Sfx.drive(running ? spN : -1, running ? G.accelN : 0, running ? power : 0);
  hudUpdate(dt, prog, hi);
}
function render() {
  if (composer) composer.render(); else renderer.render(scene, camera);
  needRender = false;
}
