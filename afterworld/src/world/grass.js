// Grass that follows the player. A fixed patch of tufts wraps around you as you walk,
// and the shader plants each tuft on the terrain using the height texture.
import * as THREE from '../three.js';
import { mulberry32 } from '../core/rng.js';
import { TERRAIN_UV_GLSL } from './terrain.js';

const PATCH = 60, MAX = 11000;

export class Grass {
  constructor(scene, terrain, uTime) {
    const rnd = mulberry32(909);
    // One tuft: three blades, each a single triangle
    const pos = [], tip = [];
    for (let b = 0; b < 3; b++) {
      const a = b * 2.1 + 0.4, lean = 0.22, w = 0.07, hgt = 0.62 + b * 0.12;
      const cx = Math.cos(a), sz = Math.sin(a);
      pos.push(-sz * w + cx * 0.08, 0, cx * w + sz * 0.08, sz * w + cx * 0.08, 0, -cx * w + sz * 0.08, cx * (0.08 + lean), hgt, sz * (0.08 + lean));
      tip.push(0, 0, 1);
    }
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(27).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
    const off = new Float32Array(MAX * 4);
    for (let i = 0; i < MAX; i++) { off[i * 4] = rnd() * PATCH; off[i * 4 + 1] = rnd() * PATCH; off[i * 4 + 2] = rnd(); off[i * 4 + 3] = rnd(); }
    geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
    geo.instanceCount = MAX;
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);

    this.uniforms = { uTime, uPlayer: { value: new THREE.Vector3() }, uHeightTex: { value: terrain.heightTex }, uColorTex: { value: terrain.colorTex } };
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = `
        uniform float uTime; uniform vec3 uPlayer; uniform sampler2D uHeightTex, uColorTex;
        attribute vec4 aOff; attribute float aTip; varying vec3 vGrass;
        ${TERRAIN_UV_GLSL}
      ` + s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <begin_vertex>', `
          vec2 gp = mod(aOff.xy - uPlayer.xz + ${(PATCH / 2).toFixed(1)}, ${PATCH.toFixed(1)}) - ${(PATCH / 2).toFixed(1)};
          vec2 wp = gp + uPlayer.xz;
          vec2 tuv = terrainUv(wp);
          float gh = texture2D(uHeightTex, tuv).r;
          vec4 gc = texture2D(uColorTex, tuv);
          float gs = smoothstep(0.35, 0.75, gc.a) * (1.0 - smoothstep(${(PATCH * 0.36).toFixed(1)}, ${(PATCH * 0.48).toFixed(1)}, length(gp))) * (0.6 + aOff.w * 0.8);
          float ca = cos(aOff.z * 6.283), sa = sin(aOff.z * 6.283);
          vec3 lp = position;
          lp.xz = vec2(ca * lp.x - sa * lp.z, sa * lp.x + ca * lp.z);
          lp *= gs;
          float sway = sin(uTime * 1.7 + wp.x * 0.35 + wp.y * 0.27) * 0.13 + sin(uTime * 0.9 + wp.y * 0.21) * 0.07;
          lp.xz += aTip * sway * gs;
          vec3 transformed = vec3(wp.x + lp.x, gh + lp.y, wp.y + lp.z);
          vGrass = gc.rgb * mix(0.62, 1.32, aTip) * vec3(1.0, 1.03, 0.9);
        `);
      s.fragmentShader = 'varying vec3 vGrass;\n' + s.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vGrass;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    };
    mat.customProgramCacheKey = () => 'grass';
    this.geo = geo;
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
    scene.add(this.mesh);
  }
  setCount(n) { this.geo.instanceCount = Math.min(MAX, n); this.mesh.visible = n > 0; }
  update(playerPos) { this.uniforms.uPlayer.value.copy(playerPos); }
}
