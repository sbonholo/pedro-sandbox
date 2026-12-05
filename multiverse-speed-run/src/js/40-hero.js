/* ---------- the runner: an original blocky speedster with a visor helmet, headgear and scarf ---------- */
const hero = { root: new THREE.Group(), body: new THREE.Group(), mats: {}, cv: {}, tex: [], parts: {}, heads: {}, boxes: [], crests: [], wings: [],
  skin: SKINS[0], evo: 1, phase: 0, hue: 0, scarf: [], airT: 0, rimU: { value: new THREE.Color(0x000000) } };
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
  const w = 320, h = 256, suit = sk.rainbow ? '#ffffff' : sk.suit, cx = w / 2;
  g.clearRect(0, 0, w, h);
  g.fillStyle = em ? '#000' : suit; g.fillRect(0, 0, w, h);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const poly = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  if (!em) {
    g.fillStyle = sk.suit2;
    if (front) {
      poly([[0, 0], [92, 0], [70, 118], [46, 256], [0, 256]]); g.fill();
      poly([[w, 0], [w - 92, 0], [w - 70, 118], [w - 46, 256], [w, 256]]); g.fill();
      poly([[112, 0], [cx, 40], [w - 112, 0], [w - 132, 0], [cx, 22], [132, 0]]); g.fill();                 // collar
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3;                                                     // plates below the badge
      for (const y of [172, 204, 236]) { g.beginPath(); g.moveTo(cx - 62 + (y - 172) * 0.16, y); g.lineTo(cx, y + 7); g.lineTo(cx + 62 - (y - 172) * 0.16, y); g.stroke(); }
      g.beginPath(); g.moveTo(cx, 150); g.lineTo(cx, 256); g.stroke();
      g.strokeStyle = sk.accent; g.lineWidth = 5;                                                            // piping along the side panels
      g.beginPath(); g.moveTo(92, 0); g.lineTo(70, 118); g.lineTo(46, 256); g.moveTo(w - 92, 0); g.lineTo(w - 70, 118); g.lineTo(w - 46, 256); g.stroke();
    } else {
      poly([[0, 0], [70, 0], [cx - 26, 132], [cx - 26, 256], [0, 256]]); g.fill();
      poly([[w, 0], [w - 70, 0], [cx + 26, 132], [cx + 26, 256], [w, 256]]); g.fill();
      g.fillStyle = '#0b1022'; g.fillRect(cx - 13, 0, 26, h);                                                 // spine channel
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3;
      for (const y of [150, 196, 238]) { g.beginPath(); g.moveTo(0, y); g.lineTo(cx - 26, y - 10); g.moveTo(w, y); g.lineTo(cx + 26, y - 10); g.stroke(); }
      g.strokeStyle = sk.accent; g.lineWidth = 5;
      g.beginPath(); g.moveTo(70, 0); g.lineTo(cx - 26, 132); g.lineTo(cx - 26, 256); g.moveTo(w - 70, 0); g.lineTo(cx + 26, 132); g.lineTo(cx + 26, 256); g.stroke();
    }
    if (front) {                                                                                             // badge
      g.fillStyle = '#0b1022'; g.beginPath();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6; g.lineTo(cx + Math.cos(a) * 58, 96 + Math.sin(a) * 58); }
      g.closePath(); g.fill(); g.strokeStyle = sk.accent; g.lineWidth = 7; g.stroke();
    }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(0,0,0,.22)'); sh.addColorStop(0.2, 'rgba(0,0,0,0)'); sh.addColorStop(0.8, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = sh; g.fillRect(0, 0, w, h);
  }
  if (front) drawEmblem(g, cx, 96, 34, sk.emblem, sk.visor);
  if (em) {
    g.strokeStyle = sk.visor; g.fillStyle = sk.visor; g.globalAlpha = 0.8; g.lineWidth = 3;
    if (front) { g.beginPath(); g.moveTo(92, 2); g.lineTo(70, 118); g.lineTo(46, 254); g.moveTo(w - 92, 2); g.lineTo(w - 70, 118); g.lineTo(w - 46, 254); g.stroke(); }
    else { for (let y = 18; y < 250; y += 34) rrect(g, cx - 6, y, 12, 22, 5), g.fill(); }                    // lights down the spine
    g.globalAlpha = 1;
  }
}
function drawHeadFront(g, sk, em) {
  const w = 128, h = 128, suit = sk.rainbow ? '#ffffff' : sk.suit;
  g.clearRect(0, 0, w, h);
  g.fillStyle = em ? '#000' : suit; g.fillRect(0, 0, w, h);
  if (!em) {
    g.fillStyle = '#f1c9a5'; g.beginPath(); g.moveTo(22, 74); g.lineTo(106, 74); g.lineTo(98, 128); g.lineTo(30, 128); g.closePath(); g.fill();
    g.fillStyle = 'rgba(214,120,96,.35)'; g.beginPath(); g.arc(40, 98, 8, 0, TAU); g.arc(88, 98, 8, 0, TAU); g.fill();                    // cheeks
    g.strokeStyle = '#7a3b2e'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(64, 92, 14, 0.14 * Math.PI, 0.86 * Math.PI); g.stroke();
    g.fillStyle = sk.suit2; g.fillRect(54, 0, 20, 28);
    g.fillStyle = sk.accent; g.fillRect(8, 70, 112, 5);
    g.fillStyle = '#0a1226'; rrect(g, 7, 27, 114, 44, 12); g.fill();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(0.3, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, 60);
  }
}
function drawHeadTop(g, sk) {
  const suit = sk.rainbow ? '#ffffff' : sk.suit;
  g.fillStyle = suit; g.fillRect(0, 0, 64, 64);
  g.fillStyle = sk.suit2; g.fillRect(26, 0, 12, 64);
  g.fillStyle = 'rgba(0,0,0,.28)'; for (const x of [8, 48]) for (let y = 40; y < 58; y += 6) g.fillRect(x, y, 9, 3);                      // cooling vents
  g.strokeStyle = sk.accent; g.lineWidth = 2; g.beginPath(); g.moveTo(26, 0); g.lineTo(26, 64); g.moveTo(38, 0); g.lineTo(38, 64); g.stroke();
}
function drawLimb(g, sk) {
  const suit = sk.rainbow ? '#ffffff' : sk.suit;
  g.fillStyle = suit; g.fillRect(0, 0, 64, 128);
  g.fillStyle = sk.suit2; g.fillRect(23, 0, 18, 128);
  g.fillStyle = sk.accent; g.fillRect(0, 14, 64, 6); g.fillRect(21, 0, 2, 128); g.fillRect(41, 0, 2, 128);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 108, 64, 20);                                                                              // darker toward the joint
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(0,0,0,.2)'); gr.addColorStop(0.3, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(0,0,0,.2)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
}
// engraved panel seams and rivets, shared by every armour piece as a bump map
const panelBump = (() => {
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#3a3a3a'; g.lineWidth = 3; rrect(g, 9, 9, 110, 110, 12); g.stroke();
  g.beginPath(); g.moveTo(9, 78); g.lineTo(119, 78); g.stroke();
  g.fillStyle = '#c8c8c8'; for (const [x, y] of [[20, 20], [108, 20], [20, 108], [108, 108]]) { g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
})();

/* a box with rounded edges. Faces keep the usual box order (+x, -x, +y, -y, +z, -z) and each still maps one whole texture. */
function rboxGeo(w, h, d, r, k = 2, top = 1, bot = 1) {
  const seg = 2 * k + 1, g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
  const half = [w / 2, h / 2, d / 2], size = [w, h, d], q = [0, 0, 0];
  r = Math.min(r, half[0] * 0.98, half[1] * 0.98, half[2] * 0.98);
  const line = (a, c) => {                       // move the grid lines so the outer k rows sit inside the rounded band
    const j = Math.round(((c + half[a]) / size[a]) * seg);
    return j <= k ? -half[a] + (r * j) / k : j >= seg - k ? half[a] - (r * (seg - j)) / k : c;
  };
  for (let i = 0; i < P.count; i++) {
    const n = [N.getX(i), N.getY(i), N.getZ(i)], p = [P.getX(i), P.getY(i), P.getZ(i)];
    for (let a = 0; a < 3; a++) q[a] = Math.abs(n[a]) > 0.5 ? p[a] : line(a, p[a]);
    const [x, y, z] = q;
    if (n[0] > 0.5) UV.setXY(i, (-z + half[2]) / d, (y + half[1]) / h); else if (n[0] < -0.5) UV.setXY(i, (z + half[2]) / d, (y + half[1]) / h);
    else if (n[1] > 0.5) UV.setXY(i, (x + half[0]) / w, 1 - (z + half[2]) / d); else if (n[1] < -0.5) UV.setXY(i, (x + half[0]) / w, (z + half[2]) / d);
    else if (n[2] > 0.5) UV.setXY(i, (x + half[0]) / w, (y + half[1]) / h); else UV.setXY(i, (-x + half[0]) / w, (y + half[1]) / h);
    const cx = clamp(x, -half[0] + r, half[0] - r), cy = clamp(y, -half[1] + r, half[1] - r), cz = clamp(z, -half[2] + r, half[2] - r);
    let dx = x - cx, dy = y - cy, dz = z - cz; const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) { dx /= len; dy /= len; dz /= len; } else { dx = n[0]; dy = n[1]; dz = n[2]; }
    const t = (cy + dy * r + half[1]) / h, sc = bot + (top - bot) * t;
    P.setXYZ(i, (cx + dx * r) * sc, cy + dy * r, (cz + dz * r) * sc); N.setXYZ(i, dx, dy, dz);
  }
  return g;
}
// a box drawn with several materials costs one draw per face; faces that share a material are gathered so it costs one per material
function regroup(g, mats) {
  const uniq = [], idx = g.index.array, out = new idx.constructor(idx.length), groups = []; let o = 0;
  for (const m of mats) if (!uniq.includes(m)) uniq.push(m);
  uniq.forEach((m, mi) => {
    const start = o;
    for (const gr of g.groups) if (mats[gr.materialIndex] === m) { out.set(idx.subarray(gr.start, gr.start + gr.count), o); o += gr.count; }
    groups.push([start, o - start, mi]);
  });
  g.setIndex(new THREE.BufferAttribute(out, 1)); g.clearGroups(); for (const gr of groups) g.addGroup(gr[0], gr[1], gr[2]);
  return uniq;
}
function rbox(w, h, d, r, mat, k = 2, top = 1, bot = 1) {
  const g = rboxGeo(w, h, d, r, k, top, bot); if (Array.isArray(mat)) mat = regroup(g, mat);
  const m = new THREE.Mesh(g, mat); m.userData.size = [w, h, d]; return m;
}
// small fixed pieces that hang off the same joint and share a material are fused into one mesh, to keep the runner cheap to draw
function mergeStatic(bone, stop) {
  const by = new Map(), inv = new THREE.Matrix4(), mm = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  bone.updateWorldMatrix(true, true); inv.copy(bone.matrixWorld).invert();
  const walk = (o) => { for (const ch of o.children) { if (stop.has(ch)) continue; if (ch.isMesh && !Array.isArray(ch.material) && !ch.userData.keep) { if (!by.has(ch.material)) by.set(ch.material, []); by.get(ch.material).push(ch); } walk(ch); } };
  walk(bone);
  for (const [mat, list] of by) {
    if (list.length < 2) continue;
    let nv = 0, ni = 0; for (const m of list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint16Array(ni); let vo = 0, io = 0;
    for (const m of list) {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      mm.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(mm);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mm); P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N[(vo + i) * 3] = v.x; N[(vo + i) * 3 + 1] = v.y; N[(vo + i) * 3 + 2] = v.z;
        if (u) { U[(vo + i) * 2] = u.getX(i); U[(vo + i) * 2 + 1] = u.getY(i); }
      }
      if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[io + i] = ix[i] + vo; io += ix.length; } else { for (let i = 0; i < p.count; i++) I[io + i] = vo + i; io += p.count; }
      vo += p.count;
    }
    for (const m of list) { m.removeFromParent(); m.geometry.dispose(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    bone.add(new THREE.Mesh(g, mat));
  }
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
  cv.tf = mkCanvas(320, 256); cv.tfe = mkCanvas(320, 256); cv.tb = mkCanvas(320, 256); cv.tbe = mkCanvas(320, 256);
  cv.hf = mkCanvas(128, 128); cv.hfe = mkCanvas(128, 128); cv.ht = mkCanvas(64, 64); cv.lb = mkCanvas(64, 128);
  // every suit material gets a rim light in the aura colour and the engraved panel seams
  const rim = (m) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uRim = hero.rimU;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
        .replace('#include <opaque_fragment>', 'float rimF = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);\noutgoingLight += uRim*(rimF*rimF*rimF);\n#include <opaque_fragment>');
    };
    return m;
  };
  const std = (o) => rim(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.4, metalness: 0.16, bumpMap: panelBump, bumpScale: 1.6 }, o)));
  M.suit = std({}); M.suit2 = std({});
  M.accent = std({ roughness: 0.3, metalness: 0.6 });
  M.dark = std({ color: 0x10131f, roughness: 0.55, metalness: 0.2, bumpMap: null });
  M.visor = rim(new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.7 }));
  M.glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  M.wing = new THREE.MeshBasicMaterial({ map: wingTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  M.torsoF = std({ map: canvasTex(cv.tf), emissiveMap: canvasTex(cv.tfe), emissive: 0xffffff, emissiveIntensity: 1.0, bumpMap: null });
  M.torsoB = std({ map: canvasTex(cv.tb), emissiveMap: canvasTex(cv.tbe), emissive: 0xffffff, emissiveIntensity: 1.25, bumpMap: null });
  M.headF = std({ map: canvasTex(cv.hf), emissiveMap: canvasTex(cv.hfe), emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.45, metalness: 0.08, bumpMap: null });
  M.headT = std({ map: canvasTex(cv.ht), bumpMap: null });
  M.limb = std({ map: canvasTex(cv.lb), bumpMap: null });
  const add = (parent, m, x, y, z) => { m.position.set(x, y, z); parent.add(m); return m; };
  const cyl = (rT, rB, h, mat, n = 14) => new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, n), mat);
  const limbMats = [M.limb, M.limb, M.suit, M.suit, M.limb, M.limb], B = hero.body;

  // Box face order: +x, -x, +y, -y, +z (back), -z (front). The runner faces -z.
  const torso = add(B, rbox(0.86, 0.68, 0.46, 0.1, [M.suit, M.suit, M.suit, M.suit, M.torsoB, M.torsoF], 2, 1, 0.8), 0, 1.33, 0); Pt.torso = torso;
  add(B, rbox(0.62, 0.26, 0.38, 0.08, M.suit2), 0, 0.87, 0);                                   // hips
  add(B, rbox(0.7, 0.1, 0.44, 0.04, M.accent, 1), 0, 0.985, 0);                                // belt
  add(B, rbox(0.15, 0.11, 0.05, 0.03, M.accent, 1), 0, 0.985, -0.215); add(B, rbox(0.07, 0.05, 0.02, 0.01, M.glow, 1), 0, 0.985, -0.245);                           // buckle
  add(B, cyl(0.13, 0.15, 0.12, M.dark), 0, 1.7, 0);                                            // neck
  // two thruster pods on the back, with a lit nozzle each
  for (const sx of [-1, 1]) {
    const pod = add(B, rbox(0.17, 0.42, 0.16, 0.06, M.suit2), sx * 0.21, 1.38, 0.27); pod.rotation.z = sx * 0.1;
    add(pod, rbox(0.19, 0.07, 0.18, 0.03, M.accent, 1), 0, 0.15, 0);
    add(pod, cyl(0.062, 0.075, 0.07, M.accent, 12), 0, -0.235, 0);
    add(pod, cyl(0.05, 0.05, 0.03, M.glow, 12), 0, -0.275, 0);
  }

  const headG = new THREE.Group(); headG.position.y = 1.72; B.add(headG); Pt.head = headG;
  const head = add(headG, rbox(0.68, 0.62, 0.64, 0.13, [M.suit, M.suit, M.headT, M.suit, M.headT, M.headF]), 0, 0.33, 0);
  add(headG, rbox(0.61, 0.21, 0.12, 0.055, M.visor), 0, 0.395, -0.285);                        // visor
  add(headG, rbox(0.64, 0.035, 0.1, 0.015, M.accent, 1), 0, 0.27, -0.285);                     // trim under the visor
  for (const sx of [-1, 1]) {                                                                   // ear pods
    const ear = add(headG, cyl(0.115, 0.115, 0.07, M.accent, 16), sx * 0.345, 0.37, 0.03); ear.rotation.z = Math.PI / 2;
    const dot = add(headG, cyl(0.05, 0.05, 0.02, M.glow, 12), sx * 0.385, 0.37, 0.03); dot.rotation.z = Math.PI / 2;
  }

  // headgear: one of these shows, depending on the suit
  const H = hero.heads, grp = (k) => { const g = new THREE.Group(); g.position.y = 0.64; headG.add(g); H[k] = g; return g; };
  const finShape = new THREE.Shape(); finShape.moveTo(-0.26, 0); finShape.lineTo(0.3, 0); finShape.lineTo(0.46, 0.34); finShape.lineTo(0.08, 0.13); finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); finGeo.translate(0, 0, -0.035); finGeo.rotateY(-Math.PI / 2);
  grp('fin').add(new THREE.Mesh(finGeo, M.accent));
  const ant = grp('antenna');
  for (const sx of [-1, 1]) {
    const rod = add(ant, cyl(0.02, 0.03, 0.36, M.accent, 8), sx * 0.2, 0.17, 0.08); rod.rotation.z = -sx * 0.22;
    add(ant, new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), M.glow), sx * 0.24, 0.37, 0.08);
  }
  const crest = grp('crest');
  for (let i = 0; i < 6; i++) { const h = 0.3 - Math.abs(i - 1.4) * 0.05, b = rbox(0.08, h, 0.1, 0.03, M.accent, 1); b.position.set(0, h / 2 - 0.02, -0.27 + i * 0.105); b.rotation.x = 0.3; crest.add(b); }
  const crown = grp('crown');
  for (const [x, z, h] of [[0, -0.25, 0.32], [-0.25, -0.06, 0.24], [0.25, -0.06, 0.24], [-0.21, 0.2, 0.18], [0.21, 0.2, 0.18]]) {
    add(crown, new THREE.Mesh(new THREE.ConeGeometry(0.085, h, 4), M.accent), x, h / 2 - 0.02, z);
    add(crown, new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M.glow), x, h - 0.01, z);
  }
  const halo = grp('halo'); const hr = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 32), M.glow); hr.rotation.x = Math.PI / 2; hr.position.y = 0.24; halo.add(hr);
  const horns = grp('horns');
  for (const sx of [-1, 1]) {
    const hn = add(horns, new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), M.accent), sx * 0.31, 0.1, 0); hn.rotation.z = -sx * 0.62;
    add(horns, new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), M.glow), sx * 0.44, 0.27, 0);
  }

  // arms and legs bend at the elbow and the knee
  const mkArm = (side) => {
    const g = new THREE.Group(); g.position.set(side * 0.555, 1.56, 0);
    const pad = add(g, new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, TAU, 0, Math.PI * 0.62), M.accent), side * 0.02, 0.0, 0); pad.scale.set(1.02, 0.82, 1.08);
    const upper = add(g, rbox(0.24, 0.44, 0.26, 0.07, limbMats), 0, -0.2, 0);
    const el = new THREE.Group(); el.position.y = -0.4; g.add(el);
    const fore = add(el, rbox(0.23, 0.36, 0.25, 0.07, limbMats), 0, -0.15, 0);
    add(el, rbox(0.28, 0.17, 0.3, 0.05, M.accent, 1), 0, -0.25, 0);                             // gauntlet
    add(el, rbox(0.288, 0.018, 0.308, 0.008, M.glow, 1), 0, -0.2, 0);
    add(el, rbox(0.25, 0.2, 0.27, 0.085, M.dark), 0, -0.42, 0);                                 // fist
    // evolution II: a glowing blade on each shoulder
    const cr = add(g, rbox(0.05, 0.24, 0.36, 0.02, M.glow, 1), side * 0.1, 0.2, 0.04); cr.rotation.x = -0.5; cr.userData.keep = true; hero.crests.push(cr);
    B.add(g); return [g, el, upper, fore];
  };
  const aL = mkArm(-1), aR = mkArm(1); Pt.armL = aL[0]; Pt.armR = aR[0]; Pt.elbL = aL[1]; Pt.elbR = aR[1];
  const mkLeg = (side) => {
    const g = new THREE.Group(); g.position.set(side * 0.2, 0.82, 0);
    const thigh = add(g, rbox(0.32, 0.46, 0.34, 0.08, limbMats), 0, -0.19, 0);
    const kn = new THREE.Group(); kn.position.y = -0.4; g.add(kn);
    const shin = add(kn, rbox(0.29, 0.34, 0.31, 0.07, limbMats), 0, -0.13, 0);
    add(kn, rbox(0.25, 0.17, 0.1, 0.04, M.accent, 1), 0, 0.0, -0.165);                          // knee pad
    add(kn, rbox(0.34, 0.13, 0.36, 0.05, M.accent, 1), 0, -0.255, 0);                           // boot cuff
    add(kn, rbox(0.33, 0.17, 0.5, 0.07, M.accent), 0, -0.33, -0.06);                            // foot
    add(kn, rbox(0.345, 0.045, 0.515, 0.02, M.dark, 1), 0, -0.402, -0.06);                      // sole
    add(kn, rbox(0.24, 0.05, 0.05, 0.02, M.glow, 1), 0, -0.34, 0.19);                           // heel light
    add(kn, rbox(0.2, 0.012, 0.32, 0.005, M.glow, 1), 0, -0.427, -0.06);                        // lit tread, seen when the foot kicks up
    B.add(g); return [g, kn, thigh, shin];
  };
  const lL = mkLeg(-1), lR = mkLeg(1); Pt.legL = lL[0]; Pt.legR = lR[0]; Pt.kneeL = lL[1]; Pt.kneeR = lR[1];
  hero.boxes.push(torso, head, aL[2], aR[2], aL[3], aR[3], lL[2], lR[2], lL[3], lR[3]);

  // evolution III: wings of light on the back
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * 0.16, 1.52, 0.37); B.add(pivot);
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75).translate(0.75, 0, 0), M.wing); wing.scale.x = side; wing.rotation.y = side * -0.5; pivot.add(wing);
    hero.wings.push(pivot);
  }

  // scarf: a short chain that flaps behind the neck
  let parent = new THREE.Group(); parent.position.set(0.1, 1.7, 0.2); B.add(parent); Pt.scarfRoot = parent;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group(); seg.position.z = i === 0 ? 0 : 0.19;
    const m = rbox(0.26 - i * 0.022, 0.04, 0.21, 0.015, M.suit2, 1); m.position.z = 0.1; seg.add(m);
    parent.add(seg); hero.scarf.push(seg); parent = seg;
  }

  const bones = [B, headG, ...Object.values(H), aL[0], aL[1], aR[0], aR[1], lL[0], lL[1], lR[0], lR[1]];
  const stop = new Set([...bones, Pt.scarfRoot, ...hero.wings]);
  for (const b of bones) mergeStatic(b, stop);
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
  M.visor.color.set(sk.visor).multiplyScalar(0.55); M.visor.emissive.set(sk.visor); M.visor.emissiveIntensity = 0.85;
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
const GHOSTS = 5, GBOX = 10;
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
    const m = hero.boxes[b], sz = m.userData.size;
    ghostMesh.setMatrixAt(g * GBOX + b, _gm.copy(m.matrixWorld).multiply(_gsc.makeScale(sz[0], sz[1], sz[2])));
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
const pose = { legL: 0, legR: 0, armL: 0, armR: 0, armZ: 0, lean: 0.2, roll: 0, flip: 0, kneeL: 0.3, kneeR: 0.3, elbL: 1, elbR: 1 };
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
  // knees fold while a leg swings forward; elbows are bent at a jog and straighten as the arms sweep back
  let kneeL = 0.2 + 1.2 * Math.max(0, c), kneeR = 0.2 + 1.2 * Math.max(0, -c), elbL = lerp(1.35, 0.3, sweep), elbR = elbL;
  if (move === 'ninja') { armL = -1.42 + c * 0.05; armR = -1.42 - c * 0.05; armZ = 0.16; lean += 0.14; elbL = elbR = 0.12; }
  else if (move === 'skater') { legL *= 1.15; legR *= 1.15; armL = -s * 0.5; armR = s * 0.5; armZ = 0.5 + Math.abs(s0) * 0.25; roll = s0 * 0.16; elbL = elbR = 0.6; kneeL = 0.45 + 0.5 * Math.max(0, c); kneeR = 0.45 + 0.5 * Math.max(0, -c); }
  else if (move === 'hero') { armR = 1.5 + c * 0.04; armL = -1.25; armZ = 0.1; lean += 0.08; elbR = 0.05; elbL = 0.5; }
  if (air) {
    hero.airT += dt;
    const up = clamp(G.vy / 14, -1, 1);
    legL = 1.0 - up * 0.25; legR = -0.55 - up * 0.2; armL = -0.5 - up * 0.9; armR = -0.5 - up * 0.9; armZ = 0.85; lean = 0.1 + sp * 0.2;
    kneeL = 1.35 - up * 0.2; kneeR = 0.55 + up * 0.3; elbL = elbR = 0.7;
  } else hero.airT = 0;
  if (blitz) { legL = 0.12 * s0; legR = -0.12 * s0; armL = 2.85; armR = 2.85; armZ = 0.12; lean = 1.22; roll = Math.sin(G.time * 22) * 0.06; kneeL = kneeR = 0.08; elbL = elbR = 0.05; }
  const k = 1 - Math.exp(-(blitz ? 20 : air ? 16 : 26) * dt);
  pose.legL += (legL - pose.legL) * k; pose.legR += (legR - pose.legR) * k; pose.armL += (armL - pose.armL) * k; pose.armR += (armR - pose.armR) * k;
  pose.kneeL += (kneeL - pose.kneeL) * k; pose.kneeR += (kneeR - pose.kneeR) * k; pose.elbL += (elbL - pose.elbL) * k; pose.elbR += (elbR - pose.elbR) * k;
  Pt.kneeL.rotation.x = -pose.kneeL; Pt.kneeR.rotation.x = -pose.kneeR; Pt.elbL.rotation.x = pose.elbL; Pt.elbR.rotation.x = pose.elbR;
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
  hero.rimU.value.copy(aura.material.color).multiplyScalar(0.4 + auraPow * 0.22);
  tubeU.uAura.value.copy(aura.material.color); tubeU.uAuraPow.value = (0.35 + auraPow * 0.55) * (G.air ? 0.45 : 1); tubeU.uTheta.value = G.theta;
  ribbonU.uGain.value = 0.38 + sp * 0.42 + od * 0.45;
  const spacing = 0.2 + sp * 0.22;                               // the trail always ends before it reaches the camera
  for (const r of ribbons) r.update(spacing);
}
