// Everything around the play area that you cannot stand on: the tower shaft, the factory hall, the sky and clouds,
// the glass dome and the sea outside it. Built once per match; a few things move (wall gears, fish, clouds, water).
import * as THREE from '../three.js';
import { mbox, mcyl, gearOutline, slab, mergeGeometries, scaleUV, toPlain } from './geo.js';
import { canvasTex } from './textures.js';

const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const hdr = (r, g, b, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r * k, g * k, b * k) });
function inst(geo, mat, list, cast = false) {
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((o, i) => { M4.compose(V.set(o[0], o[1], o[2]), Q4.setFromEuler(new THREE.Euler(o[6] || 0, o[3] || 0, o[7] || 0)), S3.set(o[4] || 1, o[5] || o[4] || 1, o[8] || o[4] || 1)); m.setMatrixAt(i, M4); });
  m.castShadow = cast; m.receiveShadow = false; m.frustumCulled = false;
  return m;
}
function glowTex(inner, outer) {
  return canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.35, outer); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
}
function rayTex() {
  return canvasTex(64, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); const g2 = g.createLinearGradient(0, 0, 64, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g2; g.fillRect(0, 0, 64, 256); });
}
// Soft shafts of light: see-through cones that add brightness.
function shafts(list, color, opacity) {
  const mat = new THREE.MeshBasicMaterial({ map: rayTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  mat.userData.own = true;
  const geos = list.map(([x, y, z, len, r0, r1, rx, rz]) => { const g = new THREE.CylinderGeometry(r0, r1, len, 14, 1, true); g.translate(0, -len / 2, 0); g.applyMatrix4(M4.makeRotationFromEuler(new THREE.Euler(rx || 0, 0, rz || 0))); g.translate(x, y, z); return g; });
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.renderOrder = 5;
  return m;
}

const SKY_VS = 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }';
function skyDome(top, mid, low, sunDir, sunCol, sunK) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTop: { value: new THREE.Color(top) }, uMid: { value: new THREE.Color(mid) }, uLow: { value: new THREE.Color(low) }, uSun: { value: sunDir }, uSunCol: { value: new THREE.Color(sunCol) }, uK: { value: sunK } },
    vertexShader: SKY_VS,
    fragmentShader: `varying vec3 vDir; uniform vec3 uTop, uMid, uLow, uSun, uSunCol; uniform float uK;
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 c = h > 0.0 ? mix(uMid, uTop, pow(h, 0.5)) : mix(uMid, uLow, pow(-h, 0.45));
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += uSunCol * (pow(s, 1400.0) * 26.0 + pow(s, 90.0) * 0.9 + pow(s, 9.0) * 0.22) * uK;
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); mesh.scale.setScalar(2000); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

// ================================================================================================ THE VERTICAL
function vertical(view, A, T, Q) {
  const g = new THREE.Group(), Mt = view.mats, th = view.th, R = 54;
  const wallMat = Mt.trim.clone(); wallMat.side = THREE.BackSide; wallMat.color.setHex(0x1a2a4c);
  g.add(new THREE.Mesh(scaleUV(new THREE.CylinderGeometry(R, R, 180, 72, 1, true), 340, 180), wallMat));
  const fins = [], lights = [], trusses = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; fins.push([Math.cos(a) * (R - 0.8), 0, Math.sin(a) * (R - 0.8), -a]); const b = a + Math.PI / 18; lights.push([Math.cos(b) * (R - 0.25), 0, Math.sin(b) * (R - 0.25), -b]); }
  g.add(inst(mbox(2.6, 180, 1.4), Mt.dark, fins));
  g.add(inst(new THREE.BoxGeometry(0.2, 180, 0.7), hdr(th.strip[0], th.strip[1], th.strip[2], 0.9), lights));
  for (const y of [40, 19.6, 6.6, -12, -34]) trusses.push(new THREE.TorusGeometry(R - 1.6, 0.55, 6, 72).rotateX(Math.PI / 2).translate(0, y, 0));
  g.add(new THREE.Mesh(mergeGeometries(trusses), Mt.dark));
  const amber = []; for (const y of [26.3, 13.3, 0.3]) amber.push(new THREE.TorusGeometry(R - 0.9, 0.1, 5, 72).rotateX(Math.PI / 2).translate(0, y, 0));
  g.add(new THREE.Mesh(mergeGeometries(amber), hdr(2.6, 1.3, 0.25)));
  // the reactor glow far below, and a dim lid above
  const core = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,236,190,1)', 'rgba(255,140,40,0.55)'), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); core.material.userData.own = true;
  core.position.y = -62; g.add(core);
  g.add(shafts([[0, -8, 0, 54, 30, 9, 0, 0]], 0xffb060, 0.1));
  const lid = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x070b18 })); lid.position.y = 88; g.add(lid);
  const spots = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; spots.push([Math.cos(a) * 30, 87.6, Math.sin(a) * 30, 0, 1]); }
  g.add(inst(new THREE.CircleGeometry(2.2, 16).rotateX(Math.PI / 2), hdr(1.6, 2, 3.2, 1.4), spots));
  g.add(shafts(spots.map((s) => [s[0], 87, s[2], 70, 2, 9, 0, 0]), 0x9cc0ff, 0.035));
  // arms from the tower out to each ring (they stay when the floors drop)
  const arms = [];
  for (const [y, r1, n, a0] of [[26, 6.4, 8, 0], [13, 12.2, 12, 0.13], [0, 7.4, 8, 0.26]]) for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, len = r1 - 4, rm = 4 + len / 2; arms.push(mbox(len, 0.32, 0.32).rotateY(-a).translate(Math.cos(a) * rm, y - 1.25, Math.sin(a) * rm)); arms.push(mbox(len * 1.04, 0.16, 0.16).rotateZ(-0.18).rotateY(-a).translate(Math.cos(a) * rm, y - 1.25 - len * 0.1, Math.sin(a) * rm)); }
  g.add(new THREE.Mesh(mergeGeometries(arms), Mt.dark));
  // lift rails
  const rails = [];
  for (const d of view.M.decks) if (d.solid.vis.mat === 'elev') { const x = d.base[0], z = d.base[2], l = Math.hypot(x, z), tx = -z / l, tz = x / l; for (const s of [-1, 1]) rails.push(mbox(0.22, 20, 0.22).translate(x + tx * 2.75 * s + x / l * 0.4, 5, z + tz * 2.75 * s + z / l * 0.4)); }
  if (rails.length) g.add(new THREE.Mesh(mergeGeometries(rails), Mt.dark));
  // dust in the air
  const n = Q.lite ? 120 : 420, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 8 + Math.random() * 42; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = -20 + Math.random() * 70; pos[i * 3 + 2] = Math.sin(a) * r; }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: 0xbfd6ff, size: 0.13, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true }));
  g.add(dust);
  view.root.add(g);
  return { update(t) { dust.rotation.y = t * 0.012; dust.position.y = Math.sin(t * 0.1) * 1.5; } };
}

// ================================================================================================ THE INDUSTRIAL
function industrial(view, A, T, Q) {
  const g = new THREE.Group(), Mt = view.mats;
  const wallMat = Mt.concrete.clone(); wallMat.color.setHex(0x8a8178); wallMat.side = THREE.BackSide;
  const hall = new THREE.Mesh(mbox(170, 110, 120), wallMat); hall.position.y = 18; hall.receiveShadow = false; g.add(hall);
  // molten glow in the pit
  const lavaTex = canvasTex(256, 256, (c) => { c.fillStyle = '#050201'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 4 + Math.random() * 26; const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,' + (90 + Math.random() * 110 | 0) + ',20,0.5)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); } });
  lavaTex.wrapS = lavaTex.wrapT = THREE.RepeatWrapping; lavaTex.repeat.set(6, 4);
  const lavaMat = new THREE.MeshBasicMaterial({ map: lavaTex, color: new THREE.Color(0.75, 0.5, 0.36) }); lavaMat.userData.own = true;
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(170, 120).rotateX(-Math.PI / 2), lavaMat); lava.position.y = -30; g.add(lava);
  g.add(shafts([[-18, -29, 0, 26, 3, 14, Math.PI, 0], [18, -29, 6, 26, 3, 14, Math.PI, 0], [0, -29, -10, 26, 3, 16, Math.PI, 0]], 0xff7a2a, 0.07));
  // columns, roof beams, pipes
  const cols = [], beams = [];
  for (let i = 0; i < 9; i++) { const x = -72 + i * 18; cols.push([x, 18, -58, 0, 1], [x, 18, 58, 0, 1]); beams.push([x, 62, 0, 0, 1]); }
  g.add(inst(mbox(1.6, 110, 1.6), Mt.dark, cols));
  g.add(inst(mbox(1.2, 2.4, 120), Mt.dark, beams));
  const pipes = [];
  for (const [y, r, z] of [[30, 0.9, -57], [26.5, 0.55, -57], [9, 1.2, -57.5], [34, 0.7, 57], [12, 1.0, 57.2]]) { pipes.push(new THREE.CylinderGeometry(r, r, 170, 12).rotateZ(Math.PI / 2).translate(0, y, z)); for (let x = -70; x <= 70; x += 14) pipes.push(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.5, 12).rotateZ(Math.PI / 2).translate(x, y, z)); }
  g.add(new THREE.Mesh(mergeGeometries(pipes.map(toPlain)), Mt.steel));
  // tall windows with light coming through
  const wins = [], rays = [];
  for (let i = 0; i < 6; i++) { const x = -60 + i * 24; wins.push([x, 42, -59.3, 0, 1]); rays.push([x, 46, -57, 78, 3, 11, -0.72, 0]); }
  g.add(inst(new THREE.PlaneGeometry(9, 22), hdr(3.4, 2.6, 1.7), wins));
  g.add(shafts(rays, 0xffd6a0, 0.075));
  // gears turning on the back wall
  const gearGeo = (r, t) => slab(gearOutline(r, r * 0.86, t), 0.6, 0.1).rotateX(Math.PI / 2);
  const wg = [[-38, 14, -57.5, 13, 20, 0.11], [-16.5, 26, -57.5, 9, 14, -0.16], [30, 12, -57.5, 16, 24, 0.07], [50.5, 30, -57.5, 8, 12, -0.14]].map(([x, y, z, r, t, w]) => { const m = new THREE.Mesh(gearGeo(r, t), [Mt.steel, Mt.dark]); m.position.set(x, y, z); m.userData.w = w; g.add(m); return m; });
  // overhead crane and hanging lamps
  g.add(new THREE.Mesh(mergeGeometries([mbox(150, 2.2, 2.6).translate(0, 34, 6), mbox(6, 3, 7).translate(22, 32, 6), mbox(0.25, 12, 0.25).translate(22, 25, 6), mbox(2.2, 1.2, 2.2).translate(22, 18.6, 6)]), Mt.accent));
  const lamps = [], lampGlow = [], lampRays = [];
  for (const [x, z] of [[-17, -5], [0, 4], [17, -5], [-28, 13], [28, 13], [0, -15]]) { lamps.push([x, 17.5, z, 0, 1]); lampGlow.push([x, 16.85, z, 0, 1]); lampRays.push([x, 16.8, z, 22, 0.9, 7.5, 0, 0]); }
  g.add(inst(new THREE.ConeGeometry(1.7, 1.4, 16, 1, true), Mt.dark, lamps));
  g.add(inst(new THREE.CircleGeometry(1.3, 16).rotateX(Math.PI / 2), hdr(4, 3, 1.8, 1.3), lampGlow));
  g.add(inst(new THREE.CylinderGeometry(0.05, 0.05, 30, 4).translate(0, 16, 0), Mt.dark, lamps));
  g.add(shafts(lampRays, 0xffcf8a, 0.06));
  for (const [x, z, c] of [[-17, -2, 0xffb070], [17, -2, 0xffb070], [0, 6, 0xffd9a8]]) { const pl = new THREE.PointLight(c, 260, 46, 1.8); pl.position.set(x, 14, z); g.add(pl); }
  view.root.add(g);
  return { update(t, dt) { for (const m of wg) m.rotation.z += m.userData.w * dt * view.M.rate; lavaTex.offset.x = t * 0.004; lavaTex.offset.y = Math.sin(t * 0.05) * 0.05; lavaMat.color.setRGB(0.72 + 0.08 * Math.sin(t * 0.9), 0.5, 0.36); } };
}

// ================================================================================================ THE SKYLINE
const CLOUD_FS = `varying vec3 vW; uniform float uT, uA, uS; uniform vec3 uLit, uSh, uFog; uniform vec3 uCam;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  void main(){ vec2 p = vW.xz * uS + vec2(uT * 0.012, uT * 0.004);
    float d = fbm(p), d2 = fbm(p + vec2(0.035, 0.02));
    float cover = smoothstep(0.34, 0.62, d);
    vec3 c = mix(uSh, uLit, smoothstep(-0.03, 0.05, d - d2 + 0.012) * 0.6 + d * 0.5);
    float dist = length(vW.xz - uCam.xz);
    c = mix(c, uFog, smoothstep(250.0, 1500.0, dist));
    gl_FragColor = vec4(c, cover * uA * (1.0 - smoothstep(1300.0, 1900.0, dist))); }`;
function skyline(view, A, T, Q, course) {
  const g = new THREE.Group(), Mt = view.mats, th = view.th;
  view.scene.background = null;
  g.add(skyDome(th.sky[0], th.sky[1], th.sky[2], view.sunDir, 0xfff2d6, 1));
  const layers = [];
  for (const [y, a, s] of [[-52, 1, 0.0042], [-41, 0.85, 0.0061], [-33, 0.6, 0.0093]]) {
    const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: a }, uS: { value: s }, uLit: { value: new THREE.Color(0xffffff) }, uSh: { value: new THREE.Color(0x9fb8dc) }, uFog: { value: new THREE.Color(th.sky[2]) }, uCam: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: CLOUD_FS, transparent: true, depthWrite: false, fog: false });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), m); p.position.y = y; p.renderOrder = -5; p.frustumCulled = false; g.add(p); layers.push(p);
    if (Q.lite) break;
  }
  // cloud towers on the horizon
  const puffs = [], rnd = mul(7);
  for (let i = 0; i < (Q.lite ? 14 : 46); i++) { const a = rnd() * 6.28, r = 170 + rnd() * 520, s = 24 + rnd() * 60; for (let k = 0; k < 4; k++) puffs.push([Math.cos(a) * r + (rnd() - 0.5) * s * 1.6, -36 + rnd() * s * 0.5 + k * s * 0.22, Math.sin(a) * r + (rnd() - 0.5) * s * 1.6, 0, s * (0.6 + rnd() * 0.6), s * (0.4 + rnd() * 0.35)]); }
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0x9fb4d0, emissiveIntensity: 0.45, envMapIntensity: 0.6, fog: true });
  g.add(inst(new THREE.IcosahedronGeometry(1, 2), puffMat, puffs));
  // far towers, and airships going round
  const towers = [], caps = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + rnd(), r = 190 + rnd() * 380, h = 120 + rnd() * 200, w = 14 + rnd() * 16; towers.push([Math.cos(a) * r, -60 + h / 2, Math.sin(a) * r, rnd() * 3, w, h, 0, 0, w]); caps.push([Math.cos(a) * r, -60 + h + 1, Math.sin(a) * r, 0, w * 0.5, 1, 0, 0, w * 0.5]); }
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa9c8ee, roughness: 0.12, metalness: 0.9, envMapIntensity: 1.3 });
  g.add(inst(new THREE.BoxGeometry(1, 1, 1), glassMat, towers));
  g.add(inst(new THREE.BoxGeometry(1, 2, 1), hdr(1.2, 1.7, 2.6), caps));
  const ships = [];
  const shipGeo = mergeGeometries([new THREE.SphereGeometry(1, 20, 12).scale(9, 2.6, 2.6), new THREE.BoxGeometry(3.4, 0.25, 5).translate(-7.6, 0, 0), new THREE.BoxGeometry(3.4, 4.4, 0.25).translate(-7.6, 0, 0), new THREE.BoxGeometry(3.6, 0.9, 1.3).translate(0.5, -2.8, 0)].map(toPlain));
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(shipGeo, Mt.trim); m.userData = { r: 110 + i * 46, a: i * 2.1, h: 14 + i * 13, w: (i % 2 ? -1 : 1) * 0.022 }; g.add(m); ships.push(m); }
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,250,235,1)', 'rgba(255,214,150,0.35)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.85 })); flare.material.userData.own = true;
  flare.scale.setScalar(340); flare.position.copy(view.sunDir).multiplyScalar(1500); g.add(flare);
  view.root.add(g);
  return {
    update(t, dt, k, focus) {
      for (const p of layers) { p.material.uniforms.uT.value = t; if (focus) { p.material.uniforms.uCam.value.copy(focus); p.position.x = focus.x; p.position.z = focus.z; } }
      for (const s of ships) { const u = s.userData, a = u.a + t * u.w; s.position.set(Math.cos(a) * u.r, u.h, Math.sin(a) * u.r + (course ? 100 : 0)); s.rotation.y = -a - Math.PI / 2 * Math.sign(u.w); }
    },
  };
}
function mul(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ================================================================================================ THE AQUA DOME
const WATER_FS = `varying vec3 vW; uniform float uT; uniform vec3 uDeep, uShallow, uSky, uSun, uSunCol;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float wave(vec2 p){ return n(p * 0.55 + vec2(uT * 0.35, uT * 0.22)) * 0.6 + n(p * 1.3 - vec2(uT * 0.5, uT * 0.3)) * 0.3 + n(p * 3.1 + vec2(uT * 0.8, -uT * 0.6)) * 0.1; }
  void main(){ vec2 p = vW.xz; float e = 0.12;
    float w0 = wave(p), wx = wave(p + vec2(e, 0.0)), wz = wave(p + vec2(0.0, e));
    vec3 nrm = normalize(vec3((w0 - wx) * 2.2, e * 2.6, (w0 - wz) * 2.2));
    vec3 v = normalize(cameraPosition - vW);
    float fres = pow(1.0 - max(dot(nrm, v), 0.0), 4.0) * 0.85 + 0.06;
    vec3 r = reflect(-v, nrm);
    vec3 sky = mix(uShallow, uSky, clamp(r.y * 1.4, 0.0, 1.0));
    float spec = pow(max(dot(r, normalize(uSun)), 0.0), 180.0) * 2.2 + pow(max(dot(r, normalize(uSun)), 0.0), 24.0) * 0.25;
    vec3 body = mix(uDeep, uShallow, smoothstep(0.35, 0.75, w0));
    float foam = smoothstep(0.76, 0.84, w0) * 0.16;
    vec3 c = mix(body, sky, fres) + uSunCol * spec + foam;
    gl_FragColor = vec4(c, 0.86 + fres * 0.14); }`;
function aqua(view, A, T, Q, course) {
  const g = new THREE.Group(), Mt = view.mats, th = view.th, M = view.M;
  view.scene.background = null;
  g.add(skyDome(th.sky[2], th.sky[1], th.sky[0], new THREE.Vector3(0.05, 1, 0.1).normalize(), 0xbff6ff, 0.5));
  const out = { update() {} };
  const cz = course ? 100 : 0, R = course ? 150 : 64;
  if (!course) {
    // the glass dome and its frame
    const ico = new THREE.IcosahedronGeometry(R, 2), pa = ico.attributes.position, seen = new Set(), bars = [];
    for (let i = 0; i < pa.count; i += 3) for (let e = 0; e < 3; e++) {
      const a = new THREE.Vector3().fromBufferAttribute(pa, i + e), b = new THREE.Vector3().fromBufferAttribute(pa, i + (e + 1) % 3);
      if (a.y < -14 && b.y < -14) continue;
      const key = [a, b].map((v) => v.toArray().map((x) => Math.round(x * 10)).join(',')).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
      const mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), len = dir.length();
      M4.compose(mid, Q4.setFromUnitVectors(UP, dir.normalize()), S3.set(1, len, 1)); bars.push(M4.clone());
    }
    const frame = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.24, 1, 6), Mt.alu, bars.length); bars.forEach((m, i) => frame.setMatrixAt(i, m)); frame.frustumCulled = false; g.add(frame);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(R - 0.1, 2), new THREE.MeshStandardMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.9, side: THREE.BackSide, depthWrite: false, envMapIntensity: 1.4 })); shell.renderOrder = 2; g.add(shell);
    // pool floor and rim
    const floorMat = Mt.deck.floor2.clone(); floorMat.color.setHex(0x2f93b3);
    const fl = new THREE.Mesh(scaleUV(new THREE.CircleGeometry(R, 64), R * 2, R * 2).rotateX(-Math.PI / 2), floorMat); fl.position.y = -6.5; fl.receiveShadow = !!Q.shadow; g.add(fl);
    g.add(new THREE.Mesh(scaleUV(new THREE.CylinderGeometry(R - 13.6, R - 13.6, 13, 64, 1, true), 300, 13), (() => { const m = Mt.deck.tower.clone(); m.side = THREE.BackSide; return m; })()).translateY(0));
    g.children[g.children.length - 1].position.y = -0.2;
    const walk = new THREE.Mesh(new THREE.RingGeometry(R - 13.6, R - 1, 64).rotateX(-Math.PI / 2), Mt.deck.top.clone()); walk.position.y = 6.3; g.add(walk);
  }
  // the sea outside: sand, rocks, light from above, fish
  const sand = new THREE.Mesh(new THREE.CircleGeometry(700, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c6f78, roughness: 1, metalness: 0 })); sand.position.set(0, course ? -26 : -14, cz); g.add(sand);
  const rnd = mul(11), rocks = [];
  for (let i = 0; i < (Q.lite ? 20 : 60); i++) { const a = rnd() * 6.28, r = (course ? 26 : R + 8) + rnd() * 130, s = 3 + rnd() * 12; rocks.push([Math.cos(a) * r, (course ? -26 : -14) + s * 0.25, Math.sin(a) * r + cz, rnd() * 6, s, s * (0.5 + rnd() * 0.9), rnd(), rnd(), s * (0.7 + rnd() * 0.6)]); }
  g.add(inst(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x1f5560, roughness: 0.95, flatShading: true }), rocks));
  const rays = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.4, r = course ? 30 + rnd() * 40 : 24 + rnd() * 26; rays.push([Math.cos(a) * r, 72, Math.sin(a) * r + cz, 96, 1.5, 9 + rnd() * 5, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3]); }
  const rayMesh = shafts(rays, 0x9ff3ff, 0.06); g.add(rayMesh);
  const fishGeo = mergeGeometries([new THREE.SphereGeometry(1, 10, 8).scale(1, 0.42, 0.26), new THREE.ConeGeometry(0.45, 0.8, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.2).translate(-1.2, 0, 0)].map(toPlain));
  const NF = Q.lite ? 36 : 110, fish = new THREE.InstancedMesh(fishGeo, new THREE.MeshStandardMaterial({ color: 0xffb35c, roughness: 0.35, metalness: 0.6, emissive: 0x402000 }), NF); fish.frustumCulled = false;
  const fd = []; for (let i = 0; i < NF; i++) { const sh = i % 4; fd.push({ r: (course ? 30 : R + 10) + sh * 12 + rnd() * 9, a: rnd() * 6.28, y: -4 + sh * 7 + rnd() * 6, w: (sh % 2 ? -1 : 1) * (0.05 + rnd() * 0.03), s: 0.7 + rnd() * 0.9, ph: rnd() * 6 }); }
  g.add(fish);
  // the water surface inside the dome
  let water = null;
  if (!course) {
    water = new THREE.Mesh(new THREE.CircleGeometry(R - 13.7, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uDeep: { value: new THREE.Color(0x04506a) }, uShallow: { value: new THREE.Color(0x19b6c4) }, uSky: { value: new THREE.Color(0xa8f2ff) }, uSun: { value: new THREE.Vector3(0.15, 0.8, 0.3) }, uSunCol: { value: new THREE.Color(0xeafcff) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: WATER_FS, transparent: true, depthWrite: false, fog: false }));
    water.renderOrder = 3; g.add(water);
  }
  // rippling light on the floors
  const caus = canvasTex(256, 256, (c) => {
    const pts = []; const r2 = mul(5); for (let i = 0; i < 26; i++) pts.push([r2() * 256, r2() * 256]);
    const im = c.createImageData(256, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let d0 = 1e9, d1 = 1e9; for (const p of pts) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, 256 - dx); dy = Math.min(dy, 256 - dy); const d = dx * dx + dy * dy; if (d < d0) { d1 = d0; d0 = d; } else if (d < d1) d1 = d; } const e = Math.sqrt(d1) - Math.sqrt(d0), v = Math.max(0, 1 - e / 9) ** 2.2 * 255, i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0);
  });
  caus.wrapS = caus.wrapT = THREE.RepeatWrapping; caus.repeat.set(1 / 9, 1 / 9);
  for (const it of view.items) if (it.type === 'deck' && !it.glass && it.top.map) { it.top.emissiveMap = caus; it.base.setHex(0x3fd8d0); it.baseI = 0.3; it.top.emissive.copy(it.base); it.top.emissiveIntensity = it.baseI; it.top.needsUpdate = true; }
  view.root.add(g);
  out.update = (t, dt) => {
    caus.offset.set(t * 0.011, t * 0.007 + Math.sin(t * 0.3) * 0.004);
    if (water) { water.position.y = M.water; water.material.uniforms.uT.value = t; }
    rayMesh.rotation.y = Math.sin(t * 0.05) * 0.08;
    for (let i = 0; i < NF; i++) { const f = fd[i], a = f.a + t * f.w; M4.compose(V.set(Math.cos(a) * f.r, f.y + Math.sin(t * 0.6 + f.ph) * 1.2, Math.sin(a) * f.r + cz), Q4.setFromEuler(new THREE.Euler(0, -a - Math.PI / 2 * Math.sign(f.w) + Math.sin(t * 6 + f.ph) * 0.18, 0)), S3.set(f.s, f.s, f.s)); fish.setMatrixAt(i, M4); }
    fish.instanceMatrix.needsUpdate = true;
  };
  out.caus = caus;
  return out;
}

// ================================================================================================ speed-run courses
// A course is a long line, so the enclosed arenas do not fit around it. It gets its theme's sky, light and colours,
// with rows of pylons and gates marking the way.
function courseVoid(view, A, T, Q) {
  const g = new THREE.Group(), Mt = view.mats, th = view.th, L = A.course.length;
  view.scene.background = null;
  g.add(skyDome(th.sky[2], th.sky[1], th.sky[0], view.sunDir, th.sun.color, 0.25));
  const pyl = [], lamps = [], gates = [];
  for (let z = -10; z < L + 30; z += 14) for (const s of [-1, 1]) { pyl.push([s * 15, -8, z, 0, 1]); lamps.push([s * 15, 14.2, z, 0, 1]); }
  g.add(inst(mbox(1.2, 44, 1.2), Mt.dark, pyl));
  g.add(inst(new THREE.BoxGeometry(1.5, 0.5, 1.5), hdr(th.strip[0], th.strip[1], th.strip[2], 1.6), lamps));
  for (let z = 30; z < L; z += 42) gates.push(mbox(31, 1.2, 1.2).translate(0, 16, z));
  if (gates.length) g.add(new THREE.Mesh(mergeGeometries(gates), Mt.dark));
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(260, L + 300).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.3)'), color: th.accent, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); floorGlow.material.userData.own = true;
  floorGlow.position.set(0, -40, L / 2); g.add(floorGlow);
  view.root.add(g);
  return { update() {} };
}

export function buildScenery(view, A, T, Q) {
  const course = view.course;
  if (A.theme === 'skyline') return skyline(view, A, T, Q, course);
  if (A.theme === 'aqua') return aqua(view, A, T, Q, course);
  if (course) return courseVoid(view, A, T, Q);
  if (A.theme === 'vertical') return vertical(view, A, T, Q);
  return industrial(view, A, T, Q);
}
