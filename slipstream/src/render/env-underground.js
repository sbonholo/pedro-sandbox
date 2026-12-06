// Neon Underground Circuit: a closed concrete tunnel circuit. Glowing kerbs, wall light lines,
// ribbed pillars, ceiling light bars, giant lit ring arches over the road, LED screens and
// hazard stripes. No sky: fog fades to black.

import * as THREE from '../three.js';
import { ribbon, along, WALL } from './world.js';
import { instanced, envScene } from './env-common.js';
import { concreteTexture, neonTexture } from './textures.js';
import { rng } from '../core/util.js';

const SCREENS = [['UNDERGROUND', '#21e6ff'], ['APEX DRIFT', '#ff2bd6'], ['ドリフト', '#ffd21f'], ['SECTOR B', '#3cff8f'], ['NO LIMIT', '#ff4d6d'], ['地下', '#b04bff']];

export function buildUnderground(world, track, q) {
  const r = rng(track.def.seed);
  const conc = concreteTexture(110);
  const wallMat = new THREE.MeshStandardMaterial({ map: conc, roughness: 0.9, metalness: 0.02, color: 0x5c6068, side: THREE.DoubleSide });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.95, side: THREE.DoubleSide });
  const H = 7.6;

  for (const side of [1, -1]) {
    world.mesh(ribbon(track, [[WALL, 0], [WALL, 0.4], [WALL + 0.12, 0.55], [WALL + 0.12, H]], { side, vScale: 4 }), wallMat, { receive: true });
    // hazard band at the base of the wall
    world.mesh(ribbon(track, [[WALL - 0.002, 0.05], [WALL - 0.002, 0.38]], { side, vScale: 1.2 }), new THREE.MeshStandardMaterial({ map: hazardTexture(), roughness: 0.7, side: THREE.DoubleSide }));
    // light lines along the wall (cyan high, magenta low)
    world.mesh(ribbon(track, [[WALL + 0.1, 3.0], [WALL + 0.1, 3.12]], { side }), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.8, 2.4), side: THREE.DoubleSide }));
    world.mesh(ribbon(track, [[WALL - 0.01, 0.62], [WALL - 0.01, 0.68]], { side }), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.3, 1.8), side: THREE.DoubleSide }));
    // glowing kerb at the road edge
    world.mesh(ribbon(track, [[-0.42, 0.07], [0.15, 0.1]], { side, vScale: 2 }), new THREE.MeshBasicMaterial({ map: kerbTexture(), color: new THREE.Color(0.9, 0.9, 0.9), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  }
  // ceiling
  world.mesh(ribbon(track, [[10, H + 0.4], [-10, H + 0.4]], { side: 0, vScale: 6 }), ceilMat);

  // pillars (ribs) along the walls, ceiling beams and light bars
  const ribs = [], beams = [], bars = [];
  along(track, 12, (s, p) => {
    for (const side of [1, -1]) {
      const off = side * (p.hw + WALL + 0.2);
      ribs.push({ x: p.x + p.fz * off, y: p.y, z: p.z - p.fx * off, ry: p.heading, sy: H });
    }
    beams.push({ x: p.x, y: p.y + H - 0.2, z: p.z, ry: p.heading, sx: (p.hw + WALL + 0.4) * 2 });
  });
  along(track, 12, (s, p) => {
    bars.push({ x: p.x, y: p.y + H - 0.55, z: p.z, ry: p.heading, sx: p.hw * 1.3 });
    if (Math.round(s / 12) % 2 === 0) {
      world.lamps.push({ x: p.x, y: p.y + H - 1.2, z: p.z, color: new THREE.Color(0.85, 0.92, 1), power: 38, range: 28 });
      world.streaks.push({ x: p.x, z: p.z, groundY: p.y, color: new THREE.Color(0.7, 0.85, 1), size: 1.1, width: p.hw * 0.9 });
    }
  }, 6);
  const ribG = new THREE.BoxGeometry(0.6, 1, 0.8); ribG.translate(0, 0.5, 0);
  instanced(world, ribG, new THREE.MeshStandardMaterial({ map: conc, color: 0x6c7078, roughness: 0.9 }), ribs);
  const beamG = new THREE.BoxGeometry(1, 0.5, 0.7);
  instanced(world, beamG, new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.7, metalness: 0.5 }), beams);
  instanced(world, new THREE.BoxGeometry(1, 0.08, 0.35), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.9) }), bars);

  // giant ring arches with a slow colour chase
  const ringMats = [];
  along(track, 170, (s, p) => {
    const rad = p.hw + WALL + 0.2;
    const g = new THREE.TorusGeometry(rad, 0.25, 8, 40, Math.PI);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.8, 2.6) });
    const m = new THREE.Mesh(g, mat);
    m.position.set(p.x, p.y + 0.2, p.z); m.rotation.y = p.heading + Math.PI / 2;
    // torus arc lies in its own xy plane: stand it up across the road
    m.rotation.order = 'YXZ'; m.rotation.set(0, p.heading, 0);
    m.scale.set(1, (H - 0.6) / rad, 1);
    world.group.add(m);
    ringMats.push(mat);
    world.lamps.push({ x: p.x, y: p.y + 4, z: p.z, color: new THREE.Color(0.3, 0.9, 1.4), power: 120, range: 40 });
    world.streaks.push({ x: p.x + p.fz * (rad - 1), z: p.z - p.fx * (rad - 1), groundY: p.y, color: new THREE.Color(0.2, 0.8, 1.2), size: 1.2, width: 1 });
    world.streaks.push({ x: p.x - p.fz * (rad - 1), z: p.z + p.fx * (rad - 1), groundY: p.y, color: new THREE.Color(0.2, 0.8, 1.2), size: 1.2, width: 1 });
  }, 60);
  const hue = new THREE.Color();
  world.updaters.push((dt, time) => {
    ringMats.forEach((m, i) => { hue.setHSL((time * 0.05 + i * 0.13) % 1, 1, 0.5); m.color.copy(hue).multiplyScalar(2.6); });
  });

  // LED screens on the walls
  let k = 0;
  along(track, 110, (s, p) => {
    const side = k % 2 ? 1 : -1;
    const [text, col] = SCREENS[k++ % SCREENS.length];
    const off = side * (p.hw + WALL - 0.02);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), new THREE.MeshBasicMaterial({ map: neonTexture(text, col, k), color: new THREE.Color(2, 2, 2) }));
    m.position.set(p.x + p.fz * off, p.y + 4.6, p.z - p.fx * off);
    m.rotation.y = p.heading + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    world.group.add(m);
    world.streaks.push({ x: p.x + p.fz * off * 0.8, z: p.z - p.fx * off * 0.8, groundY: p.y, color: new THREE.Color(col).multiplyScalar(0.8), size: 1.3, width: 2.4 });
  }, 40);

  void r; void q;

  return {
    fog: new THREE.FogExp2(0x05070c, 0.0075),
    hemi: [0x2a3550, 0x0a0a0c, 0.45],
    moon: { color: 0x8090b0, intensity: 0.0, dir: [0.2, 1, 0.1] },
    exposure: 0.9,
    smokeTint: 0x8a96aa,
    background: 0x020306,
    envScene: () => envScene(null, [
      { w: 60, h: 2, color: 0xdfe8ff, az: 0, el: 60, power: 1.4 }, { w: 60, h: 2, color: 0xdfe8ff, az: 90, el: 60, power: 1.4 },
      { w: 40, h: 2, color: 0x21e6ff, az: 60, el: 5, power: 3 }, { w: 40, h: 2, color: 0xff2bd6, az: -120, el: 2, power: 3 },
      { w: 16, h: 6, color: 0xffd21f, az: 170, el: 12, power: 2 },
    ]),
  };
}

function hazardTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#d9a520'; g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#111';
  for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 48, 0); g.lineTo(x + 32, 0); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.rotation = Math.PI / 2;
  return t;
}

function kerbTexture() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#21e6ff'; g.fillRect(0, 0, 16, 32);
  g.fillStyle = '#ff2bd6'; g.fillRect(0, 32, 16, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
