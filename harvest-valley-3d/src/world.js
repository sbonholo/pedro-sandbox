// The land: heights, roads, river, ground painting, water, sky, sun, weather light.
import * as THREE from 'three';
import { fbm, vnoise, clamp, lerp, smooth } from './util.js';
import { grassTex, dirtTex, rockTex, waterNormal } from './textures.js';

export const SIZE = 640, HALF = 320, CELLS = 320, STEP = SIZE / CELLS, WL = -1.7, SPN = 1280;
export const LANDS = [
  { id: 'home', name: 'Home farm', x0: -36, x1: 36, z0: -38, z1: 20, price: 0, level: 1 },
  { id: 'north', name: 'North meadow', x0: -36, x1: 36, z0: -94, z1: -38, price: 4000, level: 3 },
  { id: 'east', name: 'Pond pasture', x0: 36, x1: 86, z0: -50, z1: 20, price: 7500, level: 4 },
  { id: 'west', name: 'Windmill hill', x0: -88, x1: -36, z0: -70, z1: 20, price: 12000, level: 6 },
  { id: 'south', name: 'Old orchard', x0: -56, x1: 56, z0: 38, z1: 90, price: 19000, level: 8 },
  { id: 'river', name: 'Riverside', x0: 58, x1: 100, z0: 42, z1: 100, price: 30000, level: 10 },
  { id: 'far', name: 'High meadow', x0: -50, x1: 50, z0: -166, z1: -100, price: 48000, level: 12 },
  { id: 'plains', name: 'Golden plains', x0: -178, x1: -94, z0: -78, z1: 6, price: 80000, level: 14 }
];
export const TOWN = { x0: 170, x1: 270, z0: -36, z1: 86, y: 1.1, x: 216, z: 27 };
// far places you can deliver to: x, z, which way the house faces
export const PLACES = [{ id: 'lodge', name: 'Lakeside lodge', x: -168, z: 96, r: 2.2 }, { id: 'cabin', name: 'Pine ridge cabin', x: 22, z: -226, r: .3 }, { id: 'ranch', name: 'Red gate ranch', x: 206, z: 196, r: 3.4 }];
export const landAt = (x, z) => LANDS.find(l => x >= l.x0 && x < l.x1 && z >= l.z0 && z < l.z1);
const rectD = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
export const riverX = z => 130 + 17 * Math.sin(z / 58 + 2.2) + 6 * Math.sin(z / 23);
export const roadZ = x => 28 + 10 * Math.sin(x / 50 + 1.4) * smooth(60, 120, Math.abs(x)) * (1 - smooth(120, 162, x)) - smooth(140, 165, x);
export const POND = { x: 62, z: -20, r: 12 }, LAKE = { x: -206, z: 92, r: 24 }, BRIDGE = { x: 0, z: 0, y: .9, a: 0 };
// extra trails, as chains of points
export const TRAILS = [
  [[0, 28], [0, 8], [3, -8], [12, -15]], [[3, -8], [-2, -34], [6, -62], [-4, -97], [8, -140], [30, -190], [23, -214]],
  [[-2, -34], [-30, -40], [-54, -44]], [[20, 28], [40, 14], [51, 4], [80, 2]], [[-20, 28], [-14, 52], [4, 74], [-8, 112], [-52, 156], [-60, 230]],
  [[-108, 24], [-118, 2], [-138, -30], [-150, -90], [-210, -150]], [[-128, 24], [-152, 56], [-160, 86]], [[66, 28], [76, 62], [84, 98]],
  [[216, 38], [216, 70]], [[180, -10], [256, -10]], [[202.5, 27], [202.5, -10]], [[231, 27], [231, -10]], [[216, 58], [200, 66]], [[216, 62], [234, 74]], [[256, -10], [276, 40], [262, 120], [222, 160], [211, 182]], [[244, 27], [244, 40]], [[192, 27], [192, 40]]
];
const segs = []; for (const t of TRAILS) for (let i = 0; i < t.length - 1; i++) segs.push([...t[i], ...t[i + 1]]);
function trailD(x, z) { let m = 1e9; for (const [a, b, c, d] of segs) { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)), q = (x - a - dx * t) ** 2 + (z - b - dz * t) ** 2; if (q < m) m = q; } return Math.sqrt(m); }
export const riverD = (x, z) => { const s = (riverX(z + 1) - riverX(z - 1)) / 2; return Math.abs(x - riverX(z)) / Math.hypot(1, s); };
export const roadD = (x, z) => Math.abs(z - roadZ(x));
export { trailD };

function base(x, z) {
  let near = 1e9; for (const l of LANDS) near = Math.min(near, rectD(x, z, l.x0 + 3, l.x1 - 3, l.z0 + 3, l.z1 - 3)); near = Math.min(near, rectD(x, z, TOWN.x0, TOWN.x1, TOWN.z0, TOWN.z1)); const w = lerp(.1, 1, smooth(4, 70, near)), r = Math.max(Math.hypot(x, z), Math.max(Math.abs(x), Math.abs(z)) * 1.12);
  let h = (fbm(x / 82 + 21, z / 82 + 33, 4) - .46) * 27 * w + (fbm(x / 22 + 7, z / 22, 2) - .5) * 1.6 * w;
  h += smooth(215, 420, r) * (fbm(x / 160 + 12, z / 160 + 17, 3)) * 36 * smooth(10, 90, near);
  const m = smooth(390, 800, r); if (m > 0) { const q = 1 - Math.abs(fbm(x / 210 + 4, z / 210 + 13, 5) * 2 - 1); h += m * q * q * 240; }
  h += 5.5 * Math.exp(-((x + 62) ** 2 + (z + 48) ** 2) / 280); // windmill hill
  return h;
}
const placeY = PLACES.map(p => Math.max(1, base(p.x, p.z)));
export function landHeight(x, z) {
  let h = base(x, z);
  const rd = roadD(x, z); if (rd < 17 && Math.abs(x) < 380) { const rz = roadZ(x), dr = riverD(x, rz); h = lerp(lerp(.55, base(x, rz) * .92, smooth(15, 62, dr)), h, smooth(3.4, dr < 40 ? 17 : 12, rd)); }
  const td = rectD(x, z, TOWN.x0, TOWN.x1, TOWN.z0, TOWN.z1); if (td < 26) h = lerp(TOWN.y, h, smooth(0, 26, td));
  PLACES.forEach((p, i) => { const q = Math.hypot(x - p.x, z - p.z); if (q < 24) h = lerp(placeY[i], h, smooth(9, 24, q)); });
  const lk = Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.15) + (vnoise(x / 9, z / 9) - .5) * 5; if (lk < 46) { h = lerp(Math.max(-.9, h * .3), h, smooth(LAKE.r + 4, 46, lk)); h = lerp(-4.2, h, smooth(10, LAKE.r + 5, lk)); }
  const d = riverD(x, z); if (d < 24) { h = lerp(Math.max(h, .25), h, smooth(12, 24, d)); h = lerp(-3.7, h, smooth(2.5, 11.5, d)); }
  const p = Math.hypot((x - POND.x) * .9, z - POND.z) + (vnoise(x / 6, z / 6) - .5) * 2.4; if (p < 22) h = lerp(-3.1, h, smooth(4, POND.r + 5, p));
  return h;
}
const N1 = CELLS + 1, H = new Float32Array(N1 * N1);
for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) H[j * N1 + i] = landHeight(i * STEP - HALF, j * STEP - HALF);
export function height(x, z) {
  const u = clamp((x + HALF) / STEP, 0, CELLS - .001), v = clamp((z + HALF) / STEP, 0, CELLS - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N1 + i;
  return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + N1] - H[k]) * b : H[k + N1 + 1] + (H[k + N1] - H[k + N1 + 1]) * (1 - a) + (H[k + 1] - H[k + N1 + 1]) * (1 - b);
}
export function normalAt(x, z, o = new THREE.Vector3()) { return o.set(height(x - 1, z) - height(x + 1, z), 2, height(x, z - 1) - height(x, z + 1)).normalize(); }
BRIDGE.z = 27; for (let i = 0; i < 6; i++) { BRIDGE.x = riverX(BRIDGE.z); BRIDGE.z = roadZ(BRIDGE.x); }
BRIDGE.a = Math.atan2(roadZ(BRIDGE.x + 2) - roadZ(BRIDGE.x - 2), 4); BRIDGE.y = Math.max(landHeight(BRIDGE.x - 13, roadZ(BRIDGE.x - 13)), landHeight(BRIDGE.x + 13, roadZ(BRIDGE.x + 13)), .6) + .15;
export function onBridge(x, z) { const c = Math.cos(BRIDGE.a), s = Math.sin(BRIDGE.a), dx = x - BRIDGE.x, dz = z - BRIDGE.z, u = dx * c + dz * s, v = -dx * s + dz * c; return Math.abs(u) < 13.5 && Math.abs(v) < 2.3 ? { u, v } : null; }
export const walkY = (x, z) => { const b = onBridge(x, z), h = height(x, z); return b ? Math.max(h, BRIDGE.y + .35 * (1 - (b.u / 13.5) ** 2)) : h; };

/* ---------- ground painting: r road, g bare soil, b sand, a dark contact shade ---------- */
export const splat = new Uint8Array(SPN * SPN * 4), splatBase = new Uint8Array(SPN * SPN * 4);
const SK = SIZE / SPN;
for (let j = 0; j < SPN; j++) for (let i = 0; i < SPN; i++) {
  const x = (i + .5) * SK - HALF, z = (j + .5) * SK - HALF, k = (j * SPN + i) * 4, rd = roadD(x, z), wob = (vnoise(x / 2.6, z / 2.6) - .5) * 1.1;
  let r = rd < 6 ? 1 - smooth(1.9, 3.3, rd + wob) : 0; const strip = rd < 1 ? smooth(.1, .55, rd + wob * .5) * .45 + .55 : 1; r *= strip;
  if (Math.abs(x) < 300) { const t = trailD(x, z); if (t < 4) r = Math.max(r, (1 - smooth(.7, 1.9, t + wob)) * .92); }
  const h = H[Math.min(CELLS, Math.round((z + HALF) / STEP)) * N1 + Math.min(CELLS, Math.round((x + HALF) / STEP))];
  let b = 0; if (h < .6) b = 1 - smooth(WL + .1, WL + 1.35, height(x, z) + wob * .5);
  splatBase[k] = r * 255; splatBase[k + 2] = b * 255;
}
splat.set(splatBase);
export const splatTex = new THREE.DataTexture(splat, SPN, SPN); splatTex.magFilter = splatTex.minFilter = THREE.LinearFilter; splatTex.needsUpdate = true;
let dirtySplat = false;
export function flushSplat() { if (dirtySplat) { splatTex.needsUpdate = true; dirtySplat = false; } }
export function resetSplat() { splat.set(splatBase); dirtySplat = true; }
// paint a soft rotated rectangle: channel 1 = bare soil, 3 = contact shade
export function paint(x, z, w, d, rot, ch, val, soft = .6) {
  const R = Math.hypot(w, d) / 2 + soft + 1, c = Math.cos(rot), s = Math.sin(rot), i0 = Math.max(0, (x - R + HALF) / SK | 0), i1 = Math.min(SPN - 1, (x + R + HALF) / SK | 0), j0 = Math.max(0, (z - R + HALF) / SK | 0), j1 = Math.min(SPN - 1, (z + R + HALF) / SK | 0);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = (i + .5) * SK - HALF - x, pz = (j + .5) * SK - HALF - z, u = Math.abs(px * c - pz * s) - w / 2, v = Math.abs(px * s + pz * c) - d / 2, q = Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0), a = 1 - smooth(-soft * .3, soft, q); const k = (j * SPN + i) * 4 + ch; if (a > 0) splat[k] = Math.max(splat[k], a * val * 255); }
  dirtySplat = true;
}
export const splatAt = (x, z, c) => { const i = clamp((x + HALF) / SK, 0, SPN - 1) | 0, j = clamp((z + HALF) / SK, 0, SPN - 1) | 0; return splat[(j * SPN + i) * 4 + c] / 255; };

const hh = new Uint16Array(N1 * N1); for (let i = 0; i < hh.length; i++) hh[i] = THREE.DataUtils.toHalfFloat(H[i]);
export const heightTex = new THREE.DataTexture(hh, N1, N1, THREE.RedFormat, THREE.HalfFloatType); heightTex.magFilter = heightTex.minFilter = THREE.LinearFilter; heightTex.needsUpdate = true;

/* ---------- shared shader values ---------- */
export const U = { uTime: { value: 0 }, uWind: { value: .5 }, uPl: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uSee: { value: new THREE.Vector3() }, uSplat: { value: splatTex }, uHeight: { value: heightTex }, uCloudAmt: { value: .3 }, uWet: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uNoise: { value: null }, uFocus: { value: new THREE.Vector2() } };
export const GLSL_V = `
uniform float uTime, uWind, uCloudAmt, uWet; uniform vec3 uPl, uCam, uSunDir, uSunCol; uniform sampler2D uNoise;
float cloudShade(vec3 w) { vec2 p = (w.xz + uSunDir.xz / max(uSunDir.y, .25) * w.y) * .0042 + uTime * vec2(.0016, .0009); float n = texture2D(uNoise, p).x * .65 + texture2D(uNoise, p * 2.7 + .3).x * .35; return 1. - .55 * uCloudAmt * smoothstep(.46, .62, n); }
vec3 macro(vec2 p) { float a = texture2D(uNoise, p * .011).x, b = texture2D(uNoise, p * .037 + .4).x, c = texture2D(uNoise, p * .0041 + .7).x; vec3 t = mix(vec3(.90, .98, .74), vec3(1.24, 1.14, .88), smoothstep(.32, .68, a)); t = mix(t, vec3(1.58, 1.26, .70), smoothstep(.5, .72, b * .5 + c * .5) * .62); return t * (.9 + .2 * b); }`;
export const GLSL = GLSL_V + `
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
uniform vec3 uSee; void seeThrough(vec3 w, float lo) { vec3 ab = uSee - uCam; float t = dot(w - uCam, ab) / dot(ab, ab); if (t > 0. && t < .96) { float f = (1. - smoothstep(.9, 2.7, length(w - uCam - ab * t))) * smoothstep(.96, .86, t); if (f * lo > ign(gl_FragCoord.xy)) discard; } if (distance(w, uCam) < 2.6 && lo > .5) discard; }`;
export function noiseTex() { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = fbm(x / n * 6, y / n * 6, 5, 6), w = fbm(x / n * 24, y / n * 24, 3, 24), i = (y * n + x) * 4; d[i] = clamp((v - .5) * 1.7 + .5) * 255; d[i + 1] = w * 255; d[i + 2] = vnoise(x / n * 64, y / n * 64, 64) * 255; d[i + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
const add = (s, o) => Object.assign(s.uniforms, o);
export function withWorld(s) { add(s, U); if (!s.fragmentShader.includes('cloudShade(')) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + GLSL); }

/* ---------- ground mesh ---------- */
export function buildGround(scene) {
  U.uNoise.value = noiseTex();
  const D = dirtTex(), K = rockTex(), mat = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0 });
  mat.onBeforeCompile = s => {
    withWorld(s); add(s, { tG: { value: grassTex() }, tD: { value: D.map }, tDN: { value: D.normalMap }, tR: { value: K.map } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tG, tD, tDN, tR, uSplat; varying vec3 vWN; float gRough; vec3 gN;')
      .replace('#include <color_fragment>', `
      vec2 p = vW.xz; vec4 sp = texture2D(uSplat, p / ${SIZE}. + .5); if (max(abs(p.x), abs(p.y)) > ${HALF - 1}.) sp = vec4(0.);
      float nz = texture2D(uNoise, p * .13).y - .5; float far = smoothstep(30., 120., distance(vW, uCam));
      vec3 g1 = texture2D(tG, p * .21).rgb, g2 = texture2D(tG, vec2(p.y, -p.x) * .067 + .3).rgb;
      vec3 gr = mix(g1, g2, .35 + .4 * far) * macro(p) * 1.18; gr = mix(gr, gr * vec3(.62, .74, .55), smoothstep(.5, .72, texture2D(uNoise, p * .006 + .2).x) * smoothstep(250., 380., length(p)));
      vec3 dt = texture2D(tD, p * .23).rgb; vec3 dt2 = texture2D(tD, p * .061 + .5).rgb; dt = mix(dt, dt2, .35);
      float road = smoothstep(.32, .62, sp.r + nz * .55), bare = smoothstep(.35, .7, sp.g + nz * .6), sand = smoothstep(.3, .7, sp.b + nz * .4);
      vec3 c = mix(gr, dt * vec3(1.06, .98, .88), road); c = mix(c, dt * vec3(.78, .68, .56), bare * (1. - road)); c = mix(c, dt * vec3(1.18, 1.12, .98), sand);
      float under = smoothstep(${(WL + .25).toFixed(2)}, ${(WL - 1).toFixed(2)}, vW.y); c = mix(c, c * vec3(.5, .52, .42), max(under, .55 * smoothstep(${(WL + .5).toFixed(2)}, ${(WL + .1).toFixed(2)}, vW.y)));
      vec3 rk = texture2D(tR, vec2(p.x + p.y, vW.y) * .07).rgb; float st = smoothstep(.86, .70, vWN.y + nz * .12); c = mix(c, rk, st);
      float sn = smoothstep(62., 86., vW.y + nz * 34. + vWN.y * 16.); c = mix(c, vec3(.86, .9, .97), sn);
      float gy = road + bare + sand; gRough = mix(.96, .42, uWet * clamp(gy, .25, 1.)); c *= mix(1., .66, uWet * clamp(gy, .35, 1.));
      c *= 1. - .62 * sp.a; vec3 tn = texture2D(tDN, p * .23).xyz * 2. - 1.; gN = tn * clamp(gy, .12, 1.) * (1. - far);
      diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(gN.x, 0., gN.y, 0.)).xyz * .9);')
      .replace('#include <opaque_fragment>', 'outgoingLight *= cloudShade(vW);\n#include <opaque_fragment>');
  };
  const group = new THREE.Group(), C = 8, per = CELLS / C;
  for (let cj = 0; cj < C; cj++) for (let ci = 0; ci < C; ci++) {
    const P = [], N = [], I = [], n = per + 3; let k = 0; const nn = new THREE.Vector3();
    for (let j = -1; j <= per + 1; j++) for (let i = -1; i <= per + 1; i++) { const a = clamp(i, 0, per), b = clamp(j, 0, per), gi = ci * per + a, gj = cj * per + b, x = gi * STEP - HALF, z = gj * STEP - HALF, sk = a !== i || b !== j; P.push(x, H[gj * N1 + gi] - (sk ? 3 : 0), z); const L = (u, v) => landHeight(u, v); if (gi === 0 || gj === 0 || gi === CELLS || gj === CELLS) nn.set(L(x - 2, z) - L(x + 2, z), 4, L(x, z - 2) - L(x, z + 2)).normalize(); else nn.set(H[gj * N1 + gi - 1] - H[gj * N1 + gi + 1], 4, H[(gj - 1) * N1 + gi] - H[(gj + 1) * N1 + gi]).normalize(); N.push(nn.x, nn.y, nn.z); k++; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m);
  }
  { // far hills and mountains
    const E = 1280, S = 32, M = E * 2 / S + 1, P = [], N = [], I = [], nn = new THREE.Vector3();
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = i * S - E, z = j * S - E, inn = Math.max(Math.abs(x), Math.abs(z)) < HALF; const h = landHeight(x, z); P.push(x, inn ? h - 6 : h, z); nn.set(landHeight(x - 16, z) - landHeight(x + 16, z), 32, landHeight(x, z - 16) - landHeight(x, z + 16)).normalize(); N.push(nn.x, nn.y, nn.z); }
    for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) { const x = i * S - E, z = j * S - E; if (x >= -HALF && x < HALF && z >= -HALF && z < HALF) continue; const a = j * M + i; I.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; group.add(m);
  }
  scene.add(group); return group;
}

/* ---------- water ---------- */
export function buildWater(scene) {
  const uni = { ...U, tN: { value: waterNormal() }, tRef: { value: null }, uRef: { value: 0 }, uRefM: { value: new THREE.Matrix4() }, uSky: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uAmb: { value: 1 }, uRain: { value: 0 }, fogColor: { value: new THREE.Color() }, fogDensity: { value: .002 } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW; varying vec4 vR; uniform mat4 uRefM; void main() { vW = (modelMatrix * vec4(position, 1.)).xyz; vR = uRefM * vec4(vW, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
    fragmentShader: `varying vec3 vW; varying vec4 vR; ${GLSL} uniform sampler2D tN, tRef, uHeight; uniform float uRef, uAmb, uRain, fogDensity; uniform vec3 uSky, uHor, fogColor;
    void main() {
      float h = texture2D(uHeight, (vW.xz / ${SIZE}. + .5) * ${(CELLS / N1).toFixed(6)} + ${(.5 / N1).toFixed(6)}).x, dep = ${WL.toFixed(2)} - h; if (dep < -.05) discard;
      vec2 fl = vec2(.012, .045) * uTime; vec3 n1 = texture2D(tN, vW.xz * .11 + fl).xyz * 2. - 1., n2 = texture2D(tN, vW.zx * .19 - fl * .7).xyz * 2. - 1.;
      vec2 nn = (n1.xy + n2.xy) * .5; nn += (texture2D(tN, vW.xz * 1.1 + uTime * .2).xy - .5) * uRain * .9; vec3 n = normalize(vec3(nn.x * .34, 1., nn.y * .34));
      vec3 v = normalize(uCam - vW); float fr = .035 + .965 * pow(1. - max(dot(n, v), 0.), 5.); fr = clamp(fr * 1.1 + .03, 0., 1.);
      vec3 r = reflect(-v, n); vec3 sky = mix(uHor, uSky, pow(clamp(r.y, 0., 1.), .5));
      if (uRef > .5) { vec2 q = vR.xy / vR.w + nn * .035; vec4 t = texture2D(tRef, clamp(q, .002, .998)); sky = mix(sky, t.rgb, .92); }
      float cs = cloudShade(vW); vec3 lit = uSunCol * max(uSunDir.y, 0.) * .32 * cs + uSky * .5 * uAmb;
      vec3 deep = vec3(.03, .115, .12) * lit * 1.7, shal = vec3(.2, .3, .2) * lit * 1.3; vec3 body = mix(shal, deep, smoothstep(.1, 1.6, dep));
      vec3 c = mix(body, sky, fr); vec3 hv = normalize(uSunDir + v); c += uSunCol * pow(max(dot(n, hv), 0.), 420.) * 3.2 * cs * step(.02, uSunDir.y);
      float foam = smoothstep(.12, .0, dep + (texture2D(uNoise, vW.xz * .5 + fl).x - .42) * .34 + .03 * sin(uTime * 1.3 + vW.x)); c = mix(c, lit * 1.1, foam * .5);
      float a = clamp(smoothstep(-.02, .1, dep) * mix(.62, .97, smoothstep(.0, 1.3, dep)) + fr * .3, 0., 1.);
      float f = 1. - exp(-pow(fogDensity * distance(vW, uCam), 2.)); gl_FragColor = vec4(mix(c, fogColor, f), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const geos = [], P = [], I = []; const n = 160;
  for (let i = 0; i <= n; i++) { const z = -HALF - 60 + i * (SIZE + 120) / n; P.push(riverX(z) - 17, WL, z, riverX(z) + 17, WL, z); if (i < n && Math.abs(z + (SIZE + 120) / n / 2) > HALF - 2) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere();
  const river = new THREE.Mesh(g, mat), pond = new THREE.Mesh(new THREE.PlaneGeometry(SIZE - 4, SIZE - 4).rotateX(-Math.PI / 2).translate(0, WL, 0), mat); river.layers.set(1); pond.layers.set(1); river.renderOrder = pond.renderOrder = 2; scene.add(river, pond);
  const wets = []; for (let z = -HALF + 8; z < HALF - 4; z += 6) for (let x = -HALF + 8; x < HALF - 4; x += 6) if (height(x, z) < WL - .1) wets.push(new THREE.Vector3(x, WL, z));
  // mirror camera for real reflections
  let rt = null; const cam = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), v4 = new THREE.Vector4(), q = new THREE.Vector4(), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  return {
    uni, reflect(renderer, main, size) {
      if (!size) { uni.uRef.value = 0; return; }
      fr.setFromProjectionMatrix(pm.multiplyMatrices(main.projectionMatrix, main.matrixWorldInverse));
      if (!wets.some(p => fr.containsPoint(p) && p.distanceToSquared(main.position) < 19000)) return;
      if (!rt || rt.width !== size) { rt?.dispose(); rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType }); uni.tRef.value = rt.texture; }
      cam.copy(main); cam.layers.set(0); cam.position.y = 2 * WL - main.position.y; const d = new THREE.Vector3(); main.getWorldDirection(d); d.y *= -1; cam.up.set(0, 1, 0); cam.lookAt(d.add(cam.position)); cam.updateMatrixWorld(); cam.projectionMatrix.copy(main.projectionMatrix);
      uni.uRefM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      plane.set(new THREE.Vector3(0, 1, 0), -WL + .02).applyMatrix4(cam.matrixWorldInverse); v4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements;
      q.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(q)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w;
      const sh = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping, old = renderer.getRenderTarget(); renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = sh; renderer.toneMapping = tm; uni.uRef.value = 1;
    }
  };
}

/* ---------- sky, sun and time of day ---------- */
const KEYS = [ // hour, sun colour, sun power, sky light, ground light, power, top of sky, horizon
  [0, '#8fb0ea', 1.0, '#7c98d4', '#465566', 2.7, '#070d22', '#16233f'], [4.6, '#8fb0ea', .95, '#7c98d4', '#465566', 2.7, '#0b1430', '#26365c'], [5.8, '#ff9e62', 2.2, '#a5aed0', '#5a5244', 1.6, '#34508a', '#f2a672'], [7.2, '#ffc88c', 3.2, '#b9ceea', '#66683e', 1.4, '#4a80c4', '#f3d3a8'],
  [9.5, '#ffe6bd', 4.1, '#c6def8', '#6f7640', 1.38, '#3f86d8', '#c9e4f2'], [13, '#fff0d4', 4.0, '#cce2fa', '#747c42', 1.4, '#3880d6', '#c0e0f3'], [16.5, '#ffd99c', 4.2, '#c8d8f0', '#7c7640', 1.5, '#4484cc', '#e2e2d4'], [18.4, '#ffbe7c', 4.3, '#ccc8de', '#80704e', 2.2, '#4468ae', '#fbb877'], [19.5, '#ff9c62', 3.3, '#b8aed2', '#6a5c54', 2.4, '#2c3f7c', '#f58a5e'], [20.6, '#8a9ad0', .5, '#7484bc', '#3a4048', 1.4, '#121c40', '#4c4a70'], [22, '#8fb0ea', 1.0, '#7c98d4', '#465566', 2.7, '#080f26', '#1b2848'], [24, '#8fb0ea', 1.0, '#7c98d4', '#465566', 2.7, '#070d22', '#16233f']
].map(k => k.map((v, i) => typeof v === 'string' ? new THREE.Color(v) : v));
export function buildSky(scene) {
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; scene.add(sun, sun.target, hemi); scene.fog = new THREE.FogExp2('#bcd', .0022);
  const uni = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3() }, uCover: { value: .3 }, uStar: { value: 0 }, uTime: U.uTime, uNoise: U.uNoise, uMoon: { value: new THREE.Vector3() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni, vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 uTop, uHor, uSunC, uSunD, uMoon; uniform float uCover, uStar, uTime; uniform sampler2D uNoise; float h(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
    void main() { vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(uHor, uTop, pow(smoothstep(-.02, .75, y), .62)); float s = max(dot(v, uSunD), 0.);
      c += uSunC * (pow(s, 6.) * .13 + pow(s, 60.) * .22) ; c += uSunC * smoothstep(.9994, .9997, s) * 9. * step(-.05, uSunD.y);
      float m = dot(v, uMoon); c += vec3(.8, .88, 1.) * uStar * (smoothstep(.9991, .9994, m) * 1.6 + pow(max(m, 0.), 300.) * .25);
      vec3 q = floor(v * 190.); float st = step(.9975, h(q)) * uStar * smoothstep(.02, .3, y); c += st * (.4 + .6 * h(q + 3.)) * (.7 + .3 * sin(uTime * 2. + h(q) * 90.));
      if (v.y > .01) { vec2 p = v.xz / (v.y + .12) * .16 + uTime * .0012; float n = texture2D(uNoise, p).x * .55 + texture2D(uNoise, p * 2.3 + .1).x * .28 + texture2D(uNoise, p * 6.1).x * .17; float n2 = texture2D(uNoise, p + uSunD.xz * .025).x * .55 + texture2D(uNoise, p * 2.3 + .1 + uSunD.xz * .04).x * .28 + .08; float k = smoothstep(.62 - uCover * .42, .82 - uCover * .3, n); vec3 lit = mix(uHor * .62 + uTop * .2, uHor * .55 + uSunC * .34, clamp(.55 + (n - n2) * 3.2, 0., 1.)); c = mix(c, lit, k * smoothstep(.01, .16, v.y) * .94); }
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const col = (a, b, t, o) => o.copy(a).lerp(b, t), grey = new THREE.Color(), tmp = new THREE.Color(), S = { sun, hemi, uni, dome, night: 0, warm: 0, dir: new THREE.Vector3() };
  S.update = (hour, w, target, ext, map, camDir) => { // w: {cover, fog, dark, flash}
    let i = 0; while (KEYS[i + 1][0] < hour) i++; const a = KEYS[i], b = KEYS[i + 1], t = (hour - a[0]) / (b[0] - a[0]);
    const day = hour > 5.2 && hour < 20.1, ang = day ? (hour - 5.2) / 14.9 * Math.PI : ((hour + (hour < 12 ? 24 : 0) - 20.1) / 9.1) * Math.PI, el = Math.sin(ang);
    S.dir.set(-Math.cos(ang) * .86, Math.max(.3, el * .95), .42 + .18 * el).normalize(); S.night = smooth(19.6, 21, hour) + 1 - smooth(4.4, 5.8, hour); S.night = clamp(S.night);
    col(a[1], b[1], t, sun.color); const edge = day ? smooth(0, .09, el) : smooth(0, .15, el), clear = 1 - w.dark * (day ? .72 : .4); sun.intensity = lerp(a[2], b[2], t) * (.12 + .88 * edge) * clear;
    col(a[3], b[3], t, hemi.color); col(a[4], b[4], t, hemi.groundColor); hemi.intensity = lerp(a[5], b[5], t) * (1 + w.dark * .18) + w.flash * 4; col(a[6], b[6], t, uni.uTop.value); col(a[7], b[7], t, uni.uHor.value);
    const L = uni.uHor.value.r * .3 + uni.uHor.value.g * .55 + uni.uHor.value.b * .15; grey.setRGB(L * .82, L * .88, L * .95); uni.uHor.value.lerp(grey, w.dark * .8); uni.uTop.value.lerp(tmp.copy(grey).multiplyScalar(.6), w.dark * .85); if (w.flash) uni.uHor.value.addScalar(w.flash);
    uni.uSunC.value.copy(sun.color).multiplyScalar(day ? clear : 0); uni.uSunD.value.set(S.dir.x, day ? el * .95 : -.4, S.dir.z).normalize(); uni.uMoon.value.copy(S.dir); uni.uCover.value = w.cover; uni.uStar.value = S.night * (1 - w.cover * .8);
    scene.fog.color.copy(uni.uHor.value).lerp(uni.uTop.value, .12); scene.fog.density = .00125 + w.fog * .017 + S.night * .0006;
    // keep the shadow area steady on the ground so shadows do not shimmer
    const tx = ext * 2 / map, r = new THREE.Vector3(S.dir.z, 0, -S.dir.x).normalize(), u = new THREE.Vector3().crossVectors(S.dir, r); const px = Math.round(target.dot(r) / tx) * tx, py = Math.round(target.dot(u) / tx) * tx, pd = target.dot(S.dir);
    sun.target.position.set(0, 0, 0).addScaledVector(r, px).addScaledVector(u, py).addScaledVector(S.dir, pd); sun.position.copy(sun.target.position).addScaledVector(S.dir, 90); const c = sun.shadow.camera; if (c.right !== ext) { c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 5; c.far = 190; c.updateProjectionMatrix(); }
    U.uSunDir.value.copy(S.dir); U.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity); U.uCloudAmt.value = (1 - w.dark) * smooth(.05, .35, w.cover) * (1 - S.night);
  };
  return S;
}
