/* ---------- track obstacles: things that stand on (or rush along) the tube ----------
   rock   floating asteroid in a lane                  -> change lane
   laser  laser wall with one open lane; the gap shifts, then locks   -> run through the gap
   bar    spinning energy barrier across every lane    -> jump
   ring   energy ring that rushes toward the runner    -> jump
   spin   giant spinner whose arms sweep the lanes     -> stay clear of the arm
   trap   electric pads that switch on and off         -> change lane, jump, or time it
   gap    floor panels that crack and fall away        -> change lane or jump
   (the eighth kind, the giant meteor, is a falling hazard: see spawnHazard(..., big)) */
const OB_MAX = 10, LANE_W = (LANES[1] - LANES[0]) * R;            // lane spacing in tube units
const OB = {
  rock:  { depth: 1.5, low: 0, color: '#c8c0d8' },
  laser: { depth: 0.75, low: 0, color: '#ff3b4a' },
  bar:   { depth: 0.95, low: 1.1, color: '#35e8ff' },
  ring:  { depth: 0.95, low: 1.0, color: '#ff4fc3' },
  spin:  { depth: 1.1, low: 0, color: '#ffb52e' },
  trap:  { depth: 1.5, low: 0.9, color: '#ffe45a' },
  gap:   { depth: 4.2, low: 0.28, color: '#ff7a1a' },
};
const hdr = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });
const metalMat = surfDetail(new THREE.MeshStandardMaterial({ color: 0x2a3050, roughness: 0.4, metalness: 0.85, flatShading: true }), 'metal');
const obMats = {
  rock: surfDetail(new THREE.MeshStandardMaterial({ color: 0x77708a, roughness: 1, flatShading: true, emissive: 0x8a1c10, emissiveIntensity: 0.9 }), 'lava'),
  red: hdr(3.0, 0.2, 0.25), amber: hdr(3.0, 1.5, 0.2), cyan: hdr(0.3, 1.9, 2.3), pink: hdr(3.0, 0.5, 2.2), gold: hdr(3.0, 2.2, 0.5), white: hdr(1.3, 1.5, 1.7),
};
// a see-through curtain of light with stripes that scroll; used by laser walls, traps and barriers
const curtainMat = (r, g, b, speed) => new THREE.ShaderMaterial({
  uniforms: { uTime: U_TIME, uColor: { value: new THREE.Color(r, g, b) }, uSpeed: { value: speed } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime; uniform float uSpeed; uniform vec3 uColor; varying vec2 vUv;
    void main(){ float st = 0.55 + 0.45*sin(vUv.y*46.0 - uTime*uSpeed); float ed = max(smoothstep(0.42, 0.5, abs(vUv.x - 0.5)), smoothstep(0.4, 0.5, abs(vUv.y - 0.5)));
      float fl = 0.85 + 0.15*sin(uTime*37.0); float a = clamp((0.5 + 0.35*st + ed*0.6)*fl, 0.0, 1.0);
      gl_FragColor = vec4(uColor*a*2.4, a); ${GLSL_OUT} }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
});
const curtains = { red: curtainMat(1.0, 0.1, 0.12, 9), amber: curtainMat(1.0, 0.55, 0.08, 16), volt: curtainMat(1.0, 0.9, 0.3, 30) };

const obs = [];
for (let i = 0; i < OB_MAX; i++) obs.push({ on: false, kind: 'rock', d: 0, pd: 0, th: 0, lanes: [false, false, false], open: 1, safe: 1, vd: 0, t: 0, phase: 0, spinV: 0.7, lockD: 60, locked: false,
  hit: false, done: false, hole: -1, opened: false, grow: 0, models: {} });
const holeSlots = [null, null, null];

const OB_MAKE = {
  rock(o) {
    const g = new THREE.Group(), parts = [];
    for (let l = 0; l < 3; l++) { const m = new THREE.Mesh(rockGeo(7.7 + l * 3.1, 1, 0.4), obMats.rock); m.scale.setScalar(1.75); g.add(m); parts.push(m); }
    return { g, parts };
  },
  laser(o) {
    const g = new THREE.Group(), panels = [], posts = [];
    for (let l = 0; l < 3; l++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W * 0.96, 3.6), curtains.amber); m.renderOrder = 3; g.add(m); panels.push(m); }
    for (let k = 0; k < 4; k++) { const p = new THREE.Group(); p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.7, 6).translate(0, 1.85, 0), metalMat)); const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), obMats.amber); cap.position.y = 3.9; p.add(cap); p.userData.cap = cap; g.add(p); posts.push(p); }
    return { g, panels, posts };
  },
  bar(o) {
    const g = new THREE.Group(), segs = [];
    for (let l = 0; l < 3; l++) {
      const s = new THREE.Group(), core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, LANE_W * 1.02, 8).rotateZ(Math.PI / 2), obMats.white); s.add(core);
      for (let f = 0; f < 3; f++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(LANE_W * 0.9, 0.9, 0.07).translate(0, 0.45, 0), obMats.cyan); fin.rotation.x = (f / 3) * TAU; s.add(fin); }
      g.add(s); segs.push(s);
    }
    const posts = [];
    for (let k = 0; k < 2; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 0.5).translate(0, 0.75, 0), metalMat); g.add(p); posts.push(p); }
    return { g, segs, posts };
  },
  ring(o) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(R + 0.55, 0.17, 8, 56), obMats.pink), new THREE.Mesh(new THREE.TorusGeometry(R + 0.55, 0.42, 6, 56), new THREE.MeshBasicMaterial({ color: 0xff4fc3, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
    return { g };
  },
  spin(o) {
    const g = new THREE.Group(), hub = new THREE.Group(), arms = [];
    hub.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), metalMat));
    const eye = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 6, 24), obMats.gold); hub.add(eye);
    for (let a = 0; a < 3; a++) {
      const arm = new THREE.Group();
      arm.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 9.6, 0.8).translate(0, -4.8, 0), metalMat));
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 9.2, 1.0).translate(0, -4.9, 0), obMats.gold); arm.add(edge);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), obMats.red); tip.position.y = -9.6; arm.add(tip);
      hub.add(arm); arms.push(arm);
    }
    g.add(hub);
    return { g, hub, arms };
  },
  trap(o) {
    const g = new THREE.Group(), pads = [];
    for (let l = 0; l < 3; l++) {
      const p = new THREE.Group();
      p.add(new THREE.Mesh(new THREE.BoxGeometry(LANE_W * 0.86, 0.14, 3.0), metalMat));
      for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.0, 6).translate(0, 0.5, 0), metalMat); c.position.x = sx * LANE_W * 0.4; p.add(c); const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), obMats.gold); b.position.set(sx * LANE_W * 0.4, 1.08, 0); p.add(b); }
      const arc = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W * 0.8, 1.0).translate(0, 0.6, 0), curtains.volt); arc.renderOrder = 3; p.add(arc); p.userData.arc = arc;
      const arc2 = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W * 0.8, 3.0).rotateX(-Math.PI / 2).translate(0, 0.16, 0), curtains.volt); arc2.renderOrder = 3; p.add(arc2); p.userData.arc2 = arc2;
      g.add(p); pads.push(p);
    }
    return { g, pads };
  },
  gap() { return { g: new THREE.Group() }; },
};

function spawnObstacle(kind, d, lanes, safe) {
  const o = obs.find((x) => !x.on);
  if (!o) return null;
  if (kind === 'gap') { const slot = holeSlots.findIndex((h) => !h); if (slot < 0) return null; o.hole = slot; holeSlots[slot] = o; } else o.hole = -1;
  o.on = true; o.kind = kind; o.d = d; o.pd = d - G.d; o.t = 0; o.hit = false; o.done = false; o.locked = false; o.opened = false; o.grow = 0; o.vd = 0;
  o.lanes[0] = !!lanes[0]; o.lanes[1] = !!lanes[1]; o.lanes[2] = !!lanes[2]; o.safe = safe; o.open = (safe + 1 + rndi(0, 1)) % 3;
  o.phase = Math.random() * TAU; o.spinV = (Math.random() < 0.5 ? -1 : 1) * rnd(0.55, 0.8); o.lockD = G.wspeed * 1.3 + 8;
  if (kind === 'ring') o.vd = -30;
  if (!o.models[kind]) { o.models[kind] = OB_MAKE[kind](o); scene.add(o.models[kind].g); }
  for (const k in o.models) o.models[k].g.visible = k === kind;
  return o;
}
function killObstacle(o) {
  o.on = false; for (const k in o.models) o.models[k].g.visible = false;
  if (o.hole >= 0) { holeSlots[o.hole] = null; tubeU.uHoles.value[o.hole].set(0, 0, 0, 0); o.hole = -1; }
}
function clearObstacles(pop) {
  for (const o of obs) if (o.on) { if (pop && o.kind !== 'gap') { surf(o.d, LANES[o.safe === 1 ? 0 : 1], 1.2, _v3b); burst(_v3b, _col.set(OB[o.kind].color), 10, 14, 0.5, 0.5); } killObstacle(o); }
}
// Where a spinner arm is right now: sideways position on the tube, or null if no arm is sweeping the top.
function spinArmAt(o) {
  let best = null;
  for (let a = 0; a < 3; a++) {
    let ph = (o.phase + o.t * o.spinV + (a * TAU) / 3) % TAU; if (ph > Math.PI) ph -= TAU; if (ph < -Math.PI) ph += TAU;
    if (Math.abs(ph) < 0.72) { const x = 7.6 * Math.tan(ph); if (best === null || Math.abs(x) < Math.abs(best)) best = x; }
  }
  return best;
}
// Is the runner inside this obstacle right now? (called only while passing it)
function obstacleBlocks(o) {
  const K = OB[o.kind], lat = G.theta * R;
  switch (o.kind) {
    case 'rock': for (let l = 0; l < 3; l++) if (o.lanes[l] && Math.abs(lat - LANES[l] * R) < 1.85) return true; return false;
    case 'laser': { const openLat = LANES[o.open] * R; return Math.abs(lat - openLat) > LANE_W * 0.5 - 0.3; }
    case 'bar': case 'ring': return G.y < K.low;
    case 'spin': { const x = spinArmAt(o); return x !== null && Math.abs(x - lat) < 1.55; }
    case 'trap': if (G.y >= K.low || !trapOn(o)) return false; for (let l = 0; l < 3; l++) if (o.lanes[l] && Math.abs(lat - LANES[l] * R) < 1.75) return true; return false;
    case 'gap': if (G.y >= K.low || !o.opened) return false; for (let l = 0; l < 3; l++) if (o.lanes[l] && Math.abs(lat - LANES[l] * R) < 1.5) return true; return false;
  }
  return false;
}
const trapOn = (o) => ((o.t + o.phase) % 2.0) < 1.15;

const _of = mkFrame();
function placeOn(obj, d, th, h, flat) {
  surfFrame(d, th, h, _of); obj.position.copy(_of.pos);
  obj.quaternion.setFromRotationMatrix(_m4.makeBasis(_of.right, _of.up, _v3a.copy(_of.fwd).negate()));
}
function obstaclesRender(dt, marks, n) {
  const holes = tubeU.uHoles.value;
  for (const o of obs) {
    if (!o.on) continue;
    o.grow = Math.min(1, o.grow + dt * 3.5);
    const M = o.models[o.kind], dd = o.d - G.d, gs = 0.2 + 0.8 * o.grow * (2 - o.grow);
    switch (o.kind) {
      case 'rock':
        for (let l = 0; l < 3; l++) {
          const m = M.parts[l]; m.visible = o.lanes[l]; if (!m.visible) continue;
          surf(o.d, LANES[l], 1.75 + Math.sin(G.time * 2.2 + l * 2 + o.phase) * 0.25, m.position); m.rotation.x += dt * 0.5; m.rotation.y += dt * 0.7; m.scale.setScalar(1.75 * gs);
          if (n < MARKS && dd > -4) marks[n++].set(dd, LANES[l], 1.9, 2);
        }
        break;
      case 'laser': {
        const mat = o.locked ? curtains.red : curtains.amber, capMat = o.locked ? obMats.red : obMats.amber;
        for (let l = 0; l < 3; l++) { const m = M.panels[l]; m.visible = l !== o.open; m.material = mat; placeOn(m, o.d, LANES[l], 1.85); m.scale.set(1, gs, 1); }
        for (let k = 0; k < 4; k++) { const p = M.posts[k]; placeOn(p, o.d, (k - 1.5) * (LANES[1] - LANES[0]), 0); p.userData.cap.material = capMat; p.scale.set(1, gs, 1); }
        break;
      }
      case 'bar':
        for (let l = 0; l < 3; l++) { const s = M.segs[l]; placeOn(s, o.d, LANES[l], 0.62); s.rotateX(G.time * 9 + l); s.scale.setScalar(gs); }
        for (let k = 0; k < 2; k++) placeOn(M.posts[k], o.d, (k ? 1 : -1) * 1.02, 0);
        break;
      case 'ring': { const f = frameAt(o.d, _sf); M.g.position.set(f.p.x, f.p.y, -dd); M.g.quaternion.setFromUnitVectors(Z_AXIS, f.t); M.g.rotateZ(G.time * 3); M.g.scale.setScalar(1 + 0.03 * Math.sin(G.time * 20)); break; }
      case 'spin': {
        placeOn(M.hub, o.d, 0, 7.6); M.hub.scale.setScalar(gs);
        for (let a = 0; a < 3; a++) M.arms[a].rotation.z = o.phase + o.t * o.spinV + (a * TAU) / 3;
        const x = spinArmAt(o);
        if (x !== null && n < MARKS && dd > -4 && Math.abs(x / R) < 1.0) marks[n++].set(dd, x / R, 1.5, 2);
        break;
      }
      case 'trap': {
        const onNow = trapOn(o), soon = !onNow && ((o.t + o.phase) % 2.0) > 1.75;
        for (let l = 0; l < 3; l++) {
          const p = M.pads[l]; p.visible = o.lanes[l]; if (!p.visible) continue;
          placeOn(p, o.d, LANES[l], 0.08); p.userData.arc.visible = onNow || (soon && Math.floor(G.time * 20) % 2 === 0); p.userData.arc2.visible = onNow;
        }
        break;
      }
      case 'gap': {
        let lo = 3, hi = -1; for (let l = 0; l < 3; l++) if (o.lanes[l]) { lo = Math.min(lo, l); hi = Math.max(hi, l); }
        const th = (LANES[lo] + LANES[hi]) / 2, w = o.opened ? 1 : clamp(0.25 + (1 - dd / 260) * 0.7, 0.2, 0.98);
        // two lanes side by side are drawn as one wide hole (the +2 tells the shader to widen it)
        holes[o.hole].set(dd, th, 4.6, w + (hi > lo ? 2 : 0));
        break;
      }
    }
  }
  return n;
}
