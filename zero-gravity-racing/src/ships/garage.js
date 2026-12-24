// The Ship screen: a turntable that shows the ship being set up, live, in its own clean room.
// The room is drawn over the whole screen, but the camera is aimed so the ship sits in the middle of the
// preview field (#shipStage), whatever the size or shape of the screen.
import * as THREE from '../three.js';
import { clamp, damp } from '../core/util.js';
import { Ship } from './ship.js';

const HOVER = 1.15;
export class Garage {
  constructor(look, stage) {
    this.stage = stage;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.5, 120);
    this.ship = new Ship(look);
    this.table = new THREE.Group(); this.scene.add(this.table);
    this.ship.group.matrix.makeTranslation(0, HOVER, 0); this.ship.group.matrixWorldNeedsUpdate = true;
    this.table.add(this.ship.group);

    const back = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uC: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP; uniform vec3 uC; void main() { float h = normalize(vP).y; float g = exp(-pow((h + 0.02) * 4.2, 2.0)); gl_FragColor = vec4(vec3(0.003, 0.006, 0.014) + vec3(0.008, 0.018, 0.04) * g + uC * 0.025 * g, 1.0); }',
    }));
    this.back = back; this.scene.add(back);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, uniforms: { uC: { value: new THREE.Color() } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform vec3 uC;
        float ln(float x, float w) { float d = abs(fract(x - 0.5) - 0.5) / max(fwidth(x), 1e-4); return 1.0 - clamp(d / w, 0.0, 1.0); }
        void main() {
          float r = length(vP), f = exp(-r * r * 0.009);
          float a = atan(vP.y, vP.x) / 6.28318;
          float ring = smoothstep(0.09, 0.0, abs(r - 4.7)) + 0.35 * smoothstep(0.05, 0.0, abs(r - 5.1));
          float ticks = step(4.85, r) * step(r, 5.02) * step(0.5, fract(a * 60.0));
          float grid = max(ln(vP.x * 0.4, 1.2), ln(vP.y * 0.4, 1.2)) * step(5.2, r) * 0.1;
          vec3 c = vec3(0.022, 0.034, 0.06) + uC * (ring * 1.1 + ticks * 0.35 + grid) + vec3(0.03, 0.05, 0.08) * exp(-r * r * 0.05);
          gl_FragColor = vec4(c, clamp(f + ring, 0.0, 1.0));
        }`,
    }));
    floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1; this.floor = floor; this.scene.add(floor);

    const key = new THREE.DirectionalLight(0xffffff, 3.0); key.position.set(5, 9, 7);
    const rim = new THREE.DirectionalLight(0xc4deff, 3.4); rim.position.set(-7, 4, -8);
    this.scene.add(key, rim, new THREE.HemisphereLight(0xbcd4ff, 0x2a3448, 1.9));

    this.yaw = 2.6; this.goal = null; this.tilt = 0.3; this.pulse = 0; this.pop = 1; this.t = 0; this.drag = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      this.goal = null; this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: this.yaw, b: this.tilt };
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    });
    stage.addEventListener('pointermove', (e) => {
      const d = this.drag; if (!d || d.id !== e.pointerId) return;
      this.yaw = d.a + (e.clientX - d.x) * 0.011; this.tilt = clamp(d.b + (e.clientY - d.y) * 0.006, 0.08, 1.1);
    });
    for (const ev of ['pointerup', 'pointercancel']) stage.addEventListener(ev, () => { this.drag = null; });
    this.setLook(look);
  }

  open(look) { this.setLook(look); this.yaw = 2.6; this.goal = null; this.tilt = 0.3; this.pulse = 0.8; this.pop = 0; }

  // what: the part that was changed. The turntable swings round to show it: the engines from behind, the rest from the front.
  setLook(look, what) {
    this.ship.setLook(look);
    this.back.material.uniforms.uC.value.copy(this.ship.engine); this.floor.material.uniforms.uC.value.copy(this.ship.engine);
    if (!what) return;
    if (what === 'design') this.pop = 0;
    if (what === 'engine') this.pulse = 1.6;
    const want = what === 'engine' ? 0.55 : 2.6; // 0 = seen from behind, pi = from the front
    this.goal = want + Math.round((this.yaw - want) / (Math.PI * 2)) * Math.PI * 2;
  }

  update(dt, env, w, h) {
    this.t += dt; this.scene.environment = env; this.scene.environmentIntensity = 0.8;
    if (this.goal !== null) { this.yaw = damp(this.yaw, this.goal, 5, dt); if (Math.abs(this.yaw - this.goal) < 0.02) this.goal = null; }
    else if (!this.drag) this.yaw += dt * 0.35;
    this.pulse = Math.max(0, this.pulse - dt); this.pop = Math.min(1, this.pop + dt / 0.4);
    const e = 1 - Math.pow(1 - this.pop, 3), hover = HOVER + Math.sin(this.t * 1.7) * 0.07 + (1 - e) * 0.9;
    this.ship.group.matrix.makeTranslation(0, hover, 0); this.ship.group.matrixWorldNeedsUpdate = true;
    this.ship.body.scale.setScalar(0.8 + 0.2 * e);
    this.ship.setFx(0.35, clamp(this.pulse, 0, 1) * 0.8, this.t, hover);
    this.ship.turnHead(Math.sin(this.t * 0.9) * 0.9); // looking around
    this.table.rotation.y = this.yaw;
    // The ship goes in the part of the field that is free: under its name and above the arrows.
    const all = this.stage.getBoundingClientRect(), arrow = this.stage.querySelector('.ship-arrow'), over = Math.min(54, all.height * 0.3), under = arrow && arrow.offsetParent ? Math.min(46, all.height * 0.14) : 0;
    const box = { left: all.left, top: all.top + over, width: all.width, height: all.height - over - under };
    const bw = Math.max(40, box.width), bh = Math.max(40, box.height), c = this.camera;
    const half = (c.fov * Math.PI) / 360, side = Math.atan(Math.tan(half) * (bw / bh));
    const dist = Math.max(2.7 / Math.sin(half), 4.0 / Math.sin(side));
    c.position.set(0, 1.0 + Math.sin(this.tilt) * dist, Math.cos(this.tilt) * dist);
    c.lookAt(0, 1.0, 0);
    c.aspect = bw / bh; c.setViewOffset(bw, bh, -box.left, -box.top, w, h);
  }
}
