// Where the camera looks, and driving the tractor.
import * as THREE from 'three';
import { height, walkY, onBridge, BRIDGE, WL, HALF } from './world.js';
import { clamp, damp, angDiff, lerp, rand } from './util.js';
import { sfx } from './audio.js';

export class Drive {
  constructor(G) { this.G = G; this.x = 0; this.z = 0; this.y = 0; this.a = 0; this.sp = 0; this.steer = 0; this.real = 0; this.drive = false; this.working = false; }
  update(dt, mx, mz, run) { // mx, mz: wanted direction in the world, up to length 1
    if (!this.drive) return; const G = this.G, m = Math.min(1, Math.hypot(mx, mz)), max = this.working ? 3.9 : run ? 9 : 7, d = m > .05 ? angDiff(this.a, Math.atan2(mx, mz)) : 0;
    this.sp = damp(this.sp, m * max * (Math.abs(d) > 2.2 ? .35 : 1 - Math.min(.45, Math.abs(d) * .3)), 2.4, dt); const tr = clamp(this.sp / 2, 0, 1) * 1.75; this.steer = damp(this.steer, clamp(d * 1.6, -1, 1), 8, dt); if (m > .05) this.a += clamp(d, -tr * dt, tr * dt);
    const ox = this.x, oz = this.z; this.x += Math.sin(this.a) * this.sp * dt; this.z += Math.cos(this.a) * this.sp * dt; const wet = (x, z) => height(x, z) < WL - .38 && !onBridge(x, z); if (wet(this.x, this.z)) { if (!wet(this.x, oz)) this.z = oz; else if (!wet(ox, this.z)) this.x = ox; else { this.x = ox; this.z = oz; } }
    if (onBridge(ox, oz) && !onBridge(this.x, this.z) && height(this.x, this.z) < BRIDGE.y - .25) { const c = Math.cos(BRIDGE.a), s = Math.sin(BRIDGE.a), dx = this.x - BRIDGE.x, dz = this.z - BRIDGE.z, u = clamp(dx * c + dz * s, -13.6, 13.6), v = clamp(-dx * s + dz * c, -2.2, 2.2); this.x = BRIDGE.x + u * c - v * s; this.z = BRIDGE.z + u * s + v * c; }
    const lim = HALF - 6; this.x = clamp(this.x, -lim, lim); this.z = clamp(this.z, -lim, lim); G.push(this, 1.35, false); const real = Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, .001); if (real < this.sp * .5) this.sp = damp(this.sp, real, 8, dt); this.real = Math.min(real, this.sp); this.y = walkY(this.x, this.z);
    const T = G.S.tractor, M = G.tractor; T.x = this.x; T.z = this.z; T.a = this.a; G.placeTractor(); for (const q of M.userData.wheels) q.children[0].rotation.x += this.real * dt / q.userData.r; for (const i of [2, 3]) M.userData.wheels[i].rotation.y = this.steer * .5;
    this.es = (this.es || 0) - dt; if (this.es < 0) { this.es = lerp(.16, .085, clamp(this.real / 7)); sfx.engine(this.real / 7); const at = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(M.quaternion).add(M.position), e = at(.27, 2.5, 1.2); G.fx.add({ x: e.x, y: e.y, z: e.z, vy: 1.1, vx: rand(-.2, .2), vz: rand(-.2, .2), life: 1.1, size: .16, grow: .7, a: .22, col: [.2, .2, .2] }); if (this.real > 2) for (const s of [-.8, .8]) if (Math.random() < .5) { const q = at(s, .1, -1); G.fx.dust(q.x, q.y, q.z, 1, [.45, .36, .24]); } }
  }
}
