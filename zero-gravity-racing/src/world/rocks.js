// Asteroid shapes: a sphere pushed in and out by noise, with craters and baked colour.
import * as THREE from '../three.js';
import { mergeVertices } from '../../vendor/addons/utils/BufferGeometryUtils.js';
import { fbm3, noise3, rng, clamp, lerp, smooth } from '../core/util.js';

// The same few shapes are used on every track, so each is worked out once. (Freeing one only clears its copy on the
// graphics chip; it is sent again when it is next drawn.)
const made = new Map();
export function rockGeometry(detail, seed) {
  const key = detail + '/' + seed;
  if (!made.has(key)) made.set(key, buildRock(detail, seed));
  return made.get(key);
}
function buildRock(detail, seed) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, n = p.count;
  const col = new Float32Array(n * 3);
  const rnd = rng(seed * 7919 + 13);
  const craters = [];
  const nc = 4 + Math.floor(rnd() * 5);
  for (let i = 0; i < nc; i++) {
    craters.push({ v: new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(), rad: 0.16 + rnd() * 0.34, depth: 0.05 + rnd() * 0.1 });
  }
  // Flat broken faces: big rocks look split off something larger instead of round.
  const faces = [];
  for (let i = 0; i < 11; i++) faces.push({ v: new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(), d: 0.62 + rnd() * 0.24 });
  const v = new THREE.Vector3(), o = seed * 3.17;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let r = 1 + 0.34 * fbm3(v.x * 1.3 + o, v.y * 1.3 - o, v.z * 1.3 + o * 0.5, 4);
    const ridge = 1 - Math.abs(noise3(v.x * 3.1 - o, v.y * 3.1 + o, v.z * 3.1));
    r += 0.07 * ridge * ridge + 0.05 * fbm3(v.x * 7 + o, v.y * 7, v.z * 7 - o, 3) + 0.016 * noise3(v.x * 23 - o, v.y * 23, v.z * 23 + o);
    for (const f of faces) { const k = v.dot(f.v); if (k > 0.05) { const lim = (f.d + 0.05 * noise3(v.x * 5 + o, v.y * 5 - o, v.z * 5)) / k; if (r > lim) r = lerp(r, lim, 0.93); } }
    let shade = 0;
    for (const c of craters) {
      const dist = Math.acos(clamp(v.dot(c.v), -1, 1));
      if (dist < c.rad * 1.25) {
        const t = dist / c.rad;
        if (t < 1) { r -= c.depth * (1 - t * t); shade -= 0.22 * (1 - t); } else { r += c.depth * 0.35 * (1 - (t - 1) / 0.25); shade += 0.1; }
      }
    }
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
    const tone = clamp(0.5 + 0.9 * fbm3(v.x * 5 + o, v.y * 5 + 3, v.z * 5 - o, 3) + shade, 0, 1);
    const dust = smooth(0.0, 0.5, fbm3(v.x * 2 - o, v.y * 2, v.z * 2 + 7, 2) + 0.15) * 0.45;
    const cr = lerp(0.06, 0.24, tone), cg = lerp(0.055, 0.205, tone), cb = lerp(0.058, 0.18, tone);
    col[i * 3] = lerp(cr, 0.13, dust); col[i * 3 + 1] = lerp(cg, 0.15, dust); col[i * 3 + 2] = lerp(cb, 0.2, dust);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// A small tileable height picture used for the pits and cracks on every rock.
let grain = null;
function grainTex() {
  if (grain) return grain;
  const N = 256, h = new Float32Array(N * N), rnd = rng(77);
  for (const [cells, amp] of [[8, 0.5], [16, 0.32], [32, 0.24], [64, 0.2], [128, 0.12]]) {
    const lat = Array.from({ length: cells * cells }, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = (x / N) * cells, fy = (y / N) * cells, ix = Math.floor(fx), iy = Math.floor(fy), u = smooth(0, 1, fx - ix), w = smooth(0, 1, fy - iy);
      const at = (a, b) => lat[((b % cells) * cells) + (a % cells)];
      h[y * N + x] += amp * lerp(lerp(at(ix, iy), at(ix + 1, iy), u), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), u), w);
    }
  }
  for (let k = 0; k < 130; k++) { // pits
    const cx = rnd() * N, cy = rnd() * N, r = 2 + rnd() * rnd() * 15;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const t = Math.hypot(x - cx, y - cy) / r;
      if (t < 1) h[((y + N) % N) * N + ((x + N) % N)] -= 0.24 * (1 - t * t);
    }
  }
  const d = new Uint8Array(N * N * 4);
  // Red holds the height; green and blue hold its slope across and up, so no extra lookups are needed for the lighting.
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, sl = (a, b) => clamp((((h[a] - h[b]) / 0.85) * N * 0.5) / 32 + 0.5, 0, 1) * 255;
    d[i * 4] = clamp((h[i] - 0.25) / 0.85, 0, 1) * 255;
    d[i * 4 + 1] = sl(y * N + ((x + 1) % N), y * N + ((x + N - 1) % N)); d[i * 4 + 2] = sl(((y + 1) % N) * N + x, ((y + N - 1) % N) * N + x); d[i * 4 + 3] = 255;
  }
  grain = new THREE.DataTexture(d, N, N);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = THREE.LinearFilter; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.needsUpdate = true;
  return grain;
}

// Rock with a rough surface at every distance: the height picture is laid on from three sides in the rock's own
// space, so there are no seams, and it tilts the surface so sunlight catches the edges.
// lite: simpler light and one layer of roughness, for phones. It looks almost the same and costs far less to draw.
// plain: no surface roughness at all, for rocks too small or too far away to show it.
export function rockMaterial(lite, plain) {
  const m = lite ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0b1326 }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.5 });
  if (plain) return m;
  m.customProgramCacheKey = () => (lite ? 'rock-lite' : 'rock');
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: grainTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; varying vec3 vRn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position; vRn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uGrain; varying vec3 vRp; varying vec3 vRn;
      // xyz = slope of the height in the rock's own space, w = height
      vec4 rockH(float k){ vec3 w = pow(abs(normalize(vRn)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vRp * k;
        vec3 a = texture2D(uGrain, q.yz).rgb, b = texture2D(uGrain, q.zx).rgb, c = texture2D(uGrain, q.xy).rgb;
        vec2 ga = (a.gb - 0.5) * 64.0 * k * w.x, gb = (b.gb - 0.5) * 64.0 * k * w.y, gc = (c.gb - 0.5) * 64.0 * k * w.z;
        return vec4(gb.y + gc.x, ga.x + gc.y, ga.y + gb.x, a.r * w.x + b.r * w.y + c.r * w.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (lite ? 'vec4 rh = rockH(1.3);' : 'vec4 rh = rockH(0.9) * 0.65 + rockH(3.1) * vec4(vec3(0.2), 0.35);') + '\ndiffuseColor.rgb *= 0.35 + 1.5 * rh.w;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1); float sc = length(sx) / max(length(dFdx(vRp)), 1e-6);
          vec3 gr = sign(det) * (dot(rh.xyz, dFdx(vRp)) * r1 + dot(rh.xyz, dFdy(vRp)) * r2) * sc * 0.1;
          normal = normalize(abs(det) * normal - gr); }`);
  };
  return m;
}
