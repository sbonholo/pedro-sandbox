// Sky dome, sun and moon light, fog and the day/night cycle.
import * as THREE from '../three.js';
import { DAY_LENGTH, clamp, sstep } from '../core/config.js';

// t: 0 midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset
const KEYS = [
  { t: 0.000, top: '#0a1030', hor: '#1b2b50', sun: '#a9bcff', amb: '#7f93d0', si: 0.95, hi: 1.52, star: 1 },
  { t: 0.205, top: '#101a44', hor: '#2c3a66', sun: '#a9bcff', amb: '#7f93d0', si: 0.90, hi: 1.52, star: 1 },
  { t: 0.245, top: '#34488c', hor: '#e89a6a', sun: '#ffb37a', amb: '#b9a3b8', si: 0.90, hi: 1.76, star: 0.2 },
  { t: 0.290, top: '#4f86d6', hor: '#ffd3a1', sun: '#ffc48a', amb: '#d0c8d6', si: 2.02, hi: 1.76, star: 0 },
  { t: 0.360, top: '#3d86e0', hor: '#cfe6f7', sun: '#fff0d2', amb: '#c4dcff', si: 2.64, hi: 1.76, star: 0 },
  { t: 0.500, top: '#2c78dc', hor: '#c9e6fb', sun: '#fff8ea', amb: '#c4dcff', si: 2.90, hi: 2.18, star: 0 },
  { t: 0.660, top: '#3a82dc', hor: '#d6e6f2', sun: '#fff0d2', amb: '#c4dcff', si: 2.64, hi: 1.76, star: 0 },
  { t: 0.725, top: '#5670bd', hor: '#ffb877', sun: '#ffa864', amb: '#d8c0b6', si: 1.94, hi: 1.76, star: 0 },
  { t: 0.765, top: '#333a7c', hor: '#d9775c', sun: '#ff8a5a', amb: '#b9a3b8', si: 0.90, hi: 1.76, star: 0.3 },
  { t: 0.810, top: '#101a44', hor: '#2c3a66', sun: '#a9bcff', amb: '#7f93d0', si: 0.90, hi: 1.52, star: 1 },
  { t: 1.000, top: '#0a1030', hor: '#1b2b50', sun: '#a9bcff', amb: '#7f93d0', si: 0.95, hi: 1.52, star: 1 },
].map((k) => ({ ...k, top: new THREE.Color(k.top), hor: new THREE.Color(k.hor), sun: new THREE.Color(k.sun), amb: new THREE.Color(k.amb) }));

const VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w;
}`;

const FRAG = `
uniform vec3 uTop, uHor, uSunDir, uSunCol, uMoonDir, uCloudCol;
uniform float uTime, uStar, uCloud, uDay;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.5));
  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunCol * (pow(sd, 350.0) * 1.6 + pow(sd, 20.0) * 0.20) * uDay;
  col += uSunCol * smoothstep(0.9993, 0.9997, sd) * 4.0 * uDay;
  float md = max(dot(d, uMoonDir), 0.0);
  col += vec3(0.78, 0.84, 1.0) * (smoothstep(0.9989, 0.9992, md) * 1.4 + pow(md, 90.0) * 0.12) * uStar;
  if (uStar > 0.01 && y > 0.0) {
    vec2 sp = d.xz / (y + 0.35) * 70.0;
    vec2 id = floor(sp);
    float h = hash(id);
    vec2 f = fract(sp) - 0.5 + (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.5;
    float st = step(0.975, h) * smoothstep(0.20, 0.0, length(f));
    col += st * uStar * (0.55 + 0.45 * sin(uTime * 2.0 + h * 80.0)) * smoothstep(0.0, 0.15, y);
  }
  if (y > 0.01) {
    vec2 cp = d.xz / (y + 0.18) * 1.4 + vec2(uTime * 0.006, uTime * 0.002);
    float c = smoothstep(uCloud, uCloud + 0.28, fbm(cp)) * smoothstep(0.01, 0.16, y);
    vec3 cc = uCloudCol + uSunCol * pow(sd, 6.0) * 0.25 * uDay;
    col = mix(col, cc, c * 0.85);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export class Sky {
  constructor(scene) {
    this.time = 0.33;            // start on a bright morning
    this.day = 1;                // day counter
    this.clock = 0;              // seconds, for animation
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.moonDir = new THREE.Vector3(0, -1, 0);
    this.lightDir = new THREE.Vector3(0, 1, 0);
    this.horizon = new THREE.Color();
    this.top = new THREE.Color();
    this.sunColor = new THREE.Color();
    this.night = 0;              // 0 day .. 1 night
    this.daylight = 1;           // brightness factor for water and effects

    this.uniforms = {
      uTop: { value: this.top }, uHor: { value: this.horizon }, uSunDir: { value: this.sunDir }, uMoonDir: { value: this.moonDir },
      uSunCol: { value: this.sunColor }, uCloudCol: { value: new THREE.Color() },
      uTime: { value: 0 }, uStar: { value: 0 }, uCloud: { value: 0.5 }, uDay: { value: 1 },
    };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16),
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    const sc = this.sun.shadow.camera;
    sc.left = -58; sc.right = 58; sc.top = 58; sc.bottom = -58; sc.near = 1; sc.far = 360;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.12;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8f8973, 1);
    scene.add(this.sun, this.sun.target, this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, 0.003);
    this.scene = scene;
    this.update(0, new THREE.Vector3(), new THREE.Vector3());
  }

  setShadows(size) {
    this.sun.castShadow = size > 0;
    if (size > 0 && this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
  }

  // advance = false keeps the time of day frozen (title screen, menus) while clouds and water still move.
  update(dt, focus, camPos, advance = true) {
    this.clock += dt;
    if (advance) this.time += dt / DAY_LENGTH;
    if (this.time >= 1) { this.time -= 1; this.day++; }
    const t = this.time;
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].t <= t) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a.t) / (b.t - a.t), 0, 1);
    this.top.lerpColors(a.top, b.top, f);
    this.horizon.lerpColors(a.hor, b.hor, f);
    this.sunColor.lerpColors(a.sun, b.sun, f);
    const si = a.si + (b.si - a.si) * f, hi = a.hi + (b.hi - a.hi) * f, star = a.star + (b.star - a.star) * f;

    const ang = (t - 0.25) * Math.PI * 2, el = Math.sin(ang);
    this.sunDir.set(Math.cos(ang) * 0.85, el, 0.42).normalize();
    this.moonDir.set(-Math.cos(ang) * 0.85, -el, 0.42).normalize();
    const useSun = el > -0.02;
    this.lightDir.copy(useSun ? this.sunDir : this.moonDir);
    if (this.lightDir.y < 0.12) { this.lightDir.y = 0.12; this.lightDir.normalize(); }
    this.night = star;
    this.daylight = clamp(0.22 + 0.78 * sstep(-0.08, 0.3, el), 0, 1);

    this.sun.color.copy(this.sunColor);
    this.sun.intensity = si * sstep(0, 0.12, Math.abs(el + 0.02));
    this.hemi.color.lerpColors(a.amb, b.amb, f);
    this.hemi.intensity = hi;
    this.scene.fog.color.copy(this.horizon);

    const u = this.uniforms;
    u.uTime.value = this.clock; u.uStar.value = star; u.uDay.value = sstep(-0.06, 0.05, el);
    u.uCloud.value = 0.5 + Math.sin(this.clock * 0.011) * 0.06;
    u.uCloudCol.value.copy(this.horizon).lerp(WHITE, 0.08 + 0.7 * this.daylight * (1 - star));

    this.dome.position.copy(camPos);
    // Shadow box follows the player, snapped so shadows do not shimmer
    const tx = Math.round(focus.x / 2) * 2, tz = Math.round(focus.z / 2) * 2;
    this.sun.target.position.set(tx, focus.y, tz);
    this.sun.position.set(tx + this.lightDir.x * 170, focus.y + this.lightDir.y * 170, tz + this.lightDir.z * 170);
  }

  // "Morning", "Night" and so on, for the HUD.
  label() {
    const t = this.time;
    return t < 0.21 ? 'Night' : t < 0.29 ? 'Dawn' : t < 0.42 ? 'Morning' : t < 0.6 ? 'Midday' : t < 0.71 ? 'Afternoon' : t < 0.8 ? 'Dusk' : 'Night';
  }
}
const WHITE = new THREE.Color(1, 1, 1);
