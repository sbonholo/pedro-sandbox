// Renderer, picture quality levels, final picture pass, particles, rain, birds and fireflies.
import * as THREE from 'three';
import { U, height, walkY, WL } from './world.js';
import { glowTex, setAniso } from './textures.js';
import { rand, clamp } from './util.js';

export const QUALITY = {
  fast: { label: 'Fast', pr: 1, grass: 7000, L: 44, shadow: 1024, near: 26, post: false, ref: 0, aa: true },
  balanced: { label: 'Balanced', pr: 1.5, grass: 15000, L: 54, shadow: 2048, near: 32, post: false, ref: 256, aa: true },
  best: { label: 'Best', pr: 2, grass: 42000, L: 78, shadow: 2048, near: 60, post: true, ref: 512, aa: true }
};
const FSV = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.04; r.info.autoReset = false; setAniso(Math.min(8, r.capabilities.getMaxAnisotropy()));
  return r;
}
export class Post { // contact shading from depth, soft glow, colour grade
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const t = { type: THREE.HalfFloatType, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.b1 = new THREE.WebGLRenderTarget(4, 4, t); this.b2 = new THREE.WebGLRenderTarget(4, 4, t);
    const sm = (f, u) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.mAO = sm(`varying vec2 v; uniform sampler2D tD; uniform mat4 uP, uPI; uniform vec2 px;
      vec3 vp(vec2 u) { vec4 c = uPI * vec4(vec3(u, texture2D(tD, u).x) * 2. - 1., 1.); return c.xyz / c.w; } float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main() { vec3 p = vp(v); if (p.z < -170.) { gl_FragColor = vec4(1.); return; } vec3 a = vp(v + vec2(px.x, 0.)), b = vp(v - vec2(px.x, 0.)), c = vp(v + vec2(0., px.y)), d = vp(v - vec2(0., px.y)); vec3 dx = abs(a.z - p.z) < abs(b.z - p.z) ? a - p : p - b, dy = abs(c.z - p.z) < abs(d.z - p.z) ? c - p : p - d; vec3 n = normalize(cross(dx, dy));
        float rot = ign(gl_FragCoord.xy) * 6.283, occ = 0.; for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., q = rot + float(i) * 2.39996; float R = i < 6 ? .55 : 1.7; vec2 o = vec2(cos(q), sin(q)) * sqrt(f) * R * vec2(uP[0][0], uP[1][1]) * .5 / -p.z; vec3 s = vp(v + o) - p; float l = length(s); occ += max(dot(n, s) / (l + .001) - .16, 0.) * smoothstep(R * 1.7, R * .4, l); }
        gl_FragColor = vec4(vec3(clamp(1. - occ / 12. * 2.5, 0., 1.)), 1.); }`, { tD: { value: null }, uP: { value: null }, uPI: { value: null }, px: { value: new THREE.Vector2() } });
    this.mBlur = sm(`varying vec2 v; uniform sampler2D t; uniform vec2 d; uniform float cut; void main() { vec3 c = vec3(0.); float W = 0.; for (int i = -5; i <= 5; i++) { float w = exp(-float(i * i) * .09); vec3 s = min(texture2D(t, v + d * float(i)).rgb, vec3(6.)); if (cut > 0.) s = max(s - cut, 0.) * .6; c += s * w; W += w; } gl_FragColor = vec4(c / W, 1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } });
    this.mOut = sm(`varying vec2 v; uniform sampler2D tC, tA, tB, tD; uniform vec2 px; uniform float uNear, uFar; float lz(vec2 u) { float z = texture2D(tD, u).x * 2. - 1.; return 2. * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      void main() { float z0 = lz(v), a = 0., W = 0.; for (int x = -1; x < 3; x++) for (int y = -1; y < 3; y++) { vec2 o = (vec2(x, y) - .5) * px * 2.; float w = exp(-abs(lz(v + o) - z0) * 4. / (1. + z0 * .05)) + .0001; a += texture2D(tA, v + o).x * w; W += w; } a /= W;
        vec3 c = texture2D(tC, v).rgb; float l0 = dot(c, vec3(.3, .55, .15)); c *= mix(vec3(1.), mix(vec3(a) * vec3(1.02, 1., .98), vec3(1.), .1), 1. - smoothstep(1.2, 3., l0)); c += texture2D(tB, v).rgb * .55;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        c = gl_FragColor.rgb; float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, .97); vec2 q = v - .5; c *= 1. - dot(q, q) * .42; gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`, { tC: { value: null }, tA: { value: null }, tB: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, uNear: { value: .1 }, uFar: { value: 1 } });
  }
  size(w, h) { this.main.setSize(w, h); this.ao.setSize(w >> 1, h >> 1); this.b1.setSize(w >> 2, h >> 2); this.b2.setSize(w >> 2, h >> 2); this.w = w; this.h = h; }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam) {
    const r = this.r, tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.main); r.render(scene, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    let u = this.mAO.uniforms; u.tD.value = this.main.depthTexture; u.uP.value = cam.projectionMatrix; u.uPI.value = cam.projectionMatrixInverse; u.px.value.set(1 / this.w, 1 / this.h); this.pass(this.mAO, this.ao);
    u = this.mBlur.uniforms; u.t.value = this.main.texture; u.cut.value = 1.05; u.d.value.set(5 / this.w, 0); this.pass(this.mBlur, this.b1); u.t.value = this.b1.texture; u.cut.value = 0; u.d.value.set(0, 5 / this.h); this.pass(this.mBlur, this.b2);
    r.toneMapping = tm; u = this.mOut.uniforms; u.tC.value = this.main.texture; u.tA.value = this.ao.texture; u.tB.value = this.b2.texture; u.tD.value = this.main.depthTexture; u.px.value.set(1 / this.w, 1 / this.h); u.uNear.value = cam.near; u.uFar.value = cam.far; this.pass(this.mOut, null); r.shadowMap.autoUpdate = sh;
  }
}

/* ---------- particles ---------- */
const MAXP = 700;
export class Particles {
  constructor(scene) {
    this.p = new Float32Array(MAXP * 3); this.c = new Float32Array(MAXP * 4); this.s = new Float32Array(MAXP * 2); this.d = []; this.i = 0; for (let i = 0; i < MAXP; i++) this.d.push({ t: 0 });
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('sz', new THREE.BufferAttribute(this.s, 2)); this.u = { t: { value: glowTex() }, h: { value: 800 }, uLight: { value: 1 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 col; attribute vec2 sz; varying vec4 vC; varying float vK; uniform float h; void main() { vC = col; vK = sz.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = sz.x * h / -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec4 vC; varying float vK; uniform sampler2D t; uniform float uLight; void main() { if (vC.a < .004) discard; vec2 q = gl_PointCoord * 2. - 1.; float a; vec3 c = vC.rgb * uLight;
        if (vK < .5) a = texture2D(t, gl_PointCoord).a; else if (vK < 1.5) { q.y = -q.y; q *= 1.15; q.y += .25 - abs(q.x) * .75; a = smoothstep(1., .8, length(q * vec2(1.05, 1.15))); c = vC.rgb; } else if (vK < 2.5) { a = max(smoothstep(.16, .0, abs(q.x)) * smoothstep(1., .1, abs(q.y)), smoothstep(.16, .0, abs(q.y)) * smoothstep(1., .1, abs(q.x))); c = vC.rgb * 1.6; } else { a = smoothstep(1., .75, length(q)) * smoothstep(.62, .8, length(q)); }
        gl_FragColor = vec4(c, a * vC.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 5; scene.add(m);
  }
  add(o) { const i = this.i = (this.i + 1) % MAXP, d = this.d[i]; Object.assign(d, { t: o.life || 1, life: o.life || 1, x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, drag: o.drag || 0, s: o.size || .2, grow: o.grow || 0, a: o.a ?? 1, k: o.kind || 0, wob: o.wob || 0 }); const c = o.col || [1, 1, 1]; this.c[i * 4] = c[0]; this.c[i * 4 + 1] = c[1]; this.c[i * 4 + 2] = c[2]; }
  burst(n, f) { for (let i = 0; i < n; i++) this.add(f(i)); }
  dust(x, y, z, n = 6, col = [.55, .42, .28]) { this.burst(n, () => ({ x: x + rand(-.3, .3), y: y + .1, z: z + rand(-.3, .3), vx: rand(-.8, .8), vy: rand(.3, 1.2), vz: rand(-.8, .8), drag: 2.5, g: .4, life: rand(.5, 1.1), size: rand(.25, .55), grow: .5, a: .42, col })); }
  hearts(x, y, z, n = 3) { this.burst(n, i => ({ x: x + rand(-.3, .3), y: y + rand(0, .3), z: z + rand(-.3, .3), vy: rand(.7, 1.2), wob: 1.4, life: rand(1, 1.6), size: rand(.2, .3), kind: 1, col: [.95, .12, .22] })); }
  spark(x, y, z, n = 10, col = [1, .82, .35]) { this.burst(n, () => { const a = rand(6.28), s = rand(.8, 2.4); return { x, y, z, vx: Math.cos(a) * s, vy: rand(1, 3.2), vz: Math.sin(a) * s, g: 5, life: rand(.5, 1), size: rand(.14, .3), kind: 2, col }; }); }
  splash(x, y, z, n = 8) { this.burst(n, () => { const a = rand(6.28), s = rand(.3, 1.3); return { x, y, z, vx: Math.cos(a) * s, vy: rand(.8, 2), vz: Math.sin(a) * s, g: 7, life: rand(.3, .6), size: rand(.07, .14), a: .8, col: [.6, .78, .92] }; }); }
  bits(x, y, z, n, col) { this.burst(n, () => { const a = rand(6.28), s = rand(.4, 1.6); return { x: x + rand(-.4, .4), y: y + rand(.1, .6), z: z + rand(-.4, .4), vx: Math.cos(a) * s, vy: rand(1, 2.4), vz: Math.sin(a) * s, g: 4, drag: 1, life: rand(.6, 1.2), size: rand(.09, .2), col, a: .95 }; }); }
  update(dt) { for (let i = 0; i < MAXP; i++) { const d = this.d[i]; if (d.t <= 0) { this.c[i * 4 + 3] = 0; continue; } d.t -= dt; const f = Math.exp(-d.drag * dt); d.vx *= f; d.vz *= f; d.vy = d.vy * f - d.g * dt; d.x += (d.vx + (d.wob ? Math.sin(d.t * 5 + i) * .4 : 0)) * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.s += d.grow * dt; const q = clamp(d.t / d.life); this.p[i * 3] = d.x; this.p[i * 3 + 1] = d.y; this.p[i * 3 + 2] = d.z; this.c[i * 4 + 3] = d.a * Math.min(1, q * 2.5) * Math.min(1, (1 - q) * 12); this.s[i * 2] = d.s; this.s[i * 2 + 1] = d.k; } for (const k of ['position', 'col', 'sz']) this.g.attributes[k].needsUpdate = true; }
}

/* ---------- rain, birds, butterflies, fireflies ---------- */
export function buildAir(scene) {
  const n = 1500, P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = rand(40), y = rand(22), z = rand(40); P.set([x, y, z, x, y, z], i * 6); E[i * 2 + 1] = 1; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(P, 3)); rg.setAttribute('e', new THREE.BufferAttribute(E, 1)); const ru = { uTime: U.uTime, uF: { value: new THREE.Vector3() }, uA: { value: 0 }, uW: U.uWind };
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ uniforms: ru, transparent: true, depthWrite: false, vertexShader: 'attribute float e; uniform float uTime, uW; uniform vec3 uF; varying float a; void main() { vec3 p = position; float s = 17. + fract(p.x * 7.3) * 5.; p.y = mod(p.y - uTime * s, 22.); vec3 d = vec3(uW * 3., -s, uW * 1.4) * .036; p.x += (22. - p.y) * uW * .17; vec3 w = uF + mod(p - uF + 20., 40.) - 20.; w.y = uF.y - 4. + p.y; w -= d * e; a = 1. - e; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: 'varying float a; uniform float uA; void main() { gl_FragColor = vec4(.72, .8, .9, a * uA * .5); }' })); rain.frustumCulled = false; rain.layers.set(1); rain.renderOrder = 4; scene.add(rain);
  // birds: a body and two flapping wings
  const bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .32, .06, 0, 0, -.06, 0, 0, 0, 0, -.34, .02, 0, .12, .62, 0, -.08, .02, 0, -.14, -.02, 0, .12, -.02, 0, -.14, -.62, 0, -.08], 3)); bg.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 7, 8, 9]);
  const bn = 26, bo = new Float32Array(bn * 4); for (let i = 0; i < bn; i++) bo.set([rand(), rand(), rand(), i % 3], i * 4); bg.setAttribute('o', new THREE.InstancedBufferAttribute(bo, 4)); bg.instanceCount = bn; const bu = { uTime: U.uTime, uF: { value: new THREE.Vector3() }, uC: { value: new THREE.Color('#2b2a2c') } };
  const birds = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: bu, side: THREE.DoubleSide, vertexShader: 'attribute vec4 o; uniform float uTime; uniform vec3 uF; void main() { float g = o.w, sp = 5. + g * 1.6; vec3 c = vec3(mod(uTime * sp + g * 71. - uF.x, 190.) + uF.x - 95., 9. + g * 5. + sin(uTime * .3 + g) * 2., uF.z + sin(uTime * .05 + g * 2.) * 26. - 12. + g * 14.); c += vec3(o.x * 11. - 5., o.y * 2.4, o.z * 11. - 5.); vec3 p = position * (.8 + o.y * .4); float fl = sin(uTime * (8. + o.x * 3.) + o.z * 20.) * smoothstep(-.3, .3, sin(uTime * .8 + o.y * 9.) + .4); p.y += abs(p.x) * fl * .95; p.x *= 1. - abs(fl) * .25; p = vec3(p.z, p.y, -p.x); vec4 vc = viewMatrix * vec4(c, 1.); gl_Position = projectionMatrix * (vc + vec4((viewMatrix * vec4(p * 1.1 * smoothstep(17., 26., -vc.z), 0.)).xyz, 0.)); }', fragmentShader: 'uniform vec3 uC; void main() { gl_FragColor = vec4(uC, 1.); }' })); birds.frustumCulled = false; birds.layers.set(1); scene.add(birds);
  // butterflies by day, fireflies by night
  const fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .05, .11, 0, .09, .1, 0, -.07, 0, 0, -.05, 0, 0, .05, 0, 0, -.05, -.1, 0, -.07, -.11, 0, .09], 3)); fg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); const fn = 34, fo = new Float32Array(fn * 4); for (let i = 0; i < fn; i++) fo.set([rand(), rand(), rand(), rand()], i * 4); fg.setAttribute('o', new THREE.InstancedBufferAttribute(fo, 4)); fg.instanceCount = fn;
  const fu = { uTime: U.uTime, uF: { value: new THREE.Vector3() }, uH: U.uHeight, uDay: { value: 1 } }; const pos = 'vec3 c = vec3(uF.x + mod(o.x * 44. + sin(uTime * .13 + o.z * 30.) * 5. - uF.x, 44.) - 22., 0., uF.z + mod(o.y * 44. + cos(uTime * .11 + o.w * 30.) * 5. - uF.z, 44.) - 22.); c.y = texture2D(uH, c.xz / 640. + .5).x + .55 + o.z * .7 + sin(uTime * 1.7 + o.w * 20.) * .22;';
  const flies = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: fu, side: THREE.DoubleSide, vertexShader: `attribute vec4 o; uniform float uTime, uDay; uniform vec3 uF; uniform sampler2D uH; varying vec3 k; void main() { ${pos} vec3 p = position * step(.4, uDay); float f = abs(sin(uTime * 11. + o.x * 40.)); p.y += abs(p.x) * f * 1.4; p.x *= 1. - f * .55; float a = o.w * 6.3 + sin(uTime * .5 + o.x * 9.); p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; k = o.z < .33 ? vec3(.95, .6, .12) : o.z < .66 ? vec3(.95, .93, .82) : vec3(.35, .5, .92); gl_Position = projectionMatrix * viewMatrix * vec4(c + p, 1.); }`, fragmentShader: 'varying vec3 k; void main() { gl_FragColor = vec4(k, 1.);\n#include <colorspace_fragment>\n}' })); flies.frustumCulled = false; flies.layers.set(1); scene.add(flies);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(240), 3)); gg.setAttribute('o', new THREE.Float32BufferAttribute(Array.from({ length: 320 }, () => rand()), 4)); const gu = { ...fu, t: { value: glowTex() }, h: { value: 800 }, uN: { value: 0 } };
  const glow = new THREE.Points(gg, new THREE.ShaderMaterial({ uniforms: gu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 o; uniform float uTime, h; uniform vec3 uF; uniform sampler2D uH; varying float a; void main() { ${pos} a = pow(max(0., sin(uTime * (1. + o.x) + o.y * 50.)), 3.); vec4 p = viewMatrix * vec4(c, 1.); gl_PointSize = .3 * h / -p.z; gl_Position = projectionMatrix * p; }`, fragmentShader: 'varying float a; uniform float uN; uniform sampler2D t; void main() { gl_FragColor = vec4(vec3(1., .95, .35) * 1.5, texture2D(t, gl_PointCoord).a * a * uN); }' })); glow.frustumCulled = false; glow.layers.set(1); scene.add(glow);
  return { update(f, night, rainAmt, h, light) { ru.uF.value.copy(f); ru.uA.value = rainAmt; rain.visible = rainAmt > .02; bu.uF.value.copy(f); birds.visible = night < .5 && rainAmt < .4; bu.uC.value.setRGB(.05 * light + .03, .05 * light + .03, .06 * light + .035); fu.uF.value.copy(f); fu.uDay.value = night < .3 && rainAmt < .1 ? 1 : 0; gu.uN.value = rainAmt > .2 ? 0 : clamp(night * 1.6 - .6); gu.h.value = h; glow.visible = gu.uN.value > .01; } };
}
