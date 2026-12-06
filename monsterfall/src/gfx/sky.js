// Night sky, moon, the red beam, fog and the scene lights.
// The fog is replaced globally: it gets thicker near the ground and takes its colour from the
// direction you look in (cool towards the moon, red towards the beam), which reads as volumetric haze.
import * as THREE from '../three.js';
import { MOON_DIR, BEAM_POS, FOG_COLOR, FOG_DENSITY } from '../core/config.js';

const v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
const FOG_FN = /* glsl */`
vec3 mfFog(vec3 dirW, vec3 camPos, vec3 base){
  float mo = pow(max(dot(dirW, ${v3(MOON_DIR)}), 0.0), 5.0);
  vec2 tb = normalize(${v3(BEAM_POS)}.xz - camPos.xz);
  float be = pow(max(dot(normalize(dirW.xz + 1e-5), tb), 0.0), 7.0) * (1.0 - smoothstep(0.0, 0.5, abs(dirW.y)));
  return base + vec3(0.060, 0.090, 0.17) * mo + vec3(0.17, 0.020, 0.034) * be;
}`;

export function installFog() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogPos;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogPos = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying vec3 vFogPos;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  ${FOG_FN}
#endif`;
  C.fog_fragment = /* glsl */`#ifdef USE_FOG
  float mfD = length(vFogPos);
  vec3 mfDir = normalize(vFogPos) * mat3(viewMatrix);
  #ifdef FOG_EXP2
    float mfT = clamp(0.030 * mfDir.y * mfD, -12.0, 12.0);
    float mfI = mfD * exp(-0.030 * clamp(cameraPosition.y - 2.0, -10.0, 60.0)) * (abs(mfT) > 0.001 ? (1.0 - exp(-mfT)) / mfT : 1.0);
    float mfF = 1.0 - exp(-fogDensity * mfI);
  #else
    float mfF = smoothstep(fogNear, fogFar, mfD);
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mfFog(mfDir, cameraPosition, fogColor), clamp(mfF, 0.0, 1.0));
#endif`;
}

const SKY_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime; uniform vec3 uMoon; uniform vec3 uBeam; uniform float uFlash; uniform vec3 uFlashDir; uniform vec3 uFogC;
varying vec3 vDir;
#define sat(x) clamp(x, 0.0, 1.0)
${FOG_FN}
float star(vec3 d){ vec3 p = floor(d * 190.0); float h = fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); return step(0.9982, h) * (0.5 + 0.5 * fract(h * 917.0)); }
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec2 tb = normalize(uBeam.xz - cameraPosition.xz); float toB = max(dot(normalize(d.xz + 1e-5), tb), 0.0);
  float md = max(dot(d, uMoon), 0.0);
  vec3 col = mix(vec3(0.085, 0.045, 0.115), vec3(0.028, 0.028, 0.085), smoothstep(0.0, 0.25, h));
  col = mix(col, vec3(0.006, 0.010, 0.036), smoothstep(0.15, 0.8, h));
  col += vec3(0.42, 0.045, 0.075) * pow(toB, 8.0) * exp(-h * 4.5);
  col += vec3(0.20, 0.27, 0.45) * (pow(md, 30.0) * 0.6 + pow(md, 5.0) * 0.14);
  col += vec3(0.8, 0.85, 1.0) * star(d) * smoothstep(0.05, 0.3, h) * 1.2;
  float disc = smoothstep(0.99842, 0.99868, md);
  if (disc > 0.0){
    vec3 mx = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), my = cross(mx, uMoon);
    vec2 mp = vec2(dot(d, mx), dot(d, my)) / 0.0562;
    float maria = texture2D(uNoise, mp * 0.33 + 0.37).r * 0.6 + texture2D(uNoise, mp * 0.9 + 0.11).g * 0.4;
    float limb = sqrt(max(1.0 - dot(mp, mp), 0.0));
    vec3 mc = vec3(1.0, 0.98, 0.95) * mix(0.5, 1.0, smoothstep(0.35, 0.62, maria)) * (0.55 + 0.45 * limb);
    col = mix(col, mc * 3.2, disc);
  }
  if (d.y > -0.02){
    vec2 p = d.xz / (d.y + 0.16); vec2 w = vec2(uTime * 0.0035, uTime * 0.0012);
    float n = texture2D(uNoise, p * 0.11 + w).r * 0.62 + texture2D(uNoise, p * 0.27 - w * 1.7).g * 0.28 + texture2D(uNoise, p * 0.71 + w * 3.0).r * 0.10;
    vec2 p2 = p + tb * 0.35;
    float n2 = texture2D(uNoise, p2 * 0.11 + w).r * 0.62 + texture2D(uNoise, p2 * 0.27 - w * 1.7).g * 0.28 + 0.05;
    float cov = smoothstep(0.46, 0.74, n);
    float under = sat((n - n2) * 3.2 + 0.45);
    vec3 cc = mix(vec3(0.026, 0.024, 0.060), vec3(0.62, 0.15, 0.20), under * (0.16 + 0.84 * pow(toB, 2.5)));
    cc += vec3(0.42, 0.50, 0.78) * pow(md, 6.0) * (1.0 - cov * 0.7) * 0.9;
    cc += vec3(0.9, 0.75, 1.0) * uFlash * pow(max(dot(d, uFlashDir), 0.0), 3.0) * 2.5;
    vec3 hit = cameraPosition + d * (700.0 / max(d.y, 0.02)); vec2 q = (hit.xz - uBeam.xz) / 520.0; float rr = length(q);
    float sw = texture2D(uNoise, vec2(atan(q.y, q.x) / 6.2832 + rr * 0.9 - uTime * 0.02, rr * 0.6 - uTime * 0.03)).a;
    cc += vec3(1.0, 0.10, 0.14) * exp(-rr * 2.2) * (0.5 + 1.6 * sw) * 1.4;
    cov = max(cov, exp(-rr * 3.0) * 0.9);
    col = mix(col, cc, cov * smoothstep(-0.02, 0.10, d.y) * 0.92);
  }
  col = mix(mfFog(d, cameraPosition, uFogC), col, smoothstep(-0.01, 0.07, d.y));
  gl_FragColor = vec4(col, 1.0);
}`;

const BEAM_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime; uniform float uGain;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
  float n = texture2D(uNoise, vec2(vUv.x * 2.0, vUv.y * 5.0 - uTime * 0.5)).r;
  float n2 = texture2D(uNoise, vec2(vUv.x * 3.0 + 0.3, vUv.y * 11.0 - uTime * 1.1)).a;
  vec3 c = mix(vec3(1.0, 0.04, 0.10), vec3(1.0, 0.72, 0.66), f * f) * (0.55 + 0.6 * n + 0.5 * n2) * f * uGain;
  gl_FragColor = vec4(c * smoothstep(0.0, 0.03, vUv.y), 1.0);
}`;
const BEAM_VERT = /* glsl */`
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;

const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3();

export class Atmosphere {
  constructor(gfx, noise) {
    this.gfx = gfx; const scene = gfx.scene;
    scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);
    this.skyU = {
      uNoise: { value: noise }, uTime: { value: 0 }, uMoon: { value: MOON_DIR.clone() }, uBeam: { value: BEAM_POS.clone() },
      uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(0, 0.4, 1).normalize() }, uFogC: { value: FOG_COLOR },
    };
    const skyMat = () => new THREE.ShaderMaterial({
      uniforms: this.skyU, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(80, 40, 20), skyMat());
    this.dome.frustumCulled = false; this.dome.renderOrder = 900; scene.add(this.dome);

    // Reflections on metal and wet ground come from a small prefiltered copy of this sky.
    const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), skyMat()));
    const glow = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 0.9, 0.25) }));
    for (const [x, z, s] of [[-60, -30, 1], [55, 20, 0.7], [-30, 60, 0.8], [40, -60, 0.6]]) { const g = glow.clone(); g.position.set(x, -4, z); g.scale.setScalar(s); envScene.add(g); }
    const pm = new THREE.PMREMGenerator(gfx.renderer);
    this.envRT = pm.fromScene(envScene, 0, 0.5, 400); pm.dispose();
    scene.environment = this.envRT.texture; scene.environmentIntensity = 0.85;

    // Key light: the moon. Cool, from ahead and to the right, with shadows that follow the action.
    this.moon = new THREE.DirectionalLight(new THREE.Color(0.50, 0.66, 1.0), 3.0);
    this.moon.castShadow = true; scene.add(this.moon, this.moon.target);
    // Rim light from the beam: a low red glow from the north that glints on wet ground and outlines everything.
    this.rim = new THREE.DirectionalLight(new THREE.Color(1.0, 0.14, 0.20), 0.55);
    this.rim.position.set(0, 0.28, 1).normalize(); scene.add(this.rim);
    this.hemi = new THREE.HemisphereLight(new THREE.Color(0.22, 0.32, 0.64), new THREE.Color(0.24, 0.13, 0.15), 0.72);
    scene.add(this.hemi);
    this.hemiBase = 0.72;

    // The beam itself: a bright core and a wide soft sleeve.
    this.beamU = { uNoise: { value: noise }, uTime: this.skyU.uTime, uGain: { value: 2.6 } };
    const bm = (gain) => new THREE.ShaderMaterial({ uniforms: { uNoise: this.beamU.uNoise, uTime: this.beamU.uTime, uGain: { value: gain } }, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide });
    this.beam = new THREE.Group(); this.beam.position.copy(BEAM_POS);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(9, 5.5, 1500, 20, 1, true), bm(2.8)); core.position.y = 750 + 60;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(46, 22, 1500, 20, 1, true), bm(0.16)); sleeve.position.y = 750 + 60;
    this.beam.add(core, sleeve); this.beam.traverse((o) => { o.frustumCulled = false; }); scene.add(this.beam);

    this.flashT = 0; this.nextFlash = 5; this.onThunder = null; this.t = 0;
    this.applyQuality(gfx.q);
  }

  applyQuality(q) {
    const s = this.moon.shadow; this.shadowHalf = q.shadow >= 4096 ? 46 : q.shadow >= 2048 ? 38 : 30;
    if (q.shadow > 0) {
      if (s.mapSize.x !== q.shadow) { s.mapSize.set(q.shadow, q.shadow); if (s.map) { s.map.dispose(); s.map = null; } }
      const c = s.camera, d = this.shadowHalf; c.left = -d; c.right = d; c.top = d; c.bottom = -d; c.near = 1; c.far = 420; c.updateProjectionMatrix();
      s.bias = -0.0005; s.normalBias = 0.045; s.radius = 2.2;
    }
    this.moon.castShadow = q.shadow > 0;
  }

  update(dt, cam, focus) {
    this.t += dt; this.skyU.uTime.value = this.t;
    this.dome.position.copy(cam.position);
    // Snap the shadow box to whole texels so shadows do not swim when the camera moves.
    const d = this.shadowHalf, texel = (2 * d) / Math.max(1, this.moon.shadow.mapSize.x);
    _r.crossVectors(THREE.Object3D.DEFAULT_UP, MOON_DIR).normalize(); _u.crossVectors(MOON_DIR, _r);
    const x = Math.round(focus.dot(_r) / texel) * texel, y = Math.round(focus.dot(_u) / texel) * texel, z = focus.dot(MOON_DIR);
    _t.set(0, 0, 0).addScaledVector(_r, x).addScaledVector(_u, y).addScaledVector(MOON_DIR, z);
    this.moon.target.position.copy(_t); this.moon.position.copy(_t).addScaledVector(MOON_DIR, 210);
    this.moon.target.updateMatrixWorld();
    // Sheet lightning in the clouds around the beam.
    this.nextFlash -= dt;
    if (this.nextFlash <= 0) {
      this.nextFlash = 7 + Math.random() * 12; this.flashT = 0.42;
      this.skyU.uFlashDir.value.set((Math.random() - 0.5) * 1.4, 0.25 + Math.random() * 0.4, 0.6 + Math.random() * 0.5).normalize();
      if (this.onThunder) this.onThunder();
    }
    let f = 0;
    if (this.flashT > 0) { this.flashT -= dt; const k = this.flashT / 0.42; f = Math.max(0, Math.sin(k * 19) * 0.5 + 0.5) * k; }
    this.skyU.uFlash.value = f; this.hemi.intensity = this.hemiBase + f * 0.9;
  }
}
