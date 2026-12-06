// The garage: a dark studio with a glossy floor, a lit turntable, a ring light overhead, light
// strips on the walls and three spotlights. The player's car is moved in here for the live
// preview. Drag to orbit; the view eases toward the part being edited.

import * as THREE from '../three.js';
import { clamp, damp } from '../core/util.js';

export class Garage {
  constructor(renderer, quality) {
    const s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color(0x040509);
    s.fog = new THREE.Fog(0x040509, 18, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: 0.55, roughness: 0.22 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), floorMat);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    s.add(floor);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.5, 0.08, 64), new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.8, roughness: 0.3 }));
    table.position.y = 0.04; table.receiveShadow = true;
    s.add(table);
    this.table = table;
    const edge = new THREE.Mesh(new THREE.TorusGeometry(3.47, 0.025, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.3, 1.6) }));
    edge.rotation.x = Math.PI / 2; edge.position.y = 0.06;
    s.add(edge);
    // grid lines on the floor
    const grid = new THREE.GridHelper(40, 40, 0x1b2a38, 0x101820);
    grid.position.y = 0.002; grid.material.transparent = true; grid.material.opacity = 0.5;
    s.add(grid);
    // back wall with light strips
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 12, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x07080c, roughness: 0.9, side: THREE.BackSide }));
    wall.position.y = 6; s.add(wall);
    const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.0, 1.25) });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 7, 0.12), stripMat);
      st.position.set(Math.sin(a) * 15.8, 4.5, Math.cos(a) * 15.8);
      s.add(st);
    }
    const accent = new THREE.Mesh(new THREE.TorusGeometry(15.7, 0.05, 6, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.15, 0.5) }));
    accent.rotation.x = Math.PI / 2; accent.position.y = 0.6; s.add(accent);
    // ring light and soft box over the car
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.07, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.7) }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 6.2; s.add(ring);
    const box = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.75, 0.85), side: THREE.DoubleSide }));
    box.rotation.x = Math.PI / 2; box.position.y = 6.6; s.add(box);

    s.add(new THREE.HemisphereLight(0x8090b0, 0x050505, 0.25));
    const key = new THREE.SpotLight(0xffffff, 70, 30, 0.6, 0.6, 1.4);
    key.position.set(5, 7.5, 5); key.castShadow = quality >= 1;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
    s.add(key); s.add(key.target);
    const rim = new THREE.SpotLight(0x8fd8ff, 45, 30, 0.7, 0.7, 1.4);
    rim.position.set(-6, 5, -6); s.add(rim); s.add(rim.target);
    const fill = new THREE.SpotLight(0xff6aa8, 18, 30, 0.8, 0.8, 1.4);
    fill.position.set(-6, 3, 5); s.add(fill); s.add(fill.target);

    const pm = new THREE.PMREMGenerator(renderer);
    this.env = pm.fromScene(s, 0.03).texture;
    pm.dispose();
    s.environment = this.env;

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    this.az = 0.75; this.el = 0.16; this.dist = 9.5;
    this.tAz = this.az; this.tEl = this.el; this.tDist = this.dist;
    this.focus = new THREE.Vector3(0, 0.6, 0);
    this.tFocus = this.focus.clone();
    this.spin = 0;
    this.dragging = false;
    this.idle = 0;
  }

  view(kind) {
    if (kind === 'wheels') { this.tAz = 1.25; this.tEl = 0.06; this.tDist = 5.2; this.tFocus.set(0.3, 0.38, 1.1); }
    else if (kind === 'perf') { this.tAz = 2.6; this.tEl = 0.12; this.tDist = 8.4; this.tFocus.set(0, 0.6, -0.4); }
    else { this.tAz = 0.75; this.tEl = 0.16; this.tDist = 9.5; this.tFocus.set(0, 0.6, 0); }
  }

  drag(dx, dy) { this.tAz -= dx * 0.008; this.tEl = clamp(this.tEl + dy * 0.004, 0.02, 0.7); this.idle = 0; }
  zoom(k) { this.tDist = clamp(this.tDist * k, 4.5, 14); }

  update(dt, car, aspect) {
    this.idle += dt;
    if (this.idle > 4) this.tAz += dt * 0.12; // slow turn when left alone
    this.az = damp(this.az, this.tAz, 5, dt); this.el = damp(this.el, this.tEl, 5, dt); this.dist = damp(this.dist, this.tDist, 5, dt);
    this.focus.x = damp(this.focus.x, this.tFocus.x, 5, dt); this.focus.y = damp(this.focus.y, this.tFocus.y, 5, dt); this.focus.z = damp(this.focus.z, this.tFocus.z, 5, dt);
    const c = this.camera;
    if (Math.abs(c.aspect - aspect) > 0.001) { c.aspect = aspect; c.updateProjectionMatrix(); }
    // in tall screens, frame the car higher (the panel covers the bottom)
    const off = aspect < 0.9 ? 1.3 : 0;
    c.position.set(this.focus.x + Math.sin(this.az) * Math.cos(this.el) * this.dist, this.focus.y + Math.sin(this.el) * this.dist + 0.6 - off * 0.5, this.focus.z + Math.cos(this.az) * Math.cos(this.el) * this.dist);
    c.lookAt(this.focus.x, this.focus.y - off, this.focus.z);
    if (aspect < 0.9) c.fov = 50; else c.fov = 36;
    c.updateProjectionMatrix();
    if (car) {
      // wheels resting, a slow idle shimmy
      car.update({ x: 0, y: 0.08, z: 0, heading: Math.PI * 0.15, pitch: 0, roll: 0, heave: Math.sin(performance.now() / 700) * 0.0012, delta: 0.25, spinF: 0, spinR: 0, brake: 0, slope: 0 }, dt);
    }
  }
}
