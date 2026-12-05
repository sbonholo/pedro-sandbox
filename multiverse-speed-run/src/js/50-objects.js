/* ---------- spark particles (glow dots with a short life) ---------- */
const PMAX = 640;
const parts = (() => {
  const pos = new Float32Array(PMAX * 3), vel = new Float32Array(PMAX * 3), col = new Float32Array(PMAX * 3), data = new Float32Array(PMAX * 2);
  const life = new Float32Array(PMAX), max = new Float32Array(PMAX), size = new Float32Array(PMAX), drag = new Float32Array(PMAX), grav = new Float32Array(PMAX);
  const g = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3), aCol = new THREE.BufferAttribute(col, 3), aData = new THREE.BufferAttribute(data, 2);
  for (const a of [aPos, aCol, aData]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', aPos); g.setAttribute('aCol', aCol); g.setAttribute('aData', aData);
  const m = new THREE.ShaderMaterial({
    uniforms: { uPx: U_PX },
    vertexShader: `attribute vec3 aCol; attribute vec2 aData; uniform float uPx; varying vec3 vCol; varying float vA;
      void main(){ vCol = aCol; vA = aData.y; vec4 mv = viewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*mv; gl_PointSize = clamp(aData.x*uPx/max(-mv.z, 0.1), 0.0, 90.0); }`,
    fragmentShader: `varying vec3 vCol; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float a = (1.0 - smoothstep(0.05, 0.5, length(c)))*clamp(vA, 0.0, 1.0); gl_FragColor = vec4(clamp(vCol, 0.0, 6.0)*a*1.6, a); ${GLSL_OUT} }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Points(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; scene.add(mesh);
  return { pos, vel, col, data, life, max, size, drag, grav, aPos, aCol, aData, next: 0 };
})();
function spawnP(x, y, z, vx, vy, vz, color, lifeS, sizeU, dragK = 1.5, gravK = 0) {
  const i = parts.next; parts.next = (i + 1) % PMAX;
  parts.pos[i * 3] = x; parts.pos[i * 3 + 1] = y; parts.pos[i * 3 + 2] = z;
  parts.vel[i * 3] = vx; parts.vel[i * 3 + 1] = vy; parts.vel[i * 3 + 2] = vz;
  parts.col[i * 3] = color.r; parts.col[i * 3 + 1] = color.g; parts.col[i * 3 + 2] = color.b;
  parts.life[i] = lifeS; parts.max[i] = lifeS; parts.size[i] = sizeU; parts.drag[i] = dragK; parts.grav[i] = gravK;
}
function burst(p, color, n, speed, lifeS, sizeU, grav = 0) {
  for (let i = 0; i < n; i++) {
    const z = Math.random() * 2 - 1, a = Math.random() * TAU, r = Math.sqrt(1 - z * z), s = speed * (0.35 + Math.random() * 0.65);
    spawnP(p.x, p.y, p.z, r * Math.cos(a) * s, Math.abs(z) * s * 0.9 + s * 0.2, r * Math.sin(a) * s, color, lifeS * (0.5 + Math.random() * 0.5), sizeU * (0.6 + Math.random() * 0.8), 2.2, grav);
  }
}
function partsUpdate(dt, adv) {
  const { pos, vel, life, max, size, drag, grav, data } = parts;
  for (let i = 0; i < PMAX; i++) {
    if (life[i] <= 0) { data[i * 2] = 0; data[i * 2 + 1] = 0; continue; }
    life[i] -= dt;
    const k = Math.exp(-drag[i] * dt), o = i * 3;
    vel[o] *= k; vel[o + 1] = vel[o + 1] * k - grav[i] * dt; vel[o + 2] *= k;
    pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt + adv;   // the world scrolls past the runner
    const f = Math.max(life[i] / max[i], 0);
    data[i * 2] = size[i] * (0.4 + 0.6 * f); data[i * 2 + 1] = f;
  }
  parts.aPos.needsUpdate = true; parts.aCol.needsUpdate = true; parts.aData.needsUpdate = true;
}

/* ---------- gems ---------- */
const GEM_MAX = 110;
// type: 1 gem, 2 big gem, 3 charge orb (hurts a boss), 4 star shard. h = extra height: high ones need a jump.
const gems = { d: new Float64Array(GEM_MAX), th: new Float32Array(GEM_MAX), h: new Float32Array(GEM_MAX), type: new Uint8Array(GEM_MAX), spin: new Float32Array(GEM_MAX), next: 0, live: 0 };
const gemMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.46, 0).scale(1, 1.3, 1), makeCrystalMat({ gain: 1.2, alpha: 0.95 }), GEM_MAX);
gemMesh.frustumCulled = false; gemMesh.renderOrder = 0; gemMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
for (let i = 0; i < GEM_MAX; i++) { gemMesh.setMatrixAt(i, ZERO_M4); gemMesh.setColorAt(i, _col.set(0xffffff)); }
scene.add(gemMesh);
const gemColor = new THREE.Color(0x3dffc8), gemBigColor = new THREE.Color(0x6ab8ff), orbColor = new THREE.Color(3.4, 2.5, 0.6), shardColor = new THREE.Color(2.4, 2.2, 3.2);
function spawnGem(d, th, type = 1, h = 0) {
  for (let k = 0; k < GEM_MAX; k++) {
    const i = (gems.next + k) % GEM_MAX;
    if (gems.type[i] === 0) {
      gems.d[i] = d; gems.th[i] = clamp(th, -THETA_MAX, THETA_MAX); gems.h[i] = h; gems.type[i] = type; gems.spin[i] = Math.random() * TAU; gems.next = (i + 1) % GEM_MAX;
      gemMesh.setColorAt(i, type === 4 ? shardColor : type === 3 ? orbColor : type === 2 ? gemBigColor : gemColor); gemMesh.instanceColor.needsUpdate = true;
      return i;
    }
  }
  return -1;
}
function killGem(i) { gems.type[i] = 0; gemMesh.setMatrixAt(i, ZERO_M4); }
function clearGems() { for (let i = 0; i < GEM_MAX; i++) if (gems.type[i]) killGem(i); gemMesh.instanceMatrix.needsUpdate = true; }
const _gp = new THREE.Vector3(), _gs = new THREE.Vector3(), _ge = new THREE.Euler();
function gemsRender(dt) {
  for (let i = 0; i < GEM_MAX; i++) {
    const t = gems.type[i]; if (!t) continue;
    gems.spin[i] += dt * (t >= 3 ? 6 : 3.2);
    surf(gems.d[i], gems.th[i], 1.15 + gems.h[i] + Math.sin(G.time * 3 + i) * 0.14, _gp);
    _q.setFromEuler(_ge.set(gems.spin[i] * 0.35, gems.spin[i], 0));
    const s = t === 2 ? 2.5 : t === 3 ? 2.1 + Math.sin(G.time * 9 + i) * 0.25 : t === 4 ? 1.9 : 1.5; _gs.set(s, t === 4 ? s * 0.55 : s, s);
    gemMesh.setMatrixAt(i, _m4.compose(_gp, _q, _gs));
  }
  gemMesh.instanceMatrix.needsUpdate = true;
}

/* ---------- pickups: shield (blue bubble) and overdrive (gold star) ---------- */
const pickup = { type: 0, d: 0, th: 0 };   // 0 none, 1 shield, 2 overdrive
const mkHalo = (hex, scale) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: hex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(scale); return s; };
const shieldPick = new THREE.Group();
shieldPick.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), makeCrystalMat({ gain: 1.5, alpha: 0.62, tint: 0x4ab8ff })), mkHalo(0x4ab8ff, 4));
const boostPick = new THREE.Group();
boostPick.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0).scale(1, 1.5, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.35) })),
  new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.3, 0.3) })), mkHalo(0xffb52e, 5));
shieldPick.visible = false; boostPick.visible = false; scene.add(shieldPick, boostPick);
function pickupRender(dt) {
  shieldPick.visible = pickup.type === 1; boostPick.visible = pickup.type === 2;
  if (!pickup.type) return;
  const o = pickup.type === 1 ? shieldPick : boostPick;
  surf(pickup.d, pickup.th, 1.15 + Math.sin(G.time * 4) * 0.15, o.position);
  o.rotation.y += dt * 2.6; o.rotation.x = Math.sin(G.time * 2) * 0.3;
}

/* ---------- falling hazards ---------- */
const hazGlitchMat = new THREE.ShaderMaterial({
  uniforms: { uTime: U_TIME },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime; varying vec3 vP;
    void main(){ vec3 a = abs(vP); float med = max(max(min(a.x, a.y), min(a.y, a.z)), min(a.x, a.z));
      float edge = smoothstep(0.78, 0.9, med/0.95);
      float blk = step(0.5, fract(sin(dot(floor(vP*3.0 + vec3(0.0, uTime*2.0, 0.0)), vec3(12.9898, 78.233, 37.719)))*43758.5453));
      float fl = step(0.25, fract(uTime*6.0 + blk*0.37));
      vec3 col = mix(vec3(0.95, 0.08, 0.6)*(0.25 + 0.75*blk*fl), vec3(0.35, 1.7, 1.9), edge)*1.5;
      gl_FragColor = vec4(col, 1.0); ${GLSL_OUT} }`,
});
const hazPlasmaMat = new THREE.ShaderMaterial({
  uniforms: { uTime: U_TIME },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform float uTime; varying vec3 vN; varying vec3 vV;
    void main(){ float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.6); float p = 0.8 + 0.2*sin(uTime*14.0);
      vec3 col = mix(vec3(0.12, 0.02, 0.3), vec3(2.4, 2.0, 2.8), f)*p + vec3(0.5, 0.1, 0.9)*0.25;
      gl_FragColor = vec4(col, 1.0); ${GLSL_OUT} }`,
});
const HZ_TYPES = {
  drone: { r: 1.75, trail: [1.0, 0.5, 0.2], burst: '#ff8a3a', align: true, make() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0).scale(1.15, 0.62, 1.15), surfDetail(new THREE.MeshStandardMaterial({ color: 0x343a55, roughness: 0.35, metalness: 0.85, flatShading: true }), 'metal')));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 0.22, 0.18) })); eye.position.y = 0.5; g.add(eye);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.085, 6, 22), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.55, 0.15) })); ring.rotation.x = Math.PI / 2; g.add(ring);
    return g; } },
  asteroid: { r: 1.9, trail: [0.55, 0.6, 0.75], burst: '#c8c0d8', make() {
    return new THREE.Mesh(rockGeo(1.9, 1, 0.42).scale(1.3, 1.3, 1.3), surfDetail(new THREE.MeshStandardMaterial({ color: 0x8a8490, roughness: 1, flatShading: true, emissive: 0x8a1a0c, emissiveIntensity: 0.9 }), 'lava')); } },
  meteor: { r: 1.85, trail: [1.0, 0.42, 0.08], burst: '#ff7a1a', make() {
    return new THREE.Mesh(rockGeo(5.3, 1, 0.4).scale(1.25, 1.25, 1.25), surfDetail(new THREE.MeshStandardMaterial({ color: 0x2c140c, roughness: 1, flatShading: true, emissive: 0xff3a0a, emissiveIntensity: 0.5 }), 'lava')); } },
  shard: { r: 1.6, trail: [1.0, 0.2, 0.5], burst: '#ff4f9a', align: true, make() {
    return new THREE.Mesh(crystalGeo.clone().scale(1.15, 1.75, 1.15), makeCrystalMat({ gain: 1.6, alpha: 0.92, tint: 0xff2a6a })); } },
  cube: { r: 1.8, trail: [1.0, 0.3, 0.9], burst: '#ff4fc3', make() { return new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), hazGlitchMat); } },
  plasma: { r: 1.75, trail: [0.8, 0.7, 1.0], burst: '#d0b0ff', make() {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), hazPlasmaMat), mkHalo(0xb07aff, 6)); return g; } },
  icicle: { r: 1.6, trail: [0.6, 0.9, 1.0], burst: '#bff6ff', align: true, make() {
    return new THREE.Mesh(crystalGeo.clone().scale(1.0, 2.0, 1.0), makeCrystalMat({ gain: 1.5, alpha: 0.9, tint: 0xbfeaff })); } },
  fireball: { r: 1.75, trail: [1.0, 0.45, 0.05], burst: '#ff8a1a', make() {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.1, 0.15) })), mkHalo(0xff6a1a, 6.5)); return g; } },
  block: { r: 1.85, trail: [1.0, 0.85, 0.5], burst: '#e0c890', make() {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), surfDetail(new THREE.MeshStandardMaterial({ color: 0xb89a6a, roughness: 0.95, flatShading: true }), 'stone')));
    const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.6, 2.9) });
    for (const [x, y, z, ry, rx] of [[0, 0, 1.02, 0, 0], [0, 0, -1.02, 0, 0], [1.02, 0, 0, Math.PI / 2, 0], [-1.02, 0, 0, Math.PI / 2, 0], [0, 1.02, 0, 0, Math.PI / 2]]) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 4, 4), gm); t.position.set(x, y, z); t.rotation.set(rx, ry, Math.PI / 4); g.add(t); }
    return g; } },
  voidorb: { r: 1.75, trail: [0.7, 0.3, 1.0], burst: '#b07aff', make() {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 12), new THREE.MeshBasicMaterial({ color: 0x050008 })), mkHalo(0x8a3cff, 7));
    const t = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.06, 6, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.9, 3.0) })); t.rotation.x = 1.2; g.add(t); return g; } },
  spear: { r: 1.5, trail: [1.0, 0.95, 0.6], burst: '#fff0a0', align: true, make() {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0).scale(1, 4.2, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.6, 1.2) })), mkHalo(0xffe98a, 6)); return g; } },
};
const trailGeo = new THREE.ConeGeometry(1.25, 11, 10, 1, true).translate(0, 5.5, 0);
const trailMats = {};
for (const k in HZ_TYPES) {
  trailMats[k] = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(...HZ_TYPES[k].trail) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv; void main(){ float a = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.8); gl_FragColor = vec4(uColor*a*2.2, a); ${GLSL_OUT} }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
}
// a red warning beam from each falling hazard down to the spot where it will land
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).translate(0, 0.5, 0);
const beamMat = new THREE.ShaderMaterial({
  uniforms: { uTime: U_TIME },
  vertexShader: `varying float vY; void main(){ vY = position.y*length(modelMatrix[1].xyz); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime; varying float vY; void main(){ float y = clamp(vY, 0.0, 400.0); float a = (0.2 + 0.55*exp(-y*0.16))*(0.8 + 0.2*sin(uTime*18.0 - y*0.6)); gl_FragColor = vec4(vec3(2.4, 0.1, 0.06)*a, a); ${GLSL_OUT} }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
});
const HZ_MAX = 16;
const hazards = [];
for (let i = 0; i < HZ_MAX; i++) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.visible = false; beam.renderOrder = 3; scene.add(beam);
  const trail = new THREE.Mesh(trailGeo, trailMats.drone); trail.renderOrder = 3; group.add(trail);
  hazards.push({ active: false, type: 'drone', d: 0, th: 0, t: 0, fallT: 1.3, landed: false, age: 0, r: 1.2, offUp: 70, offF: 40, offL: 0,
    spin: new THREE.Vector3(), hitDone: false, passDone: false, group, trail, beam, models: {}, model: null });
}
function spawnHazard(type, d, th, fallT, big = false) {
  const h = hazards.find((x) => !x.active);
  if (!h) return null;
  const T = HZ_TYPES[type];
  h.active = true; h.type = type; h.d = d; h.th = th; h.t = 0; h.fallT = fallT; h.landed = false; h.age = 0; h.r = T.r * (big ? 1.95 : 1); h.big = big; h.hitDone = false; h.passDone = false;
  h.offUp = 64 + Math.random() * 26; h.offF = 26 + Math.random() * 34; h.offL = (Math.random() - 0.5) * 44;
  h.spin.set(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3));
  if (!h.models[type]) { h.models[type] = T.make(); h.group.add(h.models[type]); }
  for (const k in h.models) h.models[k].visible = k === type;
  h.model = h.models[type]; h.model.rotation.set(0, 0, 0); h.model.scale.setScalar(big ? 3.0 : 1.45); h.trail.scale.x = h.trail.scale.z = big ? 2.1 : 1;
  h.trail.material = trailMats[type]; h.trail.visible = true;
  h.group.visible = true;
  return h;
}
function killHazard(h) { h.active = false; h.group.visible = false; h.beam.visible = false; }
function clearHazards(pop) {
  for (const h of hazards) if (h.active) { if (pop) burst(h.group.position, _col.set(HZ_TYPES[h.type].burst), 10, 14, 0.5, 0.5); killHazard(h); }
}
const _hzf = mkFrame(), _hzo = new THREE.Vector3();
function hazardsRender(dt) {
  let n = 0;
  const marks = tubeU.uMarks.value;
  for (const h of hazards) {
    if (!h.active) continue;
    const T = HZ_TYPES[h.type], u = h.landed ? 1 : clamp(h.t / h.fallT, 0, 1), k = 1 - u * u;
    surfFrame(h.d, h.th, h.r * 0.45, _hzf);
    _hzo.set(0, 0, 0).addScaledVector(_hzf.up, h.offUp * k).addScaledVector(_hzf.fwd, h.offF * k).addScaledVector(_hzf.right, h.offL * k);
    h.group.position.copy(_hzf.pos).add(_hzo);
    if (!h.landed) {
      h.model.rotation.x += h.spin.x * dt; h.model.rotation.y += h.spin.y * dt; h.model.rotation.z += h.spin.z * dt;
      h.trail.visible = true;
      const len = _hzo.length();
      h.trail.quaternion.setFromUnitVectors(Y_AXIS, _hzo.normalize());
      h.beam.visible = len > 1.5;
      h.beam.position.copy(_hzf.pos).addScaledVector(_hzf.up, -h.r * 0.45);
      h.beam.quaternion.copy(h.trail.quaternion);
      h.beam.scale.set(h.r * 0.5, len, h.r * 0.5);
      h.trail.scale.y = 0.6 + u * 1.2;
    } else {
      h.trail.visible = false; h.beam.visible = false;
      if (T.align) { h.model.quaternion.setFromRotationMatrix(_m4.makeBasis(_hzf.right, _hzf.up, _v3a.copy(_hzf.fwd).negate())); if (h.type === 'drone') h.model.rotateY(G.time * 2); }
      else h.model.rotation.y += dt * 0.6;
    }
    const dd = h.d - G.d;
    if (n < MARKS && dd > -4 && dd < 420) { marks[n++].set(dd, h.th, h.r * 1.12, h.landed ? 1 + Math.min(h.age, 1) : u); }
  }
  return n;
}
