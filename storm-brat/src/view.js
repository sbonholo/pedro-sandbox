import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { REGIONS, SKINS } from './data.js';
import { layout, BRIDGES, rng } from './world.js';
import { geo, FOE, BOSS, HEAD, HEART, plank, pylon } from './models.js';
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2;
const skinOf = id => SKINS.find(s => s.id === id) || SKINS[0];
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const softTex = () => tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

// ---------- ground painting ----------
const BASE = [['#86cf5a', '#77c24e', '#98db69'], ['#ffe6b0', '#f7d796', '#fff0c8'], ['#e79a5c', '#dc8a4c', '#f0ab6e'], ['#f4f9ff', '#e2edf8', '#ffffff'], ['#a9b0b5', '#9fa6ac', '#b4bbbf']];
function paintLand(i) {
  const G = REGIONS[i], R = G.R + 3, N = i > 2 ? 2048 : 1536, k = N / (2 * R), { feats } = layout(i), rnd = rng(5 + i), P = v => (v + R) * k;
  return tex(N, N, g => {
    g.fillStyle = BASE[i][0]; g.fillRect(0, 0, N, N);
    for (let j = 0; j < 260; j++) { g.globalAlpha = 0.28; g.fillStyle = BASE[i][1 + (j % 2)]; g.beginPath(); g.ellipse(rnd() * N, rnd() * N, (3 + rnd() * 12) * k, (2 + rnd() * 7) * k, rnd() * 6, 0, 7); g.fill(); } g.globalAlpha = 1;
    const seg = f => { g.beginPath(); g.moveTo(P(f.x1), P(f.z1)); g.lineTo(P(f.x2), P(f.z2)); };
    for (const f of feats) {
      if (f.type === 'disc') { g.fillStyle = f.c; g.beginPath(); g.arc(P(0), P(0), f.r * k, 0, 7); g.fill(); if (f.tiles) { g.strokeStyle = 'rgba(120,90,60,.22)'; g.lineWidth = 0.25 * k; for (let a = 3; a < f.r; a += 3) { g.beginPath(); g.arc(P(0), P(0), a * k, 0, 7); g.stroke(); } for (let a = 0; a < 20; a++) { g.beginPath(); g.moveTo(P(0), P(0)); g.lineTo(P(Math.cos(a / 20 * TAU) * f.r), P(Math.sin(a / 20 * TAU) * f.r)); g.stroke(); } } }
      if (f.type === 'block') { const w = f.w; g.fillStyle = '#e4dfd8'; g.fillRect(P(f.x - w / 2), P(f.z - w / 2), w * k, w * k); g.fillStyle = f.c; g.fillRect(P(f.x - w / 2 + 2.6), P(f.z - w / 2 + 2.6), (w - 5.2) * k, (w - 5.2) * k); if (f.park) { g.fillStyle = '#5db9e8'; g.beginPath(); g.ellipse(P(f.x), P(f.z), 7 * k, 4.6 * k, 0.5, 0, 7); g.fill(); g.strokeStyle = '#f3e4bd'; g.lineWidth = 2 * k; g.beginPath(); g.arc(P(f.x), P(f.z), 11 * k, 0, 7); g.stroke(); } }
      if (f.type === 'field') { g.fillStyle = f.c; g.fillRect(P(f.x - f.w / 2), P(f.z - f.d / 2), f.w * k, f.d * k); g.fillStyle = f.c2; for (let a = 0; a < f.d; a += 2.1) g.fillRect(P(f.x - f.w / 2), P(f.z - f.d / 2 + a), f.w * k, 1 * k); }
      if (f.type === 'pond') { g.fillStyle = f.ice ? '#c4e6f8' : '#e5d6a2'; g.beginPath(); g.arc(P(f.x), P(f.z), (f.r + 1) * k, 0, 7); g.fill(); g.fillStyle = f.ice ? '#a9daf5' : '#5db9e8'; g.beginPath(); g.arc(P(f.x), P(f.z), f.r * k, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.4 * k; for (let a = 0; a < (f.ice ? 16 : 3); a++) { const q = rnd() * 6, d = rnd() * f.r * 0.7; g.beginPath(); g.arc(P(f.x + Math.cos(q) * d), P(f.z + Math.sin(q) * d), (1 + rnd() * f.r * 0.2) * k, q, q + 1.4); g.stroke(); } }
    }
    for (const f of feats) if (f.type === 'ring' || f.type === 'road') { // roads: border, surface, then detail
      const path = () => { if (f.type === 'ring') { g.beginPath(); g.arc(P(0), P(0), f.r * k, 0, 7); } else seg(f); }; g.lineCap = 'round'; g.strokeStyle = f.lane ? '#5c6070' : 'rgba(110,70,30,.28)'; g.lineWidth = (f.w + (f.lane ? 0 : 0.9)) * k; path(); g.stroke(); g.strokeStyle = f.c; g.lineWidth = f.w * k; path(); g.stroke(); g.lineCap = 'butt';
      if (f.plank) { g.strokeStyle = 'rgba(90,50,20,.35)'; g.lineWidth = f.w * k; g.setLineDash([0.18 * k, 1.1 * k]); path(); g.stroke(); g.setLineDash([]); }
      if (f.rail) { g.strokeStyle = '#6b4025'; g.lineWidth = 6 * k; g.setLineDash([0.7 * k, 1.5 * k]); path(); g.stroke(); g.setLineDash([]); g.strokeStyle = '#e4e8ee'; g.lineWidth = 0.45 * k; for (const d of [-1.7, 1.7]) { g.beginPath(); g.arc(P(0), P(0), (f.r + d) * k, 0, 7); g.stroke(); } }
      if (!f.plank && !f.rail && !f.lane) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 0.8 * k; for (const d of [-0.25, 0.25]) if (f.type === 'ring') { g.beginPath(); g.arc(P(0), P(0), (f.r + d * f.w) * k, 0, 7); g.stroke(); } }
    }
    if (i === 4) { g.strokeStyle = '#ffd76a'; g.lineWidth = 0.45 * k; g.setLineDash([3 * k, 3 * k]); for (const f of feats) if (f.lane) { seg(f); g.stroke(); } g.setLineDash([]); g.fillStyle = '#5c6070'; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = a * 52, z = b * 52; g.fillRect(P(x - 7.5), P(z - 7.5), 15 * k, 15 * k); } g.fillStyle = '#eef1f4'; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const x = a * 52, z = b * 52; if (Math.hypot(x, z) > 160) continue; for (let c = 0; c < 6; c++) for (const s of [-1, 1]) { g.fillRect(P(x - 6.4 + c * 2.3), P(z + s * 9.4 - 1.2), 1.1 * k, 2.4 * k); g.fillRect(P(x + s * 9.4 - 1.2), P(z - 6.4 + c * 2.3), 2.4 * k, 1.1 * k); } } }
    const e = g.createRadialGradient(N / 2, N / 2, (G.R - 7) * k, N / 2, N / 2, (G.R + 1) * k); e.addColorStop(0, 'rgba(255,233,184,0)'); e.addColorStop(0.75, i === 3 ? 'rgba(205,228,246,1)' : i === 2 ? 'rgba(214,132,78,1)' : 'rgba(255,232,180,1)'); g.fillStyle = e; g.beginPath(); g.arc(N / 2, N / 2, (G.R + 3) * k, 0, 7); g.arc(N / 2, N / 2, (G.R - 7) * k, 0, 7, true); g.fill();
  });
}

// ---------- the storm ----------
const FV = `uniform float t,wob; uniform vec2 lean; varying vec2 u; varying vec3 n; varying float vy; void main(){ u=uv; vec3 p=position; float h=p.y; p.xz += lean*h*h*.13; p.x += sin(h*3.2-t*5.)*.085*h*wob; p.z += cos(h*2.7-t*4.3)*.085*h*wob; vy=h; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const FF = `uniform float t,cut,spin,rb; uniform vec3 a,b; varying vec2 u; varying vec3 n; varying float vy;
vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
void main(){ float an=u.x*6.28318; float w=sin(an*2.+u.y*15.-t*spin)+.6*sin(an*3.+u.y*8.-t*spin*1.35+1.7)+.45*sin(an*5.-u.y*21.-t*spin*1.8); if(w>cut) discard; float edge=smoothstep(cut-.38,cut-.3,w);
 float l=.5+.5*dot(n,normalize(vec3(-.5,.75,.45))); vec3 A=a,B=b; if(rb>.5){ A=mix(vec3(1.),hue(fract(u.y*.9-t*.12)),.55); B=hue(fract(u.y*.9-t*.12+.08))*.85; } float band=step(.15,w)*.55+step(-.75,w)*.3; vec3 c=mix(A,B,band*(1.-l*.35)); c=mix(c,vec3(1.),edge*.75); c*=.82+.28*l; gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
let funnelG; function funnel() { if (funnelG) return funnelG; const p = []; for (let i = 0; i <= 22; i++) { const h = i / 22; p.push(new THREE.Vector2(0.24 + 0.82 * Math.pow(h, 1.5) + 0.05 * Math.sin(h * 14), h * 1.95)); } return funnelG = new THREE.LatheGeometry(p, 44); }
class Storm3 {
  constructor(id, view) {
    const S = skinOf(id); this.id = id; this.g = new THREE.Group(); this.view = view; this.face = 0; this.pop = 0; this.blink = 2;
    const mk = (sc, cut, spin, a, b) => { const m = new THREE.Mesh(funnel(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: FV, fragmentShader: FF, uniforms: { t: { value: 0 }, wob: { value: 1 }, lean: { value: new THREE.Vector2() }, cut: { value: cut }, spin: { value: spin }, rb: { value: id === 'boss' ? 1 : 0 }, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } } })); m.scale.set(sc, 1, sc); this.g.add(m); return m; };
    this.fun = [mk(0.72, 9, 7, new THREE.Color(S.b).lerp(new THREE.Color('#000'), 0.12), new THREE.Color(S.b).lerp(new THREE.Color('#000'), 0.42)), mk(1, 0.55, 11, S.a, S.b)];
    this.head = new THREE.Group(); this.g.add(this.head); const add = (geo, m) => { const q = new THREE.Mesh(geo, m); q.castShadow = true; this.head.add(q); return q; };
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); add(HEAD.puff(S.cloud), this.mat); this.eyes = add(HEAD.eyes(), view.mat); this.brow = add(HEAD.brow(), view.mat); this.mouth = add(HEAD.mouth(), view.mat);
    this.rings = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.62 + k * 0.3, 0.026, 5, 34, 3.6 - k * 0.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); m.rotation.x = Math.PI / 2; m.position.y = 0.35 + k * 0.6; this.g.add(m); return m; });
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: view.soft, color: '#1b2030', transparent: true, opacity: 0.4, depthWrite: false })); this.shade.rotation.x = -Math.PI / 2; this.shade.position.y = 0.05; this.g.add(this.shade);
    this.puffs = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(view.ball, view.dustMat); this.g.add(m); m.userData.a = i / 9 * TAU; return m; });
    view.scene.add(this.g);
  }
  tag(name) { const t = tex(320, 72, g => { g.font = '46px Lilita, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#2b1c52'; g.strokeText(name, 160, 38); g.fillStyle = '#fff'; g.fillText(name, 160, 38); }); this.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); this.label.scale.set(3, 0.675, 1); this.label.position.y = 3.75; this.label.renderOrder = 9; this.g.add(this.label); }
  update(s, dt, t) {
    const k = s.s * (1 + this.pop * 0.18), v = Math.hypot(s.vx, s.vz), n = Math.min(1, v / (10 + s.s * 2.5)); this.pop = damp(this.pop, 0, 6, dt); this.g.position.set(s.x, 0, s.z); this.g.scale.setScalar(k); this.g.visible = !(s.inv > 0 && Math.floor(t * 14) % 2 && s.inv < 2.9);
    const lx = v > 0.1 ? s.vx / v * n : 0, lz = v > 0.1 ? s.vz / v * n : 0; this.lx = damp(this.lx || 0, lx, 7, dt); this.lz = damp(this.lz || 0, lz, 7, dt); this.fun.forEach(f => { const u = f.material.uniforms; u.t.value = t; u.lean.value.set(this.lx, this.lz); });
    const H = 2.05, px = this.lx * H * H * 0.13 * 0.8, pz = this.lz * H * H * 0.13 * 0.8; this.head.position.set(px + Math.sin(H * 3.2 - t * 5) * 0.09, H + 0.12 + Math.sin(t * 6) * 0.05, pz + 0.05);
    let want = n > 0.12 ? Math.atan2(s.vx, s.vz) : 0; if (this.view.titled) want = Math.max(-0.45, Math.min(0.45, want)); if (Math.abs(want) > 1.05) want = Math.sign(want) * (Math.PI - Math.abs(want) < 0.5 ? 0.5 : 1.05); this.face = damp(this.face, want, 8, dt); this.head.rotation.set(-0.52, this.face, -this.lx * 0.12); const sq = 1 + Math.sin(t * 6) * 0.03; this.head.scale.set(0.9 * sq, 0.9 / sq, 0.9);
    this.blink -= dt; if (this.blink < 0) this.blink = 1.5 + Math.random() * 3; this.eyes.scale.y = this.blink < 0.1 ? 0.1 : 1; const eat = s.combo > 0 ? 1.35 + Math.sin(t * 24) * 0.25 : 1; this.mouth.scale.set(eat, eat, 1); this.mouth.position.y = (eat - 1) * 0.12; this.brow.position.y = s.dash > 0 ? -0.09 : Math.sin(t * 2) * 0.015;
    this.rings.forEach((r, i) => { r.rotation.z = -t * (7 - i * 1.4) + i * 2; r.position.x = px * (0.1 + i * 0.35); r.position.z = pz * (0.1 + i * 0.35); r.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.06); });
    this.puffs.forEach((p, i) => { const a = p.userData.a - t * 5.5, q = (t * 1.1 + i / 9 * 3) % 1; p.position.set(Math.cos(a) * (0.5 + q * 0.75), 0.12 + q * 0.18, Math.sin(a) * (0.5 + q * 0.75)); p.scale.setScalar(0.3 * (1 - q) + 0.05); });
  }
  dispose() { this.g.removeFromParent(); this.mat.dispose(); if (this.label) { this.label.material.map.dispose(); this.label.material.dispose(); } this.fun.forEach(f => f.material.dispose()); }
}

export class View {
  constructor(canvas, reduced) {
    this.canvas = canvas; this.reduced = reduced; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.autoClear = false;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#bfe6f2'); this.scene.fog = new THREE.Fog('#bfe6f2', 50, 160);
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.28; pm.dispose();
    this.sun = new THREE.DirectionalLight('#fff3dc', 2.3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06; this.scene.add(this.sun, this.sun.target, new THREE.HemisphereLight('#e9f6ff', '#c9a57a', 0.95));
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }); this.soft = softTex(); this.ball = new THREE.IcosahedronGeometry(1, 1); this.initCut(); this.dustMat = new THREE.MeshStandardMaterial({ color: '#b98d57', roughness: 1, transparent: true, opacity: 0.85 });
    this.cams = [new THREE.PerspectiveCamera(45, 1, 1, 900), new THREE.PerspectiveCamera(45, 1, 1, 900)]; this.cs = [{ x: 0, z: 0, d: 20 }, { x: 0, z: 0, d: 20 }]; this.time = 0; this.trauma = 0; this.lands = {}; this.storms = []; this.foes = new Map(); this.o3 = new THREE.Object3D(); this.col = new THREE.Color(); this.views = 1; this.zoom = 1;
    this.scale = Math.min(2, devicePixelRatio || 1); this.slow = 16; this.frames = 0; this.geos = {}; this.initSea(); this.initPools(); this.initGates();
  }
  // Buildings between the camera and the storm turn into a see-through mesh, so you never lose sight of yourself.
  initCut() {
    this.cut = { uC: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector4(0, 0, 0, 1) } }; this.objMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
    this.objMat.onBeforeCompile = m => { Object.assign(m.uniforms, this.cut); m.vertexShader = m.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq = vec4(transformed, 1.);\n #ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n #endif\n vWp = (modelMatrix * wq).xyz;');
      m.fragmentShader = m.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uC; uniform vec4 uS;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec3 ax = uS.xyz - uC; float L = length(ax); ax /= L; float al = dot(vWp - uC, ax); float off = length(vWp - uC - ax * al); float rr = uS.w * 2.1; if (al < L - uS.w * 1.25 && off < rr) { vec2 q = mod(floor(gl_FragCoord.xy / 2.), 2.); float d = (q.x * 2. + q.y * 3. - 4. * q.x * q.y) / 4. + .125; if (d > smoothstep(rr * .72, rr, off) ) discard; } }`); };
  }
  initSea() {
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 } }]), vertexShader: `varying vec3 w;
      #include <fog_pars_vertex>
      void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; vec4 mvPosition=viewMatrix*q; gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`, fragmentShader: `uniform float t; varying vec3 w;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec2 p=w.xz*.11; float a=sin(p.x*1.3+sin(p.y*1.7+t*.7)*1.2+t*.5), b=sin(p.y*1.9+sin(p.x*1.1-t*.6)*1.4-t*.4); float f=smoothstep(.9,.99,a*b)+smoothstep(.93,.99,sin(p.x*.8-p.y*2.3+t*.6)*a); vec3 c=mix(vec3(.05,.5,.74),vec3(.1,.64,.82),.5+.5*a*b); c=mix(c,vec3(.85,.97,1.),f*.7); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
      }` })); this.sea.position.y = -1.3; this.sea.frustumCulled = false; this.scene.add(this.sea);
  }
  initPools() {
    const im = (g, m, n, sh) => { const q = new THREE.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = !!sh; for (let i = 0; i < n; i++) q.setColorAt(i, this.col.set('#fff')); this.scene.add(q); return q; };
    this.pm = im(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 340, false); this.parts = Array.from({ length: 340 }, () => ({ l: 0 })); this.pi = 0;
    this.shotM = im(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 0.25, emissive: '#2fb6ee', emissiveIntensity: 0.45 }), 100, true); this.shotRing = im(new THREE.RingGeometry(0.85, 1.15, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false }), 100);
    this.heartM = im(HEART(), this.mat, 12, true);
    this.warns = Array.from({ length: 4 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2f3f', transparent: true, opacity: 0.32, depthWrite: false })), b = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2f3f', transparent: true, opacity: 0.95, depthWrite: false })), c = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), a.material); g.add(a, b, c); g.visible = false; g.position.y = 0.12; this.scene.add(g); return { g, a, b, c }; });
    this.waves = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.userData.l = 0; this.scene.add(m); return m; });
    this.bolts = Array.from({ length: 4 }, () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), new THREE.MeshBasicMaterial({ color: '#fff9b8' }))); g.visible = false; g.userData.l = 0; this.scene.add(g); return g; });
    this.clouds = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.soft, color: '#2a4a6a', transparent: true, opacity: 0.13, depthWrite: false })); m.position.y = 0.09; m.userData = { x: i * 57.3, z: i * 91.7 }; m.renderOrder = 1; this.scene.add(m); return m; });
  }
  // ---------- building the land ----------
  load(game) {
    this.game = game; for (const s of this.storms) s.dispose(); this.storms = game.storms.map((s, i) => { const o = new Storm3(s.skin, this); if (s.name && game.mode !== 'story' && (i || game.mode === 'versus')) o.tag(s.name); return o; }); for (const m of this.foes.values()) m.removeFromParent(); this.foes.clear(); this.dropBoss(); for (const p of this.parts) p.l = 0;
    for (const i in this.lands) { const L = this.lands[i]; L.objs.removeFromParent(); L.objs.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); L.g.visible = false; }
    this.built = new Set(); for (const i of game.lands) if (game.mode !== 'story' || i <= Math.max(game.save.beaten, game.region) + 1) this.ensure(i);
    this.gates.forEach(g => { g.g.visible = game.mode === 'story'; }); this.story = game.mode === 'story'; game.storms.forEach((s, i) => { if (s.human && this.cs[i]) { this.cs[i].x = s.x; this.cs[i].z = s.z; this.cs[i].d = 60; } });
  }
  ensure(i) { // lands are only drawn once you get close, to keep phones fast
    const game = this.game; if (i > 4 || !game || !game.lands.includes(i) || this.built.has(i)) return; this.built.add(i); const L = this.lands[i] || (this.lands[i] = this.makeLand(i)); L.objs = new THREE.Group(); L.g.add(L.objs); const by = {}; for (const o of game.objs) if (o.reg === i) (by[o.t] ||= []).push(o);
    for (const t in by) { const q = new THREE.InstancedMesh(this.geos[t] ||= geo(t), this.objMat, by[t].length); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; by[t].forEach((o, n) => { o.im = q; o.ix = n; o.dirty = true; }); L.objs.add(q); }
  }
  makeLand(i) {
    const G = REGIONS[i], g = new THREE.Group(); g.position.set(G.x, 0, G.z); const R = G.R + 3, uvs = new THREE.CircleGeometry(R, 96).rotateX(-Math.PI / 2); const m = new THREE.Mesh(uvs, new THREE.MeshStandardMaterial({ map: paintLand(i), roughness: 0.95 })); m.receiveShadow = true; g.add(m);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 2.4, 3, 96, 1, true).translate(0, -1.5, 0), new THREE.MeshStandardMaterial({ color: ['#f2d79c', '#f5dda6', '#b9653c', '#a9c9e2', '#a8a29b'][i], roughness: 1 })); g.add(side);
    const foam = new THREE.Mesh(new THREE.RingGeometry(R + 0.7, R + 3.6, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })); foam.position.y = -1.2; g.add(foam);
    // small grass, pebbles and flowers so the ground never looks empty
    const rnd = rng(31 + i), n = 800, dm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 0.3, 4).translate(0, 0.12, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n), k = 1 + i * 0.45, C = [['#5fae3c', '#6fc04a', '#ffe14d', '#ffffff', '#ff8fbf'], ['#e8c983', '#ffffff', '#ff9f7a'], ['#c9743f', '#a9b04f', '#b98a3e'], ['#cfe2f2', '#ffffff'], ['#7fbf62', '#8d9299']][i], o = this.o3, F = layout(i).feats; for (let j = 0; j < n; j++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * (G.R - 4), x = Math.cos(a) * d, z = Math.sin(a) * d, bad = F.some(f => (f.type === 'ring' && Math.abs(d - f.r) < f.w / 2 + 0.5) || (f.lane) && (Math.abs(((x + 1000 * 52 + 26) % 52) - 26) < 8.5 || Math.abs(((z + 1000 * 52 + 26) % 52) - 26) < 8.5) || (f.type === 'pond' && Math.hypot(x - f.x, z - f.z) < f.r)); o.position.set(x, 0, z); o.rotation.set(0, a * 9, 0); o.scale.setScalar(bad ? 0.0001 : k * (0.6 + rnd() * 0.8)); o.updateMatrix(); dm.setMatrixAt(j, o.matrix); dm.setColorAt(j, this.col.set(C[Math.floor(rnd() * C.length)])); } dm.receiveShadow = true; dm.frustumCulled = false; g.add(dm); this.scene.add(g); return { g, objs: new THREE.Group() };
  }
  initGates() {
    this.gates = BRIDGES.map((b, i) => { const L = Math.hypot(b.x2 - b.x1, b.z2 - b.z1), g = new THREE.Group(), a = Math.atan2(b.ux, b.uz), m = new THREE.Mesh(plank(b, L), this.mat); m.position.set((b.x1 + b.x2) / 2, 0.06, (b.z1 + b.z2) / 2); m.rotation.y = a; m.castShadow = m.receiveShadow = true; g.add(m); const h = 7 + i * 4, f = new THREE.Group(); f.position.set(b.gx, 0, b.gz); f.rotation.y = a; const py = pylon(h); for (const s of [-1, 1]) { const q = new THREE.Mesh(py, this.mat); q.position.x = s * (b.w / 2 + 1.2); q.castShadow = true; f.add(q); }
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 2.4, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, o: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,o; varying vec2 u; void main(){ vec2 p=u*vec2(9.,7.); p.x+=mod(floor(p.y),2.)*.5; vec2 q=abs(fract(p)-.5); float e=smoothstep(.38,.48,max(q.x,q.y)); float s=.5+.5*sin(u.y*20.-t*4.); gl_FragColor=vec4(mix(vec3(.2,.7,1.),vec3(.85,.97,1.),e),(.28+e*.5+s*.14)*o);
        #include <colorspace_fragment>
        }` })); f.add(wall); g.add(f); this.scene.add(g); return { g, wall, open: 0 }; });
  }
  dropBoss() { if (this.boss) { this.boss.g.removeFromParent(); this.boss.mat.dispose(); this.boss = null; } }
  makeBoss(b) { const P = BOSS[b.kind](), g = new THREE.Group(), mat = this.mat.clone(); mat.roughness = 0.42; const q = {}; for (const k of ['body', 'l', 'r', 'spin']) if (P[k]) { q[k] = new THREE.Mesh(P[k], mat); q[k].castShadow = true; g.add(q[k]); } if (P.spinAt) q.spin.position.set(...P.spinAt); const stars = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: '#ffe14d' })); s.position.set(Math.cos(i * 1.57) * 0.8, 0, Math.sin(i * 1.57) * 0.8); stars.add(s); } stars.position.y = 3.35; g.add(stars); this.scene.add(g); this.boss = { g, mat, q, stars, b }; }
  reskin(i, id) { const o = this.storms[i]; if (o) { o.dispose(); this.storms[i] = new Storm3(id, this); } }
  // ---------- effects ----------
  burst(x, y, z, c, n, pw, sz, gr = 14) { const cs = Array.isArray(c) ? c : [c]; for (let i = 0; i < n; i++) { this.pi = (this.pi + 1) % this.parts.length; const p = this.parts[this.pi], a = Math.random() * TAU, u = 0.3 + Math.random() * 0.7; Object.assign(p, { x, y, z, vx: Math.cos(a) * pw * u, vz: Math.sin(a) * pw * u, vy: pw * (0.3 + Math.random() * 0.9), l: 0.45 + Math.random() * 0.5, s: sz * (0.5 + Math.random() * 0.8), g: gr }); p.m = p.l; this.pm.setColorAt(this.pi, this.col.set(cs[i % cs.length])); } this.pm.instanceColor.needsUpdate = true; }
  wave(x, z, r, c = '#fff', t = 0.5) { const m = this.waves.find(q => q.userData.l <= 0) || this.waves[0]; m.userData = { l: t, m: t, r }; m.position.set(x, 0.2, z); m.material.color.set(c); m.visible = true; }
  bolt(s, x, z, h) { const g = this.bolts.find(q => q.userData.l <= 0) || this.bolts[0]; g.userData.l = 0.16; g.visible = true; let ax = s.x, ay = s.s * 2.3, az = s.z; const n = g.children.length; g.children.forEach((m, i) => { const k = (i + 1) / n, j = i < n - 1 ? s.s * 0.5 : 0, bx = s.x + (x - s.x) * k + (Math.random() - 0.5) * j, by = s.s * 2.3 + (h - s.s * 2.3) * k + (Math.random() - 0.5) * j, bz = s.z + (z - s.z) * k + (Math.random() - 0.5) * j; m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); const d = new THREE.Vector3(bx - ax, by - ay, bz - az), L = d.length(); m.scale.set(s.s * 0.8, L, s.s * 0.8); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); ax = bx; ay = by; az = bz; }); }
  shake(v) { if (!this.reduced) this.trauma = Math.min(1, this.trauma + v); }
  // ---------- each frame ----------
  sync(dt) {
    const G = this.game, o3 = this.o3, t = this.time += dt; if (!G) return; const touched = new Set();
    for (const o of G.objs) { if (o.wob > 0) { o.wob = Math.max(0, o.wob - dt * 1.8); o.dirty = true; } if (!o.dirty || !o.im) continue; o.dirty = false; const w = o.wob > 0 ? Math.sin(t * 28) * 0.07 * o.wob : 0; o3.position.set(o.x, o.y, o.z); o3.position.x -= REGIONS[o.reg].x; o3.position.z -= REGIONS[o.reg].z; o3.rotation.set(o.st === 0 || o.st === 5 ? w : o.tilt, o.rot, w); o3.scale.setScalar(Math.max(0.0001, o.s * o.k)); o3.updateMatrix(); o.im.setMatrixAt(o.ix, o3.matrix); touched.add(o.im); } for (const m of touched) m.instanceMatrix.needsUpdate = true;
    G.storms.forEach((s, i) => { const o = this.storms[i]; o.update(s, dt, t); if (o.label && G.mode === 'rush') o.label.material.color.set(s.level >= G.me.level + 2 ? '#ff6b6b' : G.me.level >= s.level + 2 ? '#8dff9a' : '#ffffff'); }); // red name: it can gobble you, green: you can gobble it
    // Calm Corp machines
    for (const [f, m] of this.foes) if (!G.foes.includes(f)) { m.removeFromParent(); this.foes.delete(f); }
    for (const f of G.foes) { let m = this.foes.get(f); if (!m) { m = new THREE.Mesh(this.geos['f' + f.k] ||= FOE[f.k](), this.foeMat ||= Object.assign(this.mat.clone(), { roughness: 0.4 })); m.castShadow = true; m.userData.p = 0; this.scene.add(m); this.foes.set(f, m); } m.userData.p = damp(m.userData.p, 1, 7, dt); m.position.set(f.x, f.k === 'drone' ? f.h + Math.sin(t * 4 + f.a) * f.s * 0.2 : 0, f.z); m.rotation.set(f.k === 'drone' ? 0.18 : 0, f.rot, f.flash * 0.2 * Math.sin(t * 60)); const s = f.s * 1.15 * m.userData.p * (1 + f.flash * 0.15); m.scale.setScalar(Math.max(0.001, s)); }
    // boss
    if (!G.boss) this.dropBoss(); else { if (!this.boss || this.boss.b !== G.boss) { this.dropBoss(); this.makeBoss(G.boss); } const b = G.boss, B = this.boss, w = b.st === 'walk' ? 1 : 0, sq = b.st === 'tell' ? 1 - Math.sin((1 - b.t / b.tt) * Math.PI) * 0.16 : b.st === 'rest' ? 0.94 + Math.sin(t * 5) * 0.03 : 1 + Math.sin(t * 9) * 0.025 * w; B.g.position.set(b.x, b.y || 0, b.z); B.g.rotation.y = b.rot; B.g.rotation.z = b.st === 'rest' ? Math.sin(t * 3) * 0.1 : Math.sin(t * 8) * 0.05 * w; const s = b.s * (1 + b.flash * 0.05); B.g.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq)); B.mat.emissive.set(b.flash > 0.4 ? '#ffffff' : b.hp < b.max * 0.5 ? '#ff2010' : '#000000'); B.mat.emissiveIntensity = b.flash > 0.4 ? 0.75 : 0.12 + 0.08 * Math.sin(t * 8); const a = Math.sin(t * (b.st === 'act' ? 16 : 7)) * 0.16; if (B.q.l) { B.q.l.rotation.x = a; B.q.r.rotation.x = -a; } if (B.q.spin) B.q.spin.rotation.z += dt * (b.st === 'act' ? 22 : 7); B.stars.visible = b.st === 'rest'; B.stars.rotation.y = t * 4; }
    this.warns.forEach((w, i) => { const q = G.warn[i]; w.g.visible = !!q; if (!q) return; w.g.position.set(q.x, 0.12, q.z); const line = q.line !== undefined; w.a.visible = w.b.visible = !line; w.c.visible = line; if (line) { w.g.rotation.y = q.line; w.c.scale.set(q.r * 2, 1, q.len * Math.min(1, q.k * 1.6)); w.g.scale.setScalar(1); } else { w.g.rotation.y = 0; w.g.scale.set(q.r, 1, q.r); w.a.scale.setScalar(Math.max(0.05, q.k)); } });
    let n = 0; for (const q of G.shots) { const c = q.mine ? '#ff5a4a' : '#aef0ff', y = q.mine ? q.r * 0.5 : q.r * 1.3; o3.position.set(q.x, y, q.z); o3.rotation.set(t * 5, t * 4, 0); o3.scale.setScalar(q.r * (q.arm > 0 ? 0.6 : 1 + (q.mine ? Math.sin(t * 12) * 0.12 : 0))); o3.updateMatrix(); this.shotM.setMatrixAt(n, o3.matrix); this.shotM.setColorAt(n, this.col.set(c)); o3.position.y = 0.15; o3.rotation.set(0, 0, 0); o3.updateMatrix(); this.shotRing.setMatrixAt(n, o3.matrix); this.shotRing.setColorAt(n, this.col.set(q.mine ? '#ff2f3f' : '#1c8fd0')); if (++n >= 100) break; } for (const m of [this.shotM, this.shotRing]) { m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    n = 0; for (const p of G.pick) { const s = G.me.s * 0.62; o3.position.set(p.x, s * 1.1 + Math.sin(t * 4 + p.x) * s * 0.2, p.z); o3.rotation.set(0, t * 2.5, 0); o3.scale.setScalar(s * Math.min(1, p.t * 5)); o3.updateMatrix(); this.heartM.setMatrixAt(n, o3.matrix); if (++n >= 12) break; } this.heartM.count = n; this.heartM.instanceMatrix.needsUpdate = true;
    // particles, shock rings, bolts
    this.parts.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.s * 0.5) { p.y = p.s * 0.5; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; } o3.position.set(p.x, p.y, p.z); o3.rotation.set(p.l * 8, p.l * 6, 0); o3.scale.setScalar(Math.max(0.0001, p.s * Math.min(1, p.l / p.m * 1.7))); } else { o3.position.set(0, -90, 0); o3.scale.setScalar(0.0001); } o3.updateMatrix(); this.pm.setMatrixAt(i, o3.matrix); }); this.pm.count = this.parts.length; this.pm.instanceMatrix.needsUpdate = true;
    for (const w of this.waves) if (w.userData.l > 0) { w.userData.l -= dt; const k = 1 - Math.max(0, w.userData.l) / w.userData.m; w.scale.setScalar(w.userData.r * (0.2 + 0.8 * (1 - (1 - k) * (1 - k)))); w.material.opacity = (1 - k) * 0.85; w.visible = w.userData.l > 0; } for (const b of this.bolts) if (b.userData.l > 0) { b.userData.l -= dt; b.visible = b.userData.l > 0; }
    this.gates.forEach((g, i) => { const open = G.save.beaten > i; g.open = damp(g.open, open ? 1 : 0, 3, dt); g.wall.material.uniforms.t.value = t; g.wall.material.uniforms.o.value = 1 - g.open; g.wall.visible = g.open < 0.97; }); this.sea.material.uniforms.t.value = t; this.trauma = Math.max(0, this.trauma - dt * 1.7);
  }
  resize(w = innerWidth, h = innerHeight) { this.w = w; this.h = h; this.r.setPixelRatio(this.scale); this.r.setSize(w, h, false); }
  rects() { const { w, h } = this; if (this.views < 2) return [[0, 0, w, h]]; return w > h ? [[0, 0, w / 2, h], [w / 2, 0, w / 2, h]] : [[0, 0, w, h / 2], [0, h / 2, w, h / 2]]; } // player 1 left or bottom
  camera(i, dt, title) {
    const G = this.game, s = G.storms[i], c = this.cs[i], R = this.rects()[i], cam = this.cams[i], asp = R[2] / R[3], b = G.boss && this.views === 1 ? G.boss : null; let D = (10 + 9.6 * s.s) * (asp < 0.75 ? 1.28 : asp < 1.2 ? 1.1 : 1) * this.zoom; let tx = s.x + s.vx * 0.22, tz = s.z + s.vz * 0.22 - s.s * 0.4; if (b) { const dx = b.x - s.x, dz = b.z - s.z; const q = Math.hypot(dx, dz), m = Math.min(1, b.s * 14 / (q || 1)); D *= asp < 0.75 ? 1.5 : 1.3; D = Math.max(D, Math.min(D * 1.35, q * m * (asp < 0.75 ? 2 : 1.4))); tx += dx * m * 0.42; tz += dz * m * 0.42; } if (title) { D = asp > 1 ? 19 : 25; tx = s.x + (asp > 1 ? -3.4 : 0); tz = s.z + (asp > 1 ? 0 : 0.6); }
    c.x = damp(c.x, tx, 5.5, dt); c.z = damp(c.z, tz, 5.5, dt); c.d = damp(c.d, D, 2.6, dt); const T = title ? 0.5 : 0.84, sh = this.trauma * this.trauma * c.d * 0.035; cam.fov = asp < 0.75 ? 50 : 42; cam.aspect = asp; cam.near = c.d * 0.08; cam.far = c.d * 4 + 220; cam.position.set(c.x + (Math.random() - 0.5) * sh, Math.sin(T) * c.d + s.s, c.z + Math.cos(T) * c.d + (Math.random() - 0.5) * sh); cam.lookAt(c.x, s.s * 0.9, c.z); cam.updateProjectionMatrix(); return { cam, c, R, s };
  }
  render(dt, title) { this.titled = title;
    const r = this.r, G = this.game, n = this.views; r.setScissorTest(n > 1); r.clear();
    for (let i = 0; i < n; i++) {
      const { cam, c, R, s } = this.camera(i, dt, title), reg = this.story ? G.region : G.region, F = REGIONS[reg]; this.fogC ||= new THREE.Color(F.fog); this.fogC.lerp(this.col.set(F.fog), 1 - Math.exp(-dt * 1.5)); this.scene.background.copy(this.fogC); this.scene.fog.color.copy(this.fogC); this.scene.fog.near = c.d * 1.25; this.scene.fog.far = c.d * 2.6 + 60; this.dustMat.color.set(F.dust);
      const e = c.d * 0.92, S = this.sun.shadow.camera, q = e / 512; this.sun.target.position.set(Math.round(c.x / q) * q, 0, Math.round((c.z - c.d * 0.12) / q) * q); this.sun.position.set(this.sun.target.position.x - e * 0.9, e * 1.9, this.sun.target.position.z + e * 0.55); if (Math.abs(S.right - e) > e * 0.01) { S.left = S.bottom = -e; S.right = S.top = e; S.near = 1; S.far = e * 4.4; S.updateProjectionMatrix(); this.sun.shadow.normalBias = 0.02 + e * 0.0022; }
      for (const j in this.lands) { const L = REGIONS[j]; this.lands[j].g.visible = this.built.has(+j) && Math.hypot(L.x - c.x, L.z - c.z) < L.R + c.d * 2.4 + 60; } this.clouds.forEach((m, k) => { const w = 260, x = ((m.userData.x + this.time * 3 - c.x) % w + w * 1.5) % w - w / 2, z = ((m.userData.z - c.z) % w + w * 1.5) % w - w / 2; m.position.x = c.x + x; m.position.z = c.z + z; m.scale.setScalar(38 + k * 9); }); this.sea.position.x = c.x; this.sea.position.z = c.z;
      this.cut.uC.value.copy(cam.position); this.cut.uS.value.set(s.x, s.s * 1.2, s.z, s.s);
      r.setViewport(...R); r.setScissor(...R); r.render(this.scene, cam);
    }
  }
  project(x, y, z, i = 0) { const v = (this.pv ||= new THREE.Vector3()).set(x, y, z).project(this.cams[i]), R = this.rects()[i]; return { x: R[0] + (v.x + 1) / 2 * R[2], y: this.h - R[1] - R[3] + (1 - v.y) / 2 * R[3], on: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, vx: v.x, vy: v.y }; }
  govern(ms) { this.frames++; if (this.frames < 40 || ms > 200) return; this.slow = this.slow * 0.97 + ms * 0.03; if (this.slow > 23 && this.frames > 120) { this.frames = 0; this.slow = 16; if (this.scale > 1.25) this.scale = Math.max(1.25, this.scale - 0.4); else if (this.sun.shadow.mapSize.x > 1024) { this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } else if (this.scale > 0.85) this.scale = 0.85; else return; this.resize(this.w, this.h); } }
}
