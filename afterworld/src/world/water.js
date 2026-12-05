// Sea, lake and pond water, plus the waterfall. One shader, tinted by depth using the terrain height texture.
import * as THREE from '../three.js';
import { WATER } from '../core/config.js';
import { TERRAIN_UV_GLSL } from './terrain.js';
import { SITES, POND_LEVEL, FALLS } from './heightfield.js';

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

const VERT = `
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = `
uniform sampler2D uHeight;
uniform vec3 uShallow, uDeep, uSky, uSunDir, uSunCol;
uniform float uTime, uLevel, uLight;
varying vec3 vWorld;
#include <fog_pars_fragment>
${NOISE}
${TERRAIN_UV_GLSL}
float wave(vec2 p) {
  return noise(p * 0.32 + vec2(uTime * 0.35, uTime * 0.22)) * 0.6
       + noise(p * 0.85 - vec2(uTime * 0.30, -uTime * 0.40)) * 0.3
       + noise(p * 2.2 + uTime * 0.6) * 0.1;
}
void main() {
  vec2 p = vWorld.xz;
  float depth = max(0.0, uLevel - texture2D(uHeight, terrainUv(p)).r);
  float e = 0.4, w0 = wave(p);
  vec3 n = normalize(vec3(-(wave(p + vec2(e, 0.0)) - w0) / e * 0.9, 1.0, -(wave(p + vec2(0.0, e)) - w0) / e * 0.9));
  vec3 V = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 5.5, depth)) * uLight;
  col = mix(col, uSky, clamp(fres * 0.75 + 0.06, 0.0, 1.0));
  vec3 H = normalize(uSunDir + V);
  col += uSunCol * pow(max(dot(n, H), 0.0), 140.0) * 0.9;
  float foam = 1.0 - smoothstep(0.04, 0.5, depth + (noise(p * 1.7 + uTime * 0.45) - 0.5) * 0.4);
  col = mix(col, vec3(0.95, 0.98, 1.0) * (0.35 + 0.65 * uLight), foam * 0.7);
  float alpha = max(mix(0.42, 0.93, smoothstep(0.0, 2.6, depth)), foam * 0.8);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const FALL_FRAG = `
uniform float uTime, uLight;
varying vec2 vUv;
#include <fog_pars_fragment>
${NOISE}
void main() {
  vec2 q = vec2(vUv.x * 9.0, vUv.y * 2.2 + uTime * 1.5);
  float s = noise(q) * 0.6 + noise(q * vec2(2.3, 1.2) + 3.7) * 0.4;
  float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
  vec3 col = mix(vec3(0.55, 0.80, 0.90), vec3(1.0), smoothstep(0.35, 0.8, s)) * (0.3 + 0.7 * uLight);
  gl_FragColor = vec4(col, edge * (0.55 + 0.4 * s));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
const FALL_VERT = `
varying vec2 vUv;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const fogUniforms = () => ({ fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.003 }, fogNear: { value: 1 }, fogFar: { value: 1000 } });

export class Water {
  constructor(scene, terrain, sky) {
    this.sky = sky;
    this.shared = {
      uHeight: { value: terrain.heightTex }, uTime: { value: 0 }, uLight: { value: 1 },
      uShallow: { value: new THREE.Color('#49c2b4') }, uDeep: { value: new THREE.Color('#0d4a70') },
      uSky: { value: sky.horizon }, uSunDir: { value: sky.lightDir }, uSunCol: { value: new THREE.Color() },
    };
    const make = (level) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true,
      uniforms: { ...this.shared, ...fogUniforms(), uLevel: { value: level } },
    });

    const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), make(WATER));
    sea.position.y = WATER;
    sea.renderOrder = 2;
    scene.add(sea);

    const pond = new THREE.Mesh(new THREE.CircleGeometry(13, 24).rotateX(-Math.PI / 2), make(POND_LEVEL));
    pond.position.set(SITES.falls.x + 1, POND_LEVEL, SITES.falls.z);
    pond.renderOrder = 2;
    scene.add(pond);

    // Waterfall: a ribbon down the cliff face
    const w = 5.5, z = SITES.falls.z;
    const g = new THREE.BufferGeometry();
    const xTop = FALLS.x1 + 0.6, xBot = FALLS.x0 - 0.9, yTop = FALLS.high + 0.25, yBot = POND_LEVEL - 0.1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      xTop + 3, yTop + 0.05, z - w / 2, xTop + 3, yTop + 0.05, z + w / 2,
      xTop, yTop, z - w / 2, xTop, yTop, z + w / 2,
      xBot, yBot, z - w / 2 - 0.6, xBot, yBot, z + w / 2 + 0.6,
    ]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1.3, 1, 1.3, 0, 1, 1, 1, 0, 0, 1, 0]), 2));
    g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
    this.fallUniforms = { uTime: this.shared.uTime, uLight: this.shared.uLight, ...fogUniforms() };
    const fall = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, uniforms: this.fallUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    }));
    fall.renderOrder = 3;
    scene.add(fall);
  }

  update() {
    const s = this.shared, sky = this.sky;
    s.uTime.value = sky.clock;
    s.uLight.value = sky.daylight;
    s.uSunCol.value.copy(sky.sunColor).multiplyScalar(sky.sun.intensity / 3);
  }
}
