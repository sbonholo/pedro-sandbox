// The renderer: HDR scene pass, glow (bloom), a colour grade, tone mapping, and the wet-street mirror pass.
import * as THREE from '../three.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.5 }, uGrain: { value: 0 }, uHurt: { value: 0 }, uPulse: { value: 0 },
    uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1.06 }, uAb: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uHurt, uPulse, uSat, uAb, uFade, uFlash; uniform vec3 uTint; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      if (uAb > 0.0){ vec2 o = c * r2 * uAb; col.r = texture2D(tDiffuse, vUv + o).r; col.b = texture2D(tDiffuse, vUv - o).b; }
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSat) * uTint;
      col *= 1.0 - uVig * smoothstep(0.10, 0.60, r2);
      float edge = smoothstep(0.06, 0.48, r2);
      col = mix(col, vec3(l * 0.6 + 0.22, 0.0, 0.01), uHurt * edge);
      col += vec3(0.22, 0.52, 1.0) * uPulse * edge * 0.7;
      col += uFlash;
      col += (hash(vUv * 913.0 + fract(uTime) * 7.0) - 0.5) * uGrain * (0.4 + l);
      col *= 1.0 - uFade;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};

const _look = new THREE.Vector3(), _up = new THREE.Vector3(), _bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export class Gfx {
  constructor(canvas) {
    this.canvas = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false }));
    r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.12, 2200); this.camera.layers.enable(1);
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    // Layer 1 holds the ground and things below it: the mirror camera does not draw them.
    this.reflCam = new THREE.PerspectiveCamera(); this.reflCam.layers.set(0);
    this.reflU = { tRefl: { value: this.black }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 } };
    this.reflPlaneY = 0; this.reflRT = null;
    this.dyn = 1; this.dynOn = true; this.fps = 60; this._acc = 0; this._n = 0; this._since = 0;
    this.grade = null; this.bloom = null; this.composer = null; this.w = 2; this.h = 2;
    this.q = null;
  }

  apply(q) {
    this.q = q;
    this.renderer.shadowMap.enabled = q.shadow > 0;
    this.maxAniso = Math.min(q.aniso, this.renderer.capabilities.getMaxAnisotropy());
    this.build();
  }

  pixelSize() {
    const cw = Math.max(2, this.canvas.clientWidth || innerWidth), ch = Math.max(2, this.canvas.clientHeight || innerHeight);
    let pr = Math.min(window.devicePixelRatio || 1, this.q.maxPR) * this.q.scale * this.dyn;
    const cap = Math.sqrt(8.3e6 / (cw * ch)); if (pr > cap) pr = cap;
    return [Math.max(2, Math.round(cw * pr)), Math.max(2, Math.round(ch * pr)), cw / ch];
  }

  build() {
    const q = this.q, r = this.renderer; const [w, h, aspect] = this.pixelSize();
    this.w = w; this.h = h;
    r.setSize(w, h, false);
    this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
    if (this.composer) { this.composer.renderTarget1.dispose(); this.composer.renderTarget2.dispose(); if (this.bloom) this.bloom.dispose(); }
    const samples = Math.min(q.msaa, r.capabilities.maxSamples || 0);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthBuffer: true });
    const c = (this.composer = new THREE.EffectComposer(r, rt));
    c.setPixelRatio(1); c.setSize(w, h);
    c.addPass(new THREE.RenderPass(this.scene, this.camera));
    this.bloom = null;
    if (q.bloom) { this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.30, 0.5, 1.05); c.addPass(this.bloom); }
    const keep = this.grade ? this.grade.uniforms : null;
    this.grade = new THREE.ShaderPass(GradeShader);
    if (keep) for (const k in keep) if (k !== 'tDiffuse') this.grade.uniforms[k].value = keep[k].value;
    this.grade.uniforms.uGrain.value = q.grain;
    c.addPass(this.grade);
    c.addPass(new THREE.OutputPass());
    if (this.reflRT) { this.reflRT.dispose(); this.reflRT = null; }
    if (q.refl > 0) {
      this.reflRT = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w * q.refl)), Math.max(2, Math.round(h * q.refl)), {
        type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      });
      this.reflU.tRefl.value = this.reflRT.texture; this.reflU.uReflOn.value = 1;
    } else { this.reflU.tRefl.value = this.black; this.reflU.uReflOn.value = 0; }
  }

  resize() { if (this.q) this.build(); }

  // Keeps the picture smooth by drawing fewer pixels when frames take too long.
  perf(dt) {
    this._acc += dt; this._n++; this._since += dt;
    if (this._acc < 1.5) return;
    this.fps = this._n / this._acc; this._acc = 0; this._n = 0;
    if (!this.dynOn || this._since < 4) return;
    let d = this.dyn;
    if (this.fps < 44) d = Math.max(0.5, d * (this.fps < 30 ? 0.8 : 0.9)); else if (this.fps > 57 && d < 1) d = Math.min(1, d * 1.08);
    if (Math.abs(d - this.dyn) > 0.04) { this.dyn = d; this.build(); }
  }

  renderMirror() {
    const cam = this.camera, v = this.reflCam, y = this.reflPlaneY;
    if (cam.position.y - y < 0.08) return;
    v.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
    _look.set(0, 0, -1).applyQuaternion(cam.quaternion); _look.y = -_look.y;
    _up.set(0, 1, 0).applyQuaternion(cam.quaternion); _up.y = -_up.y;
    v.up.copy(_up); v.lookAt(_look.add(v.position));
    v.near = cam.near; v.far = cam.far; v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    this.reflU.uReflMat.value.copy(_bias).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const r = this.renderer; r.setRenderTarget(this.reflRT); r.clear(); r.render(this.scene, v); r.setRenderTarget(null);
  }

  render(dt) {
    this.grade.uniforms.uTime.value += dt;
    this.renderer.shadowMap.needsUpdate = this.q.shadow > 0;
    if (this.reflRT) this.renderMirror();
    this.composer.render(dt);
  }

  // Compiles every shader now so the first sword swing or explosion does not stutter.
  warm() { try { this.renderer.compile(this.scene, this.camera); } catch (e) { /* not fatal */ } }
}
