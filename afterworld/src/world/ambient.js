// Small touches that make the region feel alive: birds by day, fireflies by night, and hit particles.
// (Real creatures with behaviour arrive in Phase 2.)
import * as THREE from '../three.js';
import { mulberry32 } from '../core/rng.js';
import { heightAt } from './heightfield.js';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();

export class Ambient {
  constructor(scene) {
    const rnd = mulberry32(555);
    const dotCv = document.createElement('canvas'); dotCv.width = dotCv.height = 32;
    const dg = dotCv.getContext('2d'), gr = dg.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    dg.fillStyle = gr; dg.fillRect(0, 0, 32, 32);
    const dot = new THREE.CanvasTexture(dotCv);
    // Birds: a flat "V" whose wings flap by squashing it up and down
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.25, -0.9, 0.35, -0.1, 0, 0, 0.35, 0.9, 0.35, -0.1, 0, 0, -0.25], 3));
    g.computeVertexNormals();
    this.birds = [];
    for (let f = 0; f < 3; f++) {
      const cx = (rnd() - 0.5) * 300, cz = (rnd() - 0.5) * 300, rad = 40 + rnd() * 50;
      for (let i = 0; i < 5; i++) this.birds.push({ cx, cz, rad: rad + (rnd() - 0.5) * 14, a: rnd() * 0.6 + f * 2, h: 38 + rnd() * 16 + f * 6, sp: 0.09 + rnd() * 0.03, ph: rnd() * 6 });
    }
    this.birdMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#2a2f38', side: THREE.DoubleSide }), this.birds.length);
    this.birdMesh.frustumCulled = false;
    scene.add(this.birdMesh);

    // Fireflies: points that wrap around the player
    this.FN = 70; this.fBox = 44;
    this.fSeed = new Float32Array(this.FN * 4);
    for (let i = 0; i < this.FN * 4; i++) this.fSeed[i] = rnd();
    this.fPos = new Float32Array(this.FN * 3);
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(this.fPos, 3));
    this.flies = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#f6ff9a', map: dot, size: 0.3, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.flies.frustumCulled = false;
    scene.add(this.flies);

    // Particles for chopping, mining and building
    this.PN = 200;
    this.pPos = new Float32Array(this.PN * 3).fill(-999);
    this.pCol = new Float32Array(this.PN * 3);
    this.pVel = new Float32Array(this.PN * 3);
    this.pLife = new Float32Array(this.PN);
    this.pNext = 0;
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.parts = new THREE.Points(pg, new THREE.PointsMaterial({ map: dot, size: 0.26, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, alphaTest: 0.2 }));
    this.parts.frustumCulled = false;
    scene.add(this.parts);
    this.t = 0;
  }

  burst(x, y, z, color, count = 10, speed = 3) {
    const c = new THREE.Color(color);
    for (let n = 0; n < count; n++) {
      const i = this.pNext; this.pNext = (this.pNext + 1) % this.PN;
      this.pPos[i * 3] = x; this.pPos[i * 3 + 1] = y; this.pPos[i * 3 + 2] = z;
      const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6);
      this.pVel[i * 3] = Math.cos(a) * s; this.pVel[i * 3 + 1] = 1.5 + Math.random() * speed; this.pVel[i * 3 + 2] = Math.sin(a) * s;
      const k = 0.8 + Math.random() * 0.4;
      this.pCol[i * 3] = c.r * k; this.pCol[i * 3 + 1] = c.g * k; this.pCol[i * 3 + 2] = c.b * k;
      this.pLife[i] = 0.5 + Math.random() * 0.4;
    }
    this.parts.geometry.attributes.color.needsUpdate = true;
  }

  update(dt, pos, night) {
    this.t += dt;
    // birds (hidden at night)
    const day = 1 - night;
    this.birds.forEach((b, i) => {
      b.a += b.sp * dt;
      const x = b.cx + Math.cos(b.a) * b.rad, z = b.cz + Math.sin(b.a) * b.rad;
      _e.set(0, -b.a, 0.25);
      _m.compose(_p.set(x, b.h + Math.sin(this.t * 0.4 + b.ph) * 2, z), _q.setFromEuler(_e), _s.set(day, Math.sin(this.t * 7 + b.ph) * day, day));
      this.birdMesh.setMatrixAt(i, _m);
    });
    this.birdMesh.instanceMatrix.needsUpdate = true;
    this.birdMesh.visible = day > 0.02;

    // fireflies
    this.flies.material.opacity = night * 0.9;
    this.flies.visible = night > 0.02;
    if (this.flies.visible) {
      const B = this.fBox;
      for (let i = 0; i < this.FN; i++) {
        const sx = this.fSeed[i * 4] * B, sz = this.fSeed[i * 4 + 1] * B, ph = this.fSeed[i * 4 + 2] * 6.283, hh = this.fSeed[i * 4 + 3];
        const x = ((sx - pos.x) % B + B * 1.5) % B - B / 2 + pos.x + Math.sin(this.t * 0.5 + ph) * 1.2;
        const z = ((sz - pos.z) % B + B * 1.5) % B - B / 2 + pos.z + Math.cos(this.t * 0.4 + ph) * 1.2;
        const g = heightAt(x, z);
        this.fPos[i * 3] = x; this.fPos[i * 3 + 2] = z;
        this.fPos[i * 3 + 1] = g < 0.5 ? -999 : g + 0.6 + hh * 1.8 + Math.sin(this.t * 0.9 + ph) * 0.35;
      }
      this.flies.geometry.attributes.position.needsUpdate = true;
    }

    // particles
    let alive = false;
    for (let i = 0; i < this.PN; i++) {
      if (this.pLife[i] <= 0) continue;
      alive = true;
      this.pLife[i] -= dt;
      if (this.pLife[i] <= 0) { this.pPos[i * 3 + 1] = -999; continue; }
      this.pVel[i * 3 + 1] -= 14 * dt;
      this.pPos[i * 3] += this.pVel[i * 3] * dt; this.pPos[i * 3 + 1] += this.pVel[i * 3 + 1] * dt; this.pPos[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
    }
    if (alive || this._wasAlive) this.parts.geometry.attributes.position.needsUpdate = true;
    this._wasAlive = alive;
  }
}
