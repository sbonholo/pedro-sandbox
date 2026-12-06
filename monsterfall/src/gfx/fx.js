// Visual effects: GPU particles, sword ribbons, flames, portals, energy walls, shock rings,
// ground warnings for enemy attacks, and a fixed pool of point lights shared by everything that glows.
import * as THREE from '../three.js';
import { clamp } from '../core/util.js';

// ---------------------------------------------------------------- sprite sheet (4 x 2 cells)
function atlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); const S = 128;
  const cell = (i, fn) => { g.save(); g.translate((i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2); fn(); g.restore(); };
  const radial = (r, stops) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, a] of stops) gr.addColorStop(o, `rgba(255,255,255,${a})`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  cell(0, () => radial(60, [[0, 1], [0.25, 0.55], [0.6, 0.14], [1, 0]]));                       // soft glow
  cell(1, () => { radial(58, [[0, 1], [0.1, 0.9], [0.3, 0.2], [1, 0]]); });                     // hot spark
  cell(2, () => { const gr = g.createLinearGradient(-60, 0, 60, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 60, 7, 0, 0, 7); g.fill(); }); // streak
  cell(3, () => { let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 46; i++) { g.save(); g.translate((r() - 0.5) * 62, (r() - 0.5) * 62); radial(14 + r() * 22, [[0, 0.22], [0.6, 0.1], [1, 0]]); g.restore(); } }); // smoke puff
  cell(4, () => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.filter = 'blur(2px)'; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.filter = 'none'; });   // ring
  cell(5, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-40, 28); g.lineTo(6, -46); g.lineTo(44, 18); g.closePath(); g.fill(); });                 // shard
  cell(6, () => { radial(30, [[0, 1], [0.4, 0.3], [1, 0]]); g.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 2; k++) { g.rotate(Math.PI / 2 * k + 0.4); g.beginPath(); g.ellipse(0, 0, 60, 3.5, 0, 0, 7); g.fill(); } }); // flare
  cell(7, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -52); g.lineTo(14, 0); g.lineTo(0, 52); g.lineTo(-14, 0); g.closePath(); g.fill(); });   // diamond mote
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

const P_VERT = /* glsl */`
attribute vec4 aPosT; attribute vec4 aVelL; attribute vec4 aCol; attribute vec4 aPar; attribute vec4 aPar2;
uniform float uTime; varying vec2 vUv; varying vec4 vCol;
void main(){
  float age = uTime - aPosT.w, t = age / aVelL.w;
  if (t < 0.0 || t > 1.0){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float dr = aPar.w, k = dr > 0.001 ? (1.0 - exp(-dr * age)) / dr : age;
  vec3 p = aPosT.xyz + aVelL.xyz * k + vec3(0.0, -0.5 * aPar.z * age * age, 0.0);
  vec3 vel = aVelL.xyz * exp(-dr * age) + vec3(0.0, -aPar.z * age, 0.0);
  float size = mix(aPar.x, aPar.y, t);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  if (aPar2.x > 0.0){
    vec3 vv = (viewMatrix * vec4(vel, 0.0)).xyz; vec2 dir = normalize(vv.xy + vec2(1e-5, 0.0));
    float len = size * (1.0 + aPar2.x * length(vv));
    mv.xy += dir * position.x * len + vec2(-dir.y, dir.x) * position.y * size;
  } else {
    float a = aPar2.z + aPar2.w * age, c = cos(a), s = sin(a);
    mv.xy += vec2(position.x * c - position.y * s, position.x * s + position.y * c) * size;
  }
  gl_Position = projectionMatrix * mv;
  float sp = aPar2.y; vUv = (uv + vec2(mod(sp, 4.0), 1.0 - floor(sp / 4.0))) * vec2(0.25, 0.5);
  vCol = vec4(aCol.rgb, aCol.a * smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.5, 1.0, t)));
}`;
const P_FRAG = /* glsl */`
uniform sampler2D uAtlas; uniform float uAdd; varying vec2 vUv; varying vec4 vCol;
void main(){ float a = texture2D(uAtlas, vUv).a * vCol.a; if (a < 0.003) discard; gl_FragColor = vec4(vCol.rgb * a, a * (1.0 - uAdd)); }`;

class Particles {
  constructor(cap, tex, additive, time) {
    this.cap = cap; this.head = 0; this.lo = cap; this.hi = -1; this.wrapped = false;
    const base = new THREE.PlaneGeometry(1, 1), g = (this.geo = new THREE.InstancedBufferGeometry());
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.arr = {};
    for (const n of ['aPosT', 'aVelL', 'aCol', 'aPar', 'aPar2']) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); this.arr[n] = a;
    }
    this.arr.aPosT.array.fill(-1e6); g.instanceCount = cap;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uAtlas: { value: tex }, uTime: time, uAdd: { value: additive ? 1 : 0 } }, vertexShader: P_VERT, fragmentShader: P_FRAG,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, fog: false,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 60 : 50;
  }
  add(t, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, grav, drag, stretch, sprite, rot, spin) {
    const i = this.head, o = i * 4, A = this.arr;
    A.aPosT.array[o] = x; A.aPosT.array[o + 1] = y; A.aPosT.array[o + 2] = z; A.aPosT.array[o + 3] = t;
    A.aVelL.array[o] = vx; A.aVelL.array[o + 1] = vy; A.aVelL.array[o + 2] = vz; A.aVelL.array[o + 3] = life;
    A.aCol.array[o] = r; A.aCol.array[o + 1] = g; A.aCol.array[o + 2] = b; A.aCol.array[o + 3] = a;
    A.aPar.array[o] = s0; A.aPar.array[o + 1] = s1; A.aPar.array[o + 2] = grav; A.aPar.array[o + 3] = drag;
    A.aPar2.array[o] = stretch; A.aPar2.array[o + 1] = sprite; A.aPar2.array[o + 2] = rot; A.aPar2.array[o + 3] = spin;
    if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i;
    this.head = i + 1; if (this.head >= this.cap) { this.head = 0; this.wrapped = true; }
  }
  flush() {
    if (this.hi < 0) return;
    for (const n in this.arr) {
      const a = this.arr[n];
      if (this.wrapped) a.addUpdateRange(0, this.cap * 4); else a.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4);
      a.needsUpdate = true;
    }
    this.lo = this.cap; this.hi = -1; this.wrapped = false;
  }
}

// ---------------------------------------------------------------- shaders for set pieces
const HEX = /* glsl */`
float hexLine(vec2 p){ p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(fract(p) - 0.5); return smoothstep(0.0, 0.07, abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0)); }`;
const UV_VERT = 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';

const FLAME_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime, uSeed, uGain; uniform vec3 uCold, uHot; varying vec2 vUv;
void main(){
  float n = texture2D(uNoise, vec2(vUv.x * 0.6 + uSeed, vUv.y * 0.55 - uTime * 0.85)).r;
  float n2 = texture2D(uNoise, vec2(vUv.x * 1.5 + uSeed * 2.3, vUv.y * 1.3 - uTime * 1.7)).g;
  float side = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0);
  float f = smoothstep(0.30, 0.78, (1.0 - vUv.y) * side * 1.35 + (n - 0.5) * 0.9 + (n2 - 0.5) * 0.5 - vUv.y * 0.3);
  f *= smoothstep(0.0, 0.06, vUv.y);
  gl_FragColor = vec4(mix(uCold, uHot, f * f) * f * uGain, 1.0);
}`;
const PORTAL_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime, uOpen; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0; float r = length(p) / max(uOpen, 0.001); if (r > 1.0) discard;
  float a = atan(p.y, p.x) / 6.2832;
  float s1 = texture2D(uNoise, vec2(a * 2.0 + r * 1.5 - uTime * 0.22, r * 1.1 - uTime * 0.45)).r;
  float s2 = texture2D(uNoise, vec2(a * 3.0 - r * 2.4 + uTime * 0.13, r * 2.0 - uTime * 0.8)).a;
  float band = smoothstep(1.0, 0.72, r) * smoothstep(0.10, 0.62, r);
  vec3 c = mix(vec3(0.62, 0.0, 0.05), vec3(1.0, 0.30, 0.16), s1 * s2 * 1.5) * (0.04 + 1.7 * s1 * s2 * s1) * band * 1.25;
  c += vec3(1.0, 0.12, 0.16) * pow(s1, 5.0) * smoothstep(0.95, 0.3, r) * 0.5;
  c += vec3(1.0, 0.22, 0.20) * smoothstep(0.93, 1.0, r) * 1.8;
  // something looks back from the dark
  vec2 e = vec2(abs(p.x) - 0.13, p.y - 0.05 + 0.5 * p.x * p.x);
  c += vec3(1.0, 0.25, 0.1) * smoothstep(0.035, 0.0, length(e * vec2(1.0, 3.2))) * (0.25 + 0.2 * sin(uTime * 0.7)) * step(0.5, uOpen);
  gl_FragColor = vec4(c, 1.0);
}`;
const WALL_FRAG = /* glsl */`
uniform float uTime, uOn; uniform vec3 uColor; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
${HEX}
void main(){
  vec2 p = vUv * vec2(18.0, 9.0); float h = 1.0 - hexLine(p);
  float sweep = smoothstep(0.0, 0.2, fract(vUv.y * 1.5 - uTime * 0.35)) * smoothstep(0.5, 0.2, fract(vUv.y * 1.5 - uTime * 0.35));
  float foot = smoothstep(0.35, 0.0, vUv.y);
  float a = (h * (0.35 + 0.9 * sweep) + 0.05 + foot * 0.35) * uOn * smoothstep(1.0, 0.75, vUv.y);
  gl_FragColor = vec4(uColor * a * 1.8, 1.0);
}`;
const SHIELD_FRAG = /* glsl */`
uniform float uTime, uOn, uHit; uniform vec3 uColor; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
${HEX}
void main(){
  float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float h = 1.0 - hexLine(vUv * vec2(26.0, 13.0));
  float wave = 0.5 + 0.5 * sin(vUv.y * 22.0 - uTime * 5.0);
  float a = (fr * 1.3 + h * (0.12 + 0.3 * wave) + uHit * (0.5 + h)) * uOn;
  gl_FragColor = vec4(uColor * a * 1.7, 1.0);
}`;
const RING_FRAG = /* glsl */`
uniform vec3 uColor; uniform float uA; varying vec2 vUv;
void main(){ float r = length(vUv - 0.5) * 2.0; float a = smoothstep(0.62, 0.92, r) * smoothstep(1.0, 0.93, r); gl_FragColor = vec4(uColor * a * uA, 1.0); }`;
const TELE_FRAG = /* glsl */`
uniform vec3 uColor; uniform float uProg, uType, uArc, uTime; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0; float a = 0.0;
  if (uType < 0.5){                      // circle that fills from the centre
    float r = length(p); if (r > 1.0) discard;
    a = 0.05 + smoothstep(0.92, 0.97, r) * 0.9 + step(r, uProg) * 0.11 + smoothstep(0.05, 0.0, abs(r - uProg)) * 0.7;
  } else if (uType < 1.5){               // sector (fan) that fills outward
    float r = length(p); float ang = abs(atan(p.x, -p.y)); if (r > 1.0 || ang > uArc * 0.5) discard;
    a = 0.05 + smoothstep(0.94, 0.98, r) * 0.9 + smoothstep(uArc * 0.5 - 0.04, uArc * 0.5, ang) * 0.7 + step(r, uProg) * 0.11 + smoothstep(0.04, 0.0, abs(r - uProg)) * 0.6;
  } else {                               // lane that fills along its length
    float e = max(abs(p.x), abs(p.y)); float along = 1.0 - vUv.y;
    a = 0.05 + smoothstep(0.92, 0.98, abs(p.x)) * 0.8 + step(along, uProg) * 0.11 + smoothstep(0.02, 0.0, abs(along - uProg)) * 0.7;
    a *= step(e, 1.0);
  }
  a *= 0.75 + 0.25 * sin(uTime * 14.0);
  gl_FragColor = vec4(uColor * a * 1.5, 1.0);
}`;
const RIBBON_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform vec3 uColor; uniform float uTime, uGain; varying vec2 vUv; varying float vA;
void main(){
  float n = texture2D(uNoise, vec2(vUv.x * 2.0 - uTime * 0.8, vUv.y * 0.7)).r;
  float y = vUv.y, tip = smoothstep(0.35, 1.0, y);
  float edge = smoothstep(0.0, 0.3, y) * (0.05 + 0.95 * tip * tip) * smoothstep(1.0, 0.97, y);
  float a = vA * edge * (0.45 + 0.8 * n) + pow(vA, 6.0) * smoothstep(0.1, 0.5, y) * 0.5;   // soft sheet, bright leading edge
  vec3 c = mix(uColor, vec3(0.85, 0.95, 1.0), smoothstep(0.86, 1.0, y) * vA);
  gl_FragColor = vec4(c * a * uGain, 1.0);
}`;
const GLOW_FRAG = 'uniform vec3 uColor; uniform float uA; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 2.0); gl_FragColor = vec4(uColor * a * uA, 1.0); }';

const addMat = (frag, uniforms, o = {}) => new THREE.ShaderMaterial(Object.assign({ uniforms, vertexShader: UV_VERT, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }, o));

// A strip that follows the sword edge. Samples are pushed in world space, newest first.
export class Ribbon {
  constructor(fx, max = 44, life = 0.24, color = 0x3aa0ff, gain = 2.4) {
    this.max = max; this.life = life; this.s = []; this.fx = fx;
    const g = (this.geo = new THREE.BufferGeometry());
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 6), 3); this.uv = new THREE.BufferAttribute(new Float32Array(max * 4), 2); this.al = new THREE.BufferAttribute(new Float32Array(max * 2), 1);
    for (const a of [this.pos, this.uv, this.al]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.uv); g.setAttribute('aA', this.al);
    const idx = []; for (let i = 0; i < max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uNoise: { value: fx.noise }, uColor: { value: new THREE.Color(color) }, uTime: fx.time, uGain: { value: gain } },
      vertexShader: 'attribute float aA; varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: RIBBON_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 70; fx.scene.add(this.mesh);
  }
  push(bx, by, bz, tx, ty, tz, age = 0) { this.s.unshift({ bx, by, bz, tx, ty, tz, t: this.fx.time.value - age }); if (this.s.length > this.max) this.s.length = this.max; }
  clear() { this.s.length = 0; this.geo.setDrawRange(0, 0); }
  update() {
    const now = this.fx.time.value, s = this.s;
    while (s.length && now - s[s.length - 1].t > this.life) s.pop();
    const n = s.length; if (n < 2) { this.geo.setDrawRange(0, 0); return; }
    for (let i = 0; i < n; i++) {
      const p = s[i], k = (now - p.t) / this.life;
      this.pos.setXYZ(i * 2, p.bx, p.by, p.bz); this.pos.setXYZ(i * 2 + 1, p.tx, p.ty, p.tz);
      this.uv.setXY(i * 2, k, 0); this.uv.setXY(i * 2 + 1, k, 1);
      const a = (1 - k) * (1 - k); this.al.setX(i * 2, a); this.al.setX(i * 2 + 1, a);
    }
    this.pos.needsUpdate = this.uv.needsUpdate = this.al.needsUpdate = true; this.geo.setDrawRange(0, (n - 1) * 6);
  }
}

const _v = new THREE.Vector3();

export class Fx {
  constructor(gfx, mats, q) {
    this.gfx = gfx; this.scene = gfx.scene; this.noise = mats.noise; this.time = mats.time; this.q = q; this.dens = q.fx;
    const tex = atlas();
    this.add = new Particles(Math.round(2600 * clamp(q.fx, 1, 2)), tex, true, this.time);
    this.smk = new Particles(Math.round(520 * clamp(q.fx, 1, 2)), tex, false, this.time);
    this.scene.add(this.smk.mesh, this.add.mesh);
    // lights
    this.lights = []; this.flashes = []; this.sources = []; this.held = [];
    for (let i = 0; i < 10; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.position.set(0, -50, 0); this.scene.add(l); this.lights.push(l); }
    this.applyQuality(q);
    // pools
    this.rings = []; this.teles = []; this.ribbons = []; this.fires = []; this.glows = []; this.anim = [];
    this.ringGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(this.ringGeo, addMat(RING_FRAG, { uColor: { value: new THREE.Color() }, uA: { value: 0 } })); m.visible = false; m.renderOrder = 40; this.scene.add(m); this.rings.push({ m, t: 0, life: 0 }); }
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(this.ringGeo, addMat(TELE_FRAG, { uColor: { value: new THREE.Color(1, 0.3, 0.08) }, uProg: { value: 0 }, uType: { value: 0 }, uArc: { value: 1 }, uTime: this.time }, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.visible = false; m.renderOrder = 30; this.scene.add(m); this.teles.push({ m, used: false });
    }
    this.flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    this.glowGeo = this.ringGeo;
  }

  // Particle amount and how many point lights may shine at once (a light that is switched off costs nothing).
  applyQuality(q) { this.q = q; this.dens = q.fx; this.lights.forEach((l, i) => { l.visible = i < q.lights; if (!l.visible) l.intensity = 0; }); this.act = this.lights.slice(0, q.lights); }

  // ---- particles
  p(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a = 1, grav = 0, drag = 0, stretch = 0, sprite = 0, rot = 0, spin = 0) { this.add.add(this.time.value, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, grav, drag, stretch, sprite, rot, spin); }
  s(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a = 0.5, drag = 0.6, rot = 0, spin = 0.3) { this.smk.add(this.time.value, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, 0, drag, 0, 3, rot, spin); }
  n(count) { return Math.max(1, Math.round(count * this.dens)); }

  sparks(pos, dir, count, col, speed = 9, spread = 0.9, grav = 14) {
    for (let i = this.n(count); i--;) {
      const sp = speed * (0.35 + Math.random() * 0.9);
      const vx = (dir.x + (Math.random() - 0.5) * 2 * spread) * sp, vy = (dir.y + (Math.random() - 0.3) * 2 * spread) * sp, vz = (dir.z + (Math.random() - 0.5) * 2 * spread) * sp;
      this.p(pos.x, pos.y, pos.z, vx, vy, vz, 0.25 + Math.random() * 0.45, 0.05, 0.012, col.r * 3, col.g * 3, col.b * 3, 1, grav, 1.2, 0.045, 2);
    }
  }
  flash(pos, size, col, life = 0.14) { this.p(pos.x, pos.y, pos.z, 0, 0, 0, life, size, size * 1.7, col.r * 2.4, col.g * 2.4, col.b * 2.4, 1, 0, 0, 0, 0); this.p(pos.x, pos.y, pos.z, 0, 0, 0, life * 0.7, size * 1.3, size * 0.5, col.r * 2 + 1, col.g * 2 + 1, col.b * 2 + 1, 1, 0, 0, 0, 6, Math.random() * 3); }
  embers(pos, count, radius = 0.6, col = null) {
    for (let i = this.n(count); i--;) {
      const c = col || { r: 1, g: 0.36 + Math.random() * 0.3, b: 0.06 };
      this.p(pos.x + (Math.random() - 0.5) * radius * 2, pos.y + Math.random() * 0.4, pos.z + (Math.random() - 0.5) * radius * 2, (Math.random() - 0.5) * 1.2, 1.2 + Math.random() * 2.4, (Math.random() - 0.5) * 1.2, 1.2 + Math.random() * 2.2, 0.045 + Math.random() * 0.04, 0.01, c.r * 2.4, c.g * 2.4, c.b * 2.4, 1, -0.6, 0.35, 0, 1);
    }
  }
  smoke(pos, count, size = 1.2, shade = 0.05, up = 1.6, a = 0.42) {
    for (let i = this.n(count); i--;) this.s(pos.x + (Math.random() - 0.5) * size * 0.5, pos.y + Math.random() * 0.3, pos.z + (Math.random() - 0.5) * size * 0.5, (Math.random() - 0.5) * 0.7 + 0.25, up * (0.6 + Math.random() * 0.7), (Math.random() - 0.5) * 0.7, 2.4 + Math.random() * 2.2, size * 0.5, size * 2.6, shade, shade, shade * 1.15, a, 0.25, Math.random() * 6, (Math.random() - 0.5) * 0.6);
  }
  dust(pos, count, size = 1, col = 0.16, speed = 2.2) {
    for (let i = this.n(count); i--;) { const a = Math.random() * 6.283, sp = speed * (0.4 + Math.random() * 0.8); this.s(pos.x, pos.y + 0.12, pos.z, Math.cos(a) * sp, 0.3 + Math.random() * 0.6, Math.sin(a) * sp, 0.8 + Math.random() * 0.9, size * 0.4, size * 1.9, col, col * 0.94, col * 0.9, 0.34, 1.6, Math.random() * 6, (Math.random() - 0.5)); }
  }
  motes(pos, count, col, radius = 0.6, up = 1.4, life = 1.1) {
    for (let i = this.n(count); i--;) {
      this.p(pos.x + (Math.random() - 0.5) * radius * 2, pos.y + (Math.random() - 0.5) * radius * 2, pos.z + (Math.random() - 0.5) * radius * 2, (Math.random() - 0.5) * 1.6, up * (0.3 + Math.random()), (Math.random() - 0.5) * 1.6, life * (0.6 + Math.random() * 0.8), 0.10 + Math.random() * 0.07, 0.0, col.r * 2.2, col.g * 2.2, col.b * 2.2, 1, -0.4, 1.0, 0, Math.random() < 0.5 ? 7 : 1, Math.random() * 6, 2);
    }
  }
  shards(pos, count, col, speed = 7, size = 0.14) {
    for (let i = this.n(count); i--;) { const a = Math.random() * 6.283, sp = speed * (0.3 + Math.random()); this.p(pos.x, pos.y, pos.z, Math.cos(a) * sp, 1.5 + Math.random() * speed * 0.7, Math.sin(a) * sp, 0.6 + Math.random() * 0.6, size * (0.6 + Math.random()), size * 0.3, col.r, col.g, col.b, 1, 17, 0.4, 0, 5, Math.random() * 6, (Math.random() - 0.5) * 16); }
  }
  explosion(pos, size, col, smokeShade = 0.05) {
    this.flash(pos, size * 2.4, col, 0.2); this.sparks(pos, _v.set(0, 0.6, 0), 26 * size, col, 9 + size * 4, 1.0, 12);
    this.smoke(pos, 5 * size, size * 1.3, smokeShade, 1.3); this.ring(pos, size * 0.4, size * 3.4, 0.4, col, 1.6);
    this.light(pos, col, 260 * size, 9 + size * 7, 0.3);
  }

  // ---- rings / warnings
  ring(pos, r0, r1, life, col, gain = 1.4) {
    const r = this.rings.find((x) => !x.m.visible) || this.rings[0];
    r.m.visible = true; r.m.position.set(pos.x, pos.y + 0.06, pos.z); r.t = 0; r.life = life; r.r0 = r0; r.r1 = r1; r.gain = gain; r.m.material.uniforms.uColor.value.copy(col);
  }
  // type: 0 circle (size = radius), 1 fan (size = radius, arc in radians), 2 lane (size = [width, length])
  warn(type, pos, yaw, size, arc = 1, col = null) {
    const t = this.teles.find((x) => !x.used) || this.teles[0]; t.used = true; const m = t.m, u = m.material.uniforms;
    u.uType.value = type; u.uArc.value = arc; u.uProg.value = 0; if (col) u.uColor.value.copy(col); else u.uColor.value.setRGB(1, 0.3, 0.08);
    m.visible = true; m.rotation.set(0, yaw, 0); m.position.set(pos.x, pos.y + 0.05, pos.z);
    if (type === 2) { m.scale.set(size[0], 1, size[1]); m.translateZ(size[1] / 2); } else m.scale.set(size * 2, 1, size * 2);
    return { set: (k) => { u.uProg.value = k; }, end: () => { m.visible = false; t.used = false; }, m };
  }

  // ---- lights. Transient flashes come first; the rest go to the nearest registered sources.
  light(pos, col, intensity, dist, life) { this.flashes.push({ x: pos.x, y: pos.y, z: pos.z, r: col.r, g: col.g, b: col.b, i: intensity, d: dist, t: 0, life }); }
  source(pos, col, intensity, dist, flicker = 0) { const s = { pos: pos.clone(), col: new THREE.Color(col), i: intensity, d: dist, flicker, on: true, k: 1, seed: Math.random() * 10 }; this.sources.push(s); return s; }
  hold(col, intensity, dist) { const h = { pos: new THREE.Vector3(), col: new THREE.Color(col), i: intensity, d: dist, on: true }; this.held.push(h); return h; }

  // ---- set pieces
  fire(pos, size = 1, opts = {}) {
    const u = { uNoise: { value: this.noise }, uTime: this.time, uSeed: { value: Math.random() * 10 }, uGain: { value: opts.gain || 2.6 }, uCold: { value: new THREE.Color(opts.cold || 0xff2a05) }, uHot: { value: new THREE.Color(opts.hot || 0xffc040) } };
    const m = new THREE.Mesh(this.flameGeo, addMat(FLAME_FRAG, u)); m.position.copy(pos); m.scale.set(size * 1.5, size * 2.3, 1); m.renderOrder = 45; this.scene.add(m);
    const gl = new THREE.Mesh(this.glowGeo, addMat(GLOW_FRAG, { uColor: { value: new THREE.Color(opts.hot || 0xff7a20) }, uA: { value: 0.55 } }, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    gl.position.set(pos.x, pos.y + 0.04, pos.z); gl.scale.set(size * 9, 1, size * 9); gl.renderOrder = 28; this.scene.add(gl);
    const f = { m, gl, pos: pos.clone(), size, acc: Math.random(), smoke: opts.smoke !== false, src: this.source(_v.copy(pos).setY(pos.y + size * 0.8), opts.light || 0xff6a1e, 90 * size, 13 + size * 5, 0.35), blue: !!opts.blue, on: true };
    this.fires.push(f); return f;
  }
  portalDisc(radius) { const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.ShaderMaterial({ uniforms: { uNoise: { value: this.noise }, uTime: this.time, uOpen: { value: 1 } }, vertexShader: UV_VERT, fragmentShader: PORTAL_FRAG, side: THREE.DoubleSide, fog: false })); m.renderOrder = 5; return m; }
  wall(width, height, col = 0xff2040) { const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height).translate(0, height / 2, 0), addMat(WALL_FRAG, { uTime: this.time, uOn: { value: 0 }, uColor: { value: new THREE.Color(col) } })); m.renderOrder = 35; m.visible = false; return m; }
  shield(radius, col = 0x3aa8ff) { const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 18), addMat(SHIELD_FRAG, { uTime: this.time, uOn: { value: 0 }, uHit: { value: 0 }, uColor: { value: new THREE.Color(col) } }, { side: THREE.FrontSide })); m.renderOrder = 65; m.visible = false; return m; }
  glow(col, size, a = 0.6) { const m = new THREE.Mesh(this.glowGeo, addMat(GLOW_FRAG, { uColor: { value: new THREE.Color(col) }, uA: { value: a } }, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.scale.set(size, 1, size); m.renderOrder = 28; return m; }
  ribbon(max, life, color, gain) { const r = new Ribbon(this, max, life, color, gain); this.ribbons.push(r); return r; }

  update(dt, cam, focus) {
    const t = this.time.value;
    // fires: face the camera, shed embers and smoke when near
    for (const f of this.fires) {
      f.m.visible = f.gl.visible = f.on; f.src.on = f.on; if (!f.on) continue;
      f.m.rotation.y = Math.atan2(cam.position.x - f.pos.x, cam.position.z - f.pos.z);
      f.gl.material.uniforms.uA.value = 0.45 + 0.12 * Math.sin(t * 9 + f.src.seed * 3);
      const d2 = (f.pos.x - focus.x) ** 2 + (f.pos.z - focus.z) ** 2; if (d2 > 80 * 80) continue;
      f.acc += dt * (d2 < 35 * 35 ? 1 : 0.4);
      while (f.acc > 0.11) {
        f.acc -= 0.11;
        if (f.blue) this.embers(_v.copy(f.pos).setY(f.pos.y + f.size * 0.6), 1, f.size * 0.4, { r: 0.3, g: 0.7, b: 1 }); else this.embers(_v.copy(f.pos).setY(f.pos.y + f.size * 0.6), 1, f.size * 0.4);
        if (f.smoke && Math.random() < 0.45) this.smoke(_v.copy(f.pos).setY(f.pos.y + f.size * 1.9), 1, f.size * 1.1, 0.035, 1.9, 0.36);
      }
    }
    for (const r of this.rings) {
      if (!r.m.visible) continue; r.t += dt; const k = r.t / r.life; if (k >= 1) { r.m.visible = false; continue; }
      const e = 1 - (1 - k) * (1 - k), rad = r.r0 + (r.r1 - r.r0) * e; r.m.scale.set(rad * 2, 1, rad * 2); r.m.material.uniforms.uA.value = (1 - k) * r.gain;
    }
    for (const r of this.ribbons) r.update();
    for (const a of this.anim) a(dt, t);
    this.add.flush(); this.smk.flush();
    // assign the light pool
    const L = this.act; let n = 0;
    for (const h of this.held) { if (n >= L.length) break; if (!h.on || h.i <= 0) continue; const l = L[n++]; l.position.copy(h.pos); l.color.copy(h.col); l.intensity = h.i; l.distance = h.d; }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i]; f.t += dt; if (f.t >= f.life) { this.flashes.splice(i, 1); continue; }
      if (n >= L.length - 1) continue; const l = L[n++], k = 1 - f.t / f.life; l.position.set(f.x, f.y, f.z); l.color.setRGB(f.r, f.g, f.b); l.intensity = f.i * k * k; l.distance = f.d;
    }
    if (n < L.length) {
      const src = this.sources; for (const s of src) s._d = s.on && s.i > 0 ? (s.pos.x - focus.x) ** 2 + (s.pos.z - focus.z) ** 2 + (s.pos.y - focus.y) ** 2 * 0.3 - s.d * s.d * 0.5 : 1e12;
      src.sort((a, b) => a._d - b._d);
      for (let i = 0; i < src.length && n < L.length; i++) {
        const s = src[i]; if (!s.on || s._d > 70 * 70) break; const l = L[n++];
        const fl = s.flicker ? 1 - s.flicker * (0.5 + 0.5 * Math.sin(t * 11 + s.seed) * Math.sin(t * 7.3 + s.seed * 2)) : 1;
        l.position.copy(s.pos); l.color.copy(s.col); l.intensity = s.i * fl * s.k; l.distance = s.d;
      }
    }
    for (; n < L.length; n++) L[n].intensity = 0;
  }
}
