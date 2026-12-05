// Ancient places to find. Each one is hand-built from simple stone shapes.
// Undiscovered landmarks send a faint light into the sky so explorers have something to walk towards.
import * as THREE from '../three.js';
import { mulberry32 } from '../core/rng.js';
import { part, merge, xf, roughen } from '../core/geo.js';
import { heightAt, SITES, FALLS } from './heightfield.js';
import { emit } from '../core/events.js';

export const LANDMARKS = [
  { id: 'arrival', site: 'spawn', name: 'Arrival Stone', radius: 9,
    desc: 'A ring of standing stones around a crystal-tipped needle. Every explorer in this region wakes here.',
    why: 'The first landmark recorded in the Ancient Wilderness.' },
  { id: 'gate', site: 'gate', name: 'The Sunken Gate', radius: 13,
    desc: 'A great stone doorway standing in the shallows of the lake. Whatever road it guarded is under water now.',
    why: 'Proof that someone built here long before the explorers came.' },
  { id: 'falls', site: 'falls', name: 'Whisper Falls', radius: 17,
    desc: 'A stream drops off the eastern plateau into a clear pond. Crystals grow on the wet rock beside it.',
    why: 'The first fresh water found in the region.' },
  { id: 'tower', site: 'tower', name: 'Old Watchtower', radius: 13,
    desc: 'A broken round tower on the western hill. From its foot you can see the lake, the mountains and the far coast.',
    why: 'The best lookout in the lowlands.' },
  { id: 'hollow', site: 'hollow', name: 'Crystal Hollow', radius: 13,
    desc: 'A sunken glade under the mountains where a giant crystal has pushed up through the ground.',
    why: 'The richest crystal field found so far.' },
  { id: 'beacon', site: 'beacon', name: "Hermit's Beacon", radius: 12,
    desc: 'A lonely stone beacon on an islet off the south-west headland. The only way across the channel is to build a bridge.',
    why: 'The first place in the region reached by a player-built bridge.' },
];

const STONE = ['#9c968a', '#8a857b', '#a8a294', '#7f7b70', '#8f9479'];

export class Landmarks {
  constructor(scene, colliders) {
    const rnd = mulberry32(31337);
    const st = () => STONE[Math.floor(rnd() * STONE.length)];
    const stoneMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: new THREE.Color('#35cdbf'), emissiveIntensity: 1.1 });
    this.glowMat = glowMat;
    this.discovered = {};
    this.beams = {};
    this.t = 0;
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);

    const place = (site, ry, stone, glow, cols) => {
      const s = SITES[site], y = heightAt(s.x, s.z);
      const add = (parts, mat) => {
        if (!parts.length) return;
        const m = new THREE.Mesh(merge(parts), mat);
        m.position.set(s.x, y, s.z); m.rotation.y = ry;
        m.castShadow = true; m.receiveShadow = mat === stoneMat;
        m.updateMatrix(); m.matrixAutoUpdate = false;
        scene.add(m);
      };
      add(stone, stoneMat); add(glow, glowMat);
      const c = Math.cos(ry), sn = Math.sin(ry);
      for (const [lx, lz, r] of cols) colliders.add({ x: s.x + lx * c + lz * sn, z: s.z - lx * sn + lz * c, r });
    };

    // Arrival Stone
    {
      const stone = [part(cyl(4.6, 5.0, 0.35, 14), '#8f897d', xf(0, 0.1, 0), 0.06, rnd),
        part(cyl(0.28, 0.75, 6, 4), '#a39d90', xf(0, 3.2, 0, 1, 1, 1, 0, 0.785, 0), 0.05, rnd)];
      const cols = [[0, 0, 0.95]];
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + 0.2, h = 2.2 + rnd() * 1.3, fallen = i === 5;
        const x = Math.cos(a) * 7.2, z = Math.sin(a) * 7.2;
        stone.push(part(box(1.0, h, 0.6), st(), fallen ? xf(x, 0.25, z, 1, 1, 1, 0, -a, 1.5) : xf(x, h / 2 - 0.3, z, 1, 1, 1, (rnd() - 0.5) * 0.14, -a + 1.571, (rnd() - 0.5) * 0.14), 0.07, rnd));
        cols.push([x, z, fallen ? 1.2 : 0.7]);
      }
      place('spawn', 0, stone, [part(new THREE.OctahedronGeometry(0.5, 0), '#9ff5ea', xf(0, 6.85, 0, 1, 1.9, 1), 0.1, rnd)], cols);
    }
    // The Sunken Gate
    {
      const stone = [
        part(box(1.4, 7.6, 1.4), st(), xf(-3, 3.4, 0), 0.07, rnd), part(box(1.4, 7.6, 1.4), st(), xf(3, 3.4, 0), 0.07, rnd),
        part(box(8.8, 1.2, 1.7), '#a39d90', xf(0, 7.75, 0, 1, 1, 1, 0, 0, 0.035), 0.07, rnd),
        part(box(1.9, 0.5, 1.9), '#8a857b', xf(-3, 0.1, 0), 0.07, rnd), part(box(1.9, 0.5, 1.9), '#8a857b', xf(3, 0.1, 0), 0.07, rnd),
        part(box(5.2, 0.3, 2.4), '#8f897d', xf(0, 0.0, 2.2), 0.07, rnd),
        part(box(1.2, 1.2, 2.6), st(), xf(-5.2, 0.2, -3.5, 1, 1, 1, 0.3, 0.6, 0.2), 0.07, rnd),
      ];
      const cols = [[-3, 0, 1.15], [3, 0, 1.15], [-5.2, -3.5, 1.3]];
      for (let i = 0; i < 4; i++) {
        const h = 1.0 + rnd() * 2.2, x = i % 2 ? 3 : -3, z = 5 + Math.floor(i / 2) * 4.5;
        stone.push(part(cyl(0.5, 0.6, h, 8), st(), xf(x, h / 2 - 0.3, z), 0.07, rnd));
        cols.push([x, z, 0.7]);
      }
      const dx = SITES.gate.x - SITES.lake.x, dz = SITES.gate.z - SITES.lake.z;
      place('gate', Math.atan2(dx, dz), stone, [], cols);
    }
    // Old Watchtower
    {
      const stone = [part(cyl(3.4, 4.1, 9, 12), '#96907f', xf(0, 4.4, 0), 0.07, rnd), part(cyl(3.72, 3.78, 0.45, 12), '#857f72', xf(0, 6.1, 0), 0.05, rnd),
        part(box(1.3, 2.5, 0.5), '#2b2723', xf(0, 1.2, 3.92), 0, rnd)];
      for (let i = 0; i < 8; i++) {
        const a = i * 0.56 - 0.4, h = 0.8 + rnd() * 2.2;
        stone.push(part(box(1.25, h, 0.85), st(), xf(Math.cos(a) * 3.05, 8.9 + h / 2, Math.sin(a) * 3.05, 1, 1, 1, 0, -a + 1.571, 0), 0.07, rnd));
      }
      for (let i = 0; i < 7; i++) {
        const a = rnd() * 6.283, r = 5 + rnd() * 3, s = 0.5 + rnd() * 0.7;
        stone.push(part(roughen(new THREE.IcosahedronGeometry(1, 0), 0.2, rnd), st(), xf(Math.cos(a) * r, s * 0.3, Math.sin(a) * r, s, s * 0.7, s), 0.08, rnd));
      }
      place('tower', 0.6, stone, [], [[0, 0, 4.25]]);
    }
    // Crystal Hollow
    {
      const stone = [], glow = [], cols = [[0, 0, 1.9]];
      for (let i = 0; i < 3; i++) {
        const a = 0.5 + i * 2.1, x = Math.cos(a) * 6.2, z = Math.sin(a) * 6.2;
        stone.push(part(box(1.3, 5.2, 0.85), st(), xf(x, 2.3, z, 1, 1, 1, Math.sin(a) * 0.2, -a + 1.571, -Math.cos(a) * 0.2), 0.07, rnd));
        cols.push([x, z, 0.95]);
      }
      const shards = [[0, 0, 1.15, 6.8, 0, 0], [0.9, 0.3, 0.8, 4.6, 0.3, -0.35], [-0.8, 0.5, 0.7, 4.0, 0.25, 0.4], [0.2, -0.9, 0.75, 4.3, -0.4, 0.1], [-0.5, -0.6, 0.5, 2.8, -0.3, 0.5]];
      shards.forEach(([x, z, r, h, rx, rz], i) => glow.push(part(new THREE.ConeGeometry(r, h, 6).translate(0, h / 2, 0), ['#8ff0e4', '#63d8cc', '#b4f7ef', '#55c8c0', '#7fe8dc'][i], xf(x, -0.3, z, 1, 1, 1, rx, 0, rz), 0.12, rnd)));
      place('hollow', 0, stone, glow, cols);
    }
    // Hermit's Beacon
    {
      const stone = [part(cyl(3.2, 3.5, 0.5, 10), '#8a857b', xf(0, 0.15, 0), 0.06, rnd), part(cyl(2.6, 2.8, 0.5, 10), '#96907f', xf(0, 0.6, 0), 0.06, rnd),
        part(cyl(1.5, 2.0, 6.6, 10), '#a39d90', xf(0, 4.1, 0), 0.07, rnd), part(cyl(2.3, 2.0, 0.5, 10), '#857f72', xf(0, 7.6, 0), 0.06, rnd),
        part(new THREE.ConeGeometry(2.5, 1.6, 10), '#6f6a60', xf(0, 10.45, 0), 0.07, rnd)];
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; stone.push(part(box(0.3, 1.9, 0.3), '#7f7b70', xf(Math.cos(a) * 1.8, 8.75, Math.sin(a) * 1.8), 0.05, rnd)); }
      place('beacon', 0.3, stone, [part(new THREE.OctahedronGeometry(0.75, 0), '#b4f7ef', xf(0, 8.7, 0, 1, 1.5, 1), 0.1, rnd)], [[0, 0, 2.9]]);
    }
    // Whisper Falls: rocks at the spring and around the pond
    {
      const stone = [], cols = [], s = SITES.falls, y0 = heightAt(s.x, s.z);
      const rock = (wx, wz, sc) => {
        const lx = wx - s.x, lz = wz - s.z;
        stone.push(part(roughen(new THREE.IcosahedronGeometry(1, 1), 0.22, rnd), st(), xf(lx, heightAt(wx, wz) - y0 + sc * 0.25, lz, sc * 1.1, sc * 0.75, sc), 0.1, rnd));
        cols.push([lx, lz, sc * 0.95]);
      };
      rock(FALLS.x1 + 3.4, s.z - 3.6, 1.7); rock(FALLS.x1 + 3.8, s.z + 3.5, 1.5); rock(FALLS.x1 + 6.2, s.z, 2.0);
      rock(s.x - 8, s.z - 6, 1.2); rock(s.x - 9.5, s.z + 4, 1.0); rock(s.x - 2, s.z + 10.5, 1.3); rock(s.x - 1, s.z - 10.5, 1.1);
      place('falls', 0, stone, [], cols);
    }

    // Light beams
    const beamGeo = new THREE.CylinderGeometry(0.55, 0.55, 150, 8, 1, true);
    const fadeCv = document.createElement('canvas'); fadeCv.width = 4; fadeCv.height = 64;
    const fg = fadeCv.getContext('2d'), grad = fg.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, '#000'); grad.addColorStop(0.55, '#666'); grad.addColorStop(1, '#fff');
    fg.fillStyle = grad; fg.fillRect(0, 0, 4, 64);
    const fade = new THREE.CanvasTexture(fadeCv);
    for (const L of LANDMARKS) {
      const s = SITES[L.site];
      L.x = s.x; L.z = s.z; L.y = heightAt(s.x, s.z);
      const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: '#9ff5ea', alphaMap: fade, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      m.position.set(s.x, L.y + 78, s.z);
      m.renderOrder = 4;
      scene.add(m);
      this.beams[L.id] = m;
    }
  }

  update(dt, pos, night, who, day) {
    this.t += dt;
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 1.6);
    this.glowMat.emissiveIntensity = 0.9 + pulse * 0.5 + night * 0.5;
    for (const L of LANDMARKS) {
      const b = this.beams[L.id];
      if (!b.visible) continue;
      b.material.opacity = (0.16 + night * 0.3) * (0.75 + 0.25 * pulse);
      if (Math.hypot(pos.x - L.x, pos.z - L.z) < L.radius) this.discover(L, who, day);
    }
  }

  discover(L, who, day) {
    if (this.discovered[L.id]) return;
    this.discovered[L.id] = { by: who, at: new Date().toISOString(), day };
    this.beams[L.id].visible = false;
    emit('discover', L);
  }

  count() { return Object.keys(this.discovered).length; }
  serialize() { return this.discovered; }
  load(d) {
    this.discovered = {};
    for (const L of LANDMARKS) {
      if (d && d[L.id]) this.discovered[L.id] = d[L.id];
      this.beams[L.id].visible = !this.discovered[L.id];
    }
  }
}
