// Kael's cape: a small cloth simulation (verlet particles) pinned along the shoulders.
// It lags behind movement, catches the wind, and wraps around the body instead of passing through it.
import * as THREE from '../three.js';

const W = 9, H = 12, LEN = 1.14, TOP = 0.36, BOT = 0.96;
const _v = new THREE.Vector3();

export class Cape {
  constructor(mats, scene, skin) {
    const n = W * H; this.n = n;
    this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.anchor = new Float32Array(W * 3);
    const g = (this.geo = new THREE.BufferGeometry()), uv = new Float32Array(n * 2), idx = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { uv[(j * W + i) * 2] = i / (W - 1); uv[(j * W + i) * 2 + 1] = 1 - j / (H - 1); }
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    this.pos = new THREE.BufferAttribute(this.p, 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mat = mats.std('cloth', { side: THREE.DoubleSide, alphaTest: 0.5, emissive: 0xffffff, emissiveIntensity: 0.4, env: 0.35 });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; scene.add(this.mesh);
    // constraints: [a, b, rest]
    this.c = []; const dy = LEN / (H - 1), wAt = (j) => (TOP + (BOT - TOP) * Math.pow(j / (H - 1), 0.8)) / (W - 1);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = j * W + i;
      if (i < W - 1) this.c.push(a, a + 1, wAt(j));
      if (j < H - 1) this.c.push(a, a + W, dy);
      if (i < W - 1 && j < H - 1) { const d = Math.hypot(wAt(j), dy); this.c.push(a, a + W + 1, d); this.c.push(a + 1, a + W, d); }
      if (j < H - 2) this.c.push(a, a + 2 * W, dy * 2);
    }
    this.acc = 0; this.t = 0; this.fresh = true; this.spheres = [];
    for (let i = 0; i < 9; i++) this.spheres.push({ x: 0, y: 0, z: 0, r: 0.1 });
  }

  // Pin points across the back of the shoulders, from the chest bone's transform.
  setAnchors(m) {
    for (let i = 0; i < W; i++) {
      const k = i / (W - 1) * 2 - 1;
      _v.set(-k * 0.172, 0.238 - Math.abs(k) * 0.012, -0.108 - (1 - k * k) * 0.022).applyMatrix4(m);
      this.anchor[i * 3] = _v.x; this.anchor[i * 3 + 1] = _v.y; this.anchor[i * 3 + 2] = _v.z;
    }
  }
  reset() { this.fresh = true; }

  // spheres: world-space balls the cloth must stay outside of; back: unit vector pointing behind Kael.
  update(dt, chestMatrix, back, groundY, speed) {
    this.setAnchors(chestMatrix); const p = this.p, o = this.o, dy = LEN / (H - 1);
    if (this.fresh) {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = (j * W + i) * 3; p[a] = this.anchor[i * 3] + back.x * j * 0.03; p[a + 1] = this.anchor[i * 3 + 1] - j * dy; p[a + 2] = this.anchor[i * 3 + 2] + back.z * j * 0.03; o[a] = p[a]; o[a + 1] = p[a + 1]; o[a + 2] = p[a + 2]; }
      this.fresh = false;
    }
    this.acc = Math.min(this.acc + dt, 0.05); const h = 1 / 90; this.t += dt;
    const gust = 0.6 + 0.5 * Math.sin(this.t * 0.9) + 0.35 * Math.sin(this.t * 2.7 + 1.3);
    const wx = (-0.9 + back.x * 1.6) * gust, wz = (-1.3 + back.z * 1.6) * gust;
    while (this.acc >= h) {
      this.acc -= h;
      for (let k = W; k < this.n; k++) {
        const a = k * 3, flut = Math.sin(this.t * 7 + k * 0.9) * 0.9;
        const vx = (p[a] - o[a]) * 0.982, vy = (p[a + 1] - o[a + 1]) * 0.982, vz = (p[a + 2] - o[a + 2]) * 0.982;
        o[a] = p[a]; o[a + 1] = p[a + 1]; o[a + 2] = p[a + 2];
        p[a] += vx + (wx + back.x * flut) * h * h; p[a + 1] += vy - 7.2 * h * h; p[a + 2] += vz + (wz + back.z * flut) * h * h;
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < W; i++) { p[i * 3] = this.anchor[i * 3]; p[i * 3 + 1] = this.anchor[i * 3 + 1]; p[i * 3 + 2] = this.anchor[i * 3 + 2]; }
        const c = this.c;
        for (let k = 0; k < c.length; k += 3) {
          const a = c[k] * 3, b = c[k + 1] * 3, dx = p[b] - p[a], dy2 = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy2 * dy2 + dz * dz) || 1e-6;
          const f = (d - c[k + 2]) / d, wa = c[k] < W ? 0 : 0.5, wb = c[k] < W ? 1 : 0.5;
          p[a] += dx * f * wa; p[a + 1] += dy2 * f * wa; p[a + 2] += dz * f * wa; p[b] -= dx * f * wb; p[b + 1] -= dy2 * f * wb; p[b + 2] -= dz * f * wb;
        }
        for (let k = W; k < this.n; k++) {
          const a = k * 3;
          for (const s of this.spheres) { const dx = p[a] - s.x, dy3 = p[a + 1] - s.y, dz = p[a + 2] - s.z, d2 = dx * dx + dy3 * dy3 + dz * dz; if (d2 < s.r * s.r) { const d = Math.sqrt(d2) || 1e-6, f = (s.r - d) / d; p[a] += dx * f; p[a + 1] += dy3 * f; p[a + 2] += dz * f; } }
          if (p[a + 1] < groundY + 0.03) { p[a + 1] = groundY + 0.03; o[a] += (p[a] - o[a]) * 0.5; o[a + 2] += (p[a + 2] - o[a + 2]) * 0.5; }
        }
      }
    }
    this.pos.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
