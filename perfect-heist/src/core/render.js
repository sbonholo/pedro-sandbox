// Renderer, post-processing, quality presets, the pooled light system and per-room reflection probes.
import * as THREE from '../three.js';
import { EffectComposer } from '../../vendor/addons/EffectComposer.js';
import { RenderPass } from '../../vendor/addons/RenderPass.js';
import { ShaderPass } from '../../vendor/addons/ShaderPass.js';
import { UnrealBloomPass } from '../../vendor/addons/UnrealBloomPass.js';
import { OutputPass } from '../../vendor/addons/OutputPass.js';
import { AfterimagePass } from '../../vendor/addons/AfterimagePass.js';
import { GTAOPass } from '../../vendor/addons/GTAOPass.js';
import { SMAAPass } from '../../vendor/addons/SMAAPass.js';
import { RoomEnvironment } from '../../vendor/addons/RoomEnvironment.js';

export const PRESETS = {
  low: { resolution: 0.7, texture: 0, shadows: 0, lighting: 0, reflections: 0, motionBlur: false },
  medium: { resolution: 0.85, texture: 1, shadows: 1, lighting: 1, reflections: 1, motionBlur: false },
  high: { resolution: 1, texture: 1, shadows: 2, lighting: 2, reflections: 2, motionBlur: false },
  ultra: { resolution: 1, texture: 2, shadows: 2, lighting: 3, reflections: 2, motionBlur: false },
  cinematic: { resolution: 1, texture: 2, shadows: 3, lighting: 4, reflections: 2, motionBlur: false },
};
export const TEX_SIZES = [256, 512, 1024];
const SHADOW_SIZES = [0, 1024, 2048, 4096];
// lighting level: [spot slots, point slots, bloom, ambient occlusion, SMAA, film grade]
const LIGHTING = [[3, 3, false, false, false, false], [4, 5, true, false, false, false], [5, 6, true, true, false, false], [6, 8, true, true, true, false], [7, 9, true, true, true, true]];

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grain: { value: 0.035 }, vignette: { value: 0.55 }, danger: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, grain, vignette, danger; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; float v = smoothstep(0.85, 0.25, length(d) * (1.0 + vignette * 0.6));
      c.rgb *= mix(1.0, v, vignette); c.rgb += (h(vUv * 800.0) - 0.5) * grain * (0.4 + c.g);
      c.rgb = mix(c.rgb, c.rgb * vec3(1.25, 0.6, 0.55), danger * smoothstep(0.2, 0.75, length(d))); gl_FragColor = c; }`,
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x05060a); this.camera = new THREE.PerspectiveCamera(72, 1, 0.06, 120); this.scene.add(this.camera);
    this.hemi = new THREE.HemisphereLight(0x8090b0, 0x1a1510, 0.22); this.scene.add(this.hemi);
    this.pmrem = new THREE.PMREMGenerator(r); this.genericEnv = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.maxAniso = r.capabilities.getMaxAnisotropy(); this.spots = []; this.points = []; this.slots = []; this.settings = null; this.composer = null; this.envTarget = 0.5; this.envRoom = null; this.acc = 0; this.danger = 0;
  }
  // Apply display settings. Returns true if the world must be rebuilt (texture size changed).
  apply(s) {
    const prev = this.settings; this.settings = { ...s }; const L = LIGHTING[s.lighting];
    const pr = Math.min(window.devicePixelRatio || 1, s.lighting >= 3 ? 2 : 1.5) * s.resolution; this.r.setPixelRatio(pr); this.camera.fov = s.fov; this.resize();
    if (!prev || prev.lighting !== s.lighting || prev.shadows !== s.shadows) this.buildLights(L[0], L[1], SHADOW_SIZES[s.shadows]);
    this.buildComposer(L, s);
    this.scene.environment = s.reflections === 0 ? null : s.reflections === 1 ? this.genericEnv : (this.envRoom?.envMap || this.genericEnv); this.hemi.intensity = s.reflections === 0 ? 0.55 : 0.2;
    return !prev || prev.texture !== s.texture;
  }
  buildComposer(L, s) {
    this.composer?.dispose?.(); this.composer = null; this.after = null; this.grade = null; if (!L[2]) return;
    const w = this.canvas.width, h = this.canvas.height; const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: L[4] ? 0 : 4 }); const c = this.composer = new EffectComposer(this.r, rt); c.setPixelRatio(1); c.setSize(w, h);
    c.addPass(new RenderPass(this.scene, this.camera));
    if (L[3]) { const ao = new GTAOPass(this.scene, this.camera, w, h); ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: L[5] ? 16 : 8 }); ao.blendIntensity = 0.9; c.addPass(ao); this.ao = ao; }
    c.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.24, 0.6, 1.0));
    if (s.motionBlur) { this.after = new AfterimagePass(0.5); c.addPass(this.after); }
    c.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader); this.grade.uniforms.grain.value = L[5] ? 0.04 : 0.012; this.grade.uniforms.vignette.value = L[5] ? 0.7 : 0.45; c.addPass(this.grade);
    if (L[4]) c.addPass(new SMAAPass(w, h));
  }
  buildLights(nSpot, nPoint, shadowSize) {
    for (const l of [...this.spots, ...this.points]) { l.shadow?.map?.dispose(); l.target?.removeFromParent(); l.removeFromParent(); l.dispose?.(); }
    this.spots = []; this.points = []; this.slots = [];
    for (let i = 0; i < nSpot; i++) { const l = new THREE.SpotLight(0xffffff, 0, 20, 0.6, 0.6, 1.6); if (i < 2 && shadowSize) { l.castShadow = true; l.shadow.mapSize.set(shadowSize, shadowSize); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.radius = 4; l.shadow.camera.near = 0.5; } this.scene.add(l, l.target); this.spots.push(l); this.slots.push({ light: l, def: null, want: null, w: 0, type: 'spot', shadow: i < 2 && !!shadowSize }); }
    for (let i = 0; i < nPoint; i++) { const l = new THREE.PointLight(0xffffff, 0, 16, 1.7); this.scene.add(l); this.points.push(l); this.slots.push({ light: l, def: null, want: null, w: 0, type: 'point', shadow: false }); }
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (this.composer) { this.composer.setSize(this.canvas.width, this.canvas.height); } }
  // Choose which of the room lights get the limited real light slots. Nearest and most important win; changes fade.
  updateLights(dt, world, room, instant) {
    this.acc -= dt; const cam = this.camera.position;
    if (this.acc <= 0 || instant) {
      this.acc = 0.2; const allowed = new Set(room ? [room.id, ...room.neighbors] : Object.keys(world.rooms)); const score = (d) => { const dx = (d.tx !== undefined ? (d.x + d.tx) / 2 : d.x) - cam.x, dz = (d.tz !== undefined ? (d.z + d.tz) / 2 : d.z) - cam.z; const inRoom = room && d.room === room.id ? 2.2 : 1; return d.pri * inRoom / (1 + (dx * dx + dz * dz) / 90); };
      const cand = [...world.kit.lights.filter((d) => allowed.has(d.room)), ...world.dynLights.filter((d) => d.intensity > 0)].map((d) => ({ d, s: score(d) })).sort((a, b) => b.s - a.s);
      for (const type of ['spot', 'point']) {
        const slots = this.slots.filter((sl) => sl.type === type); const want = cand.filter((c) => c.d.type === type).slice(0, slots.length).map((c) => c.d); const wantSet = new Set(want);
        for (const sl of slots) if (sl.want && !wantSet.has(sl.want)) sl.want = null;
        const have = new Set(slots.map((sl) => sl.want).filter(Boolean)); const need = want.filter((d) => !have.has(d)).sort((x, y) => (y.shadow ? 1 : 0) - (x.shadow ? 1 : 0)); const free = slots.filter((sl) => !sl.want);
        for (const d of need) { if (!free.length) break; let i = free.findIndex((sl) => sl.shadow === !!d.shadow); if (i < 0) i = 0; free.splice(i, 1)[0].want = d; }
      }
    }
    for (const sl of this.slots) {
      if (sl.def !== sl.want) { sl.w -= dt * 5; if (sl.w <= 0 || instant) { sl.def = sl.want; sl.w = 0; if (sl.def) this.place(sl); } } else if (sl.def) sl.w = Math.min(1, sl.w + dt * 4);
      if (instant && sl.def) sl.w = 1; const d = sl.def, l = sl.light; if (!d) { l.intensity = 0; continue; } if (d.dynamic) this.place(sl); l.intensity = d.intensity * sl.w;
    }
  }
  place(sl) { const d = sl.def, l = sl.light; l.color.setHex(d.color); l.position.set(d.x, d.y, d.z); l.distance = d.dist; if (sl.type === 'spot') { l.target.position.set(d.tx, d.ty, d.tz); l.target.updateMatrixWorld(); l.angle = d.angle; l.penumbra = d.penumbra; if (l.castShadow) { l.shadow.camera.far = d.dist; l.shadow.camera.updateProjectionMatrix(); } } }
  // One reflection/ambient probe per room, captured from the real lit scene.
  async bakeProbes(world, onProgress) {
    const rooms = Object.values(world.rooms); for (const r of rooms) { r.envMap?.dispose(); r.envMap = null; } this.envRoom = null; if (this.settings.reflections < 2) return;
    const crt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }); const cc = new THREE.CubeCamera(0.1, 80, crt); const prevEnv = this.scene.environment; this.scene.environment = this.genericEnv; this.scene.environmentIntensity = 0.25; const shadowsOn = this.r.shadowMap.enabled;
    const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.camera.visible = false; let i = 0;
    const save = this.camera.position.clone();
    for (const room of rooms) { for (const o of rooms) o.group.visible = o === room || room.neighbors.includes(o.id); this.camera.position.set(room.cx, 1.6, room.cz); this.updateLights(1, world, room, true); cc.position.set(room.cx, Math.min(2.2, room.h * 0.45), room.cz); cc.update(this.r, this.scene); room.envMap = this.pmrem.fromCubemap(crt.texture).texture; onProgress?.(++i / rooms.length); await new Promise((r) => setTimeout(r, 0)); }
    this.camera.position.copy(save);
    crt.dispose(); this.r.toneMapping = tm; this.camera.visible = true; this.scene.environment = prevEnv; for (const o of rooms) o.group.visible = true;
  }
  setRoom(world, room) {
    this.visibility(world, room); this.envRoom = room; this.envSwap = 0.0001;
  }
  // Draw this room, the rooms next to it, and one room further, but never past a closed door.
  visibility(world, room) {
    const F = world.flags, P = world.portals || {}; const open = (a, b) => { const f = P[a + '|' + b] || P[b + '|' + a]; return !f || F[f]; };
    const vis = new Set([room.id]); for (const n of room.neighbors) if (open(room.id, n)) { vis.add(n); for (const n2 of world.rooms[n].neighbors) if (open(n, n2)) vis.add(n2); } for (const r of Object.values(world.rooms)) r.group.visible = vis.has(r.id); this.visible = vis;
  }
  render(dt, time) {
    // fade the reflection probe across room changes
    const s = this.settings;
    if (this.envSwap > 0) { const prev = this.envSwap; this.envSwap += dt * 4; const room = this.envRoom; if (prev < 1 && this.envSwap >= 1) { const probe = s.reflections === 2 && room?.envMap; if (s.reflections) this.scene.environment = probe ? room.envMap : this.genericEnv; this.envTarget = probe ? 0.8 : 0.3 * (room?.env ?? 0.5) * 2; } this.scene.environmentIntensity = this.envTarget * Math.min(1, Math.abs(this.envSwap - 1)); if (this.envSwap >= 2) { this.envSwap = 0; this.scene.environmentIntensity = this.envTarget; } }
    if (this.grade) { this.grade.uniforms.time.value = time % 100; this.grade.uniforms.danger.value += (this.danger - this.grade.uniforms.danger.value) * Math.min(1, dt * 4); }
    if (this.composer) this.composer.render(dt); else this.r.render(this.scene, this.camera);
  }
}
