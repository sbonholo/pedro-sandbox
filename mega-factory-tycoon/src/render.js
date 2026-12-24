import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MODELS, BELTS, BELT_Y, beltPos, ARM, DRONE, ITEM_GEO, BOX_GEO, ROCK, LAMP, FENCE, TRUCK, WORKER } from './models.js';
import { G, M } from './geo.js';
import { nature } from './nature.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BUILD, ITEMS, RECIPES, LEVEL_COLORS, W, NP, CH, PACK } from './data.js';
import { DX, DZ } from './sim.js';
const HALF = W / 2, PI = Math.PI, { sin, cos, min, max, floor, random, hypot } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), c1 = new THREE.Color(), c2 = new THREE.Color();
export const TIME = { value: 0 }, NIGHT = { value: 0 }, GRID = { value: 0 }, GLOW = { value: 1 };
const rnd = s => { let a = s * 9301 + 49297; return () => { a = (a * 16807 + 11) % 2147483647; return (a & 0xfffffff) / 0x10000000; }; };

// ---------- textures drawn in code ----------
function canvas(w, h, f, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!o.data) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function noiseTex(size = 256) { // tileable layered noise in rgb
  const d = new Uint8Array(size * size * 4), r = rnd(7), layer = n => { const g = Array.from({ length: n * n }, r); return (x, y) => { const X = x * n, Y = y * n, i = floor(X), j = floor(Y), fx = X - i, fy = Y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = (p, q) => g[(q % n) * n + p % n]; return lerp(lerp(a(i, j), a(i + 1, j), u), lerp(a(i, j + 1), a(i + 1, j + 1), u), v); }; };
  const L = [4, 8, 16, 32, 64, 128].map(layer);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x / size, v = y / size, i = (y * size + x) * 4, n = L.map(l => l(u, v)); d[i] = (n[0] * .5 + n[1] * .25 + n[2] * .15 + n[3] * .1) * 255; d[i + 1] = (n[2] * .4 + n[3] * .3 + n[4] * .3) * 255; d[i + 2] = (n[4] * .5 + n[5] * .5) * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const speck = (c, w, h, n, f) => { const r = rnd(n); for (let i = 0; i < n; i++) f(c, r() * w, r() * h, r); };

// ---------- the one material used by every machine ----------
let NOISE;
function uber(opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...opts });
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = { value: NOISE }; s.uniforms.uNight = NIGHT; s.uniforms.uGlow = GLOW;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; attribute vec4 iAcc; varying vec4 vM; varying vec4 vAc; varying vec3 vW; varying vec3 vWN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vM = aMat; vAc = iAcc; vec4 wq = vec4(position,1.); vec3 wn = normal;\n #ifdef USE_INSTANCING\n wq = instanceMatrix*wq; wn = mat3(instanceMatrix)*wn;\n #endif\n vW = (modelMatrix*wq).xyz; vWN = mat3(modelMatrix)*wn;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uNight, uGlow; varying vec4 vM; varying vec4 vAc; varying vec3 vW; varying vec3 vWN; vec3 gN; float gAo; float wear = 0.;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 an = abs(vWN); vec2 nu = an.y > an.x && an.y > an.z ? vW.xz : an.x > an.z ? vW.zy : vW.xy;
        gN = texture2D(uNoise, nu*.31).rgb; vec3 g2 = texture2D(uNoise, nu*1.7).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, vAc.rgb, vM.w);
        float dirt = smoothstep(.45,.75,gN.r*.6+g2.g*.4) * (1.-smoothstep(.0,1.6,vW.y)*.75);
        diffuseColor.rgb *= 1. - dirt*.34 - (g2.b-.5)*.09;
        if (uGlow > .5) { float streak = texture2D(uNoise, vec2((an.x>an.z?vW.z:vW.x)*2.3, vW.y*.12)).g; diffuseColor.rgb *= 1. - smoothstep(.52,.72,streak)*.1*(1.-an.y)*(1.-vM.w*.4);
        float cv = length(fwidth(normalize(vWN))) / max(length(fwidth(vW)), 1e-5); wear = smoothstep(13., 26., cv) * smoothstep(.38,.62,g2.g) * step(.05, 1.-vM.x) * step(vM.z, .01); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*1.5+.05, wear*.6); }
        gAo = mix(.5, 1., smoothstep(0., .75, vW.y)) * mix(.72,1., clamp(vWN.y*.5+.75,0.,1.));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vM.y + (gN.g-.5)*.3 + dirt*.25, .05, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix)*((texture2D(uNoise, nu*.9).rgb-.5)*vec3(.09,.05,.09) + (g2.brg-.5)*.05));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(vM.x * (1.-dirt*.4), wear*.25);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vM.z * uGlow * (.12 + .88*vAc.a) * (.75 + uNight*.9);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAo; reflectedLight.indirectSpecular *= gAo; reflectedLight.directDiffuse *= mix(1.,gAo,.35);');
  };
  m.customProgramCacheKey = () => 'uber'; return m;
}

// a growable set of copies of one geometry
class Inst {
  constructor(scene, geo, mat, cap = 16, o = {}) { this.scene = scene; this.geo = geo; this.mat = mat; this.o = o; this.n = 0; this.build(cap); }
  build(cap) {
    const old = this.mesh; const g = new THREE.BufferGeometry(); for (const k in this.geo.attributes) g.setAttribute(k, this.geo.attributes[k]); g.setIndex(this.geo.index);
    this.cap = cap; this.acc = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4).fill(1), 4); this.acc.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAcc', this.acc);
    const m = new THREE.InstancedMesh(g, this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !!this.o.cast; m.receiveShadow = this.o.recv !== false; m.renderOrder = this.o.order || 0;
    if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); this.acc.array.set(old.geometry.attributes.iAcc.array); m.visible = old.visible; this.scene.remove(old); old.dispose(); }
    m.count = 0; this.mesh = m; this.M = m.instanceMatrix.array; this.A = this.acc.array; this.scene.add(m);
  }
  begin() { this.n = 0; }
  slot() { if (this.n >= this.cap) this.build(this.cap * 2); return this.n++; }
  put(m, col, glow = 1) { const i = this.slot(); m.toArray(this.M, i * 16); const a = this.A, j = i * 4; if (col) { a[j] = col.r; a[j + 1] = col.g; a[j + 2] = col.b; } a[j + 3] = glow; }
  // fast path: position, turn about y, scale
  yaw(x, y, z, a, s, col) { const i = this.slot() * 16, e = this.M, c = cos(a) * s, n = sin(a) * s; e[i] = c; e[i + 1] = 0; e[i + 2] = -n; e[i + 3] = 0; e[i + 4] = 0; e[i + 5] = s; e[i + 6] = 0; e[i + 7] = 0; e[i + 8] = n; e[i + 9] = 0; e[i + 10] = c; e[i + 11] = 0; e[i + 12] = x; e[i + 13] = y; e[i + 14] = z; e[i + 15] = 1; if (col) { const j = i / 4; this.A[j] = col.r; this.A[j + 1] = col.g; this.A[j + 2] = col.b; } }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0 && !this.off; if (this.n) { const im = this.mesh.instanceMatrix; im.clearUpdateRanges(); im.addUpdateRange(0, this.n * 16); im.needsUpdate = true; this.acc.clearUpdateRanges(); this.acc.addUpdateRange(0, this.n * 4); this.acc.needsUpdate = true; } }
}

const LC = LEVEL_COLORS.map(c => new THREE.Color(c)), IC = ITEMS.map(i => new THREE.Color(i.c));
export function entMatrix(e, m, sizeOf) { const b = BUILD[e.t], w = e.r & 1 ? b.h : b.w, h = e.r & 1 ? b.w : b.h; return m.makeRotationY(-e.r * PI / 2).setPosition(e.x + w / 2 - HALF, 0, e.z + h / 2 - HALF); }

export class View {
  constructor(el) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false;
    NOISE = noiseTex(); this.mat = uber(); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(36, 1, .5, 420);
    this.t = 0; this.day = .3; this.cycle = true; this.sim = null; this.parts = []; this.workers = []; this.shake = 0; this.pop = new Map();
    this.sky(); this.lights(); this.world(); this.pools(); this.fx(); this.cursor(); this.quality('med'); this.setDay(.3);
  }
  // ---------- sky, sun, moon ----------
  sky() {
    this.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, uNoise: { value: NOISE }, t: TIME, night: NIGHT };
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,sun,sunC; uniform sampler2D uNoise; uniform float t,night;
      void main(){ vec3 n = normalize(d); float h = max(n.y,0.); vec3 c = mix(mid, top, pow(h,.55)); if(n.y<0.) c = mix(mid, mid*.55, clamp(-n.y*3.,0.,1.));
        float s = max(dot(n,sun),0.); c += sunC*(pow(s,900.)*18. + pow(s,60.)*.55 + pow(s,6.)*.16);
        if(n.y>.02){ vec2 u = n.xz/(n.y+.18); float a = texture2D(uNoise,u*.05+t*.0012).r*.65+texture2D(uNoise,u*.16+t*.002).r*.35; float k = smoothstep(.5,.72,a)*smoothstep(.02,.22,n.y); c = mix(c, mix(vec3(1.),mid,.35)*(1.-night*.86)+sunC*.12, k*.75);
          float st = step(.985,texture2D(uNoise,u*2.3).b*texture2D(uNoise,u*1.1).b*1.75); c += st*night*.7*(1.-k); }
        gl_FragColor = vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.skyM = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), mat); this.skyM.frustumCulled = false; this.skyM.renderOrder = -10; this.scene.add(this.skyM); this.scene.fog = new THREE.Fog(0xbfd4e2, 60, 230);
  }
  lights() {
    this.hemi = new THREE.HemisphereLight(0xcfe4ff, 0x8a7f6c, .5); this.sun = new THREE.DirectionalLight(0xfff0d8, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.bias = -.0004; s.normalBias = .035; s.radius = 3; s.camera.near = 1; s.camera.far = 140; this.scene.add(this.hemi, this.sun, this.sun.target);
    // reflections: a small studio lit by sky and soft panels
    const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.r), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.72,.82,.9),vec3(.22,.42,.74),pow(max(n.y,0.),.6)); if(n.y<0.) c=mix(vec3(.5,.48,.44),vec3(.17,.16,.15),clamp(-n.y*2.,0.,1.)); c*=1.+.9*smoothstep(.12,.0,abs(n.y-.05)); gl_FragColor=vec4(c,1.); }' })); sc.add(dome);
    for (const [x, y, z, w, h, i] of [[20, 26, 8, 16, 10, 9], [-24, 18, -12, 10, 14, 4], [4, 20, -28, 20, 5, 5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i * .95, i * .86), side: 2 })); p.position.set(x, y, z); p.lookAt(0, 0, 0); sc.add(p); }
    this.env = pm.fromScene(sc, .02).texture; this.scene.environment = this.env; pm.dispose();
  }
  setDay(t) { // 0..1, sunrise at 0, night from .72
    this.day = t; const dayT = t / .72, isDay = t < .72, el = isDay ? sin(dayT * PI) : sin((t - .72) / .28 * PI), k = sm(0, .28, el), n = isDay ? 1 - sm(0, .22, el) : 1; NIGHT.value = n;
    const az = isDay ? lerp(-.5, 2.4, dayT) : 1.1, e = isDay ? lerp(.3, .98, el) : .85, dir = v1.set(cos(az) * cos(e), sin(e), sin(az) * cos(e));
    this.sunDir = (this.sunDir || new THREE.Vector3()).copy(dir); const gold = isDay ? 1 - sm(.1, .55, el) : 0;
    this.sun.color.setRGB(1, lerp(.93, .64, gold), lerp(.8, .33, gold)); if (!isDay) this.sun.color.setRGB(.5, .66, 1); this.sun.intensity = isDay ? 4.3 * k : .75 * k;
    this.hemi.intensity = lerp(.42, .3, n); this.hemi.color.setRGB(lerp(.8, .3, n), lerp(.9, .42, n), lerp(1, .75, n)); this.scene.environmentIntensity = lerp(.5, .2, n);
    const U = this.skyU; U.top.value.setRGB(lerp(.1, .008, n), lerp(.3, .018, n), lerp(.66, .06, n)); U.mid.value.setRGB(lerp(.62, .035, n), lerp(.77, .06, n), lerp(.88, .13, n)); c1.setRGB(1, .52, .25); U.mid.value.lerp(c1, gold * .55 * (1 - n * .6));
    U.sun.value.set(cos(az) * cos(e * .8), isDay ? sin(el * .9) : sin(e), sin(az) * cos(e * .8)).normalize(); U.sunC.value.copy(this.sun.color).multiplyScalar(isDay ? 1 : .12); this.scene.fog.color.copy(U.mid.value).multiplyScalar(.95);
    if (this.lampGlow) { this.lampGlow.material.opacity = n * .6; this.lampGlow.visible = n > .02; }
  }
  // ---------- ground and surroundings ----------
  world() {
    const S = this.scene, add = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; S.add(o); return o; };
    const paint = (n, base, cols, k = 1) => canvas(1024, 1024, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); speck(c, w, h, 34000, (c, x, y, r) => { c.globalAlpha = .28 + r() * .35; c.strokeStyle = cols[floor(r() * cols.length)]; c.lineWidth = 1 + r() * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 9 * k, y - r() * 11 * k); c.stroke(); }); });
    const grass = paint(1, '#5f7a3c', ['#48632c', '#6f8c47', '#84a053', '#567236', '#8f9654', '#3d5626']), dirt = paint(2, '#94805f', ['#6d5c43', '#ab9976', '#80704f', '#bdae8c', '#77664a'], .35);
    const patch = (m, f) => { m.onBeforeCompile = s => { s.uniforms.uNoise = { value: NOISE }; s.uniforms.uGrid = GRID; f.u && Object.assign(s.uniforms, f.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wq=vec4(position,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; uniform float uGrid; varying vec3 vW;\n' + (f.head || '')).replace('#include <map_fragment>', f.map).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (f.rough || '')).replace('#include <normal_fragment_maps>', f.norm || '#include <normal_fragment_maps>'); }; m.customProgramCacheKey = () => f.key; return m; };
    const land = '\n vec3 gA = texture2D(uGr, vW.xz*.19).rgb*.6 + texture2D(uGr, vW.zx*.071).rgb*.4; vec3 dA = texture2D(uDi, vW.xz*.23).rgb; vec3 n1 = texture2D(uNoise, vW.xz*.012).rgb, n2 = texture2D(uNoise, vW.xz*.11).rgb; float mx = n1.r*.62 + n2.r*.38; gA *= .62 + .8*n1.g; gA = mix(gA, gA*vec3(1.22,1.06,.72), smoothstep(.45,.7,n1.b*.4+n2.g*.6)); dA *= .72 + .55*n2.g;';
    const lu = { uGr: { value: grass }, uDi: { value: dirt } }, head = 'uniform sampler2D uGr, uDi;', bump = '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix)*vec3(texture2D(uNoise,vW.xz*1.3).r-.5, 0., texture2D(uNoise,vW.zx*1.3+.3).r-.5)*.7);';
    const ground = add(new THREE.CircleGeometry(260, 64).rotateX(-PI / 2), patch(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .35 }), { key: 'land', u: lu, head, map: land + ' diffuseColor.rgb = mix(gA, dA, smoothstep(.62,.72,mx)*.55);', norm: bump }), -.06); ground.receiveShadow = true;
    // factory floor
    const px = 1024, floorC = document.createElement('canvas'); floorC.width = floorC.height = px; const fh = document.createElement('canvas'); fh.width = fh.height = px;
    { const c = floorC.getContext('2d'), h = fh.getContext('2d'), w = px; c.fillStyle = '#8b8c88'; c.fillRect(0, 0, w, w); h.fillStyle = '#808080'; h.fillRect(0, 0, w, w); speck(c, w, w, 42000, (c, x, y, r) => { const d = r() > .5; c.globalAlpha = .06 + r() * .13; c.fillStyle = d ? '#d9d9d2' : '#3c3d39'; const s = .6 + r() * 1.8; c.fillRect(x, y, s, s); h.globalAlpha = .14; h.fillStyle = d ? '#fff' : '#000'; h.fillRect(x, y, s, s); }); c.globalAlpha = 1; h.globalAlpha = 1;
      const rr = rnd(77); for (let i = 0; i < 9; i++) { let x = rr() * w, y = rr() * w, a = rr() * 6.28; c.strokeStyle = 'rgba(38,38,36,.42)'; h.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1.1; h.lineWidth = 1.6; c.beginPath(); h.beginPath(); c.moveTo(x, y); h.moveTo(x, y); for (let k = 0; k < 16; k++) { a += (rr() - .5) * 1.1; x += cos(a) * 11; y += sin(a) * 11; c.lineTo(x, y); h.lineTo(x, y); } c.stroke(); h.stroke(); }
      for (let i = 0; i <= 4; i++) { const p = i * w / 4; for (const v of [0, 1]) { const R = (q, col, a, b) => { q.fillStyle = col; v ? q.fillRect(0, a, w, b) : q.fillRect(a, 0, b, w); }; R(c, 'rgba(44,44,42,.6)', p - 2, 4); R(c, 'rgba(230,230,222,.2)', p + 2, 2); R(h, '#000', p - 2.5, 5); R(h, '#606060', p - 5, 2.5); R(h, '#606060', p + 2.5, 2.5); } } }
    const nrm = (src, k) => { const w = src.width, a = src.getContext('2d').getImageData(0, 0, w, w).data, o = new Uint8Array(w * w * 4), H = (x, y) => a[(((y + w) % w) * w + (x + w) % w) * 4]; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = 1 / hypot(dx, dy, 255), i = (y * w + x) * 4; o[i] = (dx * l * .5 + .5) * 255; o[i + 1] = (-dy * l * .5 + .5) * 255; o[i + 2] = (255 * l * .5 + .5) * 255; o[i + 3] = 255; } const t = new THREE.DataTexture(o, w, w); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.flipY = true; t.needsUpdate = true; return t; };
    const floorT = new THREE.CanvasTexture(floorC); floorT.colorSpace = THREE.SRGBColorSpace; floorT.anisotropy = 8;
    const fm = patch(new THREE.MeshStandardMaterial({ map: floorT, normalMap: nrm(fh, .9), normalScale: new THREE.Vector2(.7, .7), roughness: .46, metalness: .06, envMapIntensity: 1.1 }), { key: 'floor',
      map: '#include <map_fragment>\n vec3 f1 = texture2D(uNoise, vW.xz*.037).rgb, f2 = texture2D(uNoise, vW.xz*.21).rgb; vec2 cell = floor(vW.xz/3.); float slab = fract(sin(dot(cell, vec2(12.98,78.23)))*4375.5); diffuseColor.rgb *= .86 + .13*slab + .22*(f1.r-.5); float oil = smoothstep(.6,.74,f1.g*.55+f2.r*.45); diffuseColor.rgb *= 1. - oil*.34; vec2 gd = abs(fract(vW.xz)-.5); vec2 fw = fwidth(vW.xz); float ln = max(smoothstep(.5-fw.x*1.6,.5,gd.x), smoothstep(.5-fw.y*1.6,.5,gd.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95,.98,1.), ln*uGrid*.55);',
      rough: ' roughnessFactor = clamp(roughnessFactor + (f1.b-.5)*.5 + (f2.g-.5)*.25 - oil*.2, .12, .95);' });
    this.floor = new THREE.InstancedMesh(new THREE.BoxGeometry(CH, .1, CH), fm, NP * NP); this.floor.receiveShadow = true; this.floor.frustumCulled = false; S.add(this.floor);
    this.lots = new THREE.InstancedMesh(new THREE.PlaneGeometry(CH, CH).rotateX(-PI / 2), patch(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .35 }), { key: 'lots', u: lu, head, map: land + ' float pb = texture2D(uNoise, vW.xz*1.9).b; dA = mix(dA, vec3(.5,.47,.42), smoothstep(.66,.72,pb)*.7); vec2 ed = 30. - abs(vW.xz); float rim = smoothstep(0., 3.5, min(ed.x, ed.y)); diffuseColor.rgb = mix(gA, dA, smoothstep(.4,.52,mx + .0)*rim);', norm: bump }), NP * NP); this.lots.receiveShadow = true; this.lots.frustumCulled = false; S.add(this.lots);
    this.offer = new THREE.InstancedMesh(new THREE.PlaneGeometry(CH - .5, CH - .5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x46c47c, transparent: true, opacity: .32, depthWrite: false }), NP * NP); this.offer.frustumCulled = false; this.offer.visible = false; this.offer.position.y = .04; S.add(this.offer);
    // roads around the site
    const road = canvas(256, 256, (c, w, h) => { c.fillStyle = '#4b4e52'; c.fillRect(0, 0, w, h); speck(c, w, h, 5000, (c, x, y, r) => { c.globalAlpha = .25; c.fillStyle = r() > .5 ? '#6b6e72' : '#33363a'; c.fillRect(x, y, 2, 2); }); c.globalAlpha = 1; c.fillStyle = '#e9e6da'; c.fillRect(0, 12, w, 5); c.fillRect(0, h - 17, w, 5); c.fillStyle = '#f0b429'; c.fillRect(0, 125, w * .55, 6); });
    const roadM = (L, W2) => { const t = road.clone(); t.needsUpdate = true; t.repeat.set(L / 6, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: .85, envMapIntensity: .5 }); }, R0 = HALF + 5;
    for (let i = 0; i < 4; i++) { const o = add(new THREE.PlaneGeometry(R0 * 2 + 5.6, 5.6).rotateX(-PI / 2), roadM(R0 * 2)); o.position.set(i % 2 ? 0 : (i ? -R0 : R0), -.03 + i * .004, i % 2 ? (i > 1 ? -R0 : R0) : 0); if (!(i % 2)) o.rotation.y = PI / 2; } for (const [x, z, a] of [[R0 + 100, 8, 0], [-R0 - 100, -8, 0], [8, -R0 - 100, PI / 2], [-12, R0 + 100, PI / 2]]) { const o = add(new THREE.PlaneGeometry(200, 5.6).rotateX(-PI / 2), roadM(200)); o.position.set(x, -.04, z); o.rotation.y = a; }
    // trees, rocks, far buildings, hills
    const r = rnd(42); this.trees = [[], []]; const place = (x, z, plot) => this.trees[r() > .5 ? 1 : 0].push([x, z, .75 + r() * .8, r() * 6, plot, r()]);
    for (let i = 0; i < 620; i++) { const a = r() * 6.283, d = HALF + 10 + r() * r() * 130, x = cos(a) * d * 1.15, z = sin(a) * d * 1.15; if (max(Math.abs(x), Math.abs(z)) > HALF + 9.5 && !(Math.abs(z - 8) < 5 && x > 0) && !(Math.abs(z + 8) < 5 && x < 0) && !(Math.abs(x - 8) < 5 && z < 0) && !(Math.abs(x + 12) < 5 && z > 0)) place(x, z, -1); }
    for (let p = 0; p < NP * NP; p++) for (let i = 0; i < 5; i++) place((p % NP) * CH - HALF + 1 + r() * (CH - 2), floor(p / NP) * CH - HALF + 1 + r() * (CH - 2), p);
    const N = this.nat = nature(TIME); this.treeI = [N.oak[0], N.pine[0], N.oak[1]].map((t, i) => ({ trunk: new Inst(S, t.trunk, this.mat, 260, { cast: 1 }), leaf: new Inst(S, t.leaf, i === 1 ? N.pineM : N.leafM, 260, { cast: 1 }) }));
    this.tufts = new Inst(S, N.tuft, N.grassM, 3400, {}); this.tuftAt = Array.from({ length: 3300 }, (_, i) => { const lot = i < 1500; let x, z; if (lot) { x = (r() - .5) * W; z = (r() - .5) * W; } else { const side = floor(r() * 4), a = (r() - .5) * 2 * (HALF + 40), d = r() < .4 ? HALF + .4 + r() * 1.7 : HALF + 8.2 + r() * r() * 34; [x, z] = [[d, a], [-d, a], [a, d], [a, -d]][side]; } return [x, z, .7 + r() * .9, r() * 6, lot ? floor((z + HALF) / CH) * NP + floor((x + HALF) / CH) : -1, r()]; }).filter(([x, z, , , p]) => p >= 0 || !(max(Math.abs(x), Math.abs(z)) > HALF + 1.9 && max(Math.abs(x), Math.abs(z)) < HALF + 8.1) && !(Math.abs(z - 8) < 3.4 && x > HALF) && !(Math.abs(z + 8) < 3.4 && x < -HALF) && !(Math.abs(x - 8) < 3.4 && z < -HALF) && !(Math.abs(x + 12) < 3.4 && z > HALF)); this.rocks = new Inst(S, ROCK, this.mat, 90, { cast: 1 }); this.rockAt = Array.from({ length: 70 }, () => { const p = floor(r() * 25); return [(p % NP) * CH - HALF + 1 + r() * 10, floor(p / NP) * CH - HALF + 1 + r() * 10, .5 + r(), r() * 6, p]; });
    const far = [new G(), new G(), new G()], win = (b, x, y0, z, w, h, d) => { for (let i = 0; i < floor(h / 1.6); i++) { b.box(x, y0 + .7 + i * 1.6, z, w + .04, .6, d - .6, r() > .3 ? M.warm : M.glassD); b.box(x, y0 + .7 + i * 1.6, z, w - .6, .6, d + .04, r() > .4 ? M.glassD : M.warm); } };
    far[0].box(0, 0, 0, 14, 4.2, 9, [0xb9c2c6, .2, .6]); for (let i = 0; i < 5; i++) far[0].add(new THREE.CylinderGeometry(1.35, 1.35, 8.9, 3), [0x7f8d94, .4, .5], new THREE.Matrix4().makeRotationX(PI / 2).setPosition(-5.4 + i * 2.7, 4.7, 0)); for (let i = 0; i < 4; i++) far[0].box(-4.8 + i * 3.2, 0, 4.52, 2.1, 2.6, .06, M.navy); far[0].box(0, 3.3, 4.53, 13, .5, .04, M.acc);
    far[1].box(0, 0, 0, 6, 13, 6, [0xc9cdd0, .2, .5]); win(far[1], 0, 0, 0, 6, 13, 6); far[1].box(0, 13, 0, 6.3, .4, 6.3, M.dark); far[1].box(1, 13.4, 1, 2, 1.2, 2, M.grey);
    for (const [x, z] of [[-3.2, 0], [3.2, 0], [0, 4.8]]) { far[2].cyl(x, 0, z, 2.6, 5.2, [0xdfe3e4, .3, .5], { seg: 24 }); far[2].cyl(x, 5.2, z, 2.6, .7, [0xb8c0c4, .3, .5], { rt: .5, seg: 24 }); far[2].cyl(x, 3.6, z, 2.63, .7, M.acc, { seg: 24, open: true }); } far[2].cyl(5, 0, 5.4, .9, 15, [0xc9bfb4, 0, .8], { rt: .6, seg: 16 }); far[2].cyl(5, 12.6, 5.4, .72, 1, M.red, { rt: .69, seg: 16 }); this.stacks = [];
    far.forEach((b, i) => { const I2 = new Inst(S, b.geo(), this.mat, 24, { cast: i !== 1 }); const n = [15, 13, 7][i]; for (let k = 0; k < n; k++) { const a = (k / n + r() * .05) * 6.283 + i, d = HALF + [22, 58, 38][i] + r() * [26, 44, 30][i], rot = floor(r() * 4) * PI / 2, x = cos(a) * d * 1.12, z = sin(a) * d * 1.12; I2.put(m1.makeRotationY(rot).setPosition(x, -.05, z), LC[floor(r() * 4)], 1); if (i === 2) this.stacks.push([x + 5 * cos(rot) + 5.4 * sin(rot), 15, z - 5 * sin(rot) + 5.4 * cos(rot)]); } I2.end(); });
    const hill = new THREE.PlaneGeometry(1, 1, 96, 5), hp = hill.attributes.position; for (let i = 0; i < hp.count; i++) { const u = hp.getX(i) + .5, v = hp.getY(i) + .5, a = u * 6.2832, d = 150 + v * 45, h = v * (13 + 11 * sin(a * 3 + 1) + 7 * sin(a * 7) + 4 * sin(a * 17)); hp.setXYZ(i, cos(a) * d, -1 + max(0, h), sin(a) * d); } hill.computeVertexNormals(); const hm = new THREE.Mesh(hill, new THREE.MeshStandardMaterial({ color: 0x6d8470, roughness: 1, side: 2 })); S.add(hm);
    this.fence = new Inst(S, FENCE, this.mat, 260, { cast: 1 }); this.lamps = new Inst(S, LAMP, this.mat, 60, { cast: 1 });
    const glow = canvas(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(.4, 'rgba(255,190,110,.38)'); g.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    this.lampGlow = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.5, 6.5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 60); this.lampGlow.frustumCulled = false; this.lampGlow.renderOrder = 2; S.add(this.lampGlow);
    this.trucks = new Inst(S, TRUCK[0], this.mat, 12, { cast: 1 }); this.truckAt = Array.from({ length: 9 }, (_, i) => ({ d: i / 9, dir: i % 2 ? 1 : -1, v: 5 + r() * 2.5, c: LC[i % 5] }));
  }
  ground() { // rebuild everything that depends on which land is owned
    const s = this.sim, z = new THREE.Matrix4().makeScale(0, 0, 0); let nf = 0, nl = 0, no = 0;
    for (let p = 0; p < NP * NP; p++) { const x = (p % NP + .5) * CH - HALF, y = (floor(p / NP) + .5) * CH - HALF; if (s.land.has(p)) this.floor.setMatrixAt(nf++, m1.makeTranslation(x, -.05, y)); else { this.lots.setMatrixAt(nl++, m1.makeTranslation(x, -.015, y)); if (s.plotBuyable(p)) this.offer.setMatrixAt(no++, m1.makeTranslation(x, 0, y)); } }
    this.floor.count = nf; this.lots.count = nl; this.offer.count = no; for (const m of [this.floor, this.lots, this.offer]) m.instanceMatrix.needsUpdate = true;
    this.plants(true);
    this.rocks.begin(); for (const [x, y, sc, a, p] of this.rockAt) if (!s.land.has(p)) this.rocks.put(m1.makeRotationY(a).scale(v1.setScalar(sc)).setPosition(x, -.02, y)); this.rocks.end();
    this.fence.begin(); this.lamps.begin(); let g = 0; const lamp = (x, y, a) => { this.lamps.put(m1.makeRotationY(a).setPosition(x, 0, y)); this.lampGlow.setMatrixAt(g++, m1.makeTranslation(x + cos(a) * .9, .06, y - sin(a) * .9)); };
    for (const p of s.land) { const px = p % NP, pz = floor(p / NP), x0 = px * CH - HALF, z0 = pz * CH - HALF; for (const [d, a, b] of [[0, 1, 0], [1, 0, 1], [2, -1, 0], [3, 0, -1]]) { const nx = px + a, nz = pz + b, own = nx >= 0 && nz >= 0 && nx < NP && nz < NP && s.land.has(nz * NP + nx); if (own) continue; for (let i = 0; i < CH; i++) { if (Math.abs(i - CH / 2 + .5) < 1) continue; const o = .06; if (d === 0) this.fence.put(m1.makeRotationY(-PI / 2).setPosition(x0 + CH + o, 0, z0 + i)); if (d === 2) this.fence.put(m1.makeRotationY(-PI / 2).setPosition(x0 - o, 0, z0 + i)); if (d === 1) this.fence.put(m1.makeRotationY(0).setPosition(x0 + i, 0, z0 + CH + o)); if (d === 3) this.fence.put(m1.makeRotationY(0).setPosition(x0 + i, 0, z0 - o)); } for (const q of [2.5, 9.5]) { if (d === 0) lamp(x0 + CH + .25, z0 + q, PI); if (d === 2) lamp(x0 - .25, z0 + q, 0); if (d === 1) lamp(x0 + q, z0 + CH + .25, PI / 2); if (d === 3) lamp(x0 + q, z0 - .25, -PI / 2); } } }
    this.fence.end(); this.lamps.end(); this.lampGlow.count = min(g, 60); this.lampGlow.instanceMatrix.needsUpdate = true;
  }
  plants(force) { // only the trees and grass near the picture are drawn
    const s = this.sim, C = this.cam.position, k = C.x + C.z * 3.1 + C.y * 7.3 + (this.target?.x || 0) * 1.7; if (!s || !force && Math.abs(k - (this.plantK || 0)) < .6) return; this.plantK = k; this.cam.updateMatrixWorld(); const F = this.fru || (this.fru = new THREE.Frustum()), B = this.bs || (this.bs = new THREE.Sphere()); F.setFromProjectionMatrix(m2.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)); const see = (x, z, r) => { B.center.set(x, 1, z); B.radius = r; return F.intersectsSphere(B); };
    for (const I of this.treeI) { I.trunk.begin(); I.leaf.begin(); } this.trees.forEach((T, i) => { for (const [x, y, sc, a, p, q] of T) if ((p < 0 || !s.land.has(p)) && see(x, y, 7) && (!this.low || hypot(x, y) < HALF + 48)) { const I = this.treeI[i === 1 ? 1 : q > .5 ? 0 : 2]; m1.makeRotationY(a).scale(v1.setScalar(sc * (p < 0 ? 1.75 : 1.05))).setPosition(x, -.05, y); I.trunk.put(m1); I.leaf.put(m1, c1.setRGB(.86 + q * .3, .88 + ((q * 7) % 1) * .22, .8 + ((q * 3) % 1) * .25)); } }); for (const I of this.treeI) { I.trunk.end(); I.leaf.end(); }
    this.tufts.begin(); for (const [x, y, sc, a, p, q] of this.tuftAt) if (!this.low && (p < 0 || !s.land.has(p)) && see(x, y, 2)) this.tufts.put(m1.makeRotationY(a).scale(v1.set(sc, sc * (.7 + q * .6), sc)).setPosition(x, -.05, y), c1.setRGB(.8 + q * .3, .85 + q * .2, .75 + q * .2)); this.tufts.end();
  }
  // ---------- machines, belts, items ----------
  pools() {
    const S = this.scene, U = this.mat; this.sets = {};
    for (const k in MODELS) { const m = MODELS[k]; this.sets[k] = { m, body: new Inst(S, m.body, U, 8, { cast: 1 }), detail: m.detail && new Inst(S, m.detail, U, 8), anim: m.anim.map(a => new Inst(S, a.geo, U, 8, { cast: 1 })) }; }
    const chev = canvas(128, 128, (c, w, h) => { c.fillStyle = '#26282b'; c.fillRect(0, 0, w, h); speck(c, w, h, 900, (c, x, y, r) => { c.globalAlpha = .25; c.fillStyle = r() > .5 ? '#3c4044' : '#17181a'; c.fillRect(x, y, 2, 3); }); c.globalAlpha = 1; for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, i * 16, w, 2); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, i * 16 + 2, w, 1); } c.strokeStyle = 'rgba(245,176,60,.85)'; c.lineWidth = 7; c.beginPath(); c.moveTo(44, 76); c.lineTo(64, 56); c.lineTo(84, 76); c.stroke(); });
    this.beltTex = chev; this.beltMat = new THREE.MeshStandardMaterial({ map: chev, roughness: .7, metalness: .05, envMapIntensity: .7 });
    this.belts = BELTS.map(b => ({ frame: new Inst(S, b.frame, U, 64, { cast: 1 }), detail: new Inst(S, b.detail, U, 64), top: new Inst(S, b.top, this.beltMat, 64) }));
    this.arm = { turret: new Inst(S, ARM.turret, U, 16, { cast: 1 }), lower: new Inst(S, ARM.lower, U, 16, { cast: 1 }), upper: new Inst(S, ARM.upper, U, 16, { cast: 1 }), grip: new Inst(S, ARM.grip, U, 16, { cast: 1 }) };
    this.items = ITEM_GEO.map(g => new Inst(S, g, U, 64, { cast: 1 })); this.box = new Inst(S, BOX_GEO, U, 64, { cast: 1 });
    this.drone = { body: new Inst(S, DRONE.body, U, 8, { cast: 1 }), rotor: new Inst(S, DRONE.rotor, U, 32) }; this.wk = { body: new Inst(S, WORKER.body, U, 16, { cast: 1 }), leg: new Inst(S, WORKER.leg, U, 32, { cast: 1 }), arm: new Inst(S, WORKER.arm, U, 32) };
    const blob = canvas(128, 128, c => { c.clearRect(0, 0, 128, 128); c.filter = 'none'; for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(0,0,0,${.045})`; const q = 4 + i * 1.35; c.beginPath(); c.roundRect ? c.roundRect(q, q, 128 - q * 2, 128 - q * 2, 26 - i * .8) : c.rect(q, q, 128 - q * 2, 128 - q * 2); c.fill(); } });
    this.pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: canvas(128, 128, c => { const g = c.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#777'); g.addColorStop(.7, '#1c1c1c'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 256); this.pool.setColorAt(0, c1.set(0xffffff)); this.pool.frustumCulled = false; this.pool.renderOrder = 2; S.add(this.pool);
    this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: .8 }), 1024); this.blob.frustumCulled = false; this.blob.renderOrder = 1; S.add(this.blob);
  }
  statics() { // called when something is built, moved or upgraded
    const s = this.sim; for (const k in this.sets) { const q = this.sets[k]; q.body.begin(); q.detail?.begin(); } for (const b of this.belts) { b.frame.begin(); b.detail.begin(); b.top.begin(); } let nb = 0; const beltC = LC[s.has('belt3') ? 2 : s.has('belt2') ? 1 : 0]; this.list = [];
    for (const e of s.ents.values()) {
      const m = entMatrix(e, m1), b = BUILD[e.t]; if (this.pop.has(e.id)) { const p = this.pop.get(e.id); m.scale(v1.set(p, p, p)); }
      if (e.kind === 'belt') { const rel = e.bend < 0 ? 0 : (e.bend - e.r) & 3, q = this.belts[rel === 1 ? 1 : rel === 3 ? 2 : 0]; q.frame.put(m, beltC); q.detail.put(m, beltC); q.top.put(m); continue; }
      const q = this.sets[e.t], col = b.kind === 'node' ? beltC : LC[e.lv - 1]; q.body.put(m, col, e.act ?? 1); q.detail?.put(m, col, e.act ?? 1); this.list.push(e); e._i = q.body.n - 1;
      if (nb < 1024) { const w = (e.r & 1 ? b.h : b.w) * 1.22, h = (e.r & 1 ? b.w : b.h) * 1.22; this.blob.setMatrixAt(nb++, m2.makeScale(w, 1, h).setPosition(m.elements[12], .012, m.elements[14])); }
    }
    this.blob.count = nb; this.blob.instanceMatrix.needsUpdate = true; for (const k in this.sets) { this.sets[k].body.end(); this.sets[k].detail?.end(); } for (const b of this.belts) { b.frame.end(); b.detail.end(); b.top.end(); }
  }
  item(k, x, y, z, a, s = 1) { k >= PACK ? this.box.yaw(x, y, z, a, s, IC[k - PACK]) : this.items[k].yaw(x, y, z, a, s); }
  drawArm(base, yaw, a, sc, col, k, reach, dropY, pickY) { // a: 0 at pick side (behind), 1 at drop side (front)
    const { L1, L2, H } = ARM, e = a * a * (3 - 2 * a), y = yaw + PI * (1 - e), lift = sin(PI * clamp(a, 0, 1)), R = lerp(reach, reach * .55, lift), Y = lerp(lerp(pickY, dropY, e), 1.05, lift) + .2 - H, D = min(hypot(R, Y), L1 + L2 - .01), g = Math.atan2(Y, R), A = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), s1 = g + A, ex = cos(s1) * L1, ey = sin(s1) * L1, s2 = Math.atan2(Y - ey, R - ex);
    m2.copy(base).multiply(m3.makeRotationY(y)).scale(v1.setScalar(sc)); const P = this.arm; P.turret.put(m2, col);
    const J = m3.makeRotationZ(s1 - PI / 2).setPosition(0, H, 0); P.lower.put(m4a.multiplyMatrices(m2, J), col); J.makeRotationZ(s2 - PI / 2).setPosition(ex, H + ey, 0); P.upper.put(m4a.multiplyMatrices(m2, J), col); J.makeTranslation(R, H + Y, 0); m4a.multiplyMatrices(m2, J); P.grip.put(m4a, col);
    if (k >= 0) { const E = m4a.elements; this.item(k, E[12], E[13] - .42 * sc, E[14], y, .9 * sc); }
  }
  frame(dt, alpha) {
    const s = this.sim, t = this.t += dt; TIME.value = t; if (this.cycle) { this.setDay((this.day + dt / 420) % 1); }
    this.beltTex.offset.y = (this.beltTex.offset.y - dt * s.beltSpeed) % 1; const camP = this.cam.position, dist = this.dist || 30; if (s.dirty) s.relink(); if (s !== this.simOld || s.ver !== this.ver) { this.ver = s.ver; this.stale = true; } if (s !== this.simOld || s.land.size !== this.landN) { this.simOld = s; this.landN = s.land.size; this.ground(); }
    let redo = false; for (const [id, p] of this.pop) { const n = p + dt * 5; if (n >= 1.6) this.pop.delete(id); else this.pop.set(id, n); redo = true; } if (redo || this.stale) { const raw = this.pop; this.pop = new Map([...raw].map(([i, p]) => [i, p >= 1.6 ? 1 : p < 1 ? p * (2.4 - 1.4 * p) * 1.0 : 1 + .06 * sin((1.6 - p) * 5.2)])); this.statics(); this.pop = raw; this.stale = false; }
    const lod = dist > 48; if (lod !== this.lod) { this.lod = lod; for (const k in this.sets) if (this.sets[k].detail) this.sets[k].detail.off = lod; for (const b of this.belts) b.detail.off = lod; this.stale = true; }
    for (const I of this.items) I.begin(); this.box.begin(); for (const k in this.arm) this.arm[k].begin(); for (const k in this.sets) for (const a of this.sets[k].anim) a.begin(); this.drone.body.begin(); this.drone.rotor.begin();
    // what the camera can see, roughly
    const T = this.target || v2.set(0, 0, 0), far2 = (dist * 1.7 + 8) ** 2, seen = (x, z) => { const a = x - T.x, b = z - T.z; return a * a + b * b < far2; }, o = { x: 0, z: 0, a: 0 };
    for (const e of s.belts || []) {
      const n = e.items.length; if (!n) continue; const cx = e.x + .5 - HALF, cz = e.z + .5 - HALF; if (!seen(cx, cz)) continue;
      for (let i = 0; i < n; i++) {
        const m = e.items[i], p = lerp(min(m.q, m.p), m.p, alpha); let x, z, a;
        if (e.kind === 'belt') { const rel = (m.d - e.r) & 3; beltPos(rel === 2 ? 0 : rel, p, o); a = o.a - e.r * PI / 2; switch (e.r) { case 0: x = o.x; z = o.z; break; case 1: x = -o.z; z = o.x; break; case 2: x = -o.x; z = -o.z; break; default: x = o.z; z = -o.x; } }
        else { const d = p < .5 || m.e < 0 ? m.d : m.e, q = p < .5 || m.e < 0 ? p - .5 : p - .5; x = DX[d] * q; z = DZ[d] * q; a = -d * PI / 2; }
        this.item(m.k, cx + x, BELT_Y, cz + z, a);
      }
    }
    let np = 0; const PC = { smelter: [1, .32, .06, 4.6], refinery: [1, .42, .1, 3.2], fusion: [.2, .8, 1, 7], aero: [.8, .7, 1, 6.5], dock: [1, .75, .3, 3.4], roboworks: [.3, .7, 1, 5], electro: [.3, .85, 1, 5], assembler: [1, .85, .6, 4.4], autoplant: [1, .85, .6, 6.5], lab: [.3, .8, 1, 3.6] }, PK = .2 + NIGHT.value * 2.8;
    for (const e of this.list) {
      const q = this.sets[e.t], md = q.m, act = e.act ?? 1; e.ph0 = (e.ph0 ?? (e.id * 1.7) % 6) + dt * act * (.6 + .4 * s.speedOf(e)); const X = e.x + BUILD[e.t].w / 2 - HALF, Z = e.z + BUILD[e.t].h / 2 - HALF, vis = seen(X, Z);
      if (e.act !== undefined) { const j = e._i * 4 + 3; q.body.A[j] = act; if (q.detail && e._i < q.detail.n) q.detail.A[j] = act; q.dirty = true; } if (!vis) continue;
      const base = entMatrix(e, m4b), col = LC[e.lv - 1]; { const c = PC[e.t]; if (c && np < 256) { const k = PK * act * (e.t === 'smelter' ? 1.5 + .25 * sin(e.ph0 * 7) : 1); this.pool.setMatrixAt(np, m2.makeScale(c[3], 1, c[3]).setPosition(X + (e.r & 1 ? (BUILD[e.t].h - BUILD[e.t].w) / 2 : 0), .025, Z + (e.r & 1 ? (BUILD[e.t].w - BUILD[e.t].h) / 2 : 0))); this.pool.setColorAt(np++, c1.setRGB(c[0] * k, c[1] * k, c[2] * k)); } } for (let i = 0; i < q.anim.length; i++) q.anim[i].put(m2.multiplyMatrices(base, md.anim[i].f(m3.identity(), e, e.ph0)), col, act);
      if (e.t === 'arm') this.drawArm(base, 0, e.a, 1, col, e.k, .98, this.dropH(e.dst), this.dropH(e.src));
      else if (md.arms.length && dist < 70) for (const a of md.arms) { const ph = (e.ph0 * .55 + a.ph) % 1, w = ph < .5 ? ph * 2 : 2 - ph * 2; m4c.multiplyMatrices(base, m2.makeRotationY(-a.yaw).setPosition(a.x, a.y, a.z)); this.drawArm(m4c, 0, .5 + .5 * sm(.1, .9, w), a.s, col, -1, .85, .42 + .06 * sin(e.ph0 * 9), .5); if (e.kind === 'machine' && act > .5 && w > .85 && random() < dt * 5 * (this.low ? .3 : 1)) this.spark(base, md.spark); }
      const rot = -e.r * PI / 2, B = base.elements, at = (lx, ly, lz) => v1.set(B[0] * lx + B[8] * lz + B[12], ly, B[2] * lx + B[10] * lz + B[14]);
      if (md.show && e.rec && e.p > 0) { const [x, y, z, sc, up] = md.show, p = e.p; at(x, y, z); const k = RECIPES[e.rec].out, g = up === 2 ? 1 : clamp(p * 1.6, .25, 1); if (e.t !== 'press' || p > .68) this.item(k, v1.x, v1.y, v1.z, rot + (up === 1 ? e.ph0 * .5 : 0), sc * g); else this.item(RECIPES[e.rec].in[0][0], v1.x, v1.y, v1.z, rot, .9); if (e.t === 'press' && p > .68 && !e.hit) { e.hit = true; this.spark(base, md.spark, 5); } if (p < .3) e.hit = false; }
      if (md.boxAnim && e.p > 0) { const [x, y, z] = md.boxAnim; at(x - .62 + e.p * 1.25, y, z); this.item(e.p < .5 ? e.cur : e.cur + PACK, v1.x, v1.y, v1.z, rot); }
      if (md.shelves) { const n = min(e.q.length, 18); for (let i = 0; i < n; i++) { at(-.55 + (i % 3) * .44, [.19, .665, 1.165][floor(i / 6)], i % 6 < 3 ? -.42 : .42); this.item(e.q[i], v1.x, v1.y, v1.z, rot, .95); } }
      if (e.kind === 'dock') this.dock(e, at(.1, .37, .1), dt, col);
      if (md.smoke.length && act > .4 && dist < 80) for (const a of md.smoke) if (random() < dt * 3.2 * a[3] * (this.low ? .4 : 1)) { at(a[0], a[1], a[2]); this.puff(v1.x, v1.y, v1.z, a[3]); }
    }
    this.pool.count = np; this.pool.instanceMatrix.needsUpdate = true; this.pool.instanceColor.needsUpdate = true;
    for (const a of this.stacks) if (random() < dt * 1.1) this.puff(a[0], a[1], a[2], 5);
    for (const I of this.items) I.end(); this.box.end(); for (const k in this.arm) this.arm[k].end(); this.drone.body.end(); this.drone.rotor.end();
    for (const k in this.sets) { const q = this.sets[k]; for (const a of q.anim) a.end(); if (q.dirty) { q.body.acc.needsUpdate = true; if (q.detail) q.detail.acc.needsUpdate = true; q.dirty = false; } }
    if (this.fr % 6 === 0) this.plants(); this.walk(dt); this.traffic(dt); this.particles(dt); this.icons(); this.cursors(t); this.tutPlate(); GRID.value += ((this.gridOn ? 1 : 0) - GRID.value) * min(1, dt * 8);
    // sun follows the camera; snapped so shadows do not shimmer
    const half = clamp(dist * .82, 13, 52), sc = this.sun.shadow.camera; if (Math.abs(sc.right - half) > half * .06) { sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.updateProjectionMatrix(); } const tx = half * 2 / this.sun.shadow.mapSize.x * 4; this.sun.target.position.set(Math.round(T.x / tx) * tx, 0, Math.round(T.z / tx) * tx); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 70);
    this.fr = (this.fr || 0) + 1; this.r.shadowMap.autoUpdate = false; if (this.r.shadowMap.enabled && (this.q !== 'med' || this.fr % 2)) this.r.shadowMap.needsUpdate = true; this.skyM.position.copy(camP);
    this.r.info.reset(); this.composer ? this.composer.render(dt) : this.r.render(this.scene, this.cam);
  }
  dropH(e) { return !e ? .4 : e.items ? .42 : .75; }
  dock(e, p, dt, col) {
    const v = e.v || (e.v = { t: -1, seen: e.sold || 0, w: 0, a: (e.id * 2.399) % 6.283 }); if (v.t < 0) { if ((e.sold || 0) > v.seen) { v.w += dt; if (v.w > 1.6) { v.t = 0; v.w = 0; v.seen = e.sold; v.k = e.lastK; } } } else { v.t += dt / 9; if (v.t >= 1) v.t = -1; }
    let x = p.x, y = p.y, z = p.z, tilt = 0, yaw = v.a, load = false; if (v.t >= 0) { const q = v.t < .5 ? v.t * 2 : 2 - v.t * 2, h = sm(0, .45, q), f = sm(.2, 1, q); y += h * 5 + f * 7; x += cos(v.a) * f * f * 60; z -= sin(v.a) * f * f * 60; tilt = -sin(PI * clamp(q, 0, 1)) * .22; load = v.t < .5; if (v.t > .5) yaw += PI * sm(.5, .54, v.t) * (1 - sm(.93, .99, v.t)); }
    y += .22; m1.makeRotationY(yaw).multiply(m3.makeRotationZ(tilt)).scale(v2.setScalar(1.15)).setPosition(x, y, z); this.drone.body.put(m1, col); for (const [a, b] of [[.4, .4], [.4, -.4], [-.4, .4], [-.4, -.4]]) this.drone.rotor.put(m2.multiplyMatrices(m1, m3.makeRotationY(this.t * (v.t >= 0 ? 38 : 5) + a).setPosition(a, .205, b)), col);
    if (load || v.t < 0 && (e.sold || 0) > v.seen) this.item(v.t >= 0 ? v.k ?? 6 : e.lastK, x, y - .31, z, yaw, 1);
  }
  walk(dt) {
    const s = this.sim, W2 = this.workers, want = this.noWorkers ? 0 : min(this.low ? 5 : 14, 2 + floor(s.ents.size / 14)), I = this.wk; I.body.begin(); I.leg.begin(); I.arm.begin(); while (W2.length < want) W2.push({ x: -1 }); W2.length = min(W2.length, want);
    const free = (x, z) => s.owned(x, z) && !s.at(x, z);
    W2.forEach((w, i) => {
      if (w.x < 0 || !free(w.x, w.z)) { w.x = -1; for (let k = 0; k < 12; k++) { const l = [...s.land], p = l[floor(random() * l.length)], x = (p % NP) * CH + floor(random() * CH), z = floor(p / NP) * CH + floor(random() * CH); if (free(x, z)) { w.x = w.nx = x; w.z = w.nz = z; w.f = 1; w.d = floor(random() * 4); w.wait = random() * 2; break; } } if (w.x < 0) return; }
      if (w.f >= 1) { w.x = w.nx; w.z = w.nz; if (w.wait > 0) w.wait -= dt; else { if (random() < .14) w.wait = 1 + random() * 3; const ds = [w.d, w.d, w.d, (w.d + 1) & 3, (w.d + 3) & 3].sort(() => random() - .5); ds.push((w.d + 2) & 3); for (const d of ds) if (free(w.x + DX[d], w.z + DZ[d])) { w.d = d; w.nx = w.x + DX[d]; w.nz = w.z + DZ[d]; w.f = 0; break; } if (w.f >= 1) w.wait = 1; } } else w.f = min(1, w.f + dt * .95);
      const go = w.f < 1 && !(w.wait > 0 && w.f >= 1), x = lerp(w.x, w.nx, w.f) + .5 - HALF, z = lerp(w.z, w.nz, w.f) + .5 - HALF, ta = -w.d * PI / 2; let da = ta - (w.a ?? ta); da = Math.atan2(sin(da), cos(da)); w.a = (w.a ?? ta) + da * min(1, dt * 9); const ph = go ? sin(this.t * 9 + i) : 0, y = Math.abs(ph) * .02;
      m1.makeRotationY(w.a).setPosition(x, y, z); I.body.put(m1, LC[[0, 0, 1, 4][i % 4]]); for (const q of [-1, 1]) { I.leg.put(m2.multiplyMatrices(m1, m3.makeRotationZ(ph * .55 * q).setPosition(0, .31, q * .05))); I.arm.put(m2.multiplyMatrices(m1, m3.makeRotationZ(-ph * .5 * q).setPosition(0, .52, q * .13))); }
    }); I.body.end(); I.leg.end(); I.arm.end();
  }
  traffic(dt) { const R = HALF + 5, I = this.trucks; I.begin(); for (const t of this.truckAt) { t.d = (t.d + dt * t.v / (R * 8) + 1) % 1; const L = R + t.dir * 1.35, q = t.d * 4, side = floor(q), f = (q - side) * 2 - 1; let x, z, a; const P = [[f * L, -L, 0], [L, f * L, -PI / 2], [-f * L, L, PI], [-L, -f * L, PI / 2]][side]; [x, z, a] = P; if (t.dir < 0) { z = -z; a = -a; } const e = 1 - Math.abs(f); if (e < .06) { a += (t.dir > 0 ? -1 : 1) * (f > 0 ? 1 : -1) * (PI / 4) * (1 - e / .06); } I.put(m1.makeRotationY(a).setPosition(x, -.03, z), t.c, NIGHT.value); } I.end(); }
  // ---------- smoke, sparks, coins ----------
  fx() {
    const N = 340, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); this.pA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.pB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.pC = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('A', this.pA); g.setAttribute('B', this.pB); g.setAttribute('K', this.pC); g.instanceCount = 0; this.pN = N; this.parts = [];
    this.pm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uNoise: { value: NOISE }, uNight: NIGHT },
      vertexShader: 'attribute vec4 A,B; attribute float K; varying vec2 u; varying vec4 c; varying float k; void main(){ u=position.xy+.5; c=B; k=K; vec4 v=viewMatrix*vec4(A.xyz,1.); float r=K>1.?0.:A.x*3.+A.w; mat2 m=mat2(cos(r),-sin(r),sin(r),cos(r)); v.xy+=m*position.xy*A.w; gl_Position=projectionMatrix*v; }',
      fragmentShader: `uniform sampler2D uNoise; uniform float uNight; varying vec2 u; varying vec4 c; varying float k; void main(){ vec2 p=u*2.-1.; float d=length(p); float a; vec3 col=c.rgb; if(k<1.){ float n=texture2D(uNoise,u*.55+k*3.).r; a=smoothstep(1.,.15,d+(.55-n)*.9)*c.a; col*=mix(.82+.3*(1.-u.y)+.25*n,.25,uNight*.8); gl_FragColor=vec4(col*.8,1.);} else { a=smoothstep(1.,0.,d); a*=a*c.a; gl_FragColor=vec4(col*3.,1.);} \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor=vec4(gl_FragColor.rgb*a, k<1.?a:a*.15); }` })); this.pm.frustumCulled = false; this.pm.renderOrder = 5; this.scene.add(this.pm);
    const atlas = canvas(512, 128, c => { const bub = (x, col, f) => { c.save(); c.translate(x + 64, 58); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(0, 4, 46, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill(); c.beginPath(); c.moveTo(-14, 40); c.lineTo(0, 62); c.lineTo(14, 40); c.fill(); c.fillStyle = c.strokeStyle = col; c.lineWidth = 11; c.lineCap = c.lineJoin = 'round'; f(); c.restore(); }; bub(0, '#e08a00', () => { c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 10); c.moveTo(-15, -4); c.lineTo(0, 12); c.lineTo(15, -4); c.moveTo(-24, 26); c.lineTo(24, 26); c.stroke(); }); bub(128, '#d8382c', () => { c.beginPath(); c.moveTo(-18, -18); c.lineTo(18, 18); c.moveTo(18, -18); c.lineTo(-18, 18); c.stroke(); }); bub(256, '#2f7fe0', () => { c.beginPath(); c.moveTo(8, -32); c.lineTo(-20, 6); c.lineTo(-2, 6); c.lineTo(-8, 32); c.lineTo(20, -8); c.lineTo(3, -8); c.closePath(); c.fill(); }); bub(384, '#6d4bd0', () => { c.font = '700 64px sans-serif'; c.textAlign = 'center'; c.fillText('?', 0, 22); }); }); atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
    const ig = new THREE.InstancedBufferGeometry(); ig.index = q.index; ig.setAttribute('position', q.attributes.position); this.iA = new THREE.InstancedBufferAttribute(new Float32Array(120 * 4), 4); ig.setAttribute('A', this.iA); ig.instanceCount = 0; this.im = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { map: { value: atlas }, s: { value: .03 } }, vertexShader: 'attribute vec4 A; uniform float s; varying vec2 u; void main(){ u=vec2((position.x+.5+A.w)/4.,position.y+.5); vec4 v=viewMatrix*vec4(A.xyz,1.); v.xy+=position.xy*s*-v.z; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform sampler2D map; varying vec2 u; void main(){ gl_FragColor=texture2D(map,u); if(gl_FragColor.a<.05) discard;\n#include <colorspace_fragment>\n}' })); this.im.frustumCulled = false; this.im.renderOrder = 9; this.scene.add(this.im);
  }
  emit(p) { if (this.parts.length < this.pN) this.parts.push(p); }
  puff(x, y, z, s) { this.emit({ x, y, z, vx: .18 + random() * .12, vy: (.55 + random() * .25) * Math.sqrt(s), vz: .06, s: .22 * s, g: .42 * s, l: 0, L: 2.6 + random() + s * .4, r: .74, gg: .75, b: .77, a: .36, k: random() * .9 }); }
  spark(base, sp, n = 2) { if (!sp) return; const B = base.elements; for (let i = 0; i < n; i++) { const x = sp[0] + (random() - .5) * sp[3], z = sp[2] + (random() - .5) * sp[3] * .6, a = random() * 6.28, v = .8 + random() * 1.4; this.emit({ x: B[0] * x + B[8] * z + B[12], y: sp[1], z: B[2] * x + B[10] * z + B[14], vx: cos(a) * v, vy: 1 + random() * 1.8, vz: sin(a) * v, grav: 6, s: .07, g: -.05, l: 0, L: .45 + random() * .3, r: 1, gg: .72, b: .3, a: 1, k: 2 }); } }
  burst(x, z, w, kind = 0) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; if (kind === 0) this.emit({ x: x + cos(a) * w * .5, y: .15, z: z + sin(a) * w * .5, vx: cos(a) * 1.3, vy: .35, vz: sin(a) * 1.3, s: .3, g: .7, l: 0, L: .7, r: .8, gg: .78, b: .72, a: .4, k: random() * .9, drag: 3 }); else this.emit({ x: x + cos(a) * w * .4, y: .4 + random(), z: z + sin(a) * w * .4, vx: cos(a) * .4, vy: 1.6 + random() * 2, vz: sin(a) * .4, s: .16, g: -.05, l: 0, L: 1 + random() * .5, r: kind === 1 ? 1 : .35, gg: kind === 1 ? .8 : .85, b: kind === 1 ? .35 : 1, a: 1, k: 2 }); } }
  particles(dt) {
    const P = this.parts, A = this.pA.array, B = this.pB.array, K2 = this.pC.array; let n = 0; for (let i = 0; i < P.length; i++) { const p = P[i]; p.l += dt; if (p.l >= p.L) { P[i--] = P[P.length - 1]; P.pop(); continue; } if (p.grav) p.vy -= p.grav * dt; if (p.drag) { const q = Math.exp(-p.drag * dt); p.vx *= q; p.vz *= q; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05) { p.y = .05; p.vy *= -.4; } const f = p.l / p.L; A.set([p.x, p.y, p.z, max(.01, p.s + p.g * p.l)], n * 4); B.set([p.r, p.gg, p.b, p.a * (p.k < 1 ? min(1, f * 6) * (1 - f) : 1 - f * f)], n * 4); K2[n++] = p.k; }
    this.pm.geometry.instanceCount = n; this.pA.needsUpdate = this.pB.needsUpdate = this.pC.needsUpdate = true;
  }
  icons() { let n = 0; const A = this.iA.array; if (!this.noIcons && !this.calm && (this.dist || 0) < 60) for (const e of this.list) { if (n >= 120 || !(e.stT > 5)) continue; const k = { starved: 0, blocked: 1, full: 1, lowpower: 2, norec: 3 }[e.st]; if (k === undefined || e.kind === 'arm') continue; const b = BUILD[e.t]; A.set([e.x + (e.r & 1 ? b.h : b.w) / 2 - HALF, this.sets[e.t].m.top + .5 + .08 * sin(this.t * 3 + e.id), e.z + (e.r & 1 ? b.w : b.h) / 2 - HALF, k], n++ * 4); } this.im.geometry.instanceCount = n; this.iA.needsUpdate = true; this.im.material.uniforms.s.value = this.narrow ? .05 : .034; }
  // ---------- building ghost, selection, arrows ----------
  cursor() {
    const S = this.scene; this.gm = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .72, roughness: .5, metalness: .1, emissive: 0x1b7a45, emissiveIntensity: .6 }); this.ghost = new THREE.Group(); this.ghost.visible = false; S.add(this.ghost);
    const plate = (c, o) => new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); this.gp = plate(0x36c978, .45); this.gp.position.y = .03; this.ghost.add(this.gp);
    const tile = g2 => { const b = new G(); g2(b); return b.geo(); }, arrow = (b, y, s) => { const h = new THREE.Shape(); h.moveTo(-.26 * s, -.09 * s); h.lineTo(.02 * s, -.09 * s); h.lineTo(.02 * s, -.24 * s); h.lineTo(.3 * s, 0); h.lineTo(.02 * s, .24 * s); h.lineTo(.02 * s, .09 * s); h.lineTo(-.26 * s, .09 * s); b.ext(h, .04, [0xffffff, 0, .5, .9, 1], new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, y, 0)); };
    this.arrowG = tile(b => arrow(b, 0, 1)); this.arrows = new Inst(S, this.arrowG, this.mat, 64, { recv: false }); this.planI = new Inst(S, tile(b => { b.rb(0, .02, 0, .9, .1, .9, [0xffffff, 0, .5, .25, 1], .03); const h = new THREE.Shape(); h.moveTo(-.22, -.22); h.lineTo(-.02, -.22); h.lineTo(.2, 0); h.lineTo(-.02, .22); h.lineTo(-.22, .22); h.lineTo(0, 0); b.ext(h, .03, M.white, new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, .12, 0)); }), this.mat, 64, { recv: false });
    const ring = canvas(128, 128, c => { c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { c.save(); c.translate(64, 64); c.rotate(i * PI / 2); c.beginPath(); c.moveTo(-54, -26); c.lineTo(-54, -44); c.quadraticCurveTo(-54, -54, -44, -54); c.lineTo(-26, -54); c.stroke(); c.restore(); } }); this.sel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: ring, transparent: true, depthWrite: false, color: 0xffffff })); this.sel.renderOrder = 3; this.sel.visible = false; S.add(this.sel);
  }
  tutPlate() { if (!this.tp) { this.tp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, depthWrite: false })); this.tp.renderOrder = 2; this.scene.add(this.tp); } const q = this.tutTile, m = this.tp; m.visible = !!q; if (q) { m.position.set(q[0] + q[2] / 2 - HALF, .07, q[1] + q[3] / 2 - HALF); m.scale.set(q[2] + .3, 1, q[3] + .3); m.material.opacity = .5 + .28 * sin(this.t * 5); } }
  setGhost(t) { if (this.ghostT === t) return; this.ghostT = t; for (const c of [...this.ghost.children]) if (c !== this.gp) this.ghost.remove(c); if (!t) { this.ghost.visible = false; return; } const add = g => { const m = new THREE.Mesh(g, this.gm); this.ghost.add(m); return m; }; if (t === 'belt') { add(BELTS[0].frame); add(BELTS[0].top); } else { const m = MODELS[t]; add(m.body); if (m.detail) add(m.detail); for (const a of m.anim) { const q = add(a.geo); q.matrixAutoUpdate = false; a.f(q.matrix, { p: 0, act: 1, id: 1 }, 0); } } }
  moveGhost(t, x, z, r, ok) { this.setGhost(t); const e = { t, x, z, r }, b = BUILD[t]; entMatrix(e, m1); this.ghost.visible = true; const px = m1.elements[12], pz = m1.elements[14]; if (this.gx === undefined || !this.gLast || hypot(this.gx - px, this.gz - pz) > 8) { this.gx = px; this.gz = pz; } this.gT = [px, pz, -r * PI / 2]; this.gLast = true; this.gp.scale.set(b.w, 1, b.h); this.gm.emissive.set(ok ? 0x1b7a45 : 0xa02418); this.gp.material.color.set(ok ? 0x36c978 : 0xf04a3c); this.gOut = b.kind !== 'node' && b.kind !== 'dock' && b.kind !== 'lab' && b.kind !== 'power' ? e : null; }
  hideGhost() { this.setGhost(null); this.gLast = false; this.gOut = null; }
  cursors(t) {
    if (this.ghost.visible && this.gT) { const k = .35; this.gx = lerp(this.gx, this.gT[0], k); this.gz = lerp(this.gz, this.gT[1], k); this.ghost.position.set(this.gx, .04, this.gz); let d = this.gT[2] - this.ghost.rotation.y; d = Math.atan2(sin(d), cos(d)); this.ghost.rotation.y += d * k; }
    const A = this.arrows; A.begin(); const org = c1.set(0xff6a1a), y = .75 + .06 * sin(t * 4), put = e => { const [x, z] = this.sim.outCell(e); A.put(m1.makeRotationY(-e.r * PI / 2).scale(v1.setScalar(1.25)).setPosition(x + .5 - HALF, y, z + .5 - HALF), org); }; if (this.gridOn) for (const e of this.list) if (['machine', 'packer', 'store'].includes(e.kind) && !(e.nx && e.nx.kind !== 'dead')) put(e); if (this.gOut && this.ghost.visible) put(this.gOut); if (this.selE && this.sim.ents.has(this.selE.id)) { const e = this.selE, b = BUILD[e.t]; entMatrix(e, m1); this.sel.visible = true; const q = 1.12 + .03 * sin(t * 5); this.sel.scale.set((e.r & 1 ? b.h : b.w) * q + .12, 1, (e.r & 1 ? b.w : b.h) * q + .12); this.sel.position.set(m1.elements[12], .06, m1.elements[14]); if (!['node', 'dock', 'lab', 'power', 'belt'].includes(e.kind)) put(e); } else this.sel.visible = false; A.end();
    const P = this.planI; P.begin(); for (const c of this.plan || []) P.put(m1.makeRotationY(-c.r * PI / 2).setPosition(c.x + .5 - HALF, c.act === 'new' || c.act === 'bad' ? .02 : .42, c.z + .5 - HALF), c2.set(c.act === 'bad' || this.planBad ? 0xf04a3c : c.act === 'skip' ? 0xd5dbe0 : c.act === 'cross' ? 0x2f8fe8 : c.act === 'del' ? 0xf04a3c : 0x2fc273)); P.end();
  }
  // ---------- quality ----------
  quality(q) { this.q = q; this.low = q === 'low'; const dpr = window.devicePixelRatio || 1; this.pr = q === 'low' ? min(dpr, 1.25) : q === 'med' ? min(dpr, 1.7) : min(dpr, 2); this.sun.castShadow = !this.low; this.r.shadowMap.enabled = !this.low; const sz = q === 'high' ? 3072 : 2048; this.plantK = 1e9; if (this.sun.shadow.mapSize.x !== sz) { this.sun.shadow.mapSize.set(sz, sz); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } const sh = !this.low; if (this.shWas !== sh) this.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); this.shWas = sh; this.bloomOn = !this.low; this.aoOn = q === 'high' && !this.noAO; GLOW.value = this.bloomOn ? 1 : .34; this.resize(); }
  scalePR(k) { this.pr = clamp(this.pr * k, .7, 2); this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.narrow = w < 620; this.cam.fov = w < h ? 46 : 36; this.cam.updateProjectionMatrix(); this.composer?.dispose(); this.composer?.renderTarget1.dispose(); this.composer?.renderTarget2.dispose(); this.composer = null;
    if (this.bloomOn) { const rt = new THREE.WebGLRenderTarget(w * this.pr, h * this.pr, { type: THREE.HalfFloatType, samples: 4 }); const c = this.composer = new EffectComposer(this.r, rt); c.setPixelRatio(this.pr); c.setSize(w, h); c.addPass(new RenderPass(this.scene, this.cam));
      if (this.aoOn) { const a = new GTAOPass(this.scene, this.cam, w, h, undefined, { radius: .55, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 10, distanceFallOff: 1, screenSpaceRadius: false }, { lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1.5, rings: 2, samples: 8 }); a.blendIntensity = 1; let hide = []; const list = () => [this.skyM, this.pm, this.im, this.blob, this.pool, this.lampGlow, this.offer, this.sel, this.ghost, this.tufts.mesh, ...this.treeI.map(I => I.leaf.mesh)], st = []; a.overrideVisibility = () => (hide = list()).forEach((o, i) => { st[i] = o.visible; o.visible = false; }); a.restoreVisibility = () => hide.forEach((o, i) => { o.visible = st[i]; }); const set = a.setSize.bind(a); a.setSize = (x, y) => set(Math.ceil(x / 2), Math.ceil(y / 2)); c.addPass(a); }
      c.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .3, .55, .95)); c.addPass(new OutputPass());
      const g = new ShaderPass({ uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / (w * this.pr), 1 / (h * this.pr)) } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 u; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; vec3 b=(texture2D(tDiffuse,u+vec2(px.x,0.)).rgb+texture2D(tDiffuse,u-vec2(px.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,px.y)).rgb+texture2D(tDiffuse,u-vec2(0.,px.y)).rgb)*.25; c=clamp(c+(c-b)*.35,0.,1.); float l=dot(c,vec3(.25,.65,.1)); c=mix(vec3(l),c,1.1); c=mix(c,c*c*(3.-2.*c),.28); c*=mix(vec3(.97,.99,1.05),vec3(1.03,1.005,.965),smoothstep(.1,.8,l)); vec2 v=u-.5; c*=1.-dot(v,v)*.34; gl_FragColor=vec4(c,1.); }` }); c.addPass(g); }
  }
  // ---------- menu pictures, rendered from the real models ----------
  async thumbs(onStep) {
    const S = 240, out = { b: {}, i: [], box: null }, r = this.r, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60), cv = document.createElement('canvas'); cv.width = cv.height = S; const cx = cv.getContext('2d'); sc.environment = this.env; sc.environmentIntensity = .85; const L = new THREE.DirectionalLight(0xfff2e0, 3); L.position.set(3, 6, 5); sc.add(L, new THREE.HemisphereLight(0xffffff, 0x99a2aa, .8));
    const mat = uber(); r.setPixelRatio(1); r.setSize(S, S, false); r.setClearColor(0, 0); const night = NIGHT.value; NIGHT.value = 0;
    const shot = (geos, col, dirv) => {
      const insts = geos.map(([g, m]) => { const I = new Inst(sc, g, mat, 1, { recv: false }); I.put(m || m1.identity(), col, 1); I.end(); return I; }), bb = new THREE.Box3(); geos.forEach(([g, m]) => { const b = g.boundingBox.clone(); if (m) b.applyMatrix4(m); bb.union(b); });
      const c = bb.getCenter(new THREE.Vector3()), R = bb.getSize(new THREE.Vector3()).length() / 2; cam.position.copy(c).addScaledVector(dirv, R / sin(12 * PI / 180) * .95); cam.lookAt(c); r.clear(); r.render(sc, cam); insts.forEach(I => sc.remove(I.mesh)); cx.clearRect(0, 0, S, S); cx.drawImage(r.domElement, 0, 0); return cv.toDataURL('image/png');
    };
    const d1 = new THREE.Vector3(1.15, .95, 1.3).normalize(), jobs = [], tm = (x, y, z, s = 1) => new THREE.Matrix4().makeScale(s, s, s).setPosition(x, y, z);
    for (const k in BUILD) jobs.push(() => {
      if (k === 'belt') { const g = new THREE.BufferGeometry().copy(BELTS[0].top); g.attributes.color.array.fill(.02); out.b[k] = shot([-1, 0, 1].flatMap(i => [[BELTS[0].frame, tm(i, 0, 0)], [BELTS[0].detail, tm(i, 0, 0)], [g, tm(i, 0, 0)]]).concat([[ITEM_GEO[10], tm(.1, BELT_Y, 0, 1.3)], [this.arrowG, tm(1.05, BELT_Y + .02, 0)], [this.arrowG, tm(-.95, BELT_Y + .02, 0)]]), LC[0], d1); return; }
      const m = MODELS[k], g = [[m.body]]; if (m.detail) g.push([m.detail]); for (const a of m.anim) g.push([a.geo, a.f(new THREE.Matrix4(), { p: 0, act: 1, id: 1 }, .6)]);
      if (k === 'arm') g.push([ARM.turret], [ARM.lower, new THREE.Matrix4().makeRotationZ(.35).setPosition(0, ARM.H, 0)], [ARM.upper, new THREE.Matrix4().makeRotationZ(-1.75).setPosition(-.21, ARM.H + .58, 0)], [ARM.grip, tm(.34, .9, 0)]);
      if (k === 'dock') g.push([DRONE.body, tm(.1, .95, .1)]); const it = { roboworks: 20, autoplant: 21, aero: 23 }[k]; if (it) g.push([ITEM_GEO[it], tm(m.show[0], m.show[1], m.show[2], m.show[3])]); out.b[k] = shot(g, LC[0], d1);
    });
    const d2 = new THREE.Vector3(1, .85, .8).normalize(); ITEMS.forEach((it, i) => jobs.push(() => { out.i[i] = shot([[ITEM_GEO[i]]], IC[i], d2); })); jobs.push(() => { out.box = shot([[BOX_GEO]], LC[0], d2); });
    for (let i = 0; i < jobs.length; i++) { jobs[i](); if (i % 6 === 5) { onStep?.((i + 1) / jobs.length); await new Promise(q => setTimeout(q, 0)); } } NIGHT.value = night; this.resize(); return out;
  }
}
const m4a = new THREE.Matrix4(), m4b = new THREE.Matrix4(), m4c = new THREE.Matrix4();
