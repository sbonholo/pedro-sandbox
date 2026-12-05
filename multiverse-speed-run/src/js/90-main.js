/* ---------- quality, resize, main loop, boot ---------- */
function resize() {
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  viewPortrait = h > w * 1.05;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
  starsU.uPx.value = renderer.getPixelRatio();
  needRender = true;
}
function applyQuality(first) {
  qLevel = pickQuality();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q().pr));
  buildComposer();
  resize();
  streaks.geometry.setDrawRange(0, Q().streaks * 6);
  dust.geometry.setDrawRange(0, Q().dust);
  if (!first) applyTheme(G.stage);
}

// On Auto, drop to faster graphics when the frame rate stays low during a run.
let fpsFrames = 0, fpsTime = 0, lowCount = 0, fpsSkip = true;
function watchFps(real) {
  if (G.state !== 'running' || S.set.quality !== 'auto' || QS.get('q') || qLevel === 'fast') { fpsFrames = 0; fpsTime = 0; lowCount = 0; return; }
  if (fpsSkip || !(real > 0)) { fpsSkip = false; return; }       // first frame, or the first one after the tab was hidden
  fpsFrames++; fpsTime += Math.min(real, 1);
  if (fpsTime < 2.5) return;
  const fps = fpsFrames / fpsTime; fpsFrames = 0; fpsTime = 0;
  if (fps >= 27) { lowCount = 0; return; }
  if (++lowCount < 2) return;
  lowCount = 0;
  S.set.autoLevel = qLevel === 'high' ? 'medium' : 'fast'; saveSoon();
  applyQuality(false);
  toast('Switched to faster graphics for a smoother run.');
}

const DEBUG = QS.has('debug');
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - lastT) / 1000; lastT = now;
  if (G.state === 'paused') { fpsSkip = true; if (needRender) { visuals(0, 0); render(); } return; }
  if (DEBUG && window.__freeze) { visuals(0, 0); render(); return; }                  // tests hold a frame still for a picture
  const dt = real > 0 ? Math.min(real, 0.05) : 0.016;        // a long gap (hidden tab, slow frame) never jumps the game ahead
  G.time += dt;
  let adv;
  if (G.state === 'running') { if (G.slowmo > 0) G.slowmo -= dt; adv = update(dt * (G.slowmo > 0 ? 0.45 : 1)); }
  else adv = idleUpdate(dt);
  visuals(dt, adv);
  render();
  watchFps(real);
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (G.state === 'running') pauseGame(); else Sfx.suspend(); saveNow(); }
  else { lastT = performance.now(); fpsSkip = true; if (G.state !== 'paused') Sfx.wake(); needRender = true; }
});
window.addEventListener('pagehide', saveNow);
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  if (G.state === 'running') pauseGame();
  toast('The graphics were reset. Reload the page to keep playing.', 'err', 8000);
});

let booted = false;
function boot() {
  if (booted) return; booted = true;
  applyQuality(true);
  applySkin(S.skin); applyLocker(); ensureDaily();
  applyTheme(0);
  buildHotbar();
  G.maxShields = 3 + S.up.shield; G.shields = G.maxShields;
  showMenu();
  updateCamera(0, true);
  const b = $('bootmsg'); if (b) b.remove();
  window.__msrBooted = true;
  netInit();
  requestAnimationFrame((t) => { lastT = t; frame(t); });
}

// Test hooks, only with ?debug in the address.
if (QS.has('debug')) {
  if (QS.has('nofx')) { aura.visible = false; for (const r of ribbons) r.off = true; }
  window.__msr = {
    bolts, sonicCone, ghostMesh, tubeFlow, tubeCore, tube, tubeInner, coreMat, haloRing,
    aura, ribbons, hemi, keyLight, rimLight, CAMS, CAM, tubeU, U_D, MARKS, killHazard, clearHazards, clearObstacles, clearAll, gemMesh,
    G, hazards, obs, gems, pickup, portal, input, hero, ui, UNIVERSES, SECRETS, BOSSES, SKINS, UPG, SKILLS, ACHS, MILES, LANES, R, THREE, renderer, scene, camera,
    get S() { return S; }, get qLevel() { return qLevel; },
    startRun, endRun, update, idleUpdate, visuals, render, applyTheme, applyThemeObj, applyQuality, pauseGame, resumeGame, toMenu, saveNow,
    thrOf, capNow, capEff, worldSpeed, difficulty, nearestLane, gemValueOf, levelFromXp, spawnHazard, spawnGem, spawnObstacle, spawnWave, frameAt, surf,
    requestJump, requestBlitz, startBoss, bossHit, enterSecret, exitSecret, spawnPortal, checkGoals, grant, doRebirth, buySkill, skillPoints, canRebirth, rebirthReq,
    claimMilestones, ensureDaily, liveStat, celebrate, shockwave, applySkin, applyLocker, evoTier, obstacleBlocks, trapOn, spinArmAt, raceBegin, bossAt, race, NET, netInit, lbPost, RACE_LEN,
  };
}

// The Artifact viewer can hot-swap an updated page; save first so nothing is lost.
const hot = window.claude && window.claude.hot;
try { if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => { saveNow(); return { saved: true }; }); } catch (e) { /* not in a viewer */ }
if (hot && typeof hot.ready === 'function') {
  try { hot.ready(() => boot()); } catch (e) { boot(); }
  setTimeout(boot, 1500);
} else boot();
