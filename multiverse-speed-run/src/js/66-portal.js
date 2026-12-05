/* ---------- mystery portals and the secret dimensions behind them ---------- */
const portal = { on: false, d: 0, th: 0, def: null };
const portalU = { uTime: U_TIME, uA: { value: new THREE.Color(0xffd24a) }, uB: { value: new THREE.Color(0xffffff) } };
const portalG = new THREE.Group(); portalG.visible = false; scene.add(portalG);
const portalRim = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.2, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); portalG.add(portalRim);
portalG.add(new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.ShaderMaterial({
  uniforms: portalU,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
    void main(){ vec2 p = vUv*2.0 - 1.0; float r = length(p); float a = atan(p.y, p.x + 1e-5);
      float sw = 0.5 + 0.5*sin(a*4.0 - log(r + 0.05)*6.0 + uTime*5.0); float core = exp(-r*r*5.0);
      vec3 col = mix(uA, uB, sw)*(0.5 + sw*0.9) + vec3(1.0)*core*1.6; float al = clamp(0.55 + sw*0.3 + core, 0.0, 1.0)*(1.0 - smoothstep(0.9, 1.0, r));
      gl_FragColor = vec4(col*al, al); ${GLSL_OUT} }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
})));
const portalBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 70, 10, 1, true).translate(0, 35, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
portalG.add(portalBeam);
function portalClear() { portal.on = false; portalG.visible = false; }
function spawnPortal() {
  const boost = 1 + 0.5 * skillLv('hunter'), r = Math.random();
  portal.def = r < 0.1 * boost ? SECRETS[2] : r < 0.1 * boost + 0.27 * boost ? SECRETS[1] : SECRETS[0];
  portal.on = true; portal.d = G.d + 300; portal.th = LANES[rndi(0, 2)];
  portalU.uA.value.set(portal.def.tube.grid); portalU.uB.value.set(portal.def.tube.ring); portalRim.material.color.set(portal.def.tube.grid).multiplyScalar(2.4); portalBeam.material.color.set(portal.def.tube.grid);
  pop(portal.def.kind === 'vault' ? 'A MYSTERY PORTAL!' : 'A RARE PORTAL!', 'gold'); Sfx.portalNear();
}
function portalStep(dt) {
  G.portalT -= dt;
  if (G.portalT <= 0 && !portal.on && !G.tear && G.runTime > 14) { spawnPortal(); G.portalT = rnd(45, 75) * luckMul(); }
}
function portalTouch(adv) {
  if (!portal.on) return;
  const dd = portal.d - G.d;
  if (dd < -10) portalClear();
  else if (dd < 1.6 && dd > -(1.6 + adv) && Math.abs(portal.th - G.theta) * R < 2.4 && !G.tear && !G.boss) enterSecret(portal.def);
}
function portalRender(dt) {
  if (!G.boss && skyMat.uniforms.uGain.value < 0.995) skyMat.uniforms.uGain.value = damp(skyMat.uniforms.uGain.value, 1, 3, dt);
  portalG.visible = portal.on; if (!portal.on) return;
  placeOn(portalG, portal.d, portal.th, 2.9); portalRim.rotation.z = G.time * 2; portalG.scale.setScalar(1 + 0.05 * Math.sin(G.time * 7));
}
function enterSecret(def) {
  portalClear(); stat('portals');
  if (!S.secretSeen.includes(def.id)) { S.secretSeen.push(def.id); celebrate('SECRET DIMENSION FOUND', def.name, 'pink'); }
  G.secret = { def, t: 0, got: 0, gemT: 0.5, lane: rndi(0, 2) };
  clearHazards(true); clearObstacles(true); clearGems(); pickup.type = 0;
  applyThemeObj(def, 0, 7.7 + SECRETS.indexOf(def) * 2.3);
  G.flash = 1; G.inv = Math.max(G.inv, 1.6); G.spawnT = 1.3; G.safeLane = nearestLane(G.theta); G.shake = 0.8; shockwave(def.tube.ring, 1);
  banner(def.name, def.goalText); Sfx.portalEnter(); Sfx.setStage(def); saveSoon();
}
function secretUpdate(dt) {
  const X = G.secret, kind = X.def.kind; X.t += dt;
  if (X.t >= X.def.dur) { exitSecret(true); return; }
  const dA = G.d + G.wspeed * 1.7 + 10;
  if (kind === 'vault') {
    X.gemT -= dt;
    if (X.gemT <= 0) {
      X.gemT = 0.42; X.lane = clamp(X.lane + rndi(-1, 1), 0, 2);
      const hop = Math.random() < 0.25;                                              // now and then the line arcs up: jump for it
      for (let k = 0; k < 4; k++) spawnGem(dA + k * 4.5, LANES[X.lane], Math.random() < 0.12 ? 2 : 1, hop ? Math.sin((k / 3) * Math.PI) * 2.2 : 0);
    }
  } else if (kind === 'star') {
    X.gemT -= dt;
    if (X.gemT <= 0) {
      X.gemT = 1.15; const from = X.lane; X.lane = (X.lane + (Math.random() < 0.5 ? 1 : 2)) % 3;
      for (let k = 0; k < 3; k++) spawnGem(dA + k * 5, lerp(LANES[from], LANES[X.lane], k / 3), 1);
      spawnGem(dA + 17, LANES[X.lane], 4, Math.random() < 0.45 ? 2.1 : 0);
    }
  } else { G.spawnT -= dt; if (G.spawnT <= 0) spawnWave(); }
}
function exitSecret(ok) {
  const X = G.secret, def = X.def, gv = gemValueOf(G.stage) * gemMul();
  G.secret = null;
  let title = def.name + ' CLEARED', sub = '';
  if (def.kind === 'vault') { const v = Math.round(30 * gv); addGems(v, 'secret'); sub = 'BONUS +' + fmt(v) + ' GEMS'; stat('secrets'); }
  else if (def.kind === 'star') {
    if (X.got >= def.goal) { const prize = grant('trail:stardust'), v = Math.round(90 * gv); addGems(v, 'secret'); sub = prize ? 'UNLOCKED: ' + prize : '+' + fmt(v) + ' GEMS'; stat('secrets'); if (prize) celebrate('STARLIGHT RIFT COMPLETE', 'UNLOCKED: ' + prize, 'pink'); }
    else { title = 'THE RIFT CLOSES'; sub = X.got + ' OF ' + def.goal + ' SHARDS. TRY AGAIN NEXT TIME'; }
  } else if (ok) { const prize = grant('skin:phantom'), v = Math.round(160 * gv); addGems(v, 'secret'); sub = prize ? 'UNLOCKED: ' + prize : '+' + fmt(v) + ' GEMS'; stat('secrets'); if (prize) celebrate('VOID GAUNTLET SURVIVED', 'UNLOCKED: ' + prize, 'pink'); }
  else { title = 'THROWN OUT!'; sub = 'THE GAUNTLET WINS THIS TIME'; }
  clearHazards(true); clearObstacles(true); clearGems();
  applyTheme(G.stage);
  G.flash = 1; G.grace = 2.2; G.spawnT = 0.8; G.gemT = 0.6; G.inv = Math.max(G.inv, 2); shockwave(G.theme.tube.ring, 0.9);
  banner(title, sub); Sfx.portalExit(); Sfx.setStage(G.theme); checkGoals(false); saveSoon();
}
