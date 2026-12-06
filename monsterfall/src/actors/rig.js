// A small skeleton system. Characters are modelled as rigid armour pieces bound to bones (one draw call per material),
// posed by code: each frame the controller writes target angles, and the rig eases every joint towards them.
import * as THREE from '../three.js';
import * as G from '../gfx/geo.js';

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _pq = new THREE.Quaternion(), _uq = new THREE.Quaternion(), _lq = new THREE.Quaternion(), _S = new THREE.Vector3(), _E = new THREE.Vector3();

export class Rig {
  // defs: [name, parent | null, x, y, z] with positions in model space (bind pose, all joints unrotated).
  constructor(defs) {
    this.names = defs.map((d) => d[0]); this.index = {}; this.bind = []; this.bones = [];
    this.group = new THREE.Group();
    defs.forEach((d, i) => {
      const b = new THREE.Bone(); b.name = d[0]; this.index[d[0]] = i; this.bones.push(b);
      const p = d[1] === null ? null : this.index[d[1]]; this.bind.push(new THREE.Vector3(d[2], d[3], d[4]));
      if (p === null || p === undefined) { b.position.copy(this.bind[i]); this.group.add(b); } else { b.position.copy(this.bind[i]).sub(this.bind[p]); this.bones[p].add(b); }
      b.userData.rest = b.position.clone();
    });
    this.group.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
    const n = this.bones.length;
    this.tq = this.bones.map(() => new THREE.Quaternion());        // target rotations
    this.tp = this.bones.map((b) => b.position.clone());           // target positions (for hips bob etc.)
    this.stiff = new Float32Array(n).fill(18);
    this.batch = {}; this.meshes = [];
  }
  i(name) { return this.index[name]; }
  b(name) { return this.bones[this.index[name]]; }

  // ---- modelling: add a piece authored in the bone's own space (origin at the joint)
  part(bone, key, g, tint) {
    const i = this.index[bone], p = this.bind[i];
    g = G.fin(g, tint); g.translate(p.x, p.y, p.z); G.skin(g, i);
    (this.batch[key] || (this.batch[key] = [])).push(g); return this;
  }
  // a piece already in model space with custom weights: fn(x,y,z) -> [boneA, boneB, weightOfB]
  blend(key, g, fn, tint) { g = G.fin(g, tint); G.skinBlend(g, fn); (this.batch[key] || (this.batch[key] = [])).push(g); return this; }

  // a piece that already carries its own skin weights
  raw(key, g) { (this.batch[key] || (this.batch[key] = [])).push(g); return this; }
  // Merge the collected pieces: one geometry per material. These can be shared by many copies of the same creature.
  geos() { const out = {}; for (const key in this.batch) out[key] = G.merge(this.batch[key]); this.batch = {}; return out; }
  attach(geos, mats, o = {}) {
    for (const key in geos) {
      const m = new THREE.SkinnedMesh(geos[key], mats[key]);
      m.name = key; m.castShadow = o.cast !== false; m.receiveShadow = !!o.receive; m.bind(this.skeleton, new THREE.Matrix4());
      if (o.sphere) m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, o.sphere[0], 0), o.sphere[1]); else m.frustumCulled = false;
      this.group.add(m); this.meshes.push(m);
    }
    return this.group;
  }
  build(mats, o = {}) { return this.attach(this.geos(), mats, o); }

  // ---- posing
  clear() { for (const q of this.tq) q.identity(); for (let i = 0; i < this.tp.length; i++) this.tp[i].copy(this.bones[i].userData.rest); }
  set(name, x = 0, y = 0, z = 0) { this.tq[this.index[name]].setFromEuler(_e.set(x, y, z, 'YXZ')); }
  // add a rotation on top of what is already set
  add(name, x = 0, y = 0, z = 0) { this.tq[this.index[name]].multiply(_q.setFromEuler(_e.set(x, y, z, 'YXZ'))); }
  // blend towards a rotation by w
  mix(name, x, y, z, w) { this.tq[this.index[name]].slerp(_q.setFromEuler(_e.set(x, y, z, 'YXZ')), w); }
  move(name, x, y, z) { this.tp[this.index[name]].copy(this.bones[this.index[name]].userData.rest).add(_a.set(x, y, z)); }
  apply(dt, snap = false) {
    for (let i = 0; i < this.bones.length; i++) {
      const k = snap ? 1 : 1 - Math.exp(-this.stiff[i] * dt), b = this.bones[i];
      b.quaternion.slerp(this.tq[i], k); b.position.lerp(this.tp[i], k);
    }
  }
  world(name, out) { return this.bones[this.index[name]].getWorldPosition(out); }
}

// Two-bone IK. Bends upper+lower so that `end` reaches `target` (world space); `pole` (world direction) says which way the joint points.
export function ik2(upper, lower, end, target, pole, weight = 1) {
  const a = lower.position.length(), b = end.position.length();
  upper.getWorldPosition(_S); upper.parent.getWorldQuaternion(_pq);
  _a.copy(target).sub(_S); const dist = _a.length(); const d = Math.min(Math.max(dist, Math.abs(a - b) + 1e-3), a + b - 1e-3); _a.multiplyScalar(1 / (dist || 1));
  const cosA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))), sinA = Math.sqrt(1 - cosA * cosA);
  _b.copy(pole).addScaledVector(_a, -pole.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(_a.y, -_a.x, 0); _b.normalize();
  _c.copy(_a).multiplyScalar(cosA).addScaledVector(_b, sinA);                 // shoulder -> elbow
  _E.copy(_S).addScaledVector(_c, a);
  _d.copy(lower.position).normalize(); _c.applyQuaternion(_q.copy(_pq).invert());
  _uq.setFromUnitVectors(_d, _c);
  if (weight < 1) upper.quaternion.slerp(_uq, weight); else upper.quaternion.copy(_uq);
  _q.copy(_pq).multiply(upper.quaternion);                                     // upper world
  _a.copy(_S).addScaledVector(_c.copy(_d).applyQuaternion(_q), a);             // elbow actually reached
  _c.copy(target).sub(_a).normalize().applyQuaternion(_lq.copy(_q).invert());
  _d.copy(end.position).normalize(); _lq.setFromUnitVectors(_d, _c);
  if (weight < 1) lower.quaternion.slerp(_lq, weight); else lower.quaternion.copy(_lq);
}
// Give a bone an exact world orientation.
export function setWorldQuat(bone, q) { bone.parent.getWorldQuaternion(_pq); bone.quaternion.copy(_pq.invert()).multiply(q); }
