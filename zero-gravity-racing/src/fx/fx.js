// Effects that live in world space: engine trails, sparks and fireworks, and speed streaks.
import * as THREE from '../three.js';

const TRAIL_N = 14, TRAIL_DT = 1 / 85;

// One mesh holds the twin engine trails of every ship (a single draw call).
export class Trails {
  constructor(count) {
    this.count = count;
    this.hist = []; this.acc = [];
    for (let k = 0; k < count; k++) { this.hist.push(new Float32Array(TRAIL_N * 9)); this.acc.push(0); }
    const verts = count * TRAIL_N * 4;
    this.pos = new Float32Array(verts * 3); this.col = new Float32Array(verts * 3);
    const uv = new Float32Array(verts * 2), idx = [];
    for (let k = 0; k < count; k++) for (let j = 0; j < TRAIL_N; j++) {
      const b = (k * TRAIL_N + j) * 4;
      for (let q = 0; q < 4; q++) { uv[(b + q) * 2] = q % 2; uv[(b + q) * 2 + 1] = j / (TRAIL_N - 1); }
      if (j < TRAIL_N - 1) for (const o of [0, 2]) idx.push(b + o, b + o + 1, b + o + 4, b + o + 1, b + o + 5, b + o + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    const c = document.createElement('canvas'); c.width = 32; c.height = 4;
    const cx = c.getContext('2d'), gr = cx.createLinearGradient(0, 0, 32, 0);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#000');
    cx.fillStyle = gr; cx.fillRect(0, 0, 32, 4);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, fog: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }

  // L, R = world positions of the two nozzles; right = ship's right axis; glow 0..1.5.
  update(k, dt, L, R, right, color, glow, reset) {
    const h = this.hist[k];
    if (reset) for (let j = 0; j < TRAIL_N; j++) { h.set([L.x, L.y, L.z, R.x, R.y, R.z, right.x, right.y, right.z], j * 9); }
    this.acc[k] += dt;
    while (this.acc[k] >= TRAIL_DT) { this.acc[k] -= TRAIL_DT; h.copyWithin(9, 0, (TRAIL_N - 1) * 9); }
    h[0] = L.x; h[1] = L.y; h[2] = L.z; h[3] = R.x; h[4] = R.y; h[5] = R.z; h[6] = right.x; h[7] = right.y; h[8] = right.z;
    const P = this.pos, C = this.col;
    for (let j = 0; j < TRAIL_N; j++) {
      const o = j * 9, t = j / (TRAIL_N - 1), w = 0.24 * (1 - 0.7 * t), f = glow * (1 - t) * (1 - t) * (1 - t);
      const b = (k * TRAIL_N + j) * 12, rx = h[o + 6] * w, ry = h[o + 7] * w, rz = h[o + 8] * w;
      P[b] = h[o] - rx; P[b + 1] = h[o + 1] - ry; P[b + 2] = h[o + 2] - rz;
      P[b + 3] = h[o] + rx; P[b + 4] = h[o + 1] + ry; P[b + 5] = h[o + 2] + rz;
      P[b + 6] = h[o + 3] - rx; P[b + 7] = h[o + 4] - ry; P[b + 8] = h[o + 5] - rz;
      P[b + 9] = h[o + 3] + rx; P[b + 10] = h[o + 4] + ry; P[b + 11] = h[o + 5] + rz;
      for (let q = 0; q < 4; q++) { C[b + q * 3] = color.r * f; C[b + q * 3 + 1] = color.g * f; C[b + q * 3 + 2] = color.b * f; }
    }
  }
  hide(k) { this.col.fill(0, k * TRAIL_N * 12, (k + 1) * TRAIL_N * 12); }
  commit() { this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true; }
}

// Sparks and fireworks.
export class Particles {
  constructor(max) {
    this.max = max; this.n = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 3);
    this.base = new Float32Array(max * 3); this.size = new Float32Array(max); this.life = new Float32Array(max); this.span = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 600 } },
      vertexShader: `attribute vec3 aColor; attribute float aSize; uniform float uScale; varying vec3 vColor;
        void main(){ vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.5), 1.0, 64.0); }`,
      fragmentShader: 'varying vec3 vColor; void main(){ float r = length(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.05, 0.5, r); gl_FragColor = vec4(max(vColor, 0.0) * a, 1.0); }',
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 7;
    g.setDrawRange(0, 0);
  }
  spawn(pos, vel, spread, count, color, size, life) {
    for (let i = 0; i < count; i++) {
      const k = this.n < this.max ? this.n++ : Math.floor(Math.random() * this.max);
      const o = k * 3;
      this.p[o] = pos.x; this.p[o + 1] = pos.y; this.p[o + 2] = pos.z;
      this.v[o] = vel.x + (Math.random() - 0.5) * spread; this.v[o + 1] = vel.y + (Math.random() - 0.5) * spread; this.v[o + 2] = vel.z + (Math.random() - 0.5) * spread;
      const j = 0.6 + Math.random() * 0.6;
      this.base[o] = color[0] * j; this.base[o + 1] = color[1] * j; this.base[o + 2] = color[2] * j;
      this.size[k] = size * (0.6 + Math.random() * 0.8);
      this.span[k] = this.life[k] = life * (0.6 + Math.random() * 0.7);
    }
  }
  update(dt, viewScale) {
    this.mat.uniforms.uScale.value = viewScale;
    const drag = Math.exp(-1.6 * dt);
    let i = 0;
    while (i < this.n) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { // swap with the last live particle
        const l = --this.n;
        if (l !== i) {
          for (const a of [this.p, this.v, this.base]) { a[i * 3] = a[l * 3]; a[i * 3 + 1] = a[l * 3 + 1]; a[i * 3 + 2] = a[l * 3 + 2]; }
          this.size[i] = this.size[l]; this.life[i] = this.life[l]; this.span[i] = this.span[l];
        }
        continue;
      }
      const o = i * 3, f = this.life[i] / this.span[i];
      this.v[o] *= drag; this.v[o + 1] *= drag; this.v[o + 2] *= drag;
      this.p[o] += this.v[o] * dt; this.p[o + 1] += this.v[o + 1] * dt; this.p[o + 2] += this.v[o + 2] * dt;
      this.c[o] = this.base[o] * f; this.c[o + 1] = this.base[o + 1] * f; this.c[o + 2] = this.base[o + 2] * f;
      i++;
    }
    // Empty, not hidden: a hidden object's shader would only be finished at its first spark, a stutter in mid-race.
    const g = this.points.geometry;
    g.setDrawRange(0, this.n);
    if (!this.n) return; // nothing to draw: nothing to send to the graphics chip
    g.attributes.position.needsUpdate = true; g.attributes.aColor.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
  }
}

// Thin streaks of space dust that rush past the camera at speed.
export class Streaks {
  constructor(count) {
    this.count = count;
    this.pts = new Float32Array(count * 3);
    this.pos = new Float32Array(count * 6); this.col = new Float32Array(count * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    this.lines.frustumCulled = false; this.lines.renderOrder = 3;
    this.seeded = false;
    this.fwd = new THREE.Vector3(); this.right = new THREE.Vector3(); this.up = new THREE.Vector3(); this.rel = new THREE.Vector3();
  }
  place(i, camera, minAhead) {
    const a = minAhead + Math.random() * 240, side = (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 46), h = -4 + Math.random() * 30;
    const o = i * 3, c = camera.position;
    this.pts[o] = c.x + this.fwd.x * a + this.right.x * side + this.up.x * h;
    this.pts[o + 1] = c.y + this.fwd.y * a + this.right.y * side + this.up.y * h;
    this.pts[o + 2] = c.z + this.fwd.z * a + this.right.z * side + this.up.z * h;
  }
  // vel = camera velocity in world space (metres per second).
  update(camera, vel, strength) {
    camera.matrixWorld.extractBasis(this.right, this.up, this.fwd);
    this.fwd.negate();
    if (!this.seeded) { for (let i = 0; i < this.count; i++) this.place(i, camera, 0); this.seeded = true; }
    const len = 0.045, b = strength * 0.5;
    this.lines.geometry.setDrawRange(0, b > 0 ? Infinity : 0); // black streaks add nothing to the picture (empty, not hidden: see Particles)
    for (let i = 0; i < this.count; i++) {
      const o = i * 3, q = i * 6;
      this.rel.set(this.pts[o] - camera.position.x, this.pts[o + 1] - camera.position.y, this.pts[o + 2] - camera.position.z);
      if (this.rel.dot(this.fwd) < -4 || this.rel.lengthSq() > 320 * 320) this.place(i, camera, 60);
      if (b <= 0) continue;
      this.pos[q] = this.pts[o]; this.pos[q + 1] = this.pts[o + 1]; this.pos[q + 2] = this.pts[o + 2];
      this.pos[q + 3] = this.pts[o] + vel.x * len; this.pos[q + 4] = this.pts[o + 1] + vel.y * len; this.pos[q + 5] = this.pts[o + 2] + vel.z * len;
      this.col[q] = b * 0.5; this.col[q + 1] = b * 0.75; this.col[q + 2] = b;
      this.col[q + 3] = 0; this.col[q + 4] = 0; this.col[q + 5] = 0;
    }
    if (b <= 0) return;
    this.lines.geometry.attributes.position.needsUpdate = true; this.lines.geometry.attributes.color.needsUpdate = true;
  }
}

// Place numbers over the other ships: a short bent line and a number, always the same size on screen.
export class Tags {
  constructor(scene, count) {
    this.tex = Array.from({ length: 11 }, (_, n) => {
      const c = document.createElement('canvas'); c.width = 96; c.height = 96;
      const g = c.getContext('2d');
      g.shadowColor = 'rgba(0,10,30,.9)'; g.shadowBlur = 6; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(18, 92); g.lineTo(18, 42); g.lineTo(32, 26); g.stroke();
      g.font = '700 40px Oxanium, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(String(n), 38, 28);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    });
    this.list = Array.from({ length: count }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex[0], transparent: true, depthWrite: false, sizeAttenuation: false, fog: false, toneMapped: false }));
      s.center.set(0.19, 0.04); s.scale.setScalar(0.085); s.renderOrder = 8; s.visible = false;
      scene.add(s); return s;
    });
  }
  hide() { for (const s of this.list) s.visible = false; }
  show(i, place, at, alpha) {
    const s = this.list[i]; if (!s) return;
    s.material.map = this.tex[Math.max(0, Math.min(10, place))]; s.material.opacity = alpha; s.position.copy(at); s.visible = alpha > 0.02;
  }
}
