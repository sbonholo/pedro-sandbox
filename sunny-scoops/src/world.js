// The place: sand, sea, sky, boardwalk, market, camp, pier and everything that stands still.
import * as THREE from 'three';
import {Batch, G, M, MAT, TAU, canvasTex, clamp, lerp, smooth, fbm, noise, rng, dist, matOf} from './util.js';
import {palmBatch, stallBatch, signMesh, prism, glowMat, lampMat, WOOD, WOOD2, WOOD3, CREAM, WHITE} from './models.js';

export const SEA = 40;
export const PL = {
  bench: {x: -30, z: -15.6}, cartSpot: {x: -26.2, z: -13.2}, hammock: {x: -38.5, z: -14.5}, camp: {x: -33, z: -17},
  ice: {x: -13, z: -37, ry: 0.42}, tool: {x: 0, z: -42.5, ry: 0}, trade: {x: 13, z: -37, ry: -0.42}, plaza: {x: 0, z: -29},
  shop: {x: 34, z: 3.5}, house: {x: 58, z: -38}, pier: {x: 69, z0: 28, z1: 76}, fish: {x: 69, z: 72}, beach: {x: 0, z: 14},
};
const PIER_Y = 1.6, WALK_Y = 1.45;

// ---------- height of the ground ----------
export function terrainY(x, z) {
  let y;
  if (z > -4) {
    if (z <= 26) y = 1.2 - (z + 4) * 0.0105 + (fbm(x * 0.07, z * 0.09) - 0.5) * 0.3 * smooth(-4, 3, z) * (1 - smooth(18, 26, z));
    else if (z <= 50) y = 0.885 - 1.42 * smooth(26, 50, z);
    else y = -0.535 - (z - 50) * 0.11;
  } else if (z > -12) y = lerp(1.3, 1.2, smooth(-12, -10, z));
  else {
    y = 1.3 + (fbm(x * 0.045, z * 0.045) - 0.5) * 0.7 * smooth(-14, -24, z);
    y += smooth(-52, -104, z) * (11 + 9 * fbm(x * 0.022, 3.3));
    const dh = dist(x, z, PL.house.x, PL.house.z); y += 2.4 * smooth(27, 11, dh);
    const dp = dist(x, z, PL.plaza.x, PL.plaza.z - 4), fl = smooth(24, 17, dp); y = lerp(y, 1.3, fl);
    const dc = dist(x, z, PL.camp.x, PL.camp.z); y = lerp(y, 1.3, smooth(13, 8, dc));
  }
  const ax = Math.abs(x); if (ax > 86) y += smooth(86, 101, ax) * (7 + 3 * noise(x * 0.2, z * 0.2)) * smooth(60, 44, z);
  return y;
}
export const onPier = (x, z) => z > PL.pier.z0 - 0.5 && Math.abs(x - PL.pier.x) < 3.3;
export function groundY(x, z) {
  if (Math.abs(x - PL.pier.x) < 3.3 && z > 23 && z < PL.pier.z1 + 0.5) { const t = smooth(23, 28.2, z); return lerp(terrainY(x, z), PIER_Y, t); }
  if (z > -10 && z < -4 && Math.abs(x) < 93) return WALK_Y;
  if (z >= -4 && z < -3) return lerp(WALK_Y, terrainY(x, -3), z + 4);
  if (z > -11 && z <= -10) return lerp(terrainY(x, -11), WALK_Y, z + 11);
  return terrainY(x, z);
}

// ---------- sky colours through the day ----------
const KEYS = [
  [0.00, '#6f8fe0', '#ffd0ae', '#ffd9b4', 2.0, 1.15, '#ffdcc4', 0.0],
  [0.07, '#3f90ea', '#c5e6ff', '#fff3dc', 2.4, 1.1, '#d6ecff', 0.0],
  [0.36, '#2a84ea', '#bfe8ff', '#ffffff', 2.4, 1.1, '#cfeaff', 0.0],
  [0.60, '#3587e2', '#ffe6bd', '#ffeccb', 2.4, 1.12, '#ffeccd', 0.0],
  [0.71, '#5a70cc', '#ffb48a', '#ffe2c4', 2.2, 1.3, '#ffcaa8', 0.1],
  [0.775, '#3a3f8f', '#e88a8a', '#ffcdb4', 1.5, 1.25, '#d99aa0', 0.45],
  [0.82, '#16215a', '#4a4a96', '#9fb2ff', 0.55, 1.05, '#3d4a8c', 0.85],
  [0.86, '#0f1d4d', '#2c4a96', '#b9c8ff', 1.25, 1.2, '#27407e', 1.0],
  [0.965, '#0f1d4d', '#2c4a96', '#b9c8ff', 1.25, 1.2, '#27407e', 1.0],
  [0.985, '#2a3f86', '#c9879a', '#cdbcff', 0.6, 1.05, '#8f7aa0', 0.6],
  [1.00, '#6f8fe0', '#ffd0ae', '#ffd9b4', 2.0, 1.15, '#ffdcc4', 0.0],
].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], k[5], new THREE.Color(k[6]), k[7]]);
export const clockOf = t => { const h = t < 0.78 ? 6 + t / 0.78 * 14 : 20 + (t - 0.78) / 0.22 * 10; return h % 24; };
export const isNight = t => t > 0.8 && t < 0.975;

const SKY_V = `varying vec3 vd; void main(){ vd = position; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`;
const SKY_F = `uniform vec3 top, hor, sunC, sunD, moonD; uniform float night, time; varying vec3 vd;
float hash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){ vec3 d = normalize(vd); float h = max(d.y, 0.0);
  vec3 col = mix(hor, top, pow(h, 0.5));
  col = mix(col, hor * 0.92, smoothstep(0.0, -0.25, d.y));
  float sd = max(dot(d, sunD), 0.0); col += sunC * (smoothstep(0.9993, 0.9996, sd) * 2.5 + pow(sd, 90.0) * 0.35 + pow(sd, 8.0) * 0.12) * (1.0 - night);
  float md = max(dot(d, moonD), 0.0); col += vec3(0.95, 0.97, 1.0) * (smoothstep(0.9989, 0.9992, md) * 1.6 + pow(md, 60.0) * 0.18) * night;
  vec3 g = floor(d * 190.0); float s = hash(g); col += step(0.9972, s) * night * (0.55 + 0.45 * sin(time * 2.5 + s * 80.0)) * smoothstep(0.03, 0.3, d.y);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SEA_V = `uniform float time; varying vec3 wp;
float prof(float z){ float t = clamp((z - 26.0) / 24.0, 0.0, 1.0); return z < 50.0 ? 0.885 - 1.42 * t * t * (3.0 - 2.0 * t) : -0.535 - (z - 50.0) * 0.11; }
void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
  float k = smoothstep(40.0, 56.0, w.z);
  float wave = (sin(w.x * 0.21 + w.z * 0.33 + time * 1.1) + sin(w.x * -0.17 + w.z * 0.24 + time * 0.8)) * 0.06 * k;
  w.y = max(wave, prof(w.z) + 0.03); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SEA_F = `uniform float time, fogN, fogF, dayF; uniform vec3 deep, shal, sunD, sunC, hor, top, fogC; varying vec3 wp;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){ float x = wp.x, z = wp.z;
  float edge = 38.5 + 1.2 * sin(time * 0.62 + sin(x * 0.045) * 2.2) + 0.45 * sin(x * 0.27 + time * 0.35);
  float a = smoothstep(edge - 0.05, edge + 0.8, z); if (a < 0.01) discard;
  float depth = clamp((z - 40.0) / 24.0, 0.0, 1.0), fd = length(cameraPosition - wp), near = 1.0 / (1.0 + fd * 0.02);
  vec2 p = wp.xz; vec2 g = vec2(0.0);
  g += vec2(0.35, 0.62) * 0.10 * cos(dot(p, vec2(0.35, 0.62)) + time * 1.1);
  g += vec2(-0.52, 0.41) * 0.09 * cos(dot(p, vec2(-0.52, 0.41)) + time * 1.37);
  g += (vec2(vn(p * 0.9 + time * 0.25), vn(p * 0.9 + 7.3 - time * 0.2)) - 0.5) * 0.22 * near;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(cameraPosition - wp);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  vec3 base = mix(shal, deep, smoothstep(0.0, 1.0, depth));
  base += (vn(p * 0.35 + vec2(time * 0.12, 0.0)) - 0.5) * 0.07 * (1.0 - depth * 0.5);
  vec3 refl = mix(hor, top, clamp(reflect(-V, n).y * 1.6, 0.0, 1.0));
  vec3 col = mix(base, refl, 0.08 + 0.5 * fres);
  // glitter: a broad path toward the sun, broken into twinkling points
  float path = pow(max(dot(reflect(-sunD, n), V), 0.0), 26.0);
  float tw = vn(p * 2.6 + vec2(time * 0.7, time * 0.3)) * vn(p * 1.7 - vec2(time * 0.4, time * 0.55));
  float spark = smoothstep(0.34, 0.62, tw) * mix(1.0, 0.35, smoothstep(40.0, 160.0, fd));
  col += sunC * path * (0.25 + spark * 1.3);
  col += vec3(1.0) * smoothstep(0.52, 0.7, tw) * 0.16 * dayF * (0.4 + 0.6 * depth) * near * 2.0;
  float fn = vn(p * vec2(1.3, 2.4) + vec2(time * 0.5, -time * 1.1));
  float fe = 1.0 - smoothstep(0.0, 1.3, z - edge);
  float band = smoothstep(0.8, 1.0, sin((z - time * 1.3) * 0.75 + sin(x * 0.13) * 1.6)) * (1.0 - smoothstep(42.0, 56.0, z)) * smoothstep(39.0, 42.0, z);
  float foam = clamp(fe * (0.55 + 0.45 * fn) + band * (0.2 + 0.75 * fn), 0.0, 1.0);
  col = mix(col, mix(vec3(1.0), hor, 0.25 * (1.0 - dayF)) * (0.55 + 0.45 * dayF), foam * 0.9);
  float alpha = max(a * mix(0.62, 0.97, smoothstep(0.0, 0.7, depth)), foam * a);
  col = mix(col, fogC, smoothstep(fogN, fogF, fd) * 0.9);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function buildWorld(scene, Q) {
  const W = {cols: [], boxes: [], spots: [], trees: [], lamps: [], PL, tick: []}, r = rng(77);
  const circle = (x, z, rad) => W.cols.push({x, z, r: rad}), box = (x0, x1, z0, z1) => { const b = {x0, x1, z0, z1}; W.boxes.push(b); return b; };

  // ---- lights ----
  const hemi = new THREE.HemisphereLight('#cfeaff', '#e9c98a', 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 3); scene.add(sun, sun.target);
  { sun.castShadow = true; sun.shadow.mapSize.setScalar(Q.shadow || 1024); const c = sun.shadow.camera; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 10; c.far = 190; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; }
  const fill = new THREE.DirectionalLight('#ffffff', 0.8); fill.position.set(-35, 55, -100); scene.add(fill);
  scene.fog = new THREE.Fog('#cfeaff', 80, 340);
  W.sun = sun; W.hemi = hemi;

  // ---- sky ----
  const skyU = {top: {value: new THREE.Color()}, hor: {value: new THREE.Color()}, sunC: {value: new THREE.Color()}, sunD: {value: new THREE.Vector3(0, 1, 0)}, moonD: {value: new THREE.Vector3(-0.35, 0.62, 0.7).normalize()}, night: {value: 0}, time: {value: 0}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false}));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const cloudMat = new THREE.MeshBasicMaterial({color: '#ffffff', fog: false, transparent: true, opacity: 0.94}), clouds = [];
  for (let i = 0; i < 9; i++) {
    const b = new Batch(), n = 5 + (r() * 3 | 0); for (let k = 0; k < n; k++) b.add(G.sph8, '#ffffff', M((k - n / 2) * 7 + r() * 3, r() * 2.5, r() * 5, 0, 0, 0, 10 + r() * 7, 5 + r() * 3.5, 8 + r() * 4));
    const m = new THREE.Mesh(b.geo(), cloudMat); m.position.set(-300 + r() * 600, 62 + r() * 40, 110 + r() * 240 - (i % 3 === 0 ? 330 : 0)); m.userData.v = 1.2 + r() * 1.6; scene.add(m); clouds.push(m);
  }

  // ---- ground ----
  const tg = new THREE.PlaneGeometry(260, 190, 173, 126); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -27);
  const tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), C = h => new THREE.Color(h);
  const cS1 = C('#f8e3ae'), cS2 = C('#efd193'), cWet = C('#c2a06a'), cSea = C('#d9cf9c'), cG1 = C('#8fd062'), cG2 = C('#6cb850'), cH = C('#57a447'), cP = C('#efd9a6'), cR = C('#9c968a'), cR2 = C('#7f7a72'), tmp = new THREE.Color();
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i); tp.setY(i, terrainY(x, z));
    const n1 = fbm(x * 0.09, z * 0.09), n2 = fbm(x * 0.05 + 30, z * 0.05);
    tmp.copy(cS1).lerp(cS2, n1);
    tmp.lerp(cWet, smooth(35.6, 38.4, z)).lerp(cSea, smooth(41, 47, z));
    if (z < -9) {
      const gr = new THREE.Color().copy(cG1).lerp(cG2, n2).lerp(cH, smooth(-48, -90, z));
      let path = Math.min(segD(x, z, 0, -10, 0, -16), segD(x, z, -34, -13.2, 22, -13.2), segD(x, z, 22, -13.2, 50, -26), segD(x, z, 50, -26, 57, -31), segD(x, z, -34, -13.2, -44, -22), segD(x, z, -44, -22, -58, -30));
      let pm = 1 - smooth(1.6, 3.0, path); pm = Math.max(pm, 1 - smooth(15.5, 17.5, dist(x, z, PL.plaza.x, PL.plaza.z - 4)), 1 - smooth(6, 8.5, dist(x, z, PL.camp.x + 2, PL.camp.z + 1)));
      gr.lerp(cP, pm * 0.95); tmp.lerp(gr, smooth(-9.5, -11.5, z));
    }
    const ax = Math.abs(x); if (ax > 85) tmp.lerp(n1 > 0.5 ? cR : cR2, smooth(85, 90, ax) * smooth(62, 50, z));
    tc[i * 3] = tmp.r; tc[i * 3 + 1] = tmp.g; tc[i * 3 + 2] = tmp.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.computeVertexNormals();
  const grain = canvasTex(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); const rr = rng(5); for (let i = 0; i < 5200; i++) { const v = 205 + rr() * 50 | 0; c.fillStyle = `rgba(${v},${v - 6},${v - 18},${0.3 + rr() * 0.5})`; c.fillRect(rr() * 256, rr() * 256, 1 + rr() * 2, 1 + rr() * 2); } for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(190,170,130,.16)'; c.beginPath(); c.ellipse(rr() * 256, rr() * 256, 12 + rr() * 22, 2 + rr() * 3, rr() * 0.6 - 0.3, 0, TAU); c.fill(); } }, [58, 42]);
  const ground = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({vertexColors: true, map: grain})); ground.receiveShadow = true; scene.add(ground);

  // ---- sea ----
  const seaU = {time: {value: 0}, deep: {value: new THREE.Color('#0d6fb8')}, shal: {value: new THREE.Color('#4fd8d2')}, sunD: {value: new THREE.Vector3(0, 1, 0)}, sunC: {value: new THREE.Color()}, hor: skyU.hor, top: skyU.top, fogC: {value: new THREE.Color()}, fogN: {value: 120}, fogF: {value: 420}, dayF: {value: 1}};
  const seaMat = new THREE.ShaderMaterial({uniforms: seaU, vertexShader: SEA_V, fragmentShader: SEA_F, transparent: true, depthWrite: false});
  const s1 = new THREE.PlaneGeometry(520, 30, 60, 30); s1.rotateX(-Math.PI / 2); s1.translate(0, 0, 45);
  const s2 = new THREE.PlaneGeometry(1400, 600, 28, 12); s2.rotateX(-Math.PI / 2); s2.translate(0, 0, 360);
  for (const g of [s1, s2]) { const m = new THREE.Mesh(g, seaMat); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); }

  // ---- shared textures ----
  const planks = canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) { const v = 150 + (i * 37 % 40); c.fillStyle = `rgb(${v + 40},${v},${v - 50})`; c.fillRect(i * 32, 0, 32, 256); c.fillStyle = 'rgba(60,30,10,.4)'; c.fillRect(i * 32, 0, 2, 256); c.fillStyle = 'rgba(60,30,10,.25)'; c.fillRect(i * 32, (i * 71) % 256, 32, 2); for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(90,50,20,.13)'; c.fillRect(i * 32 + 5 + k * 7, 0, 1, 256); } } }, [46, 1.5]);
  const plankMat = new THREE.MeshLambertMaterial({map: planks});
  const bw = new THREE.Mesh(new THREE.BoxGeometry(186, 0.3, 6), plankMat); bw.position.set(0, WALK_Y - 0.15, -7); bw.receiveShadow = true; scene.add(bw);
  const planks2 = planks.clone(); planks2.repeat.set(1.5, 12); planks2.rotation = Math.PI / 2; planks2.needsUpdate = true;
  const pier = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.3, PL.pier.z1 - PL.pier.z0 + 1), new THREE.MeshLambertMaterial({map: planks2})); pier.position.set(PL.pier.x, PIER_Y - 0.15, (PL.pier.z0 + PL.pier.z1) / 2 + 0.5); pier.receiveShadow = true; pier.castShadow = true; scene.add(pier);

  // ---- everything that never moves, merged ----
  const S = new Batch(), U = new Batch(), bulbs = new Batch(), pools = new Batch(), rocks = new Batch(), windows = new Batch();
  const gy = (x, z) => groundY(x, z);
  // boardwalk edges, steps and lamps
  for (const z of [-10.1, -3.9]) S.add(G.box, WOOD3, M(0, WALK_Y - 0.12, z, 0, 0, 0, 186, 0.34, 0.24));
  for (let x = -84; x <= 84; x += 14) {
    S.add(G.cyl8, '#3d5a66', M(x, WALK_Y + 2.1, -9.7, 0, 0, 0, 0.14, 4.2, 0.14)); S.add(G.cyl8, '#3d5a66', M(x, WALK_Y + 0.15, -9.7, 0, 0, 0, 0.4, 0.3, 0.4)); S.add(G.box, '#3d5a66', M(x, WALK_Y + 4.2, -9.2, 0, 0, 0, 0.1, 0.1, 1.1)); S.add(G.cone, '#3d5a66', M(x, WALK_Y + 4.1, -8.7, 0, 0, 0, 0.7, 0.3, 0.7));
    bulbs.add(G.sph8, '#ffffff', M(x, WALK_Y + 3.9, -8.7, 0, 0, 0, 0.36)); pools.add(G.disc, '#ffffff', M(x, WALK_Y + 0.03, -7.6, -Math.PI / 2, 0, 0, 9)); W.lamps.push({x, y: WALK_Y + 3.9, z: -8.7}); circle(x, -9.7, 0.3);
    if (x % 28 === 0 && Math.abs(x) > 6) { const bx = x + 5; S.add(G.box, WOOD, M(bx, WALK_Y + 0.5, -9.3, 0, 0, 0, 2.2, 0.1, 0.6)); S.add(G.box, WOOD, M(bx, WALK_Y + 0.95, -9.58, -0.15, 0, 0, 2.2, 0.6, 0.08)); for (const s of [-1, 1]) S.add(G.box, '#3d5a66', M(bx + s * 0.95, WALK_Y + 0.25, -9.3, 0, 0, 0, 0.08, 0.5, 0.56)); circle(bx, -9.4, 0.9); }
  }
  // palms along the boardwalk and around the beach
  const deco = [[-70, -12.5], [-56, -12], [-18, -12.4], [16, -12.2], [30, -12.6], [44, -12.2], [76, -12.5], [-78, 0], [-62, -1.5], [-9, -1.6], [10, -1], [48, -1.4], [80, -1], [84, 12], [-86, 14], [22, -44], [-24, -44], [-8, -50], [9, -51], [40, -30], [74, -30], [80, -46], [36, -52], [-30, -56]];
  for (const [x, z] of deco) { U.merge(palmBatch(r), M(x, terrainY(x, z) - 0.1, z)); circle(x, z, 0.5); }
  // rocks at both ends and in the water
  const dod = new THREE.DodecahedronGeometry(0.5, 0);
  for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, x = side * (84 + r() * 16), z = -30 + r() * 88, s = 2 + r() * 5; rocks.add(dod, r() < 0.5 ? '#9c968a' : '#868178', M(x, terrainY(x, z) + s * 0.15, z, r() * 3, r() * 3, r() * 3, s, s * (0.6 + r() * 0.4), s)); }
  for (const [x, z, s] of [[-80, 34, 2.4], [-76, 38, 1.6], [-82, 41, 2.8], [-71, 43, 1.3], [80, 37, 2.2], [84, 42, 3], [77, 44, 1.5], [-45, 52, 1.8], [22, 56, 1.4], [-40, 3, 0.9], [57, 22, 1.1]]) { rocks.add(dod, '#8f897e', M(x, terrainY(x, z) + s * 0.2, z, r() * 3, r() * 3, r() * 3, s, s * 0.7, s)); circle(x, z, s * 0.48); }
  // far hills with trees
  for (let i = 0; i < 150; i++) { const x = -125 + r() * 250, z = -58 - r() * 46, y = terrainY(x, z), s = 2.4 + r() * 3; if (dist(x, z, PL.house.x, PL.house.z) < 14 || (x < -40 && z > -80)) continue; S.add(G.cyl8, '#7a5230', M(x, y + s * 0.3, z, 0, 0, 0, s * 0.14, s * 0.7, s * 0.14)); S.add(G.sph8, ['#3f9a48', '#57b955', '#2f8a42', '#74c468'][i % 4], M(x, y + s * 0.95, z, 0, r() * 3, 0, s * 1.1, s, s * 1.1)); if (z > -78) circle(x, z, 0.5); }
  for (let i = 0; i < 46; i++) { const x = -90 + r() * 180, z = -13 - r() * 40; if (dist(x, z, 0, -33) < 19 || dist(x, z, PL.camp.x, PL.camp.z) < 10 || dist(x, z, PL.house.x, PL.house.z) < 12 || x < -42) continue; const y = terrainY(x, z); S.add(G.sph8, i % 3 ? '#57b955' : '#3f9a48', M(x, y + 0.3, z, 0, r() * 3, 0, 1.4 + r(), 0.9, 1.3 + r())); for (let k = 0; k < 3; k++) S.add(G.sph8, ['#ff5c8a', '#ffc93c', '#ffffff', '#a06bff'][(i + k) % 4], M(x + r() * 1 - 0.5, y + 0.72, z + r() * 1 - 0.5, 0, 0, 0, 0.2)); }
  // lighthouse on the east point
  { const x = 97, z = 30, y = terrainY(x, z) - 0.5; for (let i = 0; i < 5; i++) S.add(G.cyl, i % 2 ? '#e2483d' : WHITE, M(x, y + 2.2 + i * 4.4, z, 0, 0, 0, 5.4 - i * 0.55, 4.4, 5.4 - i * 0.55)); S.add(G.cyl, '#3d5a66', M(x, y + 22.3, z, 0, 0, 0, 4.4, 0.4, 4.4)); bulbs.add(G.cyl8, '#ffffff', M(x, y + 23.6, z, 0, 0, 0, 2.2, 2.2, 2.2)); S.add(G.cone, '#e2483d', M(x, y + 25.6, z, 0, 0, 0, 3.4, 2, 3.4)); W.light = {x, y: y + 23.6, z}; }
  // pier posts, rails, lamp
  for (let z = PL.pier.z0 + 2; z <= PL.pier.z1; z += 6) for (const s of [-1, 1]) { S.add(G.cyl8, WOOD3, M(PL.pier.x + s * 3.1, PIER_Y - 2.2, z, 0, 0, 0, 0.36, 5.6, 0.36)); S.add(G.cyl8, WOOD3, M(PL.pier.x + s * 3.1, PIER_Y + 0.55, z, 0, 0, 0, 0.16, 1.1, 0.16)); }
  for (const s of [-1, 1]) { S.add(G.box, WOOD, M(PL.pier.x + s * 3.1, PIER_Y + 1.05, (PL.pier.z0 + PL.pier.z1) / 2 + 1, 0, 0, 0, 0.12, 0.1, PL.pier.z1 - PL.pier.z0 - 2)); S.add(G.box, WOOD, M(PL.pier.x + s * 3.1, PIER_Y + 0.6, (PL.pier.z0 + PL.pier.z1) / 2 + 1, 0, 0, 0, 0.08, 0.08, PL.pier.z1 - PL.pier.z0 - 2)); }
  S.add(G.box, WOOD, M(PL.pier.x, PIER_Y + 1.05, PL.pier.z1 + 0.3, 0, 0, 0, 6.3, 0.1, 0.12)); S.add(G.box, WOOD2, M(PL.pier.x, 1.0, 25.6, -0.2, 0, 0, 6.4, 0.2, 5.6));
  S.add(G.cyl8, '#3d5a66', M(PL.pier.x + 2.9, PIER_Y + 2, PL.pier.z1 - 0.4, 0, 0, 0, 0.12, 4, 0.12)); bulbs.add(G.sph8, '#ffffff', M(PL.pier.x + 2.9, PIER_Y + 4.1, PL.pier.z1 - 0.4, 0, 0, 0, 0.4)); W.lamps.push({x: PL.pier.x + 2.9, y: PIER_Y + 4.1, z: PL.pier.z1 - 0.4});
  S.add(G.box, WOOD3, M(PL.pier.x - 2.3, PIER_Y + 0.35, PL.pier.z1 - 1.2, 0, 0.3, 0, 0.8, 0.7, 0.8)); S.add(G.cyl8, '#4aa3ff', M(PL.pier.x - 1.3, PIER_Y + 0.25, PL.pier.z1 - 0.9, 0, 0, 0, 0.5, 0.5, 0.5));
  box(PL.pier.x - 4.2, PL.pier.x - 3.2, 27, 48); box(PL.pier.x + 3.2, PL.pier.x + 4.2, 27, 48);
  // lifeguard tower
  { const x = -20, z = 17, y = terrainY(x, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.add(G.cyl8, WHITE, M(x + a * 1.1, y + 1.4, z + b * 1.1, 0, 0, 0, 0.16, 2.8, 0.16)); S.add(G.box, WHITE, M(x, y + 2.85, z, 0, 0, 0, 3, 0.14, 3)); S.add(G.box, '#e2483d', M(x, y + 3.8, z - 0.4, 0, 0, 0, 2.2, 1.8, 1.9)); S.add(prism(2.9, 0.7, 2.6), WHITE, M(x, y + 4.7, z - 0.4)); S.add(G.box, WHITE, M(x, y + 1.35, z + 2.3, -0.75, 0, 0, 0.9, 0.08, 3.6)); S.add(G.torus, '#ff8a3d', M(x + 1.13, y + 3.8, z + 0.2, 0, Math.PI / 2, 0, 0.8)); circle(x, z, 2); }
  // volleyball net, surfboards, sandcastles, balls
  { const x = -52, z = 13, y = terrainY(x, z); for (const s of [-1, 1]) S.add(G.cyl8, WHITE, M(x, y + 1.3, z + s * 4, 0, 0, 0, 0.12, 2.6, 0.12)); for (let i = 0; i < 5; i++) S.add(G.box, WHITE, M(x, y + 1.5 + i * 0.24, z, 0, 0, 0, 0.03, 0.03, 8)); for (let i = 0; i < 17; i++) S.add(G.box, WHITE, M(x, y + 2.0, z - 4 + i * 0.5, 0, 0, 0, 0.03, 1.0, 0.03)); S.add(G.sph, '#ffc93c', M(x + 2.5, y + 0.32, z + 1, 0, 0, 0, 0.6)); circle(x, z - 4, 0.3); circle(x, z + 4, 0.3); }
  for (const [x, z, c, a] of [[-66, 6, '#ff5c8a', 0.2], [-65, 6.6, '#2ec4a6', -0.1], [52, 14, '#ffc93c', 0.3], [-2, 30, '#4aa3ff', 0.1]]) { const y = terrainY(x, z); S.add(G.sph, c, M(x, y + 1.1, z, 0.12, a, 0, 0.6, 2.5, 0.12)); S.add(G.sph, WHITE, M(x, y + 1.1, z + 0.02, 0.12, a, 0, 0.14, 2.3, 0.13)); }
  for (const [x, z] of [[-33, 27], [8, 24], [47, 29], [-62, 26]]) { const y = terrainY(x, z); for (const [dx, dz, h] of [[0, 0, 1.1], [-0.8, 0.2, 0.7], [0.8, -0.1, 0.75], [0.1, 0.8, 0.6]]) { S.add(G.cyl8, '#e9cf96', M(x + dx, y + h / 2, z + dz, 0, 0, 0, 0.6, h, 0.6)); S.add(G.cone, '#e2c486', M(x + dx, y + h + 0.2, z + dz, 0, 0, 0, 0.66, 0.4, 0.66)); } S.add(G.box, '#ff5c8a', M(x + 0.1, y + 1.75, z, 0, 0, 0, 0.3, 0.2, 0.02)); S.add(G.cyl8, WOOD3, M(x, y + 1.6, z, 0, 0, 0, 0.03, 0.6, 0.03)); S.add(G.cyl8, '#4aa3ff', M(x + 1.5, y + 0.2, z + 0.9, 0.2, 0, 0.2, 0.4, 0.4, 0.4)); circle(x, z, 1.2); }
  for (const [x, z, c] of [[-12, 20, '#ff5c8a'], [26, 18, '#4aa3ff'], [-44, 22, '#ffc93c']]) { const y = terrainY(x, z); S.add(G.sph, c, M(x, y + 0.34, z, 0, 0, 0, 0.7)); S.add(G.sph, WHITE, M(x, y + 0.34, z, 0.5, 0.4, 0, 0.72, 0.72, 0.24)); }

  // ---- market ----
  const tiles = new Batch(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; tiles.add(G.box, i % 2 ? '#f3c9a0' : '#e8b888', M(Math.sin(a) * 15.6, 1.33, -33 + Math.cos(a) * 15.6, 0, a, 0, 3.3, 0.05, 0.9)); } S.merge(tiles);
  { const x = 0, z = -29; S.add(G.cyl, '#cfc9bd', M(x, 1.6, z, 0, 0, 0, 5, 0.6, 5)); S.add(G.cyl, '#4fd0e0', M(x, 1.86, z, 0, 0, 0, 4.4, 0.1, 4.4)); S.add(G.cyl8, '#cfc9bd', M(x, 2.5, z, 0, 0, 0, 0.7, 1.6, 0.7)); S.add(G.cyl, '#cfc9bd', M(x, 3.3, z, 0, 0, 0, 2.2, 0.2, 2.2)); S.add(G.cyl, '#4fd0e0', M(x, 3.4, z, 0, 0, 0, 1.9, 0.06, 1.9)); S.add(G.cone, '#e2a85a', M(x, 4.0, z, Math.PI, 0, 0, 0.7, 1.2, 0.7)); S.add(G.sph, '#ff8fb3', M(x, 4.85, z, 0, 0, 0, 0.9)); circle(x, z, 2.7); }
  W.stalls = [];
  for (const [k, col, label, sub] of [['ice', '#ff5c8a', 'SCOOP SUPPLY', 'tubs  cones  flavors'], ['tool', '#4aa3ff', 'TOOL SHED', 'wheels  axes  rods'], ['trade', '#ffb02e', 'TRADING POST', 'food  fish  shells']]) {
    const p = PL[k], m = M(p.x, 1.3, p.z, 0, p.ry, 0); S.merge(stallBatch(k, col), m);
    const s = signMesh(label, 4.2, 1.0, col, '#ffffff', sub); s.position.set(p.x + Math.sin(p.ry) * 2.75, 4.55, p.z + Math.cos(p.ry) * 2.75); s.rotation.y = p.ry; scene.add(s);
    const fx = Math.sin(p.ry), fz = Math.cos(p.ry); circle(p.x + fx * 0.4 - fz * 1.3, p.z + fz * 0.4 + fx * 1.3, 1.5); circle(p.x + fx * 0.4 + fz * 1.3, p.z + fz * 0.4 - fx * 1.3, 1.5); circle(p.x - fx * 0.8, p.z - fz * 0.8, 1.9);
    W.stalls.push({kind: k, x: p.x + fx * 2.8, z: p.z + fz * 2.8, vx: p.x - fx * 0.15, vz: p.z - fz * 0.15, ry: p.ry});
  }
  // bunting between tall poles
  const poles = [[-17, -22], [17, -22], [-20, -44], [20, -44]]; for (const [x, z] of poles) { S.add(G.cyl8, WOOD3, M(x, 3.6, z, 0, 0, 0, 0.18, 4.8, 0.18)); circle(x, z, 0.3); }
  for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2]]) { const [x0, z0] = poles[a], [x1, z1] = poles[b], n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.9); for (let i = 1; i < n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * 1.1; U.add(new THREE.ConeGeometry(0.3, 0.5, 3), ['#ff5c8a', '#ffc93c', '#2ec4a6', '#4aa3ff', '#ffffff'][i % 5], M(lerp(x0, x1, t), 5.75 - sag, lerp(z0, z1, t), Math.PI, Math.atan2(x1 - x0, z1 - z0), 0, 1, 1, 0.15)); } }
  for (const [x, z] of [[-7, -20.5], [7, -20.5]]) { S.add(G.box, WOOD, M(x, 1.75, z, 0, 0, 0, 2.2, 0.1, 0.6)); for (const s of [-1, 1]) S.add(G.box, WOOD3, M(x + s * 0.9, 1.52, z, 0, 0, 0, 0.1, 0.45, 0.5)); circle(x, z, 0.9); }

  // ---- your camp ----
  { const {x, z} = PL.bench; S.add(G.box, WOOD, M(x, 2.2, z, 0, 0, 0, 2.8, 0.14, 1.2)); for (const [a, b] of [[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.45], [1.2, 0.45]]) S.add(G.box, WOOD3, M(x + a, 1.72, z + b, 0, 0, 0, 0.14, 0.85, 0.14)); S.add(G.box, WOOD3, M(x, 1.6, z, 0, 0, 0, 2.5, 0.08, 1.0));
    S.add(G.box, '#e2483d', M(x - 0.8, 2.42, z - 0.2, 0, 0.3, 0, 0.7, 0.3, 0.36)); S.add(G.box, '#6f7880', M(x + 0.5, 2.36, z + 0.1, 0, -0.5, 0, 0.14, 0.14, 0.4)); S.add(G.cyl8, WOOD3, M(x + 0.5, 2.3, z - 0.2, Math.PI / 2, -0.5, 0, 0.05, 0.6, 0.05)); S.add(G.box, '#aeb6bd', M(x + 1.0, 2.3, z - 0.3, 0, 0.8, 0, 0.7, 0.03, 0.16));
    S.add(G.box, WOOD2, M(x, 3.0, z - 0.62, 0, 0, 0, 2.8, 1.4, 0.08)); for (const s of [-1, 1]) S.add(G.box, WOOD3, M(x + s * 1.3, 2.5, z - 0.62, 0, 0, 0, 0.12, 2.4, 0.12));
    for (let i = 0; i < 4; i++) S.add(G.box, i % 2 ? WOOD : WOOD2, M(x + 2.4, 2.0, z - 0.3 + i * 0.07, 0, 0, 0.28 - i * 0.03, 0.2, 2.6, 0.06));
    circle(x, z, 1.7); }
  { const x = -38.5, z = -21, y = 1.3; U.add(prism(3.4, 2.2, 4.2), '#ff8a3d', M(x, y, z, 0, 0.5, 0)); U.add(prism(3.5, 0.3, 4.3), '#fff4dc', M(x, y + 2.0, z, 0, 0.5, 0, 0.22, 1, 1)); S.add(G.box, '#3a2a20', M(x + Math.cos(0.5) * 1.71, y + 0.7, z - Math.sin(0.5) * 1.71, 0, 0.5, 0, 0.02, 1.4, 1.1)); circle(x, z, 2.3); }
  { const {x, z} = PL.hammock; for (const s of [-1, 1]) { S.add(G.cyl8, WOOD3, M(x + s * 1.9, 2.2, z, 0, 0, s * -0.16, 0.2, 2.2, 0.2)); circle(x + s * 1.9, z, 0.3); } for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5; U.add(G.box, i % 2 ? '#ff5c8a' : '#fff4dc', M(x + t * 3.1, 2.15 + t * t * 2.2, z, 0, 0, t * 0.9, 0.42, 0.05, 1.0)); } }
  { const x = -34, z = -19.4; for (let i = 0; i < 7; i++) rocks.add(dod, '#8f897e', M(x + Math.sin(i * 0.9) * 0.7, 1.42, z + Math.cos(i * 0.9) * 0.7, i, i, 0, 0.4)); for (let i = 0; i < 3; i++) S.add(G.cyl8, '#6b4a2a', M(x, 1.5, z, 0.9, i * 2.1, 0, 0.14, 1.0, 0.14)); W.fire = {x, z}; circle(x, z, 0.9); }
  { const sgn = signMesh('MY CAMP', 2.2, 0.6, '#2ec4a6', '#ffffff'); sgn.position.set(-27, 3.1, -19); sgn.rotation.y = -0.3; scene.add(sgn); S.add(G.cyl8, WOOD3, M(-27, 2.0, -19.05, 0, 0, 0, 0.12, 1.6, 0.12)); circle(-27, -19, 0.3); }

  // ---- towels and umbrellas where visitors sit ----
  const centers = [[-66, 14], [-40, 12], [-30, 24], [-8, 10], [6, 22], [18, 9], [50, 20], [56, 7], [-74, 24], [80, 20]], bad = (x, z) => (x > 24 && x < 45 && z < 13) || dist(x, z, -20, 17) < 5 || (Math.abs(x + 52) < 5 && Math.abs(z - 13) < 6) || (Math.abs(x - 69) < 6 && z > 20) || W.cols.some(c => dist(x, z, c.x, c.z) < c.r + 1.6);
  let guard = 0; while (W.spots.length < 44 && guard++ < 4000) {
    const c = centers[guard % centers.length], a = r() * TAU, d = Math.sqrt(r()) * 12, x = clamp(c[0] + Math.sin(a) * d * 1.3, -84, 84), z = clamp(c[1] + Math.cos(a) * d * 0.8, 1.5, 31);
    if (bad(x, z) || W.spots.some(s => dist(x, z, s.x, s.z) < 4.6)) continue;
    const ry = (r() - 0.5) * 0.7, col = ['#ff5c8a', '#2ec4a6', '#ffc93c', '#4aa3ff', '#ff8a3d', '#a06bff', '#e2483d', '#19b3c9'][W.spots.length % 8], y = terrainY(x, z), umb = r() < 0.62;
    U.add(G.box, col, M(x, y + 0.03, z, 0, ry, 0, 1.1, 0.04, 2.1)); for (let i = 0; i < 3; i++) U.add(G.box, WHITE, M(x, y + 0.035, z, 0, ry, 0).multiply(M(0, 0, (i - 1) * 0.6, 0, 0, 0, 1.1, 0.04, 0.16)));
    if (umb) { const ux = x - 0.9, uz = z - 0.6; S.add(G.cyl8, WHITE, M(ux, y + 1.2, uz, 0.1, 0, 0.08, 0.07, 2.5, 0.07)); const col2 = ['#ffffff', '#fff4dc', '#ffc93c'][W.spots.length % 3]; for (let k = 0; k < 8; k++) U.add(new THREE.ConeGeometry(1.5, 0.55, 1, 1, true, k / 8 * TAU, TAU / 8), k % 2 ? col2 : col, M(ux + 0.1, y + 2.5, uz + 0.12, 0.1, 0, 0.08)); S.add(G.sph8, WHITE, M(ux + 0.12, y + 2.8, uz + 0.15, 0, 0, 0, 0.14)); }
    if (r() < 0.4) { S.add(G.box, ['#ff8a3d', '#4aa3ff', '#31c46b'][W.spots.length % 3], M(x + 0.9, y + 0.2, z - 0.6, 0, r(), 0, 0.5, 0.4, 0.3)); }
    W.spots.push({x, z, ry, umb});
  }

  // ---- palm grove you can chop ----
  for (let gx = -90; gx <= -46; gx += 8.6) for (let gz = -68; gz <= -18; gz += 8.2) { const x = gx + (r() - 0.5) * 4.6, z = gz + (r() - 0.5) * 4.6; if (dist(x, z, PL.camp.x, PL.camp.z) < 11 || segD(x, z, -34, -13.2, -44, -22) < 3.5 || segD(x, z, -44, -22, -58, -30) < 3.5) continue; W.trees.push({x, z}); }

  // ---- for-sale signs ----
  W.plotSigns = {};
  for (const [k, t, sub, dx, dz] of [['shop', 'SHOP PLOT', 'build your beach shop', -7.4, 1], ['house', 'HOUSE PLOT', 'build your home', -6.5, 4]]) { const p = PL[k], x = p.x + dx, z = p.z + dz, y = groundY(x, z), g = new THREE.Group(); const s = signMesh(t, 2.6, 0.9, '#fff4dc', '#4a2c1a', sub); s.position.set(0, 2.1, 0.07); const post = new THREE.Mesh(G.cyl8, matOf(WOOD3)); post.scale.set(0.14, 2.6, 0.14); post.position.y = 1.2; const back = new THREE.Mesh(G.box, matOf(WOOD)); back.scale.set(2.8, 1.1, 0.1); back.position.y = 2.1; g.add(s, post, back); g.position.set(x, y, z); g.rotation.y = 0.25; scene.add(g); W.plotSigns[k] = g; circle(x, z, 0.3); }

  // ---- boats and buoys ----
  W.boats = [];
  for (const [x, z, c] of [[-60, 130, '#ff5c8a'], [40, 170, '#ffc93c'], [120, 120, '#4aa3ff']]) { const b = new Batch(); b.add(G.sph, WHITE, M(0, 0.3, 0, 0, 0, 0, 3, 1.6, 9)); b.add(G.box, c, M(0, 0.95, 0, 0, 0, 0, 2.7, 0.3, 8)); b.add(G.cyl8, WOOD3, M(0, 6, 0.5, 0, 0, 0, 0.2, 11, 0.2)); b.add(new THREE.ConeGeometry(3.6, 9, 3), WHITE, M(0, 6.5, -1.4, 0, 0, 0, 0.08, 1, 1)); b.add(new THREE.ConeGeometry(2.6, 7, 3), c, M(0, 5.5, 3, 0, Math.PI, 0, 0.08, 1, 1)); const m = b.mesh(MAT.two, false); m.position.set(x, 0, z); m.userData = {x, v: 0.6 + r() * 0.6, ph: r() * 6}; scene.add(m); W.boats.push(m); }
  for (let i = 0; i < 7; i++) { const x = -78 + i * 26, m = new THREE.Mesh(G.sph8, matOf(i % 2 ? '#ff5c5c' : '#ffffff')); m.scale.setScalar(0.9); m.position.set(x, 0.1, 64); m.userData = {ph: i}; scene.add(m); W.boats.push(m); }

  // ---- build the merged meshes ----
  scene.add(S.mesh(MAT.vc), U.mesh(MAT.two), rocks.mesh(MAT.flat));
  scene.add(new THREE.Mesh(bulbs.geo(), lampMat));
  const poolMat = new THREE.MeshBasicMaterial({color: '#ffd89a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, map: canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); })});
  const poolMesh = new THREE.Mesh(pools.geo(), poolMat); poolMesh.renderOrder = 1; scene.add(poolMesh);
  const glowTex = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.3, 'rgba(255,210,130,.5)'); g.addColorStop(1, 'rgba(255,200,100,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(W.lamps.flatMap(l => [l.x, l.y, l.z]), 3)), new THREE.PointsMaterial({map: glowTex, size: 7, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); scene.add(halo);
  // campfire flames and lighthouse beam
  const flames = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(G.cone6, new THREE.MeshBasicMaterial({color: ['#ff7a1a', '#ffb02e', '#ffe14d'][i]})); m.position.set(W.fire.x + (i - 1) * 0.12, 1.75 - i * 0.03, W.fire.z + (i % 2) * 0.1); scene.add(m); flames.push(m); }
  const firePool = new THREE.Mesh(G.disc, new THREE.MeshBasicMaterial({color: '#ff9a4a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, map: poolMat.map})); firePool.rotation.x = -Math.PI / 2; firePool.scale.setScalar(11); firePool.position.set(W.fire.x, 1.36, W.fire.z); scene.add(firePool);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 120, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, -60), new THREE.MeshBasicMaterial({color: '#fff2c4', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false})); beam.position.set(W.light.x, W.light.y, W.light.z); scene.add(beam);

  // ---- seagulls ----
  const gulls = [], wingG = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.22, 1.5, 0, -0.05, 0, 0, 0.3, 1.5, 0, -0.05, 1.5, 0, 0.12, 0, 0, 0.3], 3)); wingG.computeVertexNormals();
  const gullMat = new THREE.MeshBasicMaterial({color: '#ffffff', side: THREE.DoubleSide});
  for (let i = 0; i < (Q.low ? 4 : 8); i++) { const g = new THREE.Group(), body = new THREE.Mesh(G.sph8, gullMat); body.scale.set(0.3, 0.26, 0.9); const a = new THREE.Mesh(wingG, gullMat), b = new THREE.Mesh(wingG, gullMat); b.scale.x = -1; g.add(body, a, b); g.userData = {a, b, cx: -70 + r() * 150, cz: 10 + r() * 50, rad: 10 + r() * 22, h: 11 + r() * 12, sp: (0.25 + r() * 0.25) * (i % 2 ? 1 : -1), ph: r() * 9}; scene.add(g); gulls.push(g); }

  // ---- collisions ----
  W.collide = (p, rad) => {
    for (const c of W.cols) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
    for (const b of W.boxes) { if (b.off) continue; const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d < rad && d > 1e-4) { p.x = cx + dx / d * rad; p.z = cz + dz / d * rad; }
      else if (d <= 1e-4) { const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bo = b.z1 - p.z, m = Math.min(l, rr, t, bo); if (m === l) p.x = b.x0 - rad; else if (m === rr) p.x = b.x1 + rad; else if (m === t) p.z = b.z0 - rad; else p.z = b.z1 + rad; } }
  };
  W.addBox = box; W.addCircle = (x, z, rad) => { const c = {x, z, r: rad}; W.cols.push(c); return c; };
  W.removeCircle = c => { const i = W.cols.indexOf(c); if (i >= 0) W.cols.splice(i, 1); };

  // ---- time of day ----
  const cA = new THREE.Color(), sd = new THREE.Vector3();
  W.night = 0;
  W.setTime = (t, time) => {
    let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    skyU.top.value.copy(a[1]).lerp(b[1], k); skyU.hor.value.copy(a[2]).lerp(b[2], k); cA.copy(a[3]).lerp(b[3], k);
    const inten = lerp(a[4], b[4], k), night = lerp(a[7], b[7], k); W.night = night; skyU.night.value = smooth(0.4, 0.95, night); skyU.time.value = time;
    const moon = t >= 0.82 && t < 0.985;
    if (moon) sd.copy(skyU.moonD.value); else { const tt = t >= 0.985 ? 0 : t, an = Math.PI * clamp(tt / 0.8, 0, 1); sd.set(Math.cos(an) * 0.8, Math.sin(an) * 0.8 + 0.18, lerp(0.38, 0.85, smooth(0.5, 0.8, tt))).normalize(); skyU.sunD.value.copy(sd); }
    if (moon) skyU.sunD.value.set(0, -1, 0);
    skyU.sunC.value.copy(cA); sun.color.copy(cA); sun.intensity = inten;
    hemi.intensity = lerp(a[5], b[5], k); hemi.color.copy(skyU.hor.value).lerp(skyU.top.value, 0.35).lerp(cA.set('#93a6ee'), night * 0.8); hemi.groundColor.set('#e9c98a').lerp(cA.set('#5b66a6'), night);
    fill.intensity = lerp(0.72, 0.5, night); fill.color.copy(skyU.hor.value).lerp(cA.set('#ffffff'), 0.5);
    scene.fog.color.copy(a[6]).lerp(b[6], k); seaU.fogC.value.copy(scene.fog.color); seaU.sunC.value.copy(skyU.sunC.value).multiplyScalar(moon ? 0.5 : 1);
    seaU.deep.value.set('#0d6fb8').lerp(cA.set('#0a1f4f'), night * 0.85); seaU.shal.value.set('#4fd8d2').lerp(cA.set('#27508f'), night * 0.8);
    seaU.sunD.value.copy(moon ? skyU.moonD.value : sd); seaU.dayF.value = 1 - night;
    cloudMat.color.copy(skyU.hor.value).lerp(cA.set('#ffffff'), 0.55 * (1 - night)).multiplyScalar(1 - night * 0.45);
    const on = smooth(0.25, 0.6, night); lampMat.color.set('#cfc8b6').lerp(cA.set('#fff0b8'), on); glowMat.color.set('#6f8fa8').lerp(cA.set('#ffd27a'), on);
    poolMat.opacity = on * 0.5; halo.material.opacity = on * 0.85; firePool.material.opacity = 0.15 + on * 0.5; beam.material.opacity = on * 0.16;
    W.sunDir = sd; W.lampsOn = on > 0.5;
  };
  W.update = (dt, time, cam, focus) => {
    sky.position.copy(cam.position); seaU.time.value = time;
    sun.target.position.set(focus.x, 0, focus.z); sun.position.set(focus.x + W.sunDir.x * 90, W.sunDir.y * 90, focus.z + W.sunDir.z * 90);
    for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 420) c.position.x = -420; }
    for (const b of W.boats) { const u = b.userData; b.position.y = Math.sin(time * 1.1 + u.ph) * 0.18 + (u.v ? 0 : 0.05); if (u.v) { b.position.x = u.x + Math.sin(time * 0.02 * u.v + u.ph) * 60; b.rotation.z = Math.sin(time * 0.9 + u.ph) * 0.04; b.rotation.y = Math.cos(time * 0.02 * u.v + u.ph) > 0 ? Math.PI / 2 : -Math.PI / 2; } }
    flames.forEach((m, i) => { const s = 0.5 + Math.sin(time * (11 + i * 3) + i) * 0.12; m.scale.set(0.5 - i * 0.12, s * (1.2 - i * 0.2), 0.5 - i * 0.12); });
    beam.rotation.y = time * 0.5;
    for (const g of gulls) { const u = g.userData, a = time * u.sp + u.ph; g.position.set(u.cx + Math.sin(a) * u.rad, u.h + Math.sin(a * 2.3) * 1.5, u.cz + Math.cos(a) * u.rad); g.rotation.y = a + (u.sp > 0 ? Math.PI / 2 : -Math.PI / 2); g.rotation.z = u.sp > 0 ? -0.25 : 0.25; const f = Math.sin(time * 6 + u.ph) * 0.55 * (Math.sin(time * 0.5 + u.ph) > 0.2 ? 1 : 0.15); u.a.rotation.z = f; u.b.rotation.z = -f; }
  };
  return W;
}
