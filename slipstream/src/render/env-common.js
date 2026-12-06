// Pieces shared by the three track environments: sky dome, building shader with procedural
// windows, instanced helpers, and the small scene that becomes the reflection map.

import * as THREE from '../three.js';
import { skyTexture, ridgeTexture } from './textures.js';

/** Sky dome that follows the camera. */
export function skyDome(world, top, mid, horizon, stars = 0.5, seed = 1) {
  const tex = skyTexture(top, mid, horizon, stars, seed);
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(3000, 32, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: true }),
  );
  m.renderOrder = -10;
  m.frustumCulled = false;
  world.group.add(m);
  world.updaters.push((dt, t, cam) => { m.position.copy(cam.position); });
  return m;
}

/** A ring of mountains or city silhouettes far away, layered. */
export function ridgeRing(world, color, radius, height, seed, rough = 1, y = 0, opacity = 1) {
  const tex = ridgeTexture(color, seed, rough);
  tex.repeat.set(3, 1);
  const g = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true);
  g.translate(0, height / 2 + y, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, opacity }));
  m.renderOrder = -9;
  m.frustumCulled = false;
  world.group.add(m);
  world.updaters.push((dt, t, cam) => { m.position.x = cam.position.x; m.position.z = cam.position.z; });
  return m;
}

/**
 * Buildings: unit boxes (base at y=0) drawn with a shader that paints lit and dark windows from
 * the world position, so thousands of towers cost one draw call and no textures.
 */
export function buildingMaterial({ facade = 0x0d1220, warm = 0.55, lit = 0.42, cell = [3.2, 3.6], glow = 1.4 } = {}) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uFacade: { value: new THREE.Color(facade) },
    uWarm: { value: warm }, uLit: { value: lit }, uCell: { value: new THREE.Vector2(cell[0], cell[1]) },
    uGlow: { value: glow }, uTime: { value: 0 },
  }]);
  return new THREE.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: /* glsl */`
      #include <common>
      #include <fog_pars_vertex>
      varying vec3 vW; varying vec3 vN; varying float vSeed; varying vec3 vSize;
      void main() {
        mat4 im = mat4(1.0);
        #ifdef USE_INSTANCING
          im = instanceMatrix;
        #endif
        vec4 wp = modelMatrix * im * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * mat3(im) * normal);
        vSeed = fract(sin(dot(im[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        vSize = vec3(length(im[0].xyz), length(im[1].xyz), length(im[2].xyz));
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <fog_pars_fragment>
      uniform vec3 uFacade; uniform float uWarm; uniform float uLit; uniform vec2 uCell; uniform float uGlow; uniform float uTime;
      varying vec3 vW; varying vec3 vN; varying float vSeed; varying vec3 vSize;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 n = normalize(vN);
        vec3 col = uFacade * (0.55 + 0.45 * clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
        if (abs(n.y) < 0.5) {
          float u = abs(n.x) > abs(n.z) ? vW.z : vW.x;
          vec2 c = vec2(u, vW.y) / uCell;
          vec2 id = floor(c);
          vec2 f = fract(c);
          float win = step(0.16, f.x) * step(f.x, 0.84) * step(0.2, f.y) * step(f.y, 0.78);
          float r = h21(id + vSeed * 91.0);
          float on = step(1.0 - uLit * (0.6 + vSeed * 0.8), r);
          // whole floors dark or lit together sometimes
          on *= step(0.18, h21(vec2(id.y, vSeed * 13.0)));
          float warm = step(r * 1.7 - floor(r * 1.7), uWarm);
          vec3 wc = mix(vec3(0.55, 0.75, 1.0), vec3(1.0, 0.72, 0.42), warm) * (0.6 + 0.8 * h21(id.yx + 3.0));
          // glass reflects a little sky even when dark
          vec3 dark = vec3(0.025, 0.035, 0.06);
          col = mix(col, mix(dark, wc * uGlow, on), win);
          // a lit crown on some towers
          float top = smoothstep(vSize.y - 4.0, vSize.y - 1.0, vW.y) * step(0.72, vSeed);
          col += top * mix(vec3(0.2, 0.6, 1.0), vec3(1.0, 0.25, 0.6), fract(vSeed * 7.0)) * 1.6;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`,
  });
}

/** One InstancedMesh from a list of transforms. items: [{x,y,z, sx,sy,sz, ry}] */
export function instanced(world, geo, mat, items, { shadow = false, color } = {}) {
  if (!items.length) return null;
  const m = new THREE.InstancedMesh(geo, mat, items.length);
  const o = new THREE.Object3D();
  items.forEach((it, i) => {
    o.position.set(it.x, it.y || 0, it.z);
    o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    o.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (color && it.color) m.setColorAt(i, it.color);
  });
  m.castShadow = shadow;
  m.computeBoundingSphere();
  world.group.add(m);
  return m;
}

/** A tiny scene of glowing panels around a sky, rendered once into the reflection map. */
export function envScene(skyTex, panels) {
  const s = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial(skyTex ? { map: skyTex, side: THREE.BackSide } : { color: 0x030407, side: THREE.BackSide }));
  s.add(sky);
  for (const p of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.power || 2), side: THREE.DoubleSide }));
    const a = p.az * Math.PI / 180, e = (p.el || 0) * Math.PI / 180;
    m.position.set(Math.sin(a) * Math.cos(e) * 40, Math.sin(e) * 40, Math.cos(a) * Math.cos(e) * 40);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  return s;
}

/** Straight-line-and-height distance from a point to the road (sampled), for placing scenery. */
export function roadDistance(track, x, z, stride = 3) {
  let bd = Infinity, bi = 0;
  for (let i = 0; i < track.N; i += stride) {
    const dx = x - track.x[i], dz = z - track.z[i];
    const d = dx * dx + dz * dz;
    if (d < bd) { bd = d; bi = i; }
  }
  return { d: Math.sqrt(bd), i: bi };
}
