// Collision world. Everything solid is a box or circle footprint with a top height.
// Feet above the top (within a step) stand on it; otherwise it is a wall.
import { clamp } from '../core/util.js';

export class World {
  constructor() { this.cols = []; this.grid = new Map(); this.cs = 12; this.raised = []; this.stamp = 0; this.heightFn = null; }

  _add(c) {
    c.on = true; c.stamp = 0; this.cols.push(c);
    const x0 = Math.floor((c.x - c.r) / this.cs), x1 = Math.floor((c.x + c.r) / this.cs), z0 = Math.floor((c.z - c.r) / this.cs), z1 = Math.floor((c.z + c.r) / this.cs);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 4096 + j; let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(c); }
    return c;
  }
  // rot in radians (same as rotation.y). top = height of the upper surface; leave it out for a wall of any height.
  box(x, z, hw, hd, rot = 0, top = 1e9, tag = null) { return this._add({ t: 0, x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot), top, r: Math.hypot(hw, hd), tag }); }
  circle(x, z, rad, top = 1e9, tag = null) { return this._add({ t: 1, x, z, rad, top, r: rad, tag }); }
  // A straight wall from (xa,za) to (xb,zb).
  wall(xa, za, xb, zb, thick = 0.6, top = 1e9, tag = null) { const dx = xb - xa, dz = zb - za, len = Math.hypot(dx, dz); return this.box((xa + xb) / 2, (za + zb) / 2, len / 2, thick / 2, Math.atan2(-dz, dx), top, tag); }
  raise(x0, x1, z0, z1, h) { this.raised.push({ x0, x1, z0, z1, h }); }

  groundY(x, z) {
    let y = this.heightFn ? this.heightFn(x, z) : 0;
    for (const r of this.raised) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) y += r.h;
    return y;
  }

  each(x, z, r, fn) {
    const st = ++this.stamp, cs = this.cs;
    for (let i = Math.floor((x - r) / cs); i <= Math.floor((x + r) / cs); i++) for (let j = Math.floor((z - r) / cs); j <= Math.floor((z + r) / cs); j++) {
      const a = this.grid.get(i * 4096 + j); if (!a) continue;
      for (const c of a) { if (c.stamp === st || !c.on) continue; c.stamp = st; fn(c); }
    }
  }

  // Slides a circle out of walls. p is {x,y,z} and is changed in place. Returns the height of whatever is underfoot.
  resolve(p, r, step = 0.5, noTops = false) {
    let support = this.groundY(p.x, p.z);
    for (let it = 0; it < 3; it++) {
      let moved = false;
      this.each(p.x, p.z, r + 0.5, (c) => {
        if (noTops ? p.y >= c.top : p.y >= c.top - step) {   // above it: stand on it (walkers) or fly over it (noTops)
          if (!noTops && (c.t === 1 ? (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < (c.rad + r * 0.4) ** 2 : this._inBox(c, p.x, p.z, r * 0.4))) support = Math.max(support, c.top);
          return;
        }
        const dx = p.x - c.x, dz = p.z - c.z;
        if (c.t === 1) {
          const d = Math.hypot(dx, dz), m = c.rad + r; if (d >= m) return;
          if (d < 1e-5) { p.x += m; } else { p.x += (dx / d) * (m - d); p.z += (dz / d) * (m - d); } moved = true; return;
        }
        const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
        const qx = clamp(lx, -c.hw, c.hw), qz = clamp(lz, -c.hd, c.hd); const ex = lx - qx, ez = lz - qz; const d2 = ex * ex + ez * ez;
        if (d2 >= r * r) return;
        let px, pz;
        if (d2 < 1e-9) { const ox = c.hw - Math.abs(lx), oz = c.hd - Math.abs(lz); if (ox < oz) { px = (lx < 0 ? -1 : 1) * (ox + r); pz = 0; } else { px = 0; pz = (lz < 0 ? -1 : 1) * (oz + r); } } else { const d = Math.sqrt(d2), k = (r - d) / d; px = ex * k; pz = ez * k; }
        p.x += px * c.c + pz * c.s; p.z += -px * c.s + pz * c.c; moved = true;
      });
      if (!moved) break;
    }
    return support;
  }
  _inBox(c, x, z, pad) { const dx = x - c.x, dz = z - c.z; return Math.abs(dx * c.c - dz * c.s) <= c.hw + pad && Math.abs(dx * c.s + dz * c.c) <= c.hd + pad; }

  // Is this point inside something solid at height y? Colliders marked soft (railings, energy gates, the arena rim)
  // stop anyone walking but not shots or the camera; pass walk = true to count them.
  solid(x, z, y, pad = 0, walk = false) {
    let hit = false;
    this.each(x, z, pad + 0.1, (c) => { if (hit || y > c.top || (c.soft && !walk)) return; if (c.t === 1 ? (x - c.x) ** 2 + (z - c.z) ** 2 < (c.rad + pad) ** 2 : this._inBox(c, x, z, pad)) hit = true; });
    return hit;
  }
  // How far along a->b (0..1) a point can travel before hitting something. Used by the camera and by shots.
  sweep(ax, ay, az, bx, by, bz, pad = 0.15, stepLen = 0.35) {
    const len = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(1, Math.ceil(len / stepLen));
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      if (this.solid(x, z, y, pad) || y < this.groundY(x, z) - 0.05) return (i - 1) / n;
    }
    return 1;
  }
}
