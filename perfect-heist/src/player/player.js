// First-person character: input (keyboard + mouse, with touch and drag-look fallbacks), movement
// with collision, crouch, jump, head bob, visible gloved hand, interaction ray and coin throwing.
import * as THREE from '../three.js';

export const DEFAULT_KEYS = { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', crouch: 'KeyC', jump: 'Space', interact: 'KeyE', coin: 'KeyQ', map: 'KeyM', inventory: 'Tab' };
export const KEY_LABELS = { forward: 'Move forward', back: 'Move back', left: 'Strafe left', right: 'Strafe right', run: 'Run (hold)', crouch: 'Crouch (toggle)', jump: 'Jump', interact: 'Interact', coin: 'Throw coin', map: 'Map', inventory: 'Inventory' };
export const keyName = (code) => (code || '').replace('Key', '').replace('Digit', '').replace('ShiftLeft', 'Shift').replace('ShiftRight', 'R Shift').replace('ControlLeft', 'Ctrl').replace('Arrow', '');

export class Input {
  constructor(canvas, keys) {
    this.canvas = canvas; this.keys = keys; this.down = new Set(); this.pressed = new Set(); this.dx = 0; this.dy = 0; this.locked = false; this.enabled = false; this.touch = { mx: 0, my: 0, active: false, run: false }; this.isTouch = false; this.onPause = null; this.rebind = null;
    addEventListener('keydown', (e) => {
      if (this.rebind) { e.preventDefault(); const r = this.rebind; this.rebind = null; r(e.code); return; }
      if (e.code === 'Escape') { if (this.enabled) this.onPause?.(); return; }
      if (!this.enabled) return; if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code); this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code)); addEventListener('blur', () => this.down.clear());
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; if (was && !this.locked && this.enabled) this.onPause?.(); });
    let drag = false;
    canvas.addEventListener('mousedown', (e) => { if (!this.enabled) return; if (!this.locked) { this.lock(); drag = true; } if (e.button === 0 && this.locked) this.pressed.add('Mouse0'); });
    addEventListener('mouseup', () => { drag = false; });
    addEventListener('mousemove', (e) => { if (!this.enabled) return; if (this.locked || drag) { this.dx += e.movementX || 0; this.dy += e.movementY || 0; } });
    // touch: left half moves, right half looks
    const tp = {}; canvas.addEventListener('touchstart', (e) => { this.isTouch = true; document.body.classList.add('touch'); for (const t of e.changedTouches) tp[t.identifier] = { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, left: t.clientX < innerWidth * 0.45 }; e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { const p = tp[t.identifier]; if (!p) continue; if (p.left) { this.touch.mx = Math.max(-1, Math.min(1, (t.clientX - p.sx) / 60)); this.touch.my = Math.max(-1, Math.min(1, (t.clientY - p.sy) / 60)); this.touch.active = true; } else { this.dx += (t.clientX - p.x) * 2.2; this.dy += (t.clientY - p.y) * 2.2; } p.x = t.clientX; p.y = t.clientY; } e.preventDefault(); }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) { const p = tp[t.identifier]; if (p?.left) { this.touch.mx = this.touch.my = 0; this.touch.active = false; } delete tp[t.identifier]; } }; canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
  }
  lock() { if (this.isTouch) return; try { const p = this.canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* optional */ } }
  unlock() { if (this.locked) { this.locked = false; document.exitPointerLock?.(); } }
  is(action) { return this.down.has(this.keys[action]); }
  hit(action) { return this.pressed.has(this.keys[action]); }
  press(action) { this.pressed.add(this.keys[action]); }
  endFrame() { this.pressed.clear(); this.dx = 0; this.dy = 0; }
}

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

export class Player {
  constructor(camera, input, mats) {
    this.cam = camera; this.in = input; this.pos = new THREE.Vector3(0, 0, 0); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.eye = 1.68; this.crouched = false; this.onGround = true; this.vy = 0;
    this.bob = 0; this.stepSide = 1; this.sens = 1; this.speed = 0; this.moving = 0; this.landDip = 0; this.roll = 0; this.reach = 0; this.ray = new THREE.Raycaster(); this.ray.far = 3; this.target = null; this.coins = [];
    this.world = null; this.G = null; this.time = 0;
    // right hand and forearm
    const glove = new THREE.MeshStandardMaterial({ color: 0x17140f, roughness: 0.55, normalMap: mats.tx.leather.normalMap }), sleeve = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.9, normalMap: mats.tx.fabricG.normalMap });
    const h = this.hand = new THREE.Group(); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.34, 6, 12), sleeve); arm.rotation.x = Math.PI / 2; arm.position.z = 0.24; h.add(arm); const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.052, 0.04, 12), glove); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.04; h.add(cuff);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.1), glove); palm.position.z = -0.04; h.add(palm); this.fingers = [];
    for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-0.033 + i * 0.022, 0, -0.09); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.035, 4, 8), glove); a.rotation.x = Math.PI / 2; a.position.z = -0.022; f.add(a); const k2 = new THREE.Group(); k2.position.z = -0.048; const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.028, 4, 8), glove); b.rotation.x = Math.PI / 2; b.position.z = -0.018; k2.add(b); f.add(k2); f.userData.k = k2; h.add(f); this.fingers.push(f); }
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.04, 4, 8), glove); th.position.set(-0.055, 0, -0.05); th.rotation.set(Math.PI / 2, 0, 0.9); h.add(th);
    h.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; } }); camera.add(h); h.position.set(0.3, -0.36, -0.42); h.rotation.set(0.25, 0.25, -0.15);
  }
  attach(world, G) { this.world = world; this.G = G; this.coins.forEach((c) => c.mesh.removeFromParent()); this.coins = []; }
  place(x, z, yaw) { this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.crouched = false; this.eye = 1.68; this.vy = 0; this.sync(0); }
  get forward() { return tmp2.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  doReach() { this.reach = 1; }
  collide() {
    const p = this.pos, r = 0.34, top = p.y + (this.crouched ? 1.1 : 1.75), feet = p.y + 0.3;
    for (let pass = 0; pass < 2; pass++) for (const c of this.world.kit.colliders) {
      if (!c.on || c.y1 <= feet || c.y0 >= top) continue; if (p.x < c.x0 - r || p.x > c.x1 + r || p.z < c.z0 - r || p.z > c.z1 + r) continue;
      if (c.r !== undefined) { const dx = p.x - c.cx, dz = p.z - c.cz, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { if (d < 1e-4) { p.x += m; } else { p.x = c.cx + dx / d * m; p.z = c.cz + dz / d * m; } } continue; }
      const nx = Math.max(c.x0, Math.min(p.x, c.x1)), nz = Math.max(c.z0, Math.min(p.z, c.z1)); const dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
      if (d2 > r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = nx + dx / d * r; p.z = nz + dz / d * r; }
      else { const l = p.x - c.x0, rr = c.x1 - p.x, n = p.z - c.z0, f = c.z1 - p.z, mn = Math.min(l, rr, n, f); if (mn === l) p.x = c.x0 - r; else if (mn === rr) p.x = c.x1 + r; else if (mn === n) p.z = c.z0 - r; else p.z = c.z1 + r; }
    }
  }
  canStand() { const p = this.pos; for (const c of this.world.kit.colliders) { if (!c.on || c.y0 < 1.0 || c.y0 > 1.8) continue; if (p.x > c.x0 - 0.3 && p.x < c.x1 + 0.3 && p.z > c.z0 - 0.3 && p.z < c.z1 + 0.3) return false; } return true; }
  update(dt, active) {
    this.time += dt; const inp = this.in, G = this.G;
    if (active) {
      const s = 0.0022 * this.sens; this.yaw -= inp.dx * s; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - inp.dy * s));
      if (inp.hit('crouch')) { if (!this.crouched) this.crouched = true; else if (this.canStand()) this.crouched = false; }
      let fx = (inp.is('right') ? 1 : 0) - (inp.is('left') ? 1 : 0) + inp.touch.mx, fz = (inp.is('forward') ? 1 : 0) - (inp.is('back') ? 1 : 0) - inp.touch.my; const len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; }
      const running = (inp.is('run') || inp.touch.run) && !this.crouched && fz > 0.1; const max = this.crouched ? 1.45 : running ? 4.9 : 2.7; this.running = running && len > 0.1;
      const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw); const wx = (fx * cos - fz * sin) * max, wz = (-fx * sin - fz * cos) * max; const acc = this.onGround ? 11 : 2.5; const k = 1 - Math.exp(-acc * dt);
      this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k; this.strafe = fx;
      if (inp.hit('jump') && this.onGround && !this.crouched) { this.vy = 4.3; this.onGround = false; }
      if (inp.hit('interact') || inp.pressed.has('Mouse0')) this.useTarget();
      if (inp.hit('coin')) this.throwCoin();
    } else { this.vel.x *= Math.exp(-10 * dt); this.vel.z *= Math.exp(-10 * dt); this.strafe = 0; }
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    if (!this.onGround) { this.vy -= 12.5 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= 0) { this.pos.y = 0; this.onGround = true; this.landDip = Math.min(0.14, -this.vy * 0.03); this.vy = 0; G?.sfx('land'); G?.noise(this.pos.x, this.pos.z, 7); } }
    this.collide();
    this.speed = Math.hypot(this.vel.x, this.vel.z); this.moving += ((this.speed > 0.3 ? 1 : 0) - this.moving) * (1 - Math.exp(-8 * dt));
    if (this.onGround && this.speed > 0.4) { const stride = this.crouched ? 1.0 : this.running ? 2.1 : 1.45; const prev = this.bob; this.bob += this.speed * dt / stride * Math.PI; if (Math.floor(prev / Math.PI) !== Math.floor(this.bob / Math.PI)) this.footstep(); }
    this.sync(dt);
    this.updateCoins(dt);
  }
  footstep() {
    const G = this.G, w = this.world, p = this.pos; let surface = w.roomAt(p.x, p.z)?.surface || 'marble'; const onRug = w.kit.rugs.some((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1); if (onRug) surface = 'carpet';
    const vol = this.crouched ? 0.25 : this.running ? 1.1 : 0.6; G.sfx('step', null, { surface, vol }); this.stepSide *= -1;
    const rad = this.crouched ? 0 : this.running ? 9.5 : 3.2; if (rad) G.noise(p.x, p.z, rad * (onRug ? 0.45 : 1), true);
  }
  sync(dt) {
    const k = 1 - Math.exp(-9 * dt); this.eye += ((this.crouched ? 1.02 : 1.68) - this.eye) * (dt ? k : 1); this.landDip *= Math.exp(-7 * dt);
    const amp = this.moving * (this.running ? 1.5 : this.crouched ? 0.6 : 1); const by = Math.sin(this.bob * 2) * 0.028 * amp, bx = Math.cos(this.bob) * 0.018 * amp; const breathe = Math.sin(this.time * 1.6) * 0.004;
    this.roll += ((-(this.strafe || 0) * 0.018) - this.roll) * (dt ? 1 - Math.exp(-6 * dt) : 1);
    const c = this.cam; c.rotation.order = 'YXZ'; c.rotation.set(this.pitch + breathe * 0.6, this.yaw, this.roll + bx * 0.25); c.position.set(this.pos.x + Math.cos(this.yaw) * bx, this.pos.y + this.eye + by - this.landDip + breathe, this.pos.z - Math.sin(this.yaw) * bx);
    // hand: sway with the walk, reach forward when interacting
    this.reach = Math.max(0, this.reach - dt * 2.6); const r = Math.sin(Math.min(1, this.reach) * Math.PI); const h = this.hand;
    h.position.set(0.3 - r * 0.2 + bx * 0.6, -0.36 + r * 0.19 - by * 0.8 - this.pitch * 0.03, -0.42 - r * 0.2); h.rotation.set(0.25 - r * 0.25, 0.25 - r * 0.2, -0.15 + Math.sin(this.bob) * 0.03 * amp);
    const curl = 0.5 - r * 0.35 + Math.sin(this.time * 1.3) * 0.03; this.fingers.forEach((f, i) => { f.rotation.x = -curl * (0.8 + i * 0.08); f.userData.k.rotation.x = -curl * 1.1; });
  }
  // What is under the crosshair?
  findTarget() {
    const w = this.world; if (!w) return (this.target = null);
    this.ray.setFromCamera({ x: 0, y: 0 }, this.cam); const cp = this.cam.position; const roots = [];
    for (const it of w.kit.interactables) { if (!it.enabled || !it.obj.visible) continue; it.obj.getWorldPosition(tmp); if (tmp.distanceToSquared(cp) < 36) roots.push(it.obj); }
    const hits = this.ray.intersectObjects(roots, true); this.target = null;
    for (const hit of hits) { const it = hit.object.userData.it; if (!it || !it.enabled) continue; let vis = true; for (let o = hit.object; o; o = o.parent) if (!o.visible) { vis = false; break; } if (!vis) continue; if (hit.distance > (it.dist || 2.7)) break; const label = typeof it.label === 'function' ? it.label() : it.label; if (!label) break; this.target = { it, label }; break; }
    return this.target;
  }
  useTarget() { const t = this.findTarget(); if (t) t.it.use(t.it); }
  throwCoin() {
    const G = this.G; if (!this.world.museum) return; if (G.s.coins <= 0) { G.notify('No coins left.'); return; }
    G.s.coins--; G.stat('coins'); G.sfx('coinThrow'); this.doReach(); const mesh = G.coinMesh(); this.cam.getWorldDirection(tmp); mesh.position.copy(this.cam.position).addScaledVector(tmp, 0.4); this.world.kit.root.add(mesh);
    this.coins.push({ mesh, v: tmp.clone().multiplyScalar(9.5).add(new THREE.Vector3(0, 2.2, 0)), live: true, t: 0 }); G.hud();
  }
  updateCoins(dt) {
    for (let i = this.coins.length - 1; i >= 0; i--) { const c = this.coins[i]; c.t += dt; if (!c.live) { if (c.t > 25) { c.mesh.removeFromParent(); this.coins.splice(i, 1); } continue; }
      c.v.y -= 12 * dt; const p = c.mesh.position; const nx = p.x + c.v.x * dt, nz = p.z + c.v.z * dt; let hit = false; for (const col of this.world.kit.colliders) { if (col.on && nx > col.x0 && nx < col.x1 && nz > col.z0 && nz < col.z1 && p.y < col.y1 && p.y > col.y0) { hit = true; break; } }
      if (hit) { c.v.x *= -0.25; c.v.z *= -0.25; } else { p.x = nx; p.z = nz; } p.y += c.v.y * dt; c.mesh.rotation.x += dt * 20; c.mesh.rotation.z += dt * 13;
      if (p.y <= 0.02) { p.y = 0.012; c.mesh.rotation.set(Math.PI / 2, 0, 0); c.live = false; c.t = 0; this.G.sfx('coin', { x: p.x, y: 0.1, z: p.z }); this.G.noise(p.x, p.z, 14); } }
  }
}
