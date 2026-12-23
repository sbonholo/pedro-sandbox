// Grass, flowers, trees, bushes, rocks and crops.
import * as THREE from 'three';
import { Kit, mat } from './kit.js';
import { withWorld, U, GLSL_V, SIZE, HALF, CELLS, height, normalAt, roadD, riverD, trailD, LANDS, POND, WL, splatTex, heightTex, landHeight, BRIDGE } from './world.js';
import { leafTex, flowerTex, barkTex, rockTex } from './textures.js';
import { rng, lerp, clamp, smooth, fbm, vnoise } from './util.js';

const HUV = `((w.xz / ${SIZE}. + .5) * ${(CELLS / (CELLS + 1)).toFixed(6)} + ${(.5 / (CELLS + 1)).toFixed(6)})`;
/* ---------- grass that follows the player ---------- */
export function buildGrass(scene, n, L) {
  const base = new THREE.InstancedBufferGeometry(), P = [], C = [], I = [], r = rng(3); let k = 0;
  for (let b = 0; b < 6; b++) { const a = b * 1.05 + r(), rx = (r() - .5) * .34, rz = (r() - .5) * .34, h = .72 + r() * .5, w = .017 + r() * .01, bend = .12 + r() * .2, cx = Math.cos(a), cz = Math.sin(a);
    for (const [t, ww] of [[0, 1], [.5, .82]]) for (const s of [-1, 1]) { P.push(rx - cz * w * ww * s + cx * bend * t * t, h * t, rz + cx * w * ww * s + cz * bend * t * t); C.push(t, r() * .0 + b / 6, s); }
    P.push(rx + cx * bend, h, rz + cz * bend); C.push(1, b / 6, 0); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); k += 5; }
  base.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); base.setAttribute('info', new THREE.Float32BufferAttribute(C, 3)); base.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); base.setIndex(I);
  const O = new Float32Array(n * 4); for (let i = 0; i < n; i++) { O[i * 4] = r() * L; O[i * 4 + 1] = r() * L; O[i * 4 + 2] = r(); O[i * 4 + 3] = r(); } base.setAttribute('off', new THREE.InstancedBufferAttribute(O, 4)); base.instanceCount = n;
  const m = new THREE.MeshStandardMaterial({ roughness: .72, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    withWorld(s); s.uniforms.uL = { value: L };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 off; attribute vec3 info; varying vec3 vW; varying vec3 vI; varying vec3 vMac; uniform sampler2D uSplat, uHeight; uniform vec2 uFocus; uniform float uL;\n${GLSL_V}`)
      .replace('#include <begin_vertex>', `
      vec3 w = vec3(0.); w.xz = uFocus + mod(off.xy - uFocus + uL * .5, uL) - uL * .5; vec4 sp = texture2D(uSplat, w.xz / ${SIZE}. + .5); w.y = texture2D(uHeight, ${HUV}).x;
      float edge = 1. - smoothstep(uL * .36, uL * .49, distance(w.xz, uFocus)), pa = texture2D(uNoise, w.xz * .021).x, pb = texture2D(uNoise, w.xz * .09).y;
      float keep = step(max(max(sp.r * 1.25, sp.g * 1.7), sp.b) + sp.a * .4, .24 + off.z * .28) * step(${(WL + .32).toFixed(2)}, w.y);
      float ht = (.2 + .3 * smoothstep(.3, .75, pa) + .14 * pb) * (.65 + .7 * off.z) * keep * edge; ht *= step(max(abs(w.x), abs(w.z)), ${HALF - 2}.);
      float a = off.w * 6.283, ca = cos(a), sa = sin(a); vec3 q = position; q.xz = mat2(ca, sa, -sa, ca) * q.xz; q *= vec3(.72 + ht * 1.1, ht, .72 + ht * 1.1) * step(.01, ht);
      float t = info.x, gust = texture2D(uNoise, w.xz * .018 - uTime * vec2(.055, .03) * (.6 + uWind)).x; float bend = (.06 + (gust - .35) * 1.15 * uWind + sin(uTime * 3.1 + off.w * 40. + w.x) * .05 * uWind) * t * t * ht * 1.5; q.xz += vec2(.86, .5) * bend; q.y -= bend * bend * .55;
      vec2 dp = w.xz - uPl.xz; float dd = length(dp); float push = (1. - smoothstep(.15, .95, dd)) * t; q.xz += dp / max(dd, .05) * push * .32; q.y *= 1. - push * .6;
      vec3 transformed = w + q; vW = transformed; vI = vec3(t, off.z, info.y); vMac = macro(w.xz) * (.86 + .5 * smoothstep(.4, .75, gust) * uWind * t);`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(info.z * .22 * cos(off.w * 6.28), 1., info.z * .22 * sin(off.w * 6.28)));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vI; varying vec3 vMac;')
      .replace('#include <color_fragment>', 'vec3 lo = vec3(.12, .165, .045), hi = mix(vec3(.27, .39, .11), vec3(.41, .45, .17), vI.y * vI.y * .8); diffuseColor.rgb = mix(lo, hi, vI.x * .85 + .06) * vMac * (.88 + .24 * vI.z);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= cloudShade(vW); outgoingLight += diffuseColor.rgb * uSunCol * .16 * vI.x * pow(max(dot(normalize(vW - uCam), uSunDir), 0.), 2.);\n#include <opaque_fragment>');
  };
  const g = new THREE.Mesh(base, m); g.frustumCulled = false; g.receiveShadow = true; g.layers.set(1); scene.add(g);
  // flowers use the same trick with small picture cards
  const fg = new THREE.InstancedBufferGeometry(), c = new THREE.PlaneGeometry(.34, .34).translate(0, .17, 0), d = c.clone().rotateY(1.57), pp = [...c.attributes.position.array, ...d.attributes.position.array], uu = [...c.attributes.uv.array, ...d.attributes.uv.array]; fg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uu, 2)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(pp.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); fg.setIndex([...c.index.array, ...[...c.index.array].map(v => v + 4)]);
  const fn = Math.round(n * .16), F = new Float32Array(fn * 4); for (let i = 0; i < fn; i++) { F[i * 4] = r() * L; F[i * 4 + 1] = r() * L; F[i * 4 + 2] = r(); F[i * 4 + 3] = r(); } fg.setAttribute('off', new THREE.InstancedBufferAttribute(F, 4)); fg.instanceCount = fn;
  const fm = new THREE.MeshStandardMaterial({ map: flowerTex(), alphaTest: .4, side: THREE.DoubleSide, roughness: .8 });
  fm.onBeforeCompile = s => { withWorld(s); s.uniforms.uL = { value: L }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 off; varying vec3 vW; uniform sampler2D uSplat, uHeight, uNoise; uniform vec2 uFocus; uniform float uL, uTime, uWind; uniform vec3 uPl;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nfloat kind = floor(texture2D(uNoise, (uFocus + mod(off.xy - uFocus + uL * .5, uL) - uL * .5) * .013).x * 9. + off.w * 1.4); vMapUv = vec2((vMapUv.x + mod(kind, 4.)) * .25, vMapUv.y);')
      .replace('#include <begin_vertex>', `vec3 w = vec3(0.); w.xz = uFocus + mod(off.xy - uFocus + uL * .5, uL) - uL * .5; vec4 sp = texture2D(uSplat, w.xz / ${SIZE}. + .5); w.y = texture2D(uHeight, ${HUV}).x; float edge = 1. - smoothstep(uL * .36, uL * .48, distance(w.xz, uFocus)), n = texture2D(uNoise, w.xz * .03 + .5).x;
      float ht = smoothstep(.56, .64, n + off.z * .12) * edge * step(max(max(sp.r, sp.g), sp.b) + sp.a, .1) * step(${(WL + .6).toFixed(2)}, w.y) * (.75 + .6 * off.z); vec3 q = position * ht; float a = off.w * 6.283; q.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xz; q.x += sin(uTime * 2. + w.x + w.z) * .05 * uWind * uv.y; vec2 dp = w.xz - uPl.xz; q.y *= 1. - .6 * (1. - smoothstep(.2, .7, length(dp))); vec3 transformed = w + q; vW = transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <opaque_fragment>', 'outgoingLight *= cloudShade(vW);\n#include <opaque_fragment>'); };
  const f = new THREE.Mesh(fg, fm); f.frustumCulled = false; f.receiveShadow = true; f.layers.set(1); scene.add(f);
  return { dispose() { scene.remove(g, f); base.dispose(); fg.dispose(); m.dispose(); fm.dispose(); }, set visible(v) { g.visible = f.visible = v; } };
}

/* ---------- trees ---------- */
const KIND = { // height, trunk radius, crown radius x and y, crown centre, cards, card size, bark
  oak: { h: 7.4, r: .34, cx: 3.3, cy: 2.5, c: 5.0, n: 150, s: 1.9, bark: 'bark', limbs: 8 }, birch: { h: 8.6, r: .17, cx: 1.9, cy: 3.1, c: 5.5, n: 120, s: 1.35, bark: 'birch', limbs: 9 },
  apple: { h: 4.0, r: .2, cx: 2.0, cy: 1.45, c: 2.75, n: 100, s: 1.25, bark: 'bark', limbs: 7 }, pine: { h: 9.6, r: .24, n: 0, bark: 'pinebark' }, bush: { h: 1.2, r: 0, cx: .95, cy: .62, c: .58, n: 34, s: .85, bark: 'bark', limbs: 0 }
};
function makeTree(kind, seed) {
  const K = KIND[kind], r = rng(seed), t = new Kit(), lf = new Kit(), lo = new Kit(), lt = new Kit(), bark = K.bark;
  if (kind === 'pine') {
    const lean = (r() - .5) * .12; t.tube(bark, [[0, -.4, 0], [0, .15, 0], [lean * .4, K.h * .5, 0], [lean, K.h * .97, 0]], [K.r * 1.5, K.r, K.r * .6, .03], '#fff', 8); lt.tube(bark, [[0, -.4, 0], [lean, K.h * .9, 0]], [K.r, .05], '#fff', 5);
    const lay = 16; for (let i = 0; i < lay; i++) { const f = i / (lay - 1), y = lerp(1.3, K.h - .5, f), rad = lerp(2.5, .45, Math.pow(f, .85)) * (.9 + r() * .2), n = Math.round(lerp(11, 5, f)), x = lean * y / K.h;
      for (let j = 0; j < n; j++) { const a = (j + r() * .6) / n * 6.283 + i * .7, d = -.24 - (1 - f) * .22 + r() * .1, L = rad * (.85 + r() * .3), W = L * .82, cs = Math.cos(a), sn = Math.sin(a), g = (.66 + .46 * f) * (.85 + r() * .3), dn = [g * .62, g * .62, g * .62], up = [g * 1.1, g * 1.1, g * 1.05];
        const quad = (k, w, l) => { const B = k.buf('leaf'), b = B.p.length / 3; [[0, -.5], [0, .5], [1, .5], [1, -.5]].forEach(([u, v]) => { const px = u * l, pz = v * w; B.p.push(x + cs * px - sn * pz, y + d * px + (u ? 0 : .1) - Math.abs(v) * .12, sn * px + cs * pz); const nx = cs * .55, nz = sn * .55; const m = Math.hypot(nx, .8, nz); B.n.push(nx / m, .8 / m, nz / m); B.u.push(v + .5, u); B.c.push(...(u ? up : dn)); }); B.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
        quad(lf, W, L); if (i % 2 === 0 && j % 2 === 0) quad(lo, W * 1.9, L * 1.1); } }
    for (const [k, n] of [[lf, 3], [lo, 2]]) for (let i = 0; i < n; i++) k.card('leaf', lean, K.h - .15, 0, [Math.cos(i * 1.6), .1, Math.sin(i * 1.6)], .6, 0, [.95, 1, .9], [0, 1, 0]);
  } else {
    const ends = [], fork = K.c - K.cy * .55, lean = [(r() - .5) * .5, (r() - .5) * .5];
    if (K.r) { const top = [lean[0], K.h * .82, lean[1]]; t.tube(bark, [[0, -.5, 0], [0, .02, 0], [lean[0] * .15, fork * .5, lean[1] * .15], [lean[0] * .4, fork, lean[1] * .4], top], [K.r * 1.75, K.r * 1.25, K.r * .92, K.r * .75, .04], '#fff', 10);
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + r(); t.tube(bark, [[Math.cos(a) * K.r * .6, .38, Math.sin(a) * K.r * .6], [Math.cos(a) * K.r * 1.7, .06, Math.sin(a) * K.r * 1.7], [Math.cos(a) * K.r * 3, -.12, Math.sin(a) * K.r * 3]], [K.r * .45, K.r * .36, .02], '#fff', 5); }
      lt.tube(bark, [[0, -.5, 0], [lean[0] * .4, fork, lean[1] * .4], top], [K.r * 1.3, K.r * .8, .05], '#fff', 5);
      for (let i = 0; i < K.limbs; i++) { const a = i / K.limbs * 6.283 + r() * .7, y0 = lerp(fork * .85, K.c + K.cy * .2, i / K.limbs), ex = Math.cos(a) * K.cx * (.55 + r() * .3), ez = Math.sin(a) * K.cx * (.55 + r() * .3), ey = y0 + K.cy * (.35 + r() * .5); t.tube(bark, [[lean[0] * .3, y0, lean[1] * .3], [ex * .45, lerp(y0, ey, .4), ez * .45], [ex, ey, ez]], [K.r * .5, K.r * .32, .025], '#fff', 5); } }
    const n = K.n; for (let i = 0; i < n; i++) { const a = i * 2.39996 + r() * .3, u = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - u * u), dep = i % 4 === 0 ? .5 + r() * .25 : .82 + r() * .2, lump = .84 + .3 * vnoise(Math.cos(a) * q * 2.2 + seed + 5, u * 2.2 + Math.sin(a) * q * 2 + 9);
      const nx = Math.cos(a) * q, nz = Math.sin(a) * q, ny = u, x = nx * K.cx * dep * lump + lean[0] * .4, y = K.c + ny * K.cy * dep * lump * (ny < 0 ? .75 : 1), z = nz * K.cx * dep * lump + lean[1] * .4, ln = [nx, ny * .8 + .45, nz], fr = [nx + (r() - .5) * 1.3, ny * .7 + .35 + (r() - .5), nz + (r() - .5) * 1.3];
      const b = (.5 + .5 * smooth(.45, 1, dep)) * lerp(.62, 1.12, smooth(-1, .8, ny)) * (.86 + r() * .28), w = r(), col = [b * lerp(.94, 1.16, w), b, b * lerp(1, .82, w)];
      lf.card('leaf', x, y, z, fr, K.s * (.8 + r() * .45), a, col, ln); if (i % 3 === 0) lo.card('leaf', x, y, z, fr, K.s * 1.75, a, col, ln); }
    if (kind === 'apple') for (let i = 0; i < 22; i++) { const a = r() * 6.283, u = r() * 1.3 - .75, q = Math.sqrt(1 - u * u * .9); t.ball('gloss', .085, Math.cos(a) * q * K.cx * .93, K.c + u * K.cy * .8, Math.sin(a) * q * K.cx * .93, r() < .3 ? '#c9a22e' : '#c22a1e', { seg: 7, seg2: 5 }); }
    if (kind === 'bush') for (let i = 0; i < 26; i++) { const a = r() * 6.283, u = r() * 1.1 - .2, q = Math.sqrt(1 - u * u); lf.ball('gloss', .05, Math.cos(a) * q * K.cx * .97, K.c + u * K.cy, Math.sin(a) * q * K.cx * .97, '#5a2a86', { seg: 6, seg2: 4 }); }
  }
  return { trunk: t.parts(0), fruit: lf.b.gloss ? lf.geometry('gloss') : null, leaf: lf.geometry('leaf'), leafLo: lo.geometry('leaf'), trunkLo: lt.b[bark] ? lt.geometry(bark) : null, bark };
}
const lmats = {};
export function leafMat(kind) {
  if (lmats[kind]) return lmats[kind];
  const m = new THREE.MeshStandardMaterial({ map: leafTex(kind), alphaTest: .38, side: THREE.DoubleSide, vertexColors: true, roughness: .78 });
  m.onBeforeCompile = s => { withWorld(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime, uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 o = instanceMatrix[3].xyz; vec3 wp = (instanceMatrix * vec4(transformed, 1.)).xyz;
      #else
      vec3 o = modelMatrix[3].xyz; vec3 wp = (modelMatrix * vec4(transformed, 1.)).xyz;
      #endif
      float hh = position.y * .12, sw = sin(uTime * .9 + o.x * .13 + o.z * .1) * .6 + sin(uTime * 2.1 + o.x) * .25; transformed.xz += vec2(.9, .45) * (sw + .4) * hh * hh * uWind * .32; transformed += sin(uTime * vec3(3.1, 2.3, 2.7) + wp.yzx * 2.3) * .045 * (.25 + uWind); vW = wp;`);
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', 'seeThrough(vW, 1.02);').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= cloudShade(vW); { vec3 vd = normalize(vW - uCam); outgoingLight += diffuseColor.rgb * uSunCol * vec3(.2, .19, .06) * (pow(max(dot(vd, uSunDir), 0.), 3.) + .12); }\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'leaf'; return lmats[kind] = m;
}
export function buildTrees(scene, isTaken) {
  const types = [['oak', 11], ['oak', 24], ['birch', 5], ['birch', 9], ['pine', 3], ['pine', 14], ['apple', 7], ['bush', 2]].map(([k, s]) => ({ k, list: [], ...makeTree(k, s) }));
  const r = rng(77), all = [], add = (ti, x, z, s, o = {}) => { const y = height(x, z), n = { t: ti, x, y: y - .05, z, s, a: r() * 6.283, h: KIND[types[ti].k].h * s, rad: ti === 7 ? .55 * s : KIND[types[ti].k].r * 1.5 * s, ...o }; n.m = new THREE.Matrix4().compose(new THREE.Vector3(x, n.y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .06, n.a, (r() - .5) * .06)), new THREE.Vector3(s, s * (.92 + r() * .16), s)); all.push(n); return n; };
  const inLand = (x, z, p) => LANDS.some(l => x > l.x0 - p && x < l.x1 + p && z > l.z0 - p && z < l.z1 + p);
  for (let i = 0; i < 5200 && all.length < 1050; i++) { const x = (r() - .5) * (SIZE - 14), z = (r() - .5) * (SIZE - 14); const f = fbm(x / 46 + 3, z / 46 + 8, 3), near = inLand(x, z, 4); if (near) continue; if (f < .47 - smooth(120, 220, Math.hypot(x, z)) * .12) { if (r() > .035) continue; }
    if (roadD(x, z) < 5.4 || riverD(x, z) < 9.5 || trailD(x, z) < 3.6 || Math.hypot(x - POND.x, z - POND.z) < 15) continue; const y = height(x, z); if (y < -.4 || normalAt(x, z).y < .8) continue; if (all.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 11)) continue;
    const pn = vnoise(x / 60 + 40, z / 60) + (y > 12 ? .25 : 0) + (r() - .5) * .25, ti = pn > .6 ? (r() < .5 ? 4 : 5) : pn < .36 ? (r() < .5 ? 2 : 3) : (r() < .5 ? 0 : 1); add(ti, x, z, .78 + r() * .5); }
  // orchard rows, a few old trees on the farm edges, and berry bushes along the woods
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(6, -47 + i * 7.5, 46 + j * 8, .95 + r() * .2, { apple: 1 });
  for (const [x, z, ti, s] of [[-32, -31, 0, 1.12], [31, -32, 1, 1.05], [-31.5, 14, 2, 1], [33, 13, 3, 1.05], [-12, -31, 6, 1], [-7, -32, 6, .92], [-78, -44, 0, 1.2], [-90, 8, 1, 1.1], [-44, -44, 2, 1], [70, 8, 0, 1.15], [78, -60, 4, 1], [28, -84, 0, 1.1], [-30, -86, 2, 1.1]]) add(ti, x, z, s, ti === 6 ? { apple: 1 } : {});
  for (let i = 0, c = 0; i < 1500 && c < 90; i++) { const x = (r() - .5) * 400, z = (r() - .5) * 400; if (inLand(x, z, 2) || roadD(x, z) < 4.5 || riverD(x, z) < 11 || trailD(x, z) < 2.4 || height(x, z) < -.2 || Math.hypot(x - POND.x, z - POND.z) < 16 || all.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 4)) continue; add(7, x, z, .8 + r() * .55, { bush: 1 }); c++; }
  // simple far woods on the outer hills
  const far = []; for (let i = 0; i < 2600 && far.length < 700; i++) { const a = r() * 6.283, d = 250 + r() * 330, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < HALF + 6 || riverD(x, z) < 14) continue; const y = landHeight(x, z); if (y > 66 || fbm(x / 60 + 3, z / 60 + 8, 2) < .42) continue; const s = 1 + r() * .7; far.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 1.5, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(s, s, s))); }
  const farM = new THREE.InstancedMesh(types[4].leafLo, leafMat('pine'), far.length); far.forEach((m, i) => farM.setMatrixAt(i, m)); farM.computeBoundingSphere(); scene.add(farM);
  const mk = (g, m, cap, sh) => { const q = new THREE.InstancedMesh(g, m, cap); q.count = 0; q.frustumCulled = false; q.castShadow = sh; q.receiveShadow = true; scene.add(q); return q; };
  types.forEach((t, i) => { const n = all.filter(a => a.t === i).length + 1; t.hi = [...t.trunk.map(p => mk(p.g, mat(p.m), n, true)), mk(t.leaf, leafMat(t.k), n, true)]; if (t.fruit) t.hi.push(mk(t.fruit, mat('gloss'), n, false)); t.lo = [mk(t.leafLo, leafMat(t.k), n, false)]; if (t.trunkLo) t.lo.push(mk(t.trunkLo, mat(t.bark), n, false)); });
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere();
  return { all, types, update(cam, focus, near, hidden) {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const t of types) { t.a = 0; t.b = 0; }
    for (const n of all) { if (n.gone) continue; const d = Math.hypot(n.x - focus.x, n.z - focus.z); sp.center.set(n.x, n.y + n.h * .5, n.z); sp.radius = n.h * .6 + (d < near ? 5 : 0); if (!fr.intersectsSphere(sp)) continue; const t = types[n.t]; if (d < near) { for (const q of t.hi) q.setMatrixAt(t.a, n.m); t.a++; } else { for (const q of t.lo) q.setMatrixAt(t.b, n.m); t.b++; } }
    for (const t of types) { for (const q of t.hi) { q.count = t.a; q.visible = t.a > 0; q.instanceMatrix.needsUpdate = true; } for (const q of t.lo) { q.count = t.b; q.visible = t.b > 0; q.instanceMatrix.needsUpdate = true; } }
  } };
}
export function buildRocks(scene) {
  const r = rng(12), out = [], geos = [1, 2, 3].map(s => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = .72 + .5 * fbm(v.x * 1.6 + s * 9 + 20, v.y * 1.6 + v.z * 1.3 + 20, 3); const f = Math.max(-.45, v.y); v.multiplyScalar(n); v.y = Math.max(v.y, -.5) * .72; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * .5 + p.getZ(i) * .3, p.getY(i) * .5 + p.getZ(i) * .4); return g; });
  const T = rockTex(), m = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.normalMap, roughness: .92 }); m.onBeforeCompile = s => { withWorld(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= cloudShade(vW);\n#include <opaque_fragment>').replace('#include <color_fragment>', '#include <color_fragment>\n{ float ms = smoothstep(.35, .8, vNormal.y * .0 + texture2D(uNoise, vW.xz * .4).x + .1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .19, .05), ms * .55); }'); };
  const lists = [[], [], []];
  for (let i = 0; i < 1800 && out.length < 210; i++) { const x = (r() - .5) * 450, z = (r() - .5) * 450, rv = riverD(x, z), pd = Math.hypot(x - POND.x, z - POND.z), wet = (rv > 6 && rv < 11) || (pd > 10 && pd < 15); if (!wet && r() > .12) continue; if (roadD(x, z) < 5 || trailD(x, z) < 2.6 || (!wet && LANDS.some(l => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1))) continue; const s = wet ? .25 + r() * r() * .9 : .4 + r() * 1.3; out.push({ x, z, rad: s * .8 }); lists[i % 3].push(new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) + s * .12, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)), new THREE.Vector3(s, s * (.7 + r() * .5), s * (.8 + r() * .4)))); }
  lists.forEach((l, i) => { const q = new THREE.InstancedMesh(geos[i], m, l.length); l.forEach((a, j) => q.setMatrixAt(j, a)); q.castShadow = q.receiveShadow = true; q.computeBoundingSphere(); scene.add(q); }); return out;
}

/* ---------- crops: four growing stages each, one mesh per 2 m tile ---------- */
export const CROPS = {
  wheat: { name: 'Wheat', seed: 4, sell: 9, days: .25, xp: 3, level: 1, n: 3 }, carrot: { name: 'Carrots', seed: 8, sell: 11, days: .4, xp: 4, level: 1, n: 4 }, potato: { name: 'Potatoes', seed: 14, sell: 15, days: .6, xp: 6, level: 2, n: 5 },
  corn: { name: 'Corn', seed: 22, sell: 26, days: .85, xp: 9, level: 3, n: 4 }, tomato: { name: 'Tomatoes', seed: 34, sell: 31, days: 1, xp: 12, level: 4, n: 5, again: .55 }, strawberry: { name: 'Strawberries', seed: 48, sell: 38, days: 1.2, xp: 15, level: 6, n: 5, again: .5 }
};
function leafy(k, x, y, z, r, n, len, wid, rise, droop, a, b) { const o = r() * 6; for (let i = 0; i < n; i++) k.blade('crop', x, y, z, o + i / n * 6.283 + (r() - .5) * .5, len * (.8 + r() * .4), wid, rise * (.85 + r() * .3), droop, a, b); }
export function cropGeo(kind, st) { // st 0..3
  const k = new Kit(), r = rng(kind.length * 31 + st + 1), g = [.3, .55, .85, 1][st], grid = (a, b, f) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) f((i + .5) / a * 1.8 - .9 + (r() - .5) * .12, (j + .5) / b * 1.8 - .9 + (r() - .5) * .12); };
  if (kind === 'wheat') grid(8, 8, (x, z) => { const h = [.16, .42, .78, .88][st] * (.86 + r() * .28), a = st === 3 ? '#a5822e' : '#4c7a26', b = st === 3 ? '#e2bd58' : ['#8fbf45', '#86b53f', '#a3b94c'][st]; for (let i = 0; i < 2; i++) { const px = x + (r() - .5) * .16, pz = z + (r() - .5) * .16, d = r() * 6; k.blade('crop', px, 0, pz, d, h, .012 + (st < 2 ? .008 : 0), .97, .06, a, b, 2); if (st > 0) k.blade('crop', px, h * .15, pz, d + 2, h * .55, .014, .7, .45, a, b, 2); if (st > 1) { k.ball('crop', [.02, .075, .02], px + Math.cos(d) * h * .04, h * 1.17, pz + Math.sin(d) * h * .04, st === 3 ? '#e6c062' : '#a9c257', { seg: 4, seg2: 3, rz: .15 }); for (let w = 0; w < 2; w++) k.blade('crop', px + Math.cos(d) * h * .04, h * 1.17, pz + Math.sin(d) * h * .04, w * 2.1, .13, .004, .94, 0, b, '#f3dc94', 1); } } });
  if (kind === 'corn') grid(3, 3, (x, z) => { const h = [.28, .85, 1.7, 2.05][st] * (.9 + r() * .2), c = st === 3 ? '#7d9a3a' : '#5d9134'; k.tube('crop', [[x, 0, z], [x + .02, h * .5, z], [x, h, z + .02]], [.032 * g, .026 * g, .01], c, 5); for (let i = 0; i < 3 + st * 2; i++) { const t = (i + .6) / (3 + st * 2), a = i * 2.8 + r(); k.blade('crop', x, h * t * .85, z, a, h * (.5 - t * .14) + .1, .05 * (.5 + g * .5), .72, .62, '#3f7424', i % 3 ? '#7bb040' : '#93b94c', 4); }
    if (st > 1) for (let i = 0; i < 5; i++) k.blade('crop', x, h * .97, z, i * 1.26, .26, .008, .85, .25, '#c9b061', '#e4cf86', 2); if (st === 3) for (let i = 0; i < 2; i++) { const a = i * 3 + r(), y = h * (.42 + i * .13); k.push(x + Math.cos(a) * .05, y, z + Math.sin(a) * .05, -a, 0, -.42); k.ball('crop', [.047, .15, .047], 0, .15, 0, '#f0c02c', { seg: 8, seg2: 7 }); k.blade('crop', .035, 0, 0, 0, .25, .05, .95, .1, '#6f9c37', '#a9c25c', 2); k.blade('crop', -.03, 0, 0, 3.1, .22, .05, .97, .1, '#6f9c37', '#a9c25c', 2); k.pop(); } });
  if (kind === 'carrot') grid(4, 4, (x, z) => { leafy(k, x, 0, z, r, 5 + st * 3, .14 + .3 * g, .022, .86, .3, '#3f7a25', '#82bd45'); if (st > 0) for (let i = 0; i < 4 + st * 3; i++) { const a = r() * 6, h = (.1 + .22 * g) * (.6 + r() * .5); k.blade('crop', x + Math.cos(a) * h * .3, h * .8, z + Math.sin(a) * h * .3, a, .09 + .06 * g, .022, .45, .3, '#4f8c2c', '#94cb52', 2); } if (st === 3) k.cyl('crop', .042, .05, .07, x, -.02, z, '#ef7a1e', { seg: 7 }); });
  if (kind === 'potato') grid(3, 3, (x, z) => { for (let i = 0; i < 2 + st * 2; i++) { const a = r() * 6, h = (.15 + .4 * g) * (.7 + r() * .4), px = x + Math.cos(a) * .05, pz = z + Math.sin(a) * .05; k.blade('crop', px, 0, pz, a, h, .014, .86, .12, '#4c7a30', '#5f9238', 2); leafy(k, px + Math.cos(a) * h * .25, h * .85, pz + Math.sin(a) * h * .25, r, 5, .1 + .1 * g, .045 * (.5 + g * .5), .35, .22, '#33682a', st === 3 ? '#8ea045' : '#659c3c'); if (st === 2 && i < 3) k.ball('crop', [.028, .016, .028], px + Math.cos(a) * h * .3, h * 1.12, pz + Math.sin(a) * h * .3, i % 2 ? '#f4f0ff' : '#b79be0', { seg: 6, seg2: 4 }); } if (st === 3) for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); k.ball('crop', [.075, .055, .06], x + Math.cos(a) * .15, .03, z + Math.sin(a) * .15, i % 2 ? '#c79a5a' : '#b98a4c', { seg: 6, seg2: 4, ry: a }); } });
  if (kind === 'tomato') grid(2, 3, (x, z) => { const h = [.22, .6, 1.1, 1.2][st]; if (st) k.cyl('crop', .016, .016, Math.min(1.4, h + .25), x + .05, 0, z, '#a8804e', { seg: 5 }); k.tube('crop', [[x, 0, z], [x + .02, h * .5, z - .02], [x + .03, h, z]], [.018, .014, .006], '#5d8a3a', 5); for (let i = 0; i < 3 + st * 2; i++) { const t = (i + .5) / (3 + st * 2), a = i * 2.4 + r(), y = h * (.15 + t * .85), L = .12 + .2 * g; k.blade('crop', x, y, z, a, L, .014, .5, .3, '#4c7f2f', '#5f9238', 2); leafy(k, x + Math.cos(a) * L * .7, y + L * .16, z + Math.sin(a) * L * .7, r, 4, .13 + .05 * g, .034, .3, .35, '#356b28', '#6da33f'); if (st > 1 && i % 2 === 0) for (let q = 0; q < 2; q++) k.ball('crop', .05 + r() * .016, x + Math.cos(a + q) * .13, y - .05, z + Math.sin(a + q) * .13, st === 3 ? (r() < .12 ? '#e58a2a' : '#d42a1c') : '#93b356', { seg: 6, seg2: 4 }); } });
  if (kind === 'strawberry') grid(3, 3, (x, z) => { for (let i = 0; i < 4 + st * 2; i++) { const a = i * 2.4 + r() * .5, L = (.1 + .19 * g) * (.7 + r() * .5), px = x + Math.cos(a) * L * .7, pz = z + Math.sin(a) * L * .7, y = L * .75; k.blade('crop', x, 0, z, a, L, .008, .72, .1, '#6f9a3c', '#6f9a3c', 1); for (let q = -1; q < 2; q++) k.blade('crop', px, y, pz, a + q * 1.15, .08 + .075 * g, .06 * (.4 + .6 * g), .22, .28, '#2f6b26', '#5fa03a', 2); } if (st === 2) for (let i = 0; i < 4; i++) { const a = r() * 6; k.ball('crop', [.022, .01, .022], x + Math.cos(a) * .14, .2, z + Math.sin(a) * .14, '#fffdf4', { seg: 6, seg2: 4 }); } if (st === 3) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * .5, d = .24 + r() * .07; k.ball('crop', [.034, .043, .034], x + Math.cos(a) * d, .06 + r() * .04, z + Math.sin(a) * d, r() < .15 ? '#f0b8a0' : '#dc1f28', { seg: 6, seg2: 4 }); k.ball('crop', [.026, .01, .026], x + Math.cos(a) * d, .1 + r() * .02, z + Math.sin(a) * d, '#5a9a35', { seg: 5, seg2: 2 }); } });
  return k.geometry('crop', 0);
}
export function soilGeo() { const nx = 24, nz = 10, g = new THREE.PlaneGeometry(2, 2, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.max(Math.abs(x), Math.abs(z)), y = .065 + .055 * Math.cos(x * Math.PI * 3.0) + (vnoise(x * 9 + 40, z * 9 + 40) - .5) * .06; p.setY(i, e > .99 ? -.05 : y * (1 - smooth(.8, 1, e) * .8)); } g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * .5, p.getZ(i) * .5); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); return g; }
