// Outer space: a baked nebula sky (also used for reflections), stars, planets and asteroid fields.
import * as THREE from '../three.js';
import { rockGeometry, rockMaterial } from './rocks.js';
import { rng, fbm3, noise3, clamp, lerp, TAU } from '../core/util.js';

// The direction the sunlight comes from. Each track sets it from its theme in buildSpace().
export const SUN_DIR = new THREE.Vector3(-0.5, 0.42, -0.76).normalize();

const SKY_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec3 uSun; uniform vec3 uBase0, uBase1, uNebA, uNebB, uFil, uVio, uBand, uSunCol; uniform float uBandK, uSeed, uMist;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++){ s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
void main(){
  float lon = (vUv.x - 0.5) * 6.28318530718, lat = (vUv.y - 0.5) * 3.14159265359;
  vec3 d = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
  vec3 o = vec3(uSeed, uSeed * 0.37, -uSeed * 0.61);
  float big = fbm(d * 1.2 + 3.0 + o);
  vec3 col = mix(uBase0, uBase1, smoothstep(0.3, 0.75, big));
  vec3 q = d * 2.2 + o + vec3(fbm(d * 2.0 + 11.0 + o), fbm(d * 2.0 + 27.0 + o), fbm(d * 2.0 + 41.0 + o)) * 1.4;
  float n1 = fbm(q);
  float cloud = smoothstep(0.42, 0.85, n1);
  float fil = pow(1.0 - abs(2.0 * fbm(q * 2.3 + 5.0) - 1.0), 6.0);
  vec3 neb = mix(uNebA, uNebB, fbm(q * 1.5 + 8.0));
  col += neb * cloud * 0.6 + uFil * fil * cloud * 0.2;
  float v = smoothstep(0.55, 0.9, fbm(d * 1.6 + 60.0)) * smoothstep(0.4, 0.8, n1 + 0.2);
  col += uVio * v * 0.38;
  vec3 bn = normalize(vec3(0.35, 0.86, -0.36));
  float band = exp(-pow(dot(d, bn) * 5.0, 2.0));
  col += uBand * band * uBandK * (0.35 + 0.9 * fbm(d * 6.0 + 90.0));
  col *= 1.0 - 0.55 * band * smoothstep(0.5, 0.8, fbm(d * 9.0 + 120.0));
  // Bright drifting mist with crisp white tufts, for tracks with a sunny blue space.
  if (uMist > 0.0) {
    float m1 = fbm(d * 3.4 + o + fbm(d * 5.0 + 9.0) * 1.2), m2 = fbm(d * 15.0 + 31.0 + m1 * 2.0);
    float tuft = smoothstep(0.5, 0.72, m1) * smoothstep(0.42, 0.72, m2);
    col = mix(col, col * 1.35 + vec3(0.015, 0.05, 0.1), smoothstep(0.35, 0.7, m1) * uMist);
    col += vec3(0.42, 0.6, 0.85) * tuft * uMist * 0.6;
  }
  float sd = max(dot(d, normalize(uSun)), 0.0);
  col += uSunCol * (pow(sd, 1800.0) * 12.0 + pow(sd, 140.0) * 0.16 + pow(sd, 12.0) * 0.025);
  gl_FragColor = vec4(col, 1.0);
}`;

let skyMat = null; // kept from track to track: its shader is the slowest one to build
function bakeSky(renderer, size, sky) {
  const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const rt = new THREE.WebGLRenderTarget(size, size / 2, {
    type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false,
    magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false,
  });
  rt.texture.mapping = THREE.EquirectangularReflectionMapping;
  rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const look = { uSun: SUN_DIR, uBandK: sky.bandK || 1, uSeed: sky.seed || 0, uMist: sky.mist || 0 };
  for (const k of ['base0', 'base1', 'nebA', 'nebB', 'fil', 'vio', 'band', 'sunCol']) look['u' + k[0].toUpperCase() + k.slice(1)] = new THREE.Vector3(...sky[k]);
  if (!skyMat) skyMat = new THREE.ShaderMaterial({
    uniforms: Object.fromEntries(Object.keys(look).map((k) => [k, { value: null }])),
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: SKY_FRAG, depthTest: false, depthWrite: false,
  });
  for (const k in look) skyMat.uniforms[k].value = look[k];
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  quad.frustumCulled = false;
  scene.add(quad);
  renderer.setRenderTarget(rt);
  renderer.render(scene, cam);
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  return rt;
}

function makeStars(count, pixelRatio) {
  const rnd = rng(99);
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), ph = new Float32Array(count);
  const bn = new THREE.Vector3(0.35, 0.86, -0.36).normalize(), v = new THREE.Vector3();
  let i = 0;
  while (i < count) {
    v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 0.01) continue;
    v.normalize();
    const band = Math.exp(-Math.pow(v.dot(bn) * 4, 2));
    if (rnd() > 0.32 + 0.68 * band) continue;
    pos[i * 3] = v.x * 15000; pos[i * 3 + 1] = v.y * 15000; pos[i * 3 + 2] = v.z * 15000;
    const big = Math.pow(rnd(), 7), warm = rnd();
    const b = 0.35 + rnd() * 0.7 + big * 3.2;
    col[i * 3] = b * (warm > 0.8 ? 1.0 : 0.72); col[i * 3 + 1] = b * (warm > 0.8 ? 0.8 : 0.84); col[i * 3 + 2] = b * (warm > 0.8 ? 0.6 : 1.0);
    size[i] = 1.3 + rnd() * 1.3 + big * 3.4; ph[i] = rnd() * TAU;
    i++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: pixelRatio }, uTime: { value: 0 } },
    vertexShader: `attribute float aSize; attribute vec3 aColor; attribute float aPhase; uniform float uPx; uniform float uTime; varying vec3 vColor;
      void main(){ vColor = aColor * (0.82 + 0.18 * sin(uTime * 2.2 + aPhase)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx; }`,
    fragmentShader: `varying vec3 vColor; void main(){ float r = length(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.0, 0.5, r); gl_FragColor = vec4(max(vColor, 0.0) * a * a, 1.0); }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false; pts.renderOrder = -10;
  return pts;
}

// Planet surface painted into a canvas (wraps cleanly left to right).
function planetTex(w, h, kind, seed, palName) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const pal = {
    gas: [[10, 26, 78], [34, 92, 190], [170, 214, 250], [22, 54, 130], [96, 170, 236]],
    rust: [[52, 26, 20], [128, 62, 40], [186, 112, 74], [84, 42, 30], [150, 90, 60]],
    ice: [[120, 160, 190], [200, 228, 240], [240, 248, 252], [90, 130, 170], [170, 205, 225]],
    pink: [[60, 14, 70], [170, 50, 150], [250, 170, 230], [110, 30, 120], [220, 110, 200]],
    teal: [[10, 70, 80], [40, 160, 170], [200, 250, 245], [20, 110, 120], [120, 220, 215]],
    gold: [[90, 60, 30], [190, 140, 80], [245, 220, 170], [140, 95, 50], [220, 180, 120]],
  }[palName || kind];
  const cosLon = new Float64Array(w), sinLon = new Float64Array(w);
  for (let x = 0; x < w; x++) { const lon = (x / w) * TAU; cosLon[x] = Math.cos(lon); sinLon[x] = Math.sin(lon); }
  for (let y = 0; y < h; y++) {
    const lat = (y / h - 0.5) * Math.PI, cl = Math.cos(lat), ny = Math.sin(lat);
    for (let x = 0; x < w; x++) {
      const nx = cosLon[x] * cl, nz = sinLon[x] * cl;
      let t;
      if (kind === 'gas') {
        const warp = fbm3(nx * 2 + seed, ny * 6, nz * 2 - seed, 4);
        t = 0.5 + 0.5 * Math.sin(ny * 17 + warp * 4.5) + 0.25 * fbm3(nx * 7, ny * 22 + seed, nz * 7, 3);
      } else {
        t = 0.5 + 0.9 * fbm3(nx * 2.4 + seed, ny * 2.4, nz * 2.4 - seed, 5) + 0.25 * (1 - Math.abs(noise3(nx * 9, ny * 9 + seed, nz * 9)));
        if (kind === 'ice') t += 0.25 * Math.abs(ny);
      }
      t = clamp(t, 0, 0.999) * (pal.length - 1);
      const a = pal[Math.floor(t)], b = pal[Math.floor(t) + 1], f = t - Math.floor(t), o = (y * w + x) * 4;
      d[o] = lerp(a[0], b[0], f); d[o + 1] = lerp(a[1], b[1], f); d[o + 2] = lerp(a[2], b[2], f); d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makePlanet(o) {
  const group = new THREE.Group();
  group.position.copy(o.pos);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(o.r, 72, 36),
    new THREE.MeshStandardMaterial({ map: planetTex(o.tw || 512, (o.tw || 512) / 2, o.kind, o.seed, o.pal), roughness: 1, metalness: 0, fog: false, envMapIntensity: 0.12 }));
  mesh.rotation.set(o.tilt || 0, 0, (o.tilt || 0) * 0.6);
  group.add(mesh);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(o.r * 1.16, 48, 24), new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color().setRGB(o.atmo[0], o.atmo[1], o.atmo[2]) }, uSun: { value: SUN_DIR } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform vec3 uSun; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ float f = pow(clamp(-dot(normalize(vN), normalize(vV)) / 0.5, 0.0, 1.0), 2.6); float lit = 0.25 + 0.75 * smoothstep(-0.35, 0.5, dot(normalize(vW), uSun)); gl_FragColor = vec4(uColor * f * lit * 0.4, 1.0); }`,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false,
  }));
  group.add(halo);
  if (o.ring) {
    const rc = document.createElement('canvas');
    rc.width = 512; rc.height = 4;
    const g = rc.getContext('2d'), rnd = rng(o.seed + 5);
    for (let x = 0; x < 512; x++) {
      const t = x / 512, a = Math.max(0, Math.sin(t * Math.PI)) * (0.25 + 0.75 * rnd()) * (Math.abs(t - 0.62) < 0.035 ? 0.1 : 1);
      g.fillStyle = `rgba(${170 + rnd() * 50},${195 + rnd() * 40},${235},${a * 0.85})`;
      g.fillRect(x, 0, 1, 4);
    }
    const tex = new THREE.CanvasTexture(rc);
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.RingGeometry(o.r * 1.35, o.r * 2.3, 128, 1);
    const p = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); uv.setXY(i, (v.length() - o.r * 1.35) / (o.r * 0.95), 0.5); }
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, fog: false, opacity: 0.8, color: new THREE.Color().setRGB(0.5, 0.56, 0.68) }));
    ring.rotation.set(Math.PI / 2 - 0.42, 0.25, 0);
    group.add(ring);
  }
  return { group, mesh };
}

// A black hole: a perfectly dark ball, a glowing disk of hot gas spinning round it, and a thin bright ring.
function makeBlackHole(o) {
  const g = new THREE.Group();
  g.position.set(...o.at);
  g.lookAt(0, 0, 0);
  const hole = new THREE.Mesh(new THREE.SphereGeometry(o.r, 48, 24), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
  g.add(hole);
  const disk = new THREE.Mesh(new THREE.RingGeometry(o.r * 1.25, o.r * 4.2, 160, 1), new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uIn: { value: o.r * 1.25 }, uOut: { value: o.r * 4.2 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uIn, uOut; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float r = length(vP), t = clamp((r - uIn) / (uOut - uIn), 0.0, 1.0);
        float a = atan(vP.y, vP.x) + uTime * 0.12 / (0.25 + t);
        float swirl = n(vec2(a * 6.0 + t * 14.0, t * 9.0)) * 0.6 + n(vec2(a * 15.0 - t * 30.0, t * 20.0)) * 0.4;
        vec3 hot = mix(vec3(3.2, 2.2, 1.2), vec3(2.4, 0.7, 0.12), smoothstep(0.0, 0.35, t));
        vec3 col = mix(hot, vec3(0.6, 0.12, 0.7), smoothstep(0.35, 1.0, t));
        float fade = smoothstep(0.0, 0.04, t) * pow(1.0 - t, 1.6);
        gl_FragColor = vec4(col * (0.35 + 0.9 * swirl) * fade, 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, fog: false,
  }));
  disk.rotation.x = -0.5; // tilted so the disk shows as a wide oval
  g.add(disk);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.5, 2.4, 1.4), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true });
  const photon = new THREE.Mesh(new THREE.RingGeometry(o.r * 1.02, o.r * 1.09, 128, 1), ringMat);
  g.add(photon);
  // The far side of the disk, bent up over the top by gravity.
  const arc = new THREE.Mesh(new THREE.RingGeometry(o.r * 1.12, o.r * 1.7, 96, 1, 0, Math.PI), disk.material);
  g.add(arc);
  g.userData.disk = disk;
  return g;
}

export function buildSpace(renderer, td, q, theme) {
  const group = new THREE.Group();
  SUN_DIR.set(...theme.sun).normalize();
  const sky = bakeSky(renderer, q.sky, theme.sky);
  // Middle of the track, for things placed around it.
  const mid = new THREE.Vector3();
  for (const p of td.pos) mid.add(p);
  mid.multiplyScalar(1 / td.n);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(sky.texture);
  pmrem.dispose();
  // The sky behind everything, as a cube. three.js would make the same cube by itself on the first frame, but with a
  // depth buffer for each side and with no way to free it, and it would need the flat picture kept as well.
  const back = new THREE.WebGLCubeRenderTarget(sky.height, { depthBuffer: false }).fromEquirectangularTexture(renderer, sky.texture);
  sky.dispose();

  const stars = makeStars(Math.round(q.stars * (theme.stars || 1)), renderer.getPixelRatio());
  group.add(stars);

  const planets = theme.planets.map((p) => makePlanet({ ...p, pos: new THREE.Vector3(...p.at) }));
  for (const p of planets) group.add(p.group);
  if (theme.blackHole) group.add(makeBlackHole(theme.blackHole));
  const blackHole = group.children[group.children.length - 1].userData.disk ? group.children[group.children.length - 1] : null;

  // ----- asteroids -----
  const rnd = rng(4242);
  const mat = rockMaterial(q.liteRocks), plainMat = rockMaterial(q.liteRocks, true);
  mat.color.set(theme.rockTint || 0xffffff); plainMat.color.set(theme.rockTint || 0xffffff);
  const near = (c, pad) => { // closest distance from a point to the track centre line
    let best = 1e12;
    for (let i = 0; i < td.n; i += 3) { const dq = td.pos[i].distanceToSquared(c); if (dq < best) best = dq; }
    return Math.sqrt(best) - pad;
  };
  const giantGeos = [rockGeometry(q.giantDetail, 21), rockGeometry(q.giantDetail, 34), rockGeometry(q.giantDetail, 55)];
  const casters = []; // rocks big enough to throw a shadow on the road
  const giants = [], tmpV = new THREE.Vector3();
  const c = new THREE.Vector3();
  const place = (i, lat, vert, r) => {
    c.copy(td.pos[i]).addScaledVector(td.R[i], lat).addScaledVector(td.N[i], vert);
    if (near(c, 0) < r * 1.3 + 20) return false;
    for (const p of theme.planets) if (p.near && c.distanceTo(tmpV.set(...p.at)) < p.r * 1.25 + r) return false;
    for (const g of giants) if (g.position.distanceTo(c) < (g.userData.r + r) * 0.95) return false;
    const mesh = new THREE.Mesh(giantGeos[giants.length % 3], mat);
    mesh.position.copy(c);
    mesh.scale.set(r, r * (0.72 + rnd() * 0.28), r * (0.78 + rnd() * 0.22));
    mesh.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    mesh.userData.r = r; mesh.userData.spin = (rnd() - 0.5) * 0.02;
    giants.push(mesh); group.add(mesh); casters.push({ c: c.clone(), r: r * 0.72 });
    return true;
  };
  // A few placed by hand so the start line and the corkscrew always have rocks looming over them.
  place(45, 30, 122, 74); place(td.n - 60, -150, 40, 96); place(150, -70, -150, 105); place(20, 190, 20, 88);
  let tries = 0;
  while (giants.length < q.giants * (q.liteRocks ? Math.min(1.25, theme.giants || 1) : theme.giants || 1) && tries++ < 700) {
    const i = Math.floor(rnd() * td.n), r = 55 + Math.pow(rnd(), 1.6) * 210, mode = rnd();
    const hw = td.hw[i];
    if (mode < 0.5) place(i, (rnd() < 0.5 ? -1 : 1) * (hw + r * 0.9 + 18 + rnd() * 110), (rnd() - 0.4) * r * 0.9, r);
    else if (mode < 0.8) place(i, (rnd() - 0.5) * 60, r * 1.3 + 24 + rnd() * 30, Math.min(r, 130));
    else place(i, (rnd() - 0.5) * 80, -(r * 1.3 + 30 + rnd() * 50), r);
  }

  const q4 = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), m = new THREE.Matrix4();
  const scatter = (count, detail, seed, pick) => {
    const geos = [rockGeometry(detail, seed), rockGeometry(detail, seed + 1), rockGeometry(detail, seed + 2)];
    const per = Math.ceil(count / 3);
    geos.forEach((geo) => {
      const im = new THREE.InstancedMesh(geo, detail > 3 ? mat : plainMat, per);
      im.matrixAutoUpdate = false; // never moves
      let k = 0, guard = 0;
      while (k < per && guard++ < per * 30) {
        const r = pick(c);
        if (r <= 0) continue;
        q4.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6));
        m.compose(c, q4, s.set(r, r * (0.7 + rnd() * 0.3), r * (0.8 + rnd() * 0.4)));
        im.setMatrixAt(k++, m); if (r > 5 && detail > 3) casters.push({ c: c.clone(), r: r * 0.72 });
      }
      im.count = k; im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      group.add(im);
    });
  };
  // Medium rocks in a wide band around the track.
  scatter(q.medium, q.mediumDetail, 200, (out) => {
    const i = Math.floor(rnd() * td.n), r = 6 + Math.pow(rnd(), 2) * 34;
    out.copy(td.pos[i]).add(new THREE.Vector3(rnd() * 2 - 1, (rnd() * 2 - 1) * 0.55, rnd() * 2 - 1).multiplyScalar(90 + rnd() * 620));
    return near(out, 0) < r * 1.3 + 28 ? 0 : r;
  });
  // Small debris right beside and above the road, for a strong sense of speed.
  scatter(q.small, 2, 300, (out) => {
    const i = Math.floor(rnd() * td.n), r = 0.5 + Math.pow(rnd(), 2) * 3.4, hw = td.hw[i];
    const above = rnd() < 0.3;
    if (above && td.feat.jumps.some((j) => i > j.i0 - 15 && i < j.i1 + 110)) return 0; // keep the flight path clear
    if (td.loopAt(i * td.ds)) return 0;
    const lat = above ? (rnd() * 2 - 1) * hw : (rnd() < 0.5 ? -1 : 1) * (hw + 7 + rnd() * 85);
    const vert = above ? 13 + rnd() * 50 : -12 + rnd() * 48;
    out.copy(td.pos[i]).addScaledVector(td.R[i], lat).addScaledVector(td.N[i], vert);
    return near(out, 0) < (above ? 11 : hw + 5) ? 0 : r;
  });
  // A far belt so the horizon is never empty.
  scatter(q.far, 3, 400, (out) => {
    const a = rnd() * TAU, dist = 1700 + rnd() * 3800, r = 25 + Math.pow(rnd(), 2) * 130;
    out.set(mid.x + Math.cos(a) * dist, mid.y + (rnd() * 2 - 1) * 1300, mid.z + Math.sin(a) * dist);
    return r;
  });

  function tick(time, dt, camera) {
    stars.position.copy(camera.position);
    stars.material.uniforms.uTime.value = time;
    for (const g of giants) g.rotation.y += g.userData.spin * dt;
    planets[0].mesh.rotation.y += dt * 0.004;
    if (blackHole) blackHole.userData.disk.material.uniforms.uTime.value = time;
    // Galaxy Storm: now and then a flash of blue lightning lights up everything.
    if (theme.storm) {
      if (flash <= 0 && Math.random() < dt * 0.25) flash = 1;
      flash = Math.max(0, flash - dt * 2.4);
    }
  }
  let flash = 0;
  return { group, casters, env: env.texture, background: back.texture, dispose: () => { back.dispose(); env.dispose(); }, tick, flash: () => (flash > 0 ? flash * (0.6 + 0.4 * Math.sin(flash * 40)) : 0), setPixelRatio: (pr) => { stars.material.uniforms.uPx.value = pr; } };
}
