/* ---------- lightning that crackles around the runner (colour comes from the locker) ---------- */
const BOLT_MAX = 16, BOLT_SEG = 7;
const boltU = { uColor: { value: boltColor }, uGain: { value: 1 } };
const bolts = (() => {
  const nv = BOLT_MAX * (BOLT_SEG + 1) * 2, pos = new Float32Array(nv * 3), al = new Float32Array(nv), idx = [];
  for (let b = 0; b < BOLT_MAX; b++) for (let i = 0; i < BOLT_SEG; i++) { const o = (b * (BOLT_SEG + 1) + i) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3), aAl = new THREE.BufferAttribute(al, 1);
  aPos.setUsage(THREE.DynamicDrawUsage); aAl.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', aPos); g.setAttribute('aAlpha', aAl); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: boltU,
    vertexShader: `attribute float aAlpha; varying float vA; void main(){ vA = aAlpha; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uGain; varying float vA; void main(){ float a = clamp(vA, 0.0, 1.0); gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.35)*a*uGain*2.2, a); ${GLSL_OUT} }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; hero.root.add(mesh);
  return { mesh, pos, al, aPos, aAl, t: 0, n: 0 };
})();
const _b0 = new THREE.Vector3(), _b1 = new THREE.Vector3(), _bp = new THREE.Vector3(), _bq = new THREE.Vector3(), _bs = new THREE.Vector3(), _bcam = new THREE.Vector3(), _bj = new THREE.Vector3();
function boltsRegen(n, power) {
  const { pos, al } = bolts;
  hero.root.updateMatrixWorld(); _bcam.copy(camera.position); hero.root.worldToLocal(_bcam);
  for (let b = 0; b < BOLT_MAX; b++) {
    const base = b * (BOLT_SEG + 1) * 2;
    if (b >= n) { for (let i = 0; i <= BOLT_SEG; i++) { al[base + i * 2] = 0; al[base + i * 2 + 1] = 0; } continue; }
    const kind = b % 3;
    if (kind === 0) { _b0.set(rnd(-0.3, 0.3), 0.06, 0.15); _b1.set(rnd(-1.5, 1.5), 0.05, rnd(1.2, 2.0 + 2.2 * power)); }                 // crawls along the glass
    else if (kind === 1) {                                                                                                               // arcs off the body
      _b0.set(rnd(-0.4, 0.4), rnd(0.4, 1.9), rnd(-0.2, 0.2));
      const z = Math.random() * 2 - 1, a = Math.random() * TAU, r = Math.sqrt(1 - z * z), len = 0.6 + Math.random() * 1.3 * (0.5 + power);
      _b1.set(_b0.x + r * Math.cos(a) * len, _b0.y + Math.abs(z) * len * 0.8, _b0.z + Math.abs(r * Math.sin(a)) * len);
    } else { _b0.set((b % 2 ? 1 : -1) * 0.5, 1.5, 0.1); _b1.set(_b0.x + (b % 2 ? 1 : -1) * rnd(0.1, 0.9), _b0.y + rnd(-0.4, 0.8), 1.4 + Math.random() * 2.6 * power); }   // streams back
    const len = _b0.distanceTo(_b1), jag = 0.15 * len, w0 = (0.022 + Math.random() * 0.03) * (1 + power * 0.8), flick = 0.55 + Math.random() * 0.45;
    _bj.set(0, 0, 0);
    for (let i = 0; i <= BOLT_SEG; i++) {
      const t = i / BOLT_SEG, env = Math.sin(t * Math.PI);
      if (i > 0 && i < BOLT_SEG) _bj.set((Math.random() - 0.5) * jag * env * 2, (Math.random() - 0.5) * jag * env * 2 * (kind === 0 ? 0.15 : 1), (Math.random() - 0.5) * jag * env);
      else _bj.set(0, 0, 0);
      _bp.copy(_b0).lerp(_b1, t).add(_bj); if (kind === 0) _bp.y = Math.max(_bp.y, 0.04);
      _bq.copy(_b1).sub(_b0).normalize();
      _bs.copy(_bcam).sub(_bp).cross(_bq).normalize().multiplyScalar(w0 * (0.35 + 0.65 * env));
      const o = (base + i * 2) * 3;
      pos[o] = _bp.x - _bs.x; pos[o + 1] = _bp.y - _bs.y; pos[o + 2] = _bp.z - _bs.z;
      pos[o + 3] = _bp.x + _bs.x; pos[o + 4] = _bp.y + _bs.y; pos[o + 5] = _bp.z + _bs.z;
      const a = flick * (1 - t * 0.9); al[base + i * 2] = a; al[base + i * 2 + 1] = a;
    }
  }
  bolts.aPos.needsUpdate = true; bolts.aAl.needsUpdate = true;
}
// power 0..1.6: how wild the lightning is (speed, acceleration, Blitz and Overdrive all push it up)
function boltsUpdate(dt, power) {
  bolts.mesh.visible = !QS.has('nofx');
  bolts.t -= dt;
  if (bolts.t > 0) return;
  bolts.t = 0.04 + Math.random() * 0.05 + (qLevel === 'fast' ? 0.04 : 0);
  const cap = (qLevel === 'fast' ? 7 : qLevel === 'medium' ? 11 : BOLT_MAX), storm = S.eq.aura === 'storm' ? 1.7 : 1;
  const n = Math.min(cap, Math.round((1.5 + clamp(power, 0, 1.6) * 6.5) * storm));
  boltU.uGain.value = 0.5 + clamp(power, 0, 1.6) * 0.45;
  boltsRegen(n, clamp(power, 0, 1.6));
}

/* ---------- shock rings: sonic booms around the tube, and small rings on the glass ---------- */
const RINGS = 6;
const rings = [];
for (let i = 0; i < RINGS; i++) {
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; scene.add(mesh);
  rings.push({ mesh, t: 0, dur: 1, r0: 1, r1: 10, ground: false, d: 0, th: 0, on: false });
}
function shockRing(ground, color, r0, r1, dur, d = G.d, th = G.theta) {
  let r = rings.find((x) => !x.on); if (!r) r = rings[0];
  r.on = true; r.t = 0; r.dur = dur; r.r0 = r0; r.r1 = r1; r.ground = ground; r.d = d; r.th = th;
  r.mesh.material.color.copy(color); r.mesh.visible = true;
}
function ringsUpdate(dt) {
  for (const r of rings) {
    if (!r.on) continue;
    r.t += dt; const k = r.t / r.dur;
    if (k >= 1) { r.on = false; r.mesh.visible = false; continue; }
    const e = 1 - (1 - k) * (1 - k);
    if (r.ground) {
      surfFrame(r.d, r.th, 0.08, _rf); r.mesh.position.copy(_rf.pos);
      r.mesh.quaternion.setFromRotationMatrix(_m4.makeBasis(_rf.right, _rf.fwd, _rf.up));
    } else {
      const f = frameAt(r.d, _sf); r.mesh.position.set(f.p.x, f.p.y, -(r.d - G.d)); r.mesh.quaternion.setFromUnitVectors(Z_AXIS, f.t);
    }
    r.mesh.scale.setScalar(lerp(r.r0, r.r1, e)); r.mesh.material.opacity = (1 - k) * (1 - k) * 0.9;
  }
}
// A full shockwave: a ring racing out around the tube, a ripple across the screen and a camera kick.
function shockwave(color, power = 1) {
  _col2.set(color).multiplyScalar(1.6);
  shockRing(false, _col2, R + 1, 55 + power * 35, 0.75 + power * 0.25, G.d + 2);
  if (power > 0.7) shockRing(false, _col2, R + 1, 30 + power * 20, 0.5, G.d + 2);
  G.shock = Math.max(G.shock, Math.min(power, 1)); G.shake = Math.max(G.shake, 0.3 + power * 0.5);
}

/* ---------- the cone of pressure that forms ahead of the runner at extreme speed ---------- */
const coneU = { uTime: U_TIME, uPow: { value: 0 }, uColor: { value: new THREE.Color(0xffffff) } };
const sonicCone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 6.5, 24, 1, true).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: coneU,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime; uniform float uPow; uniform vec3 uColor; varying vec2 vUv;
    void main(){ float y = clamp(vUv.y, 0.0, 1.0); float st = 0.5 + 0.5*sin(vUv.x*88.0 + sin(y*9.0 - uTime*14.0)*1.5);
      float a = y*y*y*(1.0 - smoothstep(0.9, 1.0, y))*(0.2 + 0.8*st*st)*uPow*0.4;
      gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.5)*a*1.6, a); ${GLSL_OUT} }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
}));
sonicCone.position.set(0, 1.05, -1.6); sonicCone.frustumCulled = false; sonicCone.renderOrder = 5; hero.root.add(sonicCone);

/* ---------- extra particles from the equipped trail and aura ---------- */
let fxAcc = 0, novaT = 0;
const _fxp = new THREE.Vector3();
function lockerFx(dt, spN) {
  if (QS.has('nofx') || !hero.root.visible) return;
  const tr = S.eq.trail, au = S.eq.aura, scale = qLevel === 'fast' ? 0.5 : 1;
  fxAcc += dt * 60 * scale;
  while (fxAcc >= 1) {
    fxAcc -= 1;
    if (tr === 'sparks' && Math.random() < 0.55) {
      surf(G.d - Math.random() * 0.6, G.theta + (Math.random() - 0.5) * 0.2, 0.3 + Math.random() * 1.4 + G.y, _fxp);
      _col.copy(trailColor).multiplyScalar(1.2 + Math.random());
      spawnP(_fxp.x, _fxp.y, _fxp.z, (Math.random() - 0.5) * 9, Math.random() * 7, -G.wspeed * (0.1 + Math.random() * 0.3), _col, 0.35 + Math.random() * 0.4, 0.09 + Math.random() * 0.1, 1.4, 14);
    } else if (tr === 'stardust' && Math.random() < 0.3) {
      surf(G.d - Math.random() * 1.5, G.theta + (Math.random() - 0.5) * 0.34, 0.2 + Math.random() * 2.2 + G.y, _fxp);
      _col.setHSL(0.55 + Math.random() * 0.3, 0.5, 0.85).multiplyScalar(1.6);
      spawnP(_fxp.x, _fxp.y, _fxp.z, (Math.random() - 0.5) * 1.5, (Math.random() - 0.3) * 1.5, -G.wspeed * 0.55, _col, 0.9 + Math.random() * 0.7, 0.1 + Math.random() * 0.16, 0.5, 0);
    }
    if (au === 'flame' && Math.random() < 0.5) {
      surf(G.d + (Math.random() - 0.5) * 0.5, G.theta + (Math.random() - 0.5) * 0.14, 0.1 + Math.random() * 1.2 + G.y, _fxp);
      _col.copy(auraColor).lerp(_col2.set(0xffa040), 0.5).multiplyScalar(0.9 + Math.random() * 0.8);
      spawnP(_fxp.x, _fxp.y, _fxp.z, (Math.random() - 0.5) * 1.2, 3 + Math.random() * 4, -G.wspeed * 0.25, _col, 0.3 + Math.random() * 0.3, 0.16 + Math.random() * 0.16, 1.0, -6);
    }
  }
  if (au === 'nova') { novaT -= dt; if (novaT <= 0) { novaT = 0.85 - spN * 0.35; _col2.copy(auraColor).multiplyScalar(1.3); shockRing(true, _col2, 0.6, 3.6 + spN * 1.5, 0.6); } }
}
