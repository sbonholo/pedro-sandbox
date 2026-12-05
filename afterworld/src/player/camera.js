// Third-person camera: orbits the explorer, stays above the ground, and has two special views
// (a slow orbit for the title screen, and a front view for the character screen).
import * as THREE from '../three.js';
import { clamp, lerp } from '../core/config.js';
import { heightAt, SITES } from '../world/heightfield.js';

const _pivot = new THREE.Vector3(), _want = new THREE.Vector3();
// Leafy part of each tree: [radius, bottom, top] before scaling
const TREES = { pine: [1.25, 1.7, 6.2], oak: [1.75, 2.2, 5.3], elder: [5.4, 8, 16.5] };

export class Cam {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0; this.pitch = 0.3; this.dist = 7; this.cur = 7;
    this.mode = 'title';
    this.titleYaw = 0.6;
    this.first = true;
  }

  // True when (x, y, z) is inside the leafy part of a living tree.
  inCanopy(colliders, x, y, z) {
    let hit = false;
    colliders.near(x, z, 6, (c) => {
      const n = c.node;
      if (hit || !n || !n.alive || !TREES[n.kind]) return;
      const [rad, lo, hi] = TREES[n.kind];
      if (y > n.y + lo * n.s && y < n.y + hi * n.s && Math.hypot(x - n.x, z - n.z) < rad * n.s) hit = true;
    });
    return hit;
  }

  update(dt, look, player, build, colliders) {
    let yaw, pitch, dist;
    if (this.mode === 'title') {
      this.titleYaw += dt * 0.05;
      yaw = this.titleYaw; pitch = 0.2; dist = 30;
      _pivot.set(SITES.spawn.x, heightAt(SITES.spawn.x, SITES.spawn.z) + 4.5, SITES.spawn.z);
    } else {
      this.yaw -= look.lookX; this.pitch = clamp(this.pitch + look.lookY, -0.45, 1.3);
      this.dist = clamp(this.dist + look.zoom * 0.9, 3, 14);
      // While building, look over the explorer's head so the aim point lands in front of them
      this.lift = lerp(this.lift || 0, this.building ? 1.15 : 0, Math.min(1, 8 * dt));
      _pivot.set(player.pos.x, player.pos.y + 1.6 + this.lift, player.pos.z);
      if (this.mode === 'front') { yaw = player.yaw; pitch = 0.12; dist = this.camera.aspect < 1 ? 5.4 : 4.2; }
      else { yaw = this.yaw; pitch = this.pitch; dist = this.dist; }
    }
    // Shorten the boom if the ground is in the way
    const cx = Math.sin(yaw) * Math.cos(pitch), cy = Math.sin(pitch), cz = Math.cos(yaw) * Math.cos(pitch);
    let ok = dist;
    for (let i = 1; i <= 8; i++) {
      const s = dist * i / 8, x = _pivot.x + cx * s, y = _pivot.y + cy * s, z = _pivot.z + cz * s;
      let g = heightAt(x, z);
      const b = build ? build.surfaceAt(x, z, y + 0.4) : null;
      if (b !== null && b > g) g = b;
      if (y < Math.max(g, 0) + 0.45 || (colliders && this.mode !== 'title' && this.inCanopy(colliders, x, y, z))) { ok = Math.max(1.6, dist * (i - 1) / 8); break; }
    }
    this.cur = this.first ? ok : lerp(this.cur, ok, Math.min(1, (ok < this.cur ? 18 : 4) * dt));
    _want.set(_pivot.x + cx * this.cur, _pivot.y + cy * this.cur, _pivot.z + cz * this.cur);
    const floor = Math.max(heightAt(_want.x, _want.z), 0) + 0.35;
    if (_want.y < floor) _want.y = floor;
    if (this.first || this.mode !== 'title') this.camera.position.copy(_want);
    else this.camera.position.lerp(_want, Math.min(1, 3 * dt));
    // On tall screens the character sheet covers the lower half, so frame the explorer higher up
    if (this.mode === 'front' && this.camera.aspect < 1) _pivot.y -= 1.25;
    this.camera.lookAt(_pivot);
    this.first = false;
  }

  // Look direction on the ground plane, used for movement and aiming.
  forward(out) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
}
