// The look of each arena: its colours, light, fog, and which material every kind of floor uses.
// Materials are physically based: each takes its colour, bump and roughness/metal maps from textures.js.
import * as THREE from '../three.js';

export const THEMES = {
  vertical: {
    sky: [0x05070f, 0x0d1730, 0x1b2c55], fog: [0x0a1226, 0.0085], exposure: 1.05, bloom: [0.34, 0.55, 0.92],
    sun: { color: 0xdfe9ff, power: 2.3, dir: [0.35, 1, 0.25] }, hemi: [0x7d9cff, 0x10131f, 0.75],
    env: { top: 0x1a2a55, mid: 0x0c1226, low: 0x05060c, boxes: [[0xbcd4ff, 9, 0.8, 0.5], [0xffc978, 5, -0.6, 0.15], [0x8fb6ff, 4, 0.1, -0.4]] },
    accent: 0xffb422, strip: [0.55, 0.8, 1.6], deck: { floor: ['alu', 0xffffff], floor2: ['carbon', 0xffffff, { clearcoat: 1 }], pad: ['paint', 0xe89a1a], elev: ['plate', 0xd8dde6], bridge: ['alu', 0xdfe6f2], island: ['concrete', 0xc9d2e2], disc: ['plate', 0xcfd6e6], belt: ['belt', 0xffffff], rest: ['carbon', 0xffffff, { clearcoat: 1 }] },
    trim: ['paint', 0x1c2b4d], under: 0x10182c, glass: 0x9cc8ff,
  },
  industrial: {
    sky: [0x0b0806, 0x1c130c, 0x3a2414], fog: [0x1a120c, 0.009], exposure: 1.0, bloom: [0.3, 0.6, 1.0],
    sun: { color: 0xffd9a6, power: 2.5, dir: [-0.45, 1, 0.3] }, hemi: [0xffc48a, 0x120c08, 0.55],
    env: { top: 0x2a1c12, mid: 0x150e09, low: 0x241006, boxes: [[0xffd7a0, 10, -0.6, 0.6], [0xff8a3c, 3, 0.5, -0.5], [0xcfe0ff, 3, 0.7, 0.3]] },
    accent: 0xffb422, strip: [1.7, 0.95, 0.3], deck: { floor: ['concrete', 0xd9d2c8], floor2: ['plate', 0xe6e0d6], gear: ['plate', 0xd9cfc0], grate: ['grate', 0xffffff], belt: ['belt', 0xffffff], elev: ['paint', 0xe0a516], pad: ['paint', 0xd9601c], bridge: ['grate', 0xffffff], island: ['concrete', 0xcfc6b8], disc: ['plate', 0xd9cfc0], rest: ['plate', 0xd9cfc0] },
    trim: ['paint', 0x3b3f45], under: 0x17130f, glass: 0xffd9a8,
  },
  skyline: {
    sky: [0x2f6fd6, 0x8fc3f5, 0xf3e7d2], fog: [0xbfd9f2, 0.0016], exposure: 0.74, bloom: [0.1, 0.4, 3.2], envK: 0.55,
    sun: { color: 0xfff1d8, power: 2.5, dir: [0.55, 0.62, 0.4] }, hemi: [0xbcdcff, 0x8a94a6, 0.6],
    env: { top: 0x3f7ee0, mid: 0xb9dcff, low: 0xe9eef5, boxes: [[0xfff3d6, 24, 0.55, 0.4], [0xffffff, 3, -0.5, -0.3]] },
    accent: 0x2f8fff, strip: [0.5, 1.0, 1.9], deck: { floor: ['marble', 0xffffff], floor2: ['marble', 0xaebbd0], island: ['concrete', 0xf1f3f6], bridge: ['alu', 0xffffff], pad: ['paint', 0xf5f7fb], elev: ['plate', 0xf0f2f5], disc: ['alu', 0xffffff], belt: ['belt', 0xffffff], rest: ['marble', 0xaebbd0] },
    trim: ['paint', 0xf0f3f8], under: 0x6f7b90, glass: 0xbfe4ff,
  },
  aqua: {
    sky: [0x021a2e, 0x06405e, 0x0d7a8c], fog: [0x06384f, 0.0075], exposure: 1.02, bloom: [0.24, 0.5, 1.15],
    sun: { color: 0xbff4ff, power: 2.3, dir: [0.1, 1, 0.2] }, hemi: [0x66e0ff, 0x062233, 0.95],
    env: { top: 0x0d6f8a, mid: 0x063a55, low: 0x021a2a, boxes: [[0xc8fbff, 9, 0.2, 0.9], [0x39d6ff, 3, -0.7, 0.1], [0xfff0c8, 2.5, 0.6, -0.5]] },
    accent: 0x3ff0d0, strip: [0.4, 1.7, 1.5], deck: { floor: ['mosaic', 0xf2fbff], floor2: ['mosaic', 0x7fd6e6], top: ['marble', 0xf4fbff], disc: ['paint', 0xff7d5c], lily: ['plastic', 0x9fe04a], tower: ['mosaic', 0x2b7fb0], bridge: ['alu', 0xe6fbff], pad: ['paint', 0xffc247], island: ['concrete', 0xd8eef2], belt: ['belt', 0xffffff], elev: ['plate', 0xe0f2f5], rest: ['mosaic', 0x7fd6e6] },
    trim: ['paint', 0x0f6676], under: 0x063042, glass: 0x9ff3ff,
  },
};

export function makeMaterials(T, themeId, Q) {
  const th = THEMES[themeId];
  const std = (name, color = 0xffffff, o = {}) => {
    const t = T[name], Cls = o.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const m = new Cls(Object.assign({ color, map: t.map, normalMap: Q.normals ? t.normalMap : null, roughnessMap: t.orm, metalnessMap: t.orm, aoMap: t.orm, roughness: 1, metalness: 1, envMapIntensity: 1 }, o.clearcoat ? { clearcoat: 1, clearcoatRoughness: 0.12 } : {}, o.extra || {}));
    if (t.alpha) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; m.alphaToCoverage = Q.msaa > 0; }
    if (t.emissiveMap) { m.emissiveMap = t.emissiveMap; m.emissive = new THREE.Color(o.emissive || 0xffffff); m.emissiveIntensity = o.glow || 1.6; }
    return m;
  };
  const M = { theme: th, deck: {} };
  for (const k in th.deck) { const d = th.deck[k]; M.deck[k] = std(d[0], d[1], d[2] || {}); }
  M.deck.glass = new THREE.MeshStandardMaterial({ color: th.glass, transparent: true, opacity: 0.34, roughnessMap: T.smudge.orm, roughness: 1, metalness: 0.92, envMapIntensity: 1.5, depthWrite: false });
  M.trim = std(th.trim[0], th.trim[1]);
  M.trimGlass = std('alu', 0xdfe9f5);
  M.hazard = std('hazard');
  M.under = new THREE.MeshStandardMaterial({ color: th.under, roughness: 0.7, metalness: 0.6 });
  M.steel = std('steel');
  M.alu = std('alu');
  M.dark = std('paint', 0x23272e);
  M.rubber = std('rubber');
  M.barLo = std('paint', 0xff7a1a, { extra: { emissive: new THREE.Color(0xff5a00), emissiveIntensity: 0.22 } });
  M.barHi = std('paint', 0x2f9bff, { extra: { emissive: new THREE.Color(0x0a6cff), emissiveIntensity: 0.25 } });
  M.barCap = std('rubber');
  M.panel = std('panel', 0xffffff, { emissive: th.accent, glow: 2.2 });
  M.panelCool = std('panel', 0xffffff, { emissive: new THREE.Color().setRGB(th.strip[0], th.strip[1], th.strip[2]).getHex(), glow: 1.4 });
  M.concrete = std('concrete', 0xb8b2a8);
  M.crate = std('paint', 0xc9361c);
  M.accent = std('paint', th.accent);
  return M;
}

// The sky and lights of the arena as a tiny scene, baked into a reflection map so metal and glass have something to mirror.
export function makeEnvironment(renderer, themeId) {
  const th = THEMES[themeId], e = th.env, scene = new THREE.Scene();
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
  const hex = (h) => '#' + h.toString(16).padStart(6, '0');
  gr.addColorStop(0, hex(e.top)); gr.addColorStop(0.5, hex(e.mid)); gr.addColorStop(1, hex(e.low)); g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  for (const [col, power, ax, ay] of e.boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(power), side: THREE.DoubleSide }));
    const a = ax * Math.PI, el = 0.5 + ay * 0.9;
    m.position.set(Math.cos(a) * 40 * Math.cos(el), 40 * Math.sin(el), Math.sin(a) * 40 * Math.cos(el)); m.lookAt(0, 0, 0); scene.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(scene, 0.035);
  pm.dispose(); t.dispose();
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt;
}
