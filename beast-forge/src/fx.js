// CPU-simulated particle pools rendered as soft GPU points (dust, sparks, flames, embers)
import * as THREE from 'three';

export class Particles {
  constructor(max, { additive = false, soft = 1.0, layer1 = true, fire = false } = {}) {
    this.max = max; this.n = 0; this.fire = fire;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.c = new Float32Array(max * 4); this.life = new Float32Array(max); this.age = new Float32Array(max); this.size = new Float32Array(max);
    this.grow = new Float32Array(max); this.drag = new Float32Array(max); this.grav = new Float32Array(max); this.a0 = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    this.aP = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage);
    this.aC = new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage);
    this.aS = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aP); g.setAttribute('color', this.aC); g.setAttribute('size', this.aS);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uPR: { value: 1 } },
      vertexShader: `attribute vec4 color; attribute float size; uniform float uPR; varying vec4 vC;
        void main(){ vC = color; vec4 mv = viewMatrix*modelMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = size*uPR*700.0/max(-mv.z,0.1); }`,
      fragmentShader: `varying vec4 vC; void main(){ vec2 d = gl_PointCoord-0.5; float a = smoothstep(0.5, ${(0.5 - 0.5 * soft).toFixed(2)}, length(d)); if (a*vC.a < 0.003) discard; gl_FragColor = vec4(vC.rgb, vC.a*a); }`,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false;
    if (layer1) this.points.layers.set(1);
  }
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, a, { grow = 0, drag = 1, grav = 0 } = {}) {
    let i = this.n < this.max ? this.n++ : Math.floor(Math.random() * this.max);
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([r, g, b, a], i * 4);
    this.life[i] = life; this.age[i] = 0; this.size[i] = size; this.grow[i] = grow; this.drag[i] = drag; this.grav[i] = grav; this.a0[i] = a;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) { // swap remove
        const j = --this.n;
        if (i !== j) {
          this.p.copyWithin(i * 3, j * 3, j * 3 + 3); this.v.copyWithin(i * 3, j * 3, j * 3 + 3); this.c.copyWithin(i * 4, j * 4, j * 4 + 4);
          for (const arr of [this.life, this.age, this.size, this.grow, this.drag, this.grav, this.a0]) arr[i] = arr[j];
          i--;
        }
        continue;
      }
      const k = Math.exp(-this.drag[i] * dt);
      this.v[i * 3] *= k; this.v[i * 3 + 1] = this.v[i * 3 + 1] * k - this.grav[i] * dt; this.v[i * 3 + 2] *= k;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      this.size[i] += this.grow[i] * dt;
      const t = this.age[i] / this.life[i];
      this.c[i * 4 + 3] = this.a0[i] * Math.min(1, t * 8) * (1 - t) * (1 - t);
      if (this.fire) { const h = 1 - t; this.c[i * 4] = 1.2 + 4.5 * h * h; this.c[i * 4 + 1] = 0.25 + 2.6 * h * h * h; this.c[i * 4 + 2] = 0.05 + 1.2 * Math.pow(h, 6); }
    }
    this.points.geometry.setDrawRange(0, this.n);
    this.aP.needsUpdate = this.aC.needsUpdate = this.aS.needsUpdate = true;
  }
}

export function makeFX(scene, fires) {
  const dust = new Particles(1500, { soft: 1 });
  const spark = new Particles(900, { additive: true, soft: 0.7 });
  const flame = new Particles(1400, { additive: true, soft: 1, fire: true });
  scene.add(dust.points, flame.points, spark.points);
  const lights = [];
  fires.forEach((f, i) => {
    return; // point lights removed: too costly per pixel on laptop GPUs; flames glow through bloom
    const L = new THREE.PointLight(0xff8a3c, 14, 20, 2); L.position.copy(f).multiplyScalar(0.88); L.position.y = f.y + 0.9; scene.add(L); lights.push(L);
  });
  const R = Math.random;
  const fx = {
    dust, spark, flame,
    puff(x, z, n, spd, size = 0.5, col = [0.48, 0.4, 0.3]) {
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283, s = spd * (0.4 + R() * 0.8);
        dust.emit(x + Math.cos(a) * 0.3, 0.12 + R() * 0.3, z + Math.sin(a) * 0.3, Math.cos(a) * s, R() * spd * 0.35, Math.sin(a) * s, 1.4 + R() * 1.4, size * (0.6 + R() * 0.8), col[0], col[1], col[2], 0.38, { grow: size * 0.9, drag: 2.2, grav: -0.05 });
      }
    },
    sparks(x, y, z, n, col = [6, 2.4, 0.7]) {
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283, e = R() * 1.2, s = 3 + R() * 6;
        spark.emit(x, y, z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 1, Math.sin(a) * Math.cos(e) * s, 0.25 + R() * 0.4, 0.06 + R() * 0.05, col[0], col[1], col[2], 1, { drag: 2.5, grav: 9 });
      }
    },
    ring(x, z, rad, n) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; dust.emit(x + Math.cos(a) * 0.5, 0.15, z + Math.sin(a) * 0.5, Math.cos(a) * rad * 3, 0.5, Math.sin(a) * rad * 3, 1.2, 0.7, 0.5, 0.42, 0.32, 0.45, { grow: 1.0, drag: 3 }); } },
    update(dt, t) {
      for (const f of fires) {
        const ne = Math.floor(dt * 90 + R());
        for (let k = 0; k < ne; k++) { const a = R() * 6.283, rr = Math.sqrt(R()) * 0.26; flame.emit(f.x + Math.cos(a) * rr, f.y + 0.06, f.z + Math.sin(a) * rr, -Math.cos(a) * rr * 0.6 + (R() - 0.5) * 0.15, 1.1 + R() * 1.3 - rr * 2, -Math.sin(a) * rr * 0.6 + (R() - 0.5) * 0.15, 0.35 + R() * 0.4, 0.16 + R() * 0.16, 1, 1, 1, 0.55, { grow: -0.28, drag: 1.5 }); }
        if (R() < dt * 4) spark.emit(f.x, f.y + 0.3, f.z, (R() - 0.5) * 0.8, 1.6 + R() * 1.5, (R() - 0.5) * 0.8, 1.5 + R(), 0.035, 7, 2.6, 0.5, 1, { drag: 0.5, grav: -0.2 });
      }
      lights.forEach((L, i) => { L.intensity = 12 + 3 * Math.sin(t * 13 + i * 3) + 2 * Math.sin(t * 29 + i); });
      dust.update(dt); spark.update(dt); flame.update(dt);
    },
    setPR(pr) { for (const p of [dust, spark, flame]) p.mat.uniforms.uPR.value = pr; },
  };
  return fx;
}
