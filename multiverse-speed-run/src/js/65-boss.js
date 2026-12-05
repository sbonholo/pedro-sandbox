/* ---------- dimensional guardians: a boss blocks the barrier at the end of every third universe ---------- */
const bossRoot = new THREE.Group(); bossRoot.visible = false; scene.add(bossRoot);
const bossMetal = surfDetail(new THREE.MeshStandardMaterial({ color: 0x2a2f48, roughness: 0.35, metalness: 0.85, flatShading: true }), 'metal');
const bossRock = surfDetail(new THREE.MeshStandardMaterial({ color: 0x2a1612, roughness: 1, flatShading: true }), 'rock');
const rimMat = (hex, gain) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(hex).multiplyScalar(gain) } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uC; varying vec3 vN; varying vec3 vV; void main(){ float f = clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0); gl_FragColor = vec4(uC*(f*f*1.6 + 0.03), 1.0); ${GLSL_OUT} }`,
});
// Each builder returns { g, tick(t, cast, rage) }. The boss looks back down the track at the runner: its face is on +z.
const BOSS_MAKE = {
  warden() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.OctahedronGeometry(6, 0).scale(1.3, 0.8, 1.3), bossMetal));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), hdr(3.2, 0.25, 0.2)); eye.position.z = 5.2; g.add(eye);
    const iris = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.22, 6, 28), hdr(3, 1.4, 0.3)); iris.position.z = 5.6; g.add(iris);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(10, 0.4, 6, 48), hdr(2.6, 0.7, 0.2)), r2 = new THREE.Mesh(new THREE.TorusGeometry(12, 0.3, 6, 48), hdr(2.2, 0.3, 0.25)); g.add(r1, r2);
    const arms = [];
    for (let i = 0; i < 4; i++) { const a = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8, 1.1).translate(0, -4, 0), bossMetal), tip = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), hdr(3, 0.4, 0.3)); tip.position.y = -8.4; a.add(b, tip); a.position.set((i < 2 ? -1 : 1) * 8.5, 1, (i % 2 ? -1 : 1) * 2); g.add(a); arms.push(a); }
    return { g, tick(t, cast, rage) { r1.rotation.set(t * 0.7, t * 0.4, 0); r2.rotation.set(1.2 + t * -0.5, 0, t * 0.6); iris.rotation.z = t * 2; eye.scale.setScalar(1 + cast * 0.35 + Math.sin(t * 8) * 0.04 * (1 + rage));
      for (let i = 0; i < 4; i++) { arms[i].rotation.z = (i < 2 ? -1 : 1) * (0.5 + Math.sin(t * 2 + i) * 0.2 + cast * 0.6); arms[i].rotation.x = Math.sin(t * 1.5 + i * 2) * 0.3; } } };
  },
  golem() {
    const g = new THREE.Group(), lava = hdr(3.2, 0.9, 0.12);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(12, 9, 7), bossRock));
    for (const [x, y, w, h, r] of [[-2.5, 1.5, 0.4, 5, 0.5], [1.8, -0.5, 0.4, 6, -0.4], [3.6, 2.4, 0.35, 3, 0.9], [-4.2, -2, 0.35, 3.5, -0.8], [0, 3, 0.3, 2.5, 1.4]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), lava); c.position.set(x, y, 3.55); c.rotation.z = r; g.add(c); }
    const head = new THREE.Group(); head.position.y = 7.2; head.add(new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.6, 5.5), bossRock)); g.add(head);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.4), hdr(3.2, 2.2, 0.3)); e.position.set(sx * 1.3, 0.5, 2.8); e.rotation.z = sx * -0.25; head.add(e); }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 0.4), lava); mouth.position.set(0, -1.2, 2.8); head.add(mouth);
    const fists = [];
    for (const sx of [-1, 1]) { const sh = new THREE.Mesh(rockGeo(2.2 + sx, 1, 0.3), bossRock); sh.scale.setScalar(3.6); sh.position.set(sx * 8, 4, 0); g.add(sh);
      const f = new THREE.Mesh(rockGeo(5.5 + sx, 1, 0.32), bossRock); f.scale.setScalar(4.2); f.userData.sx = sx; const k = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.12, 5, 16), lava); f.add(k); g.add(f); fists.push(f); }
    return { g, tick(t, cast, rage) { head.rotation.y = Math.sin(t * 0.8) * 0.15; head.rotation.x = -cast * 0.3; mouth.scale.y = 1 + cast * 3 + rage;
      for (const f of fists) { const sx = f.userData.sx, punch = cast * (sx > 0 ? 1 : 0.6); f.position.set(sx * (11 - punch * 3), -2 + Math.sin(t * 1.7 + sx) * 1.2 + punch * 5, 2 + punch * 7); f.rotation.set(t * 0.5, t * 0.3 * sx, 0); } } };
  },
  leviathan() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(7, 28, 18), rimMat(0xb03cff, 2.4)));
    const eye = new THREE.Mesh(new THREE.BoxGeometry(6, 0.9, 0.5), hdr(3.2, 1.2, 3)); eye.position.z = 6.7; g.add(eye);
    const shards = [], arcs = [];
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(crystalGeo.clone().scale(1.2, 3, 1.2), makeCrystalMat({ gain: 1.5, alpha: 0.9, tint: 0xb07aff })); g.add(s); shards.push(s); }
    for (let i = 0; i < 4; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(10 + i * 1.2, 0.28, 6, 30, Math.PI * 0.85), hdr(2.2, 0.7, 3)); g.add(a); arcs.push(a); }
    return { g, tick(t, cast, rage) { eye.scale.set(1 + cast * 0.3, 1 + cast * 2.5 + Math.abs(Math.sin(t * 0.7)) * 0.3, 1);
      for (let i = 0; i < 7; i++) { const a = t * (0.6 + rage * 0.5) + (i / 7) * TAU, r = 10.5 + Math.sin(t * 2 + i) * 1.2 - cast * 2; shards[i].position.set(Math.cos(a) * r, Math.sin(a * 1.3 + i) * 3, Math.sin(a) * r); shards[i].rotation.set(a, a * 2, 0); }
      for (let i = 0; i < 4; i++) arcs[i].rotation.set(t * (0.5 + i * 0.13), i * 1.3 + t * 0.3, t * 0.4 * (i % 2 ? 1 : -1)); } };
  },
  seraph() {
    const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffd24a, roughness: 0.25, metalness: 0.9, emissive: 0xffa520, emissiveIntensity: 0.5 });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), hdr(2.0, 1.6, 0.6)); g.add(core);
    const gy = [];
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(6.5 + i * 1.7, 0.45, 6, 44), gold); g.add(r); gy.push(r); }
    const wings = [];
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const p = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(13 - i * 1.6, 0.9, 0.25).translate((13 - i * 1.6) / 2, 0, 0), hdr(1.5, 1.2, 0.5)); p.add(b); p.position.set(sx * 3, 2 - i * 0.6, -1); p.userData = { sx, i }; g.add(p); wings.push(p); }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.25, 6, 36), hdr(1.8, 1.5, 0.6)); halo.rotation.x = Math.PI / 2; halo.position.y = 9; g.add(halo);
    return { g, tick(t, cast, rage) { core.scale.setScalar(1 + cast * 0.4 + Math.sin(t * 6) * 0.05); core.rotation.y = t;
      for (let i = 0; i < 3; i++) gy[i].rotation.set(t * (0.6 + i * 0.25) * (1 + rage), t * (0.4 - i * 0.2), i);
      for (const p of wings) { const { sx, i } = p.userData; p.rotation.y = sx > 0 ? 0 : Math.PI; p.rotation.z = (0.75 - i * 0.32) + Math.sin(t * 2.2 + i * 0.4) * 0.14 + cast * 0.25; }
      halo.position.y = 9 + Math.sin(t * 2) * 0.4; } };
  },
};
const bossModels = {};
// the arena: three great rings that turn around the tube while the fight lasts, and a beam for the runner's strikes
const arena = new THREE.Group(); arena.visible = false; scene.add(arena);
const arenaMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
for (let i = 0; i < 3; i++) arena.add(new THREE.Mesh(new THREE.TorusGeometry(24 + i * 9, 0.5 - i * 0.1, 6, 64), arenaMat));
const bossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1, 6, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 0.8), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
bossBeam.visible = false; bossBeam.renderOrder = 5; scene.add(bossBeam);

function startBoss(i) {
  const def = BOSSES[i], rush = isWeekend(), hp = Math.round((def.hp + lapOf(G.stage) * 4) * (rush ? 1.5 : 1));
  G.boss = { i, def, hp, max: hp, st: 'intro', t: 0, atk: 1.0, ai: 0, dist: 330, tint: new THREE.Color(def.color), hitT: 0, cast: 0, beamT: 0, orbT: 1.6, enraged: false, rush, dieT: 0 };
  clearHazards(true); clearObstacles(true); portalClear(); pickup.type = 0;
  for (let k = 0; k < GEM_MAX; k++) if (gems.type[k] >= 3) killGem(k);
  G.cine = 2.8; G.inv = Math.max(G.inv, 3.2); G.grace = 99;
  if (!bossModels[def.id]) { bossModels[def.id] = BOSS_MAKE[def.id](); bossRoot.add(bossModels[def.id].g); }
  for (const k in bossModels) bossModels[k].g.visible = k === def.id;
  bossRoot.visible = true; arena.visible = true; arenaMat.color.set(def.color).multiplyScalar(0.95);
  document.body.classList.add('cine');
  banner(def.name, def.sub + (rush ? '  ·  BOSS RUSH x3' : '')); Sfx.bossIntro(); Sfx.musicBoss(true); shockwave(def.color, 0.6);
}
function bossClear() {
  if (G.boss) Sfx.musicBoss(false);
  G.boss = null; bossRoot.visible = false; arena.visible = false; bossBeam.visible = false; document.body.classList.remove('cine');
}
function bossProjectile(B, d, th, fallT, big) {
  const h = spawnHazard(B.def.proj, d, th, fallT, big);
  if (h) { h.offUp = 12.5; h.offF = B.dist - (d - G.d); h.offL = -th * R; }        // it flies from the boss to the lane
  return h;
}
function bossAttack(B) {
  const df = clamp(0.3 + 0.12 * B.i + 0.12 * lapOf(G.stage) + (B.enraged ? 0.22 : 0), 0, 1), lead = lerp(2.3, 1.45, df);
  const kind = B.def.attacks[B.ai++ % B.def.attacks.length], dT = G.d + G.wspeed * lead + 6;
  const safe = clamp(G.safeLane + rndi(-1, 1), 0, 2), others = [0, 1, 2].filter((l) => l !== safe);
  let wait = lerp(1.9, 1.05, df);
  B.cast = 1; Sfx.bossCast();
  if (kind === 'strike') { const nb = Math.random() < 0.35 + df * 0.5 ? 2 : 1; if (Math.random() < 0.5) others.reverse(); for (let k = 0; k < nb; k++) bossProjectile(B, dT + rnd(-3, 3), LANES[others[k]], lead - 0.85); G.safeLane = safe; }
  else if (kind === 'slam') { const s2 = safe === 1 ? (Math.random() < 0.5 ? 0 : 2) : safe; bossProjectile(B, dT, (LANES[s2 === 0 ? 1 : 0] + LANES[s2 === 0 ? 2 : 1]) / 2, lead - 0.7, true); G.safeLane = s2; wait += 0.2; }
  else if (kind === 'sweep') { const dir = Math.random() < 0.5 ? 1 : -1, gap = 0.55; for (let k = 0; k < 3; k++) bossProjectile(B, dT + k * G.wspeed * gap, LANES[dir > 0 ? k : 2 - k], lead - 0.85 + k * gap); G.safeLane = dir > 0 ? 0 : 2; wait += 1.2; }
  else if (kind === 'wall') { spawnObstacle('laser', dT, [safe !== 0, safe !== 1, safe !== 2], safe); G.safeLane = safe; }
  else if (kind === 'ring') { spawnObstacle('ring', G.d + (G.wspeed + 30) * lead + 6, [1, 1, 1], G.safeLane); wait = Math.max(wait, 1.1); jumpHint(); }
  else if (kind === 'bar') { spawnObstacle('bar', dT, [1, 1, 1], G.safeLane); wait = Math.max(wait, 1.1); jumpHint(); }
  else if (kind === 'holes') { if (safe === 1) { spawnObstacle('gap', dT, [1, 0, 0], safe); spawnObstacle('gap', dT, [0, 0, 1], safe); } else spawnObstacle('gap', dT, [safe !== 0, safe !== 1, safe !== 2], safe); G.safeLane = safe; }
  B.atk = wait;
}
function bossHit(n) {
  const B = G.boss; if (!B || B.st !== 'fight') return;
  B.hp = Math.max(0, B.hp - n); B.hitT = 1; B.beamT = 0.28; G.shake = Math.max(G.shake, 0.45);
  Sfx.bossHit(); pop('DIRECT HIT!', 'gold'); hudBump('boss');
  burst(bossRoot.position, _col.set(B.def.color).multiplyScalar(1.6), 30, 30, 0.8, 1.2);
  if (B.hp <= 0) { B.st = 'dying'; B.t = 0; clearHazards(true); clearObstacles(true); G.inv = 5; G.slowmo = 0.7; Sfx.bossDie(); document.body.classList.add('cine'); return; }
  if (!B.enraged && B.hp <= B.max / 2) { B.enraged = true; banner('ENRAGED!', B.def.name + ' STRIKES FASTER'); shockwave(B.def.color, 0.8); B.atk = Math.min(B.atk, 0.8); }
}
function bossDefeated() {
  const B = G.boss, def = B.def;
  const v = Math.round(60 * gemValueOf(G.stage) * G.multi * gemMul() * (B.rush ? 3 : 1));
  addGems(v, 'boss'); addXp(80); stat('bosses');
  const first = !S.bossWon.includes(def.id); if (first) S.bossWon.push(def.id);
  const prize = first ? grant(def.reward) : '';
  bossClear(); G.bossBeaten = true; G.inv = Math.max(G.inv, 2); G.grace = 99;
  banner('GUARDIAN DEFEATED!', '+' + fmt(v) + ' GEMS'); shockwave('#ffffff', 1); G.flash = Math.max(G.flash, 0.6);
  celebrate(def.name + ' DEFEATED', prize ? 'UNLOCKED: ' + prize : '+' + fmt(v) + ' GEMS', 'gold');
  G.mph = Math.max(G.mph, thrOf(G.stage));                              // the way is open: the tear starts on the next step
  checkGoals(false); saveSoon();
}
function bossUpdate(dt) {
  const B = G.boss; B.t += dt; B.hitT = Math.max(0, B.hitT - dt * 3); B.cast = Math.max(0, B.cast - dt * 1.6); B.beamT -= dt;
  if (B.st === 'intro') {
    B.dist = damp(B.dist, 74, 2.2, dt);
    if (B.t > 2.8) { B.st = 'fight'; B.t = 0; document.body.classList.remove('cine'); if (!S.bossWon.length) showHint('Grab the golden orbs to strike back!', 5000); }
    return;
  }
  if (B.st === 'dying') {
    B.dieT += dt;
    if (B.dieT > 0.12) { B.dieT = 0; _v3b.copy(bossRoot.position).add(_v3c.set(rnd(-9, 9), rnd(-7, 7), rnd(-5, 5))); burst(_v3b, _col.set(Math.random() < 0.5 ? B.def.color : '#ffffff').multiplyScalar(1.7), 22, 30, 0.8, 1.3); G.shake = Math.max(G.shake, 0.5); }
    if (B.t > 1.7) bossDefeated();
    return;
  }
  B.orbT -= dt;
  if (B.orbT <= 0) { spawnGem(G.d + G.wspeed * 1.9 + 8, LANES[rndi(0, 2)], 3, 0); B.orbT = rnd(2.5, 3.5) * (B.enraged ? 0.85 : 1); }
  B.atk -= dt; if (B.atk <= 0) bossAttack(B);
}
const _bf = mkFrame();
function bossRender(dt) {
  const B = G.boss; if (!B) return;
  const M = bossModels[B.def.id], dying = B.st === 'dying', k = dying ? Math.max(0, 1 - B.t / 1.7) : 1;
  surfFrame(G.d + B.dist, Math.sin(B.t * 0.5) * 0.25, 12.5 + Math.sin(B.t * 1.3) * 1.2, _bf);
  bossRoot.position.copy(_bf.pos);
  if (!REDUCED) bossRoot.position.x += (Math.random() - 0.5) * (B.hitT * 1.6 + (dying ? 1.5 : 0));
  bossRoot.quaternion.setFromRotationMatrix(_m4.makeBasis(_bf.right, _bf.up, _v3a.copy(_bf.fwd).negate()));
  if (dying) bossRoot.rotateZ(B.t * 2.5);
  bossRoot.scale.setScalar((1 + B.hitT * 0.1) * (0.25 + 0.75 * k));
  M.tick(G.time, B.cast, B.enraged ? 1 : 0);
  const f = frameAt(G.d + B.dist, _sf); arena.position.set(f.p.x, f.p.y, -B.dist); arena.quaternion.setFromUnitVectors(Z_AXIS, f.t);
  arena.children[0].rotation.z = G.time * 0.5; arena.children[1].rotation.z = -G.time * 0.35; arena.children[2].rotation.z = G.time * 0.22; arena.scale.setScalar(k);
  bossBeam.visible = B.beamT > 0;
  if (bossBeam.visible) {
    surf(G.d, G.theta, 1.3 + G.y, bossBeam.position); _v3b.copy(bossRoot.position).sub(bossBeam.position);
    const len = _v3b.length(); bossBeam.quaternion.setFromUnitVectors(Y_AXIS, _v3b.normalize()); bossBeam.scale.set(0.6 + Math.random(), len, 0.6 + Math.random());
  }
  skyMat.uniforms.uGain.value = damp(skyMat.uniforms.uGain.value, 0.6, 3, dt);
}
