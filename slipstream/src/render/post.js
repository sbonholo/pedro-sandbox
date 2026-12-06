// Post-processing: bloom on neon and lights, then tone mapping, then a grade pass (contrast
// curve, cool shadows and warm highlights, vignette, a touch of chromatic fringing, speed blur
// toward the screen edges, fine film grain). Low quality skips it all and draws directly.

import * as THREE from '../three.js';
import { EffectComposer } from '../../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../../vendor/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../vendor/addons/postprocessing/OutputPass.js';
import { ShaderPass } from '../../vendor/addons/postprocessing/ShaderPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uSpeed: { value: 0 }, uVig: { value: 0.32 },
    uAberr: { value: 0.0012 }, uGrain: { value: 0.035 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uSpeed; uniform float uVig; uniform float uAberr; uniform float uGrain; uniform float uFlash; uniform vec2 uRes;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 3.1) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float r = length(c);
      // chromatic fringe grows toward the edges
      vec2 off = c * uAberr * (1.0 + uSpeed * 2.0);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      // radial speed blur, only away from the centre
      if (uSpeed > 0.01) {
        float k = smoothstep(0.18, 0.75, r) * uSpeed * 0.06;
        vec3 acc = col;
        for (int i = 1; i <= 6; i++) acc += texture2D(tDiffuse, vUv - c * k * float(i) / 6.0).rgb;
        col = acc / 7.0;
      }
      // filmic contrast and split tone
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
      col += vec3(-0.006, 0.0, 0.018) * (1.0 - smoothstep(0.0, 0.35, l));
      col *= mix(vec3(1.0), vec3(1.04, 1.0, 0.95), smoothstep(0.4, 1.0, l));
      // vignette
      col *= 1.0 - uVig * smoothstep(0.32, 0.85, r);
      col += uFlash;
      col += (hash(vUv * uRes) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export class Post {
  constructor(renderer, scene, camera, quality) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.setQuality(quality);
  }

  setQuality(q) {
    this.q = q;
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    if (q <= 0) return;
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q >= 2 ? 4 : 0 });
    const comp = new EffectComposer(this.renderer, rt);
    comp.addPass(new RenderPass(this.scene, this.camera));
    const bs = q >= 2 ? 1 : 0.5;
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x * bs, size.y * bs), 0.62, 0.55, 0.9);
    comp.addPass(this.bloom);
    comp.addPass(new OutputPass());
    if (q >= 2) {
      this.grade = new ShaderPass(GradeShader);
      comp.addPass(this.grade);
    } else this.grade = null;
    this.composer = comp;
    this.resize();
  }

  resize() {
    if (!this.composer) return;
    const s = this.renderer.getSize(new THREE.Vector2());
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(s.x, s.y);
    if (this.bloom && this.q < 2) this.bloom.resolution.set(s.x * 0.5, s.y * 0.5);
    if (this.grade) this.grade.uniforms.uRes.value.set(s.x, s.y);
  }

  render(dt, time, speedK, flash = 0) {
    if (!this.composer) { this.renderer.render(this.scene, this.camera); return; }
    if (this.grade) {
      const u = this.grade.uniforms;
      u.uTime.value = time % 100; u.uSpeed.value = speedK; u.uFlash.value = flash;
      u.uGrain.value = this.q >= 3 ? 0.03 : 0.02;
    }
    this.composer.render(dt);
  }
}
