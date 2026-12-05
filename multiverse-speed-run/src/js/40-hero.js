/* ---------- the runner: an original blocky speedster with a visor helmet, fin and scarf ---------- */
const hero = { root: new THREE.Group(), body: new THREE.Group(), mats: {}, cv: {}, tex: [], parts: {}, skin: SKINS[0], phase: 0, hue: 0, scarf: [] };
scene.add(hero.root); hero.root.add(hero.body); hero.root.scale.setScalar(1.25);

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; hero.tex.push(t); return t; }
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function drawEmblem(g, cx, cy, s, kind, color) {
  g.save(); g.translate(cx, cy); g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'comet') {
    g.beginPath(); g.arc(s * 0.3, -s * 0.3, s * 0.36, 0, TAU); g.fill();
    g.lineWidth = s * 0.15;
    for (let i = -1; i <= 1; i++) {
      const ox = i * s * 0.2, oy = i * s * 0.2, len = i === 0 ? s * 0.95 : s * 0.6;
      g.beginPath(); g.moveTo(ox - s * 0.02, oy + s * 0.02); g.lineTo(ox - s * 0.02 - len * 0.707, oy + s * 0.02 + len * 0.707); g.stroke();
    }
  } else if (kind === 'star') {
    g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, r = i % 2 ? s * 0.3 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill();
  } else if (kind === 'rings') {
    g.lineWidth = s * 0.13; g.beginPath(); g.ellipse(0, 0, s * 0.98, s * 0.4, -0.5, 0, TAU); g.stroke();
    g.beginPath(); g.arc(0, 0, s * 0.36, 0, TAU); g.fill();
  } else if (kind === 'diamond') {
    g.lineWidth = s * 0.15; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.72, 0); g.lineTo(0, s); g.lineTo(-s * 0.72, 0); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(0, -s * 0.42); g.lineTo(s * 0.3, 0); g.lineTo(0, s * 0.42); g.lineTo(-s * 0.3, 0); g.closePath(); g.fill();
  } else if (kind === 'spiral') {
    g.lineWidth = s * 0.14; g.beginPath();
    for (let a = 0; a <= TAU * 2.4; a += 0.15) { const r = s * 0.1 + (s * 0.36 * a) / TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.stroke();
  } else {
    g.lineWidth = s * 0.15; g.beginPath(); g.moveTo(0, -s * 0.95); g.lineTo(s * 0.86, s * 0.6); g.lineTo(-s * 0.86, s * 0.6); g.closePath(); g.stroke();
    g.beginPath(); g.arc(0, s * 0.1, s * 0.2, 0, TAU); g.fill();
  }
  g.restore();
}
function drawTorso(g, sk, front, em) {
  const w = 256, h = 256, suit = sk.rainbow ? '#ffffff' : sk.suit;
  g.clearRect(0, 0, w, h);
  g.fillStyle = em ? '#000' : suit; g.fillRect(0, 0, w, h);
  if (!em) {
    g.fillStyle = sk.suit2;
    if (front) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(72, 0); g.lineTo(34, 150); g.lineTo(0, 196); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 72, 0); g.lineTo(w - 34, 150); g.lineTo(w, 196); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(86, 0); g.lineTo(128, 36); g.lineTo(170, 0); g.lineTo(150, 0); g.lineTo(128, 19); g.lineTo(106, 0); g.closePath(); g.fill();
    } else {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(60, 0); g.lineTo(128, 150); g.lineTo(196, 0); g.lineTo(w, 0); g.lineTo(w, 44); g.lineTo(128, 214); g.lineTo(0, 44); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(128, front ? 150 : 214); g.lineTo(128, 256); g.moveTo(0, 204); g.lineTo(w, 204); g.stroke();
    g.fillStyle = '#0b1022'; g.beginPath(); g.arc(128, front ? 100 : 92, front ? 46 : 34, 0, TAU); g.fill();
    g.strokeStyle = sk.accent; g.lineWidth = 6; g.stroke();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  drawEmblem(g, 128, front ? 100 : 92, front ? 29 : 21, sk.emblem, sk.visor);
  if (em) {
    g.strokeStyle = sk.visor; g.globalAlpha = 0.75; g.lineWidth = 4; g.lineCap = 'round';
    if (front) { g.beginPath(); g.moveTo(72, 4); g.lineTo(34, 150); g.moveTo(w - 72, 4); g.lineTo(w - 34, 150); g.stroke(); }
    else { g.lineWidth = 3; g.beginPath(); g.moveTo(110, 168); g.lineTo(110, 240); g.moveTo(146, 168); g.lineTo(146, 240); g.stroke(); }
    g.globalAlpha = 1;
  }
}
function drawHeadFront(g, sk, em) {
  const w = 128, h = 128, suit = sk.rainbow ? '#ffffff' : sk.suit;
  g.clearRect(0, 0, w, h);
  g.fillStyle = em ? '#000' : suit; g.fillRect(0, 0, w, h);
  if (!em) {
    g.fillStyle = '#f1c9a5'; g.beginPath(); g.moveTo(24, 74); g.lineTo(104, 74); g.lineTo(98, 128); g.lineTo(30, 128); g.closePath(); g.fill();
    g.strokeStyle = '#7a3b2e'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(64, 94, 13, 0.16 * Math.PI, 0.84 * Math.PI); g.stroke();
    g.fillStyle = sk.suit2; g.fillRect(54, 0, 20, 28);
    g.fillStyle = sk.accent; g.fillRect(8, 70, 112, 5);
    g.fillStyle = '#0a1226'; rrect(g, 9, 29, 110, 40, 10); g.fill();
  }
  const gr = g.createLinearGradient(12, 32, 116, 66); gr.addColorStop(0, sk.visor); gr.addColorStop(0.55, sk.visor); gr.addColorStop(1, sk.suit2);
  g.globalAlpha = em ? 0.8 : 0.92; g.fillStyle = gr; rrect(g, 14, 34, 100, 30, 8); g.fill(); g.globalAlpha = 1;
  if (!em) { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(22, 38); g.lineTo(42, 38); g.lineTo(34, 50); g.lineTo(14, 50); g.closePath(); g.fill(); }
}
function drawHeadTop(g, sk) {
  const suit = sk.rainbow ? '#ffffff' : sk.suit;
  g.fillStyle = suit; g.fillRect(0, 0, 64, 64);
  g.fillStyle = sk.suit2; g.fillRect(27, 0, 10, 64);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 62);
}
function drawLimb(g, sk) {
  const suit = sk.rainbow ? '#ffffff' : sk.suit;
  g.fillStyle = suit; g.fillRect(0, 0, 64, 128);
  g.fillStyle = sk.suit2; g.fillRect(24, 0, 16, 128);
  g.fillStyle = sk.accent; g.fillRect(0, 18, 64, 7);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 64); g.lineTo(64, 64); g.stroke();
}

(function buildHero() {
  const cv = hero.cv, M = hero.mats, Pt = hero.parts;
  cv.tf = mkCanvas(256, 256); cv.tfe = mkCanvas(256, 256); cv.tb = mkCanvas(256, 256); cv.tbe = mkCanvas(256, 256);
  cv.hf = mkCanvas(128, 128); cv.hfe = mkCanvas(128, 128); cv.ht = mkCanvas(64, 64); cv.lb = mkCanvas(64, 128);
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.42, metalness: 0.12 }, o));
  M.suit = std({}); M.suit2 = std({});
  M.accent = std({ roughness: 0.38, metalness: 0.5 });
  M.torsoF = std({ map: canvasTex(cv.tf), emissiveMap: canvasTex(cv.tfe), emissive: 0xffffff, emissiveIntensity: 1.0 });
  M.torsoB = std({ map: canvasTex(cv.tb), emissiveMap: canvasTex(cv.tbe), emissive: 0xffffff, emissiveIntensity: 0.9 });
  M.headF = std({ map: canvasTex(cv.hf), emissiveMap: canvasTex(cv.hfe), emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.45, metalness: 0.08 });
  M.headT = std({ map: canvasTex(cv.ht) });
  M.limb = std({ map: canvasTex(cv.lb) });
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  const limbMats = [M.limb, M.limb, M.suit, M.suit, M.limb, M.limb];

  // BoxGeometry face order: +x, -x, +y, -y, +z (back), -z (front). The runner faces -z.
  const torso = box(0.82, 0.8, 0.44, [M.suit, M.suit, M.suit, M.suit, M.torsoB, M.torsoF]); torso.position.y = 1.22; hero.body.add(torso);
  const belt = box(0.86, 0.11, 0.48, M.accent); belt.position.y = 0.9; hero.body.add(belt);

  const headG = new THREE.Group(); headG.position.y = 1.64; hero.body.add(headG); Pt.head = headG;
  const head = box(0.66, 0.62, 0.62, [M.suit, M.suit, M.headT, M.suit, M.headT, M.headF]); head.position.y = 0.33; headG.add(head);
  const finShape = new THREE.Shape(); finShape.moveTo(-0.24, 0); finShape.lineTo(0.3, 0); finShape.lineTo(0.42, 0.3); finShape.lineTo(0.1, 0.13); finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: false }); finGeo.translate(0, 0, -0.04); finGeo.rotateY(-Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, M.accent); fin.position.y = 0.64; headG.add(fin);

  const mkArm = (side) => {
    const g = new THREE.Group(); g.position.set(side * 0.555, 1.58, 0);
    const arm = box(0.27, 0.78, 0.3, limbMats); arm.position.y = -0.35; g.add(arm);
    const glove = box(0.3, 0.2, 0.33, M.accent); glove.position.y = -0.68; g.add(glove);
    const pad = box(0.33, 0.1, 0.36, M.accent); pad.position.y = 0.07; g.add(pad);
    hero.body.add(g); return g;
  };
  Pt.armL = mkArm(-1); Pt.armR = mkArm(1);
  const mkLeg = (side) => {
    const g = new THREE.Group(); g.position.set(side * 0.21, 0.82, 0);
    const leg = box(0.35, 0.82, 0.37, limbMats); leg.position.y = -0.41; g.add(leg);
    const boot = box(0.39, 0.26, 0.46, M.accent); boot.position.set(0, -0.69, -0.035); g.add(boot);
    hero.body.add(g); return g;
  };
  Pt.legL = mkLeg(-1); Pt.legR = mkLeg(1);

  // scarf: a short chain that flaps behind the neck
  let parent = new THREE.Group(); parent.position.set(0.12, 1.6, 0.2); hero.body.add(parent); Pt.scarfRoot = parent;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Group(); seg.position.z = i === 0 ? 0 : 0.2;
    const m = box(0.24 - i * 0.02, 0.045, 0.22, M.suit2); m.position.z = 0.1; seg.add(m);
    parent.add(seg); hero.scarf.push(seg); parent = seg;
  }
})();

/* glow sprite + point light that follow the runner */
const glowTex = (() => {
  const c = mkCanvas(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x49e6ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.8 }));
aura.renderOrder = 5; scene.add(aura);
const auraColor = new THREE.Color(0x49e6ff), trailColor = new THREE.Color(0x7af0ff);

function applySkin(id) {
  const sk = skinById(id); hero.skin = sk;
  const cv = hero.cv, M = hero.mats;
  drawTorso(cv.tf.getContext('2d'), sk, true, false); drawTorso(cv.tfe.getContext('2d'), sk, true, true);
  drawTorso(cv.tb.getContext('2d'), sk, false, false); drawTorso(cv.tbe.getContext('2d'), sk, false, true);
  drawHeadFront(cv.hf.getContext('2d'), sk, false); drawHeadFront(cv.hfe.getContext('2d'), sk, true);
  drawHeadTop(cv.ht.getContext('2d'), sk); drawLimb(cv.lb.getContext('2d'), sk);
  for (const t of hero.tex) t.needsUpdate = true;
  M.suit.color.set(sk.suit); M.suit2.color.set(sk.suit2); M.accent.color.set(sk.accent); M.accent.emissive.set(sk.accent); M.accent.emissiveIntensity = 0.22;
  for (const m of [M.torsoF, M.torsoB, M.headF, M.headT, M.limb]) m.color.set(0xffffff);
  auraColor.set(sk.aura); trailColor.set(sk.trail);
}

/* ---------- light ribbons that trail behind the runner ---------- */
const ribbonU = { uColor: { value: trailColor }, uGain: { value: 1.5 } };
const ribbonMat = new THREE.ShaderMaterial({
  uniforms: ribbonU,
  vertexShader: `attribute float aAlpha; varying float vA; void main(){ vA = aAlpha; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 uColor; uniform float uGain; varying float vA; void main(){ float a = clamp(vA, 0.0, 1.0); gl_FragColor = vec4(uColor*a*uGain, a); ${GLSL_OUT} }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const _rf = mkFrame();
class Ribbon {
  constructor(n, width, h, lat) {
    this.n = n; this.w = width; this.h = h; this.lat = lat; this.count = 0; this.lastD = -1e12; this.off = false;
    this.sd = new Float64Array(n); this.st = new Float32Array(n);
    const al = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { const a = Math.pow(1 - i / (n - 1), 2.2); al.fill(a, i * 4, i * 4 + 4); }
    for (let i = 0; i < n - 1; i++) { const o = i * 4, p = o + 4; idx.push(o, o + 1, p, o + 1, p + 1, p, o + 2, o + 3, p + 2, o + 3, p + 3, p + 2); }
    this.pos = new Float32Array(n * 12);
    const g = new THREE.BufferGeometry();
    this.attr = new THREE.BufferAttribute(this.pos, 3); this.attr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.attr); g.setAttribute('aAlpha', new THREE.BufferAttribute(al, 1)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, ribbonMat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; scene.add(this.mesh);
  }
  reset() { this.count = 0; this.lastD = -1e12; }
  update(spacing) {
    const n = this.n;
    if (this.count === 0 || G.d - this.lastD >= spacing) {
      for (let i = Math.min(this.count, n - 1); i > 0; i--) { this.sd[i] = this.sd[i - 1]; this.st[i] = this.st[i - 1]; }
      this.count = Math.min(this.count + 1, n); this.lastD = G.d;
    }
    this.sd[0] = G.d; this.st[0] = G.theta;
    this.mesh.visible = this.count > 1 && !this.off;
    const p = this.pos;
    for (let i = 0; i < n; i++) {
      const j = Math.min(i, this.count - 1), w = this.w * (1 - (i / (n - 1)) * 0.85);
      surfFrame(this.sd[j], this.st[j] + this.lat / R, this.h, _rf);
      const o = i * 12, x = _rf.pos.x, y = _rf.pos.y, z = _rf.pos.z;
      p[o] = x - _rf.right.x * w; p[o + 1] = y - _rf.right.y * w; p[o + 2] = z - _rf.right.z * w;
      p[o + 3] = x + _rf.right.x * w; p[o + 4] = y + _rf.right.y * w; p[o + 5] = z + _rf.right.z * w;
      p[o + 6] = x - _rf.up.x * w; p[o + 7] = y - _rf.up.y * w; p[o + 8] = z - _rf.up.z * w;
      p[o + 9] = x + _rf.up.x * w; p[o + 10] = y + _rf.up.y * w; p[o + 11] = z + _rf.up.z * w;
    }
    this.attr.needsUpdate = true;
  }
}
const ribbons = [new Ribbon(26, 0.26, 1.5, 0), new Ribbon(20, 0.07, 1.2, -0.82), new Ribbon(20, 0.07, 1.2, 0.82)];

/* ---------- pose and animation ---------- */
const _hf = mkFrame();
function heroUpdate(dt) {
  const Pt = hero.parts, sp = clamp((G.wspeed - 30) / 80, 0, 1);
  surfFrame(G.d, G.theta, 0, _hf);
  hero.root.position.copy(_hf.pos);
  hero.root.quaternion.setFromRotationMatrix(_m4.makeBasis(_hf.right, _hf.up, _v3a.copy(_hf.fwd).negate()));

  const slow = G.state === 'over' ? 0.4 : 1;
  hero.phase += dt * (2.6 + sp * 2.3) * TAU * slow;
  const s = Math.sin(hero.phase), c = Math.cos(hero.phase), amp = 0.95 + sp * 0.2;
  Pt.legL.rotation.x = s * amp; Pt.legR.rotation.x = -s * amp;
  const sweep = sstep(0.2, 0.85, sp);                       // arms swing at a jog, sweep back at speed
  Pt.armL.rotation.x = lerp(-s * 0.9, -1.15 + c * 0.1, sweep); Pt.armR.rotation.x = lerp(s * 0.9, -1.15 - c * 0.1, sweep);
  Pt.armL.rotation.z = -0.08 - sweep * 0.22; Pt.armR.rotation.z = 0.08 + sweep * 0.22;
  const lean = 0.16 + sp * 0.36;
  hero.body.rotation.x = -lean;
  hero.body.rotation.z = damp(hero.body.rotation.z, -clamp(G.thetaV * 0.2, -0.5, 0.5), 12, dt);
  hero.body.position.y = Math.abs(s) * 0.07 + 0.01;
  Pt.head.rotation.x = lean * 0.7;
  for (let i = 0; i < hero.scarf.length; i++) {
    hero.scarf[i].rotation.x = Math.sin(G.time * (11 + sp * 8) - i * 0.9) * (0.12 + i * 0.05) + (i === 0 ? lean * 0.8 : 0);
    hero.scarf[i].rotation.y = Math.sin(G.time * 7 - i * 1.3) * 0.12;
  }
  // blink while recovering from a hit
  hero.root.visible = !(G.inv > 0 && G.overdrive <= 0 && Math.floor(G.time * 14) % 2 === 0);

  // rainbow skin cycles its colours
  if (hero.skin.rainbow) {
    hero.hue = (hero.hue + dt * 0.22) % 1;
    const M = hero.mats; _col.setHSL(hero.hue, 0.78, 0.6);
    for (const m of [M.suit, M.torsoF, M.torsoB, M.headF, M.headT, M.limb]) m.color.copy(_col);
    M.suit2.color.setHSL((hero.hue + 0.45) % 1, 0.8, 0.55);
    auraColor.setHSL((hero.hue + 0.08) % 1, 0.9, 0.62); trailColor.setHSL((hero.hue + 0.3) % 1, 0.9, 0.66);
  }
  // aura glow and light
  const od = G.overdrive > 0 ? 1 : 0, pulse = 0.9 + 0.1 * Math.sin(G.time * 18);
  const auraPow = (0.55 + sp * 0.75 + od * 0.9) * pulse;
  surf(G.d, G.theta, 1.45, aura.position);
  aura.scale.setScalar(3.0 + sp * 1.9 + od * 1.9);
  aura.material.color.copy(auraColor); if (od) aura.material.color.lerp(_col2.set(0xfff0b0), 0.6);
  aura.material.opacity = clamp(0.1 + auraPow * 0.16, 0, 0.6);
  // the aura tints the suit a little, as if it were lighting it
  const glow = 0.05 + auraPow * 0.07;
  for (const m of [hero.mats.suit, hero.mats.suit2, hero.mats.limb, hero.mats.headT]) { m.emissive.copy(aura.material.color); m.emissiveIntensity = glow; }
  tubeU.uAura.value.copy(aura.material.color); tubeU.uAuraPow.value = 0.35 + auraPow * 0.55; tubeU.uTheta.value = G.theta;
  ribbonU.uGain.value = 0.4 + sp * 0.75 + od * 0.6;
  const spacing = 0.35 + sp * 1.0;
  for (const r of ribbons) r.update(spacing);
}
