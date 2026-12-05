/* ---------- the runner: an original blocky speedster with a visor helmet, headgear and scarf ---------- */
const hero = { root: new THREE.Group(), body: new THREE.Group(), mats: {}, cv: {}, tex: [], parts: {}, heads: {}, boxes: [], crests: [], wings: [],
  skin: SKINS[0], evo: 1, phase: 0, hue: 0, scarf: [], airT: 0 };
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
  } else if (kind === 'flake') {
    g.lineWidth = s * 0.13;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * s, Math.sin(a) * s); g.lineTo(-Math.cos(a) * s, -Math.sin(a) * s); g.stroke(); }
    g.beginPath(); g.arc(0, 0, s * 0.22, 0, TAU); g.fill();
  } else if (kind === 'flame') {
    g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.95, -s * 0.1, s * 0.5, s * 0.7); g.quadraticCurveTo(0, s * 1.15, -s * 0.5, s * 0.7); g.quadraticCurveTo(-s * 0.95, -s * 0.1, -s * 0.2, -s * 0.35); g.quadraticCurveTo(-s * 0.1, -s * 0.7, 0, -s); g.fill();
  } else if (kind === 'eye') {
    g.lineWidth = s * 0.14; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.9, s, 0); g.quadraticCurveTo(0, s * 0.9, -s, 0); g.stroke();
    g.beginPath(); g.arc(0, 0, s * 0.3, 0, TAU); g.fill();
  } else if (kind === 'moon') {
    g.beginPath(); g.arc(0, 0, s * 0.9, 0.35 * Math.PI, 1.65 * Math.PI); g.quadraticCurveTo(-s * 0.15, 0, s * 0.53, s * 0.73); g.fill();
  } else if (kind === 'sun') {
    g.beginPath(); g.arc(0, 0, s * 0.42, 0, TAU); g.fill(); g.lineWidth = s * 0.14;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.64, Math.sin(a) * s * 0.64); g.lineTo(Math.cos(a) * s, Math.sin(a) * s); g.stroke(); }
  } else if (kind === 'hole') {
    g.lineWidth = s * 0.2; g.beginPath(); g.ellipse(0, 0, s, s * 0.36, -0.35, 0, TAU); g.stroke();
    g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, s * 0.46, 0, TAU); g.fill(); g.lineWidth = s * 0.08; g.stroke();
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

/* glow sprite texture, shared by auras, halos and wings */
const glowTex = (() => {
  const c = mkCanvas(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const wingTex = (() => {
  const c = mkCanvas(128, 64), g = c.getContext('2d');
  for (let i = 0; i < 5; i++) {                                 // five feathers of light, longest at the top
    const y = 8 + i * 11, len = 120 - i * 17, gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, y - 4); g.lineTo(len, y); g.lineTo(0, y + 4); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

(function buildHero() {
  const cv = hero.cv, M = hero.mats, Pt = hero.parts;
  cv.tf = mkCanvas(256, 256); cv.tfe = mkCanvas(256, 256); cv.tb = mkCanvas(256, 256); cv.tbe = mkCanvas(256, 256);
  cv.hf = mkCanvas(128, 128); cv.hfe = mkCanvas(128, 128); cv.ht = mkCanvas(64, 64); cv.lb = mkCanvas(64, 128);
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.42, metalness: 0.12 }, o));
  M.suit = std({}); M.suit2 = std({});
  M.accent = std({ roughness: 0.38, metalness: 0.5 });
  M.glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  M.wing = new THREE.MeshBasicMaterial({ map: wingTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  M.torsoF = std({ map: canvasTex(cv.tf), emissiveMap: canvasTex(cv.tfe), emissive: 0xffffff, emissiveIntensity: 1.0 });
  M.torsoB = std({ map: canvasTex(cv.tb), emissiveMap: canvasTex(cv.tbe), emissive: 0xffffff, emissiveIntensity: 0.9 });
  M.headF = std({ map: canvasTex(cv.hf), emissiveMap: canvasTex(cv.hfe), emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.45, metalness: 0.08 });
  M.headT = std({ map: canvasTex(cv.ht) });
  M.limb = std({ map: canvasTex(cv.lb) });
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  const limbMats = [M.limb, M.limb, M.suit, M.suit, M.limb, M.limb];

  // BoxGeometry face order: +x, -x, +y, -y, +z (back), -z (front). The runner faces -z.
  const torso = box(0.82, 0.8, 0.44, [M.suit, M.suit, M.suit, M.suit, M.torsoB, M.torsoF]); torso.position.y = 1.22; hero.body.add(torso); Pt.torso = torso;
  const belt = box(0.86, 0.11, 0.48, M.accent); belt.position.y = 0.9; hero.body.add(belt);

  const headG = new THREE.Group(); headG.position.y = 1.64; hero.body.add(headG); Pt.head = headG;
  const head = box(0.66, 0.62, 0.62, [M.suit, M.suit, M.headT, M.suit, M.headT, M.headF]); head.position.y = 0.33; headG.add(head);

  // headgear: one of these shows, depending on the suit
  const H = hero.heads, grp = (k) => { const g = new THREE.Group(); g.position.y = 0.64; headG.add(g); H[k] = g; return g; };
  const finShape = new THREE.Shape(); finShape.moveTo(-0.24, 0); finShape.lineTo(0.3, 0); finShape.lineTo(0.42, 0.3); finShape.lineTo(0.1, 0.13); finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: false }); finGeo.translate(0, 0, -0.04); finGeo.rotateY(-Math.PI / 2);
  grp('fin').add(new THREE.Mesh(finGeo, M.accent));
  const ant = grp('antenna');
  for (const sx of [-1, 1]) {
    const rod = box(0.045, 0.34, 0.045, M.accent); rod.position.set(sx * 0.2, 0.17, 0.08); rod.rotation.z = -sx * 0.22; ant.add(rod);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), M.glow); tip.position.set(sx * 0.24, 0.36, 0.08); ant.add(tip);
  }
  const crest = grp('crest');
  for (let i = 0; i < 5; i++) { const h = 0.26 - Math.abs(i - 1.2) * 0.05, b = box(0.09, h, 0.11, M.accent); b.position.set(0, h / 2, -0.24 + i * 0.125); b.rotation.x = 0.25; crest.add(b); }
  const crown = grp('crown');
  for (const [x, z, h] of [[0, -0.24, 0.3], [-0.24, -0.05, 0.22], [0.24, -0.05, 0.22], [-0.2, 0.2, 0.16], [0.2, 0.2, 0.16]]) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.085, h, 4), M.accent); sp.position.set(x, h / 2, z); crown.add(sp);
  }
  const halo = grp('halo'); const hr = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 28), M.glow); hr.rotation.x = Math.PI / 2; hr.position.y = 0.24; halo.add(hr);
  const horns = grp('horns');
  for (const sx of [-1, 1]) { const hn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 5), M.accent); hn.position.set(sx * 0.3, 0.12, 0); hn.rotation.z = -sx * 0.6; horns.add(hn); }

  const mkArm = (side) => {
    const g = new THREE.Group(); g.position.set(side * 0.555, 1.58, 0);
    const arm = box(0.27, 0.78, 0.3, limbMats); arm.position.y = -0.35; g.add(arm);
    const glove = box(0.3, 0.2, 0.33, M.accent); glove.position.y = -0.68; g.add(glove);
    const pad = box(0.33, 0.1, 0.36, M.accent); pad.position.y = 0.07; g.add(pad);
    // evolution II: a glowing blade on each shoulder
    const cr = box(0.05, 0.22, 0.34, M.glow); cr.position.set(side * 0.1, 0.2, 0.04); cr.rotation.x = -0.5; g.add(cr); hero.crests.push(cr);
    hero.body.add(g); hero.boxes.push(arm); return g;
  };
  Pt.armL = mkArm(-1); Pt.armR = mkArm(1);
  const mkLeg = (side) => {
    const g = new THREE.Group(); g.position.set(side * 0.21, 0.82, 0);
    const leg = box(0.35, 0.82, 0.37, limbMats); leg.position.y = -0.41; g.add(leg);
    const boot = box(0.39, 0.26, 0.46, M.accent); boot.position.set(0, -0.69, -0.035); g.add(boot);
    hero.body.add(g); hero.boxes.push(leg); return g;
  };
  Pt.legL = mkLeg(-1); Pt.legR = mkLeg(1);
  hero.boxes.push(torso, head);

  // evolution III: wings of light on the back
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * 0.16, 1.5, 0.24); hero.body.add(pivot);
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75).translate(0.75, 0, 0), M.wing); wing.scale.x = side; wing.rotation.y = side * -0.5; pivot.add(wing);
    hero.wings.push(pivot);
  }

  // scarf: a short chain that flaps behind the neck
  let parent = new THREE.Group(); parent.position.set(0.12, 1.6, 0.2); hero.body.add(parent); Pt.scarfRoot = parent;
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Group(); seg.position.z = i === 0 ? 0 : 0.2;
    const m = box(0.24 - i * 0.02, 0.045, 0.22, M.suit2); m.position.z = 0.1; seg.add(m);
    parent.add(seg); hero.scarf.push(seg); parent = seg;
  }
})();

/* glow that follows the runner, plus the halo aura (a ring of light at the feet) */
const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x49e6ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.8 }));
aura.renderOrder = 5; scene.add(aura);
const haloRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.42, 44), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
haloRing.renderOrder = 4; haloRing.visible = false; scene.add(haloRing);
const auraColor = new THREE.Color(0x49e6ff), trailColor = new THREE.Color(0x7af0ff), boltColor = new THREE.Color(0xffc93a);

// A suit evolves as you run in it: form II after 8 minutes, form III after 40. Each form is a little faster and adds to the look.
const EVO_MIN = [0, 8, 40];
const evoTier = (id) => { const m = (S.mastery && S.mastery[id]) || 0; return m >= EVO_MIN[2] ? 3 : m >= EVO_MIN[1] ? 2 : 1; };
const evoBonus = (id) => [1, 1, 1.05, 1.12][evoTier(id)];
function applySkin(id) {
  const sk = skinById(id); hero.skin = sk; hero.evo = evoTier(sk.id);
  const cv = hero.cv, M = hero.mats;
  drawTorso(cv.tf.getContext('2d'), sk, true, false); drawTorso(cv.tfe.getContext('2d'), sk, true, true);
  drawTorso(cv.tb.getContext('2d'), sk, false, false); drawTorso(cv.tbe.getContext('2d'), sk, false, true);
  drawHeadFront(cv.hf.getContext('2d'), sk, false); drawHeadFront(cv.hfe.getContext('2d'), sk, true);
  drawHeadTop(cv.ht.getContext('2d'), sk); drawLimb(cv.lb.getContext('2d'), sk);
  for (const t of hero.tex) t.needsUpdate = true;
  M.suit.color.set(sk.suit); M.suit2.color.set(sk.suit2); M.accent.color.set(sk.accent); M.accent.emissive.set(sk.accent); M.accent.emissiveIntensity = 0.22;
  M.glow.color.set(sk.visor).multiplyScalar(2.2);
  for (const m of [M.torsoF, M.torsoB, M.headF, M.headT, M.limb]) m.color.set(0xffffff);
  for (const k in hero.heads) hero.heads[k].visible = k === (sk.head || 'fin');
  for (const c of hero.crests) c.visible = hero.evo >= 2;
  for (const w of hero.wings) w.visible = hero.evo >= 3;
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
    this.sd = new Float64Array(n); this.st = new Float32Array(n); this.sy = new Float32Array(n);
    const al = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), a = Math.pow(1 - t, 2.2) * Math.min(1, 0.15 + t * 9); al.fill(a, i * 4, i * 4 + 4); }   // soft at the runner's back, so the trail never hides them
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
      for (let i = Math.min(this.count, n - 1); i > 0; i--) { this.sd[i] = this.sd[i - 1]; this.st[i] = this.st[i - 1]; this.sy[i] = this.sy[i - 1]; }
      this.count = Math.min(this.count + 1, n); this.lastD = G.d;
    }
    this.sd[0] = G.d; this.st[0] = G.theta; this.sy[0] = G.y;
    this.mesh.visible = this.count > 1 && !this.off;
    if (this.off) return;
    const p = this.pos;
    for (let i = 0; i < n; i++) {
      const j = Math.min(i, this.count - 1), w = this.w * (1 - (i / (n - 1)) * 0.85);
      surfFrame(this.sd[j], this.st[j] + this.lat / R, this.h + this.sy[j], _rf);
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
// trail styles: [centre width, side width]; 0 switches that ribbon off
const TRAIL_SHAPE = { ribbon: [0.26, 0.07], twin: [0, 0.22], comet: [0.6, 0], sparks: [0.1, 0], stardust: [0.08, 0.05], prism: [0.3, 0.1] };
function applyLocker() {
  const sh = TRAIL_SHAPE[S.eq.trail] || TRAIL_SHAPE.ribbon;
  ribbons[0].w = sh[0]; ribbons[0].off = !sh[0] || QS.has('nofx');
  for (const r of [ribbons[1], ribbons[2]]) { r.w = sh[1]; r.off = !sh[1] || QS.has('nofx'); }
  boltColor.set(cosById('bolt', S.eq.bolt).color);
}

/* ---------- afterimages: glowing copies the runner leaves behind during Blitz, Overdrive and extreme speed ---------- */
const GHOSTS = 5, GBOX = 6;
const ghostMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), GHOSTS * GBOX);
ghostMesh.frustumCulled = false; ghostMesh.renderOrder = 4; ghostMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(ghostMesh);
const ghostLife = new Float32Array(GHOSTS), ghostCol = Array.from({ length: GHOSTS }, () => new THREE.Color());
let ghostNext = 0, ghostAcc = 0;
for (let i = 0; i < GHOSTS * GBOX; i++) { ghostMesh.setMatrixAt(i, ZERO_M4); ghostMesh.setColorAt(i, _col.set(0x000000)); }
const _gm = new THREE.Matrix4(), _gsc = new THREE.Matrix4();
function ghostSpawn(color) {
  const g = ghostNext; ghostNext = (g + 1) % GHOSTS; ghostLife[g] = 1; ghostCol[g].copy(color);
  hero.root.updateMatrixWorld(true);
  for (let b = 0; b < GBOX; b++) {
    const m = hero.boxes[b], pr = m.geometry.parameters;
    ghostMesh.setMatrixAt(g * GBOX + b, _gm.copy(m.matrixWorld).multiply(_gsc.makeScale(pr.width, pr.height, pr.depth)));
  }
}
function ghostsUpdate(dt, adv, rate) {
  if (rate > 0 && hero.root.visible) { ghostAcc += dt * rate; if (ghostAcc >= 1) { ghostAcc = 0; ghostSpawn(aura.material.color); } }
  const a = ghostMesh.instanceMatrix.array;
  for (let g = 0; g < GHOSTS; g++) {
    if (ghostLife[g] <= 0) continue;
    ghostLife[g] -= dt * 3.4;
    const dead = ghostLife[g] <= 0, k = Math.max(ghostLife[g], 0);
    _col.copy(ghostCol[g]).multiplyScalar(k * (1 - k) * 1.25);   // faint where it leaves the runner, brightest just behind
    for (let b = 0; b < GBOX; b++) {
      const i = g * GBOX + b;
      if (dead) ghostMesh.setMatrixAt(i, ZERO_M4); else a[i * 16 + 14] += adv * 0.2;  // they slip back slowly, so they never reach the camera
      ghostMesh.setColorAt(i, _col);
    }
  }
  ghostMesh.instanceMatrix.needsUpdate = true; ghostMesh.instanceColor.needsUpdate = true;
}

/* ---------- pose and animation ---------- */
const _hf = mkFrame();
const pose = { legL: 0, legR: 0, armL: 0, armR: 0, armZ: 0, lean: 0.2, roll: 0, flip: 0 };
function heroUpdate(dt) {
  const Pt = hero.parts, sp = clamp((G.wspeed - 30) / 80, 0, 1), xs = clamp((G.wspeed - 92) / 30, 0, 1);   // xs: extreme speed
  surfFrame(G.d, G.theta, G.y, _hf);
  hero.root.position.copy(_hf.pos);
  hero.root.quaternion.setFromRotationMatrix(_m4.makeBasis(_hf.right, _hf.up, _v3a.copy(_hf.fwd).negate()));

  const move = S.eq.move, blitz = G.blitzT > 0, air = G.air && !blitz, running = G.state === 'running';
  const slow = G.state === 'over' ? 0.4 : 1, acc = running ? G.accelN : 0;
  hero.phase += dt * (2.6 + sp * 2.3 + acc * 0.9) * TAU * slow * (move === 'skater' ? 0.6 : 1);
  const s0 = Math.sin(hero.phase), c = Math.cos(hero.phase), s = s0 * (1.5 - 0.5 * s0 * s0);       // eased stride: feet linger at each end
  const amp = 0.95 + sp * 0.2 + acc * 0.15;
  const sweep = sstep(0.2, 0.85, sp);                         // arms pump at a jog, sweep back at speed
  // target pose for the current move
  let legL = s * amp, legR = -s * amp, armL = lerp(-s * 0.9, -1.15 + c * 0.1, sweep), armR = lerp(s * 0.9, -1.15 - c * 0.1, sweep), armZ = 0.08 + sweep * 0.22;
  let lean = 0.16 + sp * 0.36 + xs * 0.34 + acc * 0.14, roll = 0;
  if (move === 'ninja') { armL = -1.42 + c * 0.05; armR = -1.42 - c * 0.05; armZ = 0.16; lean += 0.14; }
  else if (move === 'skater') { legL *= 1.15; legR *= 1.15; armL = -s * 0.5; armR = s * 0.5; armZ = 0.5 + Math.abs(s0) * 0.25; roll = s0 * 0.16; }
  else if (move === 'hero') { armR = 1.5 + c * 0.04; armL = -1.25; armZ = 0.1; lean += 0.08; }
  if (air) {
    hero.airT += dt;
    const up = clamp(G.vy / 14, -1, 1);
    legL = 1.0 - up * 0.25; legR = -0.55 - up * 0.2; armL = -0.5 - up * 0.9; armR = -0.5 - up * 0.9; armZ = 0.85; lean = 0.1 + sp * 0.2;
  } else hero.airT = 0;
  if (blitz) { legL = 0.12 * s0; legR = -0.12 * s0; armL = 2.85; armR = 2.85; armZ = 0.12; lean = 1.22; roll = Math.sin(G.time * 22) * 0.06; }
  const k = 1 - Math.exp(-(blitz ? 20 : air ? 16 : 26) * dt);
  pose.legL += (legL - pose.legL) * k; pose.legR += (legR - pose.legR) * k; pose.armL += (armL - pose.armL) * k; pose.armR += (armR - pose.armR) * k;
  pose.armZ += (armZ - pose.armZ) * k; pose.lean += (lean - pose.lean) * (1 - Math.exp(-9 * dt)); pose.roll += (roll - pose.roll) * k;
  Pt.legL.rotation.x = pose.legL; Pt.legR.rotation.x = pose.legR; Pt.armL.rotation.x = pose.armL; Pt.armR.rotation.x = pose.armR;
  Pt.armL.rotation.z = -pose.armZ; Pt.armR.rotation.z = pose.armZ;
  // a front flip on every jump, for runners who have unlocked it
  const flipOn = move === 'flip' && air;
  pose.flip = flipOn ? Math.min(hero.airT / 0.6, 1) : 0;
  hero.body.rotation.x = -pose.lean - pose.flip * TAU;
  hero.body.rotation.y = air || blitz ? 0 : s0 * 0.07 * (1 - sweep);
  hero.body.rotation.z = damp(hero.body.rotation.z, -clamp(G.thetaV * 0.2, -0.5, 0.5) + pose.roll, 12, dt);
  // squash on landing, stretch on take-off
  const sq = G.squash, st = air ? clamp(G.vy / 30, 0, 0.12) : 0;
  hero.body.scale.set(1 + sq * 0.14, 1 - sq * 0.26 + st, 1 + sq * 0.14);
  hero.body.position.y = (air || blitz ? 0 : Math.abs(s0) * 0.07) + 0.01 + (flipOn ? 0.5 * Math.sin(pose.flip * Math.PI) : 0);
  Pt.head.rotation.x = blitz ? 1.0 : pose.lean * 0.7;
  for (let i = 0; i < hero.scarf.length; i++) {
    hero.scarf[i].rotation.x = Math.sin(G.time * (11 + sp * 8) - i * 0.9) * (0.12 + i * 0.05) + (i === 0 ? pose.lean * 0.8 : 0);
    hero.scarf[i].rotation.y = Math.sin(G.time * 7 - i * 1.3) * 0.12;
  }
  if (hero.evo >= 3) for (let i = 0; i < 2; i++) { const w = hero.wings[i]; w.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(G.time * 7) * 0.12 + sp * 0.2); w.rotation.x = pose.lean * 0.6; }
  // blink while recovering from a hit
  hero.root.visible = !(G.inv > 0 && G.overdrive <= 0 && !blitz && !G.cine && Math.floor(G.time * 14) % 2 === 0);

  // rainbow suit cycles its colours
  if (hero.skin.rainbow) {
    hero.hue = (hero.hue + dt * 0.22) % 1;
    const M = hero.mats; _col.setHSL(hero.hue, 0.78, 0.6);
    for (const m of [M.suit, M.torsoF, M.torsoB, M.headF, M.headT, M.limb]) m.color.copy(_col);
    M.suit2.color.setHSL((hero.hue + 0.45) % 1, 0.8, 0.55);
    auraColor.setHSL((hero.hue + 0.08) % 1, 0.9, 0.62); trailColor.setHSL((hero.hue + 0.3) % 1, 0.9, 0.66);
  }
  if (S.eq.trail === 'prism') trailColor.setHSL((G.time * 0.35) % 1, 0.95, 0.62);
  if (cosById('bolt', S.eq.bolt).rainbow) boltColor.setHSL((G.time * 0.5) % 1, 0.95, 0.6);
  // aura glow and light
  const od = G.overdrive > 0 || blitz ? 1 : 0, pulse = 0.9 + 0.1 * Math.sin(G.time * 18);
  const auraPow = (0.55 + sp * 0.75 + xs * 0.4 + od * 0.6) * pulse;
  surf(G.d, G.theta, 1.45 + G.y, aura.position);
  aura.scale.setScalar(3.0 + sp * 1.9 + xs * 0.6 + od * 0.7);
  aura.material.color.copy(auraColor); if (od) aura.material.color.lerp(_col2.set(blitz ? 0xffffff : 0xfff0b0), blitz ? 0.55 : 0.35);
  aura.material.opacity = clamp(0.1 + auraPow * 0.16, 0, od && !blitz ? 0.34 : 0.44);
  hero.mats.wing.color.copy(aura.material.color).multiplyScalar(1.5); hero.mats.wing.opacity = 0.55 + 0.25 * Math.sin(G.time * 5);
  haloRing.visible = S.eq.aura === 'halo';
  if (haloRing.visible) {
    surfFrame(G.d, G.theta, 0.06, _rf); haloRing.position.copy(_rf.pos);
    haloRing.quaternion.setFromRotationMatrix(_m4.makeBasis(_rf.right, _rf.fwd, _rf.up)); haloRing.rotateZ(G.time * 1.5);
    haloRing.scale.setScalar(1 + 0.08 * Math.sin(G.time * 6) + sp * 0.25); haloRing.material.color.copy(aura.material.color).multiplyScalar(1.6);
    haloRing.material.opacity = G.air ? 0.35 : 0.85;
  }
  // the aura tints the suit a little, as if it were lighting it
  const glow = 0.05 + auraPow * 0.07;
  for (const m of [hero.mats.suit, hero.mats.suit2, hero.mats.limb, hero.mats.headT]) { m.emissive.copy(aura.material.color); m.emissiveIntensity = glow; }
  tubeU.uAura.value.copy(aura.material.color); tubeU.uAuraPow.value = (0.35 + auraPow * 0.55) * (G.air ? 0.45 : 1); tubeU.uTheta.value = G.theta;
  ribbonU.uGain.value = 0.38 + sp * 0.42 + od * 0.45;
  const spacing = 0.2 + sp * 0.22;                               // the trail always ends before it reaches the camera
  for (const r of ribbons) r.update(spacing);
}
