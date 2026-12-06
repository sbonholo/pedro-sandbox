// 3D models of every collectable object. Used in the museum, in the inspect view and in the Collection Room.
import * as THREE from '../three.js';
import * as T from '../core/textures.js';

const symCache = {};
export function symbolTexture(sym, bg = '#151009', fg = '#e2bb62') {
  const key = sym + bg + fg; if (symCache[key]) return symCache[key];
  const c = T.canvas(128), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(6, 6, 116, 116); T.drawSymbol(g, sym, 64, 64, 40, fg);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (symCache[key] = t);
}

export function makeArtifact(kind, m, o = {}) {
  const g = new THREE.Group(); const add = (geo, mat, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
  if (kind === 'medal') {
    const mat = o.sym === 'moon' ? new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 1, roughness: 0.25 }) : m.gold;
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 40), mat).rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(0.105, 0.012, 8, 40), mat);
    const face = new THREE.MeshStandardMaterial({ map: symbolTexture(o.sym, o.sym === 'moon' ? '#26303c' : '#3a2606', o.sym === 'moon' ? '#eef4ff' : '#ffd772'), metalness: 0.8, roughness: 0.3 });
    add(new THREE.CircleGeometry(0.09, 32), face, 0, 0, 0.0095); const back = add(new THREE.CircleGeometry(0.09, 32), face, 0, 0, -0.0095); back.rotation.y = Math.PI;
  } else if (kind === 'crank') {
    add(new THREE.BoxGeometry(0.05, 0.05, 0.08), m.brass); const arm = add(new THREE.BoxGeometry(0.2, 0.03, 0.02), m.brass, 0.09, 0, 0.04); const h = add(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 12), m.woodDark, 0.18, 0, 0.1); h.rotation.x = Math.PI / 2;
  } else if (kind === 'key') {
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 10), m.gold).rotation.z = Math.PI / 2; add(new THREE.BoxGeometry(0.03, 0.05, 0.01), m.gold, 0.11, -0.03, 0); add(new THREE.BoxGeometry(0.02, 0.035, 0.01), m.gold, 0.07, -0.022, 0);
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.03 : 0.07; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
    const star = add(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), m.gold, -0.18, 0, -0.008); add(new THREE.OctahedronGeometry(0.018), m.gem(0x4aa8ff), -0.18, 0, 0.012);
  } else if (kind === 'plate') {
    add(new THREE.CylinderGeometry(0.16, 0.16, 0.014, 48), m.bronze).rotation.x = Math.PI / 2;
    const c = T.canvas(512), cg = c.getContext('2d'); cg.fillStyle = '#5a4026'; cg.fillRect(0, 0, 512, 512); cg.strokeStyle = '#e9c97a'; cg.fillStyle = '#e9c97a';
    [230, 160, 90].forEach((r, i) => { cg.lineWidth = 4; cg.beginPath(); cg.arc(256, 256, r, 0, 7); cg.stroke(); if (o.syms) T.drawSymbol(cg, o.syms[i], 256, 256 - r + 34, 24, '#ffe6a0'); });
    cg.beginPath(); cg.moveTo(256, 4); cg.lineTo(244, 24); cg.lineTo(268, 24); cg.fill(); cg.font = '22px Georgia'; cg.textAlign = 'center'; cg.fillText('C . C', 256, 264);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; g.userData.tex = t;
    add(new THREE.CircleGeometry(0.155, 48), new THREE.MeshStandardMaterial({ map: t, metalness: 0.85, roughness: 0.35 }), 0, 0, 0.008);
  } else if (kind === 'astrolabe') {
    const rings = []; [[0.2, 0, 0], [0.165, Math.PI / 2, 0.5], [0.13, 0.4, 1.3]].forEach(([r, rx, ry]) => { const piv = new THREE.Group(); piv.rotation.set(rx, ry, 0); const tr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 10, 64), m.gold); tr.castShadow = true; piv.add(tr); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const tick = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.02, 0.026), m.brass); tick.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); tick.rotation.z = a; piv.add(tick); } g.add(piv); rings.push(piv); });
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.44, 6), m.brass); const core = add(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ color: 0x9fd0ff, emissive: 0x5aa6ff, emissiveIntensity: 3.5, roughness: 0.1, flatShading: true })); core.castShadow = false;
    add(new THREE.CylinderGeometry(0.06, 0.09, 0.03, 24), m.gold, 0, -0.235, 0);
    g.userData.spin = (dt) => { rings[0].rotation.y += dt * 0.5; rings[1].rotation.z += dt * 0.8; rings[2].rotation.x += dt * 1.1; core.rotation.y -= dt; };
  } else if (kind === 'gem') {
    const gm = add(new THREE.OctahedronGeometry(0.07, 0), m.gem(o.color || 0x1fbf6a)); gm.scale.set(1, 1.35, 1); add(new THREE.TorusGeometry(0.05, 0.008, 8, 24), m.gold, 0, -0.085, 0).rotation.x = Math.PI / 2;
  } else if (kind === 'ring') {
    add(new THREE.TorusGeometry(0.05, 0.012, 12, 32), m.gold); add(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 20), m.gold, 0, 0.06, 0); add(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 16), m.gem(0x224a9c), 0, 0.066, 0);
  } else if (kind === 'sigil') {
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 6), m.gold).rotation.x = Math.PI / 2; add(new THREE.CircleGeometry(0.036, 6), new THREE.MeshStandardMaterial({ map: symbolTexture('star', '#0d1a2c', '#bfe0ff'), emissive: 0x4a80c8, emissiveIntensity: 0.9, emissiveMap: symbolTexture('star', '#0d1a2c', '#bfe0ff') }), 0, 0, 0.005);
  } else if (kind === 'coin') {
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 16), m.gold).rotation.x = Math.PI / 2;
  } else if (kind === 'painting') {
    const t = new THREE.CanvasTexture(T.paintSeascape(256, 384, 404)); t.colorSpace = THREE.SRGBColorSpace; add(new THREE.PlaneGeometry(0.24, 0.36), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), 0, 0, 0.012); add(new THREE.BoxGeometry(0.3, 0.42, 0.02), m.gold);
  } else if (kind === 'bust') {
    const sk = add(new THREE.SphereGeometry(0.07, 16, 12), m.statue, 0, 0.1, 0); sk.scale.y = 1.15; add(new THREE.CylinderGeometry(0.03, 0.04, 0.07, 12), m.statue, 0, 0.01, 0); const sh = add(new THREE.SphereGeometry(0.12, 16, 10, 0, 6.283, 0, 1.57), m.statue, 0, -0.1, 0); sh.scale.set(1.1, 0.7, 0.7); add(new THREE.ConeGeometry(0.014, 0.04, 8), m.statue, 0, 0.1, 0.07).rotation.x = 1.57;
  }
  return g;
}
