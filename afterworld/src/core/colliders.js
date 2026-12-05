// Round obstacles (tree trunks, rocks, ruins) in a simple grid so lookups stay fast.
export class Colliders {
  constructor(size = 8) { this.size = size; this.map = new Map(); }
  add(c) {
    const k = Math.floor(c.x / this.size) * 4096 + Math.floor(c.z / this.size);
    (this.map.get(k) || this.map.set(k, []).get(k)).push(c);
    return c;
  }
  remove(c) {
    const l = this.map.get(Math.floor(c.x / this.size) * 4096 + Math.floor(c.z / this.size));
    if (l) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); }
  }
  // Calls fn for every collider whose grid cell is within `rad` of (x, z).
  near(x, z, rad, fn) {
    const s = this.size, x0 = Math.floor((x - rad) / s), x1 = Math.floor((x + rad) / s), z0 = Math.floor((z - rad) / s), z1 = Math.floor((z + rad) / s);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const l = this.map.get(gx * 4096 + gz);
      if (l) for (let i = 0; i < l.length; i++) fn(l[i]);
    }
  }
}
