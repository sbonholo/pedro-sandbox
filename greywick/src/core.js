// Renderer with film-look post effect, input (keyboard, mouse, touch) and the player with a flashlight.
import * as THREE from 'three';
import { A } from './audio.js';
import { cookie } from './tex.js';

export const $ = (s, p = document) => p.querySelector(s);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const FRAG = `uniform sampler2D tD; uniform float uTime,uVig,uGrain,uAb,uFear,uFade,uFlash,uExp; varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.);} float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=vUv-.5; float r2=dot(c,c); vec2 o=c*r2*uAb; vec3 col=vec3(texture2D(tD,vUv+o).r,texture2D(tD,vUv).g,texture2D(tD,vUv-o).b);
col=aces(col*uExp); float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,.92-uFear*.4); col*=vec3(1.,.985,.96);
col*=1.-smoothstep(.1,.72,r2*(1.5+uFear*1.4))*uVig; col=pow(max(col,0.),vec3(1./2.2));
float gr=hh(floor(vUv*vec2(960.,540.))+fract(uTime)*311.)-.5; col+=gr*uGrain*(.35+.65*(1.-l)); col=mix(col,vec3(1.),uFlash); col*=1.-uFade; gl_FragColor=vec4(col,1.);}`;
export function makeView() {
  const canvas = document.createElement('canvas'); canvas.id = 'gl'; document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(70, 1, 0.08, 90);
  const hdr = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const V = { renderer, camera, canvas, w: 1, h: 1, scale: 1, q: 'med', hdr, u: { tD: { value: null }, uTime: { value: 0 }, uVig: { value: 0.9 }, uGrain: { value: 0.045 }, uAb: { value: 0.012 }, uFear: { value: 0 }, uFade: { value: 0 }, uFlash: { value: 0 }, uExp: { value: 1.35 } } };
  let rt = null; const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: V.u, vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FRAG, depthTest: false, depthWrite: false })), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad); quad.frustumCulled = false;
  if (!hdr) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; }
  V.fit = () => {
    V.w = innerWidth || 1; V.h = innerHeight || 1; const base = Math.min(devicePixelRatio || 1, V.q === 'high' ? 2 : V.q === 'low' ? 1 : 1.5), pr = Math.max(0.5, base * V.scale);
    renderer.setPixelRatio(pr); renderer.setSize(V.w, V.h, false); camera.aspect = V.w / V.h; camera.updateProjectionMatrix();
    if (hdr) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(Math.round(V.w * pr), Math.round(V.h * pr), { type: THREE.HalfFloatType, samples: V.q === 'low' ? 0 : 4 }); V.u.tD.value = rt.texture; }
  };
  addEventListener('resize', V.fit); V.fit();
  // keep it smooth: lower the picture size a little when frames get slow
  let acc = 0, n = 0, cool = 0;
  V.render = (scene, dt, t) => {
    V.u.uTime.value = t; acc += dt; n++; cool -= dt;
    if (n >= 30) { const ms = (acc / n) * 1000; acc = 0; n = 0; if (cool <= 0) { if (ms > 24 && V.scale > 0.55) { V.scale = Math.max(0.55, V.scale * 0.88); V.fit(); cool = 2; } else if (ms < 15 && V.scale < 1) { V.scale = Math.min(1, V.scale * 1.07); V.fit(); cool = 3; } } }
    if (hdr) { renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(qs, qc); } else renderer.render(scene, camera);
  };
  return V;
}

export function makeInput(canvas) {
  const I = { keys: {}, dx: 0, dy: 0, jx: 0, jy: 0, use: 0, light: 0, pause: 0, runBtn: 0, sneakBtn: 0, locked: false, noLock: false, touch: false, active: false, sens: 1 };
  let joy = null, look = null, drag = false; const jb = $('#joy'), jk = $('#joy i');
  addEventListener('keydown', (e) => { if (e.repeat) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; I.keys[k] = 1; if (k === 'e' || k === 'Enter') I.use = 1; if (k === 'f') I.light = 1; if (k === 'Escape' || k === 'p') I.pause = 1; if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault(); });
  addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; I.keys[k] = 0; });
  addEventListener('blur', () => { I.keys = {}; I.jx = I.jy = 0; joy = look = null; });
  document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === canvas; if (!I.locked && I.active && !I.touch && !I.noLock) I.pause = 1; });
  document.addEventListener('pointerlockerror', () => { I.noLock = true; });
  I.lock = () => { if (I.touch || I.noLock || I.locked) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { I.noLock = true; }); } catch (e) { I.noLock = true; } };
  I.unlock = () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ok */ } };
  canvas.addEventListener('pointerdown', (e) => {
    A.unlock(); if (!I.active) return;
    if (e.pointerType === 'touch') { I.touch = true; document.body.classList.add('touch'); if (e.clientX < innerWidth * 0.42 && !joy) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; jb.hidden = false; jb.style.left = e.clientX + 'px'; jb.style.top = e.clientY + 'px'; jk.style.transform = ''; } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } }
    else { if (!I.locked && !I.noLock) I.lock(); drag = true; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') { if (joy && e.pointerId === joy.id) { let x = (e.clientX - joy.x) / 52, y = (e.clientY - joy.y) / 52; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } I.jx = x; I.jy = y; jk.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (look && e.pointerId === look.id) { I.dx += (e.clientX - look.x) * 2.3; I.dy += (e.clientY - look.y) * 2.3; look.x = e.clientX; look.y = e.clientY; } }
    else if (I.locked) { I.dx += e.movementX; I.dy += e.movementY; } else if (drag && I.noLock) { I.dx += e.movementX * 1.6; I.dy += e.movementY * 1.6; }
  });
  const up = (e) => { if (joy && e.pointerId === joy.id) { joy = null; I.jx = I.jy = 0; jb.hidden = true; } if (look && e.pointerId === look.id) look = null; drag = false; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); addEventListener('pointerup', () => { drag = false; });
  const hold = (id, k) => { const b = $(id); if (!b) return; b.addEventListener('pointerdown', (e) => { e.preventDefault(); A.unlock(); I[k] = 1; b.classList.add('down'); }); const off = () => { if (k === 'runBtn' || k === 'sneakBtn') I[k] = 0; b.classList.remove('down'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
  hold('#b-run', 'runBtn'); hold('#b-use', 'use'); hold('#b-light', 'light'); hold('#b-pause', 'pause'); hold('#b-sneak', 'sneakBtn');
  I.move = () => { const k = I.keys; let f = (k.w || k.ArrowUp ? 1 : 0) - (k.s || k.ArrowDown ? 1 : 0) - I.jy, s = (k.d ? 1 : 0) - (k.a ? 1 : 0) + I.jx; const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; } return { f, s, turn: (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0) }; };
  I.run = () => !!(I.keys.Shift || I.runBtn || (I.touch && Math.hypot(I.jx, I.jy) > 0.96 && I.runBtn)); I.sneak = () => !!(I.keys.c || I.keys.Control || I.sneakBtn);
  I.take = (k) => { const v = I[k]; I[k] = 0; return v; };
  return I;
}

export function makePlayer(V, I) {
  const cam = V.camera, P = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, stam: 1, tired: 0, bob: 0, noise: 0, speed: 0, hidden: false, lock: false, eye: 1.62, r: 0.3, surf: 'dirt', shake: 0, lightOn: true, fl: 0, dead: 0, roll: 0, lyaw: 0, lpitch: 0, moving: false, running: false, fov: 70, canRun: true };
  const spot = new THREE.SpotLight(0xfff0d8, 0, 36, 0.56, 0.6, 0.85), fill = new THREE.PointLight(0xffe6c8, 0, 7, 1.5); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.3; spot.shadow.camera.far = 34; spot.shadow.bias = -0.0015; spot.shadow.normalBias = 0.04; spot.map = cookie();
  P.spot = spot; P.fill = fill; P.power = 42; P.rig = new THREE.Group(); P.rig.add(spot, spot.target, fill);
  const fwd = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  P.flicker = (d) => { P.fl = Math.max(P.fl, d); }; P.blackout = (d) => { P.dead = Math.max(P.dead, d); A.flick(); };
  P.place = (x, z, yaw = 0) => { P.x = x; P.z = z; P.yaw = P.lyaw = yaw; P.pitch = P.lpitch = 0; P.vx = P.vz = 0; };
  P.fwd = () => ({ x: -Math.sin(P.yaw), z: -Math.cos(P.yaw) });
  // can the player see the point (inside the view and not too far)?
  P.sees = (x, z, cos = 0.55, max = 40) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > max) return false; if (d < 0.5) return true; const f = P.fwd(); return (dx * f.x + dz * f.z) / d > cos; };
  P.update = (dt, G) => {
    const sens = 0.0023 * I.sens; if (!P.lock) { P.yaw -= I.dx * sens; P.pitch = clamp(P.pitch - I.dy * sens, -1.3, 1.3); } I.dx = I.dy = 0;
    const mv = P.lock || P.hidden ? { f: 0, s: 0, turn: 0 } : I.move(); P.yaw -= mv.turn * 2.2 * dt;
    const mag = Math.hypot(mv.f, mv.s), wantRun = I.run() && mv.f > 0.3 && !P.tired && P.canRun, sneak = I.sneak() && !wantRun, sp = mag * (wantRun ? 5.1 : sneak ? 1.35 : 2.75);
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), tx = (-sy * mv.f + cy * mv.s) * sp / (mag || 1), tz = (-cy * mv.f - sy * mv.s) * sp / (mag || 1);
    P.vx = damp(P.vx, tx, 11, dt); P.vz = damp(P.vz, tz, 11, dt); const ox = P.x, oz = P.z; P.x += P.vx * dt; P.z += P.vz * dt; if (G.grid && !P.hidden) G.grid.collide(P, P.r);
    const moved = Math.hypot(P.x - ox, P.z - oz); P.speed = moved / Math.max(dt, 1e-4); P.moving = P.speed > 0.4; P.running = wantRun && P.moving;
    if (P.running) { P.stam -= dt / 6.5; if (P.stam <= 0) { P.stam = 0; P.tired = 1; A.breath(null, 0.2); } } else { P.stam = Math.min(1, P.stam + dt / (P.moving ? 9 : 5)); if (P.tired && P.stam > 0.35) P.tired = 0; }
    P.noise = P.hidden ? 0 : P.running ? 1 : P.moving ? (sneak ? 0.12 : 0.5) : 0.02;
    const pb = P.bob; P.bob += moved * (P.running ? 1.55 : 2.1); if (Math.floor(pb / Math.PI) !== Math.floor(P.bob / Math.PI) && P.moving) { A.step(P.surf, P.running); if (G.onStep) G.onStep(); }
    // camera
    P.shake = Math.max(0, P.shake - dt * 1.6); const sh = P.shake * P.shake, t = G.t, amp = P.running ? 0.055 : 0.028, by = Math.abs(Math.sin(P.bob)) * amp * Math.min(1, P.speed / 2), bx = Math.cos(P.bob) * amp * 0.5 * Math.min(1, P.speed / 2);
    P.roll = damp(P.roll, -mv.s * 0.025 + Math.cos(P.bob) * 0.006 * (P.moving ? 1 : 0), 6, dt); P.fov = damp(P.fov, P.running ? 77 : 70, 5, dt); if (Math.abs(cam.fov - P.fov) > 0.05) { cam.fov = P.fov; cam.updateProjectionMatrix(); }
    const breathe = Math.sin(t * 1.4) * 0.006;
    cam.position.set(P.x + cy * bx + (Math.random() - 0.5) * sh * 0.25, P.eye - by + breathe + (Math.random() - 0.5) * sh * 0.25 - (P.hidden ? 0.15 : 0) - (sneak ? 0.35 : 0) * Math.min(1, 1), P.z - sy * bx + (Math.random() - 0.5) * sh * 0.25);
    e.set(P.pitch + (Math.random() - 0.5) * sh * 0.12, P.yaw + (Math.random() - 0.5) * sh * 0.12, P.roll); cam.quaternion.setFromEuler(e);
    // flashlight follows a little late and sways with the steps
    P.lyaw += angDiff(P.yaw, P.lyaw) * (1 - Math.exp(-13 * dt)); P.lpitch = damp(P.lpitch, P.pitch, 13, dt);
    const ly = P.lyaw + Math.cos(P.bob) * 0.012 * (P.moving ? 1 : 0.2), lp = P.lpitch - 0.03 + Math.sin(P.bob * 2) * 0.008 * (P.moving ? 1 : 0);
    fwd.set(-Math.sin(ly) * Math.cos(lp), Math.sin(lp), -Math.cos(ly) * Math.cos(lp)); spot.position.set(cam.position.x + cy * 0.22, cam.position.y - 0.2, cam.position.z - sy * 0.22); spot.target.position.copy(spot.position).addScaledVector(fwd, 6); fill.position.copy(cam.position);
    P.fl -= dt; P.dead -= dt; let k = P.lightOn ? 1 : 0; if (P.dead > 0) k = 0; else if (P.fl > 0) k *= Math.sin(t * 61) * Math.sin(t * 37) > 0.1 ? 0.15 : 1; k *= 0.97 + Math.sin(t * 23) * 0.015;
    spot.intensity = P.power * k; fill.intensity = (P.lightOn ? 1.3 : 0.35) * (P.dead > 0 ? 0.2 : 1); P.lit = k > 0.3;
    A.listener(P.x, P.z, P.yaw);
  };
  return P;
}
