// Finding the nearest thing to gather, and chopping, breaking or picking it.
import * as THREE from '../three.js';
import { Colliders } from '../core/colliders.js';
import { KINDS } from '../world/flora.js';
import { emit } from '../core/events.js';

const COLORS = { pine: '#b98a55', oak: '#b98a55', elder: '#b98a55', rock: '#aaa59c', crystal: '#9ff5ea', berry: '#d23b57' };
const SOUNDS = { pine: 'chop', oak: 'chop', elder: 'chop', rock: 'rock', crystal: 'crystal', berry: 'pick' };

export class Gather {
  constructor(scene, flora, player, inventory, ambient, sound) {
    Object.assign(this, { flora, player, inventory, ambient, sound });
    this.hash = new Colliders(8);
    for (const n of flora.nodes) this.hash.add(n);
    this.target = null;
    this.cool = 0;
    this.nudges = [];
    this.marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#f2b544', fog: false }));
    this.marker.visible = false;
    this.marker.renderOrder = 5;
    scene.add(this.marker);
    this.t = 0;
  }

  update(dt, active, wantAction, camForward) {
    this.t += dt; this.cool -= dt;
    for (let i = this.nudges.length - 1; i >= 0; i--) {
      const n = this.nudges[i]; n.t -= dt;
      this.flora.nudge(n.node, n.t > 0 ? Math.sin(n.t * 40) * 0.07 : 0);
      if (n.t <= 0) this.nudges.splice(i, 1);
    }
    const p = this.player.pos;
    let best = null, bs = 1e9;
    if (active) this.hash.near(p.x, p.z, 5, (n) => {
      if (!n.alive) return;
      const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), reach = d - n.r;
      if (reach > 2.2 || Math.abs(n.y - p.y) > 3.5) return;
      const dot = d > 0.01 ? (dx * camForward.x + dz * camForward.z) / d : 1;
      if (dot < -0.25 && reach > 0.6) return;
      const score = reach + (1 - dot) * 1.3;
      if (score < bs) { bs = score; best = n; }
    });
    if (best !== this.target) { this.target = best; emit('target', best); }
    this.marker.visible = !!best;
    if (best) {
      const tree = best.kind === 'pine' || best.kind === 'oak' || best.kind === 'elder';
      this.marker.position.set(best.x, best.y + (tree ? 2.5 : best.kind === 'berry' ? 1.5 : 1.3 * best.s + 0.9) + Math.sin(this.t * 4) * 0.08, best.z);
      this.marker.rotation.y = this.t * 2;
      if (wantAction && this.cool <= 0) {
        this.cool = 0.48;
        this.player.faceTo(best.x, best.z);
        const n = best;
        this.player.swing(() => this.hit(n));
      }
    }
  }

  hit(n) {
    if (!n.alive) return;
    const K = KINDS[n.kind];
    n.hp--;
    this.sound.play(SOUNDS[n.kind]);
    this.ambient.burst(n.x, n.y + (n.kind === 'rock' || n.kind === 'crystal' ? 0.6 : 1.2), n.z, COLORS[n.kind], 9, 2.6);
    if (n.hp > 0) { this.nudges.push({ node: n, t: 0.22 }); return; }
    const count = K.n[0] + Math.floor(Math.random() * (K.n[1] - K.n[0] + 1));
    this.flora.fell(n);
    this.inventory.add(K.item, count);
    this.sound.play('gain');
    emit('gathered', { item: K.item, count, kind: n.kind });
  }
}
