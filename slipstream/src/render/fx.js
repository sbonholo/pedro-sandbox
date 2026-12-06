// Drift effects: tyre marks (ring buffer, darker with more slip, fading with time), layered
// tyre smoke (pooled camera-facing puffs), sparks (pooled line streaks with gravity), speed
// streaks around the camera, and exhaust flames. Nothing is allocated per frame.

import * as THREE from '../three.js';
import { puffTexture, glowTexture } from './textures.js';
import { clamp } from '../core/util.js';

// ---------------------------------------------------------------- tyre marks
export class TyreMarks {
  constructor(max = 6000) {
    this.max = max;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 4 * 3);
    this.data = new Float32Array(max * 4 * 2); // intensity, birth time
    this.uv = new Float32Array(max * 4 * 2);
    const idx = new Uint32Array(max * 6);
    for (let i = 0; i < max; i++) {
      const v = i * 4;
      idx.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], i * 6);
      this.uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aData', new THREE.BufferAttribute(this.data, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uLife: { value: 40 } }]),
      fog: true, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: /* glsl */`
        #include <common>
        #include <fog_pars_vertex>
        attribute vec2 aData; varying float vA; varying vec2 vUv; uniform float uTime; uniform float uLife;
        void main() {
          float age = uTime - aData.y;
          vA = aData.x * (1.0 - smoothstep(uLife * 0.55, uLife, age)) * step(0.0, age);
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        #include <common>
        #include <fog_pars_fragment>
        varying float vA; varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          float tread = 0.75 + 0.25 * step(0.5, fract(vUv.x * 5.0));
          gl_FragColor = vec4(vec3(0.012, 0.012, 0.014), vA * edge * tread * 0.82);
          #include <fog_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.head = 0;
    this.last = [null, null, null, null];
    this.dirty = false;
  }

  clear() {
    this.data.fill(0);
    this.geo.attributes.aData.needsUpdate = true;
    this.last = [null, null, null, null];
  }

  /** Add to wheel k's mark at (x,y,z) with intensity a (0 = lift the mark). */
  point(k, x, y, z, a, time, width = 0.24) {
    const L = this.last[k];
    if (a <= 0.02) { this.last[k] = null; return; }
    if (!L) { this.last[k] = { x, y, z, a }; return; }
    const dx = x - L.x, dz = z - L.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.32) return;
    if (d > 3) { this.last[k] = { x, y, z, a }; return; }
    const px = -dz / d * width / 2, pz = dx / d * width / 2;
    const i = this.head;
    const o = i * 12;
    const P = this.pos;
    P[o] = L.x + px; P[o + 1] = L.y; P[o + 2] = L.z + pz;
    P[o + 3] = L.x - px; P[o + 4] = L.y; P[o + 5] = L.z - pz;
    P[o + 6] = x + px; P[o + 7] = y; P[o + 8] = z + pz;
    P[o + 9] = x - px; P[o + 10] = y; P[o + 11] = z - pz;
    const D = this.data, od = i * 8;
    D[od] = L.a; D[od + 1] = time; D[od + 2] = L.a; D[od + 3] = time;
    D[od + 4] = a; D[od + 5] = time; D[od + 6] = a; D[od + 7] = time;
    this.head = (i + 1) % this.max;
    L.x = x; L.y = y; L.z = z; L.a = a;
    this.dirty = true;
  }

  update(time) {
    this.mat.uniforms.uTime.value = time;
    if (this.dirty) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.aData.needsUpdate = true;
      this.dirty = false;
    }
  }
}

// ---------------------------------------------------------------- smoke
export class Smoke {
  constructor(max = 500) {
    this.max = max;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.attributes.position = base.attributes.position;
    g.attributes.uv = base.attributes.uv;
    this.p = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3);
    this.s = new Float32Array(max * 4); // size, alpha, rotation, brightness
    this.life = new Float32Array(max);
    this.age = new Float32Array(max);
    this.grow = new Float32Array(max);
    this.a0 = new Float32Array(max);
    this.spin = new Float32Array(max);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('iSAR', new THREE.InstancedBufferAttribute(this.s, 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = max;
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: puffTexture() }, uTint: { value: new THREE.Color(0xa0a8b8) } }]),
      fog: true, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`
        #include <common>
        #include <fog_pars_vertex>
        attribute vec3 iPos; attribute vec4 iSAR; varying vec2 vUv; varying float vA; varying float vB;
        void main() {
          float c = cos(iSAR.z), s = sin(iSAR.z);
          vec2 q = mat2(c, -s, s, c) * position.xy * iSAR.x;
          vec4 mvPosition = viewMatrix * vec4(iPos, 1.0);
          mvPosition.xy += q;
          gl_Position = projectionMatrix * mvPosition;
          vUv = uv; vA = iSAR.y; vB = iSAR.w;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        #include <common>
        #include <fog_pars_fragment>
        uniform sampler2D map; uniform vec3 uTint; varying vec2 vUv; varying float vA; varying float vB;
        void main() {
          float a = texture2D(map, vUv).a * vA;
          if (a < 0.004) discard;
          gl_FragColor = vec4(uTint * vB, a);
          #include <fog_fragment>
        }`,
    });
    // UniformsUtils.merge clones textures (and the clone is never uploaded), so set it after
    this.mat.uniforms.map.value = puffTexture();
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.next = 0;
    for (let i = 0; i < max; i++) this.life[i] = 0;
  }

  setTint(hex) { this.mat.uniforms.uTint.value.setHex(hex); }

  emit(x, y, z, vx, vy, vz, size, life, alpha, grow, bright = 1) {
    const i = this.next;
    this.next = (i + 1) % this.max;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.s[i * 4] = size; this.s[i * 4 + 1] = 0; this.s[i * 4 + 2] = Math.random() * 6.28; this.s[i * 4 + 3] = bright;
    this.life[i] = life; this.age[i] = 0; this.grow[i] = grow; this.a0[i] = alpha;
    this.spin[i] = (Math.random() - 0.5) * 0.8;
  }

  update(dt) {
    const drag = Math.exp(-1.6 * dt);
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.s[i * 4 + 1] = 0; continue; }
      const a = (this.age[i] += dt);
      const L = this.life[i];
      if (a >= L) { this.life[i] = 0; this.s[i * 4 + 1] = 0; continue; }
      const o = i * 3;
      this.v[o] *= drag; this.v[o + 2] *= drag;
      this.v[o + 1] = this.v[o + 1] * drag + 0.35 * dt;
      this.p[o] += this.v[o] * dt; this.p[o + 1] += this.v[o + 1] * dt; this.p[o + 2] += this.v[o + 2] * dt;
      const t = a / L;
      this.s[i * 4] += this.grow[i] * dt * (1 - t * 0.6);
      this.s[i * 4 + 1] = this.a0[i] * Math.min(1, t * 6) * (1 - t) * (1 - t);
      this.s[i * 4 + 2] += this.spin[i] * dt;
    }
    this.geo.attributes.iPos.needsUpdate = true;
    this.geo.attributes.iSAR.needsUpdate = true;
  }

  clear() { this.life.fill(0); this.s.fill(0); }
}

// ---------------------------------------------------------------- sparks
export class Sparks {
  constructor(max = 260) {
    this.max = max;
    this.p = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.age = new Float32Array(max);
    this.pos = new Float32Array(max * 6);
    this.col = new Float32Array(max * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.geo = g;
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    this.mesh.frustumCulled = false;
    this.next = 0;
  }

  burst(x, y, z, nx, nz, vx, vz, strength) {
    const n = Math.round(clamp(strength * 6, 4, 40));
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (i + 1) % this.max;
      this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
      const sp = 3 + Math.random() * 9 * clamp(strength / 4, 0.4, 1.6);
      // along the wall with the car, kicked out from it, and up
      this.v[i * 3] = vx * 0.6 + nx * sp * 0.5 + (Math.random() - 0.5) * 4;
      this.v[i * 3 + 1] = 1 + Math.random() * 4;
      this.v[i * 3 + 2] = vz * 0.6 + nz * sp * 0.5 + (Math.random() - 0.5) * 4;
      this.life[i] = 0.25 + Math.random() * 0.45; this.age[i] = 0;
    }
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const o = i * 3, o6 = i * 6;
      if (this.life[i] <= 0) { this.col.fill(0, o6, o6 + 6); continue; }
      this.age[i] += dt;
      if (this.age[i] > this.life[i]) { this.life[i] = 0; continue; }
      this.v[o + 1] -= 9.8 * dt;
      this.p[o] += this.v[o] * dt; this.p[o + 1] += this.v[o + 1] * dt; this.p[o + 2] += this.v[o + 2] * dt;
      if (this.p[o + 1] < this.floor) { this.p[o + 1] = this.floor; this.v[o + 1] *= -0.35; }
      const t = 1 - this.age[i] / this.life[i];
      this.pos[o6] = this.p[o]; this.pos[o6 + 1] = this.p[o + 1]; this.pos[o6 + 2] = this.p[o + 2];
      this.pos[o6 + 3] = this.p[o] - this.v[o] * 0.035; this.pos[o6 + 4] = this.p[o + 1] - this.v[o + 1] * 0.035; this.pos[o6 + 5] = this.p[o + 2] - this.v[o + 2] * 0.035;
      const b = 4 * t;
      this.col[o6] = b; this.col[o6 + 1] = b * 0.55; this.col[o6 + 2] = b * 0.15;
      this.col[o6 + 3] = b * 0.6; this.col[o6 + 4] = b * 0.2; this.col[o6 + 5] = 0;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- speed streaks
export class SpeedLines {
  constructor(n = 70) {
    this.n = n;
    this.pos = new Float32Array(n * 6);
    this.col = new Float32Array(n * 6);
    this.p = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.geo = g;
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    this.mesh.frustumCulled = false;
    this.init = false;
  }

  update(dt, cam, vx, vy, vz, speed, strength) {
    const k = clamp((speed - 28) / 40, 0, 1) * strength;
    const fx = vx / (speed || 1), fz = vz / (speed || 1);
    for (let i = 0; i < this.n; i++) {
      const o = i * 3;
      let rel = (this.p[o] - cam.position.x) * fx + (this.p[o + 2] - cam.position.z) * fz;
      if (!this.init || rel < -4 || rel > 60) {
        // respawn ahead of the camera, around the view axis
        const ang = Math.random() * Math.PI * 2, rad = 3 + Math.random() * 7;
        const ahead = 20 + Math.random() * 40;
        this.p[o] = cam.position.x + fx * ahead + Math.cos(ang) * rad * fz;
        this.p[o + 1] = cam.position.y + Math.sin(ang) * rad * 0.6 + 0.5;
        this.p[o + 2] = cam.position.z + fz * ahead - Math.cos(ang) * rad * fx;
        rel = ahead;
      }
      // lines are fixed in the world; the car rushes past them
      const L = speed * 0.06;
      const o6 = i * 6;
      this.pos[o6] = this.p[o]; this.pos[o6 + 1] = this.p[o + 1]; this.pos[o6 + 2] = this.p[o + 2];
      this.pos[o6 + 3] = this.p[o] + fx * L; this.pos[o6 + 4] = this.p[o + 1] + vy / (speed || 1) * L; this.pos[o6 + 5] = this.p[o + 2] + fz * L;
      const a = k * 0.35 * clamp(rel / 10, 0, 1);
      this.col.fill(a, o6, o6 + 3);
      this.col.fill(0, o6 + 3, o6 + 6);
    }
    this.init = true;
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- exhaust flames
export class ExhaustFlames {
  constructor(carModel) {
    const mat = new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(3, 1.6, 0.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    this.sprites = [-1, 1].map((sx) => {
      const s = new THREE.Sprite(mat.clone());
      s.position.set(sx * 0.42, 0.26, -2.48);
      s.scale.setScalar(0.01);
      carModel.body.add(s);
      return s;
    });
    this.t = 0;
  }
  pop(big = false) { this.t = big ? 0.12 : 0.07; this.big = big; }
  update(dt) {
    this.t -= dt;
    const on = this.t > 0;
    for (const s of this.sprites) {
      const k = on ? (this.big ? 0.9 : 0.55) * (0.7 + Math.random() * 0.6) : 0.001;
      s.scale.set(k, k * 0.7, 1);
      s.material.opacity = on ? 1 : 0;
    }
  }
}
