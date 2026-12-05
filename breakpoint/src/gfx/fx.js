// Particles and short-lived effects: dust, sparks, steam, splashes, shock rings, breaking floors, confetti,
// ability effects. Two point clouds (one that adds light, one that covers) plus a few pooled meshes.
import * as THREE from '../three.js';

const PV = 'attribute vec4 aCol; attribute float aSize; varying vec4 vCol; uniform float uScale; void main(){ vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }';
const PF = 'varying vec4 vCol; uniform float uSoft; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float a = mix(1.0 - r, smoothstep(1.0, 0.55, r), uSoft); gl_FragColor = vec4(vCol.rgb, vCol.a * a); }';

class Cloud {
  constructor(scene, n, add) {
    this.n = n; this.live = 0; this.next = 0;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    this.d = new Float32Array(n * 12); // vx vy vz life max s0 s1 grav drag a0 r? (see emit)
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 }, uSoft: { value: add ? 0 : 1 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = add ? 12 : 11; scene.add(this.pts);
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, grav = 0, drag = 0) {
    const i = this.next; this.next = (i + 1) % this.n;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    const d = this.d, o = i * 12; d[o] = vx; d[o + 1] = vy; d[o + 2] = vz; d[o + 3] = life; d[o + 4] = life; d[o + 5] = s0; d[o + 6] = s1; d[o + 7] = grav; d[o + 8] = drag; d[o + 9] = a;
    this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b; this.col[i * 4 + 3] = a; this.size[i] = s0;
  }
  update(dt) {
    const d = this.d, p = this.pos, c = this.col, s = this.size;
    for (let i = 0; i < this.n; i++) {
      const o = i * 12; if (d[o + 3] <= 0) continue;
      d[o + 3] -= dt;
      if (d[o + 3] <= 0) { c[i * 4 + 3] = 0; s[i] = 0; continue; }
      const k = 1 - d[o + 3] / d[o + 4], f = Math.max(0, 1 - d[o + 8] * dt);
      d[o] *= f; d[o + 1] = d[o + 1] * f - d[o + 7] * dt; d[o + 2] *= f;
      p[i * 3] += d[o] * dt; p[i * 3 + 1] += d[o + 1] * dt; p[i * 3 + 2] += d[o + 2] * dt;
      s[i] = d[o + 5] + (d[o + 6] - d[o + 5]) * k; c[i * 4 + 3] = d[o + 9] * (1 - k * k);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aCol.needsUpdate = true; this.geo.attributes.aSize.needsUpdate = true;
  }
}

const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, M4 = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3();

export class Fx {
  constructor(scene, Q, mats) {
    this.scene = scene; this.Q = Q; const n = Q.particles;
    this.add = new Cloud(scene, n, true); this.alpha = new Cloud(scene, n, false);
    // floor chunks
    this.chunkN = Q.lite ? 40 : 110; this.chunks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.35, 1), mats.trim, this.chunkN); this.chunks.frustumCulled = false; this.chunks.castShadow = !!Q.shadow;
    this.cd = new Float32Array(this.chunkN * 11); this.ci = 0; scene.add(this.chunks);
    for (let i = 0; i < this.chunkN; i++) { M4.makeScale(0, 0, 0); this.chunks.setMatrixAt(i, M4); }
    // shock rings
    this.rings = [];
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 9; scene.add(m); this.rings.push({ m, t: 0, life: 1, r0: 0, r1: 1 }); }
    this.ri = 0;
    // shield bubbles
    this.shields = [];
    const sm = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uT; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); float hexa = 0.5 + 0.5 * sin(vP.y * 14.0 + uT * 6.0); gl_FragColor = vec4(vec3(0.35, 0.85, 1.6) * (f * 1.6 + hexa * 0.08), f * 0.85 + 0.05); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.shieldMat = sm;
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 14), sm); m.visible = false; m.renderOrder = 13; scene.add(m); this.shields.push(m); }
    this.t = 0;
  }
  resize(h, fov) { const s = h / (2 * Math.tan(fov * Math.PI / 360)); this.add.mat.uniforms.uScale.value = s; this.alpha.mat.uniforms.uScale.value = s; }

  ring(x, y, z, r0, r1, life, color) { const r = this.rings[this.ri]; this.ri = (this.ri + 1) % this.rings.length; r.t = 0; r.life = life; r.r0 = r0; r.r1 = r1; r.m.position.set(x, y, z); r.m.material.color.set(color); r.m.visible = true; }
  dust(x, y, z, n, k = 1, c = 0.8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (1.5 + Math.random() * 2.5) * k; this.alpha.emit(x + Math.cos(a) * 0.2, y + 0.08, z + Math.sin(a) * 0.2, Math.cos(a) * s, 0.4 + Math.random() * 0.8, Math.sin(a) * s, 0.4 + Math.random() * 0.3, 0.25, 0.9 * k, c, c, c * 1.03, 0.3, -0.5, 3); } }
  sparks(x, y, z, n, r = 3, g = 1.6, b = 0.4, sp = 7) { for (let i = 0; i < n; i++) this.add.emit(x, y, z, rnd(sp), Math.random() * sp, rnd(sp), 0.25 + Math.random() * 0.35, 0.16, 0.03, r, g, b, 1, 18, 1); }
  hit(x, y, z) { this.sparks(x, y, z, 16, 3, 2.2, 1); this.ring(x, y, z, 0.3, 2.2, 0.3, 0xffe2a8); this.dust(x, y - 0.5, z, 6); }
  jet(p) {
    const k = p.kind === 'geyser';
    if (p.dir[1] > 0.9) { const a = Math.random() * 6.28, r = Math.random() * p.r * 0.5; (k ? this.alpha : this.alpha).emit(p.pos[0] + Math.cos(a) * r, p.pos[1] + 0.1, p.pos[2] + Math.sin(a) * r, rnd(1.2), 11 + Math.random() * 7, rnd(1.2), 0.55 + Math.random() * 0.3, 0.5, 2.1, k ? 0.7 : 0.95, k ? 0.95 : 0.95, 1, k ? 0.5 : 0.32, k ? 14 : 2, 0.6); if (k && Math.random() < 0.4) this.add.emit(p.pos[0] + Math.cos(a) * r, p.pos[1] + 0.2, p.pos[2] + Math.sin(a) * r, rnd(2.5), 9 + Math.random() * 8, rnd(2.5), 0.7, 0.14, 0.05, 0.8, 1.6, 2, 0.9, 16, 0.3); } else {
      const sx = -p.dir[2], sz = p.dir[0], o = rnd(p.r * 0.3); this.alpha.emit(p.pos[0] + sx * o, p.pos[1] + 0.5 + Math.random() * 0.7, p.pos[2] + sz * o, p.dir[0] * (9 + Math.random() * 6) + rnd(0.8), rnd(0.8) + 0.6, p.dir[2] * (9 + Math.random() * 6) + rnd(0.8), 0.6, 0.45, 2.2, 0.95, 0.95, 0.97, 0.3, -0.6, 1.2);
    }
  }
  splash(x, y, z) { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, s = 1 + Math.random() * 3; this.alpha.emit(x, y, z, Math.cos(a) * s, 4 + Math.random() * 6, Math.sin(a) * s, 0.7, 0.35, 0.12, 0.75, 0.95, 1, 0.75, 16, 0.4); } this.ring(x, y + 0.05, z, 0.3, 3.2, 0.7, 0xbff6ff); }
  blink(x, y, z, tx, ty, tz) { for (let i = 0; i <= 18; i++) { const k = i / 18; this.add.emit(x + (tx - x) * k + rnd(0.15), y + 0.9 + (ty - y) * k + rnd(0.5), z + (tz - z) * k + rnd(0.15), 0, 0, 0, 0.3 + k * 0.25, 0.5, 0.05, 0.6, 1.6, 3, 1); } this.sparks(x, y + 1, z, 10, 0.6, 1.6, 3, 4); this.sparks(tx, ty + 1, tz, 14, 0.6, 1.6, 3, 5); this.ring(tx, ty + 0.05, tz, 0.2, 1.8, 0.35, 0x7fd8ff); }
  out(x, y, z, color) { const c = new THREE.Color(color); for (let i = 0; i < 40; i++) this.add.emit(x + rnd(0.4), y + Math.random() * 1.5, z + rnd(0.4), rnd(5), 3 + Math.random() * 9, rnd(5), 0.6 + Math.random() * 0.6, 0.3, 0.04, c.r * 3, c.g * 3, c.b * 3, 1, 9, 0.5); }
  confetti(x, y, z, n) { for (let i = 0; i < n; i++) { const c = new THREE.Color().setHSL(Math.random(), 0.9, 0.58); this.alpha.emit(x + rnd(3), y + 3.5 + Math.random() * 3, z + rnd(3), rnd(2.4), 1 + Math.random() * 3, rnd(2.4), 2.2 + Math.random() * 1.8, 0.2, 0.16, c.r, c.g, c.b, 1, 3.2, 1.1); } }
  trail(kind, x, y, z) {
    if (kind === 'sparks') this.add.emit(x + rnd(0.15), y + 0.12, z + rnd(0.15), rnd(0.8), 0.8 + Math.random(), rnd(0.8), 0.4, 0.14, 0.02, 3, 1.5, 0.3, 1, 6, 0);
    else if (kind === 'stardust') this.add.emit(x + rnd(0.25), y + 0.2 + Math.random() * 0.9, z + rnd(0.25), 0, 0.2, 0, 0.7, 0.05, 0.2, 2.4, 2.1, 1.2, 0.9);
    else if (kind === 'flame') this.add.emit(x + rnd(0.12), y + 0.1, z + rnd(0.12), rnd(0.3), 1.6 + Math.random(), rnd(0.3), 0.45, 0.4, 0.05, 3, 0.9 + Math.random() * 0.6, 0.15, 0.9, -2, 0);
    else if (kind === 'bubbles') this.alpha.emit(x + rnd(0.25), y + 0.3 + Math.random() * 0.6, z + rnd(0.25), rnd(0.2), 1 + Math.random(), rnd(0.2), 0.9, 0.08, 0.22, 0.7, 0.95, 1, 0.55, -1, 0.5);
    else if (kind === 'burst') this.add.emit(x + rnd(0.2), y + 0.4 + Math.random() * 0.9, z + rnd(0.2), 0, 0, 0, 0.3, 0.42, 0.04, 2.6, 1.9, 0.5, 0.8);
  }
  wind(cx, cy, cz, wx, wz, k) { for (let i = 0; i < 3; i++) this.add.emit(cx + rnd(26) - wx * 1.6, cy + Math.random() * 9 - 1, cz + rnd(26) - wz * 1.6, wx * 2.4, rnd(0.4), wz * 2.4, 0.8, 0.11, 0.11, 1.5, 1.6, 1.8, 0.5 * k); }
  ambient(kind, cx, cy, cz) {
    if (kind === 'aqua') this.alpha.emit(cx + rnd(30), cy - 6 + Math.random() * 6, cz + rnd(30), rnd(0.2), 1.2 + Math.random(), rnd(0.2), 3, 0.1, 0.2, 0.8, 0.97, 1, 0.4, -0.3, 0);
    else if (kind === 'industrial') this.add.emit(cx + rnd(34), cy - 14, cz + rnd(20), rnd(0.5), 2.5 + Math.random() * 2, rnd(0.5), 3.5, 0.12, 0.02, 3, 1.1, 0.2, 0.9, -0.4, 0);
  }
  // A floor has dropped: a few slabs tumble away and dust kicks up.
  crumble(d) {
    const s = d.solid, r = s.kind === 'box' ? Math.max(s.hx, s.hz) : s.r, n = Math.min(9, 3 + Math.round(r));
    for (let i = 0; i < n; i++) {
      const j = this.ci; this.ci = (j + 1) % this.chunkN; const o = j * 11, c = this.cd, a = Math.random() * 6.28, rr = Math.random() * r * 0.8;
      c[o] = d.pos[0] + Math.cos(a) * rr; c[o + 1] = d.pos[1] - 0.2; c[o + 2] = d.pos[2] + Math.sin(a) * rr; c[o + 3] = rnd(2.5); c[o + 4] = Math.random() * 3; c[o + 5] = rnd(2.5); c[o + 6] = Math.random() * 6; c[o + 7] = rnd(5); c[o + 8] = rnd(5); c[o + 9] = 2.2; c[o + 10] = 0.5 + Math.random() * 0.9;
    }
    this.dust(d.pos[0], d.pos[1], d.pos[2], this.Q.lite ? 5 : 12, Math.min(2.2, 0.8 + r * 0.25));
  }
  shield(i, x, y, z, on) { const m = this.shields[i]; if (!m) return; m.visible = on; if (on) m.position.set(x, y + 0.95, z); }
  hideShields() { for (const m of this.shields) m.visible = false; }

  update(dt) {
    this.t += dt; this.add.update(dt); this.alpha.update(dt); this.shieldMat.uniforms.uT.value = this.t;
    for (const r of this.rings) { if (!r.m.visible) continue; r.t += dt; const k = r.t / r.life; if (k >= 1) { r.m.visible = false; continue; } const e = 1 - (1 - k) * (1 - k); r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * e); r.m.material.opacity = (1 - k) * 0.9; }
    const c = this.cd; let any = false;
    for (let i = 0; i < this.chunkN; i++) {
      const o = i * 11; if (c[o + 9] <= 0) continue; any = true;
      c[o + 9] -= dt; c[o + 4] -= 30 * dt; c[o] += c[o + 3] * dt; c[o + 1] += c[o + 4] * dt; c[o + 2] += c[o + 5] * dt; c[o + 6] += c[o + 7] * dt;
      const s = c[o + 9] <= 0 ? 0 : c[o + 10];
      M4.compose(V.set(c[o], c[o + 1], c[o + 2]), Q4.setFromEuler(E.set(c[o + 6], c[o + 6] * 0.7, c[o + 8] * this.t * 0.2)), S3.set(s, s, s)); this.chunks.setMatrixAt(i, M4);
    }
    if (any) this.chunks.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const c of [this.add, this.alpha]) { this.scene.remove(c.pts); c.geo.dispose(); c.mat.dispose(); }
    this.scene.remove(this.chunks); this.chunks.geometry.dispose();
    for (const r of this.rings) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); }
    for (const m of this.shields) { this.scene.remove(m); m.geometry.dispose(); } this.shieldMat.dispose();
  }
}
