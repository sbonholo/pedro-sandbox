// Material library. Every lit surface is a physically based material fed by the baked texture sets.
import * as THREE from '../three.js';
import { TexGen, DEFS, sizeFor } from './texgen.js';
import { nextFrame } from '../core/util.js';

const COMMON = '#include <common>';

// Characters: a view-dependent rim light so they never sink into the dark, a hit flash, and a dissolve for defeat.
function hookChar(mat, noise) {
  const u = (mat.userData.u = {
    uRim: { value: new THREE.Color(0.25, 0.42, 0.9) }, uRimPow: { value: 0.5 }, uFlash: { value: new THREE.Color(0, 0, 0) },
    uDissolve: { value: 0 }, uDisCol: { value: new THREE.Color(1, 0.4, 0.1) }, uNoiseT: { value: noise },
  });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace(COMMON, COMMON + '\nuniform vec3 uRim; uniform float uRimPow; uniform vec3 uFlash; uniform float uDissolve; uniform vec3 uDisCol; uniform sampler2D uNoiseT;')
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        float mfRim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        totalEmissiveRadiance += uRim * mfRim * uRimPow + uFlash;
        #ifdef USE_MAP
        if (uDissolve > 0.0){
          float mfDn = texture2D(uNoiseT, vMapUv * 1.7).g;
          if (mfDn < uDissolve) discard;
          totalEmissiveRadiance += uDisCol * smoothstep(uDissolve + 0.10, uDissolve, mfDn) * 6.0;
        }
        #endif`);
  };
  mat.customProgramCacheKey = () => 'mfchar';
  return mat;
}

// Wet ground: adds the mirror image of the scene, sharper in puddles, stronger at low angles.
function hookGround(mat, gfx) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tRefl = gfx.reflU.tRefl; sh.uniforms.uReflMat = gfx.reflU.uReflMat; sh.uniforms.uReflOn = gfx.reflU.uReflOn;
    sh.vertexShader = sh.vertexShader
      .replace(COMMON, COMMON + '\nuniform mat4 uReflMat; varying vec4 vRefl;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvRefl = uReflMat * (modelMatrix * vec4(transformed, 1.0));');
    sh.fragmentShader = sh.fragmentShader
      .replace(COMMON, COMMON + '\nuniform sampler2D tRefl; uniform float uReflOn; varying vec4 vRefl;')
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        if (uReflOn > 0.0){
          vec2 mfUv = vRefl.xy / vRefl.w;
          #ifdef USE_NORMALMAP_TANGENTSPACE
            mfUv += mapN.xy * 0.012;
          #endif
          float mfGloss = 1.0 - roughnessFactor;
          vec3 mfRc = min(texture2D(tRefl, mfUv, roughnessFactor * 7.0).rgb, vec3(1.7));
          float mfFres = 0.04 + 0.96 * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 5.0);
          totalEmissiveRadiance += mfRc * mfFres * mfGloss * mfGloss * uReflOn;
        }`);
  };
  mat.customProgramCacheKey = () => 'mfground';
  return mat;
}

const ENERGY_VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ENERGY_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime; uniform vec3 uColor; uniform float uGain;
varying vec2 vUv;
void main(){
  float n = texture2D(uNoise, vec2(vUv.x * 1.3 - uTime * 0.7, vUv.y * 0.5 + uTime * 0.11)).r;
  float n2 = texture2D(uNoise, vec2(vUv.x * 3.1 - uTime * 1.6, vUv.y * 1.3)).a;
  float core = 1.0 - abs(vUv.y - 0.5) * 2.0;
  vec3 c = uColor * (0.75 + 0.7 * n) + vec3(0.8, 0.95, 1.0) * smoothstep(0.35, 1.0, n2 * core) * 0.9;
  gl_FragColor = vec4(c * uGain, 1.0);
}`;

export class Mats {
  constructor(gfx) {
    this.gfx = gfx; this.tg = new TexGen(gfx.renderer); this.sets = {}; this.reg = []; this.time = { value: 0 };
    this.noise = this.tg.noise(256);
    this.flat = false;
  }

  // Paints every texture set. Spread over frames so the loading bar moves.
  async bakeAll(q, onProgress, flat = false) {
    const names = Object.keys(DEFS); this.flat = flat;
    for (let i = 0; i < names.length; i++) {
      const n = names[i];
      this.sets[n] = flat ? this.flatSet(n) : this.tg.bake(n, sizeFor(DEFS[n], q), this.gfx.maxAniso);
      if (onProgress) { onProgress((i + 1) / names.length, n); if (!flat) await nextFrame(); }
    }
    this.refresh();
  }

  // Plain stand-in textures for automated tests (skips the shader work).
  flatSet(n) {
    const px = (r, g, b, srgb) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
    const dark = /armor|carbon|hide|rock|asphalt|cloth|membrane|tech|marble|blade/.test(n);
    return { size: 1, map: px(dark ? 60 : 150, dark ? 62 : 148, dark ? 70 : 144, true), normalMap: px(128, 128, 255), orm: px(255, 150, /armor|titanium|tech|blade/.test(n) ? 230 : 0), emissiveMap: DEFS[n].em ? px(0, 0, 0, true) : undefined };
  }

  refresh() {
    for (const { mat, set } of this.reg) {
      const s = this.sets[set]; if (!s) continue;
      mat.map = s.map; mat.normalMap = s.normalMap; mat.roughnessMap = s.orm; mat.metalnessMap = s.orm; mat.aoMap = s.orm;
      if (mat.userData.em && s.emissiveMap) mat.emissiveMap = s.emissiveMap;
      mat.needsUpdate = true;
    }
  }

  std(set, o = {}) {
    const mat = new THREE.MeshStandardMaterial({
      color: o.color !== undefined ? o.color : 0xffffff, roughness: o.rough !== undefined ? o.rough : 1, metalness: o.metal !== undefined ? o.metal : 1,
      vertexColors: !!o.vertexColors, side: o.side || THREE.FrontSide, envMapIntensity: o.env !== undefined ? o.env : 1,
      alphaTest: o.alphaTest || 0, flatShading: !!o.flat,
    });
    if (o.normalScale) mat.normalScale.set(o.normalScale, o.normalScale);
    if (o.emissive !== undefined) { mat.emissive = new THREE.Color(o.emissive); mat.emissiveIntensity = o.emissiveIntensity !== undefined ? o.emissiveIntensity : 1; mat.userData.em = o.emissiveMap !== false; }
    this.reg.push({ mat, set });
    const s = this.sets[set];
    if (s) { mat.map = s.map; mat.normalMap = s.normalMap; mat.roughnessMap = s.orm; mat.metalnessMap = s.orm; mat.aoMap = s.orm; if (mat.userData.em && s.emissiveMap) mat.emissiveMap = s.emissiveMap; }
    return mat;
  }

  char(set, o = {}) {
    const m = hookChar(this.std(set, o), this.noise);
    if (o.rim) m.userData.u.uRim.value.copy(o.rim);
    if (o.rimPow !== undefined) m.userData.u.uRimPow.value = o.rimPow;
    return m;
  }
  ground(set, o = {}) { return hookGround(this.std(set, o), this.gfx); }

  // Unlit glow. Colours above 1 feed the bloom pass.
  glow(color, gain = 3) { const c = new THREE.Color(color).multiplyScalar(gain); return new THREE.MeshBasicMaterial({ color: c, fog: true }); }
  energy(color, gain = 3) {
    return new THREE.ShaderMaterial({
      uniforms: { uNoise: { value: this.noise }, uTime: this.time, uColor: { value: new THREE.Color(color) }, uGain: { value: gain } },
      vertexShader: ENERGY_VERT, fragmentShader: ENERGY_FRAG, fog: false,
    });
  }

  // Shared scene materials (built once after the first bake).
  build() {
    const m = (this.m = {});
    m.asphalt = this.ground('asphalt', { vertexColors: true, env: 0.55 });
    m.concrete = this.std('concrete', { vertexColors: true, env: 0.6 });
    m.facadeA = this.std('facadeA', { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1.3 });
    m.facadeB = this.std('facadeB', { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1.3 });
    m.stone = this.std('stone', { vertexColors: true, env: 0.6 });
    m.marble = this.ground('marble', { vertexColors: true, env: 0.7 });
    m.marbleWall = this.std('marble', { vertexColors: true, env: 0.9 });
    m.rust = this.std('rust', { vertexColors: true });
    m.wood = this.std('wood', { vertexColors: true, env: 0.5 });
    m.tech = this.std('tech', { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1.6 });
    m.titanium = this.std('titanium', { vertexColors: true });
    m.carbon = this.std('carbon', { vertexColors: true });
    m.armorStatic = this.std('armor', { vertexColors: true });
    m.blade = this.std('blade', { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1.2 });
    m.rockStatic = this.std('rock', { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.0 });
    m.glass = new THREE.MeshStandardMaterial({ color: 0x0b1218, roughness: 0.06, metalness: 0.75 });
    m.black = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9, metalness: 0.0 });
    return m;
  }

  tick(dt) { this.time.value += dt; }
}
